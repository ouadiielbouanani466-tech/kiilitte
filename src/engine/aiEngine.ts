import type {
  Difficulty,
  QARecord,
  QuestionDef,
  SecretItem,
  YesNoAnswer,
} from '../types/game';
import { getQuestionsForItemCategory, SECRET_ITEMS } from '../data/categories';

/**
 * Pick a secret item for the player to guess based on category & difficulty.
 * Easy favors tier 1 popular icons; Hard mixes in tier 2-3 deep cuts.
 */
export function pickSecretItem(
  categoryId: string,
  difficulty: Difficulty,
  excludeIds: string[] = []
): SecretItem {
  const basePool =
    categoryId === 'random'
      ? SECRET_ITEMS
      : SECRET_ITEMS.filter((item) => item.categoryId === categoryId);

  const filtered = basePool.filter((item) => !excludeIds.includes(item.id));
  const pool = filtered.length > 0 ? filtered : basePool;

  let weighted: SecretItem[] = [];
  if (difficulty === 'easy') {
    weighted = pool.filter((i) => i.tier === 1);
  } else if (difficulty === 'medium') {
    weighted = pool.filter((i) => i.tier <= 2);
  } else {
    weighted = pool.filter((i) => i.tier >= 2);
  }

  const finalPool = weighted.length > 0 ? weighted : pool;
  const idx = Math.floor(Math.random() * finalPool.length);
  return finalPool[idx];
}

/**
 * Filter candidate items matching a sequence of YES/NO Q&A records.
 */
export function filterCandidates(
  candidates: SecretItem[],
  history: QARecord[]
): SecretItem[] {
  return candidates.filter((item) =>
    history.every((qa) => {
      if (!qa.traitKey || qa.answer === 'unsure') return true;
      const val = Boolean(item.traits[qa.traitKey]);
      return qa.answer === 'yes' ? val : !val;
    })
  );
}

/**
 * Evaluate a structured question OR free-text YES/NO question against the secret item.
 * Works 100% offline with zero network calls.
 */
