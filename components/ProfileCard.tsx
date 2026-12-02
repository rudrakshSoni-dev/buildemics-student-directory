import Link from "next/link";
import type { PublicProfile } from "@/lib/visibility";
import { Avatar } from "@/components/Avatar";
import { ResearcherBadge } from "@/components/ResearcherBadge";

export function ProfileCard({ p }: { p: PublicProfile }) {
  const meta = [p.grade, p.school].filter(Boolean).join(" · ");
  const top = p.research[0] ?? p.projects[0];
  return (
    <article className="group relative flex h-full flex-col card p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-hairline),var(--shadow-lift)]">
      <div className="flex items-start gap-3.5">
        <Avatar name={p.name} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold leading-snug">
            <Link href={`/students/${p.slug}`} className="after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none group-focus-within:text-spark">
              {p.name}
            </Link>
          </h2>
          {meta && <p className="mt-0.5 truncate text-[13.5px] text-ink-muted">{meta}</p>}
        </div>
      </div>
      {p.isFeatured && (
        <div className="mt-3">
          <ResearcherBadge programme={p.programme} />
        </div>
      )}
      {p.headline && <p className="mt-3 line-clamp-2 text-[14.5px] leading-relaxed text-ink-body">{p.headline}</p>}
      {top && (
        <p className="mt-3 line-clamp-1 rounded-xl bg-chalk px-3 py-2 text-[13px] text-ink-body">
          <span className="font-semibold text-deep">{top.kind === "RESEARCH" ? "Research" : "Project"}:</span> {top.title}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {p.skills.slice(0, 4).map((s) => (
          <span key={s} className="chip">
            {s}
          </span>
        ))}
        {p.skills.length > 4 && <span className="chip bg-chalk text-ink-muted">+{p.skills.length - 4}</span>}
      </div>
    </article>
  );
}
