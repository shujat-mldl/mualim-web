import { z } from 'zod';
export {
  registerStudentRequestSchema,
  type RegisterStudentRequest,
} from '../auth/student-identifier.ts';

export const proficiencyStageSchema = z.enum([
  'foundation',
  'developing',
  'intermediate',
  'advanced',
]);

export const verifySchoolRequestSchema = z.object({
  schoolCode: z
    .string()
    .trim()
    .min(3, 'Enter a valid school code (e.g. LHR-094).')
    .max(32, 'School code is too long.')
    .transform((value) => value.toUpperCase()),
});

export const verifySchoolResponseSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  sharedLabTimeoutSec: z.number().int().positive().optional(),
  planTier: z
    .enum([
      'pilot_all_access',
      'school_olevel_core',
      'medical_college_oet',
      'university_career_ielts',
      'enterprise_all_pillars',
      'direct_b2c_pool',
    ])
    .optional(),
  allowedPillars: z
    .array(z.enum(['core_fluency', 'olevel', 'ielts', 'oet', 'career']))
    .optional(),
  seatsRemaining: z.number().int().min(0).optional(),
  isDirectPool: z.boolean().optional(),
});

// ============================================================================
// Speaking Studio & Feedback Schemas
// ============================================================================

export const speakingSessionCreateRequestSchema = z.object({
  unitId: z.string().trim().min(1).max(32).nullable().optional(),
  lessonId: z.string().trim().min(1).max(32).nullable().optional(),
  topicTitle: z.string().trim().min(2).max(160),
  taskPrompt: z.string().trim().max(400).optional(),
  spaceShortcut: z.boolean().optional().default(false),
});

export const speakingSessionCreateResponseSchema = z.object({
  sessionId: z.string().uuid(),
  openingTurn: z.object({
    speaker: z.literal('ai'),
    turnIndex: z.number().int().min(0),
    transcript: z.string().min(1),
  }),
  initialHints: z.array(z.string().min(1)).min(1).max(3),
});

export const whisperSegmentSchema = z.object({
  start: z.number(),
  end: z.number(),
  text: z.string(),
  no_speech_prob: z.number().optional(),
});

export const whisperVerboseResponseSchema = z.object({
  text: z.string(),
  duration: z.number().optional(),
  segments: z.array(whisperSegmentSchema).optional(),
});

export const acousticTelemetrySchema = z.object({
  phonationTimeRatio: z.number().min(0).max(1),
  maxMidClausePauseSec: z.number().min(0),
  maxInterSegmentPauseSec: z.number().min(0),
  hesitationFreezeCount: z.number().int().min(0),
  segmentWpmStdDev: z.number().min(0),
  burstFreezeDetected: z.boolean(),
  teleprompterScriptRisk: z.boolean(),
});

export const transcribeResponseSchema = z.object({
  transcript: z.string(),
  verifiedDurationSec: z.number().int().min(0),
  acousticTelemetry: acousticTelemetrySchema.optional(),
});

export const speakingTurnHistoryItemSchema = z.object({
  speaker: z.enum(['ai', 'student']),
  transcript: z.string().min(1),
});

export const speakingTurnRequestSchema = z.object({
  sessionId: z.string().uuid(),
  topicTitle: z.string().trim().min(2).max(160),
  stage: proficiencyStageSchema,
  recentTurns: z.array(speakingTurnHistoryItemSchema).max(12),
  studentTranscript: z.string().trim().min(1).max(2000),
  durationSec: z.number().int().min(2).max(120),
});

export const speakingTurnResponseSchema = z.object({
  coachReply: z.string().min(1),
  inlineTip: z.string().nullable(),
  nextHints: z.array(z.string().min(1)).min(1).max(3),
  shouldWrapUp: z.boolean(),
});

export const speakingTurnApiResponseSchema = speakingTurnResponseSchema.extend({
  activeSpeakingSec: z.number().int().min(0),
  xpAwarded: z.number().int().min(0),
  newTotalXp: z.number().int().min(0).optional(),
});

export const speakingFeedbackDimensionSchema = z.object({
  key: z.enum([
    'Grammar Accuracy',
    'Clear Pronunciation',
    'Sentence Structure',
    'Vocabulary Choice',
    'Fluency & Pacing',
    'Staying on Topic',
  ]),
  score: z.number().int().min(0).max(100),
});

