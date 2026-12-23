import { cache } from 'react';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
  OET_DIAGNOSTIC_BASELINE_DRILLS,
  OET_ERROR_GENOME_FAMILIES,
  OET_MODULE_CATALOG,
  OET_OFFICIAL_PROFESSIONS,
  OET_SPIRAL_BRIDGE_LOOKUP,
} from './blueprint.ts';
import {
  normalizeOetErrorGenomeId,
  OET_SPACED_INTERVALS_DAYS,
} from './recall-scheduler.ts';
import { normalizeOetCompletedStages } from './score-math.ts';
import type {
  CoreSpiralBridgeTarget,
  OetActiveProfession,
  OetAuthoredLessonEntry,
  OetHubCatalogData,
  OetLessonCatalogItem,
  OetLessonProgressRecord,
  OetMockAttemptSummary,
  OetModuleCatalog,
  OetRecallIntervalDays,
  OetRecallQueueItem,
  OetRegulatorId,
  OetSelectableProfession,
  OetSimulationBundle,
  OetSittingScores,
  OetSkillModuleId,
  OetStudentPreferences,
} from '../../types/oet.ts';

/**
 * Server-only OET Healthcare catalog and Supabase RLS-scoped persistence loaders.
 * Strictly uses createSupabaseServerClient() (NEVER service-role clients).
 */

export interface DevPreviewOetRecallRecord {
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: 1 | 3 | 7 | 14;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
}

interface DevPreviewOetMemoryStore {
  preferences: OetStudentPreferences;
  progressByLessonId: Record<string, OetLessonProgressRecord>;
  recallItemsByKey: Record<string, DevPreviewOetRecallRecord>;
  mockAttempts: OetMockAttemptSummary[];
  bonusXpEarned: number;
}

const DEV_PREVIEW_OET_GLOBAL_KEY = '__mualim_dev_oet_store_v1__';

const ALLOWED_PROFESSIONS = new Set<OetSelectableProfession>([
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
]);

