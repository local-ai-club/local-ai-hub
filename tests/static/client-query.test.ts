import { describe, expect, it } from "vitest";

import { parseFeedFilters, parseSearchFilters, parseToolFilters } from "@/modules/content/filters";
import { toSearchField } from "@/modules/search/tokenize";
import {
  queryStaticFeed,
  queryStaticTools,
  scoreStaticRecord,
  searchStaticSite,
} from "@/modules/static/client-query";
import {
  renderCloudflareHeaders,
  renderStaticFeedXml,
  renderStaticRobotsTxt,
  renderStaticSitemapXml,
} from "@/modules/static/export-data";
import type { StaticFeedRecord, StaticToolRecord, StaticTopicRecord } from "@/modules/static/types";

const SAMPLE_TOOLS: StaticToolRecord[] = [
  {
    slug: "ollama",
    name: "Ollama",
    tagline: "开箱即用的本地大模型运行工具",
    category: "inference",
    platforms: ["macos", "linux", "windows", "docker"],
    license: "MIT",
    isOpenSource: true,
    pricing: "open",
    hardware: "cpu",
    stars: 120000,
    featured: true,
    verifiedAt: "2026-11-01T00:00:00.000Z",
    topicSlugs: ["inference-engines", "getting-started"],
    searchTitle: toSearchField("Ollama", "开箱即用的本地大模型运行工具"),
    searchBody: toSearchField("一键拉取 GGUF 模型并在本地运行"),
  },
  {
    slug: "lm-studio",
    name: "LM Studio",
    tagline: "桌面端本地模型管理与量化体验工具",
    category: "chat",
    platforms: ["macos", "windows", "linux"],
    license: "闭源免费",
    isOpenSource: false,
    pricing: "free",
    hardware: "gpu",
    stars: null,
    featured: false,
    verifiedAt: "2026-11-20T00:00:00.000Z",
    topicSlugs: ["getting-started", "quantization-formats"],
    searchTitle: toSearchField("LM Studio", "桌面端本地模型管理与量化体验工具"),
    searchBody: toSearchField("图形化下载模型支持 llama.cpp 和 MLX"),
  },
  {
    slug: "vllm",
    name: "vLLM",
    tagline: "高吞吐大模型推理引擎",
    category: "inference",
    platforms: ["linux", "docker"],
    license: "Apache-2.0",
    isOpenSource: true,
    pricing: "open",
    hardware: "high-end",
    stars: 55000,
    featured: true,
    verifiedAt: "2026-10-15T00:00:00.000Z",
    topicSlugs: ["inference-engines"],
    searchTitle: toSearchField("vLLM", "高吞吐大模型推理引擎"),
    searchBody: toSearchField("PagedAttention 连续批处理支持量化 FP8 与 AWQ"),
  },
];

const SAMPLE_TOPICS: StaticTopicRecord[] = [
  {
    slug: "quantization-formats",
    name: "量化与模型格式入门",
    kicker: "格式与量化",
    summary: "讲清 GGUF、GPTQ、AWQ、FP8、MLX 的差别",
    sortOrder: 3,
    updatedAt: "2026-11-10T00:00:00.000Z",
    searchTitle: toSearchField("量化与模型格式入门", "quantization-formats"),
    searchBody: toSearchField("讲清 GGUF、GPTQ、AWQ、FP8、MLX 的差别"),
  },
];

const SAMPLE_FEED: StaticFeedRecord[] = [
  {
    id: 1,
    sourceId: 10,
    url: "https://example.com/ollama-release",
    title: "Ollama v0.40.20",
    titleZh: "Ollama 发布 v0.40.20，改进量化推理性能",
    excerpt: "Improved GGUF quantization speed.",
    summaryZh: "提升 GGUF 量化推理速度并修复内存问题。",
    author: null,
    publishedAt: "2026-12-01T10:00:00.000Z",
    itemType: "release",
    score: 8,
    isFeatured: false,
    topicSlugs: ["inference-engines", "quantization-formats"],
    sourceName: "Ollama",
    sourceTrust: "official",
    searchTitle: toSearchField("Ollama v0.40.20", "Ollama 发布 v0.40.20，改进量化推理性能"),
    searchBody: toSearchField("Improved GGUF quantization speed.", "提升 GGUF 量化推理速度并修复内存问题。"),
  },
  {
    id: 2,
    sourceId: 11,
    url: "https://example.com/rag-paper",
    title: "Local RAG Benchmark",
    titleZh: null,
    excerpt: "Evaluation of local RAG pipelines on consumer hardware.",
    summaryZh: null,
    author: "Alice",
    publishedAt: "2026-12-02T10:00:00.000Z",
    itemType: "paper",
    score: 5,
    isFeatured: false,
    topicSlugs: ["local-rag"],
    sourceName: "arXiv",
    sourceTrust: "community",
    searchTitle: toSearchField("Local RAG Benchmark"),
    searchBody: toSearchField("Evaluation of local RAG pipelines on consumer hardware."),
  },
];

