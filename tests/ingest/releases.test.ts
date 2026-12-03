import { describe, expect, it } from "vitest";

import { isStableRelease } from "@/modules/ingest/adapters/rss";

describe("isStableRelease", () => {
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
});
