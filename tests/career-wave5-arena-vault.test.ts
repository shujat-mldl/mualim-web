import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { evaluateCareerBehavioralSubmission } from '../src/lib/career/behavioral-evaluator.ts';
import {
  CAREER_ARENA_LOOP_SETS_BY_SLOT_ID,
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_AUTHORED_PHRASEBOOK_DOSSIERS,
  CAREER_DIAGNOSTIC_BASELINE_DRILLS,
  CAREER_MODULE_CATALOG,
} from '../src/lib/career/blueprint.ts';
import { evaluateCareerPanelProbingLoop } from '../src/lib/career/interviewer-probing-engine.ts';
import {
  CAREER_CANONICAL_ERROR_GENOME_IDS,
  CAREER_SPACED_INTERVALS_DAYS,
  computeCareerLoopStaminaTelemetry,
  computeNextCareerRecallState,
  normalizeCareerErrorGenomeId,
  permuteCareerRecallOptions,
  summarizeCareerRecallVaultMetrics,
} from '../src/lib/career/recall-scheduler.ts';
import {
  evaluateCareerTechnicalTradeoff,
  evaluateCareerWorkplaceAuthority,
} from '../src/lib/career/tradeoff-workplace-evaluator.ts';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';
import type {
  CareerEmployerBarId,
  CareerFullHiringLoopTrackPack,
  CareerRecallQueueItem,
  CareerTrackId,
} from '../src/types/career.ts';

