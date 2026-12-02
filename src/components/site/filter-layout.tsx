"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * 目录页的两栏骨架，顺带管窄屏上筛选面板的开合。
 * 三块内容都由服务端组件渲染好传进来，这里只管摆位置和一个开关。
 * 窄屏上从上到下是计数行、筛选面板、结果；面板默认收起，结果一进来就能看到，点开关就地展开。
 * 宽屏上面板固定在左栏，计数行在右栏结果的上方，开关不出现。
 */
export function FilterLayout({ summary, panel, results }: { summary: ReactNode; panel: ReactNode; results: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative mt-8 grid items-start gap-x-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <span aria-hidden className="absolute inset-y-0 left-[calc(17rem+1.25rem)] hidden w-px bg-rule-strong lg:block" />

      {/* contents：让下面三块直接参与网格排版，宽屏上才能把它们分别放进左栏和右栏。 */}
      <div className="contents">
        <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule-strong pb-2 lg:col-start-2 lg:row-start-1">
          {summary}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="filters"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex cursor-pointer items-center gap-1 border border-ink px-2.5 py-0.5 text-[13px] leading-5 text-ink transition-colors hover:bg-ink hover:text-paper lg:hidden"
          >
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform duration-150", open && "rotate-180")}
              strokeWidth={1.5}
              aria-hidden
            />
            筛选条件
          </button>
        </div>

        <div id="filters" className={cn("my-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:m-0", !open && "max-lg:hidden")}>
          {panel}
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-2">{results}</div>
      </div>
    </div>
  );
}
