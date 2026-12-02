import { ChevronLeft, ChevronRight } from "lucide-react";

import { asRoute } from "@/lib/routes";
import { pagination } from "@/modules/content/filters";
import { cn } from "@/lib/utils";

const linkClass =
  "inline-flex h-9 min-w-9 items-center justify-center px-2 font-mono text-[13px] leading-5 text-ink-2 transition-colors hover:text-seal";

/** 翻页箭头：44px 见方的直角按钮，和这张纸上其余的控件一样没有圆角。 */
const arrowClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-none border border-rule-strong text-ink transition-colors hover:border-ink";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** 给定页码，返回那一页的地址。 */
  hrefFor: (page: number) => string;
}

export function Pagination({ page, totalPages, hrefFor }: PaginationProps) {
  const entries = pagination(page, totalPages);
  if (entries.length === 0) return null;

  return (
    <nav aria-label="分页" className="mt-6 flex items-center gap-2">
      {page > 1 ? (
        <a href={asRoute(hrefFor(page - 1))} className={arrowClass} rel="prev">
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          <span className="sr-only">上一页</span>
        </a>
      ) : (
        <span className={cn(arrowClass, "opacity-40")} aria-hidden>
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
        </span>
      )}

      <span className="mx-2 h-5 w-px bg-rule-strong" aria-hidden />

      {entries.map((entry, index) =>
        entry === "gap" ? (
          <span key={`gap-${index}`} className="px-1 font-mono text-[13px] text-ink-3" aria-hidden>
            …
          </span>
        ) : entry === page ? (
          <span
            key={entry}
            aria-current="page"
            className="inline-flex h-9 min-w-9 items-center justify-center bg-ink px-2 font-mono text-[13px] text-paper"
          >
            {entry}
          </span>
        ) : (
          <a key={entry} href={asRoute(hrefFor(entry))} className={linkClass}>
            {entry}
          </a>
        ),
      )}

      <span className="mx-2 h-5 w-px bg-rule-strong" aria-hidden />

      {page < totalPages ? (
        <a href={asRoute(hrefFor(page + 1))} className={arrowClass} rel="next">
          <ChevronRight className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          <span className="sr-only">下一页</span>
        </a>
      ) : (
        <span className={cn(arrowClass, "opacity-40")} aria-hidden>
          <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
        </span>
      )}
    </nav>
  );
}
