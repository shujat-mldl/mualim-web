import type { IeltsReadingQuestion, IeltsTrack } from '../../types/ielts.ts';
import { areEquivalentCommonwealthSpellings } from './listening-evaluator.ts';

/**
 * Pure, zero-corpus, client-safe IELTS Reading evaluator, hyphen-aware word-limit
 * counter, 1-edit spelling/plural mortality analyzer, track-asymmetric sub-band
 * estimator, and deterministic verbatim proof-span highlighter.
 */

export type IeltsReadingFailureReason =
  | 'none'
  | 'unanswered'
  | 'exceeded_word_limit'
  | 'near_miss_spelling_or_plural'
  | 'wrong_answer';

export interface IeltsReadingQuestionEvaluation {
  questionId: string;
  isAnswered: boolean;
  isCorrect: boolean;
  wordCount: number;
  maxWords: number | null;
  exceededWordLimit: boolean;
  nearMissSpellingWarning: boolean;
  failureReason: IeltsReadingFailureReason;
  expectedPrimaryAnswer: string;
  proofVerified: boolean;
  isNotGivenItem: boolean;
}

export interface IeltsReadingSetEvaluation {
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  estimatedBand: number;
  missedQuestionIds: string[];
  wordLimitViolations: number;
  spellingMortalityCount: number;
  proofVerifiedCount: number;
  itemResults: Record<string, IeltsReadingQuestionEvaluation>;
}

export interface ProofSpanSegment {
  text: string;
  questionIds: string[];
}

/**
 * Counts words under official IELTS Reading/Listening rules:
 * trims whitespace and counts whitespace-delimited tokens so hyphenated
 * compounds ("salt-tolerant", "check-in") count as exactly 1 word.
 */
export function countIeltsReadingWords(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Normalizes typographic quotes/apostrophes, trims surrounding whitespace and
 * trailing periods, collapses internal whitespace, and lowercases while
 * preserving exact spelling and singular/plural inflections.
 */
export function normalizeIeltsReadingAnswer(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .replace(/\.+$/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function boundedLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 2) return 3;

  const prev = new Array<number>(lenB + 1);
  const curr = new Array<number>(lenB + 1);

  for (let j = 0; j <= lenB; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(
        (prev[j] ?? 99) + 1,
        (curr[j - 1] ?? 99) + 1,
        (prev[j - 1] ?? 99) + cost
      );
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > 2) return 3;
    for (let j = 0; j <= lenB; j += 1) {
      prev[j] = curr[j] ?? 99;
    }
  }

  return prev[lenB] ?? 3;
}

/**
 * Returns true when a normalized candidate answer is exactly 1 Levenshtein edit
 * away from an accepted answer (both length >= 4, not equal), capturing classic
 * IELTS 1-letter spelling or singular/plural mortality slips.
 */
export function isNearMissSpelling(
  candidate: string,
  acceptedList: readonly string[]
): boolean {
  const normCandidate = normalizeIeltsReadingAnswer(candidate);
  if (normCandidate.length < 4) return false;

  const normalizedAccepted = acceptedList
    .map((entry) => normalizeIeltsReadingAnswer(entry))
    .filter((entry) => entry.length > 0);

  if (
    normalizedAccepted.includes(normCandidate) ||
    normalizedAccepted.some((target) =>
      areEquivalentCommonwealthSpellings(normCandidate, target)
    )
  ) {
    return false;
  }

  for (const target of normalizedAccepted) {
    if (target.length < 4) continue;
    if (Math.abs(normCandidate.length - target.length) > 1) continue;
    if (boundedLevenshteinDistance(normCandidate, target) === 1) {
      return true;
    }
  }

  return false;
}

function tokenizeMultiChoice(raw: string): string[] {
  const delimiter = raw.includes('|') ? '|' : ',';
  const tokens = raw
    .split(delimiter)
    .map((part) => normalizeIeltsReadingAnswer(part))
    .filter((part) => part.length > 0);
  return Array.from(new Set(tokens)).sort();
}

