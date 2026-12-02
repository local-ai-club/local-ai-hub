import { fetchFeed } from "./feed";
import type { RawEntry, SourceRow } from "../types";
import type { AdapterContext } from "./rss";

const DAY_MS = 86_400_000;
const MAX_RESULTS = 30;

/** arXiv 的检索接口返回的就是一份 Atom 订阅，所以复用订阅解析。 */
export async function arxivAdapter(source: SourceRow, context: AdapterContext): Promise<RawEntry[]> {
  if (!source.query) throw new Error("来源缺少检索词");
  const params = new URLSearchParams({
    search_query: source.query,
    sortBy: "submittedDate",
    sortOrder: "descending",
    max_results: String(MAX_RESULTS),
  });
  const feed = await fetchFeed(`https://export.arxiv.org/api/query?${params.toString()}`, {
    // arXiv 建议调用方放慢节奏，偶发响应慢。
    timeoutMs: 30_000,
  });
  const cutoff = context.now.getTime() - context.lookbackDays * DAY_MS;

  return feed.entries
    .filter((entry) => entry.title && /^https?:\/\//i.test(entry.url))
    .filter((entry) => !entry.publishedAt || entry.publishedAt.getTime() >= cutoff)
    .map((entry) => ({
      externalId: entry.externalId || entry.url,
      // arXiv 的标题和摘要里有换行与多余空格，压成一行。
      title: entry.title.replace(/\s+/g, " ").trim(),
      url: entry.url,
      publishedAt: entry.publishedAt,
      content: entry.content,
      author: entry.author,
      itemType: "paper",
    }) satisfies RawEntry)
    .slice(0, MAX_RESULTS);
}
