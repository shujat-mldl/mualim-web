import {
  findOlevelLessonSlot,
  findOlevelMockSlot,
  getOlevelHubCatalogData,
  getOlevelSimulationForms,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
  resolveNextOlevelLessonIdForTrack,
} from './blueprint.ts';
import { OLEVEL_RECALL_BASELINE_DRILLS } from './corpus-dossiers-arena.ts';
import { OLEVEL_DIAGNOSTIC_ITEMS } from './diagnostic-triage.ts';
import {
  normalizeOlevelCompletedStages,
  OLEVEL_TRACK_PROFILES,
} from './mark-scheme-math.ts';
import {
  normalizeOlevelErrorGenomeId,
  permuteOlevelRecallOptions,
  summarizeOlevelRecallVaultMetrics,
} from './recall-scheduler.ts';
import type {
  OlevelAssessmentObjective,
  OlevelCognitiveStaminaTelemetry,
  OlevelErrorGenomeId,
  OlevelExamSeriesId,
  OlevelExamTrackId,
  OlevelHubViewModel,
  OlevelLessonMasteryPayload,
  OlevelLessonProgressRecord,
  OlevelLessonViewModel,
  OlevelMockAttemptSummary,
  OlevelMockFormId,
  OlevelMockMode,
  OlevelRecallIntervalDays,
  OlevelRecallQueueItem,
  OlevelSimulationBundle,
  OlevelSkillModuleId,
  OlevelStudentPreferences,
  OlevelTargetGradeId,
} from '../../types/olevel.ts';

/**
 * Server-only RLS-scoped queries for /olevel and /olevel/lessons/[lessonId].
 * Strictly uses createSupabaseServerClient() with zero admin privilege usage
 * and graceful fallback if Migration 0015 has not yet been applied.
 */

export interface DevPreviewOlevelRecallRecord {
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: 1 | 3 | 7 | 14;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
}

interface DevPreviewOlevelMemoryStore {
  preferences: OlevelStudentPreferences;
  progressByLessonId: Record<string, OlevelLessonProgressRecord>;
  recallItemsByKey: Record<string, DevPreviewOlevelRecallRecord>;
  mockAttempts: OlevelMockAttemptSummary[];
  bonusXpEarned: number;
}

const DEV_PREVIEW_OLEVEL_GLOBAL_KEY = '__mualim_dev_olevel_store_v1__';

const ALLOWED_TRACKS = new Set<OlevelExamTrackId>([
  'cambridge_1123',
  'igcse_0500',
  'igcse_0510',
  'pak_fbise_bise',
]);

const ALLOWED_TARGET_GRADES = new Set<OlevelTargetGradeId>([
  'A_star',
  'A',
  'B',
  'A1_board_90',
]);

const ALLOWED_SERIES = new Set<OlevelExamSeriesId>([
  'may_june',
  'oct_nov',
  'annual_board',
]);

export interface OlevelQueryResultLike<T = unknown> {
  data: T | null;
  error: { code?: string; message?: string } | null;
}

export interface OlevelTableClientLike {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (col: string, val: unknown) => {
        eq: (
          col2: string,
          val2: unknown
        ) => {
          maybeSingle: () => Promise<OlevelQueryResultLike>;
        };
        order: (
          orderCol: string,
          opts?: { ascending?: boolean }
        ) => {
          limit: (n: number) => PromiseLike<OlevelQueryResultLike>;
        } & PromiseLike<OlevelQueryResultLike>;
        maybeSingle: () => Promise<OlevelQueryResultLike>;
      } & PromiseLike<OlevelQueryResultLike>;
    };
    insert: (values: unknown) => Promise<OlevelQueryResultLike>;
    upsert: (
      values: unknown,
      opts?: { onConflict?: string }
    ) => Promise<OlevelQueryResultLike>;
  };
  rpc: (
    fn: string,
    args?: Record<string, unknown>
  ) => Promise<OlevelQueryResultLike>;
}

