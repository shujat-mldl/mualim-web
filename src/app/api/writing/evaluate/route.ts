import { NextResponse } from 'next/server';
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

function buildFallbackEvaluation(
  draftText: string,
  targetKeywords: string[]
): WritingEvaluateResponse {
  const wordCount = countWords(draftText);
  const targetRange = getWordCountStatus(wordCount);
  const lower = draftText.toLowerCase();

  const vocabularyUsed = targetKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );

  const rangeNote =
    targetRange === 'in_range'
      ? `Length: ${wordCount} words (right in the 40–120 word target range).`
      : targetRange === 'below'
        ? `Length: ${wordCount} words (aim for 40–120 words to develop your ideas fully).`
        : `Length: ${wordCount} words (slightly above 120 words — try tightening 1–2 sentences).`;

  const vocabNote =
    vocabularyUsed.length >= 2
      ? `Strong use of target language (${vocabularyUsed.slice(0, 3).join(', ')}).`
      : 'Tip: weave in 1–2 key words from this unit to make your explanation even clearer.';

  return writingEvaluateResponseSchema.parse({
    wordCount,
    targetRange,
    tenseConsistency:
      'Review your opening time expression and check that action verbs match the same tense throughout.',
    vocabularyUsed: vocabularyUsed.slice(0, 6),
    encouragingFeedback: `${rangeNote} ${vocabNote}`,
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
      const parsedAi = writingEvaluateResponseSchema.safeParse(rawJson);
      if (!parsedAi.success) {
        evaluation = buildFallbackEvaluation(draftText, targetKeywords);
      } else {
        // Authoritatively normalize wordCount & targetRange on the server
        evaluation = {
          ...parsedAi.data,
          wordCount,
          targetRange: getWordCountStatus(wordCount),
        };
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
      tenseConsistency: evaluation.tenseConsistency,
      vocabularyUsed: evaluation.vocabularyUsed,
      encouragingFeedback: evaluation.encouragingFeedback,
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
        .select('completed_steps, grammar_checked')
        .eq('user_id', authenticatedUserId)
        .eq('lesson_id', lessonId)
        .maybeSingle();

      const grammarChecked = Boolean(existingProgress?.grammar_checked);
      step4Complete = isStep4Complete(grammarChecked, true);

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
          writing_evaluated: true,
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
