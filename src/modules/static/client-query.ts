import type { FeedFilters, SearchFilters, ToolFilters } from "@/modules/content/filters";
import type { FeedItemListItem, SearchResults, ToolListItem, TopicListItem } from "@/modules/content/queries";
import { tokenize } from "@/modules/search/tokenize";

import {
  toFeedListItem,
  toToolListItem,
  toTopicListItem,
  type StaticFeedRecord,
  type StaticToolRecord,
  type StaticTopicRecord,
} from "./types";

const MAX_QUERY_TOKENS = 12;

export const STATIC_PAGE_SIZE = { tools: 24, feed: 24, searchItems: 12 } as const;

/** 与服务端 buildTsquery 对齐：最多取 12 个去重词元。 */
export function parseClientTokens(query: string): string[] {
  return [...new Set(tokenize(query))].slice(0, MAX_QUERY_TOKENS);
}

function splitField(field: string): string[] {
  return field ? field.split(" ") : [];
}

/**
 * 与服务端 Postgres relevanceScore 1:1 对齐的相关性计分：
 * - 支持前缀匹配（如输入 oll 命中 ollama）
 * - 标题命中 1 词 +2 分，任意位置命中 1 词 +1 分
 * - 未命中任何词返回 0
 */
export function scoreStaticRecord(
  record: { searchTitle: string; searchBody: string },
  queryTokens: string[],
): number {
  if (queryTokens.length === 0) return 0;
  const titleWords = splitField(record.searchTitle);
  const bodyWords = splitField(record.searchBody);

  let titleHits = 0;
  let anyHits = 0;
  for (const token of queryTokens) {
    const inTitle = titleWords.some((word) => word.startsWith(token));
    if (inTitle) {
      titleHits += 1;
      anyHits += 1;
      continue;
    }
    if (bodyWords.some((word) => word.startsWith(token))) {
      anyHits += 1;
    }
  }
  if (anyHits === 0) return 0;
  return titleHits * 2 + anyHits;
}

function compareNullableNumberDesc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

function compareIsoDateDesc(a: string | null, b: string | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return b.localeCompare(a);
}

/** 纯前端工具目录筛选、排序与分页，行为与 Postgres listToolsPage 一致。 */
export function queryStaticTools(
  allTools: readonly StaticToolRecord[],
  filters: ToolFilters,
  pageSize: number = STATIC_PAGE_SIZE.tools,
): { items: ToolListItem[]; total: number } {
  // 与服务端 SQL 对齐：无有效词元（如单字母或虚词）时忽略关键词条件，继续应用其他筛选。
  const tokens = parseClientTokens(filters.q);

  const matched: Array<{ record: StaticToolRecord; score: number }> = [];
  for (const tool of allTools) {
    if (filters.category && tool.category !== filters.category) continue;
    if (filters.platform && !tool.platforms.includes(filters.platform)) continue;
    if (filters.pricing && tool.pricing !== filters.pricing) continue;
    if (filters.hardware && tool.hardware !== filters.hardware) continue;
    if (filters.open && tool.isOpenSource !== (filters.open === "true")) continue;
    if (filters.topic && !tool.topicSlugs.includes(filters.topic)) continue;

    let score = 0;
    if (tokens.length > 0) {
      score = scoreStaticRecord(tool, tokens);
      if (score === 0) continue;
    }
    matched.push({ record: tool, score });
  }

  matched.sort((a, b) => {
    if (tokens.length > 0) {
      if (b.score !== a.score) return b.score - a.score;
      return compareNullableNumberDesc(a.record.stars, b.record.stars) || a.record.slug.localeCompare(b.record.slug);
    }
    switch (filters.sort) {
      case "popular":
        return compareNullableNumberDesc(a.record.stars, b.record.stars) || a.record.slug.localeCompare(b.record.slug);
      case "newest":
        return (
          compareIsoDateDesc(a.record.verifiedAt, b.record.verifiedAt) ||
          compareNullableNumberDesc(a.record.stars, b.record.stars) ||
          a.record.slug.localeCompare(b.record.slug)
        );
      default:
        return (
          Number(b.record.featured) - Number(a.record.featured) ||
          compareNullableNumberDesc(a.record.stars, b.record.stars) ||
          compareIsoDateDesc(a.record.verifiedAt, b.record.verifiedAt) ||
          a.record.slug.localeCompare(b.record.slug)
        );
    }
  });

  const offset = (filters.page - 1) * pageSize;
  const pageItems = matched.slice(offset, offset + pageSize).map(({ record }) => toToolListItem(record));
  return { items: pageItems, total: matched.length };
}

/** 纯前端动态流筛选、排序与分页，行为与 Postgres listFeedItems 一致。 */
export function queryStaticFeed(
  allItems: readonly StaticFeedRecord[],
  filters: FeedFilters,
  pageSize: number = STATIC_PAGE_SIZE.feed,
): { items: FeedItemListItem[]; total: number } {
  const matched = allItems.filter((item) => {
    if (filters.topic && !item.topicSlugs.includes(filters.topic)) return false;
    if (filters.source && item.sourceId !== filters.source) return false;
    if (filters.type && item.itemType !== filters.type) return false;
    return true;
  });

  matched.sort((a, b) => {
    if (filters.sort === "score" && b.score !== a.score) return b.score - a.score;
    return compareIsoDateDesc(a.publishedAt, b.publishedAt) || b.id - a.id;
  });

  const offset = (filters.page - 1) * pageSize;
  return {
    items: matched.slice(offset, offset + pageSize).map(toFeedListItem),
    total: matched.length,
  };
}

/** 纯前端全站三分组搜索（工具 / 技术方案 / 动态），行为与 Postgres searchAll 一致。 */
export function searchStaticSite(
  data: {
    tools: readonly StaticToolRecord[];
    topics: readonly StaticTopicRecord[];
    feed: readonly StaticFeedRecord[];
  },
  filters: SearchFilters,
  pageSize: number = STATIC_PAGE_SIZE.searchItems,
): SearchResults {
  const tokens = parseClientTokens(filters.q);
  if (tokens.length === 0) {
    return { query: filters.q, tools: [], topics: [], items: [], itemTotal: 0 };
  }

  const matchedTools: ToolListItem[] = data.tools
    .map((record) => ({ record, score: scoreStaticRecord(record, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        compareNullableNumberDesc(a.record.stars, b.record.stars) ||
        a.record.slug.localeCompare(b.record.slug),
    )
    .slice(0, 8)
    .map(({ record }) => toToolListItem(record));

  const matchedTopics: TopicListItem[] = data.topics
    .map((record) => ({ record, score: scoreStaticRecord(record, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.record.sortOrder - b.record.sortOrder || a.record.slug.localeCompare(b.record.slug))
    .slice(0, 4)
    .map(({ record }) => toTopicListItem(record));

  const matchedFeed = data.feed
    .map((record) => ({ record, score: scoreStaticRecord(record, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        compareIsoDateDesc(a.record.publishedAt, b.record.publishedAt) ||
        b.record.id - a.record.id,
    );

  const offset = (filters.page - 1) * pageSize;
  const pageFeed = matchedFeed.slice(offset, offset + pageSize).map(({ record }) => toFeedListItem(record));

  return {
    query: filters.q,
    tools: matchedTools,
    topics: matchedTopics,
    items: pageFeed,
    itemTotal: matchedFeed.length,
  };
}
