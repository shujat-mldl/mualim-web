import { matchSpokenVocabularyWord } from '../speaking/helpers.ts';
import type { WordCountStatus } from '../../types/domain.ts';

export interface MasteryCheckItem {
  id: string;
  label: string;
  met: boolean;
  detail?: string;
}

export interface MasteryEvaluation {
  passed: boolean;
  checks: MasteryCheckItem[];
  coachingHint: string | null;
}

export const MASTERY_THRESHOLDS = {
  warmupMinSec: 5,
  warmupMinWords: 8,
  conceptMinListens: 2,
  guidedMinSec: 12,
  guidedMinWords: 20,
  guidedMinKeywords: 1,
  grammarMinScorePct: 80,
  writingMinKeywords: 2,
  writingMinScore: 70,
  speakingStandard: {
    minTurns: 3,
    minSec: 45,
    minScore: 65,
    minRetriedCards: 1,
  },
  speakingCheckpoint: {
    minTurns: 3,
    minSec: 60,
    minScore: 70,
    minRetriedCards: 1,
  },
  unitVocabMinRatio: 0.75,
} as const;

/**
 * Counts real spoken words (alphanumeric tokens) in a transcript.
 * Punctuation-only or whitespace strings return 0.
 */
export function countSpokenWords(transcript: string): number {
  const trimmed = transcript.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/\s+/)
    .filter((token) => /[a-z0-9]/i.test(token)).length;
}

/**
 * Finds which target lesson keywords/phrases appear in a spoken or written text
 * using accent-tolerant stem/inflection matching (`matchSpokenVocabularyWord`).
 */
export function findMatchedTargetKeywords(
  text: string,
  targetKeywords: readonly string[]
): string[] {
  const matched: string[] = [];
  const seen = new Set<string>();

  for (const rawKeyword of targetKeywords) {
    const keyword = rawKeyword.trim();
    if (!keyword) continue;
    const normalizedKey = keyword.toLowerCase();
    if (seen.has(normalizedKey)) continue;

    if (matchSpokenVocabularyWord(keyword, text).matched) {
      seen.add(normalizedKey);
      matched.push(keyword);
    }
  }

  return matched;
}

// ============================================================================
// 1. Step 1 — Quick Warm-Up Mastery Evaluator
// ============================================================================

export interface WarmUpMasteryInput {
  hasSpotTheSlip: boolean;
  spotSlipRevealed: boolean;
  verifiedDurationSec: number;
  transcript: string;
}

export function evaluateWarmUpMastery(
  input: WarmUpMasteryInput
): MasteryEvaluation {
  const safeSec = Number.isFinite(input.verifiedDurationSec)
    ? Math.max(0, Math.round(input.verifiedDurationSec))
    : 0;
  const wordCount = countSpokenWords(input.transcript);

  const checks: MasteryCheckItem[] = [];

  if (input.hasSpotTheSlip) {
    checks.push({
      id: 'warmup-spot-slip',
      label: 'Complete Spot the Slip',
      met: Boolean(input.spotSlipRevealed),
      detail: input.spotSlipRevealed ? 'Solved' : 'Fix the Slip',
    });
  }

  checks.push(
    {
      id: 'warmup-duration',
      label: 'Speak at least 5 seconds',
      met: safeSec >= MASTERY_THRESHOLDS.warmupMinSec,
      detail: `${safeSec}s / ${MASTERY_THRESHOLDS.warmupMinSec}s`,
    },
    {
      id: 'warmup-words',
      label: 'Speak at least 8 words',
      met: wordCount >= MASTERY_THRESHOLDS.warmupMinWords,
      detail: `${wordCount} / ${MASTERY_THRESHOLDS.warmupMinWords} words`,
    }
  );

  const passed = checks.every((check) => check.met);

  let coachingHint: string | null = null;
  if (!passed) {
    const speechUnmet =
      safeSec < MASTERY_THRESHOLDS.warmupMinSec ||
      wordCount < MASTERY_THRESHOLDS.warmupMinWords;
    const slipUnmet = input.hasSpotTheSlip && !input.spotSlipRevealed;

    if (speechUnmet && slipUnmet) {
      coachingHint = `You spoke ${safeSec}s (${wordCount} words). Fix the Spot the Slip sentence above, then record 1–2 full sentences aloud (at least 5s and 8 words).`;
    } else if (speechUnmet) {
      coachingHint =
        safeSec === 0 && wordCount === 0
          ? 'Record 1–2 clear sentences aloud for at least 5 seconds (8+ words) to complete your warm-up.'
          : `Good start — you spoke ${safeSec}s (${wordCount} words). Try adding one more complete sentence to reach at least 5s and 8 words.`;
    } else if (slipUnmet) {
      coachingHint =
        'Great warm-up speech! Rewrite and check the Spot the Slip sentence above to complete Step 1.';
    }
  }

  return { passed, checks, coachingHint };
}