export function buildDefaultOlevelPreferences(): OlevelStudentPreferences {
  return {
    selectedTrack: 'cambridge_1123',
    targetGrade: 'A_star',
    examSeries: 'may_june',
    triageCompletedAt: null,
    weakestAos: [],
  };
}

export function buildEmptyOlevelLessonProgress(
  lessonId: string,
  moduleId: OlevelSkillModuleId
): OlevelLessonProgressRecord {
  return {
    lessonId,
    moduleId,
    examTrack: 'shared',
    completedStages: [],
    coreMicroCheckPassed: false,
    masteryPassed: false,
    masteryScorePct: null,
    estimatedGradeLabel: null,
    recallPassed: false,
    recallScorePct: null,
    milestoneAwarded: false,
    updatedAt: null,
    masteryPayload: null,
  };
}

export function getDevPreviewOlevelStore(): DevPreviewOlevelMemoryStore {
  const g = globalThis as unknown as Record<
    string,
    DevPreviewOlevelMemoryStore | undefined
  >;
  if (!g[DEV_PREVIEW_OLEVEL_GLOBAL_KEY]) {
    g[DEV_PREVIEW_OLEVEL_GLOBAL_KEY] = {
      preferences: buildDefaultOlevelPreferences(),
      progressByLessonId: {},
      recallItemsByKey: {},
      mockAttempts: [],
      bonusXpEarned: 0,
    };
  }
  if (!Array.isArray(g[DEV_PREVIEW_OLEVEL_GLOBAL_KEY]!.mockAttempts)) {
    g[DEV_PREVIEW_OLEVEL_GLOBAL_KEY]!.mockAttempts = [];
  }
  return g[DEV_PREVIEW_OLEVEL_GLOBAL_KEY]!;
}

export function isMissingOlevelTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const code = String(e.code ?? '');
  const msg = String(e.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42883' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the function')
  );
}

export function isMissingOlevelColumnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const code = String(e.code ?? '');
  const msg = String(e.message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (msg.includes('column') && msg.includes('mastery_payload'))
  );
}

export function resolveActiveOlevelTrack(
  rawTrack: string | string[] | undefined,
  fallback: OlevelExamTrackId
): OlevelExamTrackId {
  const candidate = Array.isArray(rawTrack) ? rawTrack[0] : rawTrack;
  if (candidate && ALLOWED_TRACKS.has(candidate as OlevelExamTrackId)) {
    return candidate as OlevelExamTrackId;
  }
  return fallback in OLEVEL_TRACK_PROFILES ? fallback : 'cambridge_1123';
}

export function resolveActiveOlevelTargetGrade(
  rawGrade: string | string[] | undefined,
  fallback: OlevelTargetGradeId
): OlevelTargetGradeId {
  const candidate = Array.isArray(rawGrade) ? rawGrade[0] : rawGrade;
  if (candidate && ALLOWED_TARGET_GRADES.has(candidate as OlevelTargetGradeId)) {
    return candidate as OlevelTargetGradeId;
  }
  return fallback;
}

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function getAuthedSupabaseForOlevel() {
  if (!isSupabaseServerConfiguredEnv()) {
    return null;
  }
  const { createSupabaseServerClient } = await import('../supabase/server');
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return {
    userId: user.id,
    client: supabase as unknown as OlevelTableClientLike,
  };
}

function parsePrefRow(raw: unknown): OlevelStudentPreferences {
  if (!raw || typeof raw !== 'object') return buildDefaultOlevelPreferences();
  const row = raw as Record<string, unknown>;
  const track =
    typeof row.selected_track === 'string' &&
    ALLOWED_TRACKS.has(row.selected_track as OlevelExamTrackId)
      ? (row.selected_track as OlevelExamTrackId)
      : 'cambridge_1123';
  const grade =
    typeof row.target_grade === 'string' &&
    ALLOWED_TARGET_GRADES.has(row.target_grade as OlevelTargetGradeId)
      ? (row.target_grade as OlevelTargetGradeId)
      : 'A_star';
  const series =
    typeof row.exam_series === 'string' &&
    ALLOWED_SERIES.has(row.exam_series as OlevelExamSeriesId)
      ? (row.exam_series as OlevelExamSeriesId)
      : 'may_june';
  const weakestAos = Array.isArray(row.weakest_aos)
    ? row.weakest_aos.filter(
        (x): x is OlevelAssessmentObjective => typeof x === 'string'
      )
    : [];
  return {
    selectedTrack: track,
    targetGrade: grade,
    examSeries: series,
    triageCompletedAt:
      typeof row.triage_completed_at === 'string'
        ? row.triage_completed_at
        : null,
    weakestAos,
  };
}

