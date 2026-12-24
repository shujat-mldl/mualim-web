import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  evaluateIeltsDiagnosticTriage,
  IELTS_DIAGNOSTIC_TIME_LIMIT_SEC,
  IELTS_DIAGNOSTIC_TRIAGE_ITEMS,
} from '../src/lib/ielts/diagnostic-triage.ts';
import { GENERATED_IELTS_LESSONS_BY_ID } from '../src/lib/ielts/generated-ielts.ts';
import { getIeltsSimulationBundleBySlotId } from '../src/lib/ielts/queries.ts';
import {
  advanceIeltsPart3ExaminerState,
  buildDeterministicPart3FollowUp,
  computeIeltsEnduranceFatigueTelemetry,
  createInitialPart3ExaminerState,
  evaluateIeltsBlindCalibration,
  evaluateIeltsWritingRedlineSurgery,
  IELTS_BLIND_EXAMINER_ANCHORS,
  IELTS_WRITING_REDLINE_CHALLENGES,
} from '../src/lib/ielts/v2-rigor-engine.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

describe('Wave DEPTH-5 — IELTS v2.0 Depth Parity (10m Diagnostic Triage, Band 6->8 Redline & Blind Lab, Socratic Part-3 Examiner, Form A/B & Fatigue Telemetry)', () => {
  it('1. validates 10-minute 12-item IELTS Diagnostic Triage across 4 papers, 12 distinct Error-Genomes, valid M1-M6 lesson links, and RLS-only persistence', () => {
    assert.equal(IELTS_DIAGNOSTIC_TIME_LIMIT_SEC, 600);
    assert.equal(IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length, 12);

    const paperCounts: Record<string, number> = {
      reading: 0,
      writing: 0,
      listening: 0,
      speaking: 0,
    };
    const distinctGenomes = new Set<string>();

    for (const item of IELTS_DIAGNOSTIC_TRIAGE_ITEMS) {
      paperCounts[item.paper] = (paperCounts[item.paper] ?? 0) + 1;
      distinctGenomes.add(item.errorGenomeTag);
      assert.equal(item.options.length, 4);
      assert.ok(
        item.options.includes(item.correctAnswer),
        `${item.id} correctAnswer must exist inside options`
      );
      assert.ok(
        GENERATED_IELTS_LESSONS_BY_ID[item.recommendedLessonId],
        `${item.id} recommendedLessonId "${item.recommendedLessonId}" must exist in generated-ielts.ts`
      );
    }

    assert.deepEqual(paperCounts, {
      reading: 3,
      writing: 3,
      listening: 3,
      speaking: 3,
    });
    assert.equal(
      distinctGenomes.size,
      12,
      'Expected 12 distinct IELTS Error-Genome tags across diagnostic items'
    );

    // Perfect 12/12 answers
    const allCorrectAnswers: Record<string, string> = {};
    for (const item of IELTS_DIAGNOSTIC_TRIAGE_ITEMS) {
      allCorrectAnswers[item.id] = item.correctAnswer;
    }
    const highEval = evaluateIeltsDiagnosticTriage(
      allCorrectAnswers,
      7.5,
      'academic'
    );
    assert.equal(highEval.correctCount, 12);
    assert.equal(highEval.accuracyPct, 100);
    assert.ok(highEval.estimatedBaselineBand >= 8.0);
    assert.equal(highEval.weakestErrorGenomes.length, 0);
    assert.ok(highEval.studyPrescription.length >= 2);

    // Low score (3/12) triggers priority Error-Genomes + M1-M8 study prescription
    const lowAnswers: Record<string, string> = {};
    for (const item of IELTS_DIAGNOSTIC_TRIAGE_ITEMS) {
      const wrongOpt =
        item.options.find((o) => o !== item.correctAnswer) ?? item.options[0];
      lowAnswers[item.id] =
        item.orderIndex <= 3 ? item.correctAnswer : wrongOpt;
    }
    const lowEval = evaluateIeltsDiagnosticTriage(
      lowAnswers,
      7.5,
      'general_training'
    );
    assert.equal(lowEval.correctCount, 3);
    assert.equal(lowEval.accuracyPct, 25);
    assert.ok(lowEval.estimatedBaselineBand <= 5.5);
    assert.ok(lowEval.weakestErrorGenomes.length >= 3);
    assert.ok(lowEval.studyPrescription.length >= 3);
    assert.ok(
      lowEval.studyPrescription.some(
        (rx) => rx.href === '/ielts/simulations/ielts-m8-s1'
      ),
      'Missed items must prescribe M8 Spaced Recall Vault'
    );

    // Verify submitIeltsDiagnosticTriageAction uses RLS-only client (zero service_role)
    const actionsSrc = readRepoFile('src/lib/ielts/actions.ts');
    const fnStart = actionsSrc.indexOf(
      'export async function submitIeltsDiagnosticTriageAction'
    );
    const fnEnd = actionsSrc.indexOf(
      'export interface SubmitIeltsMockSimulationResult'
    );
    assert.ok(fnStart > 0 && fnEnd > fnStart);
    const triageActionBody = actionsSrc.slice(fnStart, fnEnd);
    assert.equal(
      /service_role|createSupabaseServiceRoleClient/i.test(triageActionBody),
      false,
      'submitIeltsDiagnosticTriageAction must stay strictly RLS-only'
    );

    const hubSrc = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    assert.match(hubSrc, /IELTS_DIAGNOSTIC_TRIAGE_ITEMS/);
    assert.match(hubSrc, /submitIeltsDiagnosticTriageAction/);
  });

  it('2. verifies Writing Band 6.0 -> 8.0 Redline Surgery (all 6 drills fail flawed drafts & pass Band 8.0 rewrites) and Blind Examiner Calibration Lab', () => {
    assert.equal(IELTS_WRITING_REDLINE_CHALLENGES.length, 6);

    for (const challenge of IELTS_WRITING_REDLINE_CHALLENGES) {
      const flawedRes = evaluateIeltsWritingRedlineSurgery({
        challengeId: challenge.id,
        editedText: challenge.flawedBand6Text,
      });
      assert.equal(
        flawedRes.passed,
        false,
        `Challenge ${challenge.id} must FAIL on flawedBand6Text`
      );
      assert.ok(
        flawedRes.remainingFatalDefects.length > 0,
        `Challenge ${challenge.id} must detect embedded defects on flawedBand6Text`
      );

      const modelRes = evaluateIeltsWritingRedlineSurgery({
        challengeId: challenge.id,
        editedText: challenge.modelBand8Text,
      });
      assert.equal(
        modelRes.passed,
        true,
        `Challenge ${challenge.id} must PASS on modelBand8Text (got Band ${modelRes.estimatedBand}, remaining: ${modelRes.remainingFatalDefects.join(', ')})`
      );
      assert.ok(
        modelRes.estimatedBand >= 7.5,
        `Challenge ${challenge.id} model rewrite must score >= 7.5`
      );
      assert.equal(modelRes.remainingFatalDefects.length, 0);
    }

    // Blind Examiner Calibration Lab (4 anchors at 5.5, 6.5, 7.5, 8.0)
    assert.equal(IELTS_BLIND_EXAMINER_ANCHORS.length, 4);
    assert.deepEqual(
      IELTS_BLIND_EXAMINER_ANCHORS.map((a) => a.officialBand),
      [5.5, 6.5, 7.5, 8.0]
    );

    const anchor65 = IELTS_BLIND_EXAMINER_ANCHORS[1]!;
    const exact = evaluateIeltsBlindCalibration({
      anchorId: anchor65.id,
      studentEstimatedBand: 6.5,
    });
    assert.equal(exact.verdict, 'exact_match');
    assert.equal(exact.calibrated, true);

    const halfOff = evaluateIeltsBlindCalibration({
      anchorId: anchor65.id,
      studentEstimatedBand: 7.0,
    });
    assert.equal(halfOff.verdict, 'calibrated_within_half_band');
    assert.equal(halfOff.calibrated, true);

    const lenient = evaluateIeltsBlindCalibration({
      anchorId: anchor65.id,
      studentEstimatedBand: 8.0,
    });
    assert.equal(lenient.verdict, 'over_lenient');
    assert.equal(lenient.calibrated, false);

    const strict = evaluateIeltsBlindCalibration({
      anchorId: anchor65.id,
      studentEstimatedBand: 5.0,
    });
    assert.equal(strict.verdict, 'over_strict');
    assert.equal(strict.calibrated, false);

    const writingUiSrc = readRepoFile(
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx'
    );
    assert.match(writingUiSrc, /redline_surgery/);
    assert.match(writingUiSrc, /blind_calibration/);
    assert.match(writingUiSrc, /evaluateIeltsWritingRedlineSurgery/);
    assert.match(writingUiSrc, /evaluateIeltsBlindCalibration/);
  });

  it('3. verifies Live Adaptive Part-3 Socratic Examiner state machine (anecdote drift, cliché alert, 3 Band 8.0 moves) and /api/ielts/examiner-turn security', () => {
    let state = createInitialPart3ExaminerState();

    // Turn 1: Personal anecdote drift ("My cousin bought a car...")
    const t1 = advanceIeltsPart3ExaminerState({
      prevState: state,
      candidateTranscript:
        'My cousin bought a new car last month and my brother drives it every day to his university campus in town.',
    });
    assert.equal(t1.delta.personalAnecdoteDrift, true);
    assert.equal(
      t1.nextState.unlockedMoves.includes('SOCIETAL_GENERALIZATION'),
      false
    );
    const f1 = buildDeterministicPart3FollowUp({
      state: t1.nextState,
      lastDelta: t1.delta,
    });
    assert.equal(f1.targetMove, 'SOCIETAL_GENERALIZATION');
    assert.match(f1.examinerReply, /society as a whole/i);
    state = t1.nextState;

    // Turn 2: Canned memorized clichés ("every coin has two sides", "at the end of the day")
    const t2 = advanceIeltsPart3ExaminerState({
      prevState: state,
      candidateTranscript:
        'Well, every coin has two sides and at the end of the day governments must think about society and policies.',
    });
    assert.ok(t2.delta.cannedIdiomsFlagged.length >= 2);
    assert.equal(t2.delta.newlyUnlockedMoves.length, 0);
    const f2 = buildDeterministicPart3FollowUp({
      state: t2.nextState,
      lastDelta: t2.delta,
    });
    assert.match(f2.examinerReply, /own words|general sayings/i);
    state = t2.nextState;

    // Turn 3: Authentic Band 8.0 discourse hitting all 3 moves
    const t3 = advanceIeltsPart3ExaminerState({
      prevState: state,
      candidateTranscript:
        'Across urban populations, municipal transit policies reshape commuting habits because reliable rail lowers household fuel costs compared with private cars; however, critics argue that heavy subsidies could backfire over the next decade unless regional tax bases grow alongside ridership.',
    });
    assert.equal(t3.delta.personalAnecdoteDrift, false);
    assert.equal(t3.delta.cannedIdiomsFlagged.length, 0);
    assert.equal(t3.nextState.saturatedBand8Ready, true);
    assert.equal(t3.nextState.unlockedMoves.length, 3);
    const f3 = buildDeterministicPart3FollowUp({
      state: t3.nextState,
      lastDelta: t3.delta,
    });
    assert.equal(f3.shouldWrapUp, true);

    // API Route security & resilience audit
    const apiSrc = readRepoFile('src/app/api/ielts/examiner-turn/route.ts');
    assert.match(apiSrc, /authenticateSpeakingApi/);
    assert.match(apiSrc, /status:\s*415/);
    assert.match(apiSrc, /checkDistributedRateLimit/);
    assert.match(apiSrc, /withGroqLlmFailover/);
    assert.equal(
      /createSupabaseServiceRoleClient|service_role/i.test(apiSrc),
      false,
      '/api/ielts/examiner-turn must never use service_role'
    );
  });

  it('4. verifies Form A vs. Form B zero-overlap mock banks, Early-vs-Late Cognitive Fatigue Telemetry, and 2-Laptop Co-Op wiring', async () => {
    const [s2, s3, s4, s5, s6, s7] = await Promise.all([
      getIeltsSimulationBundleBySlotId('ielts-m8-s2', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s3', 'general_training'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s4', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s5', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s6', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s7', 'academic'),
    ]);

    for (const [label, bundle] of [
      ['s2', s2],
      ['s3', s3],
      ['s4', s4],
      ['s5', s5],
      ['s6', s6],
      ['s7', s7],
    ] as const) {
      assert.ok(bundle, `${label} bundle must resolve`);
      assert.ok(bundle.formB, `${label} must include Form B alternate pack`);
    }

    // Zero prompt overlap on Writing Task 1 Academic/GT, Task 2, and Speaking Parts 1-3
    assert.notEqual(
      s2!.writingTask1!.academicMastery.prompt,
      s2!.formB!.writingTask1!.academicMastery.prompt
    );
    assert.notEqual(
      s2!.writingTask1!.gtMastery.prompt,
      s2!.formB!.writingTask1!.gtMastery.prompt
    );
    assert.notEqual(
      s2!.writingTask2!.mastery.prompt,
      s2!.formB!.writingTask2!.mastery.prompt
    );
    assert.notEqual(
      s2!.speakingSection!.mastery.cueCard?.topicPrompt,
      s2!.formB!.speakingSection!.mastery.cueCard?.topicPrompt
    );
    assert.notEqual(
      s7!.speakingSection!.mastery.part1Questions?.[0],
      s7!.formB!.speakingSection!.mastery.part1Questions?.[0]
    );

    // Zero receptive question ID overlap between Form A and Form B
    const formAReadingIds = new Set(
      (s2!.readingPassages ?? []).flatMap((p) =>
        p.mastery.questions.map((q) => q.id)
      )
    );
    const formBReadingIds = (s2!.formB!.readingPassages ?? []).flatMap((p) =>
      p.mastery.questions.map((q) => q.id)
    );
    assert.ok(formBReadingIds.length > 0);
    for (const qId of formBReadingIds) {
      assert.equal(
        formAReadingIds.has(qId),
        false,
        `Form B reading question ID ${qId} collided with Form A`
      );
    }

    const formAListeningIds = new Set(
      (s4!.listeningSections ?? []).flatMap((s) =>
        s.mastery.questions.map((q) => q.id)
      )
    );
    const formBListeningIds = (s4!.formB!.listeningSections ?? []).flatMap(
      (s) => s.mastery.questions.map((q) => q.id)
    );
    assert.ok(formBListeningIds.length > 0);
    for (const qId of formBListeningIds) {
      assert.equal(
        formAListeningIds.has(qId),
        false,
        `Form B listening question ID ${qId} collided with Form A`
      );
    }

    // Early-vs-Late Cognitive Fatigue Telemetry (Q1-Q20 90% vs Q21-Q40 65% => 25pp drop => fatigued)
    const fatiguedOutcomes = [
      ...Array.from({ length: 18 }, () => true),
      ...Array.from({ length: 2 }, () => false),
      ...Array.from({ length: 13 }, () => true),
      ...Array.from({ length: 7 }, () => false),
    ];
    const fatigued = computeIeltsEnduranceFatigueTelemetry({
      formId: 'form_a',
      itemOutcomes: fatiguedOutcomes,
    });
    assert.equal(fatigued.earlyAccuracyPct, 90);
    assert.equal(fatigued.lateAccuracyPct, 65);
    assert.equal(fatigued.dropOffPctPoints, 25);
    assert.equal(fatigued.cognitiveFatigueDetected, true);

    // Steady pacing (Q1-Q20 85% vs Q21-Q40 80% => 5pp drop => steady)
    const steadyOutcomes = [
      ...Array.from({ length: 17 }, () => true),
      ...Array.from({ length: 3 }, () => false),
      ...Array.from({ length: 16 }, () => true),
      ...Array.from({ length: 4 }, () => false),
    ];
    const steady = computeIeltsEnduranceFatigueTelemetry({
      formId: 'form_b',
      itemOutcomes: steadyOutcomes,
    });
    assert.equal(steady.earlyAccuracyPct, 85);
    assert.equal(steady.lateAccuracyPct, 80);
    assert.equal(steady.dropOffPctPoints, 5);
    assert.equal(steady.cognitiveFatigueDetected, false);

    // Verify 2-Laptop Co-Op & Socratic Part-3 wiring in Speaking Studio + Form A/B & Fatigue in Mock Simulator
    const speakingUiSrc = readRepoFile(
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx'
    );
    assert.match(speakingUiSrc, /NetworkedCoopRoomBar/);
    assert.match(speakingUiSrc, /\/api\/ielts\/examiner-turn/);
    assert.match(speakingUiSrc, /socratic_part3/);

    const mockUiSrc = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );
    assert.match(mockUiSrc, /activeForm/);
    assert.match(mockUiSrc, /Form B/);
    assert.match(mockUiSrc, /fatigueTelemetry/);
  });

  it('5. enforces balanced CSS braces across all 4 stylesheets, >=12px & zero Cobalt/purple in Wave DEPTH-5 CSS, zero <h3> skips in new blocks, and client-bundle isolation', () => {
    const stylesheets = [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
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

    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const depth5Start = ieltsCss.indexOf('Wave DEPTH-5 — IELTS v2.0 Depth Parity');
    assert.ok(depth5Start > 0, 'Expected Wave DEPTH-5 CSS section in ielts.css');
    const depth5Css = ieltsCss.slice(depth5Start);

    // Zero Cobalt or purple hex tokens in Wave DEPTH-5 CSS
    assert.equal(
      /#(?:1D4ED8|2563EB|3B82F6|7C3AED|8B5CF6|9333EA)\b/i.test(depth5Css),
      false,
      'Wave DEPTH-5 CSS must contain zero Cobalt or purple hex tokens'
    );

    // Strict >= 12px / >= 0.75rem typography floor in Wave DEPTH-5 CSS
    for (const m of depth5Css.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
      const val = Number(m[1]);
      const unit = (m[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(val >= 12, `Sub-12px font-size found in Wave DEPTH-5 CSS: ${m[0]}`);
      } else if (unit === 'rem') {
        assert.ok(
          val >= 0.75,
          `Sub-0.75rem font-size found in Wave DEPTH-5 CSS: ${m[0]}`
        );
      }
    }

    // Zero <h3> heading skips in newly added IELTS v2.0 UI blocks
    const hubSrc = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const hubTriageSlice = hubSrc.slice(
      hubSrc.indexOf('Wave DEPTH-5: 10-Minute 12-Item IELTS Diagnostic Triage')
    );
    assert.equal(
      /<h3\b/i.test(hubTriageSlice.slice(0, 5000)),
      false,
      'New IELTS Diagnostic Triage UI block must not skip headings with <h3>'
    );

    const writingSrc = readRepoFile(
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx'
    );
    const writingV2Slice = writingSrc.slice(
      writingSrc.indexOf('Wave DEPTH-5: 3-Tab Writing Lab Mode Switcher'),
      writingSrc.indexOf('{/* Top Exam HUD */}')
    );
    assert.equal(
      /<h3\b/i.test(writingV2Slice),
      false,
      'New Writing Redline Surgery & Blind Calibration tabs must not use <h3>'
    );

    const speakingSrc = readRepoFile(
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx'
    );
    const speakingSocraticSlice = speakingSrc.slice(
      speakingSrc.indexOf(
        'Wave DEPTH-5: Live Adaptive Part-3 Socratic Examiner Mode'
      ),
      speakingSrc.indexOf('{/* Live Telemetry Bar */}')
    );
    assert.equal(
      /<h3\b/i.test(speakingSocraticSlice),
      false,
      'New Socratic Part-3 Examiner UI must not use <h3>'
    );

    // Client-bundle isolation: zero server/corpus/groq-grader imports
    const clientModules = [
      'src/lib/ielts/diagnostic-triage.ts',
      'src/lib/ielts/v2-rigor-engine.ts',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
    ];
    const forbiddenClientImportRe =
      /(?:from\s+['"]|import\s*\(\s*['"])[^'"]*(?:generated-ielts|lib\/ielts\/queries|writing-groq-grader|speaking-groq-grader|curriculum\/)/;
    for (const relPath of clientModules) {
      const src = readRepoFile(relPath);
      assert.equal(
        forbiddenClientImportRe.test(src),
        false,
        `${relPath} must never import server-only corpus or Groq grader modules`
      );
    }
  });
});
