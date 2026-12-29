import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '../groq/client.ts';
import { evaluateOlevelPaper1Submission } from './paper1-reading-evaluator.ts';
import type {
  OlevelPaper1EvaluationResult,
  OlevelPaper1StudioSpec,
  OlevelPaper1SubmissionPayload,
} from '../../types/olevel.ts';

/**
 * Strictly server-only Cambridge O-Level 1123 (2024–2028) Paper 1 Reading &
 * Summary Rubric Grader powered by Groq LLM failover with authoritative
 * deterministic anti-lifting, feature-spotting, and word-cutoff locks.
 * Never import this module from any Client Component.
 */

export const groqOlevelReadingSchema = z.object({
  awardedMarks: z.number().min(0).max(50),
  readingContentMarks: z.number().min(0).max(15).optional(),
  writingConcisionMarks: z.number().min(0).max(5).optional(),
  promptRelevance: z.enum(['on_topic', 'partially_relevant', 'off_topic']),
  examinerCoachingNote: z.string().trim().min(12).max(460),
  creditedParaphrasePoints: z.array(z.string().trim().min(4).max(180)).max(12),
});

export type GroqOlevelReadingOutput = z.infer<typeof groqOlevelReadingSchema>;

function mapReadingGradeLabel(overallPct: number): string {
  if (overallPct >= 84) return 'A* Band (Level 5)';
  if (overallPct >= 75) return 'Grade A Band (Level 4–5)';
  if (overallPct >= 64) return 'Grade B Band (Level 4)';
  if (overallPct >= 52) return 'Grade C Band (Level 3)';
  return 'Needs Repair (<75%)';
}

/**
 * Pure authoritative merger combining LLM recognition of unscripted own-words
 * English paraphrases and implicit attitude inferences with strict deterministic
 * locks (EG-OB-01 verbatim lifting, EG-OB-02 >150w cutoff / bullets, EG-OB-03
 * feature-spotting, EG-OB-11 opinion injection / missing précis title).
 */
