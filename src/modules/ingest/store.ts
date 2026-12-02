import { and, asc, eq, isNotNull, sql } from "drizzle-orm";

import { feedItems, tools, type Database } from "@/db";

import { fetchJson } from "./http";

const DAY_MS = 86_400_000;

/** 标题去重的回看窗口：同一件事在不同来源之间通常几天内就会重复出现。 */
const TITLE_WINDOW_DAYS = 14;

/** 最近是否已经有一条标题相同的条目。 */
export async function titleSeenRecently(db: Database, titleKey: string, now: Date): Promise<boolean> {
  const rows = await db
    .select({ id: feedItems.id })
    .from(feedItems)
    .where(
      and(
        eq(feedItems.titleKey, titleKey),
        sql`${feedItems.createdAt} >= ${new Date(now.getTime() - TITLE_WINDOW_DAYS * DAY_MS)}`,
      ),
    )
    .limit(1);
  return rows.length > 0;
}

interface GitHubRepo {
  stargazers_count?: number;
  archived?: boolean;
  pushed_at?: string | null;
}

/**
 * 刷新目录条目的 GitHub 星标数。
 * 未登录时 GitHub 每小时只允许 60 次请求，所以没有令牌时每轮只刷新最久没更新的一小批。
 * 触发限流就停下，下一轮接着刷。
 */
export async function refreshStars(
  db: Database,
  options: { now: Date; githubToken?: string | null },
): Promise<{ refreshed: number; error: string | null }> {
  const limit = options.githubToken ? 120 : 30;
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };
  if (options.githubToken) headers.authorization = `Bearer ${options.githubToken}`;

  const rows = await db
    .select({ id: tools.id, repoFullName: tools.repoFullName })
    .from(tools)
    .where(and(eq(tools.published, true), isNotNull(tools.repoFullName)))
    .orderBy(sql`${tools.starsFetchedAt} asc nulls first`, asc(tools.id))
    .limit(limit);

  let refreshed = 0;
  for (const row of rows) {
    const fullName = row.repoFullName as string;
    try {
      const repo = await fetchJson<GitHubRepo>(`https://api.github.com/repos/${fullName}`, { headers });
      if (typeof repo.stargazers_count !== "number") continue;
      await db.update(tools).set({ stars: repo.stargazers_count, starsFetchedAt: options.now }).where(eq(tools.id, row.id));
      refreshed++;
    } catch (error) {
      const status = (error as { status?: number }).status;
      // 限流或鉴权问题：继续请求只会继续失败，留给下一轮。
      if (status === 403 || status === 429 || status === 401) {
        return { refreshed, error: `GitHub 接口返回 ${status}，可能是请求额度用完了` };
      }
    }
  }
  return { refreshed, error: null };
}
