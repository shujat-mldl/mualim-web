import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDeterministicConstraintShock,
  buildDeterministicWorkplaceTurn2Pushback,
  CORPORATE_FLOOR_CLAIMING_DRILLS,
  evaluateConstraintShockPivot,
  evaluateExecutiveWrittenArtifact,
  evaluateFloorClaimingDrill,
  EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES,
} from '../src/lib/career/executive-corporate-depth.ts';
import { CAREER_AUTHORED_LESSONS_BY_ID } from '../src/lib/career/blueprint.ts';
import { evaluateCareerTechnicalTradeoff } from '../src/lib/career/tradeoff-workplace-evaluator.ts';
import type { CareerTrackId } from '../src/types/career.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('DEPTH-3 Test 1: C5 Mid-Design Constraint Shocks across 5 tracks, C6 Adaptive Turn-2 Pushback & /api/career/workplace-turn auth/rate-limit', () => {
  const allTracks: CareerTrackId[] = [
    'software_engineering',
    'business_consulting',
    'healthcare_nhs',
    'global_remote_ops',
    'grad_fellowships',
  ];

  for (const track of allTracks) {
    const shock = buildDeterministicConstraintShock({
      track,
      packetTitle: `Scenario for ${track}`,
      phase2Transcript:
        'I recommend multi-region async replication with Redis caching to hold 190ms latency.',
    });
    assert.equal(shock.track, track);
    assert.ok(shock.shockPrompt.length > 60, `Expected rich shock for ${track}`);
    assert.equal(shock.targetDurationSec, 45);
    assert.ok(shock.expectedFlipDimensions.length >= 3);
  }

  const sweShock = buildDeterministicConstraintShock({
    track: 'software_engineering',
    packetTitle: 'Checkout Queue Architecture',
    phase2Transcript: 'Multi-region replication with global Kafka clusters.',
  });

  const strongPivot = evaluateConstraintShockPivot({
    shockPrompt: sweShock.shockPrompt,
    pivotTranscript:
      'Given the 50% infra budget cut and sovereign data-residency rule, first I would drop cross-region payload replication and keep data strictly single-region with local shard replicas. The updated trade-off is renegotiating cross-continent analytics SLA from real-time to 15-minute anonymized batch exports while protecting sub-200ms local checkout latency.',
    durationSec: 40,
  });
  assert.equal(strongPivot.passed, true);
  assert.ok(
    strongPivot.pivotBars >= 4.0,
    `Expected strong pivot >= 4.0 BARS, got ${strongPivot.pivotBars}`
  );
  assert.equal(strongPivot.acknowledgedNewConstraint, true);
  assert.equal(strongPivot.namedFlippedAssumption, true);
  assert.equal(strongPivot.statedUpdatedTradeoff, true);
  assert.equal(strongPivot.panicOrApologyCollapse, false);

  const panicPivot = evaluateConstraintShockPivot({
    shockPrompt: sweShock.shockPrompt,
    pivotTranscript:
      'Sorry sir, I do not know what to do if budget is cut, that is impossible so maybe whatever you decide.',
    durationSec: 18,
  });
  assert.equal(panicPivot.passed, false);
  assert.equal(panicPivot.panicOrApologyCollapse, true);
  assert.ok(panicPivot.pivotBars <= 2.3);

  // Verify C5 evaluator blends optional shock cleanly while remaining backward-compatible
  const c5Lesson = CAREER_AUTHORED_LESSONS_BY_ID['c5-l1'];
  assert.ok(
    c5Lesson &&
      c5Lesson.content.committeeStudio.kind === 'technical_tradeoff_studio'
  );
  const c5Packet = c5Lesson.content.committeeStudio.tracks.software_engineering;
  const highLeverageIds = c5Packet.clarifyingOptions
    .filter((o) => o.isHighLeverage)
    .map((o) => o.id);

  const evalWithShock = evaluateCareerTechnicalTradeoff({
    packet: c5Packet,
    employerBar: 'big_tech_bar_raiser',
    selectedClarifierIds: highLeverageIds,
    transcript: c5Packet.modelThinkingAloudTranscript,
    durationSec: 65,
    constraintShockPrompt: sweShock.shockPrompt,
    constraintShockPivotTranscript:
      'Given the 50% infra budget cut and sovereign data-residency rule, first I would drop cross-region payload replication and keep payloads single-region. The updated trade-off is renegotiating secondary reporting SLA to 15-minute batch while keeping checkout p99 latency under 200ms.',
    constraintShockDurationSec: 38,
  });
  assert.ok(evalWithShock.constraintShockEvaluation);
  assert.equal(evalWithShock.constraintShockEvaluation?.passed, true);

  // Verify C6 Adaptive Turn-2 Pushback differentiates all 4 behavioral categories
  const foldPushback = buildDeterministicWorkplaceTurn2Pushback({
    genre: 'salary_offer_negotiation',
    track: 'software_engineering',
    turn1Transcript:
      'Respected Sir, sorry for asking about compensation, whatever you decide is fine and any amount is fine for me.',
  });
  assert.equal(foldPushback.triggerCategory, 'apologetic_fold');

  const bluntPushback = buildDeterministicWorkplaceTurn2Pushback({
    genre: 'scope_pushback_tradeoff',
    track: 'software_engineering',
    turn1Transcript:
      'That plan makes no sense. You must cancel Feature B today because it is not my problem.',
  });
  assert.equal(bluntPushback.triggerCategory, 'blunt_imperative_friction');

  const buriedPushback = buildDeterministicWorkplaceTurn2Pushback({
    genre: 'bluf_daily_standup_75s',
    track: 'software_engineering',
    turn1Transcript:
      'Yesterday morning I spent four hours reading old tickets and chatting with colleagues before opening my laptop to check logs.',
  });
  assert.equal(buriedPushback.triggerCategory, 'buried_non_bluf');

  const executivePushback = buildDeterministicWorkplaceTurn2Pushback({
    genre: 'salary_offer_negotiation',
    track: 'software_engineering',
    turn1Transcript:
      'I am genuinely excited about the Platform team. Based on market benchmarks and my track record cutting checkout latency from 840ms to 190ms, I was targeting $130k base rather than $115k.',
  });
  assert.equal(executivePushback.triggerCategory, 'executive_stress_test');
  assert.match(executivePushback.stakeholderLine, /sign-on|equity|6-month/i);

  // Verify /api/career/workplace-turn/route.ts security & failover wiring
  const apiRouteSrc = readRepoFile('src/app/api/career/workplace-turn/route.ts');
  assert.match(apiRouteSrc, /authenticateSpeakingApi/);
  assert.match(apiRouteSrc, /checkDistributedRateLimit/);
  assert.match(apiRouteSrc, /career-workplace-turn:/);
  assert.match(apiRouteSrc, /status:\s*415/);
  assert.match(apiRouteSrc, /withGroqLlmFailover/);
  assert.match(apiRouteSrc, /c5_constraint_shock/);
  assert.match(apiRouteSrc, /c6_adaptive_pushback/);
});

