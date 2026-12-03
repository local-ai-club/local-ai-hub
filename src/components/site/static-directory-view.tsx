"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ActiveFilters, FilterPanel, SortLinks, directoryFilterGroups } from "@/components/site/filters";
import { FilterLayout } from "@/components/site/filter-layout";
import { ToolRow } from "@/components/site/tool-row";
import { Pagination } from "@/components/ui/pagination";
import { SearchForm } from "@/components/ui/search-form";
import { SearchParamsSync } from "@/components/ui/search-params-sync";
import { asRoute } from "@/lib/routes";
import { HARDWARE_LABELS, PLATFORM_LABELS, PRICING_LABELS, toolCategory } from "@/modules/content/contracts";
import {
  buildHref,
  parseToolFilters,
  toggleParam,
  toolFiltersToParams,
  totalPages,
  type Params,
} from "@/modules/content/filters";
import type { ToolFacets, ToolListItem } from "@/modules/content/queries";
import {
  interceptSamePathClick,
  loadStaticTools,
  searchParamsToRecord,
} from "@/modules/static/client-loader";
import { STATIC_PAGE_SIZE, queryStaticTools } from "@/modules/static/client-query";
import { toToolListItem, type StaticToolRecord, type StaticToolsPayload } from "@/modules/static/types";

const FILTER_TITLES = {
  category: "分类",
  platform: "平台",
  pricing: "收费",
  hardware: "算力",
  open: "开源",
  topic: "专题",
} as const;

type FilterKey = keyof typeof FILTER_TITLES;

interface StaticDirectoryViewProps {
  initialItems: StaticToolRecord[];
  initialTotal: number;
  initialFacets: ToolFacets;
  initialTopics: Array<{ slug: string; name: string }>;
}

