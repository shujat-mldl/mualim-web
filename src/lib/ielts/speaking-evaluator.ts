import type { IeltsSpeakingPartFocus } from '../../types/ielts.ts';
import { roundIeltsOverallBand } from './band-math.ts';
import {
  isPlausibleIeltsWordToken,
  scanIeltsContrastiveGrammar,
  type IeltsContrastiveSlipMatch,
} from './writing-evaluator.ts';

/**
 * Pure, zero-corpus, client-safe IELTS Speaking telemetry scanner, official
 * 4-criterion (FC · LR · GRA · P) ceiling enforcer, and deterministic rubric
 * fallback scorer.
 */

export const MEMORIZED_SPEAKING_CLICHE_WATCHLIST = [
  'every coin has two sides',
  'burn the midnight oil',
  'sword of damocles',
  'double-edged sword',
  'in a nutshell',
  'last but not least',
  'nowadays in this modern era',
  'from the bottom of my heart',
] as const;

export const SPEAKING_DISCOURSE_MARKERS = [
  'because',
  'although',
  'whereas',
  'for instance',
  'specifically',
  'however',
  'actually',
  'tend to',
] as const;

export interface IeltsSpeakingPromptResponseInput {
  promptId: string;
  partLabel: 'part1' | 'part2' | 'part3';
  promptText: string;
  transcript: string;
  durationSec: number;
  inputMode: 'voice' | 'typed_quiet_lab';
  phonationRatio?: number;
  longPauseCount?: number;
}

export interface IeltsSpeakingTelemetryScan {
  totalWords: number;
  validWords: number;
  gibberishWords: number;
  isNonAttemptOrSilence: boolean;
  totalDurationSec: number;
  estimatedWpm: number | null;
  promptCount: number;
  answeredPromptCount: number;
  averageWordsPerPrompt: number;
  shortClippedAnswerCount: number;
  part2DurationUnderRun: boolean;
  memorizedClichesFound: string[];
  discourseMarkersFound: string[];
  subordinateClauseSignals: number;
  voiceRecordedCount: number;
  meanPhonationRatio: number | null;
  totalLongPauses: number;
  contrastiveSlips: IeltsContrastiveSlipMatch[];
  doubleConjunctionCount: number;
  valencySlipCount: number;
}

export interface IeltsSpeakingEvaluationResult {
  criteria: Record<'FC' | 'LR' | 'GRA' | 'P', { band: number; note: string }>;
  overallBand: number;
  passed: boolean;
  graderMode: 'groq_rubric' | 'deterministic_fallback';
  telemetry: IeltsSpeakingTelemetryScan;
  strengths: string[];
  upgradeActions: string[];
  ceilingAppliedReasons: string[];
}

const SUBORDINATE_SIGNAL_REGEX =
  /\b(because|although|though|even though|whereas|while|whenever|unless|if|which|who|whose|since|so that|before|after)\b/gi;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getClippedWordFloor(partLabel: 'part1' | 'part2' | 'part3'): number {
  if (partLabel === 'part2') return 110;
  if (partLabel === 'part3') return 28;
  return 18;
}

