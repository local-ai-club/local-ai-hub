import type { FeedItemType } from "@/modules/content/contracts";

import { fetchFeed } from "./feed";
import type { RawEntry, SourceRow } from "../types";

export interface AdapterContext {
  now: Date;
  /** 最多往回看这么多天的内容。首次抓取和中断后补抓时会更长。 */
  lookbackDays: number;
}

const DAY_MS = 86_400_000;

/** 单个来源单次最多收这么多条，防止某个来源突然倾泻大量旧内容。 */
const MAX_ITEMS_PER_SOURCE = 40;

const isHttpUrl = (value: string) => /^https?:\/\//i.test(value);

/** 版本号至少要有主次两级，b5907、dev-master 这类开发构建不算。 */
const VERSION_IN_TITLE = /\d+\.\d+/;

/**
 * 预发布标记：rc、alpha、beta、pre、dev、nightly、canary。
 * 前后都要求不是字母，所以 "preview"、"device" 里的 pre、dev 不会被误判。
 */
const PRE_RELEASE_MARKER = /(?:^|[^a-z])(?:alpha|beta|rc|pre|dev|nightly|canary)[.-]?\d*(?![a-z])/i;

/** 只看标题里版本号所在的那一段，通常是第一个冒号之前，避免更新说明里的词误伤。 */
export function isStableRelease(title: string): boolean {
  const tag = title.split(/[:：]/)[0] ?? title;
  return VERSION_IN_TITLE.test(tag) && !PRE_RELEASE_MARKER.test(tag);
}

/**
 * RSS、Atom 以及 GitHub Releases 的 Atom 订阅都走这里。
 */
export async function rssAdapter(source: SourceRow, context: AdapterContext): Promise<RawEntry[]> {
  if (!source.url) throw new Error("来源缺少订阅地址");
  const isRelease = source.type === "github_releases";
  const itemType: FeedItemType = isRelease ? "release" : "blog";
  const feed = await fetchFeed(source.url);
  const cutoff = context.now.getTime() - context.lookbackDays * DAY_MS;

  return feed.entries
    .filter((entry) => entry.title && isHttpUrl(entry.url))
    // 候选版本、每夜构建和合并提交不算"发布"，否则动态流会被同一个项目刷屏。
    .filter((entry) => !isRelease || isStableRelease(entry.title))
    .filter((entry) => !entry.publishedAt || entry.publishedAt.getTime() >= cutoff)
    .map((entry) => {
      let title = entry.title.replace(/\s+/g, " ").trim();
      // 版本发布的标题往往只是一个版本号，加上项目名才看得懂。
      if (isRelease && /^v?\d/.test(title)) title = `${source.name} ${title}`;
      return {
        externalId: entry.externalId || entry.url,
        title,
        url: entry.url,
        publishedAt: entry.publishedAt,
        content: entry.content,
        author: entry.author,
        itemType,
      } satisfies RawEntry;
    })
    .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
    .slice(0, MAX_ITEMS_PER_SOURCE);
}
