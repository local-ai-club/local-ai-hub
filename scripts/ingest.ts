import "./load-env";

import { closeDatabase, getDatabase } from "../src/db";
import { runIngest } from "../src/modules/ingest/run";

/** 手动跑一轮抓取。线上由定时任务调用 /api/cron/ingest，走的是同一段逻辑。 */
async function main() {
  const summary = await runIngest(getDatabase(), {
    trigger: "manual",
    githubToken: process.env.GITHUB_TOKEN ?? null,
  });
  const seconds = ((summary.finishedAt.getTime() - summary.startedAt.getTime()) / 1000).toFixed(1);

  console.log(
    [
      `抓取完成，用时 ${seconds}s`,
      `来源 ${summary.sourcesOk}/${summary.sourceCount} 正常，取回 ${summary.fetched} 条`,
      `新写入 ${summary.inserted} 条：待审 ${summary.pending}，自动通过 ${summary.autoApproved}，判为不相关 ${summary.rejected}`,
      `重复 ${summary.duplicates} 条，刷新星标 ${summary.starsRefreshed} 个`,
    ].join("\n"),
  );
  for (const error of summary.errors) {
    console.error(`  ! ${error.source}: ${error.message}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
