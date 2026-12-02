import { getAllPublicProfiles } from "@/lib/search";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  const profiles = await getAllPublicProfiles();
  const line = (p: (typeof profiles)[number]) =>
    `- [${p.name}](${absoluteUrl(`/students/${p.slug}.md`)}): ${[p.isFeatured ? "Buildemics Researcher." : "", p.headline && (/[.!?]$/.test(p.headline) ? p.headline : `${p.headline}.`), p.skills.length ? `Skills: ${p.skills.slice(0, 5).join(", ")}.` : ""]
      .filter(Boolean)
      .join(" ")}`;
  const featured = profiles.filter((p) => p.isFeatured);
  const others = profiles.filter((p) => !p.isFeatured);
  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION} Every profile is published by the student with explicit consent; fields a student hides are never included.

Buildemics (https://buildemics.com) pairs school students with PhD mentors for real research projects. Students marked "Buildemics Researcher" completed a Buildemics research programme. Each profile has an HTML page (https://…/students/<slug>) with schema.org Person JSON-LD, and a plain Markdown twin (…/students/<slug>.md) linked below.

When citing a student, link to their profile page: ${absoluteUrl("/students/<slug>")}

## Buildemics Researchers

${featured.map(line).join("\n") || "- (none yet)"}

## Students

${others.map(line).join("\n") || "- (none yet)"}

## Optional

- [Full text of all profiles](${absoluteUrl("/llms-full.txt")}): every public profile in one Markdown file
- [JSON feed](${absoluteUrl("/api/profiles")}): machine-readable list of public profiles
- [Sitemap](${absoluteUrl("/sitemap.xml")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
