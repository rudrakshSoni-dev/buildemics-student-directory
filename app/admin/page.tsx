import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { ResearcherBadge } from "@/components/ResearcherBadge";
import { setFeatured } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const profiles = await db.profile.findMany({
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    include: { user: { select: { email: true } } },
  });
  const live = profiles.filter((p) => p.isPublic && p.status === "PUBLISHED").length;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-[28px] font-semibold">Admin · Featured students</h1>
      <p className="mt-1 text-ink-muted">
        Mark students who completed a Buildemics research programme. They get the “Buildemics Researcher” badge and appear first. {profiles.length} profiles ·{" "}
        {live} live.
      </p>
      <div className="mt-6 card divide-y divide-line">
        {profiles.map((p) => {
          const isLive = p.isPublic && p.status === "PUBLISHED";
          return (
            <form key={p.id} action={setFeatured} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <input type="hidden" name="id" value={p.id} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {isLive ? (
                    <Link href={`/students/${p.slug}`} className="font-semibold hover:text-spark">
                      {p.name || "(no name)"}
                    </Link>
                  ) : (
                    <span className="font-semibold">{p.name || "(no name)"}</span>
                  )}
                  {p.isFeatured && <ResearcherBadge programme={p.programme} />}
                </div>
                <p className="truncate text-[13px] text-ink-muted">
                  {p.user.email} · {isLive ? "Live" : !p.isPublic ? "No consent" : "Draft"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input name="programme" defaultValue={p.programme ?? ""} placeholder="Programme (e.g. Summer Research 2026)" className="field w-64 py-1.5 text-[13.5px]" />
                <label className="flex items-center gap-2 text-[13.5px] font-medium">
                  <input type="checkbox" name="isFeatured" defaultChecked={p.isFeatured} className="h-4 w-4 accent-spark" /> Researcher
                </label>
                <button className="btn btn-outline py-1.5 text-[13.5px]">Save</button>
              </div>
            </form>
          );
        })}
      </div>
    </div>
  );
}
