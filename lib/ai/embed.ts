import "server-only";
import { aiEnabled, EMBED_DIM, gemini, GEMINI_EMBED_MODEL } from "@/lib/ai/gemini";
import { db } from "@/lib/db";

type Embeddable = {
  name: string;
  headline: string | null;
  bio: string | null;
  subjects: string[];
  skills: string[];
  projects: { kind: string; title: string; summary: string; tags: string[] }[];
};

export function profileToEmbeddingText(p: Embeddable) {
  return [
    `${p.name}. ${p.headline ?? ""}`,
    p.bio ?? "",
    `Subjects: ${p.subjects.join(", ")}`,
    `Skills: ${p.skills.join(", ")}`,
    ...p.projects.map((x) => `${x.kind === "RESEARCH" ? "Research" : "Project"}: ${x.title} — ${x.summary} ${x.tags.join(", ")}`),
  ].join("\n");
}

export async function embedText(text: string, taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY") {
  const res = await gemini().models.embedContent({
    model: GEMINI_EMBED_MODEL,
    contents: text,
    config: { taskType, outputDimensionality: EMBED_DIM },
  });
  const values = res.embeddings?.[0]?.values;
  if (!values?.length) throw new Error("Empty embedding");
  // Truncated (MRL) embeddings must be re-normalised for cosine distance.
  const norm = Math.hypot(...values) || 1;
  return values.map((v) => v / norm);
}

export const toVectorLiteral = (v: number[]) => `[${v.join(",")}]`;

/** Recompute and store the semantic-search vector. Never throws. */
export async function refreshEmbedding(profileId: string) {
  if (!aiEnabled) return;
  try {
    const p = await db.profile.findUnique({ where: { id: profileId }, include: { projects: true } });
    if (!p) return;
    const v = await embedText(profileToEmbeddingText(p), "RETRIEVAL_DOCUMENT");
    await db.$executeRaw`UPDATE "Profile" SET embedding = ${toVectorLiteral(v)}::vector WHERE id = ${profileId}`;
  } catch (e) {
    console.error("[embed] failed", e);
  }
}
