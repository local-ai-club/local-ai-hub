import "./load-env";

import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { sql } from "drizzle-orm";

import { closeDatabase, getDatabase, sources, tools, topics, type Database } from "../src/db";
import { toolContentValues, topicContentValues } from "../src/modules/content/content-values";
import { TOPIC_SLUGS, type TopicSlug } from "../src/modules/content/contracts";
import { extractRefs } from "../src/modules/content/markdown";
import { seedSourcesFileSchema, seedToolsFileSchema, type SeedSource } from "../src/modules/content/seed-schema";
import { parseTopicFile } from "../src/modules/content/topic-file";

const SEED_DIR = resolve("content/seed");

type SeedExecutor = Pick<Database, "select" | "insert">;

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

function fail(label: string, issues: Array<{ path: PropertyKey[]; message: string }>): never {
  const detail = issues.map((issue) => `${issue.path.join(".") || "(根)"}: ${issue.message}`).join("\n  ");
  throw new Error(`${label} 不合法：\n  ${detail}`);
}

async function seedSources(db: SeedExecutor) {
  const parsed = seedSourcesFileSchema.safeParse(readJson(join(SEED_DIR, "sources.json")));
  if (!parsed.success) fail("sources.json", parsed.error.issues);
  const existing = await db.select({ type: sources.type, url: sources.url, query: sources.query }).from(sources);
  const known = new Set(existing.map((s) => `${s.type}|${s.url ?? ""}|${s.query ?? ""}`));

  const toInsert: Array<typeof sources.$inferInsert> = [];
  for (const source of parsed.data.sources as SeedSource[]) {
    const key = `${source.type}|${source.url ?? ""}|${source.query ?? ""}`;
    if (known.has(key)) continue;
    known.add(key);
    toInsert.push({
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
  }
  if (toInsert.length > 0) {
    await db.insert(sources).values(toInsert);
  }
  console.log(`来源：新增 ${toInsert.length} 个，已有 ${existing.length} 个。`);
}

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

async function seedTools(db: SeedExecutor, update: boolean) {
  const dir = join(SEED_DIR, "tools");
  const files = readdirSync(dir).filter((file) => file.endsWith(".json"));
  const seenSlugs = new Map<string, string>();
  const topicLinks = topicLinksByTool();

  const rows: Array<typeof tools.$inferInsert> = [];
  for (const file of files) {
    const parsed = seedToolsFileSchema.safeParse(readJson<unknown>(join(dir, file)));
    if (!parsed.success) fail(file, parsed.error.issues);
    for (const tool of parsed.data.tools) {
      if (seenSlugs.has(tool.slug)) {
        throw new Error(`slug 重复：${tool.slug} 同时出现在 ${seenSlugs.get(tool.slug)} 和 ${file}`);
      }
      seenSlugs.set(tool.slug, file);

      const topicSlugs = [...new Set([...tool.topicSlugs, ...(topicLinks.get(tool.slug) ?? [])])].sort(
        (a, b) => TOPIC_SLUGS.indexOf(a as TopicSlug) - TOPIC_SLUGS.indexOf(b as TopicSlug),
      );
      rows.push(toolContentValues({ ...tool, topicSlugs, verifiedAt: new Date(`${tool.verifiedAt}T00:00:00Z`) }));
    }
  }

  const existing = new Set((await db.select({ slug: tools.slug }).from(tools)).map((row) => row.slug));
  const added = rows.filter((row) => !existing.has(row.slug)).length;
  const matched = rows.length - added;

  if (rows.length > 0) {
    if (update) {
      await db
        .insert(tools)
        .values(rows)
        .onConflictDoUpdate({
          target: tools.slug,
          set: {
            name: sql`excluded.name`,
            tagline: sql`excluded.tagline`,
            summary: sql`excluded.summary`,
            bestFor: sql`excluded.best_for`,
            highlights: sql`excluded.highlights`,
            category: sql`excluded.category`,
            platforms: sql`excluded.platforms`,
            license: sql`excluded.license`,
            isOpenSource: sql`excluded.is_open_source`,
            pricing: sql`excluded.pricing`,
            hardware: sql`excluded.hardware`,
            hardwareNote: sql`excluded.hardware_note`,
            websiteUrl: sql`excluded.website_url`,
            repoUrl: sql`excluded.repo_url`,
            repoFullName: sql`excluded.repo_full_name`,
            docsUrl: sql`excluded.docs_url`,
            topicSlugs: sql`excluded.topic_slugs`,
            featured: sql`excluded.featured`,
            published: sql`excluded.published`,
            verifiedAt: sql`excluded.verified_at`,
            searchTitle: sql`excluded.search_title`,
            searchBody: sql`excluded.search_body`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    } else {
      await db.insert(tools).values(rows).onConflictDoNothing({ target: tools.slug });
    }
  }

  console.log(`目录条目：新增 ${added} 个，更新 ${update ? matched : 0} 个，已存在未改动 ${update ? 0 : matched} 个。`);
}

async function seedTopics(db: SeedExecutor, update: boolean) {
  const dir = join(SEED_DIR, "topics");
  const files = readdirSync(dir).filter((file) => file.endsWith(".md"));

  const rows: Array<typeof topics.$inferInsert> = [];
  for (const file of files) {
    const { meta, body, missingSections } = parseTopicFile(readFileSync(join(dir, file), "utf8"));
    if (missingSections.length > 0) {
      console.warn(`  ! 专题 ${meta.slug} 缺少小节：${missingSections.join("、")}`);
    }
    rows.push(
      topicContentValues({
        ...meta,
        body,
        sortOrder: Math.max(0, TOPIC_SLUGS.indexOf(meta.slug as TopicSlug)),
        updatedAt: new Date(`${meta.updatedAt}T00:00:00Z`),
      }),
    );
  }

  const existing = new Set((await db.select({ slug: topics.slug }).from(topics)).map((row) => row.slug));
  const added = rows.filter((row) => !existing.has(row.slug)).length;
  const matched = rows.length - added;

  if (rows.length > 0) {
    if (update) {
      await db
        .insert(topics)
        .values(rows)
        .onConflictDoUpdate({
          target: topics.slug,
          set: {
            name: sql`excluded.name`,
            kicker: sql`excluded.kicker`,
            summary: sql`excluded.summary`,
            body: sql`excluded.body`,
            sortOrder: sql`excluded.sort_order`,
            published: sql`excluded.published`,
            searchTitle: sql`excluded.search_title`,
            searchBody: sql`excluded.search_body`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    } else {
      await db.insert(topics).values(rows).onConflictDoNothing({ target: topics.slug });
    }
  }

  console.log(`专题：新增 ${added} 篇，更新 ${update ? matched : 0} 篇，已存在未改动 ${update ? 0 : matched} 篇。`);
}

async function main() {
  const update = process.argv.includes("--update");
  const db = getDatabase();
  await db.transaction(async (tx) => {
    await seedSources(tx);
    await seedTools(tx, update);
    await seedTopics(tx, update);
  });
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
