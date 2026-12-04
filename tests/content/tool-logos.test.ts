import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getToolLogo, TOOL_LOGOS, toolMonogram } from "@/modules/content/tool-logos";

const ROOT = process.cwd();
const SEED_TOOLS_DIR = path.join(ROOT, "content/seed/tools");
const PUBLIC_DIR = path.join(ROOT, "public");
const TOOLS_IMAGE_DIR = path.join(PUBLIC_DIR, "images/tools");
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function loadSeededToolSlugs(): Set<string> {
  const slugs = new Set<string>();
  for (const file of readdirSync(SEED_TOOLS_DIR).filter((name) => name.endsWith(".json")).sort()) {
    const parsed = JSON.parse(readFileSync(path.join(SEED_TOOLS_DIR, file), "utf8")) as {
      tools: Array<{ slug: string }>;
    };
    for (const tool of parsed.tools) {
      slugs.add(tool.slug);
    }
  }
  return slugs;
}

describe("TOOL_LOGOS registry", () => {
  it("所有已登记图标均对应真实种子工具、无孤儿文件且格式有效", () => {
    const seedSlugs = loadSeededToolSlugs();
    const manifestEntries = Object.entries(TOOL_LOGOS);
    const diskFiles = readdirSync(TOOLS_IMAGE_DIR)
      .filter((name) => !name.startsWith("."))
      .sort();
    const registeredFiles = manifestEntries.map(([, asset]) => path.basename(asset.src)).sort();

    expect(manifestEntries.length).toBeGreaterThan(0);
    expect(registeredFiles).toEqual(diskFiles);

    for (const [slug, asset] of manifestEntries) {
      expect(seedSlugs.has(slug), `已登记但不在种子目录中的 slug: ${slug}`).toBe(true);
      expect(asset.src).toBe(`/images/tools/${slug}${path.extname(asset.src)}`);
      expect(asset.src).toMatch(/^\/images\/tools\/[a-z0-9-]+\.(svg|png)$/);

      const filePath = path.join(PUBLIC_DIR, asset.src.slice(1));
      const data = readFileSync(filePath);
      expect(data.length, `${asset.src} 不能为空文件`).toBeGreaterThan(0);

      if (asset.src.endsWith(".svg")) {
        const svg = data.toString("utf8");
        expect(svg, `${asset.src} 应包含 <svg`).toContain("<svg");
        expect(svg, `${asset.src} 应包含 viewBox`).toMatch(/\bviewBox=/i);
        expect(svg, `${asset.src} 不应包含脚本`).not.toMatch(/<script\b/i);
        expect(svg, `${asset.src} 不应外链远程图片`).not.toMatch(/<image[^>]+https?:\/\//i);
      } else {
        expect(data.subarray(0, 8).equals(PNG_MAGIC), `${asset.src} 应为合法 PNG`).toBe(true);
      }
    }
  });

  it("无独立官方 Logo 的条目返回 null 并生成稳定的字母占位", () => {
    expect(getToolLogo("whisper-cpp")).toBeNull();
    expect(getToolLogo("non-existent-tool")).toBeNull();
    expect(toolMonogram("Local AI")).toBe("LA");
    expect(toolMonogram("Ollama")).toBe("OL");
    expect(toolMonogram("Arena（原 LMArena）")).toBe("AR");
    expect(toolMonogram("开源指南")).toBe("开源");
  });
});