function parseMasteryPayload(
  raw: unknown
): OlevelLessonMasteryPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  if (Object.keys(record).length === 0) return null;
  return record as unknown as OlevelLessonMasteryPayload;
}

function parseProgressRow(raw: Record<string, unknown>): OlevelLessonProgressRecord {
  const lessonId = String(raw.lesson_id ?? '');
  const moduleId = (String(raw.module_id ?? 'ob1') || 'ob1') as OlevelSkillModuleId;
  const completedStages = Array.isArray(raw.completed_stages)
    ? normalizeOlevelCompletedStages(
        raw.completed_stages.map((n) => Number(n))
      )
    : [];
  return {
    lessonId,
    moduleId,
    examTrack: String(raw.exam_track ?? 'shared'),
    completedStages,
    coreMicroCheckPassed: Boolean(raw.core_micro_check_passed),
    masteryPassed: Boolean(raw.mastery_passed),
    masteryScorePct:
      typeof raw.mastery_score_pct === 'number' ? raw.mastery_score_pct : null,
    estimatedGradeLabel:
      typeof raw.estimated_grade_label === 'string'
        ? raw.estimated_grade_label
        : null,
    recallPassed: Boolean(raw.recall_passed),
    recallScorePct:
      typeof raw.recall_score_pct === 'number' ? raw.recall_score_pct : null,
    milestoneAwarded: Boolean(raw.milestone_awarded),
    updatedAt: typeof raw.updated_at === 'string' ? raw.updated_at : null,
    masteryPayload: parseMasteryPayload(raw.mastery_payload),
  };
}

export async function getStudentOlevelPreferences(): Promise<OlevelStudentPreferences> {
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    return getDevPreviewOlevelStore().preferences;
  }
  try {
    const res = await authed.client
      .from('olevel_preferences')
      .select(
        'selected_track, target_grade, exam_series, triage_completed_at, weakest_aos'
      )
      .eq('user_id', authed.userId)
      .maybeSingle();
    if (res.error) {
      if (isMissingOlevelTableError(res.error)) {
        return getDevPreviewOlevelStore().preferences;
      }
      return buildDefaultOlevelPreferences();
    }
    return parsePrefRow(res.data);
  } catch {
    return buildDefaultOlevelPreferences();
  }
}

export async function getStudentOlevelProgressMap(): Promise<
  Record<string, OlevelLessonProgressRecord>
> {
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    return { ...getDevPreviewOlevelStore().progressByLessonId };
  }
  try {
    let res = await authed.client
      .from('olevel_lesson_progress')
      .select(
        'lesson_id, module_id, exam_track, completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded, updated_at, mastery_payload'
      )
      .eq('user_id', authed.userId);
    if (res.error && isMissingOlevelColumnError(res.error)) {
      res = await authed.client
        .from('olevel_lesson_progress')
        .select(
          'lesson_id, module_id, exam_track, completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded, updated_at'
        )
        .eq('user_id', authed.userId);
    }
    if (res.error) {
      if (isMissingOlevelTableError(res.error)) {
        return { ...getDevPreviewOlevelStore().progressByLessonId };
      }
      return {};
    }
    const rows = Array.isArray(res.data)
      ? (res.data as Record<string, unknown>[])
      : [];
    const map: Record<string, OlevelLessonProgressRecord> = {};
    for (const row of rows) {
      const parsed = parseProgressRow(row);
      if (parsed.lessonId) map[parsed.lessonId] = parsed;
    }
    return map;
  } catch {
    return {};
  }
}

