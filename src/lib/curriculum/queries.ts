import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { z } from 'zod';
import { FALLBACK_CURRICULUM_UNITS } from '@/lib/curriculum/fallback-data';
import {
  lessonContentSchema,
  vocabItemSchema,
} from '@/lib/curriculum/schemas';
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Database, Json } from '@/types/database';
import {
  toDisplayStage,
  type CurriculumLesson,
  type CurriculumLessonMetadata,
  type CurriculumUnit,
  type CurriculumUnitMetadata,
  type LessonContent,
  type VocabItem,
} from '@/types/domain';

export { lessonContentSchema, vocabItemSchema };

type UnitRow = Database['public']['Tables']['units']['Row'];
type LessonRow = Database['public']['Tables']['lessons']['Row'];
type LessonMetadataRow = Omit<LessonRow, 'content_json'>;
type CurriculumSupabaseClient =
  | Awaited<ReturnType<typeof createSupabaseServerClient>>
  | ReturnType<typeof createSupabaseServiceRoleClient>;

function parseObjectives(json: Json): string[] {
  const parsed = z.array(z.string()).safeParse(json);
  return parsed.success ? parsed.data : [];
}

function parseVocab(json: Json): VocabItem[] {
  const parsed = z.array(vocabItemSchema).safeParse(json);
  return parsed.success ? parsed.data : [];
}

function parseLessonContent(json: Json, fallbackId: string): LessonContent {
  const parsed = lessonContentSchema.safeParse(json);
  if (parsed.success) {
    return parsed.data;
  }

  console.warn(
    '[curriculum] Lesson content_json failed schema validation; falling back to static content',
    {
      lessonId: fallbackId,
      issueCount: parsed.error.issues.length,
    }
  );

  for (const unit of FALLBACK_CURRICULUM_UNITS) {
    const match = unit.lessons.find((l) => l.id === fallbackId);
    if (match) return match.content;
  }

  return FALLBACK_CURRICULUM_UNITS[3]!.lessons[1]!.content;
}

function mapLessonMetadataRow(
  row: LessonMetadataRow
): CurriculumLessonMetadata {
  return {
    id: row.id,
    unitId: row.unit_id,
    orderIndex: row.order_index,
    title: row.title,
    lessonType: row.lesson_type,
    totalMin: row.total_min,
    speakingMin: row.speaking_min,
  };
}

function mapLessonRow(row: LessonRow): CurriculumLesson {
  return {
    ...mapLessonMetadataRow(row),
    content: parseLessonContent(row.content_json, row.id),
  };
}

function mapUnitRow(
  unitRow: UnitRow,
  lessons: CurriculumLesson[]
): CurriculumUnit;
function mapUnitRow(
  unitRow: UnitRow,
  lessons: CurriculumLessonMetadata[]
): CurriculumUnitMetadata;
function mapUnitRow(
  unitRow: UnitRow,
  lessons: CurriculumLessonMetadata[]
): CurriculumUnitMetadata {
  return {
    id: unitRow.id,
    orderIndex: unitRow.order_index,
    stage: toDisplayStage(unitRow.stage),
    title: unitRow.title,
    focusSkills: unitRow.focus_skills,
    summary: unitRow.summary,
    whyItMatters: unitRow.why_it_matters,
    speakingTargetMin: unitRow.speaking_target_min,
    objectives: parseObjectives(unitRow.objectives),
    vocab: parseVocab(unitRow.vocab_json),
    requiresCheckpoint: unitRow.requires_checkpoint,
    lessons,
  };
}

