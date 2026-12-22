import type {
  OetErrorGenomeId,
  OetGradeLetter,
  OetReadingPartAQuestion,
  OetReadingPartAStudioStage,
  OetReadingPartBCQuestion,
  OetReadingPartsBCStudioStage,
  OetReadingTextId,
} from '../../types/oet.ts';
import {
  mapOetScoreToGrade,
  mapRawReceptiveToOetScaledScore,
} from './score-math.ts';

/**
 * Pure, zero-corpus, client-safe OET Reading Part A & Parts B/C evaluator:
 * - Official Part A zero-inflection & exact verbatim orthography rules
 * - Hyphen-aware clinical word counter ("beta-blocker" = 1 word)
 * - Deterministic failure diagnostics (inflection/abbreviation traps, 1-edit slips)
 * - Part B (3-option) & Part C (4-option) strict validation and accuracy breakdown
 * - Safe verbatim proof-span highlighter (zero regex injection)
 */

export type OetReadingPartAFailureReason =
  | 'none'
  | 'unanswered'
  | 'exceeded_word_limit'
  | 'inflection_or_abbreviation_trap'
  | 'orthography_near_miss'
  | 'wrong_source_or_value';

export interface OetReadingPartAItemEvaluation {
  questionId: string;
  questionNumber: number;
  submittedAnswer: string;
  isAnswered: boolean;
  isCorrect: boolean;
  wordCount: number;
  maxWords: number | null;
  exceededWordLimit: boolean;
  failureReason: OetReadingPartAFailureReason;
  expectedPrimaryAnswer: string;
  sourceTextId: OetReadingTextId;
  verbatimProofQuote: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
}

export interface OetReadingPartAEvaluationResult {
  studioKind: 'reading_part_a';
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  estimatedScaledScore: number;
  estimatedGrade: OetGradeLetter;
  ahpra360Ready: boolean;
  gmc350Ready: boolean;
  wordLimitViolations: number;
  inflectionTrapCount: number;
  orthographyNearMissCount: number;
  itemResults: Record<string, OetReadingPartAItemEvaluation>;
  triggeredErrorGenomeIds: OetErrorGenomeId[];
}

export interface OetPartAPacingMetrics {
  secondsPerItem: number;
  meetsAhpra45SecPace: boolean;
  paceVerdictLabel: string;
}

export interface OetReadingPartBCItemEvaluation {
  questionId: string;
  questionNumber: number;
  part: 'B' | 'C';
  extractId: string;
  submittedAnswer: string;
  isAnswered: boolean;
  isCorrect: boolean;
  correctAnswer: string;
  verbatimProofQuote: string;
  distractorTrapNote: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
  targetParagraphNumber?: number;
  clinicianKnowledgeOverrideTriggered: boolean;
}

export interface OetReadingPartsBCEvaluationResult {
  studioKind: 'reading_parts_bc';
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  partBCorrect: number;
  partBTotal: number;
  partCCorrect: number;
  partCTotal: number;
  clinicianKnowledgeOverrideCount: number;
  estimatedScaledScore: number;
  estimatedGrade: OetGradeLetter;
  ahpra360Ready: boolean;
  gmc350Ready: boolean;
  itemResults: Record<string, OetReadingPartBCItemEvaluation>;
  triggeredErrorGenomeIds: OetErrorGenomeId[];
}

export interface OetProofHighlightSegment {
  text: string;
  matchedQuestionNumbers: number[];
}

/**
 * Counts words with hyphen-aware whitespace splitting ("beta-blocker" = 1 word,
 * "follow-up" = 1 word).
 */
