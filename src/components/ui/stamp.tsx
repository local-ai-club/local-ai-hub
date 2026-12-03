"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

export function stampLabel(date: Date | null): string {
  return date
    ? `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`
    : "未标注";
}

export function VerifyStamp({ date, className }: { date: Date | null; className?: string }) {
  const ringId = useId();
  const label = stampLabel(date);

  return (
    <svg
      viewBox="0 0 132 132"
      width={132}
      height={132}
      role="img"
      aria-label={`核实${date ? `于 ${label}` : "：日期未标注"}`}
      className={cn("stamp -rotate-12", className)}
    >
      <circle cx="66" cy="66" r="65.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="66" cy="66" r="37" fill="none" stroke="currentColor" strokeWidth="1" />
      <g className="stamp-ring">
        <path id={ringId} d="M66,18a48,48 0 1,1 -0.01,0" fill="none" />
        <text fill="currentColor" fontFamily="var(--font-mono)" fontSize="9" letterSpacing="3.2">
          <textPath href={`#${ringId}`}>已核实 · VERIFIED · SOURCES CHECKED · </textPath>
        </text>
      </g>
      <text
        x="66"
        y="61"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="17"
        fontWeight="600"
      >
        已核实
      </text>
      <text
        x="66"
        y="83"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-mono)"
        fontSize="12"
        letterSpacing="1"
      >
        {label}
      </text>
    </svg>
  );
}
