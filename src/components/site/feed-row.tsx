import type { ReactNode } from "react";

import { Tag } from "@/components/ui/tag";
import { FEED_ITEM_TYPE_LABELS } from "@/modules/content/contracts";
import type { FeedItemListItem } from "@/modules/content/queries";
import { formatShortDate } from "@/lib/format";

/**
 * 外部链接的统一写法：新标签页打开，读屏软件会说明这一点。
 * 给读屏软件的那句是绝对定位的，不受链接自身裁剪的约束，所以不要在链接上加 truncate：
 * 标题被截断时它会被排到看不见的那一截末尾，把整页撑宽。要截断就包一层 span，见 FeedRow。
 */
export function ExternalLink({ href, className, title, children }: { href: string; className?: string; title?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} title={title}>
      {children}
      <span className="sr-only">（在新标签页打开）</span>
    </a>
  );
}

/**
 * 动态流里的一条，和草图里的写法一致：一行三栏，类型标签、标题、日期。
 * 编辑写了中文标题和导读的，优先显示中文。
 * showSource 在标题下单独带一行来源：首页这种不带摘要的列表，也要看得出每条动态出自哪里。
 * showSummary 带一行来源和摘要。
 * 标题最多两行：手机上留给标题的宽度只有两百余像素，单行截断读不完一个中文标题。
 */
export function FeedRow({
  item,
  showSummary = false,
  showSource = false,
}: {
  item: FeedItemListItem;
  showSummary?: boolean;
  showSource?: boolean;
}) {
  const title = item.titleZh ?? item.title;
  const summary = item.summaryZh ?? item.excerpt;
  const date = item.publishedAt ? formatShortDate(item.publishedAt) : "";

  return (
    <li className="group border-b border-rule py-2.5">
      <div className="flex items-baseline gap-3">
        <span className="w-14 shrink-0 font-mono text-xs leading-6 tracking-[0.08em] text-ink-3">
          {FEED_ITEM_TYPE_LABELS[item.itemType]}
        </span>
        <ExternalLink
          href={item.url}
          title={title}
          className="block min-w-0 flex-1 text-[15px] leading-6 text-ink group-hover:text-seal group-hover:underline"
        >
          <span className="line-clamp-2 break-words">{title}</span>
          {showSource && (
            <span className="mt-0.5 block font-mono text-xs leading-5 tracking-[0.04em] font-normal text-ink-3 no-underline">
              {item.sourceName}
            </span>
          )}
        </ExternalLink>
        {date && (
          <time dateTime={item.publishedAt?.toISOString()} className="shrink-0 font-mono text-xs leading-6 tracking-[0.04em] text-ink-3">
            {date}
          </time>
        )}
      </div>
      {showSummary && (
        <p className="mt-1 line-clamp-2 max-w-[72ch] pl-[68px] text-sm leading-relaxed text-ink-2 max-sm:pl-0">
          <Tag tone="seal">{item.sourceName}</Tag> {summary}
        </p>
      )}
    </li>
  );
}
