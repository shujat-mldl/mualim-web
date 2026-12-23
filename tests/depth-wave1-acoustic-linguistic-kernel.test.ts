import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { evaluateCareerBehavioralSubmission } from '../src/lib/career/behavioral-evaluator.ts';
import { CAREER_AUTHORED_LESSONS_BY_ID } from '../src/lib/career/blueprint.ts';
import {
  advanceCareerInterviewerState,
  buildDeterministicInterviewerFollowUp,
  createInitialCareerProbingState,
} from '../src/lib/career/interviewer-probing-engine.ts';
import {
  analyzeCareerTranscriptSignals,
  computeSignalConceptCoverage,
  evaluateCareerHireReadiness,
  resolveExperienceTierCalibration,
} from '../src/lib/career/rubric-math.ts';
import { evaluateCareerWorkplaceAuthority } from '../src/lib/career/tradeoff-workplace-evaluator.ts';
import { transcribeResponseSchema } from '../src/lib/groq/schemas.ts';
import {
  computeWhisperAcousticTelemetry,
  type WhisperSegment,
} from '../src/lib/speaking/helpers.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave DEPTH-1 — Acoustic Prosody, Clause-Aware Agency, Politeness Continuum, Metric Forensics & Seniority Calibration', () => {
  it('Test 1 — Whisper Acoustic Prosody & Teleprompter Kernel (Gap L1)', () => {
    // (a) Poised 138-WPM executive speech with natural clause-final pauses
    const poisedSegments: WhisperSegment[] = [
      {
        start: 0.0,
        end: 5.2,
        text: 'Last October I owned the checkout latency incident on our payments service.',
      },
      {
        start: 5.8,
        end: 11.4,
        text: 'First I isolated an unindexed query and rejected a risky full rewrite.',
      },
      {
        start: 12.0,
        end: 17.5,
        text: 'As a result, p99 latency dropped from 840ms to 190ms across daily traffic.',
      },
    ];
    const poisedTranscript = poisedSegments.map((s) => s.text).join(' ');
    const poisedTelemetry = computeWhisperAcousticTelemetry({
      segments: poisedSegments,
      transcript: poisedTranscript,
      verifiedDurationSec: 16,
      clientDurationSec: 18,
    });
    assert.equal(poisedTelemetry.burstFreezeDetected, false);
    assert.equal(poisedTelemetry.teleprompterScriptRisk, false);
    assert.equal(poisedTelemetry.hesitationFreezeCount, 0);
    assert.equal(poisedTelemetry.maxMidClausePauseSec, 0);

    // (b) Anxious L2 burst-and-freeze delivery (215+ WPM burst followed by 2.8s mid-clause freeze)
    const burstFreezeSegments: WhisperSegment[] = [
      {
        start: 0.0,
        end: 4.1,
        text: 'So last quarter when the payment webhook started timing out across checkout nodes I quickly started checking',
      },
      {
        start: 6.9,
        end: 11.1,
        text: 'the retry logs and isolated the lock blocking our worker pool.',
      },
    ];
    const burstFreezeTranscript = burstFreezeSegments.map((s) => s.text).join(' ');
    const burstTelemetry = computeWhisperAcousticTelemetry({
      segments: burstFreezeSegments,
      transcript: burstFreezeTranscript,
      verifiedDurationSec: 8,
      clientDurationSec: 11.5,
    });
    assert.equal(burstTelemetry.burstFreezeDetected, true);
    assert.ok(burstTelemetry.hesitationFreezeCount >= 1);
    assert.ok(burstTelemetry.maxMidClausePauseSec >= 2.7);

    // (c) Flat, zero-pause, low-variance verbatim script reading (>= 65 words, <0.28s gaps, >=0.89 phonation, <=14 stdDev)
    const teleprompterSegments: WhisperSegment[] = [
      {
        start: 0.0,
        end: 8.5,
        text: 'During peak seasonal traffic last November I led the checkout stability recovery project across three core microservices handling customer orders.',
      },
      {
        start: 8.65,
        end: 17.15,
        text: 'First I audited distributed trace spans and isolated a synchronous table lock blocking payment worker threads during peak afternoon spikes.',
      },
      {
        start: 17.3,
        end: 25.8,
        text: 'Second I evaluated rebuilding the queue cluster against deploying an idempotent retry worker with exponential backoff and dead letter alerts.',
      },
      {
        start: 25.95,
        end: 34.45,
        text: 'As a result failed checkouts dropped from fourteen percent down to zero point four percent across thirty two thousand launch orders.',
      },
    ];
    const teleprompterTranscript = teleprompterSegments
      .map((s) => s.text)
      .join(' ');
    const teleprompterTelemetry = computeWhisperAcousticTelemetry({
      segments: teleprompterSegments,
      transcript: teleprompterTranscript,
      verifiedDurationSec: 34,
      clientDurationSec: 34.5,
    });
    assert.ok(teleprompterTelemetry.phonationTimeRatio >= 0.9);
    assert.ok(teleprompterTelemetry.maxInterSegmentPauseSec < 0.28);
    assert.ok(teleprompterTelemetry.segmentWpmStdDev <= 14);
    assert.equal(teleprompterTelemetry.teleprompterScriptRisk, true);

    // Backward-compatible transcribeResponseSchema: passes both without and with acousticTelemetry
    const legacyParse = transcribeResponseSchema.parse({
      transcript: 'Hello world.',
      verifiedDurationSec: 2,
    });
    assert.equal(legacyParse.acousticTelemetry, undefined);
    const enrichedParse = transcribeResponseSchema.parse({
      transcript: teleprompterTranscript,
      verifiedDurationSec: 34,
      acousticTelemetry: teleprompterTelemetry,
    });
    assert.equal(enrichedParse.acousticTelemetry?.teleprompterScriptRisk, true);

    // Acoustic telemetry feeds directly into signal analysis & -0.35 teleprompter readiness penalty
    const burstSignals = analyzeCareerTranscriptSignals(
      burstFreezeTranscript,
      11,
      burstTelemetry
    );
    assert.equal(burstSignals.acousticBurstFreezeDetected, true);
    assert.ok(
      burstSignals.triggeredErrorGenomeIds.includes(
        'eg_car_10_burst_freeze_rate_dysfluency'
      )
    );

    const scriptSignals = analyzeCareerTranscriptSignals(
      teleprompterTranscript,
      34,
      teleprompterTelemetry
    );
    assert.equal(scriptSignals.acousticTeleprompterRisk, true);
    assert.ok(
      scriptSignals.triggeredErrorGenomeIds.includes(
        'eg_car_05_rehearsed_script_probe_collapse'
      )
    );

    const baseDims = {
      ownership_agency: 4.2,
      structure_concision: 4.2,
      tradeoff_rigor: 4.2,
      impact_quantification: 4.2,
      executive_pragmatics: 4.2,
    };
    const cleanReadiness = evaluateCareerHireReadiness({
      employerBar: 'big_tech_bar_raiser',
      dimensions: baseDims,
    });
    const scriptedReadiness = evaluateCareerHireReadiness({
      employerBar: 'big_tech_bar_raiser',
      dimensions: baseDims,
      acousticTelemetry: teleprompterTelemetry,
    });
    assert.equal(
      Math.round((cleanReadiness.overallBars - scriptedReadiness.overallBars) * 100) /
        100,
      0.35
    );
  });

  it('Test 2 — Clause-Aware "I" vs. Inclusive-Outcome "We" & Pakistani Corporate Calques (Gap L2)', () => {
    const inclusiveLeadTranscript =
      'I architected the shard router, I aligned three partner squads, and I ran the canary cutover. Together we cut p99 checkout latency from 840ms to 190ms and our team shipped with zero rollbacks.';
    const inclusiveAudit = analyzeCareerTranscriptSignals(
      inclusiveLeadTranscript,
      15
    );
    assert.equal(inclusiveAudit.hasCollectiveWeMasking, false);
    assert.equal(inclusiveAudit.inclusiveOutcomeWeShared, true);
    assert.equal(inclusiveAudit.actionClauseWeCount, 0);
    assert.ok(inclusiveAudit.outcomeClauseWeCount >= 2);

    const maskedActionTranscript =
      'We looked at the database, we discussed options, and our team fixed the latency.';
    const maskedAudit = analyzeCareerTranscriptSignals(
      maskedActionTranscript,
      10
    );
    assert.equal(maskedAudit.hasCollectiveWeMasking, true);
    assert.equal(maskedAudit.inclusiveOutcomeWeShared, false);
    assert.ok(maskedAudit.actionClauseWeCount >= 3);

    const calqueTranscript =
      'As per my humble understanding, actually I am just trying to say that we are having three doubts on the API rollout, so kindly revert back with your feedback.';
    const calqueAudit = analyzeCareerTranscriptSignals(calqueTranscript, 16);
    assert.ok(calqueAudit.pakistaniCorporateCalqueMatches.length >= 4);
    assert.ok(
      calqueAudit.pakistaniCorporateCalqueMatches.some((m) =>
        /as per my humble understanding/i.test(m)
      )
    );
    assert.ok(
      calqueAudit.pakistaniCorporateCalqueMatches.some((m) =>
        /actually i am just trying to say/i.test(m)
      )
    );
    assert.ok(
      calqueAudit.pakistaniCorporateCalqueMatches.some((m) =>
        /we are having three doubts/i.test(m)
      )
    );
    assert.ok(
      calqueAudit.pakistaniCorporateCalqueMatches.some((m) =>
        /kindly revert back/i.test(m)
      )
    );
  });

  it('Test 3 — Two-Sided Brown-Levinson Politeness Calibration (Gap L3)', () => {
    const servileAudit = analyzeCareerTranscriptSignals(
      'Respected Sir, sorry to bother you, I humbly request permission to share an update.'
    );
    assert.equal(
      servileAudit.politenessRegisterStatus,
      'over_deferential_servile'
    );

    const bluntText =
      'First, last quarter I audited our release timeline and I rejected adding extra widgets because p99 latency was already climbing. That plan makes no sense. You must drop Feature B today. Specifically, I benchmarked both options across 50,000 daily requests, cutting errors from 8% down to 1%, and I refuse to work around broken estimates.';
    const bluntAudit = analyzeCareerTranscriptSignals(bluntText, 25);
    assert.equal(
      bluntAudit.politenessRegisterStatus,
      'unmitigated_blunt_imperative'
    );
    assert.ok(bluntAudit.bluntImperativeMatches.length >= 2);

    // Verify executive_pragmatics <= 3.10 ceiling in behavioral & workplace evaluators
    const bluntBehavioral = evaluateCareerBehavioralSubmission({
      track: 'software_engineering',
      employerBar: 'big_tech_bar_raiser',
      transcript: bluntText,
      durationSec: 25,
    });
    assert.ok(
      bluntBehavioral.dimensionScores.executive_pragmatics <= 3.1,
      `Expected executive_pragmatics <= 3.10, got ${bluntBehavioral.dimensionScores.executive_pragmatics}`
    );

    const c6Lesson = CAREER_AUTHORED_LESSONS_BY_ID['c6-l4']!;
    assert.equal(
      c6Lesson.content.committeeStudio.kind,
      'workplace_authority_studio'
    );
    const bluntWorkplace = evaluateCareerWorkplaceAuthority({
      packet: c6Lesson.content.committeeStudio.tracks.software_engineering,
      employerBar: 'big_tech_bar_raiser',
      turn1Transcript:
        'Status is red. That plan makes no sense. You must drop Feature B today because I refuse to work on unverified scope.',
      turn2Transcript:
        'You are wrong about the deadline and it is not my job to absorb unplanned tickets.',
      turn1DurationSec: 25,
      turn2DurationSec: 20,
    });
    assert.ok(bluntWorkplace.dimensionScores.executive_pragmatics <= 3.1);

    const balancedAudit = analyzeCareerTranscriptSignals(
      "To protect Friday's SLA, let's trade off Feature B to Sprint 14 while shipping checkout hardening on schedule."
    );
    assert.equal(
      balancedAudit.politenessRegisterStatus,
      'balanced_executive_parity'
    );
  });

  it('Test 4 — Multi-Concept Signal Anti-Gaming & Baseline-to-Delta Metric Forensics (Gap I2)', () => {
    const multiConceptSignals = [
      'rejected monolith rewrite architecture',
      'escalated checkout latency incident',
      'prioritized database composite indexing',
    ];

    // Single-word keyword stuffing ("architecture", "incident", "database") hits 1/3 per phrase -> 0.40 partial credit (NOT 1.0)
    const stuffedCoverage = computeSignalConceptCoverage(
      'we had an architecture incident in the database with our team data',
      multiConceptSignals
    );
    assert.ok(
      stuffedCoverage <= 0.45,
      `1-word stuffing must NOT earn full coverage (got ${stuffedCoverage})`
    );

    // Genuine multi-concept coverage with 5-char root stemming ("escalation", "prioritize", "monolith", "rejected", "composite", "index") -> 1.00
    const genuineCoverage = computeSignalConceptCoverage(
      'I rejected the full monolith rewrite, ran an immediate escalation for checkout latency, and chose to prioritize composite database indexing.',
      multiConceptSignals
    );
    assert.equal(genuineCoverage, 1);

    // Baseline-to-delta metric denominator forensics
    const unanchoredAudit = analyzeCareerTranscriptSignals(
      'First, I refactored the query handler and improved latency by 40%.'
    );
    assert.equal(unanchoredAudit.metricHasBaselineOrDenominator, false);
    assert.equal(unanchoredAudit.unanchoredRelativeMetricOnly, true);

    const anchoredAudit = analyzeCareerTranscriptSignals(
      'First, I cut p99 latency by 40%, from 500ms down to 300ms across 1.2M daily requests.'
    );
    assert.equal(anchoredAudit.metricHasBaselineOrDenominator, true);
    assert.equal(anchoredAudit.unanchoredRelativeMetricOnly, false);

    // Panel prober caps credibility gain & appends baseline/denominator follow-up when metric is unanchored
    const c4Lesson = CAREER_AUTHORED_LESSONS_BY_ID['c4-l1']!;
    assert.equal(
      c4Lesson.content.committeeStudio.kind,
      'live_panel_probing_studio'
    );
    const card = c4Lesson.content.committeeStudio.tracks.software_engineering;
    const initState = createInitialCareerProbingState(card);

    const unanchoredTurn =
      'Last month I optimized the caching query path on our service and improved latency by 40% for the checkout team.';
    const anchoredTurn =
      'Last month I optimized the caching query path on our service and cut p99 latency by 40%, from 500ms down to 300ms across 1.2M daily requests.';

    const unanchoredStep = advanceCareerInterviewerState({
      card,
      prevState: initState,
      candidateTranscript: unanchoredTurn,
      durationSec: 18,
    });
    const anchoredStep = advanceCareerInterviewerState({
      card,
      prevState: initState,
      candidateTranscript: anchoredTurn,
      durationSec: 18,
    });
    assert.ok(
      unanchoredStep.nextState.credibility < anchoredStep.nextState.credibility,
      'Unanchored relative percentage must yield lower credibility gain than a baseline-to-delta metric'
    );
    const followUp = buildDeterministicInterviewerFollowUp({
      card,
      nextState: unanchoredStep.nextState,
      lastCandidateTranscript: unanchoredTurn,
      targetSlot: unanchoredStep.targetSlot,
    });
    assert.match(followUp.interviewerReply, /baseline|denominator|volume/i);
  });

  it('Test 5 — experience_tier Seniority Scope Calibration (fresh_grad vs. early_career vs. senior_lead, Gap H1)', () => {
    const freshCal = resolveExperienceTierCalibration('fresh_grad');
    const earlyCal = resolveExperienceTierCalibration('early_career');
    const seniorCal = resolveExperienceTierCalibration('senior_lead');
    assert.equal(freshCal.impactGraceBonus, 0.15);
    assert.equal(earlyCal.requiresSystemicLeverageForSeniorBar, false);
    assert.equal(seniorCal.requiresSystemicLeverageForSeniorBar, true);
    assert.equal(seniorCal.seniorScopeTradeoffCap, 3.55);
    assert.equal(seniorCal.seniorScopeOverallCap, 3.7);

    // Local single-contributor bug-fix story: strong "I", quantified from 420ms to 180ms, explicit trade-off, ZERO systemic/multi-team signals
    const localBugFixStory =
      'Last November, during a peak Friday checkout release, a slow database query started timing out on 12 percent of customer carts. First, I profiled the query plan on my local staging branch and isolated a missing composite index on order timestamps. Second, I weighed rewriting the entire ORM layer against adding a single targeted migration; I rejected the ORM rewrite because it carried higher regression risk before our weekend deadline. Specifically, I wrote the index migration, added unit benchmarks, and verified query plans before merging my pull request. As a result, average checkout response time dropped from 420ms to 180ms across 18,000 daily orders with zero failed carts, and looking back I learned to benchmark query plans before every release.';

    const localSignals = analyzeCareerTranscriptSignals(localBugFixStory, 52);
    assert.equal(localSignals.systemicOrgLeverageSignals.length, 0);

    const freshResult = evaluateCareerBehavioralSubmission({
      track: 'software_engineering',
      employerBar: 'big_tech_bar_raiser',
      transcript: localBugFixStory,
      durationSec: 52,
      experienceTier: 'fresh_grad',
    });
    assert.equal(freshResult.passed, true);
    assert.equal(freshResult.downLevelScopeAlert, false);

    const seniorDownLeveled = evaluateCareerBehavioralSubmission({
      track: 'software_engineering',
      employerBar: 'big_tech_bar_raiser',
      transcript: localBugFixStory,
      durationSec: 52,
      experienceTier: 'senior_lead',
    });
    assert.equal(seniorDownLeveled.downLevelScopeAlert, true);
    assert.equal(seniorDownLeveled.passed, false);
    assert.ok(seniorDownLeveled.dimensionScores.tradeoff_rigor <= 3.55);
    assert.ok(seniorDownLeveled.overallBars <= 3.7);
    assert.match(
      seniorDownLeveled.seniorityCalibrationNote ?? '',
      /Down-Level Risk/i
    );

    // Adding cross-team RFC + systemic guardrail leverage clears senior_lead at >= 4.10 BARS
    const seniorSystemicStory = `${localBugFixStory} Going forward, I authored a cross-team RFC and standardized CI query-plan guardrails plus an org-wide runbook so three partner squads now enforce p95 SLA budgets automatically.`;
    const seniorCleared = evaluateCareerBehavioralSubmission({
      track: 'software_engineering',
      employerBar: 'big_tech_bar_raiser',
      transcript: seniorSystemicStory,
      durationSec: 60,
      experienceTier: 'senior_lead',
    });
    assert.equal(seniorCleared.downLevelScopeAlert, false);
    assert.equal(seniorCleared.passed, true);
    assert.ok(
      seniorCleared.overallBars >= 4.1,
      `Expected seniorCleared >= 4.10, got ${seniorCleared.overallBars}`
    );

    // Verify actions.ts resolves saved experience_tier from career_preferences while staying RLS-only
    const actionsSrc = readRepoFile('src/lib/career/actions.ts');
    assert.match(actionsSrc, /resolveCareerExperienceTier/);
    assert.match(actionsSrc, /select\('experience_tier'\)/);
    assert.doesNotMatch(
      actionsSrc,
      /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i
    );
  });
});
