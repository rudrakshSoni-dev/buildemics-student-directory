import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { makeSlug } from "@/lib/slug";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();
  const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { role: true } });
  if (dbUser?.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** Every user gets exactly one (private, draft) profile row, created lazily. */
export async function getOrCreateProfile(userId: string) {
  const existing = await db.profile.findUnique({
    where: { userId },
    include: { projects: { orderBy: [{ kind: "asc" }, { order: "asc" }] }, uploads: { orderBy: { createdAt: "asc" } } },
  });
  if (existing) return existing;
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  return db.profile.create({
    data: { userId, name: user.name ?? "", slug: makeSlug(user.name || user.email.split("@")[0]!), contactEmail: user.email },
    include: { projects: true, uploads: true },
  });
}
