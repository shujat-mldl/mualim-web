'use client';

import { createBrowserAudioContext } from '@/lib/audio/recorder';

/**
 * Plays a gentle 2-note ascending chime (C5 -> E5) using Web Audio API
 * OscillatorNode + GainNode with zero external MP3 dependencies, then closes
 * the AudioContext cleanly.
 */
export async function playHeadsetTestChime(): Promise<void> {
  const ctx = createBrowserAudioContext();

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const now = ctx.currentTime;

    const playTone = (
      frequencyHz: number,
      startOffsetSec: number,
      durationSec: number
    ) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequencyHz, now + startOffsetSec);

      gain.gain.setValueAtTime(0.0001, now + startOffsetSec);
      gain.gain.exponentialRampToValueAtTime(
        0.18,
        now + startOffsetSec + 0.025
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffsetSec + durationSec
      );

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(now + startOffsetSec);
      oscillator.stop(now + startOffsetSec + durationSec + 0.02);
    };

    // Pleasant C5 -> E5 chime
    playTone(523.25, 0, 0.22);
    playTone(659.25, 0.16, 0.3);

    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 520);
    });
  } finally {
    if (ctx.state !== 'closed') {
      await ctx.close().catch(() => undefined);
    }
  }
}
