import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_AUTHORED_LESSONS_BY_ID,
  OET_MODULE_CATALOG,
} from '../src/lib/oet/blueprint.ts';
import {
  buildDeterministicOetWritingEvaluation,
  countOetLetterBodyWords,
  evaluateOetCaseNoteTriage,
  extractOetLetterBody,
  scanOetClinicalLetterDraft,
} from '../src/lib/oet/writing-evaluator.ts';
import type {
  OetCaseNoteTriageDecision,
  OetProfessionWritingCasePacket,
  OetWritingCaseNotesStudioStage,
} from '../src/types/oet.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave OET-3 — Case-Note Triage, 6-Criterion Clinical Writing Evaluator & 10 Authored O5 Lessons (20 Packets)', () => {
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

    const oetWritingFiles = [
      'src/components/features/oet/OetCaseNoteWritingStudio.tsx',
      'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/lib/oet/writing-evaluator.ts',
      'src/lib/oet/corpus-writing.ts',
      'src/lib/oet/blueprint.ts',
    ];
    for (const file of oetWritingFiles) {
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

    const writingStudioSrc = readRepoFile(
      'src/components/features/oet/OetCaseNoteWritingStudio.tsx'
    );
    assert.doesNotMatch(
      writingStudioSrc,
      /<h3\b/,
      'OetCaseNoteWritingStudio.tsx must avoid <h3> heading skips'
    );
    assert.doesNotMatch(
      writingStudioSrc,
      /writing-groq-grader/,
      'Client component OetCaseNoteWritingStudio.tsx must NEVER import server-only writing-groq-grader.ts'
    );

    const actionsSrc = readRepoFile('src/lib/oet/actions.ts');
    const queriesSrc = readRepoFile('src/lib/oet/queries.ts');
    assert.doesNotMatch(
      actionsSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
    assert.doesNotMatch(
      queriesSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
  });

  it('Test 2 — Official OET Body-Word Counter & Subtraction-First Case-Note Triage', () => {
    const sampleFullLetter = [
      'Dr. Claire Henderson',
      'Consultant Cardiologist',
      'Rapid Access Chest Pain Clinic',
      '140 Victoria Road',
      '',
      '14 May 2026',
      '',
      'Dear Dr. Henderson,',
      '',
      'Re: Mr. Tariq Mahmood, DOB: 14/05/1968',
      '',
      'I am writing to refer Mr. Tariq Mahmood urgently for cardiology review.',
      '',
      'He has experienced worsening chest pain at rest over two days.',
      '',
      'Yours sincerely,',
      '',
      'Dr. Bilal Qureshi',
      'General Practitioner',
    ].join('\n');

    const extracted = extractOetLetterBody(sampleFullLetter);
    assert.equal(extracted.hasSalutation, true);
    assert.equal(extracted.hasReferenceLine, true);
    assert.equal(extracted.hasSignOff, true);
    assert.equal(extracted.bodyParagraphs.length, 2);
    // Paragraph 1 = 12 words, Paragraph 2 = 11 words -> strictly 23 body words
    assert.equal(extracted.bodyWordCount, 23);
    assert.equal(countOetLetterBodyWords(sampleFullLetter), 23);
    assert.ok(extracted.totalRawWordCount > extracted.bodyWordCount);

    // Body-only paste (no salutation/header/sign-off) counts body paragraphs directly
    const bodyOnly =
      'I am writing to refer Mr. Tariq Mahmood urgently for cardiology review.\n\nHe has experienced worsening chest pain at rest over two days.';
    const bodyOnlyExtract = extractOetLetterBody(bodyOnly);
    assert.equal(bodyOnlyExtract.hasSalutation, false);
    assert.equal(bodyOnlyExtract.hasSignOff, false);
    assert.equal(bodyOnlyExtract.bodyWordCount, 23);

    // Interactive case-note triage evaluation catches missed keeps & kept omits
    const o5l1Studio = OET_AUTHORED_LESSONS_BY_ID['o5-l1']!.content
      .clinicalStudio as OetWritingCaseNotesStudioStage;
    const medPacket = o5l1Studio.tracks.medicine;
    const flawedDecisions: Record<string, OetCaseNoteTriageDecision> = {};
    for (const bullet of medPacket.caseNotes) {
      flawedDecisions[bullet.id] = bullet.expectedDecision;
    }
    const firstKeep = medPacket.caseNotes.find(
      (b) => b.expectedDecision === 'keep'
    )!;
    const firstOmit = medPacket.caseNotes.find(
      (b) => b.expectedDecision === 'omit'
    )!;
    flawedDecisions[firstKeep.id] = 'omit';
    flawedDecisions[firstOmit.id] = 'keep';

    const triageEval = evaluateOetCaseNoteTriage(medPacket, flawedDecisions);
    assert.equal(triageEval.totalBullets, medPacket.caseNotes.length);
    assert.equal(triageEval.correctCount, medPacket.caseNotes.length - 2);
    assert.deepEqual(triageEval.missedEssentialIds, [firstKeep.id]);
    assert.deepEqual(triageEval.dumpedDistractorIds, [firstOmit.id]);
  });

  it('Test 3 — Non-Compensatory 340 (C+) Purpose Ceiling, Distractor Dumping, Lay Jargon & Unsafe Abbreviation Linter', () => {
    const o5l1Studio = OET_AUTHORED_LESSONS_BY_ID['o5-l1']!.content
      .clinicalStudio as OetWritingCaseNotesStudioStage;
    const medPacket = o5l1Studio.tracks.medicine;

    // 1. Blank / gibberish submission scores 0 / Grade E
    const gibberishEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: 'asdfgh sdfds xxxxx zxcvb qwerty',
    });
    assert.equal(gibberishEval.scaledScore, 0);
    assert.equal(gibberishEval.grade, 'E');
    assert.equal(gibberishEval.passed, false);

    // 2. Buried Purpose in Paragraph 4 triggers Purpose <= 1 and 340 (C+) non-compensatory ceiling
    const buriedPurposeLetter = `Dr. Claire Henderson
Consultant Cardiologist
St. Jude Teaching Hospital

14 May 2026

Dear Dr. Henderson,

Re: Mr. Tariq Mahmood, DOB: 14/05/1968

Mr. Tariq Mahmood is a 58-year-old gentleman who has attended our practice for several years and lives locally with his family. He has a background of hypertension, type 2 diabetes mellitus, and elevated LDL cholesterol (3.4 mmol/L) alongside a 25 pack-year smoking history and a family history of premature heart disease.

Over the past three weeks, he has developed central crushing chest pain radiating to the left jaw, progressing to two resting attacks over the past 48 hours with mild diaphoresis and exertional shortness of breath partially relieved by sublingual glyceryl trinitrate spray.

On examination today, his blood pressure was 154/92 mmHg and heart rate 88 bpm, with 1 mm ST-segment depression in leads V4 to V6 on ECG. He was given aspirin 300 mg orally today and advised to seek emergency care if pain recurs. His regular medications are ramipril 5 mg once daily, metformin 1000 mg twice daily, and atorvastatin 40 mg nightly.

Therefore, I am writing to refer him urgently for cardiology assessment, serial troponin testing, and coronary angiography for suspected unstable angina.

Yours sincerely,

Dr. Bilal Qureshi`;

    const buriedEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: buriedPurposeLetter,
    });
    assert.equal(buriedEval.scan.buriedOrMissingPurpose, true);
    assert.ok(buriedEval.criteriaScores.purpose <= 1);
    assert.ok(buriedEval.scaledScore <= 340);
    assert.equal(buriedEval.grade, 'C+');
    assert.equal(buriedEval.passed, false);
    assert.ok(
      buriedEval.triggeredErrorGenomeIds.includes(
        'eg_oet_03_buried_letter_purpose'
      )
    );

    // 3. Dumping >= 2 omitted distractors + bloated length caps Conciseness & Clarity <= 4
    const distractorDumpedLetter = medPacket.modelGradeALetter.replace(
      'I would greatly appreciate your urgent review',
      'He also underwent a childhood tonsillectomy aged nine, a right inguinal hernia repair in 2006, works as a chartered accountant whose son moved to Dubai, and completed his seasonal influenza vaccination and normal dental check-up last month. I would greatly appreciate your urgent review'
    );
    const dumpedEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: distractorDumpedLetter,
    });
    assert.ok(dumpedEval.scan.dumpedDistractorBulletIds.length >= 2);
    assert.ok(dumpedEval.criteriaScores.conciseness_clarity <= 4);
    assert.ok(
      dumpedEval.triggeredErrorGenomeIds.includes(
        'eg_oet_02_chronological_case_dump'
      )
    );

    // 4. Chronological date-diary prose caps Organisation & Layout <= 4
    const diaryLetter = `Dear Dr. Henderson,

Re: Mr. Tariq Mahmood

I am writing to refer Mr. Mahmood urgently for cardiology assessment of unstable angina.

On 01/05/2026 he walked briskly and felt mild central crushing chest pain radiating to his left jaw. On 08/05/2026 he used glyceryl trinitrate spray for exertional shortness of breath. On 12/05/2026 he had resting pain with mild diaphoresis. On 14/05/2026 his BP was 154/92 mmHg with ST-segment depression in V4 to V6 and he took aspirin 300 mg.

He has hypertension, diabetes, high LDL 3.4 mmol/L, smoking history, and takes ramipril, metformin, and atorvastatin. Please arrange serial troponin and angiography urgently.

Yours sincerely,

Dr. Bilal Qureshi`;
    const diaryEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: diaryLetter,
    });
    assert.equal(diaryEval.scan.hasChronologicalDiaryTrap, true);
    assert.ok(diaryEval.criteriaScores.organisation_layout <= 4);

    // 5. Biomedical jargon on o5-l6 lay patient/carer letter triggers EG-OET-01 & caps Genre & Style <= 4
    const o5l6Studio = OET_AUTHORED_LESSONS_BY_ID['o5-l6']!.content
      .clinicalStudio as OetWritingCaseNotesStudioStage;
    const layMedPacket = o5l6Studio.tracks.medicine;
    const jargonLayLetter = layMedPacket.modelGradeALetter.replace(
      'simple fever fits are common in toddlers',
      'simple febrile convulsion episodes with pyrexia and post-ictal lethargy require antipyretic analgesia prn'
    );
    const jargonEval = buildDeterministicOetWritingEvaluation({
      packet: layMedPacket,
      draftText: jargonLayLetter,
    });
    assert.ok(jargonEval.scan.layJargonMatches.length >= 2);
    assert.ok(jargonEval.criteriaScores.genre_style <= 4);
    assert.ok(
      jargonEval.triggeredErrorGenomeIds.includes('eg_oet_01_jargon_leakage')
    );

    // 6. Unsafe pharmacology abbreviations (5.0 mg, .5 mg, q.d.) trigger EG-OET-09
    const unsafeMedLetter = medPacket.modelGradeALetter.replace(
      'ramipril 5 mg once daily',
      'ramipril 5.0 mg q.d. and .5 mg digoxin'
    );
    const unsafeScan = scanOetClinicalLetterDraft(medPacket, unsafeMedLetter);
    assert.ok(unsafeScan.unsafeAbbreviationMatches.length >= 3);
    const unsafeEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: unsafeMedLetter,
    });
    assert.ok(unsafeEval.criteriaScores.language <= 4);
    assert.ok(
      unsafeEval.triggeredErrorGenomeIds.includes(
        'eg_oet_09_drug_dosage_si_orthography'
      )
    );

    // 7. Clinical timeline tense & double-conjunction slips trigger EG-OET-08
    const tenseSlipLetter = medPacket.modelGradeALetter.replace(
      'Over the past three weeks, Mr. Mahmood has developed central crushing chest pain radiating to the left jaw.',
      'Mr. Mahmood is having crushing chest pain since three weeks, and although he has been admitted yesterday, but his pain continued.'
    );
    const tenseEval = buildDeterministicOetWritingEvaluation({
      packet: medPacket,
      draftText: tenseSlipLetter,
    });
    assert.ok(tenseEval.scan.clinicalGrammarSlips.length >= 2);
    assert.ok(
      tenseEval.triggeredErrorGenomeIds.includes(
        'eg_oet_08_tense_shift_timeline'
      )
    );
  });

  it('Test 4 — All 10 Authored O5 Lessons x 2 Professions = 20 Model Letters Pass Grade B/A Benchmark (34/44+ Authored Lessons)', () => {
    assert.ok(
      Object.keys(OET_AUTHORED_LESSONS_BY_ID).length >= 34,
      'Expected at least 34 authored lessons total (O1: 4 + O2: 6 + O3: 6 + O4: 8 + O5: 10)'
    );

    const o5Mod = OET_MODULE_CATALOG.find((m) => m.id === 'o5');
    const o6Mod = OET_MODULE_CATALOG.find((m) => m.id === 'o6');
    assert.ok(o5Mod?.lessons);
    assert.equal(o5Mod.lessons.length, 10);
    assert.ok(
      o5Mod.lessons.every((lesson) => lesson.contentStatus === 'authored'),
      'All 10 O5 lessons must have contentStatus === authored'
    );
    assert.equal(
      o6Mod?.lessons?.length,
      10,
      'O6 Speaking module must define all 10 lesson slots'
    );

    let verifiedPacketCount = 0;
    for (let i = 1; i <= 10; i += 1) {
      const lessonId = `o5-l${i}`;
      const entry = OET_AUTHORED_LESSONS_BY_ID[lessonId];
      assert.ok(entry, `Missing authored O5 lesson: ${lessonId}`);
      assert.equal(entry.slot.contentStatus, 'authored');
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
      assert.equal(studio.kind, 'writing_case_notes');
      if (studio.kind !== 'writing_case_notes') continue;

      assert.equal(studio.readingTimeSeconds, 300);
      assert.equal(studio.writingTimeSeconds, 2400);
      assert.equal(studio.recommendedMinBodyWords, 180);
      assert.equal(studio.recommendedMaxBodyWords, 200);
      assert.equal(studio.passScaledScore, 350);

      for (const profession of ['medicine', 'nursing'] as const) {
        const packet: OetProfessionWritingCasePacket =
          studio.tracks[profession];
        assert.equal(packet.profession, profession);
        assert.ok(
          packet.caseNotes.length >= 10,
          `${lessonId}:${profession} must have at least 10 triaged case notes`
        );

        const decisions = new Set(
          packet.caseNotes.map((n) => n.expectedDecision)
        );
        assert.ok(
          decisions.has('keep') &&
            decisions.has('synthesize') &&
            decisions.has('omit'),
          `${lessonId}:${profession} must include keep, synthesize, and omit case notes`
        );

        const measuredBodyWords = countOetLetterBodyWords(
          packet.modelGradeALetter
        );
        assert.equal(
          measuredBodyWords,
          packet.modelBodyWordCount,
          `${lessonId}:${profession} modelBodyWordCount must match exact extracted body count`
        );
        assert.ok(
          measuredBodyWords >= 165 && measuredBodyWords <= 210,
          `${lessonId}:${profession} body word count (${measuredBodyWords}) must be within 165..210`
        );

        const evaluation = buildDeterministicOetWritingEvaluation({
          packet,
          draftText: packet.modelGradeALetter,
          passScaledScore: studio.passScaledScore,
        });
        assert.ok(
          evaluation.criteriaScores.purpose >= 2,
          `${lessonId}:${profession} model letter must score Purpose >= 2`
        );
        assert.ok(
          evaluation.scaledScore >= 400,
          `${lessonId}:${profession} model letter scored ${evaluation.scaledScore} (< 400)`
        );
        assert.equal(evaluation.passed, true);
        assert.equal(evaluation.gmcAhpra350Ready, true);
        assert.equal(evaluation.nmc300Ready, true);
        assert.deepEqual(evaluation.scan.dumpedDistractorBulletIds, []);
        assert.deepEqual(evaluation.scan.layJargonMatches, []);
        assert.deepEqual(evaluation.scan.unsafeAbbreviationMatches, []);
        assert.deepEqual(evaluation.scan.clinicalGrammarSlips, []);

        verifiedPacketCount += 1;
      }
    }

    assert.equal(verifiedPacketCount, 20);
  });
});
