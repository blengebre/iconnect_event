import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await db.event.findMany({
    where: { isPublished: true },
    select: { slug: true, updatedAt: true },
    orderBy: { startsAt: "desc" },
    take: 1000,
  });

  return [
    { url: appUrl("/"), lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: appUrl("/explore"), lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    ...events.map((e) => ({
      url: appUrl(`/e/${e.slug}`),
      lastModified: e.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
