import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  computeIeltsWritingPaperBand,
  roundIeltsOverallBand,
} from '../src/lib/ielts/band-math.ts';
import { getIeltsSimulationBundleBySlotId } from '../src/lib/ielts/queries.ts';
import {
  computeNextRecallSchedule,
  partitionIeltsRecallQueue,
  SPACED_RECALL_INTERVALS_DAYS,
} from '../src/lib/ielts/recall-scheduler.ts';
import {
  getOnboardingTourForRoute,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

describe('IELTS Phase 6 — Module M8 Spaced Recall Vault, Full Mocks, One-Skill Retakes & 21st Spotlight Tour', () => {
  it('1. enforces [1, 3, 7, 14]-day promotion ladder, miss reset, and queue partitioning in recall-scheduler.ts', () => {
    assert.deepEqual([...SPACED_RECALL_INTERVALS_DAYS], [1, 3, 7, 14]);
    const baseMs = Date.UTC(2026, 5, 1, 10, 0, 0);

    // Day 1 (idx 0) correct -> Day 3 (idx 1)
    const step1 = computeNextRecallSchedule({
      currentIntervalIndex: 0,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step1.nextIntervalIndex, 1);
    assert.equal(step1.nextIntervalDays, 3);
    assert.equal(step1.mastered, false);
    assert.match(step1.transitionLabel, /Promoted to Day 3/);

    // Day 3 (idx 1) correct -> Day 7 (idx 2)
    const step2 = computeNextRecallSchedule({
      currentIntervalIndex: 1,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step2.nextIntervalIndex, 2);
    assert.equal(step2.nextIntervalDays, 7);
    assert.equal(step2.mastered, false);
    assert.match(step2.transitionLabel, /Promoted to Day 7/);

    // Day 7 (idx 2) correct -> Day 14 (idx 3)
    const step3 = computeNextRecallSchedule({
      currentIntervalIndex: 2,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step3.nextIntervalIndex, 3);
    assert.equal(step3.nextIntervalDays, 14);
    assert.equal(step3.mastered, false);
    assert.match(step3.transitionLabel, /Promoted to Day 14/);

    // Day 14 (idx 3) correct -> Permanently Mastered
    const step4 = computeNextRecallSchedule({
      currentIntervalIndex: 3,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step4.nextIntervalIndex, 3);
    assert.equal(step4.nextIntervalDays, 14);
    assert.equal(step4.mastered, true);
    assert.match(step4.transitionLabel, /Permanently Mastered/);

    // Any rung missed -> Reset to Day 1 Active Repair (idx 0)
    for (const rung of [0, 1, 2, 3]) {
      const missed = computeNextRecallSchedule({
        currentIntervalIndex: rung,
        wasCorrect: false,
        nowMs: baseMs,
      });
      assert.equal(missed.nextIntervalIndex, 0);
      assert.equal(missed.nextIntervalDays, 1);
      assert.equal(missed.mastered, false);
      assert.match(missed.transitionLabel, /Reset to Day 1/);
    }

    // Queue partitioning: dueNow sorted earliest first, upcoming sorted, mastered separated, error tags counted
    const partitioned = partitionIeltsRecallQueue(
      [
        {
          id: 'due-later',
          nextDueAt: new Date(baseMs - 1_000).toISOString(),
          mastered: false,
          errorGenomeTag: 'tfng_not_given_slip',
        },
        {
          id: 'due-earliest',
          nextDueAt: new Date(baseMs - 86_400_000).toISOString(),
          mastered: false,
          errorGenomeTag: 'tfng_not_given_slip',
        },
        {
          id: 'upcoming-item',
          nextDueAt: new Date(baseMs + 3 * 86_400_000).toISOString(),
          mastered: false,
          errorGenomeTag: 'word_limit_violation',
        },
        {
          id: 'mastered-item',
          nextDueAt: new Date(baseMs - 10_000).toISOString(),
          mastered: true,
          errorGenomeTag: 'ignored_when_mastered',
        },
      ],
      baseMs
    );

    assert.deepEqual(
      partitioned.dueNow.map((x) => x.id),
      ['due-earliest', 'due-later']
    );
    assert.deepEqual(
      partitioned.upcoming.map((x) => x.id),
      ['upcoming-item']
    );
    assert.deepEqual(
      partitioned.mastered.map((x) => x.id),
      ['mastered-item']
    );
    assert.deepEqual(partitioned.activeByErrorTag, {
      tfng_not_given_slip: 2,
      word_limit_violation: 1,
    });
  });

  it('2. assembles all 7/7 M8 blueprint slots (ielts-m8-s1..s7) with authentic cross-paper stimuli and single-paper retake isolation', async () => {
    const s1 = await getIeltsSimulationBundleBySlotId('ielts-m8-s1');
    assert.ok(s1, 'Expected ielts-m8-s1 Spaced Recall Vault bundle');
    assert.equal(s1.slot.mode, 'spaced_recall_vault');
    assert.equal(
      s1.diagnosticSeedItems?.length,
      12,
      's1 must assemble 12 cross-module diagnostic seed items'
    );
    const seedModules = new Set(
      (s1.diagnosticSeedItems ?? []).map((item) => item.moduleCode)
    );
    assert.equal(
      seedModules.size,
      6,
      's1 diagnostic deck must sample all 6 skill modules (M1–M6)'
    );

    // s2 Full Academic Mock
    const s2 = await getIeltsSimulationBundleBySlotId('ielts-m8-s2');
    assert.ok(s2, 'Expected ielts-m8-s2 Full Academic Mock bundle');
    assert.equal(s2.slot.mode, 'full_mock_academic');
    assert.equal(s2.listeningSections?.length, 4);
    assert.ok(
      s2.listeningSections?.some((sec) => Boolean(sec.mastery.mapPlanSpec)),
      's2 Listening must include a North-Up Map section'
    );
    assert.equal(s2.readingPassages?.length, 3);
    assert.equal(s2.writingTask1?.academicMastery.genre, 'mixed_charts');
    assert.ok(s2.writingTask2, 's2 must include Writing Task 2');
    assert.equal(
      s2.speakingSection?.mastery.partFocus,
      'full_3_part_simulation'
    );

    // s3 Full General Training Mock
    const s3 = await getIeltsSimulationBundleBySlotId('ielts-m8-s3');
    assert.ok(s3, 'Expected ielts-m8-s3 Full General Training Mock bundle');
    assert.equal(s3.slot.mode, 'full_mock_general_training');
    assert.equal(s3.listeningSections?.length, 4);
    assert.equal(s3.readingPassages?.length, 3);
    assert.ok(
      s3.readingPassages?.some((p) =>
        p.mastery.paragraphs.some((para) => Boolean(para.subTextTitle))
      ),
      's3 GT Reading must include multi-text notices with subTextTitle headers'
    );
    assert.equal(s3.writingTask1?.gtMastery.genre, 'gt_formal_letter');
    assert.ok(s3.writingTask2);
    assert.equal(
      s3.speakingSection?.mastery.partFocus,
      'full_3_part_simulation'
    );

    // s4..s7 Single-Paper One-Skill Retake Isolation
    const s4 = await getIeltsSimulationBundleBySlotId('ielts-m8-s4');
    assert.ok(s4);
    assert.equal(s4.listeningSections?.length, 4);
    assert.equal(s4.readingPassages, undefined);
    assert.equal(s4.writingTask1, undefined);
    assert.equal(s4.speakingSection, undefined);

    const s5 = await getIeltsSimulationBundleBySlotId('ielts-m8-s5');
    assert.ok(s5);
    assert.equal(s5.readingPassages?.length, 3);
    assert.equal(s5.gtReadingPassages?.length, 3);
    assert.equal(s5.listeningSections, undefined);
    assert.equal(s5.writingTask1, undefined);

    const s6 = await getIeltsSimulationBundleBySlotId('ielts-m8-s6');
    assert.ok(s6);
    assert.equal(s6.writingTask1?.academicMastery.visualDataset?.visualKind, 'pie');
    assert.equal(s6.writingTask1?.gtMastery.genre, 'gt_semi_formal_letter');
    assert.ok(s6.writingTask2);
    assert.equal(s6.listeningSections, undefined);
    assert.equal(s6.readingPassages, undefined);

    const s7 = await getIeltsSimulationBundleBySlotId('ielts-m8-s7');
    assert.ok(s7);
    assert.equal(
      s7.speakingSection?.mastery.partFocus,
      'full_3_part_simulation'
    );
    assert.equal(s7.listeningSections, undefined);
    assert.equal(s7.readingPassages, undefined);
    assert.equal(s7.writingTask1, undefined);

    // Invalid slot returns null
    const unknown = await getIeltsSimulationBundleBySlotId('ielts-m8-s99');
    assert.equal(unknown, null);
  });

  it('3. verifies official 9-band Test Report Form math (Task 2 2:1 weighting and .25/.75 rounding)', () => {
    // Writing 1:2 weighting: Task 1 = 6.0, Task 2 = 7.5 -> (6 + 15) / 3 = 7.0
    const writing1 = computeIeltsWritingPaperBand(6.0, 7.5);
    assert.equal(writing1.writingBand, 7.0);

    // Task 1 = 7.5, Task 2 = 6.0 -> (7.5 + 12) / 3 = 6.5 (proves 2:1 asymmetry!)
    const writing2 = computeIeltsWritingPaperBand(7.5, 6.0);
    assert.equal(writing2.writingBand, 6.5);

    // .25 rounds UP to .5 -> (6.5 + 6.5 + 6.0 + 6.0) / 4 = 6.25 -> 6.5
    const round25 = roundIeltsOverallBand([6.5, 6.5, 6.0, 6.0]);
    assert.equal(round25.rawMean, 6.25);
    assert.equal(round25.overallBand, 6.5);

    // .75 rounds UP to next whole band -> (7.0 + 7.0 + 7.0 + 6.0) / 4 = 6.75 -> 7.0
    const round75 = roundIeltsOverallBand([7.0, 7.0, 7.0, 6.0]);
    assert.equal(round75.rawMean, 6.75);
    assert.equal(round75.overallBand, 7.0);
  });

  it('4. enforces client-bundle isolation, Lab Sign-Out hygiene, 21st Spotlight Tour DOM parity, and full IELTS validation', () => {
    const clientFiles = [
      'src/lib/ielts/recall-scheduler.ts',
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
    ];

    const forbiddenClientImports =
      /(?:from\s+['"]|import\s*\(\s*['"])[^'"]*(?:generated-ielts|lib\/ielts\/queries|writing-groq-grader|speaking-groq-grader|curriculum\/)/;

    for (const relPath of clientFiles) {
      const src = readRepoFile(relPath);
      assert.equal(
        forbiddenClientImports.test(src),
        false,
        `${relPath} must not import server/corpus modules`
      );
      assert.deepEqual(
        findIeltsForbiddenTerms(src),
        [],
        `Forbidden terms found in ${relPath}`
      );
    }

    const vaultSrc = readRepoFile(
      'src/components/features/ielts/IeltsRecallVaultClient.tsx'
    );
    const mockSrc = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );

    assert.match(vaultSrc, /subscribeLabSignOut/);
    assert.match(vaultSrc, /stopSpeechPlayback\(\)/);
    assert.match(mockSrc, /subscribeLabSignOut/);
    assert.match(mockSrc, /stopSpeechPlayback\(\)/);

    const simTour = getOnboardingTourForRoute('ielts-simulation');
    assert.equal(
      resolveOnboardingRouteKey('/ielts/simulations/ielts-m8-s1'),
      'ielts-simulation'
    );
    assert.equal(
      resolveOnboardingRouteKey('/ielts/simulations/ielts-m8-s4'),
      'ielts-simulation'
    );
    assert.equal(simTour.steps.length, 4);

    for (const tourTarget of [
      'data-tour="ielts-sim-header"',
      'data-tour="ielts-sim-papers"',
      'data-tour="ielts-sim-workspace"',
      'data-tour="ielts-sim-scorecard"',
    ]) {
      assert.ok(
        vaultSrc.includes(tourTarget),
        `IeltsRecallVaultClient.tsx must expose ${tourTarget}`
      );
      assert.ok(
        mockSrc.includes(tourTarget),
        `IeltsMockSimulatorClient.tsx must expose ${tourTarget}`
      );
    }

    const report = validateIeltsFullPipeline();
    assert.equal(
      report.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.generatedInSync, true);
  });
});
