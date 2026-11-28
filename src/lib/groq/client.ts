import Groq from 'groq-sdk';

let groqSingleton: Groq | null = null;

export const GROQ_MODELS = {
  whisper: 'whisper-large-v3-turbo',
  llm: process.env.GROQ_LLM_MODEL?.trim() || 'openai/gpt-oss-120b',
} as const;

export const GROQ_TIMEOUTS_MS = {
  whisper: 12_000,
  llm: 15_000,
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

function isRetryableGroqError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const status =
    'status' in error && typeof error.status === 'number'
      ? error.status
      : undefined;
  if (status === 429 || (status !== undefined && status >= 500)) {
    return true;
  }
  const name =
    'name' in error && typeof error.name === 'string' ? error.name : '';
  return name === 'AbortError' || name === 'APIConnectionTimeoutError';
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
