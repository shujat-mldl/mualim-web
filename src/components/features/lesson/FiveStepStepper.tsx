'use client';

import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { getProgressTone } from '@/lib/ui/progress-tone';

export interface LessonStepMeta {
  index: number;
  short: string;
  label: string;
}

export const LESSON_STEP_DEFS: LessonStepMeta[] = [
  { index: 0, short: '1. Goal & Warm-Up', label: 'Goal & Warm-Up' },
  { index: 1, short: '2. Concept & Examples', label: 'Concept & Examples' },
  { index: 2, short: '3. Guided Speaking', label: 'Guided Speaking' },
  { index: 3, short: '4. Grammar & Writing', label: 'Grammar & Writing' },
  { index: 4, short: '5. Summary & Speaking', label: 'Summary & Speaking' },
];

interface FiveStepStepperProps {
  activeStep: number;
  completedSteps: number[];
  grammarChecked: boolean;
  writingEvaluated: boolean;
  onSelectStep: (
    stepIndex: number,
    options?: { preserveTabFocus?: boolean }
  ) => void;
}

export function FiveStepStepper({
  activeStep,
  completedSteps,
  grammarChecked,
  writingEvaluated,
  onSelectStep,
}: FiveStepStepperProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) {
    const count = LESSON_STEP_DEFS.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    onSelectStep(nextIndex, { preserveTabFocus: true });
    tabRefs.current[nextIndex]?.focus();
  }

  const highestMastered =
    completedSteps.length > 0 ? Math.max(...completedSteps) : 0;
  const progressAnchor = Math.max(activeStep, highestMastered);
  const progressPct = Math.round(
    (progressAnchor / Math.max(1, LESSON_STEP_DEFS.length - 1)) * 100
  );
  const stepperTone = getProgressTone(progressPct);

  return (
    <div
      className="stepper stepper-connected"
      role="tablist"
      aria-label="Lesson Steps"
      style={
        {
          '--stepper-progress': `${progressPct}%`,
          '--stepper-fill-color': stepperTone.ringStrokeHex,
        } as CSSProperties
      }
    >
      <div className="stepper-filament-track" aria-hidden="true">
        <div className="stepper-filament-fill" />
      </div>

      {LESSON_STEP_DEFS.map((step) => {
        const isActive = activeStep === step.index;
        const isMastered = completedSteps.includes(step.index);
        const isDone = isMastered && !isActive;

        let statusText = `Step ${step.index + 1}`;
        if (isDone) {
          statusText = '✓ Done';
        } else if (step.index === 3) {
          const subDone =
            (grammarChecked ? 1 : 0) + (writingEvaluated ? 1 : 0);
          if (subDone === 1) {
            statusText = '1/2 done';
          } else if (subDone === 2 && isMastered) {
            statusText = '✓ Done';
          }
        }

        return (
          <button
            key={step.index}
            ref={(el) => {
              tabRefs.current[step.index] = el;
            }}
            type="button"
            role="tab"
            id={`lesson-tab-${step.index}`}
            aria-controls={`lesson-panel-${step.index}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            title={step.label}
            className={`step-btn step-node-btn ${
              isActive ? 'active' : isDone ? 'done' : ''
            }`}
            onClick={() => onSelectStep(step.index)}
            onKeyDown={(event) => handleTabKeyDown(event, step.index)}
          >
            <div className="step-node-top">
              <span
                className={`step-node-orb ${
                  isMastered ? 'is-done' : isActive ? 'is-active' : ''
                }`}
                aria-hidden="true"
              >
                {isMastered ? <Check size={16} aria-hidden="true" /> : step.index + 1}
              </span>
              <span className="step-num">{statusText}</span>
            </div>
            <span className="step-title">{step.label}</span>
          </button>
        );
      })}
    </div>
  );
}
