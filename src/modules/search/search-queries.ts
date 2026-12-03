import { and, asc, count, desc, eq, sql, type SQL, type SQLWrapper } from "drizzle-orm";

import { feedItems, sources, tools, topics, type Database } from "@/db";
import type { ToolFilters } from "@/modules/content/filters";
import type { FeedItemStatus, FeedItemType, HardwareTier, Platform, PricingModel, SourceTrust } from "@/modules/content/contracts";
import { matchesQuery, relevanceScore, type ParsedQuery } from "./relevance";

/**
 * 公开站用到的查询构造。这个文件不依赖 Next.js：
 * 缓存层（modules/content/queries.ts）调用它们，检查脚本和测试也可以直接拿一个数据库连接来调用。
 */

export type ToolListItem = Pick<
  typeof tools.$inferSelect,
  | "slug"
  | "name"
  | "tagline"
  | "category"
  | "platforms"
  | "license"
  | "isOpenSource"
  | "pricing"
  | "hardware"
  | "stars"
  | "featured"
  | "verifiedAt"
  | "topicSlugs"
>;

export type TopicListItem = Pick<
  typeof topics.$inferSelect,
  "slug" | "name" | "kicker" | "summary" | "sortOrder" | "updatedAt"
>;

export type FeedItemListItem = Pick<
  typeof feedItems.$inferSelect,
  | "id"
  | "sourceId"
  | "url"
  | "title"
  | "titleZh"
  | "excerpt"
  | "summaryZh"
  | "author"
  | "publishedAt"
  | "itemType"
  | "score"
  | "isFeatured"
  | "topicSlugs"
> & { sourceName: string; sourceTrust: SourceTrust };

export const publishedTool = eq(tools.published, true);
export const approvedItem = eq(feedItems.status, "approved");
export const starsFirst = sql`${tools.stars} desc nulls last`;
export const verifiedFirst = sql`${tools.verifiedAt} desc nulls last`;
export const newestFirst = [sql`${feedItems.publishedAt} desc nulls last`, desc(feedItems.id)] as const;

export const toolListColumns = {
  slug: tools.slug,
  name: tools.name,
  tagline: tools.tagline,
  category: tools.category,
  platforms: tools.platforms,
  license: tools.license,
  isOpenSource: tools.isOpenSource,
  pricing: tools.pricing,
  hardware: tools.hardware,
  stars: tools.stars,
  featured: tools.featured,
  verifiedAt: tools.verifiedAt,
  topicSlugs: tools.topicSlugs,
};

export const topicListColumns = {
  slug: topics.slug,
  name: topics.name,
  kicker: topics.kicker,
  summary: topics.summary,
  sortOrder: topics.sortOrder,
  updatedAt: topics.updatedAt,
};

export const feedListColumns = {
  id: feedItems.id,
  sourceId: feedItems.sourceId,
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
  sourceName: sources.name,
  sourceTrust: sources.trust,
};

/** jsonb 数组包含某个值。参数按 JSON 传入再转成 jsonb，不与 SQL 拼接。 */
export const contains = (column: SQLWrapper, value: string) => sql`${column} @> ${JSON.stringify([value])}::jsonb`;

export function toolWhere(filters: ToolFilters, query: ParsedQuery | null): SQL | undefined {
  const conditions: SQL[] = [publishedTool];
  if (filters.category) conditions.push(eq(tools.category, filters.category));
  if (filters.platform) conditions.push(contains(tools.platforms, filters.platform));
  if (filters.pricing) conditions.push(eq(tools.pricing, filters.pricing));
  if (filters.hardware) conditions.push(eq(tools.hardware, filters.hardware));
  if (filters.open) conditions.push(eq(tools.isOpenSource, filters.open === "true"));
  if (filters.topic) conditions.push(contains(tools.topicSlugs, filters.topic));
  if (query) conditions.push(matchesQuery(tools.searchVector, query.tsquery));
  return and(...conditions);
}

/** 有关键词时按相关性排，标题里命中的词记双倍；否则按所选的排序方式。所有分支统一用 slug 打破平局。 */
export function toolOrder(sort: ToolFilters["sort"], query: ParsedQuery | null) {
  if (query) {
    return [desc(relevanceScore(tools.searchVector, tools.searchTitleVector, query.tokens)), starsFirst, asc(tools.slug)];
  }
  switch (sort) {
    case "popular":
      return [starsFirst, asc(tools.slug)];
    case "newest":
      return [verifiedFirst, starsFirst, asc(tools.slug)];
    default:
      return [desc(tools.featured), starsFirst, verifiedFirst, asc(tools.slug)];
  }
}

/** 目录页的一页结果。 */
export async function listToolsPage(
  db: Database,
  filters: ToolFilters,
  query: ParsedQuery | null,
  limit: number,
  offset: number,
): Promise<{ items: ToolListItem[]; total: number }> {
  const where = toolWhere(filters, query);
  const [items, totals] = await Promise.all([
    db.select(toolListColumns).from(tools).where(where).orderBy(...toolOrder(filters.sort, query)).limit(limit).offset(offset),
    db.select({ total: count() }).from(tools).where(where),
  ]);
  return { items, total: totals[0]?.total ?? 0 };
}

export async function searchTools(db: Database, query: ParsedQuery, limit: number): Promise<ToolListItem[]> {
  return db
    .select(toolListColumns)
    .from(tools)
    .where(and(publishedTool, matchesQuery(tools.searchVector, query.tsquery)))
    .orderBy(...toolOrder("recommended", query))
    .limit(limit);
}

export async function searchTopics(db: Database, query: ParsedQuery, limit: number): Promise<TopicListItem[]> {
  return db
    .select(topicListColumns)
    .from(topics)
    .where(and(eq(topics.published, true), matchesQuery(topics.searchVector, query.tsquery)))
    .orderBy(desc(relevanceScore(topics.searchVector, topics.searchTitleVector, query.tokens)), asc(topics.sortOrder), asc(topics.slug))
    .limit(limit);
}

export async function searchFeedItems(
  db: Database,
  query: ParsedQuery,
  limit: number,
  offset: number,
): Promise<FeedItemListItem[]> {
  return db
    .select(feedListColumns)
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(and(approvedItem, matchesQuery(feedItems.searchVector, query.tsquery)))
    .orderBy(desc(relevanceScore(feedItems.searchVector, feedItems.searchTitleVector, query.tokens)), ...newestFirst)
    .limit(limit)
    .offset(offset);
}

export async function countSearchFeedItems(db: Database, query: ParsedQuery): Promise<number> {
  const rows = await db
    .select({ total: count() })
    .from(feedItems)
    .where(and(approvedItem, matchesQuery(feedItems.searchVector, query.tsquery)));
  return rows[0]?.total ?? 0;
}

export type { FeedItemStatus, FeedItemType, HardwareTier, Platform, PricingModel };
