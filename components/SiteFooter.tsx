import Link from "next/link";
import { Logo } from "@/components/Logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-start sm:justify-between sm:px-8">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-ink-muted">
            Buildemics pairs school students with PhD mentors for real research. Profiles appear here only when a student opts in.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-ink-body">
          <Link href="/" className="hover:text-spark">Directory</Link>
          <Link href="/?featured=1" className="hover:text-spark">Buildemics Researchers</Link>
          <Link href="/signup" className="hover:text-spark">Create your profile</Link>
          <a href="https://buildemics.com" className="hover:text-spark">buildemics.com</a>
          <a href="/llms.txt" className="hover:text-spark">llms.txt</a>
          <a href="/sitemap.xml" className="hover:text-spark">Sitemap</a>
        </nav>
      </div>
    </footer>
  );
}