export function StaticDirectoryView({
  initialItems,
  initialTotal,
  initialFacets,
  initialTopics,
}: StaticDirectoryViewProps) {
  const router = useRouter();
  const [queryString, setQueryString] = useState("");
  const [payload, setPayload] = useState<StaticToolsPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const handleQueryChange = useCallback((next: string) => {
    setQueryString(next);
  }, []);

  const filters = useMemo(
    () => parseToolFilters(searchParamsToRecord(new URLSearchParams(queryString))),
    [queryString],
  );

  const isDefaultView =
    filters.q === "" &&
    !filters.category &&
    !filters.platform &&
    !filters.pricing &&
    !filters.hardware &&
    !filters.open &&
    !filters.topic &&
    filters.sort === "recommended" &&
    filters.page === 1;

  useEffect(() => {
    if (payload) return;
    let active = true;
    loadStaticTools()
      .then((data) => {
        if (active) {
          setPayload(data);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "加载目录数据失败");
      });
    return () => {
      active = false;
    };
  }, [payload, retryTick, queryString]);

  const facets = payload?.facets ?? initialFacets;
  const topicList = payload?.topics ?? initialTopics;

  // 默认首屏直接使用预渲染数据，不因拉取索引而重算，也避免索引失败覆盖已有首屏。
  const { items, total }: { items: ToolListItem[]; total: number } = useMemo(() => {
    if (isDefaultView) {
      return { items: initialItems.map(toToolListItem), total: initialTotal };
    }
    if (payload) {
      return queryStaticTools(payload.tools, filters, STATIC_PAGE_SIZE.tools);
    }
    return { items: [], total: 0 };
  }, [payload, filters, isDefaultView, initialItems, initialTotal]);

  const base = toolFiltersToParams(filters);
  const paramsFor = (page: number): Params => ({ ...base, page: page > 1 ? page : undefined });
  const hrefFor = (key: string, value: string) => buildHref("/directory", toggleParam(base, key, value));
  const clearHrefFor = (key: string) => {
    const next: Params = { ...base, page: undefined };
    delete next[key];
    return buildHref("/directory", next);
  };

  const labelFor = (key: FilterKey, value: string): string => {
    switch (key) {
      case "category":
        return toolCategory(value).label;
      case "platform":
        return PLATFORM_LABELS[value as keyof typeof PLATFORM_LABELS] ?? value;
      case "pricing":
        return PRICING_LABELS[value as keyof typeof PRICING_LABELS] ?? value;
      case "hardware":
        return HARDWARE_LABELS[value as keyof typeof HARDWARE_LABELS] ?? value;
      case "open":
        return "只看开源";
      case "topic":
        return topicList.find((topic) => topic.slug === value)?.name ?? value;
    }
  };

  const chips = (Object.keys(FILTER_TITLES) as FilterKey[])
    .filter((key) => filters[key] !== undefined)
    .map((key) => ({
      key,
      label: `${FILTER_TITLES[key]}：${labelFor(key, filters[key] as string)}`,
      href: clearHrefFor(key),
    }));

  const pages = totalPages(total, STATIC_PAGE_SIZE.tools);
  const hasAnyFilter = filters.q !== "" || chips.length > 0;
  const activeLoadError = !isDefaultView && !payload ? loadError : null;
  const isLoadingFiltered = !payload && !isDefaultView && !activeLoadError;

  const retryLoad = () => {
    setLoadError(null);
    setRetryTick((tick) => tick + 1);
  };

  const navigate = (href: string) => {
    router.push(asRoute(href), { scroll: false });
  };

  return (
    <div onClick={(event) => interceptSamePathClick(event, "/directory", navigate)}>
      <SearchParamsSync onChange={handleQueryChange} />
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <SearchForm
          action="/directory"
          defaultValue={filters.q}
          placeholder="在目录里搜索，例如：量化、ollama、RAG"
          className="w-full sm:w-96"
          onSubmitQuery={(query) => navigate(buildHref("/directory", { ...base, q: query || undefined, page: undefined }))}
        />
        <SortLinks
          label="排序方式"
          current={filters.sort}
          options={[
            { value: "recommended", label: "推荐", href: buildHref("/directory", { ...base, sort: undefined, page: undefined }) },
            { value: "popular", label: "热门", href: buildHref("/directory", { ...base, sort: "popular", page: undefined }) },
            { value: "newest", label: "最近更新", href: buildHref("/directory", { ...base, sort: "newest", page: undefined }) },
          ]}
        />
      </div>

      <FilterLayout
        summary={
          <>
            <p className="font-mono text-[13px] leading-6 text-ink-2">
              {isLoadingFiltered ? "正在加载目录索引…" : `共 ${total} 个工具${filters.q ? `，“${filters.q}”` : ""}`}
            </p>
            <ActiveFilters chips={chips} />
          </>
        }
        panel={<FilterPanel groups={directoryFilterGroups({ facets, filters, hrefFor, clearHrefFor, topics: topicList })} />}
        results={
          activeLoadError ? (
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
            <p className="border-b border-rule py-8 text-sm text-ink-3">正在筛选目录条目…</p>
          ) : (
            <>
              {items.length === 0 ? (
                <div className="border-b border-rule py-10">
                  <p className="font-display text-xl leading-snug tracking-[-0.01em]">没有符合这些条件的工具</p>
                  <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-ink-2">
                    {filters.q
                      ? "换个更短的关键词试试，比如工具名或者一个英文术语。"
                      : "把一两个条件放宽，或者回到全部工具里按分类浏览。"}
                  </p>
                  {hasAnyFilter && (
                    <Link
                      href="/directory"
                      className="mt-4 inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 text-sm leading-6 text-ink transition-colors hover:bg-ink hover:text-paper"
                    >
                      <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      清除全部条件
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="border-t border-rule">
                  {items.map((tool) => (
                    <ToolRow key={tool.slug} tool={tool} />
                  ))}
                </ul>
              )}

              <Pagination page={filters.page} totalPages={pages} hrefFor={(page) => buildHref("/directory", paramsFor(page))} />
            </>
          )
        }
      />
    </div>
  );
}
