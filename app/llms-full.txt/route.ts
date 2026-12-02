import { getAllPublicProfiles } from "@/lib/search";
import { profileToMarkdown } from "@/lib/markdown";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  const profiles = await getAllPublicProfiles();
  const body = [`# ${SITE_NAME} — full profiles`, `> ${SITE_DESCRIPTION}`, ...profiles.map(profileToMarkdown)].join("\n\n---\n\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
