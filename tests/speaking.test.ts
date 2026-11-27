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
  computeVerifiedSpeechSec,
  MAX_AUDIO_UPLOAD_BYTES,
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
});
