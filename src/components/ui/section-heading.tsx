import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * 区块标题行：左边是标题，下压一条发丝线，右边是这个小节的排序依据或"全部"一类的出口。
 * 顺序是设计的一部分，所以它和标题同行，而不是标题上方的一个小标签。
 * 窄屏上两者上下排列，免得不换行的小字把标题挤成两行。
 */
export function SectionHeading({
  title,
  note,
  actions,
  as: Heading = "h2",
  compact = false,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  as?: "h1" | "h2";
  /** compact 用在后台：同样是页面标题，但不必像公开站那样大。 */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-y-1.5 border-b border-rule-strong pb-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4",
        className,
      )}
    >
      <Heading
        className={cn(
          "font-display tracking-[-0.02em] text-balance",
          Heading === "h1" && !compact && "text-[28px] leading-[1.2] sm:text-[36px] lg:text-[44px]",
          Heading === "h1" && compact && "text-[26px] leading-tight",
          Heading === "h2" && "text-[22px] leading-7",
        )}
      >
        {title}
      </Heading>
      {(note || actions) && (
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5 font-mono text-xs leading-5 tracking-[0.08em] text-ink-3 sm:shrink-0">
          {note}
          {actions}
        </div>
      )}
    </div>
  );
}
