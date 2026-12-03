import { UNLISTED_TOOL_NAMES } from "./unlisted-names";

const REF_PATTERN = /\[\[(tool|topic):([a-z0-9]+(?:-[a-z0-9]+)*)\]\]/g;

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

const escapeLinkText = (text: string) => text.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");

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

export function extractHeadings(body: string): TopicHeading[] {
  const headings: TopicHeading[] = [];
  for (const match of body.matchAll(HEADING_PATTERN)) {
    const text = (match[2] as string)
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .trim();
    if (!text) continue;
    headings.push({ level: match[1] === "###" ? 3 : 2, text, id: `h-${headings.length + 1}` });
  }
  return headings;
}
