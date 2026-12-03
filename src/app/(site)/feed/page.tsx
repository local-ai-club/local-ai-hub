import { Rss, X } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";

import { FeedRow } from "@/components/site/feed-row";
import { ActiveFilters, SortLinks } from "@/components/site/filters";
import { StaticFeedView } from "@/components/site/static-feed-view";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { Pagination } from "@/components/ui/pagination";
import { ListSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Select } from "@/components/ui/forms";
import { IS_STATIC_EXPORT } from "@/lib/static-export";
import { FEED_ITEM_TYPES, FEED_ITEM_TYPE_LABELS } from "@/modules/content/contracts";
import { buildHref, feedFiltersToParams, parseFeedFilters, totalPages, type Params } from "@/modules/content/filters";
import { PAGE_SIZE, getFeedFacets, getTopicNames, listFeedItems } from "@/modules/content/queries";
import type { StaticFeedRecord } from "@/modules/static/types";
import { SITE, SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(SITE_URL),
    title: "最新动态",
    description: `${SITE.name}的动态：本地 AI 领域的版本发布、博客文章、论文和讨论，来自来源白名单。`,
    alternates: { canonical: "/feed" },
  };
}

type Props = PageProps<"/feed">;

async function StaticFeedBody() {
  const defaultFilters = parseFeedFilters({});
  const [{ items, total }, facets] = await Promise.all([listFeedItems(defaultFilters), getFeedFacets()]);
  const topicNames = await getTopicNames(Object.keys(facets.topics));
  const initialItems: StaticFeedRecord[] = items.map((item) => ({
    ...item,
    publishedAt: item.publishedAt?.toISOString() ?? null,
    searchTitle: "",
    searchBody: "",
  }));

  return (
    <StaticFeedView
      initialItems={initialItems}
      initialTotal={total}
      initialFacets={facets}
      initialTopicNames={topicNames}
    />
  );
}

export default function FeedPage({ searchParams }: Props) {
  return (
    <div className="page-container py-10 lg:py-14">
      <SectionHeading
        as="h1"
        title="最新动态"
        note="版本发布、博客、论文与讨论"
        actions={
          <a href="/feed.xml" className="inline-flex items-center gap-1 text-seal hover:underline">
            <Rss className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
            RSS
          </a>
        }
      />
      <Suspense fallback={<ListSkeleton rows={10} className="mt-8" />}>
        {IS_STATIC_EXPORT ? <StaticFeedBody /> : <FeedBody searchParams={searchParams} />}
      </Suspense>
    </div>
  );
}

async function FeedBody({ searchParams }: Pick<Props, "searchParams">) {
  const filters = parseFeedFilters(await searchParams);
  const [{ items, total }, facets] = await Promise.all([listFeedItems(filters), getFeedFacets()]);
  const topicNames = await getTopicNames(Object.keys(facets.topics));

  const base = feedFiltersToParams(filters);
  const pages = totalPages(total, PAGE_SIZE.feed);
  const clearHrefFor = (key: string) => {
    const next: Params = { ...base, page: undefined };
    delete next[key];
    return buildHref("/feed", next);
  };

  const chips = [
    ...(filters.topic ? [{ key: "topic", label: `专题：${topicNames[filters.topic] ?? filters.topic}`, href: clearHrefFor("topic") }] : []),
    ...(filters.type ? [{ key: "type", label: `类型：${FEED_ITEM_TYPE_LABELS[filters.type]}`, href: clearHrefFor("type") }] : []),
    ...(filters.source
      ? [{ key: "source", label: `来源：${facets.sources.find((s) => s.id === filters.source)?.name ?? filters.source}`, href: clearHrefFor("source") }]
      : []),
  ];

  const topicOptions = Object.entries(facets.topics)
    .map(([slug, count]) => ({ value: slug, label: `${topicNames[slug] ?? slug}（${count}）` }))
    .sort((a, b) => a.label.localeCompare(b.label, "zh-CN"));

  return (
    <>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <AutoSubmitForm action="/feed" className="flex flex-wrap items-center gap-3">
          {filters.sort !== "latest" && <input type="hidden" name="sort" value={filters.sort} />}
          <label className="flex items-center gap-2 text-sm text-ink-2">
            专题
            <span className="w-48">
              <Select name="topic" defaultValue={filters.topic ?? ""}>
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
              <Select name="type" defaultValue={filters.type ?? ""}>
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
              <Select name="source" defaultValue={filters.source ?? ""}>
                <option value="">全部</option>
                {facets.sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </Select>
            </span>
          </label>
        </AutoSubmitForm>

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
        <p className="font-mono text-[13px] leading-6 text-ink-2">共 {total} 条动态</p>
        <ActiveFilters chips={chips} />
      </div>

      {items.length === 0 ? (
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

      <Pagination page={filters.page} totalPages={pages} hrefFor={(page) => buildHref("/feed", { ...base, page: page > 1 ? page : undefined })} />
    </>
  );
}