test('DEPTH-3 Test 2: Async Executive Written Artifacts Evaluator across all 4 corporate genres (Gap C1)', () => {
  assert.equal(EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES.length, 4);

  // Every authored executive model specimen must pass >= 4.0 BARS
  for (const tpl of EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES) {
    const res = evaluateExecutiveWrittenArtifact({
      artifactId: tpl.id,
      draftText: tpl.modelSpecimen,
    });
    assert.equal(
      res.passed,
      true,
      `Expected modelSpecimen for ${tpl.id} to pass, got ${res.overallBars} (${res.detectedViolations.join('; ')})`
    );
    assert.ok(
      res.overallBars >= 4.0,
      `Expected modelSpecimen for ${tpl.id} >= 4.0, got ${res.overallBars}`
    );
  }

  // Slack escalation fails yesterday-diary prose & deferential calques
  const badSlack = evaluateExecutiveWrittenArtifact({
    artifactId: 'bluf_slack_escalation_6line',
    draftText:
      'Respected Sir, yesterday morning I spent four hours looking at the webhook logs and kindly do the needful whenever possible so we can talk later about this issue.',
  });
  assert.equal(badSlack.passed, false);
  assert.ok(badSlack.detectedViolations.length >= 1);

  // Blameless postmortem strictly fails person-blaming ("Ali carelessly broke prod")
  const blamingPostmortem = evaluateExecutiveWrittenArtifact({
    artifactId: 'blameless_incident_postmortem',
    draftText:
      'Between 14:10 and 14:32 UTC (22 minutes), 18% of users hit HTTP 503 errors because Ali carelessly broke prod during deployment and the junior developer forgot to test the lock timeout. We will tell everyone to be more careful next Friday.',
  });
  assert.equal(blamingPostmortem.passed, false);
  assert.ok(
    blamingPostmortem.overallBars <= 2.45,
    `Expected person-blaming postmortem <= 2.45, got ${blamingPostmortem.overallBars}`
  );
  assert.ok(
    blamingPostmortem.detectedViolations.some((v) =>
      /Person-Blaming/i.test(v)
    )
  );

  // Salary counter-offer email strictly fails apologetic folding
  const foldingEmail = evaluateExecutiveWrittenArtifact({
    artifactId: 'salary_counter_offer_email',
    draftText:
      'Hi Hannah, thank you for the offer. Sorry for asking about pay — I know budgets are tight so any amount is fine and whatever you decide is fine with me. Respected Madam, kindly do the needful.',
  });
  assert.equal(foldingEmail.passed, false);
  assert.ok(
    foldingEmail.overallBars <= 2.45,
    `Expected folding email <= 2.45, got ${foldingEmail.overallBars}`
  );
  assert.ok(
    foldingEmail.detectedViolations.some((v) => /Apologetic Folding/i.test(v))
  );
});

