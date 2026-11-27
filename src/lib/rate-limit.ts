interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const store = new Map<string, RateLimitBucket>();

/**
 * Lightweight sliding-window per-user rate limiter for API routes.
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
