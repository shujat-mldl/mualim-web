'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { CAREER_AUTHORED_LESSONS_BY_ID } from '@/lib/career/blueprint';
import { evaluateCareerDiagnosticIntake } from '@/lib/career/diagnostic-intake';
import {
  buildEmptyCareerLessonProgress,
  getDevPreviewCareerStore,
  isMissingCareerTableError,
} from '@/lib/career/queries';
import {
  CAREER_EMPLOYER_BAR_PROFILES,
  mapAccuracyPctToBars,
  normalizeCareerCompletedStages,
} from '@/lib/career/rubric-math';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  CareerDiagnosticEvaluation,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerExperienceTier,
  CareerSkillModuleId,
  CareerStoryVaultCard,
  CareerTrackId,
} from '@/types/career';

const CAREER_LESSON_XP_BONUS = 45;

const CAREER_TRACK_ENUM = z.enum([
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
]);

const CAREER_EMPLOYER_BAR_ENUM = z.enum([
  'big_tech_bar_raiser',
  'mckinsey_pei_consulting',
  'uk_nhs_values_panel',
  'global_remote_async_avi',
  'scholarship_fellowship_panel',
]);

const CAREER_EXPERIENCE_ENUM = z.enum([
  'fresh_grad',
  'early_career',
  'senior_lead',
]);

const CAREER_ARCHETYPE_ENUM = z.enum([
  'ownership_delivery',
  'hard_tradeoff',
  'stakeholder_conflict',
  'honest_failure',
  'ambiguity_pivot',
  'leadership_without_authority',
]);

