import { cache } from 'react';
import { normalizeIeltsCompletedStages } from './band-math.ts';
import {
  GENERATED_IELTS_ADVISORY_CONFIG,
  GENERATED_IELTS_LESSONS_BY_ID,
  GENERATED_IELTS_M8_ENDURANCE,
  GENERATED_IELTS_MACRO_THEMES,
  GENERATED_IELTS_MODULES,
  GENERATED_IELTS_SPIRAL_BRIDGE_LOOKUP,
} from './generated-ielts.ts';
import {
  clampRecallIntervalIndex,
  normalizeIeltsErrorGenomeFamily,
  partitionIeltsRecallQueue,
  SPACED_RECALL_INTERVALS_DAYS,
} from './recall-scheduler.ts';
import { IELTS_MOCK_FORM_B_OVERRIDES } from './v2-rigor-engine.ts';
import type {
  CoreSpiralBridgeTarget,
  IeltsActiveTrack,
  IeltsAssembledListeningSection,
  IeltsAssembledMockSimulationBundle,
  IeltsAssembledReadingPassage,
  IeltsAssembledSpeakingSection,
  IeltsAssembledWritingTask1,
  IeltsAssembledWritingTask2,
  IeltsAuthoredLessonEntry,
  IeltsBandCriterion,
  IeltsCatalogLessonItem,
  IeltsCompiledModule,
  IeltsHubCatalogData,
  IeltsLessonProgressRecord,
  IeltsM8HubSummary,
  IeltsMockAttemptSummary,
  IeltsMockFormId,
  IeltsMockFormVariantPack,
  IeltsMockPaperBandKey,
  IeltsRecallMockMode,
  IeltsRecallVaultCardItem,
  IeltsSkillModuleId,
  IeltsSpiralBridgeRef,
  IeltsStudentPreferences,
  IeltsTrack,
} from '../../types/ielts.ts';

export interface DevPreviewRecallRecord {
  lessonId: string;
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: 1 | 3 | 7 | 14;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
}

interface DevPreviewIeltsMemoryStore {
  preferences: IeltsStudentPreferences;
  progressByLessonId: Record<string, IeltsLessonProgressRecord>;
  recallItemsByKey: Record<string, DevPreviewRecallRecord>;
  mockAttempts: IeltsMockAttemptSummary[];
}

const DEV_PREVIEW_GLOBAL_KEY = '__mualim_dev_ielts_store_v1__';

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function loadSupabaseServerHelpers() {
  return import('../supabase/server');
}