function matchesMultiChoice(
  rawAnswer: string,
  acceptedAnswers: readonly string[]
): boolean {
  const normRaw = normalizeIeltsReadingAnswer(rawAnswer);
  if (!normRaw) return false;

  const normalizedAccepted = acceptedAnswers.map((a) =>
    normalizeIeltsReadingAnswer(a)
  );
  if (normalizedAccepted.includes(normRaw)) {
    return true;
  }

  const candidateTokens = tokenizeMultiChoice(rawAnswer);
  if (candidateTokens.length === 0) return false;
  const candidateKey = candidateTokens.join('|');

  for (const accepted of acceptedAnswers) {
    const accTokens = tokenizeMultiChoice(accepted);
    if (accTokens.length > 0 && accTokens.join('|') === candidateKey) {
      return true;
    }
  }

  // Support schemas where multi-select acceptedAnswers lists individual letters/options
  if (
    acceptedAnswers.length > 1 &&
    acceptedAnswers.every((entry) => !entry.includes('|') && !entry.includes(','))
  ) {
    const combinedKey = Array.from(new Set(normalizedAccepted))
      .filter((t) => t.length > 0)
      .sort()
      .join('|');
    if (combinedKey.length > 0 && candidateKey === combinedKey) {
      return true;
    }
  }

  return false;
}

/**
 * Estimates IELTS Reading paper sub-band using official Academic vs. General
 * Training raw-score curve asymmetry (GT requires higher raw accuracy per band).
 */
export function estimateIeltsReadingBand(
  scorePct: number,
  track: IeltsTrack = 'academic'
): number {
  const safePct = Number.isFinite(scorePct)
    ? Math.min(100, Math.max(0, scorePct))
    : 0;

  if (safePct <= 0) return 0.0;

  if (track === 'general_training') {
    if (safePct >= 100) return 9.0;
    if (safePct >= 97) return 8.5;
    if (safePct >= 92) return 8.0;
    if (safePct >= 88) return 7.5;
    if (safePct >= 85) return 7.0;
    if (safePct >= 80) return 6.5;
    if (safePct >= 75) return 6.0;
    if (safePct >= 68) return 5.5;
    if (safePct >= 58) return 5.0;
    if (safePct >= 48) return 4.5;
    if (safePct >= 38) return 4.0;
    if (safePct >= 30) return 3.5;
    if (safePct >= 23) return 3.0;
    if (safePct >= 15) return 2.5;
    if (safePct >= 8) return 2.0;
    return 1.0;
  }

  // Academic / both
  if (safePct >= 98) return 9.0;
  if (safePct >= 93) return 8.5;
  if (safePct >= 88) return 8.0;
  if (safePct >= 80) return 7.5;
  if (safePct >= 75) return 7.0;
  if (safePct >= 65) return 6.5;
  if (safePct >= 58) return 6.0;
  if (safePct >= 48) return 5.5;
  if (safePct >= 38) return 5.0;
  if (safePct >= 33) return 4.5;
  if (safePct >= 25) return 4.0;
  if (safePct >= 20) return 3.5;
  if (safePct >= 15) return 3.0;
  if (safePct >= 10) return 2.5;
  if (safePct >= 5) return 2.0;
  return 1.0;
}

export function evaluateIeltsReadingQuestion(
  question: IeltsReadingQuestion,
  rawAnswer: string,
  proofParagraphPick?: string | null
): IeltsReadingQuestionEvaluation {
  const expectedPrimaryAnswer = question.acceptedAnswers[0] ?? '';
  const isNotGivenItem = question.proofParagraphLabel === null;
  const proofVerified = isNotGivenItem
    ? proofParagraphPick === 'NONE'
    : Boolean(
        proofParagraphPick &&
          proofParagraphPick === question.proofParagraphLabel
      );

  const normalized = normalizeIeltsReadingAnswer(rawAnswer ?? '');
  const isAnswered = normalized.length > 0;
  const wordCount = countIeltsReadingWords(rawAnswer ?? '');
  const maxWords = question.maxWords ?? null;

  if (!isAnswered) {
    return {
      questionId: question.id,
      isAnswered: false,
      isCorrect: false,
      wordCount: 0,
      maxWords,
      exceededWordLimit: false,
      nearMissSpellingWarning: false,
      failureReason: 'unanswered',
      expectedPrimaryAnswer,
      proofVerified,
      isNotGivenItem,
    };
  }

  if (maxWords !== null && wordCount > maxWords) {
    return {
      questionId: question.id,
      isAnswered: true,
      isCorrect: false,
      wordCount,
      maxWords,
      exceededWordLimit: true,
      nearMissSpellingWarning: false,
      failureReason: 'exceeded_word_limit',
      expectedPrimaryAnswer,
      proofVerified,
      isNotGivenItem,
    };
  }

  const isCorrect =
    question.archetype === 'multiple_choice_multi'
      ? matchesMultiChoice(rawAnswer, question.acceptedAnswers)
      : question.acceptedAnswers.some((accepted) => {
          const acceptedNorm = normalizeIeltsReadingAnswer(accepted);
          return (
            acceptedNorm === normalized ||
            areEquivalentCommonwealthSpellings(normalized, acceptedNorm)
          );
        });

  if (isCorrect) {
    return {
      questionId: question.id,
      isAnswered: true,
      isCorrect: true,
      wordCount,
      maxWords,
      exceededWordLimit: false,
      nearMissSpellingWarning: false,
      failureReason: 'none',
      expectedPrimaryAnswer,
      proofVerified,
      isNotGivenItem,
    };
  }

  const nearMissSpellingWarning =
    question.archetype !== 'true_false_not_given' &&
    question.archetype !== 'yes_no_not_given' &&
    question.archetype !== 'multiple_choice_multi' &&
    isNearMissSpelling(rawAnswer, question.acceptedAnswers);

  return {
    questionId: question.id,
    isAnswered: true,
    isCorrect: false,
    wordCount,
    maxWords,
    exceededWordLimit: false,
    nearMissSpellingWarning,
    failureReason: nearMissSpellingWarning
      ? 'near_miss_spelling_or_plural'
      : 'wrong_answer',
    expectedPrimaryAnswer,
    proofVerified,
    isNotGivenItem,
  };
}

