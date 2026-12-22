import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { OET_AUTHORED_LESSONS_BY_ID } from '../src/lib/oet/blueprint.ts';
import {
  buildColloquialIdiomDrillBatch,
  OET_COLLOQUIAL_PATIENT_IDIOMS,
} from '../src/lib/oet/colloquial-idioms.ts';
import { OET_ARENA_PAPER_SETS_BY_SLOT_ID } from '../src/lib/oet/corpus-dossiers-arena.ts';
import { evaluateOetListeningStudio } from '../src/lib/oet/listening-evaluator.ts';
import {
  computePartAPacingMetrics,
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
  validateOetReadingPartBCOptionCounts,
} from '../src/lib/oet/reading-evaluator.ts';
import type {
  OetCommonwealthRegion,
  OetIdiomSystemCategory,
  OetListeningStudioStage,
  OetReadingPartAStudioStage,
  OetReadingPartsBCStudioStage,
} from '../src/types/oet.ts';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe('Wave OET-D1 — Receptive Exam-Length Parity & 80-Idiom Commonwealth Ear Decoder', () => {
  it('Test 1 — O3 Reading Part C 780–860 Word Length, 8 Four-Option MCQs, Verbatim Proofs & Clinician-Knowledge-Override Diagnostics', () => {
    const partCLessonIds = ['o3-l3', 'o3-l4', 'o3-l5', 'o3-l6'] as const;

    for (const lessonId of partCLessonIds) {
      const entry = OET_AUTHORED_LESSONS_BY_ID[lessonId];
      assert.ok(entry, `Missing authored lesson ${lessonId}`);
      const studio = entry.content.clinicalStudio as OetReadingPartsBCStudioStage;
      assert.equal(studio.kind, 'reading_parts_bc');

      const partCExtract = studio.extracts.find((ex) => ex.part === 'C');
      assert.ok(partCExtract, `${lessonId} must contain a Part C extract`);
      assert.ok(
        partCExtract.paragraphs.length >= 6,
        `${lessonId} Part C must have >= 6 paragraphs (found ${partCExtract.paragraphs.length})`
      );

      const totalWords = partCExtract.paragraphs.reduce(
        (sum, p) => sum + countWords(p),
        0
      );
      assert.ok(
        totalWords >= 760 && totalWords <= 920,
        `${lessonId} Part C length must be 760–920 words (target 780–860, got ${totalWords})`
      );

      const partCQuestions = studio.questions.filter((q) => q.part === 'C');
      assert.equal(
        partCQuestions.length,
        8,
        `${lessonId} must have exactly 8 Part C four-option MCQs`
      );
      assert.equal(
        validateOetReadingPartBCOptionCounts(studio.questions).valid,
        true,
        `${lessonId} must preserve exact 3-opt Part B / 4-opt Part C structure`
      );

      // Verify metaphor, reference, hedged stance, and override option depth
      assert.ok(
        partCQuestions.filter((q) => q.focusTag === 'authorial_stance').length >=
          2,
        `${lessonId} must include >= 2 authorial_stance Part C questions`
      );
      assert.ok(
        partCQuestions.some((q) => q.focusTag === 'pronoun_reference'),
        `${lessonId} must include >= 1 pronoun_reference Part C question`
      );
      assert.ok(
        partCQuestions.some((q) => q.focusTag === 'figurative_metaphor'),
        `${lessonId} must include >= 1 figurative_metaphor Part C question`
      );

      const overrideQuestions = partCQuestions.filter(
        (q) => typeof q.clinicianKnowledgeOverrideOption === 'string'
      );
      assert.ok(
        overrideQuestions.length >= 2,
        `${lessonId} must include >= 2 clinicianKnowledgeOverrideOption diagnostics`
      );

      // Verify 100% verbatim proof substring fidelity across every extract
      for (const q of studio.questions) {
        const extract = studio.extracts.find((ex) => ex.id === q.extractId);
        assert.ok(extract, `${q.id} extract ${q.extractId} must exist`);
        const haystack = extract.paragraphs.join(' ').toLowerCase();
        assert.ok(
          haystack.includes(q.verbatimProofQuote.toLowerCase()),
          `${lessonId} ${q.id} verbatimProofQuote not found verbatim inside ${q.extractId}`
        );
        if (q.clinicianKnowledgeOverrideOption) {
          assert.ok(
            q.options.includes(q.clinicianKnowledgeOverrideOption),
            `${q.id} override option must appear in options[]`
          );
          assert.notEqual(
            q.clinicianKnowledgeOverrideOption,
            q.correctAnswer,
            `${q.id} override option must never equal correctAnswer`
          );
        }
      }

      // Trigger Clinician-Knowledge-Override detection deliberately
      const overrideAnswers: Record<string, string> = {};
      for (const q of studio.questions) {
        overrideAnswers[q.id] =
          q.clinicianKnowledgeOverrideOption ?? q.correctAnswer;
      }
      const overrideEval = evaluateOetReadingPartsBC(studio, overrideAnswers);
      assert.ok(
        overrideEval.clinicianKnowledgeOverrideCount >= 2,
        `${lessonId} should detect >= 2 clinicianKnowledgeOverride traps`
      );
      const firstOverrideQ = overrideQuestions[0]!;
      assert.equal(
        overrideEval.itemResults[firstOverrideQ.id]
          ?.clinicianKnowledgeOverrideTriggered,
        true
      );
      assert.ok(
        overrideEval.triggeredErrorGenomeIds.includes(
          'eg_oet_12_stance_reference_trap'
        )
      );
    }

    // Also verify Part B override metadata added to o3-l1 and o3-l2
    const partBOverrideTotal = ['o3-l1', 'o3-l2'].reduce((sum, id) => {
      const studio = OET_AUTHORED_LESSONS_BY_ID[id]!.content
        .clinicalStudio as OetReadingPartsBCStudioStage;
      return (
        sum +
        studio.questions.filter((q) => Boolean(q.clinicianKnowledgeOverrideOption))
          .length
      );
    }, 0);
    assert.ok(
      partBOverrideTotal >= 2,
      'o3-l1 and o3-l2 must include >= 2 Part B clinicianKnowledgeOverrideOption items'
    );
  });

  it('Test 2 — Full 20-Item Official CBLA Reading Part A Parity (o2-l6 7-7-6 & o8-m4 7-6-7) + 45s/Item AHPRA Pace Gauge', () => {
    const o2l6 = OET_AUTHORED_LESSONS_BY_ID['o2-l6']!.content
      .clinicalStudio as OetReadingPartAStudioStage;
    const o8m4 = OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m4']!.readingPartAPaper!;

    // Verify exact 20-item 7-7-6 split on o2-l6
    assert.equal(o2l6.timeLimitSeconds, 900);
    assert.equal(o2l6.questions.length, 20);
    assert.equal(
      o2l6.questions.filter((q) => q.kind === 'text_matching').length,
      7
    );
    assert.equal(
      o2l6.questions.filter((q) => q.kind === 'short_answer').length,
      7
    );
    assert.equal(
      o2l6.questions.filter((q) => q.kind === 'sentence_completion').length,
      6
    );

    // Verify exact 20-item 7-6-7 split on o8-m4
    assert.equal(o8m4.timeLimitSeconds, 900);
    assert.equal(o8m4.questions.length, 20);
    assert.equal(
      o8m4.questions.filter((q) => q.kind === 'text_matching').length,
      7
    );
    assert.equal(
      o8m4.questions.filter((q) => q.kind === 'short_answer').length,
      6
    );
    assert.equal(
      o8m4.questions.filter((q) => q.kind === 'sentence_completion').length,
      7
    );

    // Verify 100% verbatim proof presence & 500/A scoring on answer keys
    for (const [label, stage] of [
      ['o2-l6', o2l6],
      ['o8-m4', o8m4],
    ] as const) {
      const answers: Record<string, string> = {};
      for (const q of stage.questions) {
        const tx = stage.texts.find((t) => t.id === q.sourceTextId);
        assert.ok(tx, `${label} ${q.id} source text ${q.sourceTextId} missing`);
        const haystack = [
          ...tx.paragraphs,
          ...(tx.structuredRows ?? []).flatMap((r) => [
            r.label,
            r.value,
            r.alertNote ?? '',
          ]),
        ]
          .join(' ')
          .toLowerCase();
        assert.ok(
          haystack.includes(q.verbatimProofQuote.toLowerCase()),
          `${label} ${q.id} verbatimProofQuote missing from Text ${q.sourceTextId}`
        );
        answers[q.id] = q.acceptedVerbatimAnswers[0]!;
      }

      const evalRes = evaluateOetReadingPartA(stage, answers);
      assert.equal(evalRes.score, 20);
      assert.equal(evalRes.total, 20);
      assert.equal(evalRes.estimatedScaledScore, 500);
      assert.equal(evalRes.estimatedGrade, 'A');
      assert.equal(evalRes.ahpra360Ready, true);
    }

    // Verify AHPRA 360 <= 45s/item pacing math
    const fastPace = computePartAPacingMetrics(840, 20);
    assert.equal(fastPace.secondsPerItem, 42);
    assert.equal(fastPace.meetsAhpra45SecPace, true);

    const exactPace = computePartAPacingMetrics(900, 20);
    assert.equal(exactPace.secondsPerItem, 45);
    assert.equal(exactPace.meetsAhpra45SecPace, true);

    const slowPace = computePartAPacingMetrics(1020, 20);
    assert.equal(slowPace.secondsPerItem, 51);
    assert.equal(slowPace.meetsAhpra45SecPace, false);
  });

  it('Test 3 — Full 12-Gap Listening Consultations (o4-l1 & o4-l8 20-Item Sprint) + Negative-Polarity Reversal Traps', () => {
    const o4l1 = OET_AUTHORED_LESSONS_BY_ID['o4-l1']!.content
      .clinicalStudio as OetListeningStudioStage;
    const o4l8 = OET_AUTHORED_LESSONS_BY_ID['o4-l8']!.content
      .clinicalStudio as OetListeningStudioStage;

    // o4-l1: 12 Part A gaps, >= 14 turns, colloquial cues + negative-polarity traps
    assert.equal(o4l1.questions.length, 12);
    assert.ok(o4l1.extracts[0]!.turns.length >= 14);
    const o4l1PartA = o4l1.questions.filter(
      (q) => q.kind === 'part_a_note_gap'
    );
    assert.equal(o4l1PartA.length, 12);
    assert.ok(o4l1PartA.filter((q) => Boolean(q.negativePolarityTrap)).length >= 3);
    assert.ok(o4l1PartA.filter((q) => Boolean(q.colloquialCueHeard)).length >= 3);

    // o4-l8: exact 20 items = 12 Part A + 2 Part B + 6 Part C (90s prep, 12 turns)
    assert.equal(o4l8.questions.length, 20);
    const o4l8PartA = o4l8.questions.filter(
      (q) => q.kind === 'part_a_note_gap'
    );
    const o4l8PartB = o4l8.questions.filter(
      (q) => q.kind === 'part_bc_mcq' && q.part === 'B'
    );
    const o4l8PartC = o4l8.questions.filter(
      (q) => q.kind === 'part_bc_mcq' && q.part === 'C'
    );
    assert.equal(o4l8PartA.length, 12);
    assert.equal(o4l8PartB.length, 2);
    assert.equal(o4l8PartC.length, 6);
    const o4l8PartCExtract = o4l8.extracts.find((ex) => ex.part === 'C');
    assert.ok(o4l8PartCExtract);
    assert.equal(o4l8PartCExtract.prepSeconds, 90);
    assert.ok(o4l8PartCExtract.turns.length >= 10);

    // Trigger Negative-Polarity Reversal Trap on o4-l1
    const trapAnswers: Record<string, string> = {};
    for (const q of o4l1PartA) {
      trapAnswers[q.id] = q.negativePolarityTrap ?? q.acceptedAnswers[0]!;
    }
    const trapEval = evaluateOetListeningStudio(o4l1, trapAnswers);
    assert.ok(
      trapEval.negativePolarityTrapCount >= 3,
      `Expected >= 3 negative-polarity trap triggers, got ${trapEval.negativePolarityTrapCount}`
    );
    const negQ = o4l1PartA.find((q) => Boolean(q.negativePolarityTrap))!;
    assert.equal(trapEval.itemResults[negQ.id]?.latchedNegativePolarityTrap, true);
    assert.ok(
      trapEval.triggeredErrorGenomeIds.includes(
        'eg_oet_11_listening_distractor_latch'
      )
    );

    // Confirm perfect answer key scores 500/A on o4-l8
    const perfectO4l8: Record<string, string> = {};
    for (const q of o4l8.questions) {
      perfectO4l8[q.id] =
        q.kind === 'part_a_note_gap' ? q.acceptedAnswers[0]! : q.correctAnswer;
    }
    const perfEval = evaluateOetListeningStudio(o4l8, perfectO4l8);
    assert.equal(perfEval.score, 20);
    assert.equal(perfEval.estimatedScaledScore, 500);
    assert.equal(perfEval.estimatedGrade, 'A');
  });

  it('Test 4 — 80-Idiom Commonwealth Patient Ear & Lay Decoder Corpus Integrity & Bidirectional Drill Generator', () => {
    assert.equal(OET_COLLOQUIAL_PATIENT_IDIOMS.length, 80);

    const uniqueIds = new Set(OET_COLLOQUIAL_PATIENT_IDIOMS.map((i) => i.id));
    const uniquePhrases = new Set(
      OET_COLLOQUIAL_PATIENT_IDIOMS.map((i) =>
        i.patientColloquialPhrase.trim().toLowerCase()
      )
    );
    assert.equal(uniqueIds.size, 80, 'All 80 idiom IDs must be unique');
    assert.equal(
      uniquePhrases.size,
      80,
      'All 80 colloquial patient phrases must be unique'
    );

    const expectedSystems: OetIdiomSystemCategory[] = [
      'cardiorespiratory',
      'gastrointestinal',
      'neurological_sensory',
      'urogenital_renal',
      'musculoskeletal_pain',
      'dermatological_allergy',
      'endocrine_systemic',
      'mental_sleep_fatigue',
    ];
    for (const sys of expectedSystems) {
      const count = OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
        (i) => i.systemCategory === sys
      ).length;
      assert.equal(count, 10, `Category ${sys} must have exactly 10 idioms`);
    }

    const expectedRegions: OetCommonwealthRegion[] = [
      'uk_british',
      'australian_nz',
      'irish',
      'north_american_intl',
    ];
    for (const reg of expectedRegions) {
      const count = OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
        (i) => i.regionTag === reg
      ).length;
      assert.ok(count >= 10, `Region ${reg} must have >= 10 idioms (got ${count})`);
    }

    const femaleCount = OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
      (i) => i.speakerGender === 'female'
    ).length;
    const maleCount = OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
      (i) => i.speakerGender === 'male'
    ).length;
    assert.ok(femaleCount >= 30 && maleCount >= 30);

    // Zero "Prompt" jargon anywhere in idioms
    for (const item of OET_COLLOQUIAL_PATIENT_IDIOMS) {
      assert.equal(
        /\bPrompt\b/i.test(
          `${item.patientColloquialPhrase} ${item.examplePatientSentence} ${item.clinicalDocumentationTerm} ${item.clinicianEmpatheticMirrorLine}`
        ),
        false,
        `Idiom ${item.id} must not contain "Prompt" jargon`
      );
    }

    // Both drill modes produce valid deterministic 4-option cards
    for (const mode of ['ear_to_clinical', 'clinical_to_lay'] as const) {
      const batchA = buildColloquialIdiomDrillBatch({
        mode,
        category: 'all',
        seed: 'wave-d1-test-seed',
        count: 10,
      });
      const batchB = buildColloquialIdiomDrillBatch({
        mode,
        category: 'all',
        seed: 'wave-d1-test-seed',
        count: 10,
      });
      assert.equal(batchA.length, 10);
      assert.deepEqual(batchA, batchB, `${mode} drill batch must be deterministic`);

      for (const card of batchA) {
        assert.equal(card.options.length, 4);
        assert.equal(new Set(card.options).size, 4, `${card.id} options must be distinct`);
        assert.ok(
          card.options.includes(card.correctAnswer),
          `${card.id} options must include correctAnswer`
        );
      }
    }
  });

  it('Test 5 — UI, CSS & Architecture Guardrails (Balanced Braces, >= 12px Floor, Zero Cobalt/Purple, Zero <h3>, Zero Unbuilt-Vertical Leaks)', () => {
    const oetCss = readProjectFile('src/app/(student)/oet/oet.css');
    const opens = (oetCss.match(/\{/g) ?? []).length;
    const closes = (oetCss.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, 'oet.css must have balanced curly braces');

    // Enforce >= 12px font floor across oet.css
    const pxMatches = [...oetCss.matchAll(/font-size:\s*([0-9.]+)px/gi)];
    for (const m of pxMatches) {
      const size = Number.parseFloat(m[1]!);
      assert.ok(size >= 12, `Found sub-12px font-size in oet.css: ${m[0]}`);
    }

    const forbiddenColorRe =
      /#(1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b|\bcobalt\b/i;

    const checkedFiles = [
      'src/app/(student)/oet/oet.css',
      'src/components/features/oet/OetExpeditiousReadingStudio.tsx',
      'src/components/features/oet/OetConsultationListeningStudio.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/lib/oet/colloquial-idioms.ts',
    ];
    for (const file of checkedFiles) {
      const content = readProjectFile(file);
      assert.equal(
        forbiddenColorRe.test(content),
        false,
        `${file} must contain zero banned blue/purple tokens`
      );
      assert.equal(
        /<h3\b/i.test(content),
        false,
        `${file} must contain zero <h3> tags`
      );
      assert.equal(
        /\bPrompt\b/.test(content),
        false,
        `${file} must contain zero user-facing "Prompt" jargon`
      );
    }

    // Verify paragraph gutter badges, AHPRA pace gauge, override alert, 2:00 check & 80-idiom launcher wired
    const readingUi = readProjectFile(
      'src/components/features/oet/OetExpeditiousReadingStudio.tsx'
    );
    assert.ok(readingUi.includes('oet-para-gutter-badge'));
    assert.ok(readingUi.includes('computePartAPacingMetrics'));
    assert.ok(readingUi.includes('Clinician Knowledge Override Trap'));

    const listeningUi = readProjectFile(
      'src/components/features/oet/OetConsultationListeningStudio.tsx'
    );
    assert.ok(listeningUi.includes('Start 2:00 End-of-Paper Check'));
    assert.ok(listeningUi.includes('Negative-Polarity Reversal Trap'));
    assert.ok(listeningUi.includes('Colloquial Idiom Heard'));

    const hubUi = readProjectFile('src/components/features/oet/OetHubClient.tsx');
    assert.ok(
      hubUi.includes('Launch 80-Idiom Commonwealth Patient Ear &amp; Lay')
    );

    // Ensure zero premature unbuilt-vertical leaks in Topbar / Sidebar
    const unbuiltRe = /\/(career|interview|pte|duolingo|olevel|board-prep)\b/i;
    for (const navFile of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
    ]) {
      assert.equal(
        unbuiltRe.test(readProjectFile(navFile)),
        false,
        `${navFile} must contain zero unbuilt-vertical routes`
      );
    }
  });
});
