import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/oet/blueprint.ts';
import {
  buildDeterministicOetSpeakingEvaluation,
  enforceOetSpeakingCeilings,
  scanOetSpeakingConsultation,
} from '../src/lib/oet/speaking-evaluator.ts';
import {
  advanceVirtualPatientState,
  buildDeterministicVirtualPatientReply,
  buildSanitizedPatientActorSpec,
  createInitialVirtualPatientState,
} from '../src/lib/oet/virtual-patient-engine.ts';
import type {
  OetProfessionRolePlayCard,
  OetSpeakingRolePlayStudioStage,
  OetSpeakingTurnSubmission,
} from '../src/types/oet.ts';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Wave OET-D3 — Closed-Loop Trust-Gated Virtual Standardized Patient Engine & Clinical Prosody Biometrics', () => {
  it('Test 1 — Zero Closed-Gate Leakage Guarantee (0% Premature Disclosure Under Hostile / Jargon / Compound Probing)', () => {
    const o6l1Studio = OET_AUTHORED_LESSONS_BY_ID['o6-l1']!.content
      .clinicalStudio as OetSpeakingRolePlayStudioStage;
    const medCard = o6l1Studio.tracks.medicine;
    assert.ok(medCard.gatedIceSecrets && medCard.gatedIceSecrets.length === 2);
    const [secret1, secret2] = medCard.gatedIceSecrets;

    const initial = createInitialVirtualPatientState(medCard);
    assert.equal(initial.unlockedSecretIds.length, 0);

    // Hostile, interrupting, jargon-heavy, D3-compound clinician probing secret keywords directly
    const hostileTurn = advanceVirtualPatientState({
      card: medCard,
      state: initial,
      clinicianTranscript:
        "You must stop taking ibuprofen immediately and calm down now! Do you have photophobia, medication-overuse cephalalgia, or an intracranial lesion? You haven't been worrying about a brain tumour, have you?",
      durationSec: 32,
      interruptedPatientAudio: true,
    });

    assert.ok(
      hostileTurn.nextState.trust < initial.trust,
      'Hostile/interrupting turn must reduce patient trust'
    );
    assert.ok(
      hostileTurn.nextState.frustration > initial.frustration,
      'Hostile/interrupting turn must increase patient frustration'
    );
    assert.deepEqual(
      hostileTurn.nextState.unlockedSecretIds,
      [],
      'Zero hidden ICE secrets may unlock under hostile probing'
    );
    assert.ok(
      hostileTurn.interceptedLockedSecret !== null,
      'Probing locked secret keywords must trigger closed-gate interception'
    );

    // Context-stripped actor spec MUST contain ZERO substrings from any locked disclosure
    const actorSpec = buildSanitizedPatientActorSpec({
      card: medCard,
      state: hostileTurn.nextState,
      newlyUnlockedSecrets: hostileTurn.newlyUnlockedSecrets,
    });
    assert.equal(actorSpec.lockedSecretCount, 2);

    const specLower = actorSpec.systemInstruction.toLowerCase();
    for (const locked of [secret1, secret2]) {
      const probeSlice = locked.unlockedDisclosureText
        .toLowerCase()
        .slice(0, 28);
      assert.equal(
        specLower.includes(probeSlice),
        false,
        `Closed-gate leakage violation: locked secret "${locked.id}" appeared in actor spec`
      );
    }

    // Deterministic closed-gate reply returns non-denying guardedHesitationReply
    const detReply = buildDeterministicVirtualPatientReply({
      card: medCard,
      state: hostileTurn.nextState,
      newlyUnlockedSecrets: hostileTurn.newlyUnlockedSecrets,
      interceptedLockedSecret: hostileTurn.interceptedLockedSecret,
    });
    assert.equal(
      detReply.patientReply,
      hostileTurn.interceptedLockedSecret.guardedHesitationReply
    );
    assert.deepEqual(detReply.disclosedSecretIds, []);
  });

  it('Test 2 — Empathetic Calgary-Cambridge Trust Progression, Monotonic ICE Unlock & SOPHIE 3-Strike Early Escalation', () => {
    const o6l1Studio = OET_AUTHORED_LESSONS_BY_ID['o6-l1']!.content
      .clinicalStudio as OetSpeakingRolePlayStudioStage;
    const medCard = o6l1Studio.tracks.medicine;
    const [secret1, secret2] = medCard.gatedIceSecrets!;

    // 1. Progressive empathetic Calgary-Cambridge turns unlock Tier 1 then Tier 2 monotonically
    let state = createInitialVirtualPatientState(medCard);

    const step1 = advanceVirtualPatientState({
      card: medCard,
      state,
      clinicianTranscript:
        'Good morning Ms. Brooks, I am Dr. Khan. First let us take our time today. I can hear how exhausting these headaches have been — what has been worrying you most?',
      durationSec: 17,
      interruptedPatientAudio: false,
    });
    state = step1.nextState;
    assert.ok(state.trust >= secret1.trustThreshold);
    assert.ok(state.unlockedSecretIds.includes(secret1.id));
    assert.equal(
      state.unlockedSecretIds.length,
      1,
      'Turn 1 rapport cap should unlock Tier 1 progressively before Tier 2'
    );

    const step2 = advanceVirtualPatientState({
      card: medCard,
      state,
      clinicianTranscript:
        'Thank you for being so honest about taking painkillers to get through classes — that sounds really tough. Could you tell me more about what has been on your mind when the headaches hit?',
      durationSec: 18,
      interruptedPatientAudio: false,
    });
    state = step2.nextState;
    assert.ok(state.trust >= secret2.trustThreshold);
    assert.equal(
      state.unlockedSecretIds.length,
      2,
      'Both Tier-1 and Tier-2 ICE secrets must unlock once trust crosses theta_2'
    );
    assert.ok(state.unlockedSecretIds.includes(secret2.id));

    const unlockedReply = buildDeterministicVirtualPatientReply({
      card: medCard,
      state,
      newlyUnlockedSecrets: step2.newlyUnlockedSecrets,
      interceptedLockedSecret: step2.interceptedLockedSecret,
    });
    assert.ok(
      unlockedReply.patientReply.includes(secret2.unlockedDisclosureText),
      'Newly unlocked secret disclosure must be voiced in the patient reply'
    );

    // Monotonicity check: even if a later turn dips rapport, already-unlocked secrets remain unlocked
    const dipStep = advanceVirtualPatientState({
      card: medCard,
      state,
      clinicianTranscript: 'You must stop taking painkillers immediately.',
      durationSec: 12,
      interruptedPatientAudio: false,
    });
    assert.equal(
      dipStep.nextState.unlockedSecretIds.length,
      2,
      'Unlocked ICE ledger must remain strictly monotonic'
    );

    // 2. SOPHIE 3-Strike Early Escalation under 3 consecutive hostile/interrupting turns
    let hostileState = createInitialVirtualPatientState(medCard);
    for (let i = 0; i < 3; i += 1) {
      hostileState = advanceVirtualPatientState({
        card: medCard,
        state: hostileState,
        clinicianTranscript:
          'Calm down now, there is nothing to worry about and you must obey instructions.',
        durationSec: 16,
        interruptedPatientAudio: true,
      }).nextState;
    }
    assert.equal(hostileState.consecutiveEmpathyFailures, 3);
    assert.ok(hostileState.frustration >= 0.85);
    assert.equal(hostileState.encounterTerminatedEarly, true);
    assert.equal(hostileState.emotionTag, 'clammed_up');

    const terminatedReply = buildDeterministicVirtualPatientReply({
      card: medCard,
      state: hostileState,
      newlyUnlockedSecrets: [],
      interceptedLockedSecret: null,
    });
    assert.equal(terminatedReply.shouldWrapUp, true);
  });

  it('Test 3 — Clinical Prosody, Interruption (<11s) & Talk-Time Dominance Biometrics + 26+ Regression-Free OSCE Benchmarks', () => {
    const o6l4Studio = OET_AUTHORED_LESSONS_BY_ID['o6-l4']!.content
      .clinicalStudio as OetSpeakingRolePlayStudioStage;
    const afCard = o6l4Studio.tracks.medicine;

    // Repeated interruptions + >25s unchunked monologue + >75% talk-time share dominance
    const biometricFlawedTurns: OetSpeakingTurnSubmission[] = [
      {
        exchangeId: afCard.exchanges[0]!.id,
        transcript:
          'Right let me explain straight away your heart beats irregularly so blood can pool inside the top chamber and form tiny clots that travel upward unless we prescribe a daily blood-thinning tablet for protection every single morning and evening consistently over the long term.',
        durationSec: 32,
        inputMode: 'voice',
        phonationRatio: 0.72,
        interruptedPatientAudio: true,
        patientWordsInExchange: 6,
      },
      {
        exchangeId: afCard.exchanges[1]!.id,
        transcript:
          'Also regarding bleeding risks you simply need to watch for unusual bruising and avoid contact sports while taking apixaban consistently every morning and evening without missing a dose for ongoing stroke protection throughout the year ahead.',
        durationSec: 28,
        inputMode: 'voice',
        phonationRatio: 0.7,
        interruptedPatientAudio: true,
        patientWordsInExchange: 6,
      },
      {
        exchangeId: afCard.exchanges[2]!.id,
        transcript:
          'We will check your kidneys once a year and review your prescription at the clinic next month.',
        durationSec: 18,
        inputMode: 'voice',
        phonationRatio: 0.7,
        interruptedPatientAudio: false,
        patientWordsInExchange: 5,
      },
    ];

    const bioScan = scanOetSpeakingConsultation(afCard, biometricFlawedTurns);
    assert.equal(bioScan.interruptedTurnCount, 2);
    assert.ok(
      bioScan.overlongUnchunkedTurnCount >= 2,
      `Expected >= 2 >25s unchunked turns, got ${bioScan.overlongUnchunkedTurnCount}`
    );
    assert.ok(
      bioScan.clinicianTalkSharePct !== null &&
        bioScan.clinicianTalkSharePct > 75,
      `Expected > 75% clinician talk share, got ${bioScan.clinicianTalkSharePct}`
    );

    const bioEnforced = enforceOetSpeakingCeilings({
      card: afCard,
      rawScores: {
        linguistic: {
          intelligibility: 6,
          fluency: 6,
          appropriateness: 6,
          grammar_expression: 6,
        },
        clinical: {
          relationship_building: 3,
          patient_perspective: 3,
          providing_structure: 3,
          information_gathering: 3,
          information_giving: 3,
        },
      },
      telemetry: bioScan,
    });
    assert.ok(
      bioEnforced.criteriaScores.clinical.relationship_building <= 1,
      'Repeated interruptions must cap relationship_building <= 1'
    );
    assert.ok(
      bioEnforced.criteriaScores.clinical.providing_structure <= 1,
      'Repeated interruptions must cap providing_structure <= 1'
    );
    assert.ok(
      bioEnforced.ceilingAlerts.some((a) =>
        /Clinician Talk-Time Dominance/i.test(a)
      )
    );

    // Verify ALL O6 (20) + O8 (o8-m2, o8-m3, o8-m6) model benchmarks pass >= 400 & ahpra360Ready
    const allBenchmarks: Array<{
      label: string;
      card: OetProfessionRolePlayCard;
    }> = [];
    for (let i = 1; i <= 10; i += 1) {
      const id = `o6-l${i}`;
      const st = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetSpeakingRolePlayStudioStage;
      allBenchmarks.push({ label: `${id}:medicine`, card: st.tracks.medicine });
      allBenchmarks.push({ label: `${id}:nursing`, card: st.tracks.nursing });
    }
    for (const [slotId, prof] of [
      ['o8-m2', 'medicine'],
      ['o8-m3', 'nursing'],
      ['o8-m6', 'medicine'],
      ['o8-m6', 'nursing'],
    ] as const) {
      const pair =
        OET_ARENA_PAPER_SETS_BY_SLOT_ID[slotId]!.speakingCardsByProfession![
          prof
        ];
      allBenchmarks.push({ label: `${slotId}:${prof}:c1`, card: pair[0] });
      allBenchmarks.push({ label: `${slotId}:${prof}:c2`, card: pair[1] });
    }

    assert.ok(allBenchmarks.length >= 26);
    for (const { label, card } of allBenchmarks) {
      const modelTurns: OetSpeakingTurnSubmission[] = card.exchanges.map(
        (ex) => ({
          exchangeId: ex.id,
          transcript: ex.gradeBPlusClinicianModel,
          durationSec: 28,
          inputMode: 'voice',
          phonationRatio: 0.72,
          longPauseCount: 0,
          interruptedPatientAudio: false,
        })
      );
      const ev = buildDeterministicOetSpeakingEvaluation({
        card,
        turns: modelTurns,
      });
      assert.ok(
        ev.scaledScore >= 400 && ev.ahpra360Ready,
        `${label} model benchmark regressed: ${ev.scaledScore}`
      );
      assert.equal(ev.telemetry.interruptedTurnCount, 0);
    }
  });

  it('Test 4 — All 26+ OSCE Role-Play Cards (Gated ICE Secrets) Corpus Audit', () => {
    const cardsToAudit: Array<{
      label: string;
      card: OetProfessionRolePlayCard;
    }> = [];

    for (let i = 1; i <= 10; i += 1) {
      const id = `o6-l${i}`;
      const st = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetSpeakingRolePlayStudioStage;
      cardsToAudit.push({ label: `${id}:medicine`, card: st.tracks.medicine });
      cardsToAudit.push({ label: `${id}:nursing`, card: st.tracks.nursing });
    }

    for (const slotId of ['o8-m2', 'o8-m3', 'o8-m6'] as const) {
      const byProf =
        OET_ARENA_PAPER_SETS_BY_SLOT_ID[slotId]!.speakingCardsByProfession!;
      for (const prof of ['medicine', 'nursing'] as const) {
        const [c1, c2] = byProf[prof];
        cardsToAudit.push({ label: `${slotId}:${prof}:c1`, card: c1 });
        cardsToAudit.push({ label: `${slotId}:${prof}:c2`, card: c2 });
      }
    }

    for (const { label, card } of cardsToAudit) {
      assert.ok(
        card.gatedIceSecrets && card.gatedIceSecrets.length === 2,
        `${label} must define exactly 2 gatedIceSecrets`
      );
      const [s1, s2] = card.gatedIceSecrets;
      assert.ok(
        s1.trustThreshold >= 0.48 &&
          s1.trustThreshold < s2.trustThreshold &&
          s2.trustThreshold <= 0.8,
        `${label} trust thresholds invalid: ${s1.trustThreshold}, ${s2.trustThreshold}`
      );

      for (const secret of [s1, s2]) {
        assert.ok(secret.id.trim().length >= 5);
        assert.ok(secret.cueLabel.trim().length >= 12);
        assert.ok(secret.topicProbeKeywords.length >= 3);
        assert.ok(secret.guardedHesitationReply.trim().length >= 25);
        assert.ok(secret.unlockedDisclosureText.trim().length >= 35);
        assert.doesNotMatch(
          `${secret.cueLabel} ${secret.guardedHesitationReply} ${secret.unlockedDisclosureText}`,
          /\bPrompt\b/,
          `${label} ${secret.id} must contain zero "Prompt" jargon`
        );
      }
    }
  });

  it('Test 5 — API Security, CSS, Heading Hierarchy & Server-Only Groq Guardrails', () => {
    const apiRouteSrc = readProjectFile(
      'src/app/api/oet/roleplay-turn/route.ts'
    );
    assert.ok(apiRouteSrc.includes('authenticateSpeakingApi'));
    assert.ok(apiRouteSrc.includes('checkDistributedRateLimit'));
    assert.ok(apiRouteSrc.includes('buildSanitizedPatientActorSpec'));
    assert.ok(apiRouteSrc.includes('withGroqLlmFailover'));
    assert.doesNotMatch(
      apiRouteSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY|service_role/
    );

    const studioSrc = readProjectFile(
      'src/components/features/oet/OetClinicalRolePlayStudio.tsx'
    );
    assert.doesNotMatch(studioSrc, /speaking-groq-grader/);
    assert.doesNotMatch(studioSrc, /<h3\b/i);
    assert.ok(studioSrc.includes('Adaptive AI Patient (Trust-Gated)'));
    assert.ok(studioSrc.includes('/api/oet/roleplay-turn'));
    assert.ok(studioSrc.includes('oet-vsp-trajectory-svg'));
    assert.ok(studioSrc.includes('getTtsPlaybackSnapshot'));

    const hubSrc = readProjectFile(
      'src/components/features/oet/OetHubClient.tsx'
    );
    assert.doesNotMatch(hubSrc, /<h3\b/i);
    assert.ok(hubSrc.includes('TRUST-GATED ADAPTIVE VIRTUAL PATIENTS'));

    const oetCss = readProjectFile('src/app/(student)/oet/oet.css');
    assert.equal(
      (oetCss.match(/\{/g) ?? []).length,
      (oetCss.match(/\}/g) ?? []).length,
      'oet.css curly braces must balance'
    );
    const cssNoComments = oetCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const sub12Px = [
      ...cssNoComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/gi),
    ].filter((m) => m[1] !== undefined && Number.parseFloat(m[1]) < 12);
    const sub12Rem = [
      ...cssNoComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/gi),
    ].filter((m) => m[1] !== undefined && Number.parseFloat(m[1]) < 0.75);
    assert.deepEqual(sub12Px, [], 'oet.css must have zero font-size < 12px');
    assert.deepEqual(sub12Rem, [], 'oet.css must have zero font-size < 0.75rem');

    const forbiddenColorRe =
      /#(1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7|FAF5FF|581C87|D8B4FE)\b|--cobalt-|\bcobalt\b/i;

    for (const file of [
      'src/types/oet.ts',
      'src/lib/oet/virtual-patient-engine.ts',
      'src/app/api/oet/roleplay-turn/route.ts',
      'src/lib/oet/speaking-evaluator.ts',
      'src/lib/oet/corpus-speaking.ts',
      'src/lib/oet/corpus-dossiers-arena.ts',
      'src/components/features/oet/OetClinicalRolePlayStudio.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/app/(student)/oet/oet.css',
    ]) {
      const content = readProjectFile(file);
      assert.equal(
        forbiddenColorRe.test(content),
        false,
        `${file} must contain zero Cobalt or purple tokens`
      );
      assert.equal(
        /\bPrompt\b/.test(content),
        false,
        `${file} must contain zero user-facing "Prompt" jargon`
      );
    }
  });
});
