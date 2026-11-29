import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ALL_BLUEPRINT_LESSONS,
  CURRICULUM_BLUEPRINT,
} from '../curriculum/blueprint.ts';
import { loadAndValidateAuthoredUnits } from '../curriculum/load-units.ts';
import { findForbiddenTerms } from '../curriculum/schema.ts';
import { deriveUnitStatuses } from '../src/lib/curriculum/progress-logic.ts';
import type {
  CurriculumUnit,
  LessonProgressRecord,
  ProficiencyStage,
} from '../src/types/domain.ts';

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

function toStubCurriculumUnits(): CurriculumUnit[] {
  return CURRICULUM_BLUEPRINT.map((bp) => ({
    id: bp.id,
    orderIndex: bp.orderIndex,
    stage: bp.stageLabel,
    title: bp.title,
    focusSkills: bp.focusSkills,
    summary: bp.summary,
    whyItMatters: bp.whyItMatters,
    speakingTargetMin: bp.speakingTargetMin,
    objectives: bp.objectives,
    vocab: bp.vocab,
    requiresCheckpoint: bp.requiresCheckpoint,
    lessons: bp.lessons.map((l) => ({
      id: l.id,
      unitId: l.unitId,
      orderIndex: l.orderIndex,
      title: l.title,
      lessonType: l.lessonType,
      totalMin: l.totalMin,
      speakingMin: l.speakingMin,
      content: {
        whatToDo: 'Practice aloud.',
        whyMatters: 'Builds fluency.',
        urduIntro: 'مشق کریں۔',
        conceptTitle: l.title,
        conceptLead: l.targetLanguageFocus,
        urduConcept: 'مثالیں پڑھیں۔',
        badExample: 'Wrong example.',
        goodExample: 'Correct example.',
        examples: [],
        modelDialogue: [],
        speakPrompt: 'Speak clearly.',
        speakStarter: 'Today I would like to...',
        grammarQs: [],
        writingPrompt: 'Write clearly.',
        writingPlaceholder: 'Write here...',
        writingSample: 'Sample writing paragraph.',
        rubricKeywords: [],
      },
    })),
  }));
}

function markUnitComplete(
  progress: Record<string, Pick<LessonProgressRecord, 'completedSteps'>>,
  unitId: string
): void {
  const unit = CURRICULUM_BLUEPRINT.find((u) => u.id === unitId);
  assert.ok(unit, `Expected blueprint unit ${unitId}`);
  for (const lesson of unit.lessons) {
    progress[lesson.id] = { completedSteps: [0, 1, 2, 3, 4] };
  }
}

