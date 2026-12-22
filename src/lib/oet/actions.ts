'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { OET_AUTHORED_LESSONS_BY_ID } from '@/lib/oet/blueprint';
import {
  evaluateOetListeningStudio,
  type OetListeningEvaluationResult,
} from '@/lib/oet/listening-evaluator';
import {
  buildEmptyOetLessonProgress,
  getDevPreviewOetStore,
  isMissingOetTableError,
} from '@/lib/oet/queries';
import {
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
  type OetReadingPartAEvaluationResult,
  type OetReadingPartsBCEvaluationResult,
} from '@/lib/oet/reading-evaluator';
import {
  mapRawReceptiveToOetScaledScore,
  normalizeOetCompletedStages,
  roundToOetTenPointStep,
} from '@/lib/oet/score-math';
import { gradeOetSpeakingSubmission } from '@/lib/oet/speaking-groq-grader';
import { evaluateOetCaseNoteTriage } from '@/lib/oet/writing-evaluator';
import { gradeOetWritingSubmission } from '@/lib/oet/writing-groq-grader';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  OetCaseNoteTriageEvaluation,
  OetRegulatorId,
  OetSelectableProfession,
  OetSkillModuleId,
  OetSpeakingEvaluationResult,
  OetWritingEvaluationResult,
} from '@/types/oet';

const OET_LESSON_XP_BONUS = 45;

const updateOetPreferencesSchema = z.object({
  selectedProfession: z.enum([
    'medicine',
    'nursing',
    'pharmacy',
    'dentistry',
    'physiotherapy',
  ]),
  targetRegulator: z.enum([
    'uk_gmc',
    'australia_ahpra',
    'uk_nmc',
    'us_ecfmg',
    'ireland_imc',
    'ireland_nmbi',
    'nz_mcnz',
  ]),
  targetScore: z.number().int().min(300).max(500).optional(),
});

const recordOetStageCompletionSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  moduleId: z.enum(['o1', 'o2', 'o3', 'o4', 'o5', 'o6']),
  stageIndex: z.number().int().min(0).max(4),
  coreMicroCheckPassed: z.boolean().optional(),
});

const submitOetOrientationMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  correctCount: z.number().int().min(0).max(20),
  totalCount: z.number().int().min(1).max(20),
  weakestCriteria: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  answersPayload: z.record(z.string().min(1), z.string().max(400)).optional(),
});

const submitOetRecallSprintSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answers: z.record(z.string().min(1), z.string().min(1).max(400)),
  elapsedSec: z.number().int().min(0).max(900).optional(),
});

const submitOetReceptiveMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  studioKind: z.enum(['reading_part_a', 'reading_parts_bc', 'listening']),
  answers: z.record(z.string().min(1), z.string().max(400)),
  elapsedSec: z.number().int().min(0).max(3600).optional(),
});

const submitOetWritingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  professionTrack: z.enum(['medicine', 'nursing']),
  triageDecisions: z
    .record(z.string().min(1).max(60), z.enum(['keep', 'synthesize', 'omit']))
    .optional(),
  draftText: z.string().min(1).max(8000),
  elapsedSec: z.number().int().min(0).max(7200).optional(),
});

export interface SubmitOetWritingMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: OetWritingEvaluationResult | null;
  triage: OetCaseNoteTriageEvaluation | null;
  completedStages: number[];
  queuedRecallTags: string[];
}

const submitOetSpeakingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  professionTrack: z.enum(['medicine', 'nursing']),
  prepCheckedIds: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  turns: z
    .array(
      z.object({
        exchangeId: z.string().trim().min(1).max(60),
        transcript: z.string().max(4000),
        durationSec: z.number().min(0).max(600),
        inputMode: z.enum(['voice', 'typed_quiet_lab']),
        phonationRatio: z.number().min(0).max(1).optional(),
        longPauseCount: z.number().int().min(0).max(100).optional(),
      })
    )
    .min(1)
    .max(8),
  coopModeUsed: z.boolean().optional(),
  peerChecklistIds: z
    .array(z.string().trim().min(1).max(60))
    .max(20)
    .optional(),
  elapsedSec: z.number().int().min(0).max(3600).optional(),
});

