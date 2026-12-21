import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  assignVoicesForListeningScript,
  computeLevenshteinDistance,
  countListeningAnswerWords,
  estimateIeltsListeningBand,
  evaluateIeltsListeningAttempt,
  evaluateIeltsListeningQuestion,
  normalizeListeningAnswer,
} from '../src/lib/ielts/listening-evaluator.ts';
import {
  buildDeterministicIeltsSpeakingEvaluation,
  clampSpeakingHalfBand,
  computeIeltsSpeakingCriterionBand,
  enforceIeltsSpeakingRubricCeilings,
  scanIeltsSpeakingSubmission,
  type IeltsSpeakingPromptResponseInput,
} from '../src/lib/ielts/speaking-evaluator.ts';
import { gradeIeltsSpeakingSubmission } from '../src/lib/ielts/speaking-groq-grader.ts';
import { isWhisperSilenceHallucination } from '../src/lib/speaking/helpers.ts';
import type { IeltsListeningQuestion } from '../src/types/ielts.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('IELTS Phase 3D — M5 Single-Play Listening Lab, M6 3-Part Speaking Examiner & Flagship Lessons ielts-m5-l1 / ielts-m6-l1', () => {
  it('loads and validates ielts-m5-l1 and ielts-m6-l1 through the full IELTS pipeline with exact metadata, speakers, distractors, and spiral bridges', () => {
    const fullReport = validateIeltsFullPipeline();
    assert.equal(
      fullReport.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${fullReport.errors.join('\n')}`
    );
    assert.equal(fullReport.generatedInSync, true);

    const loaded = loadAndValidateAuthoredIeltsModules({
      unitsDir: resolve(ROOT, 'curriculum/ielts/units'),
      strictAll: false,
    });
    assert.ok(
      loaded.authoredSkillLessonCount >= 6,
      `Expected >= 6 authored IELTS skill lessons, found ${loaded.authoredSkillLessonCount}`
    );

    const m5l1 = loaded.authoredLessonsById['ielts-m5-l1'];
    assert.ok(m5l1, 'Expected authored lesson ielts-m5-l1');
    assert.match(m5l1.content.eli5.urduMentalModel, /[\u0600-\u06FF]/);
    assert.equal(m5l1.content.mastery.kind, 'listening');
    if (m5l1.content.mastery.kind === 'listening') {
      assert.equal(m5l1.content.mastery.section, 1);
      assert.equal(m5l1.content.mastery.playedOnce, true);
      const distinctSpeakers = new Set(
        m5l1.content.mastery.scriptTurns.map((t) =>
          t.speaker.trim().toLowerCase()
        )
      );
      assert.equal(
        distinctSpeakers.size,
        2,
        `Expected strictly 2 distinct speakers in Section 1, found ${distinctSpeakers.size}`
      );
      const distractorTurns = m5l1.content.mastery.scriptTurns.filter(
        (t) => t.isDistractorTurn === true
      );
      assert.ok(
        distractorTurns.length >= 4,
        `Expected >= 4 distractor self-correction turns in ielts-m5-l1, found ${distractorTurns.length}`
      );
      assert.equal(m5l1.content.mastery.questions.length, 6);
    }

    const m6l1 = loaded.authoredLessonsById['ielts-m6-l1'];
    assert.ok(m6l1, 'Expected authored lesson ielts-m6-l1');
    assert.match(m6l1.content.eli5.urduMentalModel, /[\u0600-\u06FF]/);
    assert.deepEqual(
      m6l1.spiralBridges.map((b) => b.coreLessonId),
      ['u16-l1', 'u8-l1', 'u10-l2']
    );
    assert.equal(m6l1.content.mastery.kind, 'speaking');
    if (m6l1.content.mastery.kind === 'speaking') {
      assert.equal(m6l1.content.mastery.partFocus, 'part1_interview');
      assert.ok(
        (m6l1.content.mastery.part1Questions?.length ?? 0) >= 4,
        'Expected >= 4 Part 1 examiner questions in ielts-m6-l1'
      );
    }
  });

  it('evaluates Listening hyphenated word counts, word-limit penalties, exact spelling near-misses, official raw-to-band curve, and deterministic voice assignment', () => {
    assert.equal(countListeningAnswerWords(''), 0);
    assert.equal(countListeningAnswerWords('check-in'), 1);
    assert.equal(countListeningAnswerWords('ground-floor flat'), 2);
    assert.equal(countListeningAnswerWords('the check-in'), 2);
    assert.equal(normalizeListeningAnswer('  "GH4   8PN." '), 'gh4 8pn');
    assert.equal(
      computeLevenshteinDistance('accomodation', 'accommodation'),
      1
    );

    const hyphenQuestion: IeltsListeningQuestion = {
      id: 'q-hyphen',
      archetype: 'short_answer',
      prompt: 'Appointment label (ONE WORD ONLY):',
      maxWords: 1,
      acceptedAnswers: ['check-in'],
      distractorTrapNote: 'Hyphenated compound counts as 1 word.',
    };

    const spellingQuestion: IeltsListeningQuestion = {
      id: 'q-spell',
      archetype: 'form_note_table_completion',
      prompt: 'Form name (ONE WORD ONLY):',
      maxWords: 1,
      acceptedAnswers: ['accommodation'],
      highMortalitySpellingWord: 'accommodation',
      distractorTrapNote: 'Double c and double m.',
    };

    const mapQuestion: IeltsListeningQuestion = {
      id: 'q-map',
      archetype: 'map_plan_diagram_labelling',
      prompt: 'Locate the east reading courtyard:',
      acceptedAnswers: ['C'],
      distractorTrapNote: 'Turn right past the main stairs.',
    };

    // Hyphenated compound passes ONE WORD ONLY
    const hyphenPass = evaluateIeltsListeningQuestion(
      hyphenQuestion,
      'check-in'
    );
    assert.equal(hyphenPass.isCorrect, true);
    assert.equal(hyphenPass.wordCount, 1);
    assert.equal(hyphenPass.exceededWordLimit, false);

    // Extra article breaks ONE WORD ONLY limit -> 0 marks
    const hyphenOver = evaluateIeltsListeningQuestion(
      hyphenQuestion,
      'the check-in'
    );
    assert.equal(hyphenOver.isCorrect, false);
    assert.equal(hyphenOver.wordCount, 2);
    assert.equal(hyphenOver.exceededWordLimit, true);

    // 1-letter spelling slip on high-mortality noun -> 0 marks + diagnostic flags
    const spellSlip = evaluateIeltsListeningQuestion(
      spellingQuestion,
      'accomodation'
    );
    assert.equal(spellSlip.isCorrect, false);
    assert.equal(spellSlip.nearMissSpellingOrPlural, true);
    assert.equal(spellSlip.highMortalitySpellingSlip, true);

    // Map/option prefix matching works cleanly
    const mapPass = evaluateIeltsListeningQuestion(
      mapQuestion,
      'C — East Courtyard'
    );
    assert.equal(mapPass.isCorrect, true);

    // Official Listening raw-to-band curve (full 0.0–9.0 range)
    assert.equal(estimateIeltsListeningBand(39, 40), 9.0);
    assert.equal(estimateIeltsListeningBand(35, 40), 8.0);
    assert.equal(estimateIeltsListeningBand(32, 40), 7.5);
    assert.equal(estimateIeltsListeningBand(30, 40), 7.0);
    assert.equal(estimateIeltsListeningBand(23, 40), 6.0);
    assert.equal(estimateIeltsListeningBand(10, 40), 4.0);
    assert.equal(estimateIeltsListeningBand(8, 40), 3.5);
    assert.equal(estimateIeltsListeningBand(5, 40), 2.5);
    assert.equal(estimateIeltsListeningBand(1, 40), 1.0);
    assert.equal(estimateIeltsListeningBand(0, 40), 0.0);

    // Full attempt check
    const attempt = evaluateIeltsListeningAttempt(
      [hyphenQuestion, spellingQuestion, mapQuestion],
      {
        'q-hyphen': 'check-in',
        'q-spell': 'accomodation',
        'q-map': 'C',
      }
    );
    assert.equal(attempt.correctCount, 2);
    assert.equal(attempt.totalQuestions, 3);
    assert.equal(attempt.scorePct, 67);
    assert.equal(attempt.passed, true);
    assert.equal(attempt.spellingNearMissCount, 1);
    assert.ok(
      attempt.recommendedErrorGenomeTags.includes(
        'listening_high_mortality_spelling'
      )
    );

    // Deterministic speaker-to-voice mapping across turns
    const voices = assignVoicesForListeningScript([
      { speaker: 'Housing Officer', voiceHint: 'female', line: 'Hello.' },
      { speaker: 'Tariq', voiceHint: 'male', line: 'Good morning.' },
      { speaker: 'Housing Officer', voiceHint: 'female', line: 'How can I help?' },
      { speaker: 'Tariq', voiceHint: 'male', line: 'Confirming my inspection.' },
    ]);
    assert.equal(voices.length, 4);
    assert.equal(voices[0], voices[2]);
    assert.equal(voices[1], voices[3]);
    assert.notEqual(voices[0], voices[1]);
  });

  it('enforces IELTS Speaking telemetry scans, official ceiling caps (FC/LR/P & Part 2 under-run), and deterministic 4-criterion grading', () => {
    assert.equal(clampSpeakingHalfBand(7.3), 7.5);
    assert.equal(computeIeltsSpeakingCriterionBand(7.0, 7.0, 7.0, 6.0), 7.0);
    assert.equal(computeIeltsSpeakingCriterionBand(6.0, 6.0, 6.5, 6.5), 6.5);

    // 1. Clipped answers + 2 clichés + Quiet-Lab typed mode -> FC <= 5.5, LR <= 6.0, P <= 6.0
    const weakResponses: IeltsSpeakingPromptResponseInput[] = [
      {
        promptId: 'part1-q1',
        partLabel: 'part1',
        promptText: 'Morning or evening?',
        transcript: 'Morning because every coin has two sides.',
        durationSec: 0,
        inputMode: 'typed_quiet_lab',
      },
      {
        promptId: 'part1-q2',
        partLabel: 'part1',
        promptText: 'Home or library?',
        transcript: 'Home because students burn the midnight oil.',
        durationSec: 0,
        inputMode: 'typed_quiet_lab',
      },
    ];
    const weakScan = scanIeltsSpeakingSubmission({
      partFocus: 'part1_interview',
      responses: weakResponses,
    });
    assert.equal(weakScan.shortClippedAnswerCount, 2);
    assert.equal(weakScan.memorizedClichesFound.length, 2);
    assert.equal(weakScan.voiceRecordedCount, 0);

    const cappedWeak = enforceIeltsSpeakingRubricCeilings(
      { FC: 7.5, LR: 7.5, GRA: 7.5, P: 7.5 },
      weakScan
    );
    assert.ok(cappedWeak.criteria.FC <= 5.5);
    assert.ok(cappedWeak.criteria.LR <= 6.0);
    assert.ok(cappedWeak.criteria.P <= 6.0);
    assert.ok(
      cappedWeak.ceilingAppliedReasons.some((r) =>
        r.includes('Quiet-Lab typed mode')
      )
    );

    // 2. Part 2 Long Turn severe under-run -> FC <= 6.0
    const part2UnderResponses: IeltsSpeakingPromptResponseInput[] = [
      {
        promptId: 'part2-cue-card',
        partLabel: 'part2',
        promptText: 'Describe a memorable workplace mentor.',
        transcript:
          'Last summer I worked with a civil engineer who taught me how to inspect drainage blueprints carefully during monsoon preparation.',
        durationSec: 42,
        inputMode: 'voice',
      },
    ];
    const part2Scan = scanIeltsSpeakingSubmission({
      partFocus: 'part2_long_turn',
      responses: part2UnderResponses,
    });
    assert.equal(part2Scan.part2DurationUnderRun, true);
    assert.ok(part2Scan.estimatedWpm !== null && part2Scan.estimatedWpm > 0);
    const cappedPart2 = enforceIeltsSpeakingRubricCeilings(
      { FC: 7.5, LR: 7.5, GRA: 7.5, P: 7.5 },
      part2Scan
    );
    assert.ok(cappedPart2.criteria.FC <= 6.0);

    // 3. Strong well-expanded voice Part 1 session -> passes with Band >= 6.5
    const strongResponses: IeltsSpeakingPromptResponseInput[] = [
      {
        promptId: 'part1-q1',
        partLabel: 'part1',
        promptText: 'Morning or evening?',
        transcript:
          'Honestly, I tend to handle demanding tasks early in the morning because my focus stays much sharper before messages start piling up, whereas by evening I feel drained. For instance, yesterday I finished my engineering summary before nine.',
        durationSec: 18,
        inputMode: 'voice',
      },
      {
        promptId: 'part1-q2',
        partLabel: 'part1',
        promptText: 'Home or shared workspace?',
        transcript:
          'Actually, I prefer a quiet campus library although home feels more comfortable at first. Specifically, watching peers stay disciplined keeps me off my phone whenever I face complex reading assignments.',
        durationSec: 16,
        inputMode: 'voice',
      },
    ];
    const strongEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part1_interview',
      responses: strongResponses,
      rubricFocusNotes: {
        FC: 'Natural 3-sentence expansion.',
        LR: 'Natural everyday collocations.',
        GRA: 'Complex contrastive clauses.',
        P: 'Clear thought-group chunking.',
      },
    });
    assert.equal(strongEval.graderMode, 'deterministic_fallback');
    assert.equal(strongEval.passed, true);
    assert.ok(
      strongEval.overallBand >= 6.5,
      `Expected strong voice Part 1 submission to score >= 6.5, got ${strongEval.overallBand}`
    );
    assert.ok(strongEval.criteria.P.band >= 6.5);

    // 4. ClickUp z8rctf56mr: Empty/unanswered, silent VAD hallucination, and gibberish Speaking -> Official Band 0.0
    const emptySpeakingEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part1_interview',
      responses: [
        {
          promptId: 'part1-q1',
          partLabel: 'part1',
          promptText: 'Morning or evening?',
          transcript: '',
          durationSec: 0,
          inputMode: 'typed_quiet_lab',
        },
      ],
      rubricFocusNotes: {
        FC: 'Natural 3-sentence expansion.',
        LR: 'Natural everyday collocations.',
        GRA: 'Complex contrastive clauses.',
        P: 'Clear thought-group chunking.',
      },
    });
    assert.equal(emptySpeakingEval.overallBand, 0.0);
    assert.equal(emptySpeakingEval.criteria.FC.band, 0.0);
    assert.equal(emptySpeakingEval.criteria.LR.band, 0.0);
    assert.equal(emptySpeakingEval.criteria.GRA.band, 0.0);
    assert.equal(emptySpeakingEval.criteria.P.band, 0.0);
    assert.equal(emptySpeakingEval.passed, false);

    assert.equal(
      isWhisperSilenceHallucination({
        transcript: 'Thank you.',
        vadPhonationRatio: 0.0,
        vadSampledFrames: 20,
      }),
      true
    );
    assert.equal(
      isWhisperSilenceHallucination({
        transcript: 'Thank you.',
        segments: [{ start: 0, end: 2, text: 'Thank you.', no_speech_prob: 0.55 }],
      }),
      true
    );

    const silentVoiceEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part1_interview',
      responses: [
        {
          promptId: 'part1-q1',
          partLabel: 'part1',
          promptText: 'Morning or evening?',
          transcript: 'Thank you.',
          durationSec: 6,
          inputMode: 'voice',
          phonationRatio: 0.0,
        },
      ],
      rubricFocusNotes: {
        FC: 'Natural 3-sentence expansion.',
        LR: 'Natural everyday collocations.',
        GRA: 'Complex contrastive clauses.',
        P: 'Clear thought-group chunking.',
      },
    });
    assert.equal(silentVoiceEval.overallBand, 0.0);
    assert.equal(silentVoiceEval.passed, false);

    const gibberishSpeakingEval = buildDeterministicIeltsSpeakingEvaluation({
      partFocus: 'part1_interview',
      responses: [
        {
          promptId: 'part1-q1',
          partLabel: 'part1',
          promptText: 'Morning or evening?',
          transcript: 'sdfds asdf',
          durationSec: 5,
          inputMode: 'typed_quiet_lab',
        },
      ],
      rubricFocusNotes: {
        FC: 'Natural 3-sentence expansion.',
        LR: 'Natural everyday collocations.',
        GRA: 'Complex contrastive clauses.',
        P: 'Clear thought-group chunking.',
      },
    });
    assert.equal(gibberishSpeakingEval.overallBand, 0.0);
    assert.equal(gibberishSpeakingEval.passed, false);
  });

  it('guards speaking-groq-grader.ts against browser execution, falls back deterministically without GROQ_API_KEY, and maintains zero forbidden terms across all Phase 3D files', async () => {
    const sampleInput = {
      partFocus: 'part1_interview' as const,
      responses: [
        {
          promptId: 'part1-q1',
          partLabel: 'part1' as const,
          promptText: 'How do you manage busy deadlines?',
          transcript:
            'Actually, I break large assignments into small evening blocks because starting early lowers pressure, whereas leaving everything to the final night always causes careless slips. For instance, last week I mapped out two lab reports on Sunday.',
          durationSec: 19,
          inputMode: 'voice' as const,
        },
      ],
      rubricFocusNotes: {
        FC: 'Speak smoothly across 3 sentences.',
        LR: 'Use natural collocations.',
        GRA: 'Blend complex and simple clauses.',
        P: 'Chunk sentences naturally.',
      },
    };

    // 1. Browser window guard
    const g = globalThis as Record<string, unknown>;
    const prevWindow = g.window;
    g.window = {};
    try {
      await assert.rejects(
        () => gradeIeltsSpeakingSubmission(sampleInput),
        /server context/i
      );
    } finally {
      if (prevWindow === undefined) {
        delete g.window;
      } else {
        g.window = prevWindow;
      }
    }

    // 2. Deterministic fallback when GROQ_API_KEY is unset
    const prevKey = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const fallbackResult = await gradeIeltsSpeakingSubmission(sampleInput);
      assert.equal(fallbackResult.graderMode, 'deterministic_fallback');
      assert.equal(fallbackResult.passed, true);
      assert.ok(fallbackResult.overallBand >= 6.0);
    } finally {
      if (prevKey !== undefined) {
        process.env.GROQ_API_KEY = prevKey;
      }
    }

    // 3. Zero forbidden terms across all new Phase 3D files
    const phase3dFiles = [
      'curriculum/ielts/units/m5.json',
      'curriculum/ielts/units/m6.json',
      'src/lib/ielts/listening-evaluator.ts',
      'src/lib/ielts/speaking-evaluator.ts',
      'src/lib/ielts/speaking-groq-grader.ts',
      'src/components/features/ielts/IeltsListeningMasteryStudio.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
    ] as const;

    for (const relPath of phase3dFiles) {
      const content = readRepoFile(relPath);
      const forbidden = findIeltsForbiddenTerms(content);
      assert.deepEqual(
        forbidden,
        [],
        `${relPath} must contain ZERO forbidden terms, found: ${forbidden.join(', ')}`
      );
    }
  });

  it('enforces client-bundle isolation, Shared-Lab sign-out hygiene, Cobalt recording-only discipline, and Workspace wiring', () => {
    const listeningStudio = readRepoFile(
      'src/components/features/ielts/IeltsListeningMasteryStudio.tsx'
    );
    const speakingStudio = readRepoFile(
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx'
    );
    const workspace = readRepoFile(
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
    );
    const globalsCss = readRepoFile('src/app/(student)/ielts/ielts.css');

    // Zero imports from generated-ielts or speaking-groq-grader in client studios
    for (const [name, src] of [
      ['IeltsListeningMasteryStudio.tsx', listeningStudio],
      ['IeltsSpeakingMasteryStudio.tsx', speakingStudio],
    ] as const) {
      assert.doesNotMatch(
        src,
        /generated-ielts|speaking-groq-grader/,
        `${name} must never import generated-ielts or speaking-groq-grader`
      );
      assert.match(
        src,
        /subscribeLabSignOut/,
        `${name} must subscribe to subscribeLabSignOut for Shared-Lab privacy`
      );
    }

    // Cobalt hygiene: ZERO Cobalt in Listening UI or static Speaking TSX; Cobalt ONLY on .ielts-speaking-mic-btn.is-recording in globals.css
    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;
    assert.doesNotMatch(
      listeningStudio,
      cobaltRegex,
      'IeltsListeningMasteryStudio.tsx must contain ZERO Cobalt tokens'
    );
    assert.doesNotMatch(
      speakingStudio,
      cobaltRegex,
      'IeltsSpeakingMasteryStudio.tsx must keep Cobalt restricted strictly to .ielts-speaking-mic-btn.is-recording in CSS'
    );
    assert.match(
      speakingStudio,
      /ielts-speaking-mic-btn[\s\S]{0,60}is-recording/,
      'IeltsSpeakingMasteryStudio.tsx must toggle .ielts-speaking-mic-btn.is-recording on active capture'
    );

    const phase3dCssStart = globalsCss.indexOf('IELTS PHASE 3D');
    assert.ok(phase3dCssStart > 0, 'Expected IELTS PHASE 3D CSS section in globals.css');
    const phase3dCss = globalsCss.slice(phase3dCssStart);
    assert.match(
      phase3dCss,
      /\.ielts-speaking-mic-btn\.is-recording\s*\{[^}]*#1D4ED8/
    );
    const phase3dWithoutRecordingRule = phase3dCss.replace(
      /\.ielts-speaking-mic-btn\.is-recording\s*\{[^}]*\}/g,
      ''
    );
    assert.doesNotMatch(
      phase3dWithoutRecordingRule,
      /#1D4ED8|#2563EB|--cobalt-/i,
      'Phase 3D CSS must restrict Cobalt strictly to .ielts-speaking-mic-btn.is-recording'
    );

    // Workspace wiring
    assert.match(workspace, /IeltsListeningMasteryStudio/);
    assert.match(workspace, /IeltsSpeakingMasteryStudio/);
    assert.match(workspace, /Single-Play Listening Lab & Distractor Audit/);
    assert.match(
      workspace,
      /IELTS Speaking Examiner Studio \(FC · LR · GRA · P\)/
    );
  });
});
