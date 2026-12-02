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

      <section className="relative overflow-hidden bg-gradient-to-br from-lilac via-[#7a4bdc] to-deep text-white">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/80">Buildemics Student Directory</p>
          <h1 className="mt-3 max-w-2xl text-[clamp(30px,4.6vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em]">
            School students doing real research.
          </h1>
          <p className="mt-4 max-w-xl text-[clamp(16px,1.3vw,19px)] leading-relaxed text-white/85">
            Browse the research, projects and skills of Buildemics students — many mentored by PhD researchers.
          </p>
          <form action="/" method="get" role="search" className="mt-8 flex max-w-2xl gap-2 rounded-full bg-white p-1.5 shadow-lg shadow-deep/20">
            <label htmlFor="q" className="sr-only">
              Search students
            </label>
            <input
              id="q"
              name="q"
              defaultValue={f.q}
              placeholder='Try "climate research" or "Python"'
              className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-[15.5px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {f.subject && <input type="hidden" name="subject" value={f.subject} />}
            {f.featured && <input type="hidden" name="featured" value="1" />}
            <button className="btn btn-primary px-5">Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Filters */}
        <div className="-mt-6 card relative space-y-3 p-4 sm:p-5">
          <FilterRow label="Subject">
            <Chip href={hrefWith(f, { subject: undefined })} active={!f.subject}>
              All
            </Chip>
            {facets.subjects.map((s) => (
              <Chip key={s.value} href={hrefWith(f, { subject: f.subject === s.value ? undefined : s.value })} active={f.subject === s.value}>
                {s.value}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="Skill">
            {facets.skills.map((s) => (
              <Chip key={s.value} href={hrefWith(f, { skill: f.skill === s.value ? undefined : s.value })} active={f.skill === s.value}>
                {s.value}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="More">
            <Chip href={hrefWith(f, { featured: f.featured ? undefined : "1" })} active={!!f.featured}>
              ★ Buildemics Researchers
            </Chip>
            <Chip href={hrefWith(f, { type: f.type === "research" ? undefined : "research" })} active={f.type === "research"}>
              Has research
            </Chip>
            <Chip href={hrefWith(f, { type: f.type === "project" ? undefined : "project" })} active={f.type === "project"}>
              Has projects
            </Chip>
            {facets.grades.map((g) => (
              <Chip key={g.value} href={hrefWith(f, { grade: f.grade === g.value ? undefined : g.value })} active={f.grade === g.value}>
                {g.value}
              </Chip>
            ))}
          </FilterRow>
        </div>

        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">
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
            <span className="ml-2 text-[15px] font-normal text-ink-muted">{result.total}</span>
          </h2>
          <div className="flex items-center gap-3 text-sm text-ink-muted">
            {(result.mode === "semantic" || result.mode === "closest") && <span className="chip">AI semantic search</span>}
            {active && (
              <Link href="/" className="font-medium text-spark hover:underline">
                Clear filters
              </Link>
            )}
          </div>
        </div>

        {result.profiles.length ? (
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.profiles.map((p) => (
              <li key={p.slug} className="min-w-0">
                <ProfileCard p={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 card p-10 text-center">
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
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">{label}</span>
      <div className="no-scrollbar -mr-4 flex flex-1 gap-1.5 overflow-x-auto pr-4 sm:mr-0 sm:flex-wrap sm:overflow-visible sm:pr-0">{children}</div>
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
        active ? "bg-spark text-white" : "bg-chalk text-ink-body hover:bg-lavender hover:text-deep"
      }`}
    >
      {children}
    </Link>
  );
}
