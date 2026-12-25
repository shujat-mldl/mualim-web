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
  evaluateOlevelPaper2Submission,
  OLEVEL_PAPER2_CALIBRATION_SCRIPTS,
} from '../src/lib/olevel/paper2-writing-evaluator.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-3 — Paper 2 Directed Writing, Composition, Redline Surgery & Blind Examiner Calibration (34/40 Live)', () => {
  it('Test 1 — 34/40 Authored Lessons Parity (OB1=5 + OB2=7 + OB3=6 + OB4=8 + OB5=8, Nastaliq, 5 Stages & Paper 2 Studios)', () => {
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.totalSkillLessons, 40);
    assert.ok(
      catalog.authoredSkillLessons >= 34,
      `Expected >= 34 authored skill lessons, got ${catalog.authoredSkillLessons}`
    );
    assert.ok(Object.keys(OLEVEL_AUTHORED_LESSONS_BY_ID).length >= 34);

    const ob4Ids = [
      'ob4-l1',
      'ob4-l2',
      'ob4-l3',
      'ob4-l4',
      'ob4-l5',
      'ob4-l6',
      'ob4-l7',
      'ob4-l8',
    ];
    const ob5Ids = [
      'ob5-l1',
      'ob5-l2',
      'ob5-l3',
      'ob5-l4',
      'ob5-l5',
      'ob5-l6',
      'ob5-l7',
      'ob5-l8',
    ];

    for (const id of [...ob4Ids, ...ob5Ids]) {
      const entry = getOlevelAuthoredLesson(id);
      assert.ok(entry, `Expected authored lesson ${id}`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.ok(entry.slot.coreUnitBridges.length >= 1);
      assert.ok(
        (entry.content.examinerBriefing.urduSummary.match(/[\u0600-\u06FF]/g) ?? [])
          .length >= 15,
        `${id} must contain Nastaliq Urdu summary`
      );
      assert.equal(entry.content.markSchemeContrast.pairs.length, 3);
      assert.equal(entry.content.commandWordTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 2);
      assert.ok(entry.content.paper2Studio, `${id} must define paper2Studio`);
      assert.ok(entry.content.timedScriptStudio.modelResponseText.length > 100);
    }

    // Verify all 8 OB4 lessons have dual opposing stimuli and all 8 OB5 lessons have 4-box planners
    for (const id of ob4Ids) {
      const p2 = getOlevelAuthoredLesson(id)!.content.paper2Studio!;
      assert.ok(p2.directedSpec, `${id} must define directedSpec`);
      assert.equal(p2.directedSpec!.stimulusTexts.length, 2);
    }
    for (const id of ob5Ids) {
      const p2 = getOlevelAuthoredLesson(id)!.content.paper2Studio!;
      assert.ok(p2.compositionSpec, `${id} must define compositionSpec`);
      assert.equal(p2.compositionSpec!.plannerBoxes.length, 4);
    }
  });

  it('Test 2 — Directed Writing Genre Locks, Anti-Lifting (EG-OB-01), Colonial Calques (EG-OB-08) & R3 Counter-Evaluation (EG-OB-05)', () => {
    // 1. Speech genre lock rejects "Dear Sir" letter salutations + colonial calques + fence-sitting
    const ob4L2 = getOlevelAuthoredLesson('ob4-l2')!.content.paper2Studio!;
    const flawedSpeech = evaluateOlevelPaper2Submission(ob4L2, {
      activeTab: 'timed_studio',
      draftText:
        'Dear Sir and Respected Principal, I beg to state my speech about annual prize days. Walking across the auditorium stage to receive a gold-embossed shield validates months of solitary evening revision. Students cannot cope up with messy projects. Both sides have interesting ideas to think about. Yours sincerely, Student.',
    });
    assert.equal(flawedSpeech.passed, false);
    assert.equal(flawedSpeech.directedBreakdown?.genreConventionPassed, false);
    assert.equal(flawedSpeech.directedBreakdown?.hasCounterEvaluation, false);
    assert.ok(flawedSpeech.directedBreakdown!.liftedSpans.length >= 1);
    assert.ok(flawedSpeech.directedBreakdown!.colonialCalqueHits.length >= 1);
    assert.ok(flawedSpeech.triggeredGenomeIds.includes('EG-OB-01'));
    assert.ok(flawedSpeech.triggeredGenomeIds.includes('EG-OB-05'));
    assert.ok(flawedSpeech.triggeredGenomeIds.includes('EG-OB-08'));

    // 2. Band 5 Speech, Formal Letter, Subheaded Report & Magazine Article models all pass cleanly
    for (const id of ['ob4-l1', 'ob4-l2', 'ob4-l3', 'ob4-l4', 'ob4-l5', 'ob4-l6', 'ob4-l7']) {
      const p2 = getOlevelAuthoredLesson(id)!.content.paper2Studio!;
      const ev = evaluateOlevelPaper2Submission(p2, {
        activeTab: 'timed_studio',
        draftText: p2.directedSpec!.modelBand5Script,
      });
      assert.equal(ev.passed, true, `Expected ${id} Band 5 model to pass`);
      assert.equal(ev.directedBreakdown?.genreConventionPassed, true);
      assert.equal(ev.directedBreakdown?.hasCounterEvaluation, true);
      assert.equal(ev.directedBreakdown?.liftedSpans.length, 0);
      assert.equal(ev.directedBreakdown?.colonialCalqueHits.length, 0);
    }
  });

  it('Test 3 — Composition Guardrails (Descriptive Plot Drift EG-OB-04, Melodrama Clichés EG-OB-06, Comma Splices EG-OB-07 & Tense Sliding EG-OB-10)', () => {
    // 1. Descriptive plot drift caught on ob5-l1
    const ob5L1 = getOlevelAuthoredLesson('ob5-l1')!.content.paper2Studio!;
    const plotDriftEval = evaluateOlevelPaper2Submission(ob5L1, {
      activeTab: 'timed_studio',
      draftText:
        'First I woke up early and drove to the fruit market with my uncle. We bought apples, he was very cheerful. Suddenly a thief grabbed a box and ran down the lane while police chased him loudly. Finally we went home safely and ate breakfast.',
    });
    assert.equal(plotDriftEval.passed, false);
    assert.equal(plotDriftEval.compositionBreakdown?.plotDriftDetected, true);
    assert.ok(plotDriftEval.compositionBreakdown!.commaSpliceCount >= 1);
    assert.ok(plotDriftEval.triggeredGenomeIds.includes('EG-OB-04'));
    assert.ok(plotDriftEval.triggeredGenomeIds.includes('EG-OB-07'));

    // 2. Narrative clichés + tense sliding caught on ob5-l3
    const ob5L3 = getOlevelAuthoredLesson('ob5-l3')!.content.paper2Studio!;
    const narrativeFlawEval = evaluateOlevelPaper2Submission(ob5L3, {
      activeTab: 'timed_studio',
      draftText:
        'I walked onto Platform Four, glanced at the clock, and stepped near the rail. Like a bolt from the blue, my blood froze in my veins. I rush past the gate, check my bag, and grab my ticket while the guard watches calmly. Then my alarm rang and I woke up realizing it was all a dream.',
    });
    assert.equal(narrativeFlawEval.passed, false);
    assert.ok(narrativeFlawEval.compositionBreakdown!.clicheHits.length >= 2);
    assert.equal(narrativeFlawEval.compositionBreakdown?.tenseShiftDetected, true);
    assert.ok(narrativeFlawEval.triggeredGenomeIds.includes('EG-OB-06'));
    assert.ok(narrativeFlawEval.triggeredGenomeIds.includes('EG-OB-10'));

    // 3. All Band 5 Descriptive, Narrative & FBISE Discursive models pass cleanly
    for (const id of ['ob5-l1', 'ob5-l2', 'ob5-l3', 'ob5-l4', 'ob5-l5', 'ob5-l6', 'ob5-l7']) {
      const p2 = getOlevelAuthoredLesson(id)!.content.paper2Studio!;
      const ev = evaluateOlevelPaper2Submission(p2, {
        activeTab: 'timed_studio',
        draftText: p2.compositionSpec!.modelBand5Script,
      });
      assert.equal(ev.passed, true, `Expected ${id} Band 5 model to pass`);
      assert.equal(ev.compositionBreakdown?.plotDriftDetected, false);
      assert.equal(ev.compositionBreakdown?.clicheHits.length, 0);
      assert.equal(ev.compositionBreakdown?.tenseShiftDetected, false);
    }
  });

  it('Test 4 — Redline Surgery (All 16 OB4/OB5 Challenges) & 6-Script Blind Examiner Calibration Lab (+-2 Mark Tolerance)', () => {
    const allPaper2Ids = [
      'ob4-l1',
      'ob4-l2',
      'ob4-l3',
      'ob4-l4',
      'ob4-l5',
      'ob4-l6',
      'ob4-l7',
      'ob4-l8',
      'ob5-l1',
      'ob5-l2',
      'ob5-l3',
      'ob5-l4',
      'ob5-l5',
      'ob5-l6',
      'ob5-l7',
      'ob5-l8',
    ];

    for (const id of allPaper2Ids) {
      const p2 = getOlevelAuthoredLesson(id)!.content.paper2Studio!;
      const flawedRes = evaluateOlevelPaper2Submission(p2, {
        activeTab: 'redline_surgery',
        redlineDraftText: p2.redlineChallenge.flawedBand3Script,
      });
      assert.equal(
        flawedRes.passed,
        false,
        `${id} raw Band 3 flawed script must fail Redline Surgery`
      );
      assert.ok(flawedRes.redlineBreakdown!.remainingDefects.length >= 3);

      const upgradedRes = evaluateOlevelPaper2Submission(p2, {
        activeTab: 'redline_surgery',
        redlineDraftText: p2.redlineChallenge.upgradedBand5Reference,
      });
      assert.equal(
        upgradedRes.passed,
        true,
        `${id} upgraded Band 5 reference must pass Redline Surgery`
      );
      assert.equal(upgradedRes.redlineBreakdown!.remainingDefects.length, 0);
      assert.ok(upgradedRes.redlineBreakdown!.upgradedMarksOutOf25 >= 21);
    }

    // All 6 Blind Calibration scripts (3 Directed + 3 Composition) score cleanly within +-2 marks
    assert.equal(OLEVEL_PAPER2_CALIBRATION_SCRIPTS.length, 6);
    const capstoneSpec = getOlevelAuthoredLesson('ob4-l8')!.content.paper2Studio!;
    for (const cal of OLEVEL_PAPER2_CALIBRATION_SCRIPTS) {
      const exactPass = evaluateOlevelPaper2Submission(capstoneSpec, {
        activeTab: 'blind_calibration',
        calibrationScriptId: cal.id,
        guessedReadingOrContentMarks: cal.officialReadingOrContentMarks,
        guessedWritingOrStyleMarks: cal.officialWritingOrStyleMarks,
        selectedRationale: cal.correctRationale,
      });
      assert.equal(exactPass.passed, true, `Exact calibration failed on ${cal.id}`);
      assert.equal(exactPass.calibrationBreakdown?.withinTolerance, true);

      const offByFourFail = evaluateOlevelPaper2Submission(capstoneSpec, {
        activeTab: 'blind_calibration',
        calibrationScriptId: cal.id,
        guessedReadingOrContentMarks: Math.max(
          0,
          cal.officialReadingOrContentMarks - 3
        ),
        guessedWritingOrStyleMarks: Math.max(
          0,
          cal.officialWritingOrStyleMarks - 3
        ),
        selectedRationale: cal.correctRationale,
      });
      assert.equal(
        offByFourFail.passed,
        false,
        `Out-of-tolerance guess must fail on ${cal.id}`
      );
    }
  });

  it('Test 5 — Post-Wave-OB-6 Entry-Surface Isolation, Compact-Laptop 3-Col Slider & dvh CSS Bounds, Balanced Braces Across All 5 Stylesheets & UI Hygiene', () => {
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
      /\.olevel-paper2-editor-pane\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?max-height:\s*calc\(100dvh - 92px\);/
    );
    assert.match(
      olevelCss,
      /@media \(max-width: 1320px\) and \(min-width: 1080px\)\s*\{[\s\S]*?\.olevel-calibration-sliders-grid\s*\{[\s\S]*?repeat\(3,/
    );
    assert.match(
      olevelCss,
      /@media \(max-width: 1079px\)\s*\{[\s\S]*?\.olevel-paper2-editor-pane\s*\{[\s\S]*?position:\s*static;[\s\S]*?max-height:\s*none;/
    );
    assert.match(
      olevelCss,
      /@media print\s*\{[\s\S]*?\.olevel-paper2-editor-pane\s*\{[\s\S]*?position:\s*static !important;[\s\S]*?max-height:\s*none !important;/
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
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/app/(student)/olevel/olevel.css',
      'src/lib/olevel/corpus-ob4.ts',
      'src/lib/olevel/corpus-ob5.ts',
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

  it('Test 6 — Server Action Security (Server-Side Paper 2 Evaluation + Zero service_role)', () => {
    const actionsSrc = readRepoFile('src/lib/olevel/actions.ts');
    assert.match(actionsSrc, /evaluateOlevelPaper2Submission/);
    assert.match(actionsSrc, /paper2Submission/);
    assert.doesNotMatch(
      actionsSrc,
      /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i
    );
  });
});
