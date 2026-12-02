import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AuthNav } from "@/components/AuthNav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="Buildemics student directory home" className="flex w-fit items-center rounded-xl">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-[15px] text-ink-body md:flex">
          <Link href="/" className="transition-colors hover:text-spark">
            Directory
          </Link>
          <Link href="/?featured=1" className="transition-colors hover:text-spark">
            Researchers
          </Link>
          <a href="https://buildemics.com" className="transition-colors hover:text-spark">
            Buildemics.com
          </a>
        </nav>
        <div className="flex items-center justify-end gap-1">
          <AuthNav />
        </div>
      </div>
    </header>
  );
}
