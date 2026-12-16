import { cache } from 'react';
import { normalizeIeltsCompletedStages } from '@/lib/ielts/band-math';
import {
  GENERATED_IELTS_ADVISORY_CONFIG,
  GENERATED_IELTS_LESSONS_BY_ID,
  GENERATED_IELTS_MACRO_THEMES,
  GENERATED_IELTS_MODULES,
  GENERATED_IELTS_SPIRAL_BRIDGE_LOOKUP,
} from '@/lib/ielts/generated-ielts';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type {
  CoreSpiralBridgeTarget,
  IeltsActiveTrack,
  IeltsAuthoredLessonEntry,
  IeltsBandCriterion,
  IeltsCatalogLessonItem,
  IeltsCompiledModule,
  IeltsHubCatalogData,
  IeltsLessonProgressRecord,
  IeltsSkillModuleId,
  IeltsStudentPreferences,
} from '@/types/ielts';

interface DevPreviewIeltsMemoryStore {
  preferences: IeltsStudentPreferences;
  progressByLessonId: Record<string, IeltsLessonProgressRecord>;
}

const DEV_PREVIEW_GLOBAL_KEY = '__mualim_dev_ielts_store_v1__';

export function getDevPreviewIeltsStore(): DevPreviewIeltsMemoryStore {
  const g = globalThis as Record<string, unknown>;
  const existing = g[DEV_PREVIEW_GLOBAL_KEY] as
    | DevPreviewIeltsMemoryStore
    | undefined;
  if (existing) return existing;

  const initial: DevPreviewIeltsMemoryStore = {
    preferences: buildDefaultIeltsPreferences(),
    progressByLessonId: {},
  };
  g[DEV_PREVIEW_GLOBAL_KEY] = initial;
  return initial;
}

export function buildDefaultIeltsPreferences(): IeltsStudentPreferences {
  return {
    selectedTrack: 'academic',
    targetBand: 7.5,
    triageCompletedAt: null,
    weakestCriteria: [],
  };
}

export function buildEmptyIeltsLessonProgress(
  lessonId: string,
  moduleId: IeltsSkillModuleId = 'm1'
): IeltsLessonProgressRecord {
  return {
    lessonId,
    moduleId,
    completedStages: [],
    coreMicroCheckPassed: false,
    masteryPassed: false,
    masteryScorePct: null,
    estimatedBand: null,
    masteryPayload: {},
    recallPassed: false,
    recallScorePct: null,
    milestoneAwarded: false,
    updatedAt: null,
  };
}

function isMissingIeltsTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const lower = (error.message ?? '').toLowerCase();
  return (
    lower.includes('ielts_preferences') ||
    lower.includes('ielts_lesson_progress') ||
    lower.includes('ielts_recall_items') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache')
  );
}

function parseWeakestCriteria(raw: unknown): IeltsBandCriterion[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>([
    'TA',
    'TR',
    'CC',
    'LR',
    'GRA',
    'FC',
    'P',
    'RAW_ACCURACY',
    'TIME_PACING',
    'SPELLING_WORD_LIMIT',
  ]);
  return raw.filter(
    (entry): entry is IeltsBandCriterion =>
      typeof entry === 'string' && allowed.has(entry)
  );
}

