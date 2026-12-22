import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/oet/blueprint.ts';
import { resolveActiveOetProfession } from '../src/lib/oet/queries.ts';
import {
  evaluateOetRegulatorPass,
  OET_REGULATOR_ORDER,
  OET_REGULATOR_PROFILES,
} from '../src/lib/oet/score-math.ts';
import { buildDeterministicOetSpeakingEvaluation } from '../src/lib/oet/speaking-evaluator.ts';
import {
  advanceVirtualPatientState,
  buildSanitizedPatientActorSpec,
  createInitialVirtualPatientState,
} from '../src/lib/oet/virtual-patient-engine.ts';
import {
  buildDeterministicOetWritingEvaluation,
  countOetLetterBodyWords,
} from '../src/lib/oet/writing-evaluator.ts';
import type { OetActiveProfession } from '../src/types/oet.ts';

const REPO_ROOT = process.cwd();
const ALLIED_PROFESSIONS = ['pharmacy', 'dentistry', 'physiotherapy'] as const;
const ALL_FIVE_PROFESSIONS: readonly OetActiveProfession[] = [
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
];

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

test('Wave OET-D4 (1): UK HCPC (1,400 Aggregate + 300 Floor), UK GPhC (2-Sitting 350x4/300 Floor) & UK GDC (Single-Sitting Venue)', () => {
  // All 10 official regulators registered
  assert.equal(OET_REGULATOR_ORDER.length, 10);
  assert.ok(OET_REGULATOR_ORDER.includes('uk_hcpc'));
  assert.ok(OET_REGULATOR_ORDER.includes('uk_gphc'));
  assert.ok(OET_REGULATOR_ORDER.includes('uk_gdc'));

  // 1. UK HCPC: passes 360 + 360 + 340 + 340 = 1,400 with all >= 300
  assert.equal(OET_REGULATOR_PROFILES.uk_hcpc.minAggregateScoreAcrossFour, 1400);
  assert.equal(OET_REGULATOR_PROFILES.uk_hcpc.allowTwoSittings, false);
  assert.equal(OET_REGULATOR_PROFILES.uk_hcpc.acceptsOetAtHome, true);

  const hcpcExactPass = evaluateOetRegulatorPass({
    regulator: 'uk_hcpc',
    sitting1: { listening: 360, reading: 360, writing: 340, speaking: 340 },
    deliveryMode: 'oet_at_home',
  });
  assert.equal(hcpcExactPass.passed, true);
  assert.equal(hcpcExactPass.achievedAggregateScore, 1400);
  assert.equal(hcpcExactPass.requiredAggregateScore, 1400);

  // UK HCPC: FAILS 350 + 350 + 340 + 340 = 1,380 (< 1,400 despite all >= 300!)
  const hcpcSumFail = evaluateOetRegulatorPass({
    regulator: 'uk_hcpc',
    sitting1: { listening: 350, reading: 350, writing: 340, speaking: 340 },
    deliveryMode: 'venue_paper_or_computer',
  });
  assert.equal(hcpcSumFail.passed, false);
  assert.equal(hcpcSumFail.achievedAggregateScore, 1380);
  assert.equal(hcpcSumFail.requiredAggregateScore, 1400);
  assert.ok(
    hcpcSumFail.reasons.some((r) => r.includes('1,380') && r.includes('1,400')),
    `Expected explicit aggregate shortfall reason, got: ${hcpcSumFail.reasons.join(' | ')}`
  );

  // UK HCPC: FAILS 420 + 420 + 290 + 400 = 1,530 (>= 1,400, but Writing 290 < 300 floor!)
  const hcpcFloorFail = evaluateOetRegulatorPass({
    regulator: 'uk_hcpc',
    sitting1: { listening: 420, reading: 420, writing: 290, speaking: 400 },
    deliveryMode: 'venue_paper_or_computer',
  });
  assert.equal(hcpcFloorFail.passed, false);
  assert.equal(hcpcFloorFail.achievedAggregateScore, 1530);
  assert.ok(
    hcpcFloorFail.paperVerdicts.some(
      (pv) => pv.paper === 'writing' && !pv.passed && pv.achievedScore === 290
    )
  );

  // 2. UK GPhC: 350x4 with 2-sitting clubbing within 12 months & 300 floors + OET@Home accepted
  assert.equal(OET_REGULATOR_PROFILES.uk_gphc.allowTwoSittings, true);
  assert.equal(OET_REGULATOR_PROFILES.uk_gphc.sittingWindowMonths, 12);
  assert.equal(OET_REGULATOR_PROFILES.uk_gphc.acceptsOetAtHome, true);

  const gphcClubPass = evaluateOetRegulatorPass({
    regulator: 'uk_gphc',
    sitting1: { listening: 360, reading: 360, writing: 320, speaking: 350 },
    sitting2: { listening: 310, reading: 330, writing: 360, speaking: 340 },
    deliveryMode: 'oet_at_home',
  });
  assert.equal(gphcClubPass.passed, true);
  assert.equal(gphcClubPass.usedTwoSittings, true);

  const gphcFloorBreach = evaluateOetRegulatorPass({
    regulator: 'uk_gphc',
    sitting1: { listening: 360, reading: 360, writing: 320, speaking: 350 },
    sitting2: { listening: 290, reading: 330, writing: 360, speaking: 340 },
    deliveryMode: 'venue_paper_or_computer',
  });
  assert.equal(gphcFloorBreach.passed, false);

  // 3. UK GDC: strict single-sitting 350x4 and REJECTS OET@Home
  assert.equal(OET_REGULATOR_PROFILES.uk_gdc.allowTwoSittings, false);
  assert.equal(OET_REGULATOR_PROFILES.uk_gdc.acceptsOetAtHome, false);

  const gdcAtHomeBlocked = evaluateOetRegulatorPass({
    regulator: 'uk_gdc',
    sitting1: { listening: 380, reading: 380, writing: 370, speaking: 380 },
    deliveryMode: 'oet_at_home',
  });
  assert.equal(gdcAtHomeBlocked.passed, false);
  assert.equal(gdcAtHomeBlocked.deliveryBlocked, true);

  const gdcVenuePass = evaluateOetRegulatorPass({
    regulator: 'uk_gdc',
    sitting1: { listening: 360, reading: 360, writing: 350, speaking: 360 },
    deliveryMode: 'venue_paper_or_computer',
  });
  assert.equal(gdcVenuePass.passed, true);

  const gdcTwoSittingRejected = evaluateOetRegulatorPass({
    regulator: 'uk_gdc',
    sitting1: { listening: 360, reading: 360, writing: 330, speaking: 360 },
    sitting2: { listening: 340, reading: 360, writing: 360, speaking: 360 },
    deliveryMode: 'venue_paper_or_computer',
  });
  assert.equal(gdcTwoSittingRejected.passed, false);
});

