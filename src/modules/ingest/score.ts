import { TOPIC_ASSIGN_THRESHOLD, type LexiconRule, LEXICON, sourceBonus } from "./lexicon";
import type { SourceRow } from "./types";

export interface ScoredEntry {
  relevant: boolean;
  score: number;
  topics: string[];
  matchedTerms: string[];
}

interface CompiledRule extends LexiconRule {
  matchers: RegExp[];
}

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
  const officialRelease = isRelease && source.trust === "official";
  const matchedByTerms = lexiconScore > 0;
  const relevant = matchedByTerms || officialRelease;

  let topics: string[];
  if (isRelease) {
    topics = [...hints];
  } else {
    topics = [...topicWeight].filter(([, weight]) => weight >= TOPIC_ASSIGN_THRESHOLD).map(([topic]) => topic);
    if (topics.length === 0) topics = [...hints];
  }

  let score = 0;
  if (relevant) {
    const popularity = Math.min(HN_POINT_BONUS_CAP, Math.floor((entry.extraPoints ?? 0) / 25));
    score = lexiconScore + sourceBonus(source) + popularity + hints.length;
  }

  return {
    relevant,
    score,
    topics,
    matchedTerms: [...new Set(matchedTerms)],
  };
}
