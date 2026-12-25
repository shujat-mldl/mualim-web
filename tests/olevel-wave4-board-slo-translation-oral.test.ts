import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  getOlevelAuthoredLesson,
  getOlevelHubCatalogData,
  OLEVEL_ALL_SKILL_LESSONS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import {
  advanceOlevelOralExaminerState,
  buildDeterministicOlevelOralFollowUp,
  createInitialOlevelOralState,
  detectUrduTranslationCalques,
  evaluateOlevelBoardOralSubmission,
  mapOralMarksToEndorsementGrade,
} from '../src/lib/olevel/board-oral-evaluator.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-4 — OB6 Board SLO Grammar, Stanza, Urdu Translation, IGCSE 0510 Listening & Oral Endorsement (40/40 = 100% Live)', () => {
  it('Test 1 — 40/40 (100%) Authored Skill Lessons Parity Across OB1–OB6 (Nastaliq, 5 Stages, Recall & Core Bridges)', () => {
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.totalSkillLessons, 40);
    assert.equal(catalog.authoredSkillLessons, 40);
    assert.equal(Object.keys(OLEVEL_AUTHORED_LESSONS_BY_ID).length, 40);

    // Every single OB1..OB6 skill slot must now be authored
    for (const slot of OLEVEL_ALL_SKILL_LESSONS) {
      assert.equal(
        slot.contentStatus,
        'authored',
        `Expected ${slot.id} to be authored`
      );
      const entry = getOlevelAuthoredLesson(slot.id);
      assert.ok(entry, `Expected authored lesson entry for ${slot.id}`);
      assert.ok(entry.slot.coreUnitBridges.length >= 1);
      assert.ok(
        (entry.content.examinerBriefing.urduSummary.match(/[\u0600-\u06FF]/g) ??
          []).length >= 15,
        `${slot.id} must contain authentic Nastaliq Urdu summary`
      );
      assert.equal(entry.content.markSchemeContrast.pairs.length, 3);
      assert.equal(entry.content.commandWordTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 2);
      assert.ok(entry.content.timedScriptStudio.modelResponseText.length > 100);
    }

    // Verify all 6 OB6 lessons define boardOralStudio cleanly
    const ob6Ids = ['ob6-l1', 'ob6-l2', 'ob6-l3', 'ob6-l4', 'ob6-l5', 'ob6-l6'];
    for (const id of ob6Ids) {
      const entry = getOlevelAuthoredLesson(id)!;
      assert.ok(entry.content.boardOralStudio, `${id} must define boardOralStudio`);
    }
  });

  it('Test 2 — Mode A: FBISE SLO 10-Item Cognitive Grammar (ob6-l1) & Poetry Stanza Paraphrase Guardrails (ob6-l2)', () => {
    // 1. OB6-L1 10-item SLO grammar gauntlet
    const l1 = getOlevelAuthoredLesson('ob6-l1')!.content.boardOralStudio!;
    assert.equal(l1.sloGrammarQuestions?.length, 10);

    const allCorrect = Object.fromEntries(
      l1.sloGrammarQuestions!.map((q) => [q.id, q.correctAnswer])
    );
    const sloPass = evaluateOlevelBoardOralSubmission(l1, {
      mode: l1.mode,
      sloAnswers: allCorrect,
    });
    assert.equal(sloPass.passed, true);
    assert.equal(sloPass.marksAwarded, 10);
    assert.equal(sloPass.overallPct, 100);

    // 5/10 fails (<80%) and flags EG-OB-07
    const halfWrong = Object.fromEntries(
      l1.sloGrammarQuestions!.map((q, idx) => [
        q.id,
        idx < 5
          ? q.correctAnswer
          : q.options.find((o) => o !== q.correctAnswer)!,
      ])
    );
    const sloFail = evaluateOlevelBoardOralSubmission(l1, {
      mode: l1.mode,
      sloAnswers: halfWrong,
    });
    assert.equal(sloFail.passed, false);
    assert.ok(sloFail.triggeredGenomeIds.includes('EG-OB-07'));

    // 2. OB6-L2 Poetry Stanza Reference & Paraphrase
    const l2 = getOlevelAuthoredLesson('ob6-l2')!.content.boardOralStudio!;
    const stanza = l2.stanzaSpec!;
    assert.equal(stanza.stanzaLines.length, 8);

    // Model passes cleanly at 6/6 with zero lifts and zero archaic inversions
    const stanzaPass = evaluateOlevelBoardOralSubmission(l2, {
      mode: l2.mode,
      referenceContextText: stanza.modelReferenceContext,
      paraphraseAnalysisText: stanza.modelAnalyticalParaphrase,
    });
    assert.equal(stanzaPass.passed, true);
    assert.equal(stanzaPass.marksAwarded, 6);
    assert.equal(stanzaPass.stanzaBreakdown?.liftedSpans.length, 0);
    assert.equal(stanzaPass.stanzaBreakdown?.techniqueOnlyFlagged, false);

    // Verbatim lifting + archaic inversion + bare technique-spotting fails and catches EG-OB-01, EG-OB-03, EG-OB-08
    const stanzaFlawed = evaluateOlevelBoardOralSubmission(l2, {
      mode: l2.mode,
      referenceContextText: 'This stanza is from a poem about a lamp.',
      paraphraseAnalysisText:
        'Behold, the poet uses metaphor and alliteration here. Across the shuttered lane the winter squall beats restless knuckles on the cedar sill and doth trim each blackened wick with skill.',
    });
    assert.equal(stanzaFlawed.passed, false);
    assert.ok(stanzaFlawed.stanzaBreakdown!.liftedSpans.length >= 1);
    assert.ok(stanzaFlawed.stanzaBreakdown!.archaicInversionHits.length >= 1);
    assert.equal(stanzaFlawed.stanzaBreakdown?.techniqueOnlyFlagged, true);
    assert.ok(stanzaFlawed.triggeredGenomeIds.includes('EG-OB-01'));
    assert.ok(stanzaFlawed.triggeredGenomeIds.includes('EG-OB-03'));
    assert.ok(stanzaFlawed.triggeredGenomeIds.includes('EG-OB-08'));
  });

  it('Test 3 — Mode B: Urdu-to-English Translation RTL <bdi> Isolation, L1 Calque Lock (EG-OB-08) & Past-Habitual Tense Lock (EG-OB-10)', () => {
    const l3 = getOlevelAuthoredLesson('ob6-l3')!.content.boardOralStudio!;
    const tr = l3.translationSpec!;
    assert.equal(tr.clauseAnchors.length, 5);
    assert.ok(
      (tr.urduPassageFull.match(/[\u0600-\u06FF]/g) ?? []).length >= 80,
      'ob6-l3 must provide a full Nastaliq Urdu continuous passage'
    );

    // Verify OlevelBoardOralMasteryStudio wraps Urdu passage in <bdi lang="ur" dir="rtl">
    const studioSrc = readRepoFile(
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx'
    );
    assert.match(studioSrc, /<bdi[\s\S]*lang="ur"[\s\S]*dir="rtl"/);

    // Idiomatic past-habitual model passes cleanly at 15/15
    const trPass = evaluateOlevelBoardOralSubmission(l3, {
      mode: l3.mode,
      englishTranslationText: tr.modelEnglishTranslation,
    });
    assert.equal(trPass.passed, true);
    assert.equal(trPass.marksAwarded, 15);
    assert.equal(trPass.translationBreakdown?.tenseLockPassed, true);
    assert.equal(trPass.translationBreakdown?.calqueHits.length, 0);

    // Literal Pakistani calques + present-tense drift fail cleanly
    const calqueDraft =
      'Many years ago students go every evening to the old library. They enter into the room and borrow history and science books. Before giving an exam they discuss about chapters and do hard work. They pass out from college and return back home.';
    assert.ok(detectUrduTranslationCalques(calqueDraft).length >= 3);
    const trFail = evaluateOlevelBoardOralSubmission(l3, {
      mode: l3.mode,
      englishTranslationText: calqueDraft,
    });
    assert.equal(trFail.passed, false);
    assert.equal(trFail.translationBreakdown?.tenseLockPassed, false);
    assert.ok(trFail.triggeredGenomeIds.includes('EG-OB-08'));
    assert.ok(trFail.triggeredGenomeIds.includes('EG-OB-10'));
  });

  it('Test 4 — Mode C: IGCSE 0510 Listening Self-Correction U-Turn Traps & Strict Max-3-Word Gap-Fill Lock (EG-OB-09)', () => {
    const l4 = getOlevelAuthoredLesson('ob6-l4')!.content.boardOralStudio!;
    const ls = l4.listeningSpec!;
    assert.equal(ls.turns.length, 6);
    assert.equal(ls.questions.length, 6);

    // Clean post-pivot answers pass 6/6
    const cleanAnswers = Object.fromEntries(
      ls.questions.map((q) => [q.id, q.correctAnswer])
    );
    const passRes = evaluateOlevelBoardOralSubmission(l4, {
      mode: l4.mode,
      listeningAnswers: cleanAnswers,
    });
    assert.equal(passRes.passed, true);
    assert.equal(passRes.marksAwarded, 6);

    // Exceeding max 3 words on Q1 -> automatic 0 marks & EG-OB-09; U-turn distractors on Q2 & Q3 -> flagged
    const trapAnswers = {
      ...cleanAnswers,
      'l0510-q1': 'on the main science block roof', // 6 words -> > 3 words -> 0 marks
      'l0510-q2': '45 panels', // superseded distractor
      'l0510-q3': 'Tuesday morning', // superseded distractor
    };
    const failRes = evaluateOlevelBoardOralSubmission(l4, {
      mode: l4.mode,
      listeningAnswers: trapAnswers,
    });
    assert.equal(failRes.passed, false);
    assert.equal(failRes.listeningBreakdown?.[0]?.exceededWordLimit, true);
    assert.equal(failRes.listeningBreakdown?.[0]?.correct, false);
    assert.equal(failRes.listeningBreakdown?.[1]?.hitDistractorTrap, true);
    assert.equal(failRes.listeningBreakdown?.[2]?.hitDistractorTrap, true);
    assert.ok(failRes.triggeredGenomeIds.includes('EG-OB-09'));
  });

  it('Test 5 — Mode D: Oral Endorsement 3-Move State Machine, Authenticated /api/olevel/examiner-turn Route & 2-Laptop Co-Op Wiring', () => {
    // 1. State machine progression unlocks all 3 moves cleanly & computes Grade 1 (High)
    let state = createInitialOlevelOralState();
    const t1 = advanceOlevelOralExaminerState({
      prevState: state,
      candidateTranscript:
        'In my view, AI tutors should serve strictly as structured support tools rather than replacements for human classroom mentors who understand student hesitation.',
      durationSec: 12,
    });
    assert.ok(t1.nextState.unlockedMoves.includes('STRUCTURED_OPENING_CLAIM'));
    const f1 = buildDeterministicOlevelOralFollowUp({
      state: t1.nextState,
      lastDelta: t1.delta,
      topicTitle: 'AI Tutors',
    });
    assert.equal(f1.targetMove, 'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM');

    state = t1.nextState;
    const t2 = advanceOlevelOralExaminerState({
      prevState: state,
      candidateTranscript:
        'For example, when secondary students in Lahore struggle with algebraic proofs late at night, adaptive software offers patient stepped feedback that builds confidence before morning lessons.',
      durationSec: 15,
    });
    assert.ok(
      t2.nextState.unlockedMoves.includes('CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM')
    );

    state = t2.nextState;
    const t3 = advanceOlevelOralExaminerState({
      prevState: state,
      candidateTranscript:
        'Admittedly, critics rightly point out that unrestricted AI tools tempt teenagers into copying essays passively; however, pairing guided practice with weekly human oral checks preserves independent reasoning.',
      durationSec: 16,
    });
    assert.equal(t3.nextState.unlockedMoves.length, 3);
    assert.equal(t3.nextState.grade1HighReady, true);
    assert.equal(mapOralMarksToEndorsementGrade(36), 'Grade 1 (High)');
    assert.equal(mapOralMarksToEndorsementGrade(29), 'Grade 2');

    // 2. Weak robotic/under-expanded turns fail & trigger EG-OB-12
    const l5 = getOlevelAuthoredLesson('ob6-l5')!.content.boardOralStudio!;
    const weakOral = evaluateOlevelBoardOralSubmission(l5, {
      mode: l5.mode,
      oralTranscriptTurns: [
        {
          text: 'Respected examiner, today my topic is AI tutors. Yes AI helps.',
          durationSec: 5,
        },
        { text: 'Yes teachers are good.', durationSec: 3 },
      ],
    });
    assert.equal(weakOral.passed, false);
    assert.equal(weakOral.oralBreakdown?.monotoneOrUnexpandedFlagged, true);
    assert.ok(weakOral.triggeredGenomeIds.includes('EG-OB-12'));

    // 3. Full 3-turn Grade 1 High response passes cleanly on both ob6-l5 and ob6-l6
    const l6 = getOlevelAuthoredLesson('ob6-l6')!.content.boardOralStudio!;
    const strongL6 = evaluateOlevelBoardOralSubmission(l6, {
      mode: l6.mode,
      oralTranscriptTurns: [
        {
          text: 'My core argument is that Pakistani cities should phase out single-use plastic bags over twelve months instead of announcing abrupt, unenforced bans.',
          durationSec: 11,
        },
        {
          text: 'Specifically, during monsoon downpours across Lahore and Karachi, discarded carrier bags clog neighbourhood storm drains within hours and cause street flooding that disrupts schools and small businesses.',
          durationSec: 15,
        },
        {
          text: 'Admittedly, local shopkeepers rightly worry about replacement costs on tight daily margins; however, pairing a small retail levy with subsidized washable cotton sacks protects small vendors sustainably.',
          durationSec: 16,
        },
      ],
      peerChecklistCompletedIds: ['0', '1', '2', '3'],
    });
    assert.equal(strongL6.passed, true);
    assert.equal(strongL6.estimatedGradeLabel, 'Grade 1 (High)');

    // 4. API route security & failover hardening
    const routeSrc = readRepoFile('src/app/api/olevel/examiner-turn/route.ts');
    assert.match(routeSrc, /authenticateSpeakingApi/);
    assert.match(routeSrc, /checkDistributedRateLimit/);
    assert.match(routeSrc, /application\/json/);
    assert.match(routeSrc, /withGroqLlmFailover/);
    assert.match(routeSrc, /deterministic_fallback/);
    assert.doesNotMatch(routeSrc, /service_role/i);

    // 5. NetworkedCoopRoomBar wiring in OlevelBoardOralMasteryStudio
    const studioSrc = readRepoFile(
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx'
    );
    assert.match(studioSrc, /<NetworkedCoopRoomBar/);
    assert.match(studioSrc, /surface="career"/);
    assert.match(studioSrc, /playDialogueSequence/);
    assert.match(studioSrc, /subscribeLabSignOut/);
  });

  it('Test 6 — Post-Wave-OB-6 Entry-Surface Isolation, Balanced Braces Across All 5 Stylesheets, >= 12px Floor & Zero UI Anti-Patterns', () => {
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
      assert.equal(opens, closes, `Unbalanced braces in ${cssPath}`);
    }

    const olevelCss = readRepoFile('src/app/(student)/olevel/olevel.css');
    assert.match(olevelCss, /\.olevel-board-workbench-pane\s*\{[\s\S]*max-height:\s*calc\(100dvh\s*-\s*92px\)/);
    assert.match(olevelCss, /\.olevel-urdu-translation-bdi\s*\{[\s\S]*direction:\s*rtl;/);
    assert.doesNotMatch(olevelCss, /font-size:\s*(?:[0-9]|1[01])px\b/);
    assert.doesNotMatch(olevelCss, /font-size:\s*0\.(?:[0-6]\d?|7[0-4])rem\b/);

    const wave4Files = [
      'src/lib/olevel/board-oral-evaluator.ts',
      'src/lib/olevel/corpus-ob6.ts',
      'src/lib/olevel/actions.ts',
      'src/app/api/olevel/examiner-turn/route.ts',
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/app/(student)/olevel/olevel.css',
    ];
    for (const rel of wave4Files) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i,
        `Forbidden Cobalt/purple token in ${rel}`
      );
      assert.doesNotMatch(
        src,
        /\bPrompt\b/,
        `Forbidden capital-P "Prompt" jargon in ${rel}`
      );
      assert.doesNotMatch(src, /service_role/i, `Forbidden service_role in ${rel}`);
      if (rel.endsWith('.tsx')) {
        assert.doesNotMatch(src, /<h3\b/i, `Heading skip <h3> in ${rel}`);
      }
    }
  });
});
