'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { OLEVEL_AUTHORED_LESSONS_BY_ID } from '@/lib/olevel/blueprint';
import {
  evaluateOlevelDiagnosticTriage,
  OLEVEL_DIAGNOSTIC_ITEMS,
} from '@/lib/olevel/diagnostic-triage';
import {
  analyzeOlevelScriptSignals,
  normalizeOlevelCompletedStages,
} from '@/lib/olevel/mark-scheme-math';
import { evaluateOlevelBoardOralSubmission } from '@/lib/olevel/board-oral-evaluator';
import { evaluateOlevelPaper1Submission } from '@/lib/olevel/paper1-reading-evaluator';
import { evaluateOlevelPaper2Submission } from '@/lib/olevel/paper2-writing-evaluator';
import {
  buildEmptyOlevelLessonProgress,
  getDevPreviewOlevelStore,
  isMissingOlevelTableError,
  type OlevelTableClientLike,
} from '@/lib/olevel/queries';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type {
  OlevelBoardOralEvaluationResult,
  OlevelDiagnosticEvaluation,
  OlevelPaper1EvaluationResult,
  OlevelPaper2EvaluationResult,
  OlevelScriptSignalAnalysis,
  OlevelSkillModuleId,
} from '@/types/olevel';

const OLEVEL_LESSON_XP_BONUS = 45;

const OLEVEL_TRACK_ENUM = z.enum([
  'cambridge_1123',
  'igcse_0500',
  'igcse_0510',
  'pak_fbise_bise',
]);

const OLEVEL_GRADE_ENUM = z.enum(['A_star', 'A', 'B', 'A1_board_90']);

const OLEVEL_SERIES_ENUM = z.enum(['may_june', 'oct_nov', 'annual_board']);

const OLEVEL_MODULE_ENUM = z.enum(['ob1', 'ob2', 'ob3', 'ob4', 'ob5', 'ob6']);

async function getAuthenticatedOlevelClient() {
  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Authentication service is not configured.');
    }
    return { mode: 'dev_preview' as const };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { mode: 'unauthenticated' as const };
  }

  return {
    mode: 'supabase' as const,
    userId: user.id,
    client: supabase as unknown as OlevelTableClientLike,
  };
}

/* ============================================================================
 * 1. Update Exam Track, Target Grade & Series Preferences
 * ========================================================================== */

const updateOlevelPrefsSchema = z.object({
  selectedTrack: OLEVEL_TRACK_ENUM,
  targetGrade: OLEVEL_GRADE_ENUM,
  examSeries: OLEVEL_SERIES_ENUM.optional(),
});

export interface UpdateOlevelPreferencesResult {
  ok: boolean;
  error?: string;
}

export async function updateOlevelPreferencesAction(
  input: z.input<typeof updateOlevelPrefsSchema>
): Promise<UpdateOlevelPreferencesResult> {
  const parsed = updateOlevelPrefsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid O-Level / Board track selection.' };
  }

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return { ok: false, error: 'Please sign in to save your exam track.' };
  }

  const nowIso = new Date().toISOString();
  const series = parsed.data.examSeries ?? 'may_june';

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOlevelStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: parsed.data.selectedTrack,
      targetGrade: parsed.data.targetGrade,
      examSeries: series,
    };
    revalidatePath('/olevel');
    return { ok: true };
  }

  const res = await auth.client.from('olevel_preferences').upsert(
    {
      user_id: auth.userId,
      selected_track: parsed.data.selectedTrack,
      target_grade: parsed.data.targetGrade,
      exam_series: series,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );

  if (res.error && !isMissingOlevelTableError(res.error)) {
    return { ok: false, error: 'Unable to save exam track preference.' };
  }

  if (res.error && isMissingOlevelTableError(res.error)) {
    const store = getDevPreviewOlevelStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: parsed.data.selectedTrack,
      targetGrade: parsed.data.targetGrade,
      examSeries: series,
    };
  }

  revalidatePath('/olevel');
  return { ok: true };
}

