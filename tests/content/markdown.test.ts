import { describe, expect, it } from "vitest";

import { extractHeadings, extractRefs, resolveRefs } from "@/modules/content/markdown";

const BODY = `## 这篇解决什么问题

先看 [[tool:ollama]]，再读 [[topic:quantization-formats]]。还有一个没收录的 [[tool:not-a-tool]]。

### 方案对比

| 引擎 | 格式 |
| --- | --- |
| [[tool:llama-cpp]] | GGUF |

## 怎么选
`;

describe("站内引用", () => {
  it("收集正文里引用的条目和专题", () => {
    const refs = extractRefs(BODY);
    expect([...refs.tools].sort()).toEqual(["llama-cpp", "not-a-tool", "ollama"]);
    expect([...refs.topics]).toEqual(["quantization-formats"]);
  });

  it("把引用换成带名称的站内链接", () => {
    const names = {
      tool: (slug: string) => ({ ollama: "Ollama", "llama-cpp": "llama.cpp" } as Record<string, string>)[slug] ?? null,
      topic: () => "量化与模型格式入门",
    };
    const resolved = resolveRefs(BODY, names);
    expect(resolved).toContain("[Ollama](/tools/ollama)");
    expect(resolved).toContain("[量化与模型格式入门](/topics/quantization-formats)");
    expect(resolved).not.toContain("[[");
  });

  it("库里找不到的引用只保留文本，不生成链接", () => {
    const resolved = resolveRefs("[[tool:not-a-tool]]", { tool: () => null, topic: () => null });
    expect(resolved).toBe("not a tool");
  });

  it("名称里的方括号会被转义", () => {
    const resolved = resolveRefs("[[tool:x]]", { tool: () => "[Beta] 工具", topic: () => null });
    expect(resolved).toBe("[\\[Beta\\] 工具](/tools/x)");
  });
});

describe("小目录", () => {
  it("按顺序取出二、三级标题并生成稳定锚点", () => {
    expect(extractHeadings(BODY)).toEqual([
      { level: 2, text: "这篇解决什么问题", id: "h-1" },
      { level: 3, text: "方案对比", id: "h-2" },
      { level: 2, text: "怎么选", id: "h-3" },
    ]);
  });

  it("链接形式的标题只保留文字", () => {
    expect(extractHeadings("## 关于 [Ollama](/tools/ollama) 的取舍")[0]?.text).toBe("关于 Ollama 的取舍");
  });
});
