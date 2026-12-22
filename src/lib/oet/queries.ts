import { cache } from 'react';
import {
  OET_AUTHORED_LESSONS_BY_ID,
  OET_ERROR_GENOME_FAMILIES,
  OET_MODULE_CATALOG,
  OET_OFFICIAL_PROFESSIONS,
  OET_SPIRAL_BRIDGE_LOOKUP,
} from './blueprint.ts';
import { normalizeOetCompletedStages } from './score-math.ts';
import type {
  CoreSpiralBridgeTarget,
  OetActiveProfession,
  OetAuthoredLessonEntry,
  OetHubCatalogData,
  OetLessonCatalogItem,
  OetLessonProgressRecord,
  OetModuleCatalog,
  OetRegulatorId,
  OetSelectableProfession,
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
    if (typeof existing.bonusXpEarned !== 'number') {
      existing.bonusXpEarned = 0;
    }
    return existing as DevPreviewOetMemoryStore;
  }

  const initial: DevPreviewOetMemoryStore = {
    preferences: buildDefaultOetPreferences(),
    progressByLessonId: {},
    recallItemsByKey: {},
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
  if (paramVal === 'nursing') return 'nursing';
  if (paramVal === 'medicine') return 'medicine';
  return savedProfession === 'nursing' ? 'nursing' : 'medicine';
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
