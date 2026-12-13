'use client';

import { useRef, type KeyboardEvent } from 'react';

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

  return (
    <div className="stepper" role="tablist" aria-label="Lesson Steps">
      {LESSON_STEP_DEFS.map((step) => {
        const isActive = activeStep === step.index;
        const isDone = completedSteps.includes(step.index) && !isActive;

        let statusText = `Step ${step.index + 1}`;
        if (isDone) {
          statusText = '✓ Done';
        } else if (step.index === 3) {
          const subDone =
            (grammarChecked ? 1 : 0) + (writingEvaluated ? 1 : 0);
          if (subDone === 1) {
            statusText = '1/2 done';
          } else if (subDone === 2 && completedSteps.includes(3)) {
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
            className={`step-btn ${isActive ? 'active' : isDone ? 'done' : ''}`}
            onClick={() => onSelectStep(step.index)}
            onKeyDown={(event) => handleTabKeyDown(event, step.index)}
          >
            <span className="step-num">{statusText}</span>
            <span className="step-title">{step.label}</span>
          </button>
        );
      })}
    </div>
  );
}