export async function getStudentOlevelDueRecallCount(): Promise<number> {
  const nowMs = Date.now();
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    const items = Object.values(getDevPreviewOlevelStore().recallItemsByKey);
    return items.filter(
      (it) => !it.mastered && Date.parse(it.nextDueAt) <= nowMs
    ).length;
  }
  try {
    const res = await authed.client
      .from('olevel_recall_items')
      .select('next_due_at, mastered')
      .eq('user_id', authed.userId);
    if (res.error || !Array.isArray(res.data)) {
      return 0;
    }
    return (res.data as Array<{ next_due_at?: string; mastered?: boolean }>).filter(
      (r) =>
        !r.mastered &&
        typeof r.next_due_at === 'string' &&
        Date.parse(r.next_due_at) <= nowMs
    ).length;
  } catch {
    return 0;
  }
}

export function resolveOlevelRecallMetadata(
  lessonId: string,
  itemKey: string,
  rawGenomeTag: string
): {
  promptText: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  canonicalGenomeTag: OlevelErrorGenomeId;
} {
  if (lessonId.startsWith('ob7-d') || itemKey === 'dossier-forge') {
    const canonical = normalizeOlevelErrorGenomeId(rawGenomeTag);
    const byGenome =
      OLEVEL_RECALL_BASELINE_DRILLS.find((b) => b.errorGenomeId === canonical) ??
      OLEVEL_RECALL_BASELINE_DRILLS[0]!;
    return {
      promptText: byGenome.scenarioPrompt,
      options: byGenome.options,
      correctAnswer: byGenome.correctAnswer,
      explanation: byGenome.explanation,
      canonicalGenomeTag: canonical,
    };
  }

  const authored = OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId];
  if (authored) {
    const matched = authored.content.genomeRecall.items.find(
      (it) => it.id === itemKey
    );
    if (matched) {
      return {
        promptText: matched.questionText,
        options: matched.options,
        correctAnswer: matched.correctAnswer,
        explanation: matched.explanation,
        canonicalGenomeTag: normalizeOlevelErrorGenomeId(matched.errorGenomeId),
      };
    }
  }

  const diagMatch = OLEVEL_DIAGNOSTIC_ITEMS.find((it) => it.id === itemKey);
  if (diagMatch) {
    const fallbackBaseline = OLEVEL_RECALL_BASELINE_DRILLS.find(
      (b) => b.errorGenomeId === diagMatch.errorGenomeId
    );
    if (fallbackBaseline) {
      return {
        promptText: fallbackBaseline.scenarioPrompt,
        options: fallbackBaseline.options,
        correctAnswer: fallbackBaseline.correctAnswer,
        explanation: fallbackBaseline.explanation,
        canonicalGenomeTag: fallbackBaseline.errorGenomeId,
      };
    }
  }

  const byKey = OLEVEL_RECALL_BASELINE_DRILLS.find((b) => b.itemKey === itemKey);
  if (byKey) {
    return {
      promptText: byKey.scenarioPrompt,
      options: byKey.options,
      correctAnswer: byKey.correctAnswer,
      explanation: byKey.explanation,
      canonicalGenomeTag: byKey.errorGenomeId,
    };
  }

  const canonical = normalizeOlevelErrorGenomeId(rawGenomeTag);
  const byGenome =
    OLEVEL_RECALL_BASELINE_DRILLS.find((b) => b.errorGenomeId === canonical) ??
    OLEVEL_RECALL_BASELINE_DRILLS[0]!;
  return {
    promptText: byGenome.scenarioPrompt,
    options: byGenome.options,
    correctAnswer: byGenome.correctAnswer,
    explanation: byGenome.explanation,
    canonicalGenomeTag: canonical,
  };
}

