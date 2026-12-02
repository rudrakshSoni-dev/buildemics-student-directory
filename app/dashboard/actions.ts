"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOrCreateProfile, requireUser } from "@/lib/session";
import { deleteStoredFile, readStoredFile, saveFile } from "@/lib/storage";
import { extractProfile } from "@/lib/ai/extract";
import { aiEnabled } from "@/lib/ai/gemini";
import { refreshEmbedding } from "@/lib/ai/embed";
import { editableProfileSchema, type EditableProfile } from "@/lib/profile-schema";
import { makeSlug, slugify } from "@/lib/slug";
import { SUBJECTS } from "@/lib/site";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain", "text/markdown"];

/** Every public surface that could show this profile. */
function revalidatePublic(slug: string) {
  revalidatePath("/");
  revalidatePath(`/students/${slug}`, "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
  revalidatePath("/api/profiles");
}

async function me() {
  const user = await requireUser();
  return getOrCreateProfile(user.id);
}

// ---------- Consent ----------

export async function setConsent(isPublic: boolean): Promise<ActionResult> {
  const p = await me();
  await db.profile.update({
    where: { id: p.id },
    data: { isPublic, consentAt: isPublic ? new Date() : null },
  });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return { ok: true, message: isPublic ? "Consent given — publish when you're ready." : "Your profile is now hidden from the public directory." };
}

// ---------- Uploads ----------

function checkFile(file: unknown): File | string {
  if (!(file instanceof File) || file.size === 0) return "Please choose a file.";
  if (file.size > MAX_BYTES) return "File is too large (max 4 MB).";
  if (!ALLOWED.includes(file.type)) return "Unsupported file type. Use PDF, PNG, JPG or TXT.";
  return file;
}

export async function uploadResume(form: FormData): Promise<ActionResult> {
  const p = await me();
  const file = checkFile(form.get("file"));
  if (typeof file === "string") return { ok: false, error: file };
  if (file.type !== "application/pdf" && !file.type.startsWith("image/")) return { ok: false, error: "Resume must be a PDF or an image." };
  const ref = await saveFile(`resumes/${p.id}/${file.name}`, Buffer.from(await file.arrayBuffer()), file.type);
  const old = p.uploads.filter((u) => u.kind === "RESUME");
  await db.$transaction([
    db.upload.deleteMany({ where: { id: { in: old.map((u) => u.id) } } }),
    db.upload.create({ data: { profileId: p.id, kind: "RESUME", url: ref, filename: file.name, mime: file.type } }),
  ]);
  await Promise.all(old.map((u) => u.url && deleteStoredFile(u.url)));
  revalidatePath("/dashboard");
  return { ok: true, message: "Resume uploaded." };
}

export async function addProjectMaterial(form: FormData): Promise<ActionResult> {
  const p = await me();
  const note = String(form.get("note") ?? "").trim().slice(0, 1500);
  let link = String(form.get("link") ?? "").trim().slice(0, 300);
  if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
  if (link) {
    try {
      new URL(link);
    } catch {
      return { ok: false, error: "That link doesn't look valid." };
    }
  }
  const raw = form.get("file");
  let fileData: { url: string; filename: string; mime: string } | null = null;
  if (raw instanceof File && raw.size > 0) {
    const file = checkFile(raw);
    if (typeof file === "string") return { ok: false, error: file };
    fileData = { url: await saveFile(`projects/${p.id}/${file.name}`, Buffer.from(await file.arrayBuffer()), file.type), filename: file.name, mime: file.type };
  }
  if (!note && !link && !fileData) return { ok: false, error: "Add a description, a link or a file." };
  if (p.uploads.filter((u) => u.kind === "PROJECT_FILE").length >= 10) return { ok: false, error: "You can add up to 10 project items." };
  await db.upload.create({ data: { profileId: p.id, kind: "PROJECT_FILE", note: note || null, link: link || null, ...fileData } });
  revalidatePath("/dashboard");
  return { ok: true, message: "Project added." };
}

export async function removeUpload(id: string): Promise<ActionResult> {
  const p = await me();
  const u = p.uploads.find((x) => x.id === id);
  if (!u) return { ok: false, error: "Not found." };
  await db.upload.delete({ where: { id } });
  if (u.url) await deleteStoredFile(u.url);
  revalidatePath("/dashboard");
  return { ok: true };
}

// ---------- AI generation ----------

export async function generateDraft(): Promise<ActionResult> {
  const p = await me();
  if (!aiEnabled) return { ok: false, error: "AI is not configured on this server (missing GEMINI_API_KEY)." };
  if (!p.uploads.length) return { ok: false, error: "Upload a resume or add at least one project first." };

  const files: Parameters<typeof extractProfile>[0]["files"] = [];
  for (const u of p.uploads) {
    if (!u.url || !u.mime) continue;
    try {
      files.push({ filename: u.filename ?? "file", mime: u.mime, bytes: await readStoredFile(u.url), label: u.kind === "RESUME" ? "resume" : `project file${u.note ? `: ${u.note}` : ""}` });
    } catch (e) {
      console.error("[generate] could not read upload", u.id, e);
    }
  }
  const notes = p.uploads.filter((u) => u.kind === "PROJECT_FILE" && (u.note || u.link) && !u.url).map((u) => ({ text: u.note ?? "", url: u.link }));
  // Notes attached to files are passed via the file label; links on file entries too:
  for (const u of p.uploads) if (u.kind === "PROJECT_FILE" && u.url && u.link) notes.push({ text: u.note ?? "", url: u.link });

  let ai;
  try {
    ai = await extractProfile({ files, notes });
  } catch (e) {
    console.error("[generate] failed", e);
    return { ok: false, error: "The AI couldn't read your materials this time. Try again, or fill in the form manually." };
  }

  const subjects = ai.subjects.filter((s) => (SUBJECTS as readonly string[]).includes(s));
  const wasPublished = p.status === "PUBLISHED";
  await db.$transaction([
    db.project.deleteMany({ where: { profileId: p.id } }),
    db.profile.update({
      where: { id: p.id },
      data: {
        name: ai.name || p.name,
        school: ai.school,
        grade: ai.grade,
        location: ai.location,
        contactEmail: ai.email || p.contactEmail,
        headline: ai.headline || null,
        bio: ai.bio || null,
        subjects,
        skills: ai.skills,
        links: ai.links,
        aiNotes: ai.warnings.join("\n") || null,
        generatedAt: new Date(),
        // A regenerated card must be reviewed again before it is public.
        status: "DRAFT",
        projects: {
          create: ai.items.map((x, i) => ({
            kind: x.kind,
            title: x.title,
            summary: x.summary,
            role: x.role,
            mentor: x.mentor,
            year: x.year,
            url: x.url && /^https?:\/\//.test(x.url) ? x.url : null,
            tags: x.tags,
            order: i,
          })),
        },
      },
    }),
  ]);
  if (wasPublished) revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: wasPublished
      ? "New draft generated. Your card is hidden until you review and publish again."
      : "Draft generated! Review every field below, then publish.",
  };
}

