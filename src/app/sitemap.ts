import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { appUrl } from "@/lib/app-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const published = await prisma.portfolio.findMany({
    where: { status: "published" },
    select: { slug: true, publishedAt: true, updatedAt: true },
  });

  return [
    { url: appUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...published.map((p) => ({
      url: appUrl(`/u/${p.slug}`),
      // Draft autosaves bump updatedAt without changing the public page.
      lastModified: p.publishedAt ?? p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
