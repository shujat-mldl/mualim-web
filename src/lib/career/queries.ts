import { cache } from 'react';
import {
  CAREER_ARENA_LOOP_SETS_BY_SLOT_ID,
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_DIAGNOSTIC_BASELINE_DRILLS,
  CAREER_ERROR_GENOME_FAMILIES,
  CAREER_MODULE_CATALOG,
  CAREER_SPIRAL_BRIDGE_LOOKUP,
  CAREER_TRACK_CATALOG,
} from './blueprint.ts';
import {
  normalizeCareerErrorGenomeId,
  permuteCareerRecallOptions,
  summarizeCareerRecallVaultMetrics,
} from './recall-scheduler.ts';
import {
  CAREER_STORY_ARCHETYPE_ORDER,
  normalizeCareerCompletedStages,
} from './rubric-math.ts';
import type {
  CareerArenaLoopMode,
  CareerArenaLoopSlot,
  CareerAuthoredLessonEntry,
  CareerCoreSpiralBridgeTarget,
  CareerEmployerBarId,
  CareerExperienceTier,
  CareerHireVerdict,
  CareerHubCatalogData,
  CareerLessonCatalogItem,
  CareerLessonProgressRecord,
  CareerLoopFormId,
  CareerMockAttemptSummary,
  CareerModuleCatalog,
  CareerModuleCode,
  CareerRecallIntervalDays,
  CareerRecallQueueItem,
  CareerSimulationBundle,
  CareerSkillModuleId,
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard,
  CareerStudentPreferences,
  CareerTrackId,
} from '../../types/career.ts';

/**
 * Server-only Career & Interviews catalog and Supabase RLS-scoped persistence
 * loaders. Strictly uses createSupabaseServerClient() with authenticated RLS.
 */

export interface DevPreviewCareerRecallRecord {
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: 1 | 3 | 7 | 14;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
}

interface DevPreviewCareerMemoryStore {
  preferences: CareerStudentPreferences;
  progressByLessonId: Record<string, CareerLessonProgressRecord>;
  storyVaultBySlot: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
  recallItemsByKey: Record<string, DevPreviewCareerRecallRecord>;
  mockAttempts: CareerMockAttemptSummary[];
  bonusXpEarned: number;
}

const DEV_PREVIEW_CAREER_GLOBAL_KEY = '__mualim_dev_career_store_v1__';

const ALLOWED_TRACKS = new Set<CareerTrackId>([
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
]);

const ALLOWED_EMPLOYER_BARS = new Set<CareerEmployerBarId>([
  'big_tech_bar_raiser',
  'mckinsey_pei_consulting',
  'uk_nhs_values_panel',
  'global_remote_async_avi',
  'scholarship_fellowship_panel',
]);

