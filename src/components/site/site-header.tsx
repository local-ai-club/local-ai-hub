"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import "./site-chrome.css";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useMounted } from "@/lib/mounted";
import { SITE } from "@/lib/site";

const NAV_ITEMS = [
  { href: "/directory", label: "工具目录" },
  { href: "/topics", label: "技术方案" },
  { href: "/feed", label: "最新动态" },
  { href: "/about", label: "关于" },
] as const;

function NavLinkList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="v-nav__links">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="v-nav__link"
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function MountedNavLinkList() {
  return <NavLinkList pathname={usePathname()} />;
}

export function SiteHeader() {
  const mounted = useMounted();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="v-nav">
      <div className="v-chrome-container v-nav__inner">
        <Link href="/" className="v-nav__brand" aria-label={`${SITE.name} 首页`}>
          <BrandLogo size={28} className="v-nav__logo" />
          <span>{SITE.name}</span>
        </Link>

        <nav aria-label="主导航">
          {mounted ? <MountedNavLinkList /> : <NavLinkList pathname={null} />}
        </nav>

        <div className="v-nav__end">
          <ThemeToggle />
          <button
            type="button"
            className="v-nav__menu-btn"
            aria-expanded={menuOpen}
            aria-controls="v-mobile-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? "关闭" : "菜单"}
          </button>
        </div>
      </div>

      <div id="v-mobile-drawer" className="v-nav__drawer" data-open={menuOpen ? "true" : "false"}>
        <div className="v-chrome-container">
          <ul className="v-nav__drawer-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="v-nav__drawer-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/search"
                className="v-nav__drawer-link"
                onClick={() => setMenuOpen(false)}
              >
                搜索
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
