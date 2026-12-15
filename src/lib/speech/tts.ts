'use client';

import {
  dispatchActiveMediaPing,
  LAB_SIGNOUT_EVENT,
} from '../events/student-events.ts';
import type { TtsVoice } from '../groq/schemas.ts';
import {
  DEFAULT_COACH_VOICE,
  normalizeTextForNaturalSpeech,
  resolveDialogueVoicesForTurns,
} from './normalize-tts.ts';

export type TtsPlaybackPhase = 'idle' | 'loading' | 'playing';

export interface TtsPlaybackSnapshot {
  phase: TtsPlaybackPhase;
  activeText: string | null;
}

const playbackListeners = new Set<() => void>();
let playbackSnapshot: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function setTtsPlaybackState(
  phase: TtsPlaybackPhase,
  activeText: string | null
): void {
  if (
    playbackSnapshot.phase === phase &&
    playbackSnapshot.activeText === activeText
  ) {
    return;
  }
  playbackSnapshot = { phase, activeText };
  if (phase === 'loading' || phase === 'playing') {
    dispatchActiveMediaPing();
  }
  for (const listener of playbackListeners) {
    try {
      listener();
    } catch {
      // Ignore subscriber errors so playback state updates remain resilient.
    }
  }
}

export function getTtsPlaybackSnapshot(): TtsPlaybackSnapshot {
  return playbackSnapshot;
}

export function subscribeTtsPlayback(listener: () => void): () => void {
  playbackListeners.add(listener);
  return () => {
    playbackListeners.delete(listener);
  };
}

const TTS_CACHE_MAX_ENTRIES = 40;
const TTS_FETCH_TIMEOUT_MS = 8000;
const MAX_TTS_INPUT_CHARS = 600;
const DEFAULT_TTS_VOICE: TtsVoice = DEFAULT_COACH_VOICE;
const ALTERNATE_DIALOGUE_VOICE: TtsVoice = 'diana';

/**
 * In-memory client LRU cache mapping `${voice}::${text}` -> `blob:` URL.
 * Never persisted to localStorage/sessionStorage and strictly revoked on
 * cache eviction or shared-lab sign-out ('mualim:signout').
 */
const ttsBlobCache = new Map<string, string>();

let activeAudio: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let activePlaybackToken = 0;
let signOutListenerAttached = false;

function revokeObjectUrlSafe(url: string): void {
  if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') {
    return;
  }
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore already-revoked object URLs.
  }
}

function getCachedTtsUrl(cacheKey: string): string | null {
  const existing = ttsBlobCache.get(cacheKey);
  if (!existing) {
    return null;
  }
  // Refresh LRU recency by moving key to the newest position
  ttsBlobCache.delete(cacheKey);
  ttsBlobCache.set(cacheKey, existing);
  return existing;
}

function setCachedTtsUrl(cacheKey: string, blobUrl: string): void {
  const previous = ttsBlobCache.get(cacheKey);
  if (previous) {
    ttsBlobCache.delete(cacheKey);
    if (previous !== blobUrl) {
      revokeObjectUrlSafe(previous);
    }
  }

  ttsBlobCache.set(cacheKey, blobUrl);

  while (ttsBlobCache.size > TTS_CACHE_MAX_ENTRIES) {
    const oldestKey = ttsBlobCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = ttsBlobCache.get(oldestKey);
    ttsBlobCache.delete(oldestKey);
    if (oldestUrl) {
      revokeObjectUrlSafe(oldestUrl);
    }
  }
}

/**
 * Revokes all cached in-memory Orpheus TTS `blob:` URLs immediately.
 * Called automatically on 'mualim:signout' and from SharedLabGuard so zero
 * audio blobs linger across shared computer lab sessions.
 */
export function clearTtsAudioCache(): void {
  for (const blobUrl of ttsBlobCache.values()) {
    revokeObjectUrlSafe(blobUrl);
  }
  ttsBlobCache.clear();
}

function ensureSignOutListener(): void {
  if (signOutListenerAttached || typeof window === 'undefined') {
    return;
  }
  signOutListenerAttached = true;
  window.addEventListener(LAB_SIGNOUT_EVENT, () => {
    stopSpeechPlayback();
    clearTtsAudioCache();
  });
}

ensureSignOutListener();

export function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function isHtmlAudioPlaybackAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof Audio !== 'undefined' &&
    typeof fetch === 'function' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  );
}

function clampPlaybackRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1.0;
  return Math.min(2.0, Math.max(0.5, rate));
}

/**
 * Stops any active HTML5 Audio (Orpheus TTS), aborts any in-flight TTS fetch,
 * and cancels browser SpeechSynthesis playback safely.
 */
export function stopSpeechPlayback(): void {
  activePlaybackToken += 1;

  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // Ignore abort errors.
    }
    activeFetchController = null;
  }

  if (activeAudio) {
    const audio = activeAudio;
    activeAudio = null;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore audio pause/reset errors.
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancellation errors.
    }
  }

  setTtsPlaybackState('idle', null);
}

