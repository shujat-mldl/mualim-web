'use server';

import { z } from 'zod';
import {
  findOlevelMockSlot,
  getOlevelSimulationPack,
  OB7_GENRE_DOSSIERS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from './blueprint.ts';
import {
  evaluateOlevelDiagnosticTriage,
  getTrackFilteredOlevelDiagnosticItems,
  OLEVEL_DIAGNOSTIC_ITEMS,
} from './diagnostic-triage.ts';
import {
  evaluateOlevelDossierForgeAttempt,
  evaluateOlevelGenerativeRecallRewrite,
} from './dossier-evaluator.ts';
import {
  analyzeOlevelScriptSignals,
  evaluateOlevelGradeSimulator,
  evaluateOlevelSpokenReasoningRehearsal,
  mapSpeakingEndorsementGrade,
  normalizeOlevelCompletedStages,
} from './mark-scheme-math.ts';
import { evaluateOlevelBoardOralSubmission } from './board-oral-evaluator.ts';
import { evaluateOlevelPaper1Submission } from './paper1-reading-evaluator.ts';
import { evaluateOlevelPaper2Submission } from './paper2-writing-evaluator.ts';
import { gradeOlevelPaper1SubmissionWithGroq } from './reading-groq-grader.ts';
import { gradeOlevelPaper2SubmissionWithGroq } from './writing-groq-grader.ts';
import {
  buildEmptyOlevelLessonProgress,
  getDevPreviewOlevelStore,
  isMissingOlevelColumnError,
  isMissingOlevelTableError,
  resolveOlevelRecallMetadata,
  type OlevelTableClientLike,
} from './queries.ts';
import {
  computeNextOlevelRecallState,
  computeOlevelStaminaTelemetry,
  normalizeOlevelErrorGenomeId,
} from './recall-scheduler.ts';
import { evaluateSpokenRecallRepair } from '../speaking/spoken-recall-repair.ts';
import type {
  OlevelBoardOralEvaluationResult,
  OlevelCognitiveStaminaTelemetry,
  OlevelDiagnosticEvaluation,
  OlevelDossierForgeEvaluation,
  OlevelErrorGenomeId,
  OlevelLessonMasteryPayload,
  OlevelMockAttemptSummary,
  OlevelPaper1EvaluationResult,
  OlevelPaper1StudioSpec,
  OlevelPaper1SubmissionPayload,
  OlevelPaper2EvaluationResult,
  OlevelPaper2StudioSpec,
  OlevelPaper2SubmissionPayload,
  OlevelRecallIntervalDays,
  OlevelScriptSignalAnalysis,
  OlevelSkillModuleId,
  OlevelSpokenRehearsalFeedback,
} from '../../types/olevel.ts';

async function safeRevalidatePath(targetPath: string): Promise<void> {
  try {
    const { revalidatePath } = await import('next/cache');
    revalidatePath(targetPath);
  } catch {
    // Safe no-op when executed inside isolated node:test harness.
  }
}

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function evaluatePaper1HybridWithFallback(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): Promise<OlevelPaper1EvaluationResult> {
  try {
    return await gradeOlevelPaper1SubmissionWithGroq(spec, submission);
  } catch {
    return {
      ...evaluateOlevelPaper1Submission(spec, submission),
      evaluatedBy: 'deterministic_fallback',
    };
  }
}

async function evaluatePaper2HybridWithFallback(
  spec: OlevelPaper2StudioSpec,
  submission: OlevelPaper2SubmissionPayload
): Promise<OlevelPaper2EvaluationResult> {
  try {
    return await gradeOlevelPaper2SubmissionWithGroq(spec, submission);
  } catch {
    return {
      ...evaluateOlevelPaper2Submission(spec, submission),
      evaluatedBy: 'deterministic_fallback',
    };
  }
}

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
  if (!isSupabaseServerConfiguredEnv()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Authentication service is not configured.');
    }
    return { mode: 'dev_preview' as const };
  }

  const { createSupabaseServerClient } = await import('../supabase/server');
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
    await safeRevalidatePath('/olevel');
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

  await safeRevalidatePath('/olevel');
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

  const trackItems = getTrackFilteredOlevelDiagnosticItems(parsed.data.track);
  const trackItemIdSet = new Set(trackItems.map((it) => it.id));
  const submittedIds = Object.keys(parsed.data.answers);
  const activeItems =
    submittedIds.length > 0 &&
    submittedIds.every((id) => trackItemIdSet.has(id))
      ? trackItems
      : OLEVEL_DIAGNOSTIC_ITEMS;

  const evaluation = evaluateOlevelDiagnosticTriage(
    parsed.data.answers,
    parsed.data.track,
    activeItems
  );
  const nowIso = new Date().toISOString();

  const missedItems = activeItems.filter(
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
    await safeRevalidatePath('/olevel');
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

  await safeRevalidatePath('/olevel');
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
  writersEffectsVariant: z
    .enum(['cambridge_1123_5part', 'igcse_0500_holistic'])
    .optional(),
  q2SubAnswers: z.record(z.string(), z.string().max(1500)).optional(),
  q2eSelectedRawPhrase: z.string().max(240).optional(),
  activeExamTrack: OLEVEL_TRACK_ENUM.optional(),
  precisTitle: z.string().max(160).optional(),
  summaryText: z.string().max(3000).optional(),
  spokenDefenseText: z.string().max(2000).optional(),
});

