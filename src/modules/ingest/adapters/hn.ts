import { fetchJson } from "../http";
import type { RawEntry, SourceRow } from "../types";
import type { AdapterContext } from "./rss";

interface AlgoliaStory {
  objectID: string;
  title?: string | null;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  created_at_i?: number;
  story_text?: string | null;
  author?: string | null;
}

interface AlgoliaResponse {
  hits: AlgoliaStory[];
}

/**
 * 得分低于这个数的讨论不值得占待审池的位置。
 * 实测 Hacker News 上本地模型相关的高分故事很少，阈值定高了会几乎收不到东西。
 */
const MIN_POINTS = 5;

const MAX_HITS = 50;

const SECOND_MS = 1_000;

/**
 * Hacker News 的故事检索，走 Algolia 的公开接口，不需要密钥。
 * 只在标题和链接里搜，避免作者名误命中。
 */
export async function hnAdapter(source: SourceRow, context: AdapterContext): Promise<RawEntry[]> {
  if (!source.query) throw new Error("来源缺少检索词");
  const since = Math.floor(context.now.getTime() / SECOND_MS) - context.lookbackDays * 86_400;
  const params = new URLSearchParams({
    query: source.query,
    tags: "story",
    restrictSearchableAttributes: "title,url",
    numericFilters: `created_at_i>${since},points>${MIN_POINTS}`,
    hitsPerPage: String(MAX_HITS),
  });
  const data = await fetchJson<AlgoliaResponse>(
    `https://hn.algolia.com/api/v1/search_by_date?${params.toString()}`,
  );

  const entries: RawEntry[] = [];
  for (const story of data.hits) {
    if (!story.title || !story.created_at_i) continue;
    // 没有外链的故事（Ask HN、Show HN 的文字帖）本身就是讨论页。
    const discussionUrl = `https://news.ycombinator.com/item?id=${story.objectID}`;
    const url = story.url || discussionUrl;
    if (!/^https?:\/\//i.test(url)) continue;
    entries.push({
      externalId: story.objectID,
      title: story.title.trim(),
      url,
      publishedAt: new Date(story.created_at_i * SECOND_MS),
      content: story.story_text ?? "",
      author: story.author ?? null,
      itemType: story.url ? "news" : "discussion",
      extra: { points: story.points ?? 0, comments: story.num_comments ?? 0, discussionUrl },
    });
  }
  return entries;
}