export function getDevPreviewIeltsStore(): DevPreviewIeltsMemoryStore {
  const g = globalThis as Record<string, unknown>;
  const existing = g[DEV_PREVIEW_GLOBAL_KEY] as
    | Partial<DevPreviewIeltsMemoryStore>
    | undefined;
  if (existing) {
    if (!existing.preferences) {
      existing.preferences = buildDefaultIeltsPreferences();
    }
    if (!existing.progressByLessonId) {
      existing.progressByLessonId = {};
    }
    if (!existing.recallItemsByKey) {
      existing.recallItemsByKey = {};
    }
    if (!Array.isArray(existing.mockAttempts)) {
      existing.mockAttempts = [];
    }
    return existing as DevPreviewIeltsMemoryStore;
  }

  const initial: DevPreviewIeltsMemoryStore = {
    preferences: buildDefaultIeltsPreferences(),
    progressByLessonId: {},
    recallItemsByKey: {},
    mockAttempts: [],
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
    lower.includes('ielts_mock_attempts') ||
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

function parsePaperBands(
  raw: unknown
): Partial<Record<IeltsMockPaperBandKey, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const allowedKeys: readonly IeltsMockPaperBandKey[] = [
    'listening',
    'reading',
    'writing',
    'writing_task1',
    'writing_task2',
    'speaking',
  ];
  const obj = raw as Record<string, unknown>;
  const result: Partial<Record<IeltsMockPaperBandKey, number>> = {};
  for (const key of allowedKeys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      result[key] = val;
    }
  }
  return result;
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
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewIeltsStore().preferences };
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const { createSupabaseServerClient, getAuthenticatedUser } =
      await loadSupabaseServerHelpers();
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
    if (!isSupabaseServerConfiguredEnv()) {
      if (process.env.NODE_ENV !== 'production') {
        return { ...getDevPreviewIeltsStore().progressByLessonId };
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

/* ============================================================================
 * Phase 6 — Module M8 Spaced Recall Vault & Mock Simulation Server Loaders
 * ========================================================================== */

const DIAGNOSTIC_SEED_LESSON_IDS = [
  { lessonId: 'ielts-m1-l1', itemIndex: 0 },
  { lessonId: 'ielts-m1-l3', itemIndex: 0 },
  { lessonId: 'ielts-m2-l1', itemIndex: 0 },
  { lessonId: 'ielts-m2-l8', itemIndex: 2 },
  { lessonId: 'ielts-m3-l1', itemIndex: 0 },
  { lessonId: 'ielts-m3-l6', itemIndex: 1 },
  { lessonId: 'ielts-m4-l1', itemIndex: 1 },
  { lessonId: 'ielts-m4-l8', itemIndex: 0 },
  { lessonId: 'ielts-m5-l1', itemIndex: 0 },
  { lessonId: 'ielts-m5-l2', itemIndex: 0 },
  { lessonId: 'ielts-m6-l1', itemIndex: 0 },
  { lessonId: 'ielts-m6-l5', itemIndex: 0 },
] as const;

async function getStudentIeltsRecallRecords(): Promise<
  DevPreviewRecallRecord[]
> {
  if (!isSupabaseServerConfiguredEnv()) {
    if (process.env.NODE_ENV !== 'production') {
      return Object.values(getDevPreviewIeltsStore().recallItemsByKey).map(
        (rec) => ({
          ...rec,
          errorGenomeTag: normalizeIeltsErrorGenomeFamily(rec.errorGenomeTag),
        })
      );
    }
    throw new Error('Supabase configuration is required in production.');
  }

  const { createSupabaseServerClient, getAuthenticatedUser } =
    await loadSupabaseServerHelpers();
  const user = await getAuthenticatedUser();
  if (!user) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('ielts_recall_items')
    .select(
      'lesson_id, item_key, error_genome_tag, interval_index, interval_days, next_due_at, last_reviewed_at, mastered'
    )
    .eq('user_id', user.id);

  if (error || !data) {
    if (isMissingIeltsTableError(error)) {
      return [];
    }
    return [];
  }

  return data.map((row) => {
    const idx = clampRecallIntervalIndex(row.interval_index);
    const days = SPACED_RECALL_INTERVALS_DAYS[idx];
    return {
      lessonId: row.lesson_id,
      itemKey: row.item_key,
      errorGenomeTag: normalizeIeltsErrorGenomeFamily(row.error_genome_tag),
      intervalIndex: idx,
      intervalDays: days,
      nextDueAt: row.next_due_at,
      lastReviewedAt: row.last_reviewed_at ?? null,
      mastered: Boolean(row.mastered),
    };
  });
}

async function getStudentIeltsMockAttempts(): Promise<
  IeltsMockAttemptSummary[]
> {
  if (!isSupabaseServerConfiguredEnv()) {
    if (process.env.NODE_ENV !== 'production') {
      return [...getDevPreviewIeltsStore().mockAttempts];
    }
    throw new Error('Supabase configuration is required in production.');
  }

  const { createSupabaseServerClient, getAuthenticatedUser } =
    await loadSupabaseServerHelpers();
  const user = await getAuthenticatedUser();
  if (!user) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('ielts_mock_attempts')
    .select(
      'id, slot_id, mode, track, overall_band, paper_bands_json, status, completed_at'
    )
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false });

  if (error || !data) {
    if (isMissingIeltsTableError(error)) {
      return [];
    }
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    slotId: row.slot_id,
    mode: row.mode as IeltsRecallMockMode,
    track: row.track as IeltsTrack,
    overallBand:
      typeof row.overall_band === 'number' && Number.isFinite(row.overall_band)
        ? row.overall_band
        : 0,
    paperBands: parsePaperBands(row.paper_bands_json),
    status: row.status === 'completed' ? 'completed' : 'in_progress',
    completedAt: row.completed_at ?? null,
  }));
}

