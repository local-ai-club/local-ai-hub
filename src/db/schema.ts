import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import type {
  FeedItemStatus,
  FeedItemType,
  HardwareTier,
  Platform,
  PricingModel,
  SourceTrust,
  SourceType,
} from "@/modules/content/contracts";

const tsvector = customType<{ data: string; driverData: string }>({
  dataType: () => "tsvector",
});

/**
 * 检索向量由数据库自动派生，所以永远和分好词的文本保持一致：
 * - search_vector：search_title 里的词记 A 权重，search_body 里的词记 B 权重，用来判断"有没有命中"。
 * - search_title_vector：只有 search_title 里的词，不带权重，用来单独数"标题里命中了几个词"。
 */
function searchVectors() {
  return {
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`(setweight(to_tsvector('simple', "search_title"), 'A') || setweight(to_tsvector('simple', "search_body"), 'B'))`,
    ),
    searchTitleVector: tsvector("search_title_vector").generatedAlwaysAs(
      sql`to_tsvector('simple', "search_title")`,
    ),
  };
}

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    kicker: text("kicker").notNull(),
    summary: text("summary").notNull(),
    /** Markdown 正文，GFM 表格可用。 */
    body: text("body").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(true),
    /** 检索文本：标题部分是专题名和 slug，正文部分是摘要。正文不进索引，免得长文把排名带偏。 */
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [uniqueIndex("topics_slug_idx").on(t.slug), index("topics_search_idx").using("gin", t.searchVector)],
);

export const tools = pgTable(
  "tools",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull(),
    summary: text("summary").notNull(),
    bestFor: text("best_for").notNull(),
    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    category: text("category").notNull(),
    platforms: jsonb("platforms").$type<Platform[]>().notNull().default([]),
    license: text("license").notNull(),
    isOpenSource: boolean("is_open_source").notNull(),
    pricing: text("pricing").$type<PricingModel>().notNull(),
    hardware: text("hardware").$type<HardwareTier>().notNull(),
    hardwareNote: text("hardware_note"),
    websiteUrl: text("website_url").notNull(),
    repoUrl: text("repo_url"),
    /** owner/name，抓取时据此刷新星标数。 */
    repoFullName: text("repo_full_name"),
    docsUrl: text("docs_url"),
    stars: integer("stars"),
    starsFetchedAt: timestamp("stars_fetched_at", { withTimezone: true }),
    topicSlugs: jsonb("topic_slugs").$type<string[]>().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    /** 检索文本：标题部分是名称和定位语，正文部分是简介、适合人群、许可证、分类。 */
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("tools_slug_idx").on(t.slug),
    index("tools_category_idx").on(t.category),
    index("tools_platforms_idx").using("gin", t.platforms),
    index("tools_topic_slugs_idx").using("gin", t.topicSlugs),
    index("tools_search_idx").using("gin", t.searchVector),
  ],
);

export const sources = pgTable(
  "sources",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").$type<SourceType>().notNull(),
    /** rss 与 github 类来源的地址。 */
    url: text("url"),
    /** hn_query 与 arxiv_query 的检索词。 */
    query: text("query"),
    homeUrl: text("home_url"),
    trust: text("trust").$type<SourceTrust>().notNull(),
    autoApprove: boolean("auto_approve").notNull().default(false),
    enabled: boolean("enabled").notNull().default(true),
    topicHints: jsonb("topic_hints").$type<string[]>().notNull().default([]),
    /** 留空则用全局的最低分数阈值。 */
    minScore: integer("min_score"),
    note: text("note"),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    lastStatus: text("last_status"),
    lastError: text("last_error"),
    lastItemCount: integer("last_item_count"),
    createdAt,
    updatedAt,
  },
  (t) => [index("sources_enabled_idx").on(t.enabled)],
);

export const feedItems = pgTable(
  "feed_items",
  {
    id: serial("id").primaryKey(),
    sourceId: integer("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    /** 来源内部的条目 id（guid、id 属性、release 的 tag）。 */
    externalId: text("external_id").notNull(),
    url: text("url").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    /** 规范 URL 的哈希，跨来源去重靠它。 */
    dedupeKey: text("dedupe_key").notNull(),
    title: text("title").notNull(),
    /** 标题指纹，用于发现换了地址但讲的是同一件事的条目。短标题没有指纹。 */
    titleKey: text("title_key"),
    /** 编辑改写后的中文标题，留空则展示原标题。 */
    titleZh: text("title_zh"),
    /** 从来源抽取的原文摘要，纯文本。 */
    excerpt: text("excerpt").notNull().default(""),
    /** 编辑写的中文导读，留空则展示原文摘要。 */
    summaryZh: text("summary_zh"),
    author: text("author"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    itemType: text("item_type").$type<FeedItemType>().notNull(),
    score: integer("score").notNull().default(0),
    status: text("status").$type<FeedItemStatus>().notNull().default("pending"),
    rejectReason: text("reject_reason"),
    isFeatured: boolean("is_featured").notNull().default(false),
    topicSlugs: jsonb("topic_slugs").$type<string[]>().notNull().default([]),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    /** 来源返回的原始条目，只在后台预览时用。 */
    raw: jsonb("raw").$type<Record<string, unknown>>(),
    /** 检索文本：标题部分是原标题和中文标题，正文部分是原文摘要和中文导读。 */
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("feed_items_dedupe_key_idx").on(t.dedupeKey),
    uniqueIndex("feed_items_source_external_idx").on(t.sourceId, t.externalId),
    index("feed_items_status_published_idx").on(t.status, t.publishedAt),
    index("feed_items_type_idx").on(t.itemType),
    index("feed_items_source_idx").on(t.sourceId),
    index("feed_items_title_key_idx").on(t.titleKey),
    index("feed_items_topic_slugs_idx").using("gin", t.topicSlugs),
    index("feed_items_search_idx").using("gin", t.searchVector),
  ],
);

export const ingestRuns = pgTable("ingest_runs", {
  id: serial("id").primaryKey(),
  trigger: text("trigger").notNull(),
  status: text("status").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  stats: jsonb("stats").$type<Record<string, unknown>>(),
  error: text("error"),
});

export const admins = pgTable(
  "admins",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt,
  },
  (t) => [uniqueIndex("admins_email_idx").on(t.email)],
);
