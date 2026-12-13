import { NextResponse } from 'next/server';
import { z } from 'zod';
import { placedStageSchema } from '@/lib/groq/schemas';
import {
  getDevPreviewPlacementState,
  getUnlockedUnitIdForPlacement,
  resetDevPreviewPlacementState,
  setDevPreviewPlacementState,
} from '@/lib/placement/evaluator';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/server';
import type { PlacedStageDb } from '@/types/database';

const MAX_PLACEMENT_SKIPS_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;

const skipRpcResultSchema = z.object({
  alreadyCompleted: z.boolean(),
  placedStage: placedStageSchema,
});

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  if (auth.mode === 'dev_preview' && process.env.NODE_ENV !== 'production') {
    const body = (await request.json().catch(() => null)) as {
      resetDevPreview?: boolean;
    } | null;
    if (body?.resetDevPreview === true) {
      resetDevPreviewPlacementState();
      return NextResponse.json(
        {
          ok: true,
          reset: true,
          placedStage: null,
          unlockedUnitId: 'u1',
        },
        { status: 200 }
      );
    }
  }

  const limit = await checkDistributedRateLimit(
    `placement-skip:${auth.userId}`,
    MAX_PLACEMENT_SKIPS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before trying again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let persistedStage: PlacedStageDb = 'foundation';

  if (auth.mode === 'dev_preview') {
    const existing = getDevPreviewPlacementState();
    if (existing.completed && existing.placedStageDb) {
      persistedStage = existing.placedStageDb;
    } else {
      setDevPreviewPlacementState({
        completed: true,
        placedStageDb: 'foundation',
        xpBonusAwarded: existing.xpBonusAwarded,
      });
      persistedStage = 'foundation';
    }
  } else {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error:
            'Placement service is not fully configured. Please notify your school lab administrator.',
        },
        { status: 503 }
      );
    }

    const serviceClient = createSupabaseServiceRoleClient();
    const { data: rpcData, error: rpcError } = await serviceClient.rpc(
      'complete_spoken_placement',
      {
        p_user_id: auth.userId,
        p_recommended_stage: 'foundation',
        p_xp_bonus: 0,
      }
    );

    if (rpcError) {
      console.error('[placement-skip-rpc-error]', {
        route: '/api/placement/skip',
        code: rpcError.code,
        message: rpcError.message.slice(0, 200),
      });
      return NextResponse.json(
        { error: 'Could not save your starting stage right now. Please retry.' },
        { status: 500 }
      );
    }

    const parsed = skipRpcResultSchema.safeParse(rpcData);
    if (parsed.success) {
      persistedStage = parsed.data.placedStage;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      placedStage: persistedStage,
      unlockedUnitId: getUnlockedUnitIdForPlacement(persistedStage),
    },
    { status: 200 }
  );
}
