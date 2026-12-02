"use client";

import { ErrorContent } from "@/components/site/error-content";

/** 公开站里某一页渲染出错。保留页眉页脚，访客还能从导航去别处。 */
export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-container">
      <ErrorContent message="服务器在生成这一页时出了错。" onRetry={reset} />
    </div>
  );
}
