import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { submitOlevelArenaMockAction } from '../src/lib/olevel/actions.ts';
import { getOlevelSimulationPack } from '../src/lib/olevel/blueprint.ts';
import {
  clampHandwrittenWordsPerLine,
  clearSavedWordsPerLine,
  computeWordsPerLineFromThreeLineSample,
  DEFAULT_HANDWRITTEN_WORDS_PER_LINE,
  estimateHandwrittenLineBudget,
  loadSavedWordsPerLine,
  OLEVEL_HANDWRITING_WPL_KEY,
  saveWordsPerLine,
  type OlevelHandwritingStorageLike,
} from '../src/lib/olevel/handwriting-calibrator.ts';
import { evaluateOlevelPaper1Submission } from '../src/lib/olevel/paper1-reading-evaluator.ts';
import { evaluateOlevelPaper2Submission } from '../src/lib/olevel/paper2-writing-evaluator.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function createMemoryStorage(): OlevelHandwritingStorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('Wave OB-R4 — Full-Scale Cambridge 1123 Mock Papers, Dynamic Title Genre Grading, Strict Exam Timer & Handwritten A4 Bridge', () => {
  it('Test 1 — Full-Scale OB8-M2 Form A & Form B Paper 1 Physics (850–1050w Text A, >=550w Text B, Exact 21m Q1+Q3b & 9m 5-Part Q2)', () => {
    for (const formId of ['form_a', 'form_b'] as const) {
      const m2 = getOlevelSimulationPack('ob8-m2', formId)!;
      assert.ok(m2.paper1ComprehensionSpec);
      assert.ok(m2.paper1WritersEffectsSpec?.writersEffectsSpec);
      assert.ok(m2.paper1SummarySpec?.summaryPrecisSpec);

      const textAWords = countWords(
        m2.paper1ComprehensionSpec!.paragraphs.map((p) => p.text).join(' ')
      );
      const textBWords = countWords(
        m2.paper1SummarySpec!.paragraphs.map((p) => p.text).join(' ')
      );
      assert.ok(
        textAWords >= 850 && textAWords <= 1050,
        `OB8-M2 ${formId} Text A must be 850–1050 words, got ${textAWords}`
      );
      assert.ok(
        textBWords >= 550 && textBWords <= 700,
        `OB8-M2 ${formId} Text B must be >=550 words, got ${textBWords}`
      );

      // Exact 9 questions summing to 21 raw marks (16m Q1(a)-Q1(h) + 5m Q3(b))
      const qList = m2.paper1ComprehensionSpec!.comprehensionQuestions!;
      assert.equal(qList.length, 9, `OB8-M2 ${formId} must have 9 Q1+Q3b questions`);
      const totalCompMarks = qList.reduce((sum, q) => sum + q.maxMarks, 0);
      assert.equal(totalCompMarks, 21);

      const q1h = qList.find((q) => q.code === 'Q1(h)');
      const q3b = qList.find((q) => q.code === 'Q3(b)');
      assert.ok(q1h && q1h.maxMarks === 3 && q1h.requiresOwnWords === true);
      assert.ok(q3b && q3b.maxMarks === 5 && q3b.questionType === 'attitude_q3b_5m');

      // Exact 5-part Q2(a)-2(e) summing to 9 marks
      const q2Subs =
        m2.paper1WritersEffectsSpec!.writersEffectsSpec!.cambridge1123Q2SubQuestions!;
      assert.equal(q2Subs.length, 5);
      assert.deepEqual(
        q2Subs.map((s) => s.code),
        ['2(a)', '2(b)', '2(c)', '2(d)', '2(e)']
      );
      assert.equal(
        q2Subs.reduce((sum, s) => sum + s.maxMarks, 0),
        9
      );

      // End-to-end deterministic model evaluations pass across all 3 Paper 1 sections
      const compEval = evaluateOlevelPaper1Submission(
        m2.paper1ComprehensionSpec!,
        {
          mode: 'comprehension_and_attitude',
          subAnswers: Object.fromEntries(qList.map((q) => [q.id, q.modelAnswer])),
        }
      );
      assert.equal(compEval.passed, true);
      assert.ok(
        compEval.marksAwarded >= 19,
        `OB8-M2 ${formId} model comprehension must score >=19/21, got ${compEval.marksAwarded}`
      );

      const q2Eval = evaluateOlevelPaper1Submission(
        m2.paper1WritersEffectsSpec!,
        {
          mode: 'writers_effects_zoom',
          writersEffectsVariant: 'cambridge_1123_5part',
          q2SubAnswers: Object.fromEntries(
            q2Subs.map((s) => [s.id, s.modelAnswer])
          ),
          q2eSelectedRawPhrase: q2Subs[4]!.modelSelectedPhrase,
        }
      );
      assert.equal(q2Eval.passed, true);
      assert.equal(q2Eval.marksAwarded, 9);

      const sumEval = evaluateOlevelPaper1Submission(m2.paper1SummarySpec!, {
        mode: 'summary_and_precis_compression',
        summaryText: m2.paper1SummarySpec!.summaryPrecisSpec!.modelSummaryText,
      });
      assert.equal(sumEval.passed, true);
      assert.equal(sumEval.summaryBreakdown?.wordsOverCeiling, 0);
    }
  });

  it('Test 2 — Full-Scale OB8-M3 Form A & B Paper 2 Physics (>=400w Stimuli, 4 Title Choices), Dynamic Selected-Title Genre Grading & OB8-M4 Splice Fix', () => {
    for (const formId of ['form_a', 'form_b'] as const) {
      const m3 = getOlevelSimulationPack('ob8-m3', formId)!;
      const dirSpec = m3.paper2DirectedSpec!.directedSpec!;
      const compSpec = m3.paper2CompositionSpec!.compositionSpec!;

      const stimWords = countWords(
        dirSpec.stimulusTexts.map((t) => t.text).join(' ')
      );
      assert.ok(
        stimWords >= 400,
        `OB8-M3 ${formId} dual opposing stimuli must be >=400w, got ${stimWords}`
      );
      assert.equal(compSpec.titleOptions.length, 4);
      const descCount = compSpec.titleOptions.filter(
        (t) => t.genre === 'descriptive'
      ).length;
      const narrCount = compSpec.titleOptions.filter(
        (t) => t.genre === 'narrative'
      ).length;
      assert.equal(descCount, 2);
      assert.equal(narrCount, 2);

      const dirModelEval = evaluateOlevelPaper2Submission(
        m3.paper2DirectedSpec!,
        {
          activeTab: 'timed_studio',
          draftText: dirSpec.modelBand5Script,
        }
      );
      assert.equal(dirModelEval.passed, true);
    }

    // OB8-M3 Form A Option 1 verbatim preservation + dynamic genre resolution
    const m3a = getOlevelSimulationPack('ob8-m3', 'form_a')!;
    const compStudioA = m3a.paper2CompositionSpec!;
    assert.equal(compStudioA.compositionSpec!.titleOptions[0]?.id, 'm3a-c1');
    assert.equal(
      compStudioA.compositionSpec!.titleOptions[0]?.titleText,
      'Describe a wholesale flower market an hour before sunrise.'
    );

    const narrativeOption = compStudioA.compositionSpec!.titleOptions.find(
      (t) => t.genre === 'narrative'
    )!;
    assert.ok(narrativeOption, 'Form A must include narrative option');

    // Selecting Narrative Option 3 ("misaddressed parcel left at your doorstep") evaluates under Narrative rules (zero false EG-OB-04 descriptive plot drift!)
    const parcelNarrativeDraft = `
      The rain-spotted cardboard parcel sat wedged behind our porch railing when I unbolted the gate at seven o’clock. Its ink address belonged to House Forty-Two down the lane, yet the wax seal across the string carried my late grandfather’s stationery stamp; for a long moment I stood on the damp veranda wondering whether an old neighbour had sent back a forgotten ledger.

      First I checked the faded postmark beside the doorstep and walked swiftly down the narrow brick alley toward the retired watchmaker’s house. Inside his narrow workshop, brass gears ticked quietly beside a glass counter while an elderly woman waited nervously with an empty envelope in her palm. When I handed across the intact parcel, she exhaled softly and explained that it held her son’s missing passport folder dispatched from Islamabad before his morning flight.

      We paused beside the verandah steps as rain rattled across the iron awning; she insisted on thanking my family properly, yet I shook my head calmly and checked the courier slip one last time. Walking back toward our courtyard before school assembly, I realized how easily a hurried shrug at the doorstep could have ruined a stranger’s entire journey.
    `.trim();

    const narrEval = evaluateOlevelPaper2Submission(compStudioA, {
      activeTab: 'timed_studio',
      selectedTitleId: narrativeOption.id,
      draftText: parcelNarrativeDraft,
    });
    assert.equal(narrEval.compositionBreakdown?.genre, 'narrative');
    assert.equal(narrEval.compositionBreakdown?.plotDriftDetected, false);
    assert.equal(narrEval.triggeredGenomeIds.includes('EG-OB-04'), false);
    assert.equal(narrEval.passed, true);

    // Selecting Descriptive Option 1 (m3a-c1) still blocks sequential thief-chase plot drift (EG-OB-04)
    const plotDriftDraft =
      'First I woke up early and drove to the flower market with my cousin. Suddenly a thief grabbed a marigold basket and ran past the spice stalls while police chased him down the lane. Finally we went home safely and ate breakfast.';
    const descDriftEval = evaluateOlevelPaper2Submission(compStudioA, {
      activeTab: 'timed_studio',
      selectedTitleId: 'm3a-c1',
      draftText: plotDriftDraft,
    });
    assert.equal(descDriftEval.compositionBreakdown?.genre, 'descriptive');
    assert.equal(descDriftEval.compositionBreakdown?.plotDriftDetected, true);
    assert.ok(descDriftEval.triggeredGenomeIds.includes('EG-OB-04'));
    assert.equal(descDriftEval.passed, false);

    // OB8-M4 Form B model email splice fixed & passes evaluation
    const m4b = getOlevelSimulationPack('ob8-m4', 'form_b')!;
    const m4bEmailText = m4b.eslEmailSpec!.directedSpec!.modelBand5Script;
    assert.doesNotMatch(m4bEmailText, /while[\s\S]*however/i);
    const m4bEmailEval = evaluateOlevelPaper2Submission(m4b.eslEmailSpec!, {
      activeTab: 'timed_studio',
      draftText: m4bEmailText,
    });
    assert.equal(m4bEmailEval.passed, true);
  });

  it('Test 3 — Handwritten Words-Per-Line Density Calibrator Math & Storage Lifecycle', () => {
    assert.equal(DEFAULT_HANDWRITTEN_WORDS_PER_LINE, 9.0);
    assert.equal(computeWordsPerLineFromThreeLineSample(27), 9.0);
    assert.equal(computeWordsPerLineFromThreeLineSample(33), 11.0);
    assert.equal(computeWordsPerLineFromThreeLineSample(9), 5.0);
    assert.equal(computeWordsPerLineFromThreeLineSample(75), 15.0);
    assert.equal(clampHandwrittenWordsPerLine(Number.NaN), 9.0);
    assert.equal(clampHandwrittenWordsPerLine(8.74), 8.5);
    assert.equal(clampHandwrittenWordsPerLine(8.76), 9.0);

    const underBudget = estimateHandwrittenLineBudget({
      currentWordCount: 144,
      targetCeilingWords: 150,
      wordsPerLine: 9.0,
    });
    assert.equal(underBudget.currentEstimatedLines, 16.0);
    assert.equal(underBudget.ceilingEstimatedLines, 16.7);
    assert.equal(underBudget.remainingEstimatedLines, 0.7);
    assert.equal(underBudget.isOverLineBudget, false);
    assert.match(underBudget.summaryBadgeLabel, /16\.0 \/ 16\.7 handwritten lines/);
    assert.match(underBudget.examTipLabel, /Line 16/);

    const overBudget = estimateHandwrittenLineBudget({
      currentWordCount: 151,
      targetCeilingWords: 150,
      wordsPerLine: 9.0,
    });
    assert.equal(overBudget.isOverLineBudget, true);
    assert.equal(overBudget.remainingEstimatedLines, 0);

    const mem = createMemoryStorage();
    assert.equal(loadSavedWordsPerLine(mem), 9.0);
    assert.equal(saveWordsPerLine(11.5, mem), 11.5);
    assert.equal(mem.dump()[OLEVEL_HANDWRITING_WPL_KEY], '11.5');
    assert.equal(loadSavedWordsPerLine(mem), 11.5);
    clearSavedWordsPerLine(mem);
    assert.equal(loadSavedWordsPerLine(mem), 9.0);
  });

  it('Test 4 — submitOlevelArenaMockAction End-to-End 50-Mark Paper 1 (5-Part Q2) & Paper 2 (Selected Title + autoSubmittedOnExpiry)', async () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const prevGroq = process.env.GROQ_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.GROQ_API_KEY;

    try {
      // 1. OB8-M2 Form A with authentic 9q/21m Q1+Q3b, 5-part Q2(a)-(e) 9m, and 20m Summary = 50 marks
      const m2a = getOlevelSimulationPack('ob8-m2', 'form_a')!;
      const qList = m2a.paper1ComprehensionSpec!.comprehensionQuestions!;
      const q2Subs =
        m2a.paper1WritersEffectsSpec!.writersEffectsSpec!
          .cambridge1123Q2SubQuestions!;

      const m2Res = await submitOlevelArenaMockAction({
        slotId: 'ob8-m2',
        formId: 'form_a',
        examTrack: 'cambridge_1123',
        targetGrade: 'A_star',
        durationSec: 5400,
        p1SubAnswers: Object.fromEntries(qList.map((q) => [q.id, q.modelAnswer])),
        p1WritersEffectsVariant: 'cambridge_1123_5part',
        p1Q2SubAnswers: Object.fromEntries(
          q2Subs.map((s) => [s.id, s.modelAnswer])
        ),
        p1Q2eSelectedRawPhrase: q2Subs[4]!.modelSelectedPhrase,
        p1SummaryText:
          m2a.paper1SummarySpec!.summaryPrecisSpec!.modelSummaryText,
        strictExamMode: true,
        autoSubmittedOnExpiry: false,
      });

      assert.equal(m2Res.ok, true);
      assert.equal(m2Res.attempt?.maxMarks, 50);
      assert.ok(
        (m2Res.attempt?.achievedMarks ?? 0) >= 46,
        `Expected >=46/50 on Form A model sitting, got ${m2Res.attempt?.achievedMarks}`
      );
      assert.equal(m2Res.attempt?.predictedGrade, 'A*');
      assert.equal(m2Res.strictExamMode, true);
      assert.equal(m2Res.autoSubmittedOnExpiry, false);

      // 2. OB8-M3 Form A with selectedTitleId + autoSubmittedOnExpiry=true round-trip
      const m3a = getOlevelSimulationPack('ob8-m3', 'form_a')!;
      const m3Res = await submitOlevelArenaMockAction({
        slotId: 'ob8-m3',
        formId: 'form_a',
        examTrack: 'cambridge_1123',
        targetGrade: 'A_star',
        durationSec: 7200,
        p2DirectedText: m3a.paper2DirectedSpec!.directedSpec!.modelBand5Script,
        p2SelectedTitleId: 'm3a-c1',
        p2CompositionText:
          m3a.paper2CompositionSpec!.compositionSpec!.modelBand5Script,
        strictExamMode: true,
        autoSubmittedOnExpiry: true,
      });

      assert.equal(m3Res.ok, true);
      assert.equal(m3Res.attempt?.maxMarks, 50);
      assert.ok(
        (m3Res.attempt?.achievedMarks ?? 0) >= 42,
        `Expected >=42/50 on Paper 2 model sitting, got ${m3Res.attempt?.achievedMarks}`
      );
      assert.equal(m3Res.attempt?.predictedGrade, 'A*');
      assert.equal(m3Res.autoSubmittedOnExpiry, true);
      assert.equal(m3Res.attempt?.autoSubmittedOnExpiry, true);
    } finally {
      if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
    }
  });

  it('Test 5 — Strict Exam Timer, Print A4 Lined Booklet, Handwriting Bridge, CSS Floor & RLS-Only Security Audit', () => {
    const mockClientSrc = readRepoFile(
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx'
    );
    const p1StudioSrc = readRepoFile(
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx'
    );
    const cssSrc = readRepoFile('src/app/(student)/olevel/olevel.css');
    const globalsCss = readRepoFile('src/app/globals.css');

    // Strict exam sitting timer, 5-part Q2, print booklet & handwriting calibrator wired
    assert.match(mockClientSrc, /strictExamMode/);
    assert.match(mockClientSrc, /autoSubmittedOnExpiry/);
    assert.match(mockClientSrc, /Strict Sitting Active/);
    assert.match(mockClientSrc, /Print A4 Lined Booklet/);
    assert.match(mockClientSrc, /olevel-print-booklet/);
    assert.match(mockClientSrc, /estimateHandwrittenLineBudget/);
    assert.match(mockClientSrc, /cambridge_1123_5part/);
    assert.match(p1StudioSrc, /estimateHandwrittenLineBudget/);
    assert.match(p1StudioSrc, /Calibrate My Handwriting/);

    // globals.css untouched budget + olevel.css balanced braces, >=12px floor & @media print rules
    assert.ok(globalsCss.split('\n').length < 14450);
    const opens = (cssSrc.match(/\{/g) ?? []).length;
    const closes = (cssSrc.match(/\}/g) ?? []).length;
    assert.equal(opens, closes);
    assert.match(cssSrc, /@media print[\s\S]*?\.olevel-print-booklet/);
    for (const m of cssSrc.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
      const val = Number(m[1]);
      const unit = (m[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(val >= 12, `Sub-12px font-size in olevel.css: ${m[0]}`);
      } else if (unit === 'rem') {
        assert.ok(val >= 0.75, `Sub-0.75rem font-size in olevel.css: ${m[0]}`);
      }
    }

    // Zero <h3>, zero Cobalt/purple hex tokens
    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    for (const [label, src] of [
      ['OlevelMockSimulatorClient.tsx', mockClientSrc],
      ['OlevelPaper1ReadingSummaryStudio.tsx', p1StudioSrc],
      ['olevel.css', cssSrc],
    ] as const) {
      assert.doesNotMatch(src, /<h3\b/i, `${label} must contain zero <h3>`);
      assert.doesNotMatch(
        src,
        forbiddenPaletteRe,
        `${label} must contain zero Cobalt/purple hex tokens`
      );
    }

    // Strict RLS-only security law across all src/lib/olevel/* files
    const olevelLibDir = path.resolve(process.cwd(), 'src/lib/olevel');
    for (const file of fs.readdirSync(olevelLibDir)) {
      if (!file.endsWith('.ts')) continue;
      const src = fs.readFileSync(path.join(olevelLibDir, file), 'utf8');
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `src/lib/olevel/${file} must remain strictly RLS-only`
      );
    }
  });
});
