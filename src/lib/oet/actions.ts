'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
  OET_MODULE_CATALOG,
} from '@/lib/oet/blueprint';
import {
  computeOetReceptiveStaminaTelemetry,
  evaluateOetDiagnosticTriage,
} from '@/lib/oet/diagnostic-triage';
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
  computeNextOetRecallState,
  normalizeOetErrorGenomeId,
} from '@/lib/oet/recall-scheduler';
import {
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
  type OetReadingPartAEvaluationResult,
  type OetReadingPartsBCEvaluationResult,
} from '@/lib/oet/reading-evaluator';
import {
  evaluateOetRegulatorPass,
  mapOetScoreToGrade,
  mapRawReceptiveToOetScaledScore,
  normalizeOetCompletedStages,
  OET_REGULATOR_PROFILES,
  roundToOetTenPointStep,
} from '@/lib/oet/score-math';
import { gradeOetSpeakingSubmission } from '@/lib/oet/speaking-groq-grader';
import {
  evaluateOetCaseNoteTriage,
  evaluateOetRedlineSurgery,
} from '@/lib/oet/writing-evaluator';
import { gradeOetWritingSubmission } from '@/lib/oet/writing-groq-grader';
import { OET_REDLINE_SURGERY_BY_LESSON_ID } from '@/lib/oet/writing-rigor-corpus';
import { checkRateLimit } from '@/lib/rate-limit';
import { evaluateSpokenRecallRepair } from '@/lib/speaking/spoken-recall-repair';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  OetActiveProfession,
  OetCaseNoteTriageEvaluation,
  OetDiagnosticTriageEvaluation,
  OetErrorGenomeId,
  OetMockAttemptSummary,
  OetMockExamFormId,
  OetRecallIntervalDays,
  OetReceptiveStaminaTelemetry,
  OetRedlineDefectTag,
  OetRedlineSurgeryEvaluation,
  OetRegulatorId,
  OetRegulatorPaperVerdict,
  OetRegulatorVerdict,
  OetSelectableProfession,
  OetSittingScores,
  OetSkillModuleId,
  OetSpeakingEvaluationResult,
  OetWritingEvaluationResult,
} from '@/types/oet';

const OET_LESSON_XP_BONUS = 45;

const OET_REGULATOR_ENUM = z.enum([
  'uk_gmc',
  'australia_ahpra',
  'uk_nmc',
  'us_ecfmg',
  'ireland_imc',
  'ireland_nmbi',
  'nz_mcnz',
  'uk_hcpc',
  'uk_gphc',
  'uk_gdc',
]);

const OET_PROFESSION_ENUM = z.enum([
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
]);

const updateOetPreferencesSchema = z.object({
  selectedProfession: OET_PROFESSION_ENUM,
  targetRegulator: OET_REGULATOR_ENUM,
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
  professionTrack: OET_PROFESSION_ENUM,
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
  professionTrack: OET_PROFESSION_ENUM,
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
    if (isMissingOetTableError(error) || error.code === '23514') {
      const store = getDevPreviewOetStore();
      store.preferences = {
        ...store.preferences,
        selectedProfession,
        targetRegulator,
        targetScore,
      };
    }
    revalidatePath('/oet');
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

  const packet = studio.tracks[professionTrack] ?? studio.tracks.medicine;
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

const submitOetRedlineSurgerySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  editedDraftText: z.string().min(20).max(8000),
});

export interface SubmitOetRedlineSurgeryResult {
  ok: boolean;
  error?: string;
  evaluation: OetRedlineSurgeryEvaluation | null;
  completedStages: number[];
  queuedRecallTags: OetErrorGenomeId[];
}

const REDLINE_DEFECT_TO_GENOME_TAG: Record<
  OetRedlineDefectTag,
  OetErrorGenomeId
> = {
  buried_purpose: 'eg_oet_03_buried_letter_purpose',
  dumped_distractors: 'eg_oet_02_chronological_case_dump',
  bureaucratic_calque: 'eg_oet_04_direct_imperative_advice',
  subjective_or_judgmental: 'eg_oet_04_direct_imperative_advice',
  unsafe_abbrev_or_timeline: 'eg_oet_09_drug_dosage_si_orthography',
  bloated_word_count: 'eg_oet_02_chronological_case_dump',
};