const paper2SubmissionSchema = z.object({
  activeTab: z.enum(['timed_studio', 'redline_surgery', 'blind_calibration']),
  directedFormatVariant: z
    .enum(['primary', 'alternate_email_1123'])
    .optional(),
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
  spokenRehearsalFeedback?: OlevelSpokenRehearsalFeedback;
  calibrationOrRedlinePassed?: boolean;
  requiresTimedStudioForMastery?: boolean;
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
  let spokenRehearsalFeedback: OlevelSpokenRehearsalFeedback | undefined;
  let calibrationOrRedlinePassed: boolean | undefined;
  let requiresTimedStudioForMastery: boolean | undefined;
  let masteryPayloadToSave: OlevelLessonMasteryPayload | undefined;
  let anchorHits: string[] | undefined;
  let missedRecallIds: string[] | undefined;
  const recallRowsToSeed: Array<{
    itemKey: string;
    errorGenomeTag: string;
  }> = [];

  if (stageIndex === 3) {
    const rawSpokenText = (
      parsed.data.spokenDefenseText ??
      parsed.data.paper1Submission?.spokenDefenseText ??
      parsed.data.paper2Submission?.spokenPitchText ??
      ''
    ).trim();

    if (rawSpokenText.length > 0) {
      spokenRehearsalFeedback = evaluateOlevelSpokenReasoningRehearsal({
        transcript: rawSpokenText,
        targetAnchors: authored.content.timedScriptStudio.requiredContentAnchors,
        taskContextLabel: authored.slot.title,
      });
    }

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
      const effectivePaper2Spec: OlevelPaper2StudioSpec =
        parsed.data.paper2Submission.directedFormatVariant ===
          'alternate_email_1123' &&
        authored.content.paper2Studio.alternateDirectedSpec
          ? {
              ...authored.content.paper2Studio,
              directedSpec: authored.content.paper2Studio.alternateDirectedSpec,
            }
          : authored.content.paper2Studio;
      const evalResult = await evaluatePaper2HybridWithFallback(
        effectivePaper2Spec,
        parsed.data.paper2Submission
      );
      paper2Evaluation = evalResult;
      scorePct = evalResult.overallPct;
      estimatedGradeLabel = evalResult.estimatedGradeLabel;

      const isTimedStudioAttempt =
        parsed.data.paper2Submission.activeTab === 'timed_studio';
      if (!isTimedStudioAttempt) {
        calibrationOrRedlinePassed = evalResult.passed;
        requiresTimedStudioForMastery = true;
        stagePassed = false;
      } else {
        stagePassed = evalResult.passed;
      }

      for (const genomeId of evalResult.triggeredGenomeIds) {
        recallRowsToSeed.push({
          itemKey: `paper2-${parsed.data.paper2Submission.activeTab}-${genomeId.toLowerCase()}`,
          errorGenomeTag: genomeId,
        });
      }
    } else if (authored.content.paper1Studio && parsed.data.paper1Submission) {
      const effectivePaper1Submission: OlevelPaper1SubmissionPayload = {
        ...parsed.data.paper1Submission,
        activeExamTrack:
          parsed.data.paper1Submission.activeExamTrack ?? parsed.data.examTrack,
      };
      const evalResult = await evaluatePaper1HybridWithFallback(
        authored.content.paper1Studio,
        effectivePaper1Submission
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

    masteryPayloadToSave = {
      savedAt: nowIso,
      evaluatedBy:
        paper1Evaluation?.evaluatedBy ??
        paper2Evaluation?.evaluatedBy ??
        'deterministic_fallback',
      scriptText: parsed.data.scriptText?.trim() || undefined,
      spokenDefenseText: rawSpokenText || undefined,
      spokenRehearsalFeedback,
      paper1Submission: parsed.data.paper1Submission
        ? (parsed.data.paper1Submission as Record<string, unknown>)
        : undefined,
      paper2Submission: parsed.data.paper2Submission
        ? (parsed.data.paper2Submission as Record<string, unknown>)
        : undefined,
      boardOralSubmission: parsed.data.boardOralSubmission
        ? (parsed.data.boardOralSubmission as Record<string, unknown>)
        : undefined,
      signalAnalysis,
      paper1Evaluation,
      paper2Evaluation,
      boardOralEvaluation,
      anchorHits,
    };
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

  const shouldUpdateMasteryMetrics =
    stageIndex === 3 && !requiresTimedStudioForMastery;

  // Persist into dev_preview or Supabase RLS
  const persistMemoryFallback = async (): Promise<SaveOlevelLessonStageResult> => {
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

    const existingHasTimedPayload =
      (existing.masteryPayload?.paper2Submission as
        | { activeTab?: string }
        | undefined)?.activeTab === 'timed_studio';

    store.progressByLessonId[lessonId] = {
      ...existing,
      completedStages: nextStages,
      coreMicroCheckPassed:
        existing.coreMicroCheckPassed || Boolean(parsed.data.coreMicroCheckPassed),
      masteryPassed: shouldUpdateMasteryMetrics
        ? existing.masteryPassed || stagePassed
        : existing.masteryPassed,
      masteryScorePct:
        shouldUpdateMasteryMetrics && typeof scorePct === 'number'
          ? scorePct
          : existing.masteryScorePct,
      estimatedGradeLabel:
        shouldUpdateMasteryMetrics && estimatedGradeLabel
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
      masteryPayload:
        stageIndex === 3 &&
        masteryPayloadToSave &&
        (!requiresTimedStudioForMastery || !existingHasTimedPayload)
          ? masteryPayloadToSave
          : (existing.masteryPayload ?? null),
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

    await safeRevalidatePath('/olevel');
    await safeRevalidatePath(`/olevel/lessons/${lessonId}`);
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
      spokenRehearsalFeedback,
      calibrationOrRedlinePassed,
      requiresTimedStudioForMastery,
      anchorHits,
      missedRecallIds,
      xpAwarded,
    };
  };

  if (auth.mode === 'dev_preview') {
    return persistMemoryFallback();
  }

  let existingRes = await auth.client
    .from('olevel_lesson_progress')
    .select(
      'completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded, mastery_payload'
    )
    .eq('user_id', auth.userId)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (existingRes.error && isMissingOlevelColumnError(existingRes.error)) {
    existingRes = await auth.client
      .from('olevel_lesson_progress')
      .select(
        'completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded'
      )
      .eq('user_id', auth.userId)
      .eq('lesson_id', lessonId)
      .maybeSingle();
  }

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
    mastery_payload?: OlevelLessonMasteryPayload | Record<string, unknown> | null;
  };

  const prevStages = normalizeOlevelCompletedStages(
    existingRow.completed_stages ?? []
  );
  const nextStages = stagePassed
    ? normalizeOlevelCompletedStages([...prevStages, stageIndex])
    : prevStages;

  const baseUpsertPayload = {
    user_id: auth.userId,
    lesson_id: lessonId,
    module_id: moduleId,
    exam_track: parsed.data.examTrack ?? 'shared',
    completed_stages: nextStages,
    core_micro_check_passed: Boolean(
      existingRow.core_micro_check_passed || parsed.data.coreMicroCheckPassed
    ),
    mastery_passed: shouldUpdateMasteryMetrics
      ? Boolean(existingRow.mastery_passed || stagePassed)
      : Boolean(existingRow.mastery_passed),
    mastery_score_pct:
      shouldUpdateMasteryMetrics && typeof scorePct === 'number'
        ? scorePct
        : (existingRow.mastery_score_pct ?? null),
    estimated_grade_label:
      shouldUpdateMasteryMetrics && estimatedGradeLabel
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
  };

  const existingRowHasTimedPayload =
    ((existingRow.mastery_payload as OlevelLessonMasteryPayload | null | undefined)
      ?.paper2Submission as { activeTab?: string } | undefined)?.activeTab ===
    'timed_studio';

  const nextMasteryPayload =
    stageIndex === 3 &&
    masteryPayloadToSave &&
    (!requiresTimedStudioForMastery || !existingRowHasTimedPayload)
      ? masteryPayloadToSave
      : (existingRow.mastery_payload ?? {});

  const upsertRes = await auth.client.from('olevel_lesson_progress').upsert(
    {
      ...baseUpsertPayload,
      mastery_payload: nextMasteryPayload,
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (upsertRes.error && isMissingOlevelColumnError(upsertRes.error)) {
    await auth.client
      .from('olevel_lesson_progress')
      .upsert(baseUpsertPayload, { onConflict: 'user_id,lesson_id' });
  }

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

  await safeRevalidatePath('/olevel');
  await safeRevalidatePath(`/olevel/lessons/${lessonId}`);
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
    spokenRehearsalFeedback,
    calibrationOrRedlinePassed,
    requiresTimedStudioForMastery,
    anchorHits,
    missedRecallIds,
    xpAwarded,
    newTotalXp,
  };
}

/* ============================================================================
 * 4. Review Spaced Error-Genome Recall Item (1d -> 3d -> 7d -> 14d + Gates)
 * ========================================================================== */

const reviewOlevelRecallSchema = z.object({
  lessonId: z.string().min(2).max(40),
  itemKey: z.string().min(2).max(80),
  errorGenomeTag: z.string().min(2).max(40),
  selectedAnswer: z.string().min(1).max(600),
  currentIntervalIndex: z.number().int().min(0).max(3),
  spokenRepairTranscript: z.string().max(1500).optional(),
  generativeRewriteText: z.string().max(1500).optional(),
  requireGenerativeRewrite: z.boolean().optional(),
});

export interface ReviewOlevelRecallResult {
  ok: boolean;
  error?: string;
  wasCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: OlevelRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
  generativeEvaluation?: OlevelDossierForgeEvaluation;
}

export async function reviewOlevelRecallItemAction(
  input: z.input<typeof reviewOlevelRecallSchema>
): Promise<ReviewOlevelRecallResult> {
  const parsed = reviewOlevelRecallSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Invalid recall review payload.',
      wasCorrect: false,
      correctAnswer: '',
      explanation: '',
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date().toISOString(),
      mastered: false,
    };
  }

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to record your spaced recall review.',
      wasCorrect: false,
      correctAnswer: '',
      explanation: '',
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date().toISOString(),
      mastered: false,
    };
  }

  const {
    lessonId,
    itemKey,
    errorGenomeTag,
    selectedAnswer,
    currentIntervalIndex,
    spokenRepairTranscript,
    generativeRewriteText,
    requireGenerativeRewrite,
  } = parsed.data;
  const meta = resolveOlevelRecallMetadata(lessonId, itemKey, errorGenomeTag);
  const wasCorrect = selectedAnswer.trim() === meta.correctAnswer.trim();

  // Rungs 2–3 (3d / 7d) 45-Second Generative Micro-Rewrite Gate (Wave OB-R5)
  let generativeEvaluation: OlevelDossierForgeEvaluation | undefined;
  const shouldEnforceGenerativeGate =
    wasCorrect &&
    (currentIntervalIndex === 1 || currentIntervalIndex === 2) &&
    (requireGenerativeRewrite === true ||
      (generativeRewriteText !== undefined &&
        generativeRewriteText.trim().length > 0));

  if (shouldEnforceGenerativeGate) {
    const trimmedRewrite = (generativeRewriteText ?? '').trim();
    const rewriteEval = evaluateOlevelGenerativeRecallRewrite(
      meta.canonicalGenomeTag,
      trimmedRewrite
    );
    generativeEvaluation = rewriteEval;
    if (!trimmedRewrite || !rewriteEval.passed) {
      return {
        ok: false,
        error:
          rewriteEval.feedback ||
          'Complete the 45-second generative sentence upgrade before advancing past the 3d/7d recall rung.',
        wasCorrect: false,
        correctAnswer: meta.correctAnswer,
        explanation: meta.explanation,
        nextIntervalIndex: currentIntervalIndex as 1 | 2,
        nextIntervalDays: currentIntervalIndex === 1 ? 3 : 7,
        nextDueAt: new Date().toISOString(),
        mastered: false,
        generativeEvaluation: rewriteEval,
      };
    }
  }

  // Mandatory 14-Day Spoken Repair Graduation Gate (Wave DEPTH-4 parity)
  if (wasCorrect && currentIntervalIndex === 3) {
    const repairText = (spokenRepairTranscript ?? '').trim();
    if (!repairText) {
      return {
        ok: false,
        error:
          'Final 14d Mastery Gate requires completing the 15-second Spoken Repair verification before graduating.',
        wasCorrect: false,
        correctAnswer: meta.correctAnswer,
        explanation: meta.explanation,
        nextIntervalIndex: 3,
        nextIntervalDays: 14,
        nextDueAt: new Date().toISOString(),
        mastered: false,
      };
    }
    const repairEval = evaluateSpokenRecallRepair({
      vertical: 'olevel',
      targetModelAnswer: meta.correctAnswer,
      spokenTranscript: repairText,
    });
    if (!repairEval.passed) {
      return {
        ok: false,
        error: repairEval.coachingNote,
        wasCorrect: false,
        correctAnswer: meta.correctAnswer,
        explanation: meta.explanation,
        nextIntervalIndex: 3,
        nextIntervalDays: 14,
        nextDueAt: new Date().toISOString(),
        mastered: false,
      };
    }
  }

  const nowIso = new Date().toISOString();
  const nextState = computeNextOlevelRecallState({
    currentIntervalIndex,
    wasCorrect,
  });

  const saveInMemory = () => {
    const store = getDevPreviewOlevelStore();
    store.recallItemsByKey[`${lessonId}::${itemKey}`] = {
      lessonId,
      itemKey,
      errorGenomeTag: meta.canonicalGenomeTag,
      intervalIndex: nextState.nextIntervalIndex,
      intervalDays: nextState.nextIntervalDays,
      nextDueAt: nextState.nextDueAt,
      lastReviewedAt: nowIso,
      mastered: nextState.mastered,
    };
  };

  if (auth.mode === 'dev_preview') {
    saveInMemory();
  } else {
    const res = await auth.client.from('olevel_recall_items').upsert(
      {
        user_id: auth.userId,
        lesson_id: lessonId,
        item_key: itemKey,
        error_genome_tag: meta.canonicalGenomeTag,
        interval_index: nextState.nextIntervalIndex,
        interval_days: nextState.nextIntervalDays,
        next_due_at: nextState.nextDueAt,
        last_reviewed_at: nowIso,
        mastered: nextState.mastered,
      },
      { onConflict: 'user_id,lesson_id,item_key' }
    );
    if (res.error && isMissingOlevelTableError(res.error)) {
      saveInMemory();
    }
  }

  await safeRevalidatePath('/olevel');
  await safeRevalidatePath('/olevel/simulations/ob8-m1');
  return {
    ok: true,
    wasCorrect,
    correctAnswer: meta.correctAnswer,
    explanation: meta.explanation,
    nextIntervalIndex: nextState.nextIntervalIndex,
    nextIntervalDays: nextState.nextIntervalDays,
    nextDueAt: nextState.nextDueAt,
    mastered: nextState.mastered,
    ...(generativeEvaluation ? { generativeEvaluation } : {}),
  };
}

