import type { TtsVoice } from '../groq/schemas.ts';
import { matchSpokenVocabularyWord } from '../speaking/helpers.ts';
import { resolveDialogueVoicesForTurns } from '../speech/normalize-tts.ts';
import type {
  CurriculumLesson,
  CurriculumUnit,
  ProficiencyStage,
} from '../../types/domain.ts';

export interface ListeningQuestTurn {
  speaker: string;
  line: string;
  highlight: string;
  urduGloss: string;
  voice: TtsVoice;
}

export interface ListeningComprehensionQuestion {
  id: 'lq1' | 'lq2';
  prompt: string;
  opts: [string, string, string];
  ans: string;
  explanation: string;
}

export interface ListeningQuestItem {
  questId: string;
  unitId: string;
  unitOrderIndex: number;
  stage: ProficiencyStage;
  questNumberInUnit: 1 | 2;
  title: string;
  setting: string;
  goalSummary: string;
  speakers: string[];
  turns: ListeningQuestTurn[];
  comprehensionQs: [
    ListeningComprehensionQuestion,
    ListeningComprehensionQuestion,
  ];
  summaryPrompt: string;
  targetKeywords: string[];
}

export interface ListeningUnitQuestsSummary {
  id: string;
  orderIndex: number;
  stage: ProficiencyStage;
  title: string;
  focusSkills: string;
  quests: ListeningQuestItem[];
}

export interface ListeningSummaryCheckItem {
  id: 'sec' | 'words' | 'kw';
  label: string;
  met: boolean;
}

export interface ListeningSummaryMasteryEvaluation {
  passed: boolean;
  wordCount: number;
  matchedKeywords: string[];
  checks: ListeningSummaryCheckItem[];
  coachingHint: string | null;
}

export const LISTENING_SUMMARY_MIN_SEC = 6;
export const LISTENING_SUMMARY_MIN_WORDS = 10;

const MAX_OPTION_CHARS = 150;