export async function submitOetRedlineSurgeryAction(
  input: z.input<typeof submitOetRedlineSurgerySchema>
): Promise<SubmitOetRedlineSurgeryResult> {
  const parsed = submitOetRedlineSurgerySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Please edit the flawed clinical letter before verifying Redline Surgery.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const { lessonId, editedDraftText } = parsed.data;
  const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId];
  const challenge = OET_REDLINE_SURGERY_BY_LESSON_ID[lessonId];

  if (!authored || !challenge) {
    return {
      ok: false,
      error: 'Redline Surgery challenge not found for this OET lesson.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const studio = authored.content.clinicalStudio;
  if (studio.kind !== 'writing_case_notes') {
    return {
      ok: false,
      error: 'This clinical lesson does not host a Writing Redline Surgery studio.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to verify and save your Redline Surgery result.',
      evaluation: null,
      completedStages: [],
      queuedRecallTags: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`oet-redline:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error:
          'You have verified several redline edits rapidly — please wait a moment and try again.',
        evaluation: null,
        completedStages: [],
        queuedRecallTags: [],
      };
    }
  }

  const packet = studio.tracks[challenge.profession] ?? studio.tracks.medicine;
  const evaluation = evaluateOetRedlineSurgery({
    packet,
    challenge,
    editedDraftText,
  });

  const tagSet = new Set<OetErrorGenomeId>(
    evaluation.upgradedWritingEvaluation.triggeredErrorGenomeIds
  );
  for (const remaining of evaluation.remainingDefects) {
    tagSet.add(REDLINE_DEFECT_TO_GENOME_TAG[remaining.tag]);
  }
  const queuedRecallTags = Array.from(tagSet);
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const masteryScorePct = Math.round(
    (evaluation.upgradedWritingEvaluation.rawTotalOutOf38 / 38) * 100
  );
  const payloadSummary = {
    studioKind: 'writing_redline_surgery',
    professionTrack: challenge.profession,
    challengeId: challenge.id,
    editedDraftText: editedDraftText.slice(0, 8000),
    passedSurgery: evaluation.passedSurgery,
    bodyWordCount: evaluation.bodyWordCount,
    removedDefectTags: evaluation.removedDefectTags,
    remainingDefectsCount: evaluation.remainingDefects.length,
    scaledScore: evaluation.upgradedWritingEvaluation.scaledScore,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOetLessonProgress(
        lessonId,
        authored.slot.moduleId,
        challenge.profession
      );
    const nextStages = evaluation.passedSurgery
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;

    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack: challenge.profession,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passedSurgery,
      masteryScorePct: Math.max(existing.masteryScorePct ?? 0, masteryScorePct),
      estimatedScaledScore: Math.max(
        existing.estimatedScaledScore ?? 0,
        evaluation.upgradedWritingEvaluation.scaledScore
      ),
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };

    if (!evaluation.passedSurgery) {
      for (const tag of queuedRecallTags) {
        const itemKey = `redline-${tag}`;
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
    }

    revalidatePath('/oet');
    revalidatePath(`/oet/lessons/${lessonId}`);
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags: evaluation.passedSurgery ? [] : queuedRecallTags,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('oet_lesson_progress')
    .select('completed_stages, mastery_passed, mastery_score_pct, estimated_scaled_score')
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
        challenge.profession
      );
    const nextStages = evaluation.passedSurgery
      ? normalizeOetCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      professionTrack: challenge.profession,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || evaluation.passedSurgery,
      masteryScorePct: Math.max(existing.masteryScorePct ?? 0, masteryScorePct),
      estimatedScaledScore: Math.max(
        existing.estimatedScaledScore ?? 0,
        evaluation.upgradedWritingEvaluation.scaledScore
      ),
      masteryPayload: payloadSummary,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      evaluation,
      completedStages: nextStages,
      queuedRecallTags: evaluation.passedSurgery ? [] : queuedRecallTags,
    };
  }

  const nextStages = evaluation.passedSurgery
    ? normalizeOetCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeOetCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('oet_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      profession_track: challenge.profession,
      completed_stages: nextStages,
      mastery_passed: Boolean(
        existingRow?.mastery_passed || evaluation.passedSurgery
      ),
      mastery_score_pct: Math.max(
        existingRow?.mastery_score_pct ?? 0,
        masteryScorePct
      ),
      estimated_scaled_score: Math.max(
        existingRow?.estimated_scaled_score ?? 0,
        evaluation.upgradedWritingEvaluation.scaledScore
      ),
      mastery_payload: payloadSummary as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (!evaluation.passedSurgery && queuedRecallTags.length > 0) {
    const recallRows = queuedRecallTags.map((tag) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: `redline-${tag}`,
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
    queuedRecallTags: evaluation.passedSurgery ? [] : queuedRecallTags,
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

  const card = studio.tracks[professionTrack] ?? studio.tracks.medicine;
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

/* ============================================================================
 * Wave OET-5 — O8 Spaced Error-Genome Vault & 6-Mode Mock Arena Actions
 * ========================================================================== */

const submitOetRecallVaultReviewSchema = z.object({
  itemId: z.string().trim().min(1).max(120).optional(),
  lessonId: z.string().trim().min(1).max(40),
  itemKey: z.string().trim().min(1).max(80),
  errorGenomeTag: z.string().trim().min(1).max(80),
  currentIntervalIndex: z.number().int().min(0).max(3),
  selectedAnswer: z.string().trim().min(1).max(500),
  expectedAnswer: z.string().trim().min(1).max(500),
  spokenRepairTranscript: z.string().trim().max(1500).optional(),
});

export interface SubmitOetRecallVaultReviewResult {
  ok: boolean;
  error?: string;
  wasCorrect: boolean;
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: OetRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
  errorGenomeTag: OetErrorGenomeId;
  spokenRepairGateMessage?: string;
}

export async function submitOetRecallVaultReviewAction(
  input: z.input<typeof submitOetRecallVaultReviewSchema>
): Promise<SubmitOetRecallVaultReviewResult> {
  const parsed = submitOetRecallVaultReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? 'Invalid recall vault review entry.',
      wasCorrect: false,
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(Date.now() + 86_400_000).toISOString(),
      mastered: false,
      errorGenomeTag: 'eg_oet_01_jargon_leakage',
    };
  }

  const {
    lessonId,
    itemKey,
    errorGenomeTag,
    currentIntervalIndex,
    selectedAnswer,
    expectedAnswer,
    spokenRepairTranscript,
  } = parsed.data;

  const normalizedTag = normalizeOetErrorGenomeId(errorGenomeTag);
  const wasCorrect = selectedAnswer.trim() === expectedAnswer.trim();
  const baseNextState = computeNextOetRecallState({
    currentIntervalIndex,
    wasCorrect,
  });
  let nextState = baseNextState;
  let spokenRepairGateMessage: string | undefined;

  if (
    wasCorrect &&
    currentIntervalIndex === 3 &&
    spokenRepairTranscript !== undefined
  ) {
    const repair = evaluateSpokenRecallRepair({
      spokenTranscript: spokenRepairTranscript,
      targetModelAnswer: expectedAnswer,
      vertical: 'oet',
    });
    if (!repair.passed) {
      nextState = {
        nextIntervalIndex: 3,
        nextIntervalDays: 3,
        nextDueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
        mastered: false,
      };
      spokenRepairGateMessage = repair.coachingNote;
    }
  }
  const nowIso = new Date().toISOString();

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your spaced recall review.',
      wasCorrect,
      nextIntervalIndex: nextState.nextIntervalIndex,
      nextIntervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      mastered: nextState.mastered,
      errorGenomeTag: normalizedTag,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
      lessonId,
      itemKey,
      errorGenomeTag: normalizedTag,
      intervalIndex: nextState.nextIntervalIndex,
      intervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      lastReviewedAt: nowIso,
      mastered: nextState.mastered,
    };
    revalidatePath('/oet');
    revalidatePath('/oet/simulations/o8-m1');
    return {
      ok: true,
      wasCorrect,
      nextIntervalIndex: nextState.nextIntervalIndex,
      nextIntervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      mastered: nextState.mastered,
      errorGenomeTag: normalizedTag,
      ...(spokenRepairGateMessage ? { spokenRepairGateMessage } : {}),
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`oet-recall:${user.id}`, 60, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Slow down slightly between recall cards and try again.',
      wasCorrect,
      nextIntervalIndex: nextState.nextIntervalIndex,
      nextIntervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      mastered: nextState.mastered,
      errorGenomeTag: normalizedTag,
    };
  }

  const { error } = await supabase.from('oet_recall_items').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      item_key: itemKey,
      error_genome_tag: normalizedTag,
      interval_index: nextState.nextIntervalIndex,
      interval_days: nextState.nextIntervalDays,
      next_due_at: nextState.nextDueAt,
      last_reviewed_at: nowIso,
      mastered: nextState.mastered,
    },
    { onConflict: 'user_id,lesson_id,item_key' }
  );

  if (error && isMissingOetTableError(error)) {
    const store = getDevPreviewOetStore();
    store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
      lessonId,
      itemKey,
      errorGenomeTag: normalizedTag,
      intervalIndex: nextState.nextIntervalIndex,
      intervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      lastReviewedAt: nowIso,
      mastered: nextState.mastered,
    };
  }

  revalidatePath('/oet');
  revalidatePath('/oet/simulations/o8-m1');
  return {
    ok: true,
    wasCorrect,
    nextIntervalIndex: nextState.nextIntervalIndex,
    nextIntervalDays: nextState.nextIntervalDays,
    nextDueAt: nextState.nextDueAt,
    mastered: nextState.mastered,
    errorGenomeTag: normalizedTag,
    ...(spokenRepairGateMessage ? { spokenRepairGateMessage } : {}),
  };
}

const arenaSpeakingTurnSchema = z.object({
  exchangeId: z.string().trim().min(1).max(60),
  transcript: z.string().max(4000),
  durationSec: z.number().min(0).max(600),
  inputMode: z.enum(['voice', 'typed_quiet_lab']),
  phonationRatio: z.number().min(0).max(1).optional(),
  longPauseCount: z.number().int().min(0).max(100).optional(),
});

const submitOetArenaMockSchema = z.object({
  slotId: z.string().trim().min(1).max(40),
  professionTrack: z.enum([
    'shared',
    'medicine',
    'nursing',
    'pharmacy',
    'dentistry',
    'physiotherapy',
  ]),
  targetRegulator: OET_REGULATOR_ENUM,
  examForm: z.enum(['form_a', 'form_b']).optional(),
  partAElapsedSec: z.number().int().min(0).max(3600).optional(),
  listeningAnswers: z
    .record(z.string().min(1), z.string().max(400))
    .optional(),
  readingPartAAnswers: z
    .record(z.string().min(1), z.string().max(400))
    .optional(),
  readingPartsBCAnswers: z
    .record(z.string().min(1), z.string().max(400))
    .optional(),
  writingTriageDecisions: z
    .record(z.string().min(1).max(60), z.enum(['keep', 'synthesize', 'omit']))
    .optional(),
  writingDraftText: z.string().max(8000).optional(),
  speakingCard1Turns: z.array(arenaSpeakingTurnSchema).max(8).optional(),
  speakingCard2Turns: z.array(arenaSpeakingTurnSchema).max(8).optional(),
  elapsedSec: z.number().int().min(0).max(18000).optional(),
});

export interface SubmitOetArenaMockResult {
  ok: boolean;
  error?: string;
  attempt: OetMockAttemptSummary | null;
  examForm?: OetMockExamFormId;
  staminaTelemetry?: OetReceptiveStaminaTelemetry | null;
  paperScores: Partial<OetSittingScores>;
  regulatorVerdict: OetRegulatorVerdict | null;
  listeningResult: OetListeningEvaluationResult | null;
  readingPartAResult: OetReadingPartAEvaluationResult | null;
  readingPartsBCResult: OetReadingPartsBCEvaluationResult | null;
  writingResult: OetWritingEvaluationResult | null;
  writingTriage: OetCaseNoteTriageEvaluation | null;
  speakingCard1Result: OetSpeakingEvaluationResult | null;
  speakingCard2Result: OetSpeakingEvaluationResult | null;
  queuedRecallTags: OetErrorGenomeId[];
}

const ARENA_PAPER_LABELS: Record<keyof OetSittingScores, string> = {
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

function buildSinglePaperRegulatorVerdict(
  targetRegulator: OetRegulatorId,
  paperScores: Partial<OetSittingScores>
): OetRegulatorVerdict {
  const profile = OET_REGULATOR_PROFILES[targetRegulator];
  const paperVerdicts: OetRegulatorPaperVerdict[] = [];
  const reasons: string[] = [];

  for (const paper of ['listening', 'reading', 'writing', 'speaking'] as const) {
    const score = paperScores[paper];
    if (typeof score !== 'number') continue;
    const requiredScore = profile.targetCutoffs[paper];
    const passed = score >= requiredScore;
    paperVerdicts.push({
      paper,
      label: ARENA_PAPER_LABELS[paper],
      requiredScore,
      achievedScore: score,
      passed,
      floorBreached: false,
      minFloor: null,
    });
    if (!passed) {
      reasons.push(
        `${ARENA_PAPER_LABELS[paper]} scored ${score} (${mapOetScoreToGrade(score)}), below ${profile.fullName}'s ${requiredScore} (${mapOetScoreToGrade(requiredScore)}) requirement.`
      );
    }
  }

  const passed =
    paperVerdicts.length > 0 && paperVerdicts.every((item) => item.passed);
  const headline = passed
    ? `PASS — Assessed Sub-Test Meets ${profile.fullName} Cutoff`
    : `SHORTFALL — Below ${profile.fullName} Sub-Test Cutoff`;

  return {
    regulatorId: targetRegulator,
    regulatorName: profile.fullName,
    passed,
    usedTwoSittings: false,
    deliveryBlocked: false,
    headline,
    reasons,
    paperVerdicts,
  };
}

