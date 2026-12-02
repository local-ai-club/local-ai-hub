/**
 * 专题正文是 Markdown，另外支持一种站内引用写法：
 *   [[tool:ollama]]    → 指向目录条目的链接，显示条目名称
 *   [[topic:local-rag]] → 指向另一篇专题的链接，显示专题标题
 * 引用了没有收录的条目时不生成链接，只显示名称，见 unlisted-names.ts。
 * 写文章时不用记住名称，改名后链接文字自动跟着变。
 */

import { UNLISTED_TOOL_NAMES } from "./unlisted-names";

const REF_PATTERN = /\[\[(tool|topic):([a-z0-9]+(?:-[a-z0-9]+)*)\]\]/g;

/** 引用了一个没有收录的条目时显示的名称。 */
export function unlistedName(slug: string): string {
  return UNLISTED_TOOL_NAMES[slug] ?? slug.replaceAll("-", " ");
}

const HEADING_PATTERN = /^(#{2,3})\s+(.+?)\s*$/gm;

export interface TopicRefs {
  tools: Set<string>;
  topics: Set<string>;
}

export function extractRefs(body: string): TopicRefs {
  const refs: TopicRefs = { tools: new Set(), topics: new Set() };
  for (const match of body.matchAll(REF_PATTERN)) {
    (match[1] === "tool" ? refs.tools : refs.topics).add(match[2] as string);
  }
  return refs;
}

/** 名称里如果有方括号或竖线，会破坏 Markdown 链接语法，转义掉。 */
const escapeLinkText = (text: string) => text.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");

/**
 * 把引用替换成普通的 Markdown 链接。
 * 数据库里找不到的引用只保留 slug 文本，不生成会指向空页面的链接。
 */
export function resolveRefs(
  body: string,
  names: { tool: (slug: string) => string | null; topic: (slug: string) => string | null },
): string {
  return body.replace(REF_PATTERN, (_match, kind: string, slug: string) => {
    const name = kind === "tool" ? names.tool(slug) : names.topic(slug);
    if (!name) return escapeLinkText(unlistedName(slug));
    const path = kind === "tool" ? "tools" : "topics";
    return `[${escapeLinkText(name)}](/${path}/${slug})`;
  });
}

export interface TopicHeading {
  level: 2 | 3;
  text: string;
  id: string;
}

/** 取出二、三级标题，作为正文上方的小目录。id 按出现顺序编号，中文标题也能有稳定的锚点。 */
export function extractHeadings(body: string): TopicHeading[] {
  const headings: TopicHeading[] = [];
  for (const match of body.matchAll(HEADING_PATTERN)) {
    const text = (match[2] as string)
      // 链接只留文字，去掉标记符号。
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .trim();
    if (!text) continue;
    headings.push({ level: match[1] === "###" ? 3 : 2, text, id: `h-${headings.length + 1}` });
  }
  return headings;
}

/** 给二、三级标题补上 id，和 extractHeadings 生成的锚点一一对应。 */
export function withHeadingIds(body: string): string {
  let index = 0;
  return body.replace(HEADING_PATTERN, (_match, marks: string, text: string) => {
    index += 1;
    return `${marks} {#h-${index}} ${text}`;
  });
}

/** 正文纯文本，用于搜索结果摘要和 meta description。 */
export function markdownToPlainText(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(REF_PATTERN, "$2")
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    // 表格的分隔行和分割线本身没有文字。
    .replace(/^\s*[-|:\s]+\s*$/gm, "")
    .replace(/\|/g, " ")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
