import { loadStudentShellProfile } from '../dashboard/loader.ts';
import {
  findOlevelLessonSlot,
  getOlevelHubCatalogData,
} from './blueprint.ts';
import {
  normalizeOlevelCompletedStages,
  OLEVEL_TRACK_PROFILES,
} from './mark-scheme-math.ts';
import type {
  OlevelAssessmentObjective,
  OlevelExamSeriesId,
  OlevelExamTrackId,
  OlevelHubViewModel,
  OlevelLessonProgressRecord,
  OlevelLessonViewModel,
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
        maybeSingle: () => Promise<OlevelQueryResultLike>;
      } & PromiseLike<OlevelQueryResultLike>;
    };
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
      bonusXpEarned: 0,
    };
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
    const res = await authed.client
      .from('olevel_lesson_progress')
      .select(
        'lesson_id, module_id, exam_track, completed_stages, core_micro_check_passed, mastery_passed, mastery_score_pct, estimated_grade_label, recall_passed, recall_score_pct, milestone_awarded, updated_at'
      )
      .eq('user_id', authed.userId);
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

export async function loadOlevelHubViewModel(options?: {
  trackParam?: string | string[];
  gradeParam?: string | string[];
}): Promise<OlevelHubViewModel> {
  const [student, preferences, progressByLessonId, dueRecallCount] =
    await Promise.all([
      loadStudentShellProfile(),
      getStudentOlevelPreferences(),
      getStudentOlevelProgressMap(),
      getStudentOlevelDueRecallCount(),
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
    catalog: getOlevelHubCatalogData(),
    preferences: {
      ...preferences,
      selectedTrack,
      targetGrade,
    },
    progressByLessonId,
    dueRecallCount,
  };
}

export async function loadOlevelLessonViewModel(
  lessonId: string,
  options?: { trackParam?: string | string[] }
): Promise<OlevelLessonViewModel | null> {
  const lookup = findOlevelLessonSlot(lessonId);
  if (!lookup) return null;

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
    nextLessonId: lookup.nextLessonId,
    initialProgress,
  };
}
