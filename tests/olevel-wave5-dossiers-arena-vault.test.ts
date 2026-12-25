import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  findOlevelMockSlot,
  getOlevelHubCatalogData,
  getOlevelSimulationPack,
  OB7_GENRE_DOSSIERS,
  OB8_MOCK_ARENA_SLOTS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import { evaluateOlevelBoardOralSubmission } from '../src/lib/olevel/board-oral-evaluator.ts';
import {
  evaluateOlevelDossierForgeAttempt,
  OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID,
  OLEVEL_RECALL_BASELINE_DRILLS,
} from '../src/lib/olevel/corpus-dossiers-arena.ts';
import { evaluateOlevelPaper1Submission } from '../src/lib/olevel/paper1-reading-evaluator.ts';
import { evaluateOlevelPaper2Submission } from '../src/lib/olevel/paper2-writing-evaluator.ts';
import {
  computeNextOlevelRecallState,
  computeOlevelStaminaTelemetry,
  normalizeOlevelErrorGenomeId,
  OLEVEL_CANONICAL_ERROR_GENOME_IDS,
  OLEVEL_SPACED_INTERVALS_DAYS,
  permuteOlevelRecallOptions,
} from '../src/lib/olevel/recall-scheduler.ts';
import { evaluateSpokenRecallRepair } from '../src/lib/speaking/spoken-recall-repair.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-5 — OB7 144 Audio Pairs + Active Forge & OB8 Spaced Recall Vault + Form A/B Timed Mock Simulators (100% OB1–OB8 Parity)', () => {
  it('Test 1 — 100% OB1–OB8 Blueprint Completion (40/40 Lessons, 12/12 Authored OB7 Dossiers = 144 Pairs w/ 6F/6M Balance + Active Forge, 6/6 Authored OB8 Slots)', () => {
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.totalSkillLessons, 40);
    assert.equal(catalog.authoredSkillLessons, 40);
    assert.equal(Object.keys(OLEVEL_AUTHORED_LESSONS_BY_ID).length, 40);
    assert.equal(catalog.totalDossiers, 12);
    assert.equal(catalog.totalMockSlots, 6);

    // All 12 OB7 dossiers authored with 12 pairs each = 144 total, 6 female + 6 male per dossier
    let totalAudioPairs = 0;
    for (const dossier of OB7_GENRE_DOSSIERS) {
      assert.equal(dossier.contentStatus, 'authored');
      assert.ok(dossier.fullPairs, `${dossier.id} must define fullPairs`);
      assert.equal(dossier.fullPairs!.length, 12);
      const femaleCount = dossier.fullPairs!.filter(
        (p) => p.voiceGender === 'female'
      ).length;
      const maleCount = dossier.fullPairs!.filter(
        (p) => p.voiceGender === 'male'
      ).length;
      assert.equal(femaleCount, 6, `${dossier.id} must have 6 female pairs`);
      assert.equal(maleCount, 6, `${dossier.id} must have 6 male pairs`);
      totalAudioPairs += dossier.fullPairs!.length;

      // 3-option Examiner Check
      assert.ok(dossier.quickQuizCheck);
      assert.equal(dossier.quickQuizCheck!.options.length, 3);
      assert.ok(
        dossier.quickQuizCheck!.options.includes(
          dossier.quickQuizCheck!.correctAnswer
        )
      );

      // Active Sentence Forge passes clean A* model & rejects flawed draft
      assert.ok(dossier.activeForge);
      const modelEval = evaluateOlevelDossierForgeAttempt(
        dossier.activeForge!,
        dossier.activeForge!.modelUpgradeLine
      );
      assert.equal(
        modelEval.passed,
        true,
        `${dossier.id} activeForge modelUpgradeLine must pass: ${modelEval.feedback}`
      );
      const flawedEval = evaluateOlevelDossierForgeAttempt(
        dossier.activeForge!,
        dossier.activeForge!.flawedDraftLine
      );
      assert.equal(
        flawedEval.passed,
        false,
        `${dossier.id} activeForge flawedDraftLine must fail`
      );
    }
    assert.equal(totalAudioPairs, 144);

    // All 6 OB8 arena slots authored & baseline 12 EG-OB drills complete
    assert.equal(OB8_MOCK_ARENA_SLOTS.length, 6);
    for (const slot of OB8_MOCK_ARENA_SLOTS) {
      assert.equal(slot.contentStatus, 'authored');
      assert.ok(findOlevelMockSlot(slot.id));
    }
    assert.equal(OLEVEL_RECALL_BASELINE_DRILLS.length, 12);
    const baselineGenomes = new Set(
      OLEVEL_RECALL_BASELINE_DRILLS.map((d) => d.errorGenomeId)
    );
    assert.equal(baselineGenomes.size, 12);
  });

  it('Test 2 — Spaced Error-Genome Scheduler (1d -> 3d -> 7d -> 14d -> Mastered, 1d Miss Reset, Normalizer, FNV-1a Shuffle & -12% Fatigue Telemetry)', () => {
    assert.deepEqual([...OLEVEL_SPACED_INTERVALS_DAYS], [1, 3, 7, 14]);
    assert.equal(OLEVEL_CANONICAL_ERROR_GENOME_IDS.length, 12);

    const fixedNow = Date.UTC(2026, 5, 1, 12, 0, 0);
    const s0 = computeNextOlevelRecallState({
      currentIntervalIndex: 0,
      wasCorrect: true,
      nowMs: fixedNow,
    });
    assert.equal(s0.nextIntervalIndex, 1);
    assert.equal(s0.nextIntervalDays, 3);
    assert.equal(s0.mastered, false);

    const s1 = computeNextOlevelRecallState({
      currentIntervalIndex: 1,
      wasCorrect: true,
      nowMs: fixedNow,
    });
    assert.equal(s1.nextIntervalIndex, 2);
    assert.equal(s1.nextIntervalDays, 7);

    const s2 = computeNextOlevelRecallState({
      currentIntervalIndex: 2,
      wasCorrect: true,
      nowMs: fixedNow,
    });
    assert.equal(s2.nextIntervalIndex, 3);
    assert.equal(s2.nextIntervalDays, 14);
    assert.equal(s2.mastered, false);

    const s3 = computeNextOlevelRecallState({
      currentIntervalIndex: 3,
      wasCorrect: true,
      nowMs: fixedNow,
    });
    assert.equal(s3.nextIntervalIndex, 3);
    assert.equal(s3.nextIntervalDays, 14);
    assert.equal(s3.mastered, true);

    const miss = computeNextOlevelRecallState({
      currentIntervalIndex: 3,
      wasCorrect: false,
      nowMs: fixedNow,
    });
    assert.equal(miss.nextIntervalIndex, 0);
    assert.equal(miss.nextIntervalDays, 1);
    assert.equal(miss.mastered, false);

    // Normalizer handles canonical IDs, snake_case, and keyword fragments
    assert.equal(normalizeOlevelErrorGenomeId('eg_ob_08'), 'EG-OB-08');
    assert.equal(normalizeOlevelErrorGenomeId('summary overflow'), 'EG-OB-02');
    assert.equal(normalizeOlevelErrorGenomeId('comma splice'), 'EG-OB-07');
    assert.equal(normalizeOlevelErrorGenomeId('respected sir calque'), 'EG-OB-08');
    assert.equal(normalizeOlevelErrorGenomeId('monotone oral'), 'EG-OB-12');

    // Deterministic FNV-1a shuffle preserves all 4 options identically across runs
    const opts = ['Alpha', 'Beta', 'Gamma', 'Delta'] as const;
    const p1 = permuteOlevelRecallOptions(opts, 'seed-ob-1');
    const p2 = permuteOlevelRecallOptions(opts, 'seed-ob-1');
    assert.deepEqual(p1, p2);
    assert.deepEqual([...p1].sort(), [...opts].sort());

    // Cognitive Stamina Telemetry flags >= 12% late-paper drop
    const fatigued = computeOlevelStaminaTelemetry([88, 84], [70, 68]);
    assert.equal(fatigued.fatigueDetected, true);
    assert.ok(fatigued.deltaPct <= -12);

    const steady = computeOlevelStaminaTelemetry([80, 82], [78, 84]);
    assert.equal(steady.fatigueDetected, false);
  });

  it('Test 3 — Retrieval-Induced 15s Spoken Recall Repair for vertical="olevel" & Mandatory 14d Mastery Gate Enforcement', () => {
    const target =
      'Dear Coordinator, we discussed practical ways to cope with overlapping deadlines before sitting the mocks.';

    // Clean spoken A* repair passes
    const passRes = evaluateSpokenRecallRepair({
      vertical: 'olevel',
      targetModelAnswer: target,
      spokenTranscript:
        'Dear Coordinator, we discussed practical ways to cope with overlapping deadlines before sitting our mocks.',
    });
    assert.equal(passRes.passed, true);
    assert.equal(passRes.relapseAlerts.length, 0);

    // Colonial petition / Pakistani calque / vivid-picture cliché relapses blocked
    const colonialRelapse = evaluateSpokenRecallRepair({
      vertical: 'olevel',
      targetModelAnswer: target,
      spokenTranscript:
        'Respected Sir, I beg to state we discussed about coping up with deadlines before giving an exam.',
    });
    assert.equal(colonialRelapse.passed, false);
    assert.ok(colonialRelapse.relapseAlerts.length >= 2);

    const clicheRelapse = evaluateSpokenRecallRepair({
      vertical: 'olevel',
      targetModelAnswer:
        'Clawed portrays the wind as a sharp-nailed predator creating claustrophobic dread.',
      spokenTranscript:
        'Clawed creates a vivid picture in the reader’s mind like a bolt from the blue.',
    });
    assert.equal(clicheRelapse.passed, false);
    assert.ok(clicheRelapse.relapseAlerts.length >= 1);

    // Static verification in Recall Vault client & server actions
    const vaultSrc = readRepoFile(
      'src/components/features/olevel/OlevelRecallVaultClient.tsx'
    );
    assert.match(vaultSrc, /<SpokenRecallRepairWidget/);
    assert.match(vaultSrc, /vertical="olevel"/);
    assert.match(vaultSrc, /Practice 15s Spoken Repair/);
    assert.match(vaultSrc, /intervalIndex === 3/);

    const actionsSrc = readRepoFile('src/lib/olevel/actions.ts');
    assert.match(actionsSrc, /reviewOlevelRecallItemAction/);
    assert.match(actionsSrc, /evaluateSpokenRecallRepair/);
    assert.match(actionsSrc, /currentIntervalIndex === 3/);
    assert.match(actionsSrc, /submitOlevelArenaMockAction/);
  });

  it('Test 4 — Zero-Overlap Form A vs. Form B Exam Simulation Rigor Across ob8-m2..ob8-m6 & End-to-End Deterministic Scoring', () => {
    const examSlotIds = ['ob8-m2', 'ob8-m3', 'ob8-m4', 'ob8-m5', 'ob8-m6'];
    assert.equal(Object.keys(OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID).length, 5);

    for (const slotId of examSlotIds) {
      const formA = getOlevelSimulationPack(slotId, 'form_a');
      const formB = getOlevelSimulationPack(slotId, 'form_b');
      assert.ok(formA, `${slotId} must have form_a`);
      assert.ok(formB, `${slotId} must have form_b`);
      assert.notEqual(
        formA!.paperTitle,
        formB!.paperTitle,
        `${slotId} form_a and form_b must have distinct paper titles`
      );
    }

    // Spot-check zero overlap & full deterministic pass across Form A & Form B
    const m2a = getOlevelSimulationPack('ob8-m2', 'form_a')!;
    const m2b = getOlevelSimulationPack('ob8-m2', 'form_b')!;
    assert.notEqual(
      m2a.paper1SummarySpec!.passageTitle,
      m2b.paper1SummarySpec!.passageTitle
    );
    assert.equal(
      evaluateOlevelPaper1Submission(m2b.paper1SummarySpec!, {
        mode: 'summary_and_precis_compression',
        summaryText: m2b.paper1SummarySpec!.summaryPrecisSpec!.modelSummaryText,
      }).passed,
      true
    );

    const m3a = getOlevelSimulationPack('ob8-m3', 'form_a')!;
    const m3b = getOlevelSimulationPack('ob8-m3', 'form_b')!;
    assert.notEqual(
      m3a.paper2DirectedSpec!.directedSpec!.genre,
      m3b.paper2DirectedSpec!.directedSpec!.genre
    );
    assert.equal(
      evaluateOlevelPaper2Submission(m3b.paper2DirectedSpec!, {
        activeTab: 'timed_studio',
        draftText: m3b.paper2DirectedSpec!.directedSpec!.modelBand5Script,
      }).passed,
      true
    );

    const m4b = getOlevelSimulationPack('ob8-m4', 'form_b')!;
    const m4ListenAns = Object.fromEntries(
      m4b.eslListeningSpec!.listeningSpec!.questions.map((q) => [
        q.id,
        q.correctAnswer,
      ])
    );
    assert.equal(
      evaluateOlevelBoardOralSubmission(m4b.eslListeningSpec!, {
        mode: 'igcse_0510_listening',
        listeningAnswers: m4ListenAns,
      }).passed,
      true
    );

    const m5a = getOlevelSimulationPack('ob8-m5', 'form_a')!;
    const m5b = getOlevelSimulationPack('ob8-m5', 'form_b')!;
    assert.notEqual(
      m5a.fbiseTranslationSpec!.translationSpec!.urduPassageFull,
      m5b.fbiseTranslationSpec!.translationSpec!.urduPassageFull
    );
    assert.ok(
      (m5a.fbiseTranslationSpec!.translationSpec!.urduPassageFull.match(
        /[\u0600-\u06FF]/g
      ) ?? []).length >= 60
    );
    assert.equal(
      evaluateOlevelBoardOralSubmission(m5b.fbiseTranslationSpec!, {
        mode: 'urdu_to_english_translation',
        englishTranslationText:
          m5b.fbiseTranslationSpec!.translationSpec!.modelEnglishTranslation,
      }).passed,
      true
    );

    const m6b = getOlevelSimulationPack('ob8-m6', 'form_b')!;
    const m6Model = m6b.oralVivaSpec!.oralSpec!.modelGrade1HighResponse;
    assert.equal(
      evaluateOlevelBoardOralSubmission(m6b.oralVivaSpec!, {
        mode: 'oral_endorsement_and_coop_viva',
        oralTranscriptTurns: [
          { text: m6Model, durationSec: 42 },
          { text: m6Model, durationSec: 40 },
        ],
      }).passed,
      true
    );
  });

  it('Test 5 — Unified Daylight "Units" Sub-Page Architecture, RTL <bdi> Isolation, Landmarks, Zero <h3> Skips & Zero service_role', () => {
    const vaultSrc = readRepoFile(
      'src/components/features/olevel/OlevelRecallVaultClient.tsx'
    );
    const simSrc = readRepoFile(
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx'
    );
    const hubSrc = readRepoFile(
      'src/components/features/olevel/OlevelHubClient.tsx'
    );

    for (const src of [vaultSrc, simSrc]) {
      assert.match(src, /<SpeakUpCoachAvatar/);
      assert.match(src, /lesson-node-link/);
      assert.match(src, /data-tour="olevel-sim-header"/);
      assert.match(src, /data-tour="olevel-sim-nav"/);
      assert.match(src, /data-tour="olevel-sim-workspace"/);
      assert.doesNotMatch(src, /<h3\b/i);
    }

    assert.match(vaultSrc, /viewBox="0 0 52 52"/);
    assert.match(simSrc, /olevel-sim-clock-box is-daylight/);
    assert.match(simSrc, /data-tour="olevel-sim-scorecard"/);
    assert.match(simSrc, /<bdi[\s\S]*lang="ur"[\s\S]*dir="rtl"/);
    assert.match(simSrc, /<NetworkedCoopRoomBar/);
    assert.match(hubSrc, /\/olevel\/simulations\/\$\{slot\.id\}/);
    assert.doesNotMatch(hubSrc, /<h3\b/i);

    const olevelLibFiles = [
      'src/lib/olevel/recall-scheduler.ts',
      'src/lib/olevel/corpus-dossiers-arena.ts',
      'src/lib/olevel/blueprint.ts',
      'src/lib/olevel/queries.ts',
      'src/lib/olevel/actions.ts',
    ];
    for (const rel of olevelLibFiles) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /service_role/i,
        `${rel} must remain strictly RLS-only`
      );
    }
  });

  it('Test 6 — Post-Wave-OB-6 Entry-Surface Isolation & Stylesheet Guardrails (globals.css < 14,450 Lines, Balanced Braces, >= 12px Floor & Zero Cobalt/Purple)', () => {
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

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(
      globalsCss.split('\n').length < 14450,
      'globals.css must stay below 14,450 lines'
    );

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
    assert.doesNotMatch(olevelCss, /font-size:\s*(?:[0-9]|1[01])px\b/);
    assert.doesNotMatch(olevelCss, /font-size:\s*0\.(?:[0-6]\d?|7[0-4])rem\b/);

    const wave5UiFiles = [
      'src/app/(student)/olevel/olevel.css',
      'src/components/features/olevel/OlevelHubClient.tsx',
      'src/components/features/olevel/OlevelRecallVaultClient.tsx',
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx',
    ];
    for (const rel of wave5UiFiles) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i,
        `Forbidden Cobalt/purple hex token in ${rel}`
      );
    }
  });
});
