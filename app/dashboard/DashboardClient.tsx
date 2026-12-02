"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ProfileCard } from "@/components/ProfileCard";
import type { EditableProfile } from "@/lib/profile-schema";
import { GRADES, SUBJECTS } from "@/lib/site";
import type { PublicProfile } from "@/lib/visibility";
import {
  addProjectMaterial,
  deleteMyProfile,
  generateDraft,
  publishProfile,
  removeUpload,
  saveProfile,
  setConsent,
  unpublishProfile,
  uploadResume,
  type ActionResult,
} from "./actions";

type FormProject = { kind: "RESEARCH" | "PROJECT"; title: string; summary: string; role: string; mentor: string; year: string; url: string; tags: string[] };
type FormProfile = Omit<EditableProfile, "projects" | "school" | "grade" | "headline" | "bio" | "location" | "contactEmail"> & {
  school: string;
  grade: string;
  headline: string;
  bio: string;
  location: string;
  contactEmail: string;
  links: { label: string; url: string }[];
  projects: FormProject[];
};

export type DashboardData = {
  slug: string;
  isPublic: boolean;
  consentAt: string | null;
  status: "DRAFT" | "PUBLISHED";
  isFeatured: boolean;
  programme: string | null;
  aiNotes: string | null;
  generatedAt: string | null;
  aiEnabled: boolean;
  uploads: { id: string; kind: "RESUME" | "PROJECT_FILE"; filename: string | null; mime: string | null; note: string | null; link: string | null; hasFile: boolean }[];
  profile: FormProfile;
};

type Toast = { kind: "ok" | "error"; text: string } | null;

