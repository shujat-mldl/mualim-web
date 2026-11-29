import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CURRICULUM_BLUEPRINT,
  PARTNER_SCHOOL_SEED,
} from '../curriculum/blueprint.ts';
import {
  curriculumUnitFileSchema,
  findForbiddenTerms,
  richLessonContentSchema,
  type CurriculumUnitFile,
} from '../curriculum/schema.ts';
import { lessonContentSchema } from '../src/lib/curriculum/schemas.ts';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '..');
const UNITS_DIR = resolve(ROOT_DIR, 'curriculum', 'units');
const SEED_SQL_PATH = resolve(ROOT_DIR, 'supabase', 'seed.sql');

function sqlString(value: string): string {
  const clean = value.replace(/\u0000/g, '');
  return `'${clean.replace(/'/g, "''")}'`;
}

function sqlJsonb(value: unknown, pretty = false): string {
  const serialized = pretty
    ? JSON.stringify(value, null, 2)
    : JSON.stringify(value);
  const clean = serialized.replace(/\u0000/g, '');
  const escaped = clean.replace(/'/g, "''");
  if (!pretty) {
    return `'${escaped}'::jsonb`;
  }
  const indented = escaped
    .split('\n')
    .map((line, index) => (index === 0 ? line : `    ${line}`))
    .join('\n');
  return `'${indented}'::jsonb`;
}

function loadAndValidateAllUnits(): CurriculumUnitFile[] {
  const errors: string[] = [];
  const loadedUnits: CurriculumUnitFile[] = [];
  const seenUnitIds = new Set<string>();
  const seenLessonIds = new Set<string>();

  for (const blueprintUnit of CURRICULUM_BLUEPRINT) {
    const filePath = resolve(UNITS_DIR, `${blueprintUnit.id}.json`);
    if (!existsSync(filePath)) {
      errors.push(`Missing unit file: curriculum/units/${blueprintUnit.id}.json`);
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
    if (seenUnitIds.has(unit.id)) {
      errors.push(`Duplicate unit ID: ${unit.id}`);
    }
    seenUnitIds.add(unit.id);

    if (unit.lessons.length !== 5) {
      errors.push(
        `${unit.id}.json must contain exactly 5 lessons (found ${unit.lessons.length})`
      );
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
      lessons: sortedLessons,
    });
  }

  if (loadedUnits.length !== 8) {
    errors.push(`Expected 8 valid units, found ${loadedUnits.length}`);
  }
  if (seenLessonIds.size !== 40) {
    errors.push(`Expected 40 unique lessons, found ${seenLessonIds.size}`);
  }

  if (errors.length > 0) {
    throw new Error(
      `Curriculum validation failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`
    );
  }

  return loadedUnits.sort((a, b) => a.orderIndex - b.orderIndex);
}

function compileSeedSql(units: readonly CurriculumUnitFile[]): string {
  const unitValuesSql = units
    .map((unit) => {
      return [
        '  (',
        `    ${sqlString(unit.id)},`,
        `    ${unit.orderIndex},`,
        `    ${sqlString(unit.stage)},`,
        `    ${sqlString(unit.title)},`,
        `    ${sqlString(unit.focusSkills)},`,
        `    ${sqlString(unit.summary)},`,
        `    ${sqlString(unit.whyItMatters)},`,
        `    ${unit.speakingTargetMin},`,
        `    ${sqlJsonb(unit.objectives, true)},`,
        `    ${sqlJsonb(unit.vocab, false)},`,
        `    ${unit.requiresCheckpoint ? 'true' : 'false'}`,
        '  )',
      ].join('\n');
    })
    .join(',\n');

  const allLessons = units.flatMap((u) => u.lessons);
  const lessonValuesSql = allLessons
    .map((lesson) => {
      return [
        '  (',
        `    ${sqlString(lesson.id)},`,
        `    ${sqlString(lesson.unitId)},`,
        `    ${lesson.orderIndex},`,
        `    ${sqlString(lesson.title)},`,
        `    ${sqlString(lesson.lessonType)},`,
        `    ${lesson.totalMin},`,
        `    ${lesson.speakingMin},`,
        `    ${sqlJsonb(lesson.content, true)}`,
        '  )',
      ].join('\n');
    })
    .join(',\n');

  const sql = `-- Mualim — Idempotent Curriculum & Partner School Seed (Compiled from curriculum/units/u1.json..u8.json)
-- Unified, grade-agnostic progression: Foundation -> Developing -> Intermediate -> Advanced
-- 8 Units x 5 Rich Lessons = 40 Lessons. Safe to re-run repeatedly (ON CONFLICT ... DO UPDATE).
-- Generated by scripts/compile-seed.ts — do not hand-edit; edit JSON files and run \`npm run curriculum:compile\`.

-- ============================================================================
-- 1. Partner School
-- ============================================================================
INSERT INTO public.schools (code, name, city, shared_lab_timeout_sec)
VALUES (${sqlString(PARTNER_SCHOOL_SEED.code)}, ${sqlString(PARTNER_SCHOOL_SEED.name)}, ${sqlString(PARTNER_SCHOOL_SEED.city)}, ${PARTNER_SCHOOL_SEED.sharedLabTimeoutSec})
ON CONFLICT (code) DO UPDATE
SET
  name = EXCLUDED.name,
  city = EXCLUDED.city,
  shared_lab_timeout_sec = EXCLUDED.shared_lab_timeout_sec;

-- ============================================================================
-- 2. Eight Unified Proficiency Units (u1 - u8)
-- ============================================================================
INSERT INTO public.units (
  id,
  order_index,
  stage,
  title,
  focus_skills,
  summary,
  why_it_matters,
  speaking_target_min,
  objectives,
  vocab_json,
  requires_checkpoint
)
VALUES
${unitValuesSql}
ON CONFLICT (id) DO UPDATE
SET
  order_index = EXCLUDED.order_index,
  stage = EXCLUDED.stage,
  title = EXCLUDED.title,
  focus_skills = EXCLUDED.focus_skills,
  summary = EXCLUDED.summary,
  why_it_matters = EXCLUDED.why_it_matters,
  speaking_target_min = EXCLUDED.speaking_target_min,
  objectives = EXCLUDED.objectives,
  vocab_json = EXCLUDED.vocab_json,
  requires_checkpoint = EXCLUDED.requires_checkpoint;

-- ============================================================================
-- 3. Forty Rich Lessons (u1-l1 through u8-l5) With Complete 5-Step Payloads
-- ============================================================================
INSERT INTO public.lessons (
  id,
  unit_id,
  order_index,
  title,
  lesson_type,
  total_min,
  speaking_min,
  content_json
)
VALUES
${lessonValuesSql}
ON CONFLICT (id) DO UPDATE
SET
  unit_id = EXCLUDED.unit_id,
  order_index = EXCLUDED.order_index,
  title = EXCLUDED.title,
  lesson_type = EXCLUDED.lesson_type,
  total_min = EXCLUDED.total_min,
  speaking_min = EXCLUDED.speaking_min,
  content_json = EXCLUDED.content_json;
`;

  const forbiddenInSql = findForbiddenTerms(sql);
  if (forbiddenInSql.length > 0) {
    throw new Error(
      `Compiled SQL contains forbidden exam-board/grade terms: ${forbiddenInSql.join(', ')}`
    );
  }

  return sql;
}

function main(): void {
  const args = new Set(process.argv.slice(2));
  const checkOnly = args.has('--check-only');

  for (const arg of args) {
    if (arg !== '--check-only') {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  const units = loadAndValidateAllUnits();
  const totalLessons = units.reduce((sum, u) => sum + u.lessons.length, 0);
  const compiledSql = compileSeedSql(units);

  if (checkOnly) {
    if (existsSync(SEED_SQL_PATH)) {
      const existingSql = readFileSync(SEED_SQL_PATH, 'utf8');
      const forbiddenExisting = findForbiddenTerms(existingSql);
      if (forbiddenExisting.length > 0) {
        throw new Error(
          `Existing supabase/seed.sql contains forbidden terms: ${forbiddenExisting.join(', ')}`
        );
      }
    }
    console.log(
      `[validate] PASS — ${units.length}/8 units and ${totalLessons}/40 rich lessons validated with 0 schema errors and 0 forbidden terms.`
    );
    return;
  }

  writeFileSync(SEED_SQL_PATH, compiledSql, 'utf8');
  console.log(
    `[compile] Wrote supabase/seed.sql (${units.length} units, ${totalLessons} rich lessons, ${(compiledSql.length / 1024).toFixed(1)} KB).`
  );
}

main();
