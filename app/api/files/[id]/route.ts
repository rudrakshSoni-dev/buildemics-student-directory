import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { readStoredFile } from "@/lib/storage";

/**
 * Serves private uploads. Allowed if the viewer owns the file, or if it is the
 * resume of a public, published profile whose owner enabled "show resume".
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[id]">) {
  const { id } = await ctx.params;
  const upload = await db.upload.findUnique({ where: { id }, include: { profile: true } });
  if (!upload?.url) return new Response("Not found", { status: 404 });

  const session = await auth();
  const isOwner = session?.user?.id === upload.profile.userId;
  const publicResume =
    upload.kind === "RESUME" && upload.profile.isPublic && upload.profile.status === "PUBLISHED" && upload.profile.showResume;
  if (!isOwner && !publicResume) return new Response("Not found", { status: 404 });

  const bytes = await readStoredFile(upload.url);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": upload.mime ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${(upload.filename ?? "file").replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
