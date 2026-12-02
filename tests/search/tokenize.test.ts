import { describe, expect, it } from "vitest";

import { buildTsquery, toSearchField, tokenize } from "@/modules/search/tokenize";

describe("tokenize", () => {
  it("中文按相邻两字切开，英文和数字按整词并转小写", () => {
    expect(tokenize("在本地运行 llama.cpp 的 GGUF 模型")).toEqual([
      "在本",
      "本地",
      "地运",
      "运行",
      "llama",
      "cpp",
      "gguf",
      "模型",
    ]);
  });

  it("单独成词的虚词和单个字母被丢弃", () => {
    expect(tokenize("的 了 x a 5")).toEqual([]);
  });

  it("全角字符按半角处理", () => {
    expect(tokenize("ＯＬＬＡＭＡ ＡＩ")).toEqual(["ollama", "ai"]);
  });
});

describe("toSearchField", () => {
  it("去重并用空格连接，跳过空值", () => {
    expect(toSearchField("本地 模型", null, "模型 local", undefined)).toBe("本地 模型 local");
  });
});

describe("buildTsquery", () => {
  it("各词元之间是或关系，并允许前缀匹配", () => {
    expect(buildTsquery("Ollama 7b")).toBe("ollama:* | 7b:*");
    expect(buildTsquery("量化")).toBe("量化:*");
  });

  it("没有可用词元时返回 null", () => {
    expect(buildTsquery("的 a")).toBeNull();
    expect(buildTsquery("")).toBeNull();
  });

  it("词元数量有上限", () => {
    const query = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
    expect(buildTsquery(query)?.split(" | ")).toHaveLength(12);
  });
});
