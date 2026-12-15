import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CURRICULUM_BLUEPRINT } from './blueprint.ts';
import {
  curriculumUnitFileSchema,
  findForbiddenTerms,
  richLessonContentSchema,
  type CurriculumUnitFile,
} from './schema.ts';
import { lessonContentSchema } from '../src/lib/curriculum/schemas.ts';

export interface LoadAuthoredCurriculumOptions {
  unitsDir: string;
  strict20?: boolean;
  strictAll?: boolean;
}

export interface LoadedCurriculumResult {
  units: CurriculumUnitFile[];
  totalLessons: number;
  missingUnitIds: string[];
  blueprintUnitCount: number;
  blueprintLessonCount: number;
}

/**
 * Reads all authored unit JSON files present in `unitsDir` (`u1.json`..`u20.json`)
 * matched against `CURRICULUM_BLUEPRINT`, aligns each unit's `orderIndex` from
 * the authoritative 20-unit blueprint, and validates every unit and lesson with
 * `curriculumUnitFileSchema`, `lessonContentSchema`, `richLessonContentSchema`,
 * grammar answer integrity, and forbidden-term checks.
 *
 * When `strict20` is false (default), unauthored future units (`u9`..`u20`) may
 * be omitted on disk while all authored files must be 100% valid.
 * When `strict20` is true, all 20 units and 100 lessons are required on disk.
 */
