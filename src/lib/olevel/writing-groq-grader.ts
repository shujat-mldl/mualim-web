import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '../groq/client.ts';
import { evaluateOlevelPaper2Submission } from './paper2-writing-evaluator.ts';
import type {
  OlevelPaper2EvaluationResult,
  OlevelPaper2StudioSpec,
  OlevelPaper2SubmissionPayload,
} from '../../types/olevel.ts';

/**
 * Strictly server-only Cambridge O-Level 1123 (2024–2028) Paper 2 Rubric Grader
 * powered by Groq LLM failover with authoritative deterministic ceiling locks.
 * Never import this module from any Client Component.
 */

export const groqOlevelWritingSchema = z.object({
  promptRelevance: z.enum(['on_topic', 'partially_relevant', 'off_topic']),
  firstCriterionMarks: z.number().min(0).max(10),
  secondCriterionMarks: z.number().min(0).max(15),
  examinerCoachingNote: z.string().trim().min(12).max(480),
  strengths: z.array(z.string().trim().min(6).max(220)).min(1).max(3),
  sentenceRedlines: z
    .array(
      z.object({
        originalSpan: z.string().trim().min(4).max(220),
        upgradedSpan: z.string().trim().min(4).max(260),
        reason: z.string().trim().min(6).max(200),
      })
    )
    .max(3),
});

export type GroqOlevelWritingOutput = z.infer<typeof groqOlevelWritingSchema>;

function mapCambridge1123GradeLabel(overallPct: number): string {
  if (overallPct >= 84) return 'A* Band (Level 5)';
  if (overallPct >= 76) return 'Grade A Band (Level 4–5)';
  if (overallPct >= 64) return 'Grade B Band (Level 4)';
  if (overallPct >= 52) return 'Grade C Band (Level 3)';
  return 'Needs Repair (<52%)';
}

/**
 * Pure authoritative ceiling enforcer ensuring LLM marks can never override
 * objective rule breaches (off-topic/gibberish, 5-word verbatim lifts, colonial
 * calques, descriptive plot drift, stacked clichés, or severe word shortfalls).
 */