function hydrateRecallQueueRow(
  raw: {
    id?: string;
    lessonId: string;
    itemKey: string;
    errorGenomeTag: string;
    intervalIndex: number;
    intervalDays: number;
    nextDueAt: string;
    lastReviewedAt: string | null;
    mastered: boolean;
  },
  nowMs: number
): OlevelRecallQueueItem {
  const meta = resolveOlevelRecallMetadata(
    raw.lessonId,
    raw.itemKey,
    raw.errorGenomeTag
  );
  const clampedIndex = Math.max(0, Math.min(3, Math.floor(raw.intervalIndex))) as
    | 0
    | 1
    | 2
    | 3;
  const intervalDays = (
    raw.intervalDays === 1 ||
    raw.intervalDays === 3 ||
    raw.intervalDays === 7 ||
    raw.intervalDays === 14
      ? raw.intervalDays
      : 1
  ) as OlevelRecallIntervalDays;
  const dueMs = Date.parse(raw.nextDueAt);
  const isDueNow = !raw.mastered && (!Number.isFinite(dueMs) || dueMs <= nowMs);
  const permutedOptions = permuteOlevelRecallOptions(
    meta.options,
    `${raw.lessonId}::${raw.itemKey}::r${clampedIndex}`
  );

  return {
    id: raw.id ?? `${raw.lessonId}::${raw.itemKey}`,
    lessonId: raw.lessonId,
    itemKey: raw.itemKey,
    errorGenomeTag: meta.canonicalGenomeTag,
    intervalIndex: clampedIndex,
    intervalDays,
    nextDueAt: raw.nextDueAt,
    lastReviewedAt: raw.lastReviewedAt,
    mastered: Boolean(raw.mastered),
    isDueNow,
    promptText: meta.promptText,
    options: permutedOptions,
    correctAnswer: meta.correctAnswer,
    explanation: meta.explanation,
  };
}

export async function getStudentOlevelRecallQueue(): Promise<
  OlevelRecallQueueItem[]
> {
  const nowMs = Date.now();
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    return Object.values(getDevPreviewOlevelStore().recallItemsByKey)
      .map((rec) => hydrateRecallQueueRow(rec, nowMs))
      .sort((a, b) => Date.parse(a.nextDueAt) - Date.parse(b.nextDueAt));
  }
  try {
    const res = await authed.client
      .from('olevel_recall_items')
      .select(
        'id, lesson_id, item_key, error_genome_tag, interval_index, interval_days, next_due_at, last_reviewed_at, mastered'
      )
      .eq('user_id', authed.userId);
    if (res.error) {
      if (isMissingOlevelTableError(res.error)) {
        return Object.values(getDevPreviewOlevelStore().recallItemsByKey).map(
          (rec) => hydrateRecallQueueRow(rec, nowMs)
        );
      }
      return [];
    }
    const rows = Array.isArray(res.data)
      ? (res.data as Record<string, unknown>[])
      : [];
    return rows
      .map((row) =>
        hydrateRecallQueueRow(
          {
            id: typeof row.id === 'string' ? row.id : undefined,
            lessonId: String(row.lesson_id ?? 'ob1-l1'),
            itemKey: String(row.item_key ?? 'baseline-eg-ob-01'),
            errorGenomeTag: String(row.error_genome_tag ?? 'EG-OB-01'),
            intervalIndex: Number(row.interval_index ?? 0),
            intervalDays: Number(row.interval_days ?? 1),
            nextDueAt:
              typeof row.next_due_at === 'string'
                ? row.next_due_at
                : new Date(nowMs).toISOString(),
            lastReviewedAt:
              typeof row.last_reviewed_at === 'string'
                ? row.last_reviewed_at
                : null,
            mastered: Boolean(row.mastered),
          },
          nowMs
        )
      )
      .sort((a, b) => Date.parse(a.nextDueAt) - Date.parse(b.nextDueAt));
  } catch {
    return [];
  }
}

