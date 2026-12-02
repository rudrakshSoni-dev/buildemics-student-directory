"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function setFeatured(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const isFeatured = form.get("isFeatured") === "on";
  const programme = String(form.get("programme") ?? "").trim().slice(0, 80) || null;
  const p = await db.profile.update({ where: { id }, data: { isFeatured, programme } });
  revalidatePath("/");
  revalidatePath(`/students/${p.slug}`, "layout");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
  revalidatePath("/sitemap.xml");
  revalidatePath("/api/profiles");
  revalidatePath("/admin");
}
