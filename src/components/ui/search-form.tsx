"use client";

import { Search } from "lucide-react";
import { useId, type FormEvent } from "react";

import { cn } from "@/lib/utils";

interface SearchFormProps {
  /** 提交到哪里：全站搜索页或目录页。 */
  action: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  /** 静态导出模式下可传入客户端提交处理，避免整页刷新。 */
  onSubmitQuery?: (query: string) => void;
}

/** 搜索框是一个普通的 GET 表单，不依赖 JavaScript 也能用。1px 墨线描边，不填底色。 */
export function SearchForm({
  action,
  defaultValue = "",
  placeholder = "搜索工具、专题、动态",
  className,
  onSubmitQuery,
}: SearchFormProps) {
  const id = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!onSubmitQuery) return;
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = String(formData.get("q") ?? "").trim();
    onSubmitQuery(value);
  }

  return (
    <form action={action} role="search" onSubmit={handleSubmit} className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        搜索
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3"
        strokeWidth={1.5}
      />
      <input
        key={defaultValue}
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
