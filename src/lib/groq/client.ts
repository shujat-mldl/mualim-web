import Groq from 'groq-sdk';

let groqSingleton: Groq | null = null;

export const GROQ_MODELS = {
  whisper: 'whisper-large-v3-turbo',
  llm: process.env.GROQ_LLM_MODEL?.trim() || 'openai/gpt-oss-120b',
  llmFallback:
    process.env.GROQ_LLM_FALLBACK_MODEL?.trim() || 'openai/gpt-oss-20b',
  tts: process.env.GROQ_TTS_MODEL?.trim() || 'canopylabs/orpheus-v1-english',
} as const;

export const GROQ_TIMEOUTS_MS = {
  whisper: 12_000,
  llm: 15_000,
  tts: 10_000,
} as const;

/**
 * Strictly server-only Groq SDK instance.
 * Never import this module from any Client Component.
 */
export function getGroqClient(): Groq {
  if (typeof window !== 'undefined') {
    throw new Error('Groq SDK must never be initialized in a browser context.');
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY environment variable is not configured.');
  }

  if (!groqSingleton) {
    groqSingleton = new Groq({ apiKey });
  }

  return groqSingleton;
}

function getGroqErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  return 'status' in error && typeof error.status === 'number'
    ? error.status
    : undefined;
}

function isGroqTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name =
    'name' in error && typeof error.name === 'string' ? error.name : '';
  return name === 'AbortError' || name === 'APIConnectionTimeoutError';
}

function isRetryableGroqError(error: unknown): boolean {
  const status = getGroqErrorStatus(error);
  if (status === 429 || (status !== undefined && status >= 500)) {
    return true;
  }
  return isGroqTimeoutError(error);
}

function isFailoverEligibleGroqLlmError(error: unknown): boolean {
  const status = getGroqErrorStatus(error);
  if (status === 429 || status === 503) {
    return true;
  }
  return isGroqTimeoutError(error);
}

/**
 * Wraps a Groq API request in an AbortController timeout with 1 automatic
 * retry for transient 429/5xx or timeout failures on variable school-lab Wi-Fi.
 */
export async function withGroqResilience<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const result = await operation(controller.signal);
      clearTimeout(timer);
      return result;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (attempt === 0 && isRetryableGroqError(error)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }

      throw error;
    }
  }

  throw lastError;
}

/**
 * Executes a Groq LLM operation on the primary model (`openai/gpt-oss-120b`)
 * with automatic failover to the faster fallback model (`openai/gpt-oss-20b`)
 * when quota/rate limits (429), service unavailability (503), or timeouts occur.
 * Client validation/auth errors (400/401/422) fail fast without failover.
 */
export async function withGroqLlmFailover<T>(
  route: string,
  operation: (model: string, signal: AbortSignal) => Promise<T>,
  timeoutMs: number = GROQ_TIMEOUTS_MS.llm
): Promise<{ result: T; modelUsed: string; usedFallback: boolean }> {
  const primaryModel = GROQ_MODELS.llm;
  const fallbackModel = GROQ_MODELS.llmFallback;

  try {
    const result = await withGroqResilience(
      (signal) => operation(primaryModel, signal),
      timeoutMs
    );
    return { result, modelUsed: primaryModel, usedFallback: false };
  } catch (error) {
    if (
      !isFailoverEligibleGroqLlmError(error) ||
      fallbackModel === primaryModel
    ) {
      throw error;
    }

    const status = getGroqErrorStatus(error) ?? 'timeout';
    console.warn('[groq-llm-failover]', {
      route,
      primaryModel,
      fallbackModel,
      status,
    });

    const fallbackResult = await withGroqResilience(
      (signal) => operation(fallbackModel, signal),
      timeoutMs
    );
    return {
      result: fallbackResult,
      modelUsed: fallbackModel,
      usedFallback: true,
    };
  }
}

/**
 * Logs a sanitized Groq failure summary server-side without ever exposing
 * API keys, raw audio payloads, or stack traces.
 */
export function logSanitizedGroqError(route: string, error: unknown): void {
  const status =
    error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number'
      ? error.status
      : undefined;

  const name =
    error &&
    typeof error === 'object' &&
    'name' in error &&
    typeof error.name === 'string'
      ? error.name
      : 'UnknownError';

  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unexpected Groq client error';

  // Redact any token-like strings before logging
  const message = rawMessage
    .replace(/\b(gsk_[A-Za-z0-9_-]+|Bearer\s+[A-Za-z0-9._-]+)\b/gi, '[REDACTED]')
    .slice(0, 240);

  console.error('[groq-api-error]', {
    route,
    ...(status !== undefined ? { status } : {}),
    name,
    message,
  });
}
