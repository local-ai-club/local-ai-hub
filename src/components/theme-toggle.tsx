"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useMounted } from "@/lib/mounted";

/**
 * 深浅主题切换。服务端不知道读者上次选的主题，所以首帧渲染成占位符，
 * 等客户端挂载后再画出当前主题对应的图标，避免两边不一致。
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <span className="inline-block h-11 w-11 rounded-full border border-transparent" aria-hidden />;
  }

  const isDark = resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "切换到浅色主题" : "切换到深色主题"}
      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-transparent text-ink transition-colors hover:border-rule-strong"
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} /> : <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />}
    </button>
  );
}