export function evaluateIeltsReadingSet(
  questions: readonly IeltsReadingQuestion[],
  answers: Record<string, string>,
  proofPicks?: Record<string, string | null>,
  track: IeltsTrack = 'academic'
): IeltsReadingSetEvaluation {
  const itemResults: Record<string, IeltsReadingQuestionEvaluation> = {};
  const missedQuestionIds: string[] = [];
  let score = 0;
  let wordLimitViolations = 0;
  let spellingMortalityCount = 0;
  let proofVerifiedCount = 0;

  for (const question of questions) {
    const rawAnswer = answers[question.id] ?? '';
    const proofPick = proofPicks?.[question.id] ?? null;
    const evaluation = evaluateIeltsReadingQuestion(
      question,
      rawAnswer,
      proofPick
    );
    itemResults[question.id] = evaluation;

    if (evaluation.isCorrect) {
      score += 1;
    } else {
      missedQuestionIds.push(question.id);
    }
    if (evaluation.exceededWordLimit) {
      wordLimitViolations += 1;
    }
    if (evaluation.nearMissSpellingWarning) {
      spellingMortalityCount += 1;
    }
    if (evaluation.proofVerified) {
      proofVerifiedCount += 1;
    }
  }

  const total = questions.length;
  const scorePct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = scorePct >= 75;
  const estimatedBand =
    score === 0 ? 0.0 : estimateIeltsReadingBand(scorePct, track);

  return {
    score,
    total,
    scorePct,
    passed,
    estimatedBand,
    missedQuestionIds,
    wordLimitViolations,
    spellingMortalityCount,
    proofVerifiedCount,
    itemResults,
  };
}

/**
 * Deterministically splits a passage paragraph into contiguous text segments
 * annotated with matching verbatim proof-quote question IDs so JSX can render
 * <mark> proof highlights cleanly without dangerouslySetInnerHTML.
 */
export function splitParagraphByProofSpans(
  paragraphText: string,
  quotes: readonly { questionId: string; quote: string }[]
): ProofSpanSegment[] {
  if (!paragraphText) {
    return [{ text: '', questionIds: [] }];
  }

  interface SpanRange {
    start: number;
    end: number;
    questionId: string;
  }

  const ranges: SpanRange[] = [];
  for (const item of quotes) {
    const trimmed = item.quote.trim();
    if (!trimmed) continue;

    let searchFrom = 0;
    while (searchFrom < paragraphText.length) {
      const idx = paragraphText.indexOf(trimmed, searchFrom);
      if (idx === -1) break;
      ranges.push({
        start: idx,
        end: idx + trimmed.length,
        questionId: item.questionId,
      });
      searchFrom = idx + trimmed.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text: paragraphText, questionIds: [] }];
  }

  const boundarySet = new Set<number>([0, paragraphText.length]);
  for (const r of ranges) {
    boundarySet.add(r.start);
    boundarySet.add(r.end);
  }
  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

  const segments: ProofSpanSegment[] = [];
  for (let i = 0; i < boundaries.length - 1; i += 1) {
    const start = boundaries[i]!;
    const end = boundaries[i + 1]!;
    if (end <= start) continue;

    const coveringIds: string[] = [];
    for (const r of ranges) {
      if (r.start <= start && r.end >= end && !coveringIds.includes(r.questionId)) {
        coveringIds.push(r.questionId);
      }
    }

    segments.push({
      text: paragraphText.slice(start, end),
      questionIds: coveringIds,
    });
  }

  return segments.length > 0
    ? segments
    : [{ text: paragraphText, questionIds: [] }];
}