// ---------- Edit / publish ----------

export async function saveProfile(input: EditableProfile): Promise<ActionResult> {
  const p = await me();
  const parsed = editableProfileSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i?.path.join(" › ") || "Form"}: ${i?.message}` };
  }
  const d = parsed.data;
  const seen = new Set<string>();
  const skills = d.skills.filter((s) => !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
  await db.$transaction([
    db.project.deleteMany({ where: { profileId: p.id } }),
    db.profile.update({
      where: { id: p.id },
      data: {
        name: d.name,
        school: d.school,
        grade: d.grade,
        headline: d.headline,
        bio: d.bio,
        location: d.location,
        contactEmail: d.contactEmail,
        subjects: d.subjects.filter((s) => (SUBJECTS as readonly string[]).includes(s)),
        skills,
        links: d.links,
        showSchool: d.showSchool,
        showGrade: d.showGrade,
        showLocation: d.showLocation,
        showEmail: d.showEmail,
        showResume: d.showResume,
        projects: { create: d.projects.map((x, i) => ({ ...x, order: i })) },
      },
    }),
  ]);
  if (p.status === "PUBLISHED") {
    await refreshEmbedding(p.id);
    revalidatePublic(p.slug);
  }
  revalidatePath("/dashboard");
  return { ok: true, message: p.status === "PUBLISHED" ? "Saved — your public card is updated." : "Draft saved." };
}

export async function publishProfile(input: EditableProfile): Promise<ActionResult> {
  const saved = await saveProfile(input);
  if (!saved.ok) return saved;
  const p = await me();
  if (!p.isPublic) return { ok: false, error: "Turn on “Show my profile in the Buildemics public directory” first." };
  if (!p.headline) return { ok: false, error: "Add a headline before publishing." };
  // Give the profile a clean, name-based URL the first time it goes live.
  const slug = !p.publishedAt && !p.slug.startsWith(slugify(p.name)) ? makeSlug(p.name) : p.slug;
  await db.profile.update({
    where: { id: p.id },
    data: { status: "PUBLISHED", publishedAt: p.publishedAt ?? new Date(), slug },
  });
  await refreshEmbedding(p.id);
  revalidatePublic(slug);
  revalidatePath("/dashboard");
  return { ok: true, message: "Published! Your card is live in the directory." };
}

export async function unpublishProfile(): Promise<ActionResult> {
  const p = await me();
  await db.profile.update({ where: { id: p.id }, data: { status: "DRAFT" } });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return { ok: true, message: "Unpublished. Your card is no longer in the directory." };
}

export async function deleteMyProfile(): Promise<ActionResult> {
  const p = await me();
  await Promise.all(p.uploads.map((u) => u.url && deleteStoredFile(u.url)));
  await db.profile.delete({ where: { id: p.id } });
  revalidatePublic(p.slug);
  revalidatePath("/dashboard");
  return { ok: true, message: "Your profile and uploads were deleted." };
}
