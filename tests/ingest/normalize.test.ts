import { describe, expect, it } from "vitest";

import { canonicalizeUrl, titleKeyFor } from "@/modules/ingest/normalize";

describe("canonicalizeUrl", () => {
  it("把同一个页面的 http、https、v1、v2、pdf 写法归到同一个 arXiv 摘要页", () => {
    const expected = "https://arxiv.org/abs/2401.12345";
    expect(canonicalizeUrl("http://arxiv.org/abs/2401.12345v1")).toBe(expected);
    expect(canonicalizeUrl("https://arxiv.org/abs/2401.12345v2")).toBe(expected);
    expect(canonicalizeUrl("https://arxiv.org/pdf/2401.12345v3")).toBe(expected);
  });
});

describe("titleKeyFor", () => {
  it("太短的标题没有指纹，避免不同内容因为标题短而被误判重复", () => {
    expect(titleKeyFor("v0.12.3")).toBeNull();
  });
});
