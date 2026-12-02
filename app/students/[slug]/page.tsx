import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { ResearcherBadge } from "@/components/ResearcherBadge";
import { ShareButton } from "@/components/ShareButton";
import { getPublicProfile } from "@/lib/search";
import { jsonLdString, personJsonLd, profileDescription, profileUrl } from "@/lib/seo";
import type { PublicProject } from "@/lib/visibility";

// ISR: server-rendered HTML, cached, and revalidated on every edit/consent change.
export const revalidate = 3600;

export async function generateMetadata(props: PageProps<"/students/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPublicProfile(slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const description = profileDescription(p);
  return {
    title: `${p.name}${p.headline ? ` — ${p.headline}` : ""}`.slice(0, 90),
    description,
    alternates: { canonical: `/students/${p.slug}`, types: { "text/markdown": `/students/${p.slug}.md` } },
    openGraph: { type: "profile", title: p.name, description, url: `/students/${p.slug}` },
    twitter: { card: "summary_large_image", title: p.name, description },
    other: { "article:modified_time": p.updatedAt.toISOString() },
  };
}

export default async function ProfilePage(props: PageProps<"/students/[slug]">) {
  const { slug } = await props.params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();
  const url = profileUrl(p.slug);
  const meta = [p.grade, p.school, p.location].filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12" itemScope itemType="https://schema.org/Person">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(personJsonLd(p)) }} />

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-ink-muted">
        <Link href="/" className="hover:text-spark">
          Students
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <header className="card overflow-hidden">
        <div className={`h-24 sm:h-28 ${p.isFeatured ? "bg-gradient-to-r from-lilac to-deep" : "bg-lavender"}`} aria-hidden />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="rounded-full bg-white p-1.5 w-fit">
              <Avatar name={p.name} size={84} />
            </div>
            <ShareButton url={url} title={`${p.name} — Buildemics student`} text={p.headline ?? undefined} />
          </div>
          <h1 className="mt-4 text-[clamp(26px,3.6vw,38px)] font-semibold leading-tight" itemProp="name">
            {p.name}
          </h1>
          {p.headline && (
            <p className="mt-2 text-[17px] leading-relaxed text-ink-body" itemProp="description">
              {p.headline}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14.5px] text-ink-muted">
            {p.isFeatured && <ResearcherBadge programme={p.programme} size="md" />}
            {meta.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
          {p.isFeatured && p.programme && (
            <p className="mt-3 text-sm text-deep">Completed the {p.programme} research programme with a Buildemics PhD mentor.</p>
          )}
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-6">
          {p.bio && (
            <section className="card p-6 sm:p-7">
              <h2 className="text-lg font-semibold">About</h2>
              <p className="mt-3 leading-relaxed text-ink-body">{p.bio}</p>
            </section>
          )}
          {p.research.length > 0 && <WorkSection title="Research" items={p.research} />}
          {p.projects.length > 0 && <WorkSection title="Projects" items={p.projects} />}
        </div>

        <aside className="space-y-6">
          {p.subjects.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Subjects</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <li key={s}>
                    <Link href={`/?subject=${encodeURIComponent(s)}`} className="chip hover:bg-line-lilac">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.skills.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Skills</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <li key={s}>
                    <Link href={`/?skill=${encodeURIComponent(s)}`} className="chip hover:bg-line-lilac" itemProp="knowsAbout">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(p.links.length > 0 || p.email || p.resumeUrl) && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">Links</h2>
              <ul className="mt-3 space-y-2 text-[14.5px]">
                {p.links.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} rel="noopener noreferrer nofollow" target="_blank" className="font-medium text-spark hover:underline" itemProp="sameAs">
                      {l.label} ↗
                    </a>
                  </li>
                ))}
                {p.email && (
                  <li>
                    <a href={`mailto:${p.email}`} className="font-medium text-spark hover:underline">
                      {p.email}
                    </a>
                  </li>
                )}
                {p.resumeUrl && (
                  <li>
                    <a href={p.resumeUrl} className="font-medium text-spark hover:underline" target="_blank">
                      Resume (PDF) ↗
                    </a>
                  </li>
                )}
              </ul>
            </section>
          )}
          <p className="px-1 text-xs text-ink-muted">
            Last updated <time dateTime={p.updatedAt.toISOString()}>{p.updatedAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</time>.
            Published by the student with consent. <a href={`/students/${p.slug}.md`} className="underline">Markdown version</a>
          </p>
        </aside>
      </div>
    </article>
  );
}

function WorkSection({ title, items }: { title: string; items: PublicProject[] }) {
  return (
    <section className="card p-6 sm:p-7">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ol className="mt-4 space-y-5">
        {items.map((x) => (
          <li key={x.id} className="relative border-l-2 border-line-lilac pl-4">
            <h3 className="font-semibold leading-snug">
              {x.url ? (
                <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-spark">
                  {x.title} ↗
                </a>
              ) : (
                x.title
              )}
            </h3>
            <p className="mt-0.5 text-[13px] text-ink-muted">{[x.role, x.mentor && `Mentor: ${x.mentor}`, x.year].filter(Boolean).join(" · ")}</p>
            {x.summary && <p className="mt-2 leading-relaxed text-ink-body">{x.summary}</p>}
            {x.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {x.tags.map((t) => (
                  <span key={t} className="chip bg-chalk text-ink-body">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
