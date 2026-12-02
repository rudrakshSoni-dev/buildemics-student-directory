import type { Metadata } from "next";
import { getOrCreateProfile, requireUser } from "@/lib/session";
import { parseLinks } from "@/lib/visibility";
import { aiEnabled } from "@/lib/ai/gemini";
import { DashboardClient, type DashboardData } from "./DashboardClient";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const p = await getOrCreateProfile(user.id);

  const data: DashboardData = {
    slug: p.slug,
    isPublic: p.isPublic,
    consentAt: p.consentAt?.toISOString() ?? null,
    status: p.status,
    isFeatured: p.isFeatured,
    programme: p.programme,
    aiNotes: p.aiNotes,
    generatedAt: p.generatedAt?.toISOString() ?? null,
    aiEnabled,
    uploads: p.uploads.map((u) => ({ id: u.id, kind: u.kind, filename: u.filename, mime: u.mime, note: u.note, link: u.link, hasFile: !!u.url })),
    profile: {
      name: p.name,
      school: p.school ?? "",
      grade: p.grade ?? "",
      headline: p.headline ?? "",
      bio: p.bio ?? "",
      location: p.location ?? "",
      contactEmail: p.contactEmail ?? "",
      subjects: p.subjects,
      skills: p.skills,
      links: parseLinks(p.links),
      projects: p.projects.map((x) => ({
        kind: x.kind,
        title: x.title,
        summary: x.summary,
        role: x.role ?? "",
        mentor: x.mentor ?? "",
        year: x.year ?? "",
        url: x.url ?? "",
        tags: x.tags,
      })),
      showSchool: p.showSchool,
      showGrade: p.showGrade,
      showLocation: p.showLocation,
      showEmail: p.showEmail,
      showResume: p.showResume,
    },
  };

  return <DashboardClient key={p.generatedAt?.getTime() ?? 0} data={data} />;
}
