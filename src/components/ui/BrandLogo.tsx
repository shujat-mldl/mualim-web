const LOCKUP_ASPECT_RATIO = 1200 / 298;

export interface BrandLogoProps {
  variant?: 'lockup' | 'mark';
  size?: number;
  surface?: 'light' | 'on-dark';
  priority?: boolean;
  className?: string;
  alt?: string;
}

export function BrandLogo({
  variant = 'lockup',
  size,
  surface = 'light',
  priority = false,
  className,
  alt = 'SpeakUp by Mualim',
}: BrandLogoProps) {
  const isLockup = variant === 'lockup';
  const resolvedHeight = size ?? (isLockup ? 36 : 32);
  const resolvedWidth = isLockup
    ? Math.round(resolvedHeight * LOCKUP_ASPECT_RATIO)
    : resolvedHeight;
  const src = isLockup
    ? '/brand/speakup-by-mualim-lockup.png'
    : '/brand/speakup-mark.png';

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      loading="eager"
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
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
        {img}
      </span>
    );
  }

  return img;
}
