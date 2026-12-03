"use client";

import { ErrorContent } from "@/components/site/error-content";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-container">
      <ErrorContent message="服务器在生成这一页时出了错。" onRetry={reset} />
    </div>
  );
}