describe("client-query", () => {
  it("scoreStaticRecord 对标题命中记双倍分且支持前缀匹配", () => {
    const titleHit = scoreStaticRecord(SAMPLE_TOOLS[1]!, ["量化"]);
    const bodyHit = scoreStaticRecord(SAMPLE_TOOLS[2]!, ["量化"]);
    expect(titleHit).toBe(3);
    expect(bodyHit).toBe(1);
    expect(scoreStaticRecord(SAMPLE_TOOLS[0]!, ["oll"])).toBe(3);
  });

  it("queryStaticTools 支持多维条件筛选、搜索相关性排序与分页", () => {
    const byCategoryAndOpen = queryStaticTools(
      SAMPLE_TOOLS,
      parseToolFilters({ category: "inference", open: "true" }),
    );
    expect(byCategoryAndOpen.total).toBe(2);
    expect(byCategoryAndOpen.items.map((item) => item.slug)).toEqual(["ollama", "vllm"]);

    const bySearch = queryStaticTools(SAMPLE_TOOLS, parseToolFilters({ q: "量化" }));
    expect(bySearch.items.map((item) => item.slug)).toEqual(["lm-studio", "vllm"]);

    const newest = queryStaticTools(SAMPLE_TOOLS, parseToolFilters({ sort: "newest" }));
    expect(newest.items[0]?.slug).toBe("lm-studio");

    const paged = queryStaticTools(SAMPLE_TOOLS, parseToolFilters({ page: "2" }), 2);
    expect(paged.total).toBe(3);
    expect(paged.items).toHaveLength(1);
  });

  it("目录搜索单字母或虚词时忽略无效词元，继续保留分类筛选结果", () => {
    const singleChar = queryStaticTools(
      SAMPLE_TOOLS,
      parseToolFilters({ category: "inference", q: "a" }),
    );
    expect(singleChar.total).toBe(2);
    expect(singleChar.items.map((item) => item.slug)).toEqual(["ollama", "vllm"]);

    const stopWord = queryStaticTools(SAMPLE_TOOLS, parseToolFilters({ q: "的" }));
    expect(stopWord.total).toBe(3);
  });

  it("queryStaticFeed 支持专题/来源/类型筛选、按热度排序并将空日期排在末尾", () => {
    const withNullDate: StaticFeedRecord[] = [
      ...SAMPLE_FEED,
      {
        ...SAMPLE_FEED[0]!,
        id: 99,
        publishedAt: null,
      },
    ];
    const latest = queryStaticFeed(withNullDate, parseFeedFilters({ sort: "latest" }));
    expect(latest.items.map((item) => item.id)).toEqual([2, 1, 99]);

    const byScore = queryStaticFeed(SAMPLE_FEED, parseFeedFilters({ sort: "score" }));
    expect(byScore.items.map((item) => item.id)).toEqual([1, 2]);

    const byType = queryStaticFeed(SAMPLE_FEED, parseFeedFilters({ type: "paper" }));
    expect(byType.total).toBe(1);
    expect(byType.items[0]?.id).toBe(2);
  });

  it("searchStaticSite 按工具、专题、动态三分组返回结果", () => {
    const res = searchStaticSite(
      { tools: SAMPLE_TOOLS, topics: SAMPLE_TOPICS, feed: SAMPLE_FEED },
      parseSearchFilters({ q: "量化" }),
    );
    expect(res.tools.map((t) => t.slug)).toEqual(["lm-studio", "vllm"]);
    expect(res.topics.map((t) => t.slug)).toEqual(["quantization-formats"]);
    expect(res.items.map((i) => i.id)).toEqual([1]);
    expect(res.itemTotal).toBe(1);
  });
});

describe("static SEO & headers renderers", () => {
  it("生成合法的 feed.xml、sitemap.xml、robots.txt 与 Cloudflare _headers", () => {
    const rss = renderStaticFeedXml(
      [...SAMPLE_FEED, { ...SAMPLE_FEED[0]!, id: 3, url: "https://example.com/no-date", publishedAt: null }],
      "https://local-ai.guoxudong.io",
    );
    expect(rss).toContain("<rss version=\"2.0\"");
    expect(rss).toContain("Ollama 发布 v0.40.20");
    expect(rss).toContain("https://local-ai.guoxudong.io/feed.xml");
    expect(rss).not.toContain("<pubDate></pubDate>");

    const sitemap = renderStaticSitemapXml(
      {
        tools: [{ slug: "ollama", updatedAt: new Date("2026-11-01T00:00:00.000Z") }],
        topics: [{ slug: "quantization-formats", updatedAt: new Date("2026-11-10T00:00:00.000Z") }],
      },
      "https://local-ai.guoxudong.io",
    );
    expect(sitemap).toContain("https://local-ai.guoxudong.io/tools/ollama");
    expect(sitemap).toContain("https://local-ai.guoxudong.io/topics/quantization-formats");

    const robots = renderStaticRobotsTxt("https://local-ai.guoxudong.io");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap: https://local-ai.guoxudong.io/sitemap.xml");

    const previewRobots = renderStaticRobotsTxt("https://local-ai.guoxudong.io", true);
    expect(previewRobots).toContain("Disallow: /");
    expect(previewRobots).not.toContain("Sitemap:");

    const headers = renderCloudflareHeaders();
    expect(headers).toContain("X-Frame-Options: DENY");
    expect(headers).toContain("X-Content-Type-Options: nosniff");
    expect(headers).not.toContain("X-Robots-Tag:");

    const previewHeaders = renderCloudflareHeaders(true);
    expect(previewHeaders).toContain("X-Robots-Tag: noindex, nofollow");
  });
});
