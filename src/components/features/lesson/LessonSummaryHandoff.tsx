'use client';

import Link from 'next/link';
import { Award, Mic } from 'lucide-react';
import { LESSON_STEP_DEFS } from '@/components/features/lesson/FiveStepStepper';
import { isLessonMilestoneEligible } from '@/lib/curriculum/progress-logic';
import type { CurriculumLesson, CurriculumUnit } from '@/types/domain';

interface LessonSummaryHandoffProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  completedSteps: number[];
  fluencyXp: number;
  speakingTodayMin: number;
  onJumpToStep: (stepIndex: number) => void;
}

export function LessonSummaryHandoff({
  unit,
  lesson,
  completedSteps,
  fluencyXp,
  speakingTodayMin,
  onJumpToStep,
}: LessonSummaryHandoffProps) {
  const missingSteps = [0, 1, 2, 3].filter(
    (idx) => !completedSteps.includes(idx)
  );
  const milestoneReached = isLessonMilestoneEligible(completedSteps);
  const studioHref = `/speaking-studio?unit=${encodeURIComponent(unit.id)}&lesson=${encodeURIComponent(lesson.id)}&topic=${encodeURIComponent(lesson.title)}`;

  return (
    <>
      {milestoneReached ? (
        <div className="milestone-banner">
          <div>
            <span
              className="badge badge-emerald"
              style={{ marginBottom: '6px' }}
            >
              <Award size={14} aria-hidden="true" />
              <span>Lesson Milestone Reached · +50 Fluency XP</span>
            </span>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--emerald-700)',
              }}
            >
              Unit {unit.orderIndex} Lesson Completed!
            </h2>
            <p
              style={{
                fontSize: '13.5px',
                color: 'var(--ink-700)',
                marginTop: '3px',
              }}
            >
              Your Fluency Points ({fluencyXp} XP) and unit progress have been
              updated.
            </p>
          </div>
          <span
            className="badge badge-teal mono"
            style={{ fontSize: '13px', padding: '6px 12px' }}
          >
            {fluencyXp} XP
          </span>
        </div>
      ) : (
        <div
          className="mualim-card"
          style={{
            background: 'var(--amber-50)',
            borderColor: 'var(--amber-200)',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--amber-700)',
              marginBottom: '8px',
            }}
          >
            Almost there — finish these remaining steps to earn +50 Fluency XP:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {missingSteps.map((stepIdx) => {
              const def = LESSON_STEP_DEFS[stepIdx];
              if (!def) return null;
              return (
                <div
                  key={stepIdx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#FFFFFF',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--amber-200)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--ink-900)',
                    }}
                  >
                    {def.short}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onJumpToStep(stepIdx)}
                  >
                    Go to Step {stepIdx + 1} →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px' }}>
        Ready to put it into live conversation?
      </h3>
      <p
        style={{
          fontSize: '14.5px',
          color: 'var(--ink-700)',
          maxWidth: '680px',
        }}
      >
        You’ve practiced the key concepts, spoken warm-up, grammar, and writing
        for <strong>{lesson.title}</strong>. Next, join your AI coach in the{' '}
        <strong>Speaking Studio</strong>.
      </p>

      <div className="grid-12" style={{ margin: '20px 0' }}>
        <div
          className="mualim-card col-4"
          style={{
            background: 'var(--teal-50)',
            borderColor: 'var(--teal-100)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              color: 'var(--teal-700)',
              fontWeight: 700,
            }}
          >
            Steps Completed
          </div>
          <div className="mono" style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}>
            {completedSteps.length} / 5
          </div>
        </div>

        <div
          className="mualim-card col-4"
          style={{ background: 'var(--surface-muted)' }}
        >
          <div
            style={{
              fontSize: '12px',
              color: 'var(--ink-500)',
              fontWeight: 700,
            }}
          >
            Speaking Today
          </div>
          <div className="mono" style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}>
            {speakingTodayMin} min
          </div>
        </div>

        <div
          className="mualim-card col-4"
          style={{
            background: 'var(--emerald-50)',
            borderColor: 'var(--emerald-100)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              color: 'var(--emerald-700)',
              fontWeight: 700,
            }}
          >
            Next Step
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '8px' }}>
            AI Speaking Studio
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <Link href={studioHref} className="btn btn-primary btn-lg">
          <Mic size={16} aria-hidden="true" />
          <span>Open AI Speaking Studio</span>
        </Link>
        <Link href={`/units/${unit.id}`} className="btn btn-secondary btn-lg">
          Back to Unit Overview
        </Link>
      </div>
    </>
  );
}
