'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Lightbulb,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { IeltsListeningMasteryStudio } from '@/components/features/ielts/IeltsListeningMasteryStudio';
import { IeltsReadingMasteryStudio } from '@/components/features/ielts/IeltsReadingMasteryStudio';
import { IeltsSpeakingMasteryStudio } from '@/components/features/ielts/IeltsSpeakingMasteryStudio';
import { IeltsWritingMasteryStudio } from '@/components/features/ielts/IeltsWritingMasteryStudio';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import {
  recordIeltsStageCompletionAction,
  submitIeltsOrientationMasteryAction,
  submitIeltsRecallSprintAction,
  type SubmitIeltsOrientationMasteryResult,
  type SubmitIeltsRecallSprintResult,
} from '@/lib/ielts/actions';
import {
  computeIeltsLessonCompletionPct,
  computeIeltsWritingPaperBand,
  IELTS_FIVE_STAGES,
  normalizeIeltsCompletedStages,
  roundIeltsOverallBand,
} from '@/lib/ielts/band-math';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CoreSpiralBridgeTarget,
  IeltsAuthoredLessonEntry,
  IeltsCatalogLessonItem,
  IeltsDeliveryWave,
  IeltsLessonProgressRecord,
  IeltsModuleCode,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

interface IeltsLessonWorkspaceClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  moduleCode: IeltsModuleCode;
  moduleTitle: string;
  deliveryWave: IeltsDeliveryWave;
  slot: IeltsCatalogLessonItem;
  authoredLesson: IeltsAuthoredLessonEntry | null;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialProgress: IeltsLessonProgressRecord;
  initialStageIndex: number;
}

const BAND_SELECTOR_VALUES = [
  5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0,
] as const;

