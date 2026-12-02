import "server-only";
import { db } from "@/lib/db";
import { aiEnabled } from "@/lib/ai/gemini";
import { embedText, toVectorLiteral } from "@/lib/ai/embed";
import { publicInclude, publicWhere, toPublicProfile, type PublicProfile } from "@/lib/visibility";
import type { Prisma } from "@/lib/generated/prisma/client";

export const PAGE_SIZE = 12;

export type DirectoryFilters = {
  q?: string;
  skill?: string;
  subject?: string;
  grade?: string;
  type?: "research" | "project";
  featured?: boolean;
  page?: number;
};

export type DirectoryResult = {
  profiles: PublicProfile[];
  total: number;
  page: number;
  pageCount: number;
  /** "closest" = nothing passed the semantic cut-off; showing the nearest few, labelled as such. */
  mode: "browse" | "semantic" | "keyword" | "closest";
};

/**
 * Semantic matches must pass an absolute cosine-distance cap AND sit close to the best
 * match for the query. Gemini embeddings put unrelated profiles only ~0.05–0.1 further
 * away than relevant ones, so a fixed cap alone either floods results or drops them.
 * Calibrated on the seed set (see README → Semantic search).
 */
const MAX_DISTANCE = Number(process.env.SEMANTIC_MAX_DISTANCE ?? 0.4);
const RELATIVE_WINDOW = Number(process.env.SEMANTIC_RELATIVE_WINDOW ?? 0.045);
/** With no confident match, still offer the nearest few profiles if they're at least loosely related. */
const CLOSEST_MAX_DISTANCE = 0.45;
const CLOSEST_COUNT = 3;

function filterWhere(f: DirectoryFilters): Prisma.ProfileWhereInput {
  const and: Prisma.ProfileWhereInput[] = [publicWhere];
  if (f.skill) and.push({ skills: { has: f.skill } });
  if (f.subject) and.push({ subjects: { has: f.subject } });
  // Never let a filter reveal a field the student hid.
  if (f.grade) and.push({ grade: f.grade, showGrade: true });
  if (f.type) and.push({ projects: { some: { kind: f.type === "research" ? "RESEARCH" : "PROJECT" } } });
  if (f.featured) and.push({ isFeatured: true });
  return { AND: and };
}

async function keywordIds(q: string): Promise<string[]> {
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT p.id FROM "Profile" p
    WHERE p."isPublic" = true AND p.status = 'PUBLISHED' AND (
      p.name ILIKE ${like} OR p.headline ILIKE ${like} OR p.bio ILIKE ${like}
      OR array_to_string(p.skills, ' ') ILIKE ${like}
      OR array_to_string(p.subjects, ' ') ILIKE ${like}
      OR (p."showSchool" AND p.school ILIKE ${like})
      OR EXISTS (
        SELECT 1 FROM "Project" x WHERE x."profileId" = p.id AND (
          x.title ILIKE ${like} OR x.summary ILIKE ${like} OR array_to_string(x.tags, ' ') ILIKE ${like}
        )
      )
    )`;
  return rows.map((r) => r.id);
}

async function semanticRanking(q: string): Promise<Map<string, number> | null> {
  if (!aiEnabled) return null;
  try {
    const v = await embedText(q, "RETRIEVAL_QUERY");
    const rows = await db.$queryRaw<{ id: string; dist: number }[]>`
      SELECT id, (embedding <=> ${toVectorLiteral(v)}::vector)::float8 AS dist
      FROM "Profile"
      WHERE "isPublic" = true AND status = 'PUBLISHED' AND embedding IS NOT NULL
      ORDER BY dist ASC
      LIMIT 200`;
    return new Map(rows.map((r) => [r.id, r.dist]));
  } catch (e) {
    console.error("[search] semantic failed, falling back to keyword", e);
    return null;
  }
}

export async function searchDirectory(f: DirectoryFilters): Promise<DirectoryResult> {
  const page = Math.max(1, f.page ?? 1);
  const where = filterWhere(f);
  const q = f.q?.trim().slice(0, 200);

  if (!q) {
    const [total, rows] = await Promise.all([
      db.profile.count({ where }),
      db.profile.findMany({
        where,
        include: publicInclude,
        // Featured Buildemics Researchers first, then most recently published.
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return { profiles: rows.map(toPublicProfile), total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)), mode: "browse" };
  }

  const [semantic, keyword] = await Promise.all([semanticRanking(q), keywordIds(q)]);
  const keywordSet = new Set(keyword);
  const scores = new Map<string, number>();
  for (const id of keyword) scores.set(id, 0.5);
  if (semantic) {
    const best = Math.min(...semantic.values());
    const cutoff = Math.min(MAX_DISTANCE, best + RELATIVE_WINDOW);
    for (const [id, dist] of semantic) {
      if (dist > cutoff && !keywordSet.has(id)) continue;
      scores.set(id, (scores.get(id) ?? 0) + (1 - dist));
    }
  }
  if (!scores.size && semantic) {
    const near = [...semantic].filter(([, d]) => d < CLOSEST_MAX_DISTANCE);
    if (near.length) {
      const rows = await db.profile.findMany({ where: { AND: [where, { id: { in: near.map(([id]) => id) } }] }, include: publicInclude });
      rows.sort((a, b) => semantic.get(a.id)! - semantic.get(b.id)!);
      const top = rows.slice(0, CLOSEST_COUNT);
      return { profiles: top.map(toPublicProfile), total: top.length, page: 1, pageCount: 1, mode: "closest" };
    }
  }

  const ids = [...scores.keys()];
  const rows = ids.length
    ? await db.profile.findMany({ where: { AND: [where, { id: { in: ids } }] }, include: publicInclude })
    : [];
  rows.sort((a, b) => {
    const sa = (scores.get(a.id) ?? 0) + (a.isFeatured ? 0.03 : 0);
    const sb = (scores.get(b.id) ?? 0) + (b.isFeatured ? 0.03 : 0);
    return sb - sa;
  });
  const total = rows.length;
  return {
    profiles: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(toPublicProfile),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    mode: semantic ? "semantic" : "keyword",
  };
}

/** Filter chips: the most common skills/subjects/grades across public profiles. */
export async function getFacets() {
  const rows = await db.profile.findMany({
    where: publicWhere,
    select: { skills: true, subjects: true, grade: true, showGrade: true },
  });
  const count = (vals: string[]) => {
    const m = new Map<string, number>();
    for (const v of vals) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([value, n]) => ({ value, n }));
  };
  return {
    skills: count(rows.flatMap((r) => r.skills)).slice(0, 14),
    subjects: count(rows.flatMap((r) => r.subjects)),
    grades: count(rows.filter((r) => r.showGrade && r.grade).map((r) => r.grade!)).sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true })),
  };
}

export async function getAllPublicProfiles() {
  const rows = await db.profile.findMany({
    where: publicWhere,
    include: publicInclude,
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
  });
  return rows.map(toPublicProfile);
}

export async function getPublicProfile(slug: string) {
  const row = await db.profile.findFirst({ where: { ...publicWhere, slug }, include: publicInclude });
  return row ? toPublicProfile(row) : null;
}
