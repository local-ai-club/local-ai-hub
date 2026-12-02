import Link from "next/link";
import type { Route } from "next";
import type { UrlObject } from "node:url";
import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/*
 * 控件的写法来自这张纸自己：直角矩形，没有圆角。
 * 主要操作是实心墨块，次要操作是 1px 描边矩形；悬停时两者互换，实心的变描边，描边的变实心。
 * 标签用等宽字并加字距。
 */
const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-mono text-[13px] leading-none tracking-[0.08em] uppercase transition-colors duration-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        solid: "bg-ink text-paper hover:bg-transparent hover:text-ink hover:outline hover:outline-1 hover:outline-ink",
        outline:
          "border border-ink text-ink hover:bg-ink hover:text-paper disabled:hover:bg-transparent disabled:hover:text-ink",
        ghost: "text-ink hover:bg-seal-tint hover:text-seal",
        danger: "border border-red text-red hover:bg-red hover:text-paper",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-10 px-4",
        lg: "h-11 px-5",
      },
    },
    defaultVariants: { variant: "outline", size: "md" },
  },
);

export type ButtonAppearance = VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonAppearance & ComponentProps<"button">) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

type ButtonLinkProps = ButtonAppearance &
  Omit<ComponentProps<typeof Link>, "href"> & { href: Route | UrlObject };

export function ButtonLink({ className, variant, size, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/** 指向站外的按钮：官网、仓库、文档。总是新标签页打开，读屏软件会说明。 */
export function ButtonAnchor({ className, variant, size, children, ...props }: ButtonAppearance & ComponentProps<"a">) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {children}
      <span className="sr-only">（在新标签页打开）</span>
    </a>
  );
}
