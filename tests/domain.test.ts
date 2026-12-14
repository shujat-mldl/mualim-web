import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countWords,
  deriveUnitStatuses,
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
  getWordCountStatus,
  isLessonMilestoneEligible,
  isStep4Complete,
} from '../src/lib/curriculum/progress-logic.ts';
import {
  buildDynamicAssignments,
  buildDynamicStages,
  buildRetriesSummary,
  computeCompetencies,
  pickRecommendedLesson,
} from '../src/lib/dashboard/metrics.ts';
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
import type {
  CurriculumLesson,
  CurriculumUnit,
  CurriculumUnitMetadata,
  LessonProgressRecord,
  ProficiencyStage,
} from '../src/types/domain.ts';

function makeMockLesson(
  id: string,
  unitId: string,
  orderIndex: number,
  options?: {
    title?: string;
    lessonType?: CurriculumLesson['lessonType'];
    grammarQuestionCount?: number;
  }
): CurriculumLesson {
  const qCount = options?.grammarQuestionCount ?? 4;
  return {
    id,
    unitId,
    orderIndex,
    title: options?.title ?? `Lesson ${orderIndex} Title`,
    lessonType: options?.lessonType ?? 'standard',
    totalMin: 14,
    speakingMin: 9,
    content: {
      whatToDo: 'Practice clearly.',
      whyMatters: 'Builds fluency.',
      urduIntro: 'مشق کریں۔',
      conceptTitle: 'Core Concept',
      conceptLead: 'Lead text.',
      urduConcept: 'بنیادی تصور۔',
      badExample: 'Bad',
      goodExample: 'Good',
      examples: [{ sentence: 'Example sentence.', tip: 'Tip.' }],
      speakPrompt: 'Speak aloud.',
      speakStarter: 'I think...',
      grammarQs: Array.from({ length: qCount }, (_, idx) => ({
        id: `${id}-q${idx + 1}`,
        prompt: `Question ${idx + 1}`,
        opts: ['a', 'b', 'c'],
        ans: 'a',
      })),
      writingPrompt: 'Write 40-120 words.',
      writingPlaceholder: 'Start here...',
      writingSample: 'Sample writing.',
      rubricKeywords: ['clearly'],
    },
  };
}

function makeMockCurriculumUnits(): CurriculumUnit[] {
  const specs: Array<{
    id: string;
    orderIndex: number;
    stage: ProficiencyStage;
    title: string;
  }> = [
    { id: 'u1', orderIndex: 1, stage: 'Foundation', title: 'Everyday School & Teamwork' },
    { id: 'u2', orderIndex: 2, stage: 'Foundation', title: 'Clear Requests & Daily Routines' },
    { id: 'u3', orderIndex: 3, stage: 'Developing', title: 'Checking Facts & Opinions' },
    { id: 'u4', orderIndex: 4, stage: 'Developing', title: 'Telling Stories Clearly' },
    { id: 'u5', orderIndex: 5, stage: 'Intermediate', title: 'Explaining Cause & Effect' },
    { id: 'u6', orderIndex: 6, stage: 'Intermediate', title: 'Structured Class Discussions' },
    { id: 'u7', orderIndex: 7, stage: 'Advanced', title: 'Persuasive Presentations' },
    { id: 'u8', orderIndex: 8, stage: 'Advanced', title: 'Analytical Speaking & Writing' },
  ];

  return specs.map((spec) => ({
    id: spec.id,
    orderIndex: spec.orderIndex,
    stage: spec.stage,
    title: spec.title,
    focusSkills: 'Speaking, Grammar, Writing',
    summary: `Practice ${spec.title}.`,
    whyItMatters: 'Supports real school communication.',
    speakingTargetMin: 30,
    objectives: ['Speak clearly'],
    vocab: [
      { word: `${spec.id}-word1`, ipa: '/w/', urdu: 'لفظ', ex: 'Example 1' },
      { word: `${spec.id}-word2`, ipa: '/w/', urdu: 'لفظ', ex: 'Example 2' },
      { word: `${spec.id}-word3`, ipa: '/w/', urdu: 'لفظ', ex: 'Example 3' },
      { word: `${spec.id}-word4`, ipa: '/w/', urdu: 'لفظ', ex: 'Example 4' },
    ],
    requiresCheckpoint: spec.orderIndex === 4 || spec.orderIndex === 6,
    lessons: [
      makeMockLesson(`${spec.id}-l1`, spec.id, 1, {
        title: `${spec.title} Intro`,
        grammarQuestionCount: 4,
      }),
      makeMockLesson(`${spec.id}-l2`, spec.id, 2, {
        title: `${spec.title} Dialogue`,
        lessonType: 'roleplay',
        grammarQuestionCount: 5,
      }),
    ],
  }));
}