export const getStudentIeltsM8HubSummary = cache(
  async (): Promise<IeltsM8HubSummary> => {
    const [recallRecords, mockAttempts] = await Promise.all([
      getStudentIeltsRecallRecords(),
      getStudentIeltsMockAttempts(),
    ]);

    const partitioned = partitionIeltsRecallQueue(recallRecords);
    const latestAttemptBySlotId: Record<string, IeltsMockAttemptSummary> = {};

    for (const attempt of mockAttempts) {
      if (attempt.status !== 'completed') continue;
      if (!latestAttemptBySlotId[attempt.slotId]) {
        latestAttemptBySlotId[attempt.slotId] = attempt;
      }
    }

    return {
      dueRecallCount: partitioned.dueNow.length,
      scheduledRecallCount:
        partitioned.dueNow.length + partitioned.upcoming.length,
      masteredRecallCount: partitioned.mastered.length,
      latestAttemptBySlotId,
    };
  }
);

function resolveModuleCode(
  moduleId: IeltsSkillModuleId
): 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' {
  return moduleId.toUpperCase() as 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6';
}

function hydrateRecallCardFromLesson(
  lesson: IeltsAuthoredLessonEntry,
  itemKey: string,
  meta: {
    errorGenomeTag: string;
    intervalIndex: 0 | 1 | 2 | 3;
    intervalDays: 1 | 3 | 7 | 14;
    nextDueAt: string;
    lastReviewedAt: string | null;
    mastered: boolean;
    isDiagnosticSeed: boolean;
  }
): IeltsRecallVaultCardItem | null {
  const recallItems = lesson.content.recall.retrievalItems;
  const item =
    recallItems.find((entry) => entry.id === itemKey) ?? recallItems[0];
  if (!item) return null;

  const options =
    item.options && item.options.length >= 2
      ? [...item.options]
      : [item.answer ?? item.expectedKeyPoints[0] ?? 'Confirm rule'];
  const answer = item.answer ?? item.expectedKeyPoints[0] ?? options[0] ?? '';

  return {
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    moduleCode: resolveModuleCode(lesson.moduleId),
    itemKey: item.id,
    errorGenomeTag: normalizeIeltsErrorGenomeFamily(meta.errorGenomeTag),
    intervalIndex: meta.intervalIndex,
    intervalDays: meta.intervalDays,
    nextDueAt: meta.nextDueAt,
    lastReviewedAt: meta.lastReviewedAt,
    mastered: meta.mastered,
    isDiagnosticSeed: meta.isDiagnosticSeed,
    prompt: item.prompt,
    options,
    answer,
    explanation: item.explanation,
    spiralBridges: lesson.spiralBridges,
  };
}

function assembleEnduranceListeningSections():
  | IeltsAssembledListeningSection[]
  | null {
  if (!GENERATED_IELTS_M8_ENDURANCE) return null;
  return GENERATED_IELTS_M8_ENDURANCE.listeningSections.map((sec) => ({
    lessonId: sec.id,
    title: sec.title,
    mastery: sec.mastery,
    spiralBridges: sec.spiralBridges,
  }));
}

function assembleEnduranceReadingPassages(
  track: 'academic' | 'general_training'
): IeltsAssembledReadingPassage[] | null {
  if (!GENERATED_IELTS_M8_ENDURANCE) return null;
  const source =
    track === 'academic'
      ? GENERATED_IELTS_M8_ENDURANCE.academicReadingPassages
      : GENERATED_IELTS_M8_ENDURANCE.generalTrainingReadingPassages;
  return source.map((entry) => ({
    lessonId: entry.id,
    title: entry.title,
    track: entry.track,
    mastery: entry.mastery,
    spiralBridges: entry.spiralBridges,
  }));
}

function assembleListeningSections(
  lessonIds: readonly string[]
): IeltsAssembledListeningSection[] {
  const sections: IeltsAssembledListeningSection[] = [];
  for (const lid of lessonIds) {
    const lesson = GENERATED_IELTS_LESSONS_BY_ID[lid];
    if (lesson && lesson.content.mastery.kind === 'listening') {
      sections.push({
        lessonId: lesson.id,
        title: lesson.title,
        mastery: lesson.content.mastery,
        spiralBridges: lesson.spiralBridges,
      });
    }
  }
  return sections;
}

