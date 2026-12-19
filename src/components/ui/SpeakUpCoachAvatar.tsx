'use client';

export type SpeakUpCoachVariant =
  | 'natural'
  | 'calm'
  | 'fast'
  | 'gym'
  | 'celebrating';

export interface SpeakUpCoachAvatarProps {
  variant?: SpeakUpCoachVariant;
  isSpeaking?: boolean;
  isRecording?: boolean;
  size?: number;
  className?: string;
}

const VARIANT_ASSET_SRC: Record<SpeakUpCoachVariant, string> = {
  natural: '/illustrations/coach-mascot.webp',
  calm: '/illustrations/coach-mascot.webp',
  fast: '/illustrations/coach-mascot.webp',
  gym: '/illustrations/coach-gym.webp',
  celebrating: '/illustrations/coach-celebrating.webp',
};

export function SpeakUpCoachAvatar({
  variant = 'natural',
  isSpeaking = false,
  isRecording = false,
  size = 72,
  className = '',
}: SpeakUpCoachAvatarProps) {
  const assetSrc = VARIANT_ASSET_SRC[variant];
  const borderWidth = size >= 84 ? 3.5 : size >= 56 ? 3 : 2.5;

  const rimColor = isRecording
    ? '#1D4ED8'
    : variant === 'celebrating' || variant === 'fast'
      ? '#F59E0B'
      : variant === 'calm'
        ? '#2DD4BF'
        : '#34D399';

  const outerShadow = isRecording
    ? '0 0 0 4px rgba(29, 78, 216, 0.28), 0 8px 20px rgba(29, 78, 216, 0.32)'
    : variant === 'celebrating' || variant === 'fast'
      ? '0 0 0 3px rgba(245, 158, 11, 0.28), 0 8px 18px rgba(4, 72, 60, 0.26)'
      : '0 0 0 3px rgba(52, 211, 153, 0.22), 0 8px 18px rgba(4, 72, 60, 0.24)';

  return (
    <span
      aria-hidden="true"
      className={`speakup-coach-avatar speakup-coach-medallion ${isSpeaking ? 'is-speaking' : ''} ${isRecording ? 'is-recording' : ''} variant-${variant} ${className}`.trim()}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '24%',
        border: `${borderWidth}px solid ${rimColor}`,
        boxShadow: outerShadow,
        background:
          'radial-gradient(circle at 30% 20%, #FEF3C7 0%, #D1FAE5 55%, #04483C 100%)',
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {/* Animated emerald acoustic pulse rings when Orpheus TTS is speaking */}
      {isSpeaking && !isRecording ? (
        <>
          <span className="coach-medallion-wave coach-medallion-wave-1" />
          <span className="coach-medallion-wave coach-medallion-wave-2" />
        </>
      ) : null}

      {/* Active recording Cobalt ring — STRICTLY rendered when isRecording === true */}
      {isRecording ? <span className="coach-medallion-recording-ring" /> : null}

      {/* 3D Illustrated SpeakUp Coach Mascot */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assetSrc}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        decoding="async"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 'calc(24% - 2px)',
          display: 'block',
        }}
      />

      {/* Energetic speed spark badge on fast coaching pace */}
      {variant === 'fast' && !isRecording && size >= 56 ? (
        <span
          className="mono"
          style={{
            position: 'absolute',
            bottom: '-6px',
            right: '-6px',
            padding: '2px 6px',
            borderRadius: '999px',
            background: '#F59E0B',
            color: '#09111E',
            fontSize: '12px',
            fontWeight: 800,
            border: '2px solid #FFFFFF',
            boxShadow: '0 2px 6px rgba(9, 17, 30, 0.25)',
            lineHeight: 1.1,
          }}
        >
          1.15x
        </span>
      ) : null}
    </span>
  );
}
