import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  filterOlevelCatalogForTrack,
  getOlevelAuthoredLesson,
  getOlevelHubCatalogData,
  isOlevelLessonRelevantToTrack,
  OLEVEL_ALL_SKILL_LESSONS,
  resolveNextOlevelLessonIdForTrack,
} from '../src/lib/olevel/blueprint.ts';
import {
  evaluateOlevelDiagnosticTriage,
  getTrackFilteredOlevelDiagnosticItems,
  OLEVEL_DIAGNOSTIC_ITEMS,
} from '../src/lib/olevel/diagnostic-triage.ts';
import {
  evaluateOlevelGradeSimulator,
  OLEVEL_TRACK_PROFILES,
  resolveOlevelTrackSummaryPolicy,
} from '../src/lib/olevel/mark-scheme-math.ts';
import { evaluateOlevelPaper1Submission } from '../src/lib/olevel/paper1-reading-evaluator.ts';
import { evaluateOlevelPaper2Submission } from '../src/lib/olevel/paper2-writing-evaluator.ts';
import type { OlevelExamTrackId } from '../src/types/olevel.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-R3 — Active Track Isolation, Track-Dynamic Summary Ceilings, Authentic 1123 Q2(a)–2(e), In-Role Q3(b), 25m Policy Email & Official 2024–2025 Thresholds', () => {
  it('Test 1 — Strict Track Isolation Across Blueprint, Diagnostic & Next-Lesson Chain (Preserving 40-Lesson Master Catalog)', () => {
    const masterCatalog = getOlevelHubCatalogData();
    assert.equal(masterCatalog.totalSkillLessons, 40);
    assert.equal(masterCatalog.authoredSkillLessons, 40);
    assert.equal(OLEVEL_ALL_SKILL_LESSONS.length, 40);

    // Filtered Cambridge 1123 catalog excludes pure 0500, 0510, Oral Endorsement, and FBISE/BISE lessons
    const filtered1123 = filterOlevelCatalogForTrack(
      masterCatalog,
      'cambridge_1123',
      false
    );
    const lessonIds1123 = new Set(
      filtered1123.modules.flatMap((m) => (m.lessons ?? []).map((l) => l.id))
    );
    assert.equal(filtered1123.totalSkillLessons, lessonIds1123.size);
    assert.ok(
      filtered1123.totalSkillLessons > 20 && filtered1123.totalSkillLessons < 40,
      `Expected focused 1123 lesson count, got ${filtered1123.totalSkillLessons}`
    );

    const excludedFrom1123 = [
      'ob2-l5',
      'ob3-l3',
      'ob3-l6',
      'ob4-l6',
      'ob4-l7',
      'ob5-l7',
      'ob6-l1',
      'ob6-l2',
      'ob6-l3',
      'ob6-l4',
      'ob6-l5',
      'ob6-l6',
    ];
    for (const badId of excludedFrom1123) {
      assert.equal(
        lessonIds1123.has(badId),
        false,
        `cambridge_1123 filtered catalog must exclude ${badId}`
      );
    }

    // OB8 mock slots for cambridge_1123 are strictly ob8-m1, ob8-m2, ob8-m3
    const ob8Mod1123 = filtered1123.modules.find((m) => m.id === 'ob8');
    assert.ok(ob8Mod1123?.mockSlots);
    assert.deepEqual(
      ob8Mod1123!.mockSlots!.map((s) => s.id),
      ['ob8-m1', 'ob8-m2', 'ob8-m3']
    );

    // showAllTracks=true restores full 40-lesson master catalog
    const allShown = filterOlevelCatalogForTrack(
      masterCatalog,
      'cambridge_1123',
      true
    );
    assert.equal(allShown.totalSkillLessons, 40);

    // resolveNextOlevelLessonIdForTrack walks an unbroken cambridge_1123 chain without hitting non-1123 lessons
    const walked1123: string[] = ['ob1-l1'];
    let cursor: string | null = 'ob1-l1';
    while (cursor) {
      const next = resolveNextOlevelLessonIdForTrack(cursor, 'cambridge_1123');
      if (!next) break;
      walked1123.push(next);
      cursor = next;
    }
    assert.equal(walked1123.length, lessonIds1123.size);
    for (const id of walked1123) {
      assert.ok(
        lessonIds1123.has(id),
        `Next-lesson chain landed on non-1123 lesson ${id}`
      );
    }

    // Diagnostic triage filtering excludes non-1123 Board/Oral items while preserving 12-item master array
    assert.equal(OLEVEL_DIAGNOSTIC_ITEMS.length, 12);
    const diag1123 = getTrackFilteredOlevelDiagnosticItems('cambridge_1123');
    assert.ok(diag1123.length >= 8 && diag1123.length < 12);
    const slotMap = new Map(OLEVEL_ALL_SKILL_LESSONS.map((l) => [l.id, l]));
    for (const item of diag1123) {
      const slot = slotMap.get(item.recommendedLessonId);
      assert.ok(slot && isOlevelLessonRelevantToTrack(slot, 'cambridge_1123'));
      assert.notEqual(item.aoTag, 'BOARD_slo_precis_translation');
      assert.notEqual(item.aoTag, 'SL_oral_endorsement');
    }

    const filteredTriageEval = evaluateOlevelDiagnosticTriage(
      Object.fromEntries(diag1123.map((it) => [it.id, it.correctAnswer])),
      'cambridge_1123',
      diag1123
    );
    assert.equal(filteredTriageEval.totalCount, diag1123.length);
    assert.equal(filteredTriageEval.accuracyPct, 100);
  });

  it('Test 2 — Authentic Cambridge 1123 Q2(a)–2(e) 5-Part Short-Answer Use-of-Language Workbench & Raw-Phrase 2(e) Grading', () => {
    for (const lessonId of ['ob3-l1', 'ob3-l2'] as const) {
      const entry = getOlevelAuthoredLesson(lessonId)!;
      const spec = entry.content.paper1Studio!;
      const weSpec = spec.writersEffectsSpec!;
      const subs = weSpec.cambridge1123Q2SubQuestions!;

      assert.equal(subs.length, 5, `${lessonId} must define 5 Q2 sub-questions`);
      assert.deepEqual(
        subs.map((s) => s.code),
        ['2(a)', '2(b)', '2(c)', '2(d)', '2(e)']
      );
      assert.deepEqual(
        subs.map((s) => s.maxMarks),
        [1, 1, 2, 2, 3]
      );
      const sumMarks = subs.reduce((acc, s) => acc + s.maxMarks, 0);
      assert.equal(sumMarks, 9);

      // Verify every givenQuote & modelSelectedPhrase appears verbatim in its target Spotlight Paragraph
      for (const sub of subs) {
        const para = spec.paragraphs.find(
          (p) => p.number === sub.targetParagraphNumber
        );
        assert.ok(para, `${lessonId} ${sub.code} missing target paragraph`);
        const normPara = para!.text.toLowerCase();
        if (sub.givenQuote) {
          assert.ok(
            normPara.includes(sub.givenQuote.toLowerCase()),
            `${lessonId} ${sub.code} givenQuote not verbatim in ¶${sub.targetParagraphNumber}`
          );
        }
        if (sub.modelSelectedPhrase) {
          assert.ok(
            normPara.includes(sub.modelSelectedPhrase.toLowerCase()),
            `${lessonId} ${sub.code} modelSelectedPhrase not verbatim in ¶${sub.targetParagraphNumber}`
          );
        }
      }

      // Full model 2(a)–2(e) submission passes 9/9 cleanly
      const q2e = subs[4]!;
      const modelEval = evaluateOlevelPaper1Submission(spec, {
        mode: 'writers_effects_zoom',
        writersEffectsVariant: 'cambridge_1123_5part',
        q2SubAnswers: Object.fromEntries(subs.map((s) => [s.id, s.modelAnswer])),
        q2eSelectedRawPhrase: q2e.modelSelectedPhrase,
      });
      assert.equal(modelEval.marksAwarded, 9, `${lessonId} model must score 9/9`);
      assert.equal(modelEval.maxMarks, 9);
      assert.equal(modelEval.passed, true);
      assert.equal(
        modelEval.writersEffectsBreakdown?.variantEvaluated,
        'cambridge_1123_5part'
      );
      assert.equal(
        modelEval.writersEffectsBreakdown?.q2SubQuestionBreakdown?.length,
        5
      );
      assert.equal(
        modelEval.writersEffectsBreakdown?.q2SubQuestionBreakdown?.[4]
          ?.selectedPhraseValid,
        true
      );
    }

    // Invalid 2(e) phrase not in Spotlight Paragraph + bare technique-spotting + banned cliché fails and triggers EG-OB-03 & EG-OB-06
    const ob3L1Spec = getOlevelAuthoredLesson('ob3-l1')!.content.paper1Studio!;
    const ob3L1Subs = ob3L1Spec.writersEffectsSpec!.cambridge1123Q2SubQuestions!;
    const fabricatedEval = evaluateOlevelPaper1Submission(ob3L1Spec, {
      mode: 'writers_effects_zoom',
      writersEffectsVariant: 'cambridge_1123_5part',
      q2SubAnswers: {
        [ob3L1Subs[0]!.id]: ob3L1Subs[0]!.modelAnswer,
        [ob3L1Subs[1]!.id]: ob3L1Subs[1]!.modelAnswer,
        [ob3L1Subs[2]!.id]: ob3L1Subs[2]!.modelAnswer,
        [ob3L1Subs[3]!.id]: ob3L1Subs[3]!.modelAnswer,
        [ob3L1Subs[4]!.id]:
          'The writer uses a metaphor here which creates a vivid picture in the reader’s mind.',
      },
      q2eSelectedRawPhrase: 'invented thunderbolts across midnight',
    });
    assert.equal(fabricatedEval.passed, false);
    assert.equal(
      fabricatedEval.writersEffectsBreakdown?.q2SubQuestionBreakdown?.[4]
        ?.selectedPhraseValid,
      false
    );
    assert.ok(fabricatedEval.triggeredGenomeIds.includes('EG-OB-03'));
    assert.ok(fabricatedEval.triggeredGenomeIds.includes('EG-OB-06'));

    // >10-word full-sentence dump in 2(e) is rejected with EG-OB-03
    const dumpEval = evaluateOlevelPaper1Submission(ob3L1Spec, {
      mode: 'writers_effects_zoom',
      writersEffectsVariant: 'cambridge_1123_5part',
      q2SubAnswers: Object.fromEntries(
        ob3L1Subs.map((s) => [s.id, s.modelAnswer])
      ),
      q2eSelectedRawPhrase:
        'Within ten minutes dense sea-mist rolled upriver like a closing curtain and strangled the lantern glow',
    });
    assert.equal(dumpEval.passed, false);
    assert.equal(
      dumpEval.writersEffectsBreakdown?.q2SubQuestionBreakdown?.[4]
        ?.selectedPhraseValid,
      false
    );
    assert.ok(dumpEval.triggeredGenomeIds.includes('EG-OB-03'));
  });

  it('Test 3 — In-Role Q3(b) Perspective Credit, Track-Dynamic Summary Ceilings & 25-Mark directed_email_1123 Genre', () => {
    // 1. First-person in-role persona response on ob2-l4 attitude_q3b_5m earns full 5/5 with zero false EG-OB-11 penalty
    const ob2L4Spec = getOlevelAuthoredLesson('ob2-l4')!.content.paper1Studio!;
    const inRoleEval = evaluateOlevelPaper1Submission(ob2L4Spec, {
      mode: 'comprehension_and_attitude',
      subAnswers: {
        'ob2-l4-q1':
          'Speaking as the journalist addressing a reader, I remain deeply sceptical and conflicted toward express packages: while I acknowledge guiding income builds local roofs and schoolbooks, comparing Askole’s trailhead to an overcrowded "airport departure lounge" exposes luxury brochure hype because rushed itineraries erode the patience and humility climbers need.',
        'ob2-l4-q2': ob2L4Spec.comprehensionQuestions![1]!.modelAnswer,
        'ob2-l4-q3': ob2L4Spec.comprehensionQuestions![2]!.modelAnswer,
      },
    });
    const q1Res = inRoleEval.comprehensionBreakdown!.find(
      (r) => r.id === 'ob2-l4-q1'
    )!;
    assert.equal(q1Res.marksAwarded, 5);
    assert.equal(inRoleEval.triggeredGenomeIds.includes('EG-OB-11'), false);
    assert.equal(inRoleEval.passed, true);

    // 2. resolveOlevelTrackSummaryPolicy adapts shared summary lessons cleanly across all 4 tracks
    const pol1123 = resolveOlevelTrackSummaryPolicy('cambridge_1123', 150, false);
    const pol0500 = resolveOlevelTrackSummaryPolicy('igcse_0500', 150, false);
    const pol0510 = resolveOlevelTrackSummaryPolicy('igcse_0510', 150, false);
    const polBoard = resolveOlevelTrackSummaryPolicy('pak_fbise_bise', 150, false);
    assert.equal(pol1123.effectiveCeiling, 150);
    assert.equal(pol1123.requiresTitle, false);
    assert.equal(pol0500.effectiveCeiling, 120);
    assert.equal(pol0500.requiresTitle, false);
    assert.equal(pol0510.effectiveCeiling, 120);
    assert.equal(polBoard.requiresTitle, true);
    assert.ok(polBoard.effectiveCeiling <= 110);

    // evaluateOlevelPaper1Submission enforces 120w ceiling when activeExamTrack === 'igcse_0500'
    const ob3L5Spec = getOlevelAuthoredLesson('ob3-l5')!.content.paper1Studio!;
    const padding125 = Array.from({ length: 125 }, (_, i) => `filler${i}`).join(
      ' '
    );
    const igcseCutoffEval = evaluateOlevelPaper1Submission(ob3L5Spec, {
      mode: 'summary_and_precis_compression',
      activeExamTrack: 'igcse_0500',
      summaryText: `${padding125} Cities install pale roof coatings, plant native street trees, lay porous paving blocks, and build shaded courtyards.`,
    });
    assert.equal(igcseCutoffEval.summaryBreakdown?.hardWordCeiling, 120);
    assert.ok((igcseCutoffEval.summaryBreakdown?.wordsOverCeiling ?? 0) > 10);
    assert.equal(igcseCutoffEval.summaryBreakdown?.pointsCapturedBeforeCutoff, 0);
    assert.ok(igcseCutoffEval.triggeredGenomeIds.includes('EG-OB-02'));

    // 3. ob4-l3 alternateDirectedSpec (genre: 'directed_email_1123', 250–350w, 25m)
    const ob4L3Spec = getOlevelAuthoredLesson('ob4-l3')!.content.paper2Studio!;
    assert.ok(ob4L3Spec.alternateDirectedSpec);
    assert.equal(
      ob4L3Spec.alternateDirectedSpec!.genre,
      'directed_email_1123'
    );
    assert.equal(ob4L3Spec.alternateDirectedSpec!.minWords, 250);
    assert.equal(ob4L3Spec.alternateDirectedSpec!.maxWords, 350);
    assert.equal(
      ob4L3Spec.alternateDirectedSpec!.maxReadingMarks +
        ob4L3Spec.alternateDirectedSpec!.maxWritingMarks,
      25
    );

    const modelEmailEval = evaluateOlevelPaper2Submission(ob4L3Spec, {
      activeTab: 'timed_studio',
      directedFormatVariant: 'alternate_email_1123',
      draftText: ob4L3Spec.alternateDirectedSpec!.modelBand5Script,
    });
    assert.equal(modelEmailEval.passed, true);
    assert.equal(modelEmailEval.directedBreakdown?.genre, 'directed_email_1123');
    assert.equal(modelEmailEval.directedBreakdown?.genreConventionPassed, true);
    assert.equal(modelEmailEval.directedBreakdown?.colonialCalqueHits.length, 0);

    const flawedEmailEval = evaluateOlevelPaper2Submission(ob4L3Spec, {
      activeTab: 'timed_studio',
      directedFormatVariant: 'alternate_email_1123',
      draftText:
        'Hey guys lol btw Respected Sir, I beg to state that students cannot cope up with screens and heavy textbooks. Kindly do the needful and revert back soon.',
    });
    assert.equal(flawedEmailEval.passed, false);
    assert.equal(flawedEmailEval.directedBreakdown?.genreConventionPassed, false);
    assert.ok(flawedEmailEval.triggeredGenomeIds.includes('EG-OB-08'));
  });

  it('Test 4 — Historical 2024–2025 Official Cambridge Series Threshold Ranges & Safe Target Buffer Transparency', () => {
    const profile1123 = OLEVEL_TRACK_PROFILES.cambridge_1123;
    assert.match(profile1123.thresholdPolicyNote, /71–82/);
    for (const band of profile1123.gradeThresholds) {
      assert.ok(
        band.historicalOfficialRangeLabel &&
          band.historicalOfficialRangeLabel.includes('Official 2024–25:'),
        `1123 band ${band.gradeLabel} missing historicalOfficialRangeLabel`
      );
    }

    for (const trackId of [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ] as OlevelExamTrackId[]) {
      const prof = OLEVEL_TRACK_PROFILES[trackId];
      assert.ok(prof.thresholdPolicyNote.length >= 40);
      for (const band of prof.gradeThresholds) {
        assert.ok(
          Boolean(band.historicalOfficialRangeLabel),
          `${trackId} band ${band.gradeLabel} must include historicalOfficialRangeLabel`
        );
      }
    }

    // Preserves evaluateOlevelGradeSimulator safe-target boundary math verbatim
    const simAStar = evaluateOlevelGradeSimulator({
      track: 'cambridge_1123',
      targetGrade: 'A_star',
      componentRawScores: { p1_reading: 42, p2_writing: 42 },
    });
    assert.equal(simAStar.achievedWeightedMarks, 84);
    assert.equal(simAStar.predictedGrade, 'A*');
    assert.equal(simAStar.meetsTarget, true);
  });

  it('Test 5 — UI Hero Guardrails, Topbar/globals Integrity, CSS Floor, Balanced Braces & RLS-Only Security Audit', () => {
    const hubSrc = readRepoFile(
      'src/components/features/olevel/OlevelHubClient.tsx'
    );
    const p1Src = readRepoFile(
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx'
    );
    const p2Src = readRepoFile(
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx'
    );
    const workspaceSrc = readRepoFile(
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'
    );
    const cssSrc = readRepoFile('src/app/(student)/olevel/olevel.css');
    const globalsCss = readRepoFile('src/app/globals.css');
    const topbarSrc = readRepoFile('src/components/layout/Topbar.tsx');

    // Hero invariants preserved in OlevelHubClient.tsx
    const hero =
      hubSrc.match(
        /<header className="olevel-hero-banner"[\s\S]*?<\/header>/
      )?.[0] ?? '';
    assert.ok(hero.length > 0);
    assert.match(hero, /O-Level, IGCSE &amp; Board English Language Studio/);
    assert.match(hero, /Unit \{nextLessonModuleNumber\} · \{nextLessonTitle\}/);
    assert.match(hero, /viewBox="0 0 52 52"/);
    assert.match(hero, /<span>Map<\/span>/);
    assert.match(hero, /<span>Syllabus<\/span>/);
    assert.doesNotMatch(hero, /world-ielts-hero-pill|hero-ghost-action-pill/);

    // Track filter + historical thresholds wired in OlevelHubClient.tsx
    assert.match(hubSrc, /filterOlevelCatalogForTrack/);
    assert.match(hubSrc, /historicalOfficialRangeLabel/);
    assert.match(hubSrc, /thresholdPolicyNote/);
    assert.match(hubSrc, /getTrackFilteredOlevelDiagnosticItems/);

    // 5-part 1123 Q2, track-dynamic summary policy, and 1123 policy email wired in Studios
    assert.match(p1Src, /cambridge_1123_5part/);
    assert.match(p1Src, /q2eSelectedRawPhrase/);
    assert.match(p1Src, /resolveOlevelTrackSummaryPolicy/);
    assert.match(p2Src, /alternate_email_1123/);

    // globals.css & Topbar.tsx invariants untouched
    assert.ok(globalsCss.split('\n').length < 14450);
    assert.match(topbarSrc, /O-Level & Board/);

    // olevel.css balanced braces & >= 12px / 0.75rem font floor
    const opens = (cssSrc.match(/\{/g) ?? []).length;
    const closes = (cssSrc.match(/\}/g) ?? []).length;
    assert.equal(opens, closes);
    for (const m of cssSrc.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
      const val = Number(m[1]);
      const unit = (m[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(val >= 12, `Sub-12px font-size in olevel.css: ${m[0]}`);
      } else if (unit === 'rem') {
        assert.ok(val >= 0.75, `Sub-0.75rem font-size in olevel.css: ${m[0]}`);
      }
    }

    // Zero <h3>, zero Cobalt/purple hex tokens across O-Level components & CSS
    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    for (const [name, content] of [
      ['OlevelHubClient.tsx', hubSrc],
      ['OlevelLessonWorkspaceClient.tsx', workspaceSrc],
      ['OlevelPaper1ReadingSummaryStudio.tsx', p1Src],
      ['OlevelPaper2WritingCompositionStudio.tsx', p2Src],
      ['olevel.css', cssSrc],
    ] as const) {
      assert.doesNotMatch(content, /<h3\b/i, `${name} must contain zero <h3>`);
      assert.doesNotMatch(
        content,
        forbiddenPaletteRe,
        `${name} must contain zero Cobalt/purple hex tokens`
      );
    }

    // Strict RLS-only security law across all files in src/lib/olevel/*
    const olevelLibDir = path.resolve(process.cwd(), 'src/lib/olevel');
    for (const file of fs.readdirSync(olevelLibDir)) {
      if (!file.endsWith('.ts')) continue;
      const src = fs.readFileSync(path.join(olevelLibDir, file), 'utf8');
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `src/lib/olevel/${file} must remain strictly RLS-only`
      );
    }
  });
});
