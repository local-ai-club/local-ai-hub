"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { FeedRow } from "@/components/site/feed-row";
import { ActiveFilters, SortLinks } from "@/components/site/filters";
import { Select } from "@/components/ui/forms";
import { Pagination } from "@/components/ui/pagination";
import { SearchParamsSync } from "@/components/ui/search-params-sync";
import { asRoute } from "@/lib/routes";
import { FEED_ITEM_TYPES, FEED_ITEM_TYPE_LABELS } from "@/modules/content/contracts";
import {
  buildHref,
  feedFiltersToParams,
  parseFeedFilters,
  totalPages,
  type Params,
} from "@/modules/content/filters";
import type { FeedFacets, FeedItemListItem } from "@/modules/content/queries";
import {
  interceptSamePathClick,
  loadStaticFeed,
  searchParamsToRecord,
} from "@/modules/static/client-loader";
import { STATIC_PAGE_SIZE, queryStaticFeed } from "@/modules/static/client-query";
import { toFeedListItem, type StaticFeedPayload, type StaticFeedRecord } from "@/modules/static/types";

interface StaticFeedViewProps {
  initialItems: StaticFeedRecord[];
  initialTotal: number;
  initialFacets: FeedFacets;
  initialTopicNames: Record<string, string>;
}

export function StaticFeedView({
  initialItems,
  initialTotal,
  initialFacets,
  initialTopicNames,
}: StaticFeedViewProps) {
  const router = useRouter();
  const [queryString, setQueryString] = useState("");
  const [payload, setPayload] = useState<StaticFeedPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const handleQueryChange = useCallback((next: string) => {
    setQueryString(next);
  }, []);

  const filters = useMemo(
    () => parseFeedFilters(searchParamsToRecord(new URLSearchParams(queryString))),
    [queryString],
  );

  const isDefaultView =
    !filters.topic && !filters.source && !filters.type && filters.sort === "latest" && filters.page === 1;

  useEffect(() => {
    if (payload) return;
    let active = true;
    loadStaticFeed()
      .then((data) => {
        if (active) {
          setPayload(data);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "加载动态索引失败");
      });
    return () => {
      active = false;
    };
  }, [payload, retryTick, queryString]);

  const facets = payload?.facets ?? initialFacets;
  const topicNames = payload?.topicNames ?? initialTopicNames;

  // 默认首屏直接使用预渲染数据，不因拉取索引而重算，也避免索引失败覆盖已有首屏。
  const { items, total }: { items: FeedItemListItem[]; total: number } = useMemo(() => {
    if (isDefaultView) {
      return { items: initialItems.map(toFeedListItem), total: initialTotal };
    }
    if (payload) {
      return queryStaticFeed(payload.items, filters, STATIC_PAGE_SIZE.feed);
    }
    return { items: [], total: 0 };
  }, [payload, filters, isDefaultView, initialItems, initialTotal]);

  const base = feedFiltersToParams(filters);
  const pages = totalPages(total, STATIC_PAGE_SIZE.feed);

  const navigate = (href: string) => {
    router.push(asRoute(href), { scroll: false });
  };

  const updateFilter = (patch: Partial<Params>) => {
    navigate(buildHref("/feed", { ...base, ...patch, page: undefined }));
  };

  const clearHrefFor = (key: string) => {
    const next: Params = { ...base, page: undefined };
    delete next[key];
    return buildHref("/feed", next);
  };

  const chips = [
    ...(filters.topic
      ? [{ key: "topic", label: `专题：${topicNames[filters.topic] ?? filters.topic}`, href: clearHrefFor("topic") }]
      : []),
    ...(filters.type
      ? [{ key: "type", label: `类型：${FEED_ITEM_TYPE_LABELS[filters.type]}`, href: clearHrefFor("type") }]
      : []),
    ...(filters.source
      ? [
          {
            key: "source",
            label: `来源：${facets.sources.find((s) => s.id === filters.source)?.name ?? filters.source}`,
            href: clearHrefFor("source"),
          },
        ]
      : []),
  ];

  const topicOptions = Object.entries(facets.topics)
    .map(([slug, count]) => ({ value: slug, label: `${topicNames[slug] ?? slug}（${count}）` }))
    .sort((a, b) => a.label.localeCompare(b.label, "zh-CN"));

  const activeLoadError = !isDefaultView && !payload ? loadError : null;
  const isLoadingFiltered = !payload && !isDefaultView && !activeLoadError;

  const retryLoad = () => {
    setLoadError(null);
    setRetryTick((tick) => tick + 1);
  };

  return (
    <div onClick={(event) => interceptSamePathClick(event, "/feed", navigate)}>
      <SearchParamsSync onChange={handleQueryChange} />
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-ink-2">
            专题
            <span className="w-48">
              <Select
                name="topic"
                value={filters.topic ?? ""}
                onChange={(event) => updateFilter({ topic: event.target.value || undefined })}
              >
                <option value="">全部</option>
                {topicOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            类型
            <span className="w-36">
              <Select
                name="type"
                value={filters.type ?? ""}
                onChange={(event) => updateFilter({ type: event.target.value || undefined })}
              >
                <option value="">全部</option>
                {FEED_ITEM_TYPES.filter((type) => (facets.types[type] ?? 0) > 0).map((type) => (
                  <option key={type} value={type}>
                    {FEED_ITEM_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            来源
            <span className="w-56">
              <Select
                name="source"
                value={filters.source ? String(filters.source) : ""}
                onChange={(event) => updateFilter({ source: event.target.value || undefined })}
              >
                <option value="">全部</option>
                {facets.sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </Select>
            </span>
          </label>
        </div>

        <SortLinks
          label="排序方式"
          current={filters.sort}
          options={[
            { value: "latest", label: "最新在前", href: buildHref("/feed", { ...base, sort: undefined, page: undefined }) },
            { value: "score", label: "按热度", href: buildHref("/feed", { ...base, sort: "score", page: undefined }) },
          ]}
        />
      </div>

      <div className="mt-6 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule-strong pb-2">
        <p className="font-mono text-[13px] leading-6 text-ink-2">
          {isLoadingFiltered ? "正在加载动态索引…" : `共 ${total} 条动态`}
        </p>
        <ActiveFilters chips={chips} />
      </div>

      {activeLoadError ? (
        <div className="border-b border-rule py-8">
          <p className="text-sm text-red">{activeLoadError}</p>
          <button
            type="button"
            onClick={retryLoad}
            className="mt-3 border border-ink px-3 py-1 text-xs font-mono text-ink hover:bg-ink hover:text-paper"
          >
            重试加载索引
          </button>
        </div>
      ) : isLoadingFiltered ? (
        <p className="border-b border-rule py-8 text-sm text-ink-3">正在筛选动态条目…</p>
      ) : items.length === 0 ? (
        <div className="border-b border-rule py-10">
          <p className="font-display text-xl leading-snug">没有符合这些条件的动态</p>
          <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-ink-2">
            换一个专题或来源，或者回到全部动态按时间浏览。
          </p>
          {chips.length > 0 && (
            <Link
              href="/feed"
              className="mt-4 inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 text-sm leading-6 text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              清除全部条件
            </Link>
          )}
        </div>
      ) : (
        <ul className="border-t border-rule">
          {items.map((item) => (
            <FeedRow key={item.id} item={item} showSummary />
          ))}
        </ul>
      )}

      <Pagination
        page={filters.page}
        totalPages={pages}
        hrefFor={(page) => buildHref("/feed", { ...base, page: page > 1 ? page : undefined })}
      />
    </div>
  );
}
