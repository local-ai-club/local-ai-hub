import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { feedItems, getDatabase, sources, tools, topics } from "@/db";
import { tokenize } from "@/modules/search/tokenize";
import {
  approvedItem,
  contains,
  countSearchFeedItems,
  feedListColumns,
  listToolsPage,
  newestFirst,
  publishedTool,
  searchFeedItems,
  searchTools,
  searchTopics,
  starsFirst,
  toolListColumns,
  topicListColumns,
} from "@/modules/search/search-queries";
import { parseQuery } from "@/modules/search/relevance";

import type { FeedFilters, SearchFilters, ToolFilters } from "./filters";
import type { HardwareTier, Platform, PricingModel } from "./contracts";

export type { FeedItemListItem, TopicListItem, ToolListItem } from "@/modules/search/search-queries";
import type { FeedItemListItem, TopicListItem, ToolListItem } from "@/modules/search/search-queries";

export type ToolRow = typeof tools.$inferSelect;
export type TopicRow = typeof topics.$inferSelect;
export type FeedItemRow = typeof feedItems.$inferSelect;

/**
 * 公开页面的取数入口。每个函数都用 "use cache" 缓存结果，靠标签失效：
 * - content：目录条目、专题，以及由它们算出的筛选计数
 * - feed：动态条目
 * 后台发布或修改内容时用 updateTag 让对应标签失效；定时抓取写入新动态后用 revalidateTag。
 *
 * 约定：这些函数只在调用方已经"进入请求阶段"之后才会被执行（见 src/lib/request-time.ts），
 * 所以 next build 期间不会碰数据库。
 *
 * 这里只做缓存和编排；查询本身写在 modules/search/search-queries.ts，那边的函数不依赖 Next.js，可以单独检查。
 */

/** 缓存标签：后台改内容时用 updateTag 让它们失效。 */
export const CONTENT_TAG = "content";
export const FEED_TAG = "feed";

export const PAGE_SIZE = { tools: 24, feed: 24, searchItems: 12 } as const;

export interface ToolFacets {
  total: number;
  categories: Record<string, number>;
  platforms: Record<Platform, number>;
  pricing: Record<PricingModel, number>;
  hardware: Record<HardwareTier, number>;
  open: number;
}

export interface FeedFacets {
  topics: Record<string, number>;
  types: Record<string, number>;
  sources: Array<{ id: number; name: string }>;
}

export interface SearchResults {
  query: string;
  tools: ToolListItem[];
  topics: TopicListItem[];
  items: FeedItemListItem[];
  itemTotal: number;
}

export async function listTools(filters: ToolFilters): Promise<{ items: ToolListItem[]; total: number }> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  const query = parseQuery(filters.q);
  return listToolsPage(getDatabase(), filters, query, PAGE_SIZE.tools, (filters.page - 1) * PAGE_SIZE.tools);
}

/** 筛选面板上每个选项后面跟着的数量。一次取回全部已发布条目后在应用层统计，规模很小。 */
export async function getToolFacets(): Promise<ToolFacets> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  const rows = await getDatabase()
    .select({
      category: tools.category,
      platforms: tools.platforms,
      pricing: tools.pricing,
      hardware: tools.hardware,
      isOpenSource: tools.isOpenSource,
    })
    .from(tools)
    .where(publishedTool);

  const facets: ToolFacets = {
    total: rows.length,
    categories: {},
    platforms: { macos: 0, windows: 0, linux: 0, docker: 0, ios: 0, android: 0, web: 0 },
    pricing: { open: 0, free: 0, freemium: 0, paid: 0 },
    hardware: { cpu: 0, gpu: 0, "high-end": 0, none: 0 },
    open: 0,
  };
  for (const row of rows) {
    facets.categories[row.category] = (facets.categories[row.category] ?? 0) + 1;
    facets.pricing[row.pricing] += 1;
    facets.hardware[row.hardware] += 1;
    if (row.isOpenSource) facets.open += 1;
    for (const platform of row.platforms) facets.platforms[platform] += 1;
  }
  return facets;
}

