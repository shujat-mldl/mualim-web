import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  getOlevelAuthoredLesson,
  getOlevelHubCatalogData,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import {
  detectConsecutiveContentWordLifts,
  evaluateOlevelPaper1Submission,
  splitTextAtWordCeiling,
  validatePrecisTitle,
} from '../src/lib/olevel/paper1-reading-evaluator.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-2 — Paper 1 Reading, Own-Words Lock, Writer’s Effects & 150w Summary / 1/3 Précis Mastery (18/40 Live)', () => {
  it('Test 1 — Blueprint & 18 Authored Lessons Parity (OB1=5, OB2=7, OB3=6, >=450w [¶1] Passages, 5 Stages, Nastaliq & Core Bridges)', () => {
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.totalSkillLessons, 40);
    assert.ok(
      catalog.authoredSkillLessons >= 18,
      `Expected >= 18 authored skill lessons, got ${catalog.authoredSkillLessons}`
    );

    const ob1Ids = ['ob1-l1', 'ob1-l2', 'ob1-l3', 'ob1-l4', 'ob1-l5'];
    const ob2Ids = [
      'ob2-l1',
      'ob2-l2',
      'ob2-l3',
      'ob2-l4',
      'ob2-l5',
      'ob2-l6',
      'ob2-l7',
    ];
    const ob3Ids = [
      'ob3-l1',
      'ob3-l2',
      'ob3-l3',
      'ob3-l4',
      'ob3-l5',
      'ob3-l6',
    ];

    assert.ok(
      Object.keys(OLEVEL_AUTHORED_LESSONS_BY_ID).length >= 18,
      `Expected >= 18 authored lessons in lookup`
    );

    for (const id of [...ob1Ids, ...ob2Ids, ...ob3Ids]) {
      const entry = getOlevelAuthoredLesson(id);
      assert.ok(entry, `Expected authored lesson ${id}`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.ok(entry.slot.coreUnitBridges.length >= 1, `${id} needs core unit bridges`);
      assert.ok(
        (entry.content.examinerBriefing.urduSummary.match(/[\u0600-\u06FF]/g) ?? [])
          .length >= 15,
        `${id} must contain Nastaliq Urdu summary`
      );
      assert.equal(entry.content.markSchemeContrast.pairs.length, 3);
      assert.equal(entry.content.commandWordTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 2);
      assert.ok(entry.content.timedScriptStudio.modelResponseText.length > 100);
    }

    // Verify all 13 OB2 & OB3 lessons have rich Paper 1 studios with [¶1] passages >= 450 words
    for (const id of [...ob2Ids, ...ob3Ids]) {
      const entry = getOlevelAuthoredLesson(id)!;
      const studio = entry.content.paper1Studio;
      assert.ok(studio, `${id} must define paper1Studio`);
      assert.equal(studio.paragraphs[0]?.label, '[¶1]');
      assert.ok(studio.paragraphs.length >= 5, `${id} must have >= 5 paragraphs`);
      const totalWords = studio.paragraphs
        .map((p) => p.text)
        .join(' ')
        .trim()
        .split(/\s+/).length;
      assert.ok(
        totalWords >= 450,
        `${id} passage has ${totalWords} words; expected >= 450`
      );
    }
  });

  it('Test 2 — Mode A Comprehension, Own-Words Paraphrase Lock (EG-OB-01), Point Bundling (EG-OB-09) & Q3(b) 5-Mark Implicit Attitude', () => {
    const ob2L1 = getOlevelAuthoredLesson('ob2-l1')!;
    const specL1 = ob2L1.content.paper1Studio!;

    // 1. Clean own-words full model answers pass 12/12
    const cleanEval = evaluateOlevelPaper1Submission(specL1, {
      mode: 'comprehension_and_attitude',
      subAnswers: Object.fromEntries(
        specL1.comprehensionQuestions!.map((q) => [q.id, q.modelAnswer])
      ),
    });
    assert.equal(cleanEval.marksAwarded, 12);
    assert.equal(cleanEval.passed, true);
    assert.equal(cleanEval.criticalBlockers.length, 0);

    // 2. Verbatim 4+ content-word lifting on requiresOwnWords item (Q1c) breaches Own-Words Lock (EG-OB-01)
    const liftedEval = evaluateOlevelPaper1Submission(specL1, {
      mode: 'comprehension_and_attitude',
      subAnswers: {
        'ob2-l1-q3':
          'Bilal had never marched on glazed mountain timber in thin air and a careless slip near the missing handrail would send him straight into the grey torrent.',
      },
    });
    const q3Res = liftedEval.comprehensionBreakdown!.find(
      (r) => r.id === 'ob2-l1-q3'
    )!;
    assert.ok(q3Res.liftedSpans.length >= 1, 'Expected verbatim lift detected');
    assert.ok(liftedEval.triggeredGenomeIds.includes('EG-OB-01'));
    assert.equal(liftedEval.passed, false);

    // 3. Single-point bundling on 2-mark Q1(d) (repeating brake problem twice without naming rear tyre) scores 1/2 & flags EG-OB-09
    const bundledEval = evaluateOlevelPaper1Submission(specL1, {
      mode: 'comprehension_and_attitude',
      subAnswers: {
        'ob2-l1-q4':
          'First the hydraulic brake line was leaking fluid badly by the hub, and secondly the brakes were too weak to hold the heavy truck safely down a slope.',
      },
    });
    const q4Res = bundledEval.comprehensionBreakdown!.find(
      (r) => r.id === 'ob2-l1-q4'
    )!;
    assert.equal(q4Res.marksAwarded, 1);
    assert.equal(q4Res.bundlingFlagged, true);
    assert.ok(bundledEval.triggeredGenomeIds.includes('EG-OB-09'));

    // 4. Q3(b) 5-Mark Implicit Attitude on ob2-l4 requires stance adjective + textual cue + implicit why
    const ob2L4 = getOlevelAuthoredLesson('ob2-l4')!;
    const specL4 = ob2L4.content.paper1Studio!;
    const fullAttitudeEval = evaluateOlevelPaper1Submission(specL4, {
      mode: 'comprehension_and_attitude',
      subAnswers: Object.fromEntries(
        specL4.comprehensionQuestions!.map((q) => [q.id, q.modelAnswer])
      ),
    });
    const attQ1 = fullAttitudeEval.comprehensionBreakdown!.find(
      (r) => r.id === 'ob2-l4-q1'
    )!;
    assert.equal(attQ1.marksAwarded, 5);
    assert.equal(attQ1.attitudeComponents?.hasAttitudeLabel, true);
    assert.equal(attQ1.attitudeComponents?.hasTextualCue, true);
    assert.equal(attQ1.attitudeComponents?.hasImplicitWhy, true);

    const flatAttitudeEval = evaluateOlevelPaper1Submission(specL4, {
      mode: 'comprehension_and_attitude',
      subAnswers: {
        'ob2-l4-q1':
          'Many people visit northern mountains in July and take photos on the trail.',
      },
    });
    const flatQ1 = flatAttitudeEval.comprehensionBreakdown!.find(
      (r) => r.id === 'ob2-l4-q1'
    )!;
    assert.equal(flatQ1.attitudeComponents?.hasAttitudeLabel, false);
    assert.ok(flatQ1.marksAwarded <= 1);
    assert.ok(flatAttitudeEval.triggeredGenomeIds.includes('EG-OB-05'));
  });

  it('Test 3 — Mode B Writer’s Effects 3-Step Connotation Zoom (Distractor Quote Penalty, EG-OB-03 Feature-Spotting & EG-OB-06 Banned Clichés)', () => {
    const ob3L1 = getOlevelAuthoredLesson('ob3-l1')!;
    const spec = ob3L1.content.paper1Studio!;
    const weSpec = spec.writersEffectsSpec!;

    // 1. A* Model Selection + Overview + 3-Step Zoom passes 9/9
    const aStarEval = evaluateOlevelPaper1Submission(spec, {
      mode: 'writers_effects_zoom',
      selectedQuoteIds: weSpec.quoteBank
        .filter((q) => q.isHighYield)
        .map((q) => q.id),
      overviewText: weSpec.modelOverview,
      zoomAnalysisText: weSpec.modelZoomAnalysis,
    });
    assert.equal(aStarEval.marksAwarded, 9);
    assert.equal(aStarEval.passed, true);
    assert.equal(aStarEval.writersEffectsBreakdown?.overviewCredited, true);
    assert.equal(
      aStarEval.writersEffectsBreakdown?.distractorSelectedQuotes.length,
      0
    );

    // 2. Picking flat literal distractors + bare technique-spotting + banned cliché triggers EG-OB-03 & EG-OB-06 and fails
    const weakEval = evaluateOlevelPaper1Submission(spec, {
      mode: 'writers_effects_zoom',
      selectedQuoteIds: ['q-roster', 'q-ten-min', 'q-clawed'],
      overviewText: 'This paragraph describes a storm.',
      zoomAnalysisText:
        'The writer uses personification in "clawed hungrily" and metaphor in "checked his laminated roster". This creates a vivid picture in the reader’s mind and makes the reader want to read on.',
    });
    assert.equal(weakEval.passed, false);
    assert.ok(
      weakEval.writersEffectsBreakdown!.distractorSelectedQuotes.length >= 2
    );
    assert.ok(weakEval.writersEffectsBreakdown!.bannedClicheMatches.length >= 1);
    assert.equal(weakEval.writersEffectsBreakdown!.techniqueOnlyFlagged, true);
    assert.ok(weakEval.triggeredGenomeIds.includes('EG-OB-03'));
    assert.ok(weakEval.triggeredGenomeIds.includes('EG-OB-06'));
  });

  it('Test 4 — Mode C 150-Word Examiner Cutoff Physics (Points Past Cutoff Score 0), Bullet/Opinion Penalties & FBISE 1/3 Précis Title Validation', () => {
    const ob3L5 = getOlevelAuthoredLesson('ob3-l5')!;
    const specL5 = ob3L5.content.paper1Studio!;

    // 1. Clean <=150w model summary passes cleanly
    const cleanSummary = evaluateOlevelPaper1Submission(specL5, {
      mode: 'summary_and_precis_compression',
      summaryText: specL5.summaryPrecisSpec!.modelSummaryText,
    });
    assert.equal(cleanSummary.passed, true);
    assert.equal(cleanSummary.summaryBreakdown?.wordsOverCeiling, 0);
    assert.equal(cleanSummary.summaryBreakdown?.pointsLostAfterCutoff, 0);

    // 2. Prove points placed AFTER word 150 score ZERO marks & trigger EG-OB-02 cutoff telemetry
    const filler152 = Array.from(
      { length: 152 },
      (_, i) => `padding${i}`
    ).join(' ');
    const overflowDraft = `${filler152} Cities install pale roof coatings, plant native street trees, lay porous paving blocks, build shaded courtyards, and fix outdated municipal building codes despite dust washing, landlords, water scarcity, and buried cables.`;
    const splitCheck = splitTextAtWordCeiling(overflowDraft, 150);
    assert.ok(splitCheck.wordsOverCeiling > 20);

    const cutoffEval = evaluateOlevelPaper1Submission(specL5, {
      mode: 'summary_and_precis_compression',
      summaryText: overflowDraft,
    });
    assert.equal(cutoffEval.summaryBreakdown?.readingContentMarks, 0);
    assert.equal(cutoffEval.summaryBreakdown?.pointsCapturedBeforeCutoff, 0);
    assert.ok(cutoffEval.summaryBreakdown!.pointsLostAfterCutoff >= 6);
    assert.ok(cutoffEval.triggeredGenomeIds.includes('EG-OB-02'));
    assert.equal(cutoffEval.passed, false);

    // 3. Bullet list + first-person opinion injection penalised with EG-OB-02 & EG-OB-11
    const bulletOpinionEval = evaluateOlevelPaper1Submission(specL5, {
      mode: 'summary_and_precis_compression',
      summaryText:
        '- Pale roof coatings cut heat\n- Native trees shade streets\n- In my opinion, we should all plant trees immediately.',
    });
    assert.equal(bulletOpinionEval.summaryBreakdown?.hasBulletFormatting, true);
    assert.equal(bulletOpinionEval.summaryBreakdown?.hasOpinionInjection, true);
    assert.ok(bulletOpinionEval.triggeredGenomeIds.includes('EG-OB-02'));
    assert.ok(bulletOpinionEval.triggeredGenomeIds.includes('EG-OB-11'));
    assert.equal(bulletOpinionEval.passed, false);

    // 4. FBISE 1/3 Précis Title validation on ob3-l6
    const ob3L6 = getOlevelAuthoredLesson('ob3-l6')!;
    const specL6 = ob3L6.content.paper1Studio!;

    assert.equal(
      validatePrecisTitle('Attention Fragmentation and Deep Reading').valid,
      true
    );
    assert.equal(validatePrecisTitle('Reading.').valid, false);
    assert.equal(
      validatePrecisTitle('I think smartphones are destroying reading habits.')
        .valid,
      false
    );

    const noTitlePrecis = evaluateOlevelPaper1Submission(specL6, {
      mode: 'summary_and_precis_compression',
      precisTitle: '',
      summaryText: specL6.summaryPrecisSpec!.modelSummaryText,
    });
    assert.equal(noTitlePrecis.summaryBreakdown?.precisTitleValid, false);
    assert.ok(noTitlePrecis.triggeredGenomeIds.includes('EG-OB-11'));
    assert.equal(noTitlePrecis.passed, false);

    const validPrecis = evaluateOlevelPaper1Submission(specL6, {
      mode: 'summary_and_precis_compression',
      precisTitle: specL6.summaryPrecisSpec!.modelTitle,
      summaryText: specL6.summaryPrecisSpec!.modelSummaryText,
    });
    assert.equal(validPrecis.summaryBreakdown?.precisTitleValid, true);
    assert.equal(validPrecis.passed, true);

    // Verify 4+ content-word lift helper catches exact passage lifts directly
    const liftHits = detectConsecutiveContentWordLifts(
      'Constant phone alerts infinite scroll feeds rapid headline snippets train young minds.',
      specL6.paragraphs[0]!.text,
      4
    );
    assert.ok(liftHits.length >= 1);
  });

  it('Test 5 — Post-Wave-OB-6 Entry-Surface Isolation, Compact-Laptop dvh CSS Bounds, Balanced Braces Across All 5 Stylesheets & UI Hygiene', () => {
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const rel of clutterFreeEntrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/olevel\b|\/board-prep\b|O-Level/i,
        `${rel} must remain free of /olevel banners`
      );
    }
    for (const navFile of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
    ]) {
      const navSrc = readRepoFile(navFile);
      assert.match(navSrc, /\/olevel\b/);
      assert.doesNotMatch(navSrc, /\/pte\b|\/duolingo\b|Coming\s+Soon/i);
    }

    const stylesheets = [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
      'src/app/(student)/olevel/olevel.css',
    ];
    for (const cssPath of stylesheets) {
      const css = readRepoFile(cssPath);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      assert.equal(
        opens,
        closes,
        `Unbalanced braces in ${cssPath}: {=${opens} vs }=${closes}`
      );
    }

    const olevelCss = readRepoFile('src/app/(student)/olevel/olevel.css');
    assert.match(
      olevelCss,
      /\.olevel-paper1-passage-scroll\s*\{[\s\S]*?max-height:\s*calc\(100dvh - 190px\);/
    );
    assert.match(
      olevelCss,
      /\.olevel-paper1-workbench-pane\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?max-height:\s*calc\(100dvh - 92px\);/
    );
    assert.match(
      olevelCss,
      /@media \(max-width: 1079px\)\s*\{[\s\S]*?\.olevel-paper1-workbench-pane,\s*\.olevel-paper1-passage-scroll\s*\{[\s\S]*?position:\s*static;[\s\S]*?max-height:\s*none;/
    );
    assert.match(
      olevelCss,
      /@media print\s*\{[\s\S]*?\.olevel-paper1-workbench-pane,\s*\.olevel-paper1-passage-scroll\s*\{[\s\S]*?position:\s*static !important;[\s\S]*?max-height:\s*none !important;/
    );

    for (const m of olevelCss.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
      const val = Number(m[1]);
      const unit = (m[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(val >= 12, `Sub-12px font-size in olevel.css: ${m[0]}`);
      } else if (unit === 'rem') {
        assert.ok(val >= 0.75, `Sub-0.75rem font-size in olevel.css: ${m[0]}`);
      }
    }

    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    const filesToAudit = [
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/app/(student)/olevel/olevel.css',
      'src/lib/olevel/corpus-ob2.ts',
      'src/lib/olevel/corpus-ob3.ts',
    ];
    for (const rel of filesToAudit) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(src, /<h3\b/i, `${rel} must contain zero <h3> skips`);
      assert.doesNotMatch(
        src,
        /\bPrompt\b/,
        `${rel} must contain zero capital-P "Prompt" jargon`
      );
      assert.equal(
        forbiddenPaletteRe.test(src),
        false,
        `${rel} must contain zero Cobalt/purple hex tokens`
      );
    }
  });

  it('Test 6 — Server Action Security (Server-Side Paper 1 Evaluation + Zero service_role)', () => {
    const actionsSrc = readRepoFile('src/lib/olevel/actions.ts');
    assert.match(actionsSrc, /evaluateOlevelPaper1Submission/);
    assert.match(actionsSrc, /paper1Submission/);
    assert.doesNotMatch(
      actionsSrc,
      /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i
    );
  });
});