// ============================================================================
// 2. Step 2 — Concept & Model Examples Mastery Evaluator
// ============================================================================

export interface ConceptMasteryInput {
  completedTabsCount?: number;
  totalTabsCount?: number;
  visitedTabsCount?: number;
  completedSlipsCount?: number;
  totalSlipsCount?: number;
  listenedCount?: number;
  reviewedRulesAndTraps?: boolean;
  noSpeakersFallback?: boolean;
}

export function evaluateConceptMastery(
  input: ConceptMasteryInput
): MasteryEvaluation {
  const fallback = Boolean(input.noSpeakersFallback);

  if (
    typeof input.totalTabsCount === 'number' &&
    Number.isFinite(input.totalTabsCount) &&
    input.totalTabsCount > 0
  ) {
    const safeTotalTabs = Math.max(1, Math.floor(input.totalTabsCount));
    const safeCompletedTabs = Math.min(
      safeTotalTabs,
      Math.max(0, Math.floor(input.completedTabsCount ?? 0))
    );
    const safeVisitedTabs = Math.min(
      safeTotalTabs,
      Math.max(0, Math.floor(input.visitedTabsCount ?? 0))
    );
    const safeTotalSlips = Math.max(
      0,
      Math.floor(input.totalSlipsCount ?? 0)
    );
    const safeCompletedSlips = Math.min(
      safeTotalSlips,
      Math.max(0, Math.floor(input.completedSlipsCount ?? 0))
    );

    const allSlipsSolved =
      safeTotalSlips === 0 || safeCompletedSlips >= safeTotalSlips;
    const allTabsVisited = safeVisitedTabs >= safeTotalTabs;
    const tabsMet =
      safeCompletedTabs >= safeTotalTabs ||
      (fallback && allSlipsSolved && allTabsVisited);

    const checks: MasteryCheckItem[] = [
      {
        id: 'concept-tabs',
        label: `Complete 100% of tasks across all ${safeTotalTabs} lesson tabs`,
        met: tabsMet,
        detail:
          fallback &&
          allSlipsSolved &&
          allTabsVisited &&
          safeCompletedTabs < safeTotalTabs
            ? `Read aloud + ${safeCompletedSlips}/${safeTotalSlips} slips fixed`
            : `${safeCompletedTabs} / ${safeTotalTabs} tabs completed`,
      },
    ];

    if (safeTotalSlips > 0) {
      checks.push({
        id: 'concept-slips',
        label: `Fix all ${safeTotalSlips} Common Speaking Slips`,
        met: allSlipsSolved,
        detail: `${safeCompletedSlips} / ${safeTotalSlips} fixed`,
      });
    }

    const passed = checks.every((check) => check.met);

    let coachingHint: string | null = null;
    if (!passed) {
      if (fallback) {
        if (!allSlipsSolved) {
          const remainingSlips = Math.max(
            1,
            safeTotalSlips - safeCompletedSlips
          );
          coachingHint = `Fix ${remainingSlips} more Common Speaking ${remainingSlips === 1 ? 'Slip' : 'Slips'} (and open every lesson tab) to master Step 2 in no-speakers mode.`;
        } else if (!allTabsVisited) {
          const remainingTabs = Math.max(1, safeTotalTabs - safeVisitedTabs);
          coachingHint = `Open and read aloud the remaining ${remainingTabs} lesson ${remainingTabs === 1 ? 'tab' : 'tabs'} to complete Step 2 in no-speakers mode.`;
        }
      } else {
        const remainingTabs = Math.max(1, safeTotalTabs - safeCompletedTabs);
        coachingHint = `Complete 100% of tasks in ${remainingTabs} more lesson ${remainingTabs === 1 ? 'tab' : 'tabs'} so every tab turns green — or open every tab, fix all Common Speaking Slips, and check the no-speakers box if your lab PC has no mic/speakers.`;
      }
    }

    return { passed, checks, coachingHint };
  }

  const safeListens =
    typeof input.listenedCount === 'number' &&
    Number.isFinite(input.listenedCount)
      ? Math.max(0, Math.floor(input.listenedCount))
      : 0;

  const listenedMet =
    safeListens >= MASTERY_THRESHOLDS.conceptMinListens || fallback;
  const rulesMet = Boolean(input.reviewedRulesAndTraps) || fallback;

  const checks: MasteryCheckItem[] = [
    {
      id: 'concept-listen',
      label: 'Listen to at least 2 model examples or play the dialogue',
      met: listenedMet,
      detail: fallback
        ? 'Read aloud (no speakers)'
        : `${Math.min(safeListens, MASTERY_THRESHOLDS.conceptMinListens)} / ${MASTERY_THRESHOLDS.conceptMinListens} listened`,
    },
    {
      id: 'concept-rules',
      label: 'Review key concept rules & traps',
      met: rulesMet,
      detail: rulesMet ? 'Reviewed' : 'Review examples',
    },
  ];

  const passed = checks.every((check) => check.met);

  let coachingHint: string | null = null;
  if (!passed) {
    if (!listenedMet) {
      const remaining = Math.max(
        1,
        MASTERY_THRESHOLDS.conceptMinListens - safeListens
      );
      coachingHint = `Tap "Listen" on ${remaining} more ${remaining === 1 ? 'example' : 'examples'} (or press Play Full Dialogue) to master Step 2 — or check the no-speakers box if your lab PC has no audio.`;
    } else {
      coachingHint =
        'Review the key rules and common traps above to mark Step 2 mastered.';
    }
  }

  return { passed, checks, coachingHint };
}

