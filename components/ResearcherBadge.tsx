export function ResearcherBadge({ programme, size = "sm" }: { programme?: string | null; size?: "sm" | "md" }) {
  return (
    <span
      title={programme ? `Completed ${programme} with Buildemics` : "Completed a Buildemics research programme"}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-lavender font-medium text-deep shadow-[inset_0_0_0_1px_var(--color-line-lilac)] [&>svg]:text-spark ${
        size === "md" ? "px-3 py-1 text-[13px]" : "px-2.5 py-0.5 text-[11.5px]"
      }`}
    >
      <svg viewBox="0 0 20 20" className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden fill="currentColor">
        <path d="M10 1.5l2.2 1.6 2.7-.1.9 2.6 2.2 1.6-.8 2.6.8 2.6-2.2 1.6-.9 2.6-2.7-.1L10 18.5l-2.2-1.6-2.7.1-.9-2.6-2.2-1.6.8-2.6-.8-2.6 2.2-1.6.9-2.6 2.7.1L10 1.5Zm-1.1 11.3 5-5-1.2-1.2-3.8 3.8-1.8-1.8L5.9 9.8l3 3Z" />
      </svg>
      Buildemics Researcher
    </span>
  );
}