export function evaluateQuestion(
  item: SecretItem,
  questionText: string,
  explicitTraitKey?: string
): { answer: YesNoAnswer; matchedTraitKey?: string; explanation?: string } {
  // 1. Direct structured trait evaluation
  if (explicitTraitKey && explicitTraitKey in item.traits) {
    const val = Boolean(item.traits[explicitTraitKey]);
    return {
      answer: val ? 'yes' : 'no',
      matchedTraitKey: explicitTraitKey,
    };
  }

  const q = questionText.toLowerCase().trim();
  const catQuestions = getQuestionsForItemCategory(item.categoryId);

  // 2. Match against category question keywords
  let bestQ: QuestionDef | null = null;
  let bestScore = 0;
  for (const def of catQuestions) {
    let score = 0;
    for (const kw of def.keywords) {
      if (q.includes(kw.toLowerCase())) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    // Check overlap with question phrasing words
    const defWords = def.text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    for (const w of defWords) {
      if (w.length > 3 && !['does', 'have', 'this', 'they', 'them', 'from', 'with', 'more', 'than', 'most', 'very', 'that', 'been', 'were', 'made', 'part'].includes(w)) {
        if (q.includes(w)) score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestQ = def;
    }
  }

  if (bestQ && bestScore >= 2) {
    const val = Boolean(item.traits[bestQ.traitKey]);
    return {
      answer: val ? 'yes' : 'no',
      matchedTraitKey: bestQ.traitKey,
      explanation: `Matched: "${bestQ.text}"`,
    };
  }

  // 3. Semantic check against item name, subtitle, hints, and fun fact
  const corpus = `${item.name} ${item.subtitle} ${item.hints.join(' ')} ${item.fact}`.toLowerCase();
  const cleanedTokens = q
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 3 &&
        ![
          'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
          'one', 'our', 'out', 'has', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see',
          'two', 'who', 'did', 'does', 'from', 'have', 'this', 'that', 'they', 'them', 'with',
          'about', 'would', 'there', 'their', 'what', 'when', 'where', 'which', 'like', 'just',
          'know', 'person', 'thing', 'item', 'secret', 'answer', 'character', 'really', 'ever',
          'mostly', 'famous', 'known',
        ].includes(t)
    );

  // Quick numeric year comparisons e.g. "after 2000", "before 1990"
  const afterMatch = q.match(/after\s+(\d{4})/);
  if (afterMatch) {
    const targetYr = parseInt(afterMatch[1], 10);
    const years = corpus.match(/\b(1[5-9]\d{2}|20\d{2})\b/g)?.map(Number) ?? [];
    if (years.length > 0) {
      return {
        answer: Math.min(...years) >= targetYr ? 'yes' : 'no',
        explanation: 'Checked historical era clues.',
      };
    }
  }
  const beforeMatch = q.match(/before\s+(\d{4})/);
  if (beforeMatch) {
    const targetYr = parseInt(beforeMatch[1], 10);
    const years = corpus.match(/\b(1[5-9]\d{2}|20\d{2})\b/g)?.map(Number) ?? [];
    if (years.length > 0) {
      return {
        answer: Math.min(...years) < targetYr ? 'yes' : 'no',
        explanation: 'Checked historical era clues.',
      };
    }
  }

  // First-letter guess e.g. "start with m"
  const letterMatch = q.match(/start(?:s)?\s+with\s+(?:the\s+letter\s+)?([a-z])\b/);
  if (letterMatch) {
    const letter = letterMatch[1];
    return {
      answer: item.name.toLowerCase().startsWith(letter) ? 'yes' : 'no',
      explanation: `Checked starting letter "${letter.toUpperCase()}".`,
    };
  }

  if (cleanedTokens.length > 0) {
    const hits = cleanedTokens.filter((tok) => corpus.includes(tok));
    if (hits.length > 0) {
      return {
        answer: 'yes',
        explanation: `Related attribute confirmed.`,
      };
    }
    return {
      answer: 'no',
      explanation: 'No match found in secret profile.',
    };
  }

  return {
    answer: 'unsure',
    explanation: 'Try asking a sharper YES/NO trait question or pick one below.',
  };
}

/**
 * Fuzzy guess matcher — checks if a player's guess matches the secret item or aliases.
 */
export function checkGuessMatch(item: SecretItem, guess: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');

  const g = norm(guess);
  if (g.length < 2) return false;

  const targets = [item.name, ...(item.aliases ?? [])].map(norm);
  if (targets.some((t) => t === g)) return true;

  // Partial forgiving check when user types full key surname or model name (>=4 chars)
  if (g.length >= 4 && targets.some((t) => t.includes(g) || g.includes(t))) {
    return true;
  }

  // Levenshtein distance <= 1 (or <= 2 for longer names)
  const dist = (a: string, b: string) => {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  };

  return targets.some((t) => {
    const tolerance = t.length >= 8 ? 2 : t.length >= 5 ? 1 : 0;
    return dist(g, t) <= tolerance;
  });
}

/**
 * Intelligent offline AI question selector for REVERSE mode (AI guesses user's secret!).
 * Uses binary split / entropy minimization tuned by difficulty:
 * - Hard: picks optimal 50/50 information-gain question
 * - Medium: picks from top 2-3 balanced questions
 * - Easy: picks casually from unasked questions
 */
export function selectNextAiQuestion(
  candidates: SecretItem[],
  askedTraitKeys: Set<string>,
  difficulty: Difficulty
): QuestionDef | null {
  if (candidates.length <= 1) return null;

  // Gather candidate question pool across remaining categories
  const cats = Array.from(new Set(candidates.map((c) => c.categoryId)));
  const pool: QuestionDef[] = [];
  for (const cat of cats) {
    for (const q of getQuestionsForItemCategory(cat)) {
      if (!askedTraitKeys.has(q.traitKey)) pool.push(q);
    }
  }
  if (pool.length === 0) return null;

  const scored = pool.map((q) => {
    let yesCount = 0;
    let noCount = 0;
    for (const c of candidates) {
      if (q.traitKey in c.traits) {
        if (c.traits[q.traitKey]) yesCount++;
        else noCount++;
      }
    }
    const split = Math.min(yesCount, noCount);
    const total = yesCount + noCount;
    // Ideal binary split maximizes min(yes, no) / total
    const ratio = total > 0 ? split / total : 0;
    // Slight preference to questions differentiating active candidates
    const score = split > 0 ? ratio + (total / candidates.length) * 0.25 : 0;
    return { q, score, split };
  });

  const useful = scored.filter((s) => s.split > 0).sort((a, b) => b.score - a.score);
  if (useful.length === 0) return null;

  if (difficulty === 'hard') {
    return useful[0].q;
  }
  if (difficulty === 'medium') {
    const topK = useful.slice(0, Math.min(3, useful.length));
    return topK[Math.floor(Math.random() * topK.length)].q;
  }
  // Easy picks randomly from useful questions
  return useful[Math.floor(Math.random() * useful.length)].q;
}

/**
 * Calculate XP & score rewards cleanly with streak & speed bonuses.
 */
export function calculateMatchRewards(params: {
  won: boolean;
  difficulty: Difficulty;
  attemptsUsed: number;
  maxAttempts: number;
  durationSec: number;
  hintsUsed: number;
  currentStreak: number;
  isDailyChallenge?: boolean;
  isOnline?: boolean;
}): { xpEarned: number; score: number } {
  const diffMult = params.difficulty === 'hard' ? 1.55 : params.difficulty === 'medium' ? 1.25 : 1.0;

  if (!params.won) {
    // Effort XP so players always progress
    const base = Math.round((28 + params.attemptsUsed * 3) * diffMult);
    return { xpEarned: base, score: Math.max(50, params.attemptsUsed * 12) };
  }

  const efficiency = Math.max(0, params.maxAttempts - params.attemptsUsed);
  const speedBonus = params.durationSec < 45 ? 60 : params.durationSec < 90 ? 35 : 15;
  const streakBonus = Math.min(120, params.currentStreak * 18);
  const hintPenalty = params.hintsUsed * 20;
  const onlineBonus = params.isOnline ? 75 : 0;
  const dailyBonus = params.isDailyChallenge ? 150 : 0;

  const rawXp = (120 + efficiency * 14 + speedBonus + streakBonus + onlineBonus - hintPenalty) * diffMult + dailyBonus;
  const xpEarned = Math.max(70, Math.round(rawXp));
  const score = Math.round(xpEarned * 4.2 + efficiency * 40);

  return { xpEarned, score };
}

export function getLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  // Smooth escalating curve: Lv1=0, Lv2=250, Lv3=600, Lv4=1050...
  let level = 1;
  let threshold = 0;
  let step = 250;
  while (xp >= threshold + step) {
    threshold += step;
    level += 1;
    step = Math.round(250 + (level - 1) * 110);
  }
  const currentLevelXp = xp - threshold;
  const progressPct = Math.min(100, Math.round((currentLevelXp / step) * 100));
  return { level, currentLevelXp, nextLevelXp: step, progressPct };
}
