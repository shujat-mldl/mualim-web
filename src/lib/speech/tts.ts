'use client';

/**
 * Plays an English word or sentence via the browser Web Speech API
 * (speechSynthesis) with graceful fallback when unsupported in lab browsers.
 */
export function speakEnglishText(text: string, rate = 0.95): boolean {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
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
