import { SITE } from "@/lib/site";

export const RSS_LIMIT = 40;

export interface RssFeedItem {
  url: string;
  title: string;
  titleZh: string | null;
  excerpt: string;
  summaryZh: string | null;
  publishedAt: Date | string | null;
  sourceName: string;
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function toDate(value: Date | string | null): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

export function renderRssXml(items: readonly RssFeedItem[], siteUrl: string): string {
  const recent = items.slice(0, RSS_LIMIT);
  const latest = recent.reduce<Date | null>((newest, item) => {
    const date = toDate(item.publishedAt);
    return date && (!newest || date > newest) ? date : newest;
  }, null);

  const rendered = recent.map((item) => {
    const title = item.titleZh ?? item.title;
    const description = item.summaryZh ?? item.excerpt;
    const pubDate = toDate(item.publishedAt);
    return [
      "    <item>",
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${escapeXml(item.url)}</link>`,
      `      <guid isPermaLink="false">${escapeXml(item.url)}</guid>`,
      ...(pubDate ? [`      <pubDate>${pubDate.toUTCString()}</pubDate>`] : []),
      `      <category>${escapeXml(item.sourceName)}</category>`,
      `      <description>${escapeXml(description)}</description>`,
      "    </item>",
    ].join("\n");
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE.name} · ${SITE.title}`)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>zh-cn</language>
    <lastBuildDate>${(latest ?? new Date()).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml"/>
${rendered.join("\n")}
  </channel>
</rss>
`;
}