export const speakingCoachingCardSchema = z.object({
  focusArea: z.string().min(1).max(60),
  title: z.string().min(1).max(140),
  originalText: z.string().min(1).max(400),
  mistakeSummary: z.string().min(1).max(300),
  explanation: z.string().min(1).max(400),
  improvedText: z.string().min(1).max(400),
});

export const persistedCoachingCardSchema = speakingCoachingCardSchema.extend({
  id: z.string().uuid(),
  retried: z.boolean(),
  retriedAt: z.string().nullable().optional(),
});

export const speakingFeedbackRequestSchema = z.object({
  sessionId: z.string().uuid(),
});

export const speakingFeedbackResponseSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  dimensions: z.array(speakingFeedbackDimensionSchema).length(6),
  coachingCards: z.array(speakingCoachingCardSchema).min(1).max(2),
});

export const speakingFeedbackApiResponseSchema = z.object({
  sessionId: z.string().uuid(),
  topicTitle: z.string().min(1),
  activeSpeakingSec: z.number().int().min(0),
  overallScore: z.number().int().min(0).max(100),
  dimensions: z.array(speakingFeedbackDimensionSchema).length(6),
  coachingCards: z.array(persistedCoachingCardSchema).min(1).max(2),
});

export const speakingRetryRequestSchema = z.object({
  sessionId: z.string().uuid(),
  cardId: z.string().uuid(),
  retryTranscript: z.string().trim().max(1000).optional(),
});

export const speakingRetryResponseSchema = z.object({
  cardId: z.string().uuid(),
  retried: z.literal(true),
  xpAwarded: z.number().int().min(0),
  allRetriesMastered: z.boolean(),
  newTotalXp: z.number().int().min(0).optional(),
});

// ============================================================================
// Writing Evaluation Schemas
// ============================================================================

export const writingEvaluateRequestSchema = z.object({
  unitId: z.string().trim().min(1).max(32),
  lessonId: z.string().trim().min(1).max(32).nullable().optional(),
  sourceType: z.enum(['lesson', 'extra_hub']),
  promptText: z.string().trim().min(5).max(600),
  draftText: z.string().trim().min(1).max(3000),
  targetKeywords: z.array(z.string()).max(12).optional(),
});

export const writingEvaluateResponseSchema = z.object({
  wordCount: z.number().int().min(0),
  targetRange: z.enum(['below', 'in_range', 'above']),
  score: z.number().int().min(0).max(100),
  passed: z.boolean(),
  tenseConsistency: z.string().min(1),
  vocabularyUsed: z.array(z.string()),
  encouragingFeedback: z.string().min(1),
  revisionSteps: z.array(z.string().trim().min(1).max(220)).max(2),
});

// ============================================================================
// AI-Generated Fresh Practice Drill Schemas
// ============================================================================

const normalizedProficiencyStageSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(proficiencyStageSchema);

export const practiceDrillRequestSchema = z.object({
  unitId: z.string().trim().min(1).max(32),
  unitTitle: z.string().trim().min(2).max(160),
  stage: normalizedProficiencyStageSchema,
  focusSkills: z.string().trim().min(2).max(200),
  mode: z.enum(['grammar', 'writing']),
});

export const practiceGrammarDrillQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(32),
    prompt: z.string().trim().min(5).max(320),
    opts: z.array(z.string().trim().min(1).max(160)).length(4),
    ans: z.string().trim().min(1).max(160),
    explanation: z.string().trim().min(5).max(300),
  })
  .refine((question) => question.opts.includes(question.ans), {
    message: 'Correct answer (ans) must match one of the options (opts).',
    path: ['ans'],
  })
  .refine((question) => new Set(question.opts).size === question.opts.length, {
    message: 'All 4 options in opts must be distinct.',
    path: ['opts'],
  });

export const practiceGrammarDrillResponseSchema = z.object({
  questions: z.array(practiceGrammarDrillQuestionSchema).length(5),
});

export const practiceWritingDrillResponseSchema = z.object({
  prompt: z.string().trim().min(10).max(500),
  placeholder: z.string().trim().min(5).max(320),
  rubricKeywords: z.array(z.string().trim().min(2).max(40)).min(4).max(6),
  sampleTip: z.string().trim().min(5).max(300),
});

// ============================================================================
// Natural Text-to-Speech (Groq Orpheus) Schemas
// ============================================================================

export const ORPHEUS_TTS_VOICES = [
  'autumn',
  'diana',
  'hannah',
  'austin',
  'daniel',
  'troy',
] as const;

