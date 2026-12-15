import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  speakingFeedbackApiResponseSchema,
  speakingFeedbackRequestSchema,
  speakingFeedbackResponseSchema,
  speakingRetryRequestSchema,
  speakingRetryResponseSchema,
  speakingSessionCreateRequestSchema,
  speakingSessionCreateResponseSchema,
  speakingTurnApiResponseSchema,
  speakingTurnRequestSchema,
  transcribeResponseSchema,
  whisperVerboseResponseSchema,
} from '../src/lib/groq/schemas.ts';
import {
  buildOpeningCoachMessage,
  canTriggerSpacebarShortcut,
  computeVerifiedSpeechSec,
  formatDurationMMSS,
  getRubricBand,
  matchSpokenVocabularyWord,
  MAX_AUDIO_UPLOAD_BYTES,
  MAX_SINGLE_TURN_SEC,
  parseSpeakingQueryParams,
  resolveRetryRecoveryStrategy,
  validateAudioUpload,
} from '../src/lib/speaking/helpers.ts';

describe('Speaking-First Verification Helpers', () => {
  it('computeVerifiedSpeechSec returns 0 for empty or whitespace transcripts', () => {
    assert.equal(computeVerifiedSpeechSec([], '', 15), 0);
    assert.equal(computeVerifiedSpeechSec(undefined, '   \n\t  ', 20), 0);
    assert.equal(
      computeVerifiedSpeechSec(
        [{ start: 0, end: 5, text: 'hello', no_speech_prob: 0.1 }],
        '   ',
        5
      ),
      0
    );
  });

  it('computeVerifiedSpeechSec excludes noisy/silent segments and sums valid speech segments accurately', () => {
    const segments = [
      { start: 0, end: 3.4, text: 'Last winter we visited Lahore Fort.', no_speech_prob: 0.08 },
      { start: 3.4, end: 8.4, text: '   ', no_speech_prob: 0.92 },
      { start: 8.4, end: 11.2, text: '[fan noise]', no_speech_prob: 0.88 },
      { start: 11.2, end: 15.8, text: 'We walked across the main courtyard.', no_speech_prob: 0.12 },
    ];

    // Valid segments: 3.4s + 4.6s = 8.0s
    assert.equal(
      computeVerifiedSpeechSec(
        segments,
        'Last winter we visited Lahore Fort. We walked across the main courtyard.',
        20
      ),
      8
    );

    // Caps safely against clientDurationSec
    assert.equal(
      computeVerifiedSpeechSec(
        segments,
        'Last winter we visited Lahore Fort. We walked across the main courtyard.',
        6
      ),
      6
    );

    // All-noisy segments yield 0 even if transcript text exists
    assert.equal(
      computeVerifiedSpeechSec(
        [{ start: 0, end: 4, text: 'um', no_speech_prob: 0.91 }],
        'um',
        4
      ),
      0
    );
  });

  it('validateAudioUpload rejects empty, oversized (>5MB), and non-audio uploads while accepting opus webm', () => {
    const emptyRes = validateAudioUpload(0, 'audio/webm;codecs=opus');
    assert.equal(emptyRes.ok, false);
    if (!emptyRes.ok) assert.equal(emptyRes.status, 400);

    const oversizedRes = validateAudioUpload(
      MAX_AUDIO_UPLOAD_BYTES + 1,
      'audio/webm;codecs=opus'
    );
    assert.equal(oversizedRes.ok, false);
    if (!oversizedRes.ok) assert.equal(oversizedRes.status, 413);

    const badMimeRes = validateAudioUpload(4096, 'image/png');
    assert.equal(badMimeRes.ok, false);
    if (!badMimeRes.ok) assert.equal(badMimeRes.status, 415);

    assert.equal(validateAudioUpload(48_000, 'audio/webm;codecs=opus').ok, true);
    assert.equal(validateAudioUpload(48_000, 'audio/webm').ok, true);
    assert.equal(validateAudioUpload(48_000, 'audio/mp4').ok, true);
    assert.equal(validateAudioUpload(48_000, 'audio/wav').ok, true);
  });

  it('buildOpeningCoachMessage omits Space when spaceShortcut is false and includes Space when true', () => {
    const withoutSpace = buildOpeningCoachMessage(
      'Telling a Story About Lahore Fort',
      false
    );
    assert.equal(/\bspace\b/i.test(withoutSpace.openingMessage), false);
    assert.equal(/hamza/i.test(withoutSpace.openingMessage), false);
    assert.equal(withoutSpace.initialHints.length, 3);

    const withSpace = buildOpeningCoachMessage(
      'Telling a Story About Lahore Fort',
      true
    );
    assert.equal(/\bspace\b/i.test(withSpace.openingMessage), true);
    assert.equal(withSpace.initialHints.length, 3);
  });
});