function parseMasteryPayload(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

/**
 * Server-only compiled IELTS hub catalog loader.
 * Strips rich lesson prose from the hub listing payload so /ielts stays lean.
 */
export const getIeltsHubCatalogData = cache(
  async (): Promise<IeltsHubCatalogData> => {
    let totalSkillLessons = 0;
    let authoredSkillLessons = 0;

    const leanModules: IeltsCompiledModule[] = GENERATED_IELTS_MODULES.map(
      (mod) => {
        if (!mod.lessons) {
          return mod;
        }
        const strippedLessons: IeltsCatalogLessonItem[] = mod.lessons.map(
          (item) => {
            totalSkillLessons += 1;
            if (item.isAuthored) {
              authoredSkillLessons += 1;
              // Omit heavy 5-stage content tree from Hub listing payload
              const { content: _omittedContent, ...slotWithoutContent } = item;
              void _omittedContent;
              return {
                ...slotWithoutContent,
                isAuthored: true,
              } as IeltsCatalogLessonItem;
            }
            return item;
          }
        );

        return {
          ...mod,
          lessons: strippedLessons,
        };
      }
    );

    return {
      advisoryPrerequisite: GENERATED_IELTS_ADVISORY_CONFIG,
      macroThemes: GENERATED_IELTS_MACRO_THEMES,
      modules: leanModules,
      spiralBridgeLookup: GENERATED_IELTS_SPIRAL_BRIDGE_LOOKUP,
      totalSkillLessons,
      authoredSkillLessons,
    };
  }
);

export interface IeltsLessonLookupResult {
  module: IeltsCompiledModule;
  slot: IeltsCatalogLessonItem;
  authoredLesson: IeltsAuthoredLessonEntry | null;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
}

/**
 * Server-only lookup for any IELTS skill lesson ID (authored or upcoming skeleton).
 */
export const getIeltsAuthoredLessonById = cache(
  async (lessonId: string): Promise<IeltsLessonLookupResult | null> => {
    for (const mod of GENERATED_IELTS_MODULES) {
      if (!mod.lessons) continue;
      const found = mod.lessons.find((item) => item.id === lessonId);
      if (!found) continue;

      const authored = GENERATED_IELTS_LESSONS_BY_ID[lessonId] ?? null;
      const relevantBridges: Record<string, CoreSpiralBridgeTarget> = {};

      const addBridge = (coreLessonId: string) => {
        const entry = GENERATED_IELTS_SPIRAL_BRIDGE_LOOKUP[coreLessonId];
        if (entry) {
          relevantBridges[coreLessonId] = entry;
        }
      };

      for (const b of found.spiralBridges) {
        addBridge(b.coreLessonId);
      }
      if (authored) {
        for (const b of authored.content.overview.spiralBridges) {
          addBridge(b.coreLessonId);
        }
        if (authored.content.mastery.kind === 'orientation') {
          for (const item of authored.content.mastery.triageItems) {
            addBridge(item.fallbackBridge.coreLessonId);
          }
        }
      }

      return {
        module: mod,
        slot: found,
        authoredLesson: authored,
        spiralBridgeLookup: relevantBridges,
      };
    }

    return null;
  }
);

export const getStudentIeltsPreferences = cache(
  async (): Promise<IeltsStudentPreferences> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewIeltsStore().preferences };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return buildDefaultIeltsPreferences();
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ielts_preferences')
      .select('selected_track, target_band, triage_completed_at, weakest_criteria')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      if (isMissingIeltsTableError(error)) {
        return buildDefaultIeltsPreferences();
      }
      return buildDefaultIeltsPreferences();
    }

    if (!data) {
      return buildDefaultIeltsPreferences();
    }

    const selectedTrack: IeltsActiveTrack =
      data.selected_track === 'general_training'
        ? 'general_training'
        : 'academic';

    return {
      selectedTrack,
      targetBand:
        typeof data.target_band === 'number' && Number.isFinite(data.target_band)
          ? data.target_band
          : 7.5,
      triageCompletedAt: data.triage_completed_at ?? null,
      weakestCriteria: parseWeakestCriteria(data.weakest_criteria),
    };
  }
);

export const getStudentIeltsProgressMap = cache(
  async (): Promise<Record<string, IeltsLessonProgressRecord>> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewIeltsStore().progressByLessonId };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return {};
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ielts_lesson_progress')
      .select('*')
      .eq('user_id', user.id);

    if (error || !data) {
      if (isMissingIeltsTableError(error)) {
        return {};
      }
      return {};
    }

    const map: Record<string, IeltsLessonProgressRecord> = {};
    for (const row of data) {
      map[row.lesson_id] = {
        lessonId: row.lesson_id,
        moduleId: row.module_id,
        completedStages: normalizeIeltsCompletedStages(
          row.completed_stages ?? []
        ),
        coreMicroCheckPassed: row.core_micro_check_passed,
        masteryPassed: row.mastery_passed,
        masteryScorePct: row.mastery_score_pct,
        estimatedBand: row.estimated_band,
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

export const getStudentIeltsLessonProgress = cache(
  async (
    lessonId: string,
    moduleId: IeltsSkillModuleId = 'm1'
  ): Promise<IeltsLessonProgressRecord> => {
    const map = await getStudentIeltsProgressMap();
    return map[lessonId] ?? buildEmptyIeltsLessonProgress(lessonId, moduleId);
  }
);