test('DEPTH-3 Test 3: Multi-Stakeholder Floor-Claiming, Interruption Recovery & Epistemic Honesty (Non-Bluffing, Gap C3)', () => {
  assert.equal(CORPORATE_FLOOR_CLAIMING_DRILLS.length, 3);

  for (const drill of CORPORATE_FLOOR_CLAIMING_DRILLS) {
    const res = evaluateFloorClaimingDrill({
      drillId: drill.id,
      transcript: drill.modelResponse,
      durationSec: 22,
    });
    assert.equal(
      res.passed,
      true,
      `Expected modelResponse for ${drill.id} to pass, got ${res.overallBars}`
    );
    assert.ok(
      res.overallBars >= 4.0,
      `Expected modelResponse for ${drill.id} >= 4.0, got ${res.overallBars}`
    );
  }

  // Epistemic honesty passes clean non-bluffing verification with hard UTC timestamp
  const honestPass = evaluateFloorClaimingDrill({
    drillId: 'epistemic_honesty_no_bluff',
    transcript:
      'I do not have the segmented Q3 churn figure in front of me — I will query the cohort table right after this call and post the verified breakdown in #launch-ops by 16:00 UTC.',
    durationSec: 18,
  });
  assert.equal(honestPass.passed, true);
  assert.ok(honestPass.overallBars >= 4.0);

  // Epistemic honesty strictly fails guessed/fabricated metrics ("maybe around 35% probably")
  const bluffFail = evaluateFloorClaimingDrill({
    drillId: 'epistemic_honesty_no_bluff',
    transcript:
      'I think maybe around 35% probably for EMEA enterprise churn, or roughly 30 to 40 percent maybe, I can double check later.',
    durationSec: 16,
  });
  assert.equal(bluffFail.passed, false);
  assert.ok(
    bluffFail.overallBars <= 2.4,
    `Expected bluffed metric <= 2.4, got ${bluffFail.overallBars}`
  );
  assert.ok(
    bluffFail.detectedViolations.some((v) => /Guessed \/ Fabricated/i.test(v))
  );
});

