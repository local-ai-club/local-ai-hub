import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";

import { feedItems, sources, tools, topics, type Database } from "@/db";
import { formatFullDate } from "@/lib/format";
import { newestFirst } from "@/modules/search/search-queries";

export interface PublicContentFingerprint {
  hash: string;
  counts: {
    tools: number;
    topics: number;
    feedItems: number;
  };
}

/**
 * 计算公开展示内容的确定性 SHA-256 指纹。
 *
 * 刻意覆盖所有影响访客可见内容与 sitemap 的字段：
 * - 不包含待审（pending）和已拒绝（rejected）动态；
 * - starsFetchedAt 按页面展示的上海时区年月日纳入指纹，同天重复抓取可跳过发布，跨天刷新则同步更新页面日期；
 * - 包含工具 updatedAt（写入 sitemap lastmod）与所有公开展示字段。
 */
export async function computePublicContentHash(db: Database): Promise<PublicContentFingerprint> {
  const [toolRows, topicRows, feedRows] = await Promise.all([
    db
      .select({
        slug: tools.slug,
        name: tools.name,
        tagline: tools.tagline,
        summary: tools.summary,
        bestFor: tools.bestFor,
        highlights: tools.highlights,
        category: tools.category,
        platforms: tools.platforms,
        license: tools.license,
        isOpenSource: tools.isOpenSource,
        pricing: tools.pricing,
        hardware: tools.hardware,
        hardwareNote: tools.hardwareNote,
        websiteUrl: tools.websiteUrl,
        repoUrl: tools.repoUrl,
        docsUrl: tools.docsUrl,
        stars: tools.stars,
        starsFetchedAt: tools.starsFetchedAt,
        topicSlugs: tools.topicSlugs,
        featured: tools.featured,
        verifiedAt: tools.verifiedAt,
        updatedAt: tools.updatedAt,
      })
      .from(tools)
      .where(eq(tools.published, true))
      .orderBy(asc(tools.slug)),
    db
      .select({
        slug: topics.slug,
        name: topics.name,
        kicker: topics.kicker,
        summary: topics.summary,
        body: topics.body,
        sortOrder: topics.sortOrder,
        updatedAt: topics.updatedAt,
      })
      .from(topics)
      .where(eq(topics.published, true))
      .orderBy(asc(topics.sortOrder), asc(topics.slug)),
    db
      .select({
        id: feedItems.id,
        sourceId: feedItems.sourceId,
        sourceName: sources.name,
        sourceTrust: sources.trust,
        url: feedItems.url,
        title: feedItems.title,
        titleZh: feedItems.titleZh,
        excerpt: feedItems.excerpt,
        summaryZh: feedItems.summaryZh,
        author: feedItems.author,
        publishedAt: feedItems.publishedAt,
        itemType: feedItems.itemType,
        score: feedItems.score,
        isFeatured: feedItems.isFeatured,
        topicSlugs: feedItems.topicSlugs,
      })
      .from(feedItems)
      .innerJoin(sources, eq(sources.id, feedItems.sourceId))
      .where(eq(feedItems.status, "approved"))
      .orderBy(...newestFirst),
  ]);

  const payload = JSON.stringify({
    tools: toolRows.map((row) => ({
      ...row,
      starsFetchedAt: row.starsFetchedAt ? formatFullDate(row.starsFetchedAt) : null,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    topics: topicRows.map((row) => ({
      ...row,
      updatedAt: row.updatedAt.toISOString(),
    })),
    feedItems: feedRows.map((row) => ({
      ...row,
      publishedAt: row.publishedAt?.toISOString() ?? null,
    })),
  });

  const hash = createHash("sha256").update(payload).digest("hex");
  return {
    hash,
    counts: {
      tools: toolRows.length,
      topics: topicRows.length,
      feedItems: feedRows.length,
    },
  };
}
