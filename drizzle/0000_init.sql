CREATE TABLE "admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feed_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_id" integer NOT NULL,
	"external_id" text NOT NULL,
	"url" text NOT NULL,
	"canonical_url" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"title" text NOT NULL,
	"title_key" text,
	"title_zh" text,
	"excerpt" text DEFAULT '' NOT NULL,
	"summary_zh" text,
	"author" text,
	"published_at" timestamp with time zone,
	"item_type" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"reject_reason" text,
	"is_featured" boolean DEFAULT false NOT NULL,
	"topic_slugs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"approved_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"raw" jsonb,
	"search_title" text DEFAULT '' NOT NULL,
	"search_body" text DEFAULT '' NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS ((setweight(to_tsvector('simple', "search_title"), 'A') || setweight(to_tsvector('simple', "search_body"), 'B'))) STORED,
	"search_title_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', "search_title")) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingest_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"trigger" text NOT NULL,
	"status" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"stats" jsonb,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"url" text,
	"query" text,
	"home_url" text,
	"trust" text NOT NULL,
	"auto_approve" boolean DEFAULT false NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"topic_hints" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"min_score" integer,
	"note" text,
	"last_fetched_at" timestamp with time zone,
	"last_status" text,
	"last_error" text,
	"last_item_count" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tools" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"summary" text NOT NULL,
	"best_for" text NOT NULL,
	"highlights" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"category" text NOT NULL,
	"platforms" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"license" text NOT NULL,
	"is_open_source" boolean NOT NULL,
	"pricing" text NOT NULL,
	"hardware" text NOT NULL,
	"hardware_note" text,
	"website_url" text NOT NULL,
	"repo_url" text,
	"repo_full_name" text,
	"docs_url" text,
	"stars" integer,
	"stars_fetched_at" timestamp with time zone,
	"topic_slugs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"verified_at" timestamp with time zone,
	"search_title" text DEFAULT '' NOT NULL,
	"search_body" text DEFAULT '' NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS ((setweight(to_tsvector('simple', "search_title"), 'A') || setweight(to_tsvector('simple', "search_body"), 'B'))) STORED,
	"search_title_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', "search_title")) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kicker" text NOT NULL,
	"summary" text NOT NULL,
	"body" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"search_title" text DEFAULT '' NOT NULL,
	"search_body" text DEFAULT '' NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS ((setweight(to_tsvector('simple', "search_title"), 'A') || setweight(to_tsvector('simple', "search_body"), 'B'))) STORED,
	"search_title_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', "search_title")) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feed_items" ADD CONSTRAINT "feed_items_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "feed_items_dedupe_key_idx" ON "feed_items" USING btree ("dedupe_key");--> statement-breakpoint
CREATE UNIQUE INDEX "feed_items_source_external_idx" ON "feed_items" USING btree ("source_id","external_id");--> statement-breakpoint
CREATE INDEX "feed_items_status_published_idx" ON "feed_items" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "feed_items_type_idx" ON "feed_items" USING btree ("item_type");--> statement-breakpoint
CREATE INDEX "feed_items_source_idx" ON "feed_items" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "feed_items_title_key_idx" ON "feed_items" USING btree ("title_key");--> statement-breakpoint
CREATE INDEX "feed_items_topic_slugs_idx" ON "feed_items" USING gin ("topic_slugs");--> statement-breakpoint
CREATE INDEX "feed_items_search_idx" ON "feed_items" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "sources_enabled_idx" ON "sources" USING btree ("enabled");--> statement-breakpoint
CREATE UNIQUE INDEX "tools_slug_idx" ON "tools" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "tools_category_idx" ON "tools" USING btree ("category");--> statement-breakpoint
CREATE INDEX "tools_platforms_idx" ON "tools" USING gin ("platforms");--> statement-breakpoint
CREATE INDEX "tools_topic_slugs_idx" ON "tools" USING gin ("topic_slugs");--> statement-breakpoint
CREATE INDEX "tools_search_idx" ON "tools" USING gin ("search_vector");--> statement-breakpoint
CREATE UNIQUE INDEX "topics_slug_idx" ON "topics" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "topics_search_idx" ON "topics" USING gin ("search_vector");