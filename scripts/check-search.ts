import "./load-env";

import { closeDatabase, getDatabase } from "../src/db";
import { parseQuery } from "../src/modules/search/relevance";
import {
  countSearchFeedItems,
  listToolsPage,
  searchFeedItems,
  searchTools,
  searchTopics,
} from "../src/modules/search/search-queries";

/**
 * 对着真实数据库把检索跑一遍。
 *
 *   npm run check:search
 *
 * 检索的 SQL 只有连上数据库才知道对不对，单元测试覆盖不到这里。
 * 任何一次查询报错，或者条目里有内容却一个结果都没有，都以非零状态退出。
 */

const TERMS = ["量化", "ollama", "RAG"];

function describe(rows: Array<{ name?: string; title?: string; titleZh?: string | null }>): string {
  const names = rows.map((row) => row.name ?? row.titleZh ?? row.title ?? "");
  return names.length > 0 ? names.slice(0, 4).join("、") : "无";
}

async function main() {
  const db = getDatabase();
  let failed = false;

  try {
    for (const term of TERMS) {
      const query = parseQuery(term);
      if (!query) {
        console.error(`“${term}”：无法解析成检索条件`);
        failed = true;
        continue;
      }
      try {
        const [tools, topics, items, total, page] = await Promise.all([
          searchTools(db, query, 5),
          searchTopics(db, query, 5),
          searchFeedItems(db, query, 5, 0),
          countSearchFeedItems(db, query),
          listToolsPage(db, { q: term, sort: "recommended", page: 1 }, query, 5, 0),
        ]);
        console.log(`“${term}”（${query.tsquery}）`);
        console.log(`  全站搜索：工具 ${describe(tools)}；专题 ${describe(topics)}；动态 ${describe(items)}（共 ${total} 条）`);
        console.log(`  目录内搜索：共 ${page.total} 个工具 ${describe(page.items)}`);
        if (tools.length + topics.length + items.length === 0) {
          console.error("  ! 三类内容都没有命中，检查分词或数据");
          failed = true;
        }
      } catch (error) {
        console.error(`“${term}”：查询出错`, error);
        failed = true;
      }
    }
  } finally {
    await closeDatabase();
  }

  if (failed) process.exitCode = 1;
}

main();
