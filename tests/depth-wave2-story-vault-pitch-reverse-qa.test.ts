import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CAREER_AUTHORED_LESSONS_BY_ID } from '../src/lib/career/blueprint.ts';
import {
  analyzeResumeBulletsToStar,
  detectCrossRoundDuplicateStory,
  evaluateCareerSpokenPitch,
  evaluatePersonalStoryVaultAlignment,
  evaluateReverseInterviewQuestions,
} from '../src/lib/career/story-vault-pitch-evaluator.ts';
import type { CareerStoryVaultCard } from '../src/types/career.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave DEPTH-2 — CV Bullet-to-STAR Gap Analyzer, Live C1 Spoken Pitch, Final-5m Reverse Q&A & 6-Story Vault Wiring', () => {
  it('Test 1 — CV Bullet-to-STAR Gap Analyzer (Gap H2)', () => {
    const dutyText = [
      '- Responsible for backend APIs',
      '- Helped with customer onboarding',
    ].join('\n');
    const dutyAudit = analyzeResumeBulletsToStar(dutyText, 'early_career');

    assert.equal(dutyAudit.bullets.length, 2);
    assert.equal(dutyAudit.bullets[0]!.hasDutyListingTrap, true);
    assert.equal(dutyAudit.bullets[1]!.hasDutyListingTrap, true);
    assert.equal(dutyAudit.dutyListingCount, 2);
    assert.equal(dutyAudit.unanchoredMetricCount, 2);
    assert.match(
      dutyAudit.suggestedStoryVaultDraft.quantifiedMetricResult,
      /\[VERIFY\s+METRIC/i,
      'Missing CV metrics must emit honest [VERIFY METRIC] placeholder with zero fabricated digits'
    );
    assert.doesNotMatch(
      dutyAudit.suggestedStoryVaultDraft.quantifiedMetricResult,
      /\b\d+%/,
      'Suggested draft must never fabricate fake percentage claims'
    );

    const strongBullet =
      'Redesigned checkout worker pool, cutting p99 latency from 840ms to 190ms across 1.2M daily requests';
    const strongAudit = analyzeResumeBulletsToStar(strongBullet, 'early_career');
    assert.equal(strongAudit.bullets.length, 1);
    assert.equal(strongAudit.bullets[0]!.hasDutyListingTrap, false);
    assert.equal(strongAudit.bullets[0]!.hasStrongActionVerb, true);
    assert.equal(strongAudit.bullets[0]!.hasAnchoredMetric, true);
    assert.equal(strongAudit.bullets[0]!.hasMechanismOrTradeoff, true);
    assert.ok(
      strongAudit.readinessScorePct >= 85,
      `Expected quantified active bullet >= 85%, got ${strongAudit.readinessScorePct}%`
    );
  });

  it('Test 2 — Live 75s Spoken C1 Pitch Production & Blueprint Upgrade (Gap T2)', () => {
    for (const id of ['c1-l1', 'c1-l2', 'c1-l3', 'c1-l4'] as const) {
      const lesson = CAREER_AUTHORED_LESSONS_BY_ID[id]!;
      assert.equal(lesson.content.committeeStudio.kind, 'committee_simulator');
      assert.equal(
        lesson.content.committeeStudio.scenarios.length,
        4,
        `${id} must preserve all 4 existing scenarios`
      );
      const spec = lesson.content.committeeStudio.spokenPitchPrompt;
      assert.ok(spec, `${id} must define spokenPitchPrompt`);
      assert.equal(spec.targetDurationSec, 75);

      const pitchEval = evaluateCareerSpokenPitch({
        transcript: spec.modelSpokenPitch,
        durationSec: Math.round(
          (spec.modelSpokenPitch.split(/\s+/).length / 138) * 60
        ),
      });
      assert.equal(
        pitchEval.passed,
        true,
        `${id} modelSpokenPitch failed: ${pitchEval.coachingFlags.join(' | ')}`
      );
      assert.ok(
        pitchEval.overallBars >= 4.0,
        `${id} modelSpokenPitch expected >= 4.0 BARS, got ${pitchEval.overallBars}`
      );
      assert.equal(pitchEval.pillarChecklist.presentHook, true);
      assert.equal(pitchEval.pillarChecklist.pastProof, true);
      assert.equal(pitchEval.pillarChecklist.futureAlignment, true);
    }

    const bioRamble =
      'My name is Ali, I was born in 2001 in Lahore, I completed matric with good grades, then I passed FSc and studied computer science at university where we worked on some class projects together and now I want any job.';
    const rambleEval = evaluateCareerSpokenPitch({
      transcript: bioRamble,
      durationSec: 25,
    });
    assert.equal(rambleEval.passed, false);
    assert.equal(rambleEval.chronologicalBioBloatDetected, true);
    assert.ok(rambleEval.overallBars <= 3.0);
    assert.ok(
      rambleEval.coachingFlags.some((f) => /Present/i.test(f)),
      'Chronological bio ramble must emit explicit Present-Past-Future coaching'
    );
  });

  it('Test 3 — Final-5-Minute Reverse Interviewing Q&A Evaluator (Gap I3)', () => {
    const validationTrap = evaluateReverseInterviewQuestions(
      'Respected Sir, how did I perform today? Did I pass?'
    );
    assert.equal(validationTrap.passed, false);
    assert.ok(
      validationTrap.detectedTraps.includes('deferential_validation_trap')
    );

    const perksBasicTrap = evaluateReverseInterviewQuestions(
      'What does your company do and how many paid leaves do I get?'
    );
    assert.equal(perksBasicTrap.passed, false);
    assert.ok(
      perksBasicTrap.detectedTraps.includes(
        'premature_perks_or_basic_google_trap'
      )
    );

    const shortClosedTrap = evaluateReverseInterviewQuestions(
      'Is the team busy?'
    );
    assert.equal(shortClosedTrap.passed, false);
    assert.ok(
      shortClosedTrap.detectedTraps.includes('closed_yes_no_low_signal')
    );

    const strongReverseQa = evaluateReverseInterviewQuestions(
      'What separates someone who meets expectations from someone who excels in the first 90 days, and what is the biggest bottleneck or trade-off the team faces this quarter?'
    );
    assert.equal(strongReverseQa.passed, true);
    assert.ok(strongReverseQa.reverseQaBars >= 4.0);
    assert.ok(
      strongReverseQa.detectedArchetypes.includes(
        'first_90_days_success_metrics'
      )
    );
    assert.ok(
      strongReverseQa.detectedArchetypes.includes(
        'bottleneck_or_strategic_tradeoff'
      )
    );

    // Every C1 lesson modelReverseQuestion clears >= 4.0 BARS
    for (const id of ['c1-l1', 'c1-l2', 'c1-l3', 'c1-l4'] as const) {
      const lesson = CAREER_AUTHORED_LESSONS_BY_ID[id]!;
      assert.equal(lesson.content.committeeStudio.kind, 'committee_simulator');
      const revEval = evaluateReverseInterviewQuestions(
        lesson.content.committeeStudio.spokenPitchPrompt!.modelReverseQuestion
      );
      assert.equal(revEval.passed, true, `${id} modelReverseQuestion failed`);
      assert.ok(
        revEval.reverseQaBars >= 4.0,
        `${id} modelReverseQuestion expected >= 4.0, got ${revEval.reverseQaBars}`
      );
    }
  });

  it('Test 4 — Cross-Round Story Recycling Forensics & Personal Story Vault Alignment (Gap I1)', () => {
    const checkoutRound1 =
      'Last November I owned the checkout shard router outage on our payments service. I isolated a synchronous database lock, rejected a full queue rewrite, and shipped an async worker cutting p99 latency from 840ms to 190ms across 32000 daily orders.';
    const checkoutRound2Recycled =
      'During November peak checkout traffic I led the payments shard router recovery. I audited the synchronous database lock, rejected rebuilding the queue, and shipped an async worker that cut p99 latency from 840ms down to 190ms across 32000 daily orders.';

    const duplicateReport = detectCrossRoundDuplicateStory([
      { roundLabel: 'Round 1 (Cold-Camera)', transcript: checkoutRound1 },
      { roundLabel: 'Round 2 (Panel Probing)', transcript: checkoutRound2Recycled },
    ]);
    assert.equal(duplicateReport.duplicateStoryDetected, true);
    assert.equal(duplicateReport.penaltyBars, 0.3);
    assert.equal(duplicateReport.duplicatePairs.length, 1);
    assert.ok(
      duplicateReport.duplicatePairs[0]!.sharedMultiDigitMetrics.includes('840')
    );
    assert.match(
      duplicateReport.committeeWarning ?? '',
      /Cross-Round Story Recycling/i
    );

    const distinctRound2 =
      'Earlier this spring our clinical triage desk had a 26 percent scheduling conflict rate across four outpatient wards. I partnered with two nursing leads, piloted a double-check handover template instead of buying new software, and dropped missed appointments to 4 percent within six weeks.';
    const distinctReport = detectCrossRoundDuplicateStory([
      { roundLabel: 'Round 1 (Cold-Camera)', transcript: checkoutRound1 },
      { roundLabel: 'Round 2 (Panel Probing)', transcript: distinctRound2 },
    ]);
    assert.equal(distinctReport.duplicateStoryDetected, false);
    assert.equal(distinctReport.penaltyBars, 0);
    assert.equal(distinctReport.committeeWarning, null);

    // Personal Story Vault alignment check
    const savedCard: CareerStoryVaultCard = {
      archetypeSlot: 'ownership_delivery',
      storyTitle: 'Checkout Shard Router Recovery',
      situationStakes:
        'Peak November payments outage risking 14 percent failed orders.',
      personalIActions:
        'I isolated the synchronous database lock, rejected a full queue rewrite, and shipped an async worker with canary cutover.',
      quantifiedMetricResult:
        'Cut p99 latency from 840ms to 190ms across 32000 daily orders.',
      transferableReflection:
        'Standardized load-testing runbooks and pre-release checklists for every payment integration.',
      updatedAt: '2026-12-24T00:00:00.000Z',
    };

    const alignedDelivery = evaluatePersonalStoryVaultAlignment(
      `${checkoutRound1} Looking back I standardized pre-release runbooks and load-testing checklists for future payment integrations.`,
      savedCard
    );
    assert.ok(
      alignedDelivery.fidelityPct >= 80,
      `Expected >= 80% fidelity, got ${alignedDelivery.fidelityPct}%`
    );
    assert.equal(alignedDelivery.preservedPersonalActions, true);
    assert.equal(alignedDelivery.preservedMetricAnchor, true);
    assert.equal(alignedDelivery.preservedReflection, true);
    assert.equal(alignedDelivery.driftedIntoCollectiveWe, false);

    const driftedDelivery = evaluatePersonalStoryVaultAlignment(
      'Earlier this year we had a slow checkout system, we checked logs together, we discussed solutions, and our team eventually fixed things nicely.',
      savedCard
    );
    assert.equal(driftedDelivery.driftedIntoCollectiveWe, true);
    assert.ok(driftedDelivery.fidelityPct < 50);
  });

  it('Test 5 — UI Hygiene, CSS Brace Balance, >= 12px Floor & RLS-Only Integrity', () => {
    // Balanced braces across all 4 stylesheets
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const css = readRepoFile(cssPath);
      const open = (css.match(/\{/g) ?? []).length;
      const close = (css.match(/\}/g) ?? []).length;
      assert.equal(open, close, `Brace mismatch in ${cssPath}`);
    }

    // >= 12px floor & zero Cobalt/purple in career.css
    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    const cleanCss = careerCss.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of cleanCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/gi)) {
      const px =
        m[2]!.toLowerCase() === 'rem'
          ? Number.parseFloat(m[1]!) * 16
          : Number.parseFloat(m[1]!);
      assert.ok(px >= 12, `Sub-12px font in career.css: ${m[0]}`);
    }

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#4F46E5|#6366F1|#7C3AED|#8B5CF6|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    assert.doesNotMatch(careerCss, forbiddenColorRe);

    // Zero Cobalt/purple, zero <h3>, zero capitalized "Prompt" jargon, zero client groq-grader imports
    const tsxFiles = [
      'src/components/features/career/CareerHubClient.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
      'src/components/features/career/CareerBehavioralRedlineStudio.tsx',
      'src/components/features/career/CareerLivePanelProbingStudio.tsx',
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx',
    ];
    for (const rel of tsxFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(src, forbiddenColorRe, `Forbidden color in ${rel}`);
      assert.doesNotMatch(src, /<h3[\s>]/i, `Forbidden <h3> in ${rel}`);
      assert.doesNotMatch(
        src,
        new RegExp(`\\b${'Pro' + 'mpt'}\\b`),
        `Forbidden AI jargon in ${rel}`
      );
      assert.doesNotMatch(
        src,
        /career-groq-grader|panel-groq-grader|workplace-groq-grader/,
        `Client component ${rel} must not import server-only Groq graders`
      );
    }

    // RLS-only integrity across server files
    for (const libFile of [
      'src/lib/career/story-vault-pitch-evaluator.ts',
      'src/lib/career/queries.ts',
      'src/lib/career/actions.ts',
    ]) {
      assert.doesNotMatch(
        readRepoFile(libFile),
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${libFile} must remain strictly RLS-only`
      );
    }

    // Story Vault + Analyzer + Reverse Q&A wiring checks across page & UI components
    assert.match(
      readRepoFile('src/app/(student)/career/lessons/[lessonId]/page.tsx'),
      /getStudentCareerStoryVault\(/
    );
    assert.match(
      readRepoFile('src/components/features/career/CareerHubClient.tsx'),
      /analyzeResumeBulletsToStar/
    );
    assert.match(
      readRepoFile(
        'src/components/features/career/CareerLessonWorkspaceClient.tsx'
      ),
      /evaluateCareerSpokenPitch/
    );
    assert.match(
      readRepoFile(
        'src/components/features/career/CareerBehavioralRedlineStudio.tsx'
      ),
      /evaluatePersonalStoryVaultAlignment/
    );
    assert.match(
      readRepoFile(
        'src/components/features/career/CareerLivePanelProbingStudio.tsx'
      ),
      /evaluatePersonalStoryVaultAlignment/
    );
    assert.match(
      readRepoFile(
        'src/components/features/career/CareerHiringLoopSimulatorClient.tsx'
      ),
      /crossRoundDuplicateReport/
    );
  });
});