export function DashboardClient({ data }: { data: DashboardData }) {
  const [form, setForm] = useState<FormProfile>(data.profile);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  const update = <K extends keyof FormProfile>(k: K, v: FormProfile[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };

  function run(label: string, fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) {
    setBusy(label);
    startTransition(async () => {
      try {
        const r = await fn();
        setToast(r.ok ? { kind: "ok", text: r.message ?? "Done." } : { kind: "error", text: r.error });
        if (r.ok && (label === "save" || label === "publish")) setDirty(false);
        after?.(r);
      } catch {
        setToast({ kind: "error", text: "Something went wrong. Please try again." });
      } finally {
        setBusy(null);
      }
    });
  }

  const published = data.status === "PUBLISHED";
  const live = published && data.isPublic;
  const hasMaterials = data.uploads.length > 0;
  const hasDraft = Boolean(data.generatedAt || form.headline || form.projects.length);

  const preview: PublicProfile = {
    slug: data.slug,
    name: form.name || "Your name",
    headline: form.headline || "Your headline appears here",
    bio: form.bio || null,
    school: form.showSchool ? form.school || null : null,
    grade: form.showGrade ? form.grade || null : null,
    location: form.showLocation ? form.location || null : null,
    email: null,
    resumeUrl: null,
    subjects: form.subjects,
    skills: form.skills,
    links: [],
    isFeatured: data.isFeatured,
    programme: data.programme,
    research: form.projects.filter((p) => p.kind === "RESEARCH").map(toPub),
    projects: form.projects.filter((p) => p.kind === "PROJECT").map(toPub),
    updatedAt: new Date(),
    publishedAt: null,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold">My directory profile</h1>
          <p className="mt-1 text-ink-muted">Upload your work, let AI draft your card, review it, then publish.</p>
        </div>
        <StatusPill live={live} published={published} isPublic={data.isPublic} slug={data.slug} />
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-[14.5px] ${toast.kind === "ok" ? "bg-lavender text-deep" : "bg-red-50 text-red-700"}`}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss" className="font-semibold">
            ×
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Step 1: consent */}
          <Step n={1} title="Consent" done={data.isPublic}>
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block font-semibold">Show my profile in the Buildemics public directory</span>
                <span className="mt-1 block text-[14px] text-ink-muted">
                  Nothing is public without this. When on, your published card and profile page can be seen by anyone, including search engines and AI
                  assistants. You can turn it off at any time — your page disappears immediately.
                </span>
                {data.consentAt && data.isPublic && (
                  <span className="mt-1 block text-[12.5px] text-ink-muted">Consent given {new Date(data.consentAt).toLocaleString("en-IN")}</span>
                )}
              </span>
              <Toggle checked={data.isPublic} disabled={busy === "consent"} onChange={(v) => run("consent", () => setConsent(v))} label="Public directory consent" />
            </label>
          </Step>

          {/* Step 2: materials */}
          <Step n={2} title="Upload your resume and projects" done={hasMaterials}>
            <Materials uploads={data.uploads} busy={busy} run={run} />
          </Step>

          {/* Step 3: AI */}
          <Step n={3} title="Generate your card with AI" done={Boolean(data.generatedAt)}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[14.5px] text-ink-muted">
                Gemini reads your resume and projects and drafts a structured profile. It only uses facts from your files — you review everything before
                it goes live.
              </p>
              <button
                className="btn btn-primary shrink-0"
                disabled={!hasMaterials || pending || !data.aiEnabled}
                onClick={() => run("generate", generateDraft)}
              >
                {busy === "generate" ? (
                  <>
                    <Spinner /> Reading your files…
                  </>
                ) : data.generatedAt ? (
                  "Regenerate with AI"
                ) : (
                  "✨ Generate with AI"
                )}
              </button>
            </div>
            {!data.aiEnabled && <p className="mt-2 text-sm text-red-700">AI is not configured on this deployment.</p>}
            {dirty && hasDraft && <p className="mt-2 text-[13px] text-amber-700">Heads up: regenerating replaces your unsaved edits below.</p>}
            {data.aiNotes && (
              <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-[14px] text-amber-900">
                <p className="font-semibold">Things the AI couldn’t confirm — please check:</p>
                <ul className="mt-1 list-disc pl-5">
                  {data.aiNotes.split("\n").map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </Step>

          {/* Step 4: edit */}
          <Step n={4} title="Review and edit" done={hasDraft && !dirty}>
            <Editor form={form} update={update} />
          </Step>

          {/* Step 5: privacy */}
          <Step n={5} title="Privacy" done>
            <p className="mb-3 text-[14px] text-ink-muted">Choose what appears publicly. Hidden fields are removed from your page, search results, structured data and AI feeds.</p>
            <div className="divide-y divide-line">
              <PrivacyRow label="Show my school" checked={form.showSchool} onChange={(v) => update("showSchool", v)} />
              <PrivacyRow label="Show my grade" checked={form.showGrade} onChange={(v) => update("showGrade", v)} />
              <PrivacyRow label="Show my location" checked={form.showLocation} onChange={(v) => update("showLocation", v)} />
              <PrivacyRow label="Show my contact email" checked={form.showEmail} onChange={(v) => update("showEmail", v)} />
              <PrivacyRow
                label="Let visitors open my resume PDF"
                checked={form.showResume}
                onChange={(v) => update("showResume", v)}
                hint="Your resume is stored privately and is only served if this is on."
              />
            </div>
          </Step>
        </div>

        {/* Sidebar: preview + publish */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">Live card preview</p>
          <div className="pointer-events-none">
            <ProfileCard p={preview} />
          </div>
          <div className="card space-y-3 p-5">
            <p className="font-semibold">Step 6 · Publish</p>
            {!data.isPublic && <p className="text-[13.5px] text-ink-muted">Give consent in step 1 to publish.</p>}
            <button className="btn btn-outline w-full" disabled={pending} onClick={() => run("save", () => saveProfile(toInput(form)))}>
              {busy === "save" ? <Spinner /> : null} Save {published ? "changes" : "draft"}
            </button>
            {!published ? (
              <button className="btn btn-primary w-full" disabled={pending || !data.isPublic} onClick={() => run("publish", () => publishProfile(toInput(form)))}>
                {busy === "publish" ? <Spinner /> : null} Publish to directory
              </button>
            ) : (
              <>
                <Link href={`/students/${data.slug}`} target="_blank" className="btn btn-primary w-full">
                  View public page ↗
                </Link>
                <button className="btn btn-ghost w-full" disabled={pending} onClick={() => run("unpublish", unpublishProfile)}>
                  Unpublish
                </button>
              </>
            )}
            {dirty && <p className="text-center text-[12.5px] text-amber-700">You have unsaved changes.</p>}
          </div>
          <DeleteProfile disabled={pending} onConfirm={() => run("delete", deleteMyProfile, () => location.reload())} />
        </aside>
      </div>
    </div>
  );
}

const toPub = (p: FormProject, i: number) => ({ ...p, id: String(i), role: p.role || null, mentor: p.mentor || null, year: p.year || null, url: p.url || null });

function toInput(f: FormProfile): EditableProfile {
  return { ...f, projects: f.projects.map((p) => ({ ...p })) };
}

// ---------- Pieces ----------

function DeleteProfile({ onConfirm, disabled }: { onConfirm: () => void; disabled: boolean }) {
  const [armed, setArmed] = useState(false);
  if (!armed)
    return (
      <button className="w-full text-center text-[13px] text-ink-muted underline hover:text-red-700" onClick={() => setArmed(true)}>
        Delete my profile and files
      </button>
    );
  return (
    <div className="rounded-2xl bg-red-50 p-3 text-center text-[13px] text-red-800">
      <p>Permanently delete your profile and all uploaded files? This can’t be undone.</p>
      <div className="mt-2 flex justify-center gap-2">
        <button className="btn bg-red-600 py-1.5 text-[13px] text-white hover:bg-red-700" disabled={disabled} onClick={onConfirm}>
          Yes, delete
        </button>
        <button className="btn btn-ghost py-1.5 text-[13px]" onClick={() => setArmed(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function StatusPill({ live, published, isPublic, slug }: { live: boolean; published: boolean; isPublic: boolean; slug: string }) {
  if (live)
    return (
      <Link href={`/students/${slug}`} className="inline-flex items-center gap-2 self-start rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-700">
        <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live in directory
      </Link>
    );
  return (
    <span className="inline-flex items-center gap-2 self-start rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-ink-muted shadow-[var(--shadow-hairline)]">
      <span className="h-2 w-2 rounded-full bg-ink-muted/50" /> {published && !isPublic ? "Hidden (no consent)" : "Private draft"}
    </span>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 text-[17px] font-semibold">
        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] ${done ? "bg-spark text-white" : "bg-lavender text-deep"}`}>{done ? "✓" : n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        onChange(!checked);
      }}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-spark" : "bg-line"} disabled:opacity-60`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

function PrivacyRow({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span>
        <span className="text-[15px] font-medium">{label}</span>
        {hint && <span className="block text-[12.5px] text-ink-muted">{hint}</span>}
      </span>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />;
}

function Materials({
  uploads,
  busy,
  run,
}: {
  uploads: DashboardData["uploads"];
  busy: string | null;
  run: (label: string, fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) => void;
}) {
  const resume = uploads.find((u) => u.kind === "RESUME");
  const projects = uploads.filter((u) => u.kind === "PROJECT_FILE");
  const projectForm = useRef<HTMLFormElement>(null);
  return (
    <div className="space-y-5">
      <div>
        <p className="label">Resume (PDF or image, max 4 MB)</p>
        {resume ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-chalk px-4 py-3">
            <a href={`/api/files/${resume.id}`} target="_blank" className="truncate text-[14.5px] font-medium text-spark hover:underline">
              📄 {resume.filename}
            </a>
            <button className="text-sm text-ink-muted hover:text-red-700" onClick={() => run("rm", () => removeUpload(resume.id))}>
              Remove
            </button>
          </div>
        ) : null}
        <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line-lilac bg-lavender/50 px-4 py-6 text-center transition hover:bg-lavender">
          <span className="font-semibold text-deep">{busy === "resume" ? "Uploading…" : resume ? "Replace resume" : "Upload your resume"}</span>
          <span className="mt-1 text-[13px] text-ink-muted">Messy, multi-column or scanned resumes are fine.</span>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const fd = new FormData();
              fd.set("file", file);
              run("resume", () => uploadResume(fd));
              e.target.value = "";
            }}
          />
        </label>
        <p className="mt-2 text-[12.5px] text-ink-muted">
          No resume handy? Download a sample to try:{" "}
          <a href="/samples/priya-nair-resume.pdf" download className="font-medium text-spark hover:underline">clean PDF</a> ·{" "}
          <a href="/samples/messy-scanned-resume.pdf" download className="font-medium text-spark hover:underline">messy scanned PDF</a>
        </p>
      </div>

      <div>
        <p className="label">Projects — add links, files or short descriptions</p>
        {projects.length > 0 && (
          <ul className="mb-3 space-y-2">
            {projects.map((u) => (
              <li key={u.id} className="flex items-start justify-between gap-3 rounded-2xl bg-chalk px-4 py-3 text-[14px]">
                <div className="min-w-0">
                  {u.note && <p className="line-clamp-2 text-ink-body">{u.note}</p>}
                  <p className="truncate text-[13px] text-ink-muted">
                    {u.link && (
                      <a href={u.link} target="_blank" rel="noopener noreferrer" className="text-spark hover:underline">
                        🔗 {u.link}
                      </a>
                    )}
                    {u.hasFile && (
                      <a href={`/api/files/${u.id}`} target="_blank" className="ml-2 text-spark hover:underline">
                        📎 {u.filename}
                      </a>
                    )}
                  </p>
                </div>
                <button className="shrink-0 text-sm text-ink-muted hover:text-red-700" onClick={() => run("rm", () => removeUpload(u.id))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          ref={projectForm}
          className="space-y-2.5 rounded-2xl p-4 shadow-[var(--shadow-hairline)]"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            run("project", () => addProjectMaterial(fd), (r) => r.ok && projectForm.current?.reset());
          }}
        >
          <textarea name="note" rows={2} maxLength={1500} placeholder="e.g. Built a low-cost air-quality sensor with Arduino and logged 3 months of data at my school." className="field" />
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input name="link" placeholder="Link (GitHub, demo, paper…)" className="field" />
            <input name="file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp,text/plain" className="field text-[13px] file:mr-2 file:rounded-full file:border-0 file:bg-lavender file:px-3 file:py-1 file:text-deep" />
          </div>
          <button className="btn btn-outline" disabled={busy === "project"}>
            {busy === "project" ? "Adding…" : "+ Add project"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Editor({ form, update }: { form: FormProfile; update: <K extends keyof FormProfile>(k: K, v: FormProfile[K]) => void }) {
  const setProject = (i: number, patch: Partial<FormProject>) => update("projects", form.projects.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" value={form.name} onChange={(v) => update("name", v)} required />
        <Field label="Location" value={form.location} onChange={(v) => update("location", v)} placeholder="City, Country" />
        <Field label="School" value={form.school} onChange={(v) => update("school", v)} />
        <div>
          <label className="label" htmlFor="grade">Grade</label>
          <input id="grade" list="grades" value={form.grade} onChange={(e) => update("grade", e.target.value)} className="field" />
          <datalist id="grades">
            {GRADES.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>
      </div>
      <Field label="Headline" value={form.headline} onChange={(v) => update("headline", v)} max={140} placeholder="Grade 11 student researching microplastics in urban lakes" />
      <div>
        <label className="label" htmlFor="bio">About</label>
        <textarea id="bio" rows={4} maxLength={800} value={form.bio} onChange={(e) => update("bio", e.target.value)} className="field" />
      </div>
      <Field label="Contact email" type="email" value={form.contactEmail} onChange={(v) => update("contactEmail", v)} hint="Hidden unless you turn it on under Privacy." />

      <div>
        <p className="label">Subjects (up to 4)</p>
        <div className="flex flex-wrap gap-1.5">
          {SUBJECTS.map((s) => {
            const on = form.subjects.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => update("subjects", on ? form.subjects.filter((x) => x !== s) : form.subjects.length < 4 ? [...form.subjects, s] : form.subjects)}
                className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${on ? "bg-spark text-white" : "bg-chalk text-ink-body hover:bg-lavender"}`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <TagInput label="Skills" values={form.skills} onChange={(v) => update("skills", v)} max={15} placeholder="Type a skill and press Enter" />

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="label mb-0">Research & projects</p>
          <div className="flex gap-2">
            <button type="button" className="text-[13px] font-semibold text-spark" onClick={() => update("projects", [...form.projects, blankProject("RESEARCH")])}>
              + Research
            </button>
            <button type="button" className="text-[13px] font-semibold text-spark" onClick={() => update("projects", [...form.projects, blankProject("PROJECT")])}>
              + Project
            </button>
          </div>
        </div>
        {form.projects.length === 0 && <p className="rounded-2xl bg-chalk px-4 py-3 text-[14px] text-ink-muted">No items yet — generate with AI or add one.</p>}
        <ol className="space-y-3">
          {form.projects.map((p, i) => (
            <li key={i} className="space-y-2.5 rounded-2xl p-4 shadow-[var(--shadow-hairline)]">
              <div className="flex items-center gap-2">
                <select value={p.kind} onChange={(e) => setProject(i, { kind: e.target.value as FormProject["kind"] })} className="field w-auto py-1.5 text-[13px] font-semibold">
                  <option value="RESEARCH">Research</option>
                  <option value="PROJECT">Project</option>
                </select>
                <input value={p.title} onChange={(e) => setProject(i, { title: e.target.value })} placeholder="Title" aria-label="Title" className="field font-semibold" />
                <button type="button" aria-label="Move up" disabled={i === 0} className="px-1 text-ink-muted disabled:opacity-30" onClick={() => update("projects", swap(form.projects, i, i - 1))}>
                  ↑
                </button>
                <button type="button" aria-label="Remove" className="px-1 text-ink-muted hover:text-red-700" onClick={() => update("projects", form.projects.filter((_, j) => j !== i))}>
                  ✕
                </button>
              </div>
              <textarea value={p.summary} rows={2} onChange={(e) => setProject(i, { summary: e.target.value })} placeholder="What did you do, and what came of it?" aria-label="Summary" className="field" />
              <div className="grid gap-2 sm:grid-cols-4">
                <input value={p.role} onChange={(e) => setProject(i, { role: e.target.value })} placeholder="Role" aria-label="Role" className="field text-[14px]" />
                <input value={p.mentor} onChange={(e) => setProject(i, { mentor: e.target.value })} placeholder="Mentor" aria-label="Mentor" className="field text-[14px]" />
                <input value={p.year} onChange={(e) => setProject(i, { year: e.target.value })} placeholder="Year" aria-label="Year" className="field text-[14px]" />
                <input value={p.url} onChange={(e) => setProject(i, { url: e.target.value })} placeholder="Link" aria-label="Link" className="field text-[14px]" />
              </div>
              <TagInput label="Tags" values={p.tags} onChange={(v) => setProject(i, { tags: v })} max={6} placeholder="Add tag" compact />
            </li>
          ))}
        </ol>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="label mb-0">Links</p>
          <button type="button" className="text-[13px] font-semibold text-spark" onClick={() => update("links", [...form.links, { label: "", url: "" }])}>
            + Link
          </button>
        </div>
        <div className="space-y-2">
          {form.links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <input value={l.label} onChange={(e) => update("links", form.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Label" aria-label="Link label" className="field w-32 sm:w-40" />
              <input value={l.url} onChange={(e) => update("links", form.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" aria-label="Link URL" className="field" />
              <button type="button" aria-label="Remove link" className="px-2 text-ink-muted hover:text-red-700" onClick={() => update("links", form.links.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const blankProject = (kind: FormProject["kind"]): FormProject => ({ kind, title: "", summary: "", role: "", mentor: "", year: "", url: "", tags: [] });
function swap<T>(arr: T[], a: number, b: number) {
  const c = [...arr];
  [c[a], c[b]] = [c[b]!, c[a]!];
  return c;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  max,
  hint,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  max?: number;
  hint?: string;
  required?: boolean;
}) {
  const id = label.toLowerCase().replace(/\W+/g, "-");
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
        {max && <span className="float-right font-normal text-ink-muted">{value.length}/{max}</span>}
      </label>
      <input id={id} type={type} value={value} maxLength={max} required={required} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field" />
      {hint && <p className="mt-1 text-[12.5px] text-ink-muted">{hint}</p>}
    </div>
  );
}

function TagInput({ label, values, onChange, max, placeholder, compact }: { label: string; values: string[]; onChange: (v: string[]) => void; max: number; placeholder: string; compact?: boolean }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...values];
    for (const p of parts) if (next.length < max && !next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next);
    setDraft("");
  };
  return (
    <div>
      {!compact && <p className="label">{label}</p>}
      <div className="field flex flex-wrap items-center gap-1.5 py-2">
        {values.map((v) => (
          <span key={v} className="chip gap-1">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="text-deep/60 hover:text-deep">
              ×
            </button>
          </span>
        ))}
        {values.length < max && (
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                add();
              } else if (e.key === "Backspace" && !draft && values.length) onChange(values.slice(0, -1));
            }}
            onBlur={() => draft && add()}
            placeholder={values.length ? "" : placeholder}
            aria-label={label}
            className="min-w-[120px] flex-1 bg-transparent text-[14px] focus:outline-none"
          />
        )}
      </div>
    </div>
  );
}
