'use client';

import { useCallback, useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ConceptExamples } from '@/components/features/lesson/ConceptExamples';
import { FiveStepStepper } from '@/components/features/lesson/FiveStepStepper';
import { GrammarWritingTabs } from '@/components/features/lesson/GrammarWritingTabs';
import { GuidedCountdown } from '@/components/features/lesson/GuidedCountdown';
import { LessonSummaryHandoff } from '@/components/features/lesson/LessonSummaryHandoff';
import { QuickWarmUp } from '@/components/features/lesson/QuickWarmUp';
import { useToast } from '@/components/ui/Toast';
import {
  isLessonMilestoneEligible,
  isStep4Complete,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import { dispatchFluencyXpUpdate } from '@/lib/events/student-events';
import {
  recordLessonStepAction,
  updateUrduSupportAction,
} from '@/lib/progress/actions';
import type {
  CurriculumLesson,
  CurriculumUnit,
  LessonProgressRecord,
} from '@/types/domain';

interface LessonWorkspaceClientProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  initialProgress: LessonProgressRecord;
  initialUrduSupport: boolean;
  initialFluencyXp: number;
  speakingTodayMin: number;
}

export function LessonWorkspaceClient({
  unit,
  lesson,
  initialProgress,
  initialUrduSupport,
  initialFluencyXp,
  speakingTodayMin,
}: LessonWorkspaceClientProps) {
  const { showToast } = useToast();
  const [, startTransition] = useTransition();

  const [activeStep, setActiveStep] = useState(0);
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [fluencyXp, setFluencyXp] = useState(initialFluencyXp);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    normalizeCompletedSteps(initialProgress.completedSteps)
  );
  const [warmupDone, setWarmupDone] = useState(initialProgress.warmupDone);
  const [guidedSpeakingDone, setGuidedSpeakingDone] = useState(
    initialProgress.guidedSpeakingDone
  );
  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, string>>(
    initialProgress.grammarAnswers
  );
  const [grammarChecked, setGrammarChecked] = useState(
    initialProgress.grammarChecked
  );
  const [grammarScore, setGrammarScore] = useState<number | null>(
    initialProgress.grammarScore
  );
  const [writingDraft, setWritingDraft] = useState(
    initialProgress.writingDraft
  );
  const [writingEvaluated, setWritingEvaluated] = useState(
    initialProgress.writingEvaluated
  );
  const [writingFeedback, setWritingFeedback] = useState<string | null>(
    initialProgress.writingFeedback
  );
  const [milestoneAwarded, setMilestoneAwarded] = useState(
    initialProgress.milestoneAwarded
  );

  const studioHref = `/speaking-studio?unit=${encodeURIComponent(unit.id)}&lesson=${encodeURIComponent(lesson.id)}&topic=${encodeURIComponent(lesson.title)}`;

  const triggerStep5MilestoneIfReady = useCallback(
    async (candidateSteps: number[]) => {
      if (!isLessonMilestoneEligible(candidateSteps) || milestoneAwarded) {
        return;
      }

      const res = await recordLessonStepAction({
        lessonId: lesson.id,
        stepIndex: 4,
      });

      const merged = normalizeCompletedSteps([
        ...candidateSteps,
        ...(res.completedSteps.length > 0 ? res.completedSteps : [4]),
      ]);
      setCompletedSteps(merged);
      setMilestoneAwarded(true);

      const earnedXp = res.xpAwarded > 0 ? res.xpAwarded : 50;
      if (res.newTotalXp !== undefined) {
        setFluencyXp(res.newTotalXp);
        dispatchFluencyXpUpdate({
          newTotalXp: res.newTotalXp,
          delta: earnedXp,
        });
      } else {
        setFluencyXp((prev) => prev + earnedXp);
        dispatchFluencyXpUpdate({ delta: earnedXp });
      }
      showToast('Lesson milestone reached! +50 Fluency XP', 'success');
    },
    [lesson.id, milestoneAwarded, showToast]
  );

  const handleCompleteWarmUp = useCallback(async () => {
    const firstTime = !warmupDone;
    const res = await recordLessonStepAction({
      lessonId: lesson.id,
      stepIndex: 0,
      warmupDone: true,
    });

    setWarmupDone(true);
    setCompletedSteps((prev) =>
      normalizeCompletedSteps([...prev, 0, ...res.completedSteps])
    );

    if (firstTime) {
      const earnedXp = res.xpAwarded > 0 ? res.xpAwarded : 10;
      if (res.newTotalXp !== undefined) {
        setFluencyXp(res.newTotalXp);
        dispatchFluencyXpUpdate({
          newTotalXp: res.newTotalXp,
          delta: earnedXp,
        });
      } else {
        setFluencyXp((prev) => prev + earnedXp);
        dispatchFluencyXpUpdate({ delta: earnedXp });
      }
    }
    showToast('15-second warm-up saved (+10 Fluency XP)', 'success');
  }, [lesson.id, showToast, warmupDone]);

  const handleCompleteGuidedRehearsal = useCallback(async () => {
    const firstTime = !guidedSpeakingDone;
    const res = await recordLessonStepAction({
      lessonId: lesson.id,
      stepIndex: 2,
      guidedSpeakingDone: true,
    });

    setGuidedSpeakingDone(true);
    setCompletedSteps((prev) =>
      normalizeCompletedSteps([...prev, 2, ...res.completedSteps])
    );

    if (firstTime) {
      const earnedXp = res.xpAwarded > 0 ? res.xpAwarded : 20;
      if (res.newTotalXp !== undefined) {
        setFluencyXp(res.newTotalXp);
        dispatchFluencyXpUpdate({
          newTotalXp: res.newTotalXp,
          delta: earnedXp,
        });
      } else {
        setFluencyXp((prev) => prev + earnedXp);
        dispatchFluencyXpUpdate({ delta: earnedXp });
      }
    }
    showToast('Guided speaking rehearsal saved (+20 Fluency XP)', 'success');
  }, [guidedSpeakingDone, lesson.id, showToast]);

  function handleSelectStep(nextStep: number) {
    setActiveStep(nextStep);
    if (nextStep === 4) {
      void triggerStep5MilestoneIfReady(completedSteps);
    }
  }

  async function handleNextStep() {
    let nextCompleted = completedSteps;

    // Step 4 (index 3) completes ONLY if both Grammar and Writing are done
    if (activeStep !== 3 && !completedSteps.includes(activeStep)) {
      nextCompleted = normalizeCompletedSteps([...completedSteps, activeStep]);
      setCompletedSteps(nextCompleted);
      void recordLessonStepAction({
        lessonId: lesson.id,
        stepIndex: activeStep,
      });
    } else if (
      activeStep === 3 &&
      isStep4Complete(grammarChecked, writingEvaluated) &&
      !completedSteps.includes(3)
    ) {
      nextCompleted = normalizeCompletedSteps([...completedSteps, 3]);
      setCompletedSteps(nextCompleted);
      void recordLessonStepAction({
        lessonId: lesson.id,
        stepIndex: 3,
      });
    }

    const nextIdx = Math.min(4, activeStep + 1);
    setActiveStep(nextIdx);

    if (nextIdx === 4) {
      await triggerStep5MilestoneIfReady(nextCompleted);
    }
  }

  function handleToggleUrdu() {
    const next = !urduSupport;
    setUrduSupport(next);
    startTransition(async () => {
      await updateUrduSupportAction({ enabled: next });
    });
  }

  return (
    <>
      {/* Lesson Header — strictly NO Speaking Studio detour button here */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '21px', fontWeight: 800 }}>
            Unit {unit.orderIndex} · {lesson.title}
          </h1>
          <div style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
            {unit.stage} Stage · {lesson.speakingMin} min speaking /{' '}
            {lesson.totalMin} min total
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={urduSupport}
            onClick={handleToggleUrdu}
          >
            Urdu Support: <strong>{urduSupport ? 'ON' : 'OFF'}</strong>
          </button>
        </div>
      </div>

      {/* Horizontal 5-Step Stepper */}
      <FiveStepStepper
        activeStep={activeStep}
        completedSteps={completedSteps}
        grammarChecked={grammarChecked}
        writingEvaluated={writingEvaluated}
        onSelectStep={handleSelectStep}
      />

      {/* Active Step Panel */}
      <section
        className="mualim-card"
        role="tabpanel"
        id={`lesson-panel-${activeStep}`}
        aria-labelledby={`lesson-tab-${activeStep}`}
        style={{ minHeight: '360px', padding: '26px' }}
      >
        {activeStep === 0 ? (
          <QuickWarmUp
            unit={unit}
            lesson={lesson}
            urduSupport={urduSupport}
            warmupDone={warmupDone}
            onCompleteWarmUp={handleCompleteWarmUp}
          />
        ) : null}

        {activeStep === 1 ? (
          <ConceptExamples
            content={lesson.content}
            urduSupport={urduSupport}
          />
        ) : null}

        {activeStep === 2 ? (
          <GuidedCountdown
            content={lesson.content}
            guidedSpeakingDone={guidedSpeakingDone}
            onCompleteRehearsal={handleCompleteGuidedRehearsal}
          />
        ) : null}

        {activeStep === 3 ? (
          <GrammarWritingTabs
            unit={unit}
            lesson={lesson}
            initialGrammarAnswers={grammarAnswers}
            initialGrammarChecked={grammarChecked}
            initialGrammarScore={grammarScore}
            initialWritingDraft={writingDraft}
            initialWritingEvaluated={writingEvaluated}
            initialWritingFeedback={writingFeedback}
            onGrammarCompleted={({
              score,
              answers: nextAnswers,
              completedSteps: serverSteps,
              xpAwarded,
              newTotalXp,
            }) => {
              setGrammarAnswers(nextAnswers);
              setGrammarChecked(true);
              setGrammarScore(score);
              if (newTotalXp !== undefined) {
                setFluencyXp(newTotalXp);
              } else if (xpAwarded && xpAwarded > 0) {
                setFluencyXp((prev) => prev + xpAwarded);
              }
              const nextSteps = new Set(
                serverSteps && serverSteps.length > 0
                  ? serverSteps
                  : completedSteps
              );
              if (isStep4Complete(true, writingEvaluated)) {
                nextSteps.add(3);
              }
              setCompletedSteps(normalizeCompletedSteps(Array.from(nextSteps)));
            }}
            onWritingCompleted={({
              draftText,
              feedbackText,
              completedSteps: serverSteps,
            }) => {
              setWritingDraft(draftText);
              setWritingEvaluated(true);
              setWritingFeedback(feedbackText);
              const nextSteps = new Set(
                serverSteps && serverSteps.length > 0
                  ? serverSteps
                  : completedSteps
              );
              if (isStep4Complete(grammarChecked, true)) {
                nextSteps.add(3);
              }
              setCompletedSteps(normalizeCompletedSteps(Array.from(nextSteps)));
            }}
          />
        ) : null}

        {activeStep === 4 ? (
          <LessonSummaryHandoff
            unit={unit}
            lesson={lesson}
            completedSteps={completedSteps}
            fluencyXp={fluencyXp}
            speakingTodayMin={speakingTodayMin}
            onJumpToStep={handleSelectStep}
          />
        ) : null}
      </section>

      {/* Step Footer Navigation */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '16px',
          gap: '12px',
        }}
      >
        <button
          type="button"
          className="btn btn-secondary"
          disabled={activeStep === 0}
          onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
          Step {activeStep + 1} of 5
        </div>

        {activeStep < 4 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleNextStep()}
          >
            <span>Continue</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <Link href={studioHref} className="btn btn-primary">
            <span>Go to Speaking Studio</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
    </>
  );
}
