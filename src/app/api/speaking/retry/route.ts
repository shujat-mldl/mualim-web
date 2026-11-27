import { NextResponse } from 'next/server';
import {
  speakingRetryRequestSchema,
  speakingRetryResponseSchema,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  awardSpeakingXp,
  getDevPreviewSessionStore,
} from '@/lib/speaking/api-auth';

const MAX_RETRIES_PER_HOUR = 60;
const HOUR_MS = 60 * 60 * 1000;
const COACHING_RETRY_XP = 35;

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speaking-retry:${auth.userId}`,
    MAX_RETRIES_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Too many retry requests right now. Please wait a moment and try again.',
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

  const parsed = speakingRetryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Invalid coaching retry request.',
      },
      { status: 400 }
    );
  }

  const { sessionId, cardId } = parsed.data;

  // Dev preview path (strictly NODE_ENV !== 'production')
  if (auth.mode === 'dev_preview') {
    const devSession = getDevPreviewSessionStore().get(sessionId);
    const card = devSession?.coachingCards?.find((c) => c.id === cardId);

    if (!devSession || !card) {
      return NextResponse.json(
        { error: 'Coaching card not found for this speaking session.' },
        { status: 404 }
      );
    }

    const wasAlreadyRetried = card.retried;
    if (!wasAlreadyRetried) {
      card.retried = true;
      card.retriedAt = new Date().toISOString();
    }

    const allRetriesMastered = (devSession.coachingCards ?? []).every(
      (c) => c.retried
    );

    const payload = speakingRetryResponseSchema.parse({
      cardId,
      retried: true,
      xpAwarded: wasAlreadyRetried ? 0 : COACHING_RETRY_XP,
      allRetriesMastered,
    });
    return NextResponse.json(payload, { status: 200 });
  }

  // Live Supabase path — verify ownership of parent session + card
  const { supabase, userId } = auth;
  const { data: session, error: sessionError } = await supabase
    .from('speaking_sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('user_id', userId)
    .maybeSingle();

  if (sessionError) {
    return NextResponse.json(
      { error: 'Could not verify speaking session ownership.' },
      { status: 500 }
    );
  }

  if (!session) {
    return NextResponse.json(
      { error: 'Speaking session not found.' },
      { status: 404 }
    );
  }

  const { data: existingCard, error: cardLookupError } = await supabase
    .from('coaching_cards')
    .select('id, retried')
    .eq('id', cardId)
    .eq('session_id', sessionId)
    .maybeSingle();

  if (cardLookupError) {
    return NextResponse.json(
      { error: 'Could not load coaching card.' },
      { status: 500 }
    );
  }

  if (!existingCard) {
    return NextResponse.json(
      { error: 'Coaching card not found for this speaking session.' },
      { status: 404 }
    );
  }

  // Strict atomic idempotency: only award +35 Fluency XP on false -> true transition
  let xpAwarded = 0;
  let newTotalXp: number | undefined;

  if (!existingCard.retried) {
    const { data: transitioned, error: updateError } = await supabase
      .from('coaching_cards')
      .update({
        retried: true,
        retried_at: new Date().toISOString(),
      })
      .eq('id', cardId)
      .eq('session_id', sessionId)
      .eq('retried', false)
      .select('id');

    if (updateError) {
      return NextResponse.json(
        { error: 'Could not record coaching retry. Please try again.' },
        { status: 500 }
      );
    }

    if (transitioned && transitioned.length === 1) {
      const xpResult = await awardSpeakingXp(
        userId,
        COACHING_RETRY_XP,
        `coaching_retry:${cardId}`
      );
      if (xpResult.awarded) {
        xpAwarded = COACHING_RETRY_XP;
        newTotalXp = xpResult.newTotalXp;
      }
    }
  }

  const { data: allCards } = await supabase
    .from('coaching_cards')
    .select('retried')
    .eq('session_id', sessionId);

  const allRetriesMastered =
    Boolean(allCards && allCards.length > 0) &&
    (allCards ?? []).every((c) => c.retried);

  const responsePayload = speakingRetryResponseSchema.parse({
    cardId,
    retried: true,
    xpAwarded,
    allRetriesMastered,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  });

  return NextResponse.json(responsePayload, { status: 200 });
}