export interface SubmitOetSpeakingMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: OetSpeakingEvaluationResult | null;
  completedStages: number[];
  queuedRecallTags: string[];
}

export type OetReceptiveStudioEvaluation =
  | OetReadingPartAEvaluationResult
  | OetReadingPartsBCEvaluationResult
  | OetListeningEvaluationResult;

export interface SubmitOetReceptiveMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: OetReceptiveStudioEvaluation | null;
  completedStages: number[];
  queuedRecallTags: string[];
}

export interface UpdateOetPreferencesResult {
  ok: boolean;
  error?: string;
  selectedProfession: OetSelectableProfession;
  targetRegulator: OetRegulatorId;
  targetScore: number;
}

export interface RecordOetStageCompletionResult {
  ok: boolean;
  error?: string;
  completedStages: number[];
  coreMicroCheckPassed: boolean;
}

export interface SubmitOetOrientationMasteryResult {
  ok: boolean;
  error?: string;
  scorePct: number;
  estimatedScaledScore: number;
  passed: boolean;
  completedStages: number[];
}

export interface SubmitOetRecallSprintResult {
  ok: boolean;
  error?: string;
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  missedItemIds: string[];
  correctByItemId: Record<string, string>;
  scheduledRecallTags: string[];
  completedStages: number[];
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

async function getAuthenticatedOetClient() {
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

function normalizeTargetScore(raw?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 360;
  return Math.min(500, Math.max(300, roundToOetTenPointStep(raw)));
}

export async function updateOetPreferencesAction(
  input: z.input<typeof updateOetPreferencesSchema>
): Promise<UpdateOetPreferencesResult> {
  const parsed = updateOetPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid OET preferences.',
      selectedProfession: 'medicine',
      targetRegulator: 'uk_gmc',
      targetScore: 360,
    };
  }

