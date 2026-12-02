"use client";

import { ErrorContent } from "@/components/site/error-content";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

/** 不属于公开站也不属于后台的页面出了错。根布局没有页眉页脚，所以这里自己带上。 */
export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="page-container flex-1">
        <ErrorContent message="服务器在生成这一页时出了错。" onRetry={reset} />
      </main>
      <SiteFooter />
    </div>
  );
}
