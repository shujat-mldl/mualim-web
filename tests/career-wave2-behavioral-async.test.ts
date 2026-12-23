import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  analyzeColdCameraTelemetry,
  evaluateCareerBehavioralSubmission,
  evaluateCareerBlindCalibration,
  evaluateCareerRedlineSurgery,
} from '../src/lib/career/behavioral-evaluator.ts';
import {
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_SPIRAL_BRIDGE_LOOKUP,
} from '../src/lib/career/blueprint.ts';
import { CAREER_BLIND_CALIBRATION_ANCHORS } from '../src/lib/career/corpus-behavioral-async.ts';
import type { CareerEmployerBarId, CareerTrackId } from '../src/types/career.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

const TRACK_DEFAULT_BAR: Record<CareerTrackId, CareerEmployerBarId> = {
  software_engineering: 'big_tech_bar_raiser',
  business_consulting: 'mckinsey_pei_consulting',
  healthcare_nhs: 'uk_nhs_values_panel',
  global_remote_ops: 'global_remote_async_avi',
  grad_fellowships: 'scholarship_fellowship_panel',
};

describe('Wave CAR-2 — Behavioral STAR/SCORE Studio, Zero-Fabrication Redline Surgery, Blind Committee Calibration & HireVue Cold-Camera Async', () => {
  it('Test 1 — Post-Wave-CAR-6 Graduation Guardrails, Balanced CSS Braces, >=12px Floor, Hygiene & Server-Only Groq Boundary', () => {
    const clutterFreeEntryFiles = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const relPath of clutterFreeEntryFiles) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        /\/career\b|Career\s*&\s*Interviews/i,
        `Entry clutter leak found in ${relPath}`
      );
    }

    const publicNavFiles = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntryFiles,
    ];
    for (const relPath of publicNavFiles) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        /\/pte\b|\/duolingo\b|\/olevel\b|\/board-prep\b|Coming\s+Soon/i,
        `Unbuilt vertical leak found in ${relPath}`
      );
    }

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsMatch = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(examsMatch, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    const itemHrefs = [...examsMatch[1]!.matchAll(/href:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career']);

    // Balanced braces across all 4 stylesheets & zero .career- in globals.css
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const css = readRepoFile(cssPath);
      const open = (css.match(/\{/g) ?? []).length;
      const close = (css.match(/\}/g) ?? []).length;
      assert.equal(open, close, `Unbalanced braces in ${cssPath}`);
    }
    assert.doesNotMatch(readRepoFile('src/app/globals.css'), /\.career-/);

    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    for (const m of careerCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const v = Number.parseFloat(m[1]!);
      const px = m[2] === 'rem' ? v * 16 : v;
      assert.ok(px >= 12, `Sub-12px font detected in career.css: ${v}${m[2]}`);
    }

    // Zero Cobalt/purple, zero <h3>, zero Prompt jargon, zero client groq-grader imports
    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#7C3AED|#8B5CF6|#9333EA/i;
    const careerClientFiles = [
      'src/components/features/career/CareerHubClient.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
      'src/components/features/career/CareerBehavioralRedlineStudio.tsx',
      'src/components/features/career/CareerAsyncColdCameraStudio.tsx',
    ];
    for (const relPath of careerClientFiles) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(src, forbiddenColorRe, `Forbidden color in ${relPath}`);
      assert.doesNotMatch(src, /<h3\b/, `Forbidden <h3> in ${relPath}`);
      assert.doesNotMatch(
        src,
        new RegExp(`\\b${'Pro' + 'mpt'}\\b`),
        `Forbidden AI jargon in ${relPath}`
      );
      assert.doesNotMatch(
        src,
        /career-groq-grader/,
        `Client component ${relPath} must never import server-only career-groq-grader`
      );
    }
    assert.doesNotMatch(careerCss, forbiddenColorRe);

    // Zero service_role in src/lib/career/*
    for (const libFile of [
      'src/lib/career/behavioral-evaluator.ts',
      'src/lib/career/career-groq-grader.ts',
      'src/lib/career/corpus-behavioral-async.ts',
      'src/lib/career/blueprint.ts',
      'src/lib/career/queries.ts',
      'src/lib/career/actions.ts',
    ]) {
      assert.doesNotMatch(
        readRepoFile(libFile),
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${libFile} must remain strictly RLS-only`
      );
    }
  });

  it('Test 2 — All 18+ Authored C1–C3 Lessons, 40 C2 5-Track Behavioral Packets & 30 C3 Cold-Camera Packets Clear Strong-Hire Bar (>= 4.10 BARS)', () => {
    assert.ok(Object.keys(CAREER_AUTHORED_LESSONS_BY_ID).length >= 18);

    const c2Ids = [
      'c2-l1',
      'c2-l2',
      'c2-l3',
      'c2-l4',
      'c2-l5',
      'c2-l6',
      'c2-l7',
      'c2-l8',
    ];
    const c3Ids = ['c3-l1', 'c3-l2', 'c3-l3', 'c3-l4', 'c3-l5', 'c3-l6'];

    let c2PacketCount = 0;
    for (const id of c2Ids) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[id];
      assert.ok(entry, `${id} must be authored`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.match(entry.content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticContrast.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.equal(entry.content.signalTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);
      for (const b of entry.content.hiringBriefing.coreSpiralBridges) {
        assert.ok(CAREER_SPIRAL_BRIDGE_LOOKUP[b.coreLessonId]);
      }

      const studio = entry.content.committeeStudio;
      assert.equal(studio.kind, 'behavioral_star_studio');
      if (studio.kind !== 'behavioral_star_studio') continue;

      for (const track of ALL_TRACKS) {
        const packet = studio.tracks[track];
        assert.ok(packet, `${id} missing track ${track}`);
        c2PacketCount += 1;

        const evalRes = evaluateCareerBehavioralSubmission({
          track,
          employerBar: TRACK_DEFAULT_BAR[track],
          transcript: packet.modelStrongHireTranscript,
          durationSec: Math.round(
            (packet.modelStrongHireTranscript.split(/\s+/).length / 140) * 60
          ),
          frameworkTag: packet.frameworkTag,
          requiredSignals: packet.requiredActionVerbsOrSignals,
          mustAvoidTraps: packet.mustAvoidTraps,
          recommendedMinWords: packet.recommendedMinWords,
          recommendedMaxWords: packet.recommendedMaxWords,
          passBarsScore: studio.passBarsScore,
        });

        assert.equal(
          evalRes.passed,
          true,
          `C2 model ${id}:${track} must pass (got ${evalRes.overallBars}, alerts: ${evalRes.ceilingAlerts.join('; ')})`
        );
        assert.ok(
          evalRes.overallBars >= 4.1,
          `C2 model ${id}:${track} expected >= 4.10 BARS, got ${evalRes.overallBars}`
        );
      }
    }
    assert.equal(c2PacketCount, 40);

    let c3PacketCount = 0;
    for (const id of c3Ids) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[id];
      assert.ok(entry, `${id} must be authored`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.match(entry.content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticContrast.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.equal(entry.content.signalTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);

      const studio = entry.content.committeeStudio;
      assert.equal(studio.kind, 'async_cold_camera_studio');
      if (studio.kind !== 'async_cold_camera_studio') continue;

      assert.equal(studio.prepLimitSeconds, 30);
      if (id === 'c3-l6') {
        assert.equal(studio.blindCalibrationAnchors?.length, 6);
      }

      for (const track of ALL_TRACKS) {
        const packet = studio.tracks[track];
        assert.ok(packet, `${id} missing track ${track}`);
        c3PacketCount += 1;

        const evalRes = evaluateCareerBehavioralSubmission({
          track,
          employerBar: 'global_remote_async_avi',
          transcript: packet.modelAnswerFirstTranscript,
          durationSec: Math.round(
            (packet.modelAnswerFirstTranscript.split(/\s+/).length / 138) * 60
          ),
          frameworkTag: 'ASYNC_AVI',
          requiredSignals: packet.requiredSignals,
          mustAvoidTraps: packet.mustAvoidTraps,
          recommendedMinWords: 95,
          recommendedMaxWords: 205,
          passBarsScore: studio.passBarsScore,
          coldCameraContext: {
            hardCutoffSec: studio.recordingHardCutoffSeconds,
            scratchpadBullets: packet.scratchpadStarterHints,
          },
        });

        assert.equal(
          evalRes.passed,
          true,
          `C3 model ${id}:${track} must pass (got ${evalRes.overallBars}, alerts: ${evalRes.ceilingAlerts.join('; ')})`
        );
        assert.equal(
          evalRes.coldCameraTelemetry?.answeredLeadWithin15Sec,
          true,
          `C3 model ${id}:${track} must land Answer-First lead within 15s`
        );
        assert.ok(
          evalRes.overallBars >= 4.1,
          `C3 model ${id}:${track} expected >= 4.10 BARS, got ${evalRes.overallBars}`
        );
      }
    }
    assert.equal(c3PacketCount, 30);
  });

  it('Test 3 — Zero-Fabrication Redline Surgery Passes All 8 C2 Models & Rejects Invented Ungrounded Metrics', () => {
    const c2Ids = [
      'c2-l1',
      'c2-l2',
      'c2-l3',
      'c2-l4',
      'c2-l5',
      'c2-l6',
      'c2-l7',
      'c2-l8',
    ];

    let verifyPlaceholderRequiredCount = 0;

    for (const id of c2Ids) {
      const studio = CAREER_AUTHORED_LESSONS_BY_ID[id]!.content.committeeStudio;
      assert.equal(studio.kind, 'behavioral_star_studio');
      if (studio.kind !== 'behavioral_star_studio') continue;

      const challenge = studio.redlineChallenge;
      if (challenge.requiresVerifyMetricPlaceholder) {
        verifyPlaceholderRequiredCount += 1;
      }

      // 1. Flawed ramble fails cleanly
      const flawedEval = evaluateCareerRedlineSurgery(
        challenge,
        challenge.flawedRambleText
      );
      assert.equal(flawedEval.passedSurgery, false);
      assert.ok(flawedEval.remainingDefects.length >= 2);

      // 2. Reference model redline passes 100% cleanly
      const modelEval = evaluateCareerRedlineSurgery(
        challenge,
        challenge.modelRedlinedText
      );
      assert.equal(
        modelEval.passedSurgery,
        true,
        `Redline model for ${id} must pass (words=${modelEval.wordCount}, budget=${challenge.targetMinWords}-${challenge.targetMaxWords}, rem=${modelEval.remainingDefects.length}, missing=${modelEval.missingFacts.join(',')}, fab=${modelEval.fabricatedNumbersDetected.join(',')})`
      );
      assert.equal(modelEval.fabricatedNumbersDetected.length, 0);

      // 3. Injecting an ungrounded hallucinated metric MUST fail with fabricatedNumbersDetected populated
      const hallucinated = `${challenge.modelRedlinedText} This also cut global latency by 94% across 777 servers.`;
      const hallEval = evaluateCareerRedlineSurgery(challenge, hallucinated);
      assert.equal(hallEval.passedSurgery, false);
      assert.ok(
        hallEval.fabricatedNumbersDetected.some((n) => n.includes('94%')),
        `Fabricated 94% metric must be flagged on ${id}`
      );
    }

    assert.ok(verifyPlaceholderRequiredCount >= 4);
  });

  it('Test 4 — Cold-Camera 15s Lead / Filler / Hard-Cutoff Telemetry & 6-Anchor Blind Hiring-Committee Calibration', () => {
    // 1. Throat-clearing + fillers + cutoff clip fails Cold-Camera telemetry
    const badOpener =
      'Hello respected recruiter, thank you very much for giving me this wonderful opportunity today to speak before your honorable company. Um basically I actually wanted to share you know how um we worked on a project and um we tried to make things better and then';
    const badTelemetry = analyzeColdCameraTelemetry({
      transcript: badOpener,
      durationSec: 110,
      hardCutoffSec: 110,
      scratchpadBullets: [''],
    });
    assert.equal(badTelemetry.answeredLeadWithin15Sec, false);
    assert.equal(badTelemetry.hitHardCutoff, true);
    assert.ok(badTelemetry.fillersPerMin > 3);

    const badEval = evaluateCareerBehavioralSubmission({
      track: 'software_engineering',
      employerBar: 'global_remote_async_avi',
      transcript: badOpener,
      durationSec: 110,
      coldCameraContext: {
        hardCutoffSec: 110,
        scratchpadBullets: [],
      },
    });
    assert.equal(badEval.passed, false);
    assert.ok(
      badEval.triggeredErrorGenomeIds.includes(
        'eg_car_11_cold_camera_lead_burying'
      )
    );

    // 2. Crisp Answer-First opener passes cleanly
    const goodOpener =
      'Last November, I reduced checkout timeouts from 14 percent to 0.4 percent across 32,000 orders by shipping an idempotent async retry worker 36 hours before launch.';
    const goodTelemetry = analyzeColdCameraTelemetry({
      transcript: goodOpener,
      durationSec: 85,
      hardCutoffSec: 110,
      scratchpadBullets: ['Nov lock fix', 'Rejected rewrite', '14% -> 0.4%'],
    });
    assert.equal(goodTelemetry.answeredLeadWithin15Sec, true);
    assert.equal(goodTelemetry.hitHardCutoff, false);
    assert.equal(goodTelemetry.fillerCount, 0);
    assert.equal(goodTelemetry.scratchpadBulletsCount, 3);

    // 3. All 6 Blind Hiring-Committee anchors + calibration accuracy vs grade-inflation detection
    assert.equal(CAREER_BLIND_CALIBRATION_ANCHORS.length, 6);
    const leanNoAnchor = CAREER_BLIND_CALIBRATION_ANCHORS[0]!;
    const calibratedEval = evaluateCareerBlindCalibration(leanNoAnchor, {
      userScores: {
        ownership_agency: 2.1,
        structure_concision: 2.4,
        tradeoff_rigor: 2.0,
        impact_quantification: 1.9,
        executive_pragmatics: 2.3,
      },
      selectedDiagnosticCue: leanNoAnchor.diagnosticCueCorrectOption,
    });
    assert.equal(calibratedEval.calibrated, true);
    assert.equal(calibratedEval.calibrationBias, 'well_calibrated');
    assert.ok(calibratedEval.meanAbsoluteBarsError <= 0.65);

    const inflatedEval = evaluateCareerBlindCalibration(leanNoAnchor, {
      userScores: {
        ownership_agency: 4.0,
        structure_concision: 4.2,
        tradeoff_rigor: 3.9,
        impact_quantification: 4.1,
        executive_pragmatics: 4.3,
      },
      selectedDiagnosticCue: leanNoAnchor.diagnosticCueOptions[1]!,
    });
    assert.equal(inflatedEval.calibrated, false);
    assert.equal(inflatedEval.calibrationBias, 'over_generous_grade_inflation');
    assert.ok(inflatedEval.signedBias > 1.5);
  });
});
