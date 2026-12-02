import Link from "next/link";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { asRoute } from "@/lib/routes";
import { cn } from "@/lib/utils";
import {
  HARDWARE_HINTS,
  HARDWARE_LABELS,
  HARDWARE_TIERS,
  PLATFORMS,
  PLATFORM_LABELS,
  PRICING_LABELS,
  PRICING_MODELS,
  TOOL_CATEGORIES,
} from "@/modules/content/contracts";
import type { ToolFilters } from "@/modules/content/filters";
import type { ToolFacets } from "@/modules/content/queries";

/**
 * 筛选面板。每一项都是一个普通的链接：点一次选中，再点一次取消，
 * 不依赖 JavaScript，地址栏里始终是一份可以直接分享的筛选条件。
 */

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
  href: string;
  hint?: string;
}

export interface FilterGroupData {
  title: string;
  /** 当前选中的值。 */
  active?: string;
  options: FilterOption[];
}

function FilterGroup({ title, options, active }: FilterGroupData) {
  return (
    <div>
      <h2 className="token-label border-b border-rule pb-2 text-ink-3">{title}</h2>
      <ul>
        {options.map((option) => {
          const isActive = option.value !== "" && active === option.value;
          return (
            <li key={option.value || "all"} className="border-b border-rule last:border-b-0">
              <a
                href={asRoute(option.href)}
                aria-current={isActive ? "true" : undefined}
                title={option.hint}
                className={cn(
                  "flex items-baseline gap-2.5 py-1.5 text-sm leading-6 transition-colors hover:text-seal",
                  isActive ? "font-medium text-ink" : "text-ink-2",
                )}
              >
                <span
                  aria-hidden
                  className={cn("h-[7px] w-[7px] shrink-0 self-center rounded-full", isActive ? "bg-seal-pale" : "bg-transparent")}
                />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.count !== undefined && (
                  <span className={cn("shrink-0 font-mono text-xs leading-6 tabular-nums", isActive ? "text-ink" : "text-ink-3")}>
                    {option.count}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FilterPanel({ groups, className }: { groups: FilterGroupData[]; className?: string }) {
  return (
    <div className={cn("space-y-8", className)}>
      {groups.map((group) => (
        <FilterGroup key={group.title} {...group} />
      ))}
    </div>
  );
}

/** 当前生效的筛选。每一枚都能单独点掉。 */
export function ActiveFilters({
  chips,
  trailing,
}: {
  chips: Array<{ key: string; label: ReactNode; href: string }>;
  trailing?: ReactNode;
}) {
  if (chips.length === 0 && !trailing) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <a
          key={chip.key}
          href={asRoute(chip.href)}
          className="inline-flex max-w-full items-center gap-1.5 bg-seal-tint/70 px-2 py-0.5 text-[13px] leading-5 text-ink hover:bg-seal-tint"
        >
          <span className="truncate">{chip.label}</span>
          <X className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
          <span className="sr-only">（点击移除这个条件）</span>
        </a>
      ))}
      {trailing}
    </div>
  );
}

/** 排序切换。同样是链接，当前排序是实心墨块。 */
export function SortLinks({
  label,
  current,
  options,
}: {
  label: string;
  current: string;
  options: Array<{ value: string; label: string; href: string }>;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      {options.map((option) =>
        option.value === current ? (
          <span
            key={option.value}
            aria-current="true"
            className="inline-flex h-8 items-center bg-ink px-2.5 font-mono text-[13px] leading-5 text-paper"
          >
            {option.label}
          </span>
        ) : (
          <Link
            key={option.value}
            href={asRoute(option.href)}
            className="inline-flex h-8 items-center px-2.5 font-mono text-[13px] leading-5 text-ink-2 transition-colors hover:text-ink"
          >
            {option.label}
          </Link>
        ),
      )}
    </div>
  );
}

/** 目录页筛选面板的全部选项。每一组第一项是"不限"，指向去掉该条件后的地址。 */
export function directoryFilterGroups({
  facets,
  filters,
  hrefFor,
  clearHrefFor,
  topics,
}: {
  facets: ToolFacets;
  filters: ToolFilters;
  /** 切换某个条件后的地址。 */
  hrefFor: (key: string, value: string) => string;
  /** 去掉某个条件后的地址。 */
  clearHrefFor: (key: string) => string;
  topics: Array<{ slug: string; name: string }>;
}): FilterGroupData[] {
  const any = { value: "", label: "不限" };
  const activeOf = (key: string): string | undefined => {
    const value = (filters as unknown as Record<string, unknown>)[key];
    return typeof value === "string" ? value : undefined;
  };

  const group = (title: string, key: string, options: FilterOption[]): FilterGroupData => ({
    title,
    active: activeOf(key),
    options: [{ ...any, href: clearHrefFor(key) }, ...options],
  });

  return [
    group(
      "分类",
      "category",
      TOOL_CATEGORIES.map((category) => ({
        value: category.id,
        label: category.label,
        count: facets.categories[category.id] ?? 0,
        href: hrefFor("category", category.id),
      })),
    ),
    group(
      "平台",
      "platform",
      PLATFORMS.map((platform) => ({
        value: platform,
        label: PLATFORM_LABELS[platform],
        count: facets.platforms[platform],
        href: hrefFor("platform", platform),
      })),
    ),
    group(
      "算力门槛",
      "hardware",
      HARDWARE_TIERS.map((tier) => ({
        value: tier,
        label: HARDWARE_LABELS[tier],
        count: facets.hardware[tier],
        hint: HARDWARE_HINTS[tier],
        href: hrefFor("hardware", tier),
      })),
    ),
    group(
      "收费模式",
      "pricing",
      PRICING_MODELS.map((model) => ({
        value: model,
        label: PRICING_LABELS[model],
        count: facets.pricing[model],
        href: hrefFor("pricing", model),
      })),
    ),
    group("是否开源", "open", [
      { value: "true", label: "只看开源", count: facets.open, href: hrefFor("open", "true") },
    ]),
    group(
      "所属专题",
      "topic",
      topics.map((topic) => ({ value: topic.slug, label: topic.name, href: hrefFor("topic", topic.slug) })),
    ),
  ];
}
