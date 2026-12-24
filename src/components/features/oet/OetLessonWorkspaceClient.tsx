'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { OetCaseNoteWritingStudio } from '@/components/features/oet/OetCaseNoteWritingStudio';
import { OetClinicalRolePlayStudio } from '@/components/features/oet/OetClinicalRolePlayStudio';
import { OetConsultationListeningStudio } from '@/components/features/oet/OetConsultationListeningStudio';
import { OetExpeditiousReadingStudio } from '@/components/features/oet/OetExpeditiousReadingStudio';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  dispatchFluencyXpUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import {
  recordOetStageCompletionAction,
  submitOetOrientationMasteryAction,
  submitOetRecallSprintAction,
  type SubmitOetRecallSprintResult,
} from '@/lib/oet/actions';
import {
  computeOetLessonCompletionPct,
  mapOetScoreToGrade,
  normalizeOetCompletedStages,
  OET_FIVE_STAGES,
} from '@/lib/oet/score-math';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CoreSpiralBridgeTarget,
  OetActiveProfession,
  OetAuthoredLessonEntry,
  OetLessonCatalogItem,
  OetLessonProgressRecord,
  OetModuleCode,
  OetRegulatorId,
} from '@/types/oet';

interface OetLessonWorkspaceClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  initialProfession: OetActiveProfession;
  targetRegulator: OetRegulatorId;
  moduleCode: OetModuleCode;
  moduleTitle: string;
  slot: OetLessonCatalogItem;
  authoredLesson: OetAuthoredLessonEntry | null;
  nextLessonId: string | null;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialProgress: OetLessonProgressRecord;
  initialStageIndex: number;
}

