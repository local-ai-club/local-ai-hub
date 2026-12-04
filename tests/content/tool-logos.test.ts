import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getToolLogo, TOOL_LOGOS, toolMonogram } from "@/modules/content/tool-logos";

const ROOT = process.cwd();
const SEED_TOOLS_DIR = path.join(ROOT, "content/seed/tools");
const PUBLIC_DIR = path.join(ROOT, "public");
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function loadSeededToolSlugs(): string[] {
  const slugs: string[] = [];
  for (const file of readdirSync(SEED_TOOLS_DIR).filter((name) => name.endsWith(".json")).sort()) {
    const parsed = JSON.parse(readFileSync(path.join(SEED_TOOLS_DIR, file), "utf8")) as {
      tools: Array<{ slug: string }>;
    };
    for (const tool of parsed.tools) {
      slugs.push(tool.slug);
    }
  }
  return slugs.sort();
}

describe("TOOL_LOGOS registry", () => {
  it("覆盖全部种子工具且每个图标文件真实有效", () => {
    const seedSlugs = loadSeededToolSlugs();
    const manifestSlugs = Object.keys(TOOL_LOGOS).sort();

    expect(manifestSlugs).toEqual(seedSlugs);

    for (const slug of seedSlugs) {
      const asset = getToolLogo(slug);
      expect(asset, `缺少工具 ${slug} 的图标配置`).not.toBeNull();
      expect(asset!.src).toMatch(/^\/images\/tools\/[a-z0-9-]+\.(svg|png)$/);

      const filePath = path.join(PUBLIC_DIR, asset!.src.slice(1));
      const data = readFileSync(filePath);
      expect(data.length, `${asset!.src} 不能为空文件`).toBeGreaterThan(0);

      if (asset!.src.endsWith(".svg")) {
        const svg = data.toString("utf8");
        expect(svg, `${asset!.src} 应包含 <svg`).toContain("<svg");
        expect(svg, `${asset!.src} 应包含 viewBox`).toMatch(/\bviewBox=/i);
        expect(svg, `${asset!.src} 不应包含脚本`).not.toMatch(/<script\b/i);
        expect(svg, `${asset!.src} 不应外链远程图片`).not.toMatch(/<image[^>]+https?:\/\//i);
      } else {
        expect(data.subarray(0, 8).equals(PNG_MAGIC), `${asset!.src} 应为合法 PNG`).toBe(true);
      }
    }
  });

  it("为未登记工具生成稳定的字母兜底标识", () => {
    expect(getToolLogo("non-existent-tool")).toBeNull();
    expect(toolMonogram("Local AI")).toBe("LA");
    expect(toolMonogram("Ollama")).toBe("OL");
    expect(toolMonogram("Arena（原 LMArena）")).toBe("AR");
    expect(toolMonogram("开源指南")).toBe("开源");
  });
});