// ============================================================================
// 3. Step 3 — Guided Speaking Mastery Evaluator
// ============================================================================

export interface GuidedSpeakingMasteryInput {
  verifiedDurationSec: number;
  transcript: string;
  targetKeywords: readonly string[];
}

export interface GuidedSpeakingMasteryEvaluation extends MasteryEvaluation {
  wordCount: number;
  matchedKeywords: string[];
}

export function evaluateGuidedSpeakingMastery(
  input: GuidedSpeakingMasteryInput
): GuidedSpeakingMasteryEvaluation {
  const safeSec = Number.isFinite(input.verifiedDurationSec)
    ? Math.max(0, Math.round(input.verifiedDurationSec))
    : 0;
  const wordCount = countSpokenWords(input.transcript);

  const uniqueKeywords: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.targetKeywords) {
    const cleaned = raw.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueKeywords.push(cleaned);
    }
  }

  const matchedKeywords = findMatchedTargetKeywords(
    input.transcript,
    uniqueKeywords
  );

  const durationMet = safeSec >= MASTERY_THRESHOLDS.guidedMinSec;
  const wordsMet = wordCount >= MASTERY_THRESHOLDS.guidedMinWords;
  const needsKeyword = uniqueKeywords.length > 0;
  const keywordMet =
    !needsKeyword ||
    matchedKeywords.length >= MASTERY_THRESHOLDS.guidedMinKeywords;

  const checks: MasteryCheckItem[] = [
    {
      id: 'guided-duration',
      label: 'At least 12s of verified speech',
      met: durationMet,
      detail: `${safeSec}s / ${MASTERY_THRESHOLDS.guidedMinSec}s`,
    },
    {
      id: 'guided-words',
      label: 'At least 20 spoken words',
      met: wordsMet,
      detail: `${wordCount} / ${MASTERY_THRESHOLDS.guidedMinWords} words`,
    },
  ];

  if (needsKeyword) {
    checks.push({
      id: 'guided-keyword',
      label: 'Use at least 1 target lesson word/phrase',
      met: keywordMet,
      detail:
        matchedKeywords.length > 0
          ? `Used "${matchedKeywords[0]}"`
          : '0 / 1 used',
    });
  }

  const passed = checks.every((check) => check.met);

  let coachingHint: string | null = null;
  if (!passed) {
    const hints: string[] = [];
    const sampleKeywords = uniqueKeywords.slice(0, 2);
    const keywordSuggestion =
      sampleKeywords.length === 2
        ? `'${sampleKeywords[0]}' or '${sampleKeywords[1]}'`
        : sampleKeywords.length === 1
          ? `'${sampleKeywords[0]}'`
          : 'a target lesson word';

    if (!durationMet || !wordsMet) {
      hints.push(
        `Good start — you spoke ${safeSec}s (${wordCount} words). Aim for at least 12 seconds and 20 words.`
      );
    }
    if (needsKeyword && !keywordMet) {
      hints.push(
        hints.length > 0
          ? `Try adding one more sentence using ${keywordSuggestion}.`
          : `Strong pacing (${safeSec}s, ${wordCount} words)! Try one more rehearsal weaving in ${keywordSuggestion}.`
      );
    }
    coachingHint = hints.join(' ');
  }

  return {
    passed,
    checks,
    coachingHint,
    wordCount,
    matchedKeywords,
  };
}