const ALLOWED_REGULATORS = new Set<OetRegulatorId>([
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

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function loadSupabaseServerHelpers() {
  return import('../supabase/server');
}

export function buildDefaultOetPreferences(): OetStudentPreferences {
  return {
    selectedProfession: 'medicine',
    targetRegulator: 'uk_gmc',
    targetScore: 360,
    triageCompletedAt: null,
    weakestCriteria: [],
  };
}

export function buildEmptyOetLessonProgress(
  lessonId: string,
  moduleId: OetSkillModuleId = 'o1',
  professionTrack: OetSelectableProfession | 'shared' = 'shared'
): OetLessonProgressRecord {
  return {
    lessonId,
    moduleId,
    professionTrack,
    completedStages: [],
    coreMicroCheckPassed: false,
    masteryPassed: false,
    masteryScorePct: null,
    estimatedScaledScore: null,
    masteryPayload: {},
    recallPassed: false,
    recallScorePct: null,
    milestoneAwarded: false,
    updatedAt: null,
  };
}

export function getDevPreviewOetStore(): DevPreviewOetMemoryStore {
  const g = globalThis as Record<string, unknown>;
  const existing = g[DEV_PREVIEW_OET_GLOBAL_KEY] as
    | Partial<DevPreviewOetMemoryStore>
    | undefined;
  if (existing) {
    if (!existing.preferences) {
      existing.preferences = buildDefaultOetPreferences();
    }
    if (!existing.progressByLessonId) {
      existing.progressByLessonId = {};
    }
    if (!existing.recallItemsByKey) {
      existing.recallItemsByKey = {};
    }
    if (!existing.mockAttempts) {
      existing.mockAttempts = [];
    }
    if (typeof existing.bonusXpEarned !== 'number') {
      existing.bonusXpEarned = 0;
    }
    return existing as DevPreviewOetMemoryStore;
  }

  const initial: DevPreviewOetMemoryStore = {
    preferences: buildDefaultOetPreferences(),
    progressByLessonId: {},
    recallItemsByKey: {},
    mockAttempts: [],
    bonusXpEarned: 0,
  };
  g[DEV_PREVIEW_OET_GLOBAL_KEY] = initial;
  return initial;
}

export function isMissingOetTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const lower = (error.message ?? '').toLowerCase();
  return (
    lower.includes('oet_preferences') ||
    lower.includes('oet_lesson_progress') ||
    lower.includes('oet_recall_items') ||
    lower.includes('oet_mock_attempts') ||
    lower.includes('award_oet_lesson_xp') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache')
  );
}

function parseWeakestCriteria(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

function parseMasteryPayload(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export const getOetHubCatalogData = cache(
  async (): Promise<OetHubCatalogData> => {
    let totalSkillLessons = 0;
    let authoredSkillLessons = 0;

    for (const mod of OET_MODULE_CATALOG) {
      if (!mod.lessons) continue;
      for (const lesson of mod.lessons) {
        totalSkillLessons += 1;
        if (lesson.contentStatus === 'authored') {
          authoredSkillLessons += 1;
        }
      }
    }

    return {
      officialProfessions: OET_OFFICIAL_PROFESSIONS,
      errorGenomeFamilies: OET_ERROR_GENOME_FAMILIES,
      modules: OET_MODULE_CATALOG,
      totalSkillLessons,
      authoredSkillLessons,
      spiralBridgeLookup: OET_SPIRAL_BRIDGE_LOOKUP,
    };
  }
);

export interface OetLessonLookupResult {
  module: OetModuleCatalog;
  slot: OetLessonCatalogItem;
  authoredLesson: OetAuthoredLessonEntry | null;
  nextLessonId: string | null;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
}

export const getOetLessonById = cache(
  async (lessonId: string): Promise<OetLessonLookupResult | null> => {
    for (const mod of OET_MODULE_CATALOG) {
      if (!mod.lessons) continue;
      const idx = mod.lessons.findIndex((item) => item.id === lessonId);
      if (idx === -1) continue;

      const slot = mod.lessons[idx]!;
      const authored = OET_AUTHORED_LESSONS_BY_ID[lessonId] ?? null;
      const nextSlot = mod.lessons[idx + 1];
      const nextLessonId =
        nextSlot && nextSlot.contentStatus === 'authored' ? nextSlot.id : null;

      const relevantBridges: Record<string, CoreSpiralBridgeTarget> = {};
      for (const bridge of slot.coreSpiralBridges) {
        const target = OET_SPIRAL_BRIDGE_LOOKUP[bridge.coreLessonId];
        if (target) {
          relevantBridges[bridge.coreLessonId] = target;
        }
      }

      return {
        module: mod,
        slot,
        authoredLesson: authored,
        nextLessonId,
        spiralBridgeLookup: relevantBridges,
      };
    }

    return null;
  }
);

export const getStudentOetPreferences = cache(
  async (): Promise<OetStudentPreferences> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewOetStore().preferences };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) {
      return buildDefaultOetPreferences();
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('oet_preferences')
      .select(
        'selected_profession, target_regulator, target_score, triage_completed_at, weakest_criteria'
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      if (isMissingOetTableError(error)) {
        return { ...getDevPreviewOetStore().preferences };
      }
      return buildDefaultOetPreferences();
    }

    if (!data) {
      return buildDefaultOetPreferences();
    }

    const selectedProfession: OetSelectableProfession =
      ALLOWED_PROFESSIONS.has(
        data.selected_profession as OetSelectableProfession
      )
        ? (data.selected_profession as OetSelectableProfession)
        : 'medicine';

    const targetRegulator: OetRegulatorId = ALLOWED_REGULATORS.has(
      data.target_regulator as OetRegulatorId
    )
      ? (data.target_regulator as OetRegulatorId)
      : 'uk_gmc';

    return {
      selectedProfession,
      targetRegulator,
      targetScore:
        typeof data.target_score === 'number' && Number.isFinite(data.target_score)
          ? data.target_score
          : 360,
      triageCompletedAt: data.triage_completed_at ?? null,
      weakestCriteria: parseWeakestCriteria(data.weakest_criteria),
    };
  }
);

export const getStudentOetProgressMap = cache(
  async (): Promise<Record<string, OetLessonProgressRecord>> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewOetStore().progressByLessonId };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) {
      return {};
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('oet_lesson_progress')
      .select('*')
      .eq('user_id', user.id);

    if (error || !data) {
      if (isMissingOetTableError(error)) {
        return { ...getDevPreviewOetStore().progressByLessonId };
      }
      return {};
    }

    const map: Record<string, OetLessonProgressRecord> = {};
    for (const row of data) {
      map[row.lesson_id] = {
        lessonId: row.lesson_id,
        moduleId: row.module_id,
        professionTrack: row.profession_track,
        completedStages: normalizeOetCompletedStages(
          row.completed_stages ?? []
        ),
        coreMicroCheckPassed: row.core_micro_check_passed,
        masteryPassed: row.mastery_passed,
        masteryScorePct: row.mastery_score_pct,
        estimatedScaledScore: row.estimated_scaled_score,
        masteryPayload: parseMasteryPayload(row.mastery_payload),
        recallPassed: row.recall_passed,
        recallScorePct: row.recall_score_pct,
        milestoneAwarded: row.milestone_awarded,
        updatedAt: row.updated_at,
      };
    }

    return map;
  }
);

