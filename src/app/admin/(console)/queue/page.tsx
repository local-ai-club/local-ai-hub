import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "待审池" };

import { SelectAll } from "@/components/admin/select-all";
import { PageTitle } from "@/components/admin/form-layout";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/forms";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { Pagination } from "@/components/ui/pagination";
import { queueAction } from "@/app/admin/actions";
import {
  FEED_ITEM_STATUSES,
  FEED_ITEM_STATUS_LABELS,
  FEED_ITEM_TYPES,
  FEED_ITEM_TYPE_LABELS,
  type FeedItemStatus,
  type FeedItemType,
} from "@/modules/content/contracts";
import { ADMIN_PAGE_SIZE, getQueueCounts, listAdminSources, listQueueItems } from "@/modules/admin/queries";
import { requireAdmin } from "@/modules/admin-auth/session";
import { formatShortDate } from "@/lib/format";
import { totalPages } from "@/modules/content/filters";
import { asRoute } from "@/lib/routes";

const TAB_NOTES: Record<FeedItemStatus, string> = {
  pending: "等人工判断，分数高的在前",
  approved: "访客可见",
  rejected: "包括被判为不相关的，调词典和阈值时可以回看",
  archived: "不再展示，需要时可以打回",
};

function parseStatus(value: string | string[] | undefined): FeedItemStatus {
  const candidate = Array.isArray(value) ? value[0] : value;
  return FEED_ITEM_STATUSES.includes(candidate as FeedItemStatus) ? (candidate as FeedItemStatus) : "pending";
}

function itemTypeOf(value: string | string[] | undefined): FeedItemType | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  return FEED_ITEM_TYPES.includes(candidate as FeedItemType) ? (candidate as FeedItemType) : undefined;
}

function sourceIdOf(value: string | string[] | undefined): number | undefined {
  const candidate = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(candidate) && candidate > 0 ? candidate : undefined;
}

function pageNumber(value: string | string[] | undefined): number {
  const candidate = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(candidate) && candidate >= 1 ? candidate : 1;
}

async function QueueBody({ searchParams }: Pick<PageProps<"/admin/queue">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const status = parseStatus(params.status);
  const page = pageNumber(params.page);
  const sourceId = sourceIdOf(params.source);
  const itemType = itemTypeOf(params.type);

  const [{ items, total }, counts, sourceList] = await Promise.all([
    listQueueItems({ status, page, sourceId, itemType }),
    getQueueCounts(),
    listAdminSources(),
  ]);

  const keepParams = (overrides: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = { status, source: sourceId, type: itemType, ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value !== undefined && value !== "") search.set(key, String(value));
    }
    const query = search.toString();
    return query ? `/admin/queue?${query}` : "/admin/queue";
  };
  const pages = totalPages(total, ADMIN_PAGE_SIZE);
  const matched = (item: (typeof items)[number]) => (item.raw?.matchedTerms as string[] | undefined) ?? [];

  return (
    <>
      <PageTitle title="待审池" note={TAB_NOTES[status]} />

      <ul className="mt-6 flex flex-wrap gap-1 border-b border-rule-strong pb-2">
        {FEED_ITEM_STATUSES.map((tab) => {
          const active = tab === status;
          return (
            <li key={tab}>
              <Link
                href={asRoute(keepParams({ status: tab, page: undefined }))}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex h-8 items-center gap-2 rounded-none bg-ink px-3 text-[13px] leading-5 text-paper"
                    : "inline-flex h-8 items-center gap-2 rounded-none px-3 text-[13px] leading-5 text-ink-2 hover:bg-seal-tint hover:text-ink"
                }
              >
                {FEED_ITEM_STATUS_LABELS[tab]}
                <span className="font-mono tabular-nums">{counts[tab]}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <AutoSubmitForm action="/admin/queue" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="status" value={status} />
          <label className="flex items-center gap-2 text-sm text-ink-2">
            来源
            <span className="w-56">
              <Select name="source" defaultValue={sourceId ?? ""}>
                <option value="">全部</option>
                {sourceList.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </Select>
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            类型
            <span className="w-36">
              <Select name="type" defaultValue={itemType ?? ""}>
                <option value="">全部</option>
                {FEED_ITEM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {FEED_ITEM_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </span>
          </label>
        </AutoSubmitForm>
        <p className="ml-auto font-mono text-[13px] leading-6 text-ink-2">
          共 {total} 条 · 第 {page} / {pages} 页
        </p>
      </div>

      <form action={queueAction} className="mt-4">
        {status === "pending" && items.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-b border-rule py-3">
            <SelectAll />
            <span className="text-sm text-ink-2">全选本页</span>
            <Button type="submit" name="bulk" value="approved" variant="solid" size="sm">
              批量通过
            </Button>
            <Button type="submit" name="bulk" value="rejected" variant="danger" size="sm">
              批量拒绝
            </Button>
          </div>
        )}

        {items.length === 0 ? (
          <p className="border-b border-rule py-8 text-sm leading-relaxed text-ink-2">
            这个状态下没有内容。
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="spec-table">
              <thead>
                <tr>
                  {status === "pending" && <th scope="col" className="w-8" aria-label="选择" />}
                  <th scope="col">内容</th>
                  <th scope="col">来源</th>
                  <th scope="col">分数</th>
                  <th scope="col">日期</th>
                  <th scope="col">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    {status === "pending" && (
                      <td>
                        <input
                          type="checkbox"
                          name="ids"
                          value={item.id}
                          aria-label={`选择：${item.title}`}
                          className="h-4 w-4 rounded-none border-rule-strong accent-seal"
                        />
                      </td>
                    )}
                    <td className="max-w-[34rem]">
                      <Link
                        href={`/admin/queue/${item.id}`}
                        className="font-medium text-ink hover:text-seal hover:underline"
                      >
                        {item.titleZh ?? item.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-[13px] leading-5 text-ink-3">{item.excerpt}</p>
                      {matched(item).length > 0 && (
                        <p className="mt-1 font-mono text-xs leading-5 text-ink-3">命中：{matched(item).join("、")}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <Tag>{item.sourceName}</Tag>
                    </td>
                    <td className="font-mono text-[13px] tabular-nums">{item.score}</td>
                    <td className="whitespace-nowrap font-mono text-[13px]">
                      {item.publishedAt ? formatShortDate(item.publishedAt) : "—"}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {status === "pending" && (
                          <>
                            <Button type="submit" name="approve" value={item.id} variant="solid" size="sm">
                              通过
                            </Button>
                            <Button type="submit" name="reject" value={item.id} variant="danger" size="sm">
                              拒绝
                            </Button>
                          </>
                        )}
                        {status === "approved" && (
                          <>
                            <Button type="submit" name="archive" value={item.id} size="sm">
                              归档
                            </Button>
                            <Button type="submit" name="reject" value={item.id} variant="danger" size="sm">
                              撤下并拒绝
                            </Button>
                          </>
                        )}
                        {(status === "rejected" || status === "archived") && (
                          <Button type="submit" name="restore" value={item.id} size="sm">
                            打回待审
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </form>

      <Pagination
        page={page}
        totalPages={pages}
        hrefFor={(next) => keepParams({ page: next > 1 ? next : undefined })}
      />
    </>
  );
}

export default function AdminQueuePage({ searchParams }: PageProps<"/admin/queue">) {
  return (
    <Suspense fallback={<ListSkeleton rows={10} />}>
      <QueueBody searchParams={searchParams} />
    </Suspense>
  );
}
