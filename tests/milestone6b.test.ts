import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  CURRICULUM_BLUEPRINT,
  PARTNER_SCHOOL_SEED,
} from '../curriculum/blueprint.ts';
import {
  curriculumUnitFileSchema,
  findForbiddenTerms,
  richLessonContentSchema,
} from '../curriculum/schema.ts';
import { FALLBACK_CURRICULUM_UNITS } from '../src/lib/curriculum/fallback-data.ts';
import { lessonContentSchema } from '../src/lib/curriculum/schemas.ts';

const AUTHORED_M6B_UNIT_IDS = [
  'u1',
  'u2',
  'u3',
  'u4',
  'u5',
  'u6',
  'u7',
  'u8',
] as const;

describe('Milestone 6B — 40-Lesson AI Curriculum Pipeline & Compiled Seed', () => {
  it('has all 8 unit JSON files (u1.json..u8.json) with exactly 5 lessons each (40 lessons total)', () => {
    const authoredBlueprintUnits = AUTHORED_M6B_UNIT_IDS.map((id) => {
      const unit = CURRICULUM_BLUEPRINT.find((candidate) => candidate.id === id);
      assert.ok(unit, `Expected ${id} to remain defined in CURRICULUM_BLUEPRINT`);
      return unit;
    });

    const seenLessonIds = new Set<string>();
    let totalLessons = 0;

    for (const blueprintUnit of authoredBlueprintUnits) {
      const unitUrl = new URL(
        `../curriculum/units/${blueprintUnit.id}.json`,
        import.meta.url
      );
      assert.equal(
        existsSync(unitUrl),
        true,
        `Expected curriculum/units/${blueprintUnit.id}.json to exist`
      );

      const rawText = readFileSync(unitUrl, 'utf8');
      assert.deepEqual(
        findForbiddenTerms(rawText),
        [],
        `${blueprintUnit.id}.json must contain zero forbidden exam-board/grade strings`
      );

      const rawJson: unknown = JSON.parse(rawText);
      const parsedUnit = curriculumUnitFileSchema.safeParse(rawJson);
      assert.equal(
        parsedUnit.success,
        true,
        `${blueprintUnit.id}.json must satisfy curriculumUnitFileSchema`
      );
      if (!parsedUnit.success) continue;

      assert.equal(parsedUnit.data.id, blueprintUnit.id);
      assert.equal(
        parsedUnit.data.lessons.length,
        5,
        `${blueprintUnit.id}.json must contain exactly 5 lessons`
      );

      for (const lesson of parsedUnit.data.lessons) {
        assert.equal(
          seenLessonIds.has(lesson.id),
          false,
          `Duplicate lesson ID detected: ${lesson.id}`
        );
        seenLessonIds.add(lesson.id);
        totalLessons += 1;

        // 1. Passes backwards-compatible runtime schema
        const baseResult = lessonContentSchema.safeParse(lesson.content);
        assert.equal(
          baseResult.success,
          true,
          `Lesson ${lesson.id} must pass lessonContentSchema`
        );

        // 2. Passes strict Milestone 6A/6B rich schema
        const richResult = richLessonContentSchema.safeParse(lesson.content);
        assert.equal(
          richResult.success,
          true,
          `Lesson ${lesson.id} must pass richLessonContentSchema`
        );

        // 3. Explicit Milestone 6A rich field checks
        const c = lesson.content;
        assert.ok(c.scenario.setting && c.scenario.role && c.scenario.goal);
        assert.ok(
          c.spotTheSlip.prompt &&
            c.spotTheSlip.slipSentence &&
            c.spotTheSlip.correctedSentence &&
            c.spotTheSlip.why
        );
        assert.ok(
          c.keyRules.length >= 2 && c.keyRules.length <= 3,
          `${lesson.id} must have 2-3 keyRules`
        );
        assert.equal(
          c.l1Traps.length,
          2,
          `${lesson.id} must have 2 l1Traps`
        );
        assert.ok(
          c.modelDialogue.length >= 4 && c.modelDialogue.length <= 6,
          `${lesson.id} must have 4-6 modelDialogue turns`
        );
        for (const turn of c.modelDialogue) {
          assert.ok(
            turn.highlight.trim().length > 0 && turn.urduGloss.trim().length > 0,
            `${lesson.id} dialogue turn by ${turn.speaker} must include highlight and urduGloss`
          );
        }
        assert.ok(
          c.pronunciationFocus.length >= 2 && c.pronunciationFocus.length <= 3,
          `${lesson.id} must have 2-3 pronunciationFocus items`
        );
        assert.equal(
          c.shadowLines.length,
          2,
          `${lesson.id} must have 2 shadowLines`
        );
        assert.equal(
          c.speakingFrame.length,
          3,
          `${lesson.id} must have 3 speakingFrame steps`
        );
        assert.equal(
          c.grammarQs.length,
          5,
          `${lesson.id} must have 5 grammarQs`
        );
        for (const q of c.grammarQs) {
          assert.ok(
            q.opts.includes(q.ans),
            `${lesson.id} grammar question ${q.id} answer must exist in opts`
          );
          assert.ok(
            q.explanation.trim().length > 0,
            `${lesson.id} grammar question ${q.id} must have an explanation`
          );
        }
        assert.equal(
          c.writingChecklist.length,
          3,
          `${lesson.id} must have 3 writingChecklist items`
        );
        assert.deepEqual(
          findForbiddenTerms(c),
          [],
          `${lesson.id} must contain zero forbidden exam-board/grade strings`
        );
      }
    }

    assert.equal(totalLessons, 40, 'Expected exactly 40 rich lessons total');
  });

  it('preserves the verified flagship u1-l1 lesson verbatim in curriculum/units/u1.json', () => {
    const u1Fallback = FALLBACK_CURRICULUM_UNITS.find((u) => u.id === 'u1');
    const flagshipFallback = u1Fallback?.lessons.find((l) => l.id === 'u1-l1');
    assert.ok(flagshipFallback, 'Expected u1-l1 in fallback-data.ts');

    const u1FileRaw: unknown = JSON.parse(
      readFileSync(
        new URL('../curriculum/units/u1.json', import.meta.url),
        'utf8'
      )
    );
    const parsedU1 = curriculumUnitFileSchema.parse(u1FileRaw);
    const flagshipJson = parsedU1.lessons.find((l) => l.id === 'u1-l1');
    assert.ok(flagshipJson, 'Expected u1-l1 in curriculum/units/u1.json');
    assert.deepEqual(flagshipJson.content, flagshipFallback.content);
  });

  it('compiles supabase/seed.sql with LHR-094, all 8 unit IDs, all 40 lesson IDs, and zero forbidden terms', () => {
    const seedSql = readFileSync(
      new URL('../supabase/seed.sql', import.meta.url),
      'utf8'
    );

    assert.deepEqual(
      findForbiddenTerms(seedSql),
      [],
      'supabase/seed.sql must contain zero forbidden exam-board/grade strings'
    );

    assert.ok(
      seedSql.includes(`'${PARTNER_SCHOOL_SEED.code}'`),
      'supabase/seed.sql must include partner school LHR-094'
    );

    const authoredBlueprintUnits = CURRICULUM_BLUEPRINT.filter((unit) =>
      (AUTHORED_M6B_UNIT_IDS as readonly string[]).includes(unit.id)
    );
    assert.equal(authoredBlueprintUnits.length, 8);

    for (const unit of authoredBlueprintUnits) {
      assert.ok(
        seedSql.includes(`'${unit.id}',`),
        `supabase/seed.sql must include unit ID ${unit.id}`
      );
      for (const lesson of unit.lessons) {
        assert.ok(
          seedSql.includes(`'${lesson.id}',`),
          `supabase/seed.sql must include lesson ID ${lesson.id}`
        );
      }
    }

    // Verify all 40 lesson JSONB literals in supabase/seed.sql parse cleanly
    const lessonBlockStart = seedSql.indexOf('INSERT INTO public.lessons');
    assert.ok(
      lessonBlockStart !== -1,
      'supabase/seed.sql must contain INSERT INTO public.lessons'
    );
    const lessonsSection = seedSql.slice(lessonBlockStart);
    const jsonbMatches = Array.from(
      lessonsSection.matchAll(/'(\{[\s\S]*?\n    \})'::jsonb/g)
    );
    assert.equal(
      jsonbMatches.length,
      40,
      'Expected 40 parseable lesson content_json literals in supabase/seed.sql'
    );

    for (const match of jsonbMatches) {
      const rawSqlLiteral = match[1];
      assert.ok(rawSqlLiteral);
      const parsed: unknown = JSON.parse(rawSqlLiteral.replace(/''/g, "'"));
      const checked = richLessonContentSchema.safeParse(parsed);
      assert.equal(
        checked.success,
        true,
        'Every lesson content_json literal in supabase/seed.sql must validate cleanly'
      );
    }
  });

  it('includes the Hide/Show Urdu in Dialogue toggle in ConceptExamples.tsx', () => {
    const source = readFileSync(
      new URL(
        '../src/components/features/lesson/ConceptExamples.tsx',
        import.meta.url
      ),
      'utf8'
    );
    assert.ok(source.includes('showDialogueUrdu'));
    assert.ok(source.includes('aria-pressed={showDialogueUrdu}'));
    assert.ok(source.includes("'Hide Urdu'"));
    assert.ok(source.includes("'Show Urdu'"));
    assert.ok(source.includes('urduSupport && showDialogueUrdu && turn.urduGloss'));
  });
});
