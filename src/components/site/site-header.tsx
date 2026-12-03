import Link from "next/link";

import { NavLinks } from "@/components/site/nav-links";
import { SearchForm } from "@/components/ui/search-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE } from "@/lib/site";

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
