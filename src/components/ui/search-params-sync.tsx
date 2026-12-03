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

// 将 useSearchParams() 隔离在独立的 <Suspense fallback={null}> 中，使静态导出预渲染默认页面 HTML。
export function SearchParamsSync({ onChange }: { onChange: (queryString: string) => void }) {
  return (
    <Suspense fallback={null}>
      <SearchParamsWatcher onChange={onChange} />
    </Suspense>
  );
}