export function enforceOlevelWritingRubricCeilings(params: {
  spec: OlevelPaper2StudioSpec;
  submission: OlevelPaper2SubmissionPayload;
  deterministicEval: OlevelPaper2EvaluationResult;
  llmOutput: GroqOlevelWritingOutput;
}): OlevelPaper2EvaluationResult {
  const { spec, submission, deterministicEval, llmOutput } = params;

  if (submission.activeTab !== 'timed_studio') {
    return {
      ...deterministicEval,
      evaluatedBy: 'deterministic_fallback',
    };
  }

  const maxFirst =
    spec.directedSpec?.maxReadingMarks ??
    spec.compositionSpec?.maxContentMarks ??
    10;
  const maxSecond =
    spec.directedSpec?.maxWritingMarks ??
    spec.compositionSpec?.maxStyleMarks ??
    15;
  const maxMarks = maxFirst + maxSecond;

  let firstMarks = Math.max(
    0,
    Math.min(maxFirst, Math.round(llmOutput.firstCriterionMarks))
  );
  let secondMarks = Math.max(
    0,
    Math.min(maxSecond, Math.round(llmOutput.secondCriterionMarks))
  );

  const criticalBlockers = [...deterministicEval.criticalBlockers];
  const triggeredGenomeIds = [...deterministicEval.triggeredGenomeIds];

  const isOffTopicOrGibberish =
    Boolean(deterministicEval.offTopicOrGibberishDetected) ||
    llmOutput.promptRelevance === 'off_topic';

  if (isOffTopicOrGibberish) {
    firstMarks = Math.min(firstMarks, 2);
    secondMarks = Math.min(secondMarks, 3);
    if (
      !criticalBlockers.some((b) => /off-topic|gibberish|unintelligible/i.test(b))
    ) {
      criticalBlockers.unshift(
        'Off-topic prompt drift detected by examiner review — response does not address the set task.'
      );
    }
    const offTopicGenome = spec.directedSpec ? 'EG-OB-05' : 'EG-OB-04';
    if (!triggeredGenomeIds.includes(offTopicGenome)) {
      triggeredGenomeIds.push(offTopicGenome);
    }
  } else if (llmOutput.promptRelevance === 'partially_relevant') {
    firstMarks = Math.min(firstMarks, 5);
    secondMarks = Math.min(secondMarks, 8);
    if (!criticalBlockers.some((b) => /partial/i.test(b))) {
      criticalBlockers.push(
        'Response is only partially relevant to the prompt — anchor every paragraph tightly to the required angle.'
      );
    }
  } else {
    // Objective deterministic rule breaches cap total at <= 16/25
    const minWords =
      spec.directedSpec?.minWords ?? spec.compositionSpec?.minWords ?? 250;
    const draftWords = (submission.draftText ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    const hasVerbatimLift =
      (deterministicEval.directedBreakdown?.liftedSpans.length ?? 0) > 0 ||
      triggeredGenomeIds.includes('EG-OB-01');
    const hasColonialCalque =
      (deterministicEval.directedBreakdown?.colonialCalqueHits.length ?? 0) > 0 ||
      triggeredGenomeIds.includes('EG-OB-08');
    const hasPlotDrift =
      Boolean(deterministicEval.compositionBreakdown?.plotDriftDetected) ||
      triggeredGenomeIds.includes('EG-OB-04');
    const hasStackedCliches =
      (deterministicEval.compositionBreakdown?.clicheHits.length ?? 0) > 0 ||
      triggeredGenomeIds.includes('EG-OB-06');
    const hasSevereShortfall = draftWords < Math.round(minWords * 0.6);

    if (
      hasVerbatimLift ||
      hasColonialCalque ||
      hasPlotDrift ||
      hasStackedCliches ||
      hasSevereShortfall
    ) {
      const capTotal = 16;
      const currentTotal = firstMarks + secondMarks;
      if (currentTotal > capTotal) {
        const excess = currentTotal - capTotal;
        const cutFirst = Math.min(firstMarks, Math.ceil(excess * 0.45));
        firstMarks -= cutFirst;
        secondMarks = Math.max(0, secondMarks - (excess - cutFirst));
      }
    }
  }

  const marksAwarded = Math.min(maxMarks, firstMarks + secondMarks);
  const overallPct = Math.round((marksAwarded / Math.max(1, maxMarks)) * 100);
  const passed =
    !isOffTopicOrGibberish &&
    llmOutput.promptRelevance === 'on_topic' &&
    overallPct >= 72 &&
    criticalBlockers.length === 0;

  return {
    ...deterministicEval,
    marksAwarded,
    maxMarks,
    overallPct,
    estimatedGradeLabel: isOffTopicOrGibberish
      ? 'Ungraded / Off-Topic (Band 1)'
      : mapCambridge1123GradeLabel(overallPct),
    passed,
    criticalBlockers,
    triggeredGenomeIds,
    directedBreakdown: deterministicEval.directedBreakdown
      ? {
          ...deterministicEval.directedBreakdown,
          readingEvaluationMarks: firstMarks,
          writingStyleMarks: secondMarks,
          offTopicOrGibberishDetected: isOffTopicOrGibberish,
        }
      : undefined,
    compositionBreakdown: deterministicEval.compositionBreakdown
      ? {
          ...deterministicEval.compositionBreakdown,
          contentStructureMarks: firstMarks,
          styleAccuracyMarks: secondMarks,
          offTopicOrGibberishDetected: isOffTopicOrGibberish,
        }
      : undefined,
    evaluatedBy: 'groq_llm',
    examinerCoachingNote: llmOutput.examinerCoachingNote,
    sentenceRedlines: llmOutput.sentenceRedlines,
    promptRelevance: llmOutput.promptRelevance,
    offTopicOrGibberishDetected: isOffTopicOrGibberish,
  };
}

export async function gradeOlevelPaper2SubmissionWithGroq(
  spec: OlevelPaper2StudioSpec,
  submission: OlevelPaper2SubmissionPayload
): Promise<OlevelPaper2EvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error('writing-groq-grader must only run on the server.');
  }

  const deterministicEval = evaluateOlevelPaper2Submission(spec, submission);
  const draftText = (submission.draftText ?? '').trim();
  const wordCount = draftText.split(/\s+/).filter(Boolean).length;

  if (
    submission.activeTab !== 'timed_studio' ||
    deterministicEval.offTopicOrGibberishDetected ||
    wordCount < 20 ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return {
      ...deterministicEval,
      evaluatedBy: 'deterministic_fallback',
    };
  }

  const isDirected = Boolean(spec.directedSpec);
  const selectedCompTitle = spec.compositionSpec?.titleOptions.find(
    (t) => t.id === submission.selectedTitleId
  )?.titleText;

  const systemPrompt = [
    'You are an official Cambridge O-Level English Language (1123, 2024–2028) Senior Examiner grading Paper 2 Writing.',
    isDirected
      ? 'Grade Section A Directed Writing on two official tables: Table R Reading & Evaluation (0–10 marks: Level 5 = 9–10 perceptive evaluation of both texts in own words; Level 4 = 7–8; Level 3 = 5–6; Level 2 = 3–4; Level 1 = 1–2; 0 = off-topic/blank) and Table W Writing & Register (0–15 marks: Level 5 = 13–15 authoritative genre voice, varied syntax, high SPaG accuracy; Level 4 = 10–12; Level 3 = 7–9; Level 2 = 4–6; Level 1 = 1–3).'
      : 'Grade Section B Composition on two official tables: Content & Structure W1/W2 (0–10 marks: Level 5 = 9–10 compelling atmospheric/narrative craft strictly faithful to the chosen title; Level 4 = 7–8; Level 3 = 5–6; Level 2 = 3–4; Level 1 = 1–2; 0 = off-topic/gibberish) and Style & Accuracy W3/W4/W5 (0–15 marks: Level 5 = 13–15 precise authentic vocabulary, deliberate sentence rhythm, high punctuation & tense control).',
    'STRICTLY mark promptRelevance as "off_topic" (and award <= 2/10 + <= 3/15) if the candidate writes about an unrelated subject (such as chemistry lab experiments, coding, or memorized unrelated material) or unintelligible nonsense.',
    'Reward authentic, varied Band 5 English prose even when it does not reuse model wording. Provide up to 3 concise sentence-level redline upgrades showing exact originalSpan -> upgradedSpan + reason.',
    'Return ONLY valid JSON matching this exact shape:',
    '{"promptRelevance": "on_topic" | "partially_relevant" | "off_topic", "firstCriterionMarks": number, "secondCriterionMarks": number, "examinerCoachingNote": string, "strengths": string[], "sentenceRedlines": [{"originalSpan": string, "upgradedSpan": string, "reason": string}]}',
  ].join(' ');

  const userPrompt = JSON.stringify({
    paperMode: isDirected ? 'directed_writing' : 'composition',
    paperLabel: spec.paperLabel,
    taskInstruction:
      spec.directedSpec?.taskInstruction ??
      spec.compositionSpec?.taskInstruction ??
      '',
    selectedTitle:
      selectedCompTitle ??
      spec.compositionSpec?.titleOptions.map((t) => t.titleText).join(' OR ') ??
      spec.directedSpec?.audienceLabel,
    stimulusTexts: spec.directedSpec?.stimulusTexts.map((s) => ({
      label: s.label,
      text: s.text.slice(0, 1200),
    })),
    deterministicPreCheck: {
      wordCount,
      triggeredGenomeIds: deterministicEval.triggeredGenomeIds,
      criticalBlockers: deterministicEval.criticalBlockers,
    },
    candidateDraft: draftText.slice(0, 6500),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/olevel-writing-grade',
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
      return {
        ...deterministicEval,
        evaluatedBy: 'deterministic_fallback',
      };
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqOlevelWritingSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return {
        ...deterministicEval,
        evaluatedBy: 'deterministic_fallback',
      };
    }

    return enforceOlevelWritingRubricCeilings({
      spec,
      submission,
      deterministicEval,
      llmOutput: parsed.data,
    });
  } catch (error) {
    logSanitizedGroqError('/actions/olevel-writing-grade', error);
    return {
      ...deterministicEval,
      evaluatedBy: 'deterministic_fallback',
    };
  }
}
