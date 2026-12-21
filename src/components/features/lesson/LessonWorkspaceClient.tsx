'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  ConceptExamples,
  getAvailableConceptBeats,
  type ConceptBeatId,
} from '@/components/features/lesson/ConceptExamples';
import { FiveStepStepper } from '@/components/features/lesson/FiveStepStepper';
import { GrammarWritingTabs } from '@/components/features/lesson/GrammarWritingTabs';
import { GuidedCountdown } from '@/components/features/lesson/GuidedCountdown';
import {
  LessonCoachDock,
  type CoachRate,
} from '@/components/features/lesson/LessonCoachDock';
import { LessonSummaryHandoff } from '@/components/features/lesson/LessonSummaryHandoff';
import { QuickWarmUp } from '@/components/features/lesson/QuickWarmUp';
import { LessonStepProgressiveGuide } from '@/components/features/onboarding/LessonStepProgressiveGuide';
import { useToast } from '@/components/ui/Toast';
import {
  isLessonMilestoneEligible,
  isStep4Complete,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import {
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { recordLessonStepAction } from '@/lib/progress/actions';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CurriculumLesson,
  CurriculumUnit,
  LessonProgressRecord,
} from '@/types/domain';

interface LessonWorkspaceClientProps {
  studentId: string;
  hasZeroProgress?: boolean;
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  initialProgress: LessonProgressRecord;
  initialUrduSupport: boolean;
  initialFluencyXp: number;
  speakingTodayMin: number;
  initialStepIndex?: number;
}

function resolveInitialLessonStep(
  initialStepIndex: number | undefined,
  completedSteps: number[]
): number {
  if (
    typeof initialStepIndex === 'number' &&
    initialStepIndex >= 0 &&
    initialStepIndex <= 4
  ) {
    return initialStepIndex;
  }
  const firstUnmastered = [0, 1, 2, 3, 4].find(
    (idx) => !completedSteps.includes(idx)
  );
  return firstUnmastered ?? 4;
}

export function LessonWorkspaceClient({
  studentId,
  hasZeroProgress = false,
  unit,
  lesson,
  initialProgress,
  initialUrduSupport,
  initialFluencyXp,
  speakingTodayMin,
  initialStepIndex,
}: LessonWorkspaceClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const stepPanelRef = useRef<HTMLElement | null>(null);

  const [lessonInitiallyUntouched] = useState(
    () => normalizeCompletedSteps(initialProgress.completedSteps).length === 0
  );
  const [activeStep, setActiveStep] = useState<number>(() =>
    resolveInitialLessonStep(
      initialStepIndex,
      normalizeCompletedSteps(initialProgress.completedSteps)
    )
  );
  const availableConceptBeats = useMemo(
    () => getAvailableConceptBeats(lesson.content),
    [lesson.content]
  );
  const [step2ActiveBeat, setStep2ActiveBeat] = useState<ConceptBeatId>(
    () => availableConceptBeats[0]?.id ?? 'models'
  );
  const [step4ActiveTab, setStep4ActiveTab] = useState<'grammar' | 'writing'>(
    'grammar'
  );
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [coachRate, setCoachRate] = useState<CoachRate>(1.0);
  const [fluencyXp, setFluencyXp] = useState(initialFluencyXp);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    normalizeCompletedSteps(initialProgress.completedSteps)
  );
  const [warmupDone, setWarmupDone] = useState(initialProgress.warmupDone);
  const [conceptMastered, setConceptMastered] = useState(
    normalizeCompletedSteps(initialProgress.completedSteps).includes(1)
  );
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

  // Sync live Urdu support toggle with Daylight SpeakUp Topbar
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Sync activeStep on Browser Back/Forward navigation (?step=1..5)
  useEffect(() => {
    const handlePopState = () => {
      const rawStep = new URLSearchParams(window.location.search).get('step');
      if (!rawStep) return;
      const parsed = Number.parseInt(rawStep, 10);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
        if (parsed - 1 !== 3) {
          setStep4ActiveTab('grammar');
        }
        setActiveStep(parsed - 1);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const syncStepUrl = useCallback(
    (stepIndex: number) => {
      const params = new URLSearchParams(
        typeof window !== 'undefined' ? window.location.search : ''
      );
      params.set('step', String(stepIndex + 1));
      router.replace(`/lessons/${lesson.id}?${params.toString()}`, {
        scroll: false,
      });
    },
    [lesson.id, router]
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

  const handleConceptMasteryChange = useCallback(
    (passed: boolean) => {
      setConceptMastered(passed);
      if (passed && !completedSteps.includes(1)) {
        const nextCompleted = normalizeCompletedSteps([...completedSteps, 1]);
        setCompletedSteps(nextCompleted);
        void recordLessonStepAction({
          lessonId: lesson.id,
          stepIndex: 1,
        });
        showToast('Step 2 Concept & Model Examples mastered!', 'success');
      }
    },
    [completedSteps, lesson.id, showToast]
  );

  const focusStepPanel = useCallback(() => {
    window.requestAnimationFrame(() => {
      stepPanelRef.current?.focus();
    });
  }, []);

  function handleSelectStep(
    nextStep: number,
    options?: { preserveTabFocus?: boolean }
  ) {
    if (nextStep !== 3) {
      setStep4ActiveTab('grammar');
    }
    setActiveStep(nextStep);
    syncStepUrl(nextStep);
    if (!options?.preserveTabFocus) {
      focusStepPanel();
    }
    if (nextStep === 4) {
      void triggerStep5MilestoneIfReady(completedSteps);
    }
  }

  async function handleNextStep() {
    let nextCompleted = completedSteps;

    // Enforce mastery gates on every step — students may still preview ahead,
    // but a step only turns green once its pass criteria are met.
    if (activeStep === 0 && !warmupDone) {
      showToast(
        'Previewing Step 2 — complete the Step 1 warm-up criteria to mark Step 1 mastered.',
        'warn'
      );
    } else if (activeStep === 1) {
      if (conceptMastered && !completedSteps.includes(1)) {
        nextCompleted = normalizeCompletedSteps([...completedSteps, 1]);
        setCompletedSteps(nextCompleted);
        void recordLessonStepAction({
          lessonId: lesson.id,
          stepIndex: 1,
        });
      } else if (!conceptMastered) {
        showToast(
          'Previewing Step 3 — complete 100% of tasks across all Step 2 lesson tabs (or confirm no-speakers read-aloud after fixing all slips) to master Step 2.',
          'warn'
        );
      }
    } else if (activeStep === 2 && !guidedSpeakingDone) {
      showToast(
        'Previewing Step 4 — finish the Step 3 rehearsal criteria to mark Step 3 mastered.',
        'warn'
      );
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
    } else if (
      activeStep === 3 &&
      !isStep4Complete(grammarChecked, writingEvaluated)
    ) {
      showToast(
        'Previewing Step 5 — pass both Grammar (≥ 80%) and Writing (≥ 70%) to master Step 4.',
        'warn'
      );
    }

    const nextIdx = Math.min(4, activeStep + 1);
    if (nextIdx !== 3) {
      setStep4ActiveTab('grammar');
    }
    setActiveStep(nextIdx);
    syncStepUrl(nextIdx);
    focusStepPanel();

    if (nextIdx === 4) {
      await triggerStep5MilestoneIfReady(nextCompleted);
    }
  }

  const currentConceptBeatIdx = Math.max(
    0,
    availableConceptBeats.findIndex((beat) => beat.id === step2ActiveBeat)
  );

  const nextLesson = useMemo(() => {
    const ordered = [...unit.lessons].sort(
      (a, b) => a.orderIndex - b.orderIndex
    );
    const idx = ordered.findIndex((item) => item.id === lesson.id);
    return idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;
  }, [lesson.id, unit.lessons]);

  const shouldAdvanceStep2Beat =
    activeStep === 1 &&
    !conceptMastered &&
    currentConceptBeatIdx < availableConceptBeats.length - 1;
  const shouldStepBackStep2Beat =
    activeStep === 1 && !conceptMastered && currentConceptBeatIdx > 0;
  const shouldAdvanceStep4Writing =
    activeStep === 3 &&
    step4ActiveTab === 'grammar' &&
    !writingEvaluated &&
    !isStep4Complete(grammarChecked, writingEvaluated);
  const shouldStepBackStep4Grammar =
    activeStep === 3 && step4ActiveTab === 'writing';

  function handlePreviousTransport() {
    if (shouldStepBackStep2Beat) {
      const prevBeat = availableConceptBeats[currentConceptBeatIdx - 1];
      if (prevBeat) {
        setStep2ActiveBeat(prevBeat.id);
        focusStepPanel();
        return;
      }
    }
    if (shouldStepBackStep4Grammar) {
      setStep4ActiveTab('grammar');
      focusStepPanel();
      return;
    }
    handleSelectStep(Math.max(0, activeStep - 1));
  }

  async function handleContinueTransport() {
    if (shouldAdvanceStep2Beat) {
      const nextBeat = availableConceptBeats[currentConceptBeatIdx + 1];
      if (nextBeat) {
        setStep2ActiveBeat(nextBeat.id);
        focusStepPanel();
        return;
      }
    }
    if (shouldAdvanceStep4Writing) {
      setStep4ActiveTab('writing');
      focusStepPanel();
      return;
    }
    await handleNextStep();
  }

  const continueLabel = shouldAdvanceStep2Beat
    ? `Continue · Tab ${currentConceptBeatIdx + 2} of ${availableConceptBeats.length}`
    : shouldAdvanceStep4Writing
      ? 'Continue · Guided Writing (2/2)'
      : 'Continue';

  const stepTone = getProgressTone((completedSteps.length / 5) * 100);

  return (
    <div
      className="lesson-stage-wrapper"
      data-stage={unit.stage}
      data-active-lesson-step={activeStep + 1}
      data-today-href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
    >
      {/* Guided Lesson Stage Header — strictly NO premature Speaking Studio detour */}
      <header className="lesson-stage-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link href={`/units/${unit.id}`} className="lesson-node-link">
              <ArrowLeft size={13} aria-hidden="true" />
              <span>
                Unit {unit.orderIndex}: {unit.title}
              </span>
            </Link>
          </div>
        </div>

        <div className="lesson-stage-title-row">
          <div>
            <h1 className="lesson-stage-heading">
              Unit {unit.orderIndex} · {lesson.title}
            </h1>
            <div className="lesson-stage-meta">
              <span className="badge badge-stage-prominent">{unit.stage} Stage</span>
              <span>
                {lesson.speakingMin} min speaking / {lesson.totalMin} min total
              </span>
            </div>
          </div>

          <div className="lesson-stage-right-pills">
            <span
              className="badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                fontSize: '14px',
                fontWeight: 800,
                background: stepTone.pillBgHex,
                border: `1.5px solid ${stepTone.pillBorderHex}`,
                color: stepTone.textHex,
              }}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{completedSteps.length} of 5 Steps Completed</span>
            </span>
          </div>
        </div>
      </header>

      {/* Connected 5-Step Lesson Track */}
      <div data-tour="lesson-stepper">
        <FiveStepStepper
          activeStep={activeStep}
          completedSteps={completedSteps}
          grammarChecked={grammarChecked}
          writingEvaluated={writingEvaluated}
          onSelectStep={handleSelectStep}
        />
      </div>

      {/* Sub-Beat Progressive Disclosure Coach */}
      <LessonStepProgressiveGuide
        studentId={studentId}
        hasZeroProgress={hasZeroProgress}
        lessonInitiallyUntouched={lessonInitiallyUntouched}
        activeStep={activeStep}
        step4ActiveTab={step4ActiveTab}
        warmupDone={warmupDone}
        conceptMastered={conceptMastered}
        guidedSpeakingDone={guidedSpeakingDone}
        grammarChecked={grammarChecked}
        writingEvaluated={writingEvaluated}
        milestoneAwarded={milestoneAwarded}
        urduSupport={urduSupport}
        onOpenFullTour={() => dispatchOpenContextualGuide({ restart: true })}
      />

      {/* Focused One-Beat-at-a-Time Stage Card */}
      <section
        ref={stepPanelRef}
        className="mualim-card lesson-stage-shell"
        data-tour="lesson-stage-shell"
        role="tabpanel"
        id={`lesson-panel-${activeStep}`}
        aria-labelledby={`lesson-tab-${activeStep}`}
        tabIndex={-1}
      >
        {activeStep === 0 ? (
          <QuickWarmUp
            unit={unit}
            lesson={lesson}
            urduSupport={urduSupport}
            coachRate={coachRate}
            warmupDone={warmupDone}
            onCompleteWarmUp={handleCompleteWarmUp}
          />
        ) : null}

        {activeStep === 1 ? (
          <ConceptExamples
            content={lesson.content}
            urduSupport={urduSupport}
            coachRate={coachRate}
            initialMastered={conceptMastered}
            activeBeatExternal={step2ActiveBeat}
            onActiveBeatChange={setStep2ActiveBeat}
            onConceptMasteryChange={handleConceptMasteryChange}
          />
        ) : null}

        {activeStep === 2 ? (
          <GuidedCountdown
            content={lesson.content}
            coachRate={coachRate}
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
            activeTabExternal={step4ActiveTab}
            onActiveTabChange={setStep4ActiveTab}
            onGrammarCompleted={({
              passed,
              score,
              answers: nextAnswers,
              completedSteps: serverSteps,
              xpAwarded,
              newTotalXp,
            }) => {
              setGrammarAnswers(nextAnswers);
              setGrammarScore(score);
              const nextGrammarPassed = grammarChecked || passed;
              setGrammarChecked(nextGrammarPassed);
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
              if (isStep4Complete(nextGrammarPassed, writingEvaluated)) {
                nextSteps.add(3);
              }
              setCompletedSteps(normalizeCompletedSteps(Array.from(nextSteps)));
            }}
            onWritingCompleted={({
              passed,
              draftText,
              feedbackText,
              completedSteps: serverSteps,
            }) => {
              setWritingDraft(draftText);
              const nextWritingPassed = writingEvaluated || passed;
              setWritingEvaluated(nextWritingPassed);
              setWritingFeedback(feedbackText);
              const nextSteps = new Set(
                serverSteps && serverSteps.length > 0
                  ? serverSteps
                  : completedSteps
              );
              if (isStep4Complete(grammarChecked, nextWritingPassed)) {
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

      {/* Persistent Contextual "Ask SpeakUp Coach" Bar */}
      <LessonCoachDock
        activeStep={activeStep}
        lesson={lesson}
        urduSupport={urduSupport}
        coachRate={coachRate}
        onChangeCoachRate={setCoachRate}
      />

      {/* Crisp Stage Transport Bar */}
      <div className="lesson-stage-transport" data-tour="lesson-transport">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={activeStep === 0}
          onClick={handlePreviousTransport}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="lesson-stage-counter mono">
          Step {activeStep + 1} of 5
        </div>

        {activeStep < 4 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleContinueTransport()}
          >
            <span>{continueLabel}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <div className="lesson-transport-actions">
            {nextLesson ? (
              <Link
                href={`/lessons/${nextLesson.id}`}
                className="btn btn-secondary"
              >
                <span>Next Lesson · L{nextLesson.orderIndex}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : null}
            <Link href={studioHref} className="btn btn-primary">
              <span>Go to Speaking Studio</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
