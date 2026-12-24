'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  computeIeltsWritingPaperBand,
  normalizeIeltsCompletedStages,
  roundIeltsOverallBand,
} from '@/lib/ielts/band-math';
import {
  evaluateIeltsDiagnosticTriage,
  IELTS_DIAGNOSTIC_TRIAGE_ITEMS,
} from '@/lib/ielts/diagnostic-triage';
import { GENERATED_IELTS_LESSONS_BY_ID } from '@/lib/ielts/generated-ielts';
import {
  buildEmptyIeltsLessonProgress,
  getDevPreviewIeltsStore,
  getIeltsSimulationBundleBySlotId,
} from '@/lib/ielts/queries';
import {
  evaluateIeltsListeningAttempt,
  type IeltsListeningEvaluationResult,
} from '@/lib/ielts/listening-evaluator';
import {
  evaluateIeltsReadingSet,
  type IeltsReadingQuestionEvaluation,
  type IeltsReadingSetEvaluation,
} from '@/lib/ielts/reading-evaluator';
import {
  clampRecallIntervalIndex,
  computeNextRecallSchedule,
  normalizeIeltsErrorGenomeFamily,
} from '@/lib/ielts/recall-scheduler';
import {
  buildDeterministicIeltsSpeakingEvaluation,
  scanIeltsSpeakingSubmission,
  type IeltsSpeakingEvaluationResult,
  type IeltsSpeakingPromptResponseInput,
} from '@/lib/ielts/speaking-evaluator';
import { gradeIeltsSpeakingSubmission } from '@/lib/ielts/speaking-groq-grader';
import { computeIeltsEnduranceFatigueTelemetry } from '@/lib/ielts/v2-rigor-engine';
import {
  buildDeterministicIeltsWritingEvaluation,
  scanIeltsWritingDraft,
  type IeltsWritingEvaluationResult,
} from '@/lib/ielts/writing-evaluator';
import { gradeIeltsWritingSubmission } from '@/lib/ielts/writing-groq-grader';
import { checkDistributedRateLimit, checkRateLimit } from '@/lib/rate-limit';
import { evaluateSpokenRecallRepair } from '@/lib/speaking/spoken-recall-repair';
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  IeltsActiveTrack,
  IeltsDiagnosticTriageEvaluation,
  IeltsEnduranceFatigueTelemetry,
  IeltsLessonProgressRecord,
  IeltsMockAttemptSummary,
  IeltsMockFormId,
  IeltsMockPaperBandKey,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

const updateTrackPreferenceSchema = z.object({
  track: z.enum(['academic', 'general_training']),
  targetBand: z.number().min(5.0).max(9.0).optional(),
});

const recordStageCompletionSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  stageIndex: z.number().int().min(0).max(4),
  coreMicroCheckPassed: z.boolean().optional(),
});

const submitOrientationMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answers: z.record(z.string().min(1), z.string().min(1)),
});

const submitReadingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answers: z.record(z.string().min(1), z.string()),
  proofPicks: z.record(z.string().min(1), z.string().nullable()).optional(),
  elapsedSec: z.number().int().min(0).max(7200).optional(),
});

const submitWritingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  draftText: z.string().trim().min(1).max(12_000),
  elapsedSec: z.number().int().min(0).max(7200).optional(),
});

const submitListeningMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answersByQuestionId: z.record(z.string().min(1), z.string().max(120)),
  usedTranscriptFallback: z.boolean().optional(),
});

const speakingPromptResponseSchema = z.object({
  promptId: z.string().trim().min(1).max(64),
  partLabel: z.enum(['part1', 'part2', 'part3']),
  promptText: z.string().trim().min(1).max(600),
  transcript: z.string().max(4500),
  durationSec: z.number().min(0).max(600),
  inputMode: z.enum(['voice', 'typed_quiet_lab']),
  phonationRatio: z.number().min(0).max(1).optional(),
  longPauseCount: z.number().int().min(0).max(500).optional(),
});

const submitSpeakingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  responses: z.array(speakingPromptResponseSchema).min(1).max(10),
  part2NotepadNotes: z.string().max(2500).optional(),
});

const submitRecallSprintSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answers: z.record(z.string().min(1), z.string().min(1)),
});

const reviewSpacedRecallBatchSchema = z.object({
  reviews: z
    .array(
      z.object({
        lessonId: z.string().trim().min(1).max(40),
        itemKey: z.string().trim().min(1).max(64),
        selectedAnswer: z.string().trim().min(1).max(400),
        spokenRepairTranscript: z.string().trim().max(1500).optional(),
      })
    )
    .min(1)
    .max(20),
});

const submitDiagnosticTriageSchema = z.object({
  answers: z.record(z.string().min(1), z.string().min(1)),
  track: z.enum(['academic', 'general_training']).optional(),
  targetBand: z.number().min(5.0).max(9.0).optional(),
});

const submitMockSimulationSchema = z.object({
  slotId: z.enum([
    'ielts-m8-s2',
    'ielts-m8-s3',
    'ielts-m8-s4',
    'ielts-m8-s5',
    'ielts-m8-s6',
    'ielts-m8-s7',
  ]),
  track: z.enum(['academic', 'general_training']),
  examForm: z.enum(['form_a', 'form_b']).optional(),
  elapsedSec: z.number().int().min(0).max(14_400).optional(),
  listeningAnswers: z.record(z.string().min(1), z.string().max(120)).optional(),
  readingAnswers: z.record(z.string().min(1), z.string().max(120)).optional(),
  readingProofPicks: z
    .record(z.string().min(1), z.string().nullable())
    .optional(),
  writingTask1Draft: z.string().max(12_000).optional(),
  writingTask2Draft: z.string().max(12_000).optional(),
  speakingResponses: z.array(speakingPromptResponseSchema).max(12).optional(),
});

export interface SubmitIeltsDiagnosticTriageResult {
  ok: boolean;
  error?: string;
  evaluation: IeltsDiagnosticTriageEvaluation | null;
  seededRecallCount: number;
  completedAt: string | null;
}

export interface UpdateIeltsTrackPreferenceResult {
  ok: boolean;
  error?: string;
  selectedTrack: IeltsActiveTrack;
  targetBand: number;
}

export interface RecordIeltsStageCompletionResult {
  ok: boolean;
  error?: string;
  completedStages: number[];
  coreMicroCheckPassed: boolean;
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

export interface SubmitIeltsOrientationMasteryResult {
  ok: boolean;
  error?: string;
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  missedItemIds: string[];
  correctByItemId: Record<string, string>;
  repairBridgesByItemId: Record<string, IeltsSpiralBridgeRef>;
  completedStages: number[];
}

export interface SubmitIeltsReadingMasteryResult {
  ok: boolean;
  error?: string;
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
  completedStages: number[];
}

export interface SubmitIeltsWritingMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: IeltsWritingEvaluationResult | null;
  completedStages: number[];
}

export interface SubmitIeltsListeningMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: IeltsListeningEvaluationResult | null;
  completedStages: number[];
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

export interface SubmitIeltsSpeakingMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: IeltsSpeakingEvaluationResult | null;
  completedStages: number[];
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

export interface SubmitIeltsRecallSprintResult {
  ok: boolean;
  error?: string;
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  missedItemIds: string[];
  correctByItemId: Record<string, string>;
  completedStages: number[];
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
  scheduledRecallTags: string[];
}

async function getAuthenticatedClient() {
  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Authentication service is not configured.');
    }
    return { mode: 'dev_preview' as const };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { mode: 'unauthenticated' as const };
  }

  return { mode: 'supabase' as const, supabase, user };
}

async function awardServerFluencyXp(
  userId: string,
  amount: number,
  reason: string
): Promise<{ awarded: boolean; newTotalXp?: number }> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { awarded: false };
  }

  try {
    const serviceClient = createSupabaseServiceRoleClient();
    const { data, error } = await serviceClient.rpc('award_fluency_xp', {
      p_user_id: userId,
      p_amount: Math.min(100, Math.max(1, amount)),
      p_reason: reason.slice(0, 120),
    });

    if (error) {
      return { awarded: false };
    }

    return {
      awarded: true,
      newTotalXp: typeof data === 'number' ? data : undefined,
    };
  } catch {
    return { awarded: false };
  }
}

async function recordServerDailyStreak(
  userId: string
): Promise<number | undefined> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return undefined;
  }

  try {
    const serviceClient = createSupabaseServiceRoleClient();
    const { data, error } = await serviceClient.rpc('record_daily_streak', {
      p_user_id: userId,
    });
    if (error) return undefined;
    return typeof data === 'number' ? data : undefined;
  } catch {
    return undefined;
  }
}

