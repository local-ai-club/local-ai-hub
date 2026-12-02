import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";

import { FeedRow } from "@/components/site/feed-row";
import { ReadingProgress } from "@/components/site/reading-progress";
import { ToolFolio } from "@/components/site/tool-row";
import { ArticleSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { ListRow } from "@/components/ui/list-row";
import { TopicMarkdown } from "@/components/ui/markdown";
import { extractHeadings, extractRefs, resolveRefs } from "@/modules/content/markdown";
import {
  getTopic,
  getTopicFeed,
  getTopicNames,
  getTopicTools,
  getToolNames,
  listTopics,
} from "@/modules/content/queries";
import { formatFullDate } from "@/lib/format";
import { atRequestTime } from "@/lib/request-time";
import { SITE_URL } from "@/lib/site";

type Props = PageProps<"/topics/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getTopic(slug);
  if (!topic) return { title: "没有找到这篇专题", robots: { index: false } };

  const canonical = `/topics/${slug}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: topic.name,
    description: topic.summary,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "zh_CN",
      url: canonical,
      title: `${topic.name} · ${topic.kicker}`,
      description: topic.summary,
      modifiedTime: topic.updatedAt.toISOString(),
    },
  };
}

async function TopicBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  await atRequestTime();
  const topic = await getTopic(slug);
  if (!topic) notFound();

  // 正文里的 [[tool:slug]] 和 [[topic:slug]] 要换成带名称的站内链接。
  const refs = extractRefs(topic.body);
  const [toolNames, topicNames, tools, feed, topicList] = await Promise.all([
    getToolNames([...refs.tools]),
    getTopicNames([...refs.topics]),
    // 正文提到的工具全部列出，页头写的"相关工具 N 个"要和专题列表里的数字一致。
    getTopicTools(slug, 60),
    getTopicFeed(slug),
    listTopics(),
  ]);
  const markdown = resolveRefs(topic.body, {
    tool: (ref) => toolNames[ref] ?? null,
    topic: (ref) => topicNames[ref] ?? null,
  });
  const headings = extractHeadings(markdown);
  // 小目录只列二级标题，也就是必备的六个小节；三级标题在正文里。
  const sections = headings.filter((heading) => heading.level === 2);
  const position = topicList.findIndex((item) => item.slug === slug);
  const previous = position > 0 ? topicList[position - 1] : null;
  const next = position >= 0 && position < topicList.length - 1 ? topicList[position + 1] : null;

  return (
    <>
      <ReadingProgress />

      <nav aria-label="面包屑">
        <ol className="flex flex-wrap items-center gap-1.5 font-mono text-xs leading-5 text-ink-3">
          <li>
            <Link href="/topics" className="hover:text-ink">
              技术方案
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">
            {topic.name}
          </li>
        </ol>
      </nav>

      <header className="mt-5 max-w-3xl border-b border-rule-strong pb-7">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h1 className="font-display text-[36px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">
            {topic.name}
          </h1>
          <Tag tone="seal">{topic.kicker}</Tag>
        </div>
        <p className="mt-3 max-w-[54ch] text-pretty text-lg leading-relaxed text-ink-2">{topic.summary}</p>
        <p className="mt-3 font-mono text-[13px] leading-6 text-ink-3">
          更新于 {formatFullDate(topic.updatedAt)} · 相关工具 {tools.length} 个
        </p>
      </header>

      {sections.length > 0 && (
        // 小目录：一行等宽字的链接。窄屏上可以横向滑动，不吸顶；宽屏上吸在顶栏下面，读到哪儿都能跳。
        <nav
          aria-label="本文小节"
          className="-mx-5 mt-0 flex items-center gap-5 overflow-x-auto border-b border-rule bg-bar/90 px-5 backdrop-blur-sm lg:sticky lg:top-[73px] lg:z-30 lg:mx-0 lg:px-0"
        >
          <span className="token-label shrink-0 text-ink-3">本文小节</span>
          <ol className="flex items-center gap-6">
            {sections.map((heading, index) => (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  className="inline-flex items-baseline gap-2 whitespace-nowrap py-2.5 font-mono text-xs leading-5 text-ink-2 transition-colors hover:text-seal"
                >
                  <span className="tabular-nums text-ink-3">{String(index + 1).padStart(2, "0")}</span>
                  {heading.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-9 min-w-0">
        <TopicMarkdown markdown={markdown} />
      </div>

      {/* 正文之后：这篇提到的工具，和这个专题下的动态。两栏并排，中间一条发丝线。 */}
      {(tools.length > 0 || feed.length > 0) && (
        <div className="relative mt-16 grid grid-cols-1 gap-12 border-t border-rule-strong pt-8 lg:grid-cols-2 lg:gap-10">
          <span aria-hidden className="absolute top-0 bottom-0 left-1/2 hidden w-px bg-rule-strong lg:block" />

          {tools.length > 0 && (
            <section>
              <SectionHeading title="这篇专题涉及的工具" note={`共 ${tools.length} 个`} />
              <ul className="mt-4 border-t border-rule">
                {tools.map((tool) => (
                  <ListRow key={tool.slug} size="sm" href={`/tools/${tool.slug}`} title={tool.name} folio={<ToolFolio tool={tool} mode="short" />} />
                ))}
              </ul>
            </section>
          )}

          <section>
            <SectionHeading title="相关动态" note="最新在前" />
            {feed.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-ink-3">这个专题下暂时没有已发布的动态。</p>
            ) : (
              <ul className="mt-4 border-t border-rule">
                {feed.map((item) => (
                  <FeedRow key={item.id} item={item} showSummary={false} />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {(previous || next) && (
        <nav aria-label="相邻专题" className="mt-16 grid gap-6 border-t border-rule-strong pt-6 sm:grid-cols-2">
          {previous ? (
            <Link href={`/topics/${previous.slug}`} className="group">
              <span className="font-mono text-xs leading-5 text-ink-3">上一篇 · 建议先读</span>
              <span className="mt-1 block font-display text-xl leading-snug text-ink group-hover:text-seal group-hover:underline">
                {previous.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/topics/${next.slug}`} className="group sm:text-right">
              <span className="font-mono text-xs leading-5 text-ink-3">下一篇 · 接着读</span>
              <span className="mt-1 block font-display text-xl leading-snug text-ink group-hover:text-seal group-hover:underline">
                {next.name}
              </span>
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function TopicPage({ params }: Props) {
  return (
    <article className="page-container py-10 lg:py-14">
      <Suspense fallback={<ArticleSkeleton />}>
        <TopicBody params={params} />
      </Suspense>
    </article>
  );
}
