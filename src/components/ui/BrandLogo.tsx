'use client';

import { useState } from 'react';

const LOCKUP_ASPECT_RATIO = 1200 / 298;

export interface BrandLogoProps {
  variant?: 'lockup' | 'mark';
  size?: number;
  surface?: 'light' | 'on-dark';
  priority?: boolean;
  className?: string;
  alt?: string;
}

function SpeakUpVectorFallback({
  isLockup,
  resolvedWidth,
  resolvedHeight,
  alt,
  className,
}: {
  isLockup: boolean;
  resolvedWidth: number;
  resolvedHeight: number;
  alt: string;
  className?: string;
}) {
  if (!isLockup) {
    return (
      <svg
        width={resolvedWidth}
        height={resolvedHeight}
        viewBox="0 0 64 64"
        role="img"
        aria-label={alt}
        className={className}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="speakupMarkGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#04483C" />
            <stop offset="55%" stopColor="#149868" />
            <stop offset="100%" stopColor="#20A854" />
          </linearGradient>
        </defs>
        <rect x="4" y="6" width="56" height="52" rx="14" fill="url(#speakupMarkGrad)" />
        <path
          d="M17 37V27c0-1.6 1.3-3 3-3h6.5l12.5-8v32l-12.5-8H20c-1.7 0-3-1.4-3-3z"
          fill="#FFFFFF"
        />
        <circle cx="45" cy="27" r="2.2" fill="#FFFFFF" />
        <circle cx="49" cy="32" r="2.2" fill="#FFFFFF" />
        <circle cx="45" cy="37" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      width={resolvedWidth}
      height={resolvedHeight}
      viewBox="0 0 240 60"
      role="img"
      aria-label={alt}
      className={className}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="speakupLockupGrad" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#04483C" />
          <stop offset="55%" stopColor="#149868" />
          <stop offset="100%" stopColor="#20A854" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="48" height="48" rx="13" fill="url(#speakupLockupGrad)" />
      <path
        d="M15 34V26c0-1.4 1.1-2.5 2.5-2.5H23l10.5-6.8v26.6L23 36.5h-5.5C16.1 36.5 15 35.4 15 34z"
        fill="#FFFFFF"
      />
      <circle cx="38.5" cy="26" r="1.9" fill="#FFFFFF" />
      <circle cx="42" cy="30" r="1.9" fill="#FFFFFF" />
      <circle cx="38.5" cy="34" r="1.9" fill="#FFFFFF" />
      <text
        x="62"
        y="33"
        fontFamily="var(--font-plus-jakarta-sans), system-ui, sans-serif"
        fontSize="27"
        fontWeight="800"
        letterSpacing="-0.5"
      >
        <tspan fill="#04483C">Speak</tspan>
        <tspan fill="#20A854">Up</tspan>
      </text>
      <line x1="64" y1="46" x2="94" y2="46" stroke="#70BCA0" strokeWidth="1.5" />
      <text
        x="100"
        y="50"
        fontFamily="var(--font-plus-jakarta-sans), system-ui, sans-serif"
        fontSize="12"
        fontWeight="700"
        fill="#04483C"
      >
        by Mualim
      </text>
      <line x1="165" y1="46" x2="195" y2="46" stroke="#70BCA0" strokeWidth="1.5" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'lockup',
  size,
  surface = 'light',
  priority = false,
  className,
  alt = 'SpeakUp by Mualim',
}: BrandLogoProps) {
  const [imageError, setImageError] = useState(false);
  const isLockup = variant === 'lockup';
  const resolvedHeight = size ?? (isLockup ? 36 : 32);
  const resolvedWidth = isLockup
    ? Math.round(resolvedHeight * LOCKUP_ASPECT_RATIO)
    : resolvedHeight;
  const src = isLockup
    ? '/brand/speakup-by-mualim-lockup.png'
    : '/brand/speakup-mark.png';

  const graphic = imageError ? (
    <SpeakUpVectorFallback
      isLockup={isLockup}
      resolvedWidth={resolvedWidth}
      resolvedHeight={resolvedHeight}
      alt={alt}
      className={surface === 'light' ? className : undefined}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      loading="eager"
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      onError={() => setImageError(true)}
      className={surface === 'light' ? className : undefined}
      style={{
        display: 'block',
        objectFit: 'contain',
        flexShrink: 0,
      }}
    />
  );

  if (surface === 'on-dark') {
    const surfaceClass = isLockup
      ? 'brand-surface-pill'
      : 'brand-surface-mark';
    return (
      <span
        className={className ? `${surfaceClass} ${className}` : surfaceClass}
      >
        {graphic}
      </span>
    );
  }

  return graphic;
}
