export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-[-0.02em] text-ink ${className}`}>
      <svg viewBox="0 0 32 32" aria-hidden className="h-7 w-7">
        <defs>
          <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#BA8CEE" />
            <stop offset="1" stopColor="#2F1AA3" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#bm-g)" />
        <path d="M10 8h7.2c3.3 0 5.3 1.6 5.3 4.2 0 1.7-.9 2.9-2.4 3.4 1.9.4 3.1 1.8 3.1 3.8 0 2.9-2.2 4.6-5.8 4.6H10V8Zm4 6.4h2.6c1.2 0 1.9-.6 1.9-1.5s-.7-1.5-1.9-1.5H14v3Zm0 6.3h3c1.3 0 2-.6 2-1.6s-.7-1.6-2-1.6h-3v3.2Z" fill="#fff" />
      </svg>
      <span className="text-[17px]">
        Buildemics <span className="hidden font-medium text-ink-muted min-[420px]:inline">Students</span>
      </span>
    </span>
  );
}
