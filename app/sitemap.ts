import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { publicWhere } from "@/lib/visibility";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await db.profile.findMany({
    where: publicWhere,
    select: { slug: true, updatedAt: true, isFeatured: true },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
  });
  const latest = profiles.reduce((d, p) => (p.updatedAt > d ? p.updatedAt : d), new Date(0));
  return [
    { url: absoluteUrl("/"), lastModified: profiles.length ? latest : new Date(), changeFrequency: "daily", priority: 1 },
    ...profiles.map((p) => ({
      url: absoluteUrl(`/students/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.isFeatured ? 0.9 : 0.7,
      images: [absoluteUrl(`/students/${p.slug}/opengraph-image`)],
    })),
  ];
}
