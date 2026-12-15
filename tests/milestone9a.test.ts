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
import { findMatchedTargetKeywords } from '../src/lib/curriculum/mastery-rules.ts';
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

    // Every unit has 5-7 unique lessons matching blueprint IDs uX-l1..uX-lN
    const blueprintLessonCount = CURRICULUM_BLUEPRINT.reduce(
      (sum, unit) => sum + unit.lessons.length,
      0
    );
    assert.equal(ALL_BLUEPRINT_LESSONS.length, blueprintLessonCount);
    const lessonIds = new Set<string>();
    for (const unit of CURRICULUM_BLUEPRINT) {
      assert.ok(
        unit.lessons.length >= 5 && unit.lessons.length <= 7,
        `${unit.id} must define 5-7 lessons (found ${unit.lessons.length})`
      );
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
    assert.equal(lessonIds.size, blueprintLessonCount);
  });

  it('gives every unit (u1..u20) exactly 15 rich vocab items (300 total) and canonical 7-lesson arcs (140 total lessons)', () => {
    assert.equal(CURRICULUM_BLUEPRINT.length, 20);
    const foundationUnitIds = new Set(['u1', 'u9', 'u10', 'u11', 'u12']);
    const developingUnitIds = new Set(['u2', 'u3', 'u13', 'u14', 'u15']);
    const intermediateUnitIds = new Set(['u4', 'u5', 'u6', 'u16', 'u17']);
    const advancedUnitIds = new Set(['u7', 'u8', 'u18', 'u19', 'u20']);

    let foundationLessonsCount = 0;
    let developingLessonsCount = 0;
    let intermediateLessonsCount = 0;
    let advancedLessonsCount = 0;
    let totalVocabCount = 0;

    for (const unit of CURRICULUM_BLUEPRINT) {
      assert.equal(
        unit.vocab.length,
        15,
        `Unit ${unit.id} must define exactly 15 vocab items (found ${unit.vocab.length})`
      );
      totalVocabCount += unit.vocab.length;
      assert.equal(
        unit.lessons.length,
        7,
        `Unit ${unit.id} must define exactly 7 lessons (found ${unit.lessons.length})`
      );
      if (foundationUnitIds.has(unit.id)) {
        foundationLessonsCount += unit.lessons.length;
      }
      if (developingUnitIds.has(unit.id)) {
        developingLessonsCount += unit.lessons.length;
      }
      if (intermediateUnitIds.has(unit.id)) {
        intermediateLessonsCount += unit.lessons.length;
      }
      if (advancedUnitIds.has(unit.id)) {
        advancedLessonsCount += unit.lessons.length;
      }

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
        [
          'standard',
          'standard',
          'roleplay',
          'standard',
          'standard',
          'roleplay',
          'checkpoint',
        ],
        `${unit.id} must follow 7-lesson arc: standard -> standard -> roleplay -> standard -> standard -> roleplay -> checkpoint`
      );
    }

    assert.equal(
      totalVocabCount,
      300,
      'Expected 300 total vocabulary items across all 20 units (20 x 15)'
    );
    assert.equal(
      foundationLessonsCount,
      35,
      'Expected 35 Foundation lessons across u1, u9, u10, u11, u12'
    );
    assert.equal(
      developingLessonsCount,
      35,
      'Expected 35 Developing lessons across u2, u3, u13, u14, u15'
    );
    assert.equal(
      intermediateLessonsCount,
      35,
      'Expected 35 Intermediate lessons across u4, u5, u6, u16, u17'
    );
    assert.equal(
      advancedLessonsCount,
      35,
      'Expected 35 Advanced lessons across u7, u8, u18, u19, u20'
    );
    assert.equal(
      ALL_BLUEPRINT_LESSONS.length,
      140,
      'Expected 140 total curriculum lessons upon completing Stage A (20 x 7)'
    );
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

  it('activates recommended units by orderIndex while keeping all 20 units unlocked in deriveUnitStatuses', () => {
    const units = toStubCurriculumUnits();
    // Pass units in reversed order to prove sorting relies strictly on orderIndex
    const shuffledUnits = [...units].reverse();

    // 1. Brand-new student: orderIndex 1 (u1) active; orderIndex 2..20 unlocked (zero locked)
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
          'unlocked',
          `Expected ${unit.id} (orderIndex ${unit.orderIndex}) to start unlocked`
        );
      }
    }

    // 2. Completing u1 (orderIndex 1) activates u9 (orderIndex 2), NOT u2 (orderIndex 6), while keeping others unlocked
    const afterU1: Record<
      string,
      Pick<LessonProgressRecord, 'completedSteps'>
    > = {};
    markUnitComplete(afterU1, 'u1');
    const statusesAfterU1 = deriveUnitStatuses(shuffledUnits, afterU1);
    assert.equal(statusesAfterU1.u1, 'completed');
    assert.equal(statusesAfterU1.u9, 'active');
    assert.equal(statusesAfterU1.u2, 'unlocked');
    assert.equal(statusesAfterU1.u10, 'unlocked');

    // 3. Completing all Foundation units (orderIndex 1..5) activates u2 (orderIndex 6)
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
    assert.equal(statusesAfterFoundation.u3, 'unlocked');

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

    const blueprintLessonCount = CURRICULUM_BLUEPRINT.reduce(
      (sum, unit) => sum + unit.lessons.length,
      0
    );
    assert.equal(full.units.length, CURRICULUM_BLUEPRINT.length);
    assert.equal(full.totalLessons, blueprintLessonCount);
    assert.equal(full.missingUnitIds.length, 0);
    assert.equal(full.blueprintUnitCount, CURRICULUM_BLUEPRINT.length);
    assert.equal(full.blueprintLessonCount, blueprintLessonCount);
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
        assert.ok(
          c.modelDialogue.length >= 5 && c.modelDialogue.length <= 7,
          `${lesson.id} must have 5-7 dialogue turns (found ${c.modelDialogue.length})`
        );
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

  it('balances all 500 grammar MCQ answer positions, aligns disk orderIndex/vocab, and verifies all 100 writingSamples pass mastery gates', () => {
    const answerIndexCounts = [0, 0, 0];
    const seenDiskOrderIndices = new Set<number>();
    let totalQuestions = 0;
    let totalLessons = 0;

    for (const bp of CURRICULUM_BLUEPRINT) {
      const rawUnit: unknown = JSON.parse(
        readFileSync(
          new URL(`../curriculum/units/${bp.id}.json`, import.meta.url),
          'utf8'
        )
      );
      const unit = rawUnit as {
        id: string;
        orderIndex: number;
        vocab: unknown[];
        lessons: Array<{
          id: string;
          content: {
            grammarQs: Array<{ id: string; opts: string[]; ans: string }>;
            writingSample: string;
            rubricKeywords: string[];
          };
        }>;
      };

      // 1. Disk orderIndex matches blueprint with zero duplicates across u1..u20
      assert.equal(
        unit.orderIndex,
        bp.orderIndex,
        `${bp.id}.json disk orderIndex (${unit.orderIndex}) must match blueprint (${bp.orderIndex})`
      );
      assert.equal(
        seenDiskOrderIndices.has(unit.orderIndex),
        false,
        `Duplicate disk orderIndex ${unit.orderIndex}`
      );
      seenDiskOrderIndices.add(unit.orderIndex);

      // 2. Every unit JSON has exactly 15 vocab items matching blueprint (300 total)
      assert.equal(
        unit.vocab.length,
        15,
        `${bp.id}.json must contain exactly 15 vocab items (found ${unit.vocab.length})`
      );
      assert.deepEqual(unit.vocab, bp.vocab);

      for (const lesson of unit.lessons) {
        totalLessons += 1;

        // 3. Every grammar question has 3 unique options & balanced answer positions
        for (const q of lesson.content.grammarQs) {
          totalQuestions += 1;
          assert.equal(
            q.opts.length,
            3,
            `${lesson.id} ${q.id} must have exactly 3 options`
          );
          assert.equal(
            new Set(q.opts).size,
            3,
            `${lesson.id} ${q.id} must have 3 unique options`
          );
          const ansIdx = q.opts.indexOf(q.ans);
          assert.ok(
            ansIdx >= 0 && ansIdx <= 2,
            `${lesson.id} ${q.id} answer must match one of 3 options`
          );
          answerIndexCounts[ansIdx] = (answerIndexCounts[ansIdx] ?? 0) + 1;
        }

        // 4. Every lesson writingSample passes the Writing Mastery Gate
        const trimmedSample = lesson.content.writingSample.trim();
        const wordCount = trimmedSample.split(/\s+/).length;
        assert.ok(
          wordCount >= 40 && wordCount <= 120,
          `${lesson.id} writingSample must be 40-120 words (found ${wordCount})`
        );
        assert.ok(
          wordCount >= 45 && wordCount <= 110,
          `${lesson.id} writingSample must be within polished 45-110 word target (found ${wordCount})`
        );

        const matchedKeywords = findMatchedTargetKeywords(
          trimmedSample,
          lesson.content.rubricKeywords
        );
        assert.ok(
          matchedKeywords.length >= 2,
          `${lesson.id} writingSample must match >= 2 rubricKeywords (matched ${matchedKeywords.length})`
        );
        assert.ok(
          matchedKeywords.length >= 3,
          `${lesson.id} writingSample must match >= 3 rubricKeywords (matched ${matchedKeywords.length})`
        );
      }
    }

    const blueprintLessonCount = CURRICULUM_BLUEPRINT.reduce(
      (sum, unit) => sum + unit.lessons.length,
      0
    );
    assert.equal(totalLessons, blueprintLessonCount);
    assert.ok(
      totalQuestions >= blueprintLessonCount * 5,
      `Expected >= ${blueprintLessonCount * 5} grammar questions (found ${totalQuestions})`
    );

    for (let idx = 0; idx < 3; idx += 1) {
      const sharePct = ((answerIndexCounts[idx] ?? 0) / totalQuestions) * 100;
      assert.ok(
        sharePct <= 45,
        `Option index ${idx} holds ${sharePct.toFixed(1)}% of answers (must be <= 45%)`
      );
      assert.ok(
        sharePct >= 30 && sharePct <= 37,
        `Option index ${idx} holds ${sharePct.toFixed(1)}% of answers (expected 30-37%)`
      );
    }

    const optionCSharePct =
      ((answerIndexCounts[2] ?? 0) / totalQuestions) * 100;
    assert.ok(
      optionCSharePct >= 25,
      `Option C holds ${optionCSharePct.toFixed(1)}% of answers (must be >= 25%)`
    );
  });

  it('contains zero truncated stem tokens in rubricKeywords across all authored unit JSON files', () => {
    const FORBIDDEN_TRUNCATED_STEMS = new Set([
      'collaborat',
      'contribut',
      'clarif',
      'paraphras',
      'etiquett',
      'credibl',
      'sequenc',
      'stud',
      'heritag',
      'architectur',
      'magnific',
      'preserv',
      'passiv',
      'inscript',
      'sustain',
      'conserv',
      'recycl',
      'persuas',
      'initiativ',
      'evidenc',
      'evid',
      'summari',
      'accur',
      'econom',
      'empath',
      'rebutt',
      'perspect',
      'counterarg',
      'empathet',
    ]);

    for (const bp of CURRICULUM_BLUEPRINT) {
      const unit = JSON.parse(
        readFileSync(
          new URL(`../curriculum/units/${bp.id}.json`, import.meta.url),
          'utf8'
        )
      ) as {
        lessons: Array<{ id: string; content: { rubricKeywords: string[] } }>;
      };

      for (const lesson of unit.lessons) {
        const seen = new Set<string>();
        for (const kw of lesson.content.rubricKeywords) {
          const normalized = kw.trim().toLowerCase();
          assert.equal(
            FORBIDDEN_TRUNCATED_STEMS.has(normalized),
            false,
            `${lesson.id} contains truncated stem token "${kw}" in rubricKeywords`
          );
          assert.equal(
            seen.has(normalized),
            false,
            `${lesson.id} contains duplicate rubricKeyword "${kw}"`
          );
          seen.add(normalized);
        }
      }
    }
  });

  it('Phase 2 Foundation Pedagogical Depth: enforces connectedSpeech, conversationalRepair, spiralReview, 15+ distinct pron words, 6-category grammar & puzzle blanks across all 35 Foundation lessons', () => {
    const FOUNDATION_UNITS = [
      { id: 'u1', spiralFrom: null },
      { id: 'u9', spiralFrom: 'u1' },
      { id: 'u10', spiralFrom: 'u9' },
      { id: 'u11', spiralFrom: 'u10' },
      { id: 'u12', spiralFrom: 'u11' },
    ] as const;

    const REQUIRED_CATEGORIES = [
      'structure',
      'tense',
      'connector',
      'error_spot',
      'collocation',
      'register',
    ] as const;

    let totalFoundationLessons = 0;

    for (const entry of FOUNDATION_UNITS) {
      const unit = JSON.parse(
        readFileSync(
          new URL(`../curriculum/units/${entry.id}.json`, import.meta.url),
          'utf8'
        )
      ) as {
        id: string;
        vocab: unknown[];
        lessons: Array<{
          id: string;
          orderIndex: number;
          content: {
            speakStarter: string;
            connectedSpeech?: Array<{ phrase: string; linkingGuide: string; tip: string }>;
            conversationalRepair?: { situation: string; phrases: string[] };
            spiralReview?: { fromUnitId: string; prompt: string; answerHint: string };
            pronunciationFocus: Array<{ word: string }>;
            grammarQs: Array<{ id: string; prompt: string; category?: string }>;
          };
        }>;
      };

      assert.equal(unit.vocab.length, 15, `${entry.id} must have 15 vocab items`);
      assert.equal(unit.lessons.length, 7, `${entry.id} must have 7 lessons`);

      const distinctPronL1L6 = new Set<string>();
      const categoryCounts = new Map<string, number>();

      for (const lesson of unit.lessons) {
        totalFoundationLessons += 1;
        const c = lesson.content;

        // 1. Every Foundation lesson defines >= 2 connectedSpeech items and >= 2 conversationalRepair phrases
        assert.ok(
          Array.isArray(c.connectedSpeech) && c.connectedSpeech.length >= 2,
          `${lesson.id} must define >= 2 connectedSpeech items`
        );
        assert.ok(
          c.conversationalRepair &&
            Array.isArray(c.conversationalRepair.phrases) &&
            c.conversationalRepair.phrases.length >= 2,
          `${lesson.id} must define conversationalRepair with >= 2 phrases`
        );

        // 2. L1 and L7 of u9..u12 define valid spiralReview from the prior unit
        if (entry.spiralFrom && (lesson.orderIndex === 1 || lesson.orderIndex === 7)) {
          assert.ok(c.spiralReview, `${lesson.id} must define spiralReview`);
          assert.equal(
            c.spiralReview.fromUnitId,
            entry.spiralFrom,
            `${lesson.id} spiralReview.fromUnitId must be ${entry.spiralFrom}`
          );
          assert.ok(c.spiralReview.prompt.trim().length > 0);
          assert.ok(c.spiralReview.answerHint.trim().length > 0);
        }

        // 3. Collect distinct pronunciationFocus words across L1..L6
        if (lesson.orderIndex >= 1 && lesson.orderIndex <= 6) {
          for (const item of c.pronunciationFocus) {
            distinctPronL1L6.add(item.word.trim().toLowerCase());
          }
        }

        // 4. Collect grammar categories & check >= 2 fill-in-the-blank prompts on every lesson except flagship u1-l1
        let blankPrompts = 0;
        for (const q of c.grammarQs) {
          if (q.category) {
            categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);
          }
          if (/_{4,}/.test(q.prompt)) {
            blankPrompts += 1;
          }
        }
        if (lesson.id !== 'u1-l1') {
          assert.ok(
            blankPrompts >= 2,
            `${lesson.id} must have >= 2 fill-in-the-blank (____+) grammar prompts (found ${blankPrompts})`
          );
          assert.ok(
            /_{4,}/.test(c.speakStarter),
            `${lesson.id} speakStarter must include ____+ fill-in slot`
          );
        }
      }

      assert.ok(
        distinctPronL1L6.size >= 15,
        `${entry.id} L1-L6 must feature >= 15 distinct pronunciationFocus words (found ${distinctPronL1L6.size})`
      );

      for (const cat of REQUIRED_CATEGORIES) {
        assert.ok(
          (categoryCounts.get(cat) ?? 0) >= 1,
          `${entry.id} must cover grammar category "${cat}"`
        );
      }
      assert.ok(
        (categoryCounts.get('collocation') ?? 0) >= 4,
        `${entry.id} must have >= 4 collocation grammarQs`
      );
      assert.ok(
        (categoryCounts.get('register') ?? 0) >= 4,
        `${entry.id} must have >= 4 register grammarQs`
      );
    }

    assert.equal(totalFoundationLessons, 35);
  });

  it('Phase 3 Developing Pedagogical Depth: enforces connectedSpeech, conversationalRepair, spiralReview, 16+ distinct pron words, 6-category grammar, puzzle blanks, 68-106w writingSamples & zero player/L1 leaks across all 35 Developing lessons', () => {
    const DEVELOPING_UNITS = [
      { id: 'u2', spiralFrom: 'u12' },
      { id: 'u3', spiralFrom: 'u2' },
      { id: 'u13', spiralFrom: 'u3' },
      { id: 'u14', spiralFrom: 'u13' },
      { id: 'u15', spiralFrom: 'u14' },
    ] as const;

    const REQUIRED_CATEGORIES = [
      'structure',
      'tense',
      'connector',
      'error_spot',
      'collocation',
      'register',
    ] as const;

    let totalDevelopingLessons = 0;

    for (const entry of DEVELOPING_UNITS) {
      const rawText = readFileSync(
        new URL(`../curriculum/units/${entry.id}.json`, import.meta.url),
        'utf8'
      );

      // 5. Zero \bplayers?\b (case-insensitive) or uppercase \bL1\b tokens across Developing JSON files
      assert.equal(
        /\bplayers?\b/i.test(rawText),
        false,
        `${entry.id}.json must contain zero "player"/"players" tokens`
      );
      assert.equal(
        /\bL1\b/.test(rawText),
        false,
        `${entry.id}.json must contain zero uppercase "L1" academic jargon tokens`
      );

      const unit = JSON.parse(rawText) as {
        id: string;
        vocab: unknown[];
        lessons: Array<{
          id: string;
          orderIndex: number;
          content: {
            speakStarter: string;
            writingSample: string;
            rubricKeywords: string[];
            connectedSpeech?: Array<{ phrase: string; linkingGuide: string; tip: string }>;
            conversationalRepair?: { situation: string; phrases: string[] };
            spiralReview?: { fromUnitId: string; prompt: string; answerHint: string };
            pronunciationFocus: Array<{ word: string }>;
            grammarQs: Array<{ id: string; prompt: string; category?: string }>;
          };
        }>;
      };

      assert.equal(unit.vocab.length, 15, `${entry.id} must have 15 vocab items`);
      assert.equal(unit.lessons.length, 7, `${entry.id} must have 7 lessons`);

      const distinctPronL1L6 = new Set<string>();
      const categoryCounts = new Map<string, number>();

      for (const lesson of unit.lessons) {
        totalDevelopingLessons += 1;
        const c = lesson.content;

        // 1. Every Developing lesson (35/35) defines >= 2 connectedSpeech items and >= 3 conversationalRepair phrases
        assert.ok(
          Array.isArray(c.connectedSpeech) && c.connectedSpeech.length >= 2,
          `${lesson.id} must define >= 2 connectedSpeech items`
        );
        assert.ok(
          c.conversationalRepair &&
            Array.isArray(c.conversationalRepair.phrases) &&
            c.conversationalRepair.phrases.length >= 3,
          `${lesson.id} must define conversationalRepair with >= 3 phrases`
        );

        // 2. L1 and L7 of all 5 Developing units define valid spiralReview
        if (lesson.orderIndex === 1 || lesson.orderIndex === 7) {
          assert.ok(c.spiralReview, `${lesson.id} must define spiralReview`);
          assert.equal(
            c.spiralReview.fromUnitId,
            entry.spiralFrom,
            `${lesson.id} spiralReview.fromUnitId must be ${entry.spiralFrom}`
          );
          assert.ok(c.spiralReview.prompt.trim().length > 0);
          assert.ok(c.spiralReview.answerHint.trim().length > 0);
        }

        // 3. Collect distinct pronunciationFocus words across L1..L6
        if (lesson.orderIndex >= 1 && lesson.orderIndex <= 6) {
          for (const item of c.pronunciationFocus) {
            distinctPronL1L6.add(item.word.trim().toLowerCase());
          }
        }

        // 4. Grammar categories, >= 2 ____+ blanks, speakStarter blank, and 68-106w writingSample matching >= 4 keywords
        let blankPrompts = 0;
        for (const q of c.grammarQs) {
          if (q.category) {
            categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);
          }
          if (/_{4,}/.test(q.prompt)) {
            blankPrompts += 1;
          }
        }
        assert.ok(
          blankPrompts >= 2,
          `${lesson.id} must have >= 2 fill-in-the-blank (____+) grammar prompts (found ${blankPrompts})`
        );
        assert.ok(
          /_{4,}/.test(c.speakStarter),
          `${lesson.id} speakStarter must include ____+ fill-in slot`
        );

        const trimmedSample = c.writingSample.trim();
        const wordCount = trimmedSample.split(/\s+/).length;
        assert.ok(
          wordCount >= 68 && wordCount <= 106,
          `${lesson.id} writingSample must be 68-106 words (found ${wordCount})`
        );
        const matchedKeywords = findMatchedTargetKeywords(
          trimmedSample,
          c.rubricKeywords
        );
        assert.ok(
          matchedKeywords.length >= 4,
          `${lesson.id} writingSample must match >= 4 rubricKeywords (matched ${matchedKeywords.length})`
        );
      }

      assert.ok(
        distinctPronL1L6.size >= 16,
        `${entry.id} L1-L6 must feature >= 16 distinct pronunciationFocus words (found ${distinctPronL1L6.size})`
      );

      for (const cat of REQUIRED_CATEGORIES) {
        assert.ok(
          (categoryCounts.get(cat) ?? 0) >= 1,
          `${entry.id} must cover grammar category "${cat}"`
        );
      }
      assert.ok(
        (categoryCounts.get('collocation') ?? 0) >= 4,
        `${entry.id} must have >= 4 collocation grammarQs`
      );
      assert.ok(
        (categoryCounts.get('register') ?? 0) >= 4,
        `${entry.id} must have >= 4 register grammarQs`
      );
    }

    assert.equal(totalDevelopingLessons, 35);
  });

  it('Phase 4 Intermediate Pedagogical Depth: enforces connectedSpeech, conversationalRepair, spiralReview, 16+ distinct pron words, 6-category grammar, puzzle blanks, 76-108w writingSamples & zero player/L1 leaks across all 35 Intermediate lessons', () => {
    const INTERMEDIATE_UNITS = [
      { id: 'u4', spiralFrom: 'u15' },
      { id: 'u5', spiralFrom: 'u4' },
      { id: 'u6', spiralFrom: 'u5' },
      { id: 'u16', spiralFrom: 'u6' },
      { id: 'u17', spiralFrom: 'u16' },
    ] as const;

    const REQUIRED_CATEGORIES = [
      'structure',
      'tense',
      'connector',
      'error_spot',
      'collocation',
      'register',
    ] as const;

    let totalIntermediateLessons = 0;

    for (const entry of INTERMEDIATE_UNITS) {
      const rawText = readFileSync(
        new URL(`../curriculum/units/${entry.id}.json`, import.meta.url),
        'utf8'
      );

      assert.equal(
        /\bplayers?\b/i.test(rawText),
        false,
        `${entry.id}.json must contain zero "player"/"players" tokens`
      );
      assert.equal(
        /\bL1\b/.test(rawText),
        false,
        `${entry.id}.json must contain zero uppercase "L1" academic jargon tokens`
      );

      const unit = JSON.parse(rawText) as {
        id: string;
        vocab: unknown[];
        lessons: Array<{
          id: string;
          orderIndex: number;
          content: {
            speakStarter: string;
            writingSample: string;
            rubricKeywords: string[];
            connectedSpeech?: Array<{ phrase: string; linkingGuide: string; tip: string }>;
            conversationalRepair?: { situation: string; phrases: string[] };
            spiralReview?: { fromUnitId: string; prompt: string; answerHint: string };
            pronunciationFocus: Array<{ word: string }>;
            grammarQs: Array<{ id: string; prompt: string; category?: string }>;
          };
        }>;
      };

      assert.equal(unit.vocab.length, 15, `${entry.id} must have 15 vocab items`);
      assert.equal(unit.lessons.length, 7, `${entry.id} must have 7 lessons`);

      const distinctPronL1L6 = new Set<string>();
      const categoryCounts = new Map<string, number>();

      for (const lesson of unit.lessons) {
        totalIntermediateLessons += 1;
        const c = lesson.content;

        assert.ok(
          Array.isArray(c.connectedSpeech) && c.connectedSpeech.length >= 2,
          `${lesson.id} must define >= 2 connectedSpeech items`
        );
        assert.ok(
          c.conversationalRepair &&
            Array.isArray(c.conversationalRepair.phrases) &&
            c.conversationalRepair.phrases.length >= 3,
          `${lesson.id} must define conversationalRepair with >= 3 phrases`
        );

        if (lesson.orderIndex === 1 || lesson.orderIndex === 7) {
          assert.ok(c.spiralReview, `${lesson.id} must define spiralReview`);
          assert.equal(
            c.spiralReview.fromUnitId,
            entry.spiralFrom,
            `${lesson.id} spiralReview.fromUnitId must be ${entry.spiralFrom}`
          );
          assert.ok(c.spiralReview.prompt.trim().length > 0);
          assert.ok(c.spiralReview.answerHint.trim().length > 0);
        }

        if (lesson.orderIndex >= 1 && lesson.orderIndex <= 6) {
          for (const item of c.pronunciationFocus) {
            distinctPronL1L6.add(item.word.trim().toLowerCase());
          }
        }

        let blankPrompts = 0;
        for (const q of c.grammarQs) {
          if (q.category) {
            categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);
          }
          if (/_{4,}/.test(q.prompt)) {
            blankPrompts += 1;
          }
        }
        assert.ok(
          blankPrompts >= 2,
          `${lesson.id} must have >= 2 fill-in-the-blank (____+) grammar prompts (found ${blankPrompts})`
        );
        assert.ok(
          /_{4,}/.test(c.speakStarter),
          `${lesson.id} speakStarter must include ____+ fill-in slot`
        );

        const trimmedSample = c.writingSample.trim();
        const wordCount = trimmedSample.split(/\s+/).length;
        assert.ok(
          wordCount >= 76 && wordCount <= 108,
          `${lesson.id} writingSample must be 76-108 words (found ${wordCount})`
        );
        const matchedKeywords = findMatchedTargetKeywords(
          trimmedSample,
          c.rubricKeywords
        );
        assert.ok(
          matchedKeywords.length >= 4,
          `${lesson.id} writingSample must match >= 4 rubricKeywords (matched ${matchedKeywords.length})`
        );
      }

      assert.ok(
        distinctPronL1L6.size >= 16,
        `${entry.id} L1-L6 must feature >= 16 distinct pronunciationFocus words (found ${distinctPronL1L6.size})`
      );

      for (const cat of REQUIRED_CATEGORIES) {
        assert.ok(
          (categoryCounts.get(cat) ?? 0) >= 1,
          `${entry.id} must cover grammar category "${cat}"`
        );
      }
      assert.ok(
        (categoryCounts.get('collocation') ?? 0) >= 4,
        `${entry.id} must have >= 4 collocation grammarQs`
      );
      assert.ok(
        (categoryCounts.get('register') ?? 0) >= 4,
        `${entry.id} must have >= 4 register grammarQs`
      );
    }

    assert.equal(totalIntermediateLessons, 35);
  });

  it('Phase 5 Advanced Pedagogical Depth & Full 140-Lesson Stage-A Parity: enforces Advanced SLA depth across u7, u8, u18, u19, u20 and zero L1/player leaks across all 20 unit JSON files', () => {
    const ADVANCED_UNITS = [
      { id: 'u7', spiralFrom: 'u17' },
      { id: 'u8', spiralFrom: 'u7' },
      { id: 'u18', spiralFrom: 'u8' },
      { id: 'u19', spiralFrom: 'u18' },
      { id: 'u20', spiralFrom: 'u19' },
    ] as const;

    const REQUIRED_CATEGORIES = [
      'structure',
      'tense',
      'connector',
      'error_spot',
      'collocation',
      'register',
    ] as const;

    // 1. Verify ZERO uppercase \bL1\b or \bplayers?\b across ALL 20 authored unit JSON files
    for (const bp of CURRICULUM_BLUEPRINT) {
      const rawAll = readFileSync(
        new URL(`../curriculum/units/${bp.id}.json`, import.meta.url),
        'utf8'
      );
      assert.equal(
        /\bplayers?\b/i.test(rawAll),
        false,
        `${bp.id}.json must contain zero "player"/"players" tokens`
      );
      assert.equal(
        /\bL1\b/.test(rawAll),
        false,
        `${bp.id}.json must contain zero uppercase "L1" academic jargon tokens`
      );
    }

    // 2. Enforce full Advanced pedagogical depth across all 35 Advanced lessons
    let totalAdvancedLessons = 0;

    for (const entry of ADVANCED_UNITS) {
      const rawText = readFileSync(
        new URL(`../curriculum/units/${entry.id}.json`, import.meta.url),
        'utf8'
      );

      const unit = JSON.parse(rawText) as {
        id: string;
        vocab: unknown[];
        lessons: Array<{
          id: string;
          orderIndex: number;
          content: {
            speakStarter: string;
            writingSample: string;
            rubricKeywords: string[];
            connectedSpeech?: Array<{ phrase: string; linkingGuide: string; tip: string }>;
            conversationalRepair?: { situation: string; phrases: string[] };
            spiralReview?: { fromUnitId: string; prompt: string; answerHint: string };
            pronunciationFocus: Array<{ word: string }>;
            grammarQs: Array<{ id: string; prompt: string; category?: string }>;
          };
        }>;
      };

      assert.equal(unit.vocab.length, 15, `${entry.id} must have 15 vocab items`);
      assert.equal(unit.lessons.length, 7, `${entry.id} must have 7 lessons`);

      const distinctPronL1L6 = new Set<string>();
      const categoryCounts = new Map<string, number>();

      for (const lesson of unit.lessons) {
        totalAdvancedLessons += 1;
        const c = lesson.content;

        assert.ok(
          Array.isArray(c.connectedSpeech) && c.connectedSpeech.length >= 2,
          `${lesson.id} must define >= 2 connectedSpeech items`
        );
        assert.ok(
          c.conversationalRepair &&
            Array.isArray(c.conversationalRepair.phrases) &&
            c.conversationalRepair.phrases.length >= 3,
          `${lesson.id} must define conversationalRepair with >= 3 phrases`
        );

        if (lesson.orderIndex === 1 || lesson.orderIndex === 7) {
          assert.ok(c.spiralReview, `${lesson.id} must define spiralReview`);
          assert.equal(
            c.spiralReview.fromUnitId,
            entry.spiralFrom,
            `${lesson.id} spiralReview.fromUnitId must be ${entry.spiralFrom}`
          );
          assert.ok(c.spiralReview.prompt.trim().length > 0);
          assert.ok(c.spiralReview.answerHint.trim().length > 0);
        }

        if (lesson.orderIndex >= 1 && lesson.orderIndex <= 6) {
          for (const item of c.pronunciationFocus) {
            distinctPronL1L6.add(item.word.trim().toLowerCase());
          }
        }

        let blankPrompts = 0;
        for (const q of c.grammarQs) {
          if (q.category) {
            categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);
          }
          if (/_{4,}/.test(q.prompt)) {
            blankPrompts += 1;
          }
        }
        assert.ok(
          blankPrompts >= 2,
          `${lesson.id} must have >= 2 fill-in-the-blank (____+) grammar prompts (found ${blankPrompts})`
        );
        assert.ok(
          /_{4,}/.test(c.speakStarter),
          `${lesson.id} speakStarter must include ____+ fill-in slot`
        );

        const trimmedSample = c.writingSample.trim();
        const wordCount = trimmedSample.split(/\s+/).length;
        assert.ok(
          wordCount >= 86 && wordCount <= 108,
          `${lesson.id} writingSample must be 86-108 words (found ${wordCount})`
        );
        const matchedKeywords = findMatchedTargetKeywords(
          trimmedSample,
          c.rubricKeywords
        );
        assert.ok(
          matchedKeywords.length >= 4,
          `${lesson.id} writingSample must match >= 4 rubricKeywords (matched ${matchedKeywords.length})`
        );
      }

      assert.ok(
        distinctPronL1L6.size >= 16,
        `${entry.id} L1-L6 must feature >= 16 distinct pronunciationFocus words (found ${distinctPronL1L6.size})`
      );

      for (const cat of REQUIRED_CATEGORIES) {
        assert.ok(
          (categoryCounts.get(cat) ?? 0) >= 1,
          `${entry.id} must cover grammar category "${cat}"`
        );
      }
      assert.ok(
        (categoryCounts.get('collocation') ?? 0) >= 4,
        `${entry.id} must have >= 4 collocation grammarQs`
      );
      assert.ok(
        (categoryCounts.get('register') ?? 0) >= 4,
        `${entry.id} must have >= 4 register grammarQs`
      );
    }

    assert.equal(totalAdvancedLessons, 35);
  });
});
