'use client';

import { Check, Circle, Lightbulb } from 'lucide-react';
import type { MasteryCheckItem } from '@/lib/curriculum/mastery-rules';
import { getProgressTone } from '@/lib/ui/progress-tone';

interface MasteryCriteriaBarProps {
  checks: readonly MasteryCheckItem[];
  passed: boolean;
  coachingHint?: string | null;
  showHint?: boolean;
  title?: string;
}

/**
 * Accessible live mastery criteria checklist strip displayed on lesson steps so
 * students always see clear self-explanatory goal progress (Red -> Orange ->
 * Light Green -> Dark Green), completed items (✓), and remaining goals (○).
 */
export function MasteryCriteriaBar({
  checks,
  passed,
  coachingHint,
  showHint = false,
  title = 'Pass Criteria',
}: MasteryCriteriaBarProps) {
  const totalCount = checks.length;
  const metCount = passed ? totalCount : checks.filter((c) => c.met).length;
  const remainingCount = Math.max(0, totalCount - metCount);
  const pct = totalCount > 0 ? Math.round((metCount / totalCount) * 100) : 0;
  const effectivePct = passed ? 100 : pct;
  const tone = getProgressTone(effectivePct);
  const goalWord = totalCount === 1 ? 'Goal' : 'Goals';

  return (
    <div
      role="region"
      aria-label="Step mastery criteria"
      data-tour="lesson-mastery-criteria"
      style={{
        marginTop: '14px',
        marginBottom: '16px',
        padding: '14px 16px',
        borderRadius: '14px',
        background: passed ? '#ECFDF5' : '#F8FAFC',
        border: `1.5px solid ${passed ? '#86EFAC' : '#CBD5E1'}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '10px',
        }}
      >
        <span
          style={{
            fontSize: '13.5px',
            fontWeight: 800,
            color: passed ? '#14532D' : '#064E3B',
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>

        <div aria-live="polite" aria-atomic="true">
          <span
            className="badge"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 13px',
              fontSize: '14px',
              fontWeight: 800,
              background: tone.pillBgHex,
              border: `1.5px solid ${tone.pillBorderHex}`,
              color: tone.textHex,
            }}
          >
            {passed ? (
              <>
                <Check size={14} aria-hidden="true" />
                <span>
                  Step Mastered · All {totalCount} {goalWord} Completed
                </span>
              </>
            ) : (
              <span>
                {metCount} of {totalCount} Step {goalWord} Completed (
                {remainingCount} left to pass)
              </span>
            )}
          </span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label={`${title} completion`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={effectivePct}
        style={{ height: '8px', marginBottom: '12px' }}
      >
        <div
          className={tone.fillClass}
          style={{ width: tone.barWidthCss }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        {checks.map((item) => {
          const highlightUnmet = !item.met && showHint;
          return (
            <span
              key={item.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '14.5px',
                fontWeight: 700,
                background: item.met
                  ? '#DCFCE7'
                  : highlightUnmet
                    ? 'var(--crimson-50)'
                    : '#FFFFFF',
                border: `1.5px solid ${
                  item.met
                    ? '#4ADE80'
                    : highlightUnmet
                      ? 'var(--crimson-200)'
                      : '#CBD5E1'
                }`,
                color: item.met
                  ? '#14532D'
                  : highlightUnmet
                    ? 'var(--crimson-700)'
                    : '#0F172A',
              }}
            >
              {item.met ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Circle size={14} aria-hidden="true" />
              )}
              <span>{item.label}</span>
              {item.detail ? (
                <span
                  className="mono"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    opacity: 0.92,
                  }}
                >
                  ({item.detail})
                </span>
              ) : null}
            </span>
          );
        })}
      </div>

      {!passed && showHint && coachingHint ? (
        <div
          role="alert"
          style={{
            marginTop: '12px',
            padding: '11px 14px',
            borderRadius: '10px',
            background: 'var(--crimson-50)',
            border: '1.5px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '15px',
            fontWeight: 600,
            lineHeight: 1.55,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '9px',
          }}
        >
          <Lightbulb
            size={17}
            style={{ flexShrink: 0, marginTop: '3px' }}
            aria-hidden="true"
          />
          <span>{coachingHint}</span>
        </div>
      ) : null}
    </div>
  );
}