function assembleReadingPassages(
  lessonIds: readonly string[]
): IeltsAssembledReadingPassage[] {
  const passages: IeltsAssembledReadingPassage[] = [];
  for (const lid of lessonIds) {
    const lesson = GENERATED_IELTS_LESSONS_BY_ID[lid];
    if (lesson && lesson.content.mastery.kind === 'reading') {
      passages.push({
        lessonId: lesson.id,
        title: lesson.title,
        track: lesson.track,
        mastery: lesson.content.mastery,
        spiralBridges: lesson.spiralBridges,
      });
    }
  }
  return passages;
}

function assembleWritingTask1(
  academicLessonId: string,
  gtLessonId: string
): IeltsAssembledWritingTask1 | undefined {
  const acad = GENERATED_IELTS_LESSONS_BY_ID[academicLessonId];
  const gt = GENERATED_IELTS_LESSONS_BY_ID[gtLessonId];
  if (
    !acad ||
    acad.content.mastery.kind !== 'writing_task1' ||
    !gt ||
    gt.content.mastery.kind !== 'writing_task1'
  ) {
    return undefined;
  }

  const seenBridgeKeys = new Set<string>();
  const mergedBridges: IeltsSpiralBridgeRef[] = [];
  for (const b of [...acad.spiralBridges, ...gt.spiralBridges]) {
    if (!seenBridgeKeys.has(b.coreLessonId)) {
      seenBridgeKeys.add(b.coreLessonId);
      mergedBridges.push(b);
    }
  }

  return {
    academicLessonId: acad.id,
    academicMastery: acad.content.mastery,
    gtLessonId: gt.id,
    gtMastery: gt.content.mastery,
    spiralBridges: mergedBridges,
  };
}

function assembleWritingTask2(
  lessonId: string
): IeltsAssembledWritingTask2 | undefined {
  const lesson = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!lesson || lesson.content.mastery.kind !== 'writing_task2') {
    return undefined;
  }
  return {
    lessonId: lesson.id,
    mastery: lesson.content.mastery,
    spiralBridges: lesson.spiralBridges,
  };
}

function assembleSpeakingSection(
  lessonId: string
): IeltsAssembledSpeakingSection | undefined {
  const lesson = GENERATED_IELTS_LESSONS_BY_ID[lessonId];
  if (!lesson || lesson.content.mastery.kind !== 'speaking') {
    return undefined;
  }
  return {
    lessonId: lesson.id,
    mastery: lesson.content.mastery,
    spiralBridges: lesson.spiralBridges,
  };
}

function buildFormBListeningSections(
  lessonIds: readonly string[]
): IeltsAssembledListeningSection[] {
  return assembleListeningSections(lessonIds).map((sec, idx) => ({
    ...sec,
    lessonId: `formb-${sec.lessonId}`,
    title: `Form B · Section ${idx + 1}: ${sec.title}`,
    mastery: {
      ...sec.mastery,
      questions: sec.mastery.questions.map((q) => ({
        ...q,
        id: `formb-${q.id}`,
      })),
    },
  }));
}

function buildFormBReadingPassages(
  lessonIds: readonly string[]
): IeltsAssembledReadingPassage[] {
  return assembleReadingPassages(lessonIds).map((passage, idx) => ({
    ...passage,
    lessonId: `formb-${passage.lessonId}`,
    title: `Form B · Passage ${idx + 1}: ${passage.title}`,
    mastery: {
      ...passage.mastery,
      passageTitle: `Form B · ${passage.mastery.passageTitle}`,
      questions: passage.mastery.questions.map((q) => ({
        ...q,
        id: `formb-${q.id}`,
      })),
    },
  }));
}

