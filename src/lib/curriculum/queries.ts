import { unstable_cache } from 'next/cache';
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
  type CurriculumUnit,
  type LessonContent,
  type VocabItem,
} from '@/types/domain';

export { lessonContentSchema, vocabItemSchema };

type UnitRow = Database['public']['Tables']['units']['Row'];
type LessonRow = Database['public']['Tables']['lessons']['Row'];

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

function mapRowsToUnits(
  unitRows: readonly UnitRow[],
  lessonRows: readonly LessonRow[]
): CurriculumUnit[] {
  const lessonsByUnit = new Map<string, CurriculumLesson[]>();

  for (const row of lessonRows) {
    const mapped: CurriculumLesson = {
      id: row.id,
      unitId: row.unit_id,
      orderIndex: row.order_index,
      title: row.title,
      lessonType: row.lesson_type,
      totalMin: row.total_min,
      speakingMin: row.speaking_min,
      content: parseLessonContent(row.content_json, row.id),
    };
    const list = lessonsByUnit.get(row.unit_id) ?? [];
    list.push(mapped);
    lessonsByUnit.set(row.unit_id, list);
  }

  for (const list of lessonsByUnit.values()) {
    list.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  return [...unitRows]
    .sort((a, b) => a.order_index - b.order_index)
    .map((unitRow) => ({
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
      lessons: lessonsByUnit.get(unitRow.id) ?? [],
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

const getCachedAllUnitsWithLessons = unstable_cache(
  async (): Promise<CurriculumUnit[]> => fetchCurriculumFromServiceRole(),
  ['curriculum-all-units-v2'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

const getCachedUnitById = unstable_cache(
  async (unitId: string): Promise<CurriculumUnit | null> => {
    const units = await fetchCurriculumFromServiceRole();
    return units.find((u) => u.id === unitId) ?? null;
  },
  ['curriculum-unit-by-id-v2'],
  {
    revalidate: 3600,
    tags: ['curriculum'],
  }
);

const getCachedLessonById = unstable_cache(
  async (
    lessonId: string
  ): Promise<{ unit: CurriculumUnit; lesson: CurriculumLesson } | null> => {
    const units = await fetchCurriculumFromServiceRole();
    for (const unit of units) {
      const lesson = unit.lessons.find((l) => l.id === lessonId);
      if (lesson) {
        return { unit, lesson };
      }
    }
    return null;
  },
  ['curriculum-lesson-by-id-v2'],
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
 * Cached static curriculum read shared across all concurrent students.
 * Falls back to static seed data ONLY when Supabase is unconfigured in non-production.
 */
export async function getAllUnitsWithLessons(): Promise<CurriculumUnit[]> {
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

export async function getUnitById(
  unitId: string
): Promise<CurriculumUnit | null> {
  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      return FALLBACK_CURRICULUM_UNITS.find((u) => u.id === unitId) ?? null;
    }
    throw new Error('Supabase configuration is required in production.');
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    if (process.env.NODE_ENV !== 'production') {
      const units = await fetchCurriculumFromServiceRole();
      return units.find((u) => u.id === unitId) ?? null;
    }
    return getCachedUnitById(unitId);
  }

  const units = await fetchCurriculumFromRequestClient();
  return units.find((u) => u.id === unitId) ?? null;
}

export async function getLessonById(
  lessonId: string
): Promise<{ unit: CurriculumUnit; lesson: CurriculumLesson } | null> {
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
      const units = await fetchCurriculumFromServiceRole();
      for (const unit of units) {
        const lesson = unit.lessons.find((l) => l.id === lessonId);
        if (lesson) return { unit, lesson };
      }
      return null;
    }
    return getCachedLessonById(lessonId);
  }

  const units = await fetchCurriculumFromRequestClient();
  for (const unit of units) {
    const lesson = unit.lessons.find((l) => l.id === lessonId);
    if (lesson) return { unit, lesson };
  }
  return null;
}
