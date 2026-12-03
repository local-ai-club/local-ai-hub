import { Suspense } from "react";

export const metadata = { title: "抓取记录" };

import { RunIngestButton } from "@/components/admin/run-ingest-button";
import { PageTitle } from "@/components/admin/form-layout";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { listIngestRuns } from "@/modules/admin/queries";
import { requireAdmin } from "@/modules/admin-auth/session";
import { formatRelativeTime } from "@/lib/format";

type RunStats = {
  sourceCount?: number;
  sourcesOk?: number;
  fetched?: number;
  inserted?: number;
  duplicates?: number;
  pending?: number;
  autoApproved?: number;
  rejected?: number;
  starsRefreshed?: number;
};

function cell(value: number | undefined): string {
  return value === undefined ? "—" : String(value);
}

function runStatusBadge(status: string): { tone: "seal" | "amber" | "red"; label: string } {
  if (status === "ok") return { tone: "seal", label: "完成" };
  if (status === "running") return { tone: "amber", label: "进行中" };
  return { tone: "red", label: "失败" };
}

async function RunsBody() {
  await requireAdmin();
  const runs = await listIngestRuns(40);

  return (
    <>
      <PageTitle title="抓取记录" note="最近 40 轮" />

      <div className="mt-6 max-w-xs">
        <RunIngestButton />
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="spec-table">
          <thead>
            <tr>
              <th scope="col">开始时间</th>
              <th scope="col">触发</th>
              <th scope="col">结果</th>
              <th scope="col">来源正常</th>
              <th scope="col">取回</th>
              <th scope="col">新写入</th>
              <th scope="col">待审</th>
              <th scope="col">自动通过</th>
              <th scope="col">不相关</th>
              <th scope="col">重复</th>
              <th scope="col">星标刷新</th>
              <th scope="col">报错</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => {
              const stats = (run.stats ?? {}) as RunStats;
              const badge = runStatusBadge(run.status);
              const seconds =
                run.finishedAt ? ((run.finishedAt.getTime() - run.startedAt.getTime()) / 1000).toFixed(1) : "—";
              return (
                <tr key={run.id}>
                  <td className="whitespace-nowrap">
                    {formatRelativeTime(run.startedAt)}
                    <span className="block font-mono text-xs text-ink-3">用时 {seconds}s</span>
                  </td>
                  <td className="whitespace-nowrap">{run.trigger === "cron" ? "定时" : "手动"}</td>
                  <td>
                    <Tag tone={badge.tone}>{badge.label}</Tag>
                  </td>
                  <td className="font-mono text-[13px] tabular-nums">
                    {cell(stats.sourcesOk)}/{cell(stats.sourceCount)}
                  </td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.fetched)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.inserted)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.pending)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.autoApproved)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.rejected)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.duplicates)}</td>
                  <td className="font-mono text-[13px] tabular-nums">{cell(stats.starsRefreshed)}</td>
                  <td className="max-w-[24rem] text-[13px] leading-5 whitespace-pre-line text-red">{run.error}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {runs.length === 0 && (
          <p className="border-b border-rule py-6 text-sm leading-relaxed text-ink-2">还没有跑过抓取。</p>
        )}
      </div>
    </>
  );
}

export default function AdminRunsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} />}>
      <RunsBody />
    </Suspense>
  );
}
