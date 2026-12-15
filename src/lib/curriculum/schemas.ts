import { z } from 'zod';
import type { LessonContent, VocabItem } from '@/types/domain';

export const vocabItemSchema = z.object({
  word: z.string(),
  ipa: z.string(),
  urdu: z.string(),
  ex: z.string(),
}) satisfies z.ZodType<VocabItem>;

export const grammarQuestionCategorySchema = z.enum([
  'error_spot',
  'connector',
  'tense',
  'structure',
  'collocation',
  'register',
]);

export const lessonScenarioSchema = z.object({
  setting: z.string().trim().min(1),
  role: z.string().trim().min(1),
  goal: z.string().trim().min(1),
});

export const lessonSpotTheSlipSchema = z.object({
  prompt: z.string().trim().min(1),
  slipSentence: z.string().trim().min(1),
  correctedSentence: z.string().trim().min(1),
  why: z.string().trim().min(1),
});

export const lessonKeyRuleSchema = z.object({
  title: z.string().trim().min(1),
  rule: z.string().trim().min(1),
  example: z.string().trim().min(1),
});

export const lessonL1TrapSchema = z.object({
  commonSlip: z.string().trim().min(1),
  naturalEnglish: z.string().trim().min(1),
  urduHint: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
});

export const lessonDialogueTurnSchema = z.object({
  speaker: z.string().trim().min(1),
  line: z.string().trim().min(1),
  highlight: z.string().trim().min(1).optional(),
  urduGloss: z.string().trim().min(1).optional(),
});

export const lessonPronunciationItemSchema = z.object({
  word: z.string().trim().min(1),
  stressGuide: z.string().trim().min(1),
  ipa: z.string().trim().min(1),
  tip: z.string().trim().min(1),
});

export const lessonSpiralReviewSchema = z.object({
  fromUnitId: z.string().trim().min(1),
  prompt: z.string().trim().min(1),
  answerHint: z.string().trim().min(1),
});

export const lessonConnectedSpeechItemSchema = z.object({
  phrase: z.string().trim().min(1),
  linkingGuide: z.string().trim().min(1),
  ipa: z.string().trim().min(1).optional(),
  tip: z.string().trim().min(1),
});

export const lessonConversationalRepairSchema = z.object({
  situation: z.string().trim().min(1),
  phrases: z.array(z.string().trim().min(1)).min(2).max(4),
  urduTip: z.string().trim().min(1).optional(),
});

export const lessonGrammarQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  opts: z.array(z.string().min(1)).min(2),
  ans: z.string().min(1),
  explanation: z.string().trim().min(1).optional(),
  category: grammarQuestionCategorySchema.optional(),
});

/**
 * 100% backwards-compatible LessonContent schema:
 * - Legacy minimal lessons pass with zero changes.
 * - Rich Milestone 6A fields validate strictly whenever present.
 */
export const lessonContentSchema = z.object({
  whatToDo: z.string(),
  whyMatters: z.string(),
  urduIntro: z.string(),
  conceptTitle: z.string(),
  conceptLead: z.string(),
  urduConcept: z.string(),
  badExample: z.string(),
  goodExample: z.string(),
  examples: z.array(
    z.object({
      sentence: z.string(),
      tip: z.string(),
    })
  ),
  speakPrompt: z.string(),
  speakStarter: z.string(),
  grammarQs: z.array(lessonGrammarQuestionSchema),
  writingPrompt: z.string(),
  writingPlaceholder: z.string(),
  writingSample: z.string(),
  rubricKeywords: z.array(z.string()),
  scenario: lessonScenarioSchema.optional(),
  spotTheSlip: lessonSpotTheSlipSchema.optional(),
  keyRules: z.array(lessonKeyRuleSchema).min(1).optional(),
  l1Traps: z.array(lessonL1TrapSchema).min(1).optional(),
  modelDialogue: z.array(lessonDialogueTurnSchema).min(2).optional(),
  pronunciationFocus: z.array(lessonPronunciationItemSchema).min(1).optional(),
  shadowLines: z.array(z.string().trim().min(1)).min(1).optional(),
  speakingFrame: z.array(z.string().trim().min(1)).min(1).optional(),
  writingChecklist: z.array(z.string().trim().min(1)).min(1).optional(),
  spiralReview: lessonSpiralReviewSchema.optional(),
  connectedSpeech: z.array(lessonConnectedSpeechItemSchema).min(1).max(3).optional(),
  conversationalRepair: lessonConversationalRepairSchema.optional(),
}) satisfies z.ZodType<LessonContent>;
