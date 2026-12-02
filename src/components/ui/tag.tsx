import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * 标签：类型、许可证、状态。是一枚等宽字的小字，不描边、不填色，
 * 颜色只在表达状态时才带含义；solid 留给需要压住视线的地方。
 */
const tagVariants = cva(
  "inline-flex items-center gap-1 font-mono text-xs leading-5 tracking-[0.08em] whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "text-ink-3",
        seal: "text-seal",
        amber: "text-amber",
        red: "text-red",
        solid: "bg-ink px-1.5 text-paper",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Tag({ className, tone, ...props }: ComponentProps<"span"> & VariantProps<typeof tagVariants>) {
  return <span className={cn(tagVariants({ tone }), className)} {...props} />;
}
