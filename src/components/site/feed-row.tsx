import type { ReactNode } from "react";

import { Tag } from "@/components/ui/tag";
import { FEED_ITEM_TYPE_LABELS } from "@/modules/content/contracts";
import type { FeedItemListItem } from "@/modules/content/queries";
import { formatShortDate } from "@/lib/format";

// 不要直接给 ExternalLink 加 truncate：sr-only 绝对定位会突破 overflow:hidden 撑宽页面，需截断内层 span。
export function ExternalLink({ href, className, title, children }: { href: string; className?: string; title?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} title={title}>
      {children}
      <span className="sr-only">（在新标签页打开）</span>
    </a>
  );
}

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
          <span className="line-clamp-2 wrap-break-word">{title}</span>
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