/* ============================================================================
 * 4B. Zero-Migration OB7 Dossier Active Sentence Forge Persistence
 * ========================================================================== */

const submitOlevelDossierForgeSchema = z.object({
  dossierId: z.string().regex(/^ob7-d(?:[1-9]|1[0-2])$/),
  forgeDraft: z.string().min(3).max(1200),
});

export interface SubmitOlevelDossierForgeResult {
  ok: boolean;
  error?: string;
  evaluation?: OlevelDossierForgeEvaluation;
  forgeMastered: boolean;
  queuedToRecallVault: boolean;
}

export async function submitOlevelDossierForgeAction(
  input: z.input<typeof submitOlevelDossierForgeSchema>
): Promise<SubmitOlevelDossierForgeResult> {
  const parsed = submitOlevelDossierForgeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Enter a valid rewrite draft for this OB7 Dossier Forge.',
      forgeMastered: false,
      queuedToRecallVault: false,
    };
  }

  const dossier = OB7_GENRE_DOSSIERS.find((d) => d.id === parsed.data.dossierId);
  if (!dossier || !dossier.activeForge) {
    return {
      ok: false,
      error: 'Dossier Active Sentence Forge not found.',
      forgeMastered: false,
      queuedToRecallVault: false,
    };
  }

  const evaluation = evaluateOlevelDossierForgeAttempt(
    dossier.activeForge,
    parsed.data.forgeDraft
  );
  const primaryGenomeId: OlevelErrorGenomeId =
    dossier.fullPairs?.[0]?.errorGenomeId ?? 'EG-OB-01';

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your Dossier Forge progress.',
      evaluation,
      forgeMastered: false,
      queuedToRecallVault: false,
    };
  }

  const nowIso = new Date().toISOString();
  const plus14DaysIso = new Date(
    Date.now() + 14 * 24 * 60 * 60 * 1000
  ).toISOString();
  const storageKey = `${dossier.id}::dossier-forge`;

  const persistMemory = (): SubmitOlevelDossierForgeResult => {
    const store = getDevPreviewOlevelStore();
    const existing = store.recallItemsByKey[storageKey];
    if (evaluation.passed) {
      store.recallItemsByKey[storageKey] = {
        lessonId: dossier.id,
        itemKey: 'dossier-forge',
        errorGenomeTag: primaryGenomeId,
        intervalIndex: 3,
        intervalDays: 14,
        nextDueAt: plus14DaysIso,
        lastReviewedAt: nowIso,
        mastered: true,
      };
      return {
        ok: true,
        evaluation,
        forgeMastered: true,
        queuedToRecallVault: false,
      };
    }

    if (existing?.mastered) {
      return {
        ok: true,
        evaluation,
        forgeMastered: true,
        queuedToRecallVault: false,
      };
    }

    store.recallItemsByKey[storageKey] = {
      lessonId: dossier.id,
      itemKey: 'dossier-forge',
      errorGenomeTag: primaryGenomeId,
      intervalIndex: 0,
      intervalDays: 1,
      nextDueAt: nowIso,
      lastReviewedAt: nowIso,
      mastered: false,
    };
    return {
      ok: true,
      evaluation,
      forgeMastered: false,
      queuedToRecallVault: true,
    };
  };

  if (auth.mode === 'dev_preview') {
    const result = persistMemory();
    await safeRevalidatePath('/olevel');
    await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
    await safeRevalidatePath('/olevel/simulations/ob8-m1');
    return result;
  }

  if (evaluation.passed) {
    const upsertRes = await auth.client.from('olevel_recall_items').upsert(
      {
        user_id: auth.userId,
        lesson_id: dossier.id,
        item_key: 'dossier-forge',
        error_genome_tag: primaryGenomeId,
        interval_index: 3,
        interval_days: 14,
        next_due_at: plus14DaysIso,
        last_reviewed_at: nowIso,
        mastered: true,
      },
      { onConflict: 'user_id,lesson_id,item_key' }
    );
    if (upsertRes.error && isMissingOlevelTableError(upsertRes.error)) {
      const result = persistMemory();
      await safeRevalidatePath('/olevel');
      await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
      return result;
    }
    await safeRevalidatePath('/olevel');
    await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
    await safeRevalidatePath('/olevel/simulations/ob8-m1');
    return {
      ok: true,
      evaluation,
      forgeMastered: true,
      queuedToRecallVault: false,
    };
  }

  // Failed attempt: preserve existing mastered flag if already earned; otherwise seed 1d recall item
  const existingRowsRes = await auth.client
    .from('olevel_recall_items')
    .select('lesson_id, item_key, mastered')
    .eq('user_id', auth.userId);

  if (existingRowsRes.error && isMissingOlevelTableError(existingRowsRes.error)) {
    const result = persistMemory();
    await safeRevalidatePath('/olevel');
    await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
    return result;
  }

  const alreadyMastered =
    Array.isArray(existingRowsRes.data) &&
    (
      existingRowsRes.data as Array<{
        lesson_id?: unknown;
        item_key?: unknown;
        mastered?: unknown;
      }>
    ).some(
      (r) =>
        r.lesson_id === dossier.id &&
        r.item_key === 'dossier-forge' &&
        Boolean(r.mastered)
    );

  if (alreadyMastered) {
    return {
      ok: true,
      evaluation,
      forgeMastered: true,
      queuedToRecallVault: false,
    };
  }

  const seedRes = await auth.client.from('olevel_recall_items').upsert(
    {
      user_id: auth.userId,
      lesson_id: dossier.id,
      item_key: 'dossier-forge',
      error_genome_tag: primaryGenomeId,
      interval_index: 0,
      interval_days: 1,
      next_due_at: nowIso,
      last_reviewed_at: nowIso,
      mastered: false,
    },
    { onConflict: 'user_id,lesson_id,item_key' }
  );

  if (seedRes.error && isMissingOlevelTableError(seedRes.error)) {
    const result = persistMemory();
    await safeRevalidatePath('/olevel');
    await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
    return result;
  }

  await safeRevalidatePath('/olevel');
  await safeRevalidatePath(`/olevel/dossiers/${dossier.id}`);
  await safeRevalidatePath('/olevel/simulations/ob8-m1');
  return {
    ok: true,
    evaluation,
    forgeMastered: false,
    queuedToRecallVault: true,
  };
}

