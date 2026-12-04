import { SITE } from "@/lib/site";
import { escapeXml } from "@/modules/content/rss";

export const BLOG_RSS_LIMIT = 40;

export interface BlogRssEntry {
  slug: string;
  title: string;
  summary: string;
  author: string;
  tags: readonly string[];
  publishedAt: Date | string;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function renderBlogRssXml(posts: readonly BlogRssEntry[], siteUrl: string): string {
  const recent = posts.slice(0, BLOG_RSS_LIMIT);
  const latest = recent.reduce<Date | null>((newest, post) => {
    const date = toDate(post.publishedAt);
    return !newest || date > newest ? date : newest;
  }, null);

  const items = recent.map((post) => {
    const url = `${siteUrl}/blog/${post.slug}`;
    const pubDate = toDate(post.publishedAt);
    const categories = post.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`);
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      `      <pubDate>${pubDate.toUTCString()}</pubDate>`,
      `      <dc:creator>${escapeXml(post.author)}</dc:creator>`,
      ...categories,
      `      <description>${escapeXml(post.summary)}</description>`,
      "    </item>",
    ].join("\n");
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(`${SITE.name} · 博客`)}</title>
    <link>${escapeXml(`${siteUrl}/blog`)}</link>
    <description>${escapeXml(`${SITE.name} 独家原创博客：本地 AI 硬件、量化、推理引擎与实战拆解。`)}</description>
    <language>zh-cn</language>
    <lastBuildDate>${(latest ?? new Date()).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/blog/feed.xml`)}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>
`;
}
