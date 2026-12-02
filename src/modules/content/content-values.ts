import { TOOL_CATEGORY_BY_ID } from "./contracts";
import { toSearchField } from "@/modules/search/tokenize";

import type { ToolInput, TopicInput } from "./schemas";

/**
 * 把一份合法的输入变成可以写进数据表的字段。种子导入和后台编辑共用，
 * 保证两条路径写出来的检索文本、仓库名这些派生字段完全一致。
 */

/** 从仓库地址里取出 owner/name，抓取星标数时要用。 */
export function repoFullNameOf(repoUrl: string | null | undefined): string | null {
  const match = repoUrl ? /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/?$/.exec(repoUrl) : null;
  return match?.[1] && match?.[2] ? `${match[1]}/${match[2]}` : null;
}

export function toolContentValues(input: ToolInput & { verifiedAt?: Date | null }) {
  const category = TOOL_CATEGORY_BY_ID[input.category];
  return {
    slug: input.slug,
    name: input.name,
    tagline: input.tagline,
    summary: input.summary,
    bestFor: input.bestFor,
    highlights: input.highlights,
    category: input.category,
    platforms: input.platforms,
    license: input.license,
    isOpenSource: input.isOpenSource,
    pricing: input.pricing,
    hardware: input.hardware,
    hardwareNote: input.hardwareNote ?? null,
    websiteUrl: input.websiteUrl,
    repoUrl: input.repoUrl ?? null,
    repoFullName: repoFullNameOf(input.repoUrl),
    docsUrl: input.docsUrl ?? null,
    topicSlugs: input.topicSlugs,
    featured: input.featured,
    published: input.published,
    verifiedAt: input.verifiedAt ?? null,
    searchTitle: toSearchField(input.name, input.tagline),
    searchBody: toSearchField(input.summary, input.bestFor, input.license, category.label, category.en),
  };
}

export function topicContentValues(
  input: Omit<TopicInput, "published"> & { published?: boolean; sortOrder?: number; updatedAt?: Date },
) {
  return {
    slug: input.slug,
    name: input.name,
    kicker: input.kicker,
    summary: input.summary,
    body: input.body,
    sortOrder: input.sortOrder ?? 0,
    published: input.published ?? true,
    updatedAt: input.updatedAt ?? new Date(),
    searchTitle: toSearchField(input.name, input.slug),
    searchBody: toSearchField(input.summary),
  };
}

/** 动态条目的检索文本：标题部分是原标题加中文标题，正文部分是原文摘要加中文导读。 */
export function feedItemSearchValues(item: {
  title: string;
  titleZh?: string | null;
  excerpt: string;
  summaryZh?: string | null;
}) {
  return {
    searchTitle: toSearchField(item.title, item.titleZh),
    searchBody: toSearchField(item.excerpt, item.summaryZh),
  };
}