function normalizeTargetBand(raw?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 7.5;
  const halfStep = Math.round(raw * 2) / 2;
  return Math.min(9.0, Math.max(5.0, halfStep));
}

export async function updateIeltsTrackPreferenceAction(
  input: z.input<typeof updateTrackPreferenceSchema>
): Promise<UpdateIeltsTrackPreferenceResult> {
  const parsed = updateTrackPreferenceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid track preference.',
      selectedTrack: 'academic',
      targetBand: 7.5,
    };
  }

  const { track } = parsed.data;
  const targetBand = normalizeTargetBand(parsed.data.targetBand);

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your IELTS track preference.',
      selectedTrack: track,
      targetBand,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: track,
      targetBand,
    };
    revalidatePath('/ielts');
    return { ok: true, selectedTrack: track, targetBand };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`ielts-pref:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before updating your IELTS track again.',
      selectedTrack: track,
      targetBand,
    };
  }

  const { error } = await supabase.from('ielts_preferences').upsert(
    {
      user_id: user.id,
      selected_track: track,
      target_band: targetBand,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    // Graceful fallback if migration 0008 has not been applied to live DB yet
    return {
      ok: true,
      selectedTrack: track,
      targetBand,
    };
  }

  revalidatePath('/ielts');
  return { ok: true, selectedTrack: track, targetBand };
}

export async function recordIeltsStageCompletionAction(
  input: z.input<typeof recordStageCompletionSchema>
): Promise<RecordIeltsStageCompletionResult> {
  const parsed = recordStageCompletionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid IELTS stage payload.',
      completedStages: [],
      coreMicroCheckPassed: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const { lessonId, stageIndex, coreMicroCheckPassed } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'IELTS lesson not found.',
      completedStages: [],
      coreMicroCheckPassed: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  if (stageIndex === 3 || stageIndex === 4) {
    return {
      ok: false,
      error:
        'Stages 4 (Mastery) and 5 (Recall) must be completed through their verified submission checks.',
      completedStages: [],
      coreMicroCheckPassed: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your IELTS lesson progress.',
      completedStages: [],
      coreMicroCheckPassed: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current: IeltsLessonProgressRecord =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextCorePassed = Boolean(
      current.coreMicroCheckPassed || coreMicroCheckPassed
    );
    const nextStages = new Set(current.completedStages);
    if (stageIndex === 0 || stageIndex === 1) {
      nextStages.add(stageIndex);
    } else if (stageIndex === 2 && nextCorePassed) {
      nextStages.add(2);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      coreMicroCheckPassed: nextCorePassed,
      updatedAt: new Date().toISOString(),
    };
    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      completedStages: finalStages,
      coreMicroCheckPassed: nextCorePassed,
      milestoneAwarded: current.milestoneAwarded,
      xpAwarded: 0,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`ielts-stage:${user.id}:${lessonId}`, 40, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Too many rapid progress saves. Please wait a moment.',
      completedStages: [],
      coreMicroCheckPassed: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const currentStages = normalizeIeltsCompletedStages(
    existing?.completed_stages ?? []
  );
  const nextStages = new Set<number>(currentStages);
  const nextCorePassed = Boolean(
    existing?.core_micro_check_passed || coreMicroCheckPassed
  );

  if (stageIndex === 0 || stageIndex === 1) {
    nextStages.add(stageIndex);
  } else if (stageIndex === 2 && nextCorePassed) {
    nextStages.add(2);
  }

  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      core_micro_check_passed: nextCorePassed,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');

  return {
    ok: true,
    completedStages: finalStages,
    coreMicroCheckPassed: nextCorePassed,
    milestoneAwarded: Boolean(existing?.milestone_awarded),
    xpAwarded: 0,
  };
}

export async function submitIeltsOrientationMasteryAction(
  input: z.input<typeof submitOrientationMasterySchema>
): Promise<SubmitIeltsOrientationMasteryResult> {
  const parsed = submitOrientationMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid mastery submission.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      repairBridgesByItemId: {},
      completedStages: [],
    };
  }

  const { lessonId, answers } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored || authored.content.mastery.kind !== 'orientation') {
    return {
      ok: false,
      error: 'Orientation mastery check not found for this lesson.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      repairBridgesByItemId: {},
      completedStages: [],
    };
  }

  const items = authored.content.mastery.triageItems;
  const answeredCount = items.filter((item) => Boolean(answers[item.id])).length;
  if (answeredCount < items.length) {
    return {
      ok: false,
      error: `Please answer all ${items.length} readiness questions first (${answeredCount}/${items.length} selected).`,
      score: 0,
      total: items.length,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      repairBridgesByItemId: {},
      completedStages: [],
    };
  }

  let score = 0;
  const missedItemIds: string[] = [];
  const correctByItemId: Record<string, string> = {};
  const repairBridgesByItemId: Record<string, IeltsSpiralBridgeRef> = {};

  for (const item of items) {
    correctByItemId[item.id] = item.answer;
    if (answers[item.id] === item.answer) {
      score += 1;
    } else {
      missedItemIds.push(item.id);
      repairBridgesByItemId[item.id] = item.fallbackBridge;
    }
  }

  const total = items.length;
  const scorePct = Math.round((score / total) * 100);
  const passed = scorePct >= 80;

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your mastery score.',
      score: 0,
      total,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      repairBridgesByItemId: {},
      completedStages: [],
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (passed) {
      nextStages.add(3);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      masteryPassed: Boolean(current.masteryPassed || passed),
      masteryScorePct: Math.max(current.masteryScorePct ?? 0, scorePct),
      masteryPayload: { answers, missedItemIds },
      updatedAt: new Date().toISOString(),
    };
    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      repairBridgesByItemId,
      completedStages: finalStages,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(
    `ielts-mastery:${user.id}:${lessonId}`,
    25,
    60_000
  );
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting mastery again.',
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      repairBridgesByItemId,
      completedStages: [],
    };
  }

  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select('completed_stages, mastery_passed, mastery_score_pct')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextMasteryPassed = Boolean(existing?.mastery_passed || passed);
  if (nextMasteryPassed) {
    nextStages.add(3);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      mastery_passed: nextMasteryPassed,
      mastery_score_pct: Math.max(existing?.mastery_score_pct ?? 0, scorePct),
      mastery_payload: {
        answers,
        missedItemIds,
      } as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');

  return {
    ok: true,
    score,
    total,
    scorePct,
    passed,
    missedItemIds,
    correctByItemId,
    repairBridgesByItemId,
    completedStages: finalStages,
  };
}

export async function submitIeltsReadingMasteryAction(
  input: z.input<typeof submitReadingMasterySchema>
): Promise<SubmitIeltsReadingMasteryResult> {
  const emptyFail = (error: string): SubmitIeltsReadingMasteryResult => ({
    ok: false,
    error,
    score: 0,
    total: 0,
    scorePct: 0,
    passed: false,
    estimatedBand: 0,
    missedQuestionIds: [],
    wordLimitViolations: 0,
    spellingMortalityCount: 0,
    proofVerifiedCount: 0,
    itemResults: {},
    completedStages: [],
  });

  const parsed = submitReadingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return emptyFail(
      parsed.error.issues[0]?.message ?? 'Invalid reading mastery submission.'
    );
  }

  const { lessonId, answers, proofPicks, elapsedSec } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored || authored.content.mastery.kind !== 'reading') {
    return emptyFail('Reading mastery stage not found for this lesson.');
  }

  const mastery = authored.content.mastery;
  const evalSet = evaluateIeltsReadingSet(
    mastery.questions,
    answers,
    proofPicks,
    authored.track
  );

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return emptyFail('Please sign in to save your Reading mastery score.');
  }

  const safeProofPicks = proofPicks ?? {};
  const safeElapsedSec = elapsedSec ?? 0;

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (evalSet.passed) {
      nextStages.add(3);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      masteryPassed: Boolean(current.masteryPassed || evalSet.passed),
      masteryScorePct: Math.max(current.masteryScorePct ?? 0, evalSet.scorePct),
      estimatedBand: Math.max(current.estimatedBand ?? 0, evalSet.estimatedBand),
      masteryPayload: {
        answers,
        proofPicks: safeProofPicks,
        elapsedSec: safeElapsedSec,
      },
      updatedAt: new Date().toISOString(),
    };
    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      score: evalSet.score,
      total: evalSet.total,
      scorePct: evalSet.scorePct,
      passed: evalSet.passed,
      estimatedBand: evalSet.estimatedBand,
      missedQuestionIds: evalSet.missedQuestionIds,
      wordLimitViolations: evalSet.wordLimitViolations,
      spellingMortalityCount: evalSet.spellingMortalityCount,
      proofVerifiedCount: evalSet.proofVerifiedCount,
      itemResults: evalSet.itemResults,
      completedStages: finalStages,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(
    `ielts-reading-mastery:${user.id}:${lessonId}`,
    25,
    60_000
  );
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting Reading answers again.',
      score: evalSet.score,
      total: evalSet.total,
      scorePct: evalSet.scorePct,
      passed: evalSet.passed,
      estimatedBand: evalSet.estimatedBand,
      missedQuestionIds: evalSet.missedQuestionIds,
      wordLimitViolations: evalSet.wordLimitViolations,
      spellingMortalityCount: evalSet.spellingMortalityCount,
      proofVerifiedCount: evalSet.proofVerifiedCount,
      itemResults: evalSet.itemResults,
      completedStages: [],
    };
  }

  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select(
      'completed_stages, mastery_passed, mastery_score_pct, estimated_band'
    )
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextMasteryPassed = Boolean(existing?.mastery_passed || evalSet.passed);
  if (nextMasteryPassed) {
    nextStages.add(3);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      mastery_passed: nextMasteryPassed,
      mastery_score_pct: Math.max(
        existing?.mastery_score_pct ?? 0,
        evalSet.scorePct
      ),
      estimated_band: Math.max(
        existing?.estimated_band ?? 0,
        evalSet.estimatedBand
      ),
      mastery_payload: {
        answers,
        proofPicks: safeProofPicks,
        elapsedSec: safeElapsedSec,
      } as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');

  return {
    ok: true,
    score: evalSet.score,
    total: evalSet.total,
    scorePct: evalSet.scorePct,
    passed: evalSet.passed,
    estimatedBand: evalSet.estimatedBand,
    missedQuestionIds: evalSet.missedQuestionIds,
    wordLimitViolations: evalSet.wordLimitViolations,
    spellingMortalityCount: evalSet.spellingMortalityCount,
    proofVerifiedCount: evalSet.proofVerifiedCount,
    itemResults: evalSet.itemResults,
    completedStages: finalStages,
  };
}

export async function submitIeltsWritingMasteryAction(
  input: z.input<typeof submitWritingMasterySchema>
): Promise<SubmitIeltsWritingMasteryResult> {
  const parsed = submitWritingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? 'Invalid writing mastery submission.',
      evaluation: null,
      completedStages: [],
    };
  }

  const { lessonId, draftText, elapsedSec } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    (authored.content.mastery.kind !== 'writing_task1' &&
      authored.content.mastery.kind !== 'writing_task2')
  ) {
    return {
      ok: false,
      error: 'Writing mastery stage not found for this lesson.',
      evaluation: null,
      completedStages: [],
    };
  }

  const preMastery = authored.content.mastery;
  const preScan = scanIeltsWritingDraft({
    kind: preMastery.kind,
    track: preMastery.kind === 'writing_task1' ? preMastery.track : undefined,
    genre: preMastery.genre,
    promptText: preMastery.prompt,
    draftText,
    minWords: preMastery.minWords,
  });
  if (preScan.validWordCount < 30 || preScan.isNonAttemptOrGibberish) {
    return {
      ok: false,
      error:
        'Please write at least 30 valid English words addressing the task question before grading.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to grade and save your IELTS writing response.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = await checkDistributedRateLimit(
      `ielts-writing:${auth.user.id}`,
      20,
      15 * 60_000
    );
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Evaluation limit reached. Please wait ${rate.retryAfterSec}s before grading again.`,
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const mastery = authored.content.mastery;
  const evaluation =
    mastery.kind === 'writing_task1'
      ? await gradeIeltsWritingSubmission({
          kind: 'writing_task1',
          track: mastery.track,
          genre: mastery.genre,
          promptText: mastery.prompt,
          draftText,
          minWords: mastery.minWords,
          requiredOverviewTrends: mastery.requiredOverviewTrends,
          rubricFocusNotes: mastery.rubricFocusNotes,
        })
      : await gradeIeltsWritingSubmission({
          kind: 'writing_task2',
          genre: mastery.genre,
          promptText: mastery.prompt,
          draftText,
          minWords: mastery.minWords,
          copiedPromptPhrases: mastery.copiedPromptPhrasesToDiscount,
          mechanicalLinkerWatchlist: mastery.mechanicalLinkerWatchlist,
          rubricFocusNotes: mastery.rubricFocusNotes,
        });

  const scorePct = Math.round((evaluation.overallBand / 9) * 100);
  const safeElapsedSec = elapsedSec ?? 0;

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (evaluation.passed) {
      nextStages.add(3);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      masteryPassed: Boolean(current.masteryPassed || evaluation.passed),
      masteryScorePct: Math.max(current.masteryScorePct ?? 0, scorePct),
      estimatedBand: Math.max(
        current.estimatedBand ?? 0,
        evaluation.overallBand
      ),
      masteryPayload: {
        draftText,
        evaluation,
        elapsedSec: safeElapsedSec,
      },
      updatedAt: new Date().toISOString(),
    };
    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      evaluation,
      completedStages: finalStages,
    };
  }

  const { supabase, user } = auth;
  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select(
      'completed_stages, mastery_passed, mastery_score_pct, estimated_band'
    )
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextMasteryPassed = Boolean(
    existing?.mastery_passed || evaluation.passed
  );
  if (nextMasteryPassed) {
    nextStages.add(3);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      mastery_passed: nextMasteryPassed,
      mastery_score_pct: Math.max(existing?.mastery_score_pct ?? 0, scorePct),
      estimated_band: Math.max(
        existing?.estimated_band ?? 0,
        evaluation.overallBand
      ),
      mastery_payload: {
        draftText,
        evaluation,
        elapsedSec: safeElapsedSec,
      } as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');

  return {
    ok: true,
    evaluation,
    completedStages: finalStages,
  };
}

