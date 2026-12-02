import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AuthNav } from "@/components/AuthNav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Buildemics student directory home" className="rounded-xl">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 text-[15px]">
          <Link href="/" className="hidden rounded-full px-3.5 py-2 font-medium hover:bg-lavender sm:inline-block">
            Directory
          </Link>
          <a href="https://buildemics.com" className="hidden rounded-full px-3.5 py-2 font-medium hover:bg-lavender md:inline-block">
            Buildemics.com
          </a>
          <AuthNav />
        </nav>
      </div>
    </header>
  );
}