export function mergeGroqPaper1Evaluation(params: {
  spec: OlevelPaper1StudioSpec;
  submission: OlevelPaper1SubmissionPayload;
  deterministicEval: OlevelPaper1EvaluationResult;
  llmOutput: GroqOlevelReadingOutput;
}): OlevelPaper1EvaluationResult {
  const { deterministicEval, llmOutput } = params;
  const maxMarks = Math.max(1, deterministicEval.maxMarks);

  const criticalBlockers = [...deterministicEval.criticalBlockers];
  const triggeredGenomeIds = [...deterministicEval.triggeredGenomeIds];

  // Check objective deterministic rule breaches that must never be waived
  const hasVerbatimLift = triggeredGenomeIds.includes('EG-OB-01');
  const hasOverflowOrBullets =
    triggeredGenomeIds.includes('EG-OB-02') ||
    (deterministicEval.summaryBreakdown?.wordsOverCeiling ?? 0) > 0 ||
    Boolean(deterministicEval.summaryBreakdown?.hasBulletFormatting);
  const hasFeatureSpotting =
    triggeredGenomeIds.includes('EG-OB-03') ||
    Boolean(deterministicEval.writersEffectsBreakdown?.techniqueOnlyFlagged);
  const hasOpinionOrMissingTitle =
    triggeredGenomeIds.includes('EG-OB-11') ||
    Boolean(deterministicEval.summaryBreakdown?.hasOpinionInjection) ||
    deterministicEval.summaryBreakdown?.precisTitleValid === false;

  let mergedMarks = Math.max(
    deterministicEval.marksAwarded,
    Math.min(maxMarks, Math.round(llmOutput.awardedMarks))
  );

  // Off-topic cap: <= 25% of maxMarks
  if (llmOutput.promptRelevance === 'off_topic') {
    mergedMarks = Math.min(mergedMarks, Math.floor(maxMarks * 0.25));
    if (!criticalBlockers.some((b) => /off-topic/i.test(b))) {
      criticalBlockers.unshift(
        'Off-topic response detected — answers must stay grounded strictly in the provided passage.'
      );
    }
  } else if (llmOutput.promptRelevance === 'partially_relevant') {
    mergedMarks = Math.min(mergedMarks, Math.floor(maxMarks * 0.6));
  }

  // Objective rule-breach caps
  if (hasVerbatimLift) {
    mergedMarks = Math.min(mergedMarks, Math.floor(maxMarks * 0.65));
  }
  if (hasFeatureSpotting) {
    mergedMarks = Math.min(mergedMarks, Math.floor(maxMarks * 0.56));
  }
  if (hasOverflowOrBullets || hasOpinionOrMissingTitle) {
    mergedMarks = Math.min(mergedMarks, Math.floor(maxMarks * 0.7));
  }

  // Synchronize summaryBreakdown split when Mode C summary marks were enhanced
  let updatedSummaryBreakdown = deterministicEval.summaryBreakdown;
  if (updatedSummaryBreakdown) {
    const maxR = updatedSummaryBreakdown.maxReadingMarks;
    const maxW = updatedSummaryBreakdown.maxWritingMarks;
    let nextR =
      typeof llmOutput.readingContentMarks === 'number'
        ? Math.max(
            updatedSummaryBreakdown.readingContentMarks,
            Math.min(maxR, Math.round(llmOutput.readingContentMarks))
          )
        : updatedSummaryBreakdown.readingContentMarks;
    let nextW =
      typeof llmOutput.writingConcisionMarks === 'number'
        ? Math.max(
            updatedSummaryBreakdown.writingConcisionMarks,
            Math.min(maxW, Math.round(llmOutput.writingConcisionMarks))
          )
        : updatedSummaryBreakdown.writingConcisionMarks;

    if (hasOverflowOrBullets || hasOpinionOrMissingTitle || hasVerbatimLift) {
      nextW = Math.min(nextW, updatedSummaryBreakdown.writingConcisionMarks);
    }
    if (nextR + nextW > mergedMarks) {
      nextR = Math.min(nextR, Math.max(0, mergedMarks - nextW));
      nextW = Math.min(nextW, Math.max(0, mergedMarks - nextR));
    } else if (
      llmOutput.promptRelevance === 'on_topic' &&
      !hasVerbatimLift &&
      !hasOverflowOrBullets &&
      !hasOpinionOrMissingTitle
    ) {
      mergedMarks = Math.min(maxMarks, nextR + nextW);
    }

    updatedSummaryBreakdown = {
      ...updatedSummaryBreakdown,
      readingContentMarks: nextR,
      writingConcisionMarks: nextW,
      totalMarks: Math.min(maxMarks, nextR + nextW),
    };
  }

  const finalMarks = Math.max(0, Math.min(maxMarks, mergedMarks));
  const overallPct = Math.round((finalMarks / maxMarks) * 100);
  const passed =
    llmOutput.promptRelevance === 'on_topic' &&
    overallPct >= 75 &&
    criticalBlockers.length === 0;

  return {
    ...deterministicEval,
    marksAwarded: finalMarks,
    maxMarks,
    overallPct,
    estimatedGradeLabel:
      llmOutput.promptRelevance === 'off_topic'
        ? 'Ungraded / Off-Topic'
        : mapReadingGradeLabel(overallPct),
    passed,
    criticalBlockers,
    triggeredGenomeIds,
    summaryBreakdown: updatedSummaryBreakdown,
    evaluatedBy: 'groq_llm',
    examinerCoachingNote: llmOutput.examinerCoachingNote,
    promptRelevance: llmOutput.promptRelevance,
  };
}

function hasAnyCandidateReadingInput(
  submission: OlevelPaper1SubmissionPayload
): boolean {
  if (submission.mode === 'comprehension_and_attitude') {
    return Object.values(submission.subAnswers ?? {}).some(
      (v) => v.trim().length >= 3
    );
  }
  if (submission.mode === 'writers_effects_zoom') {
    const hasFivePartInput =
      Object.values(submission.q2SubAnswers ?? {}).some(
        (v) => v.trim().length >= 4
      ) || (submission.q2eSelectedRawPhrase ?? '').trim().length >= 3;
    return (
      hasFivePartInput ||
      (submission.overviewText ?? '').trim().length >= 8 ||
      (submission.zoomAnalysisText ?? '').trim().length >= 16
    );
  }
  return (submission.summaryText ?? '').trim().length >= 20;
}

