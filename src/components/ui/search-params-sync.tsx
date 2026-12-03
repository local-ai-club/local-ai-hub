"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function SearchParamsWatcher({ onChange }: { onChange: (queryString: string) => void }) {
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();

  useEffect(() => {
    onChange(serialized);
  }, [serialized, onChange]);

  return null;
}

/**
 * 把 useSearchParams 隔离在独立的空 fallback Suspense 中，
 * 避免静态导出时整个列表/搜索页退化为骨架屏，让默认首屏直接写入静态 HTML。
 */
export function SearchParamsSync({ onChange }: { onChange: (queryString: string) => void }) {
  return (
    <Suspense fallback={null}>
      <SearchParamsWatcher onChange={onChange} />
    </Suspense>
  );
}