async function getAuthenticatedCareerClient() {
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

/* ============================================================================
 * 1. Update Career Preferences
 * ========================================================================== */

const updateCareerPreferencesSchema = z.object({
  selectedTrack: CAREER_TRACK_ENUM,
  targetEmployerBar: CAREER_EMPLOYER_BAR_ENUM,
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
});

export interface UpdateCareerPreferencesResult {
  ok: boolean;
  error?: string;
  selectedTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  experienceTier: CareerExperienceTier;
}

export async function updateCareerPreferencesAction(
  input: z.input<typeof updateCareerPreferencesSchema>
): Promise<UpdateCareerPreferencesResult> {
  const parsed = updateCareerPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid career preferences.',
      selectedTrack: 'software_engineering',
      targetEmployerBar: 'big_tech_bar_raiser',
      experienceTier: 'early_career',
    };
  }

  const { selectedTrack, targetEmployerBar } = parsed.data;
  const experienceTier: CareerExperienceTier =
    parsed.data.experienceTier ?? 'early_career';

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Career & Interviews settings.',
      selectedTrack,
      targetEmployerBar,
      experienceTier,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack,
      targetEmployerBar,
      experienceTier,
    };
    revalidatePath('/career');
    return { ok: true, selectedTrack, targetEmployerBar, experienceTier };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`career-pref:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before updating your career settings again.',
      selectedTrack,
      targetEmployerBar,
      experienceTier,
    };
  }

  const { error } = await supabase.from('career_preferences').upsert(
    {
      user_id: user.id,
      selected_track: selectedTrack,
      target_employer_bar: targetEmployerBar,
      experience_tier: experienceTier,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error && (isMissingCareerTableError(error) || error.code === '23514')) {
    const store = getDevPreviewCareerStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack,
      targetEmployerBar,
      experienceTier,
    };
  }

  revalidatePath('/career');
  return { ok: true, selectedTrack, targetEmployerBar, experienceTier };
}

/* ============================================================================
 * 2. Record 5-Stage Career Lesson Progress
 * ========================================================================== */

const recordCareerStageCompletionSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  moduleId: z.enum(['c1', 'c2', 'c3', 'c4', 'c5', 'c6']),
  stageIndex: z.number().int().min(0).max(4),
  coreMicroCheckPassed: z.boolean().optional(),
});

export interface RecordCareerStageCompletionResult {
  ok: boolean;
  error?: string;
  completedStages: number[];
  coreMicroCheckPassed: boolean;
}

export async function recordCareerStageCompletionAction(
  input: z.input<typeof recordCareerStageCompletionSchema>
): Promise<RecordCareerStageCompletionResult> {
  const parsed = recordCareerStageCompletionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid stage update.',
      completedStages: [],
      coreMicroCheckPassed: false,
    };
  }

  const { lessonId, moduleId, stageIndex, coreMicroCheckPassed } = parsed.data;
  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Career lesson progress.',
      completedStages: [],
      coreMicroCheckPassed: false,
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, moduleId);
    const nextStages = normalizeCareerCompletedStages([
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
    revalidatePath('/career');
    revalidatePath(`/career/lessons/${lessonId}`);
    return {
      ok: true,
      completedStages: nextStages,
      coreMicroCheckPassed: nextCore,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('career_lesson_progress')
    .select('completed_stages, core_micro_check_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingCareerTableError(selectErr)) {
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, moduleId);
    const nextStages = normalizeCareerCompletedStages([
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

  const nextStages = normalizeCareerCompletedStages([
    ...(existingRow?.completed_stages ?? []),
    stageIndex,
  ]);
  const nextCore = Boolean(
    existingRow?.core_micro_check_passed || coreMicroCheckPassed
  );

  await supabase.from('career_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: moduleId,
      career_track: 'shared',
      completed_stages: nextStages,
      core_micro_check_passed: nextCore,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  revalidatePath('/career');
  revalidatePath(`/career/lessons/${lessonId}`);
  return {
    ok: true,
    completedStages: nextStages,
    coreMicroCheckPassed: nextCore,
  };
}

/* ============================================================================
 * 3. Submit Stage 4 Hiring Committee Studio Mastery
 * ========================================================================== */

const submitCareerFoundationMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  correctCount: z.number().int().min(0).max(20),
  totalCount: z.number().int().min(1).max(20),
  answersPayload: z.record(z.string().min(1), z.string().max(400)).optional(),
});

export interface SubmitCareerFoundationMasteryResult {
  ok: boolean;
  error?: string;
  scorePct: number;
  estimatedBarsScore: number;
  passed: boolean;
  completedStages: number[];
}

export async function submitCareerFoundationMasteryAction(
  input: z.input<typeof submitCareerFoundationMasterySchema>
): Promise<SubmitCareerFoundationMasteryResult> {
  const parsed = submitCareerFoundationMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid studio submission.',
      scorePct: 0,
      estimatedBarsScore: 1,
      passed: false,
      completedStages: [],
    };
  }

  const { lessonId, correctCount, totalCount, answersPayload } = parsed.data;
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  const moduleId: CareerSkillModuleId = authored?.slot.moduleId ?? 'c1';
  const safeCorrect = Math.min(correctCount, totalCount);
  const scorePct = Math.round((safeCorrect / totalCount) * 100);
  const passThreshold = authored?.content.committeeStudio.passThresholdPct ?? 75;
  const passed = scorePct >= passThreshold;
  const estimatedBarsScore = mapAccuracyPctToBars(scorePct);

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Hiring Committee Studio check.',
      scorePct,
      estimatedBarsScore,
      passed,
      completedStages: [],
    };
  }

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, moduleId);
    const nextStages = passed
      ? normalizeCareerCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: scorePct,
      estimatedBarsScore,
      masteryPayload: answersPayload ?? {},
      updatedAt: new Date().toISOString(),
    };
    revalidatePath('/career');
    revalidatePath(`/career/lessons/${lessonId}`);
    return {
      ok: true,
      scorePct,
      estimatedBarsScore,
      passed,
      completedStages: nextStages,
    };
  }

  const { supabase, user } = auth;
  const { data: existingRow, error: selectErr } = await supabase
    .from('career_lesson_progress')
    .select('completed_stages, mastery_passed')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingCareerTableError(selectErr)) {
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, moduleId);
    const nextStages = passed
      ? normalizeCareerCompletedStages([...existing.completedStages, 3])
      : existing.completedStages;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: scorePct,
      estimatedBarsScore,
      masteryPayload: answersPayload ?? {},
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      scorePct,
      estimatedBarsScore,
      passed,
      completedStages: nextStages,
    };
  }

  const nextStages = passed
    ? normalizeCareerCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeCareerCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('career_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: moduleId,
      career_track: 'shared',
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || passed),
      mastery_score_pct: scorePct,
      estimated_bars_score: estimatedBarsScore,
      mastery_payload: (answersPayload ?? {}) as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,lesson_id' }
  );

  revalidatePath('/career');
  revalidatePath(`/career/lessons/${lessonId}`);
  return {
    ok: true,
    scorePct,
    estimatedBarsScore,
    passed,
    completedStages: nextStages,
  };
}

/* ============================================================================
 * 4. Submit Stage 5 Genome Recall Sprint (+45 Fluency XP Idempotent RPC)
 * ========================================================================== */

const submitCareerRecallSprintSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  answers: z.record(z.string().min(1), z.string().min(1).max(400)),
  elapsedSec: z.number().int().min(0).max(900).optional(),
});

export interface SubmitCareerRecallSprintResult {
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

export async function submitCareerRecallSprintAction(
  input: z.input<typeof submitCareerRecallSprintSchema>
): Promise<SubmitCareerRecallSprintResult> {
  const parsed = submitCareerRecallSprintSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid recall payload.',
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
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'Career lesson not found.',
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
  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const auth = await getAuthenticatedCareerClient();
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
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = passed
      ? normalizeCareerCompletedStages([...existing.completedStages, 4])
      : existing.completedStages;

    for (const item of items) {
      if (missedItemIds.includes(item.id)) {
        store.recallItemsByKey[`${lessonId}::${item.id}`] = {
          lessonId,
          itemKey: item.id,
          errorGenomeTag: item.errorGenomeId,
          intervalIndex: 0,
          intervalDays: 1,
          nextDueAt: nextDueIso,
          lastReviewedAt: nowIso,
          mastered: false,
        };
      }
    }

    const eligibleForXp =
      !existing.milestoneAwarded && passed && nextStages.length >= 5;
    const xpAwarded = eligibleForXp ? CAREER_LESSON_XP_BONUS : 0;
    const milestoneAwarded = existing.milestoneAwarded || eligibleForXp;
    if (eligibleForXp) store.bonusXpEarned += CAREER_LESSON_XP_BONUS;

    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      recallPassed: existing.recallPassed || passed,
      recallScorePct: scorePct,
      milestoneAwarded,
      updatedAt: nowIso,
    };

    revalidatePath('/career');
    revalidatePath(`/career/lessons/${lessonId}`);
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
    .from('career_lesson_progress')
    .select('completed_stages, recall_passed, milestone_awarded')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (selectErr && isMissingCareerTableError(selectErr)) {
    const store = getDevPreviewCareerStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyCareerLessonProgress(lessonId, authored.slot.moduleId);
    const nextStages = passed
      ? normalizeCareerCompletedStages([...existing.completedStages, 4])
      : existing.completedStages;
    const eligibleForXp =
      !existing.milestoneAwarded && passed && nextStages.length >= 5;
    const xpAwarded = eligibleForXp ? CAREER_LESSON_XP_BONUS : 0;
    const milestoneAwarded = existing.milestoneAwarded || eligibleForXp;
    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      recallPassed: existing.recallPassed || passed,
      recallScorePct: scorePct,
      milestoneAwarded,
      updatedAt: nowIso,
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
    ? normalizeCareerCompletedStages([...(existingRow?.completed_stages ?? []), 4])
    : normalizeCareerCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('career_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: authored.slot.moduleId,
      career_track: 'shared',
      completed_stages: nextStages,
      recall_passed: Boolean(existingRow?.recall_passed || passed),
      recall_score_pct: scorePct,
      updated_at: nowIso,
    },
    { onConflict: 'user_id,lesson_id' }
  );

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
        last_reviewed_at: nowIso,
        mastered: false,
      }));
    await supabase
      .from('career_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  let xpAwarded = 0;
  let milestoneAwarded = Boolean(existingRow?.milestone_awarded);
  let newTotalXp: number | undefined;

  if (!milestoneAwarded && passed && nextStages.length >= 5) {
    const { data: xpResult, error: rpcErr } = await supabase.rpc(
      'award_career_lesson_xp',
      {
        p_lesson_id: lessonId,
        p_amount: CAREER_LESSON_XP_BONUS,
      }
    );
    if (!rpcErr && typeof xpResult === 'number') {
      xpAwarded = CAREER_LESSON_XP_BONUS;
      milestoneAwarded = true;
      newTotalXp = xpResult;
    }
  }

  revalidatePath('/career');
  revalidatePath(`/career/lessons/${lessonId}`);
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

/* ============================================================================
 * 5. Upsert Personal 6-Story Evidence Vault Card
 * ========================================================================== */

const upsertCareerStoryVaultCardSchema = z.object({
  archetypeSlot: CAREER_ARCHETYPE_ENUM,
  storyTitle: z.string().trim().max(160),
  situationStakes: z.string().trim().max(800),
  personalIActions: z.string().trim().max(1500),
  quantifiedMetricResult: z.string().trim().max(600),
  transferableReflection: z.string().trim().max(600),
});

export interface UpsertCareerStoryVaultCardResult {
  ok: boolean;
  error?: string;
  card: CareerStoryVaultCard | null;
}

export async function upsertCareerStoryVaultCardAction(
  input: z.input<typeof upsertCareerStoryVaultCardSchema>
): Promise<UpsertCareerStoryVaultCardResult> {
  const parsed = upsertCareerStoryVaultCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid story vault entry.',
      card: null,
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Personal 6-Story Evidence Vault.',
      card: null,
    };
  }

  const nowIso = new Date().toISOString();
  const savedCard: CareerStoryVaultCard = {
    ...parsed.data,
    updatedAt: nowIso,
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    store.storyVaultBySlot[parsed.data.archetypeSlot] = savedCard;
    revalidatePath('/career');
    return { ok: true, card: savedCard };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`career-story:${user.id}`, 40, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before saving another story update.',
      card: null,
    };
  }

  const { error } = await supabase.from('career_story_vault').upsert(
    {
      user_id: user.id,
      archetype_slot: parsed.data.archetypeSlot,
      story_title: parsed.data.storyTitle,
      situation_stakes: parsed.data.situationStakes,
      personal_i_actions: parsed.data.personalIActions,
      quantified_metric_result: parsed.data.quantifiedMetricResult,
      transferable_reflection: parsed.data.transferableReflection,
      updated_at: nowIso,
    },
    { onConflict: 'user_id,archetype_slot' }
  );

  if (error && isMissingCareerTableError(error)) {
    const store = getDevPreviewCareerStore();
    store.storyVaultBySlot[parsed.data.archetypeSlot] = savedCard;
  }

  revalidatePath('/career');
  return { ok: true, card: savedCard };
}

/* ============================================================================
 * 6. Submit 10-Minute Cross-Skill Career Diagnostic Intake
 * ========================================================================== */

const submitCareerDiagnosticIntakeSchema = z.object({
  answers: z.record(z.string().min(1).max(60), z.string().max(500)),
  elapsedSec: z.number().int().min(0).max(3600).optional(),
});

export interface SubmitCareerDiagnosticIntakeResult {
  ok: boolean;
  error?: string;
  diagnosticCompletedAt: string | null;
  evaluation: CareerDiagnosticEvaluation | null;
  queuedRecallTags: CareerErrorGenomeId[];
}

export async function submitCareerDiagnosticIntakeAction(
  input: z.input<typeof submitCareerDiagnosticIntakeSchema>
): Promise<SubmitCareerDiagnosticIntakeResult> {
  const parsed = submitCareerDiagnosticIntakeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid career diagnostic intake submission.',
      diagnosticCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Career Diagnostic Intake results.',
      diagnosticCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    const evaluation = evaluateCareerDiagnosticIntake(
      parsed.data.answers,
      store.preferences.targetEmployerBar
    );
    store.preferences = {
      ...store.preferences,
      diagnosticCompletedAt: nowIso,
      weakestDimensions: evaluation.weakestDimensions,
    };

    for (const tag of evaluation.triggeredErrorGenomeIds) {
      const itemKey = `diag-${tag}`;
      store.recallItemsByKey[`c1-diagnostic::${itemKey}`] = {
        lessonId: 'c1-diagnostic',
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: nowIso,
        mastered: false,
      };
    }

    revalidatePath('/career');
    return {
      ok: true,
      diagnosticCompletedAt: nowIso,
      evaluation,
      queuedRecallTags: evaluation.triggeredErrorGenomeIds,
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`career-diag:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting the diagnostic again.',
      diagnosticCompletedAt: null,
      evaluation: null,
      queuedRecallTags: [],
    };
  }

  const { data: prefRow } = await supabase
    .from('career_preferences')
    .select('target_employer_bar')
    .eq('user_id', user.id)
    .maybeSingle();

  const currentBar: CareerEmployerBarId =
    prefRow?.target_employer_bar &&
    prefRow.target_employer_bar in CAREER_EMPLOYER_BAR_PROFILES
      ? (prefRow.target_employer_bar as CareerEmployerBarId)
      : 'big_tech_bar_raiser';

  const evaluation = evaluateCareerDiagnosticIntake(
    parsed.data.answers,
    currentBar
  );

  const { error: prefErr } = await supabase.from('career_preferences').upsert(
    {
      user_id: user.id,
      diagnostic_completed_at: nowIso,
      weakest_dimensions: evaluation.weakestDimensions as Json,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );

  if (prefErr && (isMissingCareerTableError(prefErr) || prefErr.code === '23514')) {
    const store = getDevPreviewCareerStore();
    store.preferences = {
      ...store.preferences,
      diagnosticCompletedAt: nowIso,
      weakestDimensions: evaluation.weakestDimensions,
    };
  }

  if (evaluation.triggeredErrorGenomeIds.length > 0) {
    const recallRows = evaluation.triggeredErrorGenomeIds.map((tag) => ({
      user_id: user.id,
      lesson_id: 'c1-diagnostic',
      item_key: `diag-${tag}`,
      error_genome_tag: tag,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nextDueIso,
      last_reviewed_at: nowIso,
      mastered: false,
    }));
    const { error: recallErr } = await supabase
      .from('career_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
    if (recallErr && isMissingCareerTableError(recallErr)) {
      const store = getDevPreviewCareerStore();
      for (const tag of evaluation.triggeredErrorGenomeIds) {
        const itemKey = `diag-${tag}`;
        store.recallItemsByKey[`c1-diagnostic::${itemKey}`] = {
          lessonId: 'c1-diagnostic',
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

  revalidatePath('/career');
  return {
    ok: true,
    diagnosticCompletedAt: nowIso,
    evaluation,
    queuedRecallTags: evaluation.triggeredErrorGenomeIds,
  };
}
