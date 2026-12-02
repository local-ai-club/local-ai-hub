"use client";

import { Search } from "lucide-react";
import { useId } from "react";

import { cn } from "@/lib/utils";

interface SearchFormProps {
  /** 提交到哪里：全站搜索页或目录页。 */
  action: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}

/** 搜索框是一个普通的 GET 表单，不依赖 JavaScript 也能用。1px 墨线描边，不填底色。 */
export function SearchForm({
  action,
  defaultValue = "",
  placeholder = "搜索工具、专题、动态",
  className,
}: SearchFormProps) {
  const id = useId();
  return (
    <form action={action} role="search" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        搜索
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3"
        strokeWidth={1.5}
      />
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          "h-9 w-full border border-ink bg-transparent pr-3 pl-9 text-sm leading-9 text-ink",
          "placeholder:text-ink-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-seal",
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />
    </form>
  );
}