export function resolveActiveOetProfession(
  rawSearchProfession?: string | string[],
  savedProfession?: OetSelectableProfession
): OetActiveProfession {
  const paramVal = Array.isArray(rawSearchProfession)
    ? rawSearchProfession[0]
    : rawSearchProfession;
  if (
    typeof paramVal === 'string' &&
    ALLOWED_PROFESSIONS.has(paramVal as OetSelectableProfession)
  ) {
    return paramVal as OetActiveProfession;
  }
  if (
    typeof savedProfession === 'string' &&
    ALLOWED_PROFESSIONS.has(savedProfession)
  ) {
    return savedProfession;
  }
  return 'medicine';
}

export const getStudentOetLessonProgress = cache(
  async (
    lessonId: string,
    moduleId: OetSkillModuleId = 'o1'
  ): Promise<OetLessonProgressRecord> => {
    const map = await getStudentOetProgressMap();
    return map[lessonId] ?? buildEmptyOetLessonProgress(lessonId, moduleId);
  }
);

function parsePaperScoresJson(raw: unknown): Partial<OetSittingScores> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: Partial<OetSittingScores> = {};
  for (const key of ['listening', 'reading', 'writing', 'speaking'] as const) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
    }
  }
  return out;
}

function hydrateOetRecallQueueItem(
  row: {
    id: string;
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
): OetRecallQueueItem {
  const normalizedTag = normalizeOetErrorGenomeId(row.errorGenomeTag);
  const clampedIdx = Math.min(
    3,
    Math.max(0, Math.floor(row.intervalIndex))
  ) as 0 | 1 | 2 | 3;
  const intervalDays: OetRecallIntervalDays =
    OET_SPACED_INTERVALS_DAYS[clampedIdx];
  const dueMs = Date.parse(row.nextDueAt);
  const isDueNow = !row.mastered && (!Number.isFinite(dueMs) || dueMs <= nowMs);

  const authored = OET_AUTHORED_LESSONS_BY_ID[row.lessonId];
  const lessonItem = authored?.content.genomeRecall.items.find(
    (item) => item.id === row.itemKey
  );

  if (lessonItem && authored) {
    return {
      id: row.id,
      lessonId: row.lessonId,
      itemKey: row.itemKey,
      errorGenomeTag: normalizedTag,
      intervalIndex: clampedIdx,
      intervalDays,
      nextDueAt: row.nextDueAt,
      lastReviewedAt: row.lastReviewedAt,
      mastered: row.mastered,
      isDueNow,
      question: lessonItem.question,
      options: lessonItem.options,
      correctAnswer: lessonItem.correctAnswer,
      explanation: lessonItem.explanation,
      sourceLessonTitle: authored.slot.title,
    };
  }

  const baseline =
    OET_DIAGNOSTIC_BASELINE_DRILLS.find(
      (drill) => drill.itemKey === row.itemKey
    ) ??
    OET_DIAGNOSTIC_BASELINE_DRILLS.find(
      (drill) => drill.errorGenomeTag === normalizedTag
    ) ??
    OET_DIAGNOSTIC_BASELINE_DRILLS[0]!;

  return {
    id: row.id,
    lessonId: row.lessonId,
    itemKey: row.itemKey,
    errorGenomeTag: normalizedTag,
    intervalIndex: clampedIdx,
    intervalDays,
    nextDueAt: row.nextDueAt,
    lastReviewedAt: row.lastReviewedAt,
    mastered: row.mastered,
    isDueNow,
    question: baseline.question,
    options: baseline.options,
    correctAnswer: baseline.correctAnswer,
    explanation: baseline.explanation,
    sourceLessonTitle: authored?.slot.title ?? baseline.sourceLessonTitle,
  };
}

export const getStudentOetRecallQueue = cache(
  async (): Promise<OetRecallQueueItem[]> => {
    const nowMs = Date.now();

    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        const records = Object.entries(getDevPreviewOetStore().recallItemsByKey);
        return records
          .map(([key, rec]) =>
            hydrateOetRecallQueueItem({ id: key, ...rec }, nowMs)
          )
          .sort((a, b) => Date.parse(a.nextDueAt) - Date.parse(b.nextDueAt));
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return [];

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('oet_recall_items')
      .select(
        'id, lesson_id, item_key, error_genome_tag, interval_index, interval_days, next_due_at, last_reviewed_at, mastered'
      )
      .eq('user_id', user.id)
      .order('next_due_at', { ascending: true });

    if (error || !data) {
      if (isMissingOetTableError(error)) {
        const records = Object.entries(getDevPreviewOetStore().recallItemsByKey);
        return records
          .map(([key, rec]) =>
            hydrateOetRecallQueueItem({ id: key, ...rec }, nowMs)
          )
          .sort((a, b) => Date.parse(a.nextDueAt) - Date.parse(b.nextDueAt));
      }
      return [];
    }

    return data.map((row) =>
      hydrateOetRecallQueueItem(
        {
          id: row.id,
          lessonId: row.lesson_id,
          itemKey: row.item_key,
          errorGenomeTag: row.error_genome_tag,
          intervalIndex: row.interval_index,
          intervalDays: row.interval_days,
          nextDueAt: row.next_due_at,
          lastReviewedAt: row.last_reviewed_at,
          mastered: row.mastered,
        },
        nowMs
      )
    );
  }
);

export const getStudentOetMockAttempts = cache(
  async (slotId?: string): Promise<OetMockAttemptSummary[]> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        const all = getDevPreviewOetStore().mockAttempts;
        return slotId ? all.filter((a) => a.slotId === slotId) : [...all];
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return [];

    const supabase = await createSupabaseServerClient();
    let query = supabase
      .from('oet_mock_attempts')
      .select(
        'id, slot_id, mode, profession_track, target_regulator, paper_scores_json, regulator_passed, completed_at'
      )
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(12);

    if (slotId) {
      query = query.eq('slot_id', slotId);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (isMissingOetTableError(error)) {
        const all = getDevPreviewOetStore().mockAttempts;
        return slotId ? all.filter((a) => a.slotId === slotId) : [...all];
      }
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      slotId: row.slot_id,
      mode: row.mode,
      professionTrack: row.profession_track,
      targetRegulator: ALLOWED_REGULATORS.has(
        row.target_regulator as OetRegulatorId
      )
        ? (row.target_regulator as OetRegulatorId)
        : 'uk_gmc',
      paperScores: parsePaperScoresJson(row.paper_scores_json),
      regulatorPassed: row.regulator_passed,
      completedAt: row.completed_at,
    }));
  }
);

