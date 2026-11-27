import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countWords,
  deriveUnitStatuses,
  getLessonStatus,
  getUnitProgressPct,
  getWordCountStatus,
  isLessonMilestoneEligible,
  isStep4Complete,
} from '../src/lib/curriculum/progress-logic.ts';
import {
  proficiencyStageSchema,
  speakingFeedbackRequestSchema,
  speakingFeedbackResponseSchema,
  speakingTurnRequestSchema,
  speakingTurnResponseSchema,
  transcribeResponseSchema,
  verifySchoolRequestSchema,
  verifySchoolResponseSchema,
  writingEvaluateRequestSchema,
  writingEvaluateResponseSchema,
} from '../src/lib/groq/schemas.ts';

describe('Mualim Domain Progress Logic', () => {
  it('getLessonStatus classifies 0 steps as upcoming, 1-4 as active, and 5 as completed', () => {
    const lesson = { id: 'u4-l2' };
    assert.equal(getLessonStatus(lesson, []), 'upcoming');
    assert.equal(getLessonStatus(lesson, [0]), 'active');
    assert.equal(getLessonStatus(lesson, [0, 1]), 'active');
    assert.equal(getLessonStatus(lesson, [0, 1, 2, 3]), 'active');
    assert.equal(getLessonStatus(lesson, [0, 1, 2, 3, 4]), 'completed');
    // Duplicate or out-of-range step indices must not falsely complete a lesson
    assert.equal(getLessonStatus(lesson, [0, 0, 1, 1, 99, -1]), 'active');
  });

  it('getUnitProgressPct aggregates strictly per lesson and isolates sibling lessons', () => {
    const unit4 = {
      lessons: [
        { id: 'u4-l1' },
        { id: 'u4-l2' },
        { id: 'u4-l3' },
        { id: 'u4-l4' },
        { id: 'u4-l5' },
      ],
    };
    const unit5 = {
      lessons: [{ id: 'u5-l1' }, { id: 'u5-l2' }],
    };

    const progressMap = {
      'u4-l1': { completedSteps: [0, 1, 2, 3, 4] },
      'u4-l2': { completedSteps: [0, 1] },
      // Unrelated unit progress must not leak into Unit 4 or Unit 5
      'u1-l1': { completedSteps: [0, 1, 2, 3, 4] },
    };

    // 7 of 25 steps = 28%
    assert.equal(getUnitProgressPct(unit4 as never, progressMap), 28);
    // Sibling unit u5 has 0 progress
    assert.equal(getUnitProgressPct(unit5 as never, progressMap), 0);
    // Empty unit returns 0 safely
    assert.equal(getUnitProgressPct({ lessons: [] }, progressMap), 0);
  });

  it('isStep4Complete requires BOTH Grammar and Writing completion', () => {
    assert.equal(isStep4Complete(false, false), false);
    assert.equal(isStep4Complete(true, false), false);
    assert.equal(isStep4Complete(false, true), false);
    assert.equal(isStep4Complete(true, true), true);
  });

  it('isLessonMilestoneEligible requires Steps 1-4 (indices 0, 1, 2, 3)', () => {
    assert.equal(isLessonMilestoneEligible([]), false);
    assert.equal(isLessonMilestoneEligible([0, 1, 2]), false);
    assert.equal(isLessonMilestoneEligible([0, 1, 3, 4]), false);
    assert.equal(isLessonMilestoneEligible([0, 1, 2, 3]), true);
    assert.equal(isLessonMilestoneEligible([0, 1, 2, 3, 4]), true);
  });

  it('getWordCountStatus enforces <40 below, 40-120 in_range, and >120 above', () => {
    assert.equal(getWordCountStatus(0), 'below');
    assert.equal(getWordCountStatus(39), 'below');
    assert.equal(getWordCountStatus(40), 'in_range');
    assert.equal(getWordCountStatus(85), 'in_range');
    assert.equal(getWordCountStatus(120), 'in_range');
    assert.equal(getWordCountStatus(121), 'above');
    assert.equal(countWords('  Lahore   Fort was   built  '), 4);
    assert.equal(countWords('   '), 0);
  });

  it('deriveUnitStatuses advances active unit from u4 to u5 when u4 completes and keeps Advanced locked', () => {
    const mockUnits = [
      { id: 'u4', orderIndex: 4, stage: 'Intermediate', lessons: [{ id: 'u4-l1' }] },
      { id: 'u5', orderIndex: 5, stage: 'Intermediate', lessons: [{ id: 'u5-l1' }] },
      { id: 'u7', orderIndex: 7, stage: 'Advanced', lessons: [] },
    ];

    const statusesAfterU4 = deriveUnitStatuses(mockUnits as never, {
      'u4-l1': { completedSteps: [0, 1, 2, 3, 4] },
    });

    assert.equal(statusesAfterU4.u4, 'completed');
    assert.equal(statusesAfterU4.u5, 'active');
    assert.equal(statusesAfterU4.u7, 'locked');

    const statusesAllIntermediateDone = deriveUnitStatuses(mockUnits as never, {
      'u4-l1': { completedSteps: [0, 1, 2, 3, 4] },
      'u5-l1': { completedSteps: [0, 1, 2, 3, 4] },
    });

    assert.equal(statusesAllIntermediateDone.u7, 'active');
  });
});