const REPO_ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function countBraces(css: string): { open: number; close: number } {
  const open = (css.match(/\{/g) ?? []).length;
  const close = (css.match(/\}/g) ?? []).length;
  return { open, close };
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

describe('Wave CAR-5 — C7 144-Pair Executive Phrasebooks, C8 Spaced Vault, Form A/B 45m Hiring Loops & 100% C1–C8 Completion', () => {
  it('Test 1 — Post-Wave-CAR-6 Graduation Guardrails, Balanced CSS Braces, >=12px Floor, RLS & Server-Only Groq Boundary', () => {
    // Clutter-free entry surfaces stay free of /career banners
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const rel of clutterFreeEntrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/career\b|Career\s*&\s*Interviews/i,
        `Entry clutter violation in ${rel}`
      );
    }

    // Unbuilt Verticals #3 & #4 stay 100% stealth across all 6 global nav/entry surfaces
    for (const rel of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntrySurfaces,
    ]) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/pte\b|\/duolingo\b|\/olevel\b|\/board-prep\b|Coming\s+Soon/i,
        `Unbuilt vertical leak in ${rel}`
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

    assert.doesNotMatch(
      readRepoFile('src/app/globals.css'),
      /\.career-/,
      'globals.css must stay free of .career-* route styles'
    );

    // Balanced braces across all 4 CSS files
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const { open, close } = countBraces(readRepoFile(cssPath));
      assert.equal(open, close, `${cssPath} brace mismatch (${open}/${close})`);
    }

    // >= 12px font floor & zero Cobalt/purple in career.css
    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    const forbiddenColorRe =
      /#(?:4F46E5|6366F1|8B5CF6|3B82F6|2563EB|7C3AED)/i;
    assert.doesNotMatch(careerCss, forbiddenColorRe);
    for (const m of careerCss.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/gi)) {
      assert.ok(Number(m[1]) >= 12, `Sub-12px font in career.css: ${m[0]}`);
    }

    // Hygiene & client boundary across Wave CAR-5 UI components
    for (const cf of [
      'src/components/features/career/CareerRecallVaultClient.tsx',
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx',
      'src/components/features/career/CareerHubClient.tsx',
    ]) {
      const src = readRepoFile(cf);
      assert.doesNotMatch(src, forbiddenColorRe, `${cf} forbidden color`);
      assert.doesNotMatch(src, /<h3[\s>]/i, `${cf} must not skip to <h3>`);
      assert.doesNotMatch(src, /\bPrompt\b/, `${cf} forbidden Prompt jargon`);
      assert.doesNotMatch(
        src,
        /career-groq-grader|panel-groq-grader|workplace-groq-grader/,
        `${cf} must never import server-only groq graders`
      );
    }

    // Strictly RLS-only server files (zero service_role)
    for (const sf of [
      'src/lib/career/recall-scheduler.ts',
      'src/lib/career/corpus-phrasebooks-arena.ts',
      'src/lib/career/queries.ts',
      'src/lib/career/actions.ts',
      'src/app/api/career/interviewer-turn/route.ts',
    ]) {
      assert.doesNotMatch(
        readRepoFile(sf),
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${sf} must remain strictly RLS-only`
      );
    }

    // Verify 27 contextual tours registered with valid career-simulation routing & brevity
    assert.equal(ONBOARDING_ROUTE_KEYS.length, 27);
    assert.equal(
      resolveOnboardingRouteKey('/career/simulations/c8-m1'),
      'career-simulation'
    );
    assert.equal(
      resolveOnboardingRouteKey('/career/simulations/c8-m2'),
      'career-simulation'
    );
    const simTour = ONBOARDING_TOUR_REGISTRY['career-simulation'];
    assert.equal(simTour.steps.length, 4);
    for (const step of simTour.steps) {
      assert.ok(
        step.body.trim().length >= 45 && step.body.trim().length <= 120,
        `career-simulation step ${step.id} body length out of 45..120 range (${step.body.trim().length})`
      );
    }
  });

  it('Test 2 — Spaced Career Error-Genome Scheduler (1d -> 3d -> 7d -> 14d), Reset-on-Miss, EG-CAR Normalization & FNV-1a Permutation', () => {
    assert.deepEqual([...CAREER_SPACED_INTERVALS_DAYS], [1, 3, 7, 14]);
    assert.equal(CAREER_CANONICAL_ERROR_GENOME_IDS.length, 12);

    // Normalization from code & canonical forms
    assert.equal(
      normalizeCareerErrorGenomeId('EG-CAR-01'),
      'eg_car_01_collective_we_masking'
    );
    assert.equal(
      normalizeCareerErrorGenomeId('eg-car-07'),
      'eg_car_07_indirect_pushback_offer_folding'
    );
    assert.equal(
      normalizeCareerErrorGenomeId('eg_car_12_non_bluf_standup_escalation'),
      'eg_car_12_non_bluf_standup_escalation'
    );

    // Expanding 1d -> 3d -> 7d -> 14d -> mastered ladder + immediate 1d reset on miss
    const nowMs = Date.UTC(2026, 11, 23, 12, 0, 0);
    const s1 = computeNextCareerRecallState({
      currentIntervalIndex: 0,
      wasCorrect: true,
      nowMs,
    });
    assert.equal(s1.nextIntervalIndex, 1);
    assert.equal(s1.nextIntervalDays, 3);
    assert.equal(s1.mastered, false);

    const s2 = computeNextCareerRecallState({
      currentIntervalIndex: 1,
      wasCorrect: true,
      nowMs,
    });
    assert.equal(s2.nextIntervalIndex, 2);
    assert.equal(s2.nextIntervalDays, 7);

    const s3 = computeNextCareerRecallState({
      currentIntervalIndex: 2,
      wasCorrect: true,
      nowMs,
    });
    assert.equal(s3.nextIntervalIndex, 3);
    assert.equal(s3.nextIntervalDays, 14);
    assert.equal(s3.mastered, false);

    const s4 = computeNextCareerRecallState({
      currentIntervalIndex: 3,
      wasCorrect: true,
      nowMs,
    });
    assert.equal(s4.nextIntervalIndex, 3);
    assert.equal(s4.nextIntervalDays, 14);
    assert.equal(s4.mastered, true);

    const missed = computeNextCareerRecallState({
      currentIntervalIndex: 3,
      wasCorrect: false,
      nowMs,
    });
    assert.equal(missed.nextIntervalIndex, 0);
    assert.equal(missed.nextIntervalDays, 1);
    assert.equal(missed.mastered, false);

    // Deterministic FNV-1a permutation preserves exact option set
    const opts: [string, string, string, string] = ['A', 'B', 'C', 'D'];
    const p1 = permuteCareerRecallOptions(opts, 'seed-alpha');
    const p2 = permuteCareerRecallOptions(opts, 'seed-alpha');
    assert.deepEqual(p1, p2);
    assert.deepEqual([...p1].sort(), ['A', 'B', 'C', 'D']);

    // Vault metrics summary
    const sampleQueue: CareerRecallQueueItem[] = [
      {
        id: '1',
        lessonId: 'c2-l2',
        lessonTitle: 'Ownership',
        moduleCode: 'C2',
        itemKey: 'k1',
        errorGenomeTag: 'eg_car_01_collective_we_masking',
        intervalIndex: 0,
        intervalDays: 1,
        nextDueAt: new Date(nowMs - 1000).toISOString(),
        lastReviewedAt: null,
        mastered: false,
        isDueNow: true,
        question: 'Q',
        options: opts,
        correctAnswer: 'A',
        explanation: 'E',
        coreBridgeLessonId: 'u7-l2',
        coreBridgeLabel: 'Unit 7',
      },
      {
        id: '2',
        lessonId: 'c6-l7',
        lessonTitle: 'Offer',
        moduleCode: 'C6',
        itemKey: 'k2',
        errorGenomeTag: 'eg_car_07_indirect_pushback_offer_folding',
        intervalIndex: 3,
        intervalDays: 14,
        nextDueAt: new Date(nowMs + 86_400_000).toISOString(),
        lastReviewedAt: null,
        mastered: true,
        isDueNow: false,
        question: 'Q2',
        options: opts,
        correctAnswer: 'B',
        explanation: 'E2',
        coreBridgeLessonId: 'u5-l5',
        coreBridgeLabel: 'Unit 5',
      },
    ];
    const metrics = summarizeCareerRecallVaultMetrics(sampleQueue);
    assert.equal(metrics.totalQueued, 2);
    assert.equal(metrics.dueNowCount, 1);
    assert.equal(metrics.activeLearningCount, 1);
    assert.equal(metrics.masteredCount, 1);
    assert.equal(metrics.topWeakFamilyId, 'eg_car_01_collective_we_masking');

    // 12 Canonical Diagnostic Baseline Drills cover all 12 EG-CAR families
    assert.equal(CAREER_DIAGNOSTIC_BASELINE_DRILLS.length, 12);
    const baselineGenomes = new Set(
      CAREER_DIAGNOSTIC_BASELINE_DRILLS.map((d) => d.errorGenomeId)
    );
    assert.equal(baselineGenomes.size, 12);
  });

  it('Test 3 — Complete C7 12-Role Executive Phrasebooks: 144 Audio Pairs, Balanced Voices, Tactical Rules & Quizzes', () => {
    assert.equal(CAREER_AUTHORED_PHRASEBOOK_DOSSIERS.length, 12);
    let totalPairs = 0;
    let femaleCount = 0;
    let maleCount = 0;

    for (const dossier of CAREER_AUTHORED_PHRASEBOOK_DOSSIERS) {
      assert.equal(dossier.contentStatus, 'authored');
      assert.equal(dossier.previewPairs.length, 4);
      assert.ok(dossier.pairs && dossier.pairs.length === 12, `${dossier.id} must have 12 pairs`);
      assert.ok(
        dossier.executiveTacticalRule &&
          dossier.executiveTacticalRule.length >= 40,
        `${dossier.id} missing executiveTacticalRule`
      );
      assert.ok(dossier.quickQuizCheck, `${dossier.id} missing quickQuizCheck`);
      assert.equal(dossier.quickQuizCheck!.options.length, 3);
      assert.ok(
        dossier.quickQuizCheck!.options.includes(
          dossier.quickQuizCheck!.correctAnswer
        )
      );

      for (const pair of dossier.pairs!) {
        totalPairs += 1;
        if (pair.speakerGender === 'female') femaleCount += 1;
        else maleCount += 1;
      }
    }

    assert.equal(totalPairs, 144);
    assert.equal(femaleCount, 72);
    assert.equal(maleCount, 72);
  });

  it('Test 4 — 100% C1–C8 Authored Completeness, Form A vs. Form B Zero Overlap Across All 5 Tracks, Stamina Telemetry & All C8 Benchmarks >= 4.10 BARS', () => {
    // 1. ZERO upcoming or preview_ready items anywhere in CAREER_MODULE_CATALOG
    assert.equal(Object.keys(CAREER_AUTHORED_LESSONS_BY_ID).length, 40);
    for (const mod of CAREER_MODULE_CATALOG) {
      for (const l of mod.lessons ?? []) {
        assert.equal(l.contentStatus, 'authored', `${l.id} must be authored`);
      }
      for (const d of mod.phrasebookDossiers ?? []) {
        assert.equal(d.contentStatus, 'authored', `${d.id} must be authored`);
      }
      for (const s of mod.arenaSlots ?? []) {
        assert.equal(s.contentStatus, 'authored', `${s.id} must be authored`);
      }
    }

    // 2. Form A (c8-m2) vs. Form B (c8-m3) Zero-Overlap & 5-Track Model Verification
    const m2 = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m2']!;
    const m3 = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m3']!;
    assert.equal(m2.defaultLoopForm, 'form_a');
    assert.equal(m3.defaultLoopForm, 'form_b');
    assert.ok(m2.loopForms?.form_a && m2.loopForms?.form_b);

    for (const track of ALL_TRACKS) {
      const packA: CareerFullHiringLoopTrackPack =
        m2.loopForms!.form_a.tracks[track];
      const packB: CareerFullHiringLoopTrackPack =
        m3.loopForms!.form_b.tracks[track];
      const bar = TRACK_DEFAULT_BAR[track];

      // Strict zero overlap across all 4 rounds
      assert.notEqual(packA.loopTitle, packB.loopTitle);
      assert.notEqual(
        packA.round1ColdCamera.screenQuestion,
        packB.round1ColdCamera.screenQuestion
      );
      assert.notEqual(
        packA.round2PanelProbing.openingQuestion,
        packB.round2PanelProbing.openingQuestion
      );
      assert.notEqual(
        packA.round3TechnicalTradeoff.ambiguousProblemBrief,
        packB.round3TechnicalTradeoff.ambiguousProblemBrief
      );
      assert.notEqual(
        packA.round4WorkplaceAuthority.incomingStakeholderTrigger,
        packB.round4WorkplaceAuthority.incomingStakeholderTrigger
      );

      for (const pack of [packA, packB] as CareerFullHiringLoopTrackPack[]) {
        const r1 = evaluateCareerBehavioralSubmission({
          track,
          employerBar: bar,
          frameworkTag: 'ASYNC_AVI',
          transcript: pack.round1ColdCamera.modelAnswerFirstTranscript,
          durationSec: Math.round(
            (pack.round1ColdCamera.modelAnswerFirstTranscript.split(/\s+/).length /
              138) *
              60
          ),
          requiredSignals: pack.round1ColdCamera.requiredSignals,
          mustAvoidTraps: pack.round1ColdCamera.mustAvoidTraps,
          coldCameraContext: {
            hardCutoffSec: 110,
            scratchpadBullets: ['S', 'A', 'R'],
          },
        });
        assert.equal(r1.passed, true, `${pack.loopTitle} R1 failed`);
        assert.ok(r1.overallBars >= 4.1);

        const r2 = evaluateCareerPanelProbingLoop({
          card: pack.round2PanelProbing,
          employerBar: bar,
          turns: pack.round2PanelProbing.exchanges.map((ex, i) => ({
            turnIndex: i + 1,
            transcript: ex.modelStrongHireReply,
            durationSec: Math.round(
              (ex.modelStrongHireReply.split(/\s+/).length / 138) * 60
            ),
            inputMode: 'voice' as const,
          })),
        });
        assert.equal(r2.passed, true, `${pack.loopTitle} R2 failed`);
        assert.ok(r2.overallBars >= 4.1);

        const hlIds = pack.round3TechnicalTradeoff.clarifyingOptions
          .filter((o) => o.isHighLeverage)
          .map((o) => o.id);
        const r3 = evaluateCareerTechnicalTradeoff({
          packet: pack.round3TechnicalTradeoff,
          employerBar: bar,
          selectedClarifierIds: hlIds,
          transcript: pack.round3TechnicalTradeoff.modelThinkingAloudTranscript,
          durationSec: Math.round(
            (pack.round3TechnicalTradeoff.modelThinkingAloudTranscript.split(/\s+/)
              .length /
              138) *
              60
          ),
        });
        assert.equal(r3.passed, true, `${pack.loopTitle} R3 failed`);
        assert.ok(r3.overallBars >= 4.1);

        const r4 = evaluateCareerWorkplaceAuthority({
          packet: pack.round4WorkplaceAuthority,
          employerBar: bar,
          turn1Transcript:
            pack.round4WorkplaceAuthority.modelExecutiveResponseTurn1,
          turn2Transcript:
            pack.round4WorkplaceAuthority.modelExecutiveResponseTurn2,
          turn1DurationSec: Math.round(
            (pack.round4WorkplaceAuthority.modelExecutiveResponseTurn1.split(/\s+/)
              .length /
              138) *
              60
          ),
          turn2DurationSec: Math.round(
            (pack.round4WorkplaceAuthority.modelExecutiveResponseTurn2.split(/\s+/)
              .length /
              138) *
              60
          ),
        });
        assert.equal(r4.passed, true, `${pack.loopTitle} R4 failed`);
        assert.ok(r4.overallBars >= 4.1);
      }
    }

    // 3. c8-m4 Blitz (15 questions), c8-m5 PEI Grill (5 tracks), c8-m6 Gauntlet (10 rounds)
    const m4 = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m4']!;
    const m5 = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m5']!;
    const m6 = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m6']!;
    for (const track of ALL_TRACKS) {
      const bar = TRACK_DEFAULT_BAR[track];
      assert.equal(m4.coldCameraBlitzByTrack![track].length, 3);
      for (const pkt of m4.coldCameraBlitzByTrack![track]) {
        const res = evaluateCareerBehavioralSubmission({
          track,
          employerBar: 'global_remote_async_avi',
          frameworkTag: 'ASYNC_AVI',
          transcript: pkt.modelAnswerFirstTranscript,
          durationSec: Math.round(
            (pkt.modelAnswerFirstTranscript.split(/\s+/).length / 138) * 60
          ),
          requiredSignals: pkt.requiredSignals,
          mustAvoidTraps: pkt.mustAvoidTraps,
          coldCameraContext: {
            hardCutoffSec: 110,
            scratchpadBullets: ['S', 'A', 'R'],
          },
        });
        assert.equal(res.passed, true);
        assert.ok(res.overallBars >= 4.1);
      }

      const peiCard = m5.peiGrillByTrack![track];
      const peiRes = evaluateCareerPanelProbingLoop({
        card: peiCard,
        employerBar: bar,
        turns: peiCard.exchanges.map((ex, i) => ({
          turnIndex: i + 1,
          transcript: ex.modelStrongHireReply,
          durationSec: Math.round(
            (ex.modelStrongHireReply.split(/\s+/).length / 138) * 60
          ),
        })),
      });
      assert.equal(peiRes.passed, true);
      assert.ok(peiRes.overallBars >= 4.1);

      const gPack = m6.workplaceGauntletByTrack![track];
      for (const wp of [
        gPack.roundAStandupOrEscalation,
        gPack.roundBPushbackOrOffer,
      ]) {
        const wRes = evaluateCareerWorkplaceAuthority({
          packet: wp,
          employerBar: bar,
          turn1Transcript: wp.modelExecutiveResponseTurn1,
          turn2Transcript: wp.modelExecutiveResponseTurn2,
          turn1DurationSec: Math.round(
            (wp.modelExecutiveResponseTurn1.split(/\s+/).length / 138) * 60
          ),
          turn2DurationSec: Math.round(
            (wp.modelExecutiveResponseTurn2.split(/\s+/).length / 138) * 60
          ),
        });
        assert.equal(wRes.passed, true);
        assert.ok(wRes.overallBars >= 4.1);
      }
    }

    // 4. Stamina Telemetry detects >= 0.55 BARS late-loop fatigue drop vs steady stamina
    const fatigued = computeCareerLoopStaminaTelemetry({
      loopForm: 'form_a',
      earlyRoundBars: [4.5, 4.4],
      lateRoundBars: [3.6, 3.5],
    });
    assert.equal(fatigued.fatigueDropDetected, true);
    assert.ok(fatigued.dropOffBars >= 0.55);

    const steady = computeCareerLoopStaminaTelemetry({
      loopForm: 'form_b',
      earlyRoundBars: [4.3, 4.4],
      lateRoundBars: [4.2, 4.3],
    });
    assert.equal(steady.fatigueDropDetected, false);
  });
});