describe('Milestone 3A Speaking API Zod Schemas', () => {
  const validSessionId = '550e8400-e29b-41d4-a716-446655440000';
  const validCardId = '660e8400-e29b-41d4-a716-446655440001';

  it('validates session create request and response schemas', () => {
    const parsedReq = speakingSessionCreateRequestSchema.safeParse({
      unitId: 'u4',
      lessonId: 'u4-l2',
      topicTitle: 'Telling a Story About Lahore Fort',
    });
    assert.equal(parsedReq.success, true);
    if (parsedReq.success) {
      assert.equal(parsedReq.data.spaceShortcut, false);
    }

    assert.equal(
      speakingSessionCreateResponseSchema.safeParse({
        sessionId: validSessionId,
        openingTurn: {
          speaker: 'ai',
          turnIndex: 0,
          transcript: 'Assalam-o-Alaikum! Click the microphone when you are ready.',
        },
        initialHints: ['Start with "Last winter..."'],
      }).success,
      true
    );
  });

  it('validates whisper verbose and transcribe response schemas', () => {
    assert.equal(
      whisperVerboseResponseSchema.safeParse({
        text: 'Last winter we visited Lahore Fort.',
        duration: 4.1,
        segments: [
          {
            start: 0,
            end: 4.1,
            text: 'Last winter we visited Lahore Fort.',
            no_speech_prob: 0.05,
          },
        ],
      }).success,
      true
    );

    assert.equal(
      transcribeResponseSchema.safeParse({
        transcript: '',
        verifiedDurationSec: 0,
      }).success,
      true
    );
  });

  it('validates turn, feedback, and retry API schemas', () => {
    assert.equal(
      speakingTurnRequestSchema.safeParse({
        sessionId: validSessionId,
        topicTitle: 'Lahore Fort',
        stage: 'intermediate',
        recentTurns: [],
        studentTranscript: 'Last winter I went to Lahore Fort.',
        durationSec: 6,
      }).success,
      true
    );

    assert.equal(
      speakingTurnApiResponseSchema.safeParse({
        coachReply: 'Nice past-tense control! What impressed you most?',
        inlineTip: null,
        nextHints: ['What impressed me most was...'],
        shouldWrapUp: false,
        activeSpeakingSec: 18,
        xpAwarded: 20,
      }).success,
      true
    );

    assert.equal(
      speakingFeedbackRequestSchema.safeParse({ sessionId: validSessionId })
        .success,
      true
    );

    const validFeedbackCore = {
      overallScore: 81,
      dimensions: [
        { key: 'Grammar Accuracy', score: 75 },
        { key: 'Clear Pronunciation', score: 85 },
        { key: 'Sentence Structure', score: 79 },
        { key: 'Vocabulary Choice', score: 82 },
        { key: 'Fluency & Pacing', score: 80 },
        { key: 'Staying on Topic', score: 87 },
      ],
      coachingCards: [
        {
          focusArea: 'Past-Tense Verbs',
          title: 'Use past simple after Yesterday',
          originalText: 'Yesterday I go to the science lab.',
          mistakeSummary: 'Base verb "go" used after "Yesterday".',
          explanation: 'Use "went" for finished past events.',
          improvedText: 'Yesterday I went to the science lab.',
        },
      ],
    };

    assert.equal(
      speakingFeedbackResponseSchema.safeParse(validFeedbackCore).success,
      true
    );

    assert.equal(
      speakingFeedbackApiResponseSchema.safeParse({
        sessionId: validSessionId,
        topicTitle: 'Lahore Fort',
        activeSpeakingSec: 42,
        ...validFeedbackCore,
        coachingCards: [
          {
            ...validFeedbackCore.coachingCards[0],
            id: validCardId,
            retried: false,
            retriedAt: null,
          },
        ],
      }).success,
      true
    );

    assert.equal(
      speakingRetryRequestSchema.safeParse({
        sessionId: validSessionId,
        cardId: validCardId,
        retryTranscript: 'Yesterday I went to the science lab.',
      }).success,
      true
    );

    assert.equal(
      speakingRetryResponseSchema.safeParse({
        cardId: validCardId,
        retried: true,
        xpAwarded: 35,
        allRetriesMastered: true,
      }).success,
      true
    );
  });

  it('enforces tightened per-turn durationSec <= 120 boundary', () => {
    assert.equal(MAX_SINGLE_TURN_SEC, 120);

    const base = {
      sessionId: validSessionId,
      topicTitle: 'Lahore Fort',
      stage: 'intermediate' as const,
      recentTurns: [],
      studentTranscript: 'Last winter we visited Lahore Fort.',
    };

    assert.equal(
      speakingTurnRequestSchema.safeParse({ ...base, durationSec: 2 }).success,
      true
    );
    assert.equal(
      speakingTurnRequestSchema.safeParse({ ...base, durationSec: 120 })
        .success,
      true
    );
    assert.equal(
      speakingTurnRequestSchema.safeParse({ ...base, durationSec: 121 })
        .success,
      false
    );
    assert.equal(
      speakingTurnRequestSchema.safeParse({ ...base, durationSec: 1 }).success,
      false
    );
  });
});