/* ============================================================================
 * 5. Submit Timed OB8 Arena Exam Mock (Form A / Form B + Stamina Telemetry)
 * ========================================================================== */

const submitOlevelArenaMockSchema = z.object({
  slotId: z.enum(['ob8-m2', 'ob8-m3', 'ob8-m4', 'ob8-m5', 'ob8-m6']),
  formId: z.enum(['form_a', 'form_b']),
  examTrack: OLEVEL_TRACK_ENUM,
  targetGrade: OLEVEL_GRADE_ENUM,
  durationSec: z.number().int().min(0).max(14400),
  // OB8-M2 (Paper 1)
  p1SubAnswers: z.record(z.string(), z.string().max(1500)).optional(),
  p1SelectedQuoteIds: z.array(z.string().max(60)).max(10).optional(),
  p1OverviewText: z.string().max(1000).optional(),
  p1ZoomText: z.string().max(3500).optional(),
  p1WritersEffectsVariant: z
    .enum(['cambridge_1123_5part', 'igcse_0500_holistic'])
    .optional(),
  p1Q2SubAnswers: z.record(z.string(), z.string().max(1200)).optional(),
  p1Q2eSelectedRawPhrase: z.string().max(240).optional(),
  p1SummaryText: z.string().max(3000).optional(),
  // OB8-M3 (Paper 2)
  p2DirectedText: z.string().max(4500).optional(),
  p2SelectedTitleId: z.string().max(60).optional(),
  p2CompositionText: z.string().max(5000).optional(),
  // Strict exam sitting telemetry
  autoSubmittedOnExpiry: z.boolean().optional(),
  strictExamMode: z.boolean().optional(),
  // OB8-M4 (IGCSE 0510)
  eslSummaryText: z.string().max(2500).optional(),
  eslEmailText: z.string().max(3000).optional(),
  eslListeningAnswers: z.record(z.string(), z.string().max(200)).optional(),
  // OB8-M5 (FBISE 100m)
  fbiseSloAnswers: z.record(z.string(), z.string().max(260)).optional(),
  fbiseStanzaRefText: z.string().max(1500).optional(),
  fbiseStanzaParaText: z.string().max(2500).optional(),
  fbisePrecisTitle: z.string().max(160).optional(),
  fbisePrecisText: z.string().max(2000).optional(),
  fbiseReportText: z.string().max(3500).optional(),
  fbiseTranslationText: z.string().max(2500).optional(),
  // OB8-M6 (Oral Viva)
  oralTranscriptTurns: z
    .array(
      z.object({
        text: z.string().max(2400),
        durationSec: z.number().min(0).max(300).optional(),
      })
    )
    .max(10)
    .optional(),
  peerChecklistCompletedIds: z.array(z.string().max(40)).max(10).optional(),
});

