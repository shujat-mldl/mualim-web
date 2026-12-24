'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  evaluateCareerBlindCalibration,
  evaluateCareerRedlineSurgery,
} from '@/lib/career/behavioral-evaluator';
import {
  CAREER_ARENA_LOOP_SETS_BY_SLOT_ID,
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_DIAGNOSTIC_BASELINE_DRILLS,
} from '@/lib/career/blueprint';
import { gradeCareerBehavioralSubmission } from '@/lib/career/career-groq-grader';
import { CAREER_BLIND_CALIBRATION_ANCHORS } from '@/lib/career/corpus-behavioral-async';
import { evaluateCareerDiagnosticIntake } from '@/lib/career/diagnostic-intake';
import { gradeCareerPanelProbingSubmission } from '@/lib/career/panel-groq-grader';
import {
  gradeCareerTechnicalTradeoffSubmission,
  gradeCareerWorkplaceAuthoritySubmission,
} from '@/lib/career/workplace-groq-grader';
import {
  buildEmptyCareerLessonProgress,
  getDevPreviewCareerStore,
  isMissingCareerTableError,
} from '@/lib/career/queries';
import {
  computeCareerLoopStaminaTelemetry,
  computeNextCareerRecallState,
  normalizeCareerErrorGenomeId,
} from '@/lib/career/recall-scheduler';
import {
  analyzeCareerTranscriptSignals,
  applyCareerDepthPolicyCeilings,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_EMPLOYER_BAR_PROFILES,
  evaluateCareerHireReadiness,
  mapAccuracyPctToBars,
  mapBarsToNhsZeroToThree,
  normalizeCareerCompletedStages,
} from '@/lib/career/rubric-math';
import {
  detectCrossRoundDuplicateStory,
  evaluateCareerSpokenPitch,
  evaluateReverseInterviewQuestions,
} from '@/lib/career/story-vault-pitch-evaluator';
import {
  evaluateConstraintShockPivot,
  evaluateExecutiveWrittenArtifact,
  evaluateFloorClaimingDrill,
} from '@/lib/career/executive-corporate-depth';
import { acousticTelemetrySchema } from '@/lib/groq/schemas';
import { checkRateLimit } from '@/lib/rate-limit';
import { evaluateSpokenRecallRepair } from '@/lib/speaking/spoken-recall-repair';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  CareerAcousticProsodyInput,
  CareerArenaLoopMode,
  CareerBarsDimensionScores,
  CareerBehavioralEvaluationResult,
  CareerBlindCommitteeEvaluation,
  CareerCrossRoundDuplicateReport,
  CareerDiagnosticEvaluation,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerExperienceTier,
  CareerFloorClaimingEvaluation,
  CareerHireVerdict,
  CareerLoopFormId,
  CareerLoopStaminaTelemetry,
  CareerPanelEvaluationResult,
  CareerRecallIntervalDays,
  CareerRedlineSurgeryEvaluation,
  CareerReverseInterviewQaEvaluation,
  CareerSkillModuleId,
  CareerSpokenPitchEvaluation,
  CareerStoryVaultCard,
  CareerTechnicalTradeoffEvaluationResult,
  CareerTrackId,
  CareerWorkplaceAuthorityEvaluationResult,
  CareerWrittenArtifactEvaluation,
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

async function resolveCareerExperienceTier(
  auth:
    | { mode: 'dev_preview' }
    | {
        mode: 'supabase';
        supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
        user: { id: string };
      },
  explicitTier?: CareerExperienceTier
): Promise<CareerExperienceTier> {
  if (explicitTier) return explicitTier;

  if (auth.mode === 'dev_preview') {
    return getDevPreviewCareerStore().preferences.experienceTier;
  }

  const { data: prefRow } = await auth.supabase
    .from('career_preferences')
    .select('experience_tier')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  const raw = prefRow?.experience_tier;
  if (raw === 'fresh_grad' || raw === 'early_career' || raw === 'senior_lead') {
    return raw;
  }
  return 'early_career';
}

function recalibrateEvaluationForDepthPolicy<
  T extends {
    employerBar: CareerEmployerBarId;
    dimensionScores: CareerBarsDimensionScores;
    overallBars: number;
    nhsEquivalentOutOf3: number | null;
    hireVerdict: CareerHireVerdict;
    passed: boolean;
    ceilingAlerts: string[];
    triggeredErrorGenomeIds: CareerErrorGenomeId[];
    seniorityCalibrationNote?: string;
    downLevelScopeAlert?: boolean;
  },
>(params: {
  evaluation: T;
  transcript: string;
  durationSec?: number;
  passBarsScore: number;
  experienceTier: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
}): T {
  const {
    evaluation,
    transcript,
    durationSec,
    passBarsScore,
    experienceTier,
    acousticTelemetry,
  } = params;

  if (experienceTier === 'early_career' && !acousticTelemetry) {
    return evaluation;
  }

  const signals = analyzeCareerTranscriptSignals(
    transcript,
    durationSec,
    acousticTelemetry
  );
  const ceilingAlerts = [...evaluation.ceilingAlerts];
  const genomeSet = new Set<CareerErrorGenomeId>(
    evaluation.triggeredErrorGenomeIds
  );

  const depthPolicy = applyCareerDepthPolicyCeilings({
    scores: evaluation.dimensionScores,
    signals,
    experienceTier,
    basePassBars: passBarsScore,
    overallCeiling: 5.0,
    ceilingAlerts,
    genomeSet,
  });

  const profile = CAREER_EMPLOYER_BAR_PROFILES[evaluation.employerBar];
  let weightedSum = 0;
  let weightTotal = 0;
  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    weightedSum += depthPolicy.scores[dim] * profile.dimensionWeights[dim];
    weightTotal += profile.dimensionWeights[dim];
  }

  const rawWeighted =
    (weightTotal > 0 ? weightedSum / weightTotal : 1) -
    depthPolicy.overallPenalty;
  const clampedBars = Math.min(
    5,
    Math.max(1, Math.min(rawWeighted, depthPolicy.overallCeiling))
  );
  const overallBars = Math.round(clampedBars * 100) / 100;
  const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
    ? mapBarsToNhsZeroToThree(overallBars)
    : null;

  const floorBreached = CAREER_BARS_DIMENSION_KEYS.some((dim) => {
    const floor = profile.mandatoryFloors[dim];
    return typeof floor === 'number' && depthPolicy.scores[dim] < floor;
  });

  const meetsTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : overallBars >= depthPolicy.effectivePassBars;

  const passed =
    evaluation.passed &&
    meetsTarget &&
    !floorBreached &&
    !depthPolicy.downLevelScopeAlert
      ? true
      : experienceTier === 'fresh_grad' &&
          !floorBreached &&
          !depthPolicy.downLevelScopeAlert &&
          meetsTarget &&
          ceilingAlerts.length === 0
        ? true
        : false;

  let hireVerdict: CareerHireVerdict;
  if (passed && overallBars >= 4.4) hireVerdict = 'strong_hire_bar_raiser';
  else if (passed) hireVerdict = 'hire';
  else if (overallBars >= 3.1) hireVerdict = 'borderline_lean_no';
  else hireVerdict = 'no_hire';

  return {
    ...evaluation,
    dimensionScores: depthPolicy.scores,
    overallBars,
    nhsEquivalentOutOf3,
    hireVerdict,
    passed,
    ceilingAlerts: Array.from(new Set(ceilingAlerts)),
    triggeredErrorGenomeIds: Array.from(genomeSet),
    downLevelScopeAlert: depthPolicy.downLevelScopeAlert,
    ...(depthPolicy.seniorityCalibrationNote
      ? { seniorityCalibrationNote: depthPolicy.seniorityCalibrationNote }
      : {}),
  };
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
  spokenPitchTranscript: z.string().trim().max(4000).optional(),
  spokenPitchDurationSec: z.number().min(0).max(300).optional(),
  reverseQuestionText: z.string().trim().max(1200).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export interface SubmitCareerFoundationMasteryResult {
  ok: boolean;
  error?: string;
  scorePct: number;
  estimatedBarsScore: number;
  passed: boolean;
  completedStages: number[];
  pitchEvaluation?: CareerSpokenPitchEvaluation;
  reverseQaEvaluation?: CareerReverseInterviewQaEvaluation;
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

  const {
    lessonId,
    correctCount,
    totalCount,
    answersPayload,
    spokenPitchTranscript,
    spokenPitchDurationSec,
    reverseQuestionText,
    experienceTier: explicitTier,
    acousticTelemetry,
  } = parsed.data;
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  const moduleId: CareerSkillModuleId = authored?.slot.moduleId ?? 'c1';
  const safeCorrect = Math.min(correctCount, totalCount);
  const scorePct = Math.round((safeCorrect / totalCount) * 100);
  const passThreshold =
    authored?.content.committeeStudio.kind === 'committee_simulator'
      ? authored.content.committeeStudio.passThresholdPct
      : 75;
  const mcqPassed = scorePct >= passThreshold;
  const mcqBars = mapAccuracyPctToBars(scorePct);

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Hiring Committee Studio check.',
      scorePct,
      estimatedBarsScore: mcqBars,
      passed: false,
      completedStages: [],
    };
  }

  const hasSpokenSubmission = typeof spokenPitchTranscript === 'string';
  let pitchEvaluation: CareerSpokenPitchEvaluation | undefined;
  let reverseQaEvaluation: CareerReverseInterviewQaEvaluation | undefined;
  let passed = mcqPassed;
  let estimatedBarsScore = mcqBars;

  if (hasSpokenSubmission) {
    const experienceTier = await resolveCareerExperienceTier(
      auth,
      explicitTier
    );
    pitchEvaluation = evaluateCareerSpokenPitch({
      transcript: spokenPitchTranscript,
      durationSec: spokenPitchDurationSec,
      experienceTier,
      acousticTelemetry,
    });
    reverseQaEvaluation = evaluateReverseInterviewQuestions(
      reverseQuestionText ?? ''
    );
    passed = mcqPassed && pitchEvaluation.passed && reverseQaEvaluation.passed;
    estimatedBarsScore =
      Math.round(
        (mcqBars * 0.35 +
          pitchEvaluation.overallBars * 0.45 +
          reverseQaEvaluation.reverseQaBars * 0.2) *
          100
      ) / 100;
  }

  const fullMasteryPayload: Record<string, unknown> = {
    ...(answersPayload ?? {}),
    ...(pitchEvaluation
      ? {
          spokenPitchBars: pitchEvaluation.overallBars,
          spokenPitchPassed: pitchEvaluation.passed,
        }
      : {}),
    ...(reverseQaEvaluation
      ? {
          reverseQaBars: reverseQaEvaluation.reverseQaBars,
          reverseQaPassed: reverseQaEvaluation.passed,
        }
      : {}),
  };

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
      masteryPayload: fullMasteryPayload,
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
      ...(pitchEvaluation ? { pitchEvaluation } : {}),
      ...(reverseQaEvaluation ? { reverseQaEvaluation } : {}),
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
      masteryPayload: fullMasteryPayload,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      scorePct,
      estimatedBarsScore,
      passed,
      completedStages: nextStages,
      ...(pitchEvaluation ? { pitchEvaluation } : {}),
      ...(reverseQaEvaluation ? { reverseQaEvaluation } : {}),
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
      mastery_payload: fullMasteryPayload as Json,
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
    ...(pitchEvaluation ? { pitchEvaluation } : {}),
    ...(reverseQaEvaluation ? { reverseQaEvaluation } : {}),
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

