import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_AUTHORED_LESSONS_BY_ID,
  OET_MODULE_CATALOG,
} from '../src/lib/oet/blueprint.ts';
import {
  buildDeterministicOetSpeakingEvaluation,
  enforceOetSpeakingCeilings,
  scanOetSpeakingConsultation,
} from '../src/lib/oet/speaking-evaluator.ts';
import type {
  OetProfessionRolePlayCard,
  OetSpeakingRolePlayStudioStage,
  OetSpeakingTurnSubmission,
} from '../src/types/oet.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave OET-4 — 9-Criterion Speaking Evaluator, OSCE Role-Play Studio & Complete 44/44 Authored OET Curriculum', () => {
  it('Test 1 — Post-Wave-OET-6 Graduation Contract, Route-Scoped CSS & Server-Only Groq Boundary', () => {
    const clutterFreeEntryFiles = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];

    for (const file of clutterFreeEntryFiles) {
      const src = readRepoFile(file);
      assert.doesNotMatch(
        src,
        /\/oet\b|\bOET\b/,
        `Entry clutter contract violated: ${file} must contain zero unrequested /oet banners`
      );
    }

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsBlock = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:[\s\S]*?\];/
    );
    assert.ok(examsBlock, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    assert.ok(
      examsBlock[0].indexOf("href: '/ielts'") > 0 &&
        examsBlock[0].indexOf("href: '/oet'") >
          examsBlock[0].indexOf("href: '/ielts'"),
      'Topbar EXAMS_DROPDOWN_ITEMS must keep /ielts strictly before /oet'
    );
    assert.doesNotMatch(
      topbar,
      /\/career|\/interviews|\/pte\b|\/duolingo|\/olevel|\/board-prep/i
    );

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.doesNotMatch(
      globalsCss,
      /\.oet-/,
      'globals.css must stay completely free of .oet-* rules'
    );

    const oetCss = readRepoFile('src/app/(student)/oet/oet.css');
    const openBraces = (oetCss.match(/\{/g) || []).length;
    const closeBraces = (oetCss.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'oet.css curly braces must balance');

    const noComments = oetCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const sub12Px = [
      ...noComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g),
    ].filter((m) => m[1] !== undefined && parseFloat(m[1]) < 12);
    const sub12Rem = [
      ...noComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/g),
    ].filter((m) => m[1] !== undefined && parseFloat(m[1]) < 0.75);
    assert.deepEqual(sub12Px, [], 'oet.css must have zero font-size < 12px');
    assert.deepEqual(sub12Rem, [], 'oet.css must have zero font-size < 0.75rem');

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    assert.doesNotMatch(oetCss, forbiddenColorRe);

    const oetSpeakingFiles = [
      'src/components/features/oet/OetClinicalRolePlayStudio.tsx',
      'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/lib/oet/speaking-evaluator.ts',
      'src/lib/oet/corpus-speaking.ts',
      'src/lib/oet/blueprint.ts',
    ];
    for (const file of oetSpeakingFiles) {
      const src = readRepoFile(file);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `${file} must contain zero Cobalt or purple tokens`
      );
      assert.doesNotMatch(
        src,
        /\bPrompt\b/,
        `${file} must contain zero user-facing "Prompt" jargon`
      );
    }

    const rolePlayStudioSrc = readRepoFile(
      'src/components/features/oet/OetClinicalRolePlayStudio.tsx'
    );
    assert.doesNotMatch(
      rolePlayStudioSrc,
      /<h3\b/,
      'OetClinicalRolePlayStudio.tsx must avoid <h3> heading skips'
    );
    assert.doesNotMatch(
      rolePlayStudioSrc,
      /speaking-groq-grader/,
      'Client component OetClinicalRolePlayStudio.tsx must NEVER import server-only speaking-groq-grader.ts'
    );

    const actionsSrc = readRepoFile('src/lib/oet/actions.ts');
    assert.doesNotMatch(
      actionsSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
  });

  it('Test 2 — Calgary-Cambridge Pragmatic Scanner (D3 Compound/Leading Qs, Jargon Leakage vs Lay Gloss, Info-Dump, Authoritarian Commands & Robotic Empathy)', () => {
    const o6l4Studio = OET_AUTHORED_LESSONS_BY_ID['o6-l4']!.content
      .clinicalStudio as OetSpeakingRolePlayStudioStage;
    const afCard = o6l4Studio.tracks.medicine;

    // 1. Compound & Leading Questions (EG-OET-05), Unexplained Jargon (EG-OET-01), Info-Dump >65w without check (EG-OET-07), Imperatives (EG-OET-04), Robotic Empathy (EG-OET-06)
    const flawedTurns: OetSpeakingTurnSubmission[] = [
      {
        exchangeId: afCard.exchanges[0]!.id,
        transcript:
          "Do you have chest pain, dizziness, or breathlessness? You haven't missed your tablets, have you? Don't worry at all, everything will be 100% fine.",
        durationSec: 25,
        inputMode: 'voice',
        phonationRatio: 0.7,
      },
      {
        exchangeId: afCard.exchanges[1]!.id,
        transcript:
          'Your tracing confirmed thromboembolism risk requiring anticoagulant prophylaxis because blood clots can travel upward toward cerebral arteries and cause severe strokes unless daily medication thins blood viscosity steadily over every twenty four hours and prevents haematuria or melaena complications while protecting your cardiovascular circulation continuously across the coming years without pause or hesitation during routine follow up reviews in cardiology clinic while maintaining strict long term pharmacological adherence every single morning and evening.',
        durationSec: 45,
        inputMode: 'voice',
        phonationRatio: 0.68,
      },
      {
        exchangeId: afCard.exchanges[2]!.id,
        transcript:
          'You must stop drinking alcohol immediately and never skip your tablets. Calm down now and follow instructions.',
        durationSec: 20,
        inputMode: 'voice',
        phonationRatio: 0.72,
      },
    ];

    const flawedScan = scanOetSpeakingConsultation(afCard, flawedTurns);
    assert.ok(
      flawedScan.compoundOrLeadingQuestions.length >= 2,
      'Expected >= 2 D3 compound/leading questions detected'
    );
    assert.ok(
      flawedScan.unexplainedJargonMatches.length >= 2,
      'Expected >= 2 unexplained biomedical jargon matches'
    );
    assert.ok(
      flawedScan.monologueInfoDumpTurnIds.includes(afCard.exchanges[1]!.id),
      'Expected > 65-word unchunked monologue to be flagged as info dump'
    );
    assert.ok(
      flawedScan.authoritarianImperativeMatches.length >= 2,
      'Expected >= 2 authoritarian imperative commands detected'
    );
    assert.ok(
      flawedScan.roboticEmpathyMatches.length >= 2,
      'Expected >= 2 robotic/dismissive empathy phrases detected'
    );

    // 2. Jargon WITH plain-English gloss ("which means...") MUST NOT be flagged as unexplained leakage
    const glossedTurn: OetSpeakingTurnSubmission[] = [
      {
        exchangeId: afCard.exchanges[0]!.id,
        transcript:
          'Simply put, thromboembolism, which means a tiny blood clot travelling through the bloodstream, is what we prevent with a gentle blood-thinning tablet. Does that make sense so far?',
        durationSec: 20,
        inputMode: 'voice',
        phonationRatio: 0.75,
      },
    ];
    const glossedScan = scanOetSpeakingConsultation(afCard, glossedTurn);
    assert.deepEqual(
      glossedScan.unexplainedJargonMatches,
      [],
      'Clinical term accompanied by "which means..." lay gloss must NOT be penalized'
    );
    assert.ok(glossedScan.chunkAndCheckCount >= 1);
  });

  it('Test 3 — Non-Compensatory 340 (C+) Clinical & Appropriateness Ceilings, Quiet-Lab Intelligibility Cap & AHPRA 360 Readiness', () => {
    const o6l4Studio = OET_AUTHORED_LESSONS_BY_ID['o6-l4']!.content
      .clinicalStudio as OetSpeakingRolePlayStudioStage;
    const afCard = o6l4Studio.tracks.medicine;

    // 1. Silence / non-attempt scores 0 / Grade E
    const silentEval = buildDeterministicOetSpeakingEvaluation({
      card: afCard,
      turns: [
        {
          exchangeId: afCard.exchanges[0]!.id,
          transcript: 'silent test',
          durationSec: 5,
          inputMode: 'voice',
          phonationRatio: 0.01,
        },
      ],
    });
    assert.equal(silentEval.scaledScore, 0);
    assert.equal(silentEval.grade, 'E');
    assert.equal(silentEval.passed, false);

    // 2. High grammar/fluency paired with unexplained jargon & poor empathy caps at <= 340 (Grade C+)
    const jargonTurns: OetSpeakingTurnSubmission[] = afCard.exchanges.map(
      (ex, idx) => ({
        exchangeId: ex.id,
        transcript:
          idx === 0
            ? 'You have thromboembolism risk and need anticoagulant prophylaxis immediately to prevent haematuria and melaena.'
            : 'You must take every dose strictly and calm down now because there is nothing to worry about.',
        durationSec: 25,
        inputMode: 'voice',
        phonationRatio: 0.72,
      })
    );
    const jargonTelemetry = scanOetSpeakingConsultation(afCard, jargonTurns);
    const enforcedJargon = enforceOetSpeakingCeilings({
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
      telemetry: jargonTelemetry,
      passScaledScore: 350,
    });
    assert.ok(enforcedJargon.criteriaScores.linguistic.appropriateness <= 3);
    assert.ok(enforcedJargon.scaledScore <= 340);
    assert.equal(enforcedJargon.grade, 'C+');
    assert.equal(enforcedJargon.passed, false);
    assert.ok(
      enforcedJargon.triggeredErrorGenomeIds.includes('eg_oet_01_jargon_leakage')
    );

    // 3. Quiet-Lab typed mode caps Intelligibility <= 4 and emits live-voice verification alert
    const typedModelTurns: OetSpeakingTurnSubmission[] = afCard.exchanges.map(
      (ex) => ({
        exchangeId: ex.id,
        transcript: ex.gradeBPlusClinicianModel,
        durationSec: 0,
        inputMode: 'typed_quiet_lab',
      })
    );
    const quietLabEval = buildDeterministicOetSpeakingEvaluation({
      card: afCard,
      turns: typedModelTurns,
      passScaledScore: 350,
    });
    assert.ok(quietLabEval.criteriaScores.linguistic.intelligibility <= 4);
    assert.ok(
      quietLabEval.ceilingAlerts.some((a) => /Quiet-Lab typed mode/i.test(a))
    );

    // 4. Strong live-voice patient-centered turns clear GMC 350+ and AHPRA 360+
    const voiceModelTurns: OetSpeakingTurnSubmission[] = afCard.exchanges.map(
      (ex) => ({
        exchangeId: ex.id,
        transcript: ex.gradeBPlusClinicianModel,
        durationSec: 30,
        inputMode: 'voice',
        phonationRatio: 0.72,
        longPauseCount: 0,
      })
    );
    const voiceEval = buildDeterministicOetSpeakingEvaluation({
      card: afCard,
      turns: voiceModelTurns,
      passScaledScore: 350,
    });
    assert.ok(voiceEval.scaledScore >= 360);
    assert.equal(voiceEval.passed, true);
    assert.equal(voiceEval.gmc350Ready, true);
    assert.equal(voiceEval.ahpra360Ready, true);
  });

  it('Test 4 — Complete 44/44 Authored Clinical Skill Curriculum & All 20 O6 Medicine/Nursing OSCE Role-Play Benchmarks', () => {
    assert.equal(
      Object.keys(OET_AUTHORED_LESSONS_BY_ID).length,
      44,
      'Expected all 44 skill lessons authored (O1: 4 + O2: 6 + O3: 6 + O4: 8 + O5: 10 + O6: 10)'
    );

    // Zero 'upcoming' lessons remaining across O1..O6!
    const skillModules = OET_MODULE_CATALOG.filter((m) => Boolean(m.lessons));
    assert.equal(skillModules.length, 6);
    for (const mod of skillModules) {
      for (const slot of mod.lessons ?? []) {
        assert.equal(
          slot.contentStatus,
          'authored',
          `Expected ${slot.id} in ${mod.code} to have contentStatus === authored`
        );
        assert.ok(
          OET_AUTHORED_LESSONS_BY_ID[slot.id],
          `Missing authored lesson payload for ${slot.id}`
        );
      }
    }

    let verifiedOsceCards = 0;
    let sawFemalePatient = false;
    let sawMalePatient = false;

    for (let i = 1; i <= 10; i += 1) {
      const lessonId = `o6-l${i}`;
      const entry = OET_AUTHORED_LESSONS_BY_ID[lessonId];
      assert.ok(entry, `Missing authored O6 lesson: ${lessonId}`);
      assert.match(
        entry.content.wardBriefing.urduBriefingGloss,
        /[\u0600-\u06FF]/
      );
      assert.match(
        entry.content.pragmaticShift.urduContrastiveNote,
        /[\u0600-\u06FF]/
      );
      assert.equal(entry.content.triageSprint.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);

      const studio = entry.content.clinicalStudio;
      assert.equal(studio.kind, 'speaking_roleplay');
      if (studio.kind !== 'speaking_roleplay') continue;

      assert.equal(studio.prepTimeSeconds, 180);
      assert.equal(studio.rolePlayTimeSeconds, 300);
      assert.equal(studio.passScaledScore, 350);

      for (const profession of ['medicine', 'nursing'] as const) {
        const card: OetProfessionRolePlayCard = studio.tracks[profession];
        assert.equal(card.profession, profession);
        assert.ok(
          card.exchanges.length >= 3,
          `${lessonId}:${profession} must have >= 3 exchanges`
        );
        if (lessonId === 'o6-l10') {
          assert.equal(card.exchanges.length, 4);
        }
        assert.ok(
          card.interlocutorSecretBrief.trim().length >= 40,
          `${lessonId}:${profession} must include a rich interlocutorSecretBrief for 2-Up Co-Op`
        );
        assert.ok(
          card.candidateTaskBullets.length >= 4,
          `${lessonId}:${profession} must have >= 4 candidateTaskBullets`
        );
        if (card.patientGender === 'female') sawFemalePatient = true;
        if (card.patientGender === 'male') sawMalePatient = true;

        const modelTurns: OetSpeakingTurnSubmission[] = card.exchanges.map(
          (ex) => ({
            exchangeId: ex.id,
            transcript: ex.gradeBPlusClinicianModel,
            durationSec: 28,
            inputMode: 'voice',
            phonationRatio: 0.72,
            longPauseCount: 0,
          })
        );

        const evaluation = buildDeterministicOetSpeakingEvaluation({
          card,
          turns: modelTurns,
          passScaledScore: studio.passScaledScore,
        });
        assert.ok(
          evaluation.scaledScore >= 400,
          `${lessonId}:${profession} model consultation scored ${evaluation.scaledScore} (< 400)`
        );
        assert.equal(evaluation.passed, true);
        assert.equal(evaluation.gmc350Ready, true);
        assert.equal(evaluation.ahpra360Ready, true);
        assert.deepEqual(evaluation.telemetry.compoundOrLeadingQuestions, []);
        assert.deepEqual(evaluation.telemetry.unexplainedJargonMatches, []);
        assert.deepEqual(evaluation.telemetry.monologueInfoDumpTurnIds, []);
        assert.deepEqual(evaluation.telemetry.authoritarianImperativeMatches, []);
        assert.deepEqual(evaluation.telemetry.roboticEmpathyMatches, []);

        verifiedOsceCards += 1;
      }
    }

    assert.equal(verifiedOsceCards, 20);
    assert.equal(sawFemalePatient, true, 'O6 must include female patient personas');
    assert.equal(sawMalePatient, true, 'O6 must include male patient personas');
  });
});
