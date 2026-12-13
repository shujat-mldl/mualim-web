import Link from 'next/link';
import type { WeeklySpeakingPoint } from '@/types/domain';

interface WeeklySpeakingChartProps {
  data: WeeklySpeakingPoint[];
  goalMinutes?: number;
  rightMeta?: string;
}

export function WeeklySpeakingChart({
  data,
  goalMinutes = 30,
  rightMeta,
}: WeeklySpeakingChartProps) {
  const maxVal = 45;
  const chartH = 148;
  const baseY = 174;
  const startX = 62;
  const dayStep = 56;
  const yFor = (val: number) =>
    baseY - (Math.min(val, maxVal) / maxVal) * chartH;
  const targetY = yFor(goalMinutes);

  return (
    <section className="mualim-card col-6">
      <div className="card-header" style={{ marginBottom: '8px', flexWrap: 'wrap' }}>
        <div>
          <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
            7-Day Activity
          </div>
          <h2 className="card-title">Weekly Active Speaking</h2>
        </div>
        {rightMeta ? (
          <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
            {rightMeta}
          </span>
        ) : (
          <Link
            href="/progress"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Full Breakdown →
          </Link>
        )}
      </div>

      <svg
        viewBox="0 0 500 202"
        width="100%"
        height="202"
        role="img"
        aria-label={`Weekly active speaking minutes chart with ${goalMinutes} minute daily speaking goal`}
      >
        <text
          x="29"
          y="14"
          textAnchor="end"
          fontSize="9.5"
          fill="#64748B"
          fontWeight="600"
        >
          min
        </text>

        {[0, 15, 30, 45].map((value) => {
          const y = yFor(value);
          return (
            <g key={value}>
              <line
                x1="36"
                y1={y.toFixed(1)}
                x2="424"
                y2={y.toFixed(1)}
                stroke={value === 0 ? '#CBD5E1' : '#E2E8F0'}
                strokeWidth="1"
              />
              <text
                x="29"
                y={(y + 3.5).toFixed(1)}
                textAnchor="end"
                fontSize="10"
                fill={value === goalMinutes ? '#B45309' : '#64748B'}
                fontWeight={value === goalMinutes ? '700' : '500'}
              >
                {value}
              </text>
            </g>
          );
        })}

        {data.map((point, index) => {
          const cx = startX + index * dayStep;
          const barY = yFor(point.minutes);
          const barH = Math.max(0, baseY - barY);
          const hitGoal = point.minutes >= goalMinutes;
          const barLabel = `${point.day}: ${point.minutes} min active speaking${hitGoal ? ` (${goalMinutes}m goal met)` : ''}`;

          return (
            <g key={point.day}>
              {barH > 0 ? (
                <rect
                  x={cx - 12}
                  y={barY.toFixed(1)}
                  width="24"
                  height={barH.toFixed(1)}
                  rx="5"
                  fill={hitGoal ? '#0D5C56' : '#0F766E'}
                  aria-label={barLabel}
                />
              ) : (
                <rect
                  x={cx - 12}
                  y={(baseY - 2).toFixed(1)}
                  width="24"
                  height="2"
                  rx="1"
                  fill="#CBD5E1"
                  aria-label={barLabel}
                />
              )}

              <text
                x={cx}
                y={baseY + 18}
                textAnchor="middle"
                fontSize="11"
                fill={point.isToday ? '#0F172A' : '#475569'}
                fontWeight={point.isToday ? '700' : '500'}
              >
                {point.day}
              </text>

              {point.minutes > 0 ? (
                <text
                  x={cx}
                  y={(barY - 6).toFixed(1)}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={hitGoal ? '#0D5C56' : '#0F172A'}
                  fontWeight="700"
                >
                  {point.minutes}m
                </text>
              ) : (
                <text
                  x={cx}
                  y={(baseY - 7).toFixed(1)}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748B"
                  fontWeight="600"
                >
                  0m
                </text>
              )}
            </g>
          );
        })}

        {/* Foreground goal line + pill */}
        <line
          x1="36"
          y1={targetY.toFixed(1)}
          x2="424"
          y2={targetY.toFixed(1)}
          stroke="#D97706"
          strokeWidth="1.6"
          strokeDasharray="5 4"
        />
        <rect
          x="428"
          y={(targetY - 10).toFixed(1)}
          width="68"
          height="20"
          rx="10"
          fill="#FFFBEB"
          stroke="#F59E0B"
          strokeWidth="1"
        />
        <text
          x="462"
          y={(targetY + 3.5).toFixed(1)}
          textAnchor="middle"
          fontSize="10"
          fill="#92400E"
          fontWeight="700"
        >
          {goalMinutes}m goal
        </text>
      </svg>

      <ul className="sr-only">
        {data.map((point) => (
          <li key={point.day}>
            {point.day}: {point.minutes} minutes active speaking
            {point.minutes >= goalMinutes ? ` (${goalMinutes}m goal met)` : ''}
          </li>
        ))}
      </ul>
    </section>
  );
}
