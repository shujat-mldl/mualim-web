import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { saveOlevelLessonStageAction } from '../src/lib/olevel/actions.ts';
import {
  getOlevelSimulationPack,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import { mapOralMarksToEndorsementGrade } from '../src/lib/olevel/board-oral-evaluator.ts';
import {
  buildOlevelLessonDraftKey,
  buildOlevelMockDraftKey,
  clearAllOlevelDraftSnapshots,
  loadOlevelDraftSnapshot,
  OLEVEL_DRAFT_STORAGE_PREFIX,
  removeOlevelDraftSnapshot,
  saveOlevelDraftSnapshot,
  type OlevelDraftStorageLike,
} from '../src/lib/olevel/draft-autosave.ts';
import {
  analyzeOlevelScriptSignals,
  evaluateOlevelSpokenReasoningRehearsal,
  mapSpeakingEndorsementGrade,
} from '../src/lib/olevel/mark-scheme-math.ts';
import { evaluateOlevelPaper1Submission } from '../src/lib/olevel/paper1-reading-evaluator.ts';
import {
  assessPromptCoherenceAndGibberish,
  evaluateOlevelPaper2Submission,
} from '../src/lib/olevel/paper2-writing-evaluator.ts';
import { getDevPreviewOlevelStore } from '../src/lib/olevel/queries.ts';
import {
  gradeOlevelPaper1SubmissionWithGroq,
  mergeGroqPaper1Evaluation,
} from '../src/lib/olevel/reading-groq-grader.ts';
import {
  enforceOlevelWritingRubricCeilings,
  gradeOlevelPaper2SubmissionWithGroq,
} from '../src/lib/olevel/writing-groq-grader.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function createMemoryStorage(): OlevelDraftStorageLike & {
  dump: () => Record<string, string>;
} {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    get length() {
      return store.size;
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    dump: () => Object.fromEntries(store.entries()),
  };
}

