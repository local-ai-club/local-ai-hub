import { describe, expect, it } from "vitest";

import { canonicalizeUrl, htmlToText, normalizeTitle, titleKeyFor, truncate } from "@/modules/ingest/normalize";

describe("canonicalizeUrl", () => {
  it("去掉追踪参数和锚点，统一主机大小写、末尾斜杠，并按参数名排序", () => {
    expect(canonicalizeUrl("HTTPS://Example.com/a/?utm_source=rss&B=2&A=1#top")).toBe(
      "https://example.com/a?A=1&B=2",
    );
  });

  it("保留有业务含义的查询参数", () => {
    expect(canonicalizeUrl("https://example.com/search?q=llm&utm_term=a&ref=newsletter")).toBe(
      "https://example.com/search?q=llm",
    );
  });

  it("把同一个页面的 http、https、v1、v2、pdf 写法归到同一个 arXiv 摘要页", () => {
    const expected = "https://arxiv.org/abs/2401.12345";
    expect(canonicalizeUrl("http://arxiv.org/abs/2401.12345v1")).toBe(expected);
    expect(canonicalizeUrl("https://arxiv.org/abs/2401.12345v2")).toBe(expected);
    expect(canonicalizeUrl("https://arxiv.org/pdf/2401.12345v3")).toBe(expected);
  });

  it("把 YouTube 的各种写法归到同一个观看页", () => {
    const expected = "https://www.youtube.com/watch?v=abc123";
    expect(canonicalizeUrl("https://youtu.be/abc123?t=30s")).toBe(expected);
    expect(canonicalizeUrl("https://m.youtube.com/watch?v=abc123&si=xyz&t=10s")).toBe(expected);
  });

  it("去掉 GitHub 仓库地址的末尾斜杠", () => {
    expect(canonicalizeUrl("https://github.com/ollama/ollama/")).toBe("https://github.com/ollama/ollama");
  });

  it("无法解析或不认识的协议原样返回", () => {
    expect(canonicalizeUrl("  not a url  ")).toBe("not a url");
    expect(canonicalizeUrl("ftp://example.com/file")).toBe("ftp://example.com/file");
  });
});

describe("normalizeTitle 与 titleKeyFor", () => {
  it("忽略大小写、标点和空白", () => {
    expect(normalizeTitle("Ollama  v0.12:  What’s New?")).toBe(normalizeTitle("ollama v0 12 what s new"));
    expect(titleKeyFor("Running Llama 4 locally!")).toBe(titleKeyFor("running llama 4 locally"));
  });

  it("太短的标题没有指纹，避免不同内容因为标题短而被误判重复", () => {
    expect(titleKeyFor("v0.12.3")).toBeNull();
  });
});

describe("htmlToText", () => {
  it("去掉标签、解码实体、丢弃脚本和样式、合并空白", () => {
    expect(
      htmlToText("<p>First &amp; foremost &lt;b&gt;</p><script>track()</script><style>p{}</style><p>Second<br>line</p>"),
    ).toBe("First & foremost <b> Second line");
  });

  it("纯文本原样通过，只合并空白", () => {
    expect(htmlToText("  plain   text\n")).toBe("plain text");
  });

  it("空内容返回空字符串", () => {
    expect(htmlToText("")).toBe("");
  });
});

describe("truncate", () => {
  it("短文本不变", () => {
    expect(truncate("short", 10)).toBe("short");
  });

  it("长文本优先停在句子边界并加省略号", () => {
    const text = `${"甲".repeat(60)}。${"乙".repeat(60)}。`;
    const result = truncate(text, 100);
    expect(result.endsWith("。…")).toBe(true);
    expect(result.length).toBeLessThan(text.length);
  });

  it("找不到句子边界时直接截断", () => {
    const result = truncate("x".repeat(300), 100);
    expect(result).toBe(`${"x".repeat(100)}…`);
  });
});
