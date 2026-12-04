import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";

import { feedItems, sources, tools, topics, type Database } from "@/db";
import { formatFullDate } from "@/lib/format";
import { readAllBlogPosts } from "@/modules/blog/store";
import { newestFirst } from "@/modules/search/search-queries";

export interface PublicContentFingerprint {
  hash: string;
  counts: {
    tools: number;
    topics: number;
    posts: number;
    feedItems: number;
  };
}

export async function computePublicContentHash(db: Database): Promise<PublicContentFingerprint> {
  const [toolRows, topicRows, blogPosts, feedRows] = await Promise.all([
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
    readAllBlogPosts(),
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
      // starsFetchedAt 按页面展示的日期粒度入哈希，同日重复刷新星标不触发重构建。
      starsFetchedAt: row.starsFetchedAt ? formatFullDate(row.starsFetchedAt) : null,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    topics: topicRows.map((row) => ({
      ...row,
      updatedAt: row.updatedAt.toISOString(),
    })),
    posts: blogPosts.map((post) => ({
      slug: post.slug,
      issueNumber: post.issueNumber,
      title: post.title,
      description: post.description,
      summary: post.summary,
      author: post.author,
      tags: post.tags,
      publishedAt: post.publishedAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
      body: post.body,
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
      posts: blogPosts.length,
      feedItems: feedRows.length,
    },
  };
}
