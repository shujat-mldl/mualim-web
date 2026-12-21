import type { PlacedStageDb } from '../../types/database.ts';

export const PLACEMENT_XP_BONUS = 30;

export type PlacementPromptId = 'p1-everyday' | 'p2-past-event' | 'p3-opinion';

export interface PlacementPromptDefinition {
  id: PlacementPromptId;
  stepNumber: 1 | 2 | 3;
  shortTitle: string;
  stageLabel: 'Foundation' | 'Developing' | 'Intermediate';
  title: string;
  targetDurationLabel: string;
  prompt: string;
  starter: string;
}

export const PLACEMENT_PROMPTS: readonly PlacementPromptDefinition[] = [
  {
    id: 'p1-everyday',
    stepNumber: 1,
    shortTitle: 'Everyday Routine',
    stageLabel: 'Foundation',
    title: 'Foundation — Everyday Campus Routine',
    targetDurationLabel: '15–30 sec',
    prompt:
      'Tell me about a typical morning at your school and one subject or lab activity you enjoy.',
    starter:
      'On a typical school morning, I usually... One activity I enjoy is...',
  },
  {
    id: 'p2-past-event',
    stepNumber: 2,
    shortTitle: 'Past Event',
    stageLabel: 'Developing',
    title: 'Developing — Past-Tense Project Story',
    targetDurationLabel: '20–35 sec',
    prompt:
      'Describe a memorable project, science fair, or teamwork activity at school. Explain what happened step by step and how you contributed.',
    starter:
      'Last term, our group worked on... First, we..., and as a result...',
  },
  {
    id: 'p3-opinion',
    stepNumber: 3,
    shortTitle: 'Clear Opinion',
    stageLabel: 'Intermediate',
    title: 'Intermediate — Structured Opinion & Reasons',
    targetDurationLabel: '25–45 sec',
    prompt:
      'Should schools dedicate at least half of every English period to speaking aloud instead of silent worksheets? Share your view clearly with two supporting reasons.',
    starter:
      'In my view, dedicating half of each period to speaking aloud is essential because... Furthermore, while worksheets...',
  },
] as const;

const VALID_PROMPT_IDS = new Set<string>(PLACEMENT_PROMPTS.map((p) => p.id));

const DISCOURSE_MARKERS: readonly string[] = [
  'because',
  'first',
  'second',
  'however',
  'furthermore',
  'although',
  'therefore',
  'while',
  'for example',
  'as a result',
  'in my view',
  'overall',
];

export interface DevPreviewPlacementState {
  completed: boolean;
  placedStageDb: PlacedStageDb | null;
  xpBonusAwarded: number;
}

const globalForDevPlacement = globalThis as typeof globalThis & {
  __speakupDevPreviewPlacement?: DevPreviewPlacementState;
};

export function getDevPreviewPlacementState(): DevPreviewPlacementState {
  if (!globalForDevPlacement.__speakupDevPreviewPlacement) {
    globalForDevPlacement.__speakupDevPreviewPlacement = {
      completed: false,
      placedStageDb: null,
      xpBonusAwarded: 0,
    };
  }
  return { ...globalForDevPlacement.__speakupDevPreviewPlacement };
}

export function setDevPreviewPlacementState(
  next: Partial<DevPreviewPlacementState>
): DevPreviewPlacementState {
  const current = getDevPreviewPlacementState();
  const updated: DevPreviewPlacementState = {
    completed: next.completed ?? current.completed,
    placedStageDb:
      next.placedStageDb !== undefined
        ? next.placedStageDb
        : current.placedStageDb,
    xpBonusAwarded: next.xpBonusAwarded ?? current.xpBonusAwarded,
  };
  globalForDevPlacement.__speakupDevPreviewPlacement = updated;
  return { ...updated };
}

export function resetDevPreviewPlacementState(): DevPreviewPlacementState {
  const fresh: DevPreviewPlacementState = {
    completed: false,
    placedStageDb: null,
    xpBonusAwarded: 0,
  };
  globalForDevPlacement.__speakupDevPreviewPlacement = fresh;
  return { ...fresh };
}

export interface PlacementPromptResponseInput {
  promptId: string;
  transcript: string;
  verifiedDurationSec: number;
}

export interface PlacementLlmScoresInput {
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  strengthSummary?: string;
  focusNextTip?: string;
}

export interface ComputePlacementInput {
  responses: readonly PlacementPromptResponseInput[];
  llmScores?: PlacementLlmScoresInput | null;
}