/* ============================================================================
 * Shared RLS Helper for Stage 4 Behavioral / Redline / Cold-Camera Persistence
 * ========================================================================== */

async function persistCareerStage4Evaluation(params: {
  auth:
    | { mode: 'dev_preview' }
    | {
        mode: 'supabase';
        supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
        user: { id: string };
      };
  lessonId: string;
  moduleId: CareerSkillModuleId;
  track: CareerTrackId;
  passed: boolean;
  estimatedBarsScore: number;
  masteryPayload: Record<string, unknown>;
  triggeredErrorGenomeIds: readonly CareerErrorGenomeId[];
}): Promise<number[]> {
  const {
    auth,
    lessonId,
    moduleId,
    track,
    passed,
    estimatedBarsScore,
    masteryPayload,
    triggeredErrorGenomeIds,
  } = params;
  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const scorePct = Math.round(((estimatedBarsScore - 1) / 4) * 100);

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
      careerTrack: track,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: Math.max(0, Math.min(100, scorePct)),
      estimatedBarsScore,
      masteryPayload,
      updatedAt: nowIso,
    };
    for (const tag of triggeredErrorGenomeIds) {
      const itemKey = `studio-${tag}`;
      store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
        lessonId,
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
    revalidatePath(`/career/lessons/${lessonId}`);
    return nextStages;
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
      careerTrack: track,
      completedStages: nextStages,
      masteryPassed: existing.masteryPassed || passed,
      masteryScorePct: Math.max(0, Math.min(100, scorePct)),
      estimatedBarsScore,
      masteryPayload,
      updatedAt: nowIso,
    };
    return nextStages;
  }

  const nextStages = passed
    ? normalizeCareerCompletedStages([...(existingRow?.completed_stages ?? []), 3])
    : normalizeCareerCompletedStages(existingRow?.completed_stages ?? []);

  await supabase.from('career_lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      module_id: moduleId,
      career_track: track,
      completed_stages: nextStages,
      mastery_passed: Boolean(existingRow?.mastery_passed || passed),
      mastery_score_pct: Math.max(0, Math.min(100, scorePct)),
      estimated_bars_score: estimatedBarsScore,
      mastery_payload: masteryPayload as Json,
      updated_at: nowIso,
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (triggeredErrorGenomeIds.length > 0) {
    const recallRows = triggeredErrorGenomeIds.map((tag) => ({
      user_id: user.id,
      lesson_id: lessonId,
      item_key: `studio-${tag}`,
      error_genome_tag: tag,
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

  revalidatePath('/career');
  revalidatePath(`/career/lessons/${lessonId}`);
  return nextStages;
}

/* ============================================================================
 * 7. Submit C2 Behavioral STAR / SCORE / STARR Spoken or Typed Mastery
 * ========================================================================== */

const submitCareerBehavioralMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  transcript: z.string().trim().min(5).max(8000),
  durationSec: z.number().int().min(1).max(600).optional(),
  inputMode: z.enum(['voice', 'typed']).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export interface SubmitCareerBehavioralMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerBehavioralEvaluationResult | null;
  completedStages: number[];
}

export async function submitCareerBehavioralMasteryAction(
  input: z.input<typeof submitCareerBehavioralMasterySchema>
): Promise<SubmitCareerBehavioralMasteryResult> {
  const parsed = submitCareerBehavioralMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid behavioral response.',
      evaluation: null,
      completedStages: [],
    };
  }

  const {
    lessonId,
    track,
    employerBar,
    transcript,
    durationSec,
    inputMode,
    experienceTier: explicitTier,
    acousticTelemetry,
  } = parsed.data;
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'behavioral_star_studio'
  ) {
    return {
      ok: false,
      error: 'Behavioral STAR/SCORE studio lesson not found.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Behavioral Studio response.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-beh:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before submitting another grading request.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const studio = authored.content.committeeStudio;
  const packet = studio.tracks[track];
  const experienceTier = await resolveCareerExperienceTier(auth, explicitTier);
  const rawEvaluation = await gradeCareerBehavioralSubmission({
    track,
    employerBar,
    roleContextLabel: packet.roleContextLabel,
    interviewQuestion: packet.interviewQuestion,
    frameworkTag: packet.frameworkTag,
    transcript,
    durationSec,
    requiredSignals: packet.requiredActionVerbsOrSignals,
    mustAvoidTraps: packet.mustAvoidTraps,
    recommendedMinWords: packet.recommendedMinWords,
    recommendedMaxWords: packet.recommendedMaxWords,
    passBarsScore: studio.passBarsScore,
  });
  const evaluation = recalibrateEvaluationForDepthPolicy({
    evaluation: rawEvaluation,
    transcript,
    durationSec,
    passBarsScore: studio.passBarsScore,
    experienceTier,
    acousticTelemetry,
  });

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track,
    passed: evaluation.passed,
    estimatedBarsScore: evaluation.overallBars,
    masteryPayload: {
      mode: 'behavioral_star_studio',
      inputMode: inputMode ?? 'typed',
      track,
      employerBar,
      overallBars: evaluation.overallBars,
      hireVerdict: evaluation.hireVerdict,
      evaluatedBy: evaluation.evaluatedBy,
    },
    triggeredErrorGenomeIds: evaluation.triggeredErrorGenomeIds,
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 8. Submit Zero-Fabrication Redline Surgery (C2)
 * ========================================================================== */

const submitCareerRedlineSurgerySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  editedText: z.string().trim().min(15).max(6000),
});

export interface SubmitCareerRedlineSurgeryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerRedlineSurgeryEvaluation | null;
  completedStages: number[];
}

