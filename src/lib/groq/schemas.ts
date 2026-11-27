import { z } from 'zod';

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
});

export const transcribeResponseSchema = z.object({
  transcript: z.string(),
  verifiedDurationSec: z.number().int().min(0),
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
  durationSec: z.number().int().min(2).max(300),
});

export const speakingTurnResponseSchema = z.object({
  coachReply: z.string().min(1),
  inlineTip: z.string().nullable(),
  nextHints: z.array(z.string().min(1)).min(1).max(3),
  shouldWrapUp: z.boolean(),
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

export const speakingFeedbackRequestSchema = z.object({
  sessionId: z.string().uuid(),
});

export const speakingFeedbackResponseSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  dimensions: z.array(speakingFeedbackDimensionSchema).length(6),
  coachingCards: z.array(speakingCoachingCardSchema).min(1).max(2),
});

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
  tenseConsistency: z.string().min(1),
  vocabularyUsed: z.array(z.string()),
  encouragingFeedback: z.string().min(1),
});

export type VerifySchoolRequest = z.infer<typeof verifySchoolRequestSchema>;
export type VerifySchoolResponse = z.infer<typeof verifySchoolResponseSchema>;
export type SpeakingTurnRequest = z.infer<typeof speakingTurnRequestSchema>;
export type SpeakingTurnResponse = z.infer<typeof speakingTurnResponseSchema>;
export type SpeakingFeedbackResponse = z.infer<
  typeof speakingFeedbackResponseSchema
>;
export type WritingEvaluateRequest = z.infer<
  typeof writingEvaluateRequestSchema
>;
export type WritingEvaluateResponse = z.infer<
  typeof writingEvaluateResponseSchema
>;
