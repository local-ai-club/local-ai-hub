import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

import { getDatabase } from "@/db";
import { CONTENT_TAG, FEED_TAG } from "@/modules/content/queries";
import { acquireIngestLock, releaseIngestLock } from "@/modules/ingest/lock";
import { runIngest } from "@/modules/ingest/run";

/**
 * 定时抓取的入口，由系统 cron 每小时调用一次：
 *   curl -X POST https://你的域名/api/cron/ingest -H "Authorization: Bearer $CRON_SECRET"
 * POST 请求不会被缓存，也不需要数据库之外的其他东西。
 */

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;
  // 先各自做一次摘要再比较，长度不同的输入耗时也一致。
  const presented = createHash("sha256").update(header.slice(7)).digest();
  const expected = createHash("sha256").update(secret).digest();
  return timingSafeEqual(presented, expected);
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!acquireIngestLock()) {
    return Response.json({ ok: true, skipped: "already running" }, { status: 202 });
  }

  try {
    const summary = await runIngest(getDatabase(), {
      trigger: "cron",
      githubToken: process.env.GITHUB_TOKEN ?? null,
    });
    // 只有真的写进了新内容才让访客看到的页面缓存失效。
    if (summary.inserted > 0 || summary.starsRefreshed > 0) {
      revalidateTag(FEED_TAG, { expire: 0 });
      revalidateTag(CONTENT_TAG, { expire: 0 });
    }
    return Response.json({
      ok: true,
      sources: { ok: summary.sourcesOk, total: summary.sourceCount },
      fetched: summary.fetched,
      inserted: summary.inserted,
      duplicates: summary.duplicates,
      pending: summary.pending,
      autoApproved: summary.autoApproved,
      rejected: summary.rejected,
      starsRefreshed: summary.starsRefreshed,
      errors: summary.errors,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  } finally {
    releaseIngestLock();
  }
}