describe('Groq & Auth Zod Schemas', () => {
  it('validates proficiency stages and school verification schemas', () => {
    assert.equal(proficiencyStageSchema.safeParse('intermediate').success, true);
    assert.equal(proficiencyStageSchema.safeParse('grade-9').success, false);

    const parsedSchoolReq = verifySchoolRequestSchema.safeParse({
      schoolCode: '  lhr-094 ',
    });
    assert.equal(parsedSchoolReq.success, true);
    if (parsedSchoolReq.success) {
      assert.equal(parsedSchoolReq.data.schoolCode, 'LHR-094');
    }
    assert.equal(
      verifySchoolRequestSchema.safeParse({ schoolCode: 'x' }).success,
      false
    );

    assert.equal(
      verifySchoolResponseSchema.safeParse({
        id: '00000000-0000-4000-8000-000000000094',
        code: 'LHR-094',
        name: 'Model Secondary School, Lahore',
        sharedLabTimeoutSec: 600,
      }).success,
      true
    );
  });

  it('validates transcribe, speaking turn, and speaking feedback schemas', () => {
    assert.equal(
      transcribeResponseSchema.safeParse({
        transcript: 'Last winter we visited Lahore Fort.',
        verifiedDurationSec: 8,
      }).success,
      true
    );
    assert.equal(
      transcribeResponseSchema.safeParse({
        transcript: 'oops',
        verifiedDurationSec: -2,
      }).success,
      false
    );

    const validSessionId = '550e8400-e29b-41d4-a716-446655440000';
    assert.equal(
      speakingTurnRequestSchema.safeParse({
        sessionId: validSessionId,
        topicTitle: 'Telling a Story About Lahore Fort',
        stage: 'intermediate',
        recentTurns: [{ speaker: 'ai', transcript: 'Tell me about your visit.' }],
        studentTranscript: 'Yesterday we visited the courtyard.',
        durationSec: 12,
      }).success,
      true
    );
    // Rejects under 2-second minimum hold duration
    assert.equal(
      speakingTurnRequestSchema.safeParse({
        sessionId: validSessionId,
        topicTitle: 'Lahore Fort',
        stage: 'intermediate',
        recentTurns: [],
        studentTranscript: 'Hi',
        durationSec: 1,
      }).success,
      false
    );

    assert.equal(
      speakingTurnResponseSchema.safeParse({
        coachReply: 'Great past-tense control! What impressed you most?',
        inlineTip: null,
        nextHints: ['What impressed me most was...'],
        shouldWrapUp: false,
      }).success,
      true
    );

    assert.equal(
      speakingFeedbackRequestSchema.safeParse({ sessionId: validSessionId })
        .success,
      true
    );

    assert.equal(
      speakingFeedbackResponseSchema.safeParse({
        overallScore: 82,
        dimensions: [
          { key: 'Grammar Accuracy', score: 78 },
          { key: 'Clear Pronunciation', score: 85 },
          { key: 'Sentence Structure', score: 80 },
          { key: 'Vocabulary Choice', score: 82 },
          { key: 'Fluency & Pacing', score: 79 },
          { key: 'Staying on Topic', score: 88 },
        ],
        coachingCards: [
          {
            focusArea: 'Past-Tense Verbs',
            title: 'Keep verbs in the past tense',
            originalText: 'Yesterday I go to the lab.',
            mistakeSummary: 'Used base verb "go" after "Yesterday".',
            explanation: 'Use past tense "went" for finished events.',
            improvedText: 'Yesterday I went to the lab.',
          },
        ],
      }).success,
      true
    );
  });

  it('validates writing evaluate request and response schemas', () => {
    assert.equal(
      writingEvaluateRequestSchema.safeParse({
        unitId: 'u4',
        lessonId: 'u4-l2',
        sourceType: 'lesson',
        promptText: 'Describe a place you visited using past-tense verbs.',
        draftText:
          'Last winter our cohort visited Lahore Fort and walked across the courtyard.',
        targetKeywords: ['visited', 'courtyard'],
      }).success,
      true
    );

    assert.equal(
      writingEvaluateRequestSchema.safeParse({
        unitId: 'u4',
        sourceType: 'invalid_source',
        promptText: 'Prompt text here',
        draftText: 'Draft text here',
      }).success,
      false
    );

    assert.equal(
      writingEvaluateResponseSchema.safeParse({
        wordCount: 54,
        targetRange: 'in_range',
        tenseConsistency: 'Consistent past tense throughout.',
        vocabularyUsed: ['courtyard', 'magnificent'],
        encouragingFeedback: 'Clear description with strong past-tense verbs.',
      }).success,
      true
    );
  });
});