function tokenizeLower(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Scans all Speaking prompt responses for expansion length, speaking rate (WPM),
 * Part 2 duration compliance, memorized cliché traps, natural discourse markers,
 * subordination range, and live voice recording verification.
 */
export function scanIeltsSpeakingSubmission(params: {
  partFocus: IeltsSpeakingPartFocus;
  responses: readonly IeltsSpeakingPromptResponseInput[];
}): IeltsSpeakingTelemetryScan {
  const { partFocus, responses } = params;
  const promptCount = responses.length;

  let totalWords = 0;
  let validWords = 0;
  let gibberishWords = 0;
  let totalDurationSec = 0;
  let answeredPromptCount = 0;
  let shortClippedAnswerCount = 0;
  let voiceRecordedCount = 0;
  let phonationSum = 0;
  let phonationSampleCount = 0;
  let totalLongPauses = 0;

  const part2Responses: Array<{ words: number; durationSec: number }> = [];
  const nonSilentTranscripts: string[] = [];

  for (const resp of responses) {
    const isSilentVoice =
      resp.inputMode === 'voice' &&
      typeof resp.phonationRatio === 'number' &&
      Number.isFinite(resp.phonationRatio) &&
      resp.phonationRatio < 0.02;

    const rawTokens = isSilentVoice
      ? []
      : resp.transcript.trim()
        ? resp.transcript.trim().split(/\s+/u).filter(Boolean)
        : [];
    const words = rawTokens.length;
    let respValidWords = 0;
    let respGibberishWords = 0;
    for (const tok of rawTokens) {
      if (isPlausibleIeltsWordToken(tok)) {
        respValidWords += 1;
      } else {
        respGibberishWords += 1;
      }
    }

    const safeDur =
      !isSilentVoice &&
      Number.isFinite(resp.durationSec) &&
      resp.durationSec > 0
        ? Math.round(resp.durationSec)
        : 0;

    totalWords += words;
    validWords += respValidWords;
    gibberishWords += respGibberishWords;

    if (words > 0) {
      nonSilentTranscripts.push(resp.transcript);
      answeredPromptCount += 1;
      totalDurationSec += safeDur;
      if (resp.inputMode === 'voice') {
        voiceRecordedCount += 1;
        if (
          typeof resp.phonationRatio === 'number' &&
          Number.isFinite(resp.phonationRatio) &&
          resp.phonationRatio >= 0 &&
          resp.phonationRatio <= 1
        ) {
          phonationSum += resp.phonationRatio;
          phonationSampleCount += 1;
        }
        if (
          typeof resp.longPauseCount === 'number' &&
          Number.isFinite(resp.longPauseCount) &&
          resp.longPauseCount > 0
        ) {
          totalLongPauses += Math.floor(resp.longPauseCount);
        }
      }
      if (respValidWords < getClippedWordFloor(resp.partLabel)) {
        shortClippedAnswerCount += 1;
      }
    }

    if (resp.partLabel === 'part2') {
      part2Responses.push({ words: respValidWords, durationSec: safeDur });
    }
  }

  const isNonAttemptOrSilence =
    answeredPromptCount === 0 ||
    validWords === 0 ||
    (totalWords > 0 && validWords / totalWords < 0.5) ||
    (validWords < 3 && gibberishWords > 0);

  const requiresPart2 =
    partFocus === 'part2_long_turn' || partFocus === 'full_3_part_simulation';
  let part2DurationUnderRun = false;
  if (requiresPart2) {
    if (part2Responses.length === 0) {
      part2DurationUnderRun = true;
    } else {
      part2DurationUnderRun = part2Responses.some(
        (entry) =>
          (entry.durationSec > 0 && entry.durationSec < 75) ||
          entry.words < 110
      );
    }
  }

  const combinedText = nonSilentTranscripts.join(' ');

  const memorizedClichesFound: string[] = [];
  for (const cliche of MEMORIZED_SPEAKING_CLICHE_WATCHLIST) {
    const pattern =
      cliche === 'burn the midnight oil'
        ? /\bburn(?:s|ed|ing)?\s+the\s+midnight\s+oil\b/i
        : new RegExp(`\\b${escapeRegExp(cliche)}\\b`, 'i');
    if (pattern.test(combinedText)) {
      memorizedClichesFound.push(cliche);
    }
  }

  const discourseMarkersFound: string[] = [];
  for (const marker of SPEAKING_DISCOURSE_MARKERS) {
    const pattern = new RegExp(`\\b${escapeRegExp(marker)}\\b`, 'i');
    if (pattern.test(combinedText)) {
      discourseMarkersFound.push(marker);
    }
  }

  const subordinateMatches = combinedText.match(SUBORDINATE_SIGNAL_REGEX) ?? [];
  const subordinateClauseSignals = subordinateMatches.length;

  const contrastiveSlips = scanIeltsContrastiveGrammar(combinedText);
  const doubleConjunctionCount = contrastiveSlips.filter(
    (s) => s.category === 'double_conjunction'
  ).length;
  const valencySlipCount = contrastiveSlips.filter(
    (s) => s.category === 'verb_preposition_valency'
  ).length;

  const estimatedWpm =
    totalDurationSec >= 8 && totalWords > 0
      ? Math.round((totalWords / totalDurationSec) * 60)
      : null;

  const averageWordsPerPrompt =
    promptCount > 0 ? Math.round(totalWords / promptCount) : 0;

  const meanPhonationRatio =
    phonationSampleCount > 0
      ? Number((phonationSum / phonationSampleCount).toFixed(3))
      : null;

  return {
    totalWords,
    validWords,
    gibberishWords,
    isNonAttemptOrSilence,
    totalDurationSec,
    estimatedWpm,
    promptCount,
    answeredPromptCount,
    averageWordsPerPrompt,
    shortClippedAnswerCount,
    part2DurationUnderRun,
    memorizedClichesFound,
    discourseMarkersFound,
    subordinateClauseSignals,
    voiceRecordedCount,
    meanPhonationRatio,
    totalLongPauses,
    contrastiveSlips,
    doubleConjunctionCount,
    valencySlipCount,
  };
}

/**
 * Clamps a numeric Speaking band to [min, max] in 0.5-band increments.
 */
export function clampSpeakingHalfBand(
  value: number,
  min = 0.0,
  max = 9.0
): number {
  if (!Number.isFinite(value)) return min;
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 2) / 2;
}

