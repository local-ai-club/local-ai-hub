import "./load-env";

import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { eq } from "drizzle-orm";

import { closeDatabase, getDatabase, sources, tools, topics, type Database } from "../src/db";
import { toolContentValues, topicContentValues } from "../src/modules/content/content-values";
import { TOPIC_SLUGS, type TopicSlug } from "../src/modules/content/contracts";
import { extractRefs } from "../src/modules/content/markdown";
import { seedSourcesFileSchema, seedToolsFileSchema, type SeedSource } from "../src/modules/content/seed-schema";
import { parseTopicFile } from "../src/modules/content/topic-file";

const SEED_DIR = resolve("content/seed");

/** 专题的展示顺序。 */
const TOPIC_ORDER = [
  "getting-started",
  "inference-engines",
  "quantization-formats",
  "hardware-guide",
  "local-rag",
  "local-coding-agents",
  "local-image-generation",
  "local-speech",
];

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

function fail(label: string, issues: Array<{ path: PropertyKey[]; message: string }>): never {
  const detail = issues.map((issue) => `${issue.path.join(".") || "(根)"}: ${issue.message}`).join("\n  ");
  throw new Error(`${label} 不合法：\n  ${detail}`);
}

/** 来源按"类型 + 地址或检索词"识别。已存在的不动，后台里改过的开关和阈值保持原样。 */
async function seedSources(db: Database) {
  const parsed = seedSourcesFileSchema.safeParse(readJson(join(SEED_DIR, "sources.json")));
  if (!parsed.success) fail("sources.json", parsed.error.issues);
  const existing = await db.select().from(sources);
  const known = new Set(existing.map((s) => `${s.type}|${s.url ?? ""}|${s.query ?? ""}`));

  let added = 0;
  for (const source of parsed.data.sources as SeedSource[]) {
    const key = `${source.type}|${source.url ?? ""}|${source.query ?? ""}`;
    if (known.has(key)) continue;
    await db.insert(sources).values({
      name: source.name,
      type: source.type,
      url: source.url ?? null,
      query: source.query ?? null,
      homeUrl: source.homeUrl ?? null,
      trust: source.trust,
      autoApprove: source.autoApprove,
      topicHints: source.topicHints,
      minScore: source.minScore ?? null,
      note: source.note ?? null,
    });
    known.add(key);
    added++;
  }
  console.log(`来源：新增 ${added} 个，已有 ${existing.length} 个。`);
}

/**
 * 专题正文里提到了哪些条目，反过来就是"条目属于哪些专题"。
 * 条目文件里写的 topicSlugs 和这里得出的取并集，顺序按 TOPIC_ORDER，
 * 详情页"相关专题"一栏就按这个顺序排列。
 */
function topicLinksByTool(): Map<string, TopicSlug[]> {
  const dir = join(SEED_DIR, "topics");
  const links = new Map<string, TopicSlug[]>();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".md"))) {
    const { meta, body } = parseTopicFile(readFileSync(join(dir, file), "utf8"));
    const topicSlug = TOPIC_SLUGS.find((slug) => slug === meta.slug);
    if (!topicSlug) throw new Error(`${file} 的专题 slug 不在 TOPIC_SLUGS 里：${meta.slug}`);
    for (const toolSlug of extractRefs(body).tools) {
      links.set(toolSlug, [...(links.get(toolSlug) ?? []), topicSlug]);
    }
  }
  return links;
}

/**
 * 目录条目按 slug 识别。默认只补充新条目；带 --update 时用种子文件覆盖已有条目的内容，
 * 但星标数这类抓取得来的字段不受影响。
 */
async function seedTools(db: Database, update: boolean) {
  const dir = join(SEED_DIR, "tools");
  const files = readdirSync(dir).filter((file) => file.endsWith(".json"));
  const seenSlugs = new Map<string, string>();
  const topicLinks = topicLinksByTool();

  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const file of files) {
    const parsed = seedToolsFileSchema.safeParse(readJson<unknown>(join(dir, file)));
    if (!parsed.success) fail(file, parsed.error.issues);
    for (const tool of parsed.data.tools) {
      if (seenSlugs.has(tool.slug)) {
        throw new Error(`slug 重复：${tool.slug} 同时出现在 ${seenSlugs.get(tool.slug)} 和 ${file}`);
      }
      seenSlugs.set(tool.slug, file);

      const topicSlugs = [...new Set([...tool.topicSlugs, ...(topicLinks.get(tool.slug) ?? [])])].sort(
        (a, b) => TOPIC_ORDER.indexOf(a) - TOPIC_ORDER.indexOf(b),
      );
      const values = toolContentValues({ ...tool, topicSlugs, verifiedAt: new Date(`${tool.verifiedAt}T00:00:00Z`) });

      const existing = await db.select({ id: tools.id }).from(tools).where(eq(tools.slug, tool.slug)).limit(1);
      if (existing.length > 0) {
        if (!update) {
          skipped++;
          continue;
        }
        await db.update(tools).set(values).where(eq(tools.id, existing[0]!.id));
        updated++;
        continue;
      }
      await db.insert(tools).values(values);
      added++;
    }
  }
  console.log(`目录条目：新增 ${added} 个，更新 ${updated} 个，已存在未改动 ${skipped} 个。`);
}

async function seedTopics(db: Database, update: boolean) {
  const dir = join(SEED_DIR, "topics");
  const files = readdirSync(dir).filter((file) => file.endsWith(".md"));

  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const file of files) {
    const { meta, body, missingSections } = parseTopicFile(readFileSync(join(dir, file), "utf8"));
    if (missingSections.length > 0) {
      console.warn(`  ! 专题 ${meta.slug} 缺少小节：${missingSections.join("、")}`);
    }
    const values = topicContentValues({
      ...meta,
      body,
      sortOrder: Math.max(0, TOPIC_ORDER.indexOf(meta.slug)),
      updatedAt: new Date(`${meta.updatedAt}T00:00:00Z`),
    });
    const existing = await db.select({ id: topics.id }).from(topics).where(eq(topics.slug, meta.slug)).limit(1);
    if (existing.length > 0) {
      if (!update) {
        skipped++;
        continue;
      }
      await db.update(topics).set(values).where(eq(topics.id, existing[0]!.id));
      updated++;
      continue;
    }
    await db.insert(topics).values(values);
    added++;
  }
  console.log(`专题：新增 ${added} 篇，更新 ${updated} 篇，已存在未改动 ${skipped} 篇。`);
}

/**
 * 导入种子内容。可重复执行：已存在的来源、条目、专题默认不会被覆盖。
 *   npm run db:seed            只补充缺失的内容
 *   npm run db:seed --update   用种子文件覆盖已有条目和专题的内容
 * 条目归到哪些专题，由专题正文的 [[tool:slug]] 引用反推得出；改了专题再跑一次 --update 即可同步。
 */
async function main() {
  const update = process.argv.includes("--update");
  const db = getDatabase();
  await seedSources(db);
  await seedTools(db, update);
  await seedTopics(db, update);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
