import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { OET_AUTHORED_LESSONS_BY_ID } from '../src/lib/oet/blueprint.ts';
import {
  areEquivalentMedicalCommonwealthSpellings,
  assignClinicalVoicesForExtract,
  classifyClinicalSpellingSlip,
  evaluateOetListeningStudio,
} from '../src/lib/oet/listening-evaluator.ts';
import {
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
  evaluateSingleOetReadingPartAQuestion,
  highlightOetProofSpans,
  validateOetReadingPartBCOptionCounts,
} from '../src/lib/oet/reading-evaluator.ts';
import type {
  OetClinicalSpellingBucket,
  OetListeningStudioStage,
  OetReadingPartAQuestion,
  OetReadingPartAStudioStage,
  OetReadingPartsBCStudioStage,
} from '../src/types/oet.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave OET-2 — Receptive Evaluators, Studios & 20 Authored O2–O4 Clinical Lessons', () => {
  it('Test 1 — Post-Wave-OET-6 Graduation Contract & Route-Scoped CSS Invariants', () => {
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
    assert.equal(openBraces, closeBraces, 'oet.css braces must stay balanced');

    const noComments = oetCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const sub12Px = [
      ...noComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g),
    ].filter((m) => m[1] !== undefined && parseFloat(m[1]) < 12);
    const sub12Rem = [
      ...noComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/g),
    ].filter((m) => m[1] !== undefined && parseFloat(m[1]) < 0.75);
    assert.deepEqual(sub12Px, []);
    assert.deepEqual(sub12Rem, []);

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    assert.doesNotMatch(oetCss, forbiddenColorRe);

    for (const tsxFile of [
      'src/components/features/oet/OetExpeditiousReadingStudio.tsx',
      'src/components/features/oet/OetConsultationListeningStudio.tsx',
      'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
    ]) {
      const src = readRepoFile(tsxFile);
      assert.doesNotMatch(src, forbiddenColorRe, `${tsxFile} must contain zero Cobalt/purple`);
      assert.doesNotMatch(src, /<h3\b/, `${tsxFile} must avoid <h3> heading skips`);
      assert.doesNotMatch(src, /\bPrompt\b/, `${tsxFile} must avoid "Prompt" jargon`);
    }
  });

  it('Test 2 — OET Reading Part A Zero-Inflection Orthography vs. Parts B/C Option-Count Invariants', () => {
    const swollenQuestion: OetReadingPartAQuestion = {
      id: 'q-swollen',
      questionNumber: 1,
      kind: 'short_answer',
      stem: 'Describe the ankle finding noted in Text A.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['swollen ankle'],
      forbiddenInflectionOrAbbrevTraps: ['swelling ankle', 'swollen ankles'],
      sourceTextId: 'A',
      verbatimProofQuote: 'presented with a swollen ankle after hiking',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Lift exact printed phrase "swollen ankle".',
    };

    const exactPass = evaluateSingleOetReadingPartAQuestion(
      swollenQuestion,
      'swollen ankle'
    );
    assert.equal(exactPass.isCorrect, true);
    assert.equal(exactPass.failureReason, 'none');

    const inflectionFail = evaluateSingleOetReadingPartAQuestion(
      swollenQuestion,
      'swelling ankle'
    );
    assert.equal(inflectionFail.isCorrect, false);
    assert.equal(
      inflectionFail.failureReason,
      'inflection_or_abbreviation_trap'
    );

    const spellingNearMiss = evaluateSingleOetReadingPartAQuestion(
      swollenQuestion,
      'swolen ankle'
    );
    assert.equal(spellingNearMiss.isCorrect, false);
    assert.equal(spellingNearMiss.failureReason, 'orthography_near_miss');

    const wordLimitFail = evaluateSingleOetReadingPartAQuestion(
      swollenQuestion,
      'very badly swollen ankle'
    );
    assert.equal(wordLimitFail.isCorrect, false);
    assert.equal(wordLimitFail.failureReason, 'exceeded_word_limit');
    assert.equal(wordLimitFail.exceededWordLimit, true);

    // Proof-span highlighter locates exact substring without regex injection
    const segments = highlightOetProofSpans(
      'Administer 300 micrograms (0.3 mL) IM into the mid-anterolateral thigh.',
      [
        {
          questionNumber: 6,
          quote: '300 micrograms (0.3 mL)',
        },
      ]
    );
    const highlighted = segments.find((s) =>
      s.matchedQuestionNumbers.includes(6)
    );
    assert.ok(highlighted);
    assert.equal(highlighted.text, '300 micrograms (0.3 mL)');

    // Evaluate live authored o2-l1 Part A studio
    const o2l1 = OET_AUTHORED_LESSONS_BY_ID['o2-l1']!;
    const partAStudio = o2l1.content
      .clinicalStudio as OetReadingPartAStudioStage;
    const perfectAnswers: Record<string, string> = {};
    for (const q of partAStudio.questions) {
      perfectAnswers[q.id] = q.acceptedVerbatimAnswers[0]!;
    }
    const evalPerfect = evaluateOetReadingPartA(partAStudio, perfectAnswers);
    assert.equal(evalPerfect.passed, true);
    assert.equal(evalPerfect.score, partAStudio.questions.length);
    assert.equal(evalPerfect.ahpra360Ready, true);

    // Validate Part B (3 options) & Part C (4 options) on authored o3-l6
    const o3l6 = OET_AUTHORED_LESSONS_BY_ID['o3-l6']!;
    const partBCStudio = o3l6.content
      .clinicalStudio as OetReadingPartsBCStudioStage;
    assert.equal(
      validateOetReadingPartBCOptionCounts(partBCStudio.questions).valid,
      true
    );
    const bcAnswers: Record<string, string> = {};
    for (const q of partBCStudio.questions) {
      bcAnswers[q.id] = q.correctAnswer;
    }
    const evalBC = evaluateOetReadingPartsBC(partBCStudio, bcAnswers);
    assert.equal(evalBC.passed, true);
    assert.equal(evalBC.partBTotal, 2);
    assert.equal(evalBC.partCTotal, 4);
  });

  it('Test 3 — OET Listening Commonwealth Medical Equivalence, 6-Bucket Spelling, Pre-Correction Latch & Distinct Voices', () => {
    // UK/US medical orthography equivalence
    const equivalentPairs: Array<[string, string]> = [
      ['haemorrhage', 'hemorrhage'],
      ['oedema', 'edema'],
      ['paediatric', 'pediatric'],
      ['oesophageal', 'esophageal'],
      ['diarrhoea', 'diarrhea'],
      ['anaemia', 'anemia'],
      ['haemoglobin', 'hemoglobin'],
      ['1.5 litres', '1.5 liters'],
    ];
    for (const [uk, us] of equivalentPairs) {
      assert.equal(
        areEquivalentMedicalCommonwealthSpellings(uk, us),
        true,
        `Expected ${uk} <-> ${us} to be equivalent`
      );
      assert.equal(
        areEquivalentMedicalCommonwealthSpellings(us, uk),
        true,
        `Expected ${us} <-> ${uk} to be equivalent`
      );
    }

    // Genuine clinical misspellings MUST be rejected
    assert.equal(
      areEquivalentMedicalCommonwealthSpellings('hemorage', 'haemorrhage'),
      false
    );
    assert.equal(
      areEquivalentMedicalCommonwealthSpellings('omeprazol', 'omeprazole'),
      false
    );

    // 6-bucket clinical spelling classifier covers all 6 buckets
    const bucketChecks: Array<{
      submitted: string;
      accepted: string[];
      expectedBucket: OetClinicalSpellingBucket;
    }> = [
      {
        submitted: 'esophagel',
        accepted: ['oesophageal', 'esophageal'],
        expectedBucket: 'ae_oe_diphthong',
      },
      {
        submitted: 'asma',
        accepted: ['asthma'],
        expectedBucket: 'silent_consonant_cluster',
      },
      {
        submitted: 'diarhea',
        accepted: ['diarrhoea', 'diarrhea'],
        expectedBucket: 'double_consonant',
      },
      {
        submitted: 'glutenfree',
        accepted: ['gluten-free'],
        expectedBucket: 'compound_or_hyphen',
      },
      {
        submitted: 'biopsie',
        accepted: ['biopsies'],
        expectedBucket: 'plural_inflection',
      },
      {
        submitted: 'omeprazol',
        accepted: ['omeprazole'],
        expectedBucket: 'pharmacology_suffix',
      },
    ];
    for (const check of bucketChecks) {
      const bucket = classifyClinicalSpellingSlip({
        submitted: check.submitted,
        acceptedAnswers: check.accepted,
      });
      assert.equal(
        bucket,
        check.expectedBucket,
        `Expected ${check.submitted} to classify into ${check.expectedBucket}, got ${bucket}`
      );
    }

    // Pre-correction distractor latch detection on authored o4-l2
    const o4l2 = OET_AUTHORED_LESSONS_BY_ID['o4-l2']!;
    const l2Studio = o4l2.content.clinicalStudio as OetListeningStudioStage;
    const trapAnswers: Record<string, string> = {};
    for (const q of l2Studio.questions) {
      if (q.kind === 'part_a_note_gap' && q.distractorPreCorrectionTrap) {
        trapAnswers[q.id] = q.distractorPreCorrectionTrap;
      }
    }
    const l2Eval = evaluateOetListeningStudio(l2Studio, trapAnswers);
    assert.equal(l2Eval.passed, false);
    assert.equal(l2Eval.latchedDistractorCount, 6);
    assert.ok(
      l2Eval.triggeredErrorGenomeIds.includes(
        'eg_oet_11_listening_distractor_latch'
      )
    );

    // Distinct gender-matched Orpheus voice assignment
    const voices = assignClinicalVoicesForExtract([
      { speaker: 'Dr. Hannah', roleLabel: 'Specialist', gender: 'female', text: 'Hello.' },
      { speaker: 'Mr. Rashid', roleLabel: 'Patient', gender: 'male', text: 'Good morning.' },
      { speaker: 'Dr. Hannah', roleLabel: 'Specialist', gender: 'female', text: 'How are you?' },
    ]);
    assert.equal(voices.length, 3);
    assert.ok(['diana', 'hannah', 'autumn'].includes(voices[0]!));
    assert.ok(['daniel', 'troy', 'austin'].includes(voices[1]!));
    assert.equal(voices[0], voices[2], 'Same speaker must keep consistent voice');
  });

  it('Test 4 — 24 Authored Clinical Lessons Corpus Audit (O1: 4 + O2: 6 + O3: 6 + O4: 8)', () => {
    const expectedIds = [
      'o1-l1', 'o1-l2', 'o1-l3', 'o1-l4',
      'o2-l1', 'o2-l2', 'o2-l3', 'o2-l4', 'o2-l5', 'o2-l6',
      'o3-l1', 'o3-l2', 'o3-l3', 'o3-l4', 'o3-l5', 'o3-l6',
      'o4-l1', 'o4-l2', 'o4-l3', 'o4-l4', 'o4-l5', 'o4-l6', 'o4-l7', 'o4-l8',
    ];

    assert.ok(
      Object.keys(OET_AUTHORED_LESSONS_BY_ID).length >= 24,
      'Expected at least 24 authored O1–O4 lessons in OET_AUTHORED_LESSONS_BY_ID'
    );
    for (const id of expectedIds) {
      const entry = OET_AUTHORED_LESSONS_BY_ID[id];
      assert.ok(entry, `Missing authored OET lesson: ${id}`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.match(entry.content.wardBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticShift.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.ok(entry.content.triageSprint.items.length >= 4);
      assert.equal(entry.content.genomeRecall.items.length, 3);

      const serialized = JSON.stringify(entry);
      assert.doesNotMatch(
        serialized,
        /\bPrompt\b/,
        `${id} must contain zero user-facing "Prompt" AI jargon`
      );
    }

    // O2 Audit: 4 texts A-D per lesson + 100% verbatim substring proof fidelity
    for (const id of ['o2-l1', 'o2-l2', 'o2-l3', 'o2-l4', 'o2-l5', 'o2-l6']) {
      const studio = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetReadingPartAStudioStage;
      assert.equal(studio.kind, 'reading_part_a');
      assert.deepEqual(
        studio.texts.map((t) => t.id),
        ['A', 'B', 'C', 'D']
      );

      for (const q of studio.questions) {
        const sourceText = studio.texts.find((t) => t.id === q.sourceTextId);
        assert.ok(sourceText, `${id}:${q.id} missing source text ${q.sourceTextId}`);
        const haystack = [
          ...sourceText.paragraphs,
          ...(sourceText.structuredRows ?? []).flatMap((r) => [
            r.label,
            r.value,
            r.alertNote ?? '',
          ]),
        ].join('\n');
        assert.ok(
          haystack.toLowerCase().includes(q.verbatimProofQuote.toLowerCase()),
          `${id}:${q.id} verbatimProofQuote not found in Text ${q.sourceTextId}: "${q.verbatimProofQuote}"`
        );
      }
    }

    // O3 Audit: Part B = 3 options, Part C = 4 options, 100% verbatim proof fidelity
    for (const id of ['o3-l1', 'o3-l2', 'o3-l3', 'o3-l4', 'o3-l5', 'o3-l6']) {
      const studio = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetReadingPartsBCStudioStage;
      assert.equal(studio.kind, 'reading_parts_bc');
      assert.equal(
        validateOetReadingPartBCOptionCounts(studio.questions).valid,
        true,
        `${id} has invalid Part B/C option counts`
      );

      for (const q of studio.questions) {
        const extract = studio.extracts.find((ex) => ex.id === q.extractId);
        assert.ok(extract, `${id}:${q.id} missing extract ${q.extractId}`);
        const haystack = extract.paragraphs.join('\n');
        assert.ok(
          haystack.toLowerCase().includes(q.verbatimProofQuote.toLowerCase()),
          `${id}:${q.id} verbatimProofQuote not found in extract ${q.extractId}: "${q.verbatimProofQuote}"`
        );
      }
    }

    // O4 Audit: singlePlayEnforced, 3-option MCQs on ALL Part B & Part C items, both genders represented
    let sawFemale = false;
    let sawMale = false;
    for (const id of [
      'o4-l1', 'o4-l2', 'o4-l3', 'o4-l4', 'o4-l5', 'o4-l6', 'o4-l7', 'o4-l8',
    ]) {
      const studio = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetListeningStudioStage;
      assert.equal(studio.kind, 'listening');
      assert.equal(studio.singlePlayEnforced, true);

      for (const ex of studio.extracts) {
        for (const turn of ex.turns) {
          if (turn.gender === 'female') sawFemale = true;
          if (turn.gender === 'male') sawMale = true;
        }
      }

      for (const q of studio.questions) {
        if (q.kind === 'part_bc_mcq') {
          assert.equal(
            q.options.length,
            3,
            `${id}:${q.id} Listening Part ${q.part} MCQ must have strictly 3 options`
          );
        }
      }
    }
    assert.equal(sawFemale, true, 'O4 extracts must include female clinical voices');
    assert.equal(sawMale, true, 'O4 extracts must include male clinical voices');
  });
});
