import { z } from "zod";

import { SOURCE_TRUST_LEVELS, SOURCE_TYPES, TOPIC_SLUGS } from "./contracts";
import { httpUrlField, toolInputSchema } from "./schemas";

/**
 * content/seed 目录下种子文件的校验规则。
 * 条目本身沿用后台表单那一份规则，另外要求写明核实日期。
 */

const githubRepo = httpUrlField.refine(
  (value) => /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(value),
  "仓库地址应形如 https://github.com/owner/repo",
);

export const seedToolSchema = toolInputSchema.extend({
  repoUrl: githubRepo.optional(),
  verifiedAt: z.iso.date(),
  /** 核实时参考过的地址，只在后台可见，不展示给访客。 */
  evidence: z.array(httpUrlField).default([]),
});
export type SeedTool = z.infer<typeof seedToolSchema>;

export const seedToolsFileSchema = z.object({
  tools: z.array(seedToolSchema),
});

/** 抓取来源。检索类来源填 query，其余填 url。 */
export const seedSourceSchema = z.object({
  name: z.string().trim().min(1).max(60),
  type: z.enum(SOURCE_TYPES),
  url: httpUrlField.optional(),
  query: z.string().trim().max(200).optional(),
  homeUrl: httpUrlField.optional(),
  trust: z.enum(SOURCE_TRUST_LEVELS),
  autoApprove: z.boolean().default(false),
  /** 预设的专题。 */
  topicHints: z.array(z.enum(TOPIC_SLUGS)).default([]),
  /** 来源级的最低分数，留空用全局默认。 */
  minScore: z.number().int().min(0).max(20).optional(),
  note: z.string().trim().max(200).optional(),
});
export type SeedSource = z.infer<typeof seedSourceSchema>;

export const seedSourcesFileSchema = z.object({
  sources: z.array(seedSourceSchema),
});
