import { sql, type SQL, type SQLWrapper } from "drizzle-orm";

import { buildTsquery } from "./tokenize";

/**
 * 相关性排序：标题里命中一个词记 2 分，其他位置命中一个词记 1 分。
 * 没有直接用 Postgres 的 ts_rank，是因为它对"或"关系的多词查询分不清命中两个词和命中三个词的结果。
 *
 * 标题命中要单独数，所以传入两个向量：anyVector 是整条内容的，titleVector 只含标题的词。
 * Postgres 没法把一次查询限定在某个权重上，所以标题向量单独存了一列。
 */
export function relevanceScore(anyVector: SQLWrapper, titleVector: SQLWrapper, tokens: string[]): SQL<number> {
  // 每个词是一个单独的绑定参数，拼成一个数组再展开。
  // 不直接传 JS 数组：查询构造器会把它压平成一个字符串，数据库收到后不是数组。
  const tokenArray = sql.join(
    tokens.map((token) => sql`${token}`),
    sql`, `,
  );
  const titleHits = sql`(select count(*) from unnest(array[${tokenArray}]::text[]) as t(tok)
    where ${titleVector} @@ to_tsquery('simple', t.tok || ':*'))`;
  const anyHits = sql`(select count(*) from unnest(array[${tokenArray}]::text[]) as t(tok)
    where ${anyVector} @@ to_tsquery('simple', t.tok || ':*'))`;
  return sql<number>`(${titleHits}) * 2 + (${anyHits})`.mapWith(Number);
}

/** 是否命中查询里的任意一个词。tsquery 由 buildTsquery 生成，各词之间是"或"。 */
export function matchesQuery(vector: SQLWrapper, tsquery: string): SQL {
  return sql`${vector} @@ to_tsquery('simple', ${tsquery})`;
}

export interface ParsedQuery {
  tokens: string[];
  tsquery: string;
}

/** 把用户的输入变成检索条件。没有可用词元时返回 null，调用方应当展示空结果而不是报错。 */
export function parseQuery(query: string): ParsedQuery | null {
  const tsquery = buildTsquery(query);
  if (!tsquery) return null;
  const tokens = tsquery.split(" | ").map((token) => token.replace(/:\*$/, ""));
  return { tokens, tsquery };
}
