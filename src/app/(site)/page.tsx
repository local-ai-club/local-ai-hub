import Link from "next/link";
import { Rss } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";

import { FeedRow } from "@/components/site/feed-row";
import { platformSummary, shortLicense } from "@/components/site/tool-row";
import { CropMarks } from "@/components/ui/crop-marks";
import { JsonLd } from "@/components/ui/json-ld";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeading } from "@/components/ui/section-heading";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifyStamp } from "@/components/ui/stamp";
import { HARDWARE_LABELS, TOOL_CATEGORIES } from "@/modules/content/contracts";
import { buildHref } from "@/modules/content/filters";
import {
  getSiteCounts,
  getToolFacets,
  getTopicToolCounts,
  listFeaturedTools,
  listLatestItems,
  listTopics,
  type ToolListItem,
} from "@/modules/content/queries";
import { atRequestTime } from "@/lib/request-time";
import { asRoute } from "@/lib/routes";
import { SITE, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { formatFullDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${SITE_URL}/`;
  return {
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "zh_CN",
      siteName: SITE.name,
      url,
      title: `${SITE.name} · ${SITE.title}`,
      description: SITE.description,
    },
  };
}

/** 一段内容还没到位时，说明情况并指出可以做什么，不留一块空白。 */
function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="border-b border-rule py-4 text-sm leading-relaxed text-ink-2">{children}</p>;
}

async function LeadCounts() {
  await atRequestTime();
  const counts = await getSiteCounts();
  return <span className="block whitespace-nowrap">目前收录 {counts.tools} 个工具、{counts.topics} 篇专题。</span>;
}

/** 分类索引：一条横贯的格子带，格子之间是竖向发丝线。 */
async function CategoryIndex() {
  await atRequestTime();
  const facets = await getToolFacets();
  return (
    <div className="-ml-px grid grid-cols-2 border-y border-rule-strong sm:grid-cols-4">
      {TOOL_CATEGORIES.map((category) => {
        const count = facets.categories[category.id] ?? 0;
        return (
          <Link
            key={category.id}
            href={asRoute(buildHref("/directory", { category: category.id }))}
            className="flex items-baseline justify-between gap-2 border-l border-rule px-3 py-2.5 transition-colors hover:bg-seal-tint/60 sm:px-4"
          >
            <span className="min-w-0 truncate text-sm leading-6 text-ink">{category.label}</span>
            <span
              className={cn(
                "shrink-0 font-mono text-xs leading-6 tabular-nums",
                count > 0 ? "text-ink-3" : "text-amber",
              )}
            >
              {count > 0 ? count : "暂无"}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * 精选工具：一行四张图版，四角有套准十字。
 * 每张图版由它自己的信息排成：名称、定位语，下面是四行有发丝线的等宽字数据（许可证、平台、算力、核实日期）。
 * 第一张图版的右上角压着骑缝章，一半在框外；手机上图版改成横向滑动，章缩小，滑动的容器在顶上留出章探出来的那一段。
 */
async function FeaturedPlates() {
  await atRequestTime();
  const tools = await listFeaturedTools(4);
  if (tools.length === 0) {
    return (
      <EmptyNote>
        精选位还空着。先去
        <Link href="/directory" className="text-seal hover:underline">
          工具目录
        </Link>
        按分类浏览。
      </EmptyNote>
    );
  }
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE.name,
          url: `${SITE_URL}/`,
          description: SITE.description,
          inLanguage: "zh-CN",
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <div className="-mx-2.5 mt-6 flex snap-x snap-mandatory gap-6 overflow-x-auto px-2.5 pt-11 pb-3 sm:mx-0 sm:mt-16 sm:grid sm:grid-cols-2 sm:gap-10 sm:overflow-visible sm:p-0 xl:grid-cols-4">
        {tools.map((tool, index) => (
          <FeaturedPlate key={tool.slug} tool={tool} index={index} stamped={index === 0} />
        ))}
      </div>
    </>
  );
}

function FeaturedPlate({ tool, index, stamped }: { tool: ToolListItem; index: number; stamped: boolean }) {
  const rows: Array<[label: string, value: string]> = [
    ["许可证", shortLicense(tool.license)],
    ["平台", platformSummary(tool.platforms, 0)],
    ["算力", HARDWARE_LABELS[tool.hardware]],
    ["核实", tool.verifiedAt ? formatFullDate(tool.verifiedAt) : "未标注"],
  ];
  return (
    <article className="w-[78vw] shrink-0 snap-start sm:w-auto">
      <Link
        href={`/tools/${tool.slug}`}
        className="group relative flex h-full flex-col border border-rule-strong px-5 pt-7 pb-3 transition-colors hover:border-ink sm:px-6"
      >
        <CropMarks />
        <span className="token-label absolute top-3 left-3.5 text-ink-3">{String(index + 1).padStart(2, "0")}</span>
        {stamped && (
          <VerifyStamp
            date={tool.verifiedAt}
            className="pointer-events-none absolute -top-9 -right-5 h-24 w-24 sm:-top-[60px] sm:-right-9 sm:h-[132px] sm:w-[132px]"
          />
        )}
        {/* 带章的那张，名称不伸到章的下面：章压在右上角，名称最多排到它的左侧。 */}
        <h3
          className={cn(
            "font-display text-[28px] leading-tight tracking-[-0.02em] text-balance text-ink transition-colors group-hover:text-seal sm:text-[30px]",
            stamped ? "max-w-[9.75rem]" : "max-w-[13rem]",
          )}
        >
          {tool.name}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-balance text-ink-2">{tool.tagline}</p>
        <dl className="mt-auto pt-4">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-3 border-t border-rule py-0.5 text-xs leading-5">
              <dt className="w-11 shrink-0 tracking-[0.08em] whitespace-nowrap text-ink-3">{label}</dt>
              <dd className="min-w-0 font-mono text-pretty tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </Link>
    </article>
  );
}

async function HomeTopics() {
  await atRequestTime();
  const [topicList, counts] = await Promise.all([listTopics(), getTopicToolCounts()]);
  if (topicList.length === 0) {
    return <EmptyNote>技术方案专题正在编写中，写好后按建议阅读顺序排在这里。</EmptyNote>;
  }
  return (
    <ul>
      {topicList.slice(0, 5).map((topic, index) => (
        <ListRow
          key={topic.slug}
          href={`/topics/${topic.slug}`}
          title={topic.name}
          wrap
          leading={
            <span className="w-6 shrink-0 font-mono text-xs leading-6 tracking-[0.16em] text-ink-3 tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
          }
          folio={`${counts[topic.slug] ?? 0} 个工具`}
        />
      ))}
    </ul>
  );
}

async function HomeFeed() {
  await atRequestTime();
  const items = await listLatestItems(5);
  if (items.length === 0) {
    return <EmptyNote>还没有已发布的动态。抓取任务跑过一轮、审核通过之后，这里按时间从新到旧排列。</EmptyNote>;
  }
  return (
    <ul>
      {items.map((item) => (
        <FeedRow key={item.id} item={item} showSource />
      ))}
    </ul>
  );
}

async function TwoColumns() {
  await atRequestTime();
  const topicList = await listTopics();
  return (
    <div className="relative grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-10">
      <span aria-hidden className="absolute top-0 bottom-0 left-1/2 hidden w-px bg-rule-strong lg:block" />

      <section>
        <SectionHeading
          title="技术方案"
          note="建议阅读顺序 01 → 08"
          actions={
            <Link href="/topics" className="text-ink-3 hover:text-ink">
              全部 {topicList.length} 篇
            </Link>
          }
        />
        <div className="mt-4">
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <HomeTopics />
          </Suspense>
        </div>
      </section>

      <section>
        <SectionHeading
          title="最新动态"
          note="最新在前"
          actions={
            <>
              <Link href="/feed" className="text-ink-3 hover:text-ink">
                全部动态
              </Link>
              <a href="/feed.xml" className="inline-flex items-center gap-1 text-ink-3 hover:text-ink">
                <Rss className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                RSS
              </a>
            </>
          }
        />
        <div className="mt-4">
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <HomeFeed />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="page-container pt-10">
        <h1 className="font-display text-[clamp(28px,8.2vw,44px)] leading-[1.2] tracking-[-0.02em] text-balance">
          本地 AI 的内容、<span className="whitespace-nowrap">技术方案与应用目录</span>
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-ink-2">
          只做本地 AI 这一个方向。每个条目都
          <span className="whitespace-nowrap">对照官网、仓库和文档</span>逐条核实过，并标注了
          <span className="whitespace-nowrap">核实日期</span>。
          <Suspense fallback={null}>
            <LeadCounts />
          </Suspense>
        </p>
      </section>

      <section className="page-container mt-6" aria-label="分类索引">
        <Suspense fallback={<Skeleton className="h-[62px] w-full" />}>
          <CategoryIndex />
        </Suspense>
      </section>

      <section className="page-container mt-8">
        <SectionHeading
          title="精选工具"
          note="按推荐排序"
          actions={
            <Link href="/directory" className="text-ink-3 hover:text-ink">
              全部工具
            </Link>
          }
        />
        <Suspense fallback={<Skeleton className="mt-10 h-64 w-full sm:h-72" />}>
          <FeaturedPlates />
        </Suspense>
      </section>

      <section className="page-container mt-12 lg:mt-10">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <TwoColumns />
        </Suspense>
      </section>
    </>
  );
}