function speakWithBrowserSynthesis(
  spokenText: string,
  rate: number,
  options?: {
    activeText?: string;
    pitch?: number;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisAvailable()) {
    return false;
  }

  const token = activePlaybackToken;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'en-GB';
    utterance.rate = clampPlaybackRate(rate);
    if (options?.pitch !== undefined) {
      utterance.pitch = options.pitch;
    }
    utterance.onend = () => {
      if (token === activePlaybackToken) {
        setTtsPlaybackState('idle', null);
        options?.onEnd?.();
      }
    };
    utterance.onerror = (event) => {
      if (token === activePlaybackToken) {
        setTtsPlaybackState('idle', null);
      }
      const errCode = 'error' in event ? String(event.error) : '';
      if (errCode === 'canceled' || errCode === 'interrupted') {
        return;
      }
      if (token === activePlaybackToken) {
        options?.onError?.();
      }
    };
    setTtsPlaybackState('playing', options?.activeText ?? spokenText);
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    if (token === activePlaybackToken) {
      setTtsPlaybackState('idle', null);
    }
    return false;
  }
}

async function fetchOrpheusAudioUrl(
  spokenText: string,
  voice: TtsVoice,
  token: number
): Promise<string | null> {
  if (!isHtmlAudioPlaybackAvailable()) {
    return null;
  }

  const trimmed = spokenText.trim();
  if (!trimmed || trimmed.length > MAX_TTS_INPUT_CHARS) {
    return null;
  }

  const cacheKey = `${voice}::${trimmed}`;
  const cached = getCachedTtsUrl(cacheKey);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  activeFetchController = controller;
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    TTS_FETCH_TIMEOUT_MS
  );

  try {
    const response = await fetch('/api/speech/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed, voice }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const blob = await response.blob();
    if (blob.size === 0 || token !== activePlaybackToken) {
      return null;
    }

    const blobUrl = URL.createObjectURL(blob);
    setCachedTtsUrl(cacheKey, blobUrl);
    return blobUrl;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    if (activeFetchController === controller) {
      activeFetchController = null;
    }
  }
}

function playBlobUrlWithHtmlAudio(
  blobUrl: string,
  rate: number,
  token: number,
  callbacks?: {
    onEnded?: () => void;
    onPlaybackError?: () => void;
  },
  activeText?: string
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined' || token !== activePlaybackToken) {
      resolve(false);
      return;
    }

    const audio = new Audio(blobUrl);
    const clampedRate = clampPlaybackRate(rate);
    audio.playbackRate = clampedRate;
    activeAudio = audio;

    let settled = false;
    const settle = (started: boolean) => {
      if (settled) return;
      settled = true;
      resolve(started);
    };

    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (token === activePlaybackToken) {
        setTtsPlaybackState('idle', null);
        callbacks?.onEnded?.();
      }
    };

    audio.onerror = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (token === activePlaybackToken) {
        setTtsPlaybackState('idle', null);
      }
      if (!settled) {
        settle(false);
      } else if (token === activePlaybackToken) {
        callbacks?.onPlaybackError?.();
      }
    };

    audio
      .play()
      .then(() => {
        if (token !== activePlaybackToken) {
          audio.onended = null;
          audio.onerror = null;
          try {
            audio.pause();
          } catch {
            // Ignore pause errors.
          }
          if (activeAudio === audio) {
            activeAudio = null;
          }
          settle(false);
          return;
        }
        audio.playbackRate = clampedRate;
        setTtsPlaybackState(
          'playing',
          activeText ?? playbackSnapshot.activeText
        );
        settle(true);
      })
      .catch(() => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        if (token === activePlaybackToken) {
          setTtsPlaybackState('idle', null);
        }
        settle(false);
      });
  });
}

/**
 * Plays an English word, sentence, or coach prompt via Groq Orpheus TTS
 * (/api/speech/tts) with an in-memory LRU audio cache and instant fallback
 * to browser Web Speech API (speechSynthesis) when offline or unavailable.
 */
export function speakEnglishText(
  text: string,
  rate = 1.0,
  voice: TtsVoice = DEFAULT_TTS_VOICE
): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return false;
  }

  const spokenText = normalizeTextForNaturalSpeech(trimmed);
  if (!spokenText) {
    return false;
  }

  const canUseHtmlAudio = isHtmlAudioPlaybackAvailable();
  const canUseSynthesis = isSpeechSynthesisAvailable();
  if (!canUseHtmlAudio && !canUseSynthesis) {
    return false;
  }

  ensureSignOutListener();
  stopSpeechPlayback();
  const token = activePlaybackToken;

  if (!canUseHtmlAudio || spokenText.length > MAX_TTS_INPUT_CHARS) {
    return speakWithBrowserSynthesis(spokenText, rate, { activeText: trimmed });
  }

  void (async () => {
    setTtsPlaybackState('loading', trimmed);
    const blobUrl = await fetchOrpheusAudioUrl(spokenText, voice, token);
    if (token !== activePlaybackToken) {
      return;
    }

    if (blobUrl) {
      const started = await playBlobUrlWithHtmlAudio(
        blobUrl,
        rate,
        token,
        undefined,
        trimmed
      );
      if (started || token !== activePlaybackToken) {
        return;
      }
    }

    if (token === activePlaybackToken) {
      const fallbackStarted = speakWithBrowserSynthesis(spokenText, rate, {
        activeText: trimmed,
      });
      if (!fallbackStarted && token === activePlaybackToken) {
        setTtsPlaybackState('idle', null);
      }
    }
  })();

  return true;
}

