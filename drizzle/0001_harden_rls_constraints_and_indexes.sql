ALTER TABLE "admins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "feed_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ingest_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tools" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "topics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP INDEX "feed_items_status_published_idx";--> statement-breakpoint
DROP INDEX "feed_items_source_idx";--> statement-breakpoint
DROP INDEX "sources_enabled_idx";--> statement-breakpoint
DROP INDEX "feed_items_title_key_idx";--> statement-breakpoint
DROP INDEX "feed_items_topic_slugs_idx";--> statement-breakpoint
DROP INDEX "feed_items_search_idx";--> statement-breakpoint
DROP INDEX "tools_platforms_idx";--> statement-breakpoint
DROP INDEX "tools_topic_slugs_idx";--> statement-breakpoint
DROP INDEX "tools_search_idx";--> statement-breakpoint
DROP INDEX "topics_search_idx";--> statement-breakpoint
CREATE INDEX "feed_items_approved_published_idx" ON "feed_items" USING btree ("published_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "feed_items"."status" = 'approved';--> statement-breakpoint
CREATE INDEX "feed_items_pending_queue_idx" ON "feed_items" USING btree ("score" DESC NULLS LAST,"published_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "feed_items"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "feed_items_status_decided_idx" ON "feed_items" USING btree ("status","decided_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "feed_items_title_key_idx" ON "feed_items" USING btree ("title_key","created_at") WHERE "feed_items"."title_key" is not null;--> statement-breakpoint
CREATE INDEX "feed_items_topic_slugs_idx" ON "feed_items" USING gin ("topic_slugs" jsonb_path_ops) WHERE "feed_items"."status" = 'approved';--> statement-breakpoint
CREATE INDEX "feed_items_search_idx" ON "feed_items" USING gin ("search_vector") WHERE "feed_items"."status" = 'approved';--> statement-breakpoint
CREATE INDEX "tools_platforms_idx" ON "tools" USING gin ("platforms" jsonb_path_ops) WHERE "tools"."published" = true;--> statement-breakpoint
CREATE INDEX "tools_topic_slugs_idx" ON "tools" USING gin ("topic_slugs" jsonb_path_ops) WHERE "tools"."published" = true;--> statement-breakpoint
CREATE INDEX "tools_search_idx" ON "tools" USING gin ("search_vector") WHERE "tools"."published" = true;--> statement-breakpoint
CREATE INDEX "topics_search_idx" ON "topics" USING gin ("search_vector") WHERE "topics"."published" = true;--> statement-breakpoint
ALTER TABLE "feed_items" ADD CONSTRAINT "feed_items_type_check" CHECK ("feed_items"."item_type" in ('release', 'blog', 'paper', 'news', 'discussion', 'video', 'repo'));--> statement-breakpoint
ALTER TABLE "feed_items" ADD CONSTRAINT "feed_items_status_check" CHECK ("feed_items"."status" in ('pending', 'approved', 'rejected', 'archived'));--> statement-breakpoint
ALTER TABLE "ingest_runs" ADD CONSTRAINT "ingest_runs_trigger_check" CHECK ("ingest_runs"."trigger" in ('manual', 'cron'));--> statement-breakpoint
ALTER TABLE "ingest_runs" ADD CONSTRAINT "ingest_runs_status_check" CHECK ("ingest_runs"."status" in ('running', 'ok', 'error'));--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_type_check" CHECK ("sources"."type" in ('rss', 'github_releases', 'hn_query', 'arxiv_query'));--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_trust_check" CHECK ("sources"."trust" in ('official', 'editorial', 'community'));--> statement-breakpoint
ALTER TABLE "tools" ADD CONSTRAINT "tools_category_check" CHECK ("tools"."category" in ('inference', 'chat', 'rag', 'agent', 'image', 'av', 'models', 'resources'));--> statement-breakpoint
ALTER TABLE "tools" ADD CONSTRAINT "tools_pricing_check" CHECK ("tools"."pricing" in ('open', 'free', 'freemium', 'paid'));--> statement-breakpoint
ALTER TABLE "tools" ADD CONSTRAINT "tools_hardware_check" CHECK ("tools"."hardware" in ('cpu', 'gpu', 'high-end', 'none'));--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
  END IF;
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;
    END IF;
  END IF;
  IF to_regclass('drizzle.__drizzle_migrations') IS NOT NULL THEN
    ALTER TABLE "drizzle"."__drizzle_migrations" ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;