/**
 * Computes official IELTS Speaking overall band from the 4 equal criteria
 * (FC, LR, GRA, P) rounded to the nearest 0.5 step.
 */
export function computeIeltsSpeakingCriterionBand(
  fc: number,
  lr: number,
  gra: number,
  p: number
): number {
  const safeFc = clampSpeakingHalfBand(fc);
  const safeLr = clampSpeakingHalfBand(lr);
  const safeGra = clampSpeakingHalfBand(gra);
  const safeP = clampSpeakingHalfBand(p);
  return clampSpeakingHalfBand(
    roundIeltsOverallBand([safeFc, safeLr, safeGra, safeP]).overallBand
  );
}

/**
 * Authoritatively enforces official IELTS Speaking ceilings on top of raw
 * deterministic or Groq LLM 4-criterion bands.
 */
export function enforceIeltsSpeakingRubricCeilings(
  rawCriteria: { FC: number; LR: number; GRA: number; P: number },
  scan: IeltsSpeakingTelemetryScan
): {
  criteria: { FC: number; LR: number; GRA: number; P: number };
  overallBand: number;
  ceilingAppliedReasons: string[];
} {
  if (
    scan.isNonAttemptOrSilence ||
    scan.validWords === 0 ||
    scan.answeredPromptCount === 0
  ) {
    return {
      criteria: { FC: 0.0, LR: 0.0, GRA: 0.0, P: 0.0 },
      overallBand: 0.0,
      ceilingAppliedReasons: [
        'Official IELTS Speaking Band 0.0: no assessable spoken English was detected (silent recording, unanswered questions, or unintelligible input).',
      ],
    };
  }

  let FC = clampSpeakingHalfBand(rawCriteria.FC);
  let LR = clampSpeakingHalfBand(rawCriteria.LR);
  let GRA = clampSpeakingHalfBand(rawCriteria.GRA);
  let P = clampSpeakingHalfBand(rawCriteria.P);
  const ceilingAppliedReasons: string[] = [];

  if (scan.validWords <= 5) {
    FC = Math.min(FC, 1.0);
    LR = Math.min(LR, 1.0);
    GRA = Math.min(GRA, 1.0);
    P = Math.min(P, 1.0);
    ceilingAppliedReasons.push(
      `Isolated fragment (${scan.validWords} valid word${scan.validWords === 1 ? '' : 's'}): all Speaking criteria are capped at Band 1.0.`
    );
  } else if (scan.validWords <= 11) {
    FC = Math.min(FC, 2.0);
    LR = Math.min(LR, 2.5);
    GRA = Math.min(GRA, 2.0);
    P = Math.min(P, 2.5);
    ceilingAppliedReasons.push(
      `Minimal utterance (${scan.validWords} valid words): FC/GRA capped at Band 2.0 and LR/P capped at Band 2.5.`
    );
  } else if (scan.validWords <= 24) {
    FC = Math.min(FC, 3.5);
    LR = Math.min(LR, 4.0);
    GRA = Math.min(GRA, 4.0);
    P = Math.min(P, 4.5);
    ceilingAppliedReasons.push(
      `Very brief responses (${scan.validWords} valid words): FC capped at Band 3.5, LR/GRA at Band 4.0, and P at Band 4.5.`
    );
  } else if (
    scan.validWords < 45 &&
    (scan.promptCount > 1 || scan.shortClippedAnswerCount > 0)
  ) {
    FC = Math.min(FC, 4.5);
    LR = Math.min(LR, 5.0);
    GRA = Math.min(GRA, 5.0);
    ceilingAppliedReasons.push(
      `Under-expanded responses (${scan.validWords} valid words): FC capped at Band 4.5 and LR/GRA capped at Band 5.0.`
    );
  }

  if (scan.promptCount > 0 && scan.answeredPromptCount < scan.promptCount) {
    FC = Math.min(FC, 5.5);
    ceilingAppliedReasons.push(
      `Unanswered questions (${scan.answeredPromptCount}/${scan.promptCount} completed): Fluency & Coherence (FC) is capped at Band 5.5.`
    );
  }

  const mostlyClipped =
    scan.promptCount > 0 && scan.shortClippedAnswerCount > scan.promptCount / 2;
  if (scan.validWords < 45 || mostlyClipped) {
    FC = Math.min(FC, 5.5);
    LR = Math.min(LR, 6.0);
    GRA = Math.min(GRA, 6.0);
    if (scan.validWords > 24) {
      ceilingAppliedReasons.push(
        `Under-expanded responses (${scan.validWords} total words, ${scan.shortClippedAnswerCount} clipped answers): FC capped at Band 5.5 and LR/GRA capped at Band 6.0.`
      );
    }
  }

  if (scan.part2DurationUnderRun) {
    FC = Math.min(FC, 6.0);
    ceilingAppliedReasons.push(
      'Part 2 Long Turn under-run (below 75 seconds or 110 words): Fluency & Coherence (FC) is capped at Band 6.0.'
    );
  }

  if (scan.memorizedClichesFound.length >= 2) {
    LR = Math.min(LR, 6.0);
    ceilingAppliedReasons.push(
      `Memorized cliché overuse (${scan.memorizedClichesFound.join(', ')}): Lexical Resource (LR) is capped at Band 6.0.`
    );
  }

  if (scan.voiceRecordedCount === 0) {
    P = Math.min(P, 6.0);
    ceilingAppliedReasons.push(
      'Quiet-Lab typed mode: Pronunciation (P) is provisionally capped at Band 6.0 until a live voice recording is submitted.'
    );
  }

  if (
    scan.voiceRecordedCount > 0 &&
    scan.meanPhonationRatio !== null &&
    scan.totalDurationSec >= 12 &&
    (scan.meanPhonationRatio < 0.46 || scan.totalLongPauses >= 5)
  ) {
    FC = Math.min(FC, 6.0);
    P = Math.min(P, 6.0);
    ceilingAppliedReasons.push(
      `Acoustic speech-continuity alert (phonation ratio ${Math.round(scan.meanPhonationRatio * 100)}%, ${scan.totalLongPauses} long pause(s) > 650ms): Fluency & Coherence (FC) and Pronunciation (P) are capped at Band 6.0.`
    );
  }

  if (scan.doubleConjunctionCount >= 2 || scan.contrastiveSlips.length >= 3) {
    GRA = Math.min(GRA, 6.0);
    ceilingAppliedReasons.push(
      `Recurring spoken clause-conjunction or contrastive grammar slips (${scan.contrastiveSlips
        .slice(0, 3)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}): Grammatical Range & Accuracy (GRA) is capped at Band 6.0.`
    );
  } else if (
    scan.doubleConjunctionCount >= 1 ||
    scan.contrastiveSlips.length >= 2
  ) {
    GRA = Math.min(GRA, 6.5);
    ceilingAppliedReasons.push(
      `Spoken contrastive grammar slips (${scan.contrastiveSlips
        .slice(0, 2)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}): Grammatical Range & Accuracy (GRA) is capped at Band 6.5 until error-free complex clauses predominate.`
    );
  }

  if (scan.valencySlipCount >= 2) {
    LR = Math.min(LR, 6.5);
    ceilingAppliedReasons.push(
      `Repeated verb-preposition collocation slips (${scan.contrastiveSlips
        .filter((s) => s.category === 'verb_preposition_valency')
        .slice(0, 2)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}): Lexical Resource (LR) is capped at Band 6.5.`
    );
  }

  const overallBand = computeIeltsSpeakingCriterionBand(FC, LR, GRA, P);

  return {
    criteria: { FC, LR, GRA, P },
    overallBand,
    ceilingAppliedReasons,
  };
}