export interface PlacementRecommendationResult {
  recommendedStage: PlacedStageDb;
  stageDisplayLabel: 'Foundation' | 'Developing' | 'Intermediate';
  unlockedUnitId: 'u1' | 'u2' | 'u4';
  overallScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  totalVerifiedSec: number;
  totalWords: number;
  uniqueWordCount: number;
  completedPromptsCount: number;
  discourseMarkersMatched: string[];
  strengthSummary: string;
  focusNextTip: string;
  wasCappedBySpeechFloor: boolean;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function extractWords(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g);
  return matches ?? [];
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findMatchedDiscourseMarkers(combinedText: string): string[] {
  const matched: string[] = [];
  for (const marker of DISCOURSE_MARKERS) {
    const pattern = new RegExp(`\\b${escapeRegExp(marker)}\\b`, 'i');
    if (pattern.test(combinedText)) {
      matched.push(marker);
    }
  }
  return matched;
}

export function getUnlockedUnitIdForPlacement(
  stage: PlacedStageDb
): 'u1' | 'u2' | 'u4' {
  if (stage === 'intermediate') return 'u4';
  if (stage === 'developing') return 'u2';
  return 'u1';
}

export function getPlacementStageDisplayLabel(
  stage: PlacedStageDb
): 'Foundation' | 'Developing' | 'Intermediate' {
  if (stage === 'intermediate') return 'Intermediate';
  if (stage === 'developing') return 'Developing';
  return 'Foundation';
}

function buildDefaultStrengthSummary(
  stage: PlacedStageDb,
  discourseMarkersMatched: readonly string[]
): string {
  if (stage === 'intermediate') {
    const markerSnippet =
      discourseMarkersMatched.length > 0
        ? ` using clear signposts like "${discourseMarkersMatched.slice(0, 2).join('" and "')}"`
        : '';
    return `You sustained fluent, organized spoken answers across all three questions${markerSnippet}, showing strong readiness for Intermediate discussion and academic explanation.`;
  }
  if (stage === 'developing') {
    return 'You expressed clear everyday and past-event ideas aloud with steady pacing, showing strong readiness to start at the Developing Stage.';
  }
  return 'You took a confident first step by speaking aloud on microphone — starting at the Foundation Stage will help you build longer, smoother sentences quickly.';
}

function buildDefaultFocusNextTip(
  stage: PlacedStageDb,
  wasCappedBySpeechFloor: boolean
): string {
  if (wasCappedBySpeechFloor) {
    return 'Your ideas were clear — aim to speak a little longer on each question with two supporting details and linking phrases like "because" and "as a result" as you progress.';
  }
  if (stage === 'intermediate') {
    return 'Focus on polishing complex connectors, precise academic vocabulary, and balanced counter-arguments to earn your way into the Advanced Stage.';
  }
  if (stage === 'developing') {
    return 'Focus on consistent past-tense storytelling and linking two reasons smoothly with phrases such as "first", "however", and "as a result".';
  }
  return 'Practice speaking in complete 2–3 sentence turns using familiar school routines and clear verb tenses to build speaking stamina.';
}

/**
 * Pure hybrid spoken placement evaluator with hard deterministic speech floors.
 * Raw LLM scores alone can NEVER place a short or halting response into
 * Developing or Intermediate without meeting verified Whisper duration,
 * word count, unique vocabulary, and prompt-completion floors.
 */
export function computePlacementRecommendation(
  input: ComputePlacementInput
): PlacementRecommendationResult {
  // Deduplicate by valid promptId so duplicate submissions cannot inflate counts
  const deduped = new Map<string, PlacementPromptResponseInput>();
  for (const item of input.responses) {
    if (!VALID_PROMPT_IDS.has(item.promptId)) continue;
    deduped.set(item.promptId, item);
  }

  let totalVerifiedSec = 0;
  let totalWords = 0;
  let completedPromptsCount = 0;
  const uniqueWords = new Set<string>();
  const longUniqueWords = new Set<string>();
  const transcripts: string[] = [];

  for (const response of deduped.values()) {
    const safeSec = Number.isFinite(response.verifiedDurationSec)
      ? Math.max(0, Math.min(120, Math.round(response.verifiedDurationSec)))
      : 0;
    const trimmedTranscript = response.transcript.trim();
    const words = extractWords(trimmedTranscript);

    totalVerifiedSec += safeSec;
    totalWords += words.length;
    if (trimmedTranscript) {
      transcripts.push(trimmedTranscript);
    }

    for (const word of words) {
      uniqueWords.add(word);
      if (word.length >= 6) {
        longUniqueWords.add(word);
      }
    }

    if (words.length >= 5 && safeSec >= 3) {
      completedPromptsCount += 1;
    }
  }

  const uniqueWordCount = uniqueWords.size;
  const combinedTranscript = transcripts.join(' ');
  const discourseMarkersMatched =
    findMatchedDiscourseMarkers(combinedTranscript);

  // Deterministic speech-output subscores (0..92)
  const hasSpokenOutput = totalWords > 0 && totalVerifiedSec > 0;
  const detFluency = hasSpokenOutput
    ? clampScore(
        Math.min(
          92,
          Math.min(55, (totalVerifiedSec / 54) * 55) +
            Math.min(30, (totalWords / 100) * 30) +
            completedPromptsCount * 5
        )
      )
    : 0;

  const detGrammar = hasSpokenOutput
    ? clampScore(
        Math.min(
          92,
          (completedPromptsCount >= 1 ? 16 : 6) +
            Math.min(44, (totalWords / 90) * 44) +
            completedPromptsCount * 6 +
            Math.min(18, discourseMarkersMatched.length * 6)
        )
      )
    : 0;

  const detVocabulary = hasSpokenOutput
    ? clampScore(
        Math.min(
          92,
          (completedPromptsCount >= 1 ? 14 : 5) +
            Math.min(58, (uniqueWordCount / 55) * 58) +
            Math.min(20, (longUniqueWords.size / 14) * 20)
        )
      )
    : 0;

  let fluencyScore = detFluency;
  let grammarScore = detGrammar;
  let vocabularyScore = detVocabulary;

  if (input.llmScores) {
    const llmFluency = clampScore(input.llmScores.fluencyScore);
    const llmGrammar = clampScore(input.llmScores.grammarScore);
    const llmVocabulary = clampScore(input.llmScores.vocabularyScore);

    fluencyScore = clampScore(llmFluency * 0.6 + detFluency * 0.4);
    grammarScore = clampScore(llmGrammar * 0.6 + detGrammar * 0.4);
    vocabularyScore = clampScore(llmVocabulary * 0.6 + detVocabulary * 0.4);
  }

  const overallScore = clampScore(
    (fluencyScore + grammarScore + vocabularyScore) / 3
  );

  // Hard deterministic speech floors (Anti-Overplacement Guard)
  const meetsIntermediateFloor =
    completedPromptsCount === 3 &&
    totalVerifiedSec >= 45 &&
    totalWords >= 85 &&
    uniqueWordCount >= 45 &&
    overallScore >= 76;

  const meetsDevelopingFloor =
    completedPromptsCount >= 2 &&
    totalVerifiedSec >= 24 &&
    totalWords >= 42 &&
    uniqueWordCount >= 24 &&
    overallScore >= 52;

  let recommendedStage: PlacedStageDb = 'foundation';
  if (meetsIntermediateFloor) {
    recommendedStage = 'intermediate';
  } else if (meetsDevelopingFloor) {
    recommendedStage = 'developing';
  }

  const scoreImpliedStage: PlacedStageDb =
    overallScore >= 76
      ? 'intermediate'
      : overallScore >= 52
        ? 'developing'
        : 'foundation';

  const rankOf = (s: PlacedStageDb) =>
    s === 'intermediate' ? 2 : s === 'developing' ? 1 : 0;
  const wasCappedBySpeechFloor =
    rankOf(recommendedStage) < rankOf(scoreImpliedStage);

  const customStrength = input.llmScores?.strengthSummary?.trim().slice(0, 280);
  const customFocusTip = input.llmScores?.focusNextTip?.trim().slice(0, 280);

  return {
    recommendedStage,
    stageDisplayLabel: getPlacementStageDisplayLabel(recommendedStage),
    unlockedUnitId: getUnlockedUnitIdForPlacement(recommendedStage),
    overallScore,
    fluencyScore,
    grammarScore,
    vocabularyScore,
    totalVerifiedSec,
    totalWords,
    uniqueWordCount,
    completedPromptsCount,
    discourseMarkersMatched,
    strengthSummary:
      customStrength ||
      buildDefaultStrengthSummary(recommendedStage, discourseMarkersMatched),
    focusNextTip:
      customFocusTip ||
      buildDefaultFocusNextTip(recommendedStage, wasCappedBySpeechFloor),
    wasCappedBySpeechFloor,
  };
}