function makeProgressRecord(
  lessonId: string,
  overrides: Partial<LessonProgressRecord> = {}
): LessonProgressRecord {
  return {
    lessonId,
    completedSteps: [],
    warmupDone: false,
    guidedSpeakingDone: false,
    grammarAnswers: {},
    grammarChecked: false,
    grammarScore: null,
    writingDraft: '',
    writingEvaluated: false,
    writingFeedback: null,
    milestoneAwarded: false,
    ...overrides,
  };
}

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

  it('deriveUnitStatuses unlocks all units open-access with u1 active and zero locked units', () => {
    const units = makeMockCurriculumUnits();

    // (a) Brand-new student with 0 completed lessons: u1 is active, u2-u8 are unlocked (never locked)
    const freshStatuses = deriveUnitStatuses(units, {});
    assert.equal(freshStatuses.u1, 'active');
    for (const openId of ['u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8']) {
      assert.equal(
        freshStatuses[openId],
        'unlocked',
        `Expected ${openId} to be unlocked for open-access education`
      );
    }

    // StageProgressBar shows Foundation (Unit 1 · Active) and Developing/Intermediate/Advanced (Unlocked)
    const freshStages = buildDynamicStages(units, freshStatuses);
    assert.deepEqual(
      freshStages.map((s) => ({ stage: s.stage, status: s.status, label: s.label })),
      [
        { stage: 'Foundation', status: 'active', label: 'Foundation (Unit 1 · Active)' },
        { stage: 'Developing', status: 'unlocked', label: 'Developing (Unlocked)' },
        { stage: 'Intermediate', status: 'unlocked', label: 'Intermediate (Unlocked)' },
        { stage: 'Advanced', status: 'unlocked', label: 'Advanced (Unlocked)' },
      ]
    );

    // Partial progress in u1 keeps u1 active and u2 unlocked
    const partialU1Statuses = deriveUnitStatuses(units, {
      'u1-l1': { completedSteps: [0, 1, 2, 3, 4] },
    });
    assert.equal(partialU1Statuses.u1, 'active');
    assert.equal(partialU1Statuses.u2, 'unlocked');

    // (b) Completing all lessons in u1 marks u1 completed, activates u2, and keeps u3-u8 unlocked
    const afterU1Statuses = deriveUnitStatuses(units, {
      'u1-l1': { completedSteps: [0, 1, 2, 3, 4] },
      'u1-l2': { completedSteps: [0, 1, 2, 3, 4] },
    });
    assert.equal(afterU1Statuses.u1, 'completed');
    assert.equal(afterU1Statuses.u2, 'active');
    assert.equal(afterU1Statuses.u3, 'unlocked');
    assert.equal(afterU1Statuses.u7, 'unlocked');

    // Completing u1 + u2 completes Foundation and activates Developing (Unit 3) while keeping Intermediate/Advanced unlocked
    const afterFoundationStatuses = deriveUnitStatuses(units, {
      'u1-l1': { completedSteps: [0, 1, 2, 3, 4] },
      'u1-l2': { completedSteps: [0, 1, 2, 3, 4] },
      'u2-l1': { completedSteps: [0, 1, 2, 3, 4] },
      'u2-l2': { completedSteps: [0, 1, 2, 3, 4] },
    });
    assert.equal(afterFoundationStatuses.u1, 'completed');
    assert.equal(afterFoundationStatuses.u2, 'completed');
    assert.equal(afterFoundationStatuses.u3, 'active');
    assert.equal(afterFoundationStatuses.u4, 'unlocked');

    const stagesAfterFoundation = buildDynamicStages(units, afterFoundationStatuses);
    assert.equal(stagesAfterFoundation[0]?.status, 'completed');
    assert.equal(stagesAfterFoundation[1]?.label, 'Developing (Unit 3 · Active)');
    assert.equal(stagesAfterFoundation[2]?.status, 'unlocked');
    assert.equal(stagesAfterFoundation[3]?.status, 'unlocked');
  });
});

