"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import { usePathname } from "next/navigation";

import { logoutAction } from "@/app/admin/actions";
import { SITE } from "@/lib/site";
import { useMounted } from "@/lib/mounted";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

const ITEMS = [
  { href: "/admin", label: "概览", exact: true },
  { href: "/admin/queue", label: "待审池" },
  { href: "/admin/tools", label: "工具" },
  { href: "/admin/topics", label: "专题" },
  { href: "/admin/sources", label: "来源" },
  { href: "/admin/runs", label: "抓取记录" },
] as const;

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
      {ITEMS.map((item) => {
        const active = pathname !== null && ("exact" in item ? pathname === item.href : pathname.startsWith(item.href));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex py-2 font-mono text-xs leading-none tracking-[0.16em] uppercase transition-colors hover:text-ink",
                active ? "text-ink underline underline-offset-[6px]" : "text-bar-muted",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavWithPathname() {
  return <NavList pathname={usePathname()} />;
}

/**
 * 后台顶栏：和公开站同一条吸顶细线栏。它只负责导航；
 * 真正的访问控制在路由保护和每个页面的 requireAdmin 里。
 * 当前路径在挂载后才拿得到，所以挂载前渲染一份不带高亮的列表。
 */
export function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule-strong bg-bar text-bar-fg">
      <div className="page-container flex flex-wrap items-center gap-x-5 gap-y-2 py-3 lg:h-[72px] lg:py-0">
        <Link href="/" className="font-display text-xl leading-none font-semibold tracking-[-0.01em] text-ink">
          {SITE.name}
        </Link>
        <span className="font-mono text-xs leading-none tracking-[0.16em] text-ink-3 uppercase">管理后台</span>

        <nav aria-label="后台导航" className="order-3 w-full sm:order-2 sm:w-auto">
          {useMounted() ? <NavWithPathname /> : <NavList pathname={null} />}
        </nav>

        <form action={logoutAction} className="order-2 ml-auto flex items-center gap-2 sm:order-3">
          <ThemeToggle />
          <button
            type="submit"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 font-mono text-xs leading-none tracking-[0.16em] text-bar-muted uppercase transition-colors hover:text-ink"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            退出登录
          </button>
        </form>
      </div>
    </header>
  );
}
