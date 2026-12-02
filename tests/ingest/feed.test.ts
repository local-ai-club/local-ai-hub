import { describe, expect, it } from "vitest";

import { discoverFeedUrl, parseFeed } from "@/modules/ingest/adapters/feed";

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Example Blog</title>
    <item>
      <title>Running &amp; testing a local LLM</title>
      <link>https://example.com/posts/local-llm</link>
      <guid isPermaLink="false">urn:example:1</guid>
      <pubDate>Wed, 25 Nov 2026 08:00:00 GMT</pubDate>
      <dc:creator>Ada</dc:creator>
      <description>&lt;p&gt;Short summary&lt;/p&gt;</description>
      <content:encoded><![CDATA[<p>Full <b>body</b> with an &amp; entity.</p>]]></content:encoded>
    </item>
  </channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>tag:github.com,2008:Repository/ollama/ollama/releases</id>
  <title>Release notes from ollama</title>
  <entry>
    <id>tag:github.com,2008:Repository/ollama/ollama/v0.12.3</id>
    <updated>2026-11-20T10:00:00Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/ollama/ollama/releases/tag/v0.12.3"/>
    <title>v0.12.3</title>
    <content type="html">New engine &lt;code&gt;v0.12.3&lt;/code&gt;</content>
    <author><name>ollama</name></author>
  </entry>
</feed>`;

describe("parseFeed", () => {
  it("解析 RSS 2.0，解码实体并优先取 content:encoded", () => {
    const feed = parseFeed(RSS);
    expect(feed?.title).toBe("Example Blog");
    expect(feed?.entries).toHaveLength(1);
    const entry = feed?.entries[0];
    expect(entry?.externalId).toBe("urn:example:1");
    expect(entry?.title).toBe("Running & testing a local LLM");
    expect(entry?.url).toBe("https://example.com/posts/local-llm");
    expect(entry?.author).toBe("Ada");
    expect(entry?.publishedAt?.toISOString()).toBe("2026-11-25T08:00:00.000Z");
    expect(entry?.content).toContain("Full");
    expect(entry?.content).toContain("body");
  });

  it("解析 Atom，优先取 alternate 链接，缺 published 时用 updated", () => {
    const feed = parseFeed(ATOM);
    expect(feed?.entries).toHaveLength(1);
    const entry = feed?.entries[0];
    expect(entry?.externalId).toBe("tag:github.com,2008:Repository/ollama/ollama/v0.12.3");
    expect(entry?.url).toBe("https://github.com/ollama/ollama/releases/tag/v0.12.3");
    expect(entry?.publishedAt?.toISOString()).toBe("2026-11-20T10:00:00.000Z");
    expect(entry?.author).toBe("ollama");
    expect(entry?.content).toBe("New engine <code>v0.12.3</code>");
  });

  it("普通网页不是订阅源", () => {
    expect(parseFeed("<!doctype html><html><body>hello</body></html>")).toBeNull();
  });

  it("日期无法识别时返回 null 而不是抛错", () => {
    const feed = parseFeed(RSS.replace("Wed, 25 Nov 2026 08:00:00 GMT", "sometime last week"));
    expect(feed?.entries[0]?.publishedAt).toBeNull();
  });
});

describe("discoverFeedUrl", () => {
  it("从网页里找到订阅地址并补全相对路径", () => {
    const html = `<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml" /></head></html>`;
    expect(discoverFeedUrl(html, "https://example.com/posts/1")).toBe("https://example.com/feed.xml");
  });

  it("没有订阅地址时返回 null", () => {
    expect(discoverFeedUrl("<html></html>", "https://example.com")).toBeNull();
  });
});
