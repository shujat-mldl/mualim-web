import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  buildDeterministicIeltsWritingEvaluation,
  enforceIeltsWritingRubricCeilings,
  isPlausibleIeltsWordToken,
  scanIeltsWritingDraft,
} from '../src/lib/ielts/writing-evaluator.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('IELTS Phase 3C — Writing Task 1 & Task 2 Evaluators, Ceiling Rules & Flagship Lessons ielts-m3-l1 / ielts-m4-l1', () => {
  it('scans raw vs. copied-prompt-discounted net words accurately without double-counting overlapping n-grams', () => {
    const prompt =
      'Some people argue that university tuition should be completely funded by the government for all domestic students, while others believe graduates ought to pay back a portion of their higher education costs once they enter full-time employment.';
    const explicitPhrases = [
      'university tuition should be completely funded by the government',
      'once they enter full-time employment',
    ];
    // Draft copies the exact 10-word explicit phrase (which also overlaps the 6+ word prompt n-gram) plus 10 original words
    const draft =
      'Many observers debate whether university tuition should be completely funded by the government as public budgets tighten across regions today.';

    const scan = scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: 'opinion_agree_disagree',
      promptText: prompt,
      draftText: draft,
      minWords: 250,
      copiedPromptPhrases: explicitPhrases,
    });

    assert.equal(scan.rawWordCount, 20);
    // "university tuition should be completely funded by the government" = 9 tokens (counted ONCE, never double-counted)
    assert.equal(scan.copiedWordCount, 9);
    assert.equal(scan.discountedWordCount, 11);
    assert.equal(scan.meetsNetWordMinimum, false);
    assert.equal(scan.wordDeficit, 239);
    assert.ok(scan.matchedCopiedPhrases.length >= 1);
  });

  it('enforces official Academic Task 1 missing-Overview TA <= 5.0 cap, under-length caps, single-paragraph CC <= 5.0, mechanical linkers CC <= 6.0, and GT letter tone warnings', () => {
    const dummyPrompt = 'Summarize electricity generation share by source.';

    // 1. Academic Task 1 with missing Overview + single paragraph -> TA <= 5.0 & CC <= 5.0
    const noOverviewText =
      'In 2005 coal generated 46% of electricity and in 2010 it generated 39% while in 2015 it reached 31% and fell to 21% in 2020 and 14% in 2025. ' +
      'Natural gas stood at 28% in 2005, 31% in 2010, 33% in 2015, 30% in 2020, and 26% in 2025. ' +
      'Hydroelectric power was 19% in 2005, 18% in 2010, 19% in 2015, 19% in 2020, and 18% in 2025. ' +
      'Solar and wind started at 7% in 2005, rose to 12% in 2010, reached 17% in 2015, climbed to 30% in 2020, and finished at 42% in 2025 across every grid measured in the dataset for this report.';

    const noOverviewScan = scanIeltsWritingDraft({
      kind: 'writing_task1',
      track: 'academic',
      genre: 'line_graph',
      promptText: dummyPrompt,
      draftText: noOverviewText,
      minWords: 150,
    });
    assert.equal(noOverviewScan.missingOverviewAlert, true);
    assert.equal(noOverviewScan.paragraphCount, 1);

    const cappedNoOverview = enforceIeltsWritingRubricCeilings({
      kind: 'writing_task1',
      minWords: 150,
      rawBands: { first: 8.0, CC: 7.5, LR: 7.5, GRA: 7.5 },
      scan: noOverviewScan,
    });
    assert.equal(cappedNoOverview.criteriaBands.first, 5.0);
    assert.equal(cappedNoOverview.criteriaBands.CC, 5.0);

    // 2. Under-length (< 75% -> 5.0; 75%..99% -> 5.5)
    const shortScan = scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: 'opinion_agree_disagree',
      promptText: dummyPrompt,
      draftText: Array.from({ length: 100 }, () => 'education').join(' '),
      minWords: 250,
    });
    const cappedShort = enforceIeltsWritingRubricCeilings({
      kind: 'writing_task2',
      minWords: 250,
      rawBands: { first: 8.0, CC: 7.5, LR: 7.5, GRA: 7.5 },
      scan: shortScan,
    });
    assert.equal(cappedShort.criteriaBands.first, 5.0);
    assert.equal(cappedShort.passed, false);

    const borderlineScan = scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: 'opinion_agree_disagree',
      promptText: dummyPrompt,
      draftText:
        Array.from({ length: 110 }, () => 'university').join(' ') +
        '\n\n' +
        Array.from({ length: 110 }, () => 'graduates').join(' '),
      minWords: 250,
    });
    const cappedBorderline = enforceIeltsWritingRubricCeilings({
      kind: 'writing_task2',
      minWords: 250,
      rawBands: { first: 7.5, CC: 7.5, LR: 7.5, GRA: 7.5 },
      scan: borderlineScan,
    });
    assert.equal(cappedBorderline.criteriaBands.first, 5.5);
    assert.equal(cappedBorderline.passed, false);

    // 3. Mechanical linkers >= 3 -> CC capped at 6.0
    const mechanicalDraft =
      'Firstly, higher fees deter many applicants.\n\nSecondly, public grants widen access.\n\nMoreover, society gains skilled engineers. In a nutshell, balanced funding works best.';
    const mechanicalScan = scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: 'opinion_agree_disagree',
      promptText: dummyPrompt,
      draftText: mechanicalDraft,
      minWords: 250,
      mechanicalLinkerWatchlist: [
        'Firstly',
        'Secondly',
        'Moreover',
        'In a nutshell',
      ],
    });
    assert.ok(mechanicalScan.detectedMechanicalLinkers.length >= 3);
    const cappedMech = enforceIeltsWritingRubricCeilings({
      kind: 'writing_task2',
      minWords: 250,
      rawBands: { first: 7.0, CC: 8.0, LR: 7.0, GRA: 7.0 },
      scan: mechanicalScan,
    });
    assert.equal(cappedMech.criteriaBands.CC, 6.0);

    // 4. GT Formal vs. Personal letter tone warnings
    const formalWithContraction = scanIeltsWritingDraft({
      kind: 'writing_task1',
      track: 'general_training',
      genre: 'gt_formal_letter',
      promptText: 'Write a formal complaint letter.',
      draftText: "Dear Sir or Madam, I can't accept the delayed parcel delivery.",
      minWords: 150,
    });
    assert.ok(formalWithContraction.toneWarning);

    const personalTooStiff = scanIeltsWritingDraft({
      kind: 'writing_task1',
      track: 'general_training',
      genre: 'gt_personal_letter',
      promptText: 'Write a letter to your friend.',
      draftText: 'Dear Sir or Madam, I hope our weekend trip stays confirmed.',
      minWords: 150,
    });
    assert.ok(personalTooStiff.toneWarning);
  });

  it('awards Band >= 6.5 (passed: true) on a strong 165+ word Task 1 report with Overview and fails when Overview is removed or length drops below 150', () => {
    const loaded = loadAndValidateAuthoredIeltsModules({
      unitsDir: resolve(ROOT, 'curriculum/ielts/units'),
      strictAll: false,
    });
    const m3l1 = loaded.authoredLessonsById['ielts-m3-l1'];
    assert.ok(m3l1 && m3l1.content.mastery.kind === 'writing_task1');

    const modelReport = m3l1.content.mastery.band8ModelResponse;
    const goodEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task1',
      track: 'academic',
      genre: 'line_graph',
      promptText: m3l1.content.mastery.prompt,
      draftText: modelReport,
      minWords: 150,
    });
    assert.ok(
      goodEval.overallBand >= 6.5,
      `Expected model Task 1 report to score >= 6.5, got ${goodEval.overallBand}`
    );
    assert.equal(goodEval.passed, true);
    assert.equal(goodEval.scan.hasClearOverview, true);

    // Remove the Overview paragraph (paragraph index 1) -> TA must cap at 5.0
    const paragraphs = modelReport.split('\n\n');
    const withoutOverview = [paragraphs[0], paragraphs[2], paragraphs[3]].join(
      '\n\n'
    );
    const missingOverviewEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task1',
      track: 'academic',
      genre: 'line_graph',
      promptText: m3l1.content.mastery.prompt,
      draftText: withoutOverview,
      minWords: 150,
    });
    assert.equal(missingOverviewEval.scan.missingOverviewAlert, true);
    assert.ok(missingOverviewEval.criteriaBands.first <= 5.0);
    assert.equal(missingOverviewEval.passed, false);
  });

  it('ClickUp z8rctf56mr: grades blank/gibberish non-attempts as Official Band 0.0, caps <=20-word drafts at Band 1.0, and guards valid English words', () => {
    const prompt =
      'Some people argue that cities should invest more in public transit than highways. Discuss both views and give your own opinion.';

    // Valid English words containing "erty"/"wert"-like letters must pass token plausibility
    assert.equal(isPlausibleIeltsWordToken('property'), true);
    assert.equal(isPlausibleIeltsWordToken('poverty'), true);
    assert.equal(isPlausibleIeltsWordToken('sdfds'), false);
    assert.equal(isPlausibleIeltsWordToken('qwerty'), false);

    // 1. Empty draft -> Official Band 0.0 across all 4 criteria
    const emptyEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task2',
      genre: 'discussion_both_views',
      promptText: prompt,
      draftText: '',
      minWords: 250,
    });
    assert.equal(emptyEval.overallBand, 0.0);
    assert.equal(emptyEval.criteriaBands.first, 0.0);
    assert.equal(emptyEval.criteriaBands.CC, 0.0);
    assert.equal(emptyEval.criteriaBands.LR, 0.0);
    assert.equal(emptyEval.criteriaBands.GRA, 0.0);
    assert.equal(emptyEval.passed, false);

    // 2. Exact user repro: 1-word gibberish "sdfds" -> Official Band 0.0 and zero false praise
    const sdfdsEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task2',
      genre: 'discussion_both_views',
      promptText: prompt,
      draftText: 'sdfds',
      minWords: 250,
    });
    assert.equal(sdfdsEval.scan.isNonAttemptOrGibberish, true);
    assert.equal(sdfdsEval.overallBand, 0.0);
    assert.equal(sdfdsEval.criteriaBands.first, 0.0);
    assert.equal(sdfdsEval.criteriaBands.CC, 0.0);
    assert.equal(sdfdsEval.criteriaBands.LR, 0.0);
    assert.equal(sdfdsEval.criteriaBands.GRA, 0.0);
    assert.equal(sdfdsEval.passed, false);
    assert.doesNotMatch(sdfdsEval.criteriaNotes.LR, /Solid lexical variety/i);

    // 3. Multi-word gibberish -> Official Band 0.0
    const multiGibberishEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task2',
      genre: 'discussion_both_views',
      promptText: prompt,
      draftText: 'asdf qwerty sdfd zxcv',
      minWords: 250,
    });
    assert.equal(multiGibberishEval.scan.isNonAttemptOrGibberish, true);
    assert.equal(multiGibberishEval.overallBand, 0.0);
    assert.equal(multiGibberishEval.passed, false);

    // 4. Valid 12-word English sentence (<= 20 net words) -> Official 2023 IELTS Band 1.0 ceiling
    const twelveWordEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task2',
      genre: 'discussion_both_views',
      promptText: prompt,
      draftText:
        'Public buses reduce traffic congestion and help daily commuters save travel time.',
      minWords: 250,
    });
    assert.equal(twelveWordEval.scan.isNonAttemptOrGibberish, false);
    assert.equal(twelveWordEval.scan.effectiveNetWords, 12);
    assert.ok(
      twelveWordEval.overallBand <= 1.0,
      `Expected <= 20-word response to cap at Band 1.0, got ${twelveWordEval.overallBand}`
    );
    assert.ok(twelveWordEval.criteriaBands.first <= 1.0);
    assert.ok(twelveWordEval.criteriaBands.CC <= 1.0);
    assert.ok(twelveWordEval.criteriaBands.LR <= 1.0);
    assert.ok(twelveWordEval.criteriaBands.GRA <= 1.0);
    assert.equal(twelveWordEval.passed, false);
  });

  it('validates authored m3.json (ielts-m3-l1) and m4.json (ielts-m4-l1) through the full pipeline with Nastaliq Urdu, datasets, and watchlists', () => {
    const fullReport = validateIeltsFullPipeline();
    assert.equal(
      fullReport.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${fullReport.errors.join('\n')}`
    );
    assert.equal(fullReport.generatedInSync, true);

    const loaded = loadAndValidateAuthoredIeltsModules({
      unitsDir: resolve(ROOT, 'curriculum/ielts/units'),
      strictAll: false,
    });
    assert.ok(
      loaded.authoredSkillLessonCount >= 4,
      `Expected >= 4 authored IELTS skill lessons, found ${loaded.authoredSkillLessonCount}`
    );

    const m3l1 = loaded.authoredLessonsById['ielts-m3-l1'];
    assert.ok(m3l1, 'Expected authored lesson ielts-m3-l1');
    assert.match(m3l1.content.eli5.urduMentalModel, /[\u0600-\u06FF]/);
    assert.equal(m3l1.content.mastery.kind, 'writing_task1');
    if (m3l1.content.mastery.kind === 'writing_task1') {
      assert.ok(m3l1.content.mastery.visualDataset);
      assert.equal(m3l1.content.mastery.visualDataset.categories.length, 5);
      assert.equal(m3l1.content.mastery.visualDataset.series.length, 4);
    }

    const m4l1 = loaded.authoredLessonsById['ielts-m4-l1'];
    assert.ok(m4l1, 'Expected authored lesson ielts-m4-l1');
    assert.match(m4l1.content.eli5.urduMentalModel, /[\u0600-\u06FF]/);
    assert.equal(m4l1.content.mastery.kind, 'writing_task2');
    if (m4l1.content.mastery.kind === 'writing_task2') {
      assert.ok(
        m4l1.content.mastery.copiedPromptPhrasesToDiscount.length >= 3
      );
      assert.ok(m4l1.content.mastery.mechanicalLinkerWatchlist.length >= 5);
    }
  });

  it('enforces zero Cobalt, zero forbidden terms, and Shared-Lab sign-out draft wipe across Phase 3C files', () => {
    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;
    const filesToCheck = [
      'curriculum/ielts/units/m3.json',
      'curriculum/ielts/units/m4.json',
      'src/lib/ielts/writing-evaluator.ts',
      'src/lib/ielts/writing-groq-grader.ts',
      'src/components/features/ielts/IeltsTask1VisualCanvas.tsx',
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
    ] as const;

    for (const relPath of filesToCheck) {
      const content = readRepoFile(relPath);
      assert.doesNotMatch(
        content,
        cobaltRegex,
        `${relPath} must contain ZERO Cobalt tokens or strings`
      );
      const forbidden = findIeltsForbiddenTerms(content);
      assert.deepEqual(
        forbidden,
        [],
        `${relPath} must contain ZERO forbidden terms, found: ${forbidden.join(', ')}`
      );
    }

    const studioSrc = readRepoFile(
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx'
    );
    assert.match(
      studioSrc,
      /subscribeLabSignOut/,
      'IeltsWritingMasteryStudio must subscribe to subscribeLabSignOut to wipe Shared-Lab drafts'
    );
  });
});