function truncateAtWordBoundary(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace >= Math.floor(maxChars * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${base.replace(/[,;:\s]+$/, '')}…`;
}

function cleanGoalText(rawGoal: string, fallback: string): string {
  const source = (rawGoal.trim() || fallback.trim())
    .replace(/\u202f/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/,?\s*(?:using|incorporating|weaving in)\s+["“].*$/i, '')
    .replace(/[,;:\s]+$/, '')
    .trim();

  if (!source) {
    return 'Reach a clear, practical agreement with the speaking partner.';
  }

  const capitalized = source.charAt(0).toUpperCase() + source.slice(1);
  const bounded = truncateAtWordBoundary(capitalized, MAX_OPTION_CHARS);
  if (/[.?!…]$/.test(bounded)) {
    return bounded;
  }
  return bounded.length < MAX_OPTION_CHARS ? `${bounded}.` : bounded;
}

function cleanTurnStatement(rawLine: string): string {
  let text = rawLine
    .replace(/\u202f/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  while (
    text.length >= 2 &&
    ((text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith('“') && text.endsWith('”')))
  ) {
    text = text.slice(1, -1).trim();
  }

  if (!text) {
    return 'Clarified the main details of the classroom plan.';
  }

  return truncateAtWordBoundary(text, MAX_OPTION_CHARS);
}

function selectListeningLessonsForUnit(
  unit: CurriculumUnit
): CurriculumLesson[] {
  const withDialogue = [...unit.lessons]
    .filter(
      (lesson) =>
        Array.isArray(lesson.content.modelDialogue) &&
        lesson.content.modelDialogue.length >= 4
    )
    .sort((a, b) => a.orderIndex - b.orderIndex);

  if (withDialogue.length <= 2) {
    return withDialogue;
  }

  const preferredOrder = [3, 6];
  const chosen: CurriculumLesson[] = [];
  const chosenIds = new Set<string>();

  for (const orderIdx of preferredOrder) {
    const match = withDialogue.find((l) => l.orderIndex === orderIdx);
    if (match && !chosenIds.has(match.id)) {
      chosen.push(match);
      chosenIds.add(match.id);
    }
  }

  for (const lesson of withDialogue) {
    if (chosen.length >= 2) break;
    if (!chosenIds.has(lesson.id)) {
      chosen.push(lesson);
      chosenIds.add(lesson.id);
    }
  }

  return chosen.sort((a, b) => a.orderIndex - b.orderIndex);
}

function placeBalancedOptions(
  correctOption: string,
  distractorA: string,
  distractorB: string,
  correctIndex: number
): [string, string, string] {
  const idx = ((correctIndex % 3) + 3) % 3;
  if (idx === 0) return [correctOption, distractorA, distractorB];
  if (idx === 1) return [distractorA, correctOption, distractorB];
  return [distractorA, distractorB, correctOption];
}

function pickDistinctDistractors(
  pool: readonly string[],
  answer: string,
  startOffsetA: number,
  startOffsetB: number,
  fallbacks: readonly [string, string]
): [string, string] {
  const total = pool.length;
  const answerKey = answer.toLowerCase();
  const picked: string[] = [];
  const seenKeys = new Set<string>([answerKey]);

  const tryFromOffset = (startOffset: number) => {
    if (total === 0) return;
    for (let step = 0; step < total; step += 1) {
      const candidate = pool[(startOffset + step) % total]!;
      const key = candidate.toLowerCase();
      if (candidate && !seenKeys.has(key)) {
        seenKeys.add(key);
        picked.push(candidate);
        return;
      }
    }
  };

  tryFromOffset(startOffsetA);
  tryFromOffset(startOffsetB);

  for (const fb of fallbacks) {
    if (picked.length >= 2) break;
    const key = fb.toLowerCase();
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      picked.push(fb);
    }
  }

  return [picked[0] ?? fallbacks[0], picked[1] ?? fallbacks[1]];
}

interface ExtractedSceneSeed {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  questNumberInUnit: 1 | 2;
  setting: string;
  goalText: string;
  speakers: string[];
  turns: ListeningQuestTurn[];
  detailTurnIndex: number;
  detailLine: string;
  targetKeywords: string[];
}

/**
 * Compiles 2 multi-voice Pakistani Ear-First Listening Quests per unit across
 * all open units (48 quests across 24 units) on the server, keeping client RSC
 * payloads lightweight by omitting full lesson `content_json` trees.
 */
export function buildListeningUnitQuestsSummaries(
  units: readonly CurriculumUnit[]
): ListeningUnitQuestsSummary[] {
  const sortedUnits = [...units].sort((a, b) => a.orderIndex - b.orderIndex);
  const sceneSeeds: ExtractedSceneSeed[] = [];

  for (const unit of sortedUnits) {
    const selectedLessons = selectListeningLessonsForUnit(unit);
    selectedLessons.forEach((lesson, idx) => {
      const rawDialogue = lesson.content.modelDialogue ?? [];
      const voices = resolveDialogueVoicesForTurns(
        rawDialogue.map((turn) => turn.speaker)
      );
      const turns: ListeningQuestTurn[] = rawDialogue.map((turn, turnIdx) => ({
        speaker: turn.speaker,
        line: turn.line,
        highlight: turn.highlight ?? '',
        urduGloss: turn.urduGloss ?? '',
        voice: voices[turnIdx]!,
      }));

      const speakers: string[] = [];
      const seenSpeakers = new Set<string>();
      for (const turn of turns) {
        const key = turn.speaker.trim().toLowerCase();
        if (key && !seenSpeakers.has(key)) {
          seenSpeakers.add(key);
          speakers.push(turn.speaker.trim());
        }
      }

      const setting =
        lesson.content.scenario?.setting?.trim() ||
        `Unit ${unit.orderIndex} Classroom Conversation`;
      const goalText = cleanGoalText(
        lesson.content.scenario?.goal ?? '',
        lesson.content.whatToDo
      );
      const detailTurnIndex = Math.min(2, Math.max(0, turns.length - 1));
      const detailLine = cleanTurnStatement(
        turns[detailTurnIndex]?.line ?? lesson.content.goodExample
      );

      const keywordCandidates = [
        ...(lesson.content.rubricKeywords ?? []),
        ...unit.vocab.map((item) => item.word),
      ];
      const targetKeywords: string[] = [];
      const seenKw = new Set<string>();
      for (const rawKw of keywordCandidates) {
        const cleaned = rawKw.trim();
        if (!cleaned) continue;
        const lower = cleaned.toLowerCase();
        if (!seenKw.has(lower)) {
          seenKw.add(lower);
          targetKeywords.push(cleaned);
        }
        if (targetKeywords.length >= 6) break;
      }

      sceneSeeds.push({
        unit,
        lesson,
        questNumberInUnit: idx === 0 ? 1 : 2,
        setting,
        goalText,
        speakers,
        turns,
        detailTurnIndex,
        detailLine,
        targetKeywords,
      });
    });
  }

  const totalQuests = sceneSeeds.length;
  const allGoalTexts = sceneSeeds.map((seed) => seed.goalText);
  const allDetailLines = sceneSeeds.map((seed) => seed.detailLine);

  const questsByUnitId = new Map<string, ListeningQuestItem[]>();

  sceneSeeds.forEach((seed, questGlobalIdx) => {
    const speakerPairLabel =
      seed.speakers.slice(0, 2).join(' and ') || 'the speakers';

    // Question 1: Communicative Gist Check (balanced A/B/C across quests)
    const [goalDistA, goalDistB] = pickDistinctDistractors(
      allGoalTexts,
      seed.goalText,
      (questGlobalIdx + 9) % Math.max(1, totalQuests),
      (questGlobalIdx + 19) % Math.max(1, totalQuests),
      [
        'Reschedule a school excursion to next term because of heavy rain.',
        'Order new laboratory chairs from a regional office supplier.',
      ]
    );
    const opts1 = placeBalancedOptions(
      seed.goalText,
      goalDistA,
      goalDistB,
      questGlobalIdx % 3
    );

    const q1: ListeningComprehensionQuestion = {
      id: 'lq1',
      prompt:
        '1. What main outcome are the speakers working toward in this conversation?',
      opts: opts1,
      ans: seed.goalText,
      explanation: `In "${seed.setting}", ${speakerPairLabel} focus on achieving this exact goal.`,
    };

    // Question 2: Specific Spoken Detail Check (balanced A/B/C across quests)
    const detailTurn = seed.turns[seed.detailTurnIndex]!;
    const [detailDistA, detailDistB] = pickDistinctDistractors(
      allDetailLines,
      seed.detailLine,
      (questGlobalIdx + 13) % Math.max(1, totalQuests),
      (questGlobalIdx + 25) % Math.max(1, totalQuests),
      [
        'Let us postpone the review meeting until after the winter break.',
        'Please leave all borrowed notebooks at the front gate reception.',
      ]
    );
    const opts2 = placeBalancedOptions(
      seed.detailLine,
      detailDistA,
      detailDistB,
      (questGlobalIdx + 1) % 3
    );

    const turnOrdinal = seed.detailTurnIndex + 1;
    const q2: ListeningComprehensionQuestion = {
      id: 'lq2',
      prompt: `2. Which point did ${detailTurn.speaker} make during the dialogue?`,
      opts: opts2,
      ans: seed.detailLine,
      explanation: detailTurn.highlight
        ? `${detailTurn.speaker} specifically highlighted "${detailTurn.highlight}" in Turn ${turnOrdinal}.`
        : `${detailTurn.speaker} shared this exact detail in Turn ${turnOrdinal}.`,
    };

    const quest: ListeningQuestItem = {
      questId: seed.lesson.id,
      unitId: seed.unit.id,
      unitOrderIndex: seed.unit.orderIndex,
      stage: seed.unit.stage,
      questNumberInUnit: seed.questNumberInUnit,
      title: seed.lesson.title,
      setting: seed.setting,
      goalSummary: seed.goalText,
      speakers: seed.speakers,
      turns: seed.turns,
      comprehensionQs: [q1, q2],
      summaryPrompt: `Summarize in 2–3 clear sentences (15–20 seconds) what ${speakerPairLabel} discussed in ${seed.setting}, weaving in at least 1 target keyword below.`,
      targetKeywords: seed.targetKeywords,
    };

    const bucket = questsByUnitId.get(seed.unit.id) ?? [];
    bucket.push(quest);
    questsByUnitId.set(seed.unit.id, bucket);
  });

  return sortedUnits.map((unit) => ({
    id: unit.id,
    orderIndex: unit.orderIndex,
    stage: unit.stage,
    title: unit.title,
    focusSkills: unit.focusSkills,
    quests: questsByUnitId.get(unit.id) ?? [],
  }));
}

/**
 * Deterministic 20-second spoken summary mastery evaluator for Listening Quests:
 * requires >= 6s verified speech, >= 10 spoken words, and >= 1 target keyword
 * matched via derivational morphology.
 */
export function evaluateListeningSummaryMastery(params: {
  verifiedDurationSec: number;
  transcript: string;
  targetKeywords: readonly string[];
}): ListeningSummaryMasteryEvaluation {
  const safeDuration = Number.isFinite(params.verifiedDurationSec)
    ? Math.max(0, Math.round(params.verifiedDurationSec))
    : 0;
  const cleanedTranscript = params.transcript.trim();
  const wordCount = cleanedTranscript
    ? cleanedTranscript.split(/\s+/).filter(Boolean).length
    : 0;

  const matchedKeywords: string[] = [];
  for (const kw of params.targetKeywords) {
    if (matchSpokenVocabularyWord(kw, cleanedTranscript).matched) {
      matchedKeywords.push(kw);
    }
  }

  const metSec = safeDuration >= LISTENING_SUMMARY_MIN_SEC;
  const metWords = wordCount >= LISTENING_SUMMARY_MIN_WORDS;
  const metKw =
    params.targetKeywords.length === 0 || matchedKeywords.length >= 1;
  const passed = metSec && metWords && metKw;

  let coachingHint: string | null = null;
  if (!passed) {
    if (!metSec || !metWords) {
      coachingHint = `Speak for at least ${LISTENING_SUMMARY_MIN_SEC} seconds (${LISTENING_SUMMARY_MIN_WORDS}+ words) — try two complete sentences summarizing who spoke and what they decided.`;
    } else if (!metKw) {
      const sampleKw = params.targetKeywords.slice(0, 3).join(', ');
      coachingHint = `Great length! Weave in at least one target keyword from the scene (for example: ${sampleKw}).`;
    }
  }

  return {
    passed,
    wordCount,
    matchedKeywords,
    checks: [
      {
        id: 'sec',
        label: `Speak at least ${LISTENING_SUMMARY_MIN_SEC} seconds (current: ${safeDuration}s)`,
        met: metSec,
      },
      {
        id: 'words',
        label: `Speak at least ${LISTENING_SUMMARY_MIN_WORDS} words (current: ${wordCount} words)`,
        met: metWords,
      },
      {
        id: 'kw',
        label: 'Include at least 1 scene keyword',
        met: metKw,
      },
    ],
    coachingHint,
  };
}
