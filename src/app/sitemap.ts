import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { SITE_URL } from "@/lib/site";
import { getPublicSlugs } from "@/modules/content/queries";

/**
 * sitemap 每次请求时现算。先调用 connection() 声明"请求到来时才执行"，
 * 构建阶段不碰数据库，也就不会把某个环境的条目烤进镜像里。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { tools, topics } = await getPublicSlugs();

  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/directory`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/topics`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/feed`, changeFrequency: "hourly", priority: 0.8 },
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
