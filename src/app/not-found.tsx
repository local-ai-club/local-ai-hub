import { NotFoundContent } from "@/components/site/not-found-content";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

/** 地址不匹配任何页面。根布局没有页眉页脚，所以这里自己带上。 */
export default function GlobalNotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="page-container flex-1">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </div>
  );
}
