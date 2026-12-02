import { TOPIC_ASSIGN_THRESHOLD, type LexiconRule, LEXICON, sourceBonus } from "./lexicon";
import type { SourceRow } from "./types";

/**
 * 一条内容的打分结果。
 * relevant 为 false 表示既没命中任何本地 AI 相关的词，也不是官方项目的版本发布，不会进入待审池。
 */
export interface ScoredEntry {
  relevant: boolean;
  /**
   * 相关性已被"命中关键词"或"官方版本发布"确认。
   * 来源设了自动通过时，只有这类内容才会直接发布；靠来源预设凑够分的仍然要人工看。
   */
  autoApprovable: boolean;
  score: number;
  topics: string[];
  matchedTerms: string[];
}

interface CompiledRule extends LexiconRule {
  matchers: RegExp[];
}

/** 短词用整词匹配，其余用子串匹配；两种都忽略大小写。 */
function compileRule(rule: LexiconRule): CompiledRule {
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return {
    ...rule,
    matchers: rule.terms.map((term) => {
      const wholeWord = term.startsWith("~");
      const body = escape(wholeWord ? term.slice(1) : term);
      return wholeWord ? new RegExp(`(^|[^\\p{L}\\p{N}])${body}(?=$|[^\\p{L}\\p{N}])`, "iu") : new RegExp(body, "iu");
    }),
  };
}

const COMPILED: CompiledRule[] = LEXICON.map(compileRule);

function ruleHits(rule: CompiledRule, text: string): string[] {
  const hits: string[] = [];
  for (let i = 0; i < rule.matchers.length; i++) {
    if (rule.matchers[i].test(text)) hits.push(rule.terms[i] as string);
  }
  return hits;
}

const HN_POINT_BONUS_CAP = 3;

/** extraPoints 是社区来源的热度（例如 Hacker News 得分），只用来排序，不影响是否收录。 */
export function scoreEntry(
  entry: { title: string; excerpt: string; extraPoints?: number },
  source: SourceRow,
): ScoredEntry {
  const text = `${entry.title}\n${entry.excerpt}`;
  const topicWeight = new Map<string, number>();
  const matchedTerms: string[] = [];
  let lexiconScore = 0;

  for (const rule of COMPILED) {
    const hits = ruleHits(rule, text);
    if (hits.length === 0) continue;
    lexiconScore += rule.weight;
    matchedTerms.push(...hits);
    if (rule.topic) topicWeight.set(rule.topic, (topicWeight.get(rule.topic) ?? 0) + rule.weight);
  }

  const hints = source.topicHints ?? [];
  const isRelease = source.type === "github_releases";
  // 官方项目的版本发布，标题常常只是个版本号，但来源本身已经说明了相关性。
  const officialRelease = isRelease && source.trust === "official";
  const matchedByTerms = lexiconScore > 0;
  const relevant = matchedByTerms || officialRelease;

  let topics: string[];
  if (isRelease) {
    // 发布说明里什么词都可能出现，专题只认来源上的预设。
    topics = [...hints];
  } else {
    topics = [...topicWeight].filter(([, weight]) => weight >= TOPIC_ASSIGN_THRESHOLD).map(([topic]) => topic);
    // 关键词没认出具体专题时，退回到来源的预设。
    if (topics.length === 0) topics = [...hints];
  }

  let score = 0;
  if (relevant) {
    const popularity = Math.min(HN_POINT_BONUS_CAP, Math.floor((entry.extraPoints ?? 0) / 25));
    score = lexiconScore + sourceBonus(source) + popularity + hints.length;
  }

  return {
    relevant,
    autoApprovable: matchedByTerms || officialRelease,
    score,
    topics,
    matchedTerms: [...new Set(matchedTerms)],
  };
}
