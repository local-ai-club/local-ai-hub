import Link from "next/link";

import { NavLinks } from "@/components/site/nav-links";
import { SearchForm } from "@/components/ui/search-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE } from "@/lib/site";

/**
 * 顶栏：一条吸顶的细线栏，始终停在纸的上沿。站名在左，搜索和主题切换在右，
 * 宽屏上导航也在这条栏里，居中。访客在任何一个页面都知道自己在哪里、怎么找东西。
 *
 * 窄屏上导航单独占一行，放在吸顶栏下面，不跟着吸顶：三行一起吸顶会一直挡住约七分之一的屏幕。
 * 两份导航按断点各显示一份，任一时刻页面上只有一份。
 */
export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-rule-strong bg-bar text-bar-fg">
        <div className="page-container flex h-14 items-center gap-3 lg:h-[72px] lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-x-6">
          <Link
            href="/"
            className="shrink-0 font-display text-lg leading-none font-semibold tracking-[-0.01em] text-ink lg:text-xl"
          >
            {SITE.name}
          </Link>

          <nav aria-label="主导航" className="hidden lg:block lg:justify-self-center">
            <NavLinks />
          </nav>

          <div className="flex min-w-0 flex-1 items-center gap-1 lg:w-80 lg:flex-none lg:justify-self-end lg:gap-2">
            <SearchForm action="/search" className="min-w-0 flex-1" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <nav aria-label="主导航" className="page-container py-0.5 lg:hidden">
        <NavLinks />
      </nav>
    </>
  );
}
