"use client";

import { useEffect, useRef } from "react";

/**
 * 阅读进度：页面顶部一条随滚动伸展的专色细线，只在专题正文页上出现。
 * 它做的是一件具体的事：告诉读者这篇长文读到了哪里。
 */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const scrollable = root.scrollHeight - root.clientHeight;
      const progress = scrollable > 0 ? Math.min(1, root.scrollTop / scrollable) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      ref={bar}
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-seal"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
