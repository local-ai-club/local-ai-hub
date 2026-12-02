import Link from "next/link";
import { Rss } from "lucide-react";

import { SITE } from "@/lib/site";

const BROWSE = [
  { href: "/directory", label: "工具目录" },
  { href: "/topics", label: "技术方案" },
  { href: "/feed", label: "最新动态" },
  { href: "/search", label: "搜索" },
  { href: "/about", label: "关于本站" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule-strong">
      <div className="page-container grid gap-10 py-12 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="font-display text-xl leading-tight font-semibold tracking-[-0.01em]">{SITE.name}</p>
          <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-ink-2">{SITE.description}</p>
        </div>

        <nav aria-label="页脚导航">
          <h2 className="token-label text-ink-3">浏览</h2>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-ink-2">
            {BROWSE.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="token-label text-ink-3">订阅</h2>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-ink-2">
            <li>
              <a href="/feed.xml" className="inline-flex items-center gap-1.5 hover:text-ink">
                <Rss className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                RSS 订阅
              </a>
            </li>
            <li>
              <a href="/sitemap.xml" className="hover:text-ink">
                站点地图
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-rule">
        <p className="page-container py-5 font-mono text-xs leading-5 tracking-[0.04em] text-ink-3">
          © 2026 {SITE.name} · 条目信息标注了核实日期，细节以各条目自己的官网和仓库为准
        </p>
      </div>
    </footer>
  );
}
