import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  awardSpeakingXp,
} from '@/lib/speaking/api-auth';
import { PARTNER_COOP_COMPLETION_XP } from '@/lib/speaking/partner-evaluator';

const partnerCompleteSchema = z.object({
  completionKey: z.string().min(6).max(120),
  topicTitle: z.string().min(1).max(140),
  turns: z
    .array(
      z.object({
        roundNumber: z.number().int().min(1).max(4),
        transcript: z.string().trim().min(1).max(900),
      })
    )
    .length(4),
});

const globalForPartnerCompletions = globalThis as typeof globalThis & {
  __speakupPartnerCompletionKeys?: Map<string, number>;
};

function getCompletionDedupStore(): Map<string, number> {
  if (!globalForPartnerCompletions.__speakupPartnerCompletionKeys) {
    globalForPartnerCompletions.__speakupPartnerCompletionKeys = new Map();
  }
  return globalForPartnerCompletions.__speakupPartnerCompletionKeys;
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) return auth.response;

  const rate = await checkDistributedRateLimit(
    `partner-complete:${auth.userId}`,
    20,
    60 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          'You have reached the hourly Co-Op completion XP limit. Keep rehearsing or try again shortly.',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = partnerCompleteSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'All 4 verified rounds are required to claim Co-Op Fluency XP.',
      },
      { status: 400 }
    );
  }

  const uniqueRounds = new Set(parsed.data.turns.map((t) => t.roundNumber));
  if (
    !uniqueRounds.has(1) ||
    !uniqueRounds.has(2) ||
    !uniqueRounds.has(3) ||
    !uniqueRounds.has(4)
  ) {
    return NextResponse.json(
      { error: 'All 4 distinct Co-Op rounds (1–4) must be completed.' },
      { status: 400 }
    );
  }

  const dedupStore = getCompletionDedupStore();
  const dedupKey = `${auth.userId}:${parsed.data.completionKey}`;
  const now = Date.now();
  if (dedupStore.has(dedupKey)) {
    return NextResponse.json({
      ok: true,
      xpAwarded: 0,
      alreadyAwarded: true,
    });
  }

  dedupStore.set(dedupKey, now);
  if (dedupStore.size > 4000) {
    for (const [k, ts] of dedupStore.entries()) {
      if (now - ts > 6 * 60 * 60 * 1000) {
        dedupStore.delete(k);
      }
    }
  }

  if (auth.mode === 'supabase') {
    const result = await awardSpeakingXp(
      auth.userId,
      PARTNER_COOP_COMPLETION_XP,
      'partner_shared_pc_coop_4_rounds'
    );
    return NextResponse.json({
      ok: true,
      xpAwarded: result.awarded ? PARTNER_COOP_COMPLETION_XP : 0,
      ...(typeof result.newTotalXp === 'number'
        ? { newTotalXp: result.newTotalXp }
        : {}),
    });
  }

  return NextResponse.json({
    ok: true,
    xpAwarded: PARTNER_COOP_COMPLETION_XP,
  });
}
