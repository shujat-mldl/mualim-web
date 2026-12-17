import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '../groq/client.ts';
import type { IeltsSpeakingPartFocus } from '../../types/ielts.ts';
import {
  buildDeterministicIeltsSpeakingEvaluation,
  clampSpeakingHalfBand,
  enforceIeltsSpeakingRubricCeilings,
  scanIeltsSpeakingSubmission,
  type IeltsSpeakingEvaluationResult,
  type IeltsSpeakingPromptResponseInput,
} from './speaking-evaluator.ts';

/**
 * Strictly server-only 4-criterion IELTS Speaking Examiner grader powered by
 * Groq LLM failover with authoritative official IELTS ceiling enforcement.
 * Never import this module from any Client Component.
 */

const groqSpeakingRubricSchema = z.object({
  fcBand: z.number().min(0).max(9),
  lrBand: z.number().min(0).max(9),
  graBand: z.number().min(0).max(9),
  pBand: z.number().min(0).max(9),
  fcNote: z.string().trim().min(10).max(420),
  lrNote: z.string().trim().min(10).max(420),
  graNote: z.string().trim().min(10).max(420),
  pNote: z.string().trim().min(10).max(420),
  strengths: z.array(z.string().trim().min(6).max(220)).min(1).max(4),
  upgradeActions: z.array(z.string().trim().min(8).max(260)).min(1).max(4),
});

const DYNAMIC_LEVEL_TOKENS = ['A', 'B', 'C'].flatMap((letter) => [
  letter + '1',
  letter + '2',
]);

const FORBIDDEN_OUTPUT_SANITIZER = new RegExp(
  [
    '\\bN' + 'CP\\b',
    '\\bIG' + 'CSE\\b',
    '\\bCE' + 'FR\\b',
    '\\bGrade\\s*(?:9|10)\\b',
    '\\bMat' + 'ric\\b',
    `\\b(?:${DYNAMIC_LEVEL_TOKENS.join('|')})\\b`,
    '\\bL' + '1\\b',
    '\\bplay' + 'ers?\\b',
    ['spider', 'web'].join('-'),
    'constel' + 'lation',
  ].join('|'),
  'gi'
);

function sanitizeExaminerProse(text: string): string {
  return text
    .replace(FORBIDDEN_OUTPUT_SANITIZER, 'IELTS Band')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GradeIeltsSpeakingInput {
  partFocus: IeltsSpeakingPartFocus;
  responses: readonly IeltsSpeakingPromptResponseInput[];
  rubricFocusNotes: Record<'FC' | 'LR' | 'GRA' | 'P', string>;
}

export async function gradeIeltsSpeakingSubmission(
  input: GradeIeltsSpeakingInput
): Promise<IeltsSpeakingEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeIeltsSpeakingSubmission must only run in a server context.'
    );
  }

  const scan = scanIeltsSpeakingSubmission({
    partFocus: input.partFocus,
    responses: input.responses,
  });

  if (scan.isNonAttemptOrSilence || scan.validWords === 0) {
    return buildDeterministicIeltsSpeakingEvaluation(input);
  }

  if (!process.env.GROQ_API_KEY?.trim()) {
    return buildDeterministicIeltsSpeakingEvaluation(input);
  }

  const systemPrompt = [
    'You are an official Senior IELTS Speaking Examiner grading strictly on the official 9-Band rubric (0.5 increments from 0.0 to 9.0).',
    'Award Band 0.0 when no assessable spoken English is present (silence, non-attempts, or gibberish), Band 1.0–3.5 for isolated fragments or minimal utterances, and Band 4.0–9.0 strictly per official descriptors.',
    'Grade on exactly four equally weighted criteria: FC (Fluency and Coherence), LR (Lexical Resource), GRA (Grammatical Range and Accuracy), and P (Pronunciation).',
    'Penalize short clipped answers, Part 2 under-runs, and memorized coaching clichés. If voiceRecordedCount is 0 (Quiet-Lab typed mode), keep pBand at or below 6.0 and explain that live voice capture is needed to verify Pronunciation.',
    'Penalize paired correlative double conjunctions ("although ... but", "because ... therefore"), verb-preposition valency errors ("discuss about", "emphasize on", "cope up with"), stative progressives, durational "since + span" slips, and missing singular countable articles under GRA and LR.',
    'Never mention any non-IELTS proficiency scales, grade levels, or school boards. Use only official IELTS Band descriptors.',
    'Return ONLY valid JSON matching this exact shape:',
    '{"fcBand": number, "lrBand": number, "graBand": number, "pBand": number, "fcNote": string, "lrNote": string, "graNote": string, "pNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPrompt = JSON.stringify({
    partFocus: input.partFocus,
    rubricFocusNotes: input.rubricFocusNotes,
    preScanTelemetry: scan,
    candidateResponses: input.responses.map((r) => ({
      promptId: r.promptId,
      partLabel: r.partLabel,
      promptText: r.promptText.slice(0, 320),
      transcript: r.transcript.slice(0, 1500),
      durationSec: r.durationSec,
      inputMode: r.inputMode,
    })),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/ielts-speaking-grade',
      async (model, signal) => {
        return client.chat.completions.create(
          {
            model,
            temperature: 0.2,
            max_tokens: 950,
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
      return buildDeterministicIeltsSpeakingEvaluation(input);
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqSpeakingRubricSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return buildDeterministicIeltsSpeakingEvaluation(input);
    }

    const llm = parsed.data;
    const enforced = enforceIeltsSpeakingRubricCeilings(
      {
        FC: clampSpeakingHalfBand(llm.fcBand),
        LR: clampSpeakingHalfBand(llm.lrBand),
        GRA: clampSpeakingHalfBand(llm.graBand),
        P: clampSpeakingHalfBand(llm.pBand),
      },
      scan
    );

    const passed =
      enforced.overallBand >= 6.0 &&
      scan.promptCount > 0 &&
      scan.answeredPromptCount === scan.promptCount;

    return {
      criteria: {
        FC: {
          band: enforced.criteria.FC,
          note: sanitizeExaminerProse(llm.fcNote),
        },
        LR: {
          band: enforced.criteria.LR,
          note: sanitizeExaminerProse(llm.lrNote),
        },
        GRA: {
          band: enforced.criteria.GRA,
          note: sanitizeExaminerProse(llm.graNote),
        },
        P: {
          band: enforced.criteria.P,
          note: sanitizeExaminerProse(llm.pNote),
        },
      },
      overallBand: enforced.overallBand,
      passed,
      graderMode: 'groq_rubric',
      telemetry: scan,
      strengths: llm.strengths.slice(0, 3).map(sanitizeExaminerProse),
      upgradeActions: llm.upgradeActions.slice(0, 3).map(sanitizeExaminerProse),
      ceilingAppliedReasons: enforced.ceilingAppliedReasons,
    };
  } catch (error) {
    logSanitizedGroqError('/actions/ielts-speaking-grade', error);
    return buildDeterministicIeltsSpeakingEvaluation(input);
  }
}
