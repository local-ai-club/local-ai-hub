import type {
  FeedItemType,
  HardwareTier,
  Platform,
  PricingModel,
  SourceTrust,
} from "@/modules/content/contracts";
import type { FeedFacets, FeedItemListItem, ToolFacets, ToolListItem, TopicListItem } from "@/modules/content/queries";

/**
 * 构建期导出的纯静态公开数据契约。
 * 严格只包含已发布（published / approved）且允许公开展示的字段，
 * 不含管理员信息、抓取原文 raw、内部备注或未审核条目。
 */

export interface StaticToolRecord {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  platforms: Platform[];
  license: string;
  isOpenSource: boolean;
  pricing: PricingModel;
  hardware: HardwareTier;
  stars: number | null;
  featured: boolean;
  verifiedAt: string | null;
  topicSlugs: string[];
  /** 已分词并去重的检索词（空格分隔），复用 Postgres 相同的中英文分词规则。 */
  searchTitle: string;
  searchBody: string;
}

export interface StaticTopicRecord {
  slug: string;
  name: string;
  kicker: string;
  summary: string;
  sortOrder: number;
  updatedAt: string;
  searchTitle: string;
  searchBody: string;
}

export interface StaticFeedRecord {
  id: number;
  sourceId: number;
  url: string;
  title: string;
  titleZh: string | null;
  excerpt: string;
  summaryZh: string | null;
  author: string | null;
  publishedAt: string | null;
  itemType: FeedItemType;
  score: number;
  isFeatured: boolean;
  topicSlugs: string[];
  sourceName: string;
  sourceTrust: SourceTrust;
  searchTitle: string;
  searchBody: string;
}

export interface StaticToolsPayload {
  tools: StaticToolRecord[];
  facets: ToolFacets;
  topics: Array<{ slug: string; name: string }>;
}

export interface StaticFeedPayload {
  items: StaticFeedRecord[];
  facets: FeedFacets;
  topicNames: Record<string, string>;
}

export interface StaticTopicsPayload {
  topics: StaticTopicRecord[];
}

export interface StaticSiteMeta {
  contentHash: string;
  generatedAt: string;
  counts: {
    tools: number;
    topics: number;
    feedItems: number;
  };
}

export function toToolListItem(record: StaticToolRecord): ToolListItem {
  return {
    slug: record.slug,
    name: record.name,
    tagline: record.tagline,
    category: record.category,
    platforms: record.platforms,
    license: record.license,
    isOpenSource: record.isOpenSource,
    pricing: record.pricing,
    hardware: record.hardware,
    stars: record.stars,
    featured: record.featured,
    verifiedAt: record.verifiedAt ? new Date(record.verifiedAt) : null,
    topicSlugs: record.topicSlugs,
  };
}

export function toTopicListItem(record: StaticTopicRecord): TopicListItem {
  return {
    slug: record.slug,
    name: record.name,
    kicker: record.kicker,
    summary: record.summary,
    sortOrder: record.sortOrder,
    updatedAt: new Date(record.updatedAt),
  };
}

export function toFeedListItem(record: StaticFeedRecord): FeedItemListItem {
  return {
    id: record.id,
    sourceId: record.sourceId,
    url: record.url,
    title: record.title,
    titleZh: record.titleZh,
    excerpt: record.excerpt,
    summaryZh: record.summaryZh,
    author: record.author,
    publishedAt: record.publishedAt ? new Date(record.publishedAt) : null,
    itemType: record.itemType,
    score: record.score,
    isFeatured: record.isFeatured,
    topicSlugs: record.topicSlugs,
    sourceName: record.sourceName,
    sourceTrust: record.sourceTrust,
  };
}