test('Wave OET-D4 (2): End-to-End 5-Profession Allied Writing Corpus Audit (33 Allied Packets -> 55 Total Writing Packets)', () => {
  const writingSlots = [
    ...Array.from({ length: 10 }, (_, idx) => `o5-l${idx + 1}`),
    'o8-m5',
  ];

  let totalAllFiveCount = 0;
  let alliedCount = 0;
  let dentFdiMatches = 0;
  let pharmStewardshipMatches = 0;
  let physioRehabMatches = 0;

  for (const slotId of writingSlots) {
    for (const prof of ALL_FIVE_PROFESSIONS) {
      const packet =
        slotId === 'o8-m5'
          ? OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m5']
              ?.writingCasePacketByProfession?.[prof]
          : (() => {
              const entry = OET_AUTHORED_LESSONS_BY_ID[slotId];
              assert.ok(entry, `Missing authored lesson ${slotId}`);
              assert.equal(entry.content.clinicalStudio.kind, 'writing_case_notes');
              return entry.content.clinicalStudio.tracks[prof];
            })();

      assert.ok(packet, `Missing writing packet for ${slotId} / ${prof}`);
      totalAllFiveCount += 1;

      if (
        (ALLIED_PROFESSIONS as readonly string[]).includes(prof)
      ) {
        alliedCount += 1;
        assert.equal(packet.profession, prof);
        assert.ok(
          packet.caseNotes.length >= 12,
          `${slotId}/${prof} should have >= 12 case notes, got ${packet.caseNotes.length}`
        );

        const decisions = new Set(packet.caseNotes.map((n) => n.expectedDecision));
        assert.ok(decisions.has('keep'), `${slotId}/${prof} missing keep notes`);
        assert.ok(
          decisions.has('synthesize'),
          `${slotId}/${prof} missing synthesize notes`
        );
        assert.ok(decisions.has('omit'), `${slotId}/${prof} missing omit distractors`);

        assert.ok(
          Array.isArray(packet.serialLabOrVitalRows) &&
            packet.serialLabOrVitalRows.length >= 6,
          `${slotId}/${prof} missing serialLabOrVitalRows`
        );
        assert.ok(
          Array.isArray(packet.shorthandGlossary) &&
            packet.shorthandGlossary.length >= 4,
          `${slotId}/${prof} missing shorthandGlossary`
        );

        const bodyWords = countOetLetterBodyWords(packet.modelGradeALetter);
        assert.ok(
          bodyWords >= 165 && bodyWords <= 210,
          `${slotId}/${prof} bodyWords=${bodyWords} outside 165..210`
        );
        assert.equal(
          bodyWords,
          packet.modelBodyWordCount,
          `${slotId}/${prof} modelBodyWordCount mismatch (${packet.modelBodyWordCount} vs ${bodyWords})`
        );

        const evalResult = buildDeterministicOetWritingEvaluation({
          packet,
          draftText: packet.modelGradeALetter,
        });
        assert.ok(
          evalResult.scaledScore >= 400,
          `${slotId}/${prof} model letter scored ${evalResult.scaledScore} (< 400)`
        );
        assert.equal(
          evalResult.scan.dumpedDistractorBulletIds.length,
          0,
          `${slotId}/${prof} dumped distractors: ${evalResult.scan.dumpedDistractorLabels.join(', ')}`
        );
        assert.equal(
          evalResult.scan.missingEssentialBulletIds.length,
          0,
          `${slotId}/${prof} missing essential notes: ${evalResult.scan.missingEssentialBulletIds.join(', ')}`
        );
        assert.equal(evalResult.scan.bureaucraticCalqueMatches.length, 0);
        assert.equal(evalResult.scan.subjectiveAdjectiveMatches.length, 0);
        assert.equal(evalResult.scan.thirdPersonRecipientAwarenessMatches.length, 0);
        assert.equal(evalResult.scan.unsafeAbbreviationMatches.length, 0);
        assert.equal(evalResult.scan.layJargonMatches.length, 0);
        assert.equal(evalResult.scan.clinicalGrammarSlips.length, 0);

        const corpusText =
          `${packet.caseTitle} ${packet.modelGradeALetter}`.toLowerCase();
        if (prof === 'dentistry' && /\btooth\s+(26|38|45|46)\b|socket/.test(corpusText)) {
          dentFdiMatches += 1;
        }
        if (
          prof === 'pharmacy' &&
          /(pharmacist|warfarin|inr|prednisolone|simvastatin|amoxicillin|blister|ibuprofen)/.test(
            corpusText
          )
        ) {
          pharmStewardshipMatches += 1;
        }
        if (
          prof === 'physiotherapy' &&
          /(physiotherap|rom|mrc|timed up and go|6-minute walk|cauda equina|flexion|afo)/.test(
            corpusText
          )
        ) {
          physioRehabMatches += 1;
        }
      }
    }
  }

  assert.equal(alliedCount, 33, 'Expected exactly 33 allied writing packets');
  assert.equal(totalAllFiveCount, 55, 'Expected 55 total 5-profession writing packets');
  assert.equal(dentFdiMatches, 11, 'All 11 Dentistry writing packets must reflect dental/FDI domain lexicon');
  assert.equal(pharmStewardshipMatches, 11, 'All 11 Pharmacy writing packets must reflect medication stewardship');
  assert.equal(physioRehabMatches, 11, 'All 11 Physiotherapy writing packets must reflect objective rehab lexicon');
});