function buildFormBMockVariant(params: {
  slotId: string;
  writingTask1?: IeltsAssembledWritingTask1;
  writingTask2?: IeltsAssembledWritingTask2;
  speakingSection?: IeltsAssembledSpeakingSection;
}): IeltsMockFormVariantPack {
  const { slotId, writingTask1, writingTask2, speakingSection } = params;
  const ov = IELTS_MOCK_FORM_B_OVERRIDES;

  const formB: IeltsMockFormVariantPack = {};

  if (
    slotId === 'ielts-m8-s2' ||
    slotId === 'ielts-m8-s3' ||
    slotId === 'ielts-m8-s4'
  ) {
    formB.listeningSections = buildFormBListeningSections([
      'ielts-m5-l6',
      'ielts-m5-l4',
      'ielts-m5-l2',
      'ielts-m5-l3',
    ]);
  }

  if (slotId === 'ielts-m8-s2' || slotId === 'ielts-m8-s5') {
    formB.readingPassages = buildFormBReadingPassages([
      'ielts-m2-l2',
      'ielts-m2-l4',
      'ielts-m2-l6',
    ]);
  }

  if (slotId === 'ielts-m8-s3') {
    formB.readingPassages = buildFormBReadingPassages([
      'ielts-m2-l9',
      'ielts-m2-l8',
      'ielts-m2-l7',
    ]);
  }

  if (slotId === 'ielts-m8-s5') {
    formB.gtReadingPassages = buildFormBReadingPassages([
      'ielts-m2-l9',
      'ielts-m2-l8',
      'ielts-m2-l7',
    ]);
  }

  if (writingTask1) {
    formB.writingTask1 = {
      ...writingTask1,
      academicMastery: {
        ...writingTask1.academicMastery,
        prompt: ov.academicTask1Prompt,
        requiredOverviewTrends: ov.academicTask1RequiredOverviewTrends,
        band8ModelResponse: ov.academicTask1ModelResponse,
      },
      gtMastery: {
        ...writingTask1.gtMastery,
        prompt: ov.gtTask1Prompt,
        letterBullets: ov.gtTask1Bullets,
        band8ModelResponse: ov.gtTask1ModelResponse,
      },
    };
  }

  if (writingTask2) {
    formB.writingTask2 = {
      ...writingTask2,
      mastery: {
        ...writingTask2.mastery,
        prompt: ov.task2Prompt,
        copiedPromptPhrasesToDiscount: ov.task2CopiedPhrases,
        band8ModelEssay: ov.task2ModelEssay,
      },
    };
  }

  if (speakingSection) {
    formB.speakingSection = {
      ...speakingSection,
      mastery: {
        ...speakingSection.mastery,
        part1Questions: ov.speakingPart1Questions,
        cueCard: speakingSection.mastery.cueCard
          ? {
              ...speakingSection.mastery.cueCard,
              topicPrompt: ov.speakingPart2Topic,
              bulletPrompts: ov.speakingPart2Bullets,
            }
          : {
              topicPrompt: ov.speakingPart2Topic,
              bulletPrompts: ov.speakingPart2Bullets,
              prepSeconds: 60,
              speakSeconds: 120,
              modelTemporalSpineNotes: [
                'Setting: Introduce the mentor and why the skill became essential.',
                'Practice: Explain the initial mistake and deliberate routine.',
                'Application: Show how that skill creates measurable results today.',
              ],
            },
        part3FollowUps: ov.speakingPart3Questions,
      },
    };
  }

  return formB;
}

