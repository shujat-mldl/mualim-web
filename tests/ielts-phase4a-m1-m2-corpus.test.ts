import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import {
  IELTS_READING_ARCHETYPES,
  findIeltsForbiddenTerms,
} from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import { evaluateIeltsReadingQuestion } from '../src/lib/ielts/reading-evaluator.ts';

const ROOT = resolve(import.meta.dirname, '..');
const UNITS_DIR = resolve(ROOT, 'curriculum/ielts/units');
const ARABIC_SCRIPT_REGEX = /\p{Script=Arabic}/u;

describe('IELTS Phase 4A — Complete Module M1 (4/4) & Module M2 (9/9, All 12 Reading Archetypes + GT Track)', () => {
  const loaded = loadAndValidateAuthoredIeltsModules({
    unitsDir: UNITS_DIR,
    strictAll: false,
  });

  it('1. compiles and validates full pipeline with >= 17 authored skill lessons, M1 4/4 complete, and M2 9/9 complete', () => {
    const report = validateIeltsFullPipeline();
    assert.equal(
      report.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.generatedInSync, true);

    assert.ok(
      loaded.authoredSkillLessonCount >= 17,
      `Expected authoredSkillLessonCount >= 17, found ${loaded.authoredSkillLessonCount}`
    );

    const m1 = loaded.modules.find((m) => m.id === 'm1');
    const m2 = loaded.modules.find((m) => m.id === 'm2');
    assert.ok(m1, 'Expected module m1 in compiled IELTS catalog');
    assert.ok(m2, 'Expected module m2 in compiled IELTS catalog');
    assert.equal(m1.authoredLessonCount, 4, 'M1 must have 4/4 authored lessons');
    assert.equal(m1.totalSlotCount, 4);
    assert.equal(m2.authoredLessonCount, 9, 'M2 must have 9/9 authored lessons');
    assert.equal(m2.totalSlotCount, 9);

    for (const fileName of ['m1.json', 'm2.json']) {
      const raw = readFileSync(resolve(UNITS_DIR, fileName), 'utf8');
      assert.deepEqual(
        findIeltsForbiddenTerms(raw),
        [],
        `Forbidden terms found in ${fileName}`
      );
    }
  });

  it('2. verifies all 4 M1 orientation lessons have 5 triageItems with resolved spiral bridges, Nastaliq Urdu ELI5, and 3+ closed-book recall items', () => {
    const expectedM1Ids = [
      'ielts-m1-l1',
      'ielts-m1-l2',
      'ielts-m1-l3',
      'ielts-m1-l4',
    ] as const;

    for (const lessonId of expectedM1Ids) {
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M1 lesson ${lessonId}`);
      assert.equal(lesson.paper, 'orientation');
      assert.equal(lesson.content.mastery.kind, 'orientation');

      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu script`
      );

      if (lesson.content.mastery.kind === 'orientation') {
        assert.equal(
          lesson.content.mastery.triageItems.length,
          5,
          `${lessonId} must have exactly 5 triageItems`
        );
        for (const item of lesson.content.mastery.triageItems) {
          assert.ok(
            item.options.includes(item.answer),
            `${item.id} answer must match one of its options`
          );
          const resolvedBridge =
            loaded.spiralBridgeLookup[item.fallbackBridge.coreLessonId];
          assert.ok(
            resolvedBridge,
            `${item.id} fallbackBridge (${item.fallbackBridge.coreLessonId}) must resolve in spiralBridgeLookup`
          );
          assert.equal(
            resolvedBridge.coreUnitId,
            item.fallbackBridge.coreUnitId,
            `${item.id} fallbackBridge unit must match coreUnitId`
          );
        }
      }

      assert.equal(lesson.content.recall.closedBookRule, true);
      assert.deepEqual(lesson.content.recall.spacedIntervalsDays, [1, 3, 7, 14]);
      assert.ok(
        lesson.content.recall.retrievalItems.length >= 3,
        `${lessonId} recall must have at least 3 retrievalItems`
      );
    }
  });

  it('3. verifies all 12/12 official IELTS_READING_ARCHETYPES are exercised across authored M2 lessons (ielts-m2-l1..l9)', () => {
    const exercisedArchetypes = new Set<string>();
    const expectedM2Ids = [
      'ielts-m2-l1',
      'ielts-m2-l2',
      'ielts-m2-l3',
      'ielts-m2-l4',
      'ielts-m2-l5',
      'ielts-m2-l6',
      'ielts-m2-l7',
      'ielts-m2-l8',
      'ielts-m2-l9',
    ] as const;

    for (const lessonId of expectedM2Ids) {
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M2 lesson ${lessonId}`);
      assert.equal(lesson.content.mastery.kind, 'reading');
      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu script`
      );

      if (lesson.content.mastery.kind === 'reading') {
        const lessonArchetypes = new Set(
          lesson.content.mastery.questions.map((q) => q.archetype)
        );
        for (const declared of lesson.readingArchetypes ?? []) {
          assert.ok(
            lessonArchetypes.has(declared),
            `${lessonId} declares archetype "${declared}" but does not exercise it in questions`
          );
        }
        for (const arch of lessonArchetypes) {
          exercisedArchetypes.add(arch);
        }
      }
    }

    for (const archetype of IELTS_READING_ARCHETYPES) {
      assert.ok(
        exercisedArchetypes.has(archetype),
        `Official IELTS Reading archetype "${archetype}" is missing from authored M2 questions`
      );
    }
    assert.equal(
      exercisedArchetypes.size,
      IELTS_READING_ARCHETYPES.length,
      'M2 must cover all 12 official Reading archetypes'
    );
  });

  it('4. verifies strict verbatim proof-span grounding and NOT GIVEN null invariants across all 54+ M2 questions', () => {
    let totalQuestions = 0;
    let groundedCount = 0;
    let notGivenCount = 0;

    for (let idx = 1; idx <= 9; idx += 1) {
      const lessonId = `ielts-m2-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson && lesson.content.mastery.kind === 'reading');

      const paragraphMap = new Map(
        lesson.content.mastery.paragraphs.map((p) => [p.label, p.text])
      );

      for (const q of lesson.content.mastery.questions) {
        totalQuestions += 1;
        const isNotGiven =
          (q.archetype === 'true_false_not_given' ||
            q.archetype === 'yes_no_not_given') &&
          q.acceptedAnswers.some(
            (ans) => ans.trim().toLowerCase() === 'not given'
          );

        if (isNotGiven) {
          notGivenCount += 1;
          assert.equal(
            q.proofParagraphLabel,
            null,
            `NOT GIVEN question ${q.id} must have proofParagraphLabel === null`
          );
          assert.equal(
            q.proofQuote,
            null,
            `NOT GIVEN question ${q.id} must have proofQuote === null`
          );
        } else {
          groundedCount += 1;
          assert.ok(
            q.proofParagraphLabel !== null && q.proofParagraphLabel.length > 0,
            `Grounded question ${q.id} must specify proofParagraphLabel`
          );
          assert.ok(
            q.proofQuote !== null && q.proofQuote.trim().length >= 4,
            `Grounded question ${q.id} must specify non-empty proofQuote`
          );
          const paraText = paragraphMap.get(q.proofParagraphLabel);
          assert.ok(
            paraText,
            `Question ${q.id} references unknown paragraph "${q.proofParagraphLabel}"`
          );
          assert.equal(
            paraText.includes(q.proofQuote.trim()),
            true,
            `Question ${q.id} proofQuote must be an exact verbatim substring of Paragraph ${q.proofParagraphLabel}`
          );
        }
      }
    }

    assert.ok(
      totalQuestions >= 54,
      `Expected >= 54 total M2 questions across 9 lessons, found ${totalQuestions}`
    );
    assert.ok(groundedCount >= 45, `Expected >= 45 grounded questions, found ${groundedCount}`);
    assert.ok(notGivenCount >= 4, `Expected >= 4 NOT GIVEN questions, found ${notGivenCount}`);
  });

  it('5. verifies General Training lessons (l8, l9) subTextTitle metadata and grades every M2 primary answer (including pipe-joined multi-select) as isCorrect=true', () => {
    for (const gtId of ['ielts-m2-l8', 'ielts-m2-l9'] as const) {
      const lesson = loaded.authoredLessonsById[gtId];
      assert.ok(lesson, `Missing GT lesson ${gtId}`);
      assert.equal(lesson.track, 'general_training');
      assert.equal(lesson.content.mastery.kind, 'reading');
      if (lesson.content.mastery.kind === 'reading') {
        assert.ok(lesson.content.mastery.paragraphs.length >= 5);
        for (const para of lesson.content.mastery.paragraphs) {
          assert.ok(
            typeof para.subTextTitle === 'string' &&
              para.subTextTitle.trim().length >= 5,
            `${gtId} paragraph ${para.label} must declare a non-empty subTextTitle`
          );
        }
      }
    }

    let multiSelectChecked = 0;

    for (let idx = 1; idx <= 9; idx += 1) {
      const lessonId = `ielts-m2-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson && lesson.content.mastery.kind === 'reading');

      for (const q of lesson.content.mastery.questions) {
        const primaryAnswer = q.acceptedAnswers[0];
        assert.ok(primaryAnswer, `${q.id} must define at least one acceptedAnswer`);

        const proofPick = q.proofParagraphLabel ?? 'NONE';
        const evalRes = evaluateIeltsReadingQuestion(q, primaryAnswer, proofPick);
        assert.equal(
          evalRes.isCorrect,
          true,
          `Primary answer "${primaryAnswer}" for ${q.id} (${q.archetype}) failed evaluateIeltsReadingQuestion (${evalRes.failureReason})`
        );
        assert.equal(
          evalRes.proofVerified,
          true,
          `Proof pick "${proofPick}" for ${q.id} should verify cleanly`
        );

        if (q.archetype === 'multiple_choice_multi') {
          multiSelectChecked += 1;
          const parts = primaryAnswer.split('|');
          assert.equal(
            parts.length,
            2,
            `${q.id} multi-select acceptedAnswer must join two exact options with '|'`
          );
          for (const part of parts) {
            assert.ok(
              q.options?.includes(part),
              `${q.id} winning choice "${part}" must match an exact option verbatim`
            );
          }
          // Order-independent grading verification
          const reversedEval = evaluateIeltsReadingQuestion(
            q,
            `${parts[1]}|${parts[0]}`,
            proofPick
          );
          assert.equal(
            reversedEval.isCorrect,
            true,
            `${q.id} reversed pipe-joined multi-select answer must also grade isCorrect=true`
          );
        }
      }
    }

    assert.ok(
      multiSelectChecked >= 2,
      `Expected >= 2 multiple_choice_multi items graded, found ${multiSelectChecked}`
    );
  });
});