export async function gradeOlevelPaper1SubmissionWithGroq(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): Promise<OlevelPaper1EvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error('reading-groq-grader must only run on the server.');
  }

  const deterministicEval = evaluateOlevelPaper1Submission(spec, submission);

  if (
    !process.env.GROQ_API_KEY?.trim() ||
    !hasAnyCandidateReadingInput(submission)
  ) {
    return {
      ...deterministicEval,
      evaluatedBy: 'deterministic_fallback',
    };
  }

  const systemPrompt = [
    'You are an official Cambridge O-Level English Language (1123, 2024–2028) Senior Examiner grading Paper 1 Reading & Summary.',
    'Credit accurate own-words English paraphrases and implicit attitude inferences even when the candidate uses valid synonyms outside a fixed keyword list.',
    'NEVER award marks for verbatim 4–5+ word lifting on own-words tasks, generic feature-spotting clichés ("creates a vivid picture in the reader’s mind"), off-topic content, or summary points written past the hard word ceiling.',
    `The total maximum marks for this task is ${deterministicEval.maxMarks}.`,
    'Return ONLY valid JSON matching this exact shape:',
    '{"awardedMarks": number, "readingContentMarks": number | undefined, "writingConcisionMarks": number | undefined, "promptRelevance": "on_topic" | "partially_relevant" | "off_topic", "examinerCoachingNote": string, "creditedParaphrasePoints": string[]}',
  ].join(' ');

  const userPrompt = JSON.stringify({
    mode: spec.mode,
    paperLabel: spec.paperLabel,
    activeExamTrack: submission.activeExamTrack,
    writersEffectsVariant: submission.writersEffectsVariant,
    maxMarks: deterministicEval.maxMarks,
    passageExcerpt: spec.paragraphs
      .map((p) => `[P${p.number}] ${p.text}`)
      .join('\n')
      .slice(0, 4200),
    rubricAnchors:
      spec.mode === 'comprehension_and_attitude'
        ? spec.comprehensionQuestions?.map((q) => ({
            code: q.code,
            maxMarks: q.maxMarks,
            requiresOwnWords: q.requiresOwnWords,
            questionText: q.questionText,
            anchors: q.pointAnchors.map((a) => a.label),
          }))
        : spec.mode === 'writers_effects_zoom'
          ? submission.writersEffectsVariant === 'cambridge_1123_5part' &&
            spec.writersEffectsSpec?.cambridge1123Q2SubQuestions?.length
            ? {
                variant: 'cambridge_1123_5part',
                maxMarks: deterministicEval.maxMarks,
                subQuestions:
                  spec.writersEffectsSpec.cambridge1123Q2SubQuestions.map(
                    (sq) => ({
                      code: sq.code,
                      maxMarks: sq.maxMarks,
                      kind: sq.kind,
                      givenQuote: sq.givenQuote,
                      questionText: sq.questionText,
                      anchors: sq.pointAnchors.map((a) => a.label),
                    })
                  ),
              }
            : {
                maxMarks: spec.writersEffectsSpec?.maxMarks,
                overviewKeywords: spec.writersEffectsSpec?.overviewTargetKeywords,
                quotes: spec.writersEffectsSpec?.quoteBank.map((q) => ({
                  id: q.id,
                  quoteText: q.quoteText,
                  isHighYield: q.isHighYield,
                  effectFamilyLabel: q.effectFamilyLabel,
                })),
              }
          : {
              hardWordCeiling:
                deterministicEval.summaryBreakdown?.hardWordCeiling ??
                spec.summaryPrecisSpec?.hardWordCeiling,
              maxReadingMarks: spec.summaryPrecisSpec?.maxReadingMarks,
              maxWritingMarks: spec.summaryPrecisSpec?.maxWritingMarks,
              contentPoints: spec.summaryPrecisSpec?.contentPoints.map(
                (p) => p.label
              ),
            },
    candidateSubmission: {
      subAnswers: submission.subAnswers,
      selectedQuoteIds: submission.selectedQuoteIds,
      overviewText: submission.overviewText?.slice(0, 800),
      zoomAnalysisText: submission.zoomAnalysisText?.slice(0, 3200),
      q2SubAnswers: submission.q2SubAnswers,
      q2eSelectedRawPhrase: submission.q2eSelectedRawPhrase?.slice(0, 160),
      precisTitle: submission.precisTitle?.slice(0, 140),
      // Strictly send only the pre-cutoff scored segment for summary grading!
      summaryScoredSegment:
        deterministicEval.summaryBreakdown?.scoredSegmentText ??
        submission.summaryText?.slice(0, 2200),
    },
    deterministicPreCheck: {
      marksAwarded: deterministicEval.marksAwarded,
      triggeredGenomeIds: deterministicEval.triggeredGenomeIds,
      criticalBlockers: deterministicEval.criticalBlockers,
    },
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/olevel-reading-grade',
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
    const parsed = groqOlevelReadingSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return {
        ...deterministicEval,
        evaluatedBy: 'deterministic_fallback',
      };
    }

    return mergeGroqPaper1Evaluation({
      spec,
      submission,
      deterministicEval,
      llmOutput: parsed.data,
    });
  } catch (error) {
    logSanitizedGroqError('/actions/olevel-reading-grade', error);
    return {
      ...deterministicEval,
      evaluatedBy: 'deterministic_fallback',
    };
  }
}
