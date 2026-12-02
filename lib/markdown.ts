import { profileUrl } from "@/lib/seo";
import type { PublicProfile, PublicProject } from "@/lib/visibility";

const item = (x: PublicProject) =>
  [
    `### ${x.title}${x.year ? ` (${x.year})` : ""}`,
    x.summary,
    [x.role && `Role: ${x.role}`, x.mentor && `Mentor: ${x.mentor}`, x.url && `Link: ${x.url}`, x.tags.length && `Tags: ${x.tags.join(", ")}`]
      .filter(Boolean)
      .join(" · "),
  ]
    .filter(Boolean)
    .join("\n\n");

/** Plain-markdown rendering of a public profile, for LLM agents and llms-full.txt. */
export function profileToMarkdown(p: PublicProfile) {
  const facts = [
    p.isFeatured && `**Buildemics Researcher**${p.programme ? ` — completed ${p.programme}` : ""}`,
    p.school && `School: ${p.school}`,
    p.grade && `Grade: ${p.grade}`,
    p.location && `Location: ${p.location}`,
    p.subjects.length && `Subjects: ${p.subjects.join(", ")}`,
    p.skills.length && `Skills: ${p.skills.join(", ")}`,
    p.email && `Email: ${p.email}`,
  ].filter(Boolean);
  return [
    `# ${p.name}`,
    p.headline && `> ${p.headline}`,
    facts.map((f) => `- ${f}`).join("\n"),
    p.bio,
    p.research.length && `## Research\n\n${p.research.map(item).join("\n\n")}`,
    p.projects.length && `## Projects\n\n${p.projects.map(item).join("\n\n")}`,
    p.links.length && `## Links\n\n${p.links.map((l) => `- [${l.label}](${l.url})`).join("\n")}`,
    `---\nProfile: ${profileUrl(p.slug)} · Last updated ${p.updatedAt.toISOString().slice(0, 10)} · Source: Buildemics Student Directory`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