describe('Real-Time Zero-Start Dashboard Metrics & PKT Speaking', () => {
  it('returns 0% on all 5 competencies, 0/5 steps, dynamic u1 tasks, and empty retries for a brand-new student', () => {
    const units = makeMockCurriculumUnits();
    const unitStatuses = deriveUnitStatuses(units, {});

    const recommended = pickRecommendedLesson(units, {}, unitStatuses);
    assert.equal(recommended.unitId, 'u1');
    assert.equal(recommended.unitNumber, 1);
    assert.equal(recommended.stepsDone, 0);
    assert.equal(recommended.totalSteps, 5);

    const competencies = computeCompetencies({
      units,
      unitStatuses,
      progressByLessonId: {},
      vocabProgress: [],
      completedSpeakingScores: [],
      totalVerifiedSpeakingSec: 0,
      verifiedSpeakingTurnsCount: 0,
      evaluatedWritingCount: 0,
    });

    assert.equal(competencies.length, 5);
    for (const metric of competencies) {
      assert.equal(
        metric.score,
        0,
        `Expected ${metric.name} to start at 0% for a brand-new student`
      );
    }

    const retries = buildRetriesSummary([], null);
    assert.equal(retries.pendingRetriesCount, 0);
    assert.equal(retries.retriesSummary, 'No pending retries yet');

    const assignments = buildDynamicAssignments(units[0]);
    assert.equal(assignments.length, 2);
    assert.ok(assignments[0]?.title.includes('Role-Play:'));
    assert.ok(assignments[0]?.href.includes('unit=u1'));
    assert.ok(assignments[1]?.href.includes('unit=u1&tab=writing'));
    for (const task of assignments) {
      assert.ok(!/Due\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/i.test(task.meta));
      assert.ok(!task.title.includes('Science Fair Exhibition'));
      assert.ok(!task.title.includes('Formal Email to Principal'));
    }
  });

  it('updates all 5 competencies dynamically from real lesson progress, actual grammarQs length, vocab, and speaking records', () => {
    const units = makeMockCurriculumUnits();
    const progressByLessonId: Record<string, LessonProgressRecord> = {
      'u1-l1': makeProgressRecord('u1-l1', {
        completedSteps: [0, 1, 2, 3],
        warmupDone: true,
        guidedSpeakingDone: true,
        // u1-l1 has 4 grammar questions -> 2/4 = 50% (NOT 2/3 = 67%)
        grammarChecked: true,
        grammarScore: 2,
        writingEvaluated: true,
      }),
    };
    const unitStatuses = deriveUnitStatuses(units, progressByLessonId);

    // Pre-session speaking scales gently from verified speaking seconds & Step 3 rehearsal
    const preSessionMetrics = computeCompetencies({
      units,
      unitStatuses,
      progressByLessonId,
      vocabProgress: [
        { unitId: 'u1', word: 'u1-word1', practiced: true, pronunciationVerified: false },
        { unitId: 'u1', word: 'u1-word2', practiced: false, pronunciationVerified: true },
        // Open-access: u2 is also unlocked, so u2 vocab counts toward total open vocab
        { unitId: 'u2', word: 'u2-word1', practiced: true, pronunciationVerified: true },
      ],
      completedSpeakingScores: [],
      totalVerifiedSpeakingSec: 120,
      verifiedSpeakingTurnsCount: 3,
      evaluatedWritingCount: 1,
    });

    const preMap = Object.fromEntries(preSessionMetrics.map((m) => [m.name, m.score]));
    // Speaking: 120/600*50 (10) + 1 guided rehearsal (15) = 25%
    assert.equal(preMap['Speaking & Communication'], 25);
    // Writing & Grammar: (2/4 = 50%) * 0.7 + 30 (1 evaluated writing / 1 grammar checked) = 65%
    assert.equal(preMap['Writing & Grammar'], 65);
    // Listening: (1/16 open lessons completed Step 2 * 60 = 3.75) + (3 turns * 8 = 24) = 28%
    assert.equal(preMap['Listening & Comprehension'], 28);
    // Vocabulary: 3 practiced/verified of 32 open vocab words across u1-u8 = 9%
    assert.equal(preMap['Vocabulary Development'], 9);
    // Reading: equals overall path progress pct
    assert.equal(
      preMap['Reading & Understanding'],
      getOverallPathProgressPct(units, progressByLessonId)
    );
    assert.ok((preMap['Reading & Understanding'] ?? 0) > 0);

    // Once completed speaking sessions exist, Speaking uses average overall_score
    const postSessionMetrics = computeCompetencies({
      units,
      unitStatuses,
      progressByLessonId,
      vocabProgress: [],
      completedSpeakingScores: [76, 84],
      totalVerifiedSpeakingSec: 240,
      verifiedSpeakingTurnsCount: 5,
      evaluatedWritingCount: 1,
    });
    const postSpeaking = postSessionMetrics.find(
      (m) => m.name === 'Speaking & Communication'
    );
    assert.equal(postSpeaking?.score, 80);

    // Real unretried coaching cards surface on the Retries card
    const retries = buildRetriesSummary(
      [
        {
          id: 'card-1',
          sessionId: 'sess-newest',
          focusArea: 'Past-Tense Consistency',
          title: 'Use past simple verbs',
        },
        {
          id: 'card-2',
          sessionId: 'sess-older',
          focusArea: 'Clear Signposting',
          title: 'Connect ideas smoothly',
        },
      ],
      'sess-newest'
    );
    assert.equal(retries.pendingRetriesCount, 2);
    assert.equal(
      retries.retriesSummary,
      'Past-Tense Consistency & Clear Signposting'
    );
    assert.equal(retries.targetSessionId, 'sess-newest');
  });

  it('computes Writing & Grammar competency accurately from lightweight CurriculumUnitMetadata without lesson.content', () => {
    const metadataUnits: CurriculumUnitMetadata[] = makeMockCurriculumUnits().map(
      (unit) => ({
        ...unit,
        lessons: unit.lessons.map((lesson) => ({
          id: lesson.id,
          unitId: lesson.unitId,
          orderIndex: lesson.orderIndex,
          title: lesson.title,
          lessonType: lesson.lessonType,
          totalMin: lesson.totalMin,
          speakingMin: lesson.speakingMin,
        })),
      })
    );

    const progressByLessonId: Record<string, LessonProgressRecord> = {
      'u1-l1': makeProgressRecord('u1-l1', {
        completedSteps: [0, 1, 2, 3],
        grammarChecked: true,
        // Metadata units default to 5 grammar questions per lesson -> 4/5 = 80%
        grammarScore: 4,
        writingEvaluated: true,
      }),
    };
    const unitStatuses = deriveUnitStatuses(metadataUnits, progressByLessonId);
    const metrics = computeCompetencies({
      units: metadataUnits,
      unitStatuses,
      progressByLessonId,
      vocabProgress: [],
      completedSpeakingScores: [],
      totalVerifiedSpeakingSec: 0,
      verifiedSpeakingTurnsCount: 0,
      evaluatedWritingCount: 1,
    });

    const writingGrammar = metrics.find((m) => m.name === 'Writing & Grammar');
    // (4/5 = 80%) * 0.7 = 56 + 30 writing blend = 86%
    assert.equal(writingGrammar?.score, 86);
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
        score: 84,
        passed: true,
        tenseConsistency: 'Consistent past tense throughout.',
        vocabularyUsed: ['courtyard', 'magnificent'],
        encouragingFeedback: 'Clear description with strong past-tense verbs.',
        revisionSteps: [],
      }).success,
      true
    );
  });
});
