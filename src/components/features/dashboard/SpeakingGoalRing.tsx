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
        justifyContent: 'center',
      }}
    >
      <h3 className="card-title" style={{ marginBottom: '16px' }}>
        Today’s Speaking Goal
      </h3>

      <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
        <svg
          width="104"
          height="104"
          viewBox="0 0 104 104"
          role="img"
          aria-label={`${clampedPct}% of daily speaking goal`}
          style={{ flexShrink: 0 }}
        >
          <circle
            cx="52"
            cy="52"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="9"
          />
          <circle
            cx="52"
            cy="52"
            r={radius}
            fill="none"
            stroke="#0F766E"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference.toFixed(1)}
            strokeDashoffset={dashOffset.toFixed(1)}
            transform="rotate(-90 52 52)"
          />
          <text
            x="52"
            y="49"
            textAnchor="middle"
            fontFamily="var(--font-plus-jakarta-sans), sans-serif"
            fontSize="20"
            fontWeight="800"
            fill="#0F172A"
          >
            {speakingTodayMin}m
          </text>
          <text
            x="52"
            y="65"
            textAnchor="middle"
            fontSize="11"
            fill="#475569"
          >
            of {speakingTargetMin}m
          </text>
        </svg>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              fontSize: '16px',
              fontWeight: 800,
              color: 'var(--ink-900)',
            }}
          >
            {activeSpeakingRatioPct}% active speaking
          </div>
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