export async function getTool(slug: string): Promise<ToolRow | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  const rows = await getDatabase().select().from(tools).where(and(publishedTool, eq(tools.slug, slug))).limit(1);
  return rows[0] ?? null;
}

/** 同类工具：同一分类下优先展示精选和高星的条目。 */
export async function getRelatedTools(tool: Pick<ToolRow, "id" | "category">, limit = 6): Promise<ToolListItem[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  return getDatabase()
    .select(toolListColumns)
    .from(tools)
    .where(and(publishedTool, eq(tools.category, tool.category), sql`${tools.id} <> ${tool.id}`))
    .orderBy(desc(tools.featured), starsFirst, asc(tools.name))
    .limit(limit);
}

/**
 * 和某个工具有关的动态：用工具名里第一个足够长的词去检索。
 * 太短的词（如 Jan、Zed）和常见单词区分不了内容，这种情况宁可不展示。
 */
export async function getToolFeed(tool: Pick<ToolRow, "name">, limit = 5): Promise<FeedItemListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  const token = tokenize(tool.name).find((part) => part.length >= 4);
  if (!token) return [];
  const query = parseQuery(token);
  if (!query) return [];
  return searchFeedItems(getDatabase(), query, limit, 0);
}

export async function listTopics(): Promise<TopicListItem[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  return getDatabase()
    .select(topicListColumns)
    .from(topics)
    .where(eq(topics.published, true))
    .orderBy(asc(topics.sortOrder), asc(topics.id));
}

export async function getTopic(slug: string): Promise<TopicRow | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  const rows = await getDatabase()
    .select()
    .from(topics)
    .where(and(eq(topics.published, true), eq(topics.slug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getTopicTools(topicSlug: string, limit = 12): Promise<ToolListItem[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  return getDatabase()
    .select(toolListColumns)
    .from(tools)
    .where(and(publishedTool, contains(tools.topicSlugs, topicSlug)))
    .orderBy(desc(tools.featured), starsFirst, asc(tools.name))
    .limit(limit);
}

export async function getTopicFeed(topicSlug: string, limit = 6): Promise<FeedItemListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  return getDatabase()
    .select(feedListColumns)
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(and(approvedItem, contains(feedItems.topicSlugs, topicSlug)))
    .orderBy(...newestFirst)
    .limit(limit);
}

export async function listFeedItems(filters: FeedFilters): Promise<{ items: FeedItemListItem[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  const conditions = [approvedItem];
  if (filters.topic) conditions.push(contains(feedItems.topicSlugs, filters.topic));
  if (filters.source) conditions.push(eq(feedItems.sourceId, filters.source));
  if (filters.type) conditions.push(eq(feedItems.itemType, filters.type));
  const where = and(...conditions);
  const order = filters.sort === "score" ? [desc(feedItems.score), ...newestFirst] : [...newestFirst];
  const [items, totals] = await Promise.all([
    getDatabase()
      .select(feedListColumns)
      .from(feedItems)
      .innerJoin(sources, eq(sources.id, feedItems.sourceId))
      .where(where)
      .orderBy(...order)
      .limit(PAGE_SIZE.feed)
      .offset((filters.page - 1) * PAGE_SIZE.feed),
    getDatabase().select({ total: count() }).from(feedItems).where(where),
  ]);
  return { items, total: totals[0]?.total ?? 0 };
}

export async function getFeedFacets(): Promise<FeedFacets> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  const rows = await getDatabase()
    .select({ topicSlugs: feedItems.topicSlugs, itemType: feedItems.itemType, sourceId: sources.id, sourceName: sources.name })
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(approvedItem);

  const facets: FeedFacets = { topics: {}, types: {}, sources: [] };
  const sourceNames = new Map<number, string>();
  for (const row of rows) {
    for (const topic of row.topicSlugs) facets.topics[topic] = (facets.topics[topic] ?? 0) + 1;
    facets.types[row.itemType] = (facets.types[row.itemType] ?? 0) + 1;
    if (!sourceNames.has(row.sourceId)) sourceNames.set(row.sourceId, row.sourceName);
  }
  facets.sources = [...sourceNames].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  return facets;
}

export async function searchAll(filters: SearchFilters): Promise<SearchResults> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CONTENT_TAG, FEED_TAG);
  const query = parseQuery(filters.q);
  if (!query) return { query: filters.q, tools: [], topics: [], items: [], itemTotal: 0 };

  const db = getDatabase();
  const [toolRows, topicRows, items, itemTotal] = await Promise.all([
    searchTools(db, query, 8),
    searchTopics(db, query, 4),
    searchFeedItems(db, query, PAGE_SIZE.searchItems, (filters.page - 1) * PAGE_SIZE.searchItems),
    countSearchFeedItems(db, query),
  ]);
  return { query: filters.q, tools: toolRows, topics: topicRows, items, itemTotal };
}