const ALLOWED_EXPERIENCE_TIERS = new Set<CareerExperienceTier>([
  'fresh_grad',
  'early_career',
  'senior_lead',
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

export function buildDefaultCareerPreferences(): CareerStudentPreferences {
  return {
    selectedTrack: 'software_engineering',
    targetEmployerBar: 'big_tech_bar_raiser',
    experienceTier: 'early_career',
    diagnosticCompletedAt: null,
    weakestDimensions: [],
  };
}

export function buildEmptyCareerStoryVaultMap(): Record<
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard
> {
  const out = {} as Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
  for (const slot of CAREER_STORY_ARCHETYPE_ORDER) {
    out[slot] = {
      archetypeSlot: slot,
      storyTitle: '',
      situationStakes: '',
      personalIActions: '',
      quantifiedMetricResult: '',
      transferableReflection: '',
      updatedAt: null,
    };
  }
  return out;
}

export function buildEmptyCareerLessonProgress(
  lessonId: string,
  moduleId: CareerSkillModuleId = 'c1',
  careerTrack: CareerTrackId | 'shared' = 'shared'
): CareerLessonProgressRecord {
  return {
    lessonId,
    moduleId,
    careerTrack,
    completedStages: [],
    coreMicroCheckPassed: false,
    masteryPassed: false,
    masteryScorePct: null,
    estimatedBarsScore: null,
    masteryPayload: {},
    recallPassed: false,
    recallScorePct: null,
    milestoneAwarded: false,
    updatedAt: null,
  };
}

export function getDevPreviewCareerStore(): DevPreviewCareerMemoryStore {
  const g = globalThis as Record<string, unknown>;
  const existing = g[DEV_PREVIEW_CAREER_GLOBAL_KEY] as
    | Partial<DevPreviewCareerMemoryStore>
    | undefined;
  if (existing) {
    if (!existing.preferences) {
      existing.preferences = buildDefaultCareerPreferences();
    }
    if (!existing.progressByLessonId) {
      existing.progressByLessonId = {};
    }
    if (!existing.storyVaultBySlot) {
      existing.storyVaultBySlot = buildEmptyCareerStoryVaultMap();
    }
    if (!existing.recallItemsByKey) {
      existing.recallItemsByKey = {};
    }
    if (!Array.isArray(existing.mockAttempts)) {
      existing.mockAttempts = [];
    }
    if (typeof existing.bonusXpEarned !== 'number') {
      existing.bonusXpEarned = 0;
    }
    return existing as DevPreviewCareerMemoryStore;
  }

  const initial: DevPreviewCareerMemoryStore = {
    preferences: buildDefaultCareerPreferences(),
    progressByLessonId: {},
    storyVaultBySlot: buildEmptyCareerStoryVaultMap(),
    recallItemsByKey: {},
    mockAttempts: [],
    bonusXpEarned: 0,
  };
  g[DEV_PREVIEW_CAREER_GLOBAL_KEY] = initial;
  return initial;
}

export function isMissingCareerTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const lower = (error.message ?? '').toLowerCase();
  return (
    lower.includes('career_preferences') ||
    lower.includes('career_lesson_progress') ||
    lower.includes('career_story_vault') ||
    lower.includes('career_recall_items') ||
    lower.includes('career_mock_attempts') ||
    lower.includes('award_career_lesson_xp') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache')
  );
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

function parseMasteryPayload(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function resolveActiveCareerTrack(
  rawSearchTrack?: string | string[],
  savedTrack?: CareerTrackId
): CareerTrackId {
  const paramVal = Array.isArray(rawSearchTrack)
    ? rawSearchTrack[0]
    : rawSearchTrack;
  if (typeof paramVal === 'string' && ALLOWED_TRACKS.has(paramVal as CareerTrackId)) {
    return paramVal as CareerTrackId;
  }
  if (typeof savedTrack === 'string' && ALLOWED_TRACKS.has(savedTrack)) {
    return savedTrack;
  }
  return 'software_engineering';
}

export const getCareerHubCatalogData = cache(
  async (): Promise<CareerHubCatalogData> => {
    let totalSkillLessons = 0;
    let authoredSkillLessons = 0;

    for (const mod of CAREER_MODULE_CATALOG) {
      if (!mod.lessons) continue;
      for (const lesson of mod.lessons) {
        totalSkillLessons += 1;
        if (lesson.contentStatus === 'authored') {
          authoredSkillLessons += 1;
        }
      }
    }

    return {
      tracks: CAREER_TRACK_CATALOG,
      errorGenomeFamilies: CAREER_ERROR_GENOME_FAMILIES,
      modules: CAREER_MODULE_CATALOG,
      totalSkillLessons,
      authoredSkillLessons,
      spiralBridgeLookup: CAREER_SPIRAL_BRIDGE_LOOKUP,
    };
  }
);

export interface CareerLessonLookupResult {
  module: CareerModuleCatalog;
  slot: CareerLessonCatalogItem;
  authoredLesson: CareerAuthoredLessonEntry | null;
  nextLessonId: string | null;
  spiralBridgeLookup: Record<string, CareerCoreSpiralBridgeTarget>;
}

export const getCareerLessonById = cache(
  async (lessonId: string): Promise<CareerLessonLookupResult | null> => {
    for (const mod of CAREER_MODULE_CATALOG) {
      if (!mod.lessons) continue;
      const idx = mod.lessons.findIndex((item) => item.id === lessonId);
      if (idx === -1) continue;

      const slot = mod.lessons[idx]!;
      const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId] ?? null;
      const nextSlot = mod.lessons[idx + 1];
      const nextLessonId =
        nextSlot && nextSlot.contentStatus === 'authored' ? nextSlot.id : null;

      const relevantBridges: Record<string, CareerCoreSpiralBridgeTarget> = {};
      for (const bridge of slot.coreSpiralBridges) {
        const target = CAREER_SPIRAL_BRIDGE_LOOKUP[bridge.coreLessonId];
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

export const getStudentCareerPreferences = cache(
  async (): Promise<CareerStudentPreferences> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewCareerStore().preferences };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return buildDefaultCareerPreferences();

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('career_preferences')
      .select(
        'selected_track, target_employer_bar, experience_tier, diagnostic_completed_at, weakest_dimensions'
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      if (isMissingCareerTableError(error)) {
        return { ...getDevPreviewCareerStore().preferences };
      }
      return buildDefaultCareerPreferences();
    }

    if (!data) return buildDefaultCareerPreferences();

    return {
      selectedTrack: ALLOWED_TRACKS.has(data.selected_track as CareerTrackId)
        ? (data.selected_track as CareerTrackId)
        : 'software_engineering',
      targetEmployerBar: ALLOWED_EMPLOYER_BARS.has(
        data.target_employer_bar as CareerEmployerBarId
      )
        ? (data.target_employer_bar as CareerEmployerBarId)
        : 'big_tech_bar_raiser',
      experienceTier: ALLOWED_EXPERIENCE_TIERS.has(
        data.experience_tier as CareerExperienceTier
      )
        ? (data.experience_tier as CareerExperienceTier)
        : 'early_career',
      diagnosticCompletedAt: data.diagnostic_completed_at ?? null,
      weakestDimensions: parseStringArray(data.weakest_dimensions),
    };
  }
);

export const getStudentCareerProgressMap = cache(
  async (): Promise<Record<string, CareerLessonProgressRecord>> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewCareerStore().progressByLessonId };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return {};

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('career_lesson_progress')
      .select('*')
      .eq('user_id', user.id);

    if (error || !data) {
      if (isMissingCareerTableError(error)) {
        return { ...getDevPreviewCareerStore().progressByLessonId };
      }
      return {};
    }

    const map: Record<string, CareerLessonProgressRecord> = {};
    for (const row of data) {
      map[row.lesson_id] = {
        lessonId: row.lesson_id,
        moduleId: row.module_id,
        careerTrack: row.career_track,
        completedStages: normalizeCareerCompletedStages(
          row.completed_stages ?? []
        ),
        coreMicroCheckPassed: row.core_micro_check_passed,
        masteryPassed: row.mastery_passed,
        masteryScorePct: row.mastery_score_pct,
        estimatedBarsScore:
          typeof row.estimated_bars_score === 'number'
            ? row.estimated_bars_score
            : null,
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

export const getStudentCareerLessonProgress = cache(
  async (
    lessonId: string,
    moduleId: CareerSkillModuleId = 'c1'
  ): Promise<CareerLessonProgressRecord> => {
    const map = await getStudentCareerProgressMap();
    return map[lessonId] ?? buildEmptyCareerLessonProgress(lessonId, moduleId);
  }
);

export const getStudentCareerStoryVault = cache(
  async (): Promise<Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>> => {
    const defaults = buildEmptyCareerStoryVaultMap();

    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...defaults, ...getDevPreviewCareerStore().storyVaultBySlot };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return defaults;

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('career_story_vault')
      .select(
        'archetype_slot, story_title, situation_stakes, personal_i_actions, quantified_metric_result, transferable_reflection, updated_at'
      )
      .eq('user_id', user.id);

    if (error || !data) {
      if (isMissingCareerTableError(error)) {
        return { ...defaults, ...getDevPreviewCareerStore().storyVaultBySlot };
      }
      return defaults;
    }

    for (const row of data) {
      const slot = row.archetype_slot as CareerStoryArchetypeSlot;
      if (slot in defaults) {
        defaults[slot] = {
          archetypeSlot: slot,
          storyTitle: row.story_title ?? '',
          situationStakes: row.situation_stakes ?? '',
          personalIActions: row.personal_i_actions ?? '',
          quantifiedMetricResult: row.quantified_metric_result ?? '',
          transferableReflection: row.transferable_reflection ?? '',
          updatedAt: row.updated_at ?? null,
        };
      }
    }

    return defaults;
  }
);

function hydrateCareerRecallRecord(rec: {
  id: string;
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: number;
  intervalDays: number;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
}): CareerRecallQueueItem {
  const normalizedTag = normalizeCareerErrorGenomeId(rec.errorGenomeTag);
  const authoredEntry = CAREER_AUTHORED_LESSONS_BY_ID[rec.lessonId];
  const matchedRecall = authoredEntry?.content.genomeRecall.items.find(
    (it) => it.id === rec.itemKey
  );
  const fallbackBaseline =
    CAREER_DIAGNOSTIC_BASELINE_DRILLS.find(
      (d) => d.itemKey === rec.itemKey || d.errorGenomeId === normalizedTag
    ) ?? CAREER_DIAGNOSTIC_BASELINE_DRILLS[0]!;

  const rawOptions = matchedRecall?.options ?? fallbackBaseline.options;
  const seedKey = `${rec.lessonId}::${rec.itemKey}::${rec.intervalIndex}`;
  const permuted = permuteCareerRecallOptions(rawOptions, seedKey);

  const firstBridge = authoredEntry?.slot.coreSpiralBridges[0];
  const resolvedBridge = firstBridge
    ? CAREER_SPIRAL_BRIDGE_LOOKUP[firstBridge.coreLessonId]
    : undefined;

  const moduleCode: CareerModuleCode = authoredEntry
    ? (`C${authoredEntry.slot.moduleId.slice(1)}` as CareerModuleCode)
    : fallbackBaseline.moduleCode;

  const validIntervalIdx = Math.min(
    3,
    Math.max(0, Math.floor(rec.intervalIndex || 0))
  ) as 0 | 1 | 2 | 3;
  const validIntervalDays: CareerRecallIntervalDays =
    rec.intervalDays === 3 ||
    rec.intervalDays === 7 ||
    rec.intervalDays === 14
      ? rec.intervalDays
      : 1;

  const dueMs = Date.parse(rec.nextDueAt);
  const isDueNow = !rec.mastered && (!Number.isFinite(dueMs) || dueMs <= Date.now());

  return {
    id: rec.id,
    lessonId: authoredEntry ? authoredEntry.slot.id : fallbackBaseline.lessonId,
    lessonTitle: authoredEntry?.slot.title ?? `Diagnostic Drill (${moduleCode})`,
    moduleCode,
    itemKey: rec.itemKey,
    errorGenomeTag: normalizedTag,
    intervalIndex: validIntervalIdx,
    intervalDays: validIntervalDays,
    nextDueAt: rec.nextDueAt,
    lastReviewedAt: rec.lastReviewedAt,
    mastered: Boolean(rec.mastered),
    isDueNow,
    question: matchedRecall?.question ?? fallbackBaseline.question,
    options: permuted,
    correctAnswer: matchedRecall?.correctAnswer ?? fallbackBaseline.correctAnswer,
    explanation: matchedRecall?.explanation ?? fallbackBaseline.explanation,
    coreBridgeLessonId:
      resolvedBridge?.coreLessonId ?? fallbackBaseline.coreBridgeLessonId,
    coreBridgeLabel: resolvedBridge
      ? `Unit ${resolvedBridge.coreUnitNumber}: ${resolvedBridge.coreLessonTitle}`
      : fallbackBaseline.coreBridgeLabel,
  };
}

export const getStudentCareerRecallQueue = cache(
  async (): Promise<CareerRecallQueueItem[]> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        const records = Object.entries(
          getDevPreviewCareerStore().recallItemsByKey
        ).map(([k, r]) => hydrateCareerRecallRecord({ id: k, ...r }));
        return records.sort((a, b) => Number(b.isDueNow) - Number(a.isDueNow));
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return [];

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('career_recall_items')
      .select(
        'id, lesson_id, item_key, error_genome_tag, interval_index, interval_days, next_due_at, last_reviewed_at, mastered'
      )
      .eq('user_id', user.id)
      .order('next_due_at', { ascending: true });

    if (error || !data) {
      if (isMissingCareerTableError(error)) {
        return Object.entries(getDevPreviewCareerStore().recallItemsByKey).map(
          ([k, r]) => hydrateCareerRecallRecord({ id: k, ...r })
        );
      }
      return [];
    }

    return data.map((row) =>
      hydrateCareerRecallRecord({
        id: row.id,
        lessonId: row.lesson_id,
        itemKey: row.item_key,
        errorGenomeTag: row.error_genome_tag,
        intervalIndex: row.interval_index,
        intervalDays: row.interval_days,
        nextDueAt: row.next_due_at,
        lastReviewedAt: row.last_reviewed_at,
        mastered: row.mastered,
      })
    );
  }
);

export const getStudentCareerMockAttempts = cache(
  async (slotId?: string): Promise<CareerMockAttemptSummary[]> => {
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        const list = getDevPreviewCareerStore().mockAttempts;
        return slotId ? list.filter((a) => a.slotId === slotId) : [...list];
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
    const user = await getAuthenticatedUser();
    if (!user) return [];

    const supabase = await createSupabaseServerClient();
    let query = supabase
      .from('career_mock_attempts')
      .select(
        'id, slot_id, mode, career_track, target_employer_bar, dimension_scores_json, hire_verdict, hire_passed, completed_at'
      )
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(12);

    if (slotId) {
      query = query.eq('slot_id', slotId);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (isMissingCareerTableError(error)) {
        const list = getDevPreviewCareerStore().mockAttempts;
        return slotId ? list.filter((a) => a.slotId === slotId) : [...list];
      }
      return [];
    }

    return data.map((row) => {
      const scoreObj = parseMasteryPayload(row.dimension_scores_json);
      const overallBars =
        typeof scoreObj.overallBars === 'number' ? scoreObj.overallBars : 3.5;
      const nhsEquivalentOutOf3 =
        typeof scoreObj.nhsEquivalentOutOf3 === 'number'
          ? scoreObj.nhsEquivalentOutOf3
          : null;
      const loopForm: CareerLoopFormId | undefined =
        scoreObj.loopForm === 'form_a' || scoreObj.loopForm === 'form_b'
          ? scoreObj.loopForm
          : undefined;

      return {
        id: row.id,
        slotId: row.slot_id,
        mode: row.mode as CareerArenaLoopMode,
        careerTrack: row.career_track as CareerTrackId | 'shared',
        targetEmployerBar: ALLOWED_EMPLOYER_BARS.has(
          row.target_employer_bar as CareerEmployerBarId
        )
          ? (row.target_employer_bar as CareerEmployerBarId)
          : 'big_tech_bar_raiser',
        overallBars,
        nhsEquivalentOutOf3,
        hireVerdict: (row.hire_verdict || 'borderline_lean_no') as CareerHireVerdict,
        hirePassed: Boolean(row.hire_passed),
        loopForm,
        completedAt: row.completed_at ?? new Date().toISOString(),
      };
    });
  }
);

export const getCareerSimulationBundleBySlotId = cache(
  async (
    slotId: string,
    trackOverride?: CareerTrackId
  ): Promise<CareerSimulationBundle | null> => {
    const c8Mod = CAREER_MODULE_CATALOG.find((m) => m.id === 'c8');
    const slot: CareerArenaLoopSlot | undefined = c8Mod?.arenaSlots?.find(
      (s) => s.id === slotId
    );
    if (!slot) return null;

    const [preferences, storyVault, recallQueue, recentAttempts] =
      await Promise.all([
        getStudentCareerPreferences(),
        getStudentCareerStoryVault(),
        getStudentCareerRecallQueue(),
        getStudentCareerMockAttempts(slotId),
      ]);

    const activeTrack = trackOverride ?? preferences.selectedTrack;
    const loopSet =
      slot.mode === 'spaced_recall_vault'
        ? null
        : (CAREER_ARENA_LOOP_SETS_BY_SLOT_ID[slot.id] ?? null);

    return {
      slot,
      activeTrack,
      targetEmployerBar: preferences.targetEmployerBar,
      preferences,
      storyVault,
      loopSet,
      recallQueue,
      recallMetrics: summarizeCareerRecallVaultMetrics(recallQueue),
      diagnosticBaselineDrills: CAREER_DIAGNOSTIC_BASELINE_DRILLS,
      recentAttempts,
    };
  }
);