/* ============================================================================
 * 2. Submit 10-Minute 12-Item Diagnostic Triage & Seed Recall Vault
 * ========================================================================== */

const submitOlevelDiagnosticSchema = z.object({
  track: OLEVEL_TRACK_ENUM,
  answers: z.record(z.string(), z.string()),
});

export interface SubmitOlevelDiagnosticResult {
  ok: boolean;
  error?: string;
  evaluation?: OlevelDiagnosticEvaluation;
  seededRecallCount?: number;
}

export async function submitOlevelDiagnosticTriageAction(
  input: z.input<typeof submitOlevelDiagnosticSchema>
): Promise<SubmitOlevelDiagnosticResult> {
  const parsed = submitOlevelDiagnosticSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid diagnostic submission.' };
  }

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return { ok: false, error: 'Please sign in to save your diagnostic plan.' };
  }

  const evaluation = evaluateOlevelDiagnosticTriage(
    parsed.data.answers,
    parsed.data.track
  );
  const nowIso = new Date().toISOString();

  const missedItems = OLEVEL_DIAGNOSTIC_ITEMS.filter(
    (item) => (parsed.data.answers[item.id] ?? '').trim() !== item.correctAnswer
  );

  if (auth.mode === 'dev_preview') {
    const store = getDevPreviewOlevelStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: parsed.data.track,
      triageCompletedAt: nowIso,
      weakestAos: evaluation.weakestAos,
    };
    for (const missed of missedItems) {
      const key = `${missed.recommendedLessonId}::${missed.id}`;
      store.recallItemsByKey[key] = {
        lessonId: missed.recommendedLessonId,
        itemKey: missed.id,
        errorGenomeTag: missed.errorGenomeId,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nowIso,
        lastReviewedAt: null,
        mastered: false,
      };
    }
    revalidatePath('/olevel');
    return {
      ok: true,
      evaluation,
      seededRecallCount: missedItems.length,
    };
  }

  const prefRes = await auth.client.from('olevel_preferences').upsert(
    {
      user_id: auth.userId,
      selected_track: parsed.data.track,
      triage_completed_at: nowIso,
      weakest_aos: evaluation.weakestAos,
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );

  if (prefRes.error && isMissingOlevelTableError(prefRes.error)) {
    const store = getDevPreviewOlevelStore();
    store.preferences = {
      ...store.preferences,
      selectedTrack: parsed.data.track,
      triageCompletedAt: nowIso,
      weakestAos: evaluation.weakestAos,
    };
  } else if (missedItems.length > 0) {
    const recallRows = missedItems.map((item) => ({
      user_id: auth.userId,
      lesson_id: item.recommendedLessonId,
      item_key: item.id,
      error_genome_tag: item.errorGenomeId,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nowIso,
      last_reviewed_at: null,
      mastered: false,
    }));
    await auth.client
      .from('olevel_recall_items')
      .upsert(recallRows, { onConflict: 'user_id,lesson_id,item_key' });
  }

  revalidatePath('/olevel');
  return {
    ok: true,
    evaluation,
    seededRecallCount: missedItems.length,
  };
}

/* ============================================================================
 * 3. Save Lesson Stage Progress (Stages 0–4) + Deterministic Stage 4 / 5 Scoring
 * ========================================================================== */

const paper1SubmissionSchema = z.object({
  mode: z.enum([
    'comprehension_and_attitude',
    'writers_effects_zoom',
    'summary_and_precis_compression',
  ]),
  subAnswers: z.record(z.string(), z.string().max(1500)).optional(),
  selectedQuoteIds: z.array(z.string().max(60)).max(12).optional(),
  overviewText: z.string().max(1000).optional(),
  zoomAnalysisText: z.string().max(4000).optional(),
  precisTitle: z.string().max(160).optional(),
  summaryText: z.string().max(3000).optional(),
  spokenDefenseText: z.string().max(2000).optional(),
});

