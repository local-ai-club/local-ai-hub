// CJK 双字切分 + 空白分词，直接配合 Postgres 'simple' 词典，无需安装中文分词扩展。
const CJK_RUN =
  /([\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]+)|([\p{L}\p{N}]+)/gu;

const STOP_SINGLE_CHARS = new Set("的了和与或及在是为对把被给从到这那也都就而等于");

export const MAX_QUERY_TOKENS = 12;

export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  for (const match of text.normalize("NFKC").matchAll(CJK_RUN)) {
    const run = match[0];
    if (match[1] === undefined) {
      const word = run.toLowerCase();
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

export function toSearchField(...parts: Array<string | null | undefined>): string {
  return joinUnique(parts.flatMap((part) => (part ? tokenize(part) : [])));
}

export function buildTsquery(query: string): string | null {
  const tokens = [...new Set(tokenize(query))].slice(0, MAX_QUERY_TOKENS);
  if (tokens.length === 0) return null;
  return tokens.map((token) => `${token}:*`).join(" | ");
}
