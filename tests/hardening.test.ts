import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { evaluateHealthReadiness } from '../src/lib/health.ts';
import {
  checkDistributedRateLimit,
  getClientIpFromRequest,
} from '../src/lib/rate-limit.ts';

const ORIGINAL_UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const ORIGINAL_UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

function restoreUpstashEnv() {
  if (ORIGINAL_UPSTASH_URL === undefined) {
    delete process.env.UPSTASH_REDIS_REST_URL;
  } else {
    process.env.UPSTASH_REDIS_REST_URL = ORIGINAL_UPSTASH_URL;
  }

  if (ORIGINAL_UPSTASH_TOKEN === undefined) {
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  } else {
    process.env.UPSTASH_REDIS_REST_TOKEN = ORIGINAL_UPSTASH_TOKEN;
  }
}

describe('Milestone 4 Distributed Rate Limiting (Upstash REST + Fallback)', () => {
  afterEach(() => {
    restoreUpstashEnv();
  });

  it('falls back cleanly to in-memory sliding-window limiter when Upstash env vars are absent', async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    const key = `test-fallback:${Date.now()}:${Math.random()}`;
    const first = await checkDistributedRateLimit(key, 2, 60_000);
    const second = await checkDistributedRateLimit(key, 2, 60_000);
    const third = await checkDistributedRateLimit(key, 2, 60_000);

    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 1);
    assert.equal(first.retryAfterSec, 0);

    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 0);
    assert.equal(second.retryAfterSec, 0);

    assert.equal(third.allowed, false);
    assert.equal(third.remaining, 0);
    assert.ok(third.retryAfterSec >= 1);
  });

  it('uses Upstash REST pipeline for under-limit, first-hit expiry, and over-limit responses', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-upstash.upstash.io/';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-upstash-token-secret';

    const recordedPipelines: unknown[][] = [];

    // 1. First hit in window (count = 1, pttl = -1) -> should trigger follow-up PEXPIRE
    let callIdx = 0;
    const firstHitFetch: typeof fetch = async (input, init) => {
      assert.equal(
        String(input),
        'https://example-upstash.upstash.io/pipeline'
      );
      const parsedBody = JSON.parse(String(init?.body ?? '[]')) as unknown[];
      recordedPipelines.push(parsedBody);

      callIdx += 1;
      if (callIdx === 1) {
        return new Response(
          JSON.stringify([{ result: 1 }, { result: -1 }]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([{ result: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const firstHit = await checkDistributedRateLimit(
      'speaking-turn:u-1',
      5,
      60_000,
      { fetchImpl: firstHitFetch }
    );
    assert.deepEqual(firstHit, {
      allowed: true,
      remaining: 4,
      retryAfterSec: 0,
    });
    assert.equal(recordedPipelines.length, 2);
    assert.deepEqual(recordedPipelines[0], [
      ['INCR', 'mualim:rl:speaking-turn:u-1'],
      ['PTTL', 'mualim:rl:speaking-turn:u-1'],
    ]);
    assert.deepEqual(recordedPipelines[1], [
      ['PEXPIRE', 'mualim:rl:speaking-turn:u-1', 60_000],
    ]);

    // 2. Under-limit subsequent hit (count = 3, pttl = 45000) -> single pipeline call
    let underLimitCalls = 0;
    const underLimitFetch: typeof fetch = async () => {
      underLimitCalls += 1;
      return new Response(
        JSON.stringify([{ result: 3 }, { result: 45_000 }]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const underLimit = await checkDistributedRateLimit(
      'speaking-turn:u-1',
      5,
      60_000,
      { fetchImpl: underLimitFetch }
    );
    assert.equal(underLimitCalls, 1);
    assert.deepEqual(underLimit, {
      allowed: true,
      remaining: 2,
      retryAfterSec: 0,
    });

    // 3. Over-limit hit (count = 6, pttl = 12_300) -> blocked with retryAfterSec = 13
    const overLimitFetch: typeof fetch = async () =>
      new Response(JSON.stringify([{ result: 6 }, { result: 12_300 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    const overLimit = await checkDistributedRateLimit(
      'speaking-turn:u-1',
      5,
      60_000,
      { fetchImpl: overLimitFetch }
    );
    assert.deepEqual(overLimit, {
      allowed: false,
      remaining: 0,
      retryAfterSec: 13,
    });
  });

  it('fails over cleanly to in-memory limiter on Upstash network error without leaking credentials', async () => {
    const secretToken = 'upstash_secret_token_should_never_log_987654';
    const secretUrl = 'https://private-redis-99.upstash.io';
    process.env.UPSTASH_REDIS_REST_URL = secretUrl;
    process.env.UPSTASH_REDIS_REST_TOKEN = secretToken;

    const warnCalls: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnCalls.push(args.map((arg) => JSON.stringify(arg)).join(' '));
    };

    try {
      const failingFetch: typeof fetch = async () => {
        throw new Error('ECONNRESET while contacting Redis');
      };

      const key = `verify-school:failover-${Date.now()}-${Math.random()}`;
      const result = await checkDistributedRateLimit(key, 3, 60_000, {
        fetchImpl: failingFetch,
      });

      assert.equal(result.allowed, true);
      assert.equal(result.remaining, 2);
      assert.equal(result.retryAfterSec, 0);
      assert.equal(warnCalls.length, 1);
      assert.ok(!warnCalls[0]?.includes(secretToken));
      assert.ok(!warnCalls[0]?.includes(secretUrl));
    } finally {
      console.warn = originalWarn;
    }
  });

  it('extracts and sanitizes client IP headers for pre-auth school-code rate limiting', () => {
    const forwardedReq = new Request('https://mualim.app/api/auth/verify-school', {
      headers: { 'x-forwarded-for': '203.0.113.42, 10.0.0.1' },
    });
    assert.equal(getClientIpFromRequest(forwardedReq), '203.0.113.42');

    const emptyReq = new Request('https://mualim.app/api/auth/verify-school');
    assert.equal(getClientIpFromRequest(emptyReq), 'unknown');
  });
});

describe('Milestone 4 Health Readiness Evaluation', () => {
  it('returns 200 ok in production when critical Supabase and Groq vars are configured and never leaks secrets', () => {
    const fakeEnv = {
      NODE_ENV: 'production',
      NEXT_PUBLIC_SUPABASE_URL: 'https://secret-proj-ref.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon_secret_jwt_payload_xyz',
      SUPABASE_SERVICE_ROLE_KEY: 'service_role_super_secret_abc',
      GROQ_API_KEY: 'gsk_super_secret_groq_key_12345',
      UPSTASH_REDIS_REST_URL: 'https://secret-redis.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'upstash_token_secret_67890',
    };

    const result = evaluateHealthReadiness(fakeEnv, '2026-11-27T18:00:00.000Z');
    assert.equal(result.httpStatus, 200);
    assert.equal(result.payload.status, 'ok');
    assert.equal(result.payload.environment, 'production');
    assert.deepEqual(result.payload.checks, {
      supabaseConfigured: true,
      serviceRoleConfigured: true,
      groqConfigured: true,
      distributedRateLimitConfigured: true,
    });

    // Assert every check is strictly boolean and zero secret values/prefixes leak
    for (const val of Object.values(result.payload.checks)) {
      assert.equal(typeof val, 'boolean');
    }
    const serialized = JSON.stringify(result.payload);
    for (const secret of [
      fakeEnv.NEXT_PUBLIC_SUPABASE_URL,
      fakeEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      fakeEnv.SUPABASE_SERVICE_ROLE_KEY,
      fakeEnv.GROQ_API_KEY,
      fakeEnv.UPSTASH_REDIS_REST_URL,
      fakeEnv.UPSTASH_REDIS_REST_TOKEN,
      'gsk_',
      'supabase.co',
      'upstash.io',
    ]) {
      assert.ok(
        !serialized.includes(secret),
        `Health payload must never expose secret fragment: ${secret}`
      );
    }
  });

  it('returns 200 ok in production when optional Upstash Redis is unconfigured, and 503 degraded when critical config is missing', () => {
    const withoutUpstash = evaluateHealthReadiness({
      NODE_ENV: 'production',
      NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role',
      GROQ_API_KEY: 'gsk_key',
    });
    assert.equal(withoutUpstash.httpStatus, 200);
    assert.equal(withoutUpstash.payload.status, 'ok');
    assert.equal(withoutUpstash.payload.checks.distributedRateLimitConfigured, false);

    const missingGroq = evaluateHealthReadiness({
      NODE_ENV: 'production',
      NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role',
    });
    assert.equal(missingGroq.httpStatus, 503);
    assert.equal(missingGroq.payload.status, 'degraded');
    assert.equal(missingGroq.payload.checks.groqConfigured, false);

    const missingServiceRole = evaluateHealthReadiness({
      NODE_ENV: 'production',
      NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
      GROQ_API_KEY: 'gsk_key',
    });
    assert.equal(missingServiceRole.httpStatus, 503);
    assert.equal(missingServiceRole.payload.status, 'degraded');
    assert.equal(missingServiceRole.payload.checks.serviceRoleConfigured, false);

    // Development preview remains 200 ok even with unconfigured keys
    const devEmpty = evaluateHealthReadiness({ NODE_ENV: 'development' });
    assert.equal(devEmpty.httpStatus, 200);
    assert.equal(devEmpty.payload.status, 'ok');
    assert.deepEqual(devEmpty.payload.checks, {
      supabaseConfigured: false,
      serviceRoleConfigured: false,
      groqConfigured: false,
      distributedRateLimitConfigured: false,
    });
  });
});
