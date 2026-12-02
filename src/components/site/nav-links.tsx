"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/mounted";

const ITEMS = [
  { href: "/directory", label: "目录" },
  { href: "/topics", label: "技术方案" },
  { href: "/feed", label: "动态" },
  { href: "/about", label: "关于" },
] as const;

/** 顶栏导航：一排等宽字的小标签。当前位置已知时用一条下划线标出。 */
function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-9">
      {ITEMS.map((item) => {
        const active = pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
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
 * 当前路径只在请求到来后才知道，不能出现在预渲染的外壳里。
 * 所以挂载之前渲染一份不带高亮的列表，挂载之后再换成带高亮的。
 */
export function NavLinks() {
  return useMounted() ? <NavWithPathname /> : <NavList pathname={null} />;
}