// ============================================================================
// 4. Step 4A — Grammar Mastery Evaluator (>= 80%)
// ============================================================================

export interface GrammarMasteryInput {
  correctCount: number;
  totalCount: number;
  missedQuestionIds: readonly string[];
}

export interface GrammarMasteryEvaluation extends MasteryEvaluation {
  scorePct: number;
  correctCount: number;
  totalCount: number;
  missedQuestionIds: string[];
}

export function evaluateGrammarMastery(
  input: GrammarMasteryInput
): GrammarMasteryEvaluation {
  const totalCount = Number.isFinite(input.totalCount)
    ? Math.max(0, Math.floor(input.totalCount))
    : 0;
  const correctCount = Number.isFinite(input.correctCount)
    ? Math.min(totalCount, Math.max(0, Math.floor(input.correctCount)))
    : 0;
  const scorePct =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const missedQuestionIds = [...input.missedQuestionIds];
  const passed =
    totalCount > 0 && scorePct >= MASTERY_THRESHOLDS.grammarMinScorePct;

  const checks: MasteryCheckItem[] = [
    {
      id: 'grammar-accuracy',
      label: 'Score ≥ 80% on grammar check',
      met: passed,
      detail: `${correctCount}/${totalCount} (${scorePct}%)`,
    },
  ];

  const coachingHint = passed
    ? null
    : `You scored ${correctCount}/${totalCount} (${scorePct}%). Review the explanations on the ${missedQuestionIds.length} missed ${missedQuestionIds.length === 1 ? 'question' : 'questions'}, then click "Retry Missed Questions" to reach 80%+.`;

  return {
    passed,
    scorePct,
    correctCount,
    totalCount,
    missedQuestionIds,
    checks,
    coachingHint,
  };
}

// ============================================================================
// 5. Step 4B — Writing Mastery Evaluator (40-120w + >=2 keywords + >=70%)
// ============================================================================

export interface WritingMasteryInput {
  wordCount: number;
  targetRange: WordCountStatus;
  vocabularyUsedCount: number;
  score: number;
}

export function evaluateWritingMastery(
  input: WritingMasteryInput
): MasteryEvaluation {
  const safeWords = Number.isFinite(input.wordCount)
    ? Math.max(0, Math.floor(input.wordCount))
    : 0;
  const safeVocabCount = Number.isFinite(input.vocabularyUsedCount)
    ? Math.max(0, Math.floor(input.vocabularyUsedCount))
    : 0;
  const safeScore = Number.isFinite(input.score)
    ? Math.min(100, Math.max(0, Math.round(input.score)))
    : 0;

  const rangeMet = input.targetRange === 'in_range';
  const vocabMet = safeVocabCount >= MASTERY_THRESHOLDS.writingMinKeywords;
  const scoreMet = safeScore >= MASTERY_THRESHOLDS.writingMinScore;

  const checks: MasteryCheckItem[] = [
    {
      id: 'writing-range',
      label: 'Target word count (40–120 words)',
      met: rangeMet,
      detail: `${safeWords} words`,
    },
    {
      id: 'writing-vocab',
      label: 'Use at least 2 lesson keywords',
      met: vocabMet,
      detail: `${safeVocabCount} / ${MASTERY_THRESHOLDS.writingMinKeywords} keywords`,
    },
    {
      id: 'writing-score',
      label: 'Writing quality score ≥ 70%',
      met: scoreMet,
      detail: `${safeScore} / 100`,
    },
  ];

  const passed = checks.every((check) => check.met);

  let coachingHint: string | null = null;
  if (!passed) {
    const tips: string[] = [];
    if (input.targetRange === 'below') {
      tips.push(
        `Add about ${Math.max(1, 40 - safeWords)} more words to reach the 40–120 word target range.`
      );
    } else if (input.targetRange === 'above') {
      tips.push(
        'Tighten 1–2 sentences so your paragraph stays within the 40–120 word target range.'
      );
    }
    if (!vocabMet) {
      const needed = MASTERY_THRESHOLDS.writingMinKeywords - safeVocabCount;
      tips.push(
        `Weave in at least ${needed} more target lesson ${needed === 1 ? 'keyword' : 'keywords'}.`
      );
    }
    if (!scoreMet) {
      tips.push(
        'Apply the revision tip(s) below to raise your writing quality score to 70% or higher.'
      );
    }
    coachingHint = tips.join(' ');
  }

  return { passed, checks, coachingHint };
}

// ============================================================================
// 6. Speaking Session Mastery Evaluator (Standard vs Checkpoint)
// ============================================================================

