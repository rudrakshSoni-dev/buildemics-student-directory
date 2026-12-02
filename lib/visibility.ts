import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * THE single rule for what is public. Every public surface — directory, profile
 * page, sitemap, llms.txt, OG image, JSON API — must filter with this.
 * A profile is public only if the student consented AND published it.
 */
export const publicWhere = {
  isPublic: true,
  status: "PUBLISHED",
} satisfies Prisma.ProfileWhereInput;

export const publicInclude = {
  projects: { orderBy: [{ kind: "asc" }, { order: "asc" }] },
  uploads: { where: { kind: "RESUME" }, select: { id: true }, orderBy: { createdAt: "desc" }, take: 1 },
} satisfies Prisma.ProfileInclude;

type ProfileWithProjects = Prisma.ProfileGetPayload<{ include: typeof publicInclude }>;

export type PublicLink = { label: string; url: string };

export type PublicProject = {
  id: string;
  kind: "RESEARCH" | "PROJECT";
  title: string;
  summary: string;
  role: string | null;
  mentor: string | null;
  year: string | null;
  url: string | null;
  tags: string[];
};

export type PublicProfile = {
  slug: string;
  name: string;
  headline: string | null;
  bio: string | null;
  school: string | null;
  grade: string | null;
  location: string | null;
  email: string | null;
  resumeUrl: string | null;
  subjects: string[];
  skills: string[];
  links: PublicLink[];
  isFeatured: boolean;
  programme: string | null;
  projects: PublicProject[];
  research: PublicProject[];
  updatedAt: Date;
  publishedAt: Date | null;
};

export function parseLinks(value: unknown): PublicLink[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((l): l is PublicLink => !!l && typeof l === "object" && typeof (l as PublicLink).url === "string")
    .map((l) => ({ label: String(l.label || hostLabel(l.url)), url: l.url }));
}

function hostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Serialiser that strips every field the student has hidden. Public pages only
 * ever receive this shape — never the raw DB row — so hidden fields cannot leak
 * into HTML, JSON-LD, OG images, llms.txt or the JSON API.
 */
export function toPublicProfile(p: ProfileWithProjects): PublicProfile {
  const projects: PublicProject[] = p.projects.map((x) => ({
    id: x.id,
    kind: x.kind,
    title: x.title,
    summary: x.summary,
    role: x.role,
    mentor: x.mentor,
    year: x.year,
    url: x.url,
    tags: x.tags,
  }));
  return {
    slug: p.slug,
    name: p.name || "Buildemics student",
    headline: p.headline,
    bio: p.bio,
    school: p.showSchool ? p.school : null,
    grade: p.showGrade ? p.grade : null,
    location: p.showLocation ? p.location : null,
    email: p.showEmail ? p.contactEmail : null,
    resumeUrl: p.showResume && p.uploads[0] ? `/api/files/${p.uploads[0].id}` : null,
    subjects: p.subjects,
    skills: p.skills,
    links: parseLinks(p.links),
    isFeatured: p.isFeatured,
    programme: p.isFeatured ? p.programme : null,
    research: projects.filter((x) => x.kind === "RESEARCH"),
    projects: projects.filter((x) => x.kind === "PROJECT"),
    updatedAt: p.updatedAt,
    publishedAt: p.publishedAt,
  };
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]!.toUpperCase())
      .join("") || "B"
  );
}
