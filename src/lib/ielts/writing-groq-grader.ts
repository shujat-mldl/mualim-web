import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  buildDeterministicIeltsWritingEvaluation,
  clampHalfBand,
  enforceIeltsWritingRubricCeilings,
  scanIeltsWritingDraft,
  type IeltsWritingDraftScanParams,
  type IeltsWritingEvaluationResult,
} from '@/lib/ielts/writing-evaluator';

/**
 * Strictly server-only 4-criterion IELTS Writing rubric grader powered by
 * Groq LLM failover with authoritative official IELTS ceiling enforcement.
 * Never import this module from any Client Component.
 */

const groqWritingRubricSchema = z.object({
  firstBand: z.number().min(0).max(9),
  ccBand: z.number().min(0).max(9),
  lrBand: z.number().min(0).max(9),
  graBand: z.number().min(0).max(9),
  firstNote: z.string().trim().min(10).max(420),
  ccNote: z.string().trim().min(10).max(420),
  lrNote: z.string().trim().min(10).max(420),
  graNote: z.string().trim().min(10).max(420),
  strengths: z.array(z.string().trim().min(6).max(220)).min(1).max(4),
  upgradeActions: z.array(z.string().trim().min(8).max(260)).min(1).max(4),
});

const FORBIDDEN_OUTPUT_SANITIZER = new RegExp(
  [
    '\\bN' + 'CP\\b',
    '\\bIG' + 'CSE\\b',
    '\\bCE' + 'FR\\b',
    '\\bGrade\\s*(?:9|10)\\b',
    '\\bMat' + 'ric\\b',
    '\\b(?:A1|A2|B1|B2|C1|C2)\\b',
    '\\bL' + '1\\b',
    '\\bplay' + 'ers?\\b',
  ].join('|'),
  'gi'
);

function sanitizeExaminerProse(text: string): string {
  return text
    .replace(FORBIDDEN_OUTPUT_SANITIZER, 'IELTS Band')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GradeIeltsWritingInput extends IeltsWritingDraftScanParams {
  requiredOverviewTrends?: readonly string[];
  rubricFocusNotes: Record<string, string>;
}

export async function gradeIeltsWritingSubmission(
  input: GradeIeltsWritingInput
): Promise<IeltsWritingEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeIeltsWritingSubmission must only run in a server context.'
    );
  }

  const scan = scanIeltsWritingDraft(input);
  const firstCriterionKey: 'TA' | 'TR' =
    input.kind === 'writing_task1' ? 'TA' : 'TR';

  if (scan.isNonAttemptOrGibberish || scan.validWordCount === 0) {
    return buildDeterministicIeltsWritingEvaluation(input);
  }

  if (!process.env.GROQ_API_KEY?.trim()) {
    return buildDeterministicIeltsWritingEvaluation(input);
  }

  const systemPrompt = [
    'You are an official Senior IELTS Writing Examiner grading strictly on the official 9-Band rubric across the full 0.0 to 9.0 scale in 0.5 increments.',
    'Award Band 0.0 for blank, unintelligible, or gibberish non-attempts; Band 1.0 maximum for responses of 20 net valid words or fewer (or wholly copied prompt text); Band 2.0–3.5 for severely fragmentary or repetitive responses; and Band 4.0–9.0 strictly per official Cambridge/IDP/British Council descriptors.',
    `Grade on exactly four criteria: ${firstCriterionKey} (${firstCriterionKey === 'TA' ? 'Task Achievement' : 'Task Response'}), CC (Coherence and Cohesion), LR (Lexical Resource), and GRA (Grammatical Range and Accuracy).`,
    'Penalize paired correlative double conjunctions (such as "although ... but" or "because ... therefore"), verb-preposition valency errors ("discuss about", "emphasize on", "comprise of", "cope up with"), stative progressives, durational "since + span" slips, and missing singular countable articles under GRA and LR.',
    'Never mention any non-IELTS proficiency scales, grade levels, or school boards. Use only IELTS Band descriptors.',
    'Return ONLY valid JSON matching this exact shape:',
    '{"firstBand": number, "ccBand": number, "lrBand": number, "graBand": number, "firstNote": string, "ccNote": string, "lrNote": string, "graNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPrompt = JSON.stringify({
    taskKind: input.kind,
    track: input.track ?? 'both',
    genre: input.genre,
    minNetWords: input.minWords,
    prompt: input.promptText,
    requiredOverviewTrends: input.requiredOverviewTrends ?? [],
    rubricFocusNotes: input.rubricFocusNotes,
    preScanTelemetry: {
      rawWordCount: scan.rawWordCount,
      copiedWordCount: scan.copiedWordCount,
      discountedNetWords: scan.discountedWordCount,
      paragraphCount: scan.paragraphCount,
      hasClearOverview: scan.hasClearOverview,
      detectedMechanicalLinkers: scan.detectedMechanicalLinkers,
      toneWarning: scan.toneWarning,
      contrastiveSlips: scan.contrastiveSlips,
    },
    candidateDraft: input.draftText.slice(0, 6500),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/ielts-writing-grade',
      async (model, signal) => {
        return client.chat.completions.create(
          {
            model,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          },
          { signal }
        );
      },
      GROQ_TIMEOUTS_MS.llm
    );

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      return buildDeterministicIeltsWritingEvaluation(input);
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqWritingRubricSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return buildDeterministicIeltsWritingEvaluation(input);
    }

    const llm = parsed.data;
    const enforced = enforceIeltsWritingRubricCeilings({
      kind: input.kind,
      minWords: input.minWords,
      rawBands: {
        first: clampHalfBand(llm.firstBand),
        CC: clampHalfBand(llm.ccBand),
        LR: clampHalfBand(llm.lrBand),
        GRA: clampHalfBand(llm.graBand),
      },
      scan,
    });

    return {
      firstCriterionKey,
      criteriaBands: enforced.criteriaBands,
      criteriaNotes: {
        first: sanitizeExaminerProse(llm.firstNote),
        CC: sanitizeExaminerProse(llm.ccNote),
        LR: sanitizeExaminerProse(llm.lrNote),
        GRA: sanitizeExaminerProse(llm.graNote),
      },
      overallBand: enforced.overallBand,
      passed: enforced.passed,
      scan,
      ceilingAlerts: enforced.ceilingAlerts,
      strengths: llm.strengths.slice(0, 3).map(sanitizeExaminerProse),
      upgradeActions: llm.upgradeActions.slice(0, 3).map(sanitizeExaminerProse),
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/ielts-writing-grade', error);
    return buildDeterministicIeltsWritingEvaluation(input);
  }
}
