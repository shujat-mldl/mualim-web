'use client';

export function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Stops any active browser SpeechSynthesis playback safely.
 */
export function stopSpeechPlayback(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synthesis cancellation errors.
  }
}

/**
 * Plays an English word or sentence via the browser Web Speech API
 * (speechSynthesis) with graceful fallback when unsupported in lab browsers.
 */
export function speakEnglishText(text: string, rate = 0.95): boolean {
  if (!isSpeechSynthesisAvailable()) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export interface DialogueSequenceController {
  stop: () => void;
}

export interface DialogueSequenceOptions {
  rate?: number;
  pauseMs?: number;
  onLineStart?: (index: number) => void;
  onComplete?: () => void;
  onError?: () => void;
}

/**
 * Plays a sequence of English dialogue lines one by one with a brief pause
 * between speakers and deterministic cancellation support.
 */
export function playDialogueSequence(
  lines: readonly string[],
  options: DialogueSequenceOptions = {}
): DialogueSequenceController | null {
  if (!isSpeechSynthesisAvailable() || lines.length === 0) {
    return null;
  }

  const rate = options.rate ?? 0.93;
  const pauseMs = options.pauseMs ?? 280;
  let cancelled = false;
  let nextTimer: number | null = null;

  const clearPendingTimer = () => {
    if (nextTimer !== null) {
      window.clearTimeout(nextTimer);
      nextTimer = null;
    }
  };

  const speakAt = (index: number) => {
    if (cancelled) return;
    const line = lines[index];
    if (line === undefined) {
      options.onComplete?.();
      return;
    }

    try {
      options.onLineStart?.(index);
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.lang = 'en-GB';
      utterance.rate = rate;
      utterance.pitch = index % 2 === 0 ? 1.0 : 1.06;

      utterance.onend = () => {
        if (cancelled) return;
        if (index + 1 >= lines.length) {
          options.onComplete?.();
          return;
        }
        nextTimer = window.setTimeout(() => {
          nextTimer = null;
          speakAt(index + 1);
        }, pauseMs);
      };

      utterance.onerror = (event) => {
        if (cancelled) return;
        const errCode = 'error' in event ? String(event.error) : '';
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        cancelled = true;
        clearPendingTimer();
        options.onError?.();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      cancelled = true;
      clearPendingTimer();
      options.onError?.();
    }
  };

  stopSpeechPlayback();
  speakAt(0);

  return {
    stop() {
      if (cancelled) return;
      cancelled = true;
      clearPendingTimer();
      stopSpeechPlayback();
    },
  };
}