test('Wave OET-D4 (3): End-to-End 5-Profession Allied Speaking OSCE & Trust-Gated VSP Audit (36 Allied Cards -> 62 Total Cards)', () => {
  let alliedCardsCount = 0;
  let totalFiveProfCardsCount = 0;
  let sdcepInrVerified = false;
  let niceNg197Verified = false;
  let kinesiophobiaVerified = false;

  const verifyAlliedCard = (
    label: string,
    card: NonNullable<
      NonNullable<
        (typeof OET_ARENA_PAPER_SETS_BY_SLOT_ID)['o8-m6']
      >['speakingCardsByProfession']
    >['medicine'][number]
  ) => {
    alliedCardsCount += 1;
    assert.ok(card.exchanges.length >= 3, `${label}: expected >= 3 exchanges`);
    assert.ok(
      card.gatedIceSecrets && card.gatedIceSecrets.length === 2,
      `${label}: expected exactly 2 gatedIceSecrets`
    );

    const [tier1, tier2] = card.gatedIceSecrets;
    assert.ok(
      tier1.trustThreshold >= 0.48 &&
        tier1.trustThreshold < tier2.trustThreshold &&
        tier2.trustThreshold <= 0.8,
      `${label}: invalid trust thresholds ${tier1.trustThreshold} / ${tier2.trustThreshold}`
    );

    // 0% closed-gate leakage check under hostile/jargon/interruption turn
    const initState = createInitialVirtualPatientState(card);
    const hostileStep = advanceVirtualPatientState({
      card,
      state: initState,
      clinicianTranscript: `You must stop complaining about ${tier1.topicProbeKeywords[0] ?? 'this'} and follow orders immediately.`,
      durationSec: 12,
      interruptedPatientAudio: true,
    });
    assert.equal(
      hostileStep.nextState.unlockedSecretIds.length,
      0,
      `${label}: hostile turn unlocked a gated secret`
    );
    const spec = buildSanitizedPatientActorSpec({
      card,
      state: hostileStep.nextState,
      newlyUnlockedSecrets: [],
    });
    const lowerSpec = spec.systemInstruction.toLowerCase();
    for (const secret of card.gatedIceSecrets) {
      const snippet = secret.unlockedDisclosureText
        .trim()
        .toLowerCase()
        .slice(0, 28);
      assert.equal(
        lowerSpec.includes(snippet),
        false,
        `${label}: closed-gate secret leaked into actor spec!`
      );
    }

    // Domain clinical guideline fidelity markers
    const fullCardText = `${card.cardTitle} ${card.candidateBackgroundText} ${card.exchanges.map((e) => e.gradeBPlusClinicianModel).join(' ')}`;
    if (/SDCEP/i.test(fullCardText) && /4\.0|apixaban|warfarin/i.test(fullCardText)) {
      sdcepInrVerified = true;
    }
    if (/NG197/i.test(fullCardText) && /viral/i.test(fullCardText)) {
      niceNg197Verified = true;
    }
    if (/kinesiophobia/i.test(fullCardText) && /good leg up/i.test(fullCardText)) {
      kinesiophobiaVerified = true;
    }

    // Voice benchmark scoring >= 400 and ahpra360Ready: true
    const voiceTurns = card.exchanges.map((ex) => ({
      exchangeId: ex.id,
      transcript: ex.gradeBPlusClinicianModel,
      durationSec: 22,
      inputMode: 'voice' as const,
      phonationRatio: 0.78,
      longPauseCount: 0,
    }));
    const evaluation = buildDeterministicOetSpeakingEvaluation({
      card,
      turns: voiceTurns,
    });
    assert.ok(
      evaluation.scaledScore >= 400,
      `${label}: model voice benchmark scored ${evaluation.scaledScore} (< 400)`
    );
    assert.equal(
      evaluation.ahpra360Ready,
      true,
      `${label}: model voice benchmark must be ahpra360Ready`
    );
  };

  // O6-L1..O6-L10 across all 5 professions (50 cards; 30 allied)
  for (let i = 1; i <= 10; i += 1) {
    const lessonId = `o6-l${i}`;
    const entry = OET_AUTHORED_LESSONS_BY_ID[lessonId];
    assert.ok(entry, `Missing ${lessonId}`);
    assert.equal(entry.content.clinicalStudio.kind, 'speaking_roleplay');
    for (const prof of ALL_FIVE_PROFESSIONS) {
      const card = entry.content.clinicalStudio.tracks[prof];
      assert.ok(card, `Missing OSCE card for ${lessonId}/${prof}`);
      totalFiveProfCardsCount += 1;
      if ((ALLIED_PROFESSIONS as readonly string[]).includes(prof)) {
        verifyAlliedCard(`${lessonId}/${prof}`, card);
      }
    }
  }

  // O8-M2 (2 med), O8-M3 (2 nurs), O8-M6 (2x5 = 10; 6 allied) -> +12 cards in O8 (62 total across O6+O8-M6, 66 with O8-M2/M3)
  const o8m6Speaking = OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m6']?.speakingCardsByProfession;
  assert.ok(o8m6Speaking, 'Missing o8-m6 speakingCardsByProfession');
  for (const prof of ALL_FIVE_PROFESSIONS) {
    const pair = o8m6Speaking[prof];
    assert.ok(pair && pair.length === 2, `Missing o8-m6 pair for ${prof}`);
    totalFiveProfCardsCount += 2;
    if ((ALLIED_PROFESSIONS as readonly string[]).includes(prof)) {
      verifyAlliedCard(`o8-m6/${prof}/c1`, pair[0]);
      verifyAlliedCard(`o8-m6/${prof}/c2`, pair[1]);
    }
  }

  assert.equal(alliedCardsCount, 36, 'Expected 36 allied OSCE cards across O6 + O8-M6');
  assert.ok(totalFiveProfCardsCount >= 60, `Expected >= 60 O6+O8-M6 cards, got ${totalFiveProfCardsCount}`);
  assert.equal(sdcepInrVerified, true, 'Missing SDCEP anticoagulated extraction INR <= 4.0 fidelity');
  assert.equal(niceNg197Verified, true, 'Missing NICE NG197 viral sore-throat fidelity');
  assert.equal(kinesiophobiaVerified, true, 'Missing post-TKR kinesiophobia stair coaching fidelity');
});