/**
 * Deterministic 4-criterion IELTS Speaking fallback scorer used offline or when
 * Groq LLM failover is unavailable.
 */
export function buildDeterministicIeltsSpeakingEvaluation(params: {
  partFocus: IeltsSpeakingPartFocus;
  responses: readonly IeltsSpeakingPromptResponseInput[];
  rubricFocusNotes: Record<'FC' | 'LR' | 'GRA' | 'P', string>;
}): IeltsSpeakingEvaluationResult {
  const scan = scanIeltsSpeakingSubmission({
    partFocus: params.partFocus,
    responses: params.responses,
  });

  if (scan.isNonAttemptOrSilence || scan.validWords === 0) {
    return {
      criteria: {
        FC: {
          band: 0.0,
          note: 'No assessable spoken English was captured. Check your microphone and speak full sentences to receive a Fluency & Coherence rating.',
        },
        LR: {
          band: 0.0,
          note: 'No valid spoken English vocabulary was detected in this submission.',
        },
        GRA: {
          band: 0.0,
          note: 'No spoken sentence structures were detected for grammatical evaluation.',
        },
        P: {
          band: 0.0,
          note: 'No voiced speech signal was captured for Pronunciation assessment.',
        },
      },
      overallBand: 0.0,
      passed: false,
      graderMode: 'deterministic_fallback',
      telemetry: scan,
      strengths: [
        'No assessable spoken English was captured in this submission.',
      ],
      upgradeActions: [
        'Verify your headset microphone is unmuted and speak clearly in English rather than remaining silent.',
        'Answer each examiner question with 3 connected sentences (Direct Anchor -> Specific Reason -> Concrete Example).',
        'Review the Band 8.0 spoken exemplar before recording your next attempt.',
      ],
      ceilingAppliedReasons: [
        'Official IELTS Speaking Band 0.0: no assessable spoken English was detected (silent recording, unanswered questions, or unintelligible input).',
      ],
    };
  }

  const combinedText = params.responses
    .filter(
      (r) =>
        !(
          r.inputMode === 'voice' &&
          typeof r.phonationRatio === 'number' &&
          Number.isFinite(r.phonationRatio) &&
          r.phonationRatio < 0.02
        )
    )
    .map((r) => r.transcript)
    .join(' ');
  const tokens = tokenizeLower(combinedText).filter((t) =>
    isPlausibleIeltsWordToken(t)
  );
  const uniqueRatio =
    tokens.length > 0 ? new Set(tokens).size / tokens.length : 0;
  const longerWordsRatio =
    tokens.length > 0
      ? tokens.filter((t) => t.length >= 7).length / tokens.length
      : 0;

  const isSingleUnclippedPrompt =
    scan.promptCount === 1 &&
    scan.shortClippedAnswerCount === 0 &&
    scan.validWords >= 25;
  const baseScale =
    scan.validWords <= 5
      ? 1.0
      : scan.validWords <= 11
        ? 2.0
        : scan.validWords <= 24
          ? 3.5
          : scan.validWords < 45 && !isSingleUnclippedPrompt
            ? 4.5
            : 5.5;

  // Baseline FC
  let rawFC = baseScale;
  if (
    scan.validWords >= 25 &&
    scan.answeredPromptCount === scan.promptCount &&
    scan.promptCount > 0
  ) {
    rawFC += 0.5;
  }
  if (scan.averageWordsPerPrompt >= 24 && scan.shortClippedAnswerCount === 0) {
    rawFC += 0.5;
  }
  if (scan.averageWordsPerPrompt >= 36 && scan.discourseMarkersFound.length >= 2) {
    rawFC += 0.5;
  }
  if (scan.discourseMarkersFound.length >= 4 && !scan.part2DurationUnderRun) {
    rawFC += 0.5;
  }
  if (
    scan.validWords >= 25 &&
    scan.meanPhonationRatio !== null &&
    scan.meanPhonationRatio >= 0.64 &&
    scan.totalLongPauses <= 2
  ) {
    rawFC += 0.5;
  }

  // Baseline LR (require >= 30 valid words before lexical variety bonuses)
  let rawLR = baseScale;
  if (scan.validWords >= 30) {
    if (uniqueRatio >= 0.48) rawLR += 0.5;
    if (uniqueRatio >= 0.56) rawLR += 0.5;
    if (longerWordsRatio >= 0.16) rawLR += 0.5;
    if (longerWordsRatio >= 0.24 && scan.memorizedClichesFound.length === 0) {
      rawLR += 0.5;
    }
  }

  // Baseline GRA
  let rawGRA = baseScale;
  if (scan.validWords >= 20) {
    if (scan.subordinateClauseSignals >= 2) rawGRA += 0.5;
    if (scan.subordinateClauseSignals >= 5) rawGRA += 0.5;
    if (scan.subordinateClauseSignals >= 8 && scan.validWords >= 90) {
      rawGRA += 0.5;
    }
  }

  // Baseline P
  let rawP =
    scan.voiceRecordedCount > 0 && (scan.validWords >= 45 || isSingleUnclippedPrompt)
      ? 6.0
      : baseScale;
  if (
    scan.validWords >= 25 &&
    scan.voiceRecordedCount === scan.promptCount &&
    scan.promptCount > 0
  ) {
    rawP += 0.5;
  }
  if (
    scan.validWords >= 25 &&
    scan.voiceRecordedCount > 0 &&
    scan.estimatedWpm !== null &&
    scan.estimatedWpm >= 100 &&
    scan.estimatedWpm <= 175
  ) {
    rawP += 0.5;
  }
  if (
    scan.voiceRecordedCount > 0 &&
    scan.totalDurationSec >= 35 &&
    scan.shortClippedAnswerCount === 0
  ) {
    rawP += 0.5;
  }
  if (
    scan.validWords >= 25 &&
    scan.meanPhonationRatio !== null &&
    scan.meanPhonationRatio >= 0.64 &&
    scan.totalLongPauses <= 2
  ) {
    rawP += 0.5;
  }

  const enforced = enforceIeltsSpeakingRubricCeilings(
    { FC: rawFC, LR: rawLR, GRA: rawGRA, P: rawP },
    scan
  );
  const { FC, LR, GRA, P } = enforced.criteria;

  const fcNote =
    scan.answeredPromptCount < scan.promptCount
      ? `Complete all ${scan.promptCount} questions (${scan.answeredPromptCount} answered) to unlock full Fluency & Coherence credit.`
      : scan.shortClippedAnswerCount > 0
        ? `${scan.shortClippedAnswerCount} response(s) were short/clipped. Expand each answer using the 3-Sentence Arc (Direct Anchor -> Reason -> Micro-Example).`
        : `Consistent turn development (${scan.averageWordsPerPrompt} words/question avg, ${scan.discourseMarkersFound.length} natural discourse signals). ${params.rubricFocusNotes.FC}`;

  const lrNote =
    scan.memorizedClichesFound.length > 0
      ? `Avoid memorized clichés (${scan.memorizedClichesFound.join(', ')}); substitute natural everyday collocations instead.`
      : enforced.overallBand < 5.0
        ? `Spoken output (${scan.validWords} valid words) is too brief to evidence Band 5.0+ lexical flexibility. Extend each answer with specific topic vocabulary.`
        : `Clean conversational lexical range (${Math.round(uniqueRatio * 100)}% unique tokens) with zero rehearsed clichés detected. ${params.rubricFocusNotes.LR}`;

  const graNote =
    scan.contrastiveSlips.length > 0
      ? `Spoken contrastive grammar fix needed for "${scan.contrastiveSlips[0]!.matchedText}": ${scan.contrastiveSlips[0]!.fixHint}`
      : scan.subordinateClauseSignals >= 4
        ? `Good mix of complex clauses (${scan.subordinateClauseSignals} subordination signals detected). Keep verb tenses consistent across personal examples.`
        : `Blend more contrastive and causal clauses ("whereas", "whenever", "although", "because") into your spoken explanations. ${params.rubricFocusNotes.GRA}`;

  const pNote =
    scan.voiceRecordedCount === 0
      ? 'Quiet-Lab typed fallback used: Pronunciation (P) is provisionally capped at Band 6.0. Record live voice responses with your headset to unlock Band 6.5+ Pronunciation evaluation.'
      : scan.meanPhonationRatio !== null &&
          (scan.meanPhonationRatio < 0.46 || scan.totalLongPauses >= 5)
        ? `Acoustic VAD detected low speech continuity (${Math.round(scan.meanPhonationRatio * 100)}% phonation, ${scan.totalLongPauses} long pauses > 650ms). Shadow the 0.85x Calm spoken exemplar to link clauses cleanly without mid-phrase stalls.`
        : scan.meanPhonationRatio !== null
          ? `Live voice captured (${scan.voiceRecordedCount}/${scan.promptCount} recorded, ${Math.round(scan.meanPhonationRatio * 100)}% speech continuity${scan.estimatedWpm !== null ? `, ~${scan.estimatedWpm} WPM` : ''}). Sustain steady thought-group rhythm and contrastive word stress.`
          : scan.estimatedWpm !== null
            ? `Live voice responses captured (${scan.voiceRecordedCount}/${scan.promptCount} recorded, ~${scan.estimatedWpm} WPM). Keep grouping phrases into natural thought chunks with clear word stress.`
            : `Live voice responses captured (${scan.voiceRecordedCount}/${scan.promptCount} recorded). Sustain smooth thought-group chunking and natural rising-falling intonation.`;

  const strengths: string[] = [];
  if (scan.answeredPromptCount === scan.promptCount && scan.promptCount > 0) {
    strengths.push(
      `Answered all ${scan.promptCount} examiner questions (${scan.totalWords} total spoken words).`
    );
  }
  if (scan.memorizedClichesFound.length === 0 && scan.totalWords >= 30) {
    strengths.push(
      'Kept phrasing natural and authentic with zero memorized coaching clichés.'
    );
  }
  if (scan.discourseMarkersFound.length >= 2) {
    strengths.push(
      `Used natural conversational connectors (${scan.discourseMarkersFound.slice(0, 4).join(', ')}) to link ideas.`
    );
  }
  if (scan.voiceRecordedCount > 0) {
    strengths.push(
      `Recorded ${scan.voiceRecordedCount} live voice response(s) for active pronunciation practice.`
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      enforced.overallBand < 5.0
        ? `Captured ${scan.validWords} valid spoken word${scan.validWords === 1 ? '' : 's'} — expand each question into 3 full connected sentences to build a Band 6.0+ profile.`
        : 'Completed an initial speaking rehearsal ready for targeted 3-sentence expansion.'
    );
  }

  const upgradeActions: string[] = [];
  if (scan.contrastiveSlips.length > 0) {
    for (const slip of scan.contrastiveSlips.slice(0, 2)) {
      upgradeActions.push(
        `Repair spoken phrasing "${slip.matchedText}": ${slip.fixHint}`
      );
    }
  }
  if (
    scan.voiceRecordedCount > 0 &&
    scan.meanPhonationRatio !== null &&
    (scan.meanPhonationRatio < 0.46 || scan.totalLongPauses >= 5)
  ) {
    upgradeActions.push(
      `Reduce mid-clause hesitation bursts (${scan.totalLongPauses} pauses > 650ms, ${Math.round(scan.meanPhonationRatio * 100)}% continuity) by shadowing the 0.85x Calm Band 8.0 spoken exemplar in complete thought groups.`
    );
  }
  if (scan.shortClippedAnswerCount > 0 || scan.totalWords < 60) {
    upgradeActions.push(
      'Extend every Part 1 answer to 3 connected sentences (25–45 words): Direct Anchor -> Specific Reason -> Concrete Personal Micro-Example.'
    );
  }
  if (scan.memorizedClichesFound.length > 0) {
    upgradeActions.push(
      `Replace flagged clichés (${scan.memorizedClichesFound.join(', ')}) with natural spoken collocations like "uninterrupted stretch" or "mental reset".`
    );
  }
  if (scan.voiceRecordedCount === 0) {
    upgradeActions.push(
      'Switch from Quiet-Lab typed mode to live microphone capture on at least one question so Pronunciation (P) can rise above Band 6.0.'
    );
  }
  if (scan.part2DurationUnderRun) {
    upgradeActions.push(
      'Use all 4 temporal spine beats during your Part 2 Cue Card so your uninterrupted monologue sustains 90–120 seconds (130+ words).'
    );
  }
  if (scan.subordinateClauseSignals < 4) {
    upgradeActions.push(
      'Add contrastive connectors ("whereas", "although", "whenever") between your reason and example to lift Grammatical Range (GRA).'
    );
  }
  while (upgradeActions.length < 3) {
    const defaults = [
      'Pause briefly at natural clause boundaries (thought groups) rather than mid-phrase to sharpen Pronunciation rhythm.',
      'Ground abstract habits with one brief concrete time anchor ("last Tuesday", "during exam week") to make answers sound effortless.',
      'Re-listen to the examiner question audio and practice starting your direct answer within one calm beat.',
    ];
    upgradeActions.push(defaults[upgradeActions.length] ?? defaults[0]!);
  }

  const passed =
    enforced.overallBand >= 6.0 &&
    scan.promptCount > 0 &&
    scan.answeredPromptCount === scan.promptCount;

  return {
    criteria: {
      FC: { band: FC, note: fcNote },
      LR: { band: LR, note: lrNote },
      GRA: { band: GRA, note: graNote },
      P: { band: P, note: pNote },
    },
    overallBand: enforced.overallBand,
    passed,
    graderMode: 'deterministic_fallback',
    telemetry: scan,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    ceilingAppliedReasons: enforced.ceilingAppliedReasons,
  };
}