function mapRowsToUnits(
  unitRows: readonly UnitRow[],
  lessonRows: readonly LessonRow[]
): CurriculumUnit[] {
  const lessonsByUnit = new Map<string, CurriculumLesson[]>();

  for (const row of lessonRows) {
    const mapped = mapLessonRow(row);
    const list = lessonsByUnit.get(row.unit_id) ?? [];
    list.push(mapped);
    lessonsByUnit.set(row.unit_id, list);
  }

  for (const list of lessonsByUnit.values()) {
    list.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  return [...unitRows]
    .sort((a, b) => a.order_index - b.order_index)
    .map((unitRow) => mapUnitRow(unitRow, lessonsByUnit.get(unitRow.id) ?? []));
}

function toFallbackUnitsMetadata(): CurriculumUnitMetadata[] {
  return FALLBACK_CURRICULUM_UNITS.map((unit) => ({
    id: unit.id,
    orderIndex: unit.orderIndex,
    stage: unit.stage,
    title: unit.title,
    focusSkills: unit.focusSkills,
    summary: unit.summary,
    whyItMatters: unit.whyItMatters,
    speakingTargetMin: unit.speakingTargetMin,
    objectives: unit.objectives,
    vocab: unit.vocab,
    requiresCheckpoint: unit.requiresCheckpoint,
    lessons: unit.lessons.map((lesson) => ({
      id: lesson.id,
      unitId: lesson.unitId,
      orderIndex: lesson.orderIndex,
      title: lesson.title,
      lessonType: lesson.lessonType,
      totalMin: lesson.totalMin,
      speakingMin: lesson.speakingMin,
      grammarQuestionCount: lesson.content.grammarQs.length,
    })),
  }));
}

async function fetchCurriculumFromServiceRole(): Promise<CurriculumUnit[]> {
  const supabase = createSupabaseServiceRoleClient();
  const [unitsRes, lessonsRes] = await Promise.all([
    supabase.from('units').select('*').order('order_index', { ascending: true }),
    supabase
      .from('lessons')
      .select('*')
      .order('order_index', { ascending: true }),
  ]);

  if (unitsRes.error || lessonsRes.error) {
    throw new Error('Failed to load static curriculum from Supabase.');
  }

  if (!unitsRes.data || unitsRes.data.length === 0) {
    if (process.env.NODE_ENV !== 'production') {
      return FALLBACK_CURRICULUM_UNITS;
    }
    return [];
  }

  return mapRowsToUnits(unitsRes.data, lessonsRes.data ?? []);
}

/**
 * Lightweight curriculum metadata read: selects units + lesson metadata columns
 * WITHOUT `content_json` (~40 KB instead of ~1 MB).
 */
async function fetchUnitsMetadata(
  supabase: CurriculumSupabaseClient
): Promise<CurriculumUnitMetadata[]> {
  const { data, error } = await supabase
    .from('units')
    .select(
      'id, order_index, stage, title, focus_skills, summary, why_it_matters, speaking_target_min, objectives, vocab_json, requires_checkpoint, lessons(id, unit_id, order_index, title, lesson_type, total_min, speaking_min)'
    )
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error('Failed to load curriculum metadata from Supabase.');
  }

  if (!data || data.length === 0) {
    if (process.env.NODE_ENV !== 'production') {
      return toFallbackUnitsMetadata();
    }
    return [];
  }

  return [...data]
    .sort((a, b) => a.order_index - b.order_index)
    .map((unitRow) => {
      const rawLessons = Array.isArray(unitRow.lessons)
        ? unitRow.lessons
        : unitRow.lessons
          ? [unitRow.lessons]
          : [];
      const lessons = rawLessons
        .map(mapLessonMetadataRow)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      return mapUnitRow(unitRow, lessons);
    });
}

/**
 * Targeted single-unit query: fetches ONLY the requested unit + its lessons.
 */
async function fetchUnitById(
  supabase: CurriculumSupabaseClient,
  unitId: string
): Promise<CurriculumUnit | null> {
  const { data, error } = await supabase
    .from('units')
    .select('*, lessons(*)')
    .eq('id', unitId)
    .maybeSingle();

  if (error) {
    throw new Error('Failed to load curriculum unit from Supabase.');
  }

  if (!data) {
    if (process.env.NODE_ENV !== 'production') {
      return FALLBACK_CURRICULUM_UNITS.find((u) => u.id === unitId) ?? null;
    }
    return null;
  }

  const rawLessons = Array.isArray(data.lessons)
    ? data.lessons
    : data.lessons
      ? [data.lessons]
      : [];
  const lessons = rawLessons
    .map(mapLessonRow)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  return mapUnitRow(data, lessons);
}

/**
 * Targeted single-lesson query: fetches ONLY the requested lesson row + its
 * parent unit row instead of downloading all 100 lessons.
 */
async function fetchLessonById(
  supabase: CurriculumSupabaseClient,
  lessonId: string
): Promise<{ unit: CurriculumUnit; lesson: CurriculumLesson } | null> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*, units(*)')
    .eq('id', lessonId)
    .maybeSingle();

  if (error) {
    throw new Error('Failed to load curriculum lesson from Supabase.');
  }

  if (!data) {
    if (process.env.NODE_ENV !== 'production') {
      for (const unit of FALLBACK_CURRICULUM_UNITS) {
        const lesson = unit.lessons.find((l) => l.id === lessonId);
        if (lesson) return { unit, lesson };
      }
    }
    return null;
  }

  const rawUnit = data.units;
  const unitRow = Array.isArray(rawUnit) ? (rawUnit[0] ?? null) : rawUnit;
  if (!unitRow) {
    return null;
  }

  const lesson = mapLessonRow(data);
  const unit = mapUnitRow(unitRow, [lesson]);
  return { unit, lesson };
}

