"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";

/** Client-side so public pages stay statically cacheable. */
export function AuthNav() {
  const { data, status, update } = useSession();
  const pathname = usePathname();
  // Logins happen in Server Actions, so refresh the client session after navigations.
  useEffect(() => {
    if (status !== "loading") update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  if (status === "loading") return <span className="h-10 w-28 animate-pulse rounded-full bg-lavender" aria-hidden />;
  if (!data?.user)
    return (
      <>
        <Link href="/login" className="btn btn-ghost">
          Log in
        </Link>
        <Link href="/signup" className="btn btn-primary">
          Create profile
        </Link>
      </>
    );
  return (
    <>
      {data.user.role === "ADMIN" && (
        <Link href="/admin" className="btn btn-ghost hidden sm:inline-flex">
          Admin
        </Link>
      )}
      <Link href="/dashboard" className="btn btn-outline">
        My profile
      </Link>
      <button onClick={() => signOut({ callbackUrl: "/" })} className="btn btn-ghost hidden sm:inline-flex">
        Log out
      </button>
    </>
  );
}
