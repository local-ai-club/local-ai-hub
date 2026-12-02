import { describe, expect, it } from "vitest";

import { isStableRelease } from "@/modules/ingest/adapters/rss";

describe("isStableRelease", () => {
  it("带主次版本号的正式发布算数", () => {
    for (const title of ["v0.40.18", "v0.12.3", "koboldcpp-1.125.1", "router-v0.1.0", "Release 1.2"]) {
      expect(isStableRelease(title), title).toBe(true);
    }
  });

  it("候选版本、每夜构建、开发构建和合并提交都不算发布", () => {
    for (const title of [
      "v0.40.18-rc0: inkling2: faster Metal decode",
      "0.34.1rc0: [Perf] Add skinny GEMM plans",
      "v1.0.0-beta.2",
      "v3.1.0-alpha",
      "v2.0.0-nightly",
      "b5907",
      "dev-master: fix(openresponses): honour tool_choice",
    ]) {
      expect(isStableRelease(title), title).toBe(false);
    }
  });

  it("只检查版本号那一段，更新说明里的 device、preview 不会被当成预发布标记", () => {
    expect(isStableRelease("v0.40.12: add device preview and dev tools")).toBe(true);
  });
});
