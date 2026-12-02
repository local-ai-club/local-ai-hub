/**
 * 检索用的分词，中英文混排都能用。
 *
 * 中文按相邻两字切开（bigram），不依赖词典：同一串字在索引和查询里切法一致，
 * 搜"量化"只会命中确实连着出现"量化"的文本，不会把"数量"和"变化"拼在一起。
 * 英文和数字按整词切，查询时允许前缀匹配，所以输入 oll 就能搜到 Ollama。
 *
 * 切出来的词用空格拼起来交给 Postgres 的 simple 词典，不需要装任何中文分词扩展。
 */

const CJK_RUN =
  /([\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]+)|([\p{L}\p{N}]+)/gu;

/** 单独成词时没有检索意义的虚词。 */
const STOP_SINGLE_CHARS = new Set("的了和与或及在是为对把被给从到这那也都就而等于");

/** 单次查询最多用这么多词元，避免粘贴一大段文字时查询代价失控。 */
const MAX_QUERY_TOKENS = 12;

export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  for (const match of text.normalize("NFKC").matchAll(CJK_RUN)) {
    const run = match[0];
    if (match[1] === undefined) {
      const word = run.toLowerCase();
      // 单个字母或数字几乎区分不了任何内容，直接丢掉。
      if (word.length >= 2) tokens.push(word);
    } else if (run.length === 1) {
      if (!STOP_SINGLE_CHARS.has(run)) tokens.push(run);
    } else {
      for (let i = 0; i < run.length - 1; i++) tokens.push(run.slice(i, i + 2));
    }
  }
  return tokens;
}

export function joinUnique(tokens: Iterable<string>): string {
  return [...new Set(tokens)].join(" ");
}

/** 把若干段文本合成一个检索字段，空值会被跳过。 */
export function toSearchField(...parts: Array<string | null | undefined>): string {
  return joinUnique(parts.flatMap((part) => (part ? tokenize(part) : [])));
}

/** 生成 to_tsquery 的入参：各词元之间是"或"，并允许前缀匹配。没有可用词元时返回 null。 */
export function buildTsquery(query: string): string | null {
  const tokens = [...new Set(tokenize(query))].slice(0, MAX_QUERY_TOKENS);
  if (tokens.length === 0) return null;
  return tokens.map((token) => `${token}:*`).join(" | ");
}