function formatTrackLabel(track: IeltsCatalogLessonItem['track']): string {
  if (track === 'academic') return 'Academic Track';
  if (track === 'general_training') return 'General Training Track';
  return 'Academic & General Training';
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function IeltsLessonWorkspaceClient({
  studentFirstName,
  initialUrduSupport,
  moduleCode,
  moduleTitle,
  deliveryWave,
  slot,
  authoredLesson,
  spiralBridgeLookup,
  initialProgress,
  initialStageIndex,
}: IeltsLessonWorkspaceClientProps) {
  const { showToast } = useToast();
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [localShowUrduModel, setLocalShowUrduModel] = useState(false);

  const [activeStageIndex, setActiveStageIndex] = useState<number>(
    Math.min(4, Math.max(0, initialStageIndex))
  );
  const stepperTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [completedStages, setCompletedStages] = useState<number[]>(() =>
    normalizeIeltsCompletedStages(initialProgress.completedStages)
  );
  const [stage1CheckChoice, setStage1CheckChoice] = useState<
    'shift' | 'trap' | null
  >(() =>
    normalizeIeltsCompletedStages(initialProgress.completedStages).includes(0)
      ? 'shift'
      : null
  );
  const [coreMicroCheckPassed, setCoreMicroCheckPassed] = useState<boolean>(
    initialProgress.coreMicroCheckPassed
  );
  const [selectedMicroChoice, setSelectedMicroChoice] = useState<
    'band6' | 'band8' | null
  >(initialProgress.coreMicroCheckPassed ? 'band8' : null);
  const hasClauseNoticing = Boolean(
    authoredLesson?.content.coreConcept.clauseTapNoticing
  );
  const initialStage3Done = normalizeIeltsCompletedStages(
    initialProgress.completedStages
  ).includes(2);
  const [noticingState, setNoticingState] = useState<{
    lessonId: string;
    selectedClauseId: string | null;
    unlocked: boolean;
    solved: boolean;
  }>({
    lessonId: slot.id,
    selectedClauseId: null,
    unlocked: initialStage3Done || initialProgress.coreMicroCheckPassed,
    solved: initialStage3Done || !hasClauseNoticing,
  });

  const activeSelectedClauseId =
    noticingState.lessonId === slot.id ? noticingState.selectedClauseId : null;
  const activeNoticingSolved =
    !hasClauseNoticing ||
    completedStages.includes(2) ||
    (noticingState.lessonId === slot.id && noticingState.solved);
  const activeNoticingUnlocked =
    (noticingState.lessonId === slot.id && noticingState.unlocked) ||
    activeNoticingSolved ||
    coreMicroCheckPassed;
  const isStage3FullyCompleted =
    coreMicroCheckPassed && (!hasClauseNoticing || activeNoticingSolved);
  const stage3TasksTotal = hasClauseNoticing ? 2 : 1;
  const stage3TasksDone =
    (coreMicroCheckPassed ? 1 : 0) +
    (hasClauseNoticing && activeNoticingSolved ? 1 : 0);

  const [isSavingStage, startSavingStage] = useTransition();

  // Stage 4: Live 9-Band & Task-2 Double-Weight Simulator state
  const [simListening, setSimListening] = useState<number>(7.0);
  const [simReading, setSimReading] = useState<number>(6.5);
  const [simTask1, setSimTask1] = useState<number>(6.0);
  const [simTask2, setSimTask2] = useState<number>(7.5);
  const [simSpeaking, setSimSpeaking] = useState<number>(7.0);

  // Stage 4: Orientation Readiness Check state
  const [masteryAnswers, setMasteryAnswers] = useState<Record<string, string>>(
    () => {
      const payloadAnswers = initialProgress.masteryPayload?.answers;
      if (
        payloadAnswers &&
        typeof payloadAnswers === 'object' &&
        !Array.isArray(payloadAnswers)
      ) {
        return payloadAnswers as Record<string, string>;
      }
      return {};
    }
  );
  const [masteryResult, setMasteryResult] =
    useState<SubmitIeltsOrientationMasteryResult | null>(null);
  const [isSubmittingMastery, startSubmittingMastery] = useTransition();

  // Stage 5: Closed-Book Timed Retrieval Sprint state
  const recallTimeLimitSec = authoredLesson?.content.recall.timeLimitSec ?? 90;
  const [isRecallSprintActive, setIsRecallSprintActive] = useState(false);
  const [recallSecondsLeft, setRecallSecondsLeft] =
    useState<number>(recallTimeLimitSec);
  const [recallTimedOut, setRecallTimedOut] = useState(false);
  const [recallAnswers, setRecallAnswers] = useState<Record<string, string>>(
    {}
  );
  const [recallResult, setRecallResult] =
    useState<SubmitIeltsRecallSprintResult | null>(null);
  const [recallPassed, setRecallPassed] = useState<boolean>(
    initialProgress.recallPassed
  );
  const [milestoneAwarded, setMilestoneAwarded] = useState<boolean>(
    initialProgress.milestoneAwarded
  );
  const [isSubmittingRecall, startSubmittingRecall] = useTransition();

  const recallAnswersRef = useRef<Record<string, string>>(recallAnswers);
  useEffect(() => {
    recallAnswersRef.current = recallAnswers;
  }, [recallAnswers]);

  useEffect(() => {
    const unsub = subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
    const unsubSignOut = subscribeLabSignOut(() => {
      stopSpeechPlayback();
      setNoticingState({
        lessonId: slot.id,
        selectedClauseId: null,
        unlocked: false,
        solved: !hasClauseNoticing,
      });
    });
    return () => {
      unsub();
      unsubSignOut();
      stopSpeechPlayback();
    };
  }, [hasClauseNoticing, slot.id]);

  useEffect(() => {
    stopSpeechPlayback();
  }, [activeStageIndex]);

  const handleSubmitRecall = useCallback(
    (answersToSubmit: Record<string, string>) => {
      if (!authoredLesson) return;
      startSubmittingRecall(async () => {
        const res = await submitIeltsRecallSprintAction({
          lessonId: slot.id,
          answers: answersToSubmit,
        });
        if (!res.ok) {
          showToast(
            res.error ?? 'Please answer every recall question before submitting.',
            'warn'
          );
          return;
        }
        setIsRecallSprintActive(false);
        setRecallResult(res);
        setCompletedStages(normalizeIeltsCompletedStages(res.completedStages));
        if (res.passed) {
          setRecallPassed(true);
        }
        if (res.milestoneAwarded) {
          setMilestoneAwarded(true);
        }
        if (res.xpAwarded > 0 || res.newTotalXp !== undefined) {
          dispatchFluencyXpUpdate({
            delta: res.xpAwarded,
            newTotalXp: res.newTotalXp,
          });
        }
        showToast(
          res.passed
            ? res.xpAwarded > 0
              ? `Closed-Book Recall Passed (${res.scorePct}%) · +${res.xpAwarded} Fluency XP!`
              : `Closed-Book Recall Passed (${res.scorePct}%)!`
            : `Recall Score: ${res.scorePct}% — Review the explanations and retry for 67%+.`,
          res.passed ? 'success' : 'warn'
        );
      });
    },
    [authoredLesson, showToast, slot.id]
  );

  // Countdown interval while Closed-Book Recall Sprint is actively running
  useEffect(() => {
    if (!isRecallSprintActive) return;

    const timerId = window.setInterval(() => {
      setRecallSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsRecallSprintActive(false);
          setRecallTimedOut(true);
          if (authoredLesson) {
            const totalItems = authoredLesson.content.recall.retrievalItems.length;
            const currentAnswers = recallAnswersRef.current;
            const answeredCount =
              authoredLesson.content.recall.retrievalItems.filter((item) =>
                Boolean(currentAnswers[item.id])
              ).length;
            if (answeredCount === totalItems) {
              handleSubmitRecall(currentAnswers);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [isRecallSprintActive, authoredLesson, handleSubmitRecall]);

  const writingSim = useMemo(
    () => computeIeltsWritingPaperBand(simTask1, simTask2),
    [simTask1, simTask2]
  );
  const overallSim = useMemo(
    () =>
      roundIeltsOverallBand([
        simListening,
        simReading,
        writingSim.writingBand,
        simSpeaking,
      ]),
    [simListening, simReading, writingSim.writingBand, simSpeaking]
  );

  const lessonPct = computeIeltsLessonCompletionPct(completedStages);
  const lessonTone = getProgressTone(lessonPct);
  const stepTone = getProgressTone(lessonPct);

  const highestMastered =
    completedStages.length > 0 ? Math.max(...completedStages) : 0;
  const progressAnchor = Math.max(activeStageIndex, highestMastered);
  const stepperProgressPct = Math.round((progressAnchor / 4) * 100);
  const stepperTone = getProgressTone(stepperProgressPct);

  const handleStepperKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    const count = IELTS_FIVE_STAGES.length;
    const isDisabled = (idx: number) => isRecallSprintActive && idx < 4;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      for (let step = 1; step <= count; step += 1) {
        const candidate = (currentIndex + step) % count;
        if (!isDisabled(candidate)) {
          nextIndex = candidate;
          break;
        }
      }
    } else if (event.key === 'ArrowLeft') {
      for (let step = 1; step <= count; step += 1) {
        const candidate = (currentIndex - step + count) % count;
        if (!isDisabled(candidate)) {
          nextIndex = candidate;
          break;
        }
      }
    } else if (event.key === 'Home') {
      for (let idx = 0; idx < count; idx += 1) {
        if (!isDisabled(idx)) {
          nextIndex = idx;
          break;
        }
      }
    } else if (event.key === 'End') {
      for (let idx = count - 1; idx >= 0; idx -= 1) {
        if (!isDisabled(idx)) {
          nextIndex = idx;
          break;
        }
      }
    }

    if (nextIndex === null || nextIndex === currentIndex) return;
    event.preventDefault();
    setActiveStageIndex(nextIndex);
    stepperTabRefs.current[nextIndex]?.focus();
  };

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  /* --------------------------------------------------------------------------
   * Branch A: Upcoming-Wave Blueprint Preview (!authoredLesson)
   * ------------------------------------------------------------------------ */
  if (!authoredLesson) {
    return (
      <div className="ielts-shell">
        <header className="lesson-stage-header">
          <div className="lesson-stage-top-links">
            <div className="lesson-stage-node-pills">
              <Link href="/ielts" className="lesson-node-link">
                <ArrowLeft size={13} aria-hidden="true" />
                <span>IELTS Studio · {moduleCode}</span>
              </Link>
            </div>
          </div>

          <div className="lesson-stage-title-row">
            <div>
              <h1 className="lesson-stage-heading">
                {moduleCode}-L{slot.orderIndex} · {slot.title}
              </h1>
              <div className="lesson-stage-meta">
                <span className="badge badge-stage-prominent">
                  {moduleTitle}
                </span>
                <span className="badge badge-neutral">
                  {formatTrackLabel(slot.track)}
                </span>
                <span>{slot.estimatedTotalMin} min total</span>
              </div>
            </div>

            <div className="lesson-stage-right-pills">
              <span className="badge badge-amber mono">
                Wave {deliveryWave} Preview
              </span>
            </div>
          </div>
        </header>

        <section className="mualim-card ielts-blueprint-preview-card">
          <div className="ielts-blueprint-preview-header">
            <span className="badge badge-gold">
              <GraduationCap size={14} aria-hidden="true" />
              <span>Upcoming Wave {deliveryWave} Blueprint Preview</span>
            </span>
            <span className="ielts-time-chip mono">
              <Clock size={13} aria-hidden="true" />
              <span>{slot.estimatedTotalMin} min total</span>
            </span>
          </div>

          <p className="ielts-blueprint-preview-sub">
            {moduleCode} — {moduleTitle}. Full interactive 5-Stage drills for
            this slot arrive in Delivery Wave {deliveryWave}. Meanwhile, your
            target rubric criteria, 5-Stage timing plan, and 1-click Spiral
            Foundation Bridges are live right now.
          </p>

          <div className="ielts-criteria-row">
            {slot.targetCriteria.map((crit) => (
              <span key={crit} className="ielts-criterion-chip mono">
                {crit.replace(/_/g, ' ')}
              </span>
            ))}
          </div>

          <div className="ielts-blueprint-timing-grid">
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">1. Overview</span>
              <strong className="mono">
                {slot.stageTimingPlan.overviewMin} min
              </strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">2. ELI5</span>
              <strong className="mono">{slot.stageTimingPlan.eli5Min} min</strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">3. Core Concept</span>
              <strong className="mono">
                {slot.stageTimingPlan.coreConceptMin} min
              </strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">4. Mastery</span>
              <strong className="mono">
                {slot.stageTimingPlan.masteryMin} min
              </strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">5. Recall</span>
              <strong className="mono">
                {slot.stageTimingPlan.recallMin} min
              </strong>
            </div>
          </div>

          <div className="ielts-spiral-bridges-wrap">
            <span className="ielts-spiral-label">
              1-Click Spiral Foundation Bridges (Strengthen Core Units First):
            </span>
            <div className="ielts-spiral-chips">
              {slot.spiralBridges.map((bridge) => (
                <Link
                  key={bridge.coreLessonId}
                  href={`/lessons/${bridge.coreLessonId}`}
                  className="ielts-spiral-chip"
                  title={bridge.prerequisiteSkillLabel}
                >
                  <span>{resolveBridgeLabel(bridge)}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div className="ielts-blueprint-preview-actions">
            <Link
              href="/ielts/lessons/ielts-m1-l1"
              className="btn btn-primary btn-sm"
            >
              <span>Open Live M1 Flagship Lesson →</span>
            </Link>
            <Link href="/ielts" className="btn btn-secondary btn-sm">
              <span>Back to IELTS Hub</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * Branch B: Full Authored 5-Stage IELTS Lesson Workspace
   * ------------------------------------------------------------------------ */
  const { content } = authoredLesson;
  const activeStageMeta =
    IELTS_FIVE_STAGES[activeStageIndex] ?? IELTS_FIVE_STAGES[0]!;
  const showUrduMentalModel = urduSupport || localShowUrduModel;
  const resolvedStage1Choice: 'shift' | 'trap' | null =
    completedStages.includes(0) ? 'shift' : stage1CheckChoice;

  // Deterministic option order for Stage 1 Strategy Micro-Check (charCode parity)
  const stage1IdParity =
    Array.from(slot.id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 2;
  const stage1MicroOptions =
    stage1IdParity === 0
      ? ([
          {
            kind: 'shift' as const,
            optionLabel: 'Option A',
            text: content.overview.band75TargetShift,
          },
          {
            kind: 'trap' as const,
            optionLabel: 'Option B',
            text: content.overview.band6CeilingTrap,
          },
        ] as const)
      : ([
          {
            kind: 'trap' as const,
            optionLabel: 'Option A',
            text: content.overview.band6CeilingTrap,
          },
          {
            kind: 'shift' as const,
            optionLabel: 'Option B',
            text: content.overview.band75TargetShift,
          },
        ] as const);

  // Deterministic option order for Stage 3 Micro-Check (zero SSR hydration mismatch)
  const microCheckOptions =
    slot.orderIndex % 2 === 0
      ? ([
          {
            key: 'band6' as const,
            text: content.coreConcept.microCheck.awkwardBand6Sentence,
          },
          {
            key: 'band8' as const,
            text: content.coreConcept.microCheck.naturalBand8Sentence,
          },
        ] as const)
      : ([
          {
            key: 'band8' as const,
            text: content.coreConcept.microCheck.naturalBand8Sentence,
          },
          {
            key: 'band6' as const,
            text: content.coreConcept.microCheck.awkwardBand6Sentence,
          },
        ] as const);

  const handleCompleteStageAndAdvance = (
    stageIndex: 0 | 1 | 2,
    nextStageIndex: number,
    extraCorePassed?: boolean
  ) => {
    startSavingStage(async () => {
      const res = await recordIeltsStageCompletionAction({
        lessonId: slot.id,
        stageIndex,
        coreMicroCheckPassed: extraCorePassed,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save stage progress.', 'warn');
        return;
      }
      setCompletedStages(normalizeIeltsCompletedStages(res.completedStages));
      if (res.coreMicroCheckPassed) {
        setCoreMicroCheckPassed(true);
      }
      setActiveStageIndex(nextStageIndex);
      showToast(
        `Stage ${stageIndex + 1} saved — moving to ${IELTS_FIVE_STAGES[nextStageIndex]?.label ?? 'next stage'}.`,
        'success'
      );
    });
  };

  const persistStage3IfComplete = (
    nextNoticingSolved: boolean,
    nextMicroPassed: boolean
  ) => {
    if (!nextMicroPassed || (hasClauseNoticing && !nextNoticingSolved)) {
      return;
    }
    startSavingStage(async () => {
      const res = await recordIeltsStageCompletionAction({
        lessonId: slot.id,
        stageIndex: 2,
        coreMicroCheckPassed: true,
      });
      if (res.ok) {
        setCompletedStages(normalizeIeltsCompletedStages(res.completedStages));
        showToast(
          'Stage 3 Core Concept 100% verified! Stage 4: Mastery is ready.',
          'success'
        );
      }
    });
  };

  const handleSelectMicroChoice = (choice: 'band6' | 'band8') => {
    setSelectedMicroChoice(choice);
    if (choice === 'band8') {
      setCoreMicroCheckPassed(true);
      if (hasClauseNoticing && !activeNoticingSolved) {
        showToast(
          'Band-8 Micro-Check passed! Now tap the ceiling-breaching clause above to complete Stage 3.',
          'warn'
        );
        return;
      }
      persistStage3IfComplete(activeNoticingSolved, true);
    }
  };

  const handleSubmitOrientationMastery = () => {
    startSubmittingMastery(async () => {
      const res = await submitIeltsOrientationMasteryAction({
        lessonId: slot.id,
        answers: masteryAnswers,
      });
      if (!res.ok) {
        showToast(
          res.error ?? 'Please answer every readiness question first.',
          'warn'
        );
        return;
      }
      setMasteryResult(res);
      setCompletedStages(normalizeIeltsCompletedStages(res.completedStages));
      showToast(
        res.passed
          ? `Stage 4 Mastery Passed (${res.score}/${res.total} · ${res.scorePct}%)!`
          : `Scored ${res.score}/${res.total} (${res.scorePct}%). Review the Spiral Repair Bridges and aim for 80%+.`,
        res.passed ? 'success' : 'warn'
      );
    });
  };

  const handleRetryMissedMastery = () => {
    if (!masteryResult) return;
    const missedSet = new Set(masteryResult.missedItemIds);
    setMasteryAnswers((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!missedSet.has(k)) {
          next[k] = v;
        }
      }
      return next;
    });
    setMasteryResult(null);
  };

  const handleStartRecallSprint = () => {
    setRecallAnswers({});
    setRecallResult(null);
    setRecallTimedOut(false);
    setRecallSecondsLeft(content.recall.timeLimitSec);
    setIsRecallSprintActive(true);
  };

  return (
    <div className="ielts-shell">
      {/* Unified "Units" Daylight Lesson Header */}
      <header className="lesson-stage-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link href="/ielts" className="lesson-node-link">
              <ArrowLeft size={13} aria-hidden="true" />
              <span>IELTS Studio · {moduleCode}</span>
            </Link>
          </div>
        </div>

        <div className="lesson-stage-title-row">
          <div>
            <h1 className="lesson-stage-heading">
              {moduleCode}-L{slot.orderIndex} · {slot.title}
            </h1>
            <div className="lesson-stage-meta">
              <span className="badge badge-stage-prominent">{moduleTitle}</span>
              <span className="badge badge-neutral">
                {formatTrackLabel(slot.track)}
              </span>
              <span>{slot.estimatedTotalMin} min total</span>
            </div>
          </div>

          <div className="lesson-stage-right-pills">
            <span
              className="badge"
              aria-label={`Lesson completion ${completedStages.length} of 5 stages`}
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
              <span>{completedStages.length} of 5 Stages Completed</span>
            </span>
          </div>
        </div>
      </header>

      {/* Connected Filament 5-Stage Orb Stepper */}
      <nav
        className="stepper stepper-connected ielts-connected-stepper"
        data-tour="ielts-five-stage-stepper"
        role="tablist"
        aria-label="IELTS 5-stage lesson progression"
        style={
          {
            '--stepper-progress': `${stepperProgressPct}%`,
            '--stepper-fill-color': stepperTone.ringStrokeHex,
          } as CSSProperties
        }
      >
        <div className="stepper-filament-track" aria-hidden="true">
          <div className="stepper-filament-fill" />
        </div>

        {IELTS_FIVE_STAGES.map((stage) => {
          const isActive = activeStageIndex === stage.index;
          const isDone = completedStages.includes(stage.index);
          const isLockedByRecall = isRecallSprintActive && stage.index < 4;

          return (
            <button
              key={stage.key}
              ref={(el) => {
                stepperTabRefs.current[stage.index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={isLockedByRecall}
              onClick={() => {
                if (!isLockedByRecall) {
                  setActiveStageIndex(stage.index);
                }
              }}
              onKeyDown={(event) => handleStepperKeyDown(event, stage.index)}
              className={`step-btn step-node-btn ${
                isActive ? 'active' : isDone ? 'done' : ''
              } ${isLockedByRecall ? 'is-locked' : ''}`}
              title={
                isLockedByRecall
                  ? 'Closed-Book Sprint Active — finish or submit Recall first'
                  : stage.description
              }
            >
              <div className="step-node-top">
                <span
                  className={`step-node-orb ${
                    isDone ? 'is-done' : isActive ? 'is-active' : ''
                  }`}
                  aria-hidden="true"
                >
                  {isLockedByRecall ? (
                    <Lock size={14} aria-hidden="true" />
                  ) : isDone ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    stage.index + 1
                  )}
                </span>
                <span className="step-num">
                  {isDone ? '✓ Done' : `Stage ${stage.index + 1}`}
                </span>
              </div>
              <span className="step-title">{stage.label}</span>
            </button>
          );
        })}
      </nav>

      {isRecallSprintActive ? (
        <div className="ielts-closed-book-lock-banner" role="status">
          <Lock size={15} aria-hidden="true" />
          <span>
            <strong>Closed-Book Sprint Active:</strong> Stages 1–4 notes are
            temporarily locked while the {content.recall.timeLimitSec}s
            retrieval clock runs.
          </span>
        </div>
      ) : null}

      {/* Live Stage Mastery Criteria Bar */}
      <div
        className="mualim-card ielts-mastery-criteria-bar"
        role="region"
        aria-label="IELTS stage mastery criteria"
      >
        <div className="ielts-mastery-criteria-row">
          <span className="ielts-mastery-criteria-label">
            Stage {activeStageMeta.index + 1}:{' '}
            <strong>{activeStageMeta.label}</strong> —{' '}
            {activeStageMeta.description}
          </span>
          <span
            className="mono ielts-mastery-criteria-pct"
            style={{ color: lessonTone.textHex }}
          >
            {activeStageIndex === 2 && !isStage3FullyCompleted
              ? `${stage3TasksDone}/${stage3TasksTotal} Tasks Verified · `
              : ''}
            {lessonPct}% Complete
          </span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="IELTS 5-stage lesson progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={lessonPct}
        >
          <div
            className={lessonTone.fillClass}
            style={{ width: lessonTone.barWidthCss }}
          />
        </div>
      </div>

      {/* =====================================================================
       * STAGE 1 — OVERVIEW
       * =================================================================== */}
      {activeStageIndex === 0 ? (
        <section
          className="mualim-card ielts-stage-panel"
          role="tabpanel"
          aria-label="Stage 1 Overview"
        >
          <div className="ielts-stage-panel-head">
            <div>
              <span className="badge badge-teal">Stage 1 of 5 · Overview</span>
              <h2 className="ielts-stage-title">
                Exam Weighting, Band 6.0 Trap &amp; Band 7.5+ Shift
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                speakEnglishText(
                  `Stage 1 Overview for ${studentFirstName}. ${content.overview.examPaperLabel}. Time budget: ${content.overview.timeBudgetLabel}. Band 6 trap: ${content.overview.band6CeilingTrap} Target shift: ${content.overview.band75TargetShift}`
                )
              }
            >
              <Volume2 size={15} aria-hidden="true" />
              <span>Hear Stage Briefing</span>
            </button>
          </div>

          <div className="ielts-kpi-grid">
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">Exam Paper</span>
              <strong className="ielts-kpi-value">
                {content.overview.examPaperLabel}
              </strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">Time Budget</span>
              <strong className="ielts-kpi-value">
                {content.overview.timeBudgetLabel}
              </strong>
            </div>
            <div className="ielts-kpi-tile">
              <span className="ielts-kpi-label">Score Weight</span>
              <strong className="ielts-kpi-value">
                {content.overview.scoreWeightLabel}
              </strong>
            </div>
          </div>

          <div className="ielts-criteria-row">
            {content.overview.targetCriteria.map((crit) => (
              <span key={crit} className="ielts-criterion-chip mono">
                {crit.replace(/_/g, ' ')}
              </span>
            ))}
          </div>

          <div className="ielts-contrast-grid">
            <div className="ielts-contrast-card is-trap">
              <div className="ielts-contrast-head">
                <AlertTriangle size={17} aria-hidden="true" />
                <h3>Band 6.0 Ceiling Trap</h3>
              </div>
              <p>{content.overview.band6CeilingTrap}</p>
            </div>

            <div className="ielts-contrast-card is-shift">
              <div className="ielts-contrast-head">
                <Sparkles size={17} aria-hidden="true" />
                <h3>Band 7.5+ Target Shift</h3>
              </div>
              <p>{content.overview.band75TargetShift}</p>
            </div>
          </div>

          <div
            className="ielts-overview-microcheck"
            role="group"
            aria-label="Stage 1 Band 7.5+ strategy check"
          >
            <div className="ielts-overview-microcheck-head">
              <span className="badge badge-teal">15-Sec Check</span>
              <h3>Quick Strategy Check: Spot the Band 7.5+ Move</h3>
            </div>

            <div className="ielts-overview-microcheck-grid">
              {stage1MicroOptions.map((opt) => {
                const isSelected = resolvedStage1Choice === opt.kind;
                const stateClass = isSelected
                  ? opt.kind === 'shift'
                    ? ' is-correct'
                    : ' is-wrong'
                  : '';
                return (
                  <button
                    key={opt.kind}
                    type="button"
                    data-strategy-kind={opt.kind}
                    aria-pressed={isSelected}
                    className={`ielts-overview-microcheck-btn${stateClass}`}
                    onClick={() => setStage1CheckChoice(opt.kind)}
                  >
                    <span className="ielts-overview-microcheck-tag mono">
                      {opt.optionLabel}
                    </span>
                    <span className="ielts-overview-microcheck-text">
                      {opt.text}
                    </span>
                  </button>
                );
              })}
            </div>

            {resolvedStage1Choice === 'trap' ? (
              <div
                className="ielts-overview-microcheck-feedback is-trap"
                role="status"
              >
                Not quite — that habit locks your score at the Band 6.0 ceiling.
                Tap the Band 7.5+ strategy move to lock it in.
              </div>
            ) : resolvedStage1Choice === 'shift' ? (
              <div
                className="ielts-overview-microcheck-feedback is-shift"
                role="status"
              >
                ✓ Band 7.5+ Strategy Move Locked In
              </div>
            ) : null}
          </div>

          <details
            className="ielts-overview-context-drawer ielts-spiral-bridges-wrap"
            data-tour="ielts-lesson-bridges"
          >
            <summary className="ielts-overview-drawer-summary">
              <span>
                Post-Unit-24 Scope &amp; {content.overview.spiralBridges.length}{' '}
                Core Unit Bridges
              </span>
            </summary>
            <div className="ielts-overview-drawer-body">
              <div className="ielts-scope-note-box">
                <strong>Post-Unit-24 Scope Note:</strong>{' '}
                {content.overview.postU24ScopeNote}
              </div>

              <div className="ielts-spiral-chips">
                {content.overview.spiralBridges.map((bridge) => (
                  <Link
                    key={bridge.coreLessonId}
                    href={`/lessons/${bridge.coreLessonId}`}
                    className="ielts-spiral-chip"
                    title={bridge.prerequisiteSkillLabel}
                  >
                    <span>{resolveBridgeLabel(bridge)}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </details>

          <div className="ielts-stage-footer">
            {resolvedStage1Choice !== 'shift' ? (
              <span className="ielts-stage-footer-hint">
                Select the Band 7.5+ move above to complete Stage 1
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSavingStage || resolvedStage1Choice !== 'shift'}
              onClick={() => handleCompleteStageAndAdvance(0, 1)}
            >
              <span>Mark Overview Understood &amp; Continue →</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* =====================================================================
       * STAGE 2 — ELI5
       * =================================================================== */}
      {activeStageIndex === 1 ? (
        <section
          className="mualim-card ielts-stage-panel"
          data-tour="ielts-eli5-card"
          role="tabpanel"
          aria-label="Stage 2 ELI5 Mental Model"
        >
          <div className="ielts-stage-panel-head">
            <div>
              <span className="badge badge-gold">Stage 2 of 5 · ELI5</span>
              <h2 className="ielts-stage-title">{content.eli5.analogyTitle}</h2>
            </div>

            <div className="ielts-stage-head-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  speakEnglishText(
                    `${content.eli5.analogyTitle}. ${content.eli5.everydayMentalModel} Key takeaway: ${content.eli5.oneLineTakeaway}`
                  )
                }
              >
                <Volume2 size={15} aria-hidden="true" />
                <span>Hear Analogy</span>
              </button>

              {!urduSupport ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLocalShowUrduModel((prev) => !prev)}
                >
                  {localShowUrduModel ? (
                    <>
                      <EyeOff size={15} aria-hidden="true" />
                      <span>Hide Urdu Mental Model</span>
                    </>
                  ) : (
                    <>
                      <Eye size={15} aria-hidden="true" />
                      <span>Show Urdu Mental Model</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          <div className="ielts-eli5-story-card">
            <div className="ielts-eli5-icon-badge" aria-hidden="true">
              <Lightbulb size={20} />
            </div>
            <p className="ielts-eli5-body">{content.eli5.everydayMentalModel}</p>
          </div>

          {showUrduMentalModel ? (
            <div className="ielts-urdu-model-box">
              <span className="ielts-urdu-model-label">
                Nastaliq Urdu Mental Model
              </span>
              <UrduGloss text={content.eli5.urduMentalModel} />
            </div>
          ) : null}

          <div className="ielts-takeaway-card">
            <span className="ielts-takeaway-kicker">One-Line Exam Rule</span>
            <p className="ielts-takeaway-text">
              {content.eli5.oneLineTakeaway}
            </p>
          </div>

          <div className="ielts-stage-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveStageIndex(0)}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Overview</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSavingStage}
              onClick={() => handleCompleteStageAndAdvance(1, 2)}
            >
              <span>Lock In Mental Model &amp; Continue →</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* =====================================================================
       * STAGE 3 — CORE CONCEPT
       * =================================================================== */}
      {activeStageIndex === 2 ? (
        <section
          className="mualim-card ielts-stage-panel"
          role="tabpanel"
          aria-label="Stage 3 Core Concept"
        >
          <div className="ielts-stage-panel-head">
            <div>
              <span className="badge badge-teal">
                Stage 3 of 5 · Core Concept
              </span>
              <h2 className="ielts-stage-title">
                {content.coreConcept.principleTitle}
              </h2>
            </div>
          </div>

          <p className="ielts-core-explanation">
            {content.coreConcept.explanation}
          </p>

          {/* Zero-Spoiler Clause-Tap Noticing Challenge */}
          {content.coreConcept.clauseTapNoticing ? (() => {
            const noticing = content.coreConcept.clauseTapNoticing;
            const selectedClause =
              noticing.clauses.find((c) => c.id === activeSelectedClauseId) ??
              null;
            return (
              <div
                className="ielts-microcheck-card"
                data-tour="ielts-clause-noticing"
                style={{ marginBottom: '16px' }}
              >
                <div
                  className="ielts-microcheck-head"
                  style={{
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <Sparkles size={17} aria-hidden="true" />
                    <h3>Zero-Spoiler Clause-Tap Noticing</h3>
                    <span className="ielts-criterion-chip mono">
                      {noticing.violatedCriterion.replace(/_/g, ' ')}
                    </span>
                  </div>
                  {!activeNoticingUnlocked ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setNoticingState((prev) => ({
                          lessonId: slot.id,
                          selectedClauseId:
                            prev.lessonId === slot.id
                              ? prev.selectedClauseId
                              : null,
                          unlocked: true,
                          solved: prev.lessonId === slot.id ? prev.solved : false,
                        }))
                      }
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>Reveal 3-Tier Specimen Ladder</span>
                    </button>
                  ) : (
                    <span className="badge badge-emerald">
                      3-Tier Ladder Unlocked
                    </span>
                  )}
                </div>

                <p className="ielts-microcheck-prompt">
                  {noticing.instruction}
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '10px',
                  }}
                >
                  {noticing.clauses.map((clause, idx) => {
                    const isSelected = activeSelectedClauseId === clause.id;
                    const isHit = isSelected && clause.isCeilingSlip;
                    const isMiss = isSelected && !clause.isCeilingSlip;
                    return (
                      <button
                        key={clause.id}
                        type="button"
                        aria-pressed={isSelected}
                        data-clause-slip={
                          clause.isCeilingSlip ? 'true' : 'false'
                        }
                        onClick={() => {
                          const nextSolved =
                            activeNoticingSolved || clause.isCeilingSlip;
                          setNoticingState({
                            lessonId: slot.id,
                            selectedClauseId: clause.id,
                            unlocked:
                              activeNoticingUnlocked || clause.isCeilingSlip,
                            solved: nextSolved,
                          });
                          if (clause.isCeilingSlip) {
                            persistStage3IfComplete(
                              nextSolved,
                              coreMicroCheckPassed
                            );
                          }
                        }}
                        className={`ielts-choice-card ${isSelected ? 'is-selected' : ''} ${isHit ? 'is-correct' : ''} ${isMiss ? 'is-wrong' : ''}`}
                        style={{
                          flex: '1 1 210px',
                          textAlign: 'left',
                          padding: '10px 12px',
                        }}
                      >
                        <span
                          className="mono"
                          style={{
                            fontSize: '0.72rem',
                            opacity: 0.75,
                            display: 'block',
                            marginBottom: '4px',
                          }}
                        >
                          Clause {idx + 1}
                        </span>
                        <span className="ielts-choice-text">
                          {clause.text}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedClause ? (
                  <div
                    className={`ielts-feedback-banner ${selectedClause.isCeilingSlip ? 'is-success' : 'is-warning'}`}
                    role={selectedClause.isCeilingSlip ? 'status' : 'alert'}
                    style={{ marginTop: '12px' }}
                  >
                    {selectedClause.isCeilingSlip ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} aria-hidden="true" />
                    )}
                    <div>
                      <strong>
                        {selectedClause.isCeilingSlip
                          ? 'Rubric Ceiling Breach Pinpointed:'
                          : 'Keep Scanning This Attempt:'}
                      </strong>{' '}
                      {selectedClause.diagnosticFeedback}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })() : null}

          {/* Three-Tier Band 6 -> Band 7.0 Plateau -> Band 8.0+ Specimen Ladder */}
          <div
            className="ielts-contrast-grid"
            style={
              activeNoticingUnlocked && content.coreConcept.band7CeilingSpecimen
                ? {
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  }
                : undefined
            }
          >
            <article className="ielts-contrast-card is-trap">
              <div className="ielts-contrast-head">
                <XCircle size={17} aria-hidden="true" />
                <h3>{content.coreConcept.band6Specimen.label}</h3>
              </div>
              <blockquote className="ielts-specimen-quote">
                &ldquo;{content.coreConcept.band6Specimen.excerpt}&rdquo;
              </blockquote>
              <p className="ielts-specimen-note">
                <strong>Why this stalls at Band 6.0:</strong>{' '}
                {content.coreConcept.band6Specimen.weaknessSummary}
              </p>
            </article>

            {!activeNoticingUnlocked && content.coreConcept.clauseTapNoticing ? (
              <article
                className="ielts-contrast-card is-shift"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                <div className="ielts-contrast-head">
                  <Lock size={17} aria-hidden="true" />
                  <h3>Band 7.0 Plateau &amp; Band 8.0+ Specimens Veiled</h3>
                </div>
                <p className="ielts-specimen-note">
                  Tap the rubric-breaching clause in the challenge above to
                  diagnose the Band 6.0 ceiling yourself first — then inspect
                  the Band 7.0 Plateau and Band 8.0+ upgrades side by side.
                </p>
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setNoticingState((prev) => ({
                        lessonId: slot.id,
                        selectedClauseId: activeSelectedClauseId,
                        unlocked: true,
                        solved: prev.lessonId === slot.id ? prev.solved : false,
                      }))
                    }
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>Reveal 3-Tier Specimen Ladder</span>
                  </button>
                </div>
              </article>
            ) : (
              <>
                {content.coreConcept.band7CeilingSpecimen ? (
                  <article
                    className="ielts-contrast-card"
                    style={{
                      borderColor: '#D97706',
                      background: '#FFFBEB',
                    }}
                  >
                    <div
                      className="ielts-contrast-head"
                      style={{ color: '#92400E' }}
                    >
                      <AlertTriangle size={17} aria-hidden="true" />
                      <h3>{content.coreConcept.band7CeilingSpecimen.label}</h3>
                    </div>
                    <blockquote className="ielts-specimen-quote">
                      &ldquo;
                      {content.coreConcept.band7CeilingSpecimen.excerpt}&rdquo;
                    </blockquote>
                    <p className="ielts-specimen-note">
                      <strong>Why this plateaus at Band 7.0:</strong>{' '}
                      {content.coreConcept.band7CeilingSpecimen.plateauNote}
                    </p>
                  </article>
                ) : null}

                <article className="ielts-contrast-card is-shift">
                  <div className="ielts-contrast-head">
                    <CheckCircle2 size={17} aria-hidden="true" />
                    <h3>{content.coreConcept.band8Specimen.label}</h3>
                  </div>
                  <blockquote className="ielts-specimen-quote">
                    &ldquo;{content.coreConcept.band8Specimen.excerpt}&rdquo;
                  </blockquote>
                  <p className="ielts-specimen-note">
                    <strong>Why this earns Band 8.0:</strong>{' '}
                    {content.coreConcept.band8Specimen.strengthSummary}
                  </p>
                </article>
              </>
            )}
          </div>

          {/* Criterion Annotations */}
          <div className="ielts-subblock">
            <h3 className="ielts-subblock-title">Examiner Rubric Breakdown</h3>
            <div className="ielts-annotations-grid">
              {content.coreConcept.criterionAnnotations.map((ann, idx) => (
                <div
                  key={`${ann.criterion}-${idx}`}
                  className="ielts-annotation-card"
                >
                  <span className="ielts-criterion-chip mono">
                    {ann.criterion.replace(/_/g, ' ')}
                  </span>
                  <p>{ann.note}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Numbered Trap Elimination Steps */}
          <div className="ielts-subblock">
            <h3 className="ielts-subblock-title">
              Step-by-Step Trap Elimination Protocol
            </h3>
            <ol className="ielts-steps-list">
              {content.coreConcept.trapEliminationSteps.map((step, idx) => (
                <li key={idx} className="ielts-steps-list-item">
                  <span className="ielts-steps-list-num mono">{idx + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Interactive Band-6 -> Band-8 Micro-Check */}
          <div className="ielts-microcheck-card">
            <div className="ielts-microcheck-head">
              <Target size={17} aria-hidden="true" />
              <h3>Band-6 → Band-8 Micro-Check</h3>
            </div>
            <p className="ielts-microcheck-prompt">
              {content.coreConcept.microCheck.prompt}
            </p>

            <div className="ielts-microcheck-options">
              {microCheckOptions.map((opt) => {
                const isSelected = selectedMicroChoice === opt.key;
                const isCorrectHighlight =
                  isSelected && opt.key === 'band8';
                const isWrongHighlight = isSelected && opt.key === 'band6';

                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectMicroChoice(opt.key)}
                    className={`ielts-choice-card ${isSelected ? 'is-selected' : ''} ${isCorrectHighlight ? 'is-correct' : ''} ${isWrongHighlight ? 'is-wrong' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <span className="ielts-choice-text">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {selectedMicroChoice === 'band6' ? (
              <div className="ielts-feedback-banner is-warning" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <div>
                  <strong>Band 6.0 Trap Selected:</strong>{' '}
                  {content.coreConcept.microCheck.why} Try selecting the
                  Band-8 option to unlock Stage 4.
                </div>
              </div>
            ) : null}

            {coreMicroCheckPassed ? (
              <div className="ielts-feedback-banner is-success" role="status">
                <CheckCircle2 size={16} aria-hidden="true" />
                <div>
                  <strong>Band 8.0 Precision Verified!</strong>{' '}
                  {content.coreConcept.microCheck.why}
                </div>
              </div>
            ) : null}
          </div>

          <div className="ielts-stage-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveStageIndex(1)}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to ELI5</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!isStage3FullyCompleted || isSavingStage}
              onClick={() => handleCompleteStageAndAdvance(2, 3, true)}
            >
              <span>Continue to Stage 4: Mastery →</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* =====================================================================
       * STAGE 4 — MASTERY
       * =================================================================== */}
      {activeStageIndex === 3 ? (
        <section
          className="mualim-card ielts-stage-panel"
          data-tour="ielts-mastery-stage"
          role="tabpanel"
          aria-label="Stage 4 Mastery Simulation"
        >
          <div className="ielts-stage-panel-head">
            <div>
              <span className="badge badge-emerald">
                Stage 4 of 5 · Mastery
              </span>
              <h2 className="ielts-stage-title">
                {content.mastery.kind === 'reading'
                  ? 'Split-Pane Reading Simulation & Proof-Span Evidence Audit'
                  : content.mastery.kind === 'writing_task1'
                    ? 'Writing Task 1 Visual Report Workstation (TA · CC · LR · GRA)'
                    : content.mastery.kind === 'writing_task2'
                      ? 'Writing Task 2 Essay Workstation (TR · CC · LR · GRA)'
                      : content.mastery.kind === 'listening'
                        ? 'Single-Play Listening Lab & Distractor Audit'
                        : content.mastery.kind === 'speaking'
                          ? 'IELTS Speaking Examiner Studio (FC · LR · GRA · P)'
                          : 'Exam Mechanics Simulator & Readiness Check'}
              </h2>
            </div>
          </div>

          {content.mastery.kind === 'orientation' ? (
            <>
              {/* 1. Live IELTS 9-Band & Task-2 Double-Weight Simulator */}
              <div className="ielts-simulator-card">
                <div className="ielts-simulator-head">
                  <div className="ielts-simulator-title-row">
                    <Calculator size={18} aria-hidden="true" />
                    <h3>Live IELTS 9-Band &amp; Task-2 Double-Weight Simulator</h3>
                  </div>
                  <p className="ielts-simulator-sub">
                    Adjust all 4 papers (including Writing Task 1 vs. Task 2
                    2:1 weighting) to see official .25 / .75 half-band rounding
                    in real time.
                  </p>
                </div>

                <div className="ielts-simulator-controls">
                  <label className="ielts-sim-field">
                    <span>Listening</span>
                    <select
                      value={simListening}
                      onChange={(e) => setSimListening(Number(e.target.value))}
                      className="ielts-sim-select mono"
                    >
                      {BAND_SELECTOR_VALUES.map((v) => (
                        <option key={v} value={v}>
                          Band {v.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ielts-sim-field">
                    <span>Reading</span>
                    <select
                      value={simReading}
                      onChange={(e) => setSimReading(Number(e.target.value))}
                      className="ielts-sim-select mono"
                    >
                      {BAND_SELECTOR_VALUES.map((v) => (
                        <option key={v} value={v}>
                          Band {v.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ielts-sim-field">
                    <span>Writing Task 1 (1/3)</span>
                    <select
                      value={simTask1}
                      onChange={(e) => setSimTask1(Number(e.target.value))}
                      className="ielts-sim-select mono"
                    >
                      {BAND_SELECTOR_VALUES.map((v) => (
                        <option key={v} value={v}>
                          Band {v.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ielts-sim-field">
                    <span>Writing Task 2 (2/3)</span>
                    <select
                      value={simTask2}
                      onChange={(e) => setSimTask2(Number(e.target.value))}
                      className="ielts-sim-select mono"
                    >
                      {BAND_SELECTOR_VALUES.map((v) => (
                        <option key={v} value={v}>
                          Band {v.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ielts-sim-field">
                    <span>Speaking</span>
                    <select
                      value={simSpeaking}
                      onChange={(e) => setSimSpeaking(Number(e.target.value))}
                      className="ielts-sim-select mono"
                    >
                      {BAND_SELECTOR_VALUES.map((v) => (
                        <option key={v} value={v}>
                          Band {v.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="ielts-simulator-results">
                  <div className="ielts-sim-metric">
                    <span className="ielts-kpi-label">
                      Writing Paper (Task 1 + 2×Task 2) ÷ 3
                    </span>
                    <strong className="mono">
                      Band {writingSim.writingBand.toFixed(1)}{' '}
                      <small>(raw {writingSim.weightedRaw.toFixed(2)})</small>
                    </strong>
                  </div>

                  <div className="ielts-sim-metric">
                    <span className="ielts-kpi-label">4-Paper Raw Mean</span>
                    <strong className="mono">
                      {overallSim.rawMean.toFixed(3)}
                    </strong>
                  </div>

                  <div className="ielts-sim-metric is-highlight">
                    <span className="ielts-kpi-label">
                      Official Rounded Overall Band
                    </span>
                    <strong className="mono ielts-sim-overall-val">
                      Band {overallSim.overallBand.toFixed(1)}
                    </strong>
                    <small>
                      {overallSim.overallBand >= 9
                        ? 'Maximum IELTS band achieved'
                        : `Needs +${overallSim.nextHalfBandGap.toFixed(3)} raw mean to cross the next .25/.75 threshold`}
                    </small>
                  </div>
                </div>
              </div>

              {/* 2. 5-Question Orientation Readiness Check */}
              <div className="ielts-subblock">
                <div className="ielts-subblock-head-row">
                  <h3 className="ielts-subblock-title">
                    5-Question Orientation Readiness Check (80% / 4 of 5 to
                    Pass)
                  </h3>
                  <span className="badge badge-neutral mono">
                    {
                      content.mastery.triageItems.filter((item) =>
                        Boolean(masteryAnswers[item.id])
                      ).length
                    }
                    /{content.mastery.triageItems.length} Answered
                  </span>
                </div>

                <div className="ielts-questions-stack">
                  {content.mastery.triageItems.map((item, idx) => {
                    const selected = masteryAnswers[item.id];
                    const isMissed =
                      masteryResult?.missedItemIds.includes(item.id) ?? false;
                    const isCorrect =
                      Boolean(masteryResult) && !isMissed;
                    const repairBridge =
                      masteryResult?.repairBridgesByItemId[item.id] ??
                      item.fallbackBridge;

                    return (
                      <article
                        key={item.id}
                        className={`ielts-question-card ${
                          isCorrect
                            ? 'is-correct'
                            : isMissed
                              ? 'is-missed'
                              : ''
                        }`}
                      >
                        <div className="ielts-question-head">
                          <span className="badge badge-teal mono">
                            Q{idx + 1} · {item.skill.toUpperCase()}
                          </span>
                          {isCorrect ? (
                            <span className="badge badge-emerald">
                              Correct ✓
                            </span>
                          ) : isMissed ? (
                            <span className="badge badge-amber">
                              Needs Spiral Repair
                            </span>
                          ) : null}
                        </div>

                        <p className="ielts-question-prompt">{item.prompt}</p>

                        <div className="ielts-options-list">
                          {item.options.map((opt) => {
                            const isPicked = selected === opt;
                            const isOfficialAnswer =
                              Boolean(masteryResult) &&
                              masteryResult?.correctByItemId[item.id] === opt;

                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setMasteryAnswers((prev) => ({
                                    ...prev,
                                    [item.id]: opt,
                                  }))
                                }
                                className={`ielts-option-btn ${isPicked ? 'is-selected' : ''} ${isOfficialAnswer ? 'is-official' : ''}`}
                                aria-pressed={isPicked}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {masteryResult ? (
                          <div className="ielts-question-explanation">
                            <p>{item.explanation}</p>
                            {isMissed ? (
                              <div className="ielts-repair-bridge-card">
                                <span className="ielts-repair-bridge-tag">
                                  Just-in-Time Spiral Repair Bridge
                                </span>
                                <Link
                                  href={`/lessons/${repairBridge.coreLessonId}`}
                                  className="ielts-spiral-chip"
                                >
                                  <span>
                                    Repair Foundation:{' '}
                                    {resolveBridgeLabel(repairBridge)} →
                                  </span>
                                </Link>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>

                {masteryResult ? (
                  <div
                    className={`ielts-feedback-banner ${masteryResult.passed ? 'is-success' : 'is-warning'}`}
                    role="status"
                  >
                    {masteryResult.passed ? (
                      <ShieldCheck size={18} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={18} aria-hidden="true" />
                    )}
                    <div>
                      <strong>
                        Readiness Score: {masteryResult.score}/
                        {masteryResult.total} ({masteryResult.scorePct}%)
                      </strong>{' '}
                      —{' '}
                      {masteryResult.passed
                        ? 'Stage 4 Mastery Verified! Proceed to Stage 5: Closed-Book Recall.'
                        : '80% (4 of 5) is required to pass Stage 4. Use the highlighted Spiral Repair Bridges above and retry your missed questions.'}
                    </div>
                  </div>
                ) : null}

                <div className="ielts-stage-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setActiveStageIndex(2)}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back to Core Concept</span>
                  </button>

                  <div className="ielts-stage-footer-right">
                    {masteryResult && !masteryResult.passed ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleRetryMissedMastery}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>Retry Missed Questions</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isSubmittingMastery}
                      onClick={handleSubmitOrientationMastery}
                    >
                      <span>
                        {isSubmittingMastery
                          ? 'Checking Readiness…'
                          : 'Check Readiness Answers'}
                      </span>
                    </button>

                    {completedStages.includes(3) || masteryResult?.passed ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setActiveStageIndex(4)}
                      >
                        <span>Continue to Stage 5: Recall →</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </>
          ) : content.mastery.kind === 'reading' ? (
            <IeltsReadingMasteryStudio
              lessonId={slot.id}
              track={slot.track}
              urduSupport={urduSupport}
              mastery={content.mastery}
              spiralBridges={content.overview.spiralBridges}
              spiralBridgeLookup={spiralBridgeLookup}
              initialPayload={initialProgress.masteryPayload}
              isStageCompleted={completedStages.includes(3)}
              onBackToCore={() => setActiveStageIndex(2)}
              onMasterySaved={(stages) =>
                setCompletedStages(normalizeIeltsCompletedStages(stages))
              }
              onAdvanceToRecall={() => setActiveStageIndex(4)}
            />
          ) : content.mastery.kind === 'writing_task1' ||
            content.mastery.kind === 'writing_task2' ? (
            <IeltsWritingMasteryStudio
              lessonId={slot.id}
              urduSupport={urduSupport}
              mastery={content.mastery}
              spiralBridges={content.overview.spiralBridges}
              spiralBridgeLookup={spiralBridgeLookup}
              initialPayload={initialProgress.masteryPayload}
              isStageCompleted={completedStages.includes(3)}
              onBackToCore={() => setActiveStageIndex(2)}
              onMasterySaved={(stages) =>
                setCompletedStages(normalizeIeltsCompletedStages(stages))
              }
              onAdvanceToRecall={() => setActiveStageIndex(4)}
            />
          ) : content.mastery.kind === 'listening' ? (
            <IeltsListeningMasteryStudio
              lessonId={slot.id}
              urduSupport={urduSupport}
              mastery={content.mastery}
              spiralBridges={content.overview.spiralBridges}
              spiralBridgeLookup={spiralBridgeLookup}
              initialPayload={initialProgress.masteryPayload}
              isStageCompleted={completedStages.includes(3)}
              onBackToCore={() => setActiveStageIndex(2)}
              onMasterySaved={(stages) =>
                setCompletedStages(normalizeIeltsCompletedStages(stages))
              }
              onAdvanceToRecall={() => setActiveStageIndex(4)}
            />
          ) : (
            <IeltsSpeakingMasteryStudio
              lessonId={slot.id}
              urduSupport={urduSupport}
              mastery={content.mastery}
              spiralBridges={content.overview.spiralBridges}
              spiralBridgeLookup={spiralBridgeLookup}
              initialPayload={initialProgress.masteryPayload}
              isStageCompleted={completedStages.includes(3)}
              onBackToCore={() => setActiveStageIndex(2)}
              onMasterySaved={(stages) =>
                setCompletedStages(normalizeIeltsCompletedStages(stages))
              }
              onAdvanceToRecall={() => setActiveStageIndex(4)}
            />
          )}
        </section>
      ) : null}

      {/* =====================================================================
       * STAGE 5 — CLOSED-BOOK RECALL
       * =================================================================== */}
      {activeStageIndex === 4 ? (
        <section
          className="mualim-card ielts-stage-panel"
          data-tour="ielts-recall-stage"
          role="tabpanel"
          aria-label="Stage 5 Closed-Book Recall Sprint"
        >
          <div className="ielts-stage-panel-head">
            <div>
              <span className="badge badge-gold">
                Stage 5 of 5 · Closed-Book Recall
              </span>
              <h2 className="ielts-stage-title">
                {content.recall.sprintTitle}
              </h2>
            </div>

            {isRecallSprintActive ? (
              <div
                className={`ielts-countdown-pill mono ${recallSecondsLeft <= 20 ? 'is-urgent' : ''}`}
                role="timer"
                aria-live="polite"
              >
                <Timer size={16} aria-hidden="true" />
                <span>{formatCountdown(recallSecondsLeft)}</span>
              </div>
            ) : null}
          </div>

          {!isRecallSprintActive && !recallResult && !recallPassed ? (
            <div className="ielts-recall-intro-card">
              <div className="ielts-recall-intro-icon" aria-hidden="true">
                <Lock size={22} />
              </div>
              <h3>Closed-Book Retrieval Rules</h3>
              <p>
                Stages 1–4 notes lock while the{' '}
                <strong>{content.recall.timeLimitSec}s</strong> sprint clock
                runs. Score at least <strong>67%</strong> to verify retention,
                schedule any missed concepts into your Error-Genome Spaced Vault
                (1d → 3d → 7d → 14d), and unlock your{' '}
                <strong>+40 Fluency XP Milestone</strong> once all 5 stages are
                complete.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStartRecallSprint}
              >
                <Timer size={16} aria-hidden="true" />
                <span>Start Closed-Book Recall Sprint</span>
              </button>
            </div>
          ) : (
            <>
              {recallTimedOut && !recallResult ? (
                <div className="ielts-feedback-banner is-warning" role="alert">
                  <Clock size={16} aria-hidden="true" />
                  <div>
                    <strong>Sprint Timer Ended:</strong> Finish selecting any
                    unanswered items and click Submit Closed-Book Recall to
                    record your score.
                  </div>
                </div>
              ) : null}

              <div className="ielts-questions-stack">
                {content.recall.retrievalItems.map((item, idx) => {
                  const selected = recallAnswers[item.id];
                  const isMissed =
                    recallResult?.missedItemIds.includes(item.id) ?? false;
                  const isCorrect = Boolean(recallResult) && !isMissed;

                  return (
                    <article
                      key={item.id}
                      className={`ielts-question-card ${
                        isCorrect
                          ? 'is-correct'
                          : isMissed
                            ? 'is-missed'
                            : ''
                      }`}
                    >
                      <div className="ielts-question-head">
                        <span className="badge badge-gold mono">
                          Recall {idx + 1} of{' '}
                          {content.recall.retrievalItems.length}
                        </span>
                        {isCorrect ? (
                          <span className="badge badge-emerald">
                            Retrieved ✓
                          </span>
                        ) : isMissed ? (
                          <span className="badge badge-amber">
                            Queued in Spaced Vault
                          </span>
                        ) : null}
                      </div>

                      <p className="ielts-question-prompt">{item.prompt}</p>

                      {item.options && item.options.length > 0 ? (
                        <div className="ielts-options-list">
                          {item.options.map((opt) => {
                            const isPicked = selected === opt;
                            const isOfficial =
                              Boolean(recallResult) &&
                              recallResult?.correctByItemId[item.id] === opt;

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={Boolean(recallResult)}
                                onClick={() =>
                                  setRecallAnswers((prev) => ({
                                    ...prev,
                                    [item.id]: opt,
                                  }))
                                }
                                className={`ielts-option-btn ${isPicked ? 'is-selected' : ''} ${isOfficial ? 'is-official' : ''}`}
                                aria-pressed={isPicked}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}

                      {recallResult ? (
                        <div className="ielts-question-explanation">
                          <p>{item.explanation}</p>
                          {item.expectedKeyPoints.length > 0 ? (
                            <div className="ielts-keypoints-row">
                              <span className="ielts-keypoints-label">
                                Key Recall Anchors:
                              </span>
                              {item.expectedKeyPoints.map((kp) => (
                                <span
                                  key={kp}
                                  className="ielts-criterion-chip"
                                >
                                  {kp}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {recallResult ? (
                <div className="ielts-recall-summary-box">
                  <div
                    className={`ielts-feedback-banner ${recallResult.passed ? 'is-success' : 'is-warning'}`}
                    role="status"
                  >
                    {recallResult.passed ? (
                      <Award size={18} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={18} aria-hidden="true" />
                    )}
                    <div>
                      <strong>
                        Recall Sprint Score: {recallResult.score}/
                        {recallResult.total} ({recallResult.scorePct}%)
                      </strong>{' '}
                      —{' '}
                      {recallResult.passed
                        ? 'Closed-book retention verified (67%+ threshold cleared).'
                        : 'Score at least 67% to pass Stage 5. Review the anchors above and retry.'}
                    </div>
                  </div>

                  {milestoneAwarded || completedStages.length === 5 ? (
                    <div className="ielts-milestone-pill">
                      <Award size={16} aria-hidden="true" />
                      <span>
                        +40 Fluency XP Milestone Unlocked · All 5 Stages
                        Mastered
                      </span>
                    </div>
                  ) : null}

                  <div className="ielts-vault-tags-row">
                    <span className="ielts-vault-label">
                      Error-Genome Spaced Vault (
                      {content.recall.spacedIntervalsDays.join('d → ')}d):
                    </span>
                    {content.recall.errorGenomeTags.map((tag) => (
                      <span key={tag} className="badge badge-neutral mono">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="ielts-stage-footer">
                {!recallResult ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isSubmittingRecall}
                    onClick={() => handleSubmitRecall(recallAnswers)}
                  >
                    <span>
                      {isSubmittingRecall
                        ? 'Grading Recall Sprint…'
                        : 'Submit Closed-Book Recall'}
                    </span>
                  </button>
                ) : (
                  <div className="ielts-stage-footer-right">
                    {!recallResult.passed ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleStartRecallSprint}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>Retry Recall Sprint</span>
                      </button>
                    ) : null}

                    <Link href="/ielts" className="btn btn-primary">
                      <span>Return to IELTS Studio →</span>
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
