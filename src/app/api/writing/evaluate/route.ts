import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  evaluateWritingMastery,
  findMatchedTargetKeywords,
} from '@/lib/curriculum/mastery-rules';
import {
  countWords,
  getWordCountStatus,
  isStep4Complete,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { buildWritingEvaluateSystemPrompt } from '@/lib/groq/prompts';
import {
  writingEvaluateRequestSchema,
  writingEvaluateResponseSchema,
  type WritingEvaluateResponse,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

const MAX_EVALS_PER_WINDOW = 20;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MIN_WORDS_FOR_EVALUATION = 12;

const rawLlmWritingEvalSchema = z.object({
  score: z.number().min(0).max(100).optional(),
  tenseConsistency: z.string().trim().min(1),
  vocabularyUsed: z.array(z.string()).optional().default([]),
  encouragingFeedback: z.string().trim().min(1),
  revisionSteps: z.array(z.string().trim().min(1)).optional().default([]),
});

function buildServerRevisionSteps(input: {
  targetRange: 'below' | 'in_range' | 'above';
  wordCount: number;
  vocabularyUsed: string[];
  targetKeywords: string[];
  score: number;
  llmRevisionSteps: string[];
}): string[] {
  const steps: string[] = [];
  for (const step of input.llmRevisionSteps) {
    const cleaned = step.trim().slice(0, 220);
    if (cleaned && !steps.includes(cleaned)) {
      steps.push(cleaned);
    }
    if (steps.length >= 2) break;
  }

  if (steps.length < 2 && input.targetRange === 'below') {
    steps.push(
      `Add about ${Math.max(1, 40 - input.wordCount)} more words with a concrete detail to reach 40–120 words.`
    );
  } else if (steps.length < 2 && input.targetRange === 'above') {
    steps.push(
      'Trim 1–2 extra phrases so your paragraph stays clearly within 40–120 words.'
    );
  }

  if (steps.length < 2 && input.vocabularyUsed.length < 2) {
    const missingKeywords = input.targetKeywords.filter(
      (kw) =>
        !input.vocabularyUsed.some(
          (used) => used.toLowerCase() === kw.toLowerCase()
        )
    );
    const suggestions = missingKeywords.slice(0, 2).join('" or "');
    steps.push(
      suggestions
        ? `Include at least 2 target lesson keywords — try weaving in "${suggestions}".`
        : 'Include at least 2 target lesson keywords in your paragraph.'
    );
  }

  if (steps.length === 0 && input.score < 70) {
    steps.push(
      'Check verb tense consistency and connect your supporting sentences with clear transitions.'
    );
  }

  return steps.slice(0, 2);
}

function mergeMatchedVocabulary(
  draftText: string,
  targetKeywords: string[],
  llmVocabularyUsed: string[]
): string[] {
  const deterministic = findMatchedTargetKeywords(draftText, targetKeywords);
  const merged: string[] = [...deterministic];
  const seen = new Set(merged.map((w) => w.toLowerCase()));

  for (const raw of llmVocabularyUsed) {
    const word = raw.trim();
    if (!word) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    // Only accept LLM-reported vocabulary that actually matches a target keyword or appears in draft
    const matchesTarget = targetKeywords.some(
      (kw) => kw.trim().toLowerCase() === key
    );
    if (matchesTarget && draftText.toLowerCase().includes(key)) {
      seen.add(key);
      merged.push(word);
    }
  }

  return merged.slice(0, 8);
}

function buildFallbackEvaluation(
  draftText: string,
  targetKeywords: string[]
): WritingEvaluateResponse {
  const wordCount = countWords(draftText);
  const targetRange = getWordCountStatus(wordCount);
  const vocabularyUsed = findMatchedTargetKeywords(draftText, targetKeywords);

  const sentenceCount = draftText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3).length;

  let score = 48;
  if (targetRange === 'in_range') score += 22;
  else if (targetRange === 'above') score += 12;
  else score += Math.min(12, Math.round((wordCount / 40) * 12));

  score += Math.min(16, vocabularyUsed.length * 8);
  score += Math.min(10, sentenceCount * 3);
  score = Math.min(92, Math.max(30, Math.round(score)));

  const mastery = evaluateWritingMastery({
    wordCount,
    targetRange,
    vocabularyUsedCount: vocabularyUsed.length,
    score,
  });

  const rangeNote =
    targetRange === 'in_range'
      ? `Length: ${wordCount} words (right in the 40–120 word target range).`
      : targetRange === 'below'
        ? `Length: ${wordCount} words (aim for 40–120 words to develop your ideas fully).`
        : `Length: ${wordCount} words (slightly above 120 words — try tightening 1–2 sentences).`;

  const vocabNote =
    vocabularyUsed.length >= 2
      ? `Strong use of target language (${vocabularyUsed.slice(0, 3).join(', ')}).`
      : 'Tip: weave in at least 2 key words from this unit to strengthen your paragraph.';

  const revisionSteps = mastery.passed
    ? []
    : buildServerRevisionSteps({
        targetRange,
        wordCount,
        vocabularyUsed,
        targetKeywords,
        score,
        llmRevisionSteps: [],
      });

  return writingEvaluateResponseSchema.parse({
    wordCount,
    targetRange,
    score,
    passed: mastery.passed,
    tenseConsistency:
      'Review your opening time expression and check that action verbs match the same tense throughout.',
    vocabularyUsed: vocabularyUsed.slice(0, 6),
    encouragingFeedback: `${rangeNote} ${vocabNote}`,
    revisionSteps,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsedRequest = writingEvaluateRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ??
          'Invalid writing evaluation payload.',
      },
      { status: 400 }
    );
  }

  const {
    unitId,
    lessonId,
    sourceType,
    promptText,
    draftText,
    targetKeywords = [],
  } = parsedRequest.data;

  const wordCount = countWords(draftText);
  if (wordCount < MIN_WORDS_FOR_EVALUATION) {
    return NextResponse.json(
      {
        error: `Write at least ${MIN_WORDS_FOR_EVALUATION} words (or click Try Sample Text) before checking your writing.`,
      },
      { status: 400 }
    );
  }

  // Authenticate student when Supabase is configured; fail closed in production
  const supabaseConfigured = isSupabaseServerConfigured();
  if (!supabaseConfigured && process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        error:
          'Authentication service is not configured. Your draft is safe locally — please notify your lab teacher.',
      },
      { status: 503 }
    );
  }

  let authenticatedUserId = 'dev-preview-user';
  let supabaseClient:
    | Awaited<ReturnType<typeof createSupabaseServerClient>>
    | null = null;

  if (supabaseConfigured) {
    supabaseClient = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to evaluate your writing.' },
        { status: 401 }
      );
    }
    authenticatedUserId = user.id;
  }

  // Per-user distributed rate limit (20 evaluations / 15 min)
  const limit = await checkDistributedRateLimit(
    `writing-eval:${authenticatedUserId}`,
    MAX_EVALS_PER_WINDOW,
    RATE_LIMIT_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have checked your writing many times recently. Your draft is safe — please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  // Evaluate via Groq Llama (strictly server-side) or dev fallback
  let evaluation: WritingEvaluateResponse;
  const hasGroqKey = Boolean(process.env.GROQ_API_KEY);

  if (!hasGroqKey) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Writing coach AI is temporarily unconfigured. Your draft is preserved — please try again later.',
        },
        { status: 503 }
      );
    }
    evaluation = buildFallbackEvaluation(draftText, targetKeywords);
  } else {
    try {
      const groq = getGroqClient();
      const systemPrompt = buildWritingEvaluateSystemPrompt(
        promptText,
        targetKeywords
      );

      const { result: completion } = await withGroqLlmFailover(
        '/api/writing/evaluate',
        (model, signal) =>
          groq.chat.completions.create(
            {
              model,
              temperature: 0.3,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemPrompt },
                {
                  role: 'user',
                  content: `Student submission (${wordCount} words):\n\n${draftText}`,
                },
              ],
            },
            { signal }
          ),
        GROQ_TIMEOUTS_MS.llm
      );

      const rawContent = completion.choices[0]?.message?.content;
      if (!rawContent) {
        throw new Error('Empty response from Groq Llama.');
      }

      const rawJson: unknown = JSON.parse(rawContent);
      const parsedAi = rawLlmWritingEvalSchema.safeParse(rawJson);
      if (!parsedAi.success) {
        evaluation = buildFallbackEvaluation(draftText, targetKeywords);
      } else {
        // Authoritatively compute wordCount, targetRange, matched keywords, and
        // Pass/Revise mastery strictly on the server so out-of-range or off-target
        // drafts can never pass accidentally.
        const targetRange = getWordCountStatus(wordCount);
        const vocabularyUsed = mergeMatchedVocabulary(
          draftText,
          targetKeywords,
          parsedAi.data.vocabularyUsed
        );
        const score = Math.min(
          100,
          Math.max(0, Math.round(parsedAi.data.score ?? 65))
        );
        const mastery = evaluateWritingMastery({
          wordCount,
          targetRange,
          vocabularyUsedCount: vocabularyUsed.length,
          score,
        });
        const revisionSteps = mastery.passed
          ? parsedAi.data.revisionSteps.slice(0, 2).map((s) => s.slice(0, 220))
          : buildServerRevisionSteps({
              targetRange,
              wordCount,
              vocabularyUsed,
              targetKeywords,
              score,
              llmRevisionSteps: parsedAi.data.revisionSteps,
            });

        evaluation = writingEvaluateResponseSchema.parse({
          wordCount,
          targetRange,
          score,
          passed: mastery.passed,
          tenseConsistency: parsedAi.data.tenseConsistency,
          vocabularyUsed,
          encouragingFeedback: parsedAi.data.encouragingFeedback,
          revisionSteps,
        });
      }
    } catch (error) {
      logSanitizedGroqError('/api/writing/evaluate', error);
      return NextResponse.json(
        {
          error:
            'Could not reach the writing coach right now (school Wi-Fi or AI timeout). Your draft was NOT lost — please click Check My Writing again in a moment.',
        },
        { status: 503 }
      );
    }
  }

  // Persist feedback to Supabase when configured
  let step4Complete: boolean | undefined;
  let completedSteps: number[] | undefined;

  if (supabaseClient && authenticatedUserId !== 'dev-preview-user') {
    const feedbackPayload = {
      wordCount: evaluation.wordCount,
      targetRange: evaluation.targetRange,
      score: evaluation.score,
      passed: evaluation.passed,
      tenseConsistency: evaluation.tenseConsistency,
      vocabularyUsed: evaluation.vocabularyUsed,
      encouragingFeedback: evaluation.encouragingFeedback,
      revisionSteps: evaluation.revisionSteps,
    };

    if (sourceType === 'extra_hub') {
      // Strictly isolated from lesson_progress
      const { data: existingSub } = await supabaseClient
        .from('writing_submissions')
        .select('id')
        .eq('user_id', authenticatedUserId)
        .eq('unit_id', unitId)
        .eq('source_type', 'extra_hub')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingSub) {
        await supabaseClient
          .from('writing_submissions')
          .update({
            draft_text: draftText,
            word_count: wordCount,
            feedback_json: feedbackPayload,
          })
          .eq('id', existingSub.id);
      } else {
        await supabaseClient.from('writing_submissions').insert({
          user_id: authenticatedUserId,
          unit_id: unitId,
          lesson_id: null,
          source_type: 'extra_hub',
          draft_text: draftText,
          word_count: wordCount,
          feedback_json: feedbackPayload,
        });
      }
    } else if (lessonId) {
      const { data: existingProgress } = await supabaseClient
        .from('lesson_progress')
        .select('completed_steps, grammar_checked, writing_evaluated')
        .eq('user_id', authenticatedUserId)
        .eq('lesson_id', lessonId)
        .maybeSingle();

      const grammarChecked = Boolean(existingProgress?.grammar_checked);
      const nextWritingEvaluated = Boolean(
        existingProgress?.writing_evaluated || evaluation.passed
      );
      step4Complete = isStep4Complete(grammarChecked, nextWritingEvaluated);

      const nextSteps = new Set<number>(
        normalizeCompletedSteps(existingProgress?.completed_steps ?? [])
      );
      if (step4Complete) {
        nextSteps.add(3);
      }
      completedSteps = normalizeCompletedSteps(Array.from(nextSteps));

      await supabaseClient.from('lesson_progress').upsert(
        {
          user_id: authenticatedUserId,
          lesson_id: lessonId,
          completed_steps: completedSteps,
          writing_draft: draftText,
          writing_evaluated: nextWritingEvaluated,
          writing_feedback: evaluation.encouragingFeedback,
        },
        { onConflict: 'user_id,lesson_id' }
      );

      const { data: existingLessonSub } = await supabaseClient
        .from('writing_submissions')
        .select('id')
        .eq('user_id', authenticatedUserId)
        .eq('lesson_id', lessonId)
        .eq('source_type', 'lesson')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingLessonSub) {
        await supabaseClient
          .from('writing_submissions')
          .update({
            draft_text: draftText,
            word_count: wordCount,
            feedback_json: feedbackPayload,
          })
          .eq('id', existingLessonSub.id);
      } else {
        await supabaseClient.from('writing_submissions').insert({
          user_id: authenticatedUserId,
          unit_id: unitId,
          lesson_id: lessonId,
          source_type: 'lesson',
          draft_text: draftText,
          word_count: wordCount,
          feedback_json: feedbackPayload,
        });
      }
    }
  }

  return NextResponse.json(
    {
      ...evaluation,
      step4Complete,
      completedSteps,
    },
    { status: 200 }
  );
}
