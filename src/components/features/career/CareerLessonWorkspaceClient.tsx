'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CareerAsyncColdCameraStudio } from '@/components/features/career/CareerAsyncColdCameraStudio';
import { CareerBehavioralRedlineStudio } from '@/components/features/career/CareerBehavioralRedlineStudio';
import { CareerLivePanelProbingStudio } from '@/components/features/career/CareerLivePanelProbingStudio';
import { CareerTechnicalTradeoffStudio } from '@/components/features/career/CareerTechnicalTradeoffStudio';
import { CareerWorkplaceAuthorityStudio } from '@/components/features/career/CareerWorkplaceAuthorityStudio';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  recordCareerStageCompletionAction,
  submitCareerFoundationMasteryAction,
  submitCareerRecallSprintAction,
} from '@/lib/career/actions';
import {
  CAREER_EMPLOYER_BAR_PROFILES,
  CAREER_FIVE_STAGES,
  computeCareerLessonCompletionPct,
  normalizeCareerCompletedStages,
} from '@/lib/career/rubric-math';
import {
  dispatchFluencyXpUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type {
  CareerAuthoredLessonEntry,
  CareerCoreSpiralBridgeTarget,
  CareerEmployerBarId,
  CareerLessonCatalogItem,
  CareerLessonProgressRecord,
  CareerModuleCode,
  CareerTrackId,
} from '@/types/career';

interface CareerLessonWorkspaceClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  moduleCode: CareerModuleCode;
  moduleTitle: string;
  slot: CareerLessonCatalogItem;
  authoredLesson: CareerAuthoredLessonEntry | null;
  nextLessonId: string | null;
  spiralBridgeLookup: Record<string, CareerCoreSpiralBridgeTarget>;
  initialProgress: CareerLessonProgressRecord;
  initialStageIndex: number;
}

