"use client";

import { ErrorContent } from "@/components/site/error-content";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-container">
      <ErrorContent message="服务器在生成这一页时出了错，你的数据没有被改动。" onRetry={reset} />
    </div>
  );
}
