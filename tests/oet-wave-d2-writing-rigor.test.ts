import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/oet/blueprint.ts';
import {
  mapOetScoreToGrade,
  mapWritingCriteriaToOetScaledScore,
} from '../src/lib/oet/score-math.ts';
import {
  buildDeterministicOetWritingEvaluation,
  countOetLetterBodyWords,
  enforceOetWritingCeilings,
  evaluateOetBlindAssessorCalibration,
  evaluateOetRedlineSurgery,
  scanOetClinicalLetterDraft,
} from '../src/lib/oet/writing-evaluator.ts';
import {
  OET_BLIND_CALIBRATION_ANCHORS,
  OET_REDLINE_SURGERY_BY_LESSON_ID,
} from '../src/lib/oet/writing-rigor-corpus.ts';
import type {
  OetProfessionWritingCasePacket,
  OetWritingCaseNotesStudioStage,
} from '../src/types/oet.ts';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Wave OET-D2 — Telegraphic Hospital Charts, CBLA Trap Linters, Redline Surgery & Blind Assessor Lab', () => {
  it('Test 1 — CBLA Graded-Booklet Linter Upgrades (Bureaucratic Calques, Subjective Labels & 3rd-Person Known-GP Trap)', () => {
    const o5l1Studio = OET_AUTHORED_LESSONS_BY_ID['o5-l1']!.content
      .clinicalStudio as OetWritingCaseNotesStudioStage;
    const medPacket = o5l1Studio.tracks.medicine;

    // 1. Bureaucratic calques ("Kindly do the needful", "for the same", "revert back")
    const calqueLetter = medPacket.modelGradeALetter.replace(
      'I would greatly appreciate your urgent review for serial troponin testing and consideration of coronary angiography.',
      'Please arrange serial troponin testing and coronary angiography for the same. Kindly do the needful and revert back promptly.'
    );
    const calqueScan = scanOetClinicalLetterDraft(medPacket, calqueLetter);
    assert.ok(
      calqueScan.bureaucraticCalqueMatches.length >= 3,
      `Expected >= 3 bureaucratic calques, got ${calqueScan.bureaucraticCalqueMatches.join(', ')}`
    );
    const calqueEnforced = enforceOetWritingCeilings({
      packet: medPacket,
      rawScores: {
        purpose: 3,
        content: 7,
        conciseness_clarity: 7,
        genre_style: 7,
        organisation_layout: 7,
        language: 7,
      },
      scan: calqueScan,
    });
    assert.ok(
      calqueEnforced.criteriaScores.genre_style <= 4,
      'Bureaucratic calques must cap genre_style <= 4'
    );
    assert.ok(
      calqueEnforced.triggeredErrorGenomeIds.includes(
        'eg_oet_04_direct_imperative_advice'
      )
    );

    // 2. Subjective personality adjectives ("pleasant gentleman", "lovely patient")
    const subjectiveLetter = medPacket.modelGradeALetter
      .replace(
        'refer Mr. Tariq Mahmood',
        'refer Mr. Tariq Mahmood, a pleasant gentleman,'
      )
      .replace('Mr. Mahmood has developed', 'this lovely patient has developed');
    const subjectiveScan = scanOetClinicalLetterDraft(
      medPacket,
      subjectiveLetter
    );
    assert.ok(
      subjectiveScan.subjectiveAdjectiveMatches.length >= 2,
      `Expected >= 2 subjective adjectives, got ${subjectiveScan.subjectiveAdjectiveMatches.join(', ')}`
    );
    assert.ok(
      subjectiveScan.liveWarnings.some((w) =>
        w.includes("Avoid subjective personality labels like 'pleasant'")
      )
    );

    // 3. Third-person Known-GP Recipient Awareness Trap on o5-l5 (known_clinician)
    const o5l5Studio = OET_AUTHORED_LESSONS_BY_ID['o5-l5']!.content
      .clinicalStudio as OetWritingCaseNotesStudioStage;
    const knownGpPacket = o5l5Studio.tracks.medicine;
    assert.equal(knownGpPacket.recipientAudience, 'known_clinician');

    const thirdPersonGpLetter = knownGpPacket.modelGradeALetter.replace(
      'I would be grateful if you could pause automated repeat methotrexate prescriptions',
      'Her GP prescribed methotrexate previously, so please tell her family doctor to pause automated repeat methotrexate prescriptions'
    );
    const thirdPersonScan = scanOetClinicalLetterDraft(
      knownGpPacket,
      thirdPersonGpLetter
    );
    assert.ok(
      thirdPersonScan.thirdPersonRecipientAwarenessMatches.length >= 2,
      `Expected >= 2 3rd-person GP slips, got ${thirdPersonScan.thirdPersonRecipientAwarenessMatches.join(', ')}`
    );
    const thirdPersonEnforced = enforceOetWritingCeilings({
      packet: knownGpPacket,
      rawScores: {
        purpose: 3,
        content: 7,
        conciseness_clarity: 7,
        genre_style: 7,
        organisation_layout: 7,
        language: 7,
      },
      scan: thirdPersonScan,
    });
    assert.ok(thirdPersonEnforced.criteriaScores.genre_style <= 4);
    assert.ok(thirdPersonEnforced.criteriaScores.conciseness_clarity <= 4);

    // Confirm direct second-person phrasing ("you prescribed") passes cleanly
    const directSecondPersonLetter = knownGpPacket.modelGradeALetter.replace(
      'Today I suspended oral methotrexate 15 mg weekly',
      'Today I suspended the oral methotrexate 15 mg weekly that you prescribed'
    );
    const directScan = scanOetClinicalLetterDraft(
      knownGpPacket,
      directSecondPersonLetter
    );
    assert.deepEqual(directScan.thirdPersonRecipientAwarenessMatches, []);
  });

  it('Test 2 — Authentic 32–38 Entry Telegraphic Hospital Charts & Regression-Free Grade A Model Letters (22/22)', () => {
    const capstonePackets: Array<{
      label: string;
      packet: OetProfessionWritingCasePacket;
    }> = [];

    const allTwentyTwoPackets: Array<{
      label: string;
      packet: OetProfessionWritingCasePacket;
    }> = [];

    for (let i = 1; i <= 10; i += 1) {
      const lessonId = `o5-l${i}`;
      const studio = OET_AUTHORED_LESSONS_BY_ID[lessonId]!.content
        .clinicalStudio as OetWritingCaseNotesStudioStage;
      for (const prof of ['medicine', 'nursing'] as const) {
        const packet = studio.tracks[prof];
        allTwentyTwoPackets.push({ label: `${lessonId}:${prof}`, packet });
        if (lessonId === 'o5-l2' || lessonId === 'o5-l9' || lessonId === 'o5-l10') {
          capstonePackets.push({ label: `${lessonId}:${prof}`, packet });
        }
      }
    }

    const o8m5 = OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m5']!;
    assert.ok(o8m5.writingCasePacketByProfession);
    for (const prof of ['medicine', 'nursing'] as const) {
      const packet = o8m5.writingCasePacketByProfession[prof];
      allTwentyTwoPackets.push({ label: `o8-m5:${prof}`, packet });
      capstonePackets.push({ label: `o8-m5:${prof}`, packet });
    }

    assert.equal(allTwentyTwoPackets.length, 22);
    assert.equal(capstonePackets.length, 8);

    // All 8 capstone packets must contain >= 32 raw chart entries + shorthand glossary
    for (const { label, packet } of capstonePackets) {
      const rowsCount = packet.serialLabOrVitalRows?.length ?? 0;
      const totalRawEntries = packet.caseNotes.length + rowsCount;
      assert.ok(
        totalRawEntries >= 32,
        `${label} must have >= 32 total raw chart entries (got ${totalRawEntries})`
      );
      assert.ok(
        packet.caseNotes.length >= 20,
        `${label} must have >= 20 telegraphic case notes (got ${packet.caseNotes.length})`
      );
      assert.ok(
        rowsCount >= 12,
        `${label} must have >= 12 serial vitals/lab rows (got ${rowsCount})`
      );
      assert.ok(
        (packet.shorthandGlossary?.length ?? 0) >= 6,
        `${label} must populate shorthandGlossary`
      );
    }

    // All 22 model letters must score >= 400 with zero CBLA false positives
    for (const { label, packet } of allTwentyTwoPackets) {
      assert.ok(
        (packet.serialLabOrVitalRows?.length ?? 0) >= 8,
        `${label} must include >= 8 serialLabOrVitalRows`
      );
      assert.ok(
        (packet.shorthandGlossary?.length ?? 0) >= 6,
        `${label} must include >= 6 shorthandGlossary entries`
      );

      const ev = buildDeterministicOetWritingEvaluation({
        packet,
        draftText: packet.modelGradeALetter,
      });
      assert.ok(
        ev.scaledScore >= 400,
        `${label} model letter regressed below 400 (got ${ev.scaledScore})`
      );
      assert.deepEqual(
        ev.scan.bureaucraticCalqueMatches,
        [],
        `${label} model letter triggered bureaucraticCalqueMatches`
      );
      assert.deepEqual(
        ev.scan.subjectiveAdjectiveMatches,
        [],
        `${label} model letter triggered subjectiveAdjectiveMatches`
      );
      assert.deepEqual(
        ev.scan.thirdPersonRecipientAwarenessMatches,
        [],
        `${label} model letter triggered thirdPersonRecipientAwarenessMatches`
      );
      assert.deepEqual(
        ev.scan.dumpedDistractorBulletIds,
        [],
        `${label} model letter dumped distractors`
      );
      assert.deepEqual(
        ev.scan.missingEssentialBulletIds,
        [],
        `${label} model letter missed essential bullets`
      );
    }
  });

  it('Test 3 — Redline Surgery (310 C+ -> 450 A) Engine & All 10 Lesson Surgery Benchmarks', () => {
    let medCount = 0;
    let nurCount = 0;

    for (let i = 1; i <= 10; i += 1) {
      const lessonId = `o5-l${i}`;
      const challenge = OET_REDLINE_SURGERY_BY_LESSON_ID[lessonId];
      assert.ok(challenge, `Missing Redline Surgery challenge for ${lessonId}`);
      assert.equal(challenge.lessonId, lessonId);

      if (challenge.profession === 'medicine') medCount += 1;
      else nurCount += 1;

      const studio = OET_AUTHORED_LESSONS_BY_ID[lessonId]!.content
        .clinicalStudio as OetWritingCaseNotesStudioStage;
      const packet = studio.tracks[challenge.profession];

      // Flawed baseline draft must fail surgery with >= 4 defects & <= 340 C+
      const flawedEval = evaluateOetRedlineSurgery({
        packet,
        challenge,
        editedDraftText: challenge.flawedDraftText,
      });
      assert.equal(
        flawedEval.passedSurgery,
        false,
        `${lessonId} flawed draft must fail surgery`
      );
      assert.ok(
        flawedEval.remainingDefects.length >= 4,
        `${lessonId} flawed draft must embed >= 4 remaining defects (got ${flawedEval.remainingDefects.length})`
      );
      assert.ok(
        flawedEval.upgradedWritingEvaluation.scaledScore <= 340,
        `${lessonId} flawed draft must score <= 340 (got ${flawedEval.upgradedWritingEvaluation.scaledScore})`
      );
      assert.ok(
        flawedEval.bodyWordCount >= 245 && flawedEval.bodyWordCount <= 275,
        `${lessonId} flawed draft body words (${flawedEval.bodyWordCount}) must sit in 245..275`
      );

      // Corresponding Grade A model letter must cleanly pass surgery
      const modelEval = evaluateOetRedlineSurgery({
        packet,
        challenge,
        editedDraftText: packet.modelGradeALetter,
      });
      assert.equal(
        modelEval.passedSurgery,
        true,
        `${lessonId} model letter must pass Redline Surgery`
      );
      assert.equal(modelEval.remainingDefects.length, 0);
      assert.equal(modelEval.missingClinicalFacts.length, 0);
      assert.equal(modelEval.withinWordBudget, true);
      assert.ok(modelEval.upgradedWritingEvaluation.scaledScore >= 400);
    }

    assert.equal(medCount, 5, 'Redline Surgery must cover 5 Medicine lessons');
    assert.equal(nurCount, 5, 'Redline Surgery must cover 5 Nursing lessons');
  });

  it('Test 4 — Blind OET Assessor Rubric Calibration Lab (JOS-c Self-Monitoring & Inflation Bias Detection)', () => {
    assert.equal(OET_BLIND_CALIBRATION_ANCHORS.length, 6);

    const medAnchors = OET_BLIND_CALIBRATION_ANCHORS.filter(
      (a) => a.profession === 'medicine'
    );
    const nurAnchors = OET_BLIND_CALIBRATION_ANCHORS.filter(
      (a) => a.profession === 'nursing'
    );
    assert.equal(medAnchors.length, 3);
    assert.equal(nurAnchors.length, 3);

    const grades = new Set(
      OET_BLIND_CALIBRATION_ANCHORS.map((a) => a.officialGrade)
    );
    assert.ok(grades.has('C+') && grades.has('B') && grades.has('A'));

    for (const anchor of OET_BLIND_CALIBRATION_ANCHORS) {
      assert.equal(anchor.josPredictiveOptions.length, 3);
      assert.ok(anchor.josPredictiveOptions.includes(anchor.josCorrectOption));
      assert.ok(countOetLetterBodyWords(anchor.candidateLetterText) >= 140);

      const expectedScaled = mapWritingCriteriaToOetScaledScore(
        anchor.officialScores
      );
      assert.equal(
        anchor.officialScaledScore,
        expectedScaled,
        `${anchor.id} officialScaledScore must match mapWritingCriteriaToOetScaledScore`
      );
      assert.equal(
        anchor.officialGrade,
        mapOetScoreToGrade(anchor.officialScaledScore)
      );

      // Exact official rating yields 100% calibrated assessor
      const exactRes = evaluateOetBlindAssessorCalibration({
        anchor,
        selectedJosOption: anchor.josCorrectOption,
        userScores: anchor.officialScores,
      });
      assert.equal(exactRes.calibrated, true);
      assert.equal(exactRes.josCueCorrect, true);
      assert.equal(exactRes.purposeExactMatch, true);
      assert.equal(exactRes.meanAbsoluteCriterionError, 0);
      assert.equal(exactRes.calibrationAccuracyPct, 100);
      assert.equal(exactRes.inflationBiasLabel, 'well_calibrated');
    }

    // Over-scoring a 310 C+ script at 6/7 triggers over_generous_inflation
    const anchor310 = OET_BLIND_CALIBRATION_ANCHORS.find(
      (a) => a.officialScaledScore === 310
    )!;
    const inflatedRes = evaluateOetBlindAssessorCalibration({
      anchor: anchor310,
      selectedJosOption: anchor310.josCorrectOption,
      userScores: {
        purpose: 3,
        content: 6,
        conciseness_clarity: 6,
        genre_style: 6,
        organisation_layout: 6,
        language: 6,
      },
    });
    assert.equal(inflatedRes.calibrated, false);
    assert.equal(inflatedRes.purposeExactMatch, false);
    assert.equal(inflatedRes.inflationBiasLabel, 'over_generous_inflation');

    // Under-scoring a 470 A script at 2/7 triggers over_strict
    const anchor470 = OET_BLIND_CALIBRATION_ANCHORS.find(
      (a) => a.officialScaledScore === 470
    )!;
    const strictRes = evaluateOetBlindAssessorCalibration({
      anchor: anchor470,
      selectedJosOption: anchor470.josCorrectOption,
      userScores: {
        purpose: 1,
        content: 3,
        conciseness_clarity: 3,
        genre_style: 3,
        organisation_layout: 3,
        language: 3,
      },
    });
    assert.equal(strictRes.calibrated, false);
    assert.equal(strictRes.inflationBiasLabel, 'over_strict');
  });

  it('Test 5 — UI, CSS, Server-Only Groq Boundary & Architecture Guardrails', () => {
    const oetCss = readProjectFile('src/app/(student)/oet/oet.css');
    const opens = (oetCss.match(/\{/g) ?? []).length;
    const closes = (oetCss.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, 'oet.css curly braces must balance');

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

    const checkedFiles = [
      'src/types/oet.ts',
      'src/lib/oet/writing-rigor-corpus.ts',
      'src/lib/oet/writing-evaluator.ts',
      'src/lib/oet/corpus-writing.ts',
      'src/lib/oet/corpus-dossiers-arena.ts',
      'src/lib/oet/actions.ts',
      'src/components/features/oet/OetCaseNoteWritingStudio.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/app/(student)/oet/oet.css',
    ];
    for (const file of checkedFiles) {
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

    const studioUi = readProjectFile(
      'src/components/features/oet/OetCaseNoteWritingStudio.tsx'
    );
    assert.doesNotMatch(studioUi, /<h3\b/i);
    assert.doesNotMatch(studioUi, /writing-groq-grader/);
    assert.ok(studioUi.includes('Exam-Strict 5m No-Pen Lock'));
    assert.ok(studioUi.includes('Redline Surgery'));
    assert.ok(studioUi.includes('Blind OET Assessor Lab'));
    assert.ok(studioUi.includes('Serial Vitals &amp; Pathology Trend Chart'));
    assert.ok(studioUi.includes('Ward Shorthand Key'));
    assert.ok(studioUi.includes('submitOetRedlineSurgeryAction'));

    const hubUi = readProjectFile('src/components/features/oet/OetHubClient.tsx');
    assert.doesNotMatch(hubUi, /<h3\b/i);
    assert.ok(hubUi.includes('REDLINE SURGERY'));

    const actionsSrc = readProjectFile('src/lib/oet/actions.ts');
    assert.doesNotMatch(
      actionsSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY|service_role/
    );
    assert.ok(actionsSrc.includes('export async function submitOetRedlineSurgeryAction'));
  });
});