export interface SpeakingSessionMasteryInput {
  lessonType: 'standard' | 'roleplay' | 'checkpoint';
  studentTurns: number;
  activeSpeakingSec: number;
  overallScore: number;
  retriedCardsCount: number;
}

export function evaluateSpeakingSessionMastery(
  input: SpeakingSessionMasteryInput
): MasteryEvaluation {
  const rules =
    input.lessonType === 'checkpoint'
      ? MASTERY_THRESHOLDS.speakingCheckpoint
      : MASTERY_THRESHOLDS.speakingStandard;

  const safeTurns = Math.max(0, Math.floor(input.studentTurns));
  const safeSec = Math.max(0, Math.round(input.activeSpeakingSec));
  const safeScore = Math.min(100, Math.max(0, Math.round(input.overallScore)));
  const safeRetries = Math.max(0, Math.floor(input.retriedCardsCount));

  const turnsMet = safeTurns >= rules.minTurns;
  const secMet = safeSec >= rules.minSec;
  const scoreMet = safeScore >= rules.minScore;
  const retriesMet = safeRetries >= rules.minRetriedCards;

  const checks: MasteryCheckItem[] = [
    {
      id: 'session-turns',
      label: `At least ${rules.minTurns} spoken turns`,
      met: turnsMet,
      detail: `${safeTurns} / ${rules.minTurns} turns`,
    },
    {
      id: 'session-duration',
      label: `At least ${rules.minSec}s active speaking`,
      met: secMet,
      detail: `${safeSec}s / ${rules.minSec}s`,
    },
    {
      id: 'session-score',
      label: `Overall speaking score ≥ ${rules.minScore}%`,
      met: scoreMet,
      detail: `${safeScore}% / ${rules.minScore}%`,
    },
    {
      id: 'session-retry',
      label: 'Complete at least 1 coaching retry',
      met: retriesMet,
      detail: `${safeRetries} / ${rules.minRetriedCards} retried`,
    },
  ];

  const passed = checks.every((check) => check.met);

  let coachingHint: string | null = null;
  if (!passed) {
    const missing: string[] = [];
    if (!turnsMet) {
      missing.push(`complete ${rules.minTurns - safeTurns} more spoken turn(s)`);
    }
    if (!secMet) {
      missing.push(`speak for ${rules.minSec - safeSec}s more`);
    }
    if (!scoreMet) {
      missing.push(`reach an overall score of ${rules.minScore}%+`);
    }
    if (!retriesMet) {
      missing.push('record at least 1 coaching card retry aloud');
    }
    coachingHint = `Almost there — ${missing.join(', ')} to master this ${input.lessonType === 'checkpoint' ? 'checkpoint' : 'speaking'} session.`;
  }

  return { passed, checks, coachingHint };
}

// ============================================================================
// 7. Unit Vocabulary Mastery Evaluator (>= 75%)
// ============================================================================

export interface UnitVocabMasteryInput {
  totalUnitVocab: number;
  verifiedOrPracticedCount: number;
}

export interface UnitVocabMasteryEvaluation extends MasteryEvaluation {
  masteredPct: number;
  requiredCount: number;
}

export function evaluateUnitVocabMastery(
  input: UnitVocabMasteryInput
): UnitVocabMasteryEvaluation {
  const safeTotal = Number.isFinite(input.totalUnitVocab)
    ? Math.max(0, Math.floor(input.totalUnitVocab))
    : 0;
  const safeCount = Number.isFinite(input.verifiedOrPracticedCount)
    ? Math.min(safeTotal, Math.max(0, Math.floor(input.verifiedOrPracticedCount)))
    : 0;

  const ratio = safeTotal === 0 ? 1 : safeCount / safeTotal;
  const masteredPct = safeTotal === 0 ? 100 : Math.round(ratio * 100);
  const requiredCount =
    safeTotal === 0
      ? 0
      : Math.ceil(safeTotal * MASTERY_THRESHOLDS.unitVocabMinRatio);
  const passed =
    safeTotal === 0 || ratio >= MASTERY_THRESHOLDS.unitVocabMinRatio;

  const checks: MasteryCheckItem[] = [
    {
      id: 'unit-vocab-mastery',
      label: 'Master at least 75% of unit vocabulary',
      met: passed,
      detail: `${safeCount} / ${safeTotal} (${masteredPct}%)`,
    },
  ];

  const coachingHint = passed
    ? null
    : `Practice or verify ${Math.max(1, requiredCount - safeCount)} more word(s) in this unit's Vocabulary Deck to reach 75% mastery.`;

  return {
    passed,
    masteredPct,
    requiredCount,
    checks,
    coachingHint,
  };
}