export async function submitIeltsListeningMasteryAction(
  input: z.input<typeof submitListeningMasterySchema>
): Promise<SubmitIeltsListeningMasteryResult> {
  const emptyFail = (error: string): SubmitIeltsListeningMasteryResult => ({
    ok: false,
    error,
    evaluation: null,
    completedStages: [],
    milestoneAwarded: false,
    xpAwarded: 0,
  });

  const parsed = submitListeningMasterySchema.safeParse(input);
  if (!parsed.success) {
    return emptyFail(
      parsed.error.issues[0]?.message ?? 'Invalid listening mastery submission.'
    );
  }

  const { lessonId, answersByQuestionId, usedTranscriptFallback } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored || authored.content.mastery.kind !== 'listening') {
    return emptyFail('Listening mastery stage not found for this lesson.');
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return emptyFail('Please sign in to save your IELTS Listening score.');
  }

  const mastery = authored.content.mastery;
  const evaluation = evaluateIeltsListeningAttempt(
    mastery.questions,
    answersByQuestionId
  );

  const safeFallbackFlag = Boolean(usedTranscriptFallback);

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (evaluation.passed) {
      nextStages.add(3);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    const allFiveComplete = finalStages.length === 5;
    let xpAwarded = 0;
    let nextMilestoneAwarded = current.milestoneAwarded;
    if (allFiveComplete && !nextMilestoneAwarded) {
      nextMilestoneAwarded = true;
      xpAwarded = 40;
    }

    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      masteryPassed: Boolean(current.masteryPassed || evaluation.passed),
      masteryScorePct: Math.max(
        current.masteryScorePct ?? 0,
        evaluation.scorePct
      ),
      estimatedBand: Math.max(
        current.estimatedBand ?? 0,
        evaluation.estimatedBand
      ),
      masteryPayload: {
        kind: 'listening',
        answersByQuestionId,
        usedTranscriptFallback: safeFallbackFlag,
        evaluation,
      },
      milestoneAwarded: nextMilestoneAwarded,
      updatedAt: new Date().toISOString(),
    };

    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      evaluation,
      completedStages: finalStages,
      milestoneAwarded: nextMilestoneAwarded,
      xpAwarded,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(
    `ielts-listening-mastery:${user.id}:${lessonId}`,
    25,
    60_000
  );
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before checking Listening answers again.',
      evaluation,
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select(
      'completed_stages, mastery_passed, mastery_score_pct, estimated_band, milestone_awarded'
    )
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextMasteryPassed = Boolean(
    existing?.mastery_passed || evaluation.passed
  );
  if (nextMasteryPassed) {
    nextStages.add(3);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
  const allFiveComplete = finalStages.length === 5;
  const alreadyAwarded = Boolean(existing?.milestone_awarded);
  const shouldAwardMilestone = allFiveComplete && !alreadyAwarded;
  const nextMilestoneAwarded = alreadyAwarded || shouldAwardMilestone;

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      mastery_passed: nextMasteryPassed,
      mastery_score_pct: Math.max(
        existing?.mastery_score_pct ?? 0,
        evaluation.scorePct
      ),
      estimated_band: Math.max(
        existing?.estimated_band ?? 0,
        evaluation.estimatedBand
      ),
      mastery_payload: {
        kind: 'listening',
        answersByQuestionId,
        usedTranscriptFallback: safeFallbackFlag,
        evaluation,
      } as unknown as Json,
      milestone_awarded: nextMilestoneAwarded,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (shouldAwardMilestone) {
    const xpResult = await awardServerFluencyXp(
      user.id,
      40,
      `ielts_lesson_milestone:${lessonId}`
    );
    if (xpResult.awarded) {
      xpAwarded = 40;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');
  if (shouldAwardMilestone) {
    revalidatePath('/dashboard');
    revalidatePath('/progress');
  }

  return {
    ok: true,
    evaluation,
    completedStages: finalStages,
    milestoneAwarded: nextMilestoneAwarded,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}

export async function submitIeltsSpeakingMasteryAction(
  input: z.input<typeof submitSpeakingMasterySchema>
): Promise<SubmitIeltsSpeakingMasteryResult> {
  const emptyFail = (error: string): SubmitIeltsSpeakingMasteryResult => ({
    ok: false,
    error,
    evaluation: null,
    completedStages: [],
    milestoneAwarded: false,
    xpAwarded: 0,
  });

  const parsed = submitSpeakingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return emptyFail(
      parsed.error.issues[0]?.message ?? 'Invalid speaking mastery submission.'
    );
  }

  const { lessonId, responses, part2NotepadNotes } = parsed.data;
  const hasAnySpeech = responses.some((r) => r.transcript.trim().length > 0);
  if (!hasAnySpeech) {
    return emptyFail(
      'Please record or enter at least one response before submitting for Examiner grading.'
    );
  }

  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored || authored.content.mastery.kind !== 'speaking') {
    return emptyFail('Speaking mastery stage not found for this lesson.');
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return emptyFail('Please sign in to grade and save your Speaking session.');
  }

  if (auth.mode === 'supabase') {
    const rate = await checkDistributedRateLimit(
      `ielts-speaking:${auth.user.id}`,
      20,
      15 * 60_000
    );
    if (!rate.allowed) {
      return emptyFail(
        `Examiner evaluation limit reached. Please wait ${rate.retryAfterSec}s before submitting again.`
      );
    }
  }

  const mastery = authored.content.mastery;
  const typedResponses: IeltsSpeakingPromptResponseInput[] = responses.map(
    (r) => ({
      promptId: r.promptId,
      partLabel: r.partLabel,
      promptText: r.promptText,
      transcript: r.transcript.trim(),
      durationSec: Math.max(0, Math.round(r.durationSec)),
      inputMode: r.inputMode,
      phonationRatio: r.phonationRatio,
      longPauseCount: r.longPauseCount,
    })
  );

  const preScan = scanIeltsSpeakingSubmission({
    partFocus: mastery.partFocus,
    responses: typedResponses,
  });
  if (preScan.validWords < 5 || preScan.isNonAttemptOrSilence) {
    return emptyFail(
      'No valid English speech was detected — check your microphone and speak full sentences before submitting for Examiner grading.'
    );
  }

  const evaluation = await gradeIeltsSpeakingSubmission({
    partFocus: mastery.partFocus,
    responses: typedResponses,
    rubricFocusNotes: mastery.rubricFocusNotes,
  });

  const scorePct = Math.round((evaluation.overallBand / 9) * 100);
  const safeNotepad = part2NotepadNotes ?? '';

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (evaluation.passed) {
      nextStages.add(3);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    const allFiveComplete = finalStages.length === 5;
    let xpAwarded = 0;
    let nextMilestoneAwarded = current.milestoneAwarded;
    if (allFiveComplete && !nextMilestoneAwarded) {
      nextMilestoneAwarded = true;
      xpAwarded = 40;
    }

    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      masteryPassed: Boolean(current.masteryPassed || evaluation.passed),
      masteryScorePct: Math.max(current.masteryScorePct ?? 0, scorePct),
      estimatedBand: Math.max(
        current.estimatedBand ?? 0,
        evaluation.overallBand
      ),
      masteryPayload: {
        kind: 'speaking',
        responses: typedResponses,
        part2NotepadNotes: safeNotepad,
        evaluation,
      },
      milestoneAwarded: nextMilestoneAwarded,
      updatedAt: new Date().toISOString(),
    };

    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    return {
      ok: true,
      evaluation,
      completedStages: finalStages,
      milestoneAwarded: nextMilestoneAwarded,
      xpAwarded,
    };
  }

  const { supabase, user } = auth;
  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select(
      'completed_stages, mastery_passed, mastery_score_pct, estimated_band, milestone_awarded'
    )
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextMasteryPassed = Boolean(
    existing?.mastery_passed || evaluation.passed
  );
  if (nextMasteryPassed) {
    nextStages.add(3);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
  const allFiveComplete = finalStages.length === 5;
  const alreadyAwarded = Boolean(existing?.milestone_awarded);
  const shouldAwardMilestone = allFiveComplete && !alreadyAwarded;
  const nextMilestoneAwarded = alreadyAwarded || shouldAwardMilestone;

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      mastery_passed: nextMasteryPassed,
      mastery_score_pct: Math.max(existing?.mastery_score_pct ?? 0, scorePct),
      estimated_band: Math.max(
        existing?.estimated_band ?? 0,
        evaluation.overallBand
      ),
      mastery_payload: {
        kind: 'speaking',
        responses: typedResponses,
        part2NotepadNotes: safeNotepad,
        evaluation,
      } as unknown as Json,
      milestone_awarded: nextMilestoneAwarded,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (shouldAwardMilestone) {
    const xpResult = await awardServerFluencyXp(
      user.id,
      40,
      `ielts_lesson_milestone:${lessonId}`
    );
    if (xpResult.awarded) {
      xpAwarded = 40;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');
  if (shouldAwardMilestone) {
    revalidatePath('/dashboard');
    revalidatePath('/progress');
  }

  return {
    ok: true,
    evaluation,
    completedStages: finalStages,
    milestoneAwarded: nextMilestoneAwarded,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}

export async function submitIeltsRecallSprintAction(
  input: z.input<typeof submitRecallSprintSchema>
): Promise<SubmitIeltsRecallSprintResult> {
  const parsed = submitRecallSprintSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid recall sprint payload.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
      scheduledRecallTags: [],
    };
  }

  const { lessonId, answers } = parsed.data;
  const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'IELTS lesson not found.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
      scheduledRecallTags: [],
    };
  }

  const recall = authored.content.recall;
  const items = recall.retrievalItems;
  const answeredCount = items.filter((item) => Boolean(answers[item.id])).length;
  if (answeredCount < items.length) {
    return {
      ok: false,
      error: `Please answer all ${items.length} closed-book recall items first (${answeredCount}/${items.length} selected).`,
      score: 0,
      total: items.length,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
      scheduledRecallTags: [],
    };
  }

  let score = 0;
  const missedItemIds: string[] = [];
  const correctByItemId: Record<string, string> = {};

  for (const item of items) {
    const expected = item.answer ?? item.expectedKeyPoints[0] ?? '';
    correctByItemId[item.id] = expected;
    if (
      (answers[item.id] ?? '').trim().toLowerCase() ===
      expected.trim().toLowerCase()
    ) {
      score += 1;
    } else {
      missedItemIds.push(item.id);
    }
  }

  const total = items.length;
  const scorePct = Math.round((score / total) * 100);
  const passed = scorePct >= 67;

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your recall sprint results.',
      score: 0,
      total,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
      scheduledRecallTags: [],
    };
  }

  const scheduledRecallTags =
    missedItemIds.length > 0
      ? Array.from(
          new Set(
            missedItemIds.map((itemKey) => {
              const idx = items.findIndex((entry) => entry.id === itemKey);
              const rawTag =
                recall.errorGenomeTags[Math.max(0, idx)] ??
                recall.errorGenomeTags[0] ??
                'eg_pacing_weight_misallocation';
              return normalizeIeltsErrorGenomeFamily(rawTag);
            })
          )
        )
      : [];

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const current =
      store.progressByLessonId[lessonId] ??
      buildEmptyIeltsLessonProgress(lessonId, authored.moduleId);
    const nextStages = new Set(current.completedStages);
    if (passed) {
      nextStages.add(4);
    }
    const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
    const allFiveComplete = finalStages.length === 5;
    let xpAwarded = 0;
    let nextMilestoneAwarded = current.milestoneAwarded;
    if (allFiveComplete && !nextMilestoneAwarded) {
      nextMilestoneAwarded = true;
      xpAwarded = 40;
    }
    store.progressByLessonId[lessonId] = {
      ...current,
      completedStages: finalStages,
      recallPassed: Boolean(current.recallPassed || passed),
      recallScorePct: Math.max(current.recallScorePct ?? 0, scorePct),
      milestoneAwarded: nextMilestoneAwarded,
      updatedAt: new Date().toISOString(),
    };
    if (missedItemIds.length > 0) {
      const immediateDueAt = new Date(Date.now() - 1000).toISOString();
      const defaultTag =
        recall.errorGenomeTags[0] ?? 'eg_pacing_weight_misallocation';
      missedItemIds.forEach((itemKey) => {
        const itemIdx = items.findIndex((entry) => entry.id === itemKey);
        const compositeKey = `${lessonId}::${itemKey}`;
        store.recallItemsByKey[compositeKey] = {
          lessonId,
          itemKey,
          errorGenomeTag: normalizeIeltsErrorGenomeFamily(
            recall.errorGenomeTags[Math.max(0, itemIdx)] ?? defaultTag
          ),
          intervalIndex: 0,
          intervalDays: 1,
          nextDueAt: immediateDueAt,
          lastReviewedAt: new Date().toISOString(),
          mastered: false,
        };
      });
    }
    revalidatePath(`/ielts/lessons/${lessonId}`);
    revalidatePath('/ielts');
    revalidatePath('/ielts/simulations/ielts-m8-s1');
    return {
      ok: true,
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      completedStages: finalStages,
      milestoneAwarded: nextMilestoneAwarded,
      xpAwarded,
      scheduledRecallTags,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(
    `ielts-recall:${user.id}:${lessonId}`,
    25,
    60_000
  );
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting the recall sprint again.',
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
      scheduledRecallTags,
    };
  }

  const { data: existing } = await supabase
    .from('ielts_lesson_progress')
    .select(
      'completed_stages, recall_passed, recall_score_pct, milestone_awarded'
    )
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextStages = new Set<number>(
    normalizeIeltsCompletedStages(existing?.completed_stages ?? [])
  );
  const nextRecallPassed = Boolean(existing?.recall_passed || passed);
  if (nextRecallPassed) {
    nextStages.add(4);
  }
  const finalStages = normalizeIeltsCompletedStages(Array.from(nextStages));
  const allFiveComplete = finalStages.length === 5;
  const alreadyAwarded = Boolean(existing?.milestone_awarded);
  const shouldAwardMilestone = allFiveComplete && !alreadyAwarded;
  const nextMilestoneAwarded = alreadyAwarded || shouldAwardMilestone;

  await supabase.from('ielts_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.moduleId,
      completed_stages: finalStages,
      recall_passed: nextRecallPassed,
      recall_score_pct: Math.max(existing?.recall_score_pct ?? 0, scorePct),
      milestone_awarded: nextMilestoneAwarded,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  // Upsert any missed retrieval items into ielts_recall_items (Day 1 interval)
  if (missedItemIds.length > 0) {
    const nextDueAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const defaultTag =
      recall.errorGenomeTags[0] ?? 'eg_pacing_weight_misallocation';
    const recallRows = missedItemIds.map((itemKey) => {
      const itemIdx = items.findIndex((entry) => entry.id === itemKey);
      return {
        user_id: user.id,
        lesson_id: lessonId,
        item_key: itemKey,
        error_genome_tag: normalizeIeltsErrorGenomeFamily(
          recall.errorGenomeTags[Math.max(0, itemIdx)] ?? defaultTag
        ),
        interval_index: 0,
        interval_days: 1,
        next_due_at: nextDueAt,
        last_reviewed_at: new Date().toISOString(),
        mastered: false,
      };
    });
    await supabase
      .from('ielts_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (shouldAwardMilestone) {
    const xpResult = await awardServerFluencyXp(
      user.id,
      40,
      `ielts_lesson_milestone:${lessonId}`
    );
    if (xpResult.awarded) {
      xpAwarded = 40;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(user.id);
  revalidatePath(`/ielts/lessons/${lessonId}`);
  revalidatePath('/ielts');
  revalidatePath('/ielts/simulations/ielts-m8-s1');
  revalidatePath('/dashboard');
  revalidatePath('/progress');

  return {
    ok: true,
    score,
    total,
    scorePct,
    passed,
    missedItemIds,
    correctByItemId,
    completedStages: finalStages,
    milestoneAwarded: nextMilestoneAwarded,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
    scheduledRecallTags,
  };
}

/* ============================================================================
 * Phase 6 — M8 Spaced Recall Vault Batch Review & Mock Simulation Actions
 * ========================================================================== */

export interface IeltsSpacedRecallReviewItemOutcome {
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  isCorrect: boolean;
  selectedAnswer: string;
  expectedAnswer: string;
  explanation: string;
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: 1 | 3 | 7 | 14;
  mastered: boolean;
  nextDueAt: string;
  transitionLabel: string;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface ReviewIeltsSpacedRecallBatchResult {
  ok: boolean;
  error?: string;
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  outcomes: IeltsSpacedRecallReviewItemOutcome[];
  xpAwarded: number;
  newTotalXp?: number;
}

export async function reviewIeltsSpacedRecallBatchAction(
  input: z.input<typeof reviewSpacedRecallBatchSchema>
): Promise<ReviewIeltsSpacedRecallBatchResult> {
  const parsed = reviewSpacedRecallBatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid spaced recall batch.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      outcomes: [],
      xpAwarded: 0,
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Spaced Recall Vault progress.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      outcomes: [],
      xpAwarded: 0,
    };
  }

  const nowMs = Date.now();
  const existingIndexMap = new Map<string, number>();

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    for (const [k, rec] of Object.entries(store.recallItemsByKey)) {
      existingIndexMap.set(k, rec.intervalIndex);
    }
  } else {
    const rate = checkRateLimit(`ielts-vault:${auth.user.id}`, 30, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before submitting another recall batch.',
        score: 0,
        total: 0,
        scorePct: 0,
        passed: false,
        outcomes: [],
        xpAwarded: 0,
      };
    }

    const { data: existingRows } = await auth.supabase
      .from('ielts_recall_items')
      .select('lesson_id, item_key, interval_index')
      .eq('user_id', auth.user.id);

    for (const row of existingRows ?? []) {
      existingIndexMap.set(
        `${row.lesson_id}::${row.item_key}`,
        clampRecallIntervalIndex(row.interval_index)
      );
    }
  }

  const outcomes: IeltsSpacedRecallReviewItemOutcome[] = [];
  let score = 0;

  for (const review of parsed.data.reviews) {
    const lesson = GENERATED_IELTS_LESSONS_BY_ID[review.lessonId];
    if (!lesson) continue;

    const retrievalItems = lesson.content.recall.retrievalItems;
    const itemIdx = retrievalItems.findIndex(
      (entry) => entry.id === review.itemKey
    );
    const item = itemIdx >= 0 ? retrievalItems[itemIdx] : retrievalItems[0];
    if (!item) continue;

    const expectedAnswer = item.answer ?? item.expectedKeyPoints[0] ?? '';
    const isCorrect =
      review.selectedAnswer.trim().toLowerCase() ===
      expectedAnswer.trim().toLowerCase();
    if (isCorrect) score += 1;

    const compositeKey = `${lesson.id}::${item.id}`;
    const currentIndex = existingIndexMap.get(compositeKey) ?? 0;
    const baseSchedule = computeNextRecallSchedule({
      currentIntervalIndex: currentIndex,
      wasCorrect: isCorrect,
      nowMs,
    });
    let nextSchedule = baseSchedule;
    if (
      isCorrect &&
      currentIndex === 3 &&
      review.spokenRepairTranscript !== undefined
    ) {
      const repair = evaluateSpokenRecallRepair({
        spokenTranscript: review.spokenRepairTranscript,
        targetModelAnswer: expectedAnswer,
        vertical: 'ielts',
      });
      if (!repair.passed) {
        nextSchedule = {
          ...baseSchedule,
          nextIntervalIndex: 3,
          nextIntervalDays: 3,
          nextDueAt: new Date(nowMs + 3 * 86_400_000).toISOString(),
          mastered: false,
          transitionLabel: `14d Mastery Held — ${repair.coachingNote}`,
        };
      }
    }
    const errorGenomeTag = normalizeIeltsErrorGenomeFamily(
      lesson.content.recall.errorGenomeTags[Math.max(0, itemIdx)] ??
        lesson.content.recall.errorGenomeTags[0] ??
        'eg_pacing_weight_misallocation'
    );

    outcomes.push({
      lessonId: lesson.id,
      itemKey: item.id,
      errorGenomeTag,
      isCorrect,
      selectedAnswer: review.selectedAnswer,
      expectedAnswer,
      explanation: item.explanation,
      nextIntervalIndex: nextSchedule.nextIntervalIndex,
      nextIntervalDays: nextSchedule.nextIntervalDays,
      mastered: nextSchedule.mastered,
      nextDueAt: nextSchedule.nextDueAt,
      transitionLabel: nextSchedule.transitionLabel,
      spiralBridges: lesson.spiralBridges,
    });
  }

  if (outcomes.length === 0) {
    return {
      ok: false,
      error: 'No valid recall items were matched in this batch.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      outcomes: [],
      xpAwarded: 0,
    };
  }

  const total = outcomes.length;
  const scorePct = Math.round((score / total) * 100);
  const passed = scorePct >= 70;
  let xpAwarded = 0;
  let newTotalXp: number | undefined;

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const reviewedAt = new Date(nowMs).toISOString();
    for (const outcome of outcomes) {
      store.recallItemsByKey[`${outcome.lessonId}::${outcome.itemKey}`] = {
        lessonId: outcome.lessonId,
        itemKey: outcome.itemKey,
        errorGenomeTag: outcome.errorGenomeTag,
        intervalIndex: outcome.nextIntervalIndex,
        intervalDays: outcome.nextIntervalDays,
        nextDueAt: outcome.nextDueAt,
        lastReviewedAt: reviewedAt,
        mastered: outcome.mastered,
      };
    }
    if (passed) {
      xpAwarded = 25;
    }
    revalidatePath('/ielts');
    revalidatePath('/ielts/simulations/ielts-m8-s1');
    return {
      ok: true,
      score,
      total,
      scorePct,
      passed,
      outcomes,
      xpAwarded,
    };
  }

  const reviewedAt = new Date(nowMs).toISOString();
  const upsertRows = outcomes.map((outcome) => ({
    user_id: auth.user.id,
    lesson_id: outcome.lessonId,
    item_key: outcome.itemKey,
    error_genome_tag: outcome.errorGenomeTag,
    interval_index: outcome.nextIntervalIndex,
    interval_days: outcome.nextIntervalDays,
    next_due_at: outcome.nextDueAt,
    last_reviewed_at: reviewedAt,
    mastered: outcome.mastered,
  }));

  await auth.supabase
    .from('ielts_recall_items')
    .upsert(upsertRows, { onConflict: 'user_id,lesson_id,item_key' });

  if (passed) {
    const xpResult = await awardServerFluencyXp(
      auth.user.id,
      25,
      `ielts_spaced_vault_batch:${total}`
    );
    if (xpResult.awarded) {
      xpAwarded = 25;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(auth.user.id);
  revalidatePath('/ielts');
  revalidatePath('/ielts/simulations/ielts-m8-s1');
  revalidatePath('/dashboard');
  revalidatePath('/progress');

  return {
    ok: true,
    score,
    total,
    scorePct,
    passed,
    outcomes,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}

export async function submitIeltsDiagnosticTriageAction(
  input: z.input<typeof submitDiagnosticTriageSchema>
): Promise<SubmitIeltsDiagnosticTriageResult> {
  const parsed = submitDiagnosticTriageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid IELTS diagnostic triage submission.',
      evaluation: null,
      seededRecallCount: 0,
      completedAt: null,
    };
  }

  const answeredCount = IELTS_DIAGNOSTIC_TRIAGE_ITEMS.filter((item) =>
    Boolean(parsed.data.answers[item.id])
  ).length;
  if (answeredCount < IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length) {
    return {
      ok: false,
      error: `Please answer all ${IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length} diagnostic questions (${answeredCount}/${IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length} completed).`,
      evaluation: null,
      seededRecallCount: 0,
      completedAt: null,
    };
  }

  const track: IeltsActiveTrack = parsed.data.track ?? 'academic';
  const targetBand = normalizeTargetBand(parsed.data.targetBand);
  const evaluation = evaluateIeltsDiagnosticTriage(
    parsed.data.answers,
    targetBand,
    track
  );

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your IELTS Diagnostic Triage results.',
      evaluation: null,
      seededRecallCount: 0,
      completedAt: null,
    };
  }

  const completedAt = new Date().toISOString();
  const nextDueAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // Map missed diagnostic Error-Genomes to real authored retrieval item keys
  const missedSeeds: Array<{
    lessonId: string;
    itemKey: string;
    errorGenomeTag: string;
  }> = [];
  const seenKeys = new Set<string>();
  for (const item of IELTS_DIAGNOSTIC_TRIAGE_ITEMS) {
    const picked = (parsed.data.answers[item.id] ?? '').trim().toLowerCase();
    const expected = item.correctAnswer.trim().toLowerCase();
    if (picked === expected) continue;

    const lesson = GENERATED_IELTS_LESSONS_BY_ID[item.recommendedLessonId];
    const firstRecallItem = lesson?.content.recall.retrievalItems[0];
    if (!lesson || !firstRecallItem) continue;

    const composite = `${lesson.id}::${firstRecallItem.id}`;
    if (seenKeys.has(composite)) continue;
    seenKeys.add(composite);
    missedSeeds.push({
      lessonId: lesson.id,
      itemKey: firstRecallItem.id,
      errorGenomeTag: normalizeIeltsErrorGenomeFamily(item.errorGenomeTag),
    });
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: track,
      targetBand,
      triageCompletedAt: completedAt,
      weakestCriteria: evaluation.weakestCriteria,
    };
    const immediateDueAt = new Date(Date.now() - 1000).toISOString();
    for (const seed of missedSeeds) {
      store.recallItemsByKey[`${seed.lessonId}::${seed.itemKey}`] = {
        lessonId: seed.lessonId,
        itemKey: seed.itemKey,
        errorGenomeTag: seed.errorGenomeTag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: immediateDueAt,
        lastReviewedAt: null,
        mastered: false,
      };
    }
    revalidatePath('/ielts');
    revalidatePath('/ielts/simulations/ielts-m8-s1');
    return {
      ok: true,
      evaluation,
      seededRecallCount: missedSeeds.length,
      completedAt,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`ielts-triage:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before re-submitting your IELTS diagnostic.',
      evaluation: null,
      seededRecallCount: 0,
      completedAt: null,
    };
  }

  // Strictly RLS-backed writes via createSupabaseServerClient()
  await supabase.from('ielts_preferences').upsert(
    {
      user_id: user.id,
      selected_track: track,
      target_band: targetBand,
      triage_completed_at: completedAt,
      weakest_criteria: evaluation.weakestCriteria,
      updated_at: completedAt,
    },
    { onConflict: 'user_id' }
  );

  if (missedSeeds.length > 0) {
    const recallRows = missedSeeds.map((seed) => ({
      user_id: user.id,
      lesson_id: seed.lessonId,
      item_key: seed.itemKey,
      error_genome_tag: seed.errorGenomeTag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueAt,
      last_reviewed_at: null,
      mastered: false,
    }));
    await supabase
      .from('ielts_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/ielts');
  revalidatePath('/ielts/simulations/ielts-m8-s1');

  return {
    ok: true,
    evaluation,
    seededRecallCount: missedSeeds.length,
    completedAt,
  };
}

export interface SubmitIeltsMockSimulationResult {
  ok: boolean;
  error?: string;
  examForm?: IeltsMockFormId;
  fatigueTelemetry?: IeltsEnduranceFatigueTelemetry | null;
  attempt: IeltsMockAttemptSummary | null;
  overallBand: number;
  overallMath: {
    rawMean: number;
    overallBand: number;
    nextHalfBandGap: number;
    formulaSummary: string;
  } | null;
  paperBands: Partial<Record<IeltsMockPaperBandKey, number>>;
  writingWeightMath: {
    task1Band: number;
    task2Band: number;
    weightedRaw: number;
    writingBand: number;
  } | null;
  listeningEvaluation: IeltsListeningEvaluationResult | null;
  readingEvaluation: IeltsReadingSetEvaluation | null;
  writingTask1Evaluation: IeltsWritingEvaluationResult | null;
  writingTask2Evaluation: IeltsWritingEvaluationResult | null;
  speakingEvaluation: IeltsSpeakingEvaluationResult | null;
  weakestPaper: IeltsMockPaperBandKey | null;
  weakestPaperAdvice: string | null;
  xpAwarded: number;
  newTotalXp?: number;
}

export async function submitIeltsMockSimulationAction(
  input: z.input<typeof submitMockSimulationSchema>
): Promise<SubmitIeltsMockSimulationResult> {
  const emptyError = (error: string): SubmitIeltsMockSimulationResult => ({
    ok: false,
    error,
    attempt: null,
    overallBand: 0,
    overallMath: null,
    paperBands: {},
    writingWeightMath: null,
    listeningEvaluation: null,
    readingEvaluation: null,
    writingTask1Evaluation: null,
    writingTask2Evaluation: null,
    speakingEvaluation: null,
    weakestPaper: null,
    weakestPaperAdvice: null,
    xpAwarded: 0,
  });

  const parsed = submitMockSimulationSchema.safeParse(input);
  if (!parsed.success) {
    return emptyError(
      parsed.error.issues[0]?.message ?? 'Invalid IELTS mock simulation payload.'
    );
  }

  const {
    slotId,
    track,
    examForm,
    listeningAnswers,
    readingAnswers,
    readingProofPicks,
    writingTask1Draft,
    writingTask2Draft,
    speakingResponses,
  } = parsed.data;

  const bundle = await getIeltsSimulationBundleBySlotId(slotId, track);
  if (!bundle) {
    return emptyError('IELTS simulation slot not found.');
  }

  const selectedForm: IeltsMockFormId =
    examForm === 'form_b' && bundle.formB ? 'form_b' : 'form_a';
  const activeListeningSections =
    selectedForm === 'form_b' && bundle.formB?.listeningSections
      ? bundle.formB.listeningSections
      : bundle.listeningSections;
  const activeReadingPassagesPack =
    selectedForm === 'form_b' && bundle.formB?.readingPassages
      ? bundle.formB.readingPassages
      : bundle.readingPassages;
  const activeGtReadingPassagesPack =
    selectedForm === 'form_b' && bundle.formB?.gtReadingPassages
      ? bundle.formB.gtReadingPassages
      : bundle.gtReadingPassages;
  const activeWritingTask1Pack =
    selectedForm === 'form_b' && bundle.formB?.writingTask1
      ? bundle.formB.writingTask1
      : bundle.writingTask1;
  const activeWritingTask2Pack =
    selectedForm === 'form_b' && bundle.formB?.writingTask2
      ? bundle.formB.writingTask2
      : bundle.writingTask2;
  const activeSpeakingSectionPack =
    selectedForm === 'form_b' && bundle.formB?.speakingSection
      ? bundle.formB.speakingSection
      : bundle.speakingSection;

  const effectiveTrack: IeltsActiveTrack =
    bundle.slot.track === 'academic'
      ? 'academic'
      : bundle.slot.track === 'general_training'
        ? 'general_training'
        : track;

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return emptyError(
      'Please sign in to submit your IELTS simulation and save your Band Report.'
    );
  }

  if (auth.mode === 'supabase') {
    const rate = await checkDistributedRateLimit(
      `ielts-mock:${auth.user.id}:${slotId}`,
      12,
      10 * 60_000
    );
    if (!rate.allowed) {
      return emptyError(
        'Too many rapid simulation submissions. Please wait a few minutes.'
      );
    }
  }

  const covered = new Set(bundle.slot.coveredPapers);
  const paperBands: Partial<Record<IeltsMockPaperBandKey, number>> = {};

  // 1. Listening Paper Evaluation
  let listeningEvaluation: IeltsListeningEvaluationResult | null = null;
  let listeningOutcomes: boolean[] = [];
  if (covered.has('listening') && activeListeningSections) {
    const allListeningQuestions = activeListeningSections.flatMap(
      (sec) => sec.mastery.questions
    );
    listeningEvaluation = evaluateIeltsListeningAttempt(
      allListeningQuestions,
      listeningAnswers ?? {}
    );
    listeningOutcomes = listeningEvaluation.items.map((item) => item.isCorrect);
    paperBands.listening = listeningEvaluation.estimatedBand;
  }

  // 2. Reading Paper Evaluation
  let readingEvaluation: IeltsReadingSetEvaluation | null = null;
  let readingOutcomes: boolean[] = [];
  if (covered.has('reading')) {
    const activePassages =
      slotId === 'ielts-m8-s5' && effectiveTrack === 'general_training'
        ? (activeGtReadingPassagesPack ?? activeReadingPassagesPack ?? [])
        : (activeReadingPassagesPack ?? []);
    const allReadingQuestions = activePassages.flatMap(
      (p) => p.mastery.questions
    );
    const readingCurveTrack =
      slotId === 'ielts-m8-s3' ||
      (slotId === 'ielts-m8-s5' && effectiveTrack === 'general_training')
        ? 'general_training'
        : 'academic';

    readingEvaluation = evaluateIeltsReadingSet(
      allReadingQuestions,
      readingAnswers ?? {},
      readingProofPicks ?? {},
      readingCurveTrack
    );
    readingOutcomes = allReadingQuestions.map((q) =>
      Boolean(readingEvaluation?.itemResults[q.id]?.isCorrect)
    );
    paperBands.reading = readingEvaluation.estimatedBand;
  }

  const fatigueSourceOutcomes =
    readingOutcomes.length >= 2
      ? readingOutcomes
      : listeningOutcomes.length >= 2
        ? listeningOutcomes
        : [];
  const fatigueTelemetry: IeltsEnduranceFatigueTelemetry | null =
    fatigueSourceOutcomes.length >= 2
      ? computeIeltsEnduranceFatigueTelemetry({
          formId: selectedForm,
          itemOutcomes: fatigueSourceOutcomes,
        })
      : null;

  // 3. Writing Task 1 + Task 2 Evaluation (1:2 Official Double Weighting)
  let writingTask1Evaluation: IeltsWritingEvaluationResult | null = null;
  let writingTask2Evaluation: IeltsWritingEvaluationResult | null = null;
  let writingWeightMath: {
    task1Band: number;
    task2Band: number;
    weightedRaw: number;
    writingBand: number;
  } | null = null;

  if (
    (covered.has('writing_task1') || covered.has('writing_task2')) &&
    activeWritingTask1Pack &&
    activeWritingTask2Pack
  ) {
    const t1Draft = (writingTask1Draft ?? '').trim();
    const t2Draft = (writingTask2Draft ?? '').trim();

    const activeTask1 =
      effectiveTrack === 'general_training'
        ? activeWritingTask1Pack.gtMastery
        : activeWritingTask1Pack.academicMastery;

    const t1Input = {
      kind: 'writing_task1' as const,
      track: activeTask1.track,
      genre: activeTask1.genre,
      promptText: activeTask1.prompt,
      draftText: t1Draft,
      minWords: activeTask1.minWords,
      requiredOverviewTrends: activeTask1.requiredOverviewTrends,
      rubricFocusNotes: activeTask1.rubricFocusNotes,
    };

    const activeTask2 = activeWritingTask2Pack.mastery;
    const t2Input = {
      kind: 'writing_task2' as const,
      genre: activeTask2.genre,
      promptText: activeTask2.prompt,
      draftText: t2Draft,
      minWords: activeTask2.minWords,
      copiedPromptPhrases: activeTask2.copiedPromptPhrasesToDiscount,
      mechanicalLinkerWatchlist: activeTask2.mechanicalLinkerWatchlist,
      rubricFocusNotes: activeTask2.rubricFocusNotes,
    };

    const t1Scan = scanIeltsWritingDraft(t1Input);
    const t2Scan = scanIeltsWritingDraft(t2Input);

    if (
      slotId === 'ielts-m8-s6' &&
      (t1Scan.validWordCount < 20 || t1Scan.isNonAttemptOrGibberish) &&
      (t2Scan.validWordCount < 20 || t2Scan.isNonAttemptOrGibberish)
    ) {
      return emptyError(
        'Please write at least 20 valid English words in Task 1 or Task 2 before submitting your Writing One-Skill Retake.'
      );
    }

    writingTask1Evaluation =
      t1Scan.validWordCount >= 20 && !t1Scan.isNonAttemptOrGibberish
        ? await gradeIeltsWritingSubmission(t1Input)
        : buildDeterministicIeltsWritingEvaluation(t1Input);

    writingTask2Evaluation =
      t2Scan.validWordCount >= 20 && !t2Scan.isNonAttemptOrGibberish
        ? await gradeIeltsWritingSubmission(t2Input)
        : buildDeterministicIeltsWritingEvaluation(t2Input);

    const combined = computeIeltsWritingPaperBand(
      writingTask1Evaluation.overallBand,
      writingTask2Evaluation.overallBand
    );
    paperBands.writing_task1 = writingTask1Evaluation.overallBand;
    paperBands.writing_task2 = writingTask2Evaluation.overallBand;
    paperBands.writing = combined.writingBand;
    writingWeightMath = {
      task1Band: writingTask1Evaluation.overallBand,
      task2Band: writingTask2Evaluation.overallBand,
      weightedRaw: combined.weightedRaw,
      writingBand: combined.writingBand,
    };
  }

  // 4. Speaking Paper Evaluation (FC · LR · GRA · P)
  let speakingEvaluation: IeltsSpeakingEvaluationResult | null = null;
  if (covered.has('speaking') && activeSpeakingSectionPack) {
    const mastery = activeSpeakingSectionPack.mastery;
    const submittedResponses: IeltsSpeakingPromptResponseInput[] =
      speakingResponses ?? [];
    const nonEmptyCount = submittedResponses.filter(
      (r) => r.transcript.trim().length > 0
    ).length;

    if (slotId === 'ielts-m8-s7' && nonEmptyCount === 0) {
      return emptyError(
        'Please record or enter at least one Speaking response before submitting your One-Skill Retake.'
      );
    }

    const fallbackResponses: IeltsSpeakingPromptResponseInput[] =
      submittedResponses.length > 0
        ? submittedResponses
        : [
            {
              promptId: 'sim-part1-q1',
              partLabel: 'part1',
              promptText:
                mastery.part1Questions?.[0] ?? 'Part 1 Interview Question',
              transcript: '',
              durationSec: 0,
              inputMode: 'typed_quiet_lab',
            },
          ];

    speakingEvaluation =
      nonEmptyCount > 0
        ? await gradeIeltsSpeakingSubmission({
            partFocus: mastery.partFocus,
            responses: fallbackResponses,
            rubricFocusNotes: mastery.rubricFocusNotes,
          })
        : buildDeterministicIeltsSpeakingEvaluation({
            partFocus: mastery.partFocus,
            responses: fallbackResponses,
            rubricFocusNotes: mastery.rubricFocusNotes,
          });
    paperBands.speaking = speakingEvaluation.overallBand;
  }

  // 5. Compute Official Overall Band & Diagnostic Weakest Paper
  const isFullMock =
    bundle.slot.mode === 'full_mock_academic' ||
    bundle.slot.mode === 'full_mock_general_training';

  let overallBand = 0;
  let overallMath: SubmitIeltsMockSimulationResult['overallMath'] = null;

  if (isFullMock) {
    const lBand = paperBands.listening ?? 0.0;
    const rBand = paperBands.reading ?? 0.0;
    const wBand = paperBands.writing ?? 0.0;
    const sBand = paperBands.speaking ?? 0.0;
    const rounded = roundIeltsOverallBand([lBand, rBand, wBand, sBand]);
    overallBand = rounded.overallBand;
    overallMath = {
      rawMean: rounded.rawMean,
      overallBand: rounded.overallBand,
      nextHalfBandGap: rounded.nextHalfBandGap,
      formulaSummary: `(${lBand.toFixed(1)} L + ${rBand.toFixed(1)} R + ${wBand.toFixed(1)} W + ${sBand.toFixed(1)} S) ÷ 4 = ${rounded.rawMean.toFixed(2)} → Official Band ${rounded.overallBand.toFixed(1)}`,
    };
  } else {
    overallBand =
      paperBands.listening ??
      paperBands.reading ??
      paperBands.writing ??
      paperBands.speaking ??
      0.0;
    overallMath = {
      rawMean: overallBand,
      overallBand,
      nextHalfBandGap: overallBand >= 9 ? 0 : 0.5,
      formulaSummary: `One-Skill Retake Paper Band = ${overallBand.toFixed(1)}`,
    };
  }

  const scoredCorePapers: Array<[IeltsMockPaperBandKey, number]> = [];
  for (const key of ['listening', 'reading', 'writing', 'speaking'] as const) {
    const val = paperBands[key];
    if (typeof val === 'number') {
      scoredCorePapers.push([key, val]);
    }
  }
  scoredCorePapers.sort((a, b) => a[1] - b[1]);
  const weakestEntry = scoredCorePapers[0];
  const weakestPaper = weakestEntry ? weakestEntry[0] : null;
  const weakestPaperAdvice =
    weakestPaper === 'listening'
      ? 'Target M5 single-play self-correction buffering, North-Up spatial orientation, and hyphen-aware spelling checks.'
      : weakestPaper === 'reading'
        ? 'Target M2 20-minute passage pacing, verbatim proof-span pinning, and strict FALSE vs. NOT GIVEN verification.'
        : weakestPaper === 'writing'
          ? 'Protect Task 2 double weighting (2/3 of Writing), include an explicit Task 1 macro overview, and eliminate mechanical linkers.'
          : weakestPaper === 'speaking'
            ? 'Sustain 3-sentence Part 1 arcs, 120s Part 2 temporal spines, Part 3 Societal Zoom-Out, and live microphone recordings for full Pronunciation credit.'
            : null;

  const completedAt = new Date().toISOString();
  const allCoveredPapersAttempted =
    scoredCorePapers.length > 0 && scoredCorePapers.every(([, b]) => b >= 4.0);
  const qualifiesForMockXp = allCoveredPapersAttempted && overallBand >= 5.0;
  const milestoneXpAmount = isFullMock ? 60 : 35;
  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  let attemptId = `sim-${slotId}-${Date.now()}`;

  const attemptSummary: IeltsMockAttemptSummary = {
    id: attemptId,
    slotId,
    mode: bundle.slot.mode,
    track: effectiveTrack,
    overallBand,
    paperBands,
    status: 'completed',
    completedAt,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewIeltsStore();
    const hasPriorQualifyingAttempt = store.mockAttempts.some(
      (a) => a.slotId === slotId && a.overallBand >= 5.0
    );
    store.mockAttempts = [attemptSummary, ...store.mockAttempts];
    if (qualifiesForMockXp && !hasPriorQualifyingAttempt) {
      xpAwarded = milestoneXpAmount;
    }
    revalidatePath('/ielts');
    revalidatePath(`/ielts/simulations/${slotId}`);
    return {
      ok: true,
      examForm: selectedForm,
      fatigueTelemetry,
      attempt: attemptSummary,
      overallBand,
      overallMath,
      paperBands,
      writingWeightMath,
      listeningEvaluation,
      readingEvaluation,
      writingTask1Evaluation,
      writingTask2Evaluation,
      speakingEvaluation,
      weakestPaper,
      weakestPaperAdvice,
      xpAwarded,
    };
  }

  const { data: priorQualifying } = await auth.supabase
    .from('ielts_mock_attempts')
    .select('id')
    .eq('user_id', auth.user.id)
    .eq('slot_id', slotId)
    .eq('status', 'completed')
    .gte('overall_band', 5.0)
    .limit(1)
    .maybeSingle();
  const hasPriorQualifyingAttempt = Boolean(priorQualifying?.id);

  const { data: insertedRow } = await auth.supabase
    .from('ielts_mock_attempts')
    .insert({
      user_id: auth.user.id,
      slot_id: slotId,
      mode: bundle.slot.mode,
      track: effectiveTrack,
      overall_band: overallBand,
      paper_bands_json: paperBands as unknown as Json,
      status: 'completed',
      completed_at: completedAt,
    })
    .select('id')
    .maybeSingle();

  if (insertedRow?.id) {
    attemptId = insertedRow.id;
    attemptSummary.id = attemptId;
  }

  if (qualifiesForMockXp && !hasPriorQualifyingAttempt) {
    const xpResult = await awardServerFluencyXp(
      auth.user.id,
      milestoneXpAmount,
      `ielts_m8_simulation:${slotId}`
    );
    if (xpResult.awarded) {
      xpAwarded = milestoneXpAmount;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(auth.user.id);
  revalidatePath('/ielts');
  revalidatePath(`/ielts/simulations/${slotId}`);
  revalidatePath('/dashboard');
  revalidatePath('/progress');

  return {
    ok: true,
    examForm: selectedForm,
    fatigueTelemetry,
    attempt: attemptSummary,
    overallBand,
    overallMath,
    paperBands,
    writingWeightMath,
    listeningEvaluation,
    readingEvaluation,
    writingTask1Evaluation,
    writingTask2Evaluation,
    speakingEvaluation,
    weakestPaper,
    weakestPaperAdvice,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}