describe('Milestone 3B Speaking Studio & Feedback UI Helpers', () => {
  it('canTriggerSpacebarShortcut enforces opt-in, focus guards, modal lock, repeat suppression, and valid states', () => {
    const allowedBase = {
      spaceShortcutEnabled: true,
      modalOpen: false,
      activeTagName: 'BODY',
      isContentEditable: false,
      isRepeat: false,
      studioState: 'idle' as const,
    };

    assert.equal(canTriggerSpacebarShortcut(allowedBase), true);
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, studioState: 'recording' }),
      true
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, spaceShortcutEnabled: false }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, modalOpen: true }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, isRepeat: true }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, activeTagName: 'INPUT' }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, activeTagName: 'BUTTON' }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, isContentEditable: true }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({
        ...allowedBase,
        studioState: 'transcribing',
      }),
      false
    );
    assert.equal(
      canTriggerSpacebarShortcut({ ...allowedBase, studioState: 'thinking' }),
      false
    );
  });

  it('parseSpeakingQueryParams normalizes unit, lesson, and topic query params', () => {
    assert.deepEqual(
      parseSpeakingQueryParams({
        unit: ' u4 ',
        lesson: ['u4-l2', 'ignored'],
        topic: 'Telling a Story About Lahore Fort',
      }),
      {
        unitId: 'u4',
        lessonId: 'u4-l2',
        topic: 'Telling a Story About Lahore Fort',
      }
    );

    assert.deepEqual(parseSpeakingQueryParams({ unit: '  ', topic: '' }), {
      unitId: null,
      lessonId: null,
      topic: null,
    });
  });

  it('resolveRetryRecoveryStrategy prioritizes preserved transcript over preserved blob', () => {
    assert.equal(
      resolveRetryRecoveryStrategy({
        pendingTranscript: 'Yesterday I visited Lahore Fort.',
        hasLastBlob: true,
      }),
      'retry_turn'
    );
    assert.equal(
      resolveRetryRecoveryStrategy({
        pendingTranscript: null,
        hasLastBlob: true,
      }),
      'retry_upload'
    );
    assert.equal(
      resolveRetryRecoveryStrategy({
        pendingTranscript: '   ',
        hasLastBlob: false,
      }),
      'none'
    );
  });

  it('getRubricBand and formatDurationMMSS compute bands and timers accurately', () => {
    assert.equal(getRubricBand(80).label, 'Strong');
    assert.equal(getRubricBand(94).label, 'Strong');
    assert.equal(getRubricBand(79).label, 'Developing');
    assert.equal(getRubricBand(65).label, 'Developing');
    assert.equal(getRubricBand(64).label, 'Focus Area');
    assert.equal(getRubricBand(0).label, 'Focus Area');

    assert.equal(formatDurationMMSS(0), '00:00');
    assert.equal(formatDurationMMSS(65), '01:05');
    assert.equal(formatDurationMMSS(-5), '00:00');
  });

  it('matchSpokenVocabularyWord matches derivational word families while rejecting unrelated words and empty transcripts', () => {
    const derivationalPairs: Array<[string, string]> = [
      ['collaborate', 'Our science team values strong collaboration during lab builds.'],
      ['collaboration', 'Students collaborate smoothly when roles are clear.'],
      ['preserve', 'National heritage preservation protects historic monuments.'],
      ['sustainable', 'Our campus club promotes water sustainability every week.'],
      ['architecture', 'The courtyard features remarkable Mughal architectural details.'],
      ['summary', 'I am summarizing the two main claims from the article.'],
      ['clarify', 'Thank you for that helpful clarification on step two.'],
      ['persuade', 'She gave a persuasive presentation about solar classrooms.'],
      ['polite', 'We always greet visitors politely at the school gate.'],
      ['accomplish', 'Finishing the science model was a proud accomplishment.'],
    ];

    for (const [target, transcript] of derivationalPairs) {
      assert.equal(
        matchSpokenVocabularyWord(target, transcript).matched,
        true,
        `Expected "${target}" to match derivational transcript: "${transcript}"`
      );
    }

    // Strictly reject unrelated words and empty/whitespace transcripts
    assert.equal(
      matchSpokenVocabularyWord('architecture', 'I read an interesting article today.').matched,
      false
    );
    assert.equal(
      matchSpokenVocabularyWord('preserve', 'Everyone was present at assembly.').matched,
      false
    );
    assert.equal(
      matchSpokenVocabularyWord('summary', 'Last summer was very warm in Lahore.').matched,
      false
    );
    assert.equal(matchSpokenVocabularyWord('collaborate', '').matched, false);
    assert.equal(matchSpokenVocabularyWord('collaborate', '   \n\t ').matched, false);
  });
});