const getCachedAllUnitsMetadata = unstable_cache(
  async (): Promise<CurriculumUnitMetadata[]> =>
    fetchUnitsMetadata(createSupabaseServiceRoleClient()),
  ['curriculum-all-units-metadata-v1'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

const getCachedAllUnitsWithLessons = unstable_cache(
  async (): Promise<CurriculumUnit[]> => fetchCurriculumFromServiceRole(),
  ['curriculum-all-units-v2'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

const getCachedUnitById = unstable_cache(
  async (unitId: string): Promise<CurriculumUnit | null> =>
    fetchUnitById(createSupabaseServiceRoleClient(), unitId),
  ['curriculum-unit-by-id-v3'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

const getCachedLessonById = unstable_cache(
  async (
    lessonId: string
  ): Promise<{ unit: CurriculumUnit; lesson: CurriculumLesson } | null> =>
    fetchLessonById(createSupabaseServiceRoleClient(), lessonId),
  ['curriculum-lesson-by-id-v3'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

async function fetchCurriculumFromRequestClient(): Promise<CurriculumUnit[]> {
  const supabase = await createSupabaseServerClient();
  const [unitsRes, lessonsRes] = await Promise.all([
    supabase.from('units').select('*').order('order_index', { ascending: true }),
    supabase
      .from('lessons')
      .select('*')
      .order('order_index', { ascending: true }),
  ]);

  if (unitsRes.error || lessonsRes.error) {
    throw new Error('Failed to load curriculum from Supabase.');
  }

  return mapRowsToUnits(unitsRes.data ?? [], lessonsRes.data ?? []);
}

/**
 * Cached lightweight curriculum metadata read (omits lesson `content_json`).
 * Shared across concurrent students via `unstable_cache` (1h, tag 'curriculum')
 * and deduplicated within each server render via `React.cache()`.
 */
export const getAllUnitsMetadata = cache(
  async (): Promise<CurriculumUnitMetadata[]> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return toFallbackUnitsMetadata();
      }
      throw new Error('Supabase configuration is required in production.');
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      if (process.env.NODE_ENV !== 'production') {
        return fetchUnitsMetadata(createSupabaseServiceRoleClient());
      }
      return getCachedAllUnitsMetadata();
    }

    return fetchUnitsMetadata(await createSupabaseServerClient());
  }
);

/**
 * Cached static curriculum read shared across all concurrent students.
 * Falls back to static seed data ONLY when Supabase is unconfigured in non-production.
 */
export const getAllUnitsWithLessons = cache(
  async (): Promise<CurriculumUnit[]> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return FALLBACK_CURRICULUM_UNITS;
      }
      throw new Error('Supabase configuration is required in production.');
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      if (process.env.NODE_ENV !== 'production') {
        return fetchCurriculumFromServiceRole();
      }
      return getCachedAllUnitsWithLessons();
    }

    return fetchCurriculumFromRequestClient();
  }
);

export const getUnitById = cache(
  async (unitId: string): Promise<CurriculumUnit | null> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return FALLBACK_CURRICULUM_UNITS.find((u) => u.id === unitId) ?? null;
      }
      throw new Error('Supabase configuration is required in production.');
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      if (process.env.NODE_ENV !== 'production') {
        return fetchUnitById(createSupabaseServiceRoleClient(), unitId);
      }
      return getCachedUnitById(unitId);
    }

    return fetchUnitById(await createSupabaseServerClient(), unitId);
  }
);

export const getLessonById = cache(
  async (
    lessonId: string
  ): Promise<{ unit: CurriculumUnit; lesson: CurriculumLesson } | null> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        for (const unit of FALLBACK_CURRICULUM_UNITS) {
          const lesson = unit.lessons.find((l) => l.id === lessonId);
          if (lesson) return { unit, lesson };
        }
        return null;
      }
      throw new Error('Supabase configuration is required in production.');
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      if (process.env.NODE_ENV !== 'production') {
        return fetchLessonById(createSupabaseServiceRoleClient(), lessonId);
      }
      return getCachedLessonById(lessonId);
    }

    return fetchLessonById(await createSupabaseServerClient(), lessonId);
  }
);
