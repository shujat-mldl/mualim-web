import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  awardSpeakingXp,
  type SpeakingApiAuthResult,
} from '@/lib/speaking/api-auth';
import {
  closePartnerRoom,
  createPartnerRoom,
  getPartnerRoomForParticipant,
  joinPartnerRoomByCode,
  PartnerRoomError,
  rematchPartnerRoom,
  resolvePartnerParticipantId,
  submitPartnerRoomTurn,
  type PartnerRoomActor,
} from '@/lib/speaking/partner-room-store';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/server';

const partnerRoomActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    topicId: z.string().min(1).max(80),
    topicTitle: z.string().min(1).max(140),
    taskPrompt: z.string().min(1).max(400),
    displayName: z.string().max(40).optional(),
  }),
  z.object({
    action: z.literal('join'),
    pairCode: z.string().min(4).max(16),
    displayName: z.string().max(40).optional(),
  }),
  z.object({
    action: z.literal('submit_turn'),
    roomId: z.string().min(1).max(80),
    roundNumber: z.number().int().min(1).max(4),
    transcript: z.string().min(1).max(900),
    verifiedDurationSec: z.number().min(1).max(120),
    inputMode: z.enum(['voice', 'typed_quiet_lab']).optional(),
  }),
  z.object({
    action: z.literal('rematch'),
    roomId: z.string().min(1).max(80),
    topicId: z.string().min(1).max(80).optional(),
    topicTitle: z.string().min(1).max(140).optional(),
    taskPrompt: z.string().min(1).max(400).optional(),
  }),
  z.object({
    action: z.literal('close'),
    roomId: z.string().min(1).max(80),
  }),
]);

async function buildActor(
  auth: Extract<SpeakingApiAuthResult, { ok: true }>,
  request: Request
): Promise<PartnerRoomActor> {
  const clientIdHeader = request.headers.get('x-partner-client-id');
  const participantId = resolvePartnerParticipantId(
    auth.mode,
    auth.userId,
    clientIdHeader
  );

  let defaultDisplayName = 'Student';
  let serviceClient = null;

  if (auth.mode === 'supabase') {
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      serviceClient = createSupabaseServiceRoleClient();
    }
    const { data: profile } = await auth.supabase
      .from('profiles')
      .select('full_name')
      .eq('id', auth.userId)
      .maybeSingle();
    if (profile?.full_name) {
      defaultDisplayName =
        profile.full_name.trim().split(/\s+/)[0] ?? profile.full_name.trim();
    }
  }

  return {
    mode: auth.mode,
    realUserId: auth.userId,
    participantId,
    displayName: defaultDisplayName,
    serviceClient,
    awardXp: auth.mode === 'supabase' ? awardSpeakingXp : undefined,
  };
}

function handlePartnerRoomError(error: unknown): NextResponse {
  if (error instanceof PartnerRoomError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return NextResponse.json(
    { error: 'Unable to update online partner room right now.' },
    { status: 500 }
  );
}

export async function GET(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) return auth.response;

  const clientId = request.headers.get('x-partner-client-id') ?? '';
  const rlKey = `partner-room-poll:${resolvePartnerParticipantId(auth.mode, auth.userId, clientId)}`;
  const rate = await checkDistributedRateLimit(rlKey, 180, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many room sync checks. Please wait a few seconds.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const roomId = searchParams.get('roomId')?.trim() ?? '';
  if (!roomId) {
    return NextResponse.json(
      { error: 'Missing required roomId query parameter.' },
      { status: 400 }
    );
  }

  try {
    const actor = await buildActor(auth, request);
    const room = await getPartnerRoomForParticipant(actor, roomId);
    return NextResponse.json({ room });
  } catch (error) {
    return handlePartnerRoomError(error);
  }
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = partnerRoomActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid partner room request payload.',
      },
      { status: 400 }
    );
  }

  const clientId = request.headers.get('x-partner-client-id') ?? '';
  const rateIdentity = resolvePartnerParticipantId(
    auth.mode,
    auth.userId,
    clientId
  );

  // Tighter rate limit on 'join' to prevent Pair Key guessing
  if (parsed.data.action === 'join') {
    const joinRate = await checkDistributedRateLimit(
      `partner-room-join:${rateIdentity}`,
      15,
      10 * 60 * 1000
    );
    if (!joinRate.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many Pair Key attempts. Wait a minute and verify the key with your classmate.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(joinRate.retryAfterSec) },
        }
      );
    }
  } else {
    const actionRate = await checkDistributedRateLimit(
      `partner-room-write:${rateIdentity}`,
      60,
      10 * 60 * 1000
    );
    if (!actionRate.allowed) {
      return NextResponse.json(
        { error: 'Too many room updates. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(actionRate.retryAfterSec) },
        }
      );
    }
  }

  try {
    const actor = await buildActor(auth, request);

    switch (parsed.data.action) {
      case 'create': {
        const room = await createPartnerRoom(actor, parsed.data);
        return NextResponse.json({ room });
      }
      case 'join': {
        const room = await joinPartnerRoomByCode(actor, parsed.data);
        return NextResponse.json({ room });
      }
      case 'submit_turn': {
        const room = await submitPartnerRoomTurn(actor, parsed.data);
        return NextResponse.json({ room });
      }
      case 'rematch': {
        const room = await rematchPartnerRoom(actor, parsed.data);
        return NextResponse.json({ room });
      }
      case 'close': {
        const room = await closePartnerRoom(actor, parsed.data.roomId);
        return NextResponse.json({ room });
      }
    }
  } catch (error) {
    return handlePartnerRoomError(error);
  }
}
