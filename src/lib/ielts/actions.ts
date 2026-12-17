'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { normalizeIeltsCompletedStages } from '@/lib/ielts/band-math';
import { GENERATED_IELTS_LESSONS_BY_ID } from '@/lib/ielts/generated-ielts';
import {
  buildEmptyIeltsLessonProgress,
  getDevPreviewIeltsStore,
} from '@/lib/ielts/queries';
import {
  evaluateIeltsListeningAttempt,
  type IeltsListeningEvaluationResult,
} from '@/lib/ielts/listening-evaluator';
import {
  evaluateIeltsReadingSet,
  type IeltsReadingQuestionEvaluation,
} from '@/lib/ielts/reading-evaluator';
import type {
  IeltsSpeakingEvaluationResult,
  IeltsSpeakingPromptResponseInput,
} from '@/lib/ielts/speaking-evaluator';
import { gradeIeltsSpeakingSubmission } from '@/lib/ielts/speaking-groq-grader';
import {
  countIeltsDraftWords,
  type IeltsWritingEvaluationResult,
} from '@/lib/ielts/writing-evaluator';
import { gradeIeltsWritingSubmission } from '@/lib/ielts/writing-groq-grader';
import { checkDistributedRateLimit, checkRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  IeltsActiveTrack,
  IeltsLessonProgressRecord,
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
    estimatedBand: 5.5,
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
  const rawWords = countIeltsDraftWords(draftText);
  if (rawWords < 30) {
    return {
      ok: false,
      error: `Please write at least 30 words before grading your IELTS response (currently ${rawWords} words).`,
      evaluation: null,
      completedStages: [],
    };
  }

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
    })
  );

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
    missedItemIds.length > 0 ? recall.errorGenomeTags : [];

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
    const defaultTag = recall.errorGenomeTags[0] ?? 'ielts_recall_review';
    const recallRows = missedItemIds.map((itemKey, idx) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: itemKey,
      error_genome_tag: recall.errorGenomeTags[idx] ?? defaultTag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueAt,
      last_reviewed_at: new Date().toISOString(),
      mastered: false,
    }));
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
