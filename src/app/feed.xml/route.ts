import { connection } from "next/server";

import { SITE, SITE_URL } from "@/lib/site";
import { getRssItems, type FeedItemListItem } from "@/modules/content/queries";

/**
 * 站点的 RSS 订阅，只收录审核通过的内容。
 * 先调用 connection() 声明"请求到来时才执行"，所以构建阶段不需要数据库。
 */

/** 把文字安全地放进 XML。 */
function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** RSS 规范要求的 RFC 822 日期。 */
const rfc822 = (date: Date) => date.toUTCString();

function renderItem(item: FeedItemListItem): string {
  const title = item.titleZh ?? item.title;
  const description = item.summaryZh ?? item.excerpt;
  return [
    "    <item>",
    `      <title>${escapeXml(title)}</title>`,
    `      <link>${escapeXml(item.url)}</link>`,
    `      <guid isPermaLink="false">${escapeXml(item.url)}</guid>`,
    `      <pubDate>${item.publishedAt ? rfc822(item.publishedAt) : ""}</pubDate>`,
    `      <category>${escapeXml(item.sourceName)}</category>`,
    `      <description>${escapeXml(description)}</description>`,
    "    </item>",
  ].join("\n");
}

export async function GET() {
  await connection();
  const items = await getRssItems(40);
  const latest = items.reduce<Date | null>(
    (newest, item) => (item.publishedAt && (!newest || item.publishedAt > newest) ? item.publishedAt : newest),
    null,
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE.name} · ${SITE.title}`)}</title>
    <link>${SITE_URL}</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>zh-cn</language>
    <lastBuildDate>${rfc822(latest ?? new Date())}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items.map(renderItem).join("\n")}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
