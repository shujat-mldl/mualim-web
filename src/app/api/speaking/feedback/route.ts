import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { buildSpeakingFeedbackSystemPrompt } from '@/lib/groq/prompts';
import {
  speakingFeedbackApiResponseSchema,
  speakingFeedbackDimensionSchema,
  speakingFeedbackRequestSchema,
  speakingFeedbackResponseSchema,
  type SpeakingFeedbackResponse,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  getDevPreviewSessionStore,
} from '@/lib/speaking/api-auth';

const MAX_FEEDBACK_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;

function buildFallbackFeedback(
  topicTitle: string,
  studentTranscripts: string[]
): SpeakingFeedbackResponse {
  const firstSentence =
    studentTranscripts[0] ??
    `I spoke about ${topicTitle.toLowerCase()} during our practice session.`;

  return speakingFeedbackResponseSchema.parse({
    overallScore: 80,
    dimensions: [
      { key: 'Grammar Accuracy', score: 74 },
      { key: 'Clear Pronunciation', score: 84 },
      { key: 'Sentence Structure', score: 78 },
      { key: 'Vocabulary Choice', score: 80 },
      { key: 'Fluency & Pacing', score: 79 },
      { key: 'Staying on Topic', score: 87 },
    ],
    coachingCards: [
      {
        focusArea: 'Past-Tense Consistency',
        title: 'Keep action verbs consistent with your opening time cue',
        originalText: firstSentence.slice(0, 380),
        mistakeSummary:
          'Check that every completed action verb matches the time frame you opened with.',
        explanation:
          'Consistent verb tenses help listeners follow your timeline smoothly from start to finish.',
        improvedText: firstSentence.slice(0, 380),
      },
      {
        focusArea: 'Clear Signposting',
        title: 'Connect your second detail with a smooth transition',
        originalText: (
          studentTranscripts[1] ??
          `Also this topic is very important for our school.`
        ).slice(0, 380),
        mistakeSummary:
          'Short separate ideas sound even clearer when linked with a polite signpost.',
        explanation:
          'Using phrases like "What stood out most was..." or "Furthermore..." makes spoken explanations sound mature and confident.',
        improvedText: `Furthermore, discussing "${topicTitle}" helps students express clear, well-organized ideas aloud.`,
      },
    ],
  });
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speaking-feedback:${auth.userId}`,
    MAX_FEEDBACK_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have generated feedback several times recently. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = speakingFeedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid speaking feedback request.',
      },
      { status: 400 }
    );
  }

  const { sessionId } = parsed.data;

  // Handle dev preview mode cleanly when Supabase is unconfigured in non-production
  if (auth.mode === 'dev_preview') {
    const devSession = getDevPreviewSessionStore().get(sessionId);
    if (!devSession) {
      return NextResponse.json(
        { error: 'Speaking session not found.' },
        { status: 404 }
      );
    }

    if (
      devSession.status === 'completed' &&
      devSession.coachingCards &&
      devSession.coachingCards.length > 0 &&
      devSession.dimensions &&
      typeof devSession.overallScore === 'number'
    ) {
      const existingPayload = speakingFeedbackApiResponseSchema.parse({
        sessionId: devSession.id,
        topicTitle: devSession.topicTitle,
        activeSpeakingSec: devSession.activeSpeakingSec,
        overallScore: devSession.overallScore,
        dimensions: devSession.dimensions,
        coachingCards: devSession.coachingCards,
      });
      return NextResponse.json(existingPayload, { status: 200 });
    }

    const studentTurns = devSession.turns.filter(
      (t) => t.speaker === 'student'
    );
    if (studentTurns.length === 0) {
      return NextResponse.json(
        {
          error:
            'Complete at least one spoken turn before generating your speaking feedback.',
        },
        { status: 400 }
      );
    }

    const generated = buildFallbackFeedback(
      devSession.topicTitle,
      studentTurns.map((t) => t.transcript)
    );
    const persistedCards = generated.coachingCards.map((card) => ({
      ...card,
      id: crypto.randomUUID(),
      retried: false,
      retriedAt: null,
    }));

    devSession.status = 'completed';
    devSession.overallScore = generated.overallScore;
    devSession.dimensions = generated.dimensions;
    devSession.coachingCards = persistedCards;

    const payload = speakingFeedbackApiResponseSchema.parse({
      sessionId: devSession.id,
      topicTitle: devSession.topicTitle,
      activeSpeakingSec: devSession.activeSpeakingSec,
      overallScore: generated.overallScore,
      dimensions: generated.dimensions,
      coachingCards: persistedCards,
    });
    return NextResponse.json(payload, { status: 200 });
  }

  // Live Supabase path
  const { supabase, userId } = auth;
  const { data: session, error: sessionError } = await supabase
    .from('speaking_sessions')
    .select(
      'id, user_id, topic_title, active_speaking_sec, overall_score, dimensions_json, status'
    )
    .eq('id', sessionId)
    .eq('user_id', userId)
    .maybeSingle();

  if (sessionError) {
    return NextResponse.json(
      { error: 'Could not load your speaking session. Please retry.' },
      { status: 500 }
    );
  }

  if (!session) {
    return NextResponse.json(
      { error: 'Speaking session not found.' },
      { status: 404 }
    );
  }

  // Idempotency: return existing persisted feedback without calling Groq again
  if (session.status === 'completed') {
    const { data: existingCards } = await supabase
      .from('coaching_cards')
      .select('*')
      .eq('session_id', sessionId);

    const parsedDims = z
      .array(speakingFeedbackDimensionSchema)
      .length(6)
      .safeParse(session.dimensions_json);

    if (
      existingCards &&
      existingCards.length > 0 &&
      parsedDims.success &&
      typeof session.overall_score === 'number'
    ) {
      const persistedPayload = speakingFeedbackApiResponseSchema.parse({
        sessionId: session.id,
        topicTitle: session.topic_title,
        activeSpeakingSec: session.active_speaking_sec,
        overallScore: session.overall_score,
        dimensions: parsedDims.data,
        coachingCards: existingCards.slice(0, 2).map((c) => ({
          id: c.id,
          focusArea: c.focus_area,
          title: c.title,
          originalText: c.original_text,
          mistakeSummary: c.mistake_summary,
          explanation: c.explanation,
          improvedText: c.improved_text,
          retried: c.retried,
          retriedAt: c.retried_at,
        })),
      });

      return NextResponse.json(persistedPayload, { status: 200 });
    }
  }

  // Load chronological speaking turns
  const { data: turns, error: turnsError } = await supabase
    .from('speaking_turns')
    .select('turn_index, speaker, transcript, duration_sec')
    .eq('session_id', sessionId)
    .order('turn_index', { ascending: true });

  if (turnsError) {
    return NextResponse.json(
      { error: 'Could not load session transcript. Please retry.' },
      { status: 500 }
    );
  }

  const studentTurns = (turns ?? []).filter((t) => t.speaker === 'student');
  if (studentTurns.length === 0) {
    return NextResponse.json(
      {
        error:
          'Complete at least one spoken turn before generating your speaking feedback.',
      },
      { status: 400 }
    );
  }

  // Generate feedback via Groq Llama
  let feedbackResult: SpeakingFeedbackResponse;

  if (!process.env.GROQ_API_KEY) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Speaking feedback evaluator is not configured. Please contact your school lab administrator.',
        },
        { status: 503 }
      );
    }
    feedbackResult = buildFallbackFeedback(
      session.topic_title,
      studentTurns.map((t) => t.transcript)
    );
  } else {
    try {
      const groq = getGroqClient();
      const systemPrompt = buildSpeakingFeedbackSystemPrompt(
        session.topic_title
      );
      const formattedTranscript = (turns ?? [])
        .map(
          (t) =>
            `${t.speaker === 'ai' ? 'Coach' : 'Student'}: ${t.transcript}`
        )
        .join('\n');

      const { result: completion } = await withGroqLlmFailover(
        '/api/speaking/feedback',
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
                  content: `Transcript (${session.active_speaking_sec}s active student speaking):\n\n${formattedTranscript}`,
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
      const parsedAi = speakingFeedbackResponseSchema.safeParse(rawJson);
      feedbackResult = parsedAi.success
        ? parsedAi.data
        : buildFallbackFeedback(
            session.topic_title,
            studentTurns.map((t) => t.transcript)
          );
    } catch (error) {
      logSanitizedGroqError('/api/speaking/feedback', error);
      return NextResponse.json(
        {
          error:
            'Could not reach the feedback evaluator right now (school Wi-Fi or timeout). Your spoken turns are safely saved — please try again.',
        },
        { status: 503 }
      );
    }
  }

  // Atomic transition guard: only the request transitioning status in_progress -> completed
  // may insert coaching_cards, preventing duplicates under concurrent requests.
  const { data: transitioned, error: updateError } = await supabase
    .from('speaking_sessions')
    .update({
      overall_score: feedbackResult.overallScore,
      dimensions_json: feedbackResult.dimensions,
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .select('id');

  if (updateError) {
    console.error('[speaking-feedback-db-error]', {
      route: '/api/speaking/feedback',
      step: 'transition_session',
      code: updateError.code,
      message: updateError.message.slice(0, 200),
    });
    return NextResponse.json(
      { error: 'Could not save feedback summary. Please retry.' },
      { status: 500 }
    );
  }

  // If another concurrent request won the transition, return its persisted feedback cleanly.
  if (!transitioned || transitioned.length === 0) {
    const [reloadedSessionRes, reloadedCardsRes] = await Promise.all([
      supabase
        .from('speaking_sessions')
        .select(
          'id, topic_title, active_speaking_sec, overall_score, dimensions_json'
        )
        .eq('id', sessionId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase.from('coaching_cards').select('*').eq('session_id', sessionId),
    ]);

    const reloadedSession = reloadedSessionRes.data;
    const reloadedCards = reloadedCardsRes.data ?? [];
    const parsedDims = z
      .array(speakingFeedbackDimensionSchema)
      .length(6)
      .safeParse(reloadedSession?.dimensions_json);

    if (
      reloadedSession &&
      reloadedCards.length > 0 &&
      parsedDims.success &&
      typeof reloadedSession.overall_score === 'number'
    ) {
      const existingPayload = speakingFeedbackApiResponseSchema.parse({
        sessionId: reloadedSession.id,
        topicTitle: reloadedSession.topic_title,
        activeSpeakingSec: reloadedSession.active_speaking_sec,
        overallScore: reloadedSession.overall_score,
        dimensions: parsedDims.data,
        coachingCards: reloadedCards.slice(0, 2).map((c) => ({
          id: c.id,
          focusArea: c.focus_area,
          title: c.title,
          originalText: c.original_text,
          mistakeSummary: c.mistake_summary,
          explanation: c.explanation,
          improvedText: c.improved_text,
          retried: c.retried,
          retriedAt: c.retried_at,
        })),
      });
      return NextResponse.json(existingPayload, { status: 200 });
    }

    // Recovery path: session transitioned earlier but card insert failed previously
    if (reloadedCards.length > 0) {
      return NextResponse.json(
        { error: 'Feedback is already being finalized. Please refresh.' },
        { status: 409 }
      );
    }
  }

  const { data: insertedCards, error: cardsError } = await supabase
    .from('coaching_cards')
    .insert(
      feedbackResult.coachingCards.map((card) => ({
        session_id: sessionId,
        focus_area: card.focusArea,
        title: card.title,
        original_text: card.originalText,
        mistake_summary: card.mistakeSummary,
        explanation: card.explanation,
        improved_text: card.improvedText,
        retried: false,
      }))
    )
    .select('*');

  if (cardsError || !insertedCards || insertedCards.length === 0) {
    console.error('[speaking-feedback-db-error]', {
      route: '/api/speaking/feedback',
      step: 'insert_coaching_cards',
      code: cardsError?.code ?? 'EMPTY_INSERT',
      message: (cardsError?.message ?? 'No coaching cards returned').slice(
        0,
        200
      ),
    });
    return NextResponse.json(
      { error: 'Could not save coaching cards. Please retry.' },
      { status: 500 }
    );
  }

  const finalPayload = speakingFeedbackApiResponseSchema.parse({
    sessionId: session.id,
    topicTitle: session.topic_title,
    activeSpeakingSec: session.active_speaking_sec,
    overallScore: feedbackResult.overallScore,
    dimensions: feedbackResult.dimensions,
    coachingCards: insertedCards.map((c) => ({
      id: c.id,
      focusArea: c.focus_area,
      title: c.title,
      originalText: c.original_text,
      mistakeSummary: c.mistake_summary,
      explanation: c.explanation,
      improvedText: c.improved_text,
      retried: c.retried,
      retriedAt: c.retried_at,
    })),
  });

  return NextResponse.json(finalPayload, { status: 200 });
}
