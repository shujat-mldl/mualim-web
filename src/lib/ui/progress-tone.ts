export type ProgressToneBand = 'red' | 'orange' | 'light-green' | 'dark-green';

export interface ProgressToneMeta {
  band: ProgressToneBand;
  clampedPct: number;
  fillClass: string;
  barWidthCss: string;
  ringStrokeHex: string;
  ringTrackHex: string;
  ringEffectivePct: number;
  textHex: string;
  pillBgHex: string;
  pillBorderHex: string;
}

/**
 * Maps any completion percentage (0..100) onto SpeakUp's 4-band progress
 * spectrum:
 * - 0% – 24%:  Red         (#DC2626, visible 8px starter cap at 0%)
 * - 25% – 49%: Orange      (#EA580C)
 * - 50% – 79%: Light Green (#22C55E)
 * - 80% – 100%: Dark Green (#15803D)
 */
export function getProgressTone(rawPct: number): ProgressToneMeta {
  const clampedPct = Number.isFinite(rawPct)
    ? Math.min(100, Math.max(0, Math.round(rawPct)))
    : 0;
  const barWidthCss = clampedPct <= 0 ? '8px' : `${Math.max(4, clampedPct)}%`;
  const ringEffectivePct = clampedPct <= 0 ? 4 : Math.max(4, clampedPct);

  if (clampedPct < 25) {
    return {
      band: 'red',
      clampedPct,
      fillClass: 'progress-fill tone-red',
      barWidthCss,
      ringStrokeHex: '#DC2626',
      ringTrackHex: '#FEE2E2',
      ringEffectivePct,
      textHex: '#B91C1C',
      pillBgHex: '#FEF2F2',
      pillBorderHex: '#FCA5A5',
    };
  }

  if (clampedPct < 50) {
    return {
      band: 'orange',
      clampedPct,
      fillClass: 'progress-fill tone-orange',
      barWidthCss,
      ringStrokeHex: '#EA580C',
      ringTrackHex: '#FFEDD5',
      ringEffectivePct,
      textHex: '#C2410C',
      pillBgHex: '#FFF7ED',
      pillBorderHex: '#FDBA74',
    };
  }

  if (clampedPct < 80) {
    return {
      band: 'light-green',
      clampedPct,
      fillClass: 'progress-fill tone-light-green',
      barWidthCss,
      ringStrokeHex: '#22C55E',
      ringTrackHex: '#DCFCE7',
      ringEffectivePct,
      textHex: '#15803D',
      pillBgHex: '#F0FDF4',
      pillBorderHex: '#86EFAC',
    };
  }

  return {
    band: 'dark-green',
    clampedPct,
    fillClass: 'progress-fill tone-dark-green',
    barWidthCss,
    ringStrokeHex: '#15803D',
    ringTrackHex: '#BBF7D0',
    ringEffectivePct,
    textHex: '#14532D',
    pillBgHex: '#DCFCE7',
    pillBorderHex: '#4ADE80',
  };
}
