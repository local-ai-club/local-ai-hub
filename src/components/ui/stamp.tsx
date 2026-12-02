"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

/** 印章上的日期写法：2026.11。没有日期时写“未标注”。 */
export function stampLabel(date: Date | null): string {
  return date
    ? `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`
    : "未标注";
}

/**
 * 骑缝章：全站的标志性元素。一枚压印的圆章，写明这条内容核实过、何时核实。
 * 它压在条目的角上，一半在框外。外圈文字缓慢转动。章不响应鼠标：它是证据，不是控件。
 * 章上只说“核实”，不说“人工”：条目是对照官网、仓库和文档逐条核对出来的，没有签字人。
 */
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
