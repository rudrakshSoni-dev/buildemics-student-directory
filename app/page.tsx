import Link from "next/link";
import { ProfileCard } from "@/components/ProfileCard";
import { getFacets, searchDirectory, type DirectoryFilters } from "@/lib/search";
import { directoryJsonLd, jsonLdString } from "@/lib/seo";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function parseFilters(sp: SP): DirectoryFilters {
  const type = one(sp.type);
  return {
    q: one(sp.q),
    skill: one(sp.skill),
    subject: one(sp.subject),
    grade: one(sp.grade),
    type: type === "research" || type === "project" ? type : undefined,
    featured: one(sp.featured) === "1",
    page: Number(one(sp.page)) || 1,
  };
}

function hrefWith(f: DirectoryFilters, patch: Partial<Record<keyof DirectoryFilters, string | undefined>>) {
  const params = new URLSearchParams();
  const merged: Record<string, string | undefined> = {
    q: f.q,
    subject: f.subject,
    skill: f.skill,
    grade: f.grade,
    type: f.type,
    featured: f.featured ? "1" : undefined,
    page: undefined,
    ...patch,
  };
  for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
  const s = params.toString();
  return s ? `/?${s}` : "/";
}

export async function generateMetadata(props: PageProps<"/">) {
  const f = parseFilters(await props.searchParams);
  const filtered = Boolean(f.q || f.skill || f.subject || f.grade || f.type || f.featured || (f.page ?? 1) > 1);
  return {
    // Canonicalise filtered/paginated views to the main directory.
    alternates: { canonical: "/" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function DirectoryPage(props: PageProps<"/">) {
  const f = parseFilters(await props.searchParams);
  const [result, facets] = await Promise.all([searchDirectory(f), getFacets()]);
  const active = Boolean(f.q || f.skill || f.subject || f.grade || f.type || f.featured);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(directoryJsonLd(result.profiles)) }} />

      <section className="border-b border-line">
        <div className="mx-auto max-w-3xl px-4 pb-12 pt-12 sm:px-8 sm:pb-16 sm:pt-20">
          <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-spark">Buildemics Student Directory</p>
          <h1 className="display mt-4 text-[clamp(36px,5.4vw,64px)]">School students doing real research.</h1>
          <p className="mt-5 max-w-xl text-[clamp(16px,1.3vw,18px)] leading-relaxed text-ink-muted">
            Browse the research, projects and skills of Buildemics students — many mentored by PhD researchers.
          </p>
          <form action="/" method="get" role="search" className="mt-9 flex max-w-2xl gap-2 rounded-full bg-chalk p-1.5 shadow-[var(--shadow-hairline)] focus-within:shadow-[inset_0_0_0_2px_var(--color-spark)]">
            <label htmlFor="q" className="sr-only">
              Search students
            </label>
            <svg viewBox="0 0 20 20" aria-hidden className="ml-3 h-5 w-5 shrink-0 self-center text-ink-muted" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="9" cy="9" r="6" />
              <path d="m13.5 13.5 4 4" strokeLinecap="round" />
            </svg>
            <input
              id="q"
              name="q"
              defaultValue={f.q}
              placeholder='Try "climate research" or "Python"'
              className="min-w-0 flex-1 bg-transparent px-1 text-[15.5px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {f.subject && <input type="hidden" name="subject" value={f.subject} />}
            {f.featured && <input type="hidden" name="featured" value="1" />}
            <button className="btn btn-primary px-5">Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Filters: plain text links, gallery-index style */}
        <div className="mx-auto max-w-3xl space-y-5 border-b border-line py-8 sm:px-8">
          <FilterRow label="Subjects">
            {facets.subjects.map((s) => (
              <FilterLink key={s.value} href={hrefWith(f, { subject: f.subject === s.value ? undefined : s.value })} active={f.subject === s.value}>
                {s.value}
              </FilterLink>
            ))}
          </FilterRow>
          <FilterRow label="Skills">
            {facets.skills.map((s) => (
              <FilterLink key={s.value} href={hrefWith(f, { skill: f.skill === s.value ? undefined : s.value })} active={f.skill === s.value}>
                {s.value}
              </FilterLink>
            ))}
          </FilterRow>
          <FilterRow label="More">
            <FilterLink href={hrefWith(f, { featured: f.featured ? undefined : "1" })} active={!!f.featured}>
              Buildemics Researchers
            </FilterLink>
            <FilterLink href={hrefWith(f, { type: f.type === "research" ? undefined : "research" })} active={f.type === "research"}>
              Has research
            </FilterLink>
            <FilterLink href={hrefWith(f, { type: f.type === "project" ? undefined : "project" })} active={f.type === "project"}>
              Has projects
            </FilterLink>
            {facets.grades.map((g) => (
              <FilterLink key={g.value} href={hrefWith(f, { grade: f.grade === g.value ? undefined : g.value })} active={f.grade === g.value}>
                {g.value}
              </FilterLink>
            ))}
          </FilterRow>
          {active && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {f.q && <ActivePill href={hrefWith(f, { q: undefined })}>“{f.q}”</ActivePill>}
              {f.subject && <ActivePill href={hrefWith(f, { subject: undefined })}>{f.subject}</ActivePill>}
              {f.skill && <ActivePill href={hrefWith(f, { skill: undefined })}>{f.skill}</ActivePill>}
              {f.featured && <ActivePill href={hrefWith(f, { featured: undefined })}>Buildemics Researchers</ActivePill>}
              {f.type && <ActivePill href={hrefWith(f, { type: undefined })}>{f.type === "research" ? "Has research" : "Has projects"}</ActivePill>}
              {f.grade && <ActivePill href={hrefWith(f, { grade: undefined })}>{f.grade}</ActivePill>}
              <Link href="/" className="ml-1 text-[14px] text-ink-muted underline-offset-4 hover:text-spark hover:underline">
                Clear filters
              </Link>
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="display text-[clamp(24px,2.6vw,32px)]">
            {f.q && result.mode === "closest" ? (
              <>
                No direct matches for <span className="text-spark">“{f.q}”</span> — closest profiles
              </>
            ) : f.q ? (
              <>
                Results for <span className="text-spark">“{f.q}”</span>
              </>
            ) : f.featured ? (
              "Buildemics Researchers"
            ) : (
              "All students"
            )}
            <span className="ml-3 align-middle text-[15px] tracking-normal text-ink-muted">{result.total}</span>
          </h2>
          {(result.mode === "semantic" || result.mode === "closest") && <span className="chip">AI semantic search</span>}
        </div>

        {result.profiles.length ? (
          <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {result.profiles.map((p) => (
              <li key={p.slug} className="min-w-0">
                <ProfileCard p={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="frame mt-6 p-12 text-center">
            <p className="text-lg font-semibold">No students match that yet.</p>
            <p className="mt-1 text-ink-muted">Try a broader search or clear the filters.</p>
            <Link href="/" className="btn btn-outline mt-5">
              Show everyone
            </Link>
          </div>
        )}

        {result.pageCount > 1 && (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
            {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={hrefWith(f, { page: n === 1 ? undefined : String(n) })}
                aria-current={n === result.page ? "page" : undefined}
                className={`btn h-10 w-10 p-0 ${n === result.page ? "btn-primary" : "btn-ghost"}`}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
      <span className="w-20 shrink-0 pt-1 text-[13px] text-ink-muted">{label}</span>
      <div className="no-scrollbar -mx-4 flex flex-1 gap-x-5 gap-y-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">{children}</div>
    </div>
  );
}

function FilterLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-pressed={active}
      className={`shrink-0 whitespace-nowrap text-[17px] tracking-[-0.01em] transition-colors sm:text-[18px] ${
        active ? "text-spark" : "text-ink hover:text-ink-muted"
      }`}
    >
      {children}
    </Link>
  );
}

function ActivePill({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={`Remove filter ${typeof children === "string" ? children : ""}`.trim()}
      className="inline-flex items-center gap-1.5 rounded-full bg-chalk px-3 py-1 text-[14px] text-ink shadow-[var(--shadow-hairline)] hover:bg-lavender"
    >
      {children}
      <span aria-hidden className="text-ink-muted">×</span>
    </Link>
  );
}
