interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 30 }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#0F766E" />
      <path
        d="M8 22V14C8 9.58 11.58 6 16 6C20.42 6 24 9.58 24 14V22"
        stroke="#CCFBF1"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12.5 22V15.5M16 22V12M19.5 22V15.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
