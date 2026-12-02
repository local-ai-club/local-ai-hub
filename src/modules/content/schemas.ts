import { z } from "zod";

import { HARDWARE_TIERS, PLATFORMS, PRICING_MODELS, TOOL_CATEGORY_IDS, TOPIC_SLUGS } from "./contracts";

/**
 * 目录条目和专题的输入规则。种子文件、后台表单、导入脚本都按这一份校验，
 * 三条入口写进数据库的内容遵守同样的约束。
 */

export const slugField = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "只允许小写字母、数字和连字符");

export const httpUrlField = z.url({ error: "请填写完整的 http 或 https 地址" });

export const toolInputSchema = z.object({
  slug: slugField,
  name: z.string().trim().min(1, "请填写名称").max(60),
  tagline: z.string().trim().min(6, "定位语太短").max(40, "定位语请压到 40 字以内"),
  summary: z.string().trim().min(40, "简介至少 40 字").max(220, "简介请压到 220 字以内"),
  bestFor: z.string().trim().min(4, "请填写适合谁").max(60),
  highlights: z.array(z.string().trim().min(4).max(50)).length(3, "亮点恰好写三条，每行一条"),
  category: z.enum(TOOL_CATEGORY_IDS),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "至少选一个平台"),
  license: z.string().trim().min(1, "请填写许可证").max(40),
  isOpenSource: z.boolean(),
  pricing: z.enum(PRICING_MODELS),
  hardware: z.enum(HARDWARE_TIERS),
  hardwareNote: z.string().trim().max(120).optional(),
  websiteUrl: httpUrlField,
  repoUrl: httpUrlField.optional(),
  docsUrl: httpUrlField.optional(),
  topicSlugs: z.array(z.enum(TOPIC_SLUGS)).default([]),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
});
export type ToolInput = z.infer<typeof toolInputSchema>;

export const topicInputSchema = z.object({
  slug: slugField,
  name: z.string().trim().min(1, "请填写标题").max(40),
  kicker: z.string().trim().min(1, "请填写分类标签").max(12),
  summary: z.string().trim().min(20, "摘要太短").max(160),
  body: z.string().trim().min(500, "正文太短"),
  published: z.boolean().default(true),
});
export type TopicInput = z.infer<typeof topicInputSchema>;
