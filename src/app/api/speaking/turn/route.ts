import { NextResponse } from 'next/server';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { buildSpeakingCoachSystemPrompt } from '@/lib/groq/prompts';
import {
  speakingTurnApiResponseSchema,
  speakingTurnRequestSchema,
  speakingTurnResponseSchema,
  type SpeakingTurnResponse,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  awardSpeakingXp,
  getDevPreviewSessionStore,
} from '@/lib/speaking/api-auth';

const MAX_TURNS_PER_HOUR = 60;
const HOUR_MS = 60 * 60 * 1000;
const TURN_XP_REWARD = 20;

function buildFallbackCoachTurn(
  topicTitle: string,
  studentTranscript: string,
  completedStudentTurns: number
): SpeakingTurnResponse {
  const lower = studentTranscript.toLowerCase();
  const hasPastSlip =
    (lower.includes('yesterday') || lower.includes('last ')) &&
    (/\bgo\b/.test(lower) || /\bsee\b/.test(lower) || /\bmake\b/.test(lower));

  const shouldWrapUp = completedStudentTurns >= 4;

  return speakingTurnResponseSchema.parse({
    coachReply: shouldWrapUp
      ? `Well done sharing clear details about "${topicTitle}"! You have completed a strong speaking session — click View Feedback to review your scores and quick retries.`
      : `Great effort explaining your ideas on "${topicTitle}"! Can you add one more specific detail or explain why this matters to students in your school?`,
    inlineTip: hasPastSlip
      ? 'Quick tip: after past time phrases like "Yesterday" or "Last winter", switch action verbs to past tense (went, saw, built).'
      : null,
    nextHints: [
      'Add a clear detail: "What stood out to me most was..."',
      'Connect your reason: "...because it helps students..."',
      'Wrap up calmly: "Overall, I learned that..."',
    ],
    shouldWrapUp,
  });
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speaking-turn:${auth.userId}`,
    MAX_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly speaking turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = speakingTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Invalid speaking turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    sessionId,
    topicTitle,
    stage,
    recentTurns,
    studentTranscript,
    durationSec,
  } = parsed.data;

  // Verify session ownership & active status
  let currentActiveSec = 0;
  let nextTurnIndex = 1;
  let completedStudentTurns = 1;

  if (auth.mode === 'supabase') {
    const { data: session, error: sessionError } = await auth.supabase
      .from('speaking_sessions')
      .select('id, user_id, status, active_speaking_sec')
      .eq('id', sessionId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (sessionError) {
      return NextResponse.json(
        { error: 'Could not verify your speaking session. Please retry.' },
        { status: 500 }
      );
    }

    if (!session) {
      return NextResponse.json(
        { error: 'Speaking session not found.' },
        { status: 404 }
      );
    }

    if (session.status !== 'in_progress') {
      return NextResponse.json(
        {
          error:
            'This speaking session is already finished. Start a new session to continue practicing.',
        },
        { status: 409 }
      );
    }

    currentActiveSec = session.active_speaking_sec;

    const { data: existingTurns } = await auth.supabase
      .from('speaking_turns')
      .select('turn_index, speaker')
      .eq('session_id', sessionId)
      .order('turn_index', { ascending: false });

    const highestIdx = existingTurns?.[0]?.turn_index ?? 0;
    nextTurnIndex = highestIdx + 1;
    completedStudentTurns =
      (existingTurns ?? []).filter((t) => t.speaker === 'student').length + 1;
  } else {
    const store = getDevPreviewSessionStore();
    let devSession = store.get(sessionId);
    if (!devSession) {
      devSession = {
        id: sessionId,
        unitId: null,
        lessonId: null,
        topicTitle,
        activeSpeakingSec: 0,
        status: 'in_progress',
        turns: [],
      };
      store.set(sessionId, devSession);
    }

    if (devSession.status !== 'in_progress') {
      return NextResponse.json(
        { error: 'This speaking session is already finished.' },
        { status: 409 }
      );
    }

    currentActiveSec = devSession.activeSpeakingSec;
    nextTurnIndex =
      devSession.turns.length > 0
        ? (devSession.turns[devSession.turns.length - 1]?.turnIndex ?? 0) + 1
        : 1;
    completedStudentTurns =
      devSession.turns.filter((t) => t.speaker === 'student').length + 1;
  }

  // Generate AI Coach response via Groq Llama (strictly server-side)
  let coachOutput: SpeakingTurnResponse;

  if (!process.env.GROQ_API_KEY) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'AI speaking coach is not configured. Please notify your school lab administrator.',
        },
        { status: 503 }
      );
    }
    coachOutput = buildFallbackCoachTurn(
      topicTitle,
      studentTranscript,
      completedStudentTurns
    );
  } else {
    try {
      const groq = getGroqClient();
      const systemPrompt = buildSpeakingCoachSystemPrompt(stage, topicTitle);

      const historyMessages = recentTurns.map((turn) => ({
        role:
          turn.speaker === 'ai' ? ('assistant' as const) : ('user' as const),
        content: turn.transcript,
      }));

      const { result: completion } = await withGroqLlmFailover(
        '/api/speaking/turn',
        (model, signal) =>
          groq.chat.completions.create(
            {
              model,
              temperature: 0.5,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemPrompt },
                ...historyMessages,
                {
                  role: 'user',
                  content: `Student turn #${completedStudentTurns} (${durationSec}s): ${studentTranscript}`,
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
      const parsedAi = speakingTurnResponseSchema.safeParse(rawJson);
      coachOutput = parsedAi.success
        ? parsedAi.data
        : buildFallbackCoachTurn(
            topicTitle,
            studentTranscript,
            completedStudentTurns
          );
    } catch (error) {
      logSanitizedGroqError('/api/speaking/turn', error);
      return NextResponse.json(
        {
          error:
            'Could not reach the AI speaking coach right now (school Wi-Fi or timeout). Please try submitting your turn again.',
        },
        { status: 503 }
      );
    }
  }

  const newActiveSpeakingSec = currentActiveSec + durationSec;
  let xpAwarded = 0;
  let newTotalXp: number | undefined;

  if (auth.mode === 'supabase') {
    const { error: insertTurnsError } = await auth.supabase
      .from('speaking_turns')
      .insert([
        {
          session_id: sessionId,
          turn_index: nextTurnIndex,
          speaker: 'student',
          transcript: studentTranscript,
          duration_sec: durationSec,
        },
        {
          session_id: sessionId,
          turn_index: nextTurnIndex + 1,
          speaker: 'ai',
          transcript: coachOutput.coachReply,
          duration_sec: 0,
        },
      ]);

    if (insertTurnsError) {
      return NextResponse.json(
        { error: 'Could not save conversation turns. Please retry.' },
        { status: 500 }
      );
    }

    const { error: updateSessionError } = await auth.supabase
      .from('speaking_sessions')
      .update({ active_speaking_sec: newActiveSpeakingSec })
      .eq('id', sessionId)
      .eq('user_id', auth.userId);

    if (updateSessionError) {
      return NextResponse.json(
        { error: 'Could not update speaking time. Please retry.' },
        { status: 500 }
      );
    }

    const xpResult = await awardSpeakingXp(
      auth.userId,
      TURN_XP_REWARD,
      `speaking_turn:${sessionId}:${nextTurnIndex}`
    );
    if (xpResult.awarded) {
      xpAwarded = TURN_XP_REWARD;
      newTotalXp = xpResult.newTotalXp;
    }
  } else {
    const devSession = getDevPreviewSessionStore().get(sessionId);
    if (devSession) {
      devSession.turns.push(
        {
          turnIndex: nextTurnIndex,
          speaker: 'student',
          transcript: studentTranscript,
          durationSec,
        },
        {
          turnIndex: nextTurnIndex + 1,
          speaker: 'ai',
          transcript: coachOutput.coachReply,
          durationSec: 0,
        }
      );
      devSession.activeSpeakingSec = newActiveSpeakingSec;
    }
    xpAwarded = TURN_XP_REWARD;
  }

  const responsePayload = speakingTurnApiResponseSchema.parse({
    ...coachOutput,
    activeSpeakingSec: newActiveSpeakingSec,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  });

  return NextResponse.json(responsePayload, { status: 200 });
}
