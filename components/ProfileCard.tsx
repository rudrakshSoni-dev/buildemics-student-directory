import Link from "next/link";
import type { PublicProfile } from "@/lib/visibility";
import { Avatar } from "@/components/Avatar";
import { ResearcherBadge } from "@/components/ResearcherBadge";

/**
 * Gallery-style card: a soft grey frame holding a white "preview sheet" of the
 * student's top work, with the name and details captioned underneath.
 */
export function ProfileCard({ p }: { p: PublicProfile }) {
  const top = p.research[0] ?? p.projects[0];
  const works = p.research.length + p.projects.length;
  return (
    <article className="group relative flex h-full flex-col">
      <div className="frame relative flex aspect-[3/2] min-h-[230px] flex-col p-4 group-hover:bg-lavender sm:p-5">
        <div className="flex min-h-0 flex-1 flex-col rounded-[4px] bg-white p-4 shadow-[var(--shadow-hairline)] transition duration-300 group-hover:-translate-y-1 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <Avatar name={p.name} size={40} />
            {p.isFeatured && <ResearcherBadge programme={p.programme} />}
          </div>
          {top ? (
            <div className="mt-auto min-w-0 pt-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                {top.kind === "RESEARCH" ? "Research" : "Project"}
                {works > 1 && <span className="normal-case tracking-normal"> · +{works - 1} more</span>}
              </p>
              <p className="mt-1 line-clamp-2 text-[17px] leading-snug tracking-[-0.015em] text-ink">{top.title}</p>
            </div>
          ) : (
            p.headline && <p className="mt-auto line-clamp-3 pt-3 text-[16px] leading-snug tracking-[-0.015em] text-ink">{p.headline}</p>
          )}
          {p.skills.length > 0 && (
            <p className="mt-2 truncate text-[12.5px] text-ink-muted">
              {p.skills.slice(0, 4).join(" · ")}
              {p.skills.length > 4 && ` +${p.skills.length - 4}`}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <h2 className="min-w-0 truncate text-[15px] font-medium">
          <Link
            href={`/students/${p.slug}`}
            className="after:absolute after:inset-0 after:rounded-[var(--radius-frame)] focus-visible:outline-none group-focus-within:text-spark group-hover:text-spark"
          >
            {p.name}
          </Link>
        </h2>
        {p.grade && <span className="shrink-0 text-[14px] text-ink-muted">{p.grade}</span>}
      </div>
      {top && p.headline && <p className="mt-0.5 line-clamp-1 text-[14px] text-ink-muted">{p.headline}</p>}
      {p.school && <p className="mt-0.5 truncate text-[13px] text-ink-muted/80">{p.school}</p>}
    </article>
  );
}
