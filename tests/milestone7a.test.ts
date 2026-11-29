import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GROQ_MODELS, withGroqLlmFailover } from '../src/lib/groq/client.ts';
import { ORPHEUS_TTS_VOICES, ttsRequestSchema } from '../src/lib/groq/schemas.ts';
import { computeNextStreak } from '../src/lib/progress/streak.ts';

describe('Milestone 7A — Groq LLM Automatic Failover', () => {
  it('succeeds on the primary model without invoking fallback', async () => {
    const calledModels: string[] = [];

    const outcome = await withGroqLlmFailover(
      '/api/speaking/turn',
      async (model) => {
        calledModels.push(model);
        return { ok: true, model };
      },
      2_000
    );

    assert.equal(outcome.usedFallback, false);
    assert.equal(outcome.modelUsed, GROQ_MODELS.llm);
    assert.deepEqual(outcome.result, { ok: true, model: GROQ_MODELS.llm });
    assert.deepEqual(calledModels, [GROQ_MODELS.llm]);
  });

  it('fails over automatically to openai/gpt-oss-20b on 429 rate limit errors', async () => {
    const calledModels: string[] = [];
    const warnings: unknown[][] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };

    try {
      const outcome = await withGroqLlmFailover(
        '/api/speaking/feedback',
        async (model) => {
          calledModels.push(model);
          if (model === GROQ_MODELS.llm) {
            const err = Object.assign(new Error('Rate limit exceeded (TPM)'), {
              status: 429,
            });
            throw err;
          }
          return { recovered: true, model };
        },
        2_000
      );

      assert.equal(outcome.usedFallback, true);
      assert.equal(outcome.modelUsed, GROQ_MODELS.llmFallback);
      assert.equal(outcome.modelUsed, 'openai/gpt-oss-20b');
      assert.deepEqual(outcome.result, {
        recovered: true,
        model: 'openai/gpt-oss-20b',
      });
      assert.ok(calledModels.includes(GROQ_MODELS.llm));
      assert.ok(calledModels.includes('openai/gpt-oss-20b'));
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0]?.[0], '[groq-llm-failover]');
      assert.deepEqual(warnings[0]?.[1], {
        route: '/api/speaking/feedback',
        primaryModel: GROQ_MODELS.llm,
        fallbackModel: 'openai/gpt-oss-20b',
        status: 429,
      });
    } finally {
      console.warn = originalWarn;
    }
  });

  it('does NOT fail over on 400 client errors', async () => {
    const calledModels: string[] = [];
    const warnings: unknown[][] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };

    try {
      await assert.rejects(
        () =>
          withGroqLlmFailover(
            '/api/writing/evaluate',
            async (model) => {
              calledModels.push(model);
              const err = Object.assign(new Error('Bad Request: invalid schema'), {
                status: 400,
              });
              throw err;
            },
            2_000
          ),
        (err: unknown) => {
          assert.ok(err instanceof Error);
          assert.equal((err as { status?: number }).status, 400);
          return true;
        }
      );

      assert.deepEqual(calledModels, [GROQ_MODELS.llm]);
      assert.equal(warnings.length, 0);
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('Milestone 7A — PKT Daily Streak Computation', () => {
  it('starts a new streak at 1 on first activity', () => {
    assert.deepEqual(computeNextStreak(null, '2026-11-29', 0), {
      nextStreak: 1,
      changed: true,
    });
  });

  it('keeps streak idempotent on the same PKT calendar day', () => {
    assert.deepEqual(computeNextStreak('2026-11-29', '2026-11-29', 5), {
      nextStreak: 5,
      changed: false,
    });
    assert.deepEqual(computeNextStreak('2026-11-29', '2026-11-29', 0), {
      nextStreak: 1,
      changed: false,
    });
  });

  it('increments streak by 1 on consecutive PKT days including month/year rollover', () => {
    assert.deepEqual(computeNextStreak('2026-11-28', '2026-11-29', 3), {
      nextStreak: 4,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2026-12-31', '2027-01-01', 9), {
      nextStreak: 10,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2028-02-28', '2028-02-29', 2), {
      nextStreak: 3,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2028-02-29', '2028-03-01', 3), {
      nextStreak: 4,
      changed: true,
    });
  });

  it('resets streak to 1 after a multi-day gap (>= 2 days)', () => {
    assert.deepEqual(computeNextStreak('2026-11-26', '2026-11-29', 8), {
      nextStreak: 1,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2026-12-30', '2027-01-01', 4), {
      nextStreak: 1,
      changed: true,
    });
  });
});

describe('Milestone 7A — Orpheus TTS Request Schema', () => {
  it('validates allowed text and defaults voice to diana', () => {
    const parsed = ttsRequestSchema.safeParse({
      text: '  Hello! Let us practice speaking clearly today.  ',
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(
        parsed.data.text,
        'Hello! Let us practice speaking clearly today.'
      );
      assert.equal(parsed.data.voice, 'diana');
    }
  });

  it('accepts every supported Orpheus voice', () => {
    for (const voice of ORPHEUS_TTS_VOICES) {
      const parsed = ttsRequestSchema.safeParse({
        text: 'Welcome to Mualim Speaking Studio.',
        voice,
      });
      assert.equal(parsed.success, true);
      if (parsed.success) {
        assert.equal(parsed.data.voice, voice);
      }
    }
  });

  it('rejects empty text, >500-char payloads, and invalid voices', () => {
    assert.equal(ttsRequestSchema.safeParse({ text: '' }).success, false);
    assert.equal(ttsRequestSchema.safeParse({ text: '    ' }).success, false);
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'a'.repeat(501) }).success,
      false
    );
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'a'.repeat(500) }).success,
      true
    );
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'Hello', voice: 'unknown-voice' })
        .success,
      false
    );
  });
});
