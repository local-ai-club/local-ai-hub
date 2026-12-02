import { and, count, desc, eq, ilike, sql, type SQL } from "drizzle-orm";

import { feedItems, getDatabase, ingestRuns, sources, tools, topics } from "@/db";
import type { FeedItemStatus, FeedItemType } from "@/modules/content/contracts";

/**
 * 后台用的查询。一律不缓存：后台看到的必须是此刻数据库里的状态。
 * 这些函数只在请求阶段被调用（后台页面和操作本身就运行在请求阶段）。
 */

export const ADMIN_PAGE_SIZE = 20;

export type AdminQueueItem = typeof feedItems.$inferSelect & { sourceName: string };

export async function getQueueCounts(): Promise<Record<FeedItemStatus, number>> {
  const rows = await getDatabase()
    .select({ status: feedItems.status, total: count() })
    .from(feedItems)
    .groupBy(feedItems.status);
  const counts: Record<FeedItemStatus, number> = { pending: 0, approved: 0, rejected: 0, archived: 0 };
  for (const row of rows) counts[row.status] = row.total;
  return counts;
}

export interface QueueParams {
  status: FeedItemStatus;
  page: number;
  sourceId?: number;
  itemType?: FeedItemType;
  q?: string;
}

export async function listQueueItems(params: QueueParams): Promise<{ items: AdminQueueItem[]; total: number }> {
  const conditions: SQL[] = [eq(feedItems.status, params.status)];
  if (params.sourceId) conditions.push(eq(feedItems.sourceId, params.sourceId));
  if (params.itemType) conditions.push(eq(feedItems.itemType, params.itemType));
  if (params.q) conditions.push(ilike(feedItems.title, `%${params.q.replace(/[%_\\]/g, "\\$&")}%`));
  const where = and(...conditions);
  // 待审池按分数从高到低排，最值得先看的排在最前；其余状态按处理时间从新到旧。
  const order =
    params.status === "pending"
      ? [desc(feedItems.score), desc(feedItems.publishedAt), desc(feedItems.id)]
      : [desc(feedItems.decidedAt), desc(feedItems.id)];

  const [items, totals] = await Promise.all([
    getDatabase()
      .select({ item: feedItems, sourceName: sources.name })
      .from(feedItems)
      .innerJoin(sources, eq(sources.id, feedItems.sourceId))
      .where(where)
      .orderBy(...order)
      .limit(ADMIN_PAGE_SIZE)
      .offset((params.page - 1) * ADMIN_PAGE_SIZE),
    getDatabase().select({ total: count() }).from(feedItems).where(where),
  ]);
  return { items: items.map((row) => ({ ...row.item, sourceName: row.sourceName })), total: totals[0]?.total ?? 0 };
}

export async function getAdminTool(id: number) {
  const rows = await getDatabase().select().from(tools).where(eq(tools.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getAdminToolBySlug(slug: string) {
  const rows = await getDatabase().select({ id: tools.id }).from(tools).where(eq(tools.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function listAdminTools(params: { page: number; category?: string; q?: string }) {
  const conditions: SQL[] = [];
  if (params.category) conditions.push(eq(tools.category, params.category));
  if (params.q) conditions.push(ilike(tools.name, `%${params.q.replace(/[%_\\]/g, "\\$&")}%`));
  const where = and(...conditions);
  const [items, totals] = await Promise.all([
    getDatabase()
      .select({
        id: tools.id,
        slug: tools.slug,
        name: tools.name,
        tagline: tools.tagline,
        category: tools.category,
        published: tools.published,
        featured: tools.featured,
        stars: tools.stars,
        verifiedAt: tools.verifiedAt,
        updatedAt: tools.updatedAt,
      })
      .from(tools)
      .where(where)
      .orderBy(desc(tools.featured), sql`${tools.stars} desc nulls last`, tools.name)
      .limit(ADMIN_PAGE_SIZE * 2)
      .offset((params.page - 1) * ADMIN_PAGE_SIZE * 2),
    getDatabase().select({ total: count() }).from(tools).where(where),
  ]);
  return { items, total: totals[0]?.total ?? 0 };
}

export async function getAdminTopic(id: number) {
  const rows = await getDatabase().select().from(topics).where(eq(topics.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getAdminTopicBySlug(slug: string) {
  const rows = await getDatabase().select({ id: topics.id }).from(topics).where(eq(topics.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function listAdminTopics() {
  return getDatabase()
    .select({
      id: topics.id,
      slug: topics.slug,
      name: topics.name,
      kicker: topics.kicker,
      published: topics.published,
      sortOrder: topics.sortOrder,
      updatedAt: topics.updatedAt,
    })
    .from(topics)
    .orderBy(topics.sortOrder, topics.id);
}

export const listAdminSources = () => getDatabase().select().from(sources).orderBy(sources.id);

export const getAdminSource = async (id: number) => {
  const rows = await getDatabase().select().from(sources).where(eq(sources.id, id)).limit(1);
  return rows[0] ?? null;
};

export const listIngestRuns = (limit = 20) =>
  getDatabase().select().from(ingestRuns).orderBy(desc(ingestRuns.id)).limit(limit);

/** 审核详情页用：按 id 取一条动态，连同它的来源名。任何状态都能取到。 */
export async function getQueueItem(id: number): Promise<AdminQueueItem | null> {
  const rows = await getDatabase()
    .select({ item: feedItems, sourceName: sources.name })
    .from(feedItems)
    .innerJoin(sources, eq(sources.id, feedItems.sourceId))
    .where(eq(feedItems.id, id))
    .limit(1);
  const row = rows[0];
  return row ? { ...row.item, sourceName: row.sourceName } : null;
}

/** 某个来源一共留下多少条动态，其中多少条已发布。删除来源前给操作者看。 */
export async function getFeedItemCountsBySource(sourceId: number): Promise<{ total: number; approved: number }> {
  const rows = await getDatabase()
    .select({ status: feedItems.status, total: count() })
    .from(feedItems)
    .where(eq(feedItems.sourceId, sourceId))
    .groupBy(feedItems.status);
  let approved = 0;
  let total = 0;
  for (const row of rows) {
    total += row.total;
    if (row.status === "approved") approved = row.total;
  }
  return { total, approved };
}
