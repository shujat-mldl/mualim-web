import { z } from 'zod';
import {
  grammarQuestionCategorySchema,
  lessonConnectedSpeechItemSchema,
  lessonContentSchema,
  lessonConversationalRepairSchema,
  lessonDialogueTurnSchema,
  lessonKeyRuleSchema,
  lessonL1TrapSchema,
  lessonPronunciationItemSchema,
  lessonScenarioSchema,
  lessonSpiralReviewSchema,
  lessonSpotTheSlipSchema,
  vocabItemSchema,
} from '../src/lib/curriculum/schemas.ts';

export const FORBIDDEN_TERMS_REGEX =
  /\b(NCP|IGCSE|CEFR|Grade\s*9|Grade\s*10|Matric)\b/gi;

export function findForbiddenTerms(value: unknown): string[] {
  const serialized =
    typeof value === 'string' ? value : JSON.stringify(value ?? '');
  const matches = serialized.match(FORBIDDEN_TERMS_REGEX) ?? [];
  return Array.from(new Set(matches.map((m) => m.trim())));
}

export const richDialogueTurnSchema = lessonDialogueTurnSchema.extend({
  highlight: z.string().trim().min(1),
  urduGloss: z.string().trim().min(1),
});

export const richGrammarQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    prompt: z.string().trim().min(1),
    opts: z.array(z.string().trim().min(1)).min(3).max(4),
    ans: z.string().trim().min(1),
    category: grammarQuestionCategorySchema,
    explanation: z.string().trim().min(1),
  })
  .superRefine((q, ctx) => {
    if (!q.opts.includes(q.ans)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ans'],
        message: `Answer "${q.ans}" must match one of opts in question ${q.id}`,
      });
    }
    if (new Set(q.opts).size !== q.opts.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['opts'],
        message: `Options in question ${q.id} must be unique`,
      });
    }
  });

/**
 * Strict Milestone 6A/6B rich-lesson validation schema used by the offline
 * AI curriculum generator, seed compiler, and automated tests.
 */
export const richLessonContentSchema = z
  .object({
    whatToDo: z.string().trim().min(10),
    whyMatters: z.string().trim().min(10),
    urduIntro: z.string().trim().min(5),
    scenario: lessonScenarioSchema,
    spotTheSlip: lessonSpotTheSlipSchema,
    conceptTitle: z.string().trim().min(4),
    conceptLead: z.string().trim().min(10),
    urduConcept: z.string().trim().min(5),
    keyRules: z.array(lessonKeyRuleSchema).min(2).max(4),
    badExample: z.string().trim().min(4),
    goodExample: z.string().trim().min(4),
    examples: z
      .array(
        z.object({
          sentence: z.string().trim().min(6),
          tip: z.string().trim().min(6),
        })
      )
      .min(2)
      .max(5),
    l1Traps: z.array(lessonL1TrapSchema).min(2).max(3),
    modelDialogue: z.array(richDialogueTurnSchema).min(4).max(8),
    pronunciationFocus: z.array(lessonPronunciationItemSchema).min(2).max(4),
    shadowLines: z.array(z.string().trim().min(8)).min(2).max(4),
    speakPrompt: z.string().trim().min(10),
    speakStarter: z.string().trim().min(8),
    speakingFrame: z.array(z.string().trim().min(8)).min(3).max(4),
    grammarQs: z.array(richGrammarQuestionSchema).min(5).max(6),
    writingPrompt: z.string().trim().min(10),
    writingPlaceholder: z.string().trim().min(8),
    writingSample: z.string().trim().min(30),
    rubricKeywords: z.array(z.string().trim().min(2)).min(4).max(10),
    writingChecklist: z.array(z.string().trim().min(8)).min(3).max(4),
    spiralReview: lessonSpiralReviewSchema.optional(),
    connectedSpeech: z
      .array(lessonConnectedSpeechItemSchema)
      .min(1)
      .max(3)
      .optional(),
    conversationalRepair: lessonConversationalRepairSchema.optional(),
  })
  .superRefine((content, ctx) => {
    const baseCheck = lessonContentSchema.safeParse(content);
    if (!baseCheck.success) {
      for (const issue of baseCheck.error.issues) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: issue.path,
          message: issue.message,
        });
      }
    }

    const qIds = content.grammarQs.map((q) => q.id);
    if (new Set(qIds).size !== qIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['grammarQs'],
        message: 'grammarQs must have unique IDs',
      });
    }

    const distinctSpeakers = new Set(
      content.modelDialogue.map((turn) => turn.speaker.trim().toLowerCase())
    );
    if (distinctSpeakers.size < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modelDialogue'],
        message: 'modelDialogue must feature at least 2 distinct speakers',
      });
    }

    const forbidden = findForbiddenTerms(content);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Forbidden exam-board/grade terms detected: ${forbidden.join(', ')}`,
      });
    }
  });

export type RichLessonContent = z.infer<typeof richLessonContentSchema>;

export const curriculumLessonFileSchema = z.object({
  id: z.string().trim().min(1),
  unitId: z.string().trim().min(1),
  orderIndex: z.number().int().min(1).max(7),
  title: z.string().trim().min(1),
  lessonType: z.enum(['standard', 'roleplay', 'checkpoint']),
  totalMin: z.number().int().min(8).max(30),
  speakingMin: z.number().int().min(4).max(20),
  content: richLessonContentSchema,
});

export type CurriculumLessonFileEntry = z.infer<
  typeof curriculumLessonFileSchema
>;

export const curriculumUnitFileSchema = z.object({
  id: z.string().trim().min(1),
  orderIndex: z.number().int().min(1).max(24),
  stage: z.enum(['foundation', 'developing', 'intermediate', 'advanced']),
  title: z.string().trim().min(1),
  focusSkills: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  whyItMatters: z.string().trim().min(1),
  speakingTargetMin: z.number().int().min(10),
  objectives: z.array(z.string().trim().min(1)).min(1),
  vocab: z.array(vocabItemSchema),
  requiresCheckpoint: z.boolean(),
  lessons: z.array(curriculumLessonFileSchema).min(5).max(7),
});

export type CurriculumUnitFile = z.infer<typeof curriculumUnitFileSchema>;
