import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import {
  IELTS_TASK1_VISUAL_KINDS,
  IELTS_WRITING_TASK2_GENRES,
  findIeltsForbiddenTerms,
} from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import { buildDeterministicIeltsWritingEvaluation } from '../src/lib/ielts/writing-evaluator.ts';

const ROOT = resolve(import.meta.dirname, '..');
const UNITS_DIR = resolve(ROOT, 'curriculum/ielts/units');
const ARABIC_SCRIPT_REGEX = /\p{Script=Arabic}/u;

describe('IELTS Phase 4B — Complete Module M3 (7/7 Writing Task 1) & Module M4 (8/8 Writing Task 2) Corpus', () => {
  const loaded = loadAndValidateAuthoredIeltsModules({
    unitsDir: UNITS_DIR,
    strictAll: false,
  });

  it('1. validates full pipeline with >= 30 authored skill lessons, M3 7/7 complete, M4 8/8 complete, and zero forbidden terms', () => {
    const report = validateIeltsFullPipeline();
    assert.equal(
      report.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.generatedInSync, true);

    assert.ok(
      loaded.authoredSkillLessonCount >= 30,
      `Expected authoredSkillLessonCount >= 30, found ${loaded.authoredSkillLessonCount}`
    );

    const m3 = loaded.modules.find((m) => m.id === 'm3');
    const m4 = loaded.modules.find((m) => m.id === 'm4');
    assert.ok(m3, 'Expected module m3 in compiled IELTS catalog');
    assert.ok(m4, 'Expected module m4 in compiled IELTS catalog');
    assert.equal(m3.authoredLessonCount, 7, 'M3 must have 7/7 authored lessons');
    assert.equal(m3.totalSlotCount, 7);
    assert.equal(m4.authoredLessonCount, 8, 'M4 must have 8/8 authored lessons');
    assert.equal(m4.totalSlotCount, 8);

    for (const fileName of ['m3.json', 'm4.json']) {
      const raw = readFileSync(resolve(UNITS_DIR, fileName), 'utf8');
      assert.deepEqual(
        findIeltsForbiddenTerms(raw),
        [],
        `Forbidden terms found in ${fileName}`
      );
    }
  });

  it('2. exercises all 6/6 Task 1 SVG visual kinds, mixed charts, process stages, map before/after notes, and GT 3-bullet letters across M3 (l1..l7)', () => {
    const observedVisualKinds = new Set<string>();
    const expectedM3Ids = [
      'ielts-m3-l1',
      'ielts-m3-l2',
      'ielts-m3-l3',
      'ielts-m3-l4',
      'ielts-m3-l5',
      'ielts-m3-l6',
      'ielts-m3-l7',
    ] as const;

    for (const lessonId of expectedM3Ids) {
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M3 lesson ${lessonId}`);
      assert.equal(lesson.paper, 'writing_task1');
      assert.equal(lesson.content.mastery.kind, 'writing_task1');
      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu script`
      );
      assert.equal(lesson.content.recall.closedBookRule, true);
      assert.deepEqual(lesson.content.recall.spacedIntervalsDays, [1, 3, 7, 14]);
      assert.ok(
        lesson.content.recall.retrievalItems.length >= 3,
        `${lessonId} recall must have at least 3 retrievalItems`
      );

      if (lesson.content.mastery.kind === 'writing_task1') {
        const mastery = lesson.content.mastery;
        assert.equal(mastery.timeLimitMin, 20);
        assert.equal(mastery.minWords, 150);

        if (mastery.track === 'academic') {
          assert.ok(
            mastery.visualDataset,
            `Academic Task 1 ${lessonId} must supply visualDataset`
          );
          assert.equal(
            mastery.letterBullets,
            undefined,
            `Academic Task 1 ${lessonId} must omit letterBullets`
          );
          observedVisualKinds.add(mastery.visualDataset.visualKind);
          if (mastery.visualDataset.secondaryChart) {
            observedVisualKinds.add(
              mastery.visualDataset.secondaryChart.visualKind
            );
          }
        } else {
          assert.equal(
            mastery.visualDataset,
            undefined,
            `GT Task 1 ${lessonId} must omit visualDataset`
          );
          assert.ok(
            Array.isArray(mastery.letterBullets) &&
              mastery.letterBullets.length === 3,
            `GT Task 1 ${lessonId} must supply exact 3-tuple letterBullets`
          );
        }
      }
    }

    // Specific structural invariants on M3 l3, l4, l5, l6, l7
    const l3 = loaded.authoredLessonsById['ielts-m3-l3']!;
    assert.ok(l3.content.mastery.kind === 'writing_task1');
    assert.equal(l3.content.mastery.genre, 'mixed_charts');
    assert.equal(l3.content.mastery.visualDataset?.visualKind, 'bar');
    assert.equal(
      l3.content.mastery.visualDataset?.secondaryChart?.visualKind,
      'table'
    );

    const l4 = loaded.authoredLessonsById['ielts-m3-l4']!;
    assert.ok(l4.content.mastery.kind === 'writing_task1');
    assert.equal(l4.content.mastery.genre, 'process_diagram');
    assert.ok(
      (l4.content.mastery.visualDataset?.processStages?.length ?? 0) >= 5,
      'ielts-m3-l4 process_diagram must supply >= 5 processStages'
    );

    const l5 = loaded.authoredLessonsById['ielts-m3-l5']!;
    assert.ok(l5.content.mastery.kind === 'writing_task1');
    assert.equal(l5.content.mastery.genre, 'map_transformation');
    assert.ok(
      (l5.content.mastery.visualDataset?.mapBeforeAfterNotes?.before.length ??
        0) >= 4
    );
    assert.ok(
      (l5.content.mastery.visualDataset?.mapBeforeAfterNotes?.after.length ??
        0) >= 4
    );

    const l6 = loaded.authoredLessonsById['ielts-m3-l6']!;
    assert.ok(l6.content.mastery.kind === 'writing_task1');
    assert.equal(l6.content.mastery.genre, 'gt_formal_letter');

    const l7 = loaded.authoredLessonsById['ielts-m3-l7']!;
    assert.ok(l7.content.mastery.kind === 'writing_task1');
    assert.equal(l7.content.mastery.genre, 'gt_semi_formal_letter');

    for (const kind of IELTS_TASK1_VISUAL_KINDS) {
      assert.ok(
        observedVisualKinds.has(kind),
        `Expected Task 1 visualKind "${kind}" to be exercised across M3 lessons`
      );
    }
    assert.equal(
      observedVisualKinds.size,
      IELTS_TASK1_VISUAL_KINDS.length,
      'M3 must exercise all 6/6 Task 1 visual kinds'
    );
  });

  it('3. exercises all 5/5 official Task 2 genres across M4 (l1..l8) with Nastaliq Urdu, watchlists, hints, and closed-book recall', () => {
    const exercisedTask2Genres = new Set<string>();

    for (let idx = 1; idx <= 8; idx += 1) {
      const lessonId = `ielts-m4-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M4 lesson ${lessonId}`);
      assert.equal(lesson.paper, 'writing_task2');
      assert.equal(lesson.content.mastery.kind, 'writing_task2');
      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu script`
      );

      if (lesson.content.mastery.kind === 'writing_task2') {
        const mastery = lesson.content.mastery;
        assert.equal(mastery.timeLimitMin, 40);
        assert.equal(mastery.minWords, 250);
        exercisedTask2Genres.add(mastery.genre);
        assert.ok(
          mastery.copiedPromptPhrasesToDiscount.length >= 3,
          `${lessonId} must define >= 3 copiedPromptPhrasesToDiscount`
        );
        assert.ok(
          mastery.mechanicalLinkerWatchlist.length >= 5,
          `${lessonId} must define >= 5 mechanicalLinkerWatchlist items`
        );
        assert.ok(
          mastery.ideaSupportHints.length >= 3,
          `${lessonId} must define >= 3 ideaSupportHints`
        );
      }

      assert.equal(lesson.content.recall.closedBookRule, true);
      assert.deepEqual(lesson.content.recall.spacedIntervalsDays, [1, 3, 7, 14]);
      assert.ok(
        lesson.content.recall.retrievalItems.length >= 3,
        `${lessonId} recall must have at least 3 retrievalItems`
      );
    }

    for (const genre of IELTS_WRITING_TASK2_GENRES) {
      assert.ok(
        exercisedTask2Genres.has(genre),
        `Official Task 2 genre "${genre}" is missing as mastery.genre across M4`
      );
    }
    assert.equal(
      exercisedTask2Genres.size,
      IELTS_WRITING_TASK2_GENRES.length,
      'M4 must cover all 5/5 official Task 2 genres'
    );
  });

  it('4. verifies all 15 Band 8.0 model responses (7 M3 + 8 M4) pass deterministic grading at Band >= 7.0 with zero ceiling alerts', () => {
    // 7 M3 Writing Task 1 Band 8.0 models
    for (let idx = 1; idx <= 7; idx += 1) {
      const lessonId = `ielts-m3-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson && lesson.content.mastery.kind === 'writing_task1');
      const mastery = lesson.content.mastery;

      const evalRes = buildDeterministicIeltsWritingEvaluation({
        kind: 'writing_task1',
        track: mastery.track,
        genre: mastery.genre,
        promptText: mastery.prompt,
        draftText: mastery.band8ModelResponse,
        minWords: mastery.minWords,
        requiredOverviewTrends: mastery.requiredOverviewTrends,
      });

      assert.ok(
        evalRes.scan.discountedWordCount >= mastery.minWords,
        `${lessonId} model response net words (${evalRes.scan.discountedWordCount}) must be >= ${mastery.minWords}`
      );
      assert.equal(
        evalRes.scan.copiedWordCount,
        0,
        `${lessonId} model response must have 0 copied prompt words (found ${evalRes.scan.copiedWordCount}: ${evalRes.scan.matchedCopiedPhrases.join(', ')})`
      );
      assert.equal(
        evalRes.scan.detectedMechanicalLinkers.length,
        0,
        `${lessonId} model response must contain 0 mechanical linkers (found ${evalRes.scan.detectedMechanicalLinkers.join(', ')})`
      );
      assert.equal(
        evalRes.passed,
        true,
        `${lessonId} model response must pass deterministic evaluation (band=${evalRes.overallBand})`
      );
      assert.ok(
        evalRes.overallBand >= 7.0,
        `${lessonId} model response must score Band >= 7.0, got ${evalRes.overallBand}`
      );
      assert.deepEqual(
        evalRes.ceilingAlerts,
        [],
        `${lessonId} model response must trigger zero ceiling alerts, got: ${evalRes.ceilingAlerts.join('; ')}`
      );
    }

    // 8 M4 Writing Task 2 Band 8.0 model essays
    for (let idx = 1; idx <= 8; idx += 1) {
      const lessonId = `ielts-m4-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson && lesson.content.mastery.kind === 'writing_task2');
      const mastery = lesson.content.mastery;

      const evalRes = buildDeterministicIeltsWritingEvaluation({
        kind: 'writing_task2',
        genre: mastery.genre,
        promptText: mastery.prompt,
        draftText: mastery.band8ModelEssay,
        minWords: mastery.minWords,
        copiedPromptPhrases: mastery.copiedPromptPhrasesToDiscount,
        mechanicalLinkerWatchlist: mastery.mechanicalLinkerWatchlist,
      });

      assert.ok(
        evalRes.scan.discountedWordCount >= mastery.minWords,
        `${lessonId} model essay net words (${evalRes.scan.discountedWordCount}) must be >= ${mastery.minWords}`
      );
      assert.equal(
        evalRes.scan.copiedWordCount,
        0,
        `${lessonId} model essay must have 0 copied prompt words (found ${evalRes.scan.copiedWordCount}: ${evalRes.scan.matchedCopiedPhrases.join(', ')})`
      );
      assert.equal(
        evalRes.scan.detectedMechanicalLinkers.length,
        0,
        `${lessonId} model essay must contain 0 mechanical linkers (found ${evalRes.scan.detectedMechanicalLinkers.join(', ')})`
      );
      assert.equal(
        evalRes.passed,
        true,
        `${lessonId} model essay must pass deterministic evaluation (band=${evalRes.overallBand})`
      );
      assert.ok(
        evalRes.overallBand >= 7.0,
        `${lessonId} model essay must score Band >= 7.0, got ${evalRes.overallBand}`
      );
      assert.deepEqual(
        evalRes.ceilingAlerts,
        [],
        `${lessonId} model essay must trigger zero ceiling alerts, got: ${evalRes.ceilingAlerts.join('; ')}`
      );
    }
  });
});