export function loadAndValidateAuthoredUnits({
  unitsDir,
  strict20 = false,
  strictAll = false,
}: LoadAuthoredCurriculumOptions): LoadedCurriculumResult {
  const enforceStrictAll = strict20 || strictAll;
  const errors: string[] = [];
  const loadedUnits: CurriculumUnitFile[] = [];
  const missingUnitIds: string[] = [];
  const seenUnitIds = new Set<string>();
  const seenLessonIds = new Set<string>();
  const seenOrderIndices = new Set<number>();

  const blueprintLessonCount = CURRICULUM_BLUEPRINT.reduce(
    (sum, unit) => sum + unit.lessons.length,
    0
  );

  for (const blueprintUnit of CURRICULUM_BLUEPRINT) {
    const filePath = resolve(unitsDir, `${blueprintUnit.id}.json`);
    if (!existsSync(filePath)) {
      missingUnitIds.push(blueprintUnit.id);
      if (enforceStrictAll) {
        errors.push(
          `Missing unit file: curriculum/units/${blueprintUnit.id}.json`
        );
      }
      continue;
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(readFileSync(filePath, 'utf8'));
    } catch (parseErr) {
      errors.push(
        `Invalid JSON in curriculum/units/${blueprintUnit.id}.json: ${
          parseErr instanceof Error ? parseErr.message : String(parseErr)
        }`
      );
      continue;
    }

    const forbiddenInUnit = findForbiddenTerms(rawJson);
    if (forbiddenInUnit.length > 0) {
      errors.push(
        `Forbidden terms in ${blueprintUnit.id}.json: ${forbiddenInUnit.join(', ')}`
      );
    }

    const parsedUnit = curriculumUnitFileSchema.safeParse(rawJson);
    if (!parsedUnit.success) {
      for (const issue of parsedUnit.error.issues) {
        errors.push(
          `${blueprintUnit.id}.json [${issue.path.join('.') || 'root'}]: ${issue.message}`
        );
      }
      continue;
    }

    const unit = parsedUnit.data;

    if (unit.id !== blueprintUnit.id) {
      errors.push(
        `${blueprintUnit.id}.json has mismatched id "${unit.id}" (expected "${blueprintUnit.id}")`
      );
    }
    if (unit.stage !== blueprintUnit.stageDb) {
      errors.push(
        `${blueprintUnit.id}.json has mismatched stage "${unit.stage}" (expected "${blueprintUnit.stageDb}")`
      );
    }
    if (seenUnitIds.has(unit.id)) {
      errors.push(`Duplicate unit ID: ${unit.id}`);
    }
    seenUnitIds.add(unit.id);

    // Align orderIndex cleanly from the 20-unit blueprint so untouched u1..u8 JSON
    // files seamlessly map to their unified 20-unit sequential orderIndex.
    const alignedOrderIndex = blueprintUnit.orderIndex;
    if (seenOrderIndices.has(alignedOrderIndex)) {
      errors.push(
        `Duplicate aligned orderIndex ${alignedOrderIndex} on unit ${unit.id}`
      );
    }
    seenOrderIndices.add(alignedOrderIndex);

    if (unit.lessons.length !== blueprintUnit.lessons.length) {
      errors.push(
        `${unit.id}.json must contain exactly ${blueprintUnit.lessons.length} lessons (found ${unit.lessons.length})`
      );
    }

    const expectedLessonIds = new Set(blueprintUnit.lessons.map((l) => l.id));
    for (const lesson of unit.lessons) {
      if (!expectedLessonIds.has(lesson.id)) {
        errors.push(
          `${unit.id}.json contains unexpected lesson "${lesson.id}" not in blueprint`
        );
      }
    }

    const sortedLessons = [...unit.lessons].sort(
      (a, b) => a.orderIndex - b.orderIndex
    );

    for (const expectedLesson of blueprintUnit.lessons) {
      const found = sortedLessons.find((l) => l.id === expectedLesson.id);
      if (!found) {
        errors.push(
          `${unit.id}.json is missing expected lesson "${expectedLesson.id}"`
        );
        continue;
      }

      if (seenLessonIds.has(found.id)) {
        errors.push(`Duplicate lesson ID across curriculum: ${found.id}`);
      }
      seenLessonIds.add(found.id);

      if (found.unitId !== unit.id) {
        errors.push(
          `Lesson ${found.id} has mismatched unitId "${found.unitId}"`
        );
      }
      if (found.orderIndex !== expectedLesson.orderIndex) {
        errors.push(
          `Lesson ${found.id} has orderIndex ${found.orderIndex} (expected ${expectedLesson.orderIndex})`
        );
      }

      // Verify both backwards-compatible runtime schema and strict rich schema
      const baseParsed = lessonContentSchema.safeParse(found.content);
      if (!baseParsed.success) {
        for (const issue of baseParsed.error.issues) {
          errors.push(
            `Lesson ${found.id} failed lessonContentSchema [${issue.path.join('.')}]: ${issue.message}`
          );
        }
      }

      const richParsed = richLessonContentSchema.safeParse(found.content);
      if (!richParsed.success) {
        for (const issue of richParsed.error.issues) {
          errors.push(
            `Lesson ${found.id} failed richLessonContentSchema [${issue.path.join('.')}]: ${issue.message}`
          );
        }
      }

      // Explicit grammar answer integrity check
      for (const q of found.content.grammarQs) {
        if (!q.opts.includes(q.ans)) {
          errors.push(
            `Lesson ${found.id} grammar question ${q.id} answer "${q.ans}" is not in opts`
          );
        }
      }
    }

    loadedUnits.push({
      ...unit,
      orderIndex: alignedOrderIndex,
      lessons: sortedLessons,
    });
  }

  if (loadedUnits.length === 0) {
    errors.push('No authored unit JSON files found in curriculum/units/.');
  }

  if (enforceStrictAll) {
    if (loadedUnits.length !== CURRICULUM_BLUEPRINT.length) {
      errors.push(
        `Strict curriculum check failed: expected ${CURRICULUM_BLUEPRINT.length} valid units, found ${loadedUnits.length}`
      );
    }
    if (seenLessonIds.size !== blueprintLessonCount) {
      errors.push(
        `Strict curriculum check failed: expected ${blueprintLessonCount} unique lessons, found ${seenLessonIds.size}`
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Curriculum validation failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`
    );
  }

  loadedUnits.sort((a, b) => a.orderIndex - b.orderIndex);

  return {
    units: loadedUnits,
    totalLessons: seenLessonIds.size,
    missingUnitIds,
    blueprintUnitCount: CURRICULUM_BLUEPRINT.length,
    blueprintLessonCount,
  };
}