describe('Milestone 9A — 20-Unit Blueprint, Stage-Scoped Unit Strip & Seeder', () => {
  it('defines 20 units (u1..u20), sequential orderIndex 1..20, 5 units per stage, and 100 unique lessons', () => {
    assert.equal(
      CURRICULUM_BLUEPRINT.length,
      20,
      'Expected exactly 20 blueprint units'
    );

    const expectedIds = new Set(
      Array.from({ length: 20 }, (_, i) => `u${i + 1}`)
    );
    const actualIds = CURRICULUM_BLUEPRINT.map((u) => u.id);
    assert.equal(
      new Set(actualIds).size,
      20,
      'All 20 blueprint unit IDs must be unique'
    );
    assert.deepEqual(new Set(actualIds), expectedIds);

    const orderIndices = CURRICULUM_BLUEPRINT.map((u) => u.orderIndex);
    assert.deepEqual(
      orderIndices,
      Array.from({ length: 20 }, (_, i) => i + 1),
      'Blueprint units must be ordered sequentially 1..20'
    );

    // Verify existing u1..u8 preserve their IDs at their aligned 20-unit orderIndex positions
    const orderById = new Map(
      CURRICULUM_BLUEPRINT.map((u) => [u.id, u.orderIndex])
    );
    assert.equal(orderById.get('u1'), 1);
    assert.equal(orderById.get('u9'), 2);
    assert.equal(orderById.get('u10'), 3);
    assert.equal(orderById.get('u11'), 4);
    assert.equal(orderById.get('u12'), 5);
    assert.equal(orderById.get('u2'), 6);
    assert.equal(orderById.get('u3'), 7);
    assert.equal(orderById.get('u13'), 8);
    assert.equal(orderById.get('u14'), 9);
    assert.equal(orderById.get('u15'), 10);
    assert.equal(orderById.get('u4'), 11);
    assert.equal(orderById.get('u5'), 12);
    assert.equal(orderById.get('u6'), 13);
    assert.equal(orderById.get('u16'), 14);
    assert.equal(orderById.get('u17'), 15);
    assert.equal(orderById.get('u7'), 16);
    assert.equal(orderById.get('u8'), 17);
    assert.equal(orderById.get('u18'), 18);
    assert.equal(orderById.get('u19'), 19);
    assert.equal(orderById.get('u20'), 20);

    // Exactly 5 units per proficiency stage
    const stageCounts: Record<ProficiencyStage, number> = {
      Foundation: 0,
      Developing: 0,
      Intermediate: 0,
      Advanced: 0,
    };
    for (const unit of CURRICULUM_BLUEPRINT) {
      stageCounts[unit.stageLabel] += 1;
      assert.equal(
        unit.stageDb,
        unit.stageLabel.toLowerCase(),
        `${unit.id} stageDb must match stageLabel`
      );
    }
    assert.deepEqual(stageCounts, {
      Foundation: 5,
      Developing: 5,
      Intermediate: 5,
      Advanced: 5,
    });

    // Exactly 100 unique lessons with uX-l1..uX-l5 IDs
    assert.equal(ALL_BLUEPRINT_LESSONS.length, 100);
    const lessonIds = new Set<string>();
    for (const unit of CURRICULUM_BLUEPRINT) {
      assert.equal(unit.lessons.length, 5);
      unit.lessons.forEach((lesson, idx) => {
        const expectedLessonId = `${unit.id}-l${idx + 1}`;
        assert.equal(lesson.id, expectedLessonId);
        assert.equal(lesson.unitId, unit.id);
        assert.equal(lesson.orderIndex, idx + 1);
        assert.equal(
          lessonIds.has(lesson.id),
          false,
          `Duplicate lesson ID: ${lesson.id}`
        );
        lessonIds.add(lesson.id);
      });
    }
    assert.equal(lessonIds.size, 100);
  });

  it('gives every new unit (u9..u20) 10-12 rich vocab items and the 5-lesson arc', () => {
    const newUnitIds = new Set(
      Array.from({ length: 12 }, (_, i) => `u${i + 9}`)
    );
    const newUnits = CURRICULUM_BLUEPRINT.filter((u) => newUnitIds.has(u.id));
    assert.equal(newUnits.length, 12);

    for (const unit of newUnits) {
      assert.ok(
        unit.vocab.length >= 10 && unit.vocab.length <= 12,
        `${unit.id} must define 10-12 vocab items (found ${unit.vocab.length})`
      );

      const seenWords = new Set<string>();
      for (const item of unit.vocab) {
        assert.ok(item.word.trim().length > 0, `${unit.id} has empty word`);
        assert.ok(
          item.ipa.trim().startsWith('/') && item.ipa.trim().endsWith('/'),
          `${unit.id} word "${item.word}" must include valid IPA`
        );
        assert.ok(
          item.urdu.trim().length > 0 && URDU_SCRIPT_REGEX.test(item.urdu),
          `${unit.id} word "${item.word}" must include Nastaliq Urdu gloss`
        );
        assert.ok(
          item.ex.trim().length >= 12,
          `${unit.id} word "${item.word}" must include an example sentence`
        );
        const normalizedWord = item.word.trim().toLowerCase();
        assert.equal(
          seenWords.has(normalizedWord),
          false,
          `${unit.id} has duplicate vocab word "${item.word}"`
        );
        seenWords.add(normalizedWord);
      }

      assert.deepEqual(
        unit.lessons.map((l) => l.lessonType),
        ['standard', 'standard', 'roleplay', 'standard', 'checkpoint'],
        `${unit.id} must follow standard -> standard -> roleplay -> standard -> checkpoint`
      );
    }
  });

  it('contains zero forbidden exam-board/grade strings anywhere in curriculum/blueprint.ts', () => {
    assert.deepEqual(findForbiddenTerms(CURRICULUM_BLUEPRINT), []);

    const rawBlueprintSource = readFileSync(
      new URL('../curriculum/blueprint.ts', import.meta.url),
      'utf8'
    );
    assert.deepEqual(
      findForbiddenTerms(rawBlueprintSource),
      [],
      'curriculum/blueprint.ts source must contain zero forbidden terms'
    );
  });

  it('unlocks all 20 units strictly by orderIndex in deriveUnitStatuses', () => {
    const units = toStubCurriculumUnits();
    // Pass units in reversed order to prove sorting relies strictly on orderIndex
    const shuffledUnits = [...units].reverse();

    // 1. Brand-new student: only orderIndex 1 (u1) active; orderIndex 2..20 locked
    const emptyProgress: Record<
      string,
      Pick<LessonProgressRecord, 'completedSteps'>
    > = {};
    const initialStatuses = deriveUnitStatuses(shuffledUnits, emptyProgress);
    assert.equal(initialStatuses.u1, 'active');
    for (const unit of units) {
      if (unit.orderIndex > 1) {
        assert.equal(
          initialStatuses[unit.id],
          'locked',
          `Expected ${unit.id} (orderIndex ${unit.orderIndex}) to start locked`
        );
      }
    }

    // 2. Completing u1 (orderIndex 1) unlocks u9 (orderIndex 2), NOT u2 (orderIndex 6)
    const afterU1: Record<
      string,
      Pick<LessonProgressRecord, 'completedSteps'>
    > = {};
    markUnitComplete(afterU1, 'u1');
    const statusesAfterU1 = deriveUnitStatuses(shuffledUnits, afterU1);
    assert.equal(statusesAfterU1.u1, 'completed');
    assert.equal(statusesAfterU1.u9, 'active');
    assert.equal(statusesAfterU1.u2, 'locked');
    assert.equal(statusesAfterU1.u10, 'locked');

    // 3. Completing all Foundation units (orderIndex 1..5) unlocks u2 (orderIndex 6)
    const afterFoundation = { ...afterU1 };
    for (const id of ['u9', 'u10', 'u11', 'u12']) {
      markUnitComplete(afterFoundation, id);
    }
    const statusesAfterFoundation = deriveUnitStatuses(
      shuffledUnits,
      afterFoundation
    );
    for (const id of ['u1', 'u9', 'u10', 'u11', 'u12']) {
      assert.equal(statusesAfterFoundation[id], 'completed');
    }
    assert.equal(statusesAfterFoundation.u2, 'active');
    assert.equal(statusesAfterFoundation.u3, 'locked');

    // 4. Completing all 20 units marks every unit completed
    const allComplete: Record<
      string,
      Pick<LessonProgressRecord, 'completedSteps'>
    > = {};
    for (const unit of CURRICULUM_BLUEPRINT) {
      markUnitComplete(allComplete, unit.id);
    }
    const finalStatuses = deriveUnitStatuses(shuffledUnits, allComplete);
    for (const unit of units) {
      assert.equal(finalStatuses[unit.id], 'completed');
    }
  });

  it('validates all 20/20 authored units and 100/100 rich lessons in --strict-20 mode with aligned orderIndex', () => {
    const unitsDir = fileURLToPath(
      new URL('../curriculum/units', import.meta.url)
    );
    const full = loadAndValidateAuthoredUnits({
      unitsDir,
      strict20: true,
    });

    assert.equal(full.units.length, 20);
    assert.equal(full.totalLessons, 100);
    assert.equal(full.missingUnitIds.length, 0);
    assert.equal(full.blueprintUnitCount, 20);
    assert.equal(full.blueprintLessonCount, 100);
    assert.deepEqual(
      full.units.map((u) => [u.id, u.orderIndex]),
      [
        ['u1', 1],
        ['u9', 2],
        ['u10', 3],
        ['u11', 4],
        ['u12', 5],
        ['u2', 6],
        ['u3', 7],
        ['u13', 8],
        ['u14', 9],
        ['u15', 10],
        ['u4', 11],
        ['u5', 12],
        ['u6', 13],
        ['u16', 14],
        ['u17', 15],
        ['u7', 16],
        ['u8', 17],
        ['u18', 18],
        ['u19', 19],
        ['u20', 20],
      ]
    );

    // Verify quality invariants on all 12 new authored units (u9..u20, 60 lessons)
    const l1JargonRegex = /\bL1\b/;
    const newUnitIds = new Set(
      Array.from({ length: 12 }, (_, i) => `u${i + 9}`)
    );
    for (const unit of full.units.filter((u) => newUnitIds.has(u.id))) {
      for (const lesson of unit.lessons) {
        const c = lesson.content;
        assert.ok(URDU_SCRIPT_REGEX.test(c.urduIntro), `${lesson.id} urduIntro`);
        assert.ok(
          URDU_SCRIPT_REGEX.test(c.urduConcept),
          `${lesson.id} urduConcept`
        );
        for (const trap of c.l1Traps) {
          assert.ok(
            URDU_SCRIPT_REGEX.test(trap.urduHint),
            `${lesson.id} trap urduHint`
          );
        }
        assert.equal(c.modelDialogue.length, 5, `${lesson.id} 5 turns`);
        for (let i = 0; i < c.modelDialogue.length; i += 1) {
          const turn = c.modelDialogue[i];
          assert.ok(turn);
          if (i > 0) {
            assert.notEqual(turn.speaker, c.modelDialogue[i - 1]?.speaker);
          }
          assert.ok(
            turn.line.includes(turn.highlight),
            `${lesson.id} highlight must appear verbatim in line`
          );
          assert.ok(
            URDU_SCRIPT_REGEX.test(turn.urduGloss),
            `${lesson.id} urduGloss`
          );
        }
        assert.equal(
          l1JargonRegex.test(JSON.stringify(c)),
          false,
          `${lesson.id} must not expose academic "L1" jargon`
        );
      }
    }
  });

  it('scopes UnitOverviewClient Unit Strip to current stage and emits two-phase shift in seed.sql', () => {
    const unitOverviewSource = readFileSync(
      new URL(
        '../src/components/features/learning-path/UnitOverviewClient.tsx',
        import.meta.url
      ),
      'utf8'
    );
    assert.ok(unitOverviewSource.includes('item.stage === unit.stage'));
    assert.ok(unitOverviewSource.includes('All Units ({allUnits.length})'));
    assert.ok(unitOverviewSource.includes('{unit.stage} Stage'));

    const seedSql = readFileSync(
      new URL('../supabase/seed.sql', import.meta.url),
      'utf8'
    );
    assert.ok(
      seedSql.includes('SET order_index = order_index + 1000'),
      'supabase/seed.sql must include two-phase order_index shift before unit upsert'
    );
  });
});