test('DEPTH-3 Test 4: Networked 2-Laptop Pair Room Bar wired into Career Panel Probing & OET Clinical Role-Play (Gap H3)', () => {
  const barSrc = readRepoFile(
    'src/components/features/speaking/NetworkedCoopRoomBar.tsx'
  );
  assert.match(barSrc, /\/api\/speaking\/partner-room/);
  assert.match(barSrc, /x-partner-client-id/);
  assert.match(barSrc, /action:\s*'create'/);
  assert.match(barSrc, /action:\s*'join'/);
  assert.match(barSrc, /action:\s*'submit_turn'/);
  assert.match(barSrc, /action:\s*'close'/);
  assert.match(barSrc, /subscribeLabSignOut/);
  assert.match(barSrc, /autoComplete="off"/);
  assert.match(barSrc, /POLL_INTERVAL_MS\s*=\s*2500/);

  const careerPanelSrc = readRepoFile(
    'src/components/features/career/CareerLivePanelProbingStudio.tsx'
  );
  assert.match(careerPanelSrc, /NetworkedCoopRoomBar/);
  assert.match(careerPanelSrc, /Same-PC Pass Headset/);
  assert.match(careerPanelSrc, /2-Laptop Live Pair Code/);

  const oetRolePlaySrc = readRepoFile(
    'src/components/features/oet/OetClinicalRolePlayStudio.tsx'
  );
  assert.match(oetRolePlaySrc, /NetworkedCoopRoomBar/);
  assert.match(oetRolePlaySrc, /Same-PC Pass Headset/);
  assert.match(oetRolePlaySrc, /2-Laptop Live Pair Code/);
});

test('DEPTH-3 Test 5: CSS Brace Balance, >=12px Floor, UI Hygiene & RLS-Only Security Integrity', () => {
  const cssFiles = [
    'src/app/globals.css',
    'src/app/(student)/ielts/ielts.css',
    'src/app/(student)/oet/oet.css',
    'src/app/(student)/career/career.css',
  ];

  for (const rel of cssFiles) {
    const css = readRepoFile(rel);
    const opens = (css.match(/\{/g) ?? []).length;
    const closes = (css.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, `Unbalanced CSS braces in ${rel}: ${opens} vs ${closes}`);
  }

  for (const scopedCss of [
    'src/app/(student)/career/career.css',
    'src/app/(student)/oet/oet.css',
  ]) {
    const css = readRepoFile(scopedCss);
    const pxMatches = Array.from(css.matchAll(/font-size:\s*([0-9.]+)px/gi));
    for (const m of pxMatches) {
      assert.ok(
        Number(m[1]) >= 12,
        `Sub-12px font-size (${m[0]}) found in ${scopedCss}`
      );
    }
    assert.doesNotMatch(
      css,
      /#1D4ED8|#2563EB|#3B82F6|#7C3AED|#8B5CF6|#9333EA/i,
      `Forbidden Cobalt/purple hex found in ${scopedCss}`
    );
  }

  const tsxAndTsFiles = [
    'src/lib/career/executive-corporate-depth.ts',
    'src/lib/career/tradeoff-workplace-evaluator.ts',
    'src/lib/career/actions.ts',
    'src/app/api/career/workplace-turn/route.ts',
    'src/components/features/speaking/NetworkedCoopRoomBar.tsx',
    'src/components/features/career/CareerTechnicalTradeoffStudio.tsx',
    'src/components/features/career/CareerWorkplaceAuthorityStudio.tsx',
    'src/components/features/career/CareerLivePanelProbingStudio.tsx',
    'src/components/features/oet/OetClinicalRolePlayStudio.tsx',
  ];

  for (const rel of tsxAndTsFiles) {
    const src = readRepoFile(rel);
    assert.doesNotMatch(
      src,
      /#1D4ED8|#2563EB|#3B82F6|#7C3AED|#8B5CF6|#9333EA/i,
      `Forbidden Cobalt/purple color token in ${rel}`
    );
    assert.doesNotMatch(
      src,
      /SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient|service_role/i,
      `Forbidden service_role reference in ${rel}`
    );
    if (rel.endsWith('.tsx')) {
      assert.doesNotMatch(src, /<h3[\s>]/i, `Forbidden <h3> tag in ${rel}`);
      assert.doesNotMatch(
        src,
        /workplace-groq-grader|career-groq-grader|panel-groq-grader|speaking-groq-grader/,
        `Forbidden client import of server-only grader in ${rel}`
      );
    }
    assert.doesNotMatch(
      src,
      /\bPrompt\b/,
      `Forbidden standalone capitalized "Prompt" token in ${rel}`
    );
  }
});
