import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";

import { MarkdownCell, MarkdownTable } from "@/components/ui/markdown-table";
import { remarkTableLabels } from "@/components/ui/remark-table-labels";

/** 和正文渲染相同的插件与表格组件，渲染结果才和线上一致。 */
const components: Components = { table: MarkdownTable, td: MarkdownCell };
const render = (markdown: string) =>
  renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkTableLabels], components }, markdown),
  );

/** 把渲染结果里所有 (标签名, 属性串) 的单元格取出来，方便逐格断言。 */
function cells(html: string) {
  return [...html.matchAll(/<(td|th)([^>]*)>([\s\S]*?)<\/\1>/g)].map((match) => {
    const attrs = match[2] ?? "";
    const label = /data-label="([^"]*)"/.exec(attrs)?.[1];
    return { tag: match[1], label: label?.replaceAll("&amp;", "&"), text: (match[3] ?? "").replace(/<[^>]*>/g, "") };
  });
}

describe("remarkTableLabels 与表格组件", () => {
  it("三列以上的表：标上 table-compare，正文每格带上所在列的列名，并经过组件渲染后保留", () => {
    const html = render(`
| 工具 | 定位 | 许可证 |
|---|---|---|
| AnythingLLM | 文档问答 | MIT |
| Khoj | 第二大脑 | AGPL-3.0 |
`);

    // 插件写在表格上的类名要穿过 MarkdownTable，容器本身带着滚动用的类名
    expect(html).toContain('<div class="table-wrap overflow-x-auto"><table class="table-compare">');
    const rows = cells(html);
    // 第一行是表头：三个 th，不带列名
    expect(rows.slice(0, 3).map((cell) => cell.tag)).toEqual(["th", "th", "th"]);
    expect(rows.slice(0, 3).every((cell) => cell.label === undefined)).toBe(true);
    expect(rows.slice(3).map((cell) => cell.label)).toEqual(["工具", "定位", "许可证", "工具", "定位", "许可证"]);
    expect(rows.slice(3).map((cell) => cell.text)).toEqual(["AnythingLLM", "文档问答", "MIT", "Khoj", "第二大脑", "AGPL-3.0"]);
    // 单元格内容包在一层元素里
    expect(html).toContain('<td data-label="定位"><span>文档问答</span></td>');
  });

  it("列名取表头里的纯文字：加粗、行内代码、链接都只留文字", () => {
    const html = render(`
| 名称 | **算力**门槛 | \`版本\` | [说明](https://example.com) |
|---|---|---|---|
| A | 需要 GPU | 1.0 | 见链接 |
`);

    expect(cells(html).slice(4).map((cell) => cell.label)).toEqual(["名称", "算力门槛", "版本", "说明"]);
  });

  it("两列的表不拆：不加类名，也不写列名", () => {
    const html = render(`
| 字段 | 取值 |
|---|---|
| 许可证 | MIT |
`);

    expect(html).toContain('<table>');
    expect(html).not.toContain("table-compare");
    expect(html).not.toContain("data-label");
  });

  it("某一行缺单元格时不报错，缺的那格没有列名", () => {
    const html = render(`
| A | B | C |
|---|---|---|
| 1 | 2 |
`);

    expect(cells(html).slice(3).map((cell) => cell.label)).toEqual(["A", "B", undefined]);
  });

  it("只有表头的表照常工作", () => {
    const html = render("| 只有 | 表头 |\n|---|---|");

    expect(html).toContain("<table>");
    expect(html).not.toContain("data-label");
  });
});
