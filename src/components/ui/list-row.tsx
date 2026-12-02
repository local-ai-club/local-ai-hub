import Link from "next/link";
import type { ReactNode } from "react";

import { asRoute } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * 列表行：写法来自图注那一行。左边是条目，右边用一条竖向发丝线隔出一栏等宽字的数据，
 * 右边这一栏原本是页码，这里放的是真实数据：规格、数量、日期。
 *
 * 行按自己所在容器的宽度决定排法（容器查询，分界 28rem），不看视口：同一个组件既用在通栏的列表里，
 * 也用在 240px 左右的侧栏里，看视口会让侧栏里的数据栏伸出页面。
 * 容器不够宽时数据栏换到条目下方单独占一行，不再加竖线。
 */
const LINK_FOCUS = "rounded-none focus-visible:outline-offset-4";

export interface ListRowProps {
  href: string;
  title: ReactNode;
  /** 右侧数据栏里的内容。 */
  folio?: ReactNode;
  /** 标题下方的说明文字。 */
  children?: ReactNode;
  /** 标题左侧的内容，例如阅读顺序编号。 */
  leading?: ReactNode;
  /** md 是正文里的列表；sm 是边栏和索引里的列表。 */
  size?: "md" | "sm";
  /** 标题过长时换行而不是截断。标题本身就是信息的列表用得上，例如专题。 */
  wrap?: boolean;
  className?: string;
}

export function ListRow({ href, title, folio, children, leading, size = "md", wrap = false, className }: ListRowProps) {
  const compact = size === "sm";
  return (
    // 容器查询只对容器的后代生效，所以 li 自己当容器，网格放在里面一层。
    <li className={cn("group @container border-b border-rule", compact ? "py-2" : "py-2.5 sm:py-3", className)}>
      <div className="grid grid-cols-1 gap-y-0.5 @md:grid-cols-[minmax(0,1fr)_auto] @md:gap-x-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-3">
            {leading}
            <Link
              href={asRoute(href)}
              className={cn(
                "min-w-0 text-ink transition-colors group-hover:text-seal group-hover:underline",
                compact ? "text-[15px] leading-6" : "text-base leading-6",
                wrap ? "text-balance" : "truncate",
                LINK_FOCUS,
              )}
            >
              {title}
            </Link>
          </div>
          {children && (
            <p className={cn("mt-0.5 max-w-[64ch] text-pretty text-ink-2", compact ? "text-[13px] leading-5" : "text-sm leading-relaxed")}>
              {children}
            </p>
          )}
        </div>
        {folio !== undefined && (
          <span
            className={cn(
              "font-mono text-ink-3 @md:border-l @md:border-rule @md:pl-4",
              compact ? "text-xs leading-6 @md:whitespace-nowrap" : "text-[13px] leading-6 @md:w-64 @md:whitespace-normal",
            )}
          >
            {folio}
          </span>
        )}
      </div>
    </li>
  );
}

/** 条目下方的一行小字：类型、来源、日期，用间隔点分开。 */
export function RowMeta({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-1 font-mono text-xs leading-5 tracking-[0.04em] text-ink-3", className)}>{children}</p>;
}
