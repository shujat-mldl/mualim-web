import { NextResponse } from 'next/server';
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

export type SpeakingApiAuthResult =
  | {
      ok: true;
      mode: 'supabase';
      userId: string;
      supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
    }
  | {
      ok: true;
      mode: 'dev_preview';
      userId: string;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Shared authentication & fail-closed production guard for all /api/speaking/*
 * Route Handlers.
 */
export async function authenticateSpeakingApi(): Promise<SpeakingApiAuthResult> {
  const configured = isSupabaseServerConfigured();

  if (!configured) {
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error:
              'Authentication service is not configured. Please contact your school lab administrator.',
          },
          { status: 503 }
        ),
      };
    }

    return {
      ok: true,
      mode: 'dev_preview',
      userId: 'dev-preview-user',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Please sign in to use the Speaking Studio.' },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    mode: 'supabase',
    userId: user.id,
    supabase,
  };
}

/**
 * Atomically records a student's daily learning activity in Asia/Karachi (PKT)
 * time via the service-role-only RPC. Degrades gracefully if migration 0005
 * has not yet been applied in an environment.
 */
export async function recordDailyStreak(
  userId: string
): Promise<number | undefined> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return undefined;
  }

  try {
    const serviceClient = createSupabaseServiceRoleClient();
    const { data, error } = await serviceClient.rpc('record_daily_streak', {
      p_user_id: userId,
    });
    if (error) {
      return undefined;
    }
    return typeof data === 'number' ? data : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Invokes the service-role-only atomic XP RPC after verifying session/card
 * ownership on the server, and records the student's PKT daily streak.
 */
export async function awardSpeakingXp(
  userId: string,
  amount: number,
  reason: string
): Promise<{ awarded: boolean; newTotalXp?: number }> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { awarded: false };
  }

  const serviceClient = createSupabaseServiceRoleClient();
  const { data, error } = await serviceClient.rpc('award_fluency_xp', {
    p_user_id: userId,
    p_amount: Math.min(100, Math.max(1, amount)),
    p_reason: reason.slice(0, 120),
  });

  await recordDailyStreak(userId);

  if (error) {
    return { awarded: false };
  }

  return {
    awarded: true,
    newTotalXp: typeof data === 'number' ? data : undefined,
  };
}

/**
 * Ephemeral in-memory speaking session store ONLY used in non-production
 * local development preview when Supabase env vars are unconfigured.
 */
export interface DevPreviewSpeakingSession {
  id: string;
  unitId: string | null;
  lessonId: string | null;
  topicTitle: string;
  activeSpeakingSec: number;
  status: 'in_progress' | 'completed';
  turns: Array<{
    turnIndex: number;
    speaker: 'ai' | 'student';
    transcript: string;
    durationSec: number;
  }>;
  overallScore?: number;
  dimensions?: Array<{
    key:
      | 'Grammar Accuracy'
      | 'Clear Pronunciation'
      | 'Sentence Structure'
      | 'Vocabulary Choice'
      | 'Fluency & Pacing'
      | 'Staying on Topic';
    score: number;
  }>;
  coachingCards?: Array<{
    id: string;
    focusArea: string;
    title: string;
    originalText: string;
    mistakeSummary: string;
    explanation: string;
    improvedText: string;
    retried: boolean;
    retriedAt: string | null;
  }>;
}

const globalForDevSessions = globalThis as typeof globalThis & {
  __speakupDevPreviewSessionStore?: Map<string, DevPreviewSpeakingSession>;
};

export function getDevPreviewSessionStore(): Map<
  string,
  DevPreviewSpeakingSession
> {
  if (!globalForDevSessions.__speakupDevPreviewSessionStore) {
    globalForDevSessions.__speakupDevPreviewSessionStore = new Map();
  }
  return globalForDevSessions.__speakupDevPreviewSessionStore;
}