  const { selectedProfession, targetRegulator } = parsed.data;
  const targetScore = normalizeTargetScore(parsed.data.targetScore);

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your OET Healthcare preferences.',
      selectedProfession,
      targetRegulator,
      targetScore,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    store.preferences = {
      ...store.preferences,
      selectedProfession,
      targetRegulator,
      targetScore,
    };
    revalidatePath('/oet');
    return { ok: true, selectedProfession, targetRegulator, targetScore };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`oet-pref:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before updating your OET settings again.',
      selectedProfession,
      targetRegulator,
      targetScore,
    };
  }

  const { error } = await supabase.from('oet_preferences').upsert(
    {
      user_id: user.id,
      selected_profession: selectedProfession,
      target_regulator: targetRegulator,
      target_score: targetScore,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    if (isMissingOetTableError(error)) {
      const store = getDevPreviewOetStore();
      store.preferences = {
        ...store.preferences,
        selectedProfession,
        targetRegulator,
        targetScore,
      };
    }
    return { ok: true, selectedProfession, targetRegulator, targetScore };
  }

  revalidatePath('/oet');
  return { ok: true, selectedProfession, targetRegulator, targetScore };
}

export async function recordOetStageCompletionAction(
  input: z.input<typeof recordOetStageCompletionSchema>
): Promise<RecordOetStageCompletionResult> {
  const parsed = recordOetStageCompletionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid stage update.',
      completedStages: [],
      coreMicroCheckPassed: false,
    };
  }

  const { lessonId, moduleId, stageIndex, coreMicroCheckPassed } = parsed.data;
  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your clinical lesson progress.',
      completedStages: [],
      coreMicroCheckPassed: false,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, moduleId);
    const nextStages = normalizeOetCompletedStages([
      ...existing.completedStages,
      stageIndex,
    ]);
    const nextCore = Boolean(
      existing.coreMicroCheckPassed || coreMicroCheckPassed
    );
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      coreMicroCheckPassed: nextCore,
      updatedAt: new Date().toISOString(),
    };
    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      completedStages: nextStages,
      coreMicroCheckPassed: nextCore,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, core_micro_check_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, moduleId);
    const nextStages = normalizeOetCompletedStages([
      ...existing.completedStages,
      stageIndex,
    ]);
    const nextCore = Boolean(
      existing.coreMicroCheckPassed || coreMicroCheckPassed
    );
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      coreMicroCheckPassed: nextCore,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      completedStages: nextStages,
      coreMicroCheckPassed: nextCore,
    };
  }

  const nextStages = normalizeOetCompletedStages([
    ...(existingRow?.completed_stages ?? []),
    stageIndex,
  ]);
  const nextCore = Boolean(
    existingRow?.core_micro_check_passed || coreMicroCheckPassed
  );

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: moduleId,
      profession_track: 'shared',
      completed_stages: nextStages,
      core_micro_check_passed: nextCore,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    completedStages: nextStages,
    coreMicroCheckPassed: nextCore,
  };
}

export async function submitOetOrientationMasteryAction(
  input: z.input<typeof submitOetOrientationMasterySchema>
): Promise<SubmitOetOrientationMasteryResult> {
  const parsed = submitOetOrientationMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid mastery submission.',
      scorePct: 0,
      estimatedScaledScore: 0,
      passed: false,
      completedStages: [],
    };
  }

  const { lessonId, correctCount, totalCount, weakestCriteria, answersPayload } =
    parsed.data;
  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  const moduleId: OetSkillModuleId = authored?.slot.moduleId ?? 'o1';
  const safeCorrect = Math.min(correctCount, totalCount);
  const scorePct = Math.round((safeCorrect / totalCount) * 100);
  const passThreshold =
    authored?.content.clinicalStudio.kind === 'orientation_simulator'
      ? authored.content.clinicalStudio.passThresholdPct
      : 75;
  const passed = scorePct >= passThreshold;
  const estimatedScaledScore = mapRawReceptiveToOetScaledScore(
    safeCorrect,
    totalCount
  );

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Clinical Studio simulation.',
      scorePct,
      estimatedScaledScore,
      passed,
      completedStages: [],
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, moduleId);
    const nextStages = passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: scorePct,
      estimatedScaledScore,
      masteryPayload: answersPayload ?? {},
      updatedAt: new Date().toISOString(),
    };
    if (weakestCriteria && weakestCriteria.length > 0) {
      store.preferences = {
        ...store.preferences,
        triageCompletedAt: new Date().toISOString(),
        weakestCriteria,
      };
    }
    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      scorePct,
      estimatedScaledScore,
      passed,
      completedStages: nextStages,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, mastery_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, moduleId);
    const nextStages = passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: scorePct,
      estimatedScaledScore,
      masteryPayload: answersPayload ?? {},
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      scorePct,
      estimatedScaledScore,
      passed,
      completedStages: nextStages,
    };
  }

  const nextStages = passed
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: moduleId,
      profession_track: 'shared',
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || passed),
      mastery_score_pct: scorePct,
      estimated_scaled_score: estimatedScaledScore,
      mastery_payload: (answersPayload ?? {}) as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (weakestCriteria && weakestCriteria.length > 0) {
    await supabase.from('oet_preferences').upsert(
      {
        user_id: user.id,
        triage_completed_at: new Date().toISOString(),
        weakest_criteria: weakestCriteria as Json,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    scorePct,
    estimatedScaledScore,
    passed,
    completedStages: nextStages,
  };
}

export async function submitOetRecallSprintAction(
  input: z.input<typeof submitOetRecallSprintSchema>
): Promise<SubmitOetRecallSprintResult> {
  const parsed = submitOetRecallSprintSchema.safeParse(input);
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
      scheduledRecallTags: [],
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const { lessonId, answers } = parsed.data;
  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'OET lesson not found.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedItemIds: [],
      correctByItemId: {},
      scheduledRecallTags: [],
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const items = authored.content.genomeRecall.items;
  const total = items.length;
  let score = 0;
  const missedItemIds: string[] = [];
  const correctByItemId: Record<string, string> = {};
  const missedTags = new Set<string>();

  for (const item of items) {
    correctByItemId[item.id] = item.correctAnswer;
    const chosen = (answers[item.id] ?? '').trim();
    if (chosen === item.correctAnswer) {
      score += 1;
    } else {
      missedItemIds.push(item.id);
      missedTags.add(item.errorGenomeId);
    }
  }

  const scorePct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = scorePct >= authored.content.genomeRecall.passThresholdPct;
  const scheduledRecallTags = Array.from(missedTags);
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Genome Recall sprint.',
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      scheduledRecallTags,
      completedStages: [],
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = passed
      ? normalizeOetCompletedStages([...existing.completedStages, 4])
      : existing.completedStages;

    for (const item of items) {
      if (missedItemIds.includes(item.id)) {
        const key = `${lessonId}::${item.id}`;
        store.recallItemsByKey[key] = {
          lessonId,
          itemKey: item.id,
          errorGenomeTag: item.errorGenomeId,
          intervalIndex: 0,
          intervalDays: 1,
          nextDueAt: nextDueIso,
          lastReviewedAt: new Date().toISOString(),
          mastered: false,
        };
      }
    }

    const eligibleForXp =
      !existing.milestoneAwarded && passed && nextStages.length >= 5;
    let xpAwarded = 0;
    let milestoneAwarded = existing.milestoneAwarded;
    if (eligibleForXp) {
      xpAwarded = OET_LESSON_XP_BONUS;
      milestoneAwarded = true;
      store.bonusXpEarned += OET_LESSON_XP_BONUS;
    }

    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      recallPassed: existing.recallPassed || passed,
      recallScorePct: scorePct,
      milestoneAwarded,
      updatedAt: new Date().toISOString(),
    };

    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      scheduledRecallTags,
      completedStages: nextStages,
      milestoneAwarded,
      xpAwarded,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, recall_passed, milestone_awarded')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = passed
      ? normalizeOetCompletedStages([...existing.completedStages, 4])
      : existing.completedStages;
    const eligibleForXp =
      !existing.milestoneAwarded && passed && nextStages.length >= 5;
    const xpAwarded = eligibleForXp ? OET_LESSON_XP_BONUS : 0;
    const milestoneAwarded = existing.milestoneAwarded || eligibleForXp;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      recallPassed: existing.recallPassed || passed,
      recallScorePct: scorePct,
      milestoneAwarded,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      score,
      total,
      scorePct,
      passed,
      missedItemIds,
      correctByItemId,
      scheduledRecallTags,
      completedStages: nextStages,
      milestoneAwarded,
      xpAwarded,
    };
  }

  const nextStages = passed
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 4])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      profession_track: 'shared',
      completed_stages: nextStages,
      recall_passed: Boolean(existingRow?.recall_passed || passed),
      recall_score_pct: scorePct,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  // Upsert missed Error-Genome items into 1d -> 3d -> 7d -> 14d spaced recall vault
  if (missedItemIds.length > 0) {
    const recallRows = items
      .filter((item) => missedItemIds.includes(item.id))
      .map((item) => ({
        user_id: user.id,
        lesson_id: lessonId,
        item_key: item.id,
        error_genome_tag: item.errorGenomeId,
        interval_index: 0,
        interval_days: 1,
        next_due_at: nextDueIso,
        last_reviewed_at: new Date().toISOString(),
        mastered: false,
      }));
    await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  let milestoneAwarded = Boolean(existingRow?.milestone_awarded);
  let xpAwarded = 0;
  let newTotalXp: number | undefined;

  if (!milestoneAwarded && passed && nextStages.length >= 5) {
    const { data: rpcXp, error: rpcErr } = await supabase.rpc(
      'award_oet_lesson_xp',
      {
        p_lesson_id: lessonId,
        p_amount: OET_LESSON_XP_BONUS,
      }
    );

    if (!rpcErr && typeof rpcXp === 'number') {
      milestoneAwarded = true;
      xpAwarded = OET_LESSON_XP_BONUS;
      newTotalXp = rpcXp;
    } else {
      // Fallback: still mark milestone on oet_lesson_progress if RPC is pending migration
      await supabase
        .from('oet_lesson_progress')
        .update({
          milestone_awarded: true,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId);
      milestoneAwarded = true;
      xpAwarded = OET_LESSON_XP_BONUS;
    }
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    score,
    total,
    scorePct,
    passed,
    missedItemIds,
    correctByItemId,
    scheduledRecallTags,
    completedStages: nextStages,
    milestoneAwarded,
    xpAwarded,
    newTotalXp,
  };
}

export async function submitOetReceptiveMasteryAction(
  input: z.input<typeof submitOetReceptiveMasterySchema>
): Promise<SubmitOetReceptiveMasteryResult> {
  const parsed = submitOetReceptiveMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid receptive studio submission.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const { lessonId, studioKind, answers, elapsedSec } = parsed.data;
  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'OET clinical lesson not found.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const studio = authored.content.clinicalStudio;
  if (studio.kind !== studioKind) {
    return {
      ok: false,
      error: 'Submitted studio mode does not match this clinical lesson.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  let evaluation: OetReceptiveStudioEvaluation;
  if (studio.kind === 'reading_part_a') {
    evaluation = evaluateOetReadingPartA(studio, answers);
  } else if (studio.kind === 'reading_parts_bc') {
    evaluation = evaluateOetReadingPartsBC(studio, answers);
  } else if (studio.kind === 'listening') {
    evaluation = evaluateOetListeningStudio(studio, answers);
  } else {
    return {
      ok: false,
      error: 'Unsupported clinical studio kind.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const queuedRecallTags = [...evaluation.triggeredErrorGenomeIds];
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const payloadSummary = {
    studioKind,
    score: evaluation.score,
    total: evaluation.total,
    scorePct: evaluation.scorePct,
    estimatedScaledScore: evaluation.estimatedScaledScore,
    elapsedSec: elapsedSec ?? null,
    answers,
  };

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Stage 4 clinical assessment.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;

    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct: evaluation.scorePct,
      estimatedScaledScore: evaluation.estimatedScaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };

    for (const tag of queuedRecallTags) {
      const itemKey = `studio-${tag}`;
      store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
        lessonId,
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: new Date().toISOString(),
        mastered: false,
      };
    }

    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, mastery_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct: evaluation.scorePct,
      estimatedScaledScore: evaluation.estimatedScaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const nextStages = evaluation.passed
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      profession_track: 'shared',
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || evaluation.passed),
      mastery_score_pct: evaluation.scorePct,
      estimated_scaled_score: evaluation.estimatedScaledScore,
      mastery_payload: payloadSummary as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (queuedRecallTags.length > 0) {
    const recallRows = queuedRecallTags.map((tag) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: `studio-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: new Date().toISOString(),
      mastered: false,
    }));
    await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    evaluation,
    completedStages: nextStages,
    queuedRecallTags,
  };
}

