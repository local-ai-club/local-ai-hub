import { describe, expect, it } from "vitest";

import { scoreEntry } from "@/modules/ingest/score";
import type { SourceRow } from "@/modules/ingest/types";

const makeSource = (overrides: Partial<SourceRow> = {}): SourceRow => ({
  id: 1,
  name: "测试来源",
  type: "rss",
  url: "https://example.com/rss",
  query: null,
  homeUrl: null,
  trust: "editorial",
  autoApprove: false,
  enabled: true,
  topicHints: [],
  minScore: null,
  note: null,
  lastFetchedAt: null,
  lastStatus: null,
  lastError: null,
  lastItemCount: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe("scoreEntry", () => {
  it("命中相关词的内容被判为相关，并归到对应专题", () => {
    const result = scoreEntry(
      { title: "A practical guide to GGUF quantization", excerpt: "How to pick a Q4_K_M file." },
      makeSource(),
    );
    expect(result.relevant).toBe(true);
    expect(result.topics).toContain("quantization-formats");
    expect(result.matchedTerms).toContain("gguf");
  });

  it("一个相关词都没命中的内容判为不相关", () => {
    const result = scoreEntry({ title: "Our Q3 earnings call", excerpt: "Revenue grew again." }, makeSource());
    expect(result.relevant).toBe(false);
    expect(result.score).toBe(0);
  });

  it("以 ~ 开头的词要求整词匹配，不会被别的单词包含", () => {
    expect(scoreEntry({ title: "Improving storage and drag-and-drop", excerpt: "" }, makeSource()).relevant).toBe(
      false,
    );
    expect(scoreEntry({ title: "An exploratory look at our roadmap", excerpt: "" }, makeSource()).relevant).toBe(
      false,
    );
    expect(scoreEntry({ title: "Retrieval with a RAG pipeline", excerpt: "" }, makeSource()).topics).toContain(
      "local-rag",
    );
  });

  it("官方版本发布的标题只有版本号时仍然相关", () => {
    const source = makeSource({ type: "github_releases", trust: "official" });
    const result = scoreEntry({ title: "ollama v0.12.3", excerpt: "Bug fixes." }, source);
    expect(result.relevant).toBe(true);
    expect(result.autoApprovable).toBe(true);
    const editorial = makeSource({ type: "rss", trust: "editorial" });
    expect(scoreEntry({ title: "v0.12.3", excerpt: "Bug fixes." }, editorial).relevant).toBe(false);
  });

  it("关键词没认出具体专题时，退回到来源的预设", () => {
    const source = makeSource({ type: "hn_query", trust: "community", topicHints: ["local-rag"] });
    const result = scoreEntry({ title: "Show HN: Run Llama on your own machine", excerpt: "" }, source);
    expect(result.relevant).toBe(true);
    expect(result.topics).toEqual(["local-rag"]);
  });

  it("来源预设本身不能让内容变得相关", () => {
    const source = makeSource({ type: "rss", trust: "official", autoApprove: true, topicHints: ["local-rag"] });
    const result = scoreEntry({ title: "Depth Pro 2: metric monocular depth", excerpt: "" }, source);
    expect(result.relevant).toBe(false);
    expect(result.autoApprovable).toBe(false);
  });

  it("版本发布的专题只认来源预设，不受发布说明里的词影响", () => {
    const source = makeSource({
      type: "github_releases",
      trust: "official",
      topicHints: ["local-speech"],
    });
    const result = scoreEntry({ title: "v1.9.6", excerpt: "ggml, CUDA and FP8 kernels." }, source);
    expect(result.relevant).toBe(true);
    expect(result.topics).toEqual(["local-speech"]);
    expect(result.matchedTerms).toContain("ggml");
  });

  it("LoRA 和 diffusion 这类跨领域的词不单独决定专题", () => {
    expect(scoreEntry({ title: "BQ-LoRA: low-rank adapters", excerpt: "" }, makeSource()).topics).toEqual([]);
    expect(scoreEntry({ title: "Quantizing Diffusion LLMs", excerpt: "" }, makeSource()).topics).toEqual([
      "quantization-formats",
    ]);
  });

  it("入门向的内容归到入门专题", () => {
    expect(scoreEntry({ title: "A beginner's guide to local AI", excerpt: "" }, makeSource()).topics).toContain(
      "getting-started",
    );
  });

  it("社区热度只抬高排序分，不改变相关性", () => {
    const source = makeSource({ type: "hn_query", trust: "community" });
    const entry = { title: "Running Llama 4 on a MacBook", excerpt: "" };
    const quiet = scoreEntry(entry, source);
    const popular = scoreEntry({ ...entry, extraPoints: 200 }, source);
    expect(popular.relevant).toBe(quiet.relevant);
    expect(popular.score - quiet.score).toBe(3);
  });
});
