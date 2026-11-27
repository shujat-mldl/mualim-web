interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface DistributedRateLimitOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface UpstashPipelineEntry {
  result?: unknown;
  error?: unknown;
}

const store = new Map<string, RateLimitBucket>();
const DEFAULT_UPSTASH_TIMEOUT_MS = 2000;

/**
 * Lightweight sliding-window in-memory rate limiter (also used as fallback
 * when Upstash Redis REST is unconfigured or transiently unreachable).
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = store.get(key) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  // Opportunistic pruning so map memory stays bounded over long server uptime
  if (store.size > 5000) {
    for (const [entryKey, bucket] of store.entries()) {
      if (bucket.timestamps.every((ts) => ts <= windowStart)) {
        store.delete(entryKey);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSec: 0,
  };
}

/**
 * Extracts a bounded client IP identifier for pre-auth rate limiting
 * (e.g. school-code lookup protection against brute-force probing).
 */
export function getClientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const candidate =
    forwarded?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('cf-connecting-ip')?.trim() ||
    'unknown';

  const sanitized = candidate.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64);
  return sanitized || 'unknown';
}

async function executeUpstashPipeline(
  baseUrl: string,
  token: string,
  commands: ReadonlyArray<ReadonlyArray<string | number>>,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<UpstashPipelineEntry[]> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Upstash REST returned HTTP ${response.status}`);
    }

    const raw: unknown = await response.json();
    if (!Array.isArray(raw)) {
      throw new Error('Unexpected Upstash pipeline response format');
    }

    return raw as UpstashPipelineEntry[];
  } finally {
    clearTimeout(timeoutHandle);
  }
}

/**
 * Distributed fixed-window rate limiter backed by Upstash Redis REST with
 * automatic fail-open failover to the in-memory sliding-window limiter.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  options?: DistributedRateLimitOptions
): Promise<RateLimitResult> {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!rawUrl || !token) {
    return checkRateLimit(key, maxRequests, windowMs);
  }

  const baseUrl = rawUrl.replace(/\/+$/, '');
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_UPSTASH_TIMEOUT_MS;
  const redisKey = `mualim:rl:${key}`;

  try {
    const results = await executeUpstashPipeline(
      baseUrl,
      token,
      [
        ['INCR', redisKey],
        ['PTTL', redisKey],
      ],
      fetchImpl,
      timeoutMs
    );

    const incrEntry = results[0];
    const pttlEntry = results[1];

    if (
      !incrEntry ||
      !pttlEntry ||
      incrEntry.error ||
      pttlEntry.error
    ) {
      throw new Error('Upstash pipeline command error');
    }

    const count = Number(incrEntry.result);
    const pttl = Number(pttlEntry.result);

    if (!Number.isFinite(count) || count < 1 || !Number.isFinite(pttl)) {
      throw new Error('Invalid numeric counters returned by Upstash');
    }

    let effectivePttlMs = pttl;
    if (count === 1 || pttl < 0) {
      const ttlMs = Math.max(1000, Math.round(windowMs));
      const expireResults = await executeUpstashPipeline(
        baseUrl,
        token,
        [['PEXPIRE', redisKey, ttlMs]],
        fetchImpl,
        timeoutMs
      );
      if (expireResults[0]?.error) {
        throw new Error('Upstash PEXPIRE command error');
      }
      effectivePttlMs = ttlMs;
    }

    const allowed = count <= maxRequests;
    const remaining = Math.max(0, maxRequests - count);
    const retryAfterSec = allowed
      ? 0
      : Math.max(
          1,
          Math.ceil((effectivePttlMs > 0 ? effectivePttlMs : windowMs) / 1000)
        );

    return {
      allowed,
      remaining,
      retryAfterSec,
    };
  } catch (error) {
    const reason =
      error instanceof Error ? `${error.name}: ${error.message}` : 'UnknownError';
    const keyPrefix = key.split(':')[0] ?? 'unknown';
    console.warn('[rate-limit] Upstash REST unavailable; failing over to in-memory limiter', {
      keyPrefix,
      reason: reason.slice(0, 120),
    });
    return checkRateLimit(key, maxRequests, windowMs);
  }
}
