import type { FeedItemType } from "@/modules/content/contracts";

import { fetchFeed } from "./feed";
import type { RawEntry, SourceRow } from "../types";

export interface AdapterContext {
  now: Date;
  lookbackDays: number;
}

const DAY_MS = 86_400_000;

const MAX_ITEMS_PER_SOURCE = 40;

const isHttpUrl = (value: string) => /^https?:\/\//i.test(value);

const VERSION_IN_TITLE = /\d+\.\d+/;

const PRE_RELEASE_MARKER = /(?:^|[^a-z])(?:alpha|beta|rc|pre|dev|nightly|canary)[.-]?\d*(?![a-z])/i;

export function isStableRelease(title: string): boolean {
  const tag = title.split(/[:：]/)[0] ?? title;
  return VERSION_IN_TITLE.test(tag) && !PRE_RELEASE_MARKER.test(tag);
}

export async function rssAdapter(source: SourceRow, context: AdapterContext): Promise<RawEntry[]> {
  if (!source.url) throw new Error("来源缺少订阅地址");
  const isRelease = source.type === "github_releases";
  const itemType: FeedItemType = isRelease ? "release" : "blog";
  const feed = await fetchFeed(source.url);
  const cutoff = context.now.getTime() - context.lookbackDays * DAY_MS;

  return feed.entries
    .filter((entry) => entry.title && isHttpUrl(entry.url))
    .filter((entry) => !isRelease || isStableRelease(entry.title))
    .filter((entry) => !entry.publishedAt || entry.publishedAt.getTime() >= cutoff)
    .map((entry) => {
      let title = entry.title.replace(/\s+/g, " ").trim();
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
