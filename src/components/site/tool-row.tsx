import type { ReactNode } from "react";

import { ToolLogo } from "@/components/site/tool-logo";
import { ListRow } from "@/components/ui/list-row";
import { HARDWARE_LABELS, PLATFORM_LABELS, type Platform } from "@/modules/content/contracts";
import type { ToolListItem } from "@/modules/content/queries";

export function shortLicense(license: string): string {
  return license.split(/[（(]/)[0]?.trim() || license;
}

export function platformSummary(platforms: readonly Platform[], limit = 3): string {
  const labels = platforms.map((platform) => PLATFORM_LABELS[platform]);
  if (labels.length <= Math.max(limit, 1)) return labels.join("/");
  const listed = labels.slice(0, limit).join("/");
  return listed ? `${listed} 等 ${labels.length} 个平台` : `${labels.length} 个平台`;
}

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

export function ToolRow({ tool, compact = false }: { tool: ToolListItem; compact?: boolean }) {
  return (
    <ListRow
      href={`/tools/${tool.slug}`}
      title={tool.name}
      size={compact ? "sm" : "md"}
      media={<ToolLogo slug={tool.slug} name={tool.name} size={compact ? "sm" : "md"} />}
      folio={<ToolFolio tool={tool} mode={compact ? "short" : "full"} />}
    >
      {tool.tagline}
    </ListRow>
  );
}