export function countOetWords(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Normalizes case, typographic quotes, whitespace, and trailing punctuation
 * ONLY — strictly preserving spelling and morphological inflections for
 * OET Reading Part A verbatim matching.
 */
export function normalizeOetReadingVerbatim(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .replace(/\.+$/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function normalizeTextMatchLetter(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^text\s+/i, '')
    .replace(/[^a-z]/gi, '')
    .toUpperCase();
  return cleaned;
}

function boundedLevenshtein(a: string, b: string): number {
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

function splitInflectionStemAndSuffix(word: string): {
  stem: string;
  suffix: string;
} {
  if (word.length < 4) return { stem: word, suffix: '' };
  if (word.endsWith('ing') && word.length > 5) {
    return { stem: word.slice(0, -3), suffix: 'ing' };
  }
  if (word.endsWith('ied') && word.length > 5) {
    return { stem: `${word.slice(0, -3)}y`, suffix: 'ed' };
  }
  if (word.endsWith('ies') && word.length > 5) {
    return { stem: `${word.slice(0, -3)}y`, suffix: 's' };
  }
  if (word.endsWith('ed') && word.length > 4) {
    return { stem: word.slice(0, -2), suffix: 'ed' };
  }
  if (word.endsWith('es') && word.length > 4) {
    return { stem: word.slice(0, -2), suffix: 'es' };
  }
  if (word.endsWith('en') && word.length > 5) {
    return { stem: word.slice(0, -2), suffix: 'en' };
  }
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 4) {
    return { stem: word.slice(0, -1), suffix: 's' };
  }
  return { stem: word, suffix: '' };
}

function isInflectionShiftFromAccepted(
  normCandidate: string,
  normAcceptedList: readonly string[]
): boolean {
  const candTokens = normCandidate.split(' ');
  for (const accepted of normAcceptedList) {
    const accTokens = accepted.split(' ');
    if (candTokens.length !== accTokens.length) continue;

    let anyInflectionDiff = false;
    let allAligned = true;
    for (let i = 0; i < candTokens.length; i += 1) {
      const c = candTokens[i] ?? '';
      const a = accTokens[i] ?? '';
      if (c === a) continue;

      const cParts = splitInflectionStemAndSuffix(c);
      const aParts = splitInflectionStemAndSuffix(a);
      const suffixChanged = cParts.suffix !== aParts.suffix;
      if (
        suffixChanged &&
        (cParts.stem === aParts.stem ||
          (cParts.stem.length >= 4 &&
            aParts.stem.length >= 4 &&
            boundedLevenshtein(cParts.stem, aParts.stem) <= 1))
      ) {
        anyInflectionDiff = true;
      } else {
        allAligned = false;
        break;
      }
    }
    if (allAligned && anyInflectionDiff) {
      return true;
    }
  }
  return false;
}

export function evaluateSingleOetReadingPartAQuestion(
  question: OetReadingPartAQuestion,
  rawAnswer: string | undefined
): OetReadingPartAItemEvaluation {
  const submitted = (rawAnswer ?? '').trim();
  const isAnswered = submitted.length > 0;
  const expectedPrimaryAnswer = question.acceptedVerbatimAnswers[0] ?? '';

  if (!isAnswered) {
    return {
      questionId: question.id,
      questionNumber: question.questionNumber,
      submittedAnswer: '',
      isAnswered: false,
      isCorrect: false,
      wordCount: 0,
      maxWords: question.maxWords ?? null,
      exceededWordLimit: false,
      failureReason: 'unanswered',
      expectedPrimaryAnswer,
      sourceTextId: question.sourceTextId,
      verbatimProofQuote: question.verbatimProofQuote,
      errorGenomeId: question.errorGenomeId,
      explanation: question.explanation,
    };
  }

  if (question.kind === 'text_matching') {
    const normLetter = normalizeTextMatchLetter(submitted);
    const acceptedLetters = question.acceptedVerbatimAnswers.map((a) =>
      normalizeTextMatchLetter(a)
    );
    const isCorrect =
      normLetter.length === 1 && acceptedLetters.includes(normLetter);

    return {
      questionId: question.id,
      questionNumber: question.questionNumber,
      submittedAnswer: submitted,
      isAnswered: true,
      isCorrect,
      wordCount: countOetWords(submitted),
      maxWords: 1,
      exceededWordLimit: false,
      failureReason: isCorrect ? 'none' : 'wrong_source_or_value',
      expectedPrimaryAnswer,
      sourceTextId: question.sourceTextId,
      verbatimProofQuote: question.verbatimProofQuote,
      errorGenomeId: question.errorGenomeId,
      explanation: question.explanation,
    };
  }

  // Short-answer & sentence-completion: strict verbatim word-form + word limit
  const wordCount = countOetWords(submitted);
  const maxWords = question.maxWords ?? null;
  const exceededWordLimit = maxWords !== null && wordCount > maxWords;

  if (exceededWordLimit) {
    return {
      questionId: question.id,
      questionNumber: question.questionNumber,
      submittedAnswer: submitted,
      isAnswered: true,
      isCorrect: false,
      wordCount,
      maxWords,
      exceededWordLimit: true,
      failureReason: 'exceeded_word_limit',
      expectedPrimaryAnswer,
      sourceTextId: question.sourceTextId,
      verbatimProofQuote: question.verbatimProofQuote,
      errorGenomeId: question.errorGenomeId,
      explanation: question.explanation,
    };
  }

  const normCandidate = normalizeOetReadingVerbatim(submitted);
  const normAccepted = question.acceptedVerbatimAnswers.map((entry) =>
    normalizeOetReadingVerbatim(entry)
  );

  if (normAccepted.includes(normCandidate)) {
    return {
      questionId: question.id,
      questionNumber: question.questionNumber,
      submittedAnswer: submitted,
      isAnswered: true,
      isCorrect: true,
      wordCount,
      maxWords,
      exceededWordLimit: false,
      failureReason: 'none',
      expectedPrimaryAnswer,
      sourceTextId: question.sourceTextId,
      verbatimProofQuote: question.verbatimProofQuote,
      errorGenomeId: question.errorGenomeId,
      explanation: question.explanation,
    };
  }

  const normTraps = (question.forbiddenInflectionOrAbbrevTraps ?? []).map((t) =>
    normalizeOetReadingVerbatim(t)
  );
  if (
    normTraps.includes(normCandidate) ||
    isInflectionShiftFromAccepted(normCandidate, normAccepted)
  ) {
    return {
      questionId: question.id,
      questionNumber: question.questionNumber,
      submittedAnswer: submitted,
      isAnswered: true,
      isCorrect: false,
      wordCount,
      maxWords,
      exceededWordLimit: false,
      failureReason: 'inflection_or_abbreviation_trap',
      expectedPrimaryAnswer,
      sourceTextId: question.sourceTextId,
      verbatimProofQuote: question.verbatimProofQuote,
      errorGenomeId: question.errorGenomeId,
      explanation: question.explanation,
    };
  }

  const isNearMiss =
    normCandidate.length >= 4 &&
    normAccepted.some(
      (target) =>
        target.length >= 4 && boundedLevenshtein(normCandidate, target) === 1
    );

  return {
    questionId: question.id,
    questionNumber: question.questionNumber,
    submittedAnswer: submitted,
    isAnswered: true,
    isCorrect: false,
    wordCount,
    maxWords,
    exceededWordLimit: false,
    failureReason: isNearMiss
      ? 'orthography_near_miss'
      : 'wrong_source_or_value',
    expectedPrimaryAnswer,
    sourceTextId: question.sourceTextId,
    verbatimProofQuote: question.verbatimProofQuote,
    errorGenomeId: question.errorGenomeId,
    explanation: question.explanation,
  };
}

export function evaluateOetReadingPartA(
  studio: OetReadingPartAStudioStage,
  answersByQuestionId: Record<string, string>
): OetReadingPartAEvaluationResult {
  let score = 0;
  let wordLimitViolations = 0;
  let inflectionTrapCount = 0;
  let orthographyNearMissCount = 0;
  const itemResults: Record<string, OetReadingPartAItemEvaluation> = {};
  const genomeSet = new Set<OetErrorGenomeId>();

  for (const question of studio.questions) {
    const result = evaluateSingleOetReadingPartAQuestion(
      question,
      answersByQuestionId[question.id]
    );
    itemResults[question.id] = result;
    if (result.isCorrect) {
      score += 1;
    } else {
      genomeSet.add(question.errorGenomeId);
      if (result.failureReason === 'exceeded_word_limit') {
        wordLimitViolations += 1;
      } else if (result.failureReason === 'inflection_or_abbreviation_trap') {
        inflectionTrapCount += 1;
      } else if (result.failureReason === 'orthography_near_miss') {
        orthographyNearMissCount += 1;
      }
    }
  }

  const total = studio.questions.length;
  const scorePct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = scorePct >= studio.passThresholdPct;
  const estimatedScaledScore = mapRawReceptiveToOetScaledScore(score, total);
  const estimatedGrade = mapOetScoreToGrade(estimatedScaledScore);

  return {
    studioKind: 'reading_part_a',
    score,
    total,
    scorePct,
    passed,
    estimatedScaledScore,
    estimatedGrade,
    ahpra360Ready: estimatedScaledScore >= 360,
    gmc350Ready: estimatedScaledScore >= 350,
    wordLimitViolations,
    inflectionTrapCount,
    orthographyNearMissCount,
    itemResults,
    triggeredErrorGenomeIds: Array.from(genomeSet),
  };
}

/**
 * Computes Reading Part A seconds-per-item pacing against the official
 * 15-minute / 20-question (45 seconds/item) AHPRA 360+ benchmark.
 */
export function computePartAPacingMetrics(
  elapsedSeconds: number,
  totalQuestions: number
): OetPartAPacingMetrics {
  const safeTotal =
    Number.isFinite(totalQuestions) && totalQuestions > 0 ? totalQuestions : 20;
  const safeElapsed =
    Number.isFinite(elapsedSeconds) && elapsedSeconds >= 0 ? elapsedSeconds : 0;
  const secondsPerItem = Math.round((safeElapsed / safeTotal) * 10) / 10;
  const meetsAhpra45SecPace = secondsPerItem <= 45;

  let paceVerdictLabel: string;
  if (secondsPerItem <= 38) {
    paceVerdictLabel = 'Fast AHPRA 360+ Clinical Lookup Pace (<= 45s/item)';
  } else if (secondsPerItem <= 45) {
    paceVerdictLabel = 'On-Target AHPRA 360+ Pace (<= 45s/item)';
  } else if (secondsPerItem <= 55) {
    paceVerdictLabel =
      'Slightly Over 45s/item Pace — Enforce 60s Skip-and-Return';
  } else {
    paceVerdictLabel =
      'Over 45s/item Pace — High Risk of Late-Packet Unanswered Blanks';
  }

  return {
    secondsPerItem,
    meetsAhpra45SecPace,
    paceVerdictLabel,
  };
}

export function validateOetReadingPartBCOptionCounts(
  questions: readonly OetReadingPartBCQuestion[]
): { valid: boolean; invalidQuestionIds: string[] } {
  const invalidQuestionIds: string[] = [];
  for (const q of questions) {
    const expectedCount = q.part === 'B' ? 3 : 4;
    if (q.options.length !== expectedCount) {
      invalidQuestionIds.push(q.id);
    }
  }
  return {
    valid: invalidQuestionIds.length === 0,
    invalidQuestionIds,
  };
}

export function evaluateOetReadingPartsBC(
  studio: OetReadingPartsBCStudioStage,
  answersByQuestionId: Record<string, string>
): OetReadingPartsBCEvaluationResult {
  const optionValidation = validateOetReadingPartBCOptionCounts(
    studio.questions
  );
  if (!optionValidation.valid) {
    throw new Error(
      `Invalid OET Reading Parts B/C option counts on questions: ${optionValidation.invalidQuestionIds.join(', ')}`
    );
  }

  let score = 0;
  let partBCorrect = 0;
  let partBTotal = 0;
  let partCCorrect = 0;
  let partCTotal = 0;
  let clinicianKnowledgeOverrideCount = 0;
  const itemResults: Record<string, OetReadingPartBCItemEvaluation> = {};
  const genomeSet = new Set<OetErrorGenomeId>();

  for (const q of studio.questions) {
    if (q.part === 'B') partBTotal += 1;
    else partCTotal += 1;

    const submitted = (answersByQuestionId[q.id] ?? '').trim();
    const isAnswered = submitted.length > 0;
    const isCorrect = isAnswered && submitted === q.correctAnswer;
    const clinicianKnowledgeOverrideTriggered =
      isAnswered &&
      !isCorrect &&
      Boolean(q.clinicianKnowledgeOverrideOption) &&
      submitted === q.clinicianKnowledgeOverrideOption;

    if (isCorrect) {
      score += 1;
      if (q.part === 'B') partBCorrect += 1;
      else partCCorrect += 1;
    } else {
      genomeSet.add(q.errorGenomeId);
      if (clinicianKnowledgeOverrideTriggered) {
        clinicianKnowledgeOverrideCount += 1;
        genomeSet.add('eg_oet_12_stance_reference_trap');
      }
    }

    itemResults[q.id] = {
      questionId: q.id,
      questionNumber: q.questionNumber,
      part: q.part,
      extractId: q.extractId,
      submittedAnswer: submitted,
      isAnswered,
      isCorrect,
      correctAnswer: q.correctAnswer,
      verbatimProofQuote: q.verbatimProofQuote,
      distractorTrapNote: q.distractorTrapNote,
      errorGenomeId: q.errorGenomeId,
      explanation: q.explanation,
      targetParagraphNumber: q.targetParagraphNumber,
      clinicianKnowledgeOverrideTriggered,
    };
  }

  const total = studio.questions.length;
  const scorePct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = scorePct >= studio.passThresholdPct;
  const estimatedScaledScore = mapRawReceptiveToOetScaledScore(score, total);
  const estimatedGrade = mapOetScoreToGrade(estimatedScaledScore);

  return {
    studioKind: 'reading_parts_bc',
    score,
    total,
    scorePct,
    passed,
    partBCorrect,
    partBTotal,
    partCCorrect,
    partCTotal,
    clinicianKnowledgeOverrideCount,
    estimatedScaledScore,
    estimatedGrade,
    ahpra360Ready: estimatedScaledScore >= 360,
    gmc350Ready: estimatedScaledScore >= 350,
    itemResults,
    triggeredErrorGenomeIds: Array.from(genomeSet),
  };
}

/**
 * Pure deterministic verbatim proof-span highlighter (zero regex injection).
 * Splits `text` into segments annotated with every revealed question number
 * whose `verbatimProofQuote` occurs inside `text`.
 */
export function highlightOetProofSpans(
  text: string,
  proofQuotes: ReadonlyArray<{ questionNumber: number; quote: string }>
): OetProofHighlightSegment[] {
  if (!text || proofQuotes.length === 0) {
    return [{ text, matchedQuestionNumbers: [] }];
  }

  const lowerText = text.toLowerCase();
  const spans: Array<{ start: number; end: number; questionNumber: number }> =
    [];

  for (const entry of proofQuotes) {
    const cleanQuote = entry.quote.trim();
    if (!cleanQuote) continue;
    const idx = lowerText.indexOf(cleanQuote.toLowerCase());
    if (idx !== -1) {
      spans.push({
        start: idx,
        end: idx + cleanQuote.length,
        questionNumber: entry.questionNumber,
      });
    }
  }

  if (spans.length === 0) {
    return [{ text, matchedQuestionNumbers: [] }];
  }

  const boundaries = new Set<number>([0, text.length]);
  for (const sp of spans) {
    boundaries.add(sp.start);
    boundaries.add(sp.end);
  }
  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b);

  const segments: OetProofHighlightSegment[] = [];
  for (let i = 0; i < sortedPoints.length - 1; i += 1) {
    const start = sortedPoints[i]!;
    const end = sortedPoints[i + 1]!;
    if (end <= start) continue;

    const matchingNums = Array.from(
      new Set(
        spans
          .filter((sp) => sp.start <= start && sp.end >= end)
          .map((sp) => sp.questionNumber)
      )
    ).sort((a, b) => a - b);

    segments.push({
      text: text.slice(start, end),
      matchedQuestionNumbers: matchingNums,
    });
  }

  return segments;
}
