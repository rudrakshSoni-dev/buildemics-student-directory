import { getAllPublicProfiles } from "@/lib/search";
import { profileUrl } from "@/lib/seo";

export const revalidate = 3600;

/** Public, read-only, privacy-filtered JSON feed of the directory. */
export async function GET() {
  const profiles = await getAllPublicProfiles();
  return Response.json(
    {
      source: "Buildemics Student Directory",
      count: profiles.length,
      profiles: profiles.map((p) => ({ url: profileUrl(p.slug), ...p })),
    },
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}
