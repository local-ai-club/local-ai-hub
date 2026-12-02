import { z } from "zod";

import {
  FEED_ITEM_TYPES,
  FEED_SORTS,
  HARDWARE_TIERS,
  PLATFORMS,
  PRICING_MODELS,
  TOOL_CATEGORY_IDS,
  TOOL_SORTS,
} from "./contracts";

/**
 * 列表页的筛选、排序、分页全部放在 URL 查询参数里：结果页可以分享、可以后退、可以被搜索引擎收录。
 * 这个文件只做"查询参数 ↔ 结构化筛选条件"的转换，不碰数据库，方便单独测试。
 */

export type SearchParams = Record<string, string | string[] | undefined>;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** 任何不合法的取值都回落到默认值。访客手里的链接可能是旧的，不该因为参数失效就看到报错页。 */
const pageField = z.coerce.number().int().min(1).max(200).catch(1);

export const toolFiltersSchema = z.object({
  q: z.string().trim().max(120).catch(""),
  category: z.enum(TOOL_CATEGORY_IDS).optional().catch(undefined),
  platform: z.enum(PLATFORMS).optional().catch(undefined),
  pricing: z.enum(PRICING_MODELS).optional().catch(undefined),
  hardware: z.enum(HARDWARE_TIERS).optional().catch(undefined),
  open: z.enum(["true", "false"]).optional().catch(undefined),
  topic: z.string().regex(slugPattern).optional().catch(undefined),
  sort: z.enum(TOOL_SORTS).catch("recommended"),
  page: pageField,
});

export const feedFiltersSchema = z.object({
  topic: z.string().regex(slugPattern).optional().catch(undefined),
  source: z.coerce.number().int().min(1).optional().catch(undefined),
  type: z.enum(FEED_ITEM_TYPES).optional().catch(undefined),
  sort: z.enum(FEED_SORTS).catch("latest"),
  page: pageField,
});

export const searchFiltersSchema = z.object({
  q: z.string().trim().max(120).catch(""),
  page: pageField,
});

export type ToolFilters = z.infer<typeof toolFiltersSchema>;
export type FeedFilters = z.infer<typeof feedFiltersSchema>;
export type SearchFilters = z.infer<typeof searchFiltersSchema>;

function toRecord(searchParams: SearchParams): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(searchParams).map(([key, value]) => [key, single(value)]));
}

export const parseToolFilters = (searchParams: SearchParams): ToolFilters => toolFiltersSchema.parse(toRecord(searchParams));
export const parseFeedFilters = (searchParams: SearchParams): FeedFilters => feedFiltersSchema.parse(toRecord(searchParams));
export const parseSearchFilters = (searchParams: SearchParams): SearchFilters => searchFiltersSchema.parse(toRecord(searchParams));

export type Params = Record<string, string | number | undefined>;

/** 把筛选条件变成查询参数，默认值不出现，地址保持干净。 */
export function toolFiltersToParams(filters: ToolFilters): Params {
  return {
    q: filters.q || undefined,
    category: filters.category,
    platform: filters.platform,
    pricing: filters.pricing,
    hardware: filters.hardware,
    open: filters.open,
    topic: filters.topic,
    sort: filters.sort === "recommended" ? undefined : filters.sort,
    page: filters.page > 1 ? filters.page : undefined,
  };
}

export function feedFiltersToParams(filters: FeedFilters): Params {
  return {
    topic: filters.topic,
    source: filters.source,
    type: filters.type,
    sort: filters.sort === "latest" ? undefined : filters.sort,
    page: filters.page > 1 ? filters.page : undefined,
  };
}

export function searchFiltersToParams(filters: SearchFilters): Params {
  return { q: filters.q || undefined, page: filters.page > 1 ? filters.page : undefined };
}

/** 生成带查询参数的站内地址。值为 undefined 或空串的参数会被省略。 */
export function buildHref(path: string, params: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

/** 点一次是选中，再点一次是取消。换任何筛选条件时都回到第一页。 */
export function toggleParam(params: Params, key: string, value: string): Params {
  const next: Params = { ...params, page: undefined };
  if (params[key] === value) delete next[key];
  else next[key] = value;
  return next;
}

export const toolListHref = (params: Params) => buildHref("/directory", params);
export const feedListHref = (params: Params) => buildHref("/feed", params);
export const searchHref = (params: Params) => buildHref("/search", params);

/** 超过这个页数才需要省略号，否则全部列出更好点。 */
const FULL_PAGE_LIMIT = 7;

export function pagination(currentPage: number, totalPages: number): Array<number | "gap"> {
  if (totalPages <= 1) return [];
  if (totalPages <= FULL_PAGE_LIMIT) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - (sorted[index - 1] as number) > 1) result.push("gap");
    result.push(page);
  });
  return result;
}

export const totalPages = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize));
