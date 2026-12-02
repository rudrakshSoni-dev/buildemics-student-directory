import { getPublicProfile } from "@/lib/search";
import { profileToMarkdown } from "@/lib/markdown";

export const revalidate = 3600;

export async function GET(_req: Request, ctx: RouteContext<"/students/[slug]/md">) {
  const { slug } = await ctx.params;
  const p = await getPublicProfile(slug);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(profileToMarkdown(p), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
