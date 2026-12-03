import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { SITE_URL } from "@/lib/site";
import { getPublicSlugs } from "@/modules/content/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Cache Components 下先调用 connection()，避免 next build 预渲染时访问数据库。
  await connection();
  const { tools, topics } = await getPublicSlugs();

  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/directory`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/topics`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/feed`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4 },
    ...tools.map((tool) => ({
      url: `${SITE_URL}/tools/${tool.slug}`,
      lastModified: tool.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...topics.map((topic) => ({
      url: `${SITE_URL}/topics/${topic.slug}`,
      lastModified: topic.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
