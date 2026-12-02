import type { ReactNode } from "react";

import { ListRow } from "@/components/ui/list-row";
import { HARDWARE_LABELS, PLATFORM_LABELS, type Platform } from "@/modules/content/contracts";
import type { ToolListItem } from "@/modules/content/queries";

/** 许可证的简短写法：取括号之前的主名。完整的写法在详情页。 */
export function shortLicense(license: string): string {
  return license.split(/[（(]/)[0]?.trim() || license;
}

/**
 * 平台的简短写法。不超过 limit 个时逐个列出；更多时只列前 limit 个并写出总数。
 * limit 为 0 时只写总数，用在格子很窄的图注里。
 */
export function platformSummary(platforms: readonly Platform[], limit = 3): string {
  const labels = platforms.map((platform) => PLATFORM_LABELS[platform]);
  if (labels.length <= Math.max(limit, 1)) return labels.join("/");
  const listed = labels.slice(0, limit).join("/");
  return listed ? `${listed} 等 ${labels.length} 个平台` : `${labels.length} 个平台`;
}

/**
 * 右侧数据栏：许可证、平台、算力门槛。
 * 行窄的时候（数据栏在标题下方）只写一行，省略平台；行够宽时三项各占一行，
 * 用间隔点连成一行会在点前面折断，读起来断断续续。
 * 宽窄跟着所在行的容器走，和 ListRow 的分界一致。
 */
export function ToolFolio({ tool, mode = "full" }: { tool: ToolListItem; mode?: "full" | "short" }): ReactNode {
  const license = shortLicense(tool.license);
  const hardware = HARDWARE_LABELS[tool.hardware];

  if (mode === "short") {
    return (
      <span className="block">
        {license} · {hardware}
      </span>
    );
  }
  return (
    <>
      <span className="block @md:hidden">
        {license} · {hardware}
      </span>
      <span className="hidden text-pretty @md:block">{license}</span>
      <span className="hidden text-pretty @md:block">{platformSummary(tool.platforms)}</span>
      <span className="hidden @md:block">{hardware}</span>
    </>
  );
}

/** 目录里的一条工具：名称和定位语在左，右侧数据栏是它的三项关键事实。 */
export function ToolRow({ tool, compact = false }: { tool: ToolListItem; compact?: boolean }) {
  return (
    <ListRow
      href={`/tools/${tool.slug}`}
      title={tool.name}
      folio={<ToolFolio tool={tool} mode={compact ? "short" : "full"} />}
    >
      {tool.tagline}
    </ListRow>
  );
}
