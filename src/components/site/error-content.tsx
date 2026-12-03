"use client";

import { Button } from "@/components/ui/button";

export function ErrorContent({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="py-24">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-display text-[32px] leading-[1.2] tracking-[-0.02em] sm:text-[44px]">这块内容没能加载出来</h1>
        <span className="font-mono text-xs leading-5 tracking-[0.16em] text-ink-3">出错</span>
      </div>
      <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
        {message} 多数情况下重新加载一次就好；如果反复出现，请把地址告诉站长。
      </p>
      <Button variant="solid" onClick={onRetry} className="mt-8">
        重新加载
      </Button>
    </div>
  );
}