describe('Wave OB-R1 — Hybrid Cambridge 1123 Rubric Grading, Off-Topic/Gibberish Proofing, Mastery Persistence & Auto-Save', () => {
  it('Test 1 — Off-Topic & Gibberish Proofing + Authentic Band 5 Synonym Credit (OB8-M3 Form A Composition Stress-Test Triad) & Paper 1 Root Paraphrase Credit', () => {
    const m3FormA = getOlevelSimulationPack('ob8-m3', 'form_a');
    assert.ok(m3FormA?.paper2CompositionSpec, 'OB8-M3 Form A composition spec must exist');
    const compSpec = m3FormA!.paper2CompositionSpec!;

    // Case A: Off-topic Chemistry Lab Report stuffed with legacy sensory trigger words
    const chemistryStuffedEssay = `
      During our Tuesday chemistry titration experiment, hydrochloric acid reacted vigorously with sodium hydroxide inside the borosilicate flask while the Bunsen burner flickered beside the copper calorimeter. Metallic sparks glinted across the pipette scale as the burette shimmered beneath fluorescent ceiling strips, and footsteps echoed down the laboratory corridor between fume hoods.

      First, we calibrated the digital spectrophotometer and dissolved anhydrous calcium carbonate in distilled molar solution until effervescent bubbles hissed along the beaker rim. Although the blue litmus indicator shifted rapidly, the stoichiometric titration curve confirmed exact neutralization at 24.6 millilitres of alkaline reagent. Every glass condenser trembled gently as exothermic heat radiated through the ceramic tripod.

      Second, our lab partner recorded molar mass constants, oxidation states, and covalent electron shells inside the observation ledger while the exhaust turbine hummed continuously overhead. Whereas diluted acetic acid yielded sluggish equilibrium readings, concentrated sulfuric reagent accelerated precipitation across every numbered test tube on the slate bench.

      Finally, we neutralized residual reagents inside the chemical waste carboy, rinsed each volumetric flask with deionized water, and verified our percentage yield calculation against theoretical atomic weights. Consequently, the empirical titration data validated our laboratory hypothesis with minimal experimental variance.
    `.trim();

    const chemEval = evaluateOlevelPaper2Submission(compSpec, {
      activeTab: 'timed_studio',
      draftText: chemistryStuffedEssay,
    });
    assert.equal(chemEval.offTopicOrGibberishDetected, true);
    assert.equal(chemEval.promptRelevance, 'off_topic');
    assert.equal(chemEval.passed, false);
    assert.ok(
      chemEval.marksAwarded <= 6,
      `Off-topic chemistry lab essay must be capped <= 6/25, got ${chemEval.marksAwarded}`
    );
    assert.match(chemEval.estimatedGradeLabel, /Off-Topic/i);

    // Case B: Syntactically structured gibberish stuffed with a few English sensory words
    const gibberishEssay = `
      Blorp zibble flargle snorple quux trindle vlorp glinted across the zambor while krellish brontle wexed beside the plimber flickered. Meanwhile, snargle prondle frixed over every drobble quimber, and shimmered flibber gronkled steadily through the blorple corridor.

      Furthermore, trindle snorple flargled briskly into the zambor plimber whenever krellish quux echoed across the wexed veranda. Although drobble brontle cringled near the vlorp, every snargle frimble glinted along the blorp parapet and hummed gently beneath the quimber vault.

      Next, plimber flibber wexed quietly beside the gronkled trindle while zibble snorple drifted past the blorple lane. Even though vlorp cringled sharply, the krellish zambor shimmered around every flargle bracket and trembled across the drobble bench.

      Finally, quux brontle settled into the snargle plimber as blorp zibble faded beyond the frixed archway. Consequently, every trindle gronkled softly while flargle quimber flickered once more beside the wexed vlorp.
    `.trim();

    const gibEval = evaluateOlevelPaper2Submission(compSpec, {
      activeTab: 'timed_studio',
      draftText: gibberishEssay,
    });
    assert.equal(gibEval.offTopicOrGibberishDetected, true);
    assert.equal(gibEval.passed, false);
    assert.ok(
      gibEval.marksAwarded <= 6,
      `Gibberish essay must be capped <= 6/25, got ${gibEval.marksAwarded}`
    );

    // Case C: Authentic Band 5 A* flower-market-at-dawn descriptive essay using ZERO legacy 44 sensory words
    const legacy44SensoryRe =
      /\b(?:flickered|glinted|shimmered|echoed|hummed|whispered|clattered|murmured|rippled|billowed|glowed|trembled|crunched|hissed|rustled|swirled|spilled|pooled|drifted|scent|aroma|fragrance|amber|crimson|ochre|indigo|cobalt|velvet|damp|crisp|warm|bitter|acrid|sweet|metallic|silky|rough|coarse|faint|dim|luminous|shadowy|hushed|distant)\b/i;

    const authenticBand5FlowerMarketEssay = `
      Before sunrise touches the brick cornice of the walled city, the wholesale floral bazaar wakes in pale lilac twilight. Along the narrow paved lane, woven cane baskets stand brimming with jasmine buds, marigold chains, and dewy rose heads piled like soft pyramids against whitewashed shutters. Cool night air clings to the flagstones; beneath the iron awning, brass scales sway on braided twine while porters hoist moist jute sacks from wooden handcarts.

      Closer to the stone fountain, a veteran garland weaver threads ivory petals onto cotton string with astonishing speed. His weathered knuckles move in an unbroken cadence, knotting scarlet hibiscus beside pale tuberose until thick wreaths coil around his forearm. Beside him, an apprentice sprays chilled mist from a tin atomizer over fragile orchid stems, coating each translucent leaf in tiny pearl droplets. The mingled perfume of crushed basil, wet earth, and fresh-cut stems hangs thick between the narrow stalls.

      Slowly, apricot light spills over the tin roofs, turning puddles along the kerb into bright mirrors of slate and gold. Voices rise in rhythmic bargaining as wedding planners, shopkeepers, and cyclists crowd the flagstones to inspect tight rosebuds before noon heat can wilt their outer layers. Canvas tarpaulins snap in the morning breeze; silver coins clink into dented cashboxes; handbells chime from passing milk carts.

      By the time the first golden slant strikes the carved wooden archway, half the wicker hampers stand empty, leaving torn green leaves and stray saffron petals scattered across the slick paving stones. For a brief breath, the lane holds both stillness and celebration, perfumed by blossoms already travelling toward courtyards across the awakening city.
    `.trim();

    // Confirm zero reliance on the legacy 44-word list!
    assert.equal(
      legacy44SensoryRe.test(authenticBand5FlowerMarketEssay),
      false,
      `Authentic test essay unexpectedly matched legacy word: ${authenticBand5FlowerMarketEssay.match(legacy44SensoryRe)?.[0]}`
    );

    const coherenceCheck = assessPromptCoherenceAndGibberish(
      authenticBand5FlowerMarketEssay,
      [
        compSpec.compositionSpec!.taskInstruction,
        ...compSpec.compositionSpec!.titleOptions.map((t) => t.titleText),
      ]
    );
    assert.equal(coherenceCheck.isOffTopicOrGibberish, false);

    const band5Eval = evaluateOlevelPaper2Submission(compSpec, {
      activeTab: 'timed_studio',
      selectedTitleId: compSpec.compositionSpec!.titleOptions[0]?.id,
      draftText: authenticBand5FlowerMarketEssay,
    });
    assert.equal(band5Eval.offTopicOrGibberishDetected, false);
    assert.equal(band5Eval.passed, true);
    assert.ok(
      band5Eval.marksAwarded >= 21,
      `Authentic Band 5 synonym-rich essay must earn >= 21/25, got ${band5Eval.marksAwarded} (blockers: ${band5Eval.criticalBlockers.join('; ')})`
    );
    assert.match(band5Eval.estimatedGradeLabel, /A\*|Level 5/i);

    // Paper 1 morphological root paraphrase matching vs verbatim lift enforcement
    const ob2l1 = OLEVEL_AUTHORED_LESSONS_BY_ID['ob2-l1']!;
    assert.ok(ob2l1.content.paper1Studio);
    const p1Spec = ob2l1.content.paper1Studio!;
    const firstQ = p1Spec.comprehensionQuestions![0]!;
    const p1RootEval = evaluateOlevelPaper1Submission(p1Spec, {
      mode: 'comprehension_and_attitude',
      subAnswers: {
        [firstQ.id]: firstQ.modelAnswer,
      },
    });
    assert.ok(p1RootEval.marksAwarded > 0);
  });

  it('Test 2 — Server-Only Groq Cambridge 1123 Graders (Ceiling Locks, Safe Fallback, Zero service_role & Zero Client Imports)', async () => {
    const m3FormA = getOlevelSimulationPack('ob8-m3', 'form_a')!;
    const dirSpec = m3FormA.paper2DirectedSpec!;
    const compSpec = m3FormA.paper2CompositionSpec!;

    // 1. Off-topic ceiling lock overrides hallucinated high LLM marks
    const cleanDet = evaluateOlevelPaper2Submission(compSpec, {
      activeTab: 'timed_studio',
      draftText: compSpec.compositionSpec!.modelBand5Script,
    });
    const offTopicClamped = enforceOlevelWritingRubricCeilings({
      spec: compSpec,
      submission: {
        activeTab: 'timed_studio',
        draftText: compSpec.compositionSpec!.modelBand5Script,
      },
      deterministicEval: cleanDet,
      llmOutput: {
        promptRelevance: 'off_topic',
        firstCriterionMarks: 9,
        secondCriterionMarks: 14,
        examinerCoachingNote:
          'Response drifts off the set descriptive prompt and must be capped in Band 1.',
        strengths: ['Neat sentence punctuation throughout the script.'],
        sentenceRedlines: [],
      },
    });
    assert.equal(offTopicClamped.passed, false);
    assert.equal(offTopicClamped.evaluatedBy, 'groq_llm');
    assert.ok(offTopicClamped.marksAwarded <= 5);
    assert.ok((offTopicClamped.compositionBreakdown?.contentStructureMarks ?? 99) <= 2);
    assert.ok((offTopicClamped.compositionBreakdown?.styleAccuracyMarks ?? 99) <= 3);

    // 2. Colonial calque / verbatim lift deterministic breach caps LLM total <= 16/25
    const calqueDraft = `Respected Sir, I beg to state that we discussed about this issue and kindly do the needful to cope up with students giving an exam. ${dirSpec.directedSpec!.modelBand5Script}`;
    const calqueDet = evaluateOlevelPaper2Submission(dirSpec, {
      activeTab: 'timed_studio',
      draftText: calqueDraft,
    });
    const calqueClamped = enforceOlevelWritingRubricCeilings({
      spec: dirSpec,
      submission: { activeTab: 'timed_studio', draftText: calqueDraft },
      deterministicEval: calqueDet,
      llmOutput: {
        promptRelevance: 'on_topic',
        firstCriterionMarks: 9,
        secondCriterionMarks: 14,
        examinerCoachingNote:
          'Strong ideas across both texts, though colonial register slips lower writing register.',
        strengths: ['Balances both opposing passages clearly.'],
        sentenceRedlines: [
          {
            originalSpan: 'Respected Sir, I beg to state that we discussed about',
            upgradedSpan: 'Dear Principal, I am writing to evaluate',
            reason: 'Replace colonial petition register with modern formal Cambridge tone.',
          },
        ],
      },
    });
    assert.ok(
      calqueClamped.marksAwarded <= 16,
      `Calque breach must cap total <= 16/25, got ${calqueClamped.marksAwarded}`
    );
    assert.equal(calqueClamped.sentenceRedlines?.length, 1);

    // 3. Clean Band 5 LLM evaluation passes cleanly with redlines preserved
    const cleanGroq = enforceOlevelWritingRubricCeilings({
      spec: compSpec,
      submission: {
        activeTab: 'timed_studio',
        draftText: compSpec.compositionSpec!.modelBand5Script,
      },
      deterministicEval: cleanDet,
      llmOutput: {
        promptRelevance: 'on_topic',
        firstCriterionMarks: 9,
        secondCriterionMarks: 14,
        examinerCoachingNote:
          'Compelling Band 5 sensory framing with crisp pacing and controlled sentence rhythm.',
        strengths: ['Vivid concrete imagery grounded in the dawn market setting.'],
        sentenceRedlines: [
          {
            originalSpan: 'The market woke slowly.',
            upgradedSpan: 'Dawn crept across the wicker stalls, coaxing the narrow lane awake.',
            reason: 'Elevates simple clause into sensory Band 5 prose.',
          },
        ],
      },
    });
    assert.equal(cleanGroq.passed, true);
    assert.equal(cleanGroq.marksAwarded, 23);
    assert.equal(cleanGroq.evaluatedBy, 'groq_llm');
    assert.equal(cleanGroq.sentenceRedlines?.length, 1);

    // 4. Paper 1 merger credits LLM own-words recognition while capping off-topic
    const p1Spec = getOlevelSimulationPack('ob8-m2', 'form_a')!.paper1SummarySpec!;
    const p1Det = evaluateOlevelPaper1Submission(p1Spec, {
      mode: 'summary_and_precis_compression',
      summaryText: p1Spec.summaryPrecisSpec!.modelSummaryText,
    });
    const p1OffTopic = mergeGroqPaper1Evaluation({
      spec: p1Spec,
      submission: {
        mode: 'summary_and_precis_compression',
        summaryText: p1Spec.summaryPrecisSpec!.modelSummaryText,
      },
      deterministicEval: p1Det,
      llmOutput: {
        awardedMarks: 18,
        readingContentMarks: 13,
        writingConcisionMarks: 5,
        promptRelevance: 'off_topic',
        examinerCoachingNote: 'Summary drifted away from the required focus.',
        creditedParaphrasePoints: [],
      },
    });
    assert.equal(p1OffTopic.passed, false);
    assert.ok(p1OffTopic.marksAwarded <= Math.floor(p1Det.maxMarks * 0.25));

    // 5. Fallback when GROQ_API_KEY is absent
    const savedGroqKey = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const fb2 = await gradeOlevelPaper2SubmissionWithGroq(compSpec, {
        activeTab: 'timed_studio',
        draftText: compSpec.compositionSpec!.modelBand5Script,
      });
      assert.equal(fb2.evaluatedBy, 'deterministic_fallback');

      const fb1 = await gradeOlevelPaper1SubmissionWithGroq(p1Spec, {
        mode: 'summary_and_precis_compression',
        summaryText: p1Spec.summaryPrecisSpec!.modelSummaryText,
      });
      assert.equal(fb1.evaluatedBy, 'deterministic_fallback');
    } finally {
      if (savedGroqKey !== undefined) process.env.GROQ_API_KEY = savedGroqKey;
    }

    // 6. Strict RLS-only security check across ALL src/lib/olevel/* files + zero client imports of Groq graders
    const olevelLibDir = path.resolve(process.cwd(), 'src/lib/olevel');
    for (const entry of fs.readdirSync(olevelLibDir)) {
      if (!entry.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(olevelLibDir, entry), 'utf8');
      assert.doesNotMatch(
        content,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `src/lib/olevel/${entry} must remain strictly RLS-only`
      );
    }

    const olevelCompDir = path.resolve(
      process.cwd(),
      'src/components/features/olevel'
    );
    for (const entry of fs.readdirSync(olevelCompDir)) {
      if (!entry.endsWith('.tsx')) continue;
      const content = fs.readFileSync(path.join(olevelCompDir, entry), 'utf8');
      assert.doesNotMatch(
        content,
        /writing-groq-grader|reading-groq-grader/,
        `Client component ${entry} must never import server-only Groq graders`
      );
    }
  });

  it('Test 3 — Full masteryPayload Persistence Across Stages & Debounced Local Draft Auto-Save Lifecycle', async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const savedAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const savedGroq = process.env.GROQ_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.GROQ_API_KEY;

    try {
      const ob1l1 = OLEVEL_AUTHORED_LESSONS_BY_ID['ob1-l1']!;
      const modelScript = ob1l1.content.timedScriptStudio.modelResponseText;
      const anchors = ob1l1.content.timedScriptStudio.requiredContentAnchors;
      const spokenText = `I focused on ${anchors[0] ?? 'inference'} and ${anchors[1] ?? 'concision'} because the examiner penalises lifting and rewards own-words analysis.`;

      // Submit Stage 4 (index 3) and assert full masteryPayload persistence
      const stage4Res = await saveOlevelLessonStageAction({
        lessonId: 'ob1-l1',
        moduleId: 'ob1',
        stageIndex: 3,
        examTrack: 'cambridge_1123',
        scriptText: modelScript,
        spokenDefenseText: spokenText,
      });
      assert.equal(stage4Res.ok, true);
      assert.ok(stage4Res.spokenRehearsalFeedback?.evaluated);
      assert.equal(stage4Res.spokenRehearsalFeedback?.hasCausalReasoning, true);

      const store = getDevPreviewOlevelStore();
      const savedRec = store.progressByLessonId['ob1-l1'];
      assert.ok(savedRec?.masteryPayload, 'masteryPayload must be saved on Stage 4');
      assert.equal(savedRec!.masteryPayload!.scriptText, modelScript.trim());
      assert.equal(savedRec!.masteryPayload!.spokenDefenseText, spokenText);
      assert.ok(savedRec!.masteryPayload!.signalAnalysis);
      assert.ok(savedRec!.masteryPayload!.spokenRehearsalFeedback?.evaluated);
      assert.ok(savedRec!.masteryPayload!.savedAt.length > 10);

      // Submit Stage 5 (index 4) and assert Stage 4 masteryPayload is preserved (not wiped!)
      const recallAnswers = Object.fromEntries(
        ob1l1.content.genomeRecall.items.map((it) => [it.id, it.correctAnswer])
      );
      const stage5Res = await saveOlevelLessonStageAction({
        lessonId: 'ob1-l1',
        moduleId: 'ob1',
        stageIndex: 4,
        examTrack: 'cambridge_1123',
        recallAnswers,
      });
      assert.equal(stage5Res.ok, true);
      assert.equal(
        store.progressByLessonId['ob1-l1']?.masteryPayload?.scriptText,
        modelScript.trim(),
        'Stage 5 must preserve Stage 4 masteryPayload intact'
      );

      // Submit OB4 Paper 2 Stage 4 and assert paper2Submission + paper2Evaluation persistence
      const ob4l1 = OLEVEL_AUTHORED_LESSONS_BY_ID['ob4-l1']!;
      const ob4Model = ob4l1.content.paper2Studio!.directedSpec!.modelBand5Script;
      const p2Res = await saveOlevelLessonStageAction({
        lessonId: 'ob4-l1',
        moduleId: 'ob4',
        stageIndex: 3,
        examTrack: 'cambridge_1123',
        paper2Submission: {
          activeTab: 'timed_studio',
          draftText: ob4Model,
          spokenPitchText:
            'I structured this letter carefully because evaluating both texts fairly shows balanced R3 judgment.',
        },
      });
      assert.equal(p2Res.ok, true);
      const ob4Saved = store.progressByLessonId['ob4-l1']?.masteryPayload;
      assert.ok(ob4Saved?.paper2Submission);
      assert.ok(ob4Saved?.paper2Evaluation);
      assert.equal(ob4Saved?.paper2Evaluation?.evaluatedBy, 'deterministic_fallback');
    } finally {
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
      if (savedAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = savedAnon;
      if (savedGroq !== undefined) process.env.GROQ_API_KEY = savedGroq;
    }

    // Debounced local draft auto-save storage lifecycle
    const storage = createMemoryStorage();
    storage.setItem('unrelated_app_pref', 'keep-me');

    const lessonKey = buildOlevelLessonDraftKey('ob4-l1');
    const mockKey = buildOlevelMockDraftKey('ob8-m3', 'form_a');
    assert.ok(lessonKey.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX));
    assert.ok(mockKey.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX));

    assert.equal(
      saveOlevelDraftSnapshot(lessonKey, { draftText: 'Saved lesson prose' }, storage),
      true
    );
    assert.equal(
      saveOlevelDraftSnapshot(mockKey, { p2DirectedText: 'Saved mock prose' }, storage),
      true
    );

    const loadedLesson = loadOlevelDraftSnapshot<{ draftText: string }>(lessonKey, storage);
    assert.equal(loadedLesson?.payload.draftText, 'Saved lesson prose');
    assert.ok(loadedLesson?.savedAt);

    // Corrupt JSON returns null gracefully
    storage.setItem(lessonKey, '{corrupt-json');
    assert.equal(loadOlevelDraftSnapshot(lessonKey, storage), null);

    // removeOlevelDraftSnapshot removes only one key
    saveOlevelDraftSnapshot(lessonKey, { draftText: 'Restored' }, storage);
    removeOlevelDraftSnapshot(lessonKey, storage);
    assert.equal(loadOlevelDraftSnapshot(lessonKey, storage), null);
    assert.ok(loadOlevelDraftSnapshot(mockKey, storage));

    // clearAllOlevelDraftSnapshots clears all prefixed O-Level keys without touching unrelated keys
    saveOlevelDraftSnapshot(lessonKey, { draftText: 'Again' }, storage);
    const removedCount = clearAllOlevelDraftSnapshots(storage);
    assert.equal(removedCount, 2);
    assert.equal(storage.getItem('unrelated_app_pref'), 'keep-me');
  });

  it('Test 4 — Unified IGCSE Oral Endorsement Cutoffs (0..40 Parity), Directed-Writing EG-OB-10 Fix & Scored Spoken Reasoning Rehearsal', () => {
    // 1. Exact 0..40 parity between mark-scheme-math.ts and board-oral-evaluator.ts
    for (let score = 0; score <= 40; score += 1) {
      assert.equal(
        mapSpeakingEndorsementGrade(score),
        mapOralMarksToEndorsementGrade(score),
        `Oral endorsement cutoff mismatch at ${score}/40`
      );
    }
    assert.equal(mapSpeakingEndorsementGrade(34), 'Grade 1 (High)');
    assert.equal(mapSpeakingEndorsementGrade(33), 'Grade 2');
    assert.equal(mapSpeakingEndorsementGrade(28), 'Grade 2');
    assert.equal(mapSpeakingEndorsementGrade(27), 'Grade 3');
    assert.equal(mapSpeakingEndorsementGrade(22), 'Grade 3');
    assert.equal(mapSpeakingEndorsementGrade(15), 'Grade 4');
    assert.equal(mapSpeakingEndorsementGrade(14), 'Grade 5');

    // 2. Directed Writing mixes past stimulus evidence with present/modal recommendations WITHOUT triggering EG-OB-10
    const directedMixedTenseDraft = `
      Dear Principal, last term our council walked through the bus bay, stood beside the north gate, and watched how parents waited anxiously after dismissal. Today, however, every student walks safely when a warden stands at the crossing and watches the traffic closely, so our leadership team should expand supervised library hours because families deserve calm evening transport.
    `.trim();

    const dirSignals = analyzeOlevelScriptSignals(
      directedMixedTenseDraft,
      'directed_writing',
      ''
    );
    assert.equal(dirSignals.tenseShiftDetected, false);
    assert.equal(dirSignals.triggeredGenomeIds.includes('EG-OB-10'), false);

    // Narrative Composition with erratic past/present tense flipping still triggers EG-OB-10
    const erraticNarrativeDraft = `
      I walked through the wet alley, stepped over the broken gutter, and waited beside the iron gate. Suddenly the watchman turns toward me, stands beneath the flickering awning, and watches my trembling hands. Then I turned back, heard footsteps behind the wall, and rushed down the stone lane while he glances across the lane and waits for an answer.
    `.trim();
    const narSignals = analyzeOlevelScriptSignals(
      erraticNarrativeDraft,
      'narrative_composition',
      ''
    );
    assert.equal(narSignals.tenseShiftDetected, true);
    assert.equal(narSignals.triggeredGenomeIds.includes('EG-OB-10'), true);

    // 3. Scored Spoken Reasoning Rehearsal evaluator
    const tooShort = evaluateOlevelSpokenReasoningRehearsal({
      transcript: 'Good essay plan.',
      targetAnchors: ['connotation', 'atmosphere'],
    });
    assert.equal(tooShort.evaluated, false);
    assert.equal(tooShort.reasoningStrength, 'needs_reasoning');

    const noCausal = evaluateOlevelSpokenReasoningRehearsal({
      transcript:
        'I will write four paragraphs about the passage today and finish before time runs out on my desk.',
      targetAnchors: ['connotation', 'atmosphere'],
    });
    assert.equal(noCausal.evaluated, true);
    assert.equal(noCausal.hasCausalReasoning, false);
    assert.equal(noCausal.reasoningStrength, 'developing');
    assert.match(noCausal.coachingNote, /because|although|which shows/i);

    const strongRehearsal = evaluateOlevelSpokenReasoningRehearsal({
      transcript:
        'I chose this quote because its violent connotation builds an unsettling atmosphere, and therefore the reader senses the narrator’s growing panic immediately.',
      targetAnchors: ['connotation', 'atmosphere', 'panic'],
      taskContextLabel: 'Writer’s Effects',
    });
    assert.equal(strongRehearsal.evaluated, true);
    assert.equal(strongRehearsal.hasCausalReasoning, true);
    assert.equal(strongRehearsal.reasoningStrength, 'strong');
    assert.ok(strongRehearsal.matchedAnchors.length >= 2);
  });

  it('Test 5 — CSS Hygiene, Zero globals.css Diff, Zero <h3> / Cobalt / Purple / New Inline Styles & UI Wiring Audit', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(
      globalsCss.split('\n').length < 14450,
      'globals.css must stay below 14,450 lines'
    );
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must have 0 diff lines');

    const olevelCss = readRepoFile('src/app/(student)/olevel/olevel.css');
    const opens = (olevelCss.match(/\{/g) ?? []).length;
    const closes = (olevelCss.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, 'olevel.css must have balanced curly braces');
    assert.doesNotMatch(olevelCss, /font-size:\s*(?:[0-9]|1[01])px\b/);
    assert.doesNotMatch(olevelCss, /font-size:\s*0\.(?:[0-6]\d?|7[0-4])rem\b/);
    assert.match(olevelCss, /\.olevel-autosave-pill\b/);
    assert.match(olevelCss, /\.olevel-spoken-rehearsal-feedback\b/);
    assert.match(olevelCss, /\.olevel-redline-suggestions\b/);

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    assert.doesNotMatch(olevelCss, forbiddenColorRe);

    const uiFiles = [
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx',
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx',
    ];

    for (const rel of uiFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(src, /<h3\b/i, `${rel} must contain zero <h3> tags`);
      assert.doesNotMatch(src, forbiddenColorRe, `${rel} must contain zero Cobalt/purple hex tokens`);
      assert.match(src, /olevel-autosave-pill/, `${rel} must render .olevel-autosave-pill`);
      assert.match(src, /clearAllOlevelDraftSnapshots/, `${rel} must wipe drafts on Shared Lab sign-out`);

      // Confirm ZERO newly added inline style={{...}} attributes in git diff!
      const diffLines = execSync(`git diff -U0 -- "${rel}"`, {
        encoding: 'utf8',
      })
        .split('\n')
        .filter((line) => line.startsWith('+') && !line.startsWith('+++'));
      const addedInlineStyleLines = diffLines.filter((line) =>
        /style=\{\{/.test(line)
      );
      assert.equal(
        addedInlineStyleLines.length,
        0,
        `${rel} must not add any new inline style={{...}} attributes: ${addedInlineStyleLines.join('\n')}`
      );
    }

    assert.match(
      readRepoFile('src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'),
      /olevel-spoken-rehearsal-feedback/
    );
    assert.match(
      readRepoFile('src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx'),
      /olevel-spoken-rehearsal-feedback/
    );
    assert.match(
      readRepoFile('src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx'),
      /olevel-redline-suggestions/
    );
    assert.match(
      readRepoFile('src/components/features/olevel/OlevelMockSimulatorClient.tsx'),
      /buildOlevelMockDraftKey/
    );
  });
});
