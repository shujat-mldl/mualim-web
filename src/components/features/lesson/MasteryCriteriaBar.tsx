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
      className={`mastery-criteria-bar${passed ? ' is-passed' : ''}`}
      role="region"
      aria-label="Step mastery criteria"
      data-tour="lesson-mastery-criteria"
    >
      <div className="mastery-criteria-head">
        <span className="mastery-criteria-title">{title}</span>

        <div aria-live="polite" aria-atomic="true">
          <span
            className="badge mastery-criteria-pill"
            style={{
              background: tone.pillBgHex,
              borderColor: tone.pillBorderHex,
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

      {!passed ? (
        <>
          <div
            className="progress-track mastery-criteria-track"
            role="progressbar"
            aria-label={`${title} completion`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={effectivePct}
          >
            <div
              className={tone.fillClass}
              style={{ width: tone.barWidthCss }}
            />
          </div>

          <div className="mastery-criteria-chips">
            {checks.map((item) => {
              const highlightUnmet = !item.met && showHint;
              const chipStateClass = item.met
                ? ' is-met'
                : highlightUnmet
                  ? ' is-unmet'
                  : '';
              return (
                <span
                  key={item.id}
                  className={`mastery-criteria-chip${chipStateClass}`}
                >
                  {item.met ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Circle size={14} aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {item.detail ? (
                    <span className="mono mastery-criteria-detail">
                      ({item.detail})
                    </span>
                  ) : null}
                </span>
              );
            })}
          </div>
        </>
      ) : null}

      {!passed && showHint && coachingHint ? (
        <div role="alert" className="mastery-criteria-alert">
          <Lightbulb
            size={17}
            className="mastery-criteria-alert-icon"
            aria-hidden="true"
          />
          <span>{coachingHint}</span>
        </div>
      ) : null}
    </div>
  );
}
