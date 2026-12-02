import { asc, eq } from "drizzle-orm";

import { feedItems, ingestRuns, sources, type Database } from "@/db";
import type { FeedItemStatus } from "@/modules/content/contracts";
import { toSearchField } from "@/modules/search/tokenize";

import { arxivAdapter } from "./adapters/arxiv";
import { hnAdapter } from "./adapters/hn";
import { rssAdapter, type AdapterContext } from "./adapters/rss";
import { errorMessage } from "./http";
import { canonicalizeUrl, dedupeKeyFor, htmlToText, titleKeyFor, truncate } from "./normalize";
import { scoreEntry } from "./score";
import { refreshStars, titleSeenRecently } from "./store";
import type { IngestSummary, RawEntry, SourceRow } from "./types";

export interface IngestOptions {
  trigger: "manual" | "cron";
  now?: Date;
  githubToken?: string | null;
  /** 同时抓取的来源数。 */
  concurrency?: number;
}

type NewFeedItem = typeof feedItems.$inferInsert;

const DAY_MS = 86_400_000;
const EXCERPT_LENGTH = 400;
const DEFAULT_CONCURRENCY = 4;
const POSTGRES_UNIQUE_VIOLATION = "23505";

/** 首次抓取往回看的天数。之后每次都多看几天，覆盖时区误差和迟到的内容。 */
const FIRST_RUN_LOOKBACK_DAYS = 10;

function lookbackDaysFor(source: SourceRow, now: Date): number {
  if (!source.lastFetchedAt) return FIRST_RUN_LOOKBACK_DAYS;
  const gapDays = (now.getTime() - source.lastFetchedAt.getTime()) / DAY_MS;
  return Math.max(3, Math.min(14, gapDays + 2));
}

function adapterFor(source: SourceRow) {
  switch (source.type) {
    case "rss":
    case "github_releases":
      return rssAdapter;
    case "hn_query":
      return hnAdapter;
    case "arxiv_query":
      return arxivAdapter;
    default:
      throw new Error(`未知的来源类型：${String(source.type)}`);
  }
}

function pointsOf(extra: RawEntry["extra"]): number | undefined {
  const points = extra?.points;
  return typeof points === "number" ? points : undefined;
}

/** 固定并发数地跑完一批任务，结果按输入顺序返回。 */
async function runPool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}

interface SourceOutcome {
  source: SourceRow;
  status: "ok" | "error";
  itemCount: number;
  error: string | null;
}

/**
 * 把一条原始内容变成待写入的记录。返回 null 表示这次不要写入（地址重复、标题重复或信息不全）。
 */
