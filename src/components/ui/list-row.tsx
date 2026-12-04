import Link from "next/link";
import type { ReactNode } from "react";

import { asRoute } from "@/lib/routes";
import { cn } from "@/lib/utils";

const LINK_FOCUS = "rounded-none focus-visible:outline-offset-4";

export interface ListRowProps {
  href: string;
  title: ReactNode;
  folio?: ReactNode;
  children?: ReactNode;
  leading?: ReactNode;
  media?: ReactNode;
  size?: "md" | "sm";
  wrap?: boolean;
  className?: string;
}

export function ListRow({
  href,
  title,
  folio,
  children,
  leading,
  media,
  size = "md",
  wrap = false,
  className,
}: ListRowProps) {
  const compact = size === "sm";
  const content = (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline gap-3">
        {leading}
        <Link
          href={asRoute(href)}
          className={cn(
            "min-w-0 text-ink transition-colors group-hover:text-seal group-hover:underline",
            compact ? "text-[15px] leading-6" : "text-base leading-6",
            wrap ? "text-balance" : "truncate",
            LINK_FOCUS,
          )}
        >
          {title}
        </Link>
      </div>
      {children && (
        <p className={cn("mt-0.5 max-w-[64ch] text-pretty text-ink-2", compact ? "text-[13px] leading-5" : "text-sm leading-relaxed")}>
          {children}
        </p>
      )}
    </div>
  );

  return (
    // CSS @container 仅对后代生效，故 li 作容器、网格放在内层 div。
    <li className={cn("group @container border-b border-rule", compact ? "py-2" : "py-2.5 sm:py-3", className)}>
      <div className="grid grid-cols-1 gap-y-0.5 @md:grid-cols-[minmax(0,1fr)_auto] @md:gap-x-4">
        {media ? (
          <div className={cn("flex min-w-0", children ? "items-start gap-3.5" : "items-center gap-2.5")}>
            <Link
              href={asRoute(href)}
              tabIndex={-1}
              aria-hidden="true"
              className={cn("shrink-0", children ? "mt-0.5" : "")}
            >
              {media}
            </Link>
            {content}
          </div>
        ) : (
          content
        )}
        {folio !== undefined && (
          <span
            className={cn(
              "font-mono text-ink-3 @md:border-l @md:border-rule @md:pl-4",
              compact ? "text-xs leading-6 @md:whitespace-nowrap" : "text-[13px] leading-6 @md:w-64 @md:whitespace-normal",
            )}
          >
            {folio}
          </span>
        )}
      </div>
    </li>
  );
}