export async function submitCareerRedlineSurgeryAction(
  input: z.input<typeof submitCareerRedlineSurgerySchema>
): Promise<SubmitCareerRedlineSurgeryResult> {
  const parsed = submitCareerRedlineSurgerySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid redline draft.',
      evaluation: null,
      completedStages: [],
    };
  }

  const { lessonId, editedText } = parsed.data;
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'behavioral_star_studio'
  ) {
    return {
      ok: false,
      error: 'Redline surgery challenge not found for this lesson.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Redline Surgery.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-redline:${auth.user.id}`, 30, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before re-checking your redline draft.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const challenge = authored.content.committeeStudio.redlineChallenge;
  const evaluation = evaluateCareerRedlineSurgery(challenge, editedText);

  const triggeredTags: CareerErrorGenomeId[] = [];
  if (evaluation.fabricatedNumbersDetected.length > 0) {
    triggeredTags.push('eg_car_02_result_metric_amputation');
  }
  for (const rem of evaluation.remainingDefects) {
    if (rem.tag === 'collective_we_shielding') {
      triggeredTags.push('eg_car_01_collective_we_masking');
    } else if (rem.tag === 'backstory_bloat') {
      triggeredTags.push('eg_car_03_chronological_backstory_bloat');
    } else if (rem.tag === 'honorific_or_apology') {
      triggeredTags.push('eg_car_06_honorific_apology_overdeference');
    } else if (rem.tag === 'passive_evasion') {
      triggeredTags.push('eg_car_08_passive_accountability_evasion');
    }
  }

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track: 'software_engineering',
    passed: evaluation.passedSurgery,
    estimatedBarsScore: evaluation.upgradedBarsScore,
    masteryPayload: {
      mode: 'redline_surgery',
      challengeId: challenge.id,
      passedSurgery: evaluation.passedSurgery,
      upgradedBarsScore: evaluation.upgradedBarsScore,
      fabricatedCount: evaluation.fabricatedNumbersDetected.length,
    },
    triggeredErrorGenomeIds: Array.from(new Set(triggeredTags)),
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 9. Submit Blind Hiring-Committee & NHS 0–3 Rubric Calibration (C2 & C3-L6)
 * ========================================================================== */

const submitCareerBlindCalibrationSchema = z.object({
  anchorId: z.string().trim().min(1).max(60),
  userScores: z.object({
    ownership_agency: z.number().min(1).max(5),
    structure_concision: z.number().min(1).max(5),
    tradeoff_rigor: z.number().min(1).max(5),
    impact_quantification: z.number().min(1).max(5),
    executive_pragmatics: z.number().min(1).max(5),
  }),
  selectedDiagnosticCue: z.string().trim().min(1).max(400),
});

export interface SubmitCareerBlindCalibrationResult {
  ok: boolean;
  error?: string;
  evaluation: CareerBlindCommitteeEvaluation | null;
}

export async function submitCareerBlindCalibrationAction(
  input: z.input<typeof submitCareerBlindCalibrationSchema>
): Promise<SubmitCareerBlindCalibrationResult> {
  const parsed = submitCareerBlindCalibrationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid calibration input.',
      evaluation: null,
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to score Blind Hiring-Committee anchors.',
      evaluation: null,
    };
  }

  const anchor = CAREER_BLIND_CALIBRATION_ANCHORS.find(
    (a) => a.id === parsed.data.anchorId
  );
  if (!anchor) {
    return {
      ok: false,
      error: 'Blind calibration anchor script not found.',
      evaluation: null,
    };
  }

  const evaluation = evaluateCareerBlindCalibration(anchor, {
    userScores: parsed.data.userScores,
    selectedDiagnosticCue: parsed.data.selectedDiagnosticCue,
  });

  return { ok: true, evaluation };
}

/* ============================================================================
 * 10. Submit C3 HireVue / Spark Hire 30s -> 90s Cold-Camera Async Mastery
 * ========================================================================== */

const submitCareerColdCameraMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  transcript: z.string().trim().min(5).max(8000),
  durationSec: z.number().int().min(1).max(240),
  scratchpadBullets: z.array(z.string().max(180)).max(5),
  inputMode: z.enum(['voice', 'typed']).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export interface SubmitCareerColdCameraMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerBehavioralEvaluationResult | null;
  completedStages: number[];
}

export async function submitCareerColdCameraMasteryAction(
  input: z.input<typeof submitCareerColdCameraMasterySchema>
): Promise<SubmitCareerColdCameraMasteryResult> {
  const parsed = submitCareerColdCameraMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid Cold-Camera submission.',
      evaluation: null,
      completedStages: [],
    };
  }

  const {
    lessonId,
    track,
    employerBar,
    transcript,
    durationSec,
    scratchpadBullets,
    inputMode,
    experienceTier: explicitTier,
    acousticTelemetry,
  } = parsed.data;

  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'async_cold_camera_studio'
  ) {
    return {
      ok: false,
      error: 'Cold-Camera Async Studio lesson not found.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Cold-Camera recording.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-avi:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before submitting another recording.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const studio = authored.content.committeeStudio;
  const packet = studio.tracks[track];
  const experienceTier = await resolveCareerExperienceTier(auth, explicitTier);
  const rawEvaluation = await gradeCareerBehavioralSubmission({
    track,
    employerBar,
    roleContextLabel: packet.companyContextLabel,
    interviewQuestion: packet.screenQuestion,
    frameworkTag: 'ASYNC_AVI',
    transcript,
    durationSec,
    requiredSignals: packet.requiredSignals,
    mustAvoidTraps: packet.mustAvoidTraps,
    recommendedMinWords: 95,
    recommendedMaxWords: 205,
    passBarsScore: studio.passBarsScore,
    coldCameraContext: {
      hardCutoffSec: studio.recordingHardCutoffSeconds,
      scratchpadBullets,
    },
  });
  const evaluation = recalibrateEvaluationForDepthPolicy({
    evaluation: rawEvaluation,
    transcript,
    durationSec,
    passBarsScore: studio.passBarsScore,
    experienceTier,
    acousticTelemetry,
  });

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track,
    passed: evaluation.passed,
    estimatedBarsScore: evaluation.overallBars,
    masteryPayload: {
      mode: 'async_cold_camera_studio',
      inputMode: inputMode ?? 'voice',
      track,
      employerBar,
      overallBars: evaluation.overallBars,
      answeredLeadWithin15Sec:
        evaluation.coldCameraTelemetry?.answeredLeadWithin15Sec ?? false,
      fillersPerMin: evaluation.coldCameraTelemetry?.fillersPerMin ?? 0,
      evaluatedBy: evaluation.evaluatedBy,
    },
    triggeredErrorGenomeIds: evaluation.triggeredErrorGenomeIds,
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 11. Submit C4 Live 3-Layer Panel Probing Loop Mastery
 * ========================================================================== */

const submitCareerPanelProbingMasterySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  turns: z
    .array(
      z.object({
        turnIndex: z.number().int().min(1).max(10),
        transcript: z.string().trim().min(1).max(2500),
        durationSec: z.number().min(0).max(300),
        inputMode: z.enum(['voice', 'typed']).optional(),
      })
    )
    .min(1)
    .max(6),
  coopModeUsed: z.boolean().optional(),
  peerChecklistIds: z.array(z.string().max(60)).max(8).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export interface SubmitCareerPanelProbingMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerPanelEvaluationResult | null;
  completedStages: number[];
}

export async function submitCareerPanelProbingMasteryAction(
  input: z.input<typeof submitCareerPanelProbingMasterySchema>
): Promise<SubmitCareerPanelProbingMasteryResult> {
  const parsed = submitCareerPanelProbingMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid live panel probing submission.',
      evaluation: null,
      completedStages: [],
    };
  }

  const {
    lessonId,
    track,
    employerBar,
    turns,
    coopModeUsed,
    peerChecklistIds,
    experienceTier: explicitTier,
    acousticTelemetry,
  } = parsed.data;

  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'live_panel_probing_studio'
  ) {
    return {
      ok: false,
      error: 'Live Panel Probing Studio lesson not found.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Live Panel Probing session.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-panel-grade:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before grading another panel loop.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const studio = authored.content.committeeStudio;
  const card = studio.tracks[track];
  const experienceTier = await resolveCareerExperienceTier(auth, explicitTier);
  const rawEvaluation = await gradeCareerPanelProbingSubmission({
    card,
    employerBar,
    turns,
    passBarsScore: studio.passBarsScore,
  });
  const combinedPanelTranscript = turns.map((t) => t.transcript.trim()).join(' ');
  const combinedPanelDuration = turns.reduce(
    (sum, t) => sum + Math.max(1, t.durationSec || 25),
    0
  );
  const evaluation = recalibrateEvaluationForDepthPolicy({
    evaluation: rawEvaluation,
    transcript: combinedPanelTranscript,
    durationSec: combinedPanelDuration,
    passBarsScore: studio.passBarsScore,
    experienceTier,
    acousticTelemetry,
  });

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track,
    passed: evaluation.passed,
    estimatedBarsScore: evaluation.overallBars,
    masteryPayload: {
      mode: 'live_panel_probing_studio',
      track,
      employerBar,
      panelArchetype: card.panelArchetype,
      overallBars: evaluation.overallBars,
      satisfiedSlotIds: evaluation.satisfiedSlotIds,
      earlySaturated: evaluation.earlySaturated,
      terminatedBySkepticism: evaluation.terminatedBySkepticism,
      coopModeUsed: Boolean(coopModeUsed),
      peerChecklistCount: peerChecklistIds?.length ?? 0,
      evaluatedBy: evaluation.evaluatedBy,
    },
    triggeredErrorGenomeIds: evaluation.triggeredErrorGenomeIds,
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 12. Submit C5 Technical / Case Scope-Clarifier & Trade-Off Mastery
 * ========================================================================== */

const submitCareerTechnicalTradeoffSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  selectedClarifierIds: z.array(z.string().trim().min(1).max(60)).max(4),
  transcript: z.string().trim().min(1).max(4500),
  durationSec: z.number().min(0).max(400).optional(),
  inputMode: z.enum(['voice', 'typed']).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
  constraintShockPrompt: z.string().trim().max(800).optional(),
  constraintShockPivotTranscript: z.string().trim().max(2500).optional(),
  constraintShockDurationSec: z.number().min(0).max(300).optional(),
});

export interface SubmitCareerTechnicalTradeoffMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerTechnicalTradeoffEvaluationResult | null;
  completedStages: number[];
}

export async function submitCareerTechnicalTradeoffMasteryAction(
  input: z.input<typeof submitCareerTechnicalTradeoffSchema>
): Promise<SubmitCareerTechnicalTradeoffMasteryResult> {
  const parsed = submitCareerTechnicalTradeoffSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid technical trade-off submission.',
      evaluation: null,
      completedStages: [],
    };
  }

  const {
    lessonId,
    track,
    employerBar,
    selectedClarifierIds,
    transcript,
    durationSec,
    inputMode,
    experienceTier: explicitTier,
    acousticTelemetry,
    constraintShockPrompt,
    constraintShockPivotTranscript,
    constraintShockDurationSec,
  } = parsed.data;

  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'technical_tradeoff_studio'
  ) {
    return {
      ok: false,
      error: 'Technical Trade-Off Studio lesson not found.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Trade-Off Verbalization session.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-tradeoff:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before grading another trade-off defense.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const studio = authored.content.committeeStudio;
  const packet = studio.tracks[track];
  const experienceTier = await resolveCareerExperienceTier(auth, explicitTier);
  const rawEvaluation = await gradeCareerTechnicalTradeoffSubmission({
    packet,
    employerBar,
    selectedClarifierIds,
    transcript,
    durationSec,
    passBarsScore: studio.passBarsScore,
    experienceTier,
    acousticTelemetry,
    constraintShockPrompt,
    constraintShockPivotTranscript,
    constraintShockDurationSec,
  });
  const shockEvalFallback =
    !rawEvaluation.constraintShockEvaluation &&
    constraintShockPrompt?.trim() &&
    constraintShockPivotTranscript?.trim()
      ? evaluateConstraintShockPivot({
          shockPrompt: constraintShockPrompt,
          pivotTranscript: constraintShockPivotTranscript,
          durationSec: constraintShockDurationSec,
        })
      : rawEvaluation.constraintShockEvaluation;
  const recalibrated =
    rawEvaluation.evaluatedBy === 'groq_llm'
      ? recalibrateEvaluationForDepthPolicy({
          evaluation: rawEvaluation,
          transcript,
          durationSec,
          passBarsScore: studio.passBarsScore,
          experienceTier,
          acousticTelemetry,
        })
      : rawEvaluation;
  const evaluation: CareerTechnicalTradeoffEvaluationResult = shockEvalFallback
    ? { ...recalibrated, constraintShockEvaluation: shockEvalFallback }
    : recalibrated;

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track,
    passed: evaluation.passed,
    estimatedBarsScore: evaluation.overallBars,
    masteryPayload: {
      mode: 'technical_tradeoff_studio',
      track,
      employerBar,
      inputMode: inputMode ?? 'typed',
      overallBars: evaluation.overallBars,
      highLeverageSelected: evaluation.scopeClarifierScore.highLeverageSelected,
      jumpedWithoutClarifying:
        evaluation.scopeClarifierScore.jumpedWithoutClarifying,
      namedExplicitTradeoff: evaluation.namedExplicitTradeoff,
      addressedFailureOrFlipTrigger: evaluation.addressedFailureOrFlipTrigger,
      evaluatedBy: evaluation.evaluatedBy,
    },
    triggeredErrorGenomeIds: evaluation.triggeredErrorGenomeIds,
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 13. Submit C6 Workplace Authority, BLUF Standup & Offer Negotiation Mastery
 * ========================================================================== */

const submitCareerWorkplaceAuthoritySchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  turn1Transcript: z.string().trim().min(1).max(3000),
  turn2Transcript: z.string().trim().max(3000).optional(),
  turn1DurationSec: z.number().min(0).max(300).optional(),
  turn2DurationSec: z.number().min(0).max(300).optional(),
  inputMode: z.enum(['voice', 'typed']).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export interface SubmitCareerWorkplaceAuthorityMasteryResult {
  ok: boolean;
  error?: string;
  evaluation: CareerWorkplaceAuthorityEvaluationResult | null;
  completedStages: number[];
}

export async function submitCareerWorkplaceAuthorityMasteryAction(
  input: z.input<typeof submitCareerWorkplaceAuthoritySchema>
): Promise<SubmitCareerWorkplaceAuthorityMasteryResult> {
  const parsed = submitCareerWorkplaceAuthoritySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Invalid workplace authority submission.',
      evaluation: null,
      completedStages: [],
    };
  }

  const {
    lessonId,
    track,
    employerBar,
    turn1Transcript,
    turn2Transcript,
    turn1DurationSec,
    turn2DurationSec,
    inputMode,
    experienceTier: explicitTier,
    acousticTelemetry,
  } = parsed.data;

  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  if (
    !authored ||
    authored.content.committeeStudio.kind !== 'workplace_authority_studio'
  ) {
    return {
      ok: false,
      error: 'Workplace Authority Studio lesson not found.',
      evaluation: null,
      completedStages: [],
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to submit your Workplace Authority session.',
      evaluation: null,
      completedStages: [],
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-workplace:${auth.user.id}`, 24, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before grading another workplace session.',
        evaluation: null,
        completedStages: [],
      };
    }
  }

  const studio = authored.content.committeeStudio;
  const packet = studio.tracks[track];
  const experienceTier = await resolveCareerExperienceTier(auth, explicitTier);
  const rawEvaluation = await gradeCareerWorkplaceAuthoritySubmission({
    packet,
    employerBar,
    turn1Transcript,
    turn2Transcript,
    turn1DurationSec,
    turn2DurationSec,
    passBarsScore: studio.passBarsScore,
    experienceTier,
    acousticTelemetry,
  });
  const combinedWorkplaceTranscript = turn2Transcript?.trim()
    ? `${turn1Transcript.trim()} ${turn2Transcript.trim()}`
    : turn1Transcript.trim();
  const combinedWorkplaceDur =
    (turn1DurationSec ?? 0) + (turn2DurationSec ?? 0) > 0
      ? (turn1DurationSec ?? 0) + (turn2DurationSec ?? 0)
      : undefined;
  const evaluation =
    rawEvaluation.evaluatedBy === 'groq_llm'
      ? recalibrateEvaluationForDepthPolicy({
          evaluation: rawEvaluation,
          transcript: combinedWorkplaceTranscript,
          durationSec: combinedWorkplaceDur,
          passBarsScore: studio.passBarsScore,
          experienceTier,
          acousticTelemetry,
        })
      : rawEvaluation;

  const completedStages = await persistCareerStage4Evaluation({
    auth,
    lessonId,
    moduleId: authored.slot.moduleId,
    track,
    passed: evaluation.passed,
    estimatedBarsScore: evaluation.overallBars,
    masteryPayload: {
      mode: 'workplace_authority_studio',
      genre: packet.genre,
      track,
      employerBar,
      inputMode: inputMode ?? 'typed',
      overallBars: evaluation.overallBars,
      landedBlufOrAnchorOpening: evaluation.landedBlufOrAnchorOpening,
      heldBoundaryUnderPushback: evaluation.heldBoundaryUnderPushback,
      overranStandupTimebox: evaluation.overranStandupTimebox,
      evaluatedBy: evaluation.evaluatedBy,
    },
    triggeredErrorGenomeIds: evaluation.triggeredErrorGenomeIds,
  });

  return {
    ok: true,
    evaluation,
    completedStages,
  };
}

/* ============================================================================
 * 14. Review Spaced Career Error-Genome Vault Item (C8-M1: 1d -> 3d -> 7d -> 14d)
 * ========================================================================== */

const reviewCareerRecallItemSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  itemKey: z.string().trim().min(1).max(80),
  selectedAnswer: z.string().trim().min(1).max(600),
  errorGenomeTag: z.string().trim().min(1).max(80).optional(),
  currentIntervalIndex: z.number().int().min(0).max(3).optional(),
  spokenRepairTranscript: z.string().trim().max(1500).optional(),
});

export interface ReviewCareerRecallItemResult {
  ok: boolean;
  error?: string;
  wasCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: CareerRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
  spokenRepairGateMessage?: string;
}

export async function reviewCareerRecallItemAction(
  input: z.input<typeof reviewCareerRecallItemSchema>
): Promise<ReviewCareerRecallItemResult> {
  const parsed = reviewCareerRecallItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid recall review payload.',
      wasCorrect: false,
      correctAnswer: '',
      explanation: '',
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(Date.now() + 86_400_000).toISOString(),
      mastered: false,
    };
  }

  const {
    lessonId,
    itemKey,
    selectedAnswer,
    errorGenomeTag,
    currentIntervalIndex,
    spokenRepairTranscript,
  } = parsed.data;

  const authoredEntry = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];
  const matchedRecall = authoredEntry?.content.genomeRecall.items.find(
    (it) => it.id === itemKey
  );
  const baselineMatch = CAREER_DIAGNOSTIC_BASELINE_DRILLS.find(
    (d) =>
      d.itemKey === itemKey ||
      (errorGenomeTag &&
        d.errorGenomeId === normalizeCareerErrorGenomeId(errorGenomeTag))
  );

  const correctAnswer =
    matchedRecall?.correctAnswer ?? baselineMatch?.correctAnswer ?? '';
  const explanation =
    matchedRecall?.explanation ?? baselineMatch?.explanation ?? '';
  if (!correctAnswer) {
    return {
      ok: false,
      error: 'Recall drill item not found.',
      wasCorrect: false,
      correctAnswer: '',
      explanation: '',
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(Date.now() + 86_400_000).toISOString(),
      mastered: false,
    };
  }

  const resolvedTag = normalizeCareerErrorGenomeId(
    errorGenomeTag ??
      matchedRecall?.errorGenomeId ??
      baselineMatch?.errorGenomeId ??
      'eg_car_01_collective_we_masking'
  );
  const wasCorrect = selectedAnswer.trim() === correctAnswer.trim();

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save spaced recall progress.',
      wasCorrect: false,
      correctAnswer,
      explanation,
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(Date.now() + 86_400_000).toISOString(),
      mastered: false,
    };
  }

  const nowIso = new Date().toISOString();

  const applyFinal14dSpokenGate = (
    effectiveIndex: number,
    baseNext: ReturnType<typeof computeNextCareerRecallState>
  ): {
    state: ReturnType<typeof computeNextCareerRecallState>;
    spokenRepairGateMessage?: string;
  } => {
    if (
      wasCorrect &&
      effectiveIndex === 3 &&
      spokenRepairTranscript !== undefined
    ) {
      const repair = evaluateSpokenRecallRepair({
        spokenTranscript: spokenRepairTranscript,
        targetModelAnswer: correctAnswer,
        vertical: 'career',
      });
      if (!repair.passed) {
        return {
          state: {
            nextIntervalIndex: 3,
            nextIntervalDays: 3,
            nextDueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
            mastered: false,
          },
          spokenRepairGateMessage: repair.coachingNote,
        };
      }
    }
    return { state: baseNext };
  };

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    const compositeKey = `${lessonId}::${itemKey}`;
    const existing = store.recallItemsByKey[compositeKey];
    const effectiveIndex = existing?.intervalIndex ?? currentIntervalIndex ?? 0;
    const baseNext = computeNextCareerRecallState({
      currentIntervalIndex: effectiveIndex,
      wasCorrect,
    });
    const { state: next, spokenRepairGateMessage } = applyFinal14dSpokenGate(
      effectiveIndex,
      baseNext
    );
    store.recallItemsByKey[compositeKey] = {
      lessonId,
      itemKey,
      errorGenomeTag: resolvedTag,
      intervalIndex: next.nextIntervalIndex,
      intervalDays: next.nextIntervalDays,
      nextDueAt: next.nextDueAt,
      lastReviewedAt: nowIso,
      mastered: next.mastered,
    };
    revalidatePath('/career');
    revalidatePath('/career/simulations/c8-m1');
    return {
      ok: true,
      wasCorrect,
      correctAnswer,
      explanation,
      ...next,
      ...(spokenRepairGateMessage ? { spokenRepairGateMessage } : {}),
    };
  }

  const { supabase, user } = auth;
  const rate = checkRateLimit(`career-recall-review:${user.id}`, 60, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting another recall review.',
      wasCorrect: false,
      correctAnswer,
      explanation,
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(Date.now() + 86_400_000).toISOString(),
      mastered: false,
    };
  }

  const { data: existingRow } = await supabase
    .from('career_recall_items')
    .select('interval_index')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .eq('item_key', itemKey)
    .maybeSingle();

  const effectiveIndex =
    existingRow?.interval_index ?? currentIntervalIndex ?? 0;
  const baseNext = computeNextCareerRecallState({
    currentIntervalIndex: effectiveIndex,
    wasCorrect,
  });
  const { state: next, spokenRepairGateMessage } = applyFinal14dSpokenGate(
    effectiveIndex,
    baseNext
  );

  const { error } = await supabase.from('career_recall_items').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      item_key: itemKey,
      error_genome_tag: resolvedTag,
      interval_index: next.nextIntervalIndex,
      interval_days: next.nextIntervalDays,
      next_due_at: next.nextDueAt,
      last_reviewed_at: nowIso,
      mastered: next.mastered,
    },
    { onConflict: 'user_id,lesson_id,item_key' }
  );

  if (error && isMissingCareerTableError(error)) {
    const store = getDevPreviewCareerStore();
    store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
      lessonId,
      itemKey,
      errorGenomeTag: resolvedTag,
      intervalIndex: next.nextIntervalIndex,
      intervalDays: next.nextIntervalDays,
      nextDueAt: next.nextDueAt,
      lastReviewedAt: nowIso,
      mastered: next.mastered,
    };
  }

  revalidatePath('/career');
  revalidatePath('/career/simulations/c8-m1');
  return {
    ok: true,
    wasCorrect,
    correctAnswer,
    explanation,
    ...next,
    ...(spokenRepairGateMessage ? { spokenRepairGateMessage } : {}),
  };
}

/* ============================================================================
 * 15. Submit C8 Multi-Round Hiring Loop / Blitz / PEI / Gauntlet Simulation
 * ========================================================================== */

const submitCareerArenaLoopSchema = z.object({
  slotId: z.enum(['c8-m2', 'c8-m3', 'c8-m4', 'c8-m5', 'c8-m6']),
  track: CAREER_TRACK_ENUM,
  employerBar: CAREER_EMPLOYER_BAR_ENUM,
  loopForm: z.enum(['form_a', 'form_b']).optional(),
  experienceTier: CAREER_EXPERIENCE_ENUM.optional(),
  acousticTelemetry: acousticTelemetrySchema.optional(),
  reverseQuestionText: z.string().trim().max(1200).optional(),
  round1ColdCamera: z
    .object({
      transcript: z.string().trim().min(1).max(3000),
      durationSec: z.number().min(0).max(240),
      scratchpadBullets: z.array(z.string().max(160)).max(3).default([]),
    })
    .optional(),
  round2PanelTurns: z
    .array(
      z.object({
        turnIndex: z.number().int().min(1).max(10),
        transcript: z.string().trim().min(1).max(2500),
        durationSec: z.number().min(0).max(300),
        inputMode: z.enum(['voice', 'typed']).optional(),
      })
    )
    .max(6)
    .optional(),
  round3Tradeoff: z
    .object({
      selectedClarifierIds: z.array(z.string().max(60)).max(4),
      transcript: z.string().trim().min(1).max(4000),
      durationSec: z.number().min(0).max(300),
    })
    .optional(),
  round4Workplace: z
    .object({
      turn1Transcript: z.string().trim().min(1).max(3000),
      turn2Transcript: z.string().trim().max(3000).optional(),
      turn1DurationSec: z.number().min(0).max(300),
      turn2DurationSec: z.number().min(0).max(300).optional(),
    })
    .optional(),
  blitzResponses: z
    .array(
      z.object({
        questionIndex: z.number().int().min(0).max(2),
        transcript: z.string().trim().min(1).max(3000),
        durationSec: z.number().min(0).max(240),
        scratchpadBullets: z.array(z.string().max(160)).max(3).default([]),
      })
    )
    .max(3)
    .optional(),
  gauntletRoundA: z
    .object({
      turn1Transcript: z.string().trim().min(1).max(3000),
      turn2Transcript: z.string().trim().max(3000).optional(),
      turn1DurationSec: z.number().min(0).max(300),
      turn2DurationSec: z.number().min(0).max(300).optional(),
    })
    .optional(),
  gauntletRoundB: z
    .object({
      turn1Transcript: z.string().trim().min(1).max(3000),
      turn2Transcript: z.string().trim().max(3000).optional(),
      turn1DurationSec: z.number().min(0).max(300),
      turn2DurationSec: z.number().min(0).max(300).optional(),
    })
    .optional(),
});

export interface CareerArenaRoundScoreSummary {
  roundKey: string;
  roundLabel: string;
  overallBars: number;
  passed: boolean;
  headlineNote: string;
  ceilingAlerts: string[];
}

export interface SubmitCareerArenaLoopResult {
  ok: boolean;
  error?: string;
  attemptId: string | null;
  slotId: string;
  loopForm: CareerLoopFormId;
  dimensionScores: CareerBarsDimensionScores;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  hirePassed: boolean;
  vetoTriggered: boolean;
  committeeHeadline: string;
  roundSummaries: CareerArenaRoundScoreSummary[];
  staminaTelemetry: CareerLoopStaminaTelemetry | null;
  crossRoundDuplicateReport: CareerCrossRoundDuplicateReport | null;
  reverseQaEvaluation: CareerReverseInterviewQaEvaluation | null;
  queuedErrorGenomeIds: CareerErrorGenomeId[];
  upgradeActions: string[];
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export async function submitCareerArenaLoopAction(
  input: z.input<typeof submitCareerArenaLoopSchema>
): Promise<SubmitCareerArenaLoopResult> {
  const emptyDims: CareerBarsDimensionScores = {
    ownership_agency: 1,
    structure_concision: 1,
    tradeoff_rigor: 1,
    impact_quantification: 1,
    executive_pragmatics: 1,
  };
  const failResult = (error: string): SubmitCareerArenaLoopResult => ({
    ok: false,
    error,
    attemptId: null,
    slotId: input.slotId,
    loopForm: input.loopForm ?? 'form_a',
    dimensionScores: emptyDims,
    overallBars: 1,
    nhsEquivalentOutOf3: null,
    hireVerdict: 'no_hire',
    hirePassed: false,
    vetoTriggered: false,
    committeeHeadline: error,
    roundSummaries: [],
    staminaTelemetry: null,
    crossRoundDuplicateReport: null,
    reverseQaEvaluation: null,
    queuedErrorGenomeIds: [],
    upgradeActions: [],
  });

  const parsed = submitCareerArenaLoopSchema.safeParse(input);
  if (!parsed.success) {
    return failResult(
      parsed.error.issues[0]?.message ?? 'Invalid arena simulation submission.'
    );
  }

  const data = parsed.data;
  const loopSet = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID[data.slotId];
  if (!loopSet) {
    return failResult('Arena simulation configuration not found.');
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return failResult('Please sign in to submit and score your hiring simulation.');
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-arena:${auth.user.id}`, 20, 60_000);
    if (!rate.allowed) {
      return failResult(
        'Please wait a moment before grading another arena simulation.'
      );
    }
  }

  const activeForm: CareerLoopFormId =
    data.loopForm ?? loopSet.defaultLoopForm ?? 'form_a';
  const experienceTier = await resolveCareerExperienceTier(
    auth,
    data.experienceTier
  );

  const roundDimList: CareerBarsDimensionScores[] = [];
  const roundSummaries: CareerArenaRoundScoreSummary[] = [];
  const genomeSet = new Set<CareerErrorGenomeId>();
  const earlyRoundBars: number[] = [];
  const lateRoundBars: number[] = [];

  if (loopSet.loopForms) {
    const pack = loopSet.loopForms[activeForm].tracks[data.track];

    const [rawR1, rawR2, rawR3, rawR4] = await Promise.all([
      data.round1ColdCamera
        ? gradeCareerBehavioralSubmission({
            track: data.track,
            employerBar: data.employerBar,
            roleContextLabel: pack.round1ColdCamera.companyContextLabel,
            interviewQuestion: pack.round1ColdCamera.screenQuestion,
            frameworkTag: 'ASYNC_AVI',
            transcript: data.round1ColdCamera.transcript,
            durationSec: data.round1ColdCamera.durationSec,
            requiredSignals: pack.round1ColdCamera.requiredSignals,
            mustAvoidTraps: pack.round1ColdCamera.mustAvoidTraps,
            coldCameraContext: {
              hardCutoffSec: 110,
              scratchpadBullets: data.round1ColdCamera.scratchpadBullets,
            },
            passBarsScore: 3.7,
          })
        : Promise.resolve(null),
      data.round2PanelTurns && data.round2PanelTurns.length > 0
        ? gradeCareerPanelProbingSubmission({
            card: pack.round2PanelProbing,
            employerBar: data.employerBar,
            turns: data.round2PanelTurns,
            passBarsScore: 3.8,
          })
        : Promise.resolve(null),
      data.round3Tradeoff
        ? gradeCareerTechnicalTradeoffSubmission({
            packet: pack.round3TechnicalTradeoff,
            employerBar: data.employerBar,
            selectedClarifierIds: data.round3Tradeoff.selectedClarifierIds,
            transcript: data.round3Tradeoff.transcript,
            durationSec: data.round3Tradeoff.durationSec,
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : Promise.resolve(null),
      data.round4Workplace
        ? gradeCareerWorkplaceAuthoritySubmission({
            packet: pack.round4WorkplaceAuthority,
            employerBar: data.employerBar,
            turn1Transcript: data.round4Workplace.turn1Transcript,
            turn2Transcript: data.round4Workplace.turn2Transcript,
            turn1DurationSec: data.round4Workplace.turn1DurationSec,
            turn2DurationSec: data.round4Workplace.turn2DurationSec,
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : Promise.resolve(null),
    ]);

    const r1 =
      rawR1 && data.round1ColdCamera
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawR1,
            transcript: data.round1ColdCamera.transcript,
            durationSec: data.round1ColdCamera.durationSec,
            passBarsScore: 3.7,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawR1;

    const r2 =
      rawR2 && data.round2PanelTurns
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawR2,
            transcript: data.round2PanelTurns
              .map((t) => t.transcript.trim())
              .join(' '),
            durationSec: data.round2PanelTurns.reduce(
              (sum, t) => sum + Math.max(1, t.durationSec || 25),
              0
            ),
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawR2;

    const r3 =
      rawR3 && data.round3Tradeoff && rawR3.evaluatedBy === 'groq_llm'
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawR3,
            transcript: data.round3Tradeoff.transcript,
            durationSec: data.round3Tradeoff.durationSec,
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawR3;

    const r4 =
      rawR4 && data.round4Workplace && rawR4.evaluatedBy === 'groq_llm'
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawR4,
            transcript: data.round4Workplace.turn2Transcript?.trim()
              ? `${data.round4Workplace.turn1Transcript.trim()} ${data.round4Workplace.turn2Transcript.trim()}`
              : data.round4Workplace.turn1Transcript.trim(),
            durationSec:
              data.round4Workplace.turn1DurationSec +
              (data.round4Workplace.turn2DurationSec ?? 0),
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawR4;

    if (r1) {
      roundDimList.push(r1.dimensionScores);
      earlyRoundBars.push(r1.overallBars);
      r1.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'round1',
        roundLabel: 'Round 1 · Cold-Camera Screen (30s -> 90s)',
        overallBars: r1.overallBars,
        passed: r1.passed,
        headlineNote: r1.strengths[0] ?? 'Cold-camera screen evaluated.',
        ceilingAlerts: r1.ceilingAlerts,
      });
    }
    if (r2) {
      roundDimList.push(r2.dimensionScores);
      earlyRoundBars.push(r2.overallBars);
      r2.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'round2',
        roundLabel: 'Round 2 · Live 3-Layer Skeptical Panel Probing',
        overallBars: r2.overallBars,
        passed: r2.passed,
        headlineNote: `Verified ${r2.satisfiedSlotIds.length}/4 committee evidence slots.`,
        ceilingAlerts: r2.ceilingAlerts,
      });
    }
    if (r3) {
      roundDimList.push(r3.dimensionScores);
      lateRoundBars.push(r3.overallBars);
      r3.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'round3',
        roundLabel: 'Round 3 · Scope-Clarifier & Trade-Off Defense',
        overallBars: r3.overallBars,
        passed: r3.passed,
        headlineNote: `Unlocked ${r3.scopeClarifierScore.highLeverageSelected}/${r3.scopeClarifierScore.highLeverageTotal} high-leverage constraints.`,
        ceilingAlerts: r3.ceilingAlerts,
      });
    }
    if (r4) {
      roundDimList.push(r4.dimensionScores);
      lateRoundBars.push(r4.overallBars);
      r4.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'round4',
        roundLabel: 'Round 4 · Workplace Authority & Boundary Hold',
        overallBars: r4.overallBars,
        passed: r4.passed,
        headlineNote: r4.heldBoundaryUnderPushback
          ? 'Held peer-level boundary cleanly under pushback.'
          : 'Strengthen opening BLUF / anti-folding anchor.',
        ceilingAlerts: r4.ceilingAlerts,
      });
    }
  } else if (loopSet.coldCameraBlitzByTrack && data.blitzResponses) {
    const packets = loopSet.coldCameraBlitzByTrack[data.track];
    const rawGraded = await Promise.all(
      data.blitzResponses.map((resp) => {
        const pkt = packets[resp.questionIndex] ?? packets[0];
        return gradeCareerBehavioralSubmission({
          track: data.track,
          employerBar: data.employerBar,
          roleContextLabel: pkt.companyContextLabel,
          interviewQuestion: pkt.screenQuestion,
          frameworkTag: 'ASYNC_AVI',
          transcript: resp.transcript,
          durationSec: resp.durationSec,
          requiredSignals: pkt.requiredSignals,
          mustAvoidTraps: pkt.mustAvoidTraps,
          coldCameraContext: {
            hardCutoffSec: 110,
            scratchpadBullets: resp.scratchpadBullets,
          },
          passBarsScore: 3.7,
        });
      })
    );
    const graded = rawGraded.map((res, idx) => {
      const resp = data.blitzResponses![idx]!;
      return recalibrateEvaluationForDepthPolicy({
        evaluation: res,
        transcript: resp.transcript,
        durationSec: resp.durationSec,
        passBarsScore: 3.7,
        experienceTier,
        acousticTelemetry: data.acousticTelemetry,
      });
    });
    graded.forEach((res, idx) => {
      roundDimList.push(res.dimensionScores);
      res.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: `blitz-${idx + 1}`,
        roundLabel: `Cold-Camera Question ${idx + 1}`,
        overallBars: res.overallBars,
        passed: res.passed,
        headlineNote: res.coldCameraTelemetry?.answeredLeadWithin15Sec
          ? 'Answer-First lead landed inside 15s.'
          : 'Move thesis into opening 15s.',
        ceilingAlerts: res.ceilingAlerts,
      });
    });
  } else if (loopSet.peiGrillByTrack && data.round2PanelTurns?.length) {
    const card = loopSet.peiGrillByTrack[data.track];
    const rawR2 = await gradeCareerPanelProbingSubmission({
      card,
      employerBar: data.employerBar,
      turns: data.round2PanelTurns,
      passBarsScore: 3.8,
    });
    const r2 = recalibrateEvaluationForDepthPolicy({
      evaluation: rawR2,
      transcript: data.round2PanelTurns
        .map((t) => t.transcript.trim())
        .join(' '),
      durationSec: data.round2PanelTurns.reduce(
        (sum, t) => sum + Math.max(1, t.durationSec || 25),
        0
      ),
      passBarsScore: 3.8,
      experienceTier,
      acousticTelemetry: data.acousticTelemetry,
    });
    roundDimList.push(r2.dimensionScores);
    r2.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
    roundSummaries.push({
      roundKey: 'pei-grill',
      roundLabel: 'Single-Story PEI / Bar-Raiser Deep Grill',
      overallBars: r2.overallBars,
      passed: r2.passed,
      headlineNote: `${r2.satisfiedSlotIds.length}/4 committee evidence slots verified.`,
      ceilingAlerts: r2.ceilingAlerts,
    });
  } else if (loopSet.workplaceGauntletByTrack) {
    const gPack = loopSet.workplaceGauntletByTrack[data.track];
    const [rawRa, rawRb] = await Promise.all([
      data.gauntletRoundA
        ? gradeCareerWorkplaceAuthoritySubmission({
            packet: gPack.roundAStandupOrEscalation,
            employerBar: data.employerBar,
            turn1Transcript: data.gauntletRoundA.turn1Transcript,
            turn2Transcript: data.gauntletRoundA.turn2Transcript,
            turn1DurationSec: data.gauntletRoundA.turn1DurationSec,
            turn2DurationSec: data.gauntletRoundA.turn2DurationSec,
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : Promise.resolve(null),
      data.gauntletRoundB
        ? gradeCareerWorkplaceAuthoritySubmission({
            packet: gPack.roundBPushbackOrOffer,
            employerBar: data.employerBar,
            turn1Transcript: data.gauntletRoundB.turn1Transcript,
            turn2Transcript: data.gauntletRoundB.turn2Transcript,
            turn1DurationSec: data.gauntletRoundB.turn1DurationSec,
            turn2DurationSec: data.gauntletRoundB.turn2DurationSec,
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : Promise.resolve(null),
    ]);
    const ra =
      rawRa && data.gauntletRoundA && rawRa.evaluatedBy === 'groq_llm'
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawRa,
            transcript: data.gauntletRoundA.turn2Transcript?.trim()
              ? `${data.gauntletRoundA.turn1Transcript.trim()} ${data.gauntletRoundA.turn2Transcript.trim()}`
              : data.gauntletRoundA.turn1Transcript.trim(),
            durationSec:
              data.gauntletRoundA.turn1DurationSec +
              (data.gauntletRoundA.turn2DurationSec ?? 0),
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawRa;
    const rb =
      rawRb && data.gauntletRoundB && rawRb.evaluatedBy === 'groq_llm'
        ? recalibrateEvaluationForDepthPolicy({
            evaluation: rawRb,
            transcript: data.gauntletRoundB.turn2Transcript?.trim()
              ? `${data.gauntletRoundB.turn1Transcript.trim()} ${data.gauntletRoundB.turn2Transcript.trim()}`
              : data.gauntletRoundB.turn1Transcript.trim(),
            durationSec:
              data.gauntletRoundB.turn1DurationSec +
              (data.gauntletRoundB.turn2DurationSec ?? 0),
            passBarsScore: 3.8,
            experienceTier,
            acousticTelemetry: data.acousticTelemetry,
          })
        : rawRb;
    if (ra) {
      roundDimList.push(ra.dimensionScores);
      ra.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'gauntlet-a',
        roundLabel: 'Round A · Early Risk & Blocker Escalation',
        overallBars: ra.overallBars,
        passed: ra.passed,
        headlineNote: ra.strengths[0] ?? 'Escalation scored.',
        ceilingAlerts: ra.ceilingAlerts,
      });
    }
    if (rb) {
      roundDimList.push(rb.dimensionScores);
      rb.triggeredErrorGenomeIds.forEach((g) => genomeSet.add(g));
      roundSummaries.push({
        roundKey: 'gauntlet-b',
        roundLabel: 'Round B · Scope Pushback & Boundary Hold',
        overallBars: rb.overallBars,
        passed: rb.passed,
        headlineNote: rb.strengths[0] ?? 'Pushback boundary scored.',
        ceilingAlerts: rb.ceilingAlerts,
      });
    }
  }

  if (roundDimList.length === 0) {
    return failResult(
      'Complete at least one round before scoring your hiring simulation.'
    );
  }

  const aggregateDims: CareerBarsDimensionScores = {
    ownership_agency: 1,
    structure_concision: 1,
    tradeoff_rigor: 1,
    impact_quantification: 1,
    executive_pragmatics: 1,
  };
  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    const sum = roundDimList.reduce((acc, d) => acc + d[dim], 0);
    aggregateDims[dim] = round2(sum / roundDimList.length);
  }

  const readiness = evaluateCareerHireReadiness({
    employerBar: data.employerBar,
    dimensions: aggregateDims,
    prepMode: data.slotId === 'c8-m4' ? 'cold_camera_30s' : 'standard',
    experienceTier,
    acousticTelemetry: data.acousticTelemetry,
  });

  // Gap I1: Cross-Round Story Recycling Forensics across Round 1 & Round 2 (or Blitz questions)
  const crossRoundInputs: { roundLabel: string; transcript: string }[] = [];
  if (data.round1ColdCamera?.transcript) {
    crossRoundInputs.push({
      roundLabel: 'Round 1 (Cold-Camera)',
      transcript: data.round1ColdCamera.transcript,
    });
  }
  if (data.round2PanelTurns && data.round2PanelTurns.length > 0) {
    crossRoundInputs.push({
      roundLabel: 'Round 2 (Panel Probing)',
      transcript: data.round2PanelTurns.map((t) => t.transcript).join(' '),
    });
  }
  if (data.blitzResponses && data.blitzResponses.length >= 2) {
    data.blitzResponses.forEach((b) => {
      crossRoundInputs.push({
        roundLabel: `Cold-Camera Question ${b.questionIndex + 1}`,
        transcript: b.transcript,
      });
    });
  }
  const crossRoundDuplicateReport =
    crossRoundInputs.length >= 2
      ? detectCrossRoundDuplicateStory(crossRoundInputs)
      : null;

  // Gap I3: Optional Final-5-Minute Reverse Interviewing Q&A Evaluation
  const reverseQaEvaluation =
    data.reverseQuestionText && data.reverseQuestionText.trim().length > 0
      ? evaluateReverseInterviewQuestions(data.reverseQuestionText)
      : null;

  const adjustedOverallBars = round2(
    Math.max(
      1,
      Math.min(
        5,
        readiness.overallBars -
          (crossRoundDuplicateReport?.penaltyBars ?? 0)
      )
    )
  );
  const adjustedNhsOutOf3 =
    readiness.nhsEquivalentOutOf3 !== null
      ? mapBarsToNhsZeroToThree(adjustedOverallBars)
      : null;
  const adjustedPassed =
    readiness.passed &&
    adjustedOverallBars >= readiness.targetOverallBars &&
    !(crossRoundDuplicateReport?.duplicateStoryDetected && adjustedOverallBars < readiness.targetOverallBars);

  const combinedUpgradeActions = [...readiness.upgradeActions];
  if (crossRoundDuplicateReport?.committeeWarning) {
    combinedUpgradeActions.unshift(crossRoundDuplicateReport.committeeWarning);
  }
  if (reverseQaEvaluation && !reverseQaEvaluation.passed) {
    combinedUpgradeActions.push(
      ...reverseQaEvaluation.upgradeSuggestions.slice(0, 1)
    );
  }

  const staminaTelemetry =
    loopSet.loopForms && earlyRoundBars.length > 0 && lateRoundBars.length > 0
      ? computeCareerLoopStaminaTelemetry({
          loopForm: activeForm,
          earlyRoundBars,
          lateRoundBars,
        })
      : null;

  const queuedErrorGenomeIds = Array.from(genomeSet);
  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const modeForDb: CareerArenaLoopMode = loopSet.mode;

  let attemptId: string | null = `dev-${data.slotId}-${Date.now()}`;

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewCareerStore();
    store.mockAttempts = [
      {
        id: attemptId,
        slotId: data.slotId,
        mode: modeForDb,
        careerTrack: data.track,
        targetEmployerBar: data.employerBar,
        overallBars: adjustedOverallBars,
        nhsEquivalentOutOf3: adjustedNhsOutOf3,
        hireVerdict: readiness.verdict,
        hirePassed: adjustedPassed,
        loopForm: activeForm,
        completedAt: nowIso,
      },
      ...store.mockAttempts.slice(0, 14),
    ];

    for (const tag of queuedErrorGenomeIds) {
      const itemKey = `arena-${data.slotId}-${tag}`;
      store.recallItemsByKey[`${data.slotId}::${itemKey}`] = {
        lessonId: data.slotId,
        itemKey,
        errorGenomeTag: tag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: nowIso,
        mastered: false,
      };
    }
  } else {
    const { supabase, user } = auth;
    const { data: inserted, error: mockErr } = await supabase
      .from('career_mock_attempts')
      .insert({
        user_id: user.id,
        slot_id: data.slotId,
        mode: modeForDb,
        career_track: data.track,
        target_employer_bar: data.employerBar,
        dimension_scores_json: {
          ...aggregateDims,
          overallBars: adjustedOverallBars,
          nhsEquivalentOutOf3: adjustedNhsOutOf3,
          loopForm: activeForm,
          staminaDropOffBars: staminaTelemetry?.dropOffBars ?? null,
          duplicateStoryDetected:
            crossRoundDuplicateReport?.duplicateStoryDetected ?? false,
          reverseQaBars: reverseQaEvaluation?.reverseQaBars ?? null,
        } as unknown as Json,
        hire_verdict: readiness.verdict,
        hire_passed: adjustedPassed,
        status: 'completed',
        completed_at: nowIso,
      })
      .select('id')
      .maybeSingle();

    if (inserted?.id) {
      attemptId = inserted.id;
    } else if (mockErr && isMissingCareerTableError(mockErr)) {
      const store = getDevPreviewCareerStore();
      store.mockAttempts = [
        {
          id: attemptId,
          slotId: data.slotId,
          mode: modeForDb,
          careerTrack: data.track,
          targetEmployerBar: data.employerBar,
          overallBars: adjustedOverallBars,
          nhsEquivalentOutOf3: adjustedNhsOutOf3,
          hireVerdict: readiness.verdict,
          hirePassed: adjustedPassed,
          loopForm: activeForm,
          completedAt: nowIso,
        },
        ...store.mockAttempts.slice(0, 14),
      ];
    }

    if (queuedErrorGenomeIds.length > 0) {
      const recallRows = queuedErrorGenomeIds.map((tag) => ({
        user_id: user.id,
        lesson_id: data.slotId,
        item_key: `arena-${data.slotId}-${tag}`,
        error_genome_tag: tag,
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
  }

  revalidatePath('/career');
  revalidatePath(`/career/simulations/${data.slotId}`);
  revalidatePath('/career/simulations/c8-m1');

  return {
    ok: true,
    attemptId,
    slotId: data.slotId,
    loopForm: activeForm,
    dimensionScores: aggregateDims,
    overallBars: adjustedOverallBars,
    nhsEquivalentOutOf3: adjustedNhsOutOf3,
    hireVerdict: readiness.verdict,
    hirePassed: adjustedPassed,
    vetoTriggered: readiness.vetoTriggered,
    committeeHeadline: readiness.headline,
    roundSummaries,
    staminaTelemetry,
    crossRoundDuplicateReport,
    reverseQaEvaluation,
    queuedErrorGenomeIds,
    upgradeActions: combinedUpgradeActions.slice(0, 4),
  };
}

/* ============================================================================
 * 16. Submit C6 Async Executive Written Artifact Lab (Wave DEPTH-3, Gap C1)
 * ========================================================================== */

const submitCareerWrittenArtifactSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  artifactId: z.enum([
    'bluf_slack_escalation_6line',
    'one_page_rfc_tradeoff_memo',
    'blameless_incident_postmortem',
    'salary_counter_offer_email',
  ]),
  draftText: z.string().trim().min(10).max(3500),
  track: CAREER_TRACK_ENUM.optional(),
});

export interface SubmitCareerWrittenArtifactResult {
  ok: boolean;
  error?: string;
  evaluation: CareerWrittenArtifactEvaluation | null;
}

export async function submitCareerWrittenArtifactAction(
  input: z.input<typeof submitCareerWrittenArtifactSchema>
): Promise<SubmitCareerWrittenArtifactResult> {
  const parsed = submitCareerWrittenArtifactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Please write at least a short draft before evaluating.',
      evaluation: null,
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to evaluate your Executive Written Artifact.',
      evaluation: null,
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-written:${auth.user.id}`, 40, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before evaluating another written artifact.',
        evaluation: null,
      };
    }
  }

  const evaluation = evaluateExecutiveWrittenArtifact({
    artifactId: parsed.data.artifactId,
    draftText: parsed.data.draftText,
    track: parsed.data.track,
  });

  return {
    ok: true,
    evaluation,
  };
}

/* ============================================================================
 * 17. Submit C6 Meeting Floor-Claiming & Interruption Drill (Wave DEPTH-3, Gap C3)
 * ========================================================================== */

const submitCareerFloorClaimingDrillSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  drillId: z.enum([
    'polite_floor_claiming',
    'mid_metric_interruption_recovery',
    'epistemic_honesty_no_bluff',
  ]),
  transcript: z.string().trim().min(10).max(2000),
  durationSec: z.number().min(0).max(240).optional(),
});

export interface SubmitCareerFloorClaimingDrillResult {
  ok: boolean;
  error?: string;
  evaluation: CareerFloorClaimingEvaluation | null;
}

export async function submitCareerFloorClaimingDrillAction(
  input: z.input<typeof submitCareerFloorClaimingDrillSchema>
): Promise<SubmitCareerFloorClaimingDrillResult> {
  const parsed = submitCareerFloorClaimingDrillSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        'Please speak or type your meeting response before evaluating.',
      evaluation: null,
    };
  }

  const auth = await getAuthenticatedCareerClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to evaluate your meeting floor-claiming drill.',
      evaluation: null,
    };
  }

  if (auth.mode === 'supabase') {
    const rate = checkRateLimit(`career-floor:${auth.user.id}`, 40, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: 'Please wait a moment before evaluating another meeting drill.',
        evaluation: null,
      };
    }
  }

  const evaluation = evaluateFloorClaimingDrill({
    drillId: parsed.data.drillId,
    transcript: parsed.data.transcript,
    durationSec: parsed.data.durationSec,
  });

  return {
    ok: true,
    evaluation,
  };
}
