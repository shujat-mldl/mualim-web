'use client';

import { Check, Circle, Lightbulb } from 'lucide-react';
import type { MasteryCheckItem } from '@/lib/curriculum/mastery-rules';

interface MasteryCriteriaBarProps {
  checks: readonly MasteryCheckItem[];
  passed: boolean;
  coachingHint?: string | null;
  showHint?: boolean;
  title?: string;
}

/**
 * Compact, accessible live mastery criteria checklist strip displayed on
 * lesson steps so students always see what is already met (✓) and the exact
 * remaining criterion (○) with one encouraging coaching hint when needed.
 */
export function MasteryCriteriaBar({
  checks,
  passed,
  coachingHint,
  showHint = false,
  title = 'Pass Criteria',
}: MasteryCriteriaBarProps) {
  return (
    <div
      role="region"
      aria-label="Step mastery criteria"
      style={{
        marginTop: '12px',
        marginBottom: '14px',
        padding: '11px 14px',
        borderRadius: '11px',
        background: passed ? 'var(--emerald-50)' : 'var(--surface-muted)',
        border: `1px solid ${passed ? 'var(--emerald-100)' : 'var(--border-subtle)'}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '8px',
        }}
      >
        <span
          style={{
            fontSize: '12px',
            fontWeight: 700,
            color: passed ? 'var(--emerald-700)' : 'var(--ink-700)',
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>

        <div aria-live="polite" aria-atomic="true">
          {passed ? (
            <span className="badge badge-emerald">
              <Check size={12} aria-hidden="true" />
              <span>Step Mastered</span>
            </span>
          ) : (
            <span className="badge badge-neutral mono">
              {checks.filter((c) => c.met).length} / {checks.length} met
            </span>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '7px',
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
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                background: item.met
                  ? 'var(--emerald-50)'
                  : highlightUnmet
                    ? 'var(--crimson-50)'
                    : 'var(--surface)',
                border: `1px solid ${
                  item.met
                    ? 'var(--emerald-200, var(--emerald-100))'
                    : highlightUnmet
                      ? 'var(--crimson-200)'
                      : 'var(--border-subtle)'
                }`,
                color: item.met
                  ? 'var(--emerald-700)'
                  : highlightUnmet
                    ? 'var(--crimson-700)'
                    : 'var(--ink-700)',
              }}
            >
              {item.met ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                <Circle size={12} aria-hidden="true" />
              )}
              <span>{item.label}</span>
              {item.detail ? (
                <span
                  className="mono"
                  style={{
                    fontSize: '11px',
                    opacity: 0.85,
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
            marginTop: '10px',
            padding: '9px 12px',
            borderRadius: '9px',
            background: 'var(--crimson-50)',
            border: '1px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '12.5px',
            lineHeight: 1.45,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
          }}
        >
          <Lightbulb
            size={15}
            style={{ flexShrink: 0, marginTop: '2px' }}
            aria-hidden="true"
          />
          <span>{coachingHint}</span>
        </div>
      ) : null}
    </div>
  );
}
