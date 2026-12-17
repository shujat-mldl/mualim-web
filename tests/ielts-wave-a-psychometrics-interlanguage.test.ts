import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import {
  findIeltsForbiddenTerms,
  IELTS_ERROR_GENOME_FAMILY_IDS,
} from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import { getIeltsSimulationBundleBySlotId } from '../src/lib/ielts/queries.ts';
import {
  formatIeltsErrorGenomeFamilyLabel,
  normalizeIeltsErrorGenomeFamily,
  permuteRecallOptionsDeterministic,
} from '../src/lib/ielts/recall-scheduler.ts';
import {
  buildDeterministicIeltsSpeakingEvaluation,
  scanIeltsSpeakingSubmission,
} from '../src/lib/ielts/speaking-evaluator.ts';
import {
  buildDeterministicIeltsWritingEvaluation,
  scanIeltsContrastiveGrammar,
} from '../src/lib/ielts/writing-evaluator.ts';
import { getOnboardingTourForRoute } from '../src/lib/onboarding/tour-registry.ts';

const ROOT = resolve(import.meta.dirname, '..');
const UNITS_DIR = resolve(ROOT, 'curriculum/ielts/units');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe('IELTS Wave A — Psychometric De-Cueing, Single-Play Chronology, 12-Family Error Genome & Contrastive Interlanguage Evaluators', () => {
  const loaded = loadAndValidateAuthoredIeltsModules({
    unitsDir: UNITS_DIR,
    strictAll: true,
  });

  it('1. passes full IELTS validation pipeline, M5 single-play chronology (including ielts-m5-l5 Q1..Q6), 12-family genome coverage, and M8 diagnostic deck family diversity', async () => {
    const report = validateIeltsFullPipeline();
    assert.equal(
      report.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.generatedInSync, true);

    // Direct check on ielts-m5-l5 Q1..Q6 strict turn monotonicity and non-distractor targeting
    const m5l5 = loaded.authoredLessonsById['ielts-m5-l5'];
    assert.ok(m5l5 && m5l5.content.mastery.kind === 'listening');
    const l5Turns = m5l5.content.mastery.scriptTurns;
    const l5TurnIndices = m5l5.content.mastery.questions.map(
      (q) => q.evidenceTurnIndex
    );
    for (let i = 0; i < l5TurnIndices.length; i += 1) {
      const idx = l5TurnIndices[i];
      assert.equal(typeof idx, 'number');
      assert.ok(idx! >= 0 && idx! < l5Turns.length);
      assert.notEqual(l5Turns[idx!]?.isDistractorTurn, true);
      if (i > 0) {
        assert.ok(
          l5TurnIndices[i - 1]! < idx!,
          `ielts-m5-l5 Q${i + 1} (turn ${idx}) must occur strictly after Q${i} (turn ${l5TurnIndices[i - 1]})`
        );
      }
    }
    // Verify Q5 (window shutters) precedes Q6 (elderly residents) in transcript order
    const q5Idx = l5TurnIndices[4]!;
    const q6Idx = l5TurnIndices[5]!;
    assert.match(l5Turns[q5Idx]!.line, /window shutters/i);
    assert.match(l5Turns[q6Idx]!.line, /elderly residents/i);
    assert.ok(q5Idx < q6Idx);

    // Direct psychometric equilibrium checks across all 40 lessons
    const recallPos = [0, 0, 0];
    let recallLong = 0;
    let microLong = 0;
    const triagePos = [0, 0, 0, 0];
    let triageLong = 0;
    const m5Letters: Record<string, number> = { A: 0, B: 0, C: 0 };
    const familySet = new Set<string>();

    for (const lesson of Object.values(loaded.authoredLessonsById)) {
      for (const tag of lesson.content.recall.errorGenomeTags) {
        familySet.add(tag);
      }
      const mc = lesson.content.coreConcept.microCheck;
      if (
        countWords(mc.naturalBand8Sentence) >
        countWords(mc.awkwardBand6Sentence)
      ) {
        microLong += 1;
      }
      for (const item of lesson.content.recall.retrievalItems) {
        const idx = item.options!.indexOf(item.answer!);
        recallPos[idx] = (recallPos[idx] ?? 0) + 1;
        const aw = countWords(item.answer!);
        const others = item.options!.filter((o) => o !== item.answer);
        if (others.every((o) => aw > countWords(o))) recallLong += 1;
      }
      if (lesson.content.mastery.kind === 'orientation') {
        for (const t of lesson.content.mastery.triageItems) {
          const idx = t.options.indexOf(t.answer);
          triagePos[idx] = (triagePos[idx] ?? 0) + 1;
          const aw = countWords(t.answer);
          const others = t.options.filter((o) => o !== t.answer);
          if (others.every((o) => aw > countWords(o))) triageLong += 1;
        }
      }
      if (lesson.content.mastery.kind === 'listening') {
        for (const q of lesson.content.mastery.questions) {
          if (q.archetype === 'multiple_choice') {
            const letter = q.acceptedAnswers[0]!;
            m5Letters[letter] = (m5Letters[letter] ?? 0) + 1;
          }
        }
      }
    }

    assert.equal(familySet.size, 12);
    assert.deepEqual(recallPos, [40, 40, 40]);
    assert.ok(recallLong <= 45, `Recall longest wins ${recallLong}/120 > 45`);
    assert.ok(
      microLong >= 16 && microLong <= 24,
      `microCheck naturalBand8 longer count ${microLong}/40 outside [16, 24]`
    );
    assert.deepEqual(triagePos, [5, 5, 5, 5]);
    assert.ok(triageLong <= 6, `M1 triage longest wins ${triageLong}/20 > 6`);
    assert.deepEqual(m5Letters, { A: 2, B: 2, C: 2 });

    // Verify M8 Diagnostic Seed Deck spans all 6 skill modules and >= 8 distinct canonical families
    const s1 = await getIeltsSimulationBundleBySlotId('ielts-m8-s1');
    assert.ok(s1 && s1.diagnosticSeedItems);
    assert.equal(s1.diagnosticSeedItems.length, 12);
    const seedFamilies = new Set(
      s1.diagnosticSeedItems.map((card) => card.errorGenomeTag)
    );
    assert.ok(
      seedFamilies.size >= 8,
      `Expected >= 8 distinct canonical families in M8 diagnostic deck, got ${seedFamilies.size}`
    );
  });

  it('2. normalizes all 12 canonical IDs & legacy singleton tags and permutes Vault retry options deterministically', () => {
    for (const familyId of IELTS_ERROR_GENOME_FAMILY_IDS) {
      assert.equal(normalizeIeltsErrorGenomeFamily(familyId), familyId);
      assert.match(
        formatIeltsErrorGenomeFamilyLabel(familyId),
        /^EG-(?:0[1-9]|1[0-2]) · /
      );
    }

    assert.equal(
      normalizeIeltsErrorGenomeFamily('tfng_false_vs_not_given'),
      'eg_absence_vs_contradiction'
    );
    assert.equal(
      normalizeIeltsErrorGenomeFamily('listening_sec3_early_proposal_commit'),
      'eg_pre_correction_pivot_bait'
    );
    assert.equal(
      normalizeIeltsErrorGenomeFamily('task2_mechanical_linker_overuse'),
      'eg_mechanical_linker_reference'
    );
    assert.equal(
      normalizeIeltsErrorGenomeFamily('speaking_flat_syllable_monotone'),
      'eg_syllable_prosody_hesitation'
    );
    assert.equal(
      normalizeIeltsErrorGenomeFamily('task2_comma_splice_leak'),
      'eg_contrastive_valency_conjunction'
    );

    const baseOpts = ['Option Alpha', 'Option Beta', 'Option Gamma', 'Option Delta'];
    const runA1 = permuteRecallOptionsDeterministic(baseOpts, 'ielts-m2-l1::m2-l1-r1::0::0');
    const runA2 = permuteRecallOptionsDeterministic(baseOpts, 'ielts-m2-l1::m2-l1-r1::0::0');
    assert.deepEqual(runA1, runA2);
    assert.deepEqual([...runA1].sort(), [...baseOpts].sort());

    const distinctOrders = new Set<string>();
    for (let cycle = 0; cycle < 8; cycle += 1) {
      const permuted = permuteRecallOptionsDeterministic(
        baseOpts,
        `ielts-m2-l1::m2-l1-r1::0::${cycle}`
      );
      assert.deepEqual([...permuted].sort(), [...baseOpts].sort());
      distinctOrders.add(permuted.join('|'));
    }
    assert.ok(
      distinctOrders.size >= 3,
      `Expected retry option permutation to vary across retry cycles, got ${distinctOrders.size} order(s)`
    );
  });

  it('3. detects Pakistani contrastive grammar/valency slips with ceiling caps and zero false positives on guarded idioms & all 15 Band 8.0 models', () => {
    const positiveSample =
      'Although subsidies help commuters, but they strain municipal budgets. ' +
      'Because housing is scarce, therefore rents surged rapidly. ' +
      'Planners discuss about transit and emphasize on road pricing while citizens cope up with delays and comprise of three groups. ' +
      'I am agreeing with this policy since ten years. ' +
      'Public transit is affordable system and plays crucial role.';

    const positiveSlips = scanIeltsContrastiveGrammar(positiveSample);
    const categories = new Set(positiveSlips.map((s) => s.category));
    assert.ok(categories.has('double_conjunction'));
    assert.ok(categories.has('verb_preposition_valency'));
    assert.ok(categories.has('stative_or_duration_aspect'));
    assert.ok(categories.has('missing_singular_determiner'));
    assert.ok(
      positiveSlips.length >= 9,
      `Expected >= 9 contrastive slips detected, got ${positiveSlips.length}`
    );

    // Writing evaluator ceiling enforcement on positive fixture
    const paddedWritingDraft =
      `${positiveSample}\n\n` +
      'Municipal transport networks require sustained investment across metropolitan corridors while balancing taxpayer capacity. ' +
      'Although regional rail expansion lowers emissions over time, urban planners must coordinate feeder buses with ticketing reform. ' +
      'Consequently, balanced governance ensures reliable daily commuting for working households across expanding metropolitan zones. '.repeat(
        4
      );
    const writingEval = buildDeterministicIeltsWritingEvaluation({
      kind: 'writing_task2',
      genre: 'opinion_agree_disagree',
      promptText: 'Should cities subsidize public transit networks?',
      draftText: paddedWritingDraft,
      minWords: 250,
    });
    assert.ok(writingEval.criteriaBands.GRA <= 6.0);
    assert.ok(writingEval.criteriaBands.LR <= 6.5);
    assert.ok(writingEval.ceilingAlerts.some((a) => /GRA capped/i.test(a)));
    assert.ok(writingEval.ceilingAlerts.some((a) => /LR capped/i.test(a)));

    // Speaking evaluator ceiling enforcement on positive fixture
    const speakingResponses = [
      {
        promptId: 'p1',
        partLabel: 'part3' as const,
        promptText: 'How should cities improve public transit?',
        transcript: positiveSample,
        durationSec: 45,
        inputMode: 'voice' as const,
      },
    ];
    const speakingScan = scanIeltsSpeakingSubmission({
      partFocus: 'part3_discussion',
      responses: speakingResponses,
    });
    assert.ok(speakingScan.doubleConjunctionCount >= 2);
    assert.ok(speakingScan.valencySlipCount >= 4);

    const speakingEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part3_discussion',
      responses: speakingResponses,
      rubricFocusNotes: {
        FC: 'Maintain smooth progression.',
        LR: 'Use natural collocations.',
        GRA: 'Control clause accuracy.',
        P: 'Keep steady thought-group pacing.',
      },
    });
    assert.ok(speakingEval.criteria.GRA.band <= 6.0);
    assert.ok(speakingEval.criteria.LR.band <= 6.5);
    assert.ok(
      speakingEval.ceilingAppliedReasons.some((r) => /GRA/i.test(r))
    );

    // False-positive guard checks on valid English constructions
    const guardedSafeSentences =
      'The committee is comprised of five senior architects who responded to a growing demand for transit. ' +
      'Both ministries entered into an agreement after reviewing formal requests for proposals published since ten years ago. ' +
      'He quoted a prompt stating "Although taxes rise, but voters remain calm" while rejecting that grammar.';
    const safeSlips = scanIeltsContrastiveGrammar(guardedSafeSentences);
    assert.deepEqual(
      safeSlips,
      [],
      `Expected 0 false positives on guarded English sentences, got: ${JSON.stringify(safeSlips)}`
    );

    // Zero false positives across all 15 authored Band 8.0 models in M3 (7) and M4 (8)
    let checkedModels = 0;
    for (const lesson of Object.values(loaded.authoredLessonsById)) {
      const m = lesson.content.mastery;
      if (m.kind !== 'writing_task1' && m.kind !== 'writing_task2') continue;
      checkedModels += 1;
      const modelText =
        m.kind === 'writing_task1' ? m.band8ModelResponse : m.band8ModelEssay;
      const slips = scanIeltsContrastiveGrammar(modelText);
      assert.deepEqual(
        slips,
        [],
        `Band 8.0 model in ${lesson.id} triggered false-positive contrastive slips: ${JSON.stringify(slips)}`
      );
      const ev = buildDeterministicIeltsWritingEvaluation({
        kind: m.kind,
        track: m.kind === 'writing_task1' ? m.track : undefined,
        genre: m.genre,
        promptText: m.prompt,
        draftText: modelText,
        minWords: m.minWords,
        copiedPromptPhrases:
          m.kind === 'writing_task2' ? m.copiedPromptPhrasesToDiscount : [],
        mechanicalLinkerWatchlist:
          m.kind === 'writing_task2' ? m.mechanicalLinkerWatchlist : undefined,
      });
      assert.equal(
        ev.ceilingAlerts.length,
        0,
        `Band 8.0 model in ${lesson.id} triggered unexpected ceilingAlerts: ${ev.ceilingAlerts.join(' | ')}`
      );
      assert.ok(
        ev.overallBand >= 7.0,
        `Band 8.0 model in ${lesson.id} scored ${ev.overallBand} < 7.0`
      );
    }
    assert.equal(checkedModels, 15);
  });

  it('4. enforces zero forbidden terms, strict client-bundle isolation, and Spotlight Tour registry parity', () => {
    const clientSafeFiles = [
      'src/lib/ielts/recall-scheduler.ts',
      'src/lib/ielts/writing-evaluator.ts',
      'src/lib/ielts/speaking-evaluator.ts',
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
    ];
    const forbiddenClientImports =
      /(?:from\s+['"]|import\s*\(\s*['"])[^'"]*(?:generated-ielts|lib\/ielts\/queries|writing-groq-grader|speaking-groq-grader|curriculum\/)/;

    for (const relPath of clientSafeFiles) {
      const src = readRepoFile(relPath);
      assert.equal(
        forbiddenClientImports.test(src),
        false,
        `${relPath} must not import server/corpus modules`
      );
      assert.deepEqual(
        findIeltsForbiddenTerms(src),
        [],
        `Forbidden terms found in ${relPath}`
      );
    }

    for (const extraRelPath of [
      'src/types/ielts.ts',
      'curriculum/ielts/schema.ts',
      'src/lib/ielts/writing-groq-grader.ts',
      'src/lib/ielts/speaking-groq-grader.ts',
      'src/lib/ielts/queries.ts',
      'src/lib/ielts/actions.ts',
      'scripts/validate-ielts.ts',
    ]) {
      const src = readRepoFile(extraRelPath);
      assert.deepEqual(
        findIeltsForbiddenTerms(src),
        [],
        `Forbidden terms found in ${extraRelPath}`
      );
    }

    const lessonTour = getOnboardingTourForRoute('ielts-lesson');
    const simTour = getOnboardingTourForRoute('ielts-simulation');
    assert.deepEqual(
      findIeltsForbiddenTerms(lessonTour),
      [],
      'Forbidden terms found in ielts-lesson tour'
    );
    assert.deepEqual(
      findIeltsForbiddenTerms(simTour),
      [],
      'Forbidden terms found in ielts-simulation tour'
    );
    assert.equal(lessonTour.steps.length, 5);
    assert.equal(simTour.steps.length, 4);
    assert.match(
      JSON.stringify(lessonTour.steps.find((s) => s.id === 'ielts-lesson-recall')),
      /12-Family Error-Genome Vault/
    );
    assert.match(
      JSON.stringify(simTour.steps.find((s) => s.id === 'ielts-sim-navigation')),
      /12-Family Error-Genome/
    );
    assert.match(
      JSON.stringify(simTour.steps.find((s) => s.id === 'ielts-sim-trf')),
      /12-Family Error-Genome/
    );
  });
});
