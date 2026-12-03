import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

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