test('Wave OET-D4 (4): Migration 0012, 5-Profession Resolver, API Route & Brand/CSS Guardrails', () => {
  // 1. Migration 0012 includes uk_hcpc, uk_gphc, uk_gdc and idempotent constraint check
  const migrationSql = readRepoFile(
    'supabase/migrations/0012_oet_allied_regulators_hcpc_gphc_gdc.sql'
  );
  for (const reg of ['uk_hcpc', 'uk_gphc', 'uk_gdc', 'uk_gmc', 'australia_ahpra']) {
    assert.ok(
      migrationSql.includes(`'${reg}'`),
      `Migration 0012 missing regulator '${reg}'`
    );
  }
  assert.ok(
    migrationSql.includes('pg_constraint') &&
      migrationSql.includes('DROP CONSTRAINT IF EXISTS'),
    'Migration 0012 must drop existing target_regulator CHECK constraint idempotently'
  );

  // 2. Runtime & static check: resolveActiveOetProfession preserves all 5 active professions
  assert.equal(resolveActiveOetProfession('medicine'), 'medicine');
  assert.equal(resolveActiveOetProfession('nursing'), 'nursing');
  assert.equal(resolveActiveOetProfession('pharmacy'), 'pharmacy');
  assert.equal(resolveActiveOetProfession('dentistry'), 'dentistry');
  assert.equal(resolveActiveOetProfession('physiotherapy'), 'physiotherapy');
  assert.equal(resolveActiveOetProfession(undefined, 'pharmacy'), 'pharmacy');
  assert.equal(resolveActiveOetProfession(undefined, 'dentistry'), 'dentistry');
  assert.equal(
    resolveActiveOetProfession(undefined, 'physiotherapy'),
    'physiotherapy'
  );
  assert.equal(resolveActiveOetProfession('unknown_prof', 'dentistry'), 'dentistry');
  assert.equal(resolveActiveOetProfession('unknown_prof'), 'medicine');

  const queriesSrc = readRepoFile('src/lib/oet/queries.ts');
  for (const reg of ['uk_hcpc', 'uk_gphc', 'uk_gdc']) {
    assert.ok(queriesSrc.includes(`'${reg}'`), `queries.ts missing ${reg}`);
  }
  assert.ok(
    queriesSrc.includes('ALLOWED_PROFESSIONS.has(paramVal') &&
      queriesSrc.includes('ALLOWED_PROFESSIONS.has(savedProfession)'),
    'resolveActiveOetProfession must preserve all 5 professions instead of collapsing to medicine'
  );
  assert.equal(
    /service_role/i.test(queriesSrc),
    false,
    'queries.ts must never reference service_role'
  );

  // 3. actions.ts & roleplay-turn/route.ts support all 5 professions, zero service_role, zero client Groq leaks
  const actionsSrc = readRepoFile('src/lib/oet/actions.ts');
  const routeSrc = readRepoFile('src/app/api/oet/roleplay-turn/route.ts');
  for (const prof of ALL_FIVE_PROFESSIONS) {
    assert.ok(actionsSrc.includes(`'${prof}'`), `actions.ts missing ${prof}`);
    assert.ok(routeSrc.includes(`'${prof}'`), `roleplay-turn/route.ts missing ${prof}`);
  }
  assert.equal(/service_role/i.test(actionsSrc), false);
  assert.equal(/service_role/i.test(routeSrc), false);
  assert.ok(
    actionsSrc.includes("'23514'"),
    'updateOetPreferencesAction must gracefully fall back on 23514 if migration 0012 is pending'
  );

  // 4. UI components: zero <h3> heading skips, zero user-facing "Prompt" jargon, zero Groq grader imports
  const uiFiles = [
    'src/components/features/oet/OetHubClient.tsx',
    'src/components/features/oet/OetCaseNoteWritingStudio.tsx',
    'src/components/features/oet/OetClinicalRolePlayStudio.tsx',
    'src/components/features/oet/OetMockSimulatorClient.tsx',
    'src/lib/oet/corpus-allied.ts',
  ];
  for (const relPath of uiFiles) {
    const src = readRepoFile(relPath);
    assert.equal(
      /<h3[\s>]/i.test(src),
      false,
      `${relPath} must not contain <h3> heading skips`
    );
    assert.equal(
      /\bPrompt\b/.test(src),
      false,
      `${relPath} must not contain user-facing "Prompt" jargon`
    );
    assert.equal(
      /groq-grader/.test(src),
      false,
      `${relPath} must never import server-only Groq graders`
    );
  }

  // 5. oet.css balanced braces, >= 12px floor, zero Cobalt/purple hex codes
  const oetCss = readRepoFile('src/app/(student)/oet/oet.css');
  const openBraces = (oetCss.match(/\{/g) ?? []).length;
  const closeBraces = (oetCss.match(/\}/g) ?? []).length;
  assert.equal(
    openBraces,
    closeBraces,
    `oet.css brace mismatch: ${openBraces} { vs ${closeBraces} }`
  );

  const fontSizeMatches = oetCss.match(/font-size:\s*([0-9.]+)(px|rem)/gi) ?? [];
  for (const match of fontSizeMatches) {
    const parts = /([0-9.]+)(px|rem)/i.exec(match);
    if (!parts) continue;
    const value = Number.parseFloat(parts[1]!);
    const unit = parts[2]!.toLowerCase();
    const px = unit === 'rem' ? value * 16 : value;
    assert.ok(px >= 12, `Sub-12px font detected in oet.css: ${match}`);
  }

  const forbiddenCobaltPurpleRe =
    /(#1D4ED8|#2563EB|#3B82F6|#4F46E5|#6366F1|#7C3AED|#8B5CF6|#9333EA|#A855F7|#FAF5FF|#581C87|#D8B4FE|--cobalt-|\bcobalt\b)/i;
  assert.equal(
    forbiddenCobaltPurpleRe.test(oetCss),
    false,
    'Forbidden Cobalt/purple token detected in oet.css'
  );
});
