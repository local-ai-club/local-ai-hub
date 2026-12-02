import type { FeedItemType } from "@/modules/content/contracts";
import type { sources } from "@/db/schema";

/** 适配器从来源里抽出的一条内容，还没做归一化、去重和打分。 */
export interface RawEntry {
  /** 来源内部的稳定标识：RSS 的 guid、Atom 的 id、HN 的 objectID。 */
  externalId: string;
  title: string;
  url: string;
  publishedAt: Date | null;
  /** 来源给的正文或摘要，可能是 HTML，也可能是纯文本。 */
  content: string;
  author: string | null;
  itemType: FeedItemType;
  /** 只在后台预览时有用的附加信息，例如 HN 的得分和评论数。 */
  extra?: Record<string, unknown>;
}

export type SourceRow = typeof sources.$inferSelect;

export interface IngestError {
  source: string;
  message: string;
}

export interface IngestSummary {
  runId: number;
  startedAt: Date;
  finishedAt: Date;
  sourceCount: number;
  sourcesOk: number;
  fetched: number;
  inserted: number;
  duplicates: number;
  pending: number;
  autoApproved: number;
  rejected: number;
  starsRefreshed: number;
  errors: IngestError[];
}
