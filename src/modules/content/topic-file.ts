import { z } from "zod";

/** 专题 Markdown 文件头部用最简单的 key: value 写法，不引入 YAML 依赖。 */

const topicMetaSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1).max(40),
  kicker: z.string().min(1).max(12),
  summary: z.string().min(20, "摘要太短，列表页和搜索结果会显得单薄").max(160),
  updatedAt: z.iso.date(),
});

export type TopicMeta = z.infer<typeof topicMetaSchema>;

/** 每篇专题必须有的二级标题，顺序即阅读顺序。 */
export const TOPIC_SECTIONS = [
  "这篇解决什么问题",
  "先弄清几个概念",
  "方案对比",
  "怎么选",
  "常见误区",
  "延伸阅读",
] as const;

export interface TopicFile {
  meta: TopicMeta;
  body: string;
  /** 正文里缺少的必备小节，供导入脚本提示。 */
  missingSections: string[];
}

function parseFrontMatter(block: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line.trim());
    if (!match) continue;
    const [, key, raw] = match;
    const value = raw.trim();
    result[key] = value.startsWith('"') && value.endsWith('"') && value.length >= 2 ? value.slice(1, -1) : value;
  }
  return result;
}

export function parseTopicFile(source: string): TopicFile {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match || !match[1] || !match[2]) {
    throw new Error("专题文件缺少 front matter（文件开头由两行 --- 包住的元数据）");
  }
  const parsed = topicMetaSchema.safeParse(parseFrontMatter(match[1]));
  if (!parsed.success) {
    throw new Error(`专题元数据不合法：${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("；")}`);
  }
  const body = match[2].trim();
  if (body.length < 500) throw new Error(`专题 ${parsed.data.slug} 的正文太短（${body.length} 字）`);

  const headings = new Set([...body.matchAll(/^## (.+)$/gm)].map((m) => (m[1] as string).trim()));
  const missingSections = TOPIC_SECTIONS.filter((section) => !headings.has(section));

  return { meta: parsed.data, body, missingSections };
}
