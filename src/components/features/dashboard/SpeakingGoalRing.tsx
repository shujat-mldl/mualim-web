interface SpeakingGoalRingProps {
  speakingTodayMin: number;
  speakingTargetMin: number;
  activeSpeakingRatioPct: number;
}

export function SpeakingGoalRing({
  speakingTodayMin,
  speakingTargetMin,
  activeSpeakingRatioPct,
}: SpeakingGoalRingProps) {
  const goalPct =
    speakingTargetMin > 0
      ? Math.round((speakingTodayMin / speakingTargetMin) * 100)
      : 0;
  const clampedPct = Math.min(100, Math.max(0, goalPct));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedPct / 100) * circumference;
  const ratioGoalMet = activeSpeakingRatioPct >= 50;

  return (
    <section
      className="mualim-card col-4"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <h3 className="kpi-eyebrow" style={{ margin: 0 }}>
          Today’s Speaking Goal
        </h3>
        <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: '#0F766E' }}>
          {clampedPct}%
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
        <svg
          width="110"
          height="110"
          viewBox="0 0 110 110"
          role="img"
          aria-label={`${clampedPct}% of daily speaking goal`}
          style={{ flexShrink: 0 }}
        >
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="9"
          />
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke={clampedPct >= 100 ? '#047857' : '#0D9488'}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference.toFixed(1)}
            strokeDashoffset={dashOffset.toFixed(1)}
            transform="rotate(-90 55 55)"
          />
          <text
            x="55"
            y="52"
            textAnchor="middle"
            fontFamily="var(--font-plus-jakarta-sans), sans-serif"
            fontSize="24"
            fontWeight="800"
            fill="#0F172A"
            style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}
          >
            {speakingTodayMin}m
          </text>
          <text
            x="55"
            y="69"
            textAnchor="middle"
            fontFamily="var(--font-ibm-plex-mono), monospace"
            fontSize="11"
            fontWeight="600"
            fill="#64748B"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            / {speakingTargetMin}m
          </text>
        </svg>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            alignItems: 'flex-start',
            minWidth: 0,
          }}
        >
          <span className="kpi-eyebrow">Active Speaking</span>
          <div className="kpi-value">{activeSpeakingRatioPct}%</div>
          <span
            className={`badge ${ratioGoalMet ? 'badge-emerald' : 'badge-amber'}`}
          >
            {ratioGoalMet ? '✓ 50%+ goal met' : 'Goal: 50%+ speaking'}
          </span>
        </div>
      </div>
    </section>
  );
}
