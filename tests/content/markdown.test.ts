import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TopicMarkdown } from "@/components/ui/markdown";
import { resolveRefs } from "@/modules/content/markdown";

describe("站内引用与专题 Markdown 渲染", () => {
  it("库里找不到的引用只保留文本，不生成链接", () => {
    const resolved = resolveRefs("[[tool:not-a-tool]]", { tool: () => null, topic: () => null });
    expect(resolved).toBe("not a tool");
  });

  it("按列数区分常规对比表与 6 列以上宽表，且链接不透传 node 属性", () => {
    const markdown = [
      "## 方案对比",
      "",
      "### 常规三列表",
      "",
      "| 维度 | LM Studio | Ollama |",
      "| --- | --- | --- |",
      "| 上手方式 | 图形界面 | 命令行 |",
      "",
      "### 七列宽表",
      "",
      "| 方案 | 定位 | 硬件 | 格式 | 负载 | 门槛 | 许可证 |",
      "| --- | --- | --- | --- | --- | --- | --- |",
      "| [llama.cpp](https://github.com/ggml-org/llama.cpp) | 推理库 | 全平台 | GGUF | 单机 | 需编译 | MIT |",
    ].join("\n");

    const html = renderToStaticMarkup(createElement(TopicMarkdown, { markdown }));

    expect(html).toContain('<h2 id="h-1">方案对比</h2>');
    expect(html).toContain('<h3 id="h-2">常规三列表</h3>');
    expect(html).toContain('<table class="table-compare">');
    expect(html).toContain('<table class="table-compare table-wide">');
    expect(html).not.toContain('node="[object Object]"');
  });
});