export const getOetSimulationBundleBySlotId = cache(
  async (
    slotId: string,
    professionOverride?: OetActiveProfession
  ): Promise<OetSimulationBundle | null> => {
    const o8Module = OET_MODULE_CATALOG.find((mod) => mod.id === 'o8');
    const slot = o8Module?.mockSlots?.find((item) => item.id === slotId);
    if (!slot) return null;

    const [prefs, recallQueue, recentAttempts] = await Promise.all([
      getStudentOetPreferences(),
      slot.mode === 'spaced_recall_vault'
        ? getStudentOetRecallQueue()
        : Promise.resolve([]),
      getStudentOetMockAttempts(slotId),
    ]);

    const activeProfession: OetActiveProfession =
      professionOverride !== undefined
        ? professionOverride
        : slot.mode === 'full_mock_medicine'
          ? 'medicine'
          : slot.mode === 'full_mock_nursing'
            ? prefs.selectedProfession === 'nursing' ||
              prefs.selectedProfession === 'pharmacy' ||
              prefs.selectedProfession === 'dentistry' ||
              prefs.selectedProfession === 'physiotherapy'
              ? prefs.selectedProfession
              : 'nursing'
            : resolveActiveOetProfession(undefined, prefs.selectedProfession);

    return {
      slot,
      activeProfession,
      targetRegulator: prefs.targetRegulator,
      recallVaultItems:
        slot.mode === 'spaced_recall_vault' ? recallQueue : undefined,
      diagnosticBaselineDrills:
        slot.mode === 'spaced_recall_vault'
          ? OET_DIAGNOSTIC_BASELINE_DRILLS
          : undefined,
      paperSet: OET_ARENA_PAPER_SETS_BY_SLOT_ID[slotId],
      recentAttempts,
      spiralBridgeLookup: OET_SPIRAL_BRIDGE_LOOKUP,
    };
  }
);
