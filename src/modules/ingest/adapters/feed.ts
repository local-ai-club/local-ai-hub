import { XMLParser } from "fast-xml-parser";

import { fetchText } from "../http";

/** RSS 2.0 和 Atom 共用的中间结构。 */
export interface ParsedFeedEntry {
  externalId: string;
  title: string;
  url: string;
  publishedAt: Date | null;
  content: string;
  author: string | null;
}

type XmlNode = unknown;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: false,
});

const asArray = <T>(value: T | T[] | undefined): T[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

/** 取出节点里的文本。带属性的节点文本在 "#_" 或 "_." 下，CDATA 也可能被包成对象。 */
function textOf(value: XmlNode): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(textOf).join("");
  if (typeof value === "object") {
    const node = value as Record<string, unknown>;
    for (const key of ["#text", "#_", "_"]) {
      const inner = node[key];
      if (inner !== undefined) return textOf(inner);
    }
  }
  return "";
}

function pickAtomLink(links: XmlNode): string {
  for (const link of asArray(links)) {
    if (typeof link === "string") return link;
    const node = link as Record<string, unknown>;
    const href = textOf(node["@_href"]);
    const rel = textOf(node["@_rel"]);
    if (href && (rel === "alternate" || rel === "")) return href;
  }
  return "";
}

function authorName(author: XmlNode): string | null {
  const first = asArray(author)[0];
  if (typeof first === "string") return first.trim() || null;
  const name = textOf((first as Record<string, unknown> | undefined)?.name);
  return name.trim() || null;
}

/** 宽容地解析日期。认不出来时返回 null，由调用方决定怎么处理。 */
export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value.trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * 解析 RSS 2.0 或 Atom。两者都是条目列表，差别只在字段名和外层结构。
 * 返回 null 表示这不是一份能认出来的订阅源。
 */
export function parseFeed(xml: string): { title: string; entries: ParsedFeedEntry[] } | null {
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(xml) as Record<string, unknown>;
  } catch {
    return null;
  }

  const rssChannel = (doc.rss as Record<string, unknown> | undefined)?.channel as
    | Record<string, unknown>
    | undefined;
  if (rssChannel) {
    const entries = asArray(rssChannel.item).map((item): ParsedFeedEntry => {
      const node = item as Record<string, unknown>;
      const content = textOf(node.encoded) || textOf(node.description) || textOf(node.summary);
      return {
        externalId: textOf(node.guid) || textOf(node.link) || textOf(node.title),
        title: textOf(node.title).trim(),
        url: textOf(node.link).trim(),
        publishedAt: parseDate(textOf(node.pubDate)),
        content,
        author: authorName(node.creator) ?? authorName(node.author),
      };
    });
    return { title: textOf(rssChannel.title).trim(), entries };
  }

  if (doc.feed && typeof doc.feed === "object") {
    const feed = doc.feed as Record<string, unknown>;
    const entries = asArray(feed.entry).map((item): ParsedFeedEntry => {
      const node = item as Record<string, unknown>;
      const content = textOf(node.content) || textOf(node.summary);
      return {
        externalId: textOf(node.id),
        title: textOf(node.title).trim(),
        url: pickAtomLink(node.link),
        publishedAt: parseDate(textOf(node.published)) ?? parseDate(textOf(node.updated)),
        content,
        author: authorName(node.author),
      };
    });
    return { title: textOf(feed.title).trim(), entries };
  }

  return null;
}

/** 从 HTML 里找订阅源地址（link rel="alternate" type="…xml"）。 */
export function discoverFeedUrl(html: string, pageUrl: string): string | null {
  const pattern = /<link\b[^>]*>/gi;
  for (const match of html.matchAll(pattern)) {
    const tag = match[0];
    if (!/type\s*=\s*["']application\/(?:rss|atom)\+xml["']/i.test(tag)) continue;
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!href) continue;
    try {
      return new URL(href, pageUrl).toString();
    } catch {
      return null;
    }
  }
  return null;
}

/** 抓取并解析一份 RSS 或 Atom。 */
export async function fetchFeed(
  url: string,
  options: { timeoutMs?: number; headers?: Record<string, string> } = {},
): Promise<{ title: string; entries: ParsedFeedEntry[] }> {
  const xml = await fetchText(url, options);
  const feed = parseFeed(xml);
  if (!feed) {
    // 地址指向的是网页而不是订阅源时，试着从页面里发现真正的订阅地址。
    const discovered = discoverFeedUrl(xml, url);
    if (!discovered || discovered === url) {
      throw new Error("地址返回的内容不是 RSS 或 Atom 订阅源");
    }
    const nested = parseFeed(await fetchText(discovered, options));
    if (!nested) throw new Error(`从页面里找到的订阅地址 ${discovered} 无法解析`);
    return nested;
  }
  return feed;
}