export function CareerLessonWorkspaceClient({
  studentFirstName,
  initialUrduSupport,
  initialTrack,
  targetEmployerBar,
  moduleCode,
  moduleTitle,
  slot,
  authoredLesson,
  nextLessonId,
  spiralBridgeLookup,
  initialProgress,
  initialStageIndex,
}: CareerLessonWorkspaceClientProps) {
  const { showToast } = useToast();
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [activeStage, setActiveStage] = useState<number>(initialStageIndex);
  const [completedStages, setCompletedStages] = useState<number[]>(
    normalizeCareerCompletedStages(initialProgress.completedStages)
  );
  const [isSavingStage, setIsSavingStage] = useState(false);

  // Stage 1 (Briefing micro-check)
  const [briefingChoice, setBriefingChoice] = useState<'trap' | 'shift' | null>(
    initialProgress.coreMicroCheckPassed ? 'shift' : null
  );

  // Stage 2 (Pragmatic Contrast check)
  const [contrastAnswer, setContrastAnswer] = useState<string>('');
  const [contrastChecked, setContrastChecked] = useState<boolean>(
    initialProgress.completedStages.includes(1)
  );

  // Stage 3 (Signal Triage Sprint)
  const [triageSelections, setTriageSelections] = useState<
    Record<string, string>
  >({});

  // Stage 4 (Hiring Committee Studio)
  const [studioAnswers, setStudioAnswers] = useState<Record<string, string>>(
    {}
  );
  const [studioSubmitted, setStudioSubmitted] = useState<{
    scorePct: number;
    estimatedBarsScore: number;
    passed: boolean;
  } | null>(
    initialProgress.masteryScorePct !== null
      ? {
          scorePct: initialProgress.masteryScorePct,
          estimatedBarsScore: initialProgress.estimatedBarsScore ?? 3.5,
          passed: initialProgress.masteryPassed,
        }
      : null
  );

  // Stage 5 (90s Genome Recall)
  const [recallStarted, setRecallStarted] = useState(false);
  const [recallSecondsLeft, setRecallSecondsLeft] = useState(
    authoredLesson?.content.genomeRecall.targetSeconds ?? 90
  );
  const [recallAnswers, setRecallAnswers] = useState<Record<string, string>>(
    {}
  );
  const [recallResult, setRecallResult] = useState<{
    score: number;
    total: number;
    scorePct: number;
    passed: boolean;
    missedItemIds: string[];
    correctByItemId: Record<string, string>;
    scheduledRecallTags: string[];
    xpAwarded: number;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
    return () => {
      unsubscribe();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    if (!recallStarted || recallResult) return;
    const timer = window.setInterval(() => {
      setRecallSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recallStarted, recallResult]);

  const completionPct = useMemo(
    () => computeCareerLessonCompletionPct(completedStages),
    [completedStages]
  );

  const employerBarProfile = CAREER_EMPLOYER_BAR_PROFILES[targetEmployerBar];

  if (!authoredLesson) {
    return (
      <div className="career-lesson-shell">
        <section className="career-hero-banner">
          <Link
            href={`/career?track=${initialTrack}`}
            className="career-back-link"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Career Studio
          </Link>
          <span className="career-gold-crest">
            {moduleCode} · Planned Wave CAR-{slot.deliveryWave}
          </span>
          <h1 className="career-hero-title">{slot.title}</h1>
          <p className="career-hero-subtitle">{slot.summary}</p>
        </section>

        <section className="career-stage-panel">
          <h2 className="career-stage-heading">
            Scheduled for Wave CAR-{slot.deliveryWave}
          </h2>
          <p className="career-subtitle">
            This lesson belongs to {moduleTitle} and unlocks in Wave CAR-
            {slot.deliveryWave}. Start with our live C1 Foundation lessons
            (C1-L1 through C1-L4) to build your hiring-bar foundation today.
          </p>
          <div>
            <Link
              href={`/career/lessons/c1-l1?track=${initialTrack}`}
              className="btn btn-primary"
            >
              Open Live Lesson C1-L1
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const {
    hiringBriefing,
    pragmaticContrast,
    signalTriage,
    committeeStudio,
    genomeRecall,
  } = authoredLesson.content;

  const triageAllAnswered = signalTriage.items.every((item) =>
    Boolean(triageSelections[item.id])
  );
  const triageCorrectCount = signalTriage.items.filter(
    (item) => triageSelections[item.id] === item.correctCategory
  ).length;

  const studioAllAnswered =
    committeeStudio.kind === 'committee_simulator'
      ? committeeStudio.scenarios.every((sc) => Boolean(studioAnswers[sc.id]))
      : false;
  const recallAllAnswered = genomeRecall.items.every((item) =>
    Boolean(recallAnswers[item.id])
  );

  const handleAdvanceStage = async (
    stageIndex: number,
    coreMicroCheckPassed?: boolean
  ) => {
    stopSpeechPlayback();
    setIsSavingStage(true);
    try {
      const res = await recordCareerStageCompletionAction({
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
        setActiveStage(stageIndex + 1);
      }
      showToast(`Stage ${stageIndex + 1} completed.`, 'success');
    } finally {
      setIsSavingStage(false);
    }
  };

  const handleSubmitStudio = async () => {
    if (committeeStudio.kind !== 'committee_simulator') return;
    stopSpeechPlayback();
    setIsSavingStage(true);
    try {
      const correctCount = committeeStudio.scenarios.filter(
        (sc) => studioAnswers[sc.id] === sc.correctAnswer
      ).length;
      const res = await submitCareerFoundationMasteryAction({
        lessonId: slot.id,
        correctCount,
        totalCount: committeeStudio.scenarios.length,
        answersPayload: studioAnswers,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Unable to score studio simulation.', 'warn');
        return;
      }
      setCompletedStages(res.completedStages);
      setStudioSubmitted({
        scorePct: res.scorePct,
        estimatedBarsScore: res.estimatedBarsScore,
        passed: res.passed,
      });
      showToast(
        res.passed
          ? `Studio passed: ${res.scorePct}% (~${res.estimatedBarsScore.toFixed(2)} BARS).`
          : `Scored ${res.scorePct}%. Review the committee rationales and retry.`,
        res.passed ? 'success' : 'warn'
      );
    } finally {
      setIsSavingStage(false);
    }
  };

  const handleSubmitRecall = async () => {
    stopSpeechPlayback();
    setIsSavingStage(true);
    try {
      const elapsedSec = Math.max(
        0,
        genomeRecall.targetSeconds - recallSecondsLeft
      );
      const res = await submitCareerRecallSprintAction({
        lessonId: slot.id,
        answers: recallAnswers,
        elapsedSec,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Unable to submit recall check.', 'warn');
        return;
      }
      setCompletedStages(res.completedStages);
      setRecallResult({
        score: res.score,
        total: res.total,
        scorePct: res.scorePct,
        passed: res.passed,
        missedItemIds: res.missedItemIds,
        correctByItemId: res.correctByItemId,
        scheduledRecallTags: res.scheduledRecallTags,
        xpAwarded: res.xpAwarded,
      });
      if (res.xpAwarded > 0) {
        dispatchFluencyXpUpdate({
          delta: res.xpAwarded,
          newTotalXp: res.newTotalXp,
        });
        showToast(
          `Lesson mastered! +${res.xpAwarded} Fluency XP awarded.`,
          'success'
        );
      } else if (res.passed) {
        showToast(`Recall passed: ${res.score}/${res.total}.`, 'success');
      } else {
        showToast(
          `Scored ${res.score}/${res.total}. Missed habits queued for spaced recall.`,
          'warn'
        );
      }
    } finally {
      setIsSavingStage(false);
    }
  };

  const contrastPassed =
    contrastChecked &&
    contrastAnswer === pragmaticContrast.verificationCheck.correctAnswer;

  return (
    <div className="career-lesson-shell">
      {/* ── Lesson Header Hero ── */}
      <section className="career-hero-banner">
        <Link
          href={`/career?track=${initialTrack}`}
          className="career-back-link"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Career Studio
        </Link>

        <div className="career-hero-top">
          <div className="career-hero-identity">
            <span className="career-gold-crest">
              {moduleCode}-L{slot.orderIndex} · {moduleTitle}
            </span>
            <h1 className="career-hero-title">{slot.title}</h1>
            <p className="career-hero-subtitle">
              Focused for {studentFirstName} · Target Bar:{' '}
              {employerBarProfile.shortLabel} · {slot.estimatedTotalMin} min
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '6px',
            }}
          >
            <span className="career-chip is-gold">
              {completionPct}% Complete ({completedStages.length}/5 stages)
            </span>
          </div>
        </div>
      </section>

      {/* ── 5-Stage Career Mastery Stepper ── */}
      <nav
        className="career-stepper"
        data-tour="career-lesson-stepper"
        aria-label="5-Stage Career Lesson Progress"
      >
        {CAREER_FIVE_STAGES.map((stage) => {
          const isActive = activeStage === stage.index;
          const isDone = completedStages.includes(stage.index);
          return (
            <button
              key={stage.key}
              type="button"
              className={`career-step-tab${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => {
                stopSpeechPlayback();
                setActiveStage(stage.index);
              }}
            >
              <span className="career-step-num">
                Stage {stage.index + 1} · {stage.durationLabel}{' '}
                {isDone ? '✓' : ''}
              </span>
              <span className="career-step-label">{stage.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Stage 1: Hiring Bar Briefing ── */}
      {activeStage === 0 && (
        <section
          className="career-stage-panel"
          data-tour="career-stage-workspace"
          aria-label="Stage 1 Hiring Bar Briefing"
        >
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              {hiringBriefing.hiringContextLabel}
            </span>
            <span className="career-chip">{hiringBriefing.frameworkLabel}</span>
            <span className="career-scope-pill">
              <Clock size={12} aria-hidden="true" />{' '}
              {hiringBriefing.timeBudgetLabel}
            </span>
          </div>

          <h2 className="career-stage-heading">
            Stage 1 · Hiring Bar Briefing &amp; Strategy Shift
          </h2>

          <div className="career-pills-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                speakEnglishText(hiringBriefing.briefingAudioScript, 1.0, 'diana')
              }
            >
              <Volume2 size={14} aria-hidden="true" />
              Play Briefing Audio (1.0x)
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                speakEnglishText(
                  hiringBriefing.briefingAudioScript,
                  0.85,
                  'diana'
                )
              }
            >
              <Volume2 size={14} aria-hidden="true" />
              Slow Audio (0.85x)
            </button>
          </div>

          <div className="career-contrast-grid">
            <div className="career-trap-box">
              <span className="career-box-label">
                Borderline / Lean-No Habit
              </span>
              <p className="career-rule-text">{hiringBriefing.leanNoTrap}</p>
            </div>
            <div className="career-shift-box">
              <span className="career-box-label">
                Bar-Raiser / Strong-Hire Shift
              </span>
              <p className="career-rule-text">
                {hiringBriefing.barRaiserShift}
              </p>
            </div>
          </div>

          {urduSupport && <UrduGloss text={hiringBriefing.urduBriefingGloss} />}

          <div className="career-check-card">
            <div className="career-box-label" style={{ color: '#065F46' }}>
              Quick Strategy Verification
            </div>
            <p className="career-quote-text">
              {hiringBriefing.strategyMicroCheck.question}
            </p>
            <div className="career-options-stack">
              <button
                type="button"
                className={`career-option-btn${briefingChoice === 'trap' ? ' is-wrong' : ''}`}
                onClick={() => setBriefingChoice('trap')}
              >
                {hiringBriefing.strategyMicroCheck.trapOption}
              </button>
              <button
                type="button"
                className={`career-option-btn${briefingChoice === 'shift' ? ' is-correct' : ''}`}
                onClick={() => setBriefingChoice('shift')}
              >
                {hiringBriefing.strategyMicroCheck.shiftOption}
              </button>
            </div>
            {briefingChoice && (
              <div
                className={`career-review-note ${briefingChoice === 'shift' ? 'is-pass' : 'is-miss'}`}
              >
                {hiringBriefing.strategyMicroCheck.explanation}
              </div>
            )}
          </div>

          {hiringBriefing.coreSpiralBridges.length > 0 && (
            <details
              className="career-bridges-drawer"
              data-tour="career-lesson-bridges"
            >
              <summary>
                Optional Core SpeakUp Foundation Bridges (
                {hiringBriefing.coreSpiralBridges.length})
              </summary>
              <div className="career-bridges-list">
                {hiringBriefing.coreSpiralBridges.map((bridge) => {
                  const resolved = spiralBridgeLookup[bridge.coreLessonId];
                  return (
                    <Link
                      key={bridge.coreLessonId}
                      href={`/lessons/${bridge.coreLessonId}`}
                      className="career-bridge-link"
                    >
                      <BookOpen size={14} aria-hidden="true" />
                      {resolved
                        ? `Unit ${resolved.coreUnitNumber}: ${resolved.coreLessonTitle}`
                        : bridge.prerequisiteSkillLabel}
                    </Link>
                  );
                })}
              </div>
            </details>
          )}

          <div className="career-footer-nav">
            <span className="career-scope-pill">
              Pass the verification check to continue
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={briefingChoice !== 'shift' || isSavingStage}
              onClick={() => handleAdvanceStage(0, true)}
            >
              {isSavingStage ? (
                <Loader2 size={15} className="career-spin" aria-hidden="true" />
              ) : null}
              Mark Briefing Understood &amp; Continue
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ── Stage 2: Pragmatic Contrast ── */}
      {activeStage === 1 && (
        <section
          className="career-stage-panel"
          data-tour="career-stage-workspace"
          aria-label="Stage 2 Pragmatic Contrast"
        >
          <h2 className="career-stage-heading">
            Stage 2 · {pragmaticContrast.title}
          </h2>
          <p className="career-subtitle">
            {pragmaticContrast.ioPsychologyRationale}
          </p>

          <div className="career-contrast-grid">
            <div className="career-trap-box">
              <span className="career-box-label">
                {pragmaticContrast.deferentialTrapSpecimen.label}
              </span>
              <p className="career-quote-text">
                {pragmaticContrast.deferentialTrapSpecimen.quote}
              </p>
              <p className="career-card-summary" style={{ color: '#7F1D1D' }}>
                {
                  pragmaticContrast.deferentialTrapSpecimen
                    .whyItLosesHiringSignal
                }
              </p>
            </div>

            <div className="career-shift-box">
              <span className="career-box-label">
                {pragmaticContrast.executiveHireModel.label}
              </span>
              <p className="career-quote-text">
                {pragmaticContrast.executiveHireModel.quote}
              </p>
              <div className="career-pills-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      pragmaticContrast.executiveHireModel.quote,
                      1.0,
                      pragmaticContrast.executiveHireModel.speakerGender ===
                        'male'
                        ? 'daniel'
                        : 'diana'
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Hear Strong-Hire Model (1.0x)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      pragmaticContrast.executiveHireModel.quote,
                      0.85,
                      pragmaticContrast.executiveHireModel.speakerGender ===
                        'male'
                        ? 'daniel'
                        : 'diana'
                    )
                  }
                >
                  Slow (0.85x)
                </button>
              </div>
              <p className="career-card-summary" style={{ color: '#064E3B' }}>
                {pragmaticContrast.executiveHireModel.whyItScoresStrongHire}
              </p>
            </div>
          </div>

          <div className="career-shared-note">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              <strong>Key Takeaway Rule:</strong>{' '}
              {pragmaticContrast.keyTakeawayRule}
            </span>
          </div>

          {urduSupport && (
            <UrduGloss text={pragmaticContrast.urduContrastiveNote} />
          )}

          <div className="career-check-card">
            <div className="career-box-label" style={{ color: '#065F46' }}>
              Pragmatic Shift Verification
            </div>
            <p className="career-quote-text">
              {pragmaticContrast.verificationCheck.question}
            </p>
            <div className="career-options-stack">
              {pragmaticContrast.verificationCheck.options.map((opt) => {
                const isSelected = contrastAnswer === opt;
                const isRight =
                  opt === pragmaticContrast.verificationCheck.correctAnswer;
                const stateClass =
                  contrastChecked && isSelected
                    ? isRight
                      ? ' is-correct'
                      : ' is-wrong'
                    : isSelected
                      ? ' is-selected'
                      : '';
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`career-option-btn${stateClass}`}
                    onClick={() => {
                      setContrastAnswer(opt);
                      setContrastChecked(true);
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {contrastChecked && (
              <div
                className={`career-review-note ${contrastPassed ? 'is-pass' : 'is-miss'}`}
              >
                {pragmaticContrast.verificationCheck.explanation}
              </div>
            )}
          </div>

          <div className="career-footer-nav">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActiveStage(0)}
            >
              Back to Stage 1
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!contrastPassed || isSavingStage}
              onClick={() => handleAdvanceStage(1)}
            >
              Complete Pragmatic Contrast &amp; Continue
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ── Stage 3: Signal Triage Sprint ── */}
      {activeStage === 2 && (
        <section
          className="career-stage-panel"
          data-tour="career-stage-workspace"
          aria-label="Stage 3 Signal Triage Sprint"
        >
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              Stage 3 · Signal Triage Sprint
            </span>
            <span className="career-chip">
              Score: {triageCorrectCount}/{signalTriage.items.length}
            </span>
          </div>
          <h2 className="career-stage-heading">{signalTriage.title}</h2>
          <p className="career-subtitle">{signalTriage.instruction}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {signalTriage.items.map((item, idx) => {
              const selected = triageSelections[item.id];
              const isCorrect = selected === item.correctCategory;
              return (
                <div key={item.id} className="career-check-card">
                  <div className="career-pills-row">
                    <span className="career-scope-pill">
                      Snippet {idx + 1} · {item.contextTag}
                    </span>
                    <span className="career-scope-pill">
                      {item.dimensionCode}
                    </span>
                  </div>
                  <p className="career-quote-text">{item.candidateSnippet}</p>
                  <div className="career-track-toggle">
                    {signalTriage.categories.map((cat) => {
                      const chosen = selected === cat;
                      const catCorrect = cat === item.correctCategory;
                      let cls = 'career-option-btn';
                      if (chosen && catCorrect) cls += ' is-correct';
                      else if (chosen && !catCorrect) cls += ' is-wrong';
                      return (
                        <button
                          key={cat}
                          type="button"
                          className={cls}
                          style={{ width: 'auto', flex: '1 1 200px' }}
                          onClick={() =>
                            setTriageSelections((prev) => ({
                              ...prev,
                              [item.id]: cat,
                            }))
                          }
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  {selected && (
                    <div
                      className={`career-review-note ${isCorrect ? 'is-pass' : 'is-miss'}`}
                    >
                      <strong>
                        {isCorrect
                          ? 'Spot-on committee call: '
                          : `Correct classification: ${item.correctCategory} — `}
                      </strong>
                      {item.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="career-footer-nav">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActiveStage(1)}
            >
              Back to Stage 2
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!triageAllAnswered || isSavingStage}
              onClick={() => handleAdvanceStage(2)}
            >
              Complete Signal Triage &amp; Continue
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ── Stage 4: Dynamic Studio (Committee Simulator, Behavioral/Redline, or Cold-Camera Async) ── */}
      {activeStage === 3 &&
        committeeStudio.kind === 'behavioral_star_studio' && (
          <CareerBehavioralRedlineStudio
            lessonId={slot.id}
            studio={committeeStudio}
            initialTrack={initialTrack}
            targetEmployerBar={targetEmployerBar}
            onBackToTriage={() => setActiveStage(2)}
            onEvaluationSaved={(stages) => setCompletedStages(stages)}
            onProceedToRecall={() => setActiveStage(4)}
          />
        )}

      {activeStage === 3 &&
        committeeStudio.kind === 'async_cold_camera_studio' && (
          <CareerAsyncColdCameraStudio
            lessonId={slot.id}
            studio={committeeStudio}
            initialTrack={initialTrack}
            targetEmployerBar={targetEmployerBar}
            onBackToTriage={() => setActiveStage(2)}
            onEvaluationSaved={(stages) => setCompletedStages(stages)}
            onProceedToRecall={() => setActiveStage(4)}
          />
        )}

      {activeStage === 3 &&
        committeeStudio.kind === 'live_panel_probing_studio' && (
          <CareerLivePanelProbingStudio
            lessonId={slot.id}
            studio={committeeStudio}
            initialTrack={initialTrack}
            targetEmployerBar={targetEmployerBar}
            onBackToTriage={() => setActiveStage(2)}
            onEvaluationSaved={(stages) => setCompletedStages(stages)}
            onProceedToRecall={() => setActiveStage(4)}
          />
        )}

      {activeStage === 3 &&
        committeeStudio.kind === 'technical_tradeoff_studio' && (
          <CareerTechnicalTradeoffStudio
            lessonId={slot.id}
            studio={committeeStudio}
            initialTrack={initialTrack}
            targetEmployerBar={targetEmployerBar}
            onBackToTriage={() => setActiveStage(2)}
            onEvaluationSaved={(stages) => setCompletedStages(stages)}
            onProceedToRecall={() => setActiveStage(4)}
          />
        )}

      {activeStage === 3 &&
        committeeStudio.kind === 'workplace_authority_studio' && (
          <CareerWorkplaceAuthorityStudio
            lessonId={slot.id}
            studio={committeeStudio}
            initialTrack={initialTrack}
            targetEmployerBar={targetEmployerBar}
            onBackToTriage={() => setActiveStage(2)}
            onEvaluationSaved={(stages) => setCompletedStages(stages)}
            onProceedToRecall={() => setActiveStage(4)}
          />
        )}

      {activeStage === 3 &&
        committeeStudio.kind === 'committee_simulator' && (
        <section
          className="career-stage-panel"
          data-tour="career-stage-workspace"
          aria-label="Stage 4 Hiring Committee Studio"
        >
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              Stage 4 · Hiring Committee Studio
            </span>
            <span className="career-scope-pill">
              Pass Threshold: {committeeStudio.passThresholdPct}%
            </span>
          </div>
          <h2 className="career-stage-heading">{committeeStudio.title}</h2>
          <p className="career-subtitle">{committeeStudio.instructions}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {committeeStudio.scenarios.map((sc, idx) => {
              const selected = studioAnswers[sc.id];
              const isCorrect = selected === sc.correctAnswer;
              return (
                <div key={sc.id} className="career-check-card">
                  <div className="career-pills-row">
                    <span className="career-code-pill">Case {idx + 1}</span>
                    <span className="career-scope-pill">{sc.dimensionTag}</span>
                  </div>
                  <div className="career-card-title">{sc.scenarioTitle}</div>
                  <p className="career-rule-text">{sc.hiringCase}</p>
                  <div className="career-options-stack">
                    {sc.options.map((opt) => {
                      const isPicked = selected === opt;
                      const isRightOpt = opt === sc.correctAnswer;
                      let cls = 'career-option-btn';
                      if (studioSubmitted) {
                        if (isRightOpt) cls += ' is-correct';
                        else if (isPicked && !isRightOpt) cls += ' is-wrong';
                      } else if (isPicked) {
                        cls += ' is-selected';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          onClick={() => {
                            setStudioAnswers((prev) => ({
                              ...prev,
                              [sc.id]: opt,
                            }));
                            if (studioSubmitted) setStudioSubmitted(null);
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {studioSubmitted && (
                    <div
                      className={`career-review-note ${isCorrect ? 'is-pass' : 'is-miss'}`}
                    >
                      {sc.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {studioSubmitted && (
            <div
              className={`career-verdict-banner${studioSubmitted.passed ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                {studioSubmitted.passed ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <ShieldAlert size={18} aria-hidden="true" />
                )}
                <span>
                  Committee Studio Result: {studioSubmitted.scorePct}% (~
                  {studioSubmitted.estimatedBarsScore.toFixed(2)} / 5.00 BARS)
                </span>
              </div>
              <p className="career-rule-text">
                {studioSubmitted.passed
                  ? 'Strong committee judgment — proceed to Stage 5 to lock in your 90-second Genome Recall and earn +45 Fluency XP.'
                  : 'Review the highlighted rationales above, adjust any missed decisions, and re-submit to reach the pass threshold.'}
              </p>
            </div>
          )}

          <div className="career-footer-nav">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActiveStage(2)}
            >
              Back to Stage 3
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!studioAllAnswered || isSavingStage}
                onClick={handleSubmitStudio}
              >
                {isSavingStage ? (
                  <Loader2 size={15} className="career-spin" aria-hidden="true" />
                ) : null}
                Score Committee Studio
              </button>
              {studioSubmitted?.passed && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveStage(4)}
                >
                  Proceed to Stage 5 Recall
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Stage 5: 90s Genome Recall (+45 Fluency XP) ── */}
      {activeStage === 4 && (
        <section
          className="career-stage-panel"
          data-tour="career-recall-panel"
          aria-label="Stage 5 90-Second Genome Recall Sprint"
        >
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              <Award size={14} aria-hidden="true" />
              Stage 5 · 90s Closed-Book Recall (+45 Fluency XP)
            </span>
            {recallStarted && !recallResult && (
              <span className="career-chip">
                <Clock size={14} aria-hidden="true" /> {recallSecondsLeft}s left
              </span>
            )}
          </div>

          <h2 className="career-stage-heading">{genomeRecall.title}</h2>
          <p className="career-subtitle">
            Complete these {genomeRecall.items.length} rapid hiring-bar recall
            checks from memory. Any missed Error-Genome habit automatically
            enters your 1d -&gt; 3d -&gt; 7d -&gt; 14d Spaced Recall Vault.
          </p>

          {!recallStarted && !recallResult ? (
            <div className="career-check-card">
              <p className="career-rule-text">
                Pass target: {genomeRecall.passThresholdPct}% within{' '}
                {genomeRecall.targetSeconds} seconds. Completing all 5 stages
                awards +45 Fluency XP once per lesson.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setRecallSecondsLeft(genomeRecall.targetSeconds);
                    setRecallStarted(true);
                  }}
                >
                  Start 90-Second Genome Recall Sprint
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              {genomeRecall.items.map((item, idx) => {
                const picked = recallAnswers[item.id];
                const correctAns = recallResult?.correctByItemId[item.id];
                const isCorrect = Boolean(
                  recallResult && picked === correctAns
                );
                return (
                  <div key={item.id} className="career-check-card">
                    <div className="career-pills-row">
                      <span className="career-code-pill">Item {idx + 1}</span>
                      <span className="career-scope-pill">
                        {item.errorGenomeId}
                      </span>
                    </div>
                    <p className="career-quote-text">{item.question}</p>
                    <div className="career-options-stack">
                      {item.options.map((opt) => {
                        const isSelected = picked === opt;
                        let cls = 'career-option-btn';
                        if (recallResult) {
                          if (opt === correctAns) cls += ' is-correct';
                          else if (isSelected && opt !== correctAns)
                            cls += ' is-wrong';
                        } else if (isSelected) {
                          cls += ' is-selected';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={cls}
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
                    {recallResult && (
                      <div
                        className={`career-review-note ${isCorrect ? 'is-pass' : 'is-miss'}`}
                      >
                        {item.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              {recallResult ? (
                <div
                  className={`career-verdict-banner${recallResult.passed ? '' : ' is-fail'}`}
                >
                  <div className="career-verdict-headline">
                    {recallResult.passed ? (
                      <CheckCircle2 size={18} aria-hidden="true" />
                    ) : (
                      <ShieldAlert size={18} aria-hidden="true" />
                    )}
                    <span>
                      Recall Score: {recallResult.score}/{recallResult.total} (
                      {recallResult.scorePct}%)
                      {recallResult.xpAwarded > 0
                        ? ` · +${recallResult.xpAwarded} Fluency XP Awarded!`
                        : ''}
                    </span>
                  </div>
                  {recallResult.scheduledRecallTags.length > 0 && (
                    <div className="career-pills-row">
                      <span className="career-scope-pill">
                        Queued in 1d-&gt;14d Recall Vault:
                      </span>
                      {recallResult.scheduledRecallTags.map((tag) => (
                        <span key={tag} className="career-chip is-alert">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              <div className="career-footer-nav">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveStage(3)}
                >
                  Back to Stage 4
                </button>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {!recallResult ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!recallAllAnswered || isSavingStage}
                      onClick={handleSubmitRecall}
                    >
                      {isSavingStage ? (
                        <Loader2
                          size={15}
                          className="career-spin"
                          aria-hidden="true"
                        />
                      ) : null}
                      Submit 90-Second Recall
                    </button>
                  ) : (
                    <>
                      {!recallResult.passed && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setRecallResult(null);
                            setRecallAnswers({});
                            setRecallSecondsLeft(genomeRecall.targetSeconds);
                          }}
                        >
                          Retry Recall Sprint
                        </button>
                      )}
                      {nextLessonId ? (
                        <Link
                          href={`/career/lessons/${nextLessonId}?track=${initialTrack}`}
                          className="btn btn-primary"
                        >
                          Next Career Lesson
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      ) : (
                        <Link
                          href={`/career?track=${initialTrack}`}
                          className="btn btn-primary"
                        >
                          Return to Career Studio
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
