'use client';

import { useId } from 'react';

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

export function SpeakUpCoachAvatar({
  variant = 'natural',
  isSpeaking = false,
  isRecording = false,
  size = 72,
  className = '',
}: SpeakUpCoachAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const haloId = `coach-halo-${uid}`;
  const shellId = `coach-shell-${uid}`;
  const faceId = `coach-face-${uid}`;
  const bandId = `coach-band-${uid}`;

  const earCupAccent = isRecording
    ? '#1D4ED8'
    : variant === 'fast'
      ? '#F59E0B'
      : variant === 'celebrating'
        ? '#F59E0B'
        : '#149868';

  const micTipColor = isRecording
    ? '#1D4ED8'
    : isSpeaking
      ? '#2DD4BF'
      : variant === 'fast'
        ? '#F59E0B'
        : '#149868';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`speakup-coach-avatar ${isSpeaking ? 'is-speaking' : ''} ${isRecording ? 'is-recording' : ''} ${className}`.trim()}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <radialGradient id={haloId} cx="50%" cy="46%" r="54%">
          <stop
            offset="0%"
            stopColor={
              variant === 'fast' || variant === 'celebrating'
                ? '#FEF3C7'
                : '#CCFBF1'
            }
            stopOpacity="0.95"
          />
          <stop
            offset="68%"
            stopColor={variant === 'gym' ? '#D1FAE5' : '#A7F3D0'}
            stopOpacity="0.5"
          />
          <stop offset="100%" stopColor="#04483C" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={shellId} x1="20%" y1="12%" x2="84%" y2="92%">
          <stop offset="0%" stopColor="#149868" />
          <stop offset="52%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#04483C" />
        </linearGradient>

        <linearGradient id={faceId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>

        <linearGradient id={bandId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#04483C" />
          <stop offset="50%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#04483C" />
        </linearGradient>
      </defs>

      {/* Soft ambient aura */}
      <circle cx="60" cy="60" r="54" fill={`url(#${haloId})`} />

      {/* Active recording listening ring — STRICTLY rendered when isRecording === true */}
      {isRecording ? (
        <g className="coach-recording-ring">
          <circle
            cx="60"
            cy="60"
            r="53"
            stroke="#1D4ED8"
            strokeWidth="3.5"
            strokeDasharray="10 6"
            opacity="0.92"
          />
          <circle
            cx="60"
            cy="60"
            r="47"
            stroke="#1D4ED8"
            strokeWidth="1.8"
            opacity="0.45"
          />
        </g>
      ) : null}

      {/* Variant accent: Celebrating golden laurel & sparkles */}
      {variant === 'celebrating' ? (
        <g opacity="0.95">
          <path
            d="M17 77 C14 66, 17 54, 24 46"
            stroke="#B45309"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="15"
            cy="66"
            rx="4.2"
            ry="2.2"
            transform="rotate(-24 15 66)"
            fill="#F59E0B"
          />
          <ellipse
            cx="18"
            cy="55"
            rx="4"
            ry="2.1"
            transform="rotate(-40 18 55)"
            fill="#F59E0B"
          />
          <path
            d="M103 77 C106 66, 103 54, 96 46"
            stroke="#B45309"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="105"
            cy="66"
            rx="4.2"
            ry="2.2"
            transform="rotate(24 105 66)"
            fill="#F59E0B"
          />
          <ellipse
            cx="102"
            cy="55"
            rx="4"
            ry="2.1"
            transform="rotate(40 102 55)"
            fill="#F59E0B"
          />
          <path
            d="M60 8 L62.2 13.8 L68 16 L62.2 18.2 L60 24 L57.8 18.2 L52 16 L57.8 13.8 Z"
            fill="#F59E0B"
          />
        </g>
      ) : null}

      {/* Variant accent: Fast energetic motion sparks */}
      {variant === 'fast' ? (
        <g strokeLinecap="round">
          <path
            d="M95 22 L106 16"
            stroke="#F59E0B"
            strokeWidth="3"
          />
          <path
            d="M99 32 L110 29"
            stroke="#149868"
            strokeWidth="2.6"
          />
          <path
            d="M87 15 L93 8"
            stroke="#B45309"
            strokeWidth="2.4"
          />
        </g>
      ) : null}

      {/* Variant accent: Calm gentle acoustic arc */}
      {variant === 'calm' && !isSpeaking ? (
        <g opacity="0.8">
          <path
            d="M99 48 C105 55, 105 67, 99 74"
            stroke="#0F766E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M106 43 C114 53, 114 69, 106 79"
            stroke="#70BCA0"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ) : null}

      {/* Orpheus TTS active speaking sound waves */}
      {isSpeaking ? (
        <g className="coach-sound-waves" strokeLinecap="round">
          <path
            className="coach-sound-wave-1"
            d="M98 46 C105 54, 105 68, 98 76"
            stroke="#149868"
            strokeWidth="3"
          />
          <path
            className="coach-sound-wave-2"
            d="M105 39 C115 51, 115 71, 105 83"
            stroke="#2DD4BF"
            strokeWidth="2.4"
          />
          <path
            className="coach-sound-wave-1"
            d="M22 46 C15 54, 15 68, 22 76"
            stroke="#149868"
            strokeWidth="3"
          />
        </g>
      ) : null}

      {/* Headset outer arch */}
      <path
        d="M26 57 C26 30, 94 30, 94 57"
        stroke="#0B132B"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M28 56 C28 33, 92 33, 92 56"
        stroke="#04483C"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Left & right headset earcups */}
      <rect
        x="17"
        y="50"
        width="12"
        height="26"
        rx="6"
        fill="#0B132B"
        stroke={earCupAccent}
        strokeWidth="2.2"
      />
      <rect
        x="91"
        y="50"
        width="12"
        height="26"
        rx="6"
        fill="#0B132B"
        stroke={earCupAccent}
        strokeWidth="2.2"
      />
      <rect
        x="21.5"
        y="57"
        width="3"
        height="12"
        rx="1.5"
        fill={earCupAccent}
      />
      <rect
        x="95.5"
        y="57"
        width="3"
        height="12"
        rx="1.5"
        fill={earCupAccent}
      />

      {/* Main geometric head capsule */}
      <rect
        x="26"
        y="30"
        width="68"
        height="64"
        rx="28"
        fill={`url(#${shellId})`}
        stroke="#04483C"
        strokeWidth="2.2"
      />

      {/* Top sheen highlight */}
      <path
        d="M42 36 C51 33, 69 33, 78 36"
        stroke="#A7F3D0"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Gym athletic sweatband across forehead */}
      {variant === 'gym' ? (
        <g>
          <path
            d="M28 48 C40 43, 80 43, 92 48 L92 55 C80 50, 40 50, 28 55 Z"
            fill={`url(#${bandId})`}
          />
          <path
            d="M29 50.5 C42 46, 78 46, 91 50.5"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M55 48 L60 45 L65 48"
            stroke="#FEF3C7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : null}

      {/* Expressive face shield */}
      <rect
        x="34"
        y={variant === 'gym' ? 52 : 44}
        width="52"
        height={variant === 'gym' ? 35 : 42}
        rx="18"
        fill={`url(#${faceId})`}
        stroke="#04483C"
        strokeWidth="1.6"
      />

      {/* Soft warm cheeks */}
      <ellipse cx="42" cy="72" rx="4.2" ry="2.4" fill="#FDE68A" opacity="0.85" />
      <ellipse cx="78" cy="72" rx="4.2" ry="2.4" fill="#FDE68A" opacity="0.85" />

      {/* Eyes per variant */}
      {variant === 'calm' ? (
        <g stroke="#04483C" strokeWidth="3.2" strokeLinecap="round">
          <path d="M43 63 C45.5 58.5, 51.5 58.5, 54 63" />
          <path d="M66 63 C68.5 58.5, 74.5 58.5, 77 63" />
        </g>
      ) : variant === 'celebrating' ? (
        <g fill="#B45309">
          <path d="M48.5 55 L50.4 60.2 L55.6 62 L50.4 63.8 L48.5 69 L46.6 63.8 L41.4 62 L46.6 60.2 Z" />
          <path d="M71.5 55 L73.4 60.2 L78.6 62 L73.4 63.8 L71.5 69 L69.6 63.8 L64.4 62 L69.6 60.2 Z" />
        </g>
      ) : variant === 'fast' ? (
        <g>
          {/* Energetic raised brows */}
          <path
            d="M42 54 L53 52"
            stroke="#04483C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M67 52 L78 54"
            stroke="#04483C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="48.5" cy="62" r="4.6" fill="#0B132B" />
          <circle cx="71.5" cy="62" r="4.6" fill="#0B132B" />
          <circle cx="50" cy="60.3" r="1.7" fill="#FFFFFF" />
          <circle cx="73" cy="60.3" r="1.7" fill="#FFFFFF" />
        </g>
      ) : variant === 'gym' ? (
        <g>
          {/* Determined coaching brows */}
          <path
            d="M42 57.5 L53 59"
            stroke="#04483C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M67 59 L78 57.5"
            stroke="#04483C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="48.5" cy="65" r="4.1" fill="#0B132B" />
          <circle cx="71.5" cy="65" r="4.1" fill="#0B132B" />
          <circle cx="49.8" cy="63.5" r="1.4" fill="#FFFFFF" />
          <circle cx="72.8" cy="63.5" r="1.4" fill="#FFFFFF" />
        </g>
      ) : (
        <g>
          {/* Natural welcoming eyes */}
          <circle cx="48.5" cy="61.5" r="4.6" fill="#0B132B" />
          <circle cx="71.5" cy="61.5" r="4.6" fill="#0B132B" />
          <circle cx="50.1" cy="59.8" r="1.7" fill="#FFFFFF" />
          <circle cx="73.1" cy="59.8" r="1.7" fill="#FFFFFF" />
          <circle cx="46.9" cy="63.2" r="0.9" fill="#A7F3D0" />
          <circle cx="69.9" cy="63.2" r="0.9" fill="#A7F3D0" />
        </g>
      )}

      {/* Expressive mouth per variant & speaking state */}
      {isSpeaking ? (
        <ellipse
          cx="60"
          cy="76"
          rx="7.5"
          ry="5.2"
          fill="#04483C"
          stroke="#0F766E"
          strokeWidth="1.2"
        />
      ) : variant === 'calm' ? (
        <path
          d="M52 74 C56 78.5, 64 78.5, 68 74"
          stroke="#04483C"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : variant === 'fast' || variant === 'celebrating' ? (
        <path
          d="M49 72.5 C53 81.5, 67 81.5, 71 72.5 Z"
          fill="#04483C"
          stroke="#04483C"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ) : variant === 'gym' ? (
        <path
          d="M51 75 C56 80, 65 80, 70 74.5"
          stroke="#04483C"
          strokeWidth="2.9"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M51 73 C55 80, 65 80, 69 73"
          stroke="#04483C"
          strokeWidth="2.9"
          strokeLinecap="round"
        />
      )}

      {/* Headset boom microphone curving to lower-left cheek */}
      <path
        d="M23 73 C25 89, 41 91, 51 86"
        stroke="#0B132B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect
        x="48.5"
        y="82.5"
        width="10"
        height="6.2"
        rx="3.1"
        fill={micTipColor}
        stroke="#0B132B"
        strokeWidth="1.4"
      />

      {/* Base collar plinth */}
      <path
        d="M45 94 C50 100, 70 100, 75 94"
        stroke="#04483C"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