const paper2SubmissionSchema = z.object({
  activeTab: z.enum(['timed_studio', 'redline_surgery', 'blind_calibration']),
  selectedTitleId: z.string().max(60).optional(),
  plannerNotes: z.record(z.string(), z.string().max(600)).optional(),
  draftText: z.string().max(5000).optional(),
  redlineDraftText: z.string().max(4000).optional(),
  calibrationScriptId: z.string().max(60).optional(),
  guessedReadingOrContentMarks: z.number().int().min(0).max(20).optional(),
  guessedWritingOrStyleMarks: z.number().int().min(0).max(30).optional(),
  selectedRationale: z.string().max(600).optional(),
  spokenPitchText: z.string().max(2000).optional(),
});

const boardOralSubmissionSchema = z.object({
  mode: z.enum([
    'fbise_slo_grammar_and_stanza',
    'urdu_to_english_translation',
    'igcse_0510_listening',
    'oral_endorsement_and_coop_viva',
  ]),
  sloAnswers: z.record(z.string(), z.string().max(260)).optional(),
  referenceContextText: z.string().max(1500).optional(),
  paraphraseAnalysisText: z.string().max(3000).optional(),
  englishTranslationText: z.string().max(3000).optional(),
  listeningAnswers: z.record(z.string(), z.string().max(260)).optional(),
  oralTranscriptTurns: z
    .array(
      z.object({
        text: z.string().max(2400),
        durationSec: z.number().min(0).max(300).optional(),
      })
    )
    .max(10)
    .optional(),
  peerChecklistCompletedIds: z.array(z.string().max(80)).max(10).optional(),
});

const saveOlevelStageSchema = z.object({
  lessonId: z.string().min(3).max(40),
  moduleId: OLEVEL_MODULE_ENUM,
  stageIndex: z.number().int().min(0).max(4),
  examTrack: OLEVEL_TRACK_ENUM.optional(),
  coreMicroCheckPassed: z.boolean().optional(),
  scriptText: z.string().max(4000).optional(),
  spokenDefenseText: z.string().max(2000).optional(),
  paper1Submission: paper1SubmissionSchema.optional(),
  paper2Submission: paper2SubmissionSchema.optional(),
  boardOralSubmission: boardOralSubmissionSchema.optional(),
  recallAnswers: z.record(z.string(), z.string()).optional(),
});

export interface SaveOlevelLessonStageResult {
  ok: boolean;
  error?: string;
  completedStages: number[];
  stagePassed: boolean;
  scorePct?: number;
  estimatedGradeLabel?: string;
  signalAnalysis?: OlevelScriptSignalAnalysis;
  paper1Evaluation?: OlevelPaper1EvaluationResult;
  paper2Evaluation?: OlevelPaper2EvaluationResult;
  boardOralEvaluation?: OlevelBoardOralEvaluationResult;
  anchorHits?: string[];
  missedRecallIds?: string[];
  xpAwarded: number;
  newTotalXp?: number;
}