export interface DialogueSequenceController {
  stop: () => void;
}

export interface DialogueSequenceOptions {
  rate?: number;
  pauseMs?: number;
  speakers?: readonly string[];
  voices?: readonly TtsVoice[];
  onLineStart?: (index: number) => void;
  onComplete?: () => void;
  onError?: () => void;
}

/**
 * Plays a sequence of English dialogue lines one by one using Groq Orpheus TTS
 * (character-matched natural voices across speakers with LRU caching) and
 * seamless per-line browser SpeechSynthesis fallback, with deterministic cancellation.
 */
export function playDialogueSequence(
  lines: readonly string[],
  options: DialogueSequenceOptions = {}
): DialogueSequenceController | null {
  if (typeof window === 'undefined' || lines.length === 0) {
    return null;
  }

  const canUseHtmlAudio = isHtmlAudioPlaybackAvailable();
  const canUseSynthesis = isSpeechSynthesisAvailable();
  if (!canUseHtmlAudio && !canUseSynthesis) {
    return null;
  }

  ensureSignOutListener();
  stopSpeechPlayback();

  const seqToken = activePlaybackToken;
  const rate = options.rate ?? 0.93;
  const pauseMs = options.pauseMs ?? 280;
  const resolvedVoices =
    options.voices && options.voices.length === lines.length
      ? options.voices
      : options.speakers && options.speakers.length === lines.length
        ? resolveDialogueVoicesForTurns(options.speakers)
        : null;
  let cancelled = false;
  let nextTimer: number | null = null;

  const isActive = () => !cancelled && seqToken === activePlaybackToken;

  const clearPendingTimer = () => {
    if (nextTimer !== null) {
      window.clearTimeout(nextTimer);
      nextTimer = null;
    }
  };

  const failSequence = () => {
    if (!isActive()) return;
    cancelled = true;
    clearPendingTimer();
    setTtsPlaybackState('idle', null);
    options.onError?.();
  };

  const speakAt = async (index: number) => {
    if (!isActive()) return;

    const line = lines[index];
    if (line === undefined) {
      setTtsPlaybackState('idle', null);
      options.onComplete?.();
      return;
    }

    const advanceToNext = () => {
      if (!isActive()) return;
      if (index + 1 >= lines.length) {
        setTtsPlaybackState('idle', null);
        options.onComplete?.();
        return;
      }
      nextTimer = window.setTimeout(() => {
        nextTimer = null;
        void speakAt(index + 1);
      }, pauseMs);
    };

    options.onLineStart?.(index);

    const trimmed = line.trim();
    if (!trimmed) {
      advanceToNext();
      return;
    }

    const spokenLine = normalizeTextForNaturalSpeech(trimmed);
    if (!spokenLine) {
      advanceToNext();
      return;
    }

    const voice: TtsVoice =
      resolvedVoices?.[index] ??
      (index % 2 === 0 ? DEFAULT_TTS_VOICE : ALTERNATE_DIALOGUE_VOICE);

    if (canUseHtmlAudio && spokenLine.length <= MAX_TTS_INPUT_CHARS) {
      setTtsPlaybackState('loading', trimmed);
      const blobUrl = await fetchOrpheusAudioUrl(spokenLine, voice, seqToken);
      if (!isActive()) return;

      if (blobUrl) {
        const started = await playBlobUrlWithHtmlAudio(
          blobUrl,
          rate,
          seqToken,
          {
            onEnded: advanceToNext,
            onPlaybackError: failSequence,
          },
          trimmed
        );
        if (started || !isActive()) {
          return;
        }
      }
    }

    if (!isActive()) return;

    const fallbackStarted = speakWithBrowserSynthesis(spokenLine, rate, {
      activeText: trimmed,
      pitch:
        voice === 'diana' || voice === 'hannah' || voice === 'autumn'
          ? 1.06
          : 0.98,
      onEnd: advanceToNext,
      onError: failSequence,
    });

    if (!fallbackStarted) {
      failSequence();
    }
  };

  void speakAt(0);

  return {
    stop() {
      if (cancelled) return;
      cancelled = true;
      clearPendingTimer();
      stopSpeechPlayback();
    },
  };
}