function parseMockAttemptRow(
  row: Record<string, unknown>
): OlevelMockAttemptSummary {
  const aoJson =
    row.ao_scores_json && typeof row.ao_scores_json === 'object'
      ? (row.ao_scores_json as Record<string, unknown>)
      : {};
  const rawForm = aoJson.formId;
  const formId: OlevelMockFormId | undefined =
    rawForm === 'form_a' || rawForm === 'form_b' ? rawForm : undefined;
  const stamina =
    aoJson.staminaTelemetry && typeof aoJson.staminaTelemetry === 'object'
      ? (aoJson.staminaTelemetry as OlevelCognitiveStaminaTelemetry)
      : undefined;

  const rawTags = Array.isArray(row.queued_genome_tags)
    ? row.queued_genome_tags.map((t) => normalizeOlevelErrorGenomeId(String(t)))
    : [];

  return {
    id: String(row.id ?? `mock-${Date.now()}`),
    slotId: String(row.slot_id ?? 'ob8-m2'),
    mode: String(
      row.mode ?? 'paper1_reading_summary_form_a'
    ) as OlevelMockMode,
    formId,
    examTrack: String(row.exam_track ?? 'cambridge_1123') as OlevelExamTrackId,
    targetGrade: String(row.target_grade ?? 'A_star') as OlevelTargetGradeId,
    achievedMarks: Number(row.achieved_marks ?? 0),
    maxMarks: Number(row.max_marks ?? 50),
    predictedGrade: String(row.predicted_grade ?? 'C'),
    passedTarget: Boolean(row.passed_target),
    queuedGenomeTags: rawTags,
    durationSec: Number(row.duration_sec ?? 0),
    createdAt:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
    staminaTelemetry: stamina,
  };
}

export async function getStudentOlevelRecentMockAttempts(
  limit = 12
): Promise<OlevelMockAttemptSummary[]> {
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    return getDevPreviewOlevelStore().mockAttempts.slice(0, limit);
  }
  try {
    const res = await authed.client
      .from('olevel_mock_attempts')
      .select(
        'id, slot_id, mode, exam_track, target_grade, ao_scores_json, achieved_marks, max_marks, predicted_grade, passed_target, queued_genome_tags, duration_sec, created_at'
      )
      .eq('user_id', authed.userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (res.error) {
      if (isMissingOlevelTableError(res.error)) {
        return getDevPreviewOlevelStore().mockAttempts.slice(0, limit);
      }
      return [];
    }
    const rows = Array.isArray(res.data)
      ? (res.data as Record<string, unknown>[])
      : [];
    return rows.map(parseMockAttemptRow);
  } catch {
    return [];
  }
}

export async function getOlevelSimulationBundleBySlotId(
  slotId: string,
  options?: { trackParam?: string | string[]; formParam?: string | string[] }
): Promise<OlevelSimulationBundle | null> {
  const slot = findOlevelMockSlot(slotId);
  if (!slot) return null;

  const [preferences, recallQueue, recentAttempts] = await Promise.all([
    getStudentOlevelPreferences(),
    getStudentOlevelRecallQueue(),
    getStudentOlevelRecentMockAttempts(16),
  ]);

  const selectedTrack = resolveActiveOlevelTrack(
    options?.trackParam,
    preferences.selectedTrack
  );
  const simulationForms = getOlevelSimulationForms(slotId) ?? undefined;
  const slotAttempts = recentAttempts.filter((a) => a.slotId === slotId);

  return {
    slot,
    selectedTrack,
    targetGrade: preferences.targetGrade,
    preferences: {
      ...preferences,
      selectedTrack,
    },
    recallQueue,
    recallMetrics: summarizeOlevelRecallVaultMetrics(recallQueue),
    diagnosticBaselineDrills: OLEVEL_RECALL_BASELINE_DRILLS,
    simulationForms,
    recentAttempts: slotAttempts,
  };
}