export async function submitOetWritingMasteryAction(
  input: z.input<typeof submitOetWritingMasterySchema>
): Promise<SubmitOetWritingMasteryResult> {
  const parsed = submitOetWritingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Please write a clinical letter draft before submitting for grading.',
      evaluation: null,
      triage: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const { lessonId, professionTrack, draftText, elapsedSec } = parsed.data;
  const triageDecisions = parsed.data.triageDecisions ?? {};
  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'OET writing lesson not found.',
      evaluation: null,
      triage: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const studio = authored.content.clinicalStudio;
  if (studio.kind !== 'writing_case_notes') {
    return {
      ok: false,
      error: 'This clinical lesson is not a Writing Case-Note studio.',
      evaluation: null,
      triage: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your clinical letter for 6-criterion grading.',
      evaluation: null,
      triage: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`oet-writing:${auth.user.id}`, 12, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error:
          'You have submitted several letters rapidly — please wait a minute before re-evaluating.',
        evaluation: null,
        triage: null,
        completedStages: [],
        queuedRecallTags: [],
      };
    }
  }

  const packet = studio.tracks[professionTrack];
  const triage = evaluateOetCaseNoteTriage(packet, triageDecisions);
  const evaluation = await gradeOetWritingSubmission({
    packet,
    draftText,
    triageDecisions,
    passScaledScore: studio.passScaledScore,
  });

  const masteryScorePct = Math.round((evaluation.rawTotalOutOf38 / 38) * 100);
  const queuedRecallTags = [...evaluation.triggeredErrorGenomeIds];
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const payloadSummary = {
    studioKind: 'writing_case_notes',
    professionTrack,
    draftText: draftText.slice(0, 8000),
    triageDecisions,
    triage,
    evaluation,
    elapsedSec: elapsedSec ?? null,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId, professionTrack);
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;

    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct,
      estimatedScaledScore: evaluation.scaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };

    for (const tag of queuedRecallTags) {
      const itemKey = `writing-${tag}`;
      store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
        lessonId,
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: new Date().toISOString(),
        mastered: false,
      };
    }

    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      evaluation,
      triage,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, mastery_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(lessonId, authored.slot.moduleId, professionTrack);
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct,
      estimatedScaledScore: evaluation.scaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      evaluation,
      triage,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const nextStages = evaluation.passed
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      profession_track: professionTrack,
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || evaluation.passed),
      mastery_score_pct: masteryScorePct,
      estimated_scaled_score: evaluation.scaledScore,
      mastery_payload: payloadSummary as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (queuedRecallTags.length > 0) {
    const recallRows = queuedRecallTags.map((tag) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: `writing-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: new Date().toISOString(),
      mastered: false,
    }));
    await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    evaluation,
    triage,
    completedStages: nextStages,
    queuedRecallTags,
  };
}

export async function submitOetSpeakingMasteryAction(
  input: z.input<typeof submitOetSpeakingMasterySchema>
): Promise<SubmitOetSpeakingMasteryResult> {
  const parsed = submitOetSpeakingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Complete at least one consultation turn before submitting for grading.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const {
    lessonId,
    professionTrack,
    prepCheckedIds,
    turns,
    coopModeUsed,
    peerChecklistIds,
    elapsedSec,
  } = parsed.data;

  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'OET speaking lesson not found.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const studio = authored.content.clinicalStudio;
  if (studio.kind !== 'speaking_roleplay') {
    return {
      ok: false,
      error: 'This clinical lesson is not a Speaking OSCE Role-Play studio.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error:
        'Please sign in to submit your 5-minute clinical consultation for 9-criterion grading.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`oet-speaking:${auth.user.id}`, 12, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error:
          'You have submitted several speaking consultations rapidly — please wait a minute before re-evaluating.',
        evaluation: null,
        completedStages: [],
        queuedRecallTags: [],
      };
    }
  }

  const card = studio.tracks[professionTrack];
  const evaluation = await gradeOetSpeakingSubmission({
    card,
    turns,
    passScaledScore: studio.passScaledScore,
  });

  const masteryScorePct = Math.round((evaluation.rawTotalOutOf39 / 39) * 100);
  const queuedRecallTags = [...evaluation.triggeredErrorGenomeIds];
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const payloadSummary = {
    studioKind: 'speaking_roleplay',
    professionTrack,
    prepCheckedIds: prepCheckedIds ?? [],
    turns,
    coopModeUsed: Boolean(coopModeUsed),
    peerChecklistIds: peerChecklistIds ?? [],
    evaluation,
    elapsedSec: elapsedSec ?? null,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(
        lessonId,
        authored.slot.moduleId,
        professionTrack
      );
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;

    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct,
      estimatedScaledScore: evaluation.scaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };

    for (const tag of queuedRecallTags) {
      const itemKey = `speaking-${tag}`;
      store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
        lessonId,
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: new Date().toISOString(),
        mastered: false,
      };
    }

    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, mastery_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingOetTableError(selectErr)) {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(
        lessonId,
        authored.slot.moduleId,
        professionTrack
      );
    const nextStages = evaluation.passed
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passed,
      masteryScorePct,
      estimatedScaledScore: evaluation.scaledScore,
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags,
    };
  }

  const nextStages = evaluation.passed
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      profession_track: professionTrack,
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || evaluation.passed),
      mastery_score_pct: masteryScorePct,
      estimated_scaled_score: evaluation.scaledScore,
      mastery_payload: payloadSummary as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (queuedRecallTags.length > 0) {
    const recallRows = queuedRecallTags.map((tag) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: `speaking-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: new Date().toISOString(),
      mastered: false,
    }));
    await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/lessons/${lessonId}`);
  return {
    ok: true,
    evaluation,
    completedStages: nextStages,
    queuedRecallTags,
  };
}
