import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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

function searchVectors() {
  return {
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`(setweight(to_tsvector('simple', "search_title"), 'A') || setweight(to_tsvector('simple', "search_body"), 'B'))`,
    ),
    // 单独维护 search_title_vector，因为 Postgres 的 @@ 无法按单个 tsvector 权重过滤。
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
    body: text("body").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(true),
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("topics_slug_idx").on(t.slug),
    index("topics_search_idx").using("gin", t.searchVector).where(sql`${t.published} = true`),
  ],
).enableRLS();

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
    repoFullName: text("repo_full_name"),
    docsUrl: text("docs_url"),
    stars: integer("stars"),
    starsFetchedAt: timestamp("stars_fetched_at", { withTimezone: true }),
    topicSlugs: jsonb("topic_slugs").$type<string[]>().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("tools_slug_idx").on(t.slug),
    index("tools_category_idx").on(t.category),
    index("tools_platforms_idx").using("gin", t.platforms.op("jsonb_path_ops")).where(sql`${t.published} = true`),
    index("tools_topic_slugs_idx").using("gin", t.topicSlugs.op("jsonb_path_ops")).where(sql`${t.published} = true`),
    index("tools_search_idx").using("gin", t.searchVector).where(sql`${t.published} = true`),
    check(
      "tools_category_check",
      sql`${t.category} in ('inference', 'chat', 'rag', 'agent', 'image', 'av', 'models', 'resources')`,
    ),
    check("tools_pricing_check", sql`${t.pricing} in ('open', 'free', 'freemium', 'paid')`),
    check("tools_hardware_check", sql`${t.hardware} in ('cpu', 'gpu', 'high-end', 'none')`),
  ],
).enableRLS();

export const sources = pgTable(
  "sources",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").$type<SourceType>().notNull(),
    url: text("url"),
    query: text("query"),
    homeUrl: text("home_url"),
    trust: text("trust").$type<SourceTrust>().notNull(),
    autoApprove: boolean("auto_approve").notNull().default(false),
    enabled: boolean("enabled").notNull().default(true),
    topicHints: jsonb("topic_hints").$type<string[]>().notNull().default([]),
    minScore: integer("min_score"),
    note: text("note"),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    lastStatus: text("last_status"),
    lastError: text("last_error"),
    lastItemCount: integer("last_item_count"),
    createdAt,
    updatedAt,
  },
  (t) => [
    check("sources_type_check", sql`${t.type} in ('rss', 'github_releases', 'hn_query', 'arxiv_query')`),
    check("sources_trust_check", sql`${t.trust} in ('official', 'editorial', 'community')`),
  ],
).enableRLS();

export const feedItems = pgTable(
  "feed_items",
  {
    id: serial("id").primaryKey(),
    sourceId: integer("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    url: text("url").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    dedupeKey: text("dedupe_key").notNull(),
    title: text("title").notNull(),
    titleKey: text("title_key"),
    titleZh: text("title_zh"),
    excerpt: text("excerpt").notNull().default(""),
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
    raw: jsonb("raw").$type<Record<string, unknown>>(),
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    ...searchVectors(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("feed_items_dedupe_key_idx").on(t.dedupeKey),
    uniqueIndex("feed_items_source_external_idx").on(t.sourceId, t.externalId),
    index("feed_items_approved_published_idx")
      .on(t.publishedAt.desc().nullsLast(), t.id.desc())
      .where(sql`${t.status} = 'approved'`),
    index("feed_items_pending_queue_idx")
      .on(t.score.desc(), t.publishedAt.desc().nullsLast(), t.id.desc())
      .where(sql`${t.status} = 'pending'`),
    index("feed_items_status_decided_idx").on(t.status, t.decidedAt.desc().nullsLast(), t.id.desc()),
    index("feed_items_type_idx").on(t.itemType),
    index("feed_items_title_key_idx").on(t.titleKey, t.createdAt).where(sql`${t.titleKey} is not null`),
    index("feed_items_topic_slugs_idx")
      .using("gin", t.topicSlugs.op("jsonb_path_ops"))
      .where(sql`${t.status} = 'approved'`),
    index("feed_items_search_idx").using("gin", t.searchVector).where(sql`${t.status} = 'approved'`),
    check(
      "feed_items_type_check",
      sql`${t.itemType} in ('release', 'blog', 'paper', 'news', 'discussion', 'video', 'repo')`,
    ),
    check("feed_items_status_check", sql`${t.status} in ('pending', 'approved', 'rejected', 'archived')`),
  ],
).enableRLS();

export const ingestRuns = pgTable(
  "ingest_runs",
  {
    id: serial("id").primaryKey(),
    trigger: text("trigger").notNull(),
    status: text("status").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    stats: jsonb("stats").$type<Record<string, unknown>>(),
    error: text("error"),
  },
  (t) => [
    check("ingest_runs_trigger_check", sql`${t.trigger} in ('manual', 'cron')`),
    check("ingest_runs_status_check", sql`${t.status} in ('running', 'ok', 'error')`),
  ],
).enableRLS();

export const admins = pgTable(
  "admins",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt,
  },
  (t) => [uniqueIndex("admins_email_idx").on(t.email)],
).enableRLS();