function collectSpiralBridgesForBundle(
  bundleParts: {
    queuedVaultItems?: IeltsRecallVaultCardItem[];
    diagnosticSeedItems?: IeltsRecallVaultCardItem[];
    listeningSections?: IeltsAssembledListeningSection[];
    readingPassages?: IeltsAssembledReadingPassage[];
    gtReadingPassages?: IeltsAssembledReadingPassage[];
    writingTask1?: IeltsAssembledWritingTask1;
    writingTask2?: IeltsAssembledWritingTask2;
    speakingSection?: IeltsAssembledSpeakingSection;
  }
): Record<string, CoreSpiralBridgeTarget> {
  const lookup: Record<string, CoreSpiralBridgeTarget> = {};
  const addList = (bridges?: readonly IeltsSpiralBridgeRef[]) => {
    if (!bridges) return;
    for (const b of bridges) {
      const target = GENERATED_IELTS_SPIRAL_BRIDGE_LOOKUP[b.coreLessonId];
      if (target) {
        lookup[b.coreLessonId] = target;
      }
    }
  };

  for (const item of bundleParts.queuedVaultItems ?? []) {
    addList(item.spiralBridges);
  }
  for (const item of bundleParts.diagnosticSeedItems ?? []) {
    addList(item.spiralBridges);
  }
  for (const sec of bundleParts.listeningSections ?? []) {
    addList(sec.spiralBridges);
  }
  for (const p of bundleParts.readingPassages ?? []) {
    addList(p.spiralBridges);
  }
  for (const p of bundleParts.gtReadingPassages ?? []) {
    addList(p.spiralBridges);
  }
  addList(bundleParts.writingTask1?.spiralBridges);
  addList(bundleParts.writingTask2?.spiralBridges);
  addList(bundleParts.speakingSection?.spiralBridges);

  return lookup;
}

/**
 * Server-only M8 simulation assembler for all 7 blueprint slots (ielts-m8-s1..s7).
 * Keeps generated-ielts.ts strictly on the server while sending a serializable
 * bundle down to IeltsRecallVaultClient or IeltsMockSimulatorClient.
 */