export async function submitOetArenaMockAction(
  input: z.input<typeof submitOetArenaMockSchema>
): Promise<SubmitOetArenaMockResult> {
  const emptyFail = (error: string): SubmitOetArenaMockResult => ({
    ok: false,
    error,
    attempt: null,
    staminaTelemetry: null,
    paperScores: {},
    regulatorVerdict: null,
    listeningResult: null,
    readingPartAResult: null,
    readingPartsBCResult: null,
    writingResult: null,
    writingTriage: null,
    speakingCard1Result: null,
    speakingCard2Result: null,
    queuedRecallTags: [],
  });

  const parsed = submitOetArenaMockSchema.safeParse(input);
  if (!parsed.success) {
    return emptyFail(
      parsed.error.issues[0]?.message ?? 'Invalid OET Arena submission.'
    );
  }

  const {
    slotId,
    professionTrack,
    targetRegulator,
    examForm,
    partAElapsedSec,
    listeningAnswers,
    readingPartAAnswers,
    readingPartsBCAnswers,
    writingTriageDecisions,
    writingDraftText,
    speakingCard1Turns,
    speakingCard2Turns,
  } = parsed.data;

  const o8Module = OET_MODULE_CATALOG.find((mod) => mod.id === 'o8');
  const slot = o8Module?.mockSlots?.find((item) => item.id === slotId);
  const paperSet = OET_ARENA_PAPER_SETS_BY_SLOT_ID[slotId];

  if (!slot || !paperSet) {
    return emptyFail('OET simulation mode not found.');
  }

  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return emptyFail(
      'Please sign in to score and save your OET Mock Arena Statement of Results.'
    );
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`oet-mock:${auth.user.id}`, 10, 60_000);
    if (!rate.allowed) {
      return emptyFail(
        'You have submitted several mock evaluations rapidly — please wait a minute before scoring again.'
      );
    }
  }

  const resolvedFormId: OetMockExamFormId =
    examForm ?? paperSet.defaultExamForm ?? 'form_a';
  const activeFormBank = paperSet.examForms?.[resolvedFormId];
  const activeListeningPaper =
    activeFormBank?.listeningPaper ?? paperSet.listeningPaper;
  const activeReadingPartAPaper =
    activeFormBank?.readingPartAPaper ?? paperSet.readingPartAPaper;
  const activeReadingPartsBCPaper =
    activeFormBank?.readingPartsBCPaper ?? paperSet.readingPartsBCPaper;

  const activeProfession: OetActiveProfession =
    professionTrack !== 'shared'
      ? professionTrack
      : slot.mode === 'full_mock_nursing'
        ? 'nursing'
        : 'medicine';

  const profile = OET_REGULATOR_PROFILES[targetRegulator];
  const paperScores: Partial<OetSittingScores> = {};
  const recallTagSet = new Set<OetErrorGenomeId>();

  let listeningResult: OetListeningEvaluationResult | null = null;
  let readingPartAResult: OetReadingPartAEvaluationResult | null = null;
  let readingPartsBCResult: OetReadingPartsBCEvaluationResult | null = null;
  let writingResult: OetWritingEvaluationResult | null = null;
  let writingTriage: OetCaseNoteTriageEvaluation | null = null;
  let speakingCard1Result: OetSpeakingEvaluationResult | null = null;
  let speakingCard2Result: OetSpeakingEvaluationResult | null = null;

  if (activeListeningPaper) {
    listeningResult = evaluateOetListeningStudio(
      activeListeningPaper,
      listeningAnswers ?? {}
    );
    paperScores.listening = listeningResult.estimatedScaledScore;
    for (const tag of listeningResult.triggeredErrorGenomeIds) {
      recallTagSet.add(tag);
    }
  }

  if (activeReadingPartAPaper) {
    readingPartAResult = evaluateOetReadingPartA(
      activeReadingPartAPaper,
      readingPartAAnswers ?? {}
    );
    for (const tag of readingPartAResult.triggeredErrorGenomeIds) {
      recallTagSet.add(tag);
    }
  }

  if (activeReadingPartsBCPaper) {
    readingPartsBCResult = evaluateOetReadingPartsBC(
      activeReadingPartsBCPaper,
      readingPartsBCAnswers ?? {}
    );
    for (const tag of readingPartsBCResult.triggeredErrorGenomeIds) {
      recallTagSet.add(tag);
    }
  }

  if (readingPartAResult && readingPartsBCResult) {
    paperScores.reading = mapRawReceptiveToOetScaledScore(
      readingPartAResult.score + readingPartsBCResult.score,
      readingPartAResult.total + readingPartsBCResult.total
    );
  } else if (readingPartAResult) {
    paperScores.reading = readingPartAResult.estimatedScaledScore;
  } else if (readingPartsBCResult) {
    paperScores.reading = readingPartsBCResult.estimatedScaledScore;
  }

  const staminaTelemetry: OetReceptiveStaminaTelemetry | null =
    listeningResult || readingPartAResult || readingPartsBCResult
      ? computeOetReceptiveStaminaTelemetry({
          examForm: resolvedFormId,
          listeningPaper: activeListeningPaper,
          listeningResult,
          readingPartAPaper: activeReadingPartAPaper,
          readingPartAResult,
          readingPartsBCPaper: activeReadingPartsBCPaper,
          readingPartsBCResult,
          partAElapsedSec,
        })
      : null;

  if (paperSet.writingCasePacketByProfession) {
    const packet =
      paperSet.writingCasePacketByProfession[activeProfession] ??
      paperSet.writingCasePacketByProfession.medicine;
    writingTriage =
      writingTriageDecisions && Object.keys(writingTriageDecisions).length > 0
        ? evaluateOetCaseNoteTriage(packet, writingTriageDecisions)
        : null;
    writingResult = await gradeOetWritingSubmission({
      packet,
      draftText: writingDraftText ?? '',
      triageDecisions: writingTriageDecisions,
      passScaledScore: profile.targetCutoffs.writing,
    });
    paperScores.writing = writingResult.scaledScore;
    for (const tag of writingResult.triggeredErrorGenomeIds) {
      recallTagSet.add(tag);
    }
  }

  if (paperSet.speakingCardsByProfession) {
    const [card1, card2] =
      paperSet.speakingCardsByProfession[activeProfession] ??
      paperSet.speakingCardsByProfession.medicine;
    const [eval1, eval2] = await Promise.all([
      gradeOetSpeakingSubmission({
        card: card1,
        turns: speakingCard1Turns ?? [],
        passScaledScore: profile.targetCutoffs.speaking,
      }),
      gradeOetSpeakingSubmission({
        card: card2,
        turns: speakingCard2Turns ?? [],
        passScaledScore: profile.targetCutoffs.speaking,
      }),
    ]);
    speakingCard1Result = eval1;
    speakingCard2Result = eval2;
    paperScores.speaking = roundToOetTenPointStep(
      (eval1.scaledScore + eval2.scaledScore) / 2
    );
    for (const tag of [
      ...eval1.triggeredErrorGenomeIds,
      ...eval2.triggeredErrorGenomeIds,
    ]) {
      recallTagSet.add(tag);
    }
  }

  const isFullFourPaperMock =
    slot.mode === 'full_mock_medicine' || slot.mode === 'full_mock_nursing';

  const regulatorVerdict: OetRegulatorVerdict = isFullFourPaperMock
    ? evaluateOetRegulatorPass({
        regulator: targetRegulator,
        sitting1: {
          listening: paperScores.listening ?? 0,
          reading: paperScores.reading ?? 0,
          writing: paperScores.writing ?? 0,
          speaking: paperScores.speaking ?? 0,
        },
        deliveryMode: 'venue_paper_or_computer',
      })
    : buildSinglePaperRegulatorVerdict(targetRegulator, paperScores);

  const completedAt = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const queuedRecallTags = Array.from(recallTagSet);
  const storedProfessionTrack: OetSelectableProfession | 'shared' =
    slot.mode === 'reading_part_a_blitz' ? 'shared' : activeProfession;

  const fallbackAttempt: OetMockAttemptSummary = {
    id: `oet-mock-${Date.now()}`,
    slotId,
    mode: slot.mode,
    professionTrack: storedProfessionTrack,
    targetRegulator,
    paperScores,
    regulatorPassed: regulatorVerdict.passed,
    completedAt,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    store.mockAttempts = [fallbackAttempt, ...store.mockAttempts].slice(0, 20);
    for (const tag of queuedRecallTags) {
      const itemKey = `mock-${tag}`;
      store.recallItemsByKey[`${slotId}::${itemKey}`] = {
        lessonId: slotId,
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: completedAt,
        mastered: false,
      };
    }
    revalidatePath('/oet');
    revalidatePath(`/oet/simulations/${slotId}`);
    return {
      ok: true,
      attempt: fallbackAttempt,
      examForm: resolvedFormId,
      staminaTelemetry,
      paperScores,
      regulatorVerdict,
      listeningResult,
      readingPartAResult,
      readingPartsBCResult,
      writingResult,
      writingTriage,
      speakingCard1Result,
      speakingCard2Result,
      queuedRecallTags,
    };
  }

  const { supabase, user } = auth;
  const { data: insertedRow, error: insertErr } = await supabase
    .from('oet_mock_attempts')
    .insert({
      user_id: user.id,
      slot_id: slotId,
      mode: slot.mode,
      profession_track: storedProfessionTrack,
      target_regulator: targetRegulator,
      paper_scores_json: paperScores as unknown as Json,
      regulator_passed: regulatorVerdict.passed,
      status: 'completed',
      completed_at: completedAt,
    })
    .select('id, completed_at')
    .maybeSingle();

  let savedAttempt = fallbackAttempt;
  if (insertErr) {
    if (isMissingOetTableError(insertErr)) {
      const store = getDevPreviewOetStore();
      store.mockAttempts = [fallbackAttempt, ...store.mockAttempts].slice(
        0,
        20
      );
    }
  } else if (insertedRow) {
    savedAttempt = {
      ...fallbackAttempt,
      id: insertedRow.id,
      completedAt: insertedRow.completed_at ?? completedAt,
    };
  }

  if (queuedRecallTags.length > 0) {
    const recallRows = queuedRecallTags.map((tag) => ({
      user_id: user.id,
      lesson_id: slotId,
      item_key: `mock-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: completedAt,
      mastered: false,
    }));
    await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/oet');
  revalidatePath(`/oet/simulations/${slotId}`);
  return {
    ok: true,
    attempt: savedAttempt,
    examForm: resolvedFormId,
    staminaTelemetry,
    paperScores,
    regulatorVerdict,
    listeningResult,
    readingPartAResult,
    readingPartsBCResult,
    writingResult,
    writingTriage,
    speakingCard1Result,
    speakingCard2Result,
    queuedRecallTags,
  };
}

/* ============================================================================
 * Wave OET-D5 — 12-Minute 4-Skill Clinical Diagnostic Triage Intake Action
 * ========================================================================== */

const submitOetDiagnosticTriageSchema = z.object({
  answers: z.record(z.string().min(1).max(60), z.string().max(400)),
  elapsedSec: z.number().int().min(0).max(3600).optional(),
});

export interface SubmitOetDiagnosticTriageResult {
  ok: boolean;
  error?: string;
  triageCompletedAt: string | null;
  evaluation: OetDiagnosticTriageEvaluation | null;
  queuedRecallTags: OetErrorGenomeId[];
}

export async function submitOetDiagnosticTriageAction(
  input: z.input<typeof submitOetDiagnosticTriageSchema>
): Promise<SubmitOetDiagnosticTriageResult> {
  const parsed = submitOetDiagnosticTriageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid clinical diagnostic triage submission.',
      triageCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const { answers } = parsed.data;
  const auth = await getAuthenticatedOetClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error:
        'Please sign in to save your 12-Minute Clinical Diagnostic Triage results.',
      triageCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOetStore();
    const evaluation = evaluateOetDiagnosticTriage(
      answers,
      store.preferences.targetRegulator
    );
    store.preferences = {
      ...store.preferences,
      triageCompletedAt: nowIso,
      weakestCriteria: evaluation.weakestCriteria,
    };

    for (const tag of evaluation.triggeredErrorGenomeIds) {
      const itemKey = `triage-${tag}`;
      store.recallItemsByKey[`o1-triage::${itemKey}`] = {
        lessonId: 'o1-triage',
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: nowIso,
        mastered: false,
      };
    }

    revalidatePath('/oet');
    return {
      ok: true,
      triageCompletedAt: nowIso,
      evaluation,
      queuedRecallTags: evaluation.triggeredErrorGenomeIds,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`oet-triage:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error:
        'Please wait a moment before submitting the Clinical Diagnostic Triage again.',
      triageCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const { data: prefRow } = await supabase
    .from('oet_preferences')
    .select('target_regulator')
    .eq('user_id', user.id)
    .maybeSingle();

  const currentRegulator: OetRegulatorId =
    prefRow?.target_regulator &&
    prefRow.target_regulator in OET_REGULATOR_PROFILES
      ? (prefRow.target_regulator as OetRegulatorId)
      : 'uk_gmc';

  const evaluation = evaluateOetDiagnosticTriage(answers, currentRegulator);

  const { error: upsertErr } = await supabase.from('oet_preferences').upsert(
    {
      user_id: user.id,
      triage_completed_at: nowIso,
      weakest_criteria: evaluation.weakestCriteria as Json,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );

  if (upsertErr) {
    if (isMissingOetTableError(upsertErr) || upsertErr.code === '23514') {
      const store = getDevPreviewOetStore();
      store.preferences = {
        ...store.preferences,
        triageCompletedAt: nowIso,
        weakestCriteria: evaluation.weakestCriteria,
      };
    }
  }

  if (evaluation.triggeredErrorGenomeIds.length > 0) {
    const recallRows = evaluation.triggeredErrorGenomeIds.map((tag) => ({
      user_id: user.id,
      lesson_id: 'o1-triage',
      item_key: `triage-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: nowIso,
      mastered: false,
    }));
    const { error: recallErr } = await supabase
      .from('oet_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
    if (recallErr && isMissingOetTableError(recallErr)) {
      const store = getDevPreviewOetStore();
      for (const tag of evaluation.triggeredErrorGenomeIds) {
        const itemKey = `triage-${tag}`;
        store.recallItemsByKey[`o1-triage::${itemKey}`] = {
          lessonId: 'o1-triage',
          itemKey,
          errorGenomeTag: tag,
          intervalIndex: 0,
          intervalDays: 1,
          nextDueAt: nextDueIso,
          lastReviewedAt: nowIso,
          mastered: false,
        };
      }
    }
  }

  revalidatePath('/oet');
  return {
    ok: true,
    triageCompletedAt: nowIso,
    evaluation,
    queuedRecallTags: evaluation.triggeredErrorGenomeIds,
  };
}