export function OetLessonWorkspaceClient({
  studentFirstName,
  initialUrduSupport,
  initialProfession,
  targetRegulator,
  moduleCode,
  moduleTitle,
  slot,
  authoredLesson,
  nextLessonId,
  spiralBridgeLookup,
  initialProgress,
  initialStageIndex,
}: OetLessonWorkspaceClientProps) {
  void studentFirstName;
  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialProfession);
  const [activeStage, setActiveStage] = useState<number>(initialStageIndex);
  const stepperTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [completedStages, setCompletedStages] = useState<number[]>(
    normalizeOetCompletedStages(initialProgress.completedStages)
  );

  // Stage 1: Ward Briefing Strategy Micro-Check
  const [briefingPick, setBriefingPick] = useState<'trap' | 'shift' | null>(
    initialProgress.completedStages.includes(0) ? 'shift' : null
  );

  // Stage 2: Pragmatic Shift Verification
  const [pragmaticPick, setPragmaticPick] = useState<string>(
    initialProgress.completedStages.includes(1) && authoredLesson
      ? authoredLesson.content.pragmaticShift.verificationCheck.correctAnswer
      : ''
  );

  // Stage 3: Triage Sprint picks
  const [triagePicks, setTriagePicks] = useState<Record<string, string>>({});
  const [triageChecked, setTriageChecked] = useState(
    initialProgress.completedStages.includes(2)
  );

  // Stage 4: Clinical Studio scenario answers
  const [studioAnswers, setStudioAnswers] = useState<Record<string, string>>(
    {}
  );
  const [studioResult, setStudioResult] = useState<{
    scorePct: number;
    estimatedScaledScore: number;
    passed: boolean;
  } | null>(
    initialProgress.masteryPassed && initialProgress.masteryScorePct !== null
      ? {
          scorePct: initialProgress.masteryScorePct,
          estimatedScaledScore: initialProgress.estimatedScaledScore ?? 360,
          passed: true,
        }
      : null
  );

  // Stage 5: Genome Recall 90-second timer & results
  const recallTargetSec =
    authoredLesson?.content.genomeRecall.targetSeconds ?? 90;
  const [recallStarted, setRecallStarted] = useState(false);
  const [recallSecondsLeft, setRecallSecondsLeft] =
    useState<number>(recallTargetSec);
  const [recallAnswers, setRecallAnswers] = useState<Record<string, string>>(
    {}
  );
  const [recallResult, setRecallResult] =
    useState<SubmitOetRecallSprintResult | null>(null);

  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  useEffect(() => {
    if (!recallStarted || recallResult) return;
    const id = window.setInterval(() => {
      setRecallSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [recallStarted, recallResult]);

  useEffect(() => {
    return () => {
      stopSpeechPlayback();
    };
  }, []);

  const completionPct = useMemo(
    () => computeOetLessonCompletionPct(completedStages),
    [completedStages]
  );
  const stepTone = getProgressTone(completionPct);
  const highestMastered =
    completedStages.length > 0 ? Math.max(...completedStages) : 0;
  const progressAnchor = Math.max(activeStage, highestMastered);
  const stepperProgressPct = Math.round((progressAnchor / 4) * 100);
  const stepperTone = getProgressTone(stepperProgressPct);

  function goToStage(nextIdx: number) {
    stopSpeechPlayback();
    const clamped = Math.min(4, Math.max(0, nextIdx));
    setActiveStage(clamped);
    const profParam =
      slot.trackScope === 'profession_switched'
        ? `&profession=${encodeURIComponent(activeProfession)}`
        : '';
    router.replace(`/oet/lessons/${slot.id}?stage=${clamped + 1}${profParam}`, {
      scroll: false,
    });
  }

  function handleStepperKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) {
    const count = OET_FIVE_STAGES.length;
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
    if (nextIndex === null || nextIndex === currentIndex) return;
    event.preventDefault();
    goToStage(nextIndex);
    stepperTabRefs.current[nextIndex]?.focus();
  }

  function handleCompleteStageAndAdvance(
    stageIndex: number,
    coreMicroCheckPassed?: boolean
  ) {
    startTransition(async () => {
      const res = await recordOetStageCompletionAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex,
        coreMicroCheckPassed,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save stage progress.', 'warn');
        return;
      }
      setCompletedStages(res.completedStages);
      if (stageIndex < 4) {
        goToStage(stageIndex + 1);
      }
    });
  }

  if (!authoredLesson) {
    return (
      <div className="oet-lesson-shell">
        <header className="lesson-stage-header">
          <div className="lesson-stage-top-links">
            <div className="lesson-stage-node-pills">
              <Link href="/oet" className="lesson-node-link">
                <ArrowLeft size={13} aria-hidden="true" />
                <span>OET Healthcare · {moduleCode}</span>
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
                <span>Wave OET-{slot.deliveryWave} Preview</span>
              </div>
            </div>
            <div className="lesson-stage-right-pills">
              <span className="badge badge-amber mono">
                Wave OET-{slot.deliveryWave}
              </span>
            </div>
          </div>
        </header>
        <section className="oet-stage-panel">
          <p className="oet-module-subtitle">{slot.summary}</p>
          <p className="oet-module-subtitle">
            This skill studio launches in Wave OET-{slot.deliveryWave}. Explore
            live Stage 1 lessons (O1-L1 through O1-L4) in the OET Healthcare
            Hub now.
          </p>
          <div>
            <Link href="/oet" className="btn btn-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to OET Healthcare Hub</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const { content } = authoredLesson;
  const briefing = content.wardBriefing;
  const pragmatic = content.pragmaticShift;
  const triage = content.triageSprint;
  const studio = content.clinicalStudio;
  const recall = content.genomeRecall;

  const triageCorrectCount = triage.items.filter(
    (item) => triagePicks[item.id] === item.correctCategory
  ).length;
  const allTriageAnswered = triage.items.every((item) =>
    Boolean(triagePicks[item.id])
  );

  function handleSubmitStudio() {
    if (studio.kind !== 'orientation_simulator') return;
    const totalCount = studio.scenarios.length;
    let correctCount = 0;
    const weakest: string[] = [];

    for (const sc of studio.scenarios) {
      if (studioAnswers[sc.id] === sc.correctAnswer) {
        correctCount += 1;
      } else {
        weakest.push(sc.criterionTag);
      }
    }

    startTransition(async () => {
      const res = await submitOetOrientationMasteryAction({
        lessonId: slot.id,
        correctCount,
        totalCount,
        weakestCriteria: weakest,
        answersPayload: studioAnswers,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not evaluate Clinical Studio.', 'warn');
        return;
      }
      setCompletedStages(res.completedStages);
      setStudioResult({
        scorePct: res.scorePct,
        estimatedScaledScore: res.estimatedScaledScore,
        passed: res.passed,
      });
      showToast(
        res.passed
          ? `Stage 4 passed (${res.scorePct}% · Est. ${res.estimatedScaledScore} ${mapOetScoreToGrade(res.estimatedScaledScore)})`
          : `Score ${res.scorePct}% — review the explanations below and retry to unlock Stage 4.`,
        res.passed ? 'success' : 'warn'
      );
    });
  }

  function handleSubmitRecall() {
    const elapsedSec = Math.max(0, recallTargetSec - recallSecondsLeft);
    startTransition(async () => {
      const res = await submitOetRecallSprintAction({
        lessonId: slot.id,
        answers: recallAnswers,
        elapsedSec,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not submit recall sprint.', 'warn');
        return;
      }
      setRecallResult(res);
      setCompletedStages(res.completedStages);
      if (res.xpAwarded > 0) {
        dispatchFluencyXpUpdate({
          delta: res.xpAwarded,
          newTotalXp: res.newTotalXp,
        });
        showToast(
          `Full 5-Stage OET Mastery! +${res.xpAwarded} Fluency XP awarded.`,
          'success'
        );
      }
    });
  }

  const formattedTimer = `${Math.floor(recallSecondsLeft / 60)}:${String(
    recallSecondsLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="oet-lesson-shell">
      {/* Unified "Units" Daylight Lesson Header */}
      <header className="lesson-stage-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link href="/oet" className="lesson-node-link">
              <ArrowLeft size={13} aria-hidden="true" />
              <span>OET Healthcare · {moduleCode}</span>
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
              <span>
                {briefing.examPaperLabel} · {briefing.timeBudgetLabel}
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
              <span>{completedStages.length} of 5 Stages Completed</span>
            </span>
          </div>
        </div>
      </header>

      {/* Connected Filament 5-Stage Clinical Orb Stepper */}
      <nav
        className="stepper stepper-connected oet-connected-stepper"
        data-tour="oet-lesson-stepper"
        role="tablist"
        aria-label="OET 5-stage clinical lesson navigation"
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

        {OET_FIVE_STAGES.map((stage) => {
          const isDone = completedStages.includes(stage.index);
          const isActive = activeStage === stage.index;
          return (
            <button
              key={stage.key}
              ref={(el) => {
                stepperTabRefs.current[stage.index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'step' : undefined}
              tabIndex={isActive ? 0 : -1}
              className={`step-btn step-node-btn ${
                isActive ? 'active' : isDone ? 'done' : ''
              }`}
              onClick={() => goToStage(stage.index)}
              onKeyDown={(event) => handleStepperKeyDown(event, stage.index)}
            >
              <div className="step-node-top">
                <span
                  className={`step-node-orb ${
                    isDone ? 'is-done' : isActive ? 'is-active' : ''
                  }`}
                  aria-hidden="true"
                >
                  {isDone ? <Check size={16} aria-hidden="true" /> : stage.index + 1}
                </span>
                <span className="step-num">
                  {isDone
                    ? '✓ Done'
                    : `Stage ${stage.index + 1} · ${stage.durationLabel}`}
                </span>
              </div>
              <span className="step-title">{stage.label}</span>
            </button>
          );
        })}
      </nav>

      {/* STAGE 1: WARD BRIEFING */}
      {activeStage === 0 ? (
        <section className="oet-stage-panel" data-tour="oet-stage-workspace">
          <div className="oet-checker-head">
            <div>
              <h2 className="oet-stage-heading">
                Stage 1 · Ward Briefing ({briefing.clinicalContextLabel})
              </h2>
              <div className="oet-criteria-row" style={{ marginTop: '8px' }}>
                {briefing.targetCriteria.map((c) => (
                  <span key={c} className="oet-criterion-chip">
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline-teal"
              onClick={() =>
                speakEnglishText(briefing.briefingAudioScript, 0.96, 'diana')
              }
            >
              <Volume2 size={16} aria-hidden="true" />
              <span>Hear Briefing</span>
            </button>
          </div>

          <div className="oet-contrast-grid">
            <div className="oet-trap-box">
              <span className="oet-box-label">
                300–340 Grade C+ Plateau Trap
              </span>
              <p className="oet-quote-text">{briefing.cPlusPlateauTrap}</p>
            </div>
            <div className="oet-shift-box">
              <span className="oet-box-label">
                360+ Grade B/A Clinical Shift
              </span>
              <p className="oet-quote-text">
                {briefing.gradeBPlusClinicalShift}
              </p>
            </div>
          </div>

          {urduSupport ? <UrduGloss text={briefing.urduBriefingGloss} /> : null}

          <div className="oet-microcheck-card">
            <span className="oet-box-label" style={{ color: '#78350F' }}>
              Quick Clinical Strategy Check: Spot the Grade B+ Move
            </span>
            <p className="oet-quote-text">
              {briefing.strategyMicroCheck.question}
            </p>
            <button
              type="button"
              className={`oet-option-btn${briefingPick === 'trap' ? ' is-wrong' : ''}`}
              onClick={() => setBriefingPick('trap')}
            >
              {briefing.strategyMicroCheck.trapOption}
            </button>
            <button
              type="button"
              className={`oet-option-btn${briefingPick === 'shift' ? ' is-correct' : ''}`}
              onClick={() => setBriefingPick('shift')}
            >
              {briefing.strategyMicroCheck.shiftOption}
            </button>
            {briefingPick ? (
              <p
                className="oet-module-subtitle"
                style={{
                  color: briefingPick === 'shift' ? '#065F46' : '#991B1B',
                  fontWeight: 700,
                }}
              >
                {briefingPick === 'shift'
                  ? `Spot on! ${briefing.strategyMicroCheck.explanation}`
                  : `Watch that C+ trap! ${briefing.strategyMicroCheck.explanation}`}
              </p>
            ) : null}
          </div>

          {/* Collapsible Core SpeakUp Spiral Bridges Drawer */}
          <details
            className="oet-bridges-drawer"
            data-tour="oet-lesson-bridges"
          >
            <summary>
              Optional Core SpeakUp Foundation Bridges (
              {briefing.coreSpiralBridges.length} Linked Units)
            </summary>
            <div className="oet-bridges-list">
              {briefing.coreSpiralBridges.map((bridge) => {
                const target = spiralBridgeLookup[bridge.coreLessonId];
                return (
                  <Link
                    key={bridge.coreLessonId}
                    href={`/lessons/${bridge.coreLessonId}`}
                    className="oet-bridge-chip"
                  >
                    <span>
                      Core Refresh ({bridge.coreUnitId.toUpperCase()}):{' '}
                      {target?.coreLessonTitle ??
                        bridge.prerequisiteSkillLabel}{' '}
                      →
                    </span>
                  </Link>
                );
              })}
            </div>
          </details>

          <div className="oet-stage-footer">
            <span className="oet-module-subtitle">
              Pass the Quick Strategy Check above to mark Stage 1 complete.
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={briefingPick !== 'shift' || isPending}
              onClick={() => handleCompleteStageAndAdvance(0, true)}
            >
              <span>Mark Briefing Understood &amp; Continue →</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* STAGE 2: PRAGMATIC SHIFT */}
      {activeStage === 1 ? (
        <section className="oet-stage-panel" data-tour="oet-stage-workspace">
          <h2 className="oet-stage-heading">
            Stage 2 · Pragmatic Shift — {pragmatic.title}
          </h2>
          <p className="oet-module-subtitle">{pragmatic.clinicalRationale}</p>

          <div className="oet-contrast-grid">
            <div className="oet-trap-box">
              <span className="oet-box-label">
                {pragmatic.opdTrapSpecimen.label}
              </span>
              <p className="oet-quote-text">
                “{pragmatic.opdTrapSpecimen.quote}”
              </p>
              <p className="oet-module-subtitle" style={{ color: '#7F1D1D' }}>
                {pragmatic.opdTrapSpecimen.whyItLosesMarks}
              </p>
            </div>

            <div className="oet-shift-box">
              <div className="oet-dossier-term-row">
                <span className="oet-box-label">
                  {pragmatic.patientCenteredModel.label}
                </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() =>
                      speakEnglishText(
                        pragmatic.patientCenteredModel.quote,
                        1.0,
                        pragmatic.patientCenteredModel.speakerGender === 'female'
                          ? 'diana'
                          : 'daniel'
                      )
                    }
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    <span>1.0x Model</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() =>
                      speakEnglishText(
                        pragmatic.patientCenteredModel.quote,
                        0.85,
                        pragmatic.patientCenteredModel.speakerGender === 'female'
                          ? 'diana'
                          : 'daniel'
                      )
                    }
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    <span>0.85x Calm</span>
                  </button>
                </div>
              </div>
              <p className="oet-quote-text">
                “{pragmatic.patientCenteredModel.quote}”
              </p>
              <p className="oet-module-subtitle" style={{ color: '#065F46' }}>
                {pragmatic.patientCenteredModel.whyItScoresGradeBPlus}
              </p>
            </div>
          </div>

          {urduSupport ? (
            <UrduGloss text={pragmatic.urduContrastiveNote} />
          ) : null}

          <div className="oet-shared-note">
            <Sparkles size={16} aria-hidden="true" />
            <span>
              <strong>Key Clinical Rule:</strong> {pragmatic.keyTakeawayRule}
            </span>
          </div>

          <div className="oet-microcheck-card">
            <span className="oet-box-label" style={{ color: '#78350F' }}>
              Pragmatic Verification Check
            </span>
            <p className="oet-quote-text">
              {pragmatic.verificationCheck.question}
            </p>
            {pragmatic.verificationCheck.options.map((opt) => {
              const isPicked = pragmaticPick === opt;
              const isCorrect =
                opt === pragmatic.verificationCheck.correctAnswer;
              const statusClass = isPicked
                ? isCorrect
                  ? ' is-correct'
                  : ' is-wrong'
                : '';
              return (
                <button
                  key={opt}
                  type="button"
                  className={`oet-option-btn${statusClass}`}
                  onClick={() => setPragmaticPick(opt)}
                >
                  {opt}
                </button>
              );
            })}
            {pragmaticPick ? (
              <p
                className="oet-module-subtitle"
                style={{
                  color:
                    pragmaticPick === pragmatic.verificationCheck.correctAnswer
                      ? '#065F46'
                      : '#991B1B',
                  fontWeight: 700,
                }}
              >
                {pragmatic.verificationCheck.explanation}
              </p>
            ) : null}
          </div>

          <div className="oet-stage-footer">
            <button
              type="button"
              className="btn btn-outline-teal"
              onClick={() => goToStage(0)}
            >
              ← Back to Briefing
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                pragmaticPick !== pragmatic.verificationCheck.correctAnswer ||
                isPending
              }
              onClick={() => handleCompleteStageAndAdvance(1, true)}
            >
              <span>Complete Pragmatic Shift &amp; Continue →</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* STAGE 3: TRIAGE SPRINT */}
      {activeStage === 2 ? (
        <section className="oet-stage-panel" data-tour="oet-stage-workspace">
          <h2 className="oet-stage-heading">
            Stage 3 · Triage Sprint — {triage.title}
          </h2>
          <p className="oet-module-subtitle">{triage.instruction}</p>

          {triage.items.map((item, idx) => {
            const chosen = triagePicks[item.id] ?? '';
            const isCorrect = chosen === item.correctCategory;
            return (
              <div key={item.id} className="oet-triage-item">
                <div className="oet-module-eyebrow">
                  <span className="oet-scope-pill mono">Item {idx + 1}</span>
                  <span className="oet-scope-pill">{item.contextTag}</span>
                  <span className="oet-criterion-chip">
                    {item.criterionCode}
                  </span>
                </div>
                <p className="oet-quote-text">{item.clinicalSnippet}</p>
                <div className="oet-triage-cat-row">
                  {triage.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`oet-cat-btn${chosen === cat ? ' is-active' : ''}`}
                      onClick={() =>
                        setTriagePicks((prev) => ({ ...prev, [item.id]: cat }))
                      }
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                {triageChecked ? (
                  <p
                    className="oet-module-subtitle"
                    style={{
                      color: isCorrect ? '#065F46' : '#991B1B',
                      fontWeight: 700,
                    }}
                  >
                    {isCorrect
                      ? `Correct (${item.correctCategory}): `
                      : `Target is ${item.correctCategory}: `}
                    {item.explanation}
                  </p>
                ) : null}
              </div>
            );
          })}

          <div className="oet-stage-footer">
            <button
              type="button"
              className="btn btn-outline-teal"
              onClick={() => goToStage(1)}
            >
              ← Back to Pragmatic Shift
            </button>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline-teal"
                disabled={!allTriageAnswered}
                onClick={() => setTriageChecked(true)}
              >
                <span>Check Triage Answers</span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  !triageChecked ||
                  triageCorrectCount < Math.ceil(triage.items.length * 0.75) ||
                  isPending
                }
                onClick={() => handleCompleteStageAndAdvance(2, true)}
              >
                <span>
                  Pass Triage ({triageCorrectCount}/{triage.items.length}) &amp;
                  Continue →
                </span>
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* STAGE 4: CLINICAL STUDIO */}
      {activeStage === 3 ? (
        studio.kind === 'reading_part_a' ||
        studio.kind === 'reading_parts_bc' ? (
          <OetExpeditiousReadingStudio
            lessonId={slot.id}
            studio={studio}
            onBackToTriage={() => goToStage(2)}
            onEvaluationSaved={(nextStages) => setCompletedStages(nextStages)}
            onProceedToRecall={() => goToStage(4)}
          />
        ) : studio.kind === 'listening' ? (
          <OetConsultationListeningStudio
            lessonId={slot.id}
            studio={studio}
            onBackToTriage={() => goToStage(2)}
            onEvaluationSaved={(nextStages) => setCompletedStages(nextStages)}
            onProceedToRecall={() => goToStage(4)}
          />
        ) : studio.kind === 'writing_case_notes' ? (
          <OetCaseNoteWritingStudio
            lessonId={slot.id}
            studio={studio}
            initialProfession={activeProfession}
            targetRegulator={targetRegulator}
            initialPayload={initialProgress.masteryPayload}
            onProfessionChange={(nextProf) => setActiveProfession(nextProf)}
            onBackToTriage={() => goToStage(2)}
            onEvaluationSaved={(nextStages) => setCompletedStages(nextStages)}
            onProceedToRecall={() => goToStage(4)}
          />
        ) : studio.kind === 'speaking_roleplay' ? (
          <OetClinicalRolePlayStudio
            lessonId={slot.id}
            studio={studio}
            initialProfession={activeProfession}
            targetRegulator={targetRegulator}
            initialPayload={initialProgress.masteryPayload}
            onProfessionChange={(nextProf) => setActiveProfession(nextProf)}
            onBackToTriage={() => goToStage(2)}
            onEvaluationSaved={(nextStages) => setCompletedStages(nextStages)}
            onProceedToRecall={() => goToStage(4)}
          />
        ) : (
        <section className="oet-stage-panel" data-tour="oet-stage-workspace">
          <h2 className="oet-stage-heading">
            Stage 4 · Clinical Studio — {studio.title}
          </h2>
          <p className="oet-module-subtitle">{studio.instructions}</p>

          {studio.kind === 'orientation_simulator' ? (
            <>
              {studio.scenarios.map((scenario) => {
                const picked = studioAnswers[scenario.id] ?? '';
                return (
                  <div key={scenario.id} className="oet-triage-item">
                    <div className="oet-module-eyebrow">
                      <span className="oet-scope-pill">
                        {scenario.scenarioTitle}
                      </span>
                      <span className="oet-criterion-chip">
                        {scenario.criterionTag}
                      </span>
                    </div>
                    <p className="oet-quote-text">{scenario.clinicalCase}</p>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {scenario.options.map((opt) => {
                        const isSelected = picked === opt;
                        const stateClass = studioResult
                          ? opt === scenario.correctAnswer
                            ? ' is-correct'
                            : isSelected
                              ? ' is-wrong'
                              : ''
                          : isSelected
                            ? ' is-selected'
                            : '';
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`oet-option-btn${stateClass}`}
                            onClick={() =>
                              setStudioAnswers((prev) => ({
                                ...prev,
                                [scenario.id]: opt,
                              }))
                            }
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {studioResult ? (
                      <p
                        className="oet-module-subtitle"
                        style={{ color: '#065F46', fontWeight: 700 }}
                      >
                        {scenario.explanation}
                      </p>
                    ) : null}
                  </div>
                );
              })}

              {studioResult ? (
                <div
                  className={`oet-verdict-banner${studioResult.passed ? '' : ' is-fail'}`}
                  role="status"
                >
                  <div className="oet-verdict-headline">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>
                      Studio Result: {studioResult.scorePct}% · Est.{' '}
                      {studioResult.estimatedScaledScore} (Grade{' '}
                      {mapOetScoreToGrade(studioResult.estimatedScaledScore)}) —{' '}
                      {studioResult.passed
                        ? 'Passed!'
                        : 'Review explanations & refine answers to reach 75%+'}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="oet-stage-footer">
                <button
                  type="button"
                  className="btn btn-outline-teal"
                  onClick={() => goToStage(2)}
                >
                  ← Back to Triage Sprint
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={
                      studio.scenarios.some((sc) => !studioAnswers[sc.id]) ||
                      isPending
                    }
                    onClick={handleSubmitStudio}
                  >
                    <span>Evaluate Clinical Studio</span>
                  </button>
                  {studioResult?.passed ? (
                    <button
                      type="button"
                      className="btn btn-outline-teal"
                      onClick={() => goToStage(4)}
                    >
                      <span>Proceed to Genome Recall →</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </section>
        )
      ) : null}

      {/* STAGE 5: GENOME RECALL */}
      {activeStage === 4 ? (
        <section className="oet-stage-panel" data-tour="oet-recall-panel">
          <div className="oet-checker-head">
            <div>
              <h2 className="oet-stage-heading">
                Stage 5 · Genome Recall — {recall.title}
              </h2>
              <p className="oet-module-subtitle">
                Complete 3 clinical recall questions in {recall.targetSeconds}s
                to tag missed Error-Genome families and claim +45 Fluency XP on
                full 5-stage mastery.
              </p>
            </div>
            <span className="oet-timer-pill mono">
              <Clock size={15} aria-hidden="true" />
              <span>{formattedTimer}</span>
            </span>
          </div>

          {!recallStarted && !recallResult ? (
            <div className="oet-microcheck-card">
              <p className="oet-quote-text">
                Ready for your closed-book 90-second clinical retrieval check?
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setRecallStarted(true)}
                >
                  <span>Start 90-Second Genome Recall Sprint</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {recall.items.map((item, idx) => {
                const picked = recallAnswers[item.id] ?? '';
                return (
                  <div key={item.id} className="oet-triage-item">
                    <div className="oet-module-eyebrow">
                      <span className="oet-scope-pill mono">
                        Question {idx + 1} of {recall.items.length}
                      </span>
                      <span className="oet-criterion-chip">
                        {item.errorGenomeId}
                      </span>
                    </div>
                    <p className="oet-quote-text">{item.question}</p>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {item.options.map((opt) => {
                        const isSelected = picked === opt;
                        const stateClass = recallResult
                          ? opt === item.correctAnswer
                            ? ' is-correct'
                            : isSelected
                              ? ' is-wrong'
                              : ''
                          : isSelected
                            ? ' is-selected'
                            : '';
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`oet-option-btn${stateClass}`}
                            disabled={Boolean(recallResult)}
                            onClick={() =>
                              setRecallAnswers((prev) => ({
                                ...prev,
                                [item.id]: opt,
                              }))
                            }
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {recallResult ? (
                      <p
                        className="oet-module-subtitle"
                        style={{ color: '#065F46', fontWeight: 700 }}
                      >
                        {item.explanation}
                      </p>
                    ) : null}
                  </div>
                );
              })}

              {recallResult ? (
                <div
                  className={`oet-verdict-banner${recallResult.passed ? '' : ' is-fail'}`}
                  role="status"
                >
                  <div className="oet-verdict-headline">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>
                      Recall Score: {recallResult.score}/{recallResult.total} (
                      {recallResult.scorePct}%)
                      {recallResult.xpAwarded > 0
                        ? ` · +${recallResult.xpAwarded} Fluency XP Awarded!`
                        : ''}
                    </span>
                  </div>
                  {recallResult.scheduledRecallTags.length > 0 ? (
                    <p className="oet-regulator-rule-text">
                      Queued for 1d -&gt; 3d -&gt; 7d -&gt; 14d Error-Genome
                      review: {recallResult.scheduledRecallTags.join(', ')}.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="oet-stage-footer">
                <button
                  type="button"
                  className="btn btn-outline-teal"
                  onClick={() => goToStage(3)}
                >
                  ← Back to Clinical Studio
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {!recallResult ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={
                        recall.items.some((item) => !recallAnswers[item.id]) ||
                        isPending
                      }
                      onClick={handleSubmitRecall}
                    >
                      <span>Submit Genome Recall Sprint</span>
                    </button>
                  ) : (
                    <>
                      <Link href="/oet" className="btn btn-outline-teal">
                        <span>Back to OET Healthcare Hub</span>
                      </Link>
                      {nextLessonId ? (
                        <Link
                          href={
                            slot.trackScope === 'profession_switched'
                              ? `/oet/lessons/${nextLessonId}?profession=${encodeURIComponent(activeProfession)}`
                              : `/oet/lessons/${nextLessonId}`
                          }
                          className="btn btn-primary"
                        >
                          <span>Next Lesson</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