export interface OlevelArenaSectionScorecard {
  sectionLabel: string;
  half: 'early' | 'late';
  marksAwarded: number;
  maxMarks: number;
  pct: number;
  feedbackSummary: string;
}

export interface SubmitOlevelArenaMockResult {
  ok: boolean;
  error?: string;
  attempt?: OlevelMockAttemptSummary;
  sections?: OlevelArenaSectionScorecard[];
  staminaTelemetry?: OlevelCognitiveStaminaTelemetry;
  queuedGenomeTags?: OlevelErrorGenomeId[];
  roiAdvice?: string;
  autoSubmittedOnExpiry?: boolean;
  strictExamMode?: boolean;
}

export async function submitOlevelArenaMockAction(
  input: z.input<typeof submitOlevelArenaMockSchema>
): Promise<SubmitOlevelArenaMockResult> {
  const parsed = submitOlevelArenaMockSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid mock exam submission payload.' };
  }

  const auth = await getAuthenticatedOlevelClient();
  if (auth.mode === 'unauthenticated') {
    return { ok: false, error: 'Please sign in to grade and save your mock sitting.' };
  }

  const { slotId, formId, examTrack, targetGrade, durationSec } = parsed.data;
  const slot = findOlevelMockSlot(slotId);
  const pack = getOlevelSimulationPack(slotId, formId);
  if (!slot || !pack) {
    return { ok: false, error: 'Mock simulation form not found.' };
  }

  const sections: OlevelArenaSectionScorecard[] = [];
  const earlyPcts: number[] = [];
  const latePcts: number[] = [];
  const triggeredGenomes = new Set<OlevelErrorGenomeId>();

  const recordSection = (
    label: string,
    half: 'early' | 'late',
    marks: number,
    max: number,
    pct: number,
    genomes: readonly OlevelErrorGenomeId[],
    blockers: readonly string[]
  ) => {
    sections.push({
      sectionLabel: label,
      half,
      marksAwarded: marks,
      maxMarks: max,
      pct,
      feedbackSummary:
        blockers.length > 0
          ? blockers[0]!
          : pct >= 75
            ? 'Band 5 / Grade A+ execution across rubric checks.'
            : 'Review missed mark-scheme anchors and Error-Genome tags below.',
    });
    if (half === 'early') earlyPcts.push(pct);
    else latePcts.push(pct);
    for (const g of genomes) triggeredGenomes.add(normalizeOlevelErrorGenomeId(g));
  };

  let achievedMarks = 0;
  let maxMarks = pack.maxMarks;
  let predictedGrade = 'C';
  let passedTarget = false;
  let roiAdvice = '';

  if (slotId === 'ob8-m2') {
    const [compEval, fxEval, sumEval] = await Promise.all([
      evaluatePaper1HybridWithFallback(pack.paper1ComprehensionSpec!, {
        mode: 'comprehension_and_attitude',
        subAnswers: parsed.data.p1SubAnswers ?? {},
        activeExamTrack: examTrack,
      }),
      evaluatePaper1HybridWithFallback(pack.paper1WritersEffectsSpec!, {
        mode: 'writers_effects_zoom',
        writersEffectsVariant: parsed.data.p1WritersEffectsVariant,
        q2SubAnswers: parsed.data.p1Q2SubAnswers,
        q2eSelectedRawPhrase: parsed.data.p1Q2eSelectedRawPhrase,
        selectedQuoteIds: parsed.data.p1SelectedQuoteIds ?? [],
        overviewText: parsed.data.p1OverviewText ?? '',
        zoomAnalysisText: parsed.data.p1ZoomText ?? '',
        activeExamTrack: examTrack,
      }),
      evaluatePaper1HybridWithFallback(pack.paper1SummarySpec!, {
        mode: 'summary_and_precis_compression',
        summaryText: parsed.data.p1SummaryText ?? '',
        activeExamTrack: examTrack,
      }),
    ]);

    const compMarks =
      compEval.maxMarks === 21
        ? compEval.marksAwarded
        : Math.round((compEval.overallPct / 100) * 21);
    const fxMarks =
      fxEval.maxMarks === 9
        ? fxEval.marksAwarded
        : Math.round((fxEval.overallPct / 100) * 9);
    const sumMarks =
      sumEval.maxMarks === 20
        ? sumEval.marksAwarded
        : Math.round((sumEval.overallPct / 100) * 20);
    recordSection(
      'Section A · Q1(a–h) & Q3(b) Comprehension / Perspective',
      'early',
      compMarks,
      21,
      compEval.overallPct,
      compEval.triggeredGenomeIds,
      compEval.criticalBlockers.length > 0
        ? compEval.criticalBlockers
        : compEval.examinerCoachingNote
          ? [compEval.examinerCoachingNote]
          : []
    );
    recordSection(
      'Section A · Q2(a–e) Writer’s Language Effects',
      'early',
      fxMarks,
      9,
      fxEval.overallPct,
      fxEval.triggeredGenomeIds,
      fxEval.criticalBlockers.length > 0
        ? fxEval.criticalBlockers
        : fxEval.examinerCoachingNote
          ? [fxEval.examinerCoachingNote]
          : []
    );
    recordSection(
      'Section B · Q3(a) <=150w Continuous Summary',
      'late',
      sumMarks,
      20,
      sumEval.overallPct,
      sumEval.triggeredGenomeIds,
      sumEval.criticalBlockers.length > 0
        ? sumEval.criticalBlockers
        : sumEval.examinerCoachingNote
          ? [sumEval.examinerCoachingNote]
          : []
    );

    achievedMarks = compMarks + fxMarks + sumMarks;
    maxMarks = 50;
    const sim = evaluateOlevelGradeSimulator({
      track: 'cambridge_1123',
      targetGrade,
      componentRawScores: { p1_reading: achievedMarks, p2_writing: achievedMarks },
    });
    predictedGrade = sim.predictedGrade;
    passedTarget = sim.meetsTarget;
    roiAdvice = sim.roiAdvice;
  } else if (slotId === 'ob8-m3') {
    const [dirEval, compEval] = await Promise.all([
      evaluatePaper2HybridWithFallback(pack.paper2DirectedSpec!, {
        activeTab: 'timed_studio',
        draftText: parsed.data.p2DirectedText ?? '',
      }),
      evaluatePaper2HybridWithFallback(pack.paper2CompositionSpec!, {
        activeTab: 'timed_studio',
        selectedTitleId: parsed.data.p2SelectedTitleId,
        draftText: parsed.data.p2CompositionText ?? '',
      }),
    ]);
    recordSection(
      'Section A · Directed Writing (Opposing Texts)',
      'early',
      dirEval.marksAwarded,
      dirEval.maxMarks,
      dirEval.overallPct,
      dirEval.triggeredGenomeIds,
      dirEval.criticalBlockers.length > 0
        ? dirEval.criticalBlockers
        : dirEval.examinerCoachingNote
          ? [dirEval.examinerCoachingNote]
          : []
    );
    recordSection(
      'Section B · Descriptive / Narrative Composition',
      'late',
      compEval.marksAwarded,
      compEval.maxMarks,
      compEval.overallPct,
      compEval.triggeredGenomeIds,
      compEval.criticalBlockers.length > 0
        ? compEval.criticalBlockers
        : compEval.examinerCoachingNote
          ? [compEval.examinerCoachingNote]
          : []
    );

    achievedMarks = dirEval.marksAwarded + compEval.marksAwarded;
    maxMarks = 50;
    const sim = evaluateOlevelGradeSimulator({
      track: 'cambridge_1123',
      targetGrade,
      componentRawScores: { p1_reading: achievedMarks, p2_writing: achievedMarks },
    });
    predictedGrade = sim.predictedGrade;
    passedTarget = sim.meetsTarget;
    roiAdvice = sim.roiAdvice;
  } else if (slotId === 'ob8-m4') {
    const [sumEval, emailEval] = await Promise.all([
      evaluatePaper1HybridWithFallback(pack.eslSummarySpec!, {
        mode: 'summary_and_precis_compression',
        summaryText: parsed.data.eslSummaryText ?? '',
      }),
      evaluatePaper2HybridWithFallback(pack.eslEmailSpec!, {
        activeTab: 'timed_studio',
        draftText: parsed.data.eslEmailText ?? '',
      }),
    ]);
    const listenEval = evaluateOlevelBoardOralSubmission(
      pack.eslListeningSpec!,
      {
        mode: 'igcse_0510_listening',
        listeningAnswers: parsed.data.eslListeningAnswers ?? {},
      }
    );

    const p1CombinedPct = Math.round((sumEval.overallPct + emailEval.overallPct) / 2);
    const p1Raw60 = Math.round((p1CombinedPct / 100) * 60);
    const p2Raw40 = Math.round((listenEval.overallPct / 100) * 40);

    recordSection(
      'Part 1A · IGCSE 0510 Focused Summary (<=120w)',
      'early',
      sumEval.marksAwarded,
      sumEval.maxMarks,
      sumEval.overallPct,
      sumEval.triggeredGenomeIds,
      sumEval.criticalBlockers
    );
    recordSection(
      'Part 1B · IGCSE 0510 Semi-Formal Email',
      'early',
      emailEval.marksAwarded,
      emailEval.maxMarks,
      emailEval.overallPct,
      emailEval.triggeredGenomeIds,
      emailEval.criticalBlockers
    );
    recordSection(
      'Part 2 · IGCSE 0510 Listening (1.125x Weight)',
      'late',
      listenEval.marksAwarded,
      listenEval.maxMarks,
      listenEval.overallPct,
      listenEval.triggeredGenomeIds,
      listenEval.criticalBlockers
    );

    const sim = evaluateOlevelGradeSimulator({
      track: 'igcse_0510',
      targetGrade,
      componentRawScores: {
        p1_rw_0510: p1Raw60,
        p2_listening_0510: p2Raw40,
      },
    });
    achievedMarks = sim.achievedWeightedMarks;
    maxMarks = sim.maxWeightedMarks;
    predictedGrade = sim.predictedGrade;
    passedTarget = sim.meetsTarget;
    roiAdvice = sim.roiAdvice;
  } else if (slotId === 'ob8-m5') {
    const sloEval = evaluateOlevelBoardOralSubmission(pack.fbiseSloGrammarSpec!, {
      mode: 'fbise_slo_grammar_and_stanza',
      sloAnswers: parsed.data.fbiseSloAnswers ?? {},
    });
    const stanzaEval = evaluateOlevelBoardOralSubmission(pack.fbiseStanzaSpec!, {
      mode: 'fbise_slo_grammar_and_stanza',
      referenceContextText: parsed.data.fbiseStanzaRefText ?? '',
      paraphraseAnalysisText: parsed.data.fbiseStanzaParaText ?? '',
    });
    const [precisEval, reportEval] = await Promise.all([
      evaluatePaper1HybridWithFallback(pack.fbisePrecisSpec!, {
        mode: 'summary_and_precis_compression',
        precisTitle: parsed.data.fbisePrecisTitle ?? '',
        summaryText: parsed.data.fbisePrecisText ?? '',
      }),
      evaluatePaper2HybridWithFallback(pack.fbiseReportSpec!, {
        activeTab: 'timed_studio',
        draftText: parsed.data.fbiseReportText ?? '',
      }),
    ]);
    const transEval = evaluateOlevelBoardOralSubmission(
      pack.fbiseTranslationSpec!,
      {
        mode: 'urdu_to_english_translation',
        englishTranslationText: parsed.data.fbiseTranslationText ?? '',
      }
    );

    const secAMarks = Math.round((sloEval.overallPct / 100) * 20);
    const secBMarks = Math.round(
      (((stanzaEval.overallPct + precisEval.overallPct) / 2) / 100) * 40
    );
    const secCMarks = Math.round(
      (((reportEval.overallPct + transEval.overallPct) / 2) / 100) * 40
    );

    recordSection(
      'Section A · Unseen SLO Objective Grammar',
      'early',
      secAMarks,
      20,
      sloEval.overallPct,
      sloEval.triggeredGenomeIds,
      sloEval.criticalBlockers
    );
    recordSection(
      'Section B · Stanza Paraphrase & 1/3 Précis + Title',
      'early',
      secBMarks,
      40,
      Math.round((stanzaEval.overallPct + precisEval.overallPct) / 2),
      [...stanzaEval.triggeredGenomeIds, ...precisEval.triggeredGenomeIds],
      [...stanzaEval.criticalBlockers, ...precisEval.criticalBlockers]
    );
    recordSection(
      'Section C · Formal Report & Urdu-to-English Translation',
      'late',
      secCMarks,
      40,
      Math.round((reportEval.overallPct + transEval.overallPct) / 2),
      [...reportEval.triggeredGenomeIds, ...transEval.triggeredGenomeIds],
      [...reportEval.criticalBlockers, ...transEval.criticalBlockers]
    );

    const sim = evaluateOlevelGradeSimulator({
      track: 'pak_fbise_bise',
      targetGrade,
      componentRawScores: {
        sec_a_objective: secAMarks,
        sec_b_slo_precis: secBMarks,
        sec_c_composition: secCMarks,
      },
    });
    achievedMarks = sim.achievedWeightedMarks;
    maxMarks = sim.maxWeightedMarks;
    predictedGrade = sim.predictedGrade;
    passedTarget = sim.meetsTarget;
    roiAdvice = sim.roiAdvice;
  } else {
    // OB8-M6: IGCSE Oral Endorsement Viva (/40 -> Grade 1 High..5)
    const turns = parsed.data.oralTranscriptTurns ?? [];
    const oralEval = evaluateOlevelBoardOralSubmission(pack.oralVivaSpec!, {
      mode: 'oral_endorsement_and_coop_viva',
      oralTranscriptTurns: turns,
      peerChecklistCompletedIds: parsed.data.peerChecklistCompletedIds ?? [],
    });
    const earlyTurn = turns.slice(0, 1);
    const lateTurns = turns.length > 1 ? turns.slice(1) : turns;
    const earlyPct = earlyTurn.length > 0
      ? Math.min(100, Math.round((oralEval.oralBreakdown?.structureDevelopmentMarks ?? 5) * 10))
      : 0;
    const latePct = lateTurns.length > 0
      ? Math.min(
          100,
          Math.round(
            (((oralEval.oralBreakdown?.interactiveResponsivenessMarks ?? 5) +
              (oralEval.oralBreakdown?.prosodyFlowMarks ?? 5)) /
              20) *
              100
          )
        )
      : 0;

    recordSection(
      'Early Half · 2-Minute Opening Stance & Lexis',
      'early',
      (oralEval.oralBreakdown?.structureDevelopmentMarks ?? 0) +
        (oralEval.oralBreakdown?.vocabRegisterMarks ?? 0),
      20,
      earlyPct,
      oralEval.triggeredGenomeIds,
      oralEval.criticalBlockers
    );
    recordSection(
      'Late Half · Live Socratic Probing & Prosody',
      'late',
      (oralEval.oralBreakdown?.interactiveResponsivenessMarks ?? 0) +
        (oralEval.oralBreakdown?.prosodyFlowMarks ?? 0),
      20,
      latePct,
      oralEval.triggeredGenomeIds,
      oralEval.criticalBlockers
    );

    achievedMarks = oralEval.marksAwarded;
    maxMarks = 40;
    predictedGrade = mapSpeakingEndorsementGrade(achievedMarks);
    passedTarget = achievedMarks >= 34;
    roiAdvice = passedTarget
      ? 'Achieved Cambridge Grade 1 (High) oral endorsement standard across Claim -> Example -> Concession.'
      : 'Expand probing replies to 35–65 natural words and explicitly concede a stakeholder limitation to cross 34/40 (Grade 1 High).';
  }

  const staminaTelemetry = computeOlevelStaminaTelemetry(earlyPcts, latePcts);
  const queuedGenomeTags = Array.from(triggeredGenomes);
  const nowIso = new Date().toISOString();
  const autoSubmittedOnExpiry = Boolean(parsed.data.autoSubmittedOnExpiry);
  const strictExamMode = parsed.data.strictExamMode ?? true;

  const attemptSummary: OlevelMockAttemptSummary = {
    id: `mock-${slotId}-${Date.now()}`,
    slotId,
    mode: slot.mode,
    formId,
    examTrack,
    targetGrade,
    achievedMarks,
    maxMarks,
    predictedGrade,
    passedTarget,
    queuedGenomeTags,
    durationSec,
    createdAt: nowIso,
    staminaTelemetry,
    autoSubmittedOnExpiry,
    strictExamMode,
  };

  const persistMemory = () => {
    const store = getDevPreviewOlevelStore();
    store.mockAttempts = [attemptSummary, ...store.mockAttempts].slice(0, 24);
    for (const tag of queuedGenomeTags) {
      const itemKey = `baseline-${tag.toLowerCase()}`;
      const meta = resolveOlevelRecallMetadata('ob1-l1', itemKey, tag);
      store.recallItemsByKey[`ob1-l1::${itemKey}`] = {
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: meta.canonicalGenomeTag,
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: nowIso,
        lastReviewedAt: null,
        mastered: false,
      };
    }
  };

  if (auth.mode === 'dev_preview') {
    persistMemory();
  } else {
    const insertRes = await auth.client.from('olevel_mock_attempts').insert({
      user_id: auth.userId,
      slot_id: slotId,
      mode: slot.mode,
      exam_track: examTrack,
      target_grade: targetGrade,
      ao_scores_json: {
        formId,
        sections,
        staminaTelemetry,
        autoSubmittedOnExpiry,
        strictExamMode,
      },
      achieved_marks: achievedMarks,
      max_marks: maxMarks,
      predicted_grade: predictedGrade,
      passed_target: passedTarget,
      queued_genome_tags: queuedGenomeTags,
      duration_sec: durationSec,
    });

    if (insertRes.error && isMissingOlevelTableError(insertRes.error)) {
      persistMemory();
    } else if (queuedGenomeTags.length > 0) {
      const rows = queuedGenomeTags.map((tag) => ({
        user_id: auth.userId,
        lesson_id: 'ob1-l1',
        item_key: `baseline-${tag.toLowerCase()}`,
        error_genome_tag: tag,
        interval_index: 0,
        interval_days: 1,
        next_due_at: nowIso,
        last_reviewed_at: null,
        mastered: false,
      }));
      await auth.client
        .from('olevel_recall_items')
        .upsert(rows, { onConflict: 'user_id,lesson_id,item_key' });
    }
  }

  await safeRevalidatePath('/olevel');
  await safeRevalidatePath(`/olevel/simulations/${slotId}`);
  await safeRevalidatePath('/olevel/simulations/ob8-m1');
  return {
    ok: true,
    attempt: attemptSummary,
    sections,
    staminaTelemetry,
    queuedGenomeTags,
    roiAdvice,
    autoSubmittedOnExpiry,
    strictExamMode,
  };
}