async function toFeedItem(
  db: Database,
  raw: RawEntry,
  source: SourceRow,
  now: Date,
  seenUrls: Set<string>,
): Promise<{ item: NewFeedItem | null; duplicate: boolean }> {
  const url = raw.url.trim();
  if (!/^https?:\/\//i.test(url)) return { item: null, duplicate: false };

  const canonicalUrl = canonicalizeUrl(url);
  const dedupeKey = dedupeKeyFor(canonicalUrl);
  if (seenUrls.has(dedupeKey)) return { item: null, duplicate: true };
  seenUrls.add(dedupeKey);

  // 标题里常有转义的实体甚至内联标签，统一成纯文本。
  const title = htmlToText(raw.title).replace(/\s+/g, " ").trim();
  if (!title) return { item: null, duplicate: false };

  const titleKey = titleKeyFor(title);
  if (titleKey && (await titleSeenRecently(db, titleKey, now))) return { item: null, duplicate: true };

  const excerpt = truncate(htmlToText(raw.content), EXCERPT_LENGTH);
  const scored = scoreEntry({ title, excerpt, extraPoints: pointsOf(raw.extra) }, source);
  const minScore = source.minScore ?? 0;

  let status: FeedItemStatus;
  let rejectReason: string | null = null;
  if (!scored.relevant) {
    status = "rejected";
    rejectReason = "off-topic";
  } else if (scored.score < minScore) {
    status = "rejected";
    rejectReason = "low-score";
  } else {
    status = source.autoApprove && scored.autoApprovable ? "approved" : "pending";
  }

  // 发布时间明显超前于现在的，多半是来源的时区或格式问题，宁可不显示。
  const publishedAt =
    raw.publishedAt && raw.publishedAt.getTime() <= now.getTime() + DAY_MS ? raw.publishedAt : null;

  return {
    item: {
      sourceId: source.id,
      externalId: raw.externalId,
      url,
      canonicalUrl,
      dedupeKey,
      title,
      titleKey,
      excerpt,
      author: raw.author,
      publishedAt,
      itemType: raw.itemType,
      score: scored.score,
      status,
      rejectReason,
      topicSlugs: scored.topics,
      approvedAt: status === "approved" ? now : null,
      decidedAt: status === "pending" ? null : now,
      raw: { ...raw.extra, matchedTerms: scored.matchedTerms },
      searchTitle: toSearchField(title),
      searchBody: toSearchField(excerpt),
      createdAt: now,
    },
    duplicate: false,
  };
}

function emptySummary(runId: number, startedAt: Date): IngestSummary {
  return {
    runId,
    startedAt,
    finishedAt: startedAt,
    sourceCount: 0,
    sourcesOk: 0,
    fetched: 0,
    inserted: 0,
    duplicates: 0,
    pending: 0,
    autoApproved: 0,
    rejected: 0,
    starsRefreshed: 0,
    errors: [],
  };
}

/**
 * 跑一轮抓取：拉取所有启用的来源，归一化、去重、打分后写入。
 * 这个函数不依赖 Next.js，命令行脚本和定时接口都调用它。
 */
export async function runIngest(db: Database, options: IngestOptions): Promise<IngestSummary> {
  const now = options.now ?? new Date();
  const startedAt = new Date();
  const [run] = await db
    .insert(ingestRuns)
    .values({ trigger: options.trigger, status: "running", startedAt })
    .returning({ id: ingestRuns.id });
  const summary = emptySummary(run.id, startedAt);

  try {
    const enabledSources = await db.select().from(sources).where(eq(sources.enabled, true)).orderBy(asc(sources.id));
    summary.sourceCount = enabledSources.length;

    const seenUrls = new Set<string>();
    const candidates: NewFeedItem[] = [];

    const outcomes = await runPool(enabledSources, options.concurrency ?? DEFAULT_CONCURRENCY, async (source) => {
      try {
        const context: AdapterContext = { now, lookbackDays: lookbackDaysFor(source, now) };
        const entries = await adapterFor(source)(source, context);
        let itemCount = 0;
        for (const raw of entries) {
          const { item, duplicate } = await toFeedItem(db, raw, source, now, seenUrls);
          if (duplicate) summary.duplicates++;
          if (item) {
            candidates.push(item);
            itemCount++;
          }
        }
        summary.fetched += entries.length;
        summary.sourcesOk++;
        return { source, status: "ok", itemCount, error: null } satisfies SourceOutcome;
      } catch (error) {
        summary.errors.push({ source: source.name, message: errorMessage(error) });
        return { source, status: "error", itemCount: 0, error: errorMessage(error) } satisfies SourceOutcome;
      }
    });

    for (const item of candidates) {
      try {
        const inserted = await db
          .insert(feedItems)
          .values(item)
          .onConflictDoNothing({ target: feedItems.dedupeKey })
          .returning({ id: feedItems.id, status: feedItems.status });
        if (inserted.length === 0) {
          summary.duplicates++;
        } else {
          summary.inserted++;
          const status = inserted[0]?.status;
          if (status === "pending") summary.pending++;
          else if (status === "approved") summary.autoApproved++;
          else summary.rejected++;
        }
      } catch (error) {
        // 同一来源里 guid 相同但地址变了的情况，会撞上 (source_id, external_id) 的唯一约束。
        if ((error as { code?: string }).code === POSTGRES_UNIQUE_VIOLATION) {
          summary.duplicates++;
          continue;
        }
        throw error;
      }
    }

    for (const outcome of outcomes) {
      await db
        .update(sources)
        .set({
          lastFetchedAt: now,
          lastStatus: outcome.status,
          lastError: outcome.error,
          lastItemCount: outcome.itemCount,
        })
        .where(eq(sources.id, outcome.source.id));
    }

    const stars = await refreshStars(db, { now, githubToken: options.githubToken ?? null });
    summary.starsRefreshed = stars.refreshed;
    if (stars.error) summary.errors.push({ source: "GitHub 星标刷新", message: stars.error });

    await db
      .update(ingestRuns)
      .set({
        // 个别来源失效是常态，只要有来源抓成功这一轮就算成功，错误逐条记录在案。
        status: summary.sourcesOk > 0 ? "ok" : "error",
        finishedAt: new Date(),
        error: summary.errors.length > 0 ? summary.errors.map((e) => `${e.source}: ${e.message}`).join("\n") : null,
        stats: {
          sourceCount: summary.sourceCount,
          sourcesOk: summary.sourcesOk,
          fetched: summary.fetched,
          inserted: summary.inserted,
          duplicates: summary.duplicates,
          pending: summary.pending,
          autoApproved: summary.autoApproved,
          rejected: summary.rejected,
          starsRefreshed: summary.starsRefreshed,
        },
      })
      .where(eq(ingestRuns.id, run.id));
  } catch (error) {
    await db
      .update(ingestRuns)
      .set({ status: "error", finishedAt: new Date(), error: errorMessage(error) })
      .where(eq(ingestRuns.id, run.id));
    throw error;
  }

  summary.finishedAt = new Date();
  return summary;
}
