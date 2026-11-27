import { NextResponse } from 'next/server';
import {
  speakingSessionCreateRequestSchema,
  speakingSessionCreateResponseSchema,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  getDevPreviewSessionStore,
} from '@/lib/speaking/api-auth';
import { buildOpeningCoachMessage } from '@/lib/speaking/helpers';

const MAX_SESSIONS_PER_HOUR = 30;
const HOUR_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speaking-session:${auth.userId}`,
    MAX_SESSIONS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Too many speaking sessions started recently. Please wait a few minutes and try again.',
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

  const parsed = speakingSessionCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid speaking session request.',
      },
      { status: 400 }
    );
  }

  const { unitId, lessonId, topicTitle, taskPrompt, spaceShortcut } =
    parsed.data;
  const { openingMessage, initialHints } = buildOpeningCoachMessage(
    topicTitle,
    spaceShortcut,
    taskPrompt
  );

  if (auth.mode === 'dev_preview') {
    const sessionId = crypto.randomUUID();
    getDevPreviewSessionStore().set(sessionId, {
      id: sessionId,
      unitId: unitId ?? null,
      lessonId: lessonId ?? null,
      topicTitle,
      activeSpeakingSec: 0,
      status: 'in_progress',
      turns: [
        {
          turnIndex: 0,
          speaker: 'ai',
          transcript: openingMessage,
          durationSec: 0,
        },
      ],
    });

    const payload = speakingSessionCreateResponseSchema.parse({
      sessionId,
      openingTurn: {
        speaker: 'ai',
        turnIndex: 0,
        transcript: openingMessage,
      },
      initialHints,
    });
    return NextResponse.json(payload, { status: 201 });
  }

  const { supabase, userId } = auth;

  const { data: sessionRow, error: sessionError } = await supabase
    .from('speaking_sessions')
    .insert({
      user_id: userId,
      unit_id: unitId ?? null,
      lesson_id: lessonId ?? null,
      topic_title: topicTitle,
      active_speaking_sec: 0,
      status: 'in_progress',
    })
    .select('id')
    .single();

  if (sessionError || !sessionRow) {
    return NextResponse.json(
      {
        error:
          'Could not start a new speaking session right now. Please try again.',
      },
      { status: 500 }
    );
  }

  const { error: turnError } = await supabase.from('speaking_turns').insert({
    session_id: sessionRow.id,
    turn_index: 0,
    speaker: 'ai',
    transcript: openingMessage,
    duration_sec: 0,
  });

  if (turnError) {
    return NextResponse.json(
      {
        error:
          'Speaking session started, but the opening turn could not be saved. Please retry.',
      },
      { status: 500 }
    );
  }

  const payload = speakingSessionCreateResponseSchema.parse({
    sessionId: sessionRow.id,
    openingTurn: {
      speaker: 'ai',
      turnIndex: 0,
      transcript: openingMessage,
    },
    initialHints,
  });

  return NextResponse.json(payload, { status: 201 });
}
