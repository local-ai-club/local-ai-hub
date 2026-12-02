import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { TOOL_CATEGORY_IDS } from "../src/modules/content/contracts";
import { seedToolSchema } from "../src/modules/content/seed-schema";
import { parseTopicFile } from "../src/modules/content/topic-file";

/**
 * 校验调研产出的草稿，把通过的条目归一化后放进种子目录。
 *
 *   content/seed/drafts/tools.<分类>.json   → content/seed/tools/<分类>.json
 *   content/seed/drafts/topic.<slug>.md     → content/seed/topics/<slug>.md
 *
 * 草稿里的分类写在文件层级，种子文件里每个条目自带分类，这里完成这一步转换。
 * 校验规则和后台表单是同一份。不通过的条目不会被写入，逐条列出原因，改完草稿再跑一次即可。
 * 这个脚本只做校验和搬运，不碰数据库；入库用 npm run db:seed。
 */

const DRAFTS = "content/seed/drafts";
const TOOLS_OUT = "content/seed/tools";
const TOPICS_OUT = "content/seed/topics";

const TOOL_FILE = /^tools\.([a-z-]+)\.json$/;
const TOPIC_FILE = /^topic\.([a-z0-9-]+)\.md$/;
const MAX_ISSUES_SHOWN = 4;

interface Rejected {
  index: number;
  slug: string;
  issues: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function importTools() {
  let accepted = 0;
  let rejected = 0;

  for (const file of readdirSync(DRAFTS).filter((name) => TOOL_FILE.test(name)).sort()) {
    const categoryFromFile = TOOL_FILE.exec(file)?.[1] ?? "";
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(join(DRAFTS, file), "utf8"));
    } catch (error) {
      console.error(`${file}: 不是合法的 JSON（${error instanceof Error ? error.message : String(error)}）`);
      continue;
    }

    const fileCategory = isRecord(data) && typeof data.category === "string" ? data.category : categoryFromFile;
    if (!(TOOL_CATEGORY_IDS as readonly string[]).includes(fileCategory)) {
      console.error(`${file}: 分类“${fileCategory}”不在定义里，整份跳过`);
      continue;
    }
    const tools = isRecord(data) && Array.isArray(data.tools) ? data.tools : [];

    const passed: unknown[] = [];
    const failed: Rejected[] = [];
    const seenSlugs = new Set<string>();

    tools.forEach((tool, index) => {
      const slug = isRecord(tool) && typeof tool.slug === "string" ? tool.slug : "";
      const parsed = seedToolSchema.safeParse({ ...((isRecord(tool) ? tool : {}) as object), category: fileCategory });
      if (!parsed.success) {
        failed.push({ index, slug, issues: parsed.error.issues.map((i) => `${i.path.join(".") || "(根)"}: ${i.message}`) });
        return;
      }
      if (seenSlugs.has(parsed.data.slug)) {
        failed.push({ index, slug, issues: [`slug 重复：${parsed.data.slug}`] });
        return;
      }
      seenSlugs.add(parsed.data.slug);
      passed.push(parsed.data);
    });

    if (passed.length > 0) {
      writeFileSync(join(TOOLS_OUT, `${fileCategory}.json`), `${JSON.stringify({ tools: passed }, null, 2)}\n`);
    }
    accepted += passed.length;
    rejected += failed.length;
    console.log(`${file} → tools/${fileCategory}.json：通过 ${passed.length} 条，退回 ${failed.length} 条`);
    for (const item of failed) {
      console.log(`  - 第 ${item.index + 1} 条 ${item.slug || "(没有 slug)"}：${item.issues.slice(0, MAX_ISSUES_SHOWN).join("；")}`);
    }
  }

  console.log(`目录条目草稿：通过 ${accepted} 条，退回 ${rejected} 条。`);
}

function importTopics() {
  let copied = 0;

  for (const file of readdirSync(DRAFTS).filter((name) => TOPIC_FILE.test(name)).sort()) {
    try {
      const { meta, missingSections } = parseTopicFile(readFileSync(join(DRAFTS, file), "utf8"));
      writeFileSync(join(TOPICS_OUT, `${meta.slug}.md`), readFileSync(join(DRAFTS, file), "utf8"));
      copied += 1;
      console.log(`${file} → topics/${meta.slug}.md${missingSections.length > 0 ? `（缺少小节：${missingSections.join("、")}）` : ""}`);
    } catch (error) {
      console.error(`${file}: 不采用，${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log(`专题草稿：采用 ${copied} 篇。`);
}

if (!existsSync(DRAFTS)) {
  console.log(`没有 ${DRAFTS} 目录，没有可导入的草稿。`);
} else {
  mkdirSync(TOOLS_OUT, { recursive: true });
  mkdirSync(TOPICS_OUT, { recursive: true });
  importTools();
  importTopics();
}
