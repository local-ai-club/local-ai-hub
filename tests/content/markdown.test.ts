import { describe, expect, it } from "vitest";

import { resolveRefs } from "@/modules/content/markdown";

describe("站内引用", () => {
  it("库里找不到的引用只保留文本，不生成链接", () => {
    const resolved = resolveRefs("[[tool:not-a-tool]]", { tool: () => null, topic: () => null });
    expect(resolved).toBe("not a tool");
  });
});