export async function saveOlevelLessonStageAction(
  input: z.input<typeof saveOlevelStageSchema>
): Promise<SaveOlevelLessonStageResult> {
  const parsed = saveOlevelStageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Invalid stage submission payload.',
      completedStages: [],
      stagePassed: false,
      xpAwarded: 0,
    };
  }

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your lesson progress.',
      completedStages: [],
      stagePassed: false,
      xpAwarded: 0,
    };
  }

  const { lessonId, moduleId, stageIndex } = parsed.data;
  const authored = OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId];
  if (!authored) {
    return {
      ok: false,
      error: 'Lesson content not yet authored.',
      completedStages: [],
      stagePassed: false,
      xpAwarded: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const nextDueIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // Compute stage-specific deterministic grading for Stage 3 (Script Studio) and Stage 4 (Recall)
  let stagePassed = true;
  let scorePct: number | undefined;
  let estimatedGradeLabel: string | undefined;
  let signalAnalysis: OlevelScriptSignalAnalysis | undefined;
  let paper1Evaluation: OlevelPaper1EvaluationResult | undefined;
  let paper2Evaluation: OlevelPaper2EvaluationResult | undefined;
  let boardOralEvaluation: OlevelBoardOralEvaluationResult | undefined;
  let anchorHits: string[] | undefined;
  let missedRecallIds: string[] | undefined;
  const recallRowsToSeed: Array<{
    itemKey: string;
    errorGenomeTag: string;
  }> = [];

  if (stageIndex === 3) {
    if (authored.content.boardOralStudio && parsed.data.boardOralSubmission) {
      const evalResult = evaluateOlevelBoardOralSubmission(
        authored.content.boardOralStudio,
        parsed.data.boardOralSubmission
      );
      boardOralEvaluation = evalResult;
      scorePct = evalResult.overallPct;
      estimatedGradeLabel = evalResult.estimatedGradeLabel;
      stagePassed = evalResult.passed;

      for (const genomeId of evalResult.triggeredGenomeIds) {
        recallRowsToSeed.push({
          itemKey: `board-oral-${parsed.data.boardOralSubmission.mode}-${genomeId.toLowerCase()}`,
          errorGenomeTag: genomeId,
        });
      }
    } else if (authored.content.paper2Studio && parsed.data.paper2Submission) {
      const evalResult = evaluateOlevelPaper2Submission(
        authored.content.paper2Studio,
        parsed.data.paper2Submission
      );
      paper2Evaluation = evalResult;
      scorePct = evalResult.overallPct;
      estimatedGradeLabel = evalResult.estimatedGradeLabel;
      stagePassed = evalResult.passed;

      for (const genomeId of evalResult.triggeredGenomeIds) {
        recallRowsToSeed.push({
          itemKey: `paper2-${parsed.data.paper2Submission.activeTab}-${genomeId.toLowerCase()}`,
          errorGenomeTag: genomeId,
        });
      }
    } else if (authored.content.paper1Studio && parsed.data.paper1Submission) {
      const evalResult = evaluateOlevelPaper1Submission(
        authored.content.paper1Studio,
        parsed.data.paper1Submission
      );
      paper1Evaluation = evalResult;
      scorePct = evalResult.overallPct;
      estimatedGradeLabel = evalResult.estimatedGradeLabel;
      stagePassed = evalResult.passed;

      for (const genomeId of evalResult.triggeredGenomeIds) {
        recallRowsToSeed.push({
          itemKey: `paper1-${genomeId.toLowerCase()}`,
          errorGenomeTag: genomeId,
        });
      }
    } else {
      const studio = authored.content.timedScriptStudio;
      const rawDraft = (parsed.data.scriptText ?? '').trim();
      if (rawDraft.length < 30) {
        return {
          ok: false,
          error: `Write at least ${studio.targetMinWords} words to evaluate your exam script.`,
          completedStages: [],
          stagePassed: false,
          xpAwarded: 0,
        };
      }

      const analysis = analyzeOlevelScriptSignals(
        rawDraft,
        studio.taskKind,
        studio.stimulusText,
        { hardWordCeiling: studio.hardWordCeiling }
      );
      signalAnalysis = analysis;

      const lowerDraft = rawDraft.toLowerCase();
      const hits = studio.requiredContentAnchors.filter((anchor) =>
        lowerDraft.includes(anchor.toLowerCase())
      );
      anchorHits = hits;

      const minWordPenalty =
        analysis.wordCount < studio.targetMinWords ? 14 : 0;
      const anchorScoreBoost = Math.min(10, hits.length * 2);
      const combinedPct = Math.max(
        20,
        Math.min(
          98,
          analysis.estimatedBandPct - minWordPenalty + anchorScoreBoost - 4
        )
      );
      scorePct = combinedPct;
      estimatedGradeLabel =
        combinedPct >= 85
          ? 'A* / A1 Band'
          : combinedPct >= 75
            ? 'Grade A Band'
            : combinedPct >= 65
              ? 'Grade B Band'
              : 'Needs Repair (<75%)';
      stagePassed =
        combinedPct >= 75 &&
        analysis.overWordLimitBy === 0 &&
        !analysis.hasBulletFormatting;

      for (const genomeId of analysis.triggeredGenomeIds) {
        recallRowsToSeed.push({
          itemKey: `studio-${genomeId.toLowerCase()}`,
          errorGenomeTag: genomeId,
        });
      }
    }
  } else if (stageIndex === 4) {
    const recallItems = authored.content.genomeRecall.items;
    const answers = parsed.data.recallAnswers ?? {};
    let correct = 0;
    const missed: string[] = [];
    for (const item of recallItems) {
      if ((answers[item.id] ?? '').trim() === item.correctAnswer) {
        correct += 1;
      } else {
        missed.push(item.id);
        recallRowsToSeed.push({
          itemKey: item.id,
          errorGenomeTag: item.errorGenomeId,
        });
      }
    }
    missedRecallIds = missed;
    scorePct = Math.round((correct / Math.max(1, recallItems.length)) * 100);
    stagePassed = correct === recallItems.length;
  }

  // Persist into dev_preview or Supabase RLS
  const persistMemoryFallback = (): SaveOlevelLessonStageResult => {
    const store = getDevPreviewOlevelStore();
    const existing =
      store.progressByLessonId[lessonId] ??
      buildEmptyOlevelLessonProgress(lessonId, moduleId as OlevelSkillModuleId);
    const nextStages = stagePassed
      ? normalizeOlevelCompletedStages([...existing.completedStages, stageIndex])
      : existing.completedStages;

    const eligibleForXp =
      !existing.milestoneAwarded && stageIndex === 4 && stagePassed && nextStages.length >= 5;
    const xpAwarded = eligibleForXp ? OLEVEL_LESSON_XP_BONUS : 0;
    if (eligibleForXp) store.bonusXpEarned += OLEVEL_LESSON_XP_BONUS;

    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      coreMicroCheckPassed:
        existing.coreMicroCheckPassed || Boolean(parsed.data.coreMicroCheckPassed),
      masteryPassed:
        stageIndex === 3 ? existing.masteryPassed || stagePassed : existing.masteryPassed,
      masteryScorePct:
        stageIndex === 3 && typeof scorePct === 'number'
          ? scorePct
          : existing.masteryScorePct,
      estimatedGradeLabel:
        stageIndex === 3 && estimatedGradeLabel
          ? estimatedGradeLabel
          : existing.estimatedGradeLabel,
      recallPassed:
        stageIndex === 4 ? existing.recallPassed || stagePassed : existing.recallPassed,
      recallScorePct:
        stageIndex === 4 && typeof scorePct === 'number'
          ? scorePct
          : existing.recallScorePct,
      milestoneAwarded: existing.milestoneAwarded || eligibleForXp,
      updatedAt: nowIso,
    };

    for (const seed of recallRowsToSeed) {
      store.recallItemsByKey[`${lessonId}::${seed.itemKey}`] = {
        lessonId,
        itemKey: seed.itemKey,
        errorGenomeTag: seed.errorGenomeTag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nextDueIso,
        lastReviewedAt: nowIso,
        mastered: false,
      };
    }

    revalidatePath('/olevel');
    revalidatePath(`/olevel/lessons/${lessonId}`);
    return {
      ok: true,
      completedStages: nextStages,
      stagePassed,
      scorePct,
      estimatedGradeLabel,
      signalAnalysis,
      paper1Evaluation,
      paper2Evaluation,
      boardOralEvaluation,
      anchorHits,
      missedRecallIds,
      xpAwarded,
    };
  };

  if (auth.mode === 'dev_preview') {
    return persistMemoryFallback();
  }

  const existingRes = await auth.client
    .from('olevel_lesson_progress')
    .select(
      'completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded'
    )
    .eq('user_id', auth.userId)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (existingRes.error && isMissingOlevelTableError(existingRes.error)) {
    return persistMemoryFallback();
  }

  const existingRow = (existingRes.data ?? {}) as {
    completed_stages?: number[];
    core_micro_check_passed?: boolean;
    mastery_passed?: boolean;
    mastery_score_pct?: number | null;
    estimated_grade_label?: string | null;
    recall_passed?: boolean;
    recall_score_pct?: number | null;
    milestone_awarded?: boolean;
  };

  const prevStages = normalizeOlevelCompletedStages(
    existingRow.completed_stages ?? []
  );
  const nextStages = stagePassed
    ? normalizeOlevelCompletedStages([...prevStages, stageIndex])
    : prevStages;

  await auth.client.from('olevel_lesson_progress').upsert(
    {
      user_id: auth.userId,
      lesson_id: lessonId,
      module_id: moduleId,
      exam_track: parsed.data.examTrack ?? 'shared',
      completed_stages: nextStages,
      core_micro_check_passed: Boolean(
        existingRow.core_micro_check_passed || parsed.data.coreMicroCheckPassed
      ),
      mastery_passed:
        stageIndex === 3
          ? Boolean(existingRow.mastery_passed || stagePassed)
          : Boolean(existingRow.mastery_passed),
      mastery_score_pct:
        stageIndex === 3 && typeof scorePct === 'number'
          ? scorePct
          : (existingRow.mastery_score_pct ?? null),
      estimated_grade_label:
        stageIndex === 3 && estimatedGradeLabel
          ? estimatedGradeLabel
          : (existingRow.estimated_grade_label ?? null),
      recall_passed:
        stageIndex === 4
          ? Boolean(existingRow.recall_passed || stagePassed)
          : Boolean(existingRow.recall_passed),
      recall_score_pct:
        stageIndex === 4 && typeof scorePct === 'number'
          ? scorePct
          : (existingRow.recall_score_pct ?? null),
      updated_at: nowIso,
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (recallRowsToSeed.length > 0) {
    await auth.client.from('olevel_recall_items').upsert(
      recallRowsToSeed.map((seed) => ({
        user_id: auth.userId,
        lesson_id: lessonId,
        item_key: seed.itemKey,
        error_genome_tag: seed.errorGenomeTag,
        interval_index: 0,
        interval_days: 1,
        next_due_at: nextDueIso,
        last_reviewed_at: nowIso,
        mastered: false,
      })),
      { onConflict: 'user_id,lesson_id,item_key' }
    );
  }

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (
    !existingRow.milestone_awarded &&
    stageIndex === 4 &&
    stagePassed &&
    nextStages.length >= 5
  ) {
    const rpcRes = await auth.client.rpc('award_olevel_lesson_xp', {
      p_lesson_id: lessonId,
      p_amount: OLEVEL_LESSON_XP_BONUS,
    });
    if (!rpcRes.error && typeof rpcRes.data === 'number') {
      xpAwarded = OLEVEL_LESSON_XP_BONUS;
      newTotalXp = rpcRes.data;
    }
  }

  revalidatePath('/olevel');
  revalidatePath(`/olevel/lessons/${lessonId}`);
  return {
    ok: true,
    completedStages: nextStages,
    stagePassed,
    scorePct,
    estimatedGradeLabel,
    signalAnalysis,
    paper1Evaluation,
    paper2Evaluation,
    boardOralEvaluation,
    anchorHits,
    missedRecallIds,
    xpAwarded,
    newTotalXp,
  };
}