/** 首页的精选工具。 */
export async function listFeaturedTools(limit = 4): Promise<ToolListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CONTENT_TAG);
  return getDatabase()
    .select(toolListColumns)
    .from(tools)
    .where(and(publishedTool, eq(tools.featured, true)))
    .orderBy(starsFirst, asc(tools.name))
    .limit(limit);
}

/** 首页的最新动态。 */
export async function listLatestItems(limit = 6): Promise<FeedItemListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  return getDatabase()
    .select(feedListColumns)
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(approvedItem)
    .orderBy(...newestFirst)
    .limit(limit);
}

/** 各类内容的数量，用在首页的说明文字里。 */
export async function getSiteCounts(): Promise<{ tools: number; topics: number; items: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CONTENT_TAG, FEED_TAG);
  const db = getDatabase();
  const [toolCounts, itemCounts, topicCounts] = await Promise.all([
    db.select({ total: count() }).from(tools).where(publishedTool),
    db.select({ total: count() }).from(feedItems).where(approvedItem),
    db.select({ total: count() }).from(topics).where(eq(topics.published, true)),
  ]);
  return {
    tools: toolCounts[0]?.total ?? 0,
    items: itemCounts[0]?.total ?? 0,
    topics: topicCounts[0]?.total ?? 0,
  };
}

/** sitemap 用：所有公开页面的地址和更新时间。 */
export async function getPublicSlugs(): Promise<{
  tools: Array<{ slug: string; updatedAt: Date }>;
  topics: Array<{ slug: string; updatedAt: Date }>;
}> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  const db = getDatabase();
  const [toolRows, topicRows] = await Promise.all([
    db.select({ slug: tools.slug, updatedAt: tools.updatedAt }).from(tools).where(publishedTool),
    db.select({ slug: topics.slug, updatedAt: topics.updatedAt }).from(topics).where(eq(topics.published, true)),
  ]);
  return { tools: toolRows, topics: topicRows };
}

/** RSS 用：最新的已发布动态。 */
export async function getRssItems(limit = 30): Promise<FeedItemListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FEED_TAG);
  return getDatabase()
    .select(feedListColumns)
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(approvedItem)
    .orderBy(...newestFirst)
    .limit(limit);
}

/** 专题正文里的站内引用要用到的名称：slug → 名称。 */
export async function getToolNames(slugs: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  if (slugs.length === 0) return {};
  const rows = await getDatabase()
    .select({ slug: tools.slug, name: tools.name })
    .from(tools)
    .where(and(publishedTool, inArray(tools.slug, slugs)));
  return Object.fromEntries(rows.map((row) => [row.slug, row.name]));
}

export async function getTopicNames(slugs: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  if (slugs.length === 0) return {};
  const rows = await getDatabase()
    .select({ slug: topics.slug, name: topics.name })
    .from(topics)
    .where(and(eq(topics.published, true), inArray(topics.slug, slugs)));
  return Object.fromEntries(rows.map((row) => [row.slug, row.name]));
}

/** 每个专题下有多少个已发布的条目。 */
export async function getTopicToolCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAG);
  const rows = await getDatabase()
    .select({ topicSlugs: tools.topicSlugs })
    .from(tools)
    .where(and(publishedTool, sql`${tools.topicSlugs} <> '[]'::jsonb`));
  const counts: Record<string, number> = {};
  for (const row of rows) {
    for (const slug of row.topicSlugs) counts[slug] = (counts[slug] ?? 0) + 1;
  }
  return counts;
}