export async function getIeltsSimulationBundleBySlotId(
  slotId: string,
  preferredTrack?: IeltsActiveTrack
): Promise<IeltsAssembledMockSimulationBundle | null> {
  const m8Module = GENERATED_IELTS_MODULES.find((mod) => mod.id === 'm8');
  const slot = m8Module?.mockSimulations?.find((sim) => sim.id === slotId);
  if (!slot) return null;

  const [prefs, m8Summary] = await Promise.all([
    preferredTrack ? Promise.resolve(null) : getStudentIeltsPreferences(),
    getStudentIeltsM8HubSummary(),
  ]);

  const effectiveTrack: IeltsActiveTrack =
    slot.track === 'academic'
      ? 'academic'
      : slot.track === 'general_training'
        ? 'general_training'
        : (preferredTrack ?? prefs?.selectedTrack ?? 'academic');

  const latestAttempt = m8Summary.latestAttemptBySlotId[slotId] ?? null;

  if (slotId === 'ielts-m8-s1') {
    const rawRecallRecords = await getStudentIeltsRecallRecords();
    const queuedVaultItems: IeltsRecallVaultCardItem[] = [];
    for (const rec of rawRecallRecords) {
      const lesson = GENERATED_IELTS_LESSONS_BY_ID[rec.lessonId];
      if (!lesson) continue;
      const card = hydrateRecallCardFromLesson(lesson, rec.itemKey, {
        errorGenomeTag: rec.errorGenomeTag,
        intervalIndex: rec.intervalIndex,
        intervalDays: rec.intervalDays,
        nextDueAt: rec.nextDueAt,
        lastReviewedAt: rec.lastReviewedAt,
        mastered: rec.mastered,
        isDiagnosticSeed: false,
      });
      if (card) queuedVaultItems.push(card);
    }

    const diagnosticSeedItems: IeltsRecallVaultCardItem[] = [];
    for (const seed of DIAGNOSTIC_SEED_LESSON_IDS) {
      const lesson = GENERATED_IELTS_LESSONS_BY_ID[seed.lessonId];
      if (!lesson) continue;
      const recallItems = lesson.content.recall.retrievalItems;
      const targetItem =
        recallItems[seed.itemIndex] ??
        recallItems.find(
          (item) => item.options && item.options.length >= 2 && item.answer
        ) ??
        recallItems[0];
      if (!targetItem) continue;
      const rawTag =
        lesson.content.recall.errorGenomeTags[seed.itemIndex] ??
        lesson.content.recall.errorGenomeTags[0] ??
        'eg_pacing_weight_misallocation';
      const card = hydrateRecallCardFromLesson(lesson, targetItem.id, {
        errorGenomeTag: normalizeIeltsErrorGenomeFamily(rawTag),
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: new Date(0).toISOString(),
        lastReviewedAt: null,
        mastered: false,
        isDiagnosticSeed: true,
      });
      if (card) diagnosticSeedItems.push(card);
    }

    const spiralBridgeLookup = collectSpiralBridgesForBundle({
      queuedVaultItems,
      diagnosticSeedItems,
    });

    return {
      slot,
      effectiveTrack,
      spiralBridgeLookup,
      latestAttempt,
      queuedVaultItems,
      diagnosticSeedItems,
    };
  }

  let listeningSections: IeltsAssembledListeningSection[] | undefined;
  let readingPassages: IeltsAssembledReadingPassage[] | undefined;
  let gtReadingPassages: IeltsAssembledReadingPassage[] | undefined;
  let writingTask1: IeltsAssembledWritingTask1 | undefined;
  let writingTask2: IeltsAssembledWritingTask2 | undefined;
  let speakingSection: IeltsAssembledSpeakingSection | undefined;

  switch (slotId) {
    case 'ielts-m8-s2':
      listeningSections =
        assembleEnduranceListeningSections() ??
        assembleListeningSections([
          'ielts-m5-l1',
          'ielts-m5-l2',
          'ielts-m5-l3',
          'ielts-m5-l5',
        ]);
      readingPassages =
        assembleEnduranceReadingPassages('academic') ??
        assembleReadingPassages(['ielts-m2-l1', 'ielts-m2-l3', 'ielts-m2-l5']);
      writingTask1 = assembleWritingTask1('ielts-m3-l3', 'ielts-m3-l6');
      writingTask2 = assembleWritingTask2('ielts-m4-l3');
      speakingSection = assembleSpeakingSection('ielts-m6-l6');
      break;

    case 'ielts-m8-s3':
      listeningSections =
        assembleEnduranceListeningSections() ??
        assembleListeningSections([
          'ielts-m5-l1',
          'ielts-m5-l2',
          'ielts-m5-l3',
          'ielts-m5-l5',
        ]);
      readingPassages =
        assembleEnduranceReadingPassages('general_training') ??
        assembleReadingPassages(['ielts-m2-l8', 'ielts-m2-l9', 'ielts-m2-l4']);
      writingTask1 = assembleWritingTask1('ielts-m3-l3', 'ielts-m3-l6');
      writingTask2 = assembleWritingTask2('ielts-m4-l4');
      speakingSection = assembleSpeakingSection('ielts-m6-l6');
      break;

    case 'ielts-m8-s4':
      listeningSections =
        assembleEnduranceListeningSections() ??
        assembleListeningSections([
          'ielts-m5-l1',
          'ielts-m5-l2',
          'ielts-m5-l4',
          'ielts-m5-l5',
        ]);
      break;

    case 'ielts-m8-s5':
      readingPassages =
        assembleEnduranceReadingPassages('academic') ??
        assembleReadingPassages(['ielts-m2-l2', 'ielts-m2-l5', 'ielts-m2-l7']);
      gtReadingPassages =
        assembleEnduranceReadingPassages('general_training') ??
        assembleReadingPassages(['ielts-m2-l8', 'ielts-m2-l9', 'ielts-m2-l7']);
      break;

    case 'ielts-m8-s6':
      writingTask1 = assembleWritingTask1('ielts-m3-l2', 'ielts-m3-l7');
      writingTask2 = assembleWritingTask2('ielts-m4-l5');
      break;

    case 'ielts-m8-s7':
      speakingSection = assembleSpeakingSection('ielts-m6-l6');
      break;

    default:
      return null;
  }

  const formB = buildFormBMockVariant({
    slotId,
    writingTask1,
    writingTask2,
    speakingSection,
  });

  const defaultFormId: IeltsMockFormId = 'form_a';

  const spiralBridgeLookup = collectSpiralBridgesForBundle({
    listeningSections,
    readingPassages,
    gtReadingPassages,
    writingTask1,
    writingTask2,
    speakingSection,
  });

  return {
    slot,
    effectiveTrack,
    spiralBridgeLookup,
    latestAttempt,
    defaultFormId,
    listeningSections,
    readingPassages,
    gtReadingPassages,
    writingTask1,
    writingTask2,
    speakingSection,
    formB,
  };
}
