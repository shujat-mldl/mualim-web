export const TRANSCRIBE_UPLOAD_TIMEOUT_MS = 25_000;

export interface ResolvedApiClientError {
  message: string;
  isSessionExpired: boolean;
  isRateLimited: boolean;
  retryAfterSec: number | null;
}

function parseRetryAfterSeconds(header?: string | null): number | null {
  if (!header) return null;
  const trimmed = header.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function formatCooldown(retryAfterSec: number | null): string {
  if (retryAfterSec === null) return 'a moment';
  if (retryAfterSec >= 60) {
    const minutes = Math.ceil(retryAfterSec / 60);
    return `about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }
  return `${retryAfterSec} ${retryAfterSec === 1 ? 'second' : 'seconds'}`;
}

export function resolveApiClientError(input: {
  status: number;
  retryAfterHeader?: string | null;
  payloadError?: string | null;
  fallbackMessage: string;
}): ResolvedApiClientError {
  const { status, retryAfterHeader, payloadError, fallbackMessage } = input;

  if (status === 401) {
    return {
      message:
        'Your school-lab session expired — your current recording or draft is still safe on this screen. Open Sign In (/login) in a new tab to refresh your session, then click Retry here.',
      isSessionExpired: true,
      isRateLimited: false,
      retryAfterSec: null,
    };
  }

  if (status === 429) {
    const retryAfterSec = parseRetryAfterSeconds(retryAfterHeader);
    const trimmedPayload = payloadError?.trim();
    const cooldown = formatCooldown(retryAfterSec);
    return {
      message:
        trimmedPayload ||
        `Rate limit reached — your work is safe on screen. Please wait ${cooldown} and click Retry.`,
      isSessionExpired: false,
      isRateLimited: true,
      retryAfterSec,
    };
  }

  return {
    message: payloadError?.trim() || fallbackMessage,
    isSessionExpired: false,
    isRateLimited: false,
    retryAfterSec: null,
  };
}

export function isAbortTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function resolveNetworkCatchError(
  error: unknown,
  fallbackMessage: string,
): string {
  if (isAbortTimeoutError(error)) {
    return 'Connection timed out after 25 seconds on slow Wi-Fi — your recording is preserved. Click Retry Upload.';
  }
  return fallbackMessage;
}