export const ttsVoiceSchema = z.enum(ORPHEUS_TTS_VOICES);

export const ttsRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Text is required for speech synthesis.')
    .max(600, 'Text must be 600 characters or fewer.'),
  voice: ttsVoiceSchema.optional().default('troy'),
});

// ============================================================================
// Adaptive 3-Minute Spoken Placement Diagnostic Schemas
// ============================================================================

export const placedStageSchema = z.enum([
  'foundation',
  'developing',
  'intermediate',
]);

export const placementPromptIdSchema = z.enum([
  'p1-everyday',
  'p2-past-event',
  'p3-opinion',
]);

export const placementPromptResponseSchema = z.object({
  promptId: placementPromptIdSchema,
  transcript: z.string().trim().min(1).max(1200),
  verifiedDurationSec: z.number().int().min(0).max(120),
});

export const placementEvaluateRequestSchema = z.object({
  responses: z.array(placementPromptResponseSchema).min(1).max(3),
});

export const placementEvaluateResponseSchema = z.object({
  recommendedStage: placedStageSchema,
  stageDisplayLabel: z.enum(['Foundation', 'Developing', 'Intermediate']),
  unlockedUnitId: z.enum(['u1', 'u2', 'u4']),
  unlockedUnitTitle: z.string().min(1),
  overallScore: z.number().int().min(0).max(100),
  fluencyScore: z.number().int().min(0).max(100),
  grammarScore: z.number().int().min(0).max(100),
  vocabularyScore: z.number().int().min(0).max(100),
  totalVerifiedSec: z.number().int().min(0),
  totalWords: z.number().int().min(0),
  strengthSummary: z.string().min(1),
  focusNextTip: z.string().min(1),
  xpAwarded: z.number().int().min(0).max(50),
  newTotalXp: z.number().int().min(0).optional(),
  alreadyCompleted: z.boolean(),
});

export type TtsVoice = z.infer<typeof ttsVoiceSchema>;
export type TtsRequest = z.infer<typeof ttsRequestSchema>;
export type VerifySchoolRequest = z.infer<typeof verifySchoolRequestSchema>;
export type VerifySchoolResponse = z.infer<typeof verifySchoolResponseSchema>;
export type SpeakingSessionCreateRequest = z.infer<
  typeof speakingSessionCreateRequestSchema
>;
export type SpeakingSessionCreateResponse = z.infer<
  typeof speakingSessionCreateResponseSchema
>;
export type AcousticTelemetry = z.infer<typeof acousticTelemetrySchema>;
export type TranscribeResponse = z.infer<typeof transcribeResponseSchema>;
export type SpeakingTurnRequest = z.infer<typeof speakingTurnRequestSchema>;
export type SpeakingTurnResponse = z.infer<typeof speakingTurnResponseSchema>;
export type SpeakingTurnApiResponse = z.infer<
  typeof speakingTurnApiResponseSchema
>;
export type SpeakingFeedbackRequest = z.infer<
  typeof speakingFeedbackRequestSchema
>;
export type SpeakingFeedbackResponse = z.infer<
  typeof speakingFeedbackResponseSchema
>;
export type SpeakingFeedbackApiResponse = z.infer<
  typeof speakingFeedbackApiResponseSchema
>;
export type PersistedCoachingCard = z.infer<typeof persistedCoachingCardSchema>;
export type SpeakingRetryRequest = z.infer<typeof speakingRetryRequestSchema>;
export type SpeakingRetryResponse = z.infer<typeof speakingRetryResponseSchema>;
export type WritingEvaluateRequest = z.infer<
  typeof writingEvaluateRequestSchema
>;
export type WritingEvaluateResponse = z.infer<
  typeof writingEvaluateResponseSchema
>;
export type PracticeDrillRequest = z.infer<typeof practiceDrillRequestSchema>;
export type PracticeGrammarDrillQuestion = z.infer<
  typeof practiceGrammarDrillQuestionSchema
>;
export type PracticeGrammarDrillResponse = z.infer<
  typeof practiceGrammarDrillResponseSchema
>;
export type PracticeWritingDrillResponse = z.infer<
  typeof practiceWritingDrillResponseSchema
>;
export type PlacedStage = z.infer<typeof placedStageSchema>;
export type PlacementEvaluateRequest = z.infer<
  typeof placementEvaluateRequestSchema
>;
export type PlacementEvaluateResponse = z.infer<
  typeof placementEvaluateResponseSchema
>;
