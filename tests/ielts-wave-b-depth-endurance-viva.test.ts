import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  areEquivalentCommonwealthSpellings,
  evaluateIeltsListeningQuestion,
} from '../src/lib/ielts/listening-evaluator.ts';
import { getIeltsSimulationBundleBySlotId } from '../src/lib/ielts/queries.ts';
import { evaluateIeltsReadingQuestion } from '../src/lib/ielts/reading-evaluator.ts';
import {
  buildDeterministicIeltsSpeakingEvaluation,
  MEMORIZED_SPEAKING_CLICHE_WATCHLIST,
} from '../src/lib/ielts/speaking-evaluator.ts';
import { scanIeltsContrastiveGrammar } from '../src/lib/ielts/writing-evaluator.ts';
import { ONBOARDING_TOUR_REGISTRY } from '../src/lib/onboarding/tour-registry.ts';
import type {
  IeltsListeningQuestion,
  IeltsReadingQuestion,
} from '../src/types/ielts.ts';

const ROOT_DIR = resolve(process.cwd());

const countWords = (text: string): number =>
  text.trim().split(/\s+/u).filter(Boolean).length;

describe('IELTS Wave B — Clause-Tap Noticing, Playable Spoken Models, WebAudio VAD, 40-Item M8 Endurance, Commonwealth Spelling & Viva Co-Op', () => {
  it('1. validates 40/40 Stage-3 Clause-Tap Noticing + Band 7.0 Plateau Ladders and 6/6 M6 Playable Band 8.0 Spoken Models', () => {
    const full = validateIeltsFullPipeline();
    assert.equal(
      full.ok,
      true,
      `validateIeltsFullPipeline failed:\n${full.errors.join('\n')}`
    );
    assert.ok(full.authored, 'Authored IELTS modules must load');
    assert.equal(full.authored.authoredSkillLessonCount, 40);

    const lessons = Object.values(full.authored.authoredLessonsById);
    assert.equal(lessons.length, 40);

    let speakingLessonCount = 0;
    let totalSpokenModels = 0;

    for (const lesson of lessons) {
      const noticing = lesson.content.coreConcept.clauseTapNoticing;
      assert.ok(noticing, `${lesson.id} must define clauseTapNoticing`);
      assert.ok(
        noticing.clauses.length >= 3 && noticing.clauses.length <= 5,
        `${lesson.id} clauseTapNoticing must have 3..5 clauses`
      );
      const slipCount = noticing.clauses.filter((c) => c.isCeilingSlip).length;
      assert.equal(
        slipCount,
        1,
        `${lesson.id} clauseTapNoticing must mark strictly 1 ceiling slip`
      );

      const b7 = lesson.content.coreConcept.band7CeilingSpecimen;
      assert.ok(b7, `${lesson.id} must define band7CeilingSpecimen`);
      assert.ok(b7.excerpt.length >= 16);
      assert.ok(b7.plateauNote.length >= 16);

      if (lesson.content.mastery.kind === 'speaking') {
        speakingLessonCount += 1;
        const sp = lesson.content.mastery;
        const models = [
          ...(sp.part1ModelResponses ?? []),
          ...(sp.cueCard?.band8SpokenModel ? [sp.cueCard.band8SpokenModel] : []),
          ...(sp.part3FollowUps ?? [])
            .map((f) => f.band8SpokenModel)
            .filter((m): m is NonNullable<typeof m> => Boolean(m)),
        ];

        if (sp.part1Questions) {
          assert.equal(
            sp.part1ModelResponses?.length,
            sp.part1Questions.length,
            `${lesson.id} part1ModelResponses length must match part1Questions`
          );
        }
        if (sp.cueCard) {
          assert.ok(
            sp.cueCard.band8SpokenModel,
            `${lesson.id} cueCard must include band8SpokenModel`
          );
        }
        if (sp.part3FollowUps) {
          for (const fu of sp.part3FollowUps) {
            assert.ok(
              fu.band8SpokenModel,
              `${lesson.id} part3FollowUps item must include band8SpokenModel`
            );
          }
        }

        for (const model of models) {
          totalSpokenModels += 1;
          assert.ok(
            model.stressMarkedTranscript.includes('|'),
            `${lesson.id} spoken model must contain '|' chunk markers`
          );
          assert.equal(
            scanIeltsContrastiveGrammar(model.cleanSpokenText).length,
            0,
            `${lesson.id} spoken model must have 0 contrastive slips`
          );
          const lower = model.cleanSpokenText.toLowerCase();
          for (const cliche of MEMORIZED_SPEAKING_CLICHE_WATCHLIST) {
            assert.equal(
              lower.includes(cliche.toLowerCase()),
              false,
              `${lesson.id} spoken model must not contain cliché "${cliche}"`
            );
          }
        }
      }
    }

    assert.equal(speakingLessonCount, 6);
    assert.ok(totalSpokenModels >= 20, `Expected >= 20 M6 spoken models, got ${totalSpokenModels}`);
  });

  it('2. verifies m8.json 40-item Listening & Academic/GT Reading endurance densities, bundle assembly (s2..s5), and 120/120 primary-answer grading accuracy', async () => {
    const full = validateIeltsFullPipeline();
    const pack = full.authored?.authoredEndurancePack;
    assert.ok(pack, 'm8.json endurance pack must be loaded');

    // Listening density & 40/40 grading
    assert.equal(pack.listeningSections.length, 4);
    let lstWords = 0;
    let lstCount = 0;
    for (const sec of pack.listeningSections) {
      lstWords += sec.mastery.scriptTurns.reduce(
        (sum, t) => sum + countWords(t.line),
        0
      );
      assert.ok(
        sec.mastery.scriptTurns.filter((t) => t.isDistractorTurn).length >= 2
      );
      for (const q of sec.mastery.questions) {
        lstCount += 1;
        const graded = evaluateIeltsListeningQuestion(q, q.acceptedAnswers[0]!);
        assert.equal(
          graded.isCorrect,
          true,
          `Listening ${q.id} primary answer failed evaluator`
        );
      }
    }
    assert.equal(lstCount, 40);
    assert.ok(lstWords >= 2200, `Expected >= 2,200 Listening words, got ${lstWords}`);
    assert.equal(
      pack.listeningSections[1]?.mastery.mapPlanSpec?.compassOrientation,
      'north_up'
    );

    // Academic Reading density & 40/40 grading
    assert.equal(pack.academicReadingPassages.length, 3);
    let acadWords = 0;
    let acadCount = 0;
    for (const p of pack.academicReadingPassages) {
      acadWords += p.mastery.paragraphs.reduce(
        (sum, para) => sum + countWords(para.text),
        0
      );
      for (const q of p.mastery.questions) {
        acadCount += 1;
        const graded = evaluateIeltsReadingQuestion(q, q.acceptedAnswers[0]!);
        assert.equal(
          graded.isCorrect,
          true,
          `Academic Reading ${q.id} primary answer failed evaluator`
        );
      }
    }
    assert.equal(acadCount, 40);
    assert.ok(
      acadWords >= 2450,
      `Expected >= 2,450 Academic Reading words, got ${acadWords}`
    );

    // GT Reading density & 40/40 grading
    assert.equal(pack.generalTrainingReadingPassages.length, 3);
    let gtWords = 0;
    let gtCount = 0;
    for (const p of pack.generalTrainingReadingPassages) {
      gtWords += p.mastery.paragraphs.reduce(
        (sum, para) => sum + countWords(para.text),
        0
      );
      for (const q of p.mastery.questions) {
        gtCount += 1;
        const graded = evaluateIeltsReadingQuestion(q, q.acceptedAnswers[0]!);
        assert.equal(
          graded.isCorrect,
          true,
          `GT Reading ${q.id} primary answer failed evaluator`
        );
      }
    }
    assert.equal(gtCount, 40);
    assert.ok(gtWords >= 2200, `Expected >= 2,200 GT Reading words, got ${gtWords}`);

    // Verify getIeltsSimulationBundleBySlotId wires 40-item packs into s2, s3, s4, s5
    const [s2, s3, s4, s5] = await Promise.all([
      getIeltsSimulationBundleBySlotId('ielts-m8-s2', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s3', 'general_training'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s4', 'academic'),
      getIeltsSimulationBundleBySlotId('ielts-m8-s5', 'academic'),
    ]);

    const countQs = <T extends { mastery: { questions: readonly unknown[] } }>(
      list?: readonly T[]
    ) => (list ?? []).reduce((acc, item) => acc + item.mastery.questions.length, 0);

    assert.equal(countQs(s2?.listeningSections), 40);
    assert.equal(countQs(s2?.readingPassages), 40);
    assert.equal(countQs(s3?.listeningSections), 40);
    assert.equal(countQs(s3?.readingPassages), 40);
    assert.equal(countQs(s4?.listeningSections), 40);
    assert.equal(countQs(s5?.readingPassages), 40);
    assert.equal(countQs(s5?.gtReadingPassages), 40);
  });

  it('3. verifies bidirectional Commonwealth UK/US orthography equivalence while rejecting genuine misspellings and word-cap violations', () => {
    const dualPairs: Array<[string, string]> = [
      ['colour', 'color'],
      ['organisation', 'organization'],
      ['travelling', 'traveling'],
      ['centres', 'centers'],
      ['programmes', 'programs'],
      ['urbanisation policy', 'urbanization policy'],
      ['defence budget', 'defense budget'],
      ['aluminium foil', 'aluminum foil'],
    ];

    for (const [uk, us] of dualPairs) {
      assert.equal(
        areEquivalentCommonwealthSpellings(uk, us),
        true,
        `Expected ${uk} <-> ${us} to match`
      );
      assert.equal(
        areEquivalentCommonwealthSpellings(us, uk),
        true,
        `Expected ${us} <-> ${uk} to match`
      );
    }

    // Reject genuine spelling mistakes
    assert.equal(
      areEquivalentCommonwealthSpellings('enviroment', 'environment'),
      false
    );
    assert.equal(
      areEquivalentCommonwealthSpellings('goverment', 'government'),
      false
    );

    const listeningQ: IeltsListeningQuestion = {
      id: 'cw-l-1',
      archetype: 'sentence_summary_completion',
      prompt: 'Enter the policy term (NO MORE THAN TWO WORDS):',
      maxWords: 2,
      acceptedAnswers: ['urbanisation policy'],
      distractorTrapNote: 'Dual UK/US accepted.',
    };
    assert.equal(
      evaluateIeltsListeningQuestion(listeningQ, 'urbanization policy').isCorrect,
      true
    );
    // Strict maxWords check still rejects 3-word answer
    const overCapListening = evaluateIeltsListeningQuestion(
      listeningQ,
      'the urbanization policy'
    );
    assert.equal(overCapListening.isCorrect, false);
    assert.equal(overCapListening.exceededWordLimit, true);

    const readingQ: IeltsReadingQuestion = {
      id: 'cw-r-1',
      archetype: 'short_answer',
      prompt: 'Enter the community hub word (ONE WORD ONLY):',
      maxWords: 1,
      acceptedAnswers: ['centres'],
      proofParagraphLabel: 'A',
      proofQuote: 'regional distribution centres',
      explanation: 'Dual UK/US spelling accepted.',
    };
    assert.equal(evaluateIeltsReadingQuestion(readingQ, 'centers').isCorrect, true);
    assert.equal(
      evaluateIeltsReadingQuestion(readingQ, 'enviroment').isCorrect,
      false
    );
  });

  it('4. enforces WebAudio VAD pause-continuity ceiling on choppy recordings and rewards smooth voiced delivery', () => {
    const richTranscript =
      'Although municipal transit upgrades demand substantial upfront capital, investing in dedicated electric bus corridors reduces peak commuter emissions reliably. For instance, expanding off-peak regional shuttles in Lahore lets university students reach campuses on predictable schedules without relying on congested private vehicles.';

    const rubricFocusNotes = {
      FC: 'Maintain smooth clause-level rhythm without mid-clause stalls.',
      LR: 'Use precise topic collocations rather than rehearsed idioms.',
      GRA: 'Control subordinate clauses without double conjunctions.',
      P: 'Place tonic stress on key contrast words across thought groups.',
    };

    const choppyEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part3_discussion',
      rubricFocusNotes,
      responses: [
        {
          promptId: 'p3-1',
          partLabel: 'part3',
          promptText: 'Should cities prioritize public transport over highways?',
          transcript: richTranscript,
          durationSec: 26,
          inputMode: 'voice',
          phonationRatio: 0.39,
          longPauseCount: 6,
        },
      ],
    });

    assert.ok(
      choppyEval.criteria.FC.band <= 6.0,
      `Expected FC <= 6.0 for choppy VAD, got ${choppyEval.criteria.FC.band}`
    );
    assert.ok(
      choppyEval.criteria.P.band <= 6.0,
      `Expected P <= 6.0 for choppy VAD, got ${choppyEval.criteria.P.band}`
    );
    assert.ok(
      choppyEval.ceilingAppliedReasons.some((r) => /continuity|pause/i.test(r)),
      'Expected acoustic speech-continuity ceiling reason'
    );

    const smoothEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part3_discussion',
      rubricFocusNotes,
      responses: [
        {
          promptId: 'p3-1',
          partLabel: 'part3',
          promptText: 'Should cities prioritize public transport over highways?',
          transcript: richTranscript,
          durationSec: 26,
          inputMode: 'voice',
          phonationRatio: 0.72,
          longPauseCount: 1,
        },
      ],
    });

    assert.ok(
      smoothEval.criteria.P.band > choppyEval.criteria.P.band,
      `Expected smooth VAD P (${smoothEval.criteria.P.band}) > choppy P (${choppyEval.criteria.P.band})`
    );
    assert.equal(
      smoothEval.ceilingAppliedReasons.some((r) => /continuity|pause/i.test(r)),
      false,
      'Smooth VAD delivery must not trigger continuity ceiling'
    );
  });

  it('5. verifies Wave B UI contracts, tour synchronization, zero forbidden/cobalt terms, and strict client-bundle isolation', () => {
    const hubSrc = readFileSync(
      resolve(ROOT_DIR, 'src/components/features/ielts/IeltsHubClient.tsx'),
      'utf8'
    );
    const workspaceSrc = readFileSync(
      resolve(
        ROOT_DIR,
        'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
      ),
      'utf8'
    );
    const speakingSrc = readFileSync(
      resolve(
        ROOT_DIR,
        'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx'
      ),
      'utf8'
    );
    const simSrc = readFileSync(
      resolve(
        ROOT_DIR,
        'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
      ),
      'utf8'
    );
    const recorderSrc = readFileSync(
      resolve(ROOT_DIR, 'src/lib/audio/recorder.ts'),
      'utf8'
    );

    // Feature contracts
    assert.match(hubSrc, /Active Synthesis Forge/);
    assert.match(hubSrc, /Verify Band 8\.0 Synthesis/);
    assert.match(hubSrc, /40 Listening Qs · 40 Reading Qs/);

    assert.match(workspaceSrc, /Zero-Spoiler Clause-Tap Noticing/);
    assert.match(workspaceSrc, /Reveal 3-Tier Specimen Ladder/);
    assert.match(workspaceSrc, /band7CeilingSpecimen/);

    assert.match(speakingSrc, /1-on-1 Solo Viva/);
    assert.match(speakingSrc, /2-Up Classmate Viva Co-Op/);
    assert.match(speakingSrc, /Swap Examiner &amp; Candidate Roles/);
    assert.match(speakingSrc, /Listen 1\.0x Natural/);
    assert.match(speakingSrc, /Shadow 0\.85x Calm/);
    assert.match(speakingSrc, /Speech Continuity:/);

    assert.match(simSrc, /90s\/Item Target/);
    assert.match(simSrc, /Commonwealth Ear & UK Format Guide/);
    assert.match(recorderSrc, /phonationRatio/);
    assert.match(recorderSrc, /longPauseCount/);

    // Client-bundle isolation & zero forbidden / cobalt / legacy strings
    const clientFiles = [
      'src/lib/audio/recorder.ts',
      'src/lib/ielts/listening-evaluator.ts',
      'src/lib/ielts/reading-evaluator.ts',
      'src/lib/ielts/speaking-evaluator.ts',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
    ];

    for (const relPath of clientFiles) {
      const src = readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
      assert.deepEqual(
        findIeltsForbiddenTerms(src),
        [],
        `Forbidden IELTS term in ${relPath}`
      );
      assert.doesNotMatch(src, /Hear Model|Generate Fresh AI/);
      assert.doesNotMatch(src, /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i);
      assert.doesNotMatch(
        src,
        /from\s+['"][^'"]*(?:generated-ielts|lib\/ielts\/queries|writing-groq-grader|speaking-groq-grader|curriculum\/)/
      );
    }

    // IELTS Spotlight Tours synced and clean
    const ieltsTourPayload = [
      ONBOARDING_TOUR_REGISTRY['ielts-hub'],
      ONBOARDING_TOUR_REGISTRY['ielts-lesson'],
      ONBOARDING_TOUR_REGISTRY['ielts-simulation'],
    ];
    assert.deepEqual(findIeltsForbiddenTerms(ieltsTourPayload), []);
    const serializedTours = JSON.stringify(ieltsTourPayload);
    assert.match(serializedTours, /Active Synthesis Forge/);
    assert.match(serializedTours, /Clause-Tap Noticing/);
    assert.match(serializedTours, /2-Up Classmate Viva Co-Op/);
    assert.match(serializedTours, /90s\/item/i);
    assert.match(serializedTours, /Commonwealth/);
  });
});