export async function getCompletedOlevelDossierIds(): Promise<string[]> {
  const authed = await getAuthedSupabaseForOlevel();
  if (!authed) {
    const ids = new Set<string>();
    for (const rec of Object.values(getDevPreviewOlevelStore().recallItemsByKey)) {
      if (
        rec.itemKey === 'dossier-forge' &&
        rec.mastered &&
        rec.lessonId.startsWith('ob7-d')
      ) {
        ids.add(rec.lessonId);
      }
    }
    return Array.from(ids).sort();
  }

  try {
    const res = await authed.client
      .from('olevel_recall_items')
      .select('lesson_id, item_key, mastered')
      .eq('user_id', authed.userId);
    if (res.error) {
      if (isMissingOlevelTableError(res.error)) {
        const ids = new Set<string>();
        for (const rec of Object.values(
          getDevPreviewOlevelStore().recallItemsByKey
        )) {
          if (
            rec.itemKey === 'dossier-forge' &&
            rec.mastered &&
            rec.lessonId.startsWith('ob7-d')
          ) {
            ids.add(rec.lessonId);
          }
        }
        return Array.from(ids).sort();
      }
      return [];
    }
    const rows = Array.isArray(res.data)
      ? (res.data as Array<{
          lesson_id?: unknown;
          item_key?: unknown;
          mastered?: unknown;
        }>)
      : [];
    const ids = new Set<string>();
    for (const row of rows) {
      const lessonId = String(row.lesson_id ?? '');
      if (
        row.item_key === 'dossier-forge' &&
        Boolean(row.mastered) &&
        lessonId.startsWith('ob7-d')
      ) {
        ids.add(lessonId);
      }
    }
    return Array.from(ids).sort();
  } catch {
    return [];
  }
}

export async function loadOlevelDossierPageState(dossierId: string): Promise<{
  initialUrduSupport: boolean;
  initialForgeMastered: boolean;
}> {
  const { loadStudentShellProfile } = await import('../dashboard/loader');
  const [student, completedIds] = await Promise.all([
    loadStudentShellProfile(),
    getCompletedOlevelDossierIds(),
  ]);
  return {
    initialUrduSupport: student.urduSupport,
    initialForgeMastered: completedIds.includes(dossierId),
  };
}

export async function loadOlevelHubViewModel(options?: {
  trackParam?: string | string[];
  gradeParam?: string | string[];
}): Promise<OlevelHubViewModel> {
  const { loadStudentShellProfile } = await import('../dashboard/loader');
  const [
    student,
    preferences,
    progressByLessonId,
    dueRecallCount,
    recentMockAttempts,
    completedDossierIds,
  ] = await Promise.all([
    loadStudentShellProfile(),
    getStudentOlevelPreferences(),
    getStudentOlevelProgressMap(),
    getStudentOlevelDueRecallCount(),
    getStudentOlevelRecentMockAttempts(12),
    getCompletedOlevelDossierIds(),
  ]);

  const selectedTrack = resolveActiveOlevelTrack(
    options?.trackParam,
    preferences.selectedTrack
  );
  const targetGrade = resolveActiveOlevelTargetGrade(
    options?.gradeParam,
    preferences.targetGrade
  );

  return {
    studentFirstName: student.firstName,
    initialUrduSupport: student.urduSupport,
    catalog: {
      ...getOlevelHubCatalogData(),
      completedDossierIds,
    },
    preferences: {
      ...preferences,
      selectedTrack,
      targetGrade,
    },
    progressByLessonId,
    dueRecallCount,
    recentMockAttempts,
    completedDossierIds,
  };
}

export async function loadOlevelLessonViewModel(
  lessonId: string,
  options?: { trackParam?: string | string[] }
): Promise<OlevelLessonViewModel | null> {
  const lookup = findOlevelLessonSlot(lessonId);
  if (!lookup) return null;

  const { loadStudentShellProfile } = await import('../dashboard/loader');
  const [student, preferences, progressMap] = await Promise.all([
    loadStudentShellProfile(),
    getStudentOlevelPreferences(),
    getStudentOlevelProgressMap(),
  ]);

  const selectedTrack = resolveActiveOlevelTrack(
    options?.trackParam,
    preferences.selectedTrack
  );
  const initialProgress =
    progressMap[lessonId] ??
    buildEmptyOlevelLessonProgress(lessonId, lookup.slot.moduleId);

  return {
    studentFirstName: student.firstName,
    initialUrduSupport: student.urduSupport,
    preferences: {
      ...preferences,
      selectedTrack,
    },
    moduleCode: lookup.module.code,
    moduleTitle: lookup.module.title,
    slot: lookup.slot,
    authoredLesson: lookup.authoredLesson,
    nextLessonId: resolveNextOlevelLessonIdForTrack(lessonId, selectedTrack),
    initialProgress,
  };
}
