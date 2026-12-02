import { describe, expect, it } from "vitest";

import {
  buildHref,
  feedFiltersToParams,
  pagination,
  parseFeedFilters,
  parseSearchFilters,
  parseToolFilters,
  toggleParam,
  toolFiltersToParams,
  totalPages,
} from "@/modules/content/filters";
import { parseQuery } from "@/modules/search/relevance";

describe("parseToolFilters", () => {
  it("读出查询参数里的筛选、排序和页码", () => {
    expect(parseToolFilters({ q: " 量化 ", category: "inference", platform: "macos", sort: "popular", page: "3" })).toEqual({
      q: "量化",
      category: "inference",
      platform: "macos",
      pricing: undefined,
      hardware: undefined,
      open: undefined,
      topic: undefined,
      sort: "popular",
      page: 3,
    });
  });

  it("没有参数时给出一套默认值", () => {
    expect(parseToolFilters({})).toEqual({
      q: "",
      category: undefined,
      platform: undefined,
      pricing: undefined,
      hardware: undefined,
      open: undefined,
      topic: undefined,
      sort: "recommended",
      page: 1,
    });
  });

  it("不合法的取值回落到默认值，不报错", () => {
    const filters = parseToolFilters({ category: "nope", sort: "random", page: "abc", topic: "../../etc", open: "yes" });
    expect(filters.category).toBeUndefined();
    expect(filters.sort).toBe("recommended");
    expect(filters.page).toBe(1);
    expect(filters.topic).toBeUndefined();
    expect(filters.open).toBeUndefined();
  });

  it("同一个参数出现多次时取第一个", () => {
    expect(parseToolFilters({ platform: ["linux", "macos"] }).platform).toBe("linux");
  });

  it("页码超出范围时回到第一页", () => {
    expect(parseToolFilters({ page: "0" }).page).toBe(1);
    expect(parseToolFilters({ page: "99999" }).page).toBe(1);
  });
});

describe("parseFeedFilters 与 parseSearchFilters", () => {
  it("动态流只认专题、来源、类型、排序和页码", () => {
    expect(parseFeedFilters({ topic: "local-rag", source: "12", type: "release", sort: "score", page: "2" })).toEqual({
      topic: "local-rag",
      source: 12,
      type: "release",
      sort: "score",
      page: 2,
    });
  });

  it("搜索页只有关键词和页码", () => {
    expect(parseSearchFilters({ q: " ollama ", page: "4" })).toEqual({ q: "ollama", page: 4 });
    expect(parseSearchFilters({ q: "x".repeat(500) }).q).toBe("");
  });
});

describe("地址生成", () => {
  it("默认值不进地址", () => {
    expect(toolFiltersToParams(parseToolFilters({}))).toEqual({
      q: undefined,
      category: undefined,
      platform: undefined,
      pricing: undefined,
      hardware: undefined,
      open: undefined,
      topic: undefined,
      sort: undefined,
      page: undefined,
    });
    expect(feedFiltersToParams(parseFeedFilters({ sort: "latest", page: "1" }))).toEqual({
      topic: undefined,
      source: undefined,
      type: undefined,
      sort: undefined,
      page: undefined,
    });
  });

  it("有筛选条件时保留，并做 URL 编码", () => {
    const href = buildHref("/directory", { q: "本地 模型", category: "inference", page: 2, platform: undefined });
    expect(href).toBe("/directory?q=%E6%9C%AC%E5%9C%B0+%E6%A8%A1%E5%9E%8B&category=inference&page=2");
    expect(buildHref("/directory", {})).toBe("/directory");
  });

  it("再点一次同一个筛选等于取消，换任何条件都回到第一页", () => {
    const current = { category: "inference", page: "3" };
    expect(toggleParam(current, "category", "inference")).toEqual({ category: undefined, page: undefined });
    expect(toggleParam(current, "platform", "macos")).toEqual({ category: "inference", platform: "macos", page: undefined });
  });
});

describe("分页", () => {
  it("只有一页时不显示分页", () => {
    expect(totalPages(0, 24)).toBe(1);
    expect(pagination(1, 1)).toEqual([]);
  });

  it("页数少时全部列出，多了用省略号", () => {
    expect(pagination(1, 4)).toEqual([1, 2, 3, 4]);
    expect(pagination(1, 10)).toEqual([1, 2, "gap", 10]);
    expect(pagination(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
    expect(pagination(10, 10)).toEqual([1, "gap", 9, 10]);
  });
});

describe("parseQuery", () => {
  it("把输入拆成词元并生成检索条件", () => {
    expect(parseQuery("Ollama 7b")).toEqual({ tokens: ["ollama", "7b"], tsquery: "ollama:* | 7b:*" });
    expect(parseQuery("量化")).toEqual({ tokens: ["量化"], tsquery: "量化:*" });
  });

  it("没有可用词元时返回 null", () => {
    expect(parseQuery("的 a")).toBeNull();
    expect(parseQuery("")).toBeNull();
  });
});
