'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FolderKanban,
  Keyboard,
  Loader2,
  Mic,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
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
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  recordCareerStageCompletionAction,
  submitCareerFoundationMasteryAction,
  submitCareerRecallSprintAction,
} from '@/lib/career/actions';
import {
  CAREER_EMPLOYER_BAR_PROFILES,
  CAREER_FIVE_STAGES,
  CAREER_STORY_ARCHETYPE_META,
  CAREER_STORY_ARCHETYPE_ORDER,
  computeCareerLessonCompletionPct,
  normalizeCareerCompletedStages,
} from '@/lib/career/rubric-math';
import {
  evaluateCareerSpokenPitch,
  evaluateReverseInterviewQuestions,
} from '@/lib/career/story-vault-pitch-evaluator';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import type { WhisperAcousticTelemetry } from '@/lib/speaking/helpers';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerAuthoredLessonEntry,
  CareerCoreSpiralBridgeTarget,
  CareerEmployerBarId,
  CareerExperienceTier,
  CareerLessonCatalogItem,
  CareerLessonProgressRecord,
  CareerModuleCode,
  CareerReverseInterviewQaEvaluation,
  CareerSpokenPitchEvaluation,
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard,
  CareerTrackId,
} from '@/types/career';

interface CareerLessonWorkspaceClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  experienceTier: CareerExperienceTier;
  initialStoryVault: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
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
  experienceTier,
  initialStoryVault,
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
  const stepperTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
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

  // Stage 4 (Hiring Committee Studio + C1 Spoken Pitch & Reverse Q&A)
  const [studioAnswers, setStudioAnswers] = useState<Record<string, string>>(
    {}
  );
  const [pitchInputMode, setPitchInputMode] = useState<'voice' | 'typed'>(
    'voice'
  );
  const [spokenPitchTranscript, setSpokenPitchTranscript] = useState('');
  const [spokenPitchDurationSec, setSpokenPitchDurationSec] = useState<
    number | undefined
  >(undefined);
  const [pitchAcousticTelemetry, setPitchAcousticTelemetry] = useState<
    WhisperAcousticTelemetry | undefined
  >(undefined);
  const [reverseQuestionText, setReverseQuestionText] = useState('');
  const [showPitchModel, setShowPitchModel] = useState(false);
  const [isRecordingPitch, setIsRecordingPitch] = useState(false);
  const [pitchRecSec, setPitchRecSec] = useState(0);
  const [isTranscribingPitch, setIsTranscribingPitch] = useState(false);
  const [pitchAudioError, setPitchAudioError] = useState<string | null>(null);
  const [lastFailedPitchBlob, setLastFailedPitchBlob] =
    useState<RecordedAudioResult | null>(null);

  const pitchRecorderRef = useRef<AudioRecorderController | null>(null);
  const pitchTimerRef = useRef<number | null>(null);

  const [studioSubmitted, setStudioSubmitted] = useState<{
    scorePct: number;
    estimatedBarsScore: number;
    passed: boolean;
    pitchEvaluation?: CareerSpokenPitchEvaluation;
    reverseQaEvaluation?: CareerReverseInterviewQaEvaluation;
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
    const unsubSignOut = subscribeLabSignOut(() => {
      pitchRecorderRef.current?.cancel();
      setIsRecordingPitch(false);
      stopSpeechPlayback();
    });
    return () => {
      unsubscribe();
      unsubSignOut();
      if (pitchTimerRef.current !== null) {
        window.clearInterval(pitchTimerRef.current);
      }
      pitchRecorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const savedVaultCards = useMemo(() => {
    return CAREER_STORY_ARCHETYPE_ORDER.map((k) => initialStoryVault[k]).filter(
      (c): c is CareerStoryVaultCard =>
        Boolean(
          c &&
            (c.storyTitle.trim().length > 0 ||
              c.personalIActions.trim().length > 0)
        )
    );
  }, [initialStoryVault]);

  const livePitchPreview = useMemo(() => {
    if (!spokenPitchTranscript.trim()) return null;
    return evaluateCareerSpokenPitch({
      transcript: spokenPitchTranscript,
      durationSec: spokenPitchDurationSec,
      experienceTier,
      acousticTelemetry: pitchAcousticTelemetry,
    });
  }, [
    spokenPitchTranscript,
    spokenPitchDurationSec,
    experienceTier,
    pitchAcousticTelemetry,
  ]);

  const liveReverseQaPreview = useMemo(() => {
    if (!reverseQuestionText.trim()) return null;
    return evaluateReverseInterviewQuestions(reverseQuestionText);
  }, [reverseQuestionText]);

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
  const stepTone = getProgressTone(completionPct);
  const highestMastered =
    completedStages.length > 0 ? Math.max(...completedStages) : 0;
  const progressAnchor = Math.max(activeStage, highestMastered);
  const stepperProgressPct = Math.round((progressAnchor / 4) * 100);
  const stepperTone = getProgressTone(stepperProgressPct);

  const handleStepperKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    const count = CAREER_FIVE_STAGES.length;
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
    stopSpeechPlayback();
    setActiveStage(nextIndex);
    stepperTabRefs.current[nextIndex]?.focus();
  };

  const employerBarProfile = CAREER_EMPLOYER_BAR_PROFILES[targetEmployerBar];

  if (!authoredLesson) {
    return (
      <div className="career-lesson-shell">
        <header className="lesson-stage-header">
          <div className="lesson-stage-top-links">
            <div className="lesson-stage-node-pills">
              <Link
                href={`/career?track=${initialTrack}`}
                className="lesson-node-link"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Career Studio · {moduleCode}</span>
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
                <span>Planned Wave CAR-{slot.deliveryWave}</span>
              </div>
            </div>
            <div className="lesson-stage-right-pills">
              <span className="badge badge-amber mono">
                Wave CAR-{slot.deliveryWave}
              </span>
            </div>
          </div>
        </header>

        <section className="career-stage-panel">
          <h2 className="career-stage-heading">
            Scheduled for Wave CAR-{slot.deliveryWave}
          </h2>
          <p className="career-subtitle">{slot.summary}</p>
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

  const uploadPitchBlob = async (recorded: RecordedAudioResult) => {
    setIsTranscribingPitch(true);
    setPitchAudioError(null);
    const controller = new AbortController();
    const tid = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );
    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([recorded.blob], `career-c1-pitch.${ext}`, {
        type: recorded.mimeType || 'audio/webm',
      });
      const fd = new FormData();
      fd.append('audio', file);
      fd.append('clientDurationSec', String(recorded.durationSec));
      if (recorded.vadTelemetry) {
        fd.append(
          'vadPhonationRatio',
          String(recorded.vadTelemetry.phonationRatio)
        );
      }
      const res = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: fd,
        signal: controller.signal,
      });
      if (!res.ok) {
        let payloadError: string | null = null;
        try {
          const errJson = (await res.json()) as { error?: string };
          payloadError = errJson.error ?? null;
        } catch {
          payloadError = null;
        }
        const resolved = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError,
          fallbackMessage:
            'Could not transcribe your pitch. Retry upload or switch to Quiet-Lab typing.',
        });
        setPitchAudioError(resolved.message);
        setLastFailedPitchBlob(recorded);
        return;
      }
      const data = (await res.json()) as {
        transcript?: string;
        verifiedDurationSec?: number;
        acousticTelemetry?: WhisperAcousticTelemetry;
      };
      const text = (data.transcript ?? '').trim();
      if (!text) {
        setPitchAudioError(
          'No clear speech detected — verify headset mute or switch to Quiet-Lab typing.'
        );
        setLastFailedPitchBlob(recorded);
        return;
      }
      setSpokenPitchTranscript((prev) =>
        prev.trim() ? `${prev.trim()} ${text}` : text
      );
      setSpokenPitchDurationSec(
        Math.max(1, data.verifiedDurationSec || recorded.durationSec)
      );
      if (data.acousticTelemetry) {
        setPitchAcousticTelemetry(data.acousticTelemetry);
      }
      setLastFailedPitchBlob(null);
      showToast('Spoken pitch transcribed cleanly.', 'success');
    } catch (err) {
      setPitchAudioError(
        resolveNetworkCatchError(
          err,
          'Upload interrupted on slow Wi-Fi — click Retry Upload.'
        )
      );
      setLastFailedPitchBlob(recorded);
    } finally {
      window.clearTimeout(tid);
      setIsTranscribingPitch(false);
    }
  };

  const handleTogglePitchRecording = async () => {
    stopSpeechPlayback();
    setPitchAudioError(null);
    if (isRecordingPitch) {
      if (pitchTimerRef.current !== null) {
        window.clearInterval(pitchTimerRef.current);
        pitchTimerRef.current = null;
      }
      setIsRecordingPitch(false);
      try {
        const recorded = await pitchRecorderRef.current?.stop();
        if (recorded && recorded.blob.size > 0) {
          await uploadPitchBlob(recorded);
        }
      } catch (err) {
        setPitchAudioError(mapAudioError(err));
      }
      return;
    }
    if (!pitchRecorderRef.current) {
      pitchRecorderRef.current = createAudioRecorder();
    }
    try {
      setPitchRecSec(0);
      await pitchRecorderRef.current.start();
      setIsRecordingPitch(true);
      pitchTimerRef.current = window.setInterval(() => {
        setPitchRecSec((p) => p + 1);
      }, 1000);
    } catch (err) {
      setPitchAudioError(mapAudioError(err));
      setPitchInputMode('typed');
    }
  };

  const handleSubmitStudio = async () => {
    if (committeeStudio.kind !== 'committee_simulator') return;
    stopSpeechPlayback();
    const requiresSpokenPhase = Boolean(committeeStudio.spokenPitchPrompt);
    if (requiresSpokenPhase && spokenPitchTranscript.trim().length < 25) {
      showToast(
        'Deliver or type your 60–75s Present-Past-Future pitch in Phase 2 before submitting.',
        'warn'
      );
      return;
    }
    if (requiresSpokenPhase && reverseQuestionText.trim().length < 10) {
      showToast(
        'Enter your Final-5-Minute Reverse Question for the panel before submitting.',
        'warn'
      );
      return;
    }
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
        ...(requiresSpokenPhase
          ? {
              spokenPitchTranscript,
              spokenPitchDurationSec:
                spokenPitchDurationSec ??
                Math.round(
                  (spokenPitchTranscript.trim().split(/\s+/).length / 138) * 60
                ),
              reverseQuestionText,
              experienceTier,
              acousticTelemetry: pitchAcousticTelemetry,
            }
          : {}),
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
        pitchEvaluation: res.pitchEvaluation,
        reverseQaEvaluation: res.reverseQaEvaluation,
      });
      showToast(
        res.passed
          ? `Stage 4 passed: ${res.scorePct}% MCQ + ${res.estimatedBarsScore.toFixed(2)} BARS!`
          : `Stage 4 needs polish (${res.estimatedBarsScore.toFixed(2)} BARS) — inspect pitch & reverse Q&A coaching below.`,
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
      {/* ── Unified "Units" Daylight Lesson Header ── */}
      <header className="lesson-stage-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link
              href={`/career?track=${initialTrack}`}
              className="lesson-node-link"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Career Studio · {moduleCode}</span>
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
                Focused for {studentFirstName} · Target Bar:{' '}
                {employerBarProfile.shortLabel} · {slot.estimatedTotalMin} min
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

      {/* ── Connected Filament 5-Stage Career Orb Stepper ── */}
      <nav
        className="stepper stepper-connected career-connected-stepper"
        data-tour="career-lesson-stepper"
        role="tablist"
        aria-label="5-Stage Career Lesson Progress"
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

        {CAREER_FIVE_STAGES.map((stage) => {
          const isActive = activeStage === stage.index;
          const isDone = completedStages.includes(stage.index);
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
              onClick={() => {
                stopSpeechPlayback();
                setActiveStage(stage.index);
              }}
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
                  {isDone ? '✓ Done' : `Stage ${stage.index + 1}`}
                </span>
              </div>
              <span className="step-title">{stage.label}</span>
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
            experienceTier={experienceTier}
            storyVault={initialStoryVault}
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
            experienceTier={experienceTier}
            storyVault={initialStoryVault}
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

          {/* ── Phase 2 (C1): Live 60–75s Spoken Pitch Production & Final-5-Min Reverse Q&A ── */}
          {committeeStudio.spokenPitchPrompt && (
            <div className="career-pitch-phase-card">
              <div className="career-pills-row">
                <span className="career-chip is-gold">
                  Phase 2 · Live {committeeStudio.spokenPitchPrompt.targetDurationSec}s Spoken Pitch + Final-5m Reverse Q&amp;A
                </span>
                <span className="career-scope-pill">
                  Required to Unlock Stage 5
                </span>
              </div>

              <div className="career-card-title">
                {committeeStudio.spokenPitchPrompt.promptTitle}
              </div>
              <p className="career-rule-text">
                {committeeStudio.spokenPitchPrompt.scenarioPrompt}
              </p>

              {savedVaultCards.length > 0 && (
                <div className="career-pills-row">
                  <span className="career-scope-pill">
                    <FolderKanban size={13} aria-hidden="true" /> Pull Anchor
                    From My 6-Story Vault:
                  </span>
                  {savedVaultCards.map((vc) => (
                    <button
                      key={vc.archetypeSlot}
                      type="button"
                      className="career-pill-btn"
                      onClick={() => {
                        const snippet = [
                          vc.personalIActions.trim(),
                          vc.quantifiedMetricResult.trim(),
                        ]
                          .filter(Boolean)
                          .join(' ');
                        if (snippet) {
                          setSpokenPitchTranscript((prev) =>
                            prev.trim() ? `${prev.trim()} ${snippet}` : snippet
                          );
                          showToast(
                            `Inserted anchor from "${CAREER_STORY_ARCHETYPE_META[vc.archetypeSlot].shortTag}".`,
                            'success'
                          );
                        }
                      }}
                    >
                      + {CAREER_STORY_ARCHETYPE_META[vc.archetypeSlot].shortTag}
                    </button>
                  ))}
                </div>
              )}

              <div className="career-recorder-bar">
                <button
                  type="button"
                  className={`career-track-btn${pitchInputMode === 'voice' ? ' is-active' : ''}`}
                  onClick={() => setPitchInputMode('voice')}
                >
                  <Mic size={14} aria-hidden="true" />
                  Voice Mic Mode
                </button>
                <button
                  type="button"
                  className={`career-track-btn${pitchInputMode === 'typed' ? ' is-active' : ''}`}
                  onClick={() => setPitchInputMode('typed')}
                >
                  <Keyboard size={14} aria-hidden="true" />
                  Quiet-Lab Typed Mode
                </button>
                {pitchInputMode === 'voice' && (
                  <button
                    type="button"
                    className={`btn btn-sm ${isRecordingPitch ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={isTranscribingPitch}
                    onClick={handleTogglePitchRecording}
                  >
                    {isRecordingPitch ? (
                      <>
                        <Square size={13} aria-hidden="true" />
                        Stop Pitch ({pitchRecSec}s)
                      </>
                    ) : isTranscribingPitch ? (
                      <>
                        <Loader2
                          size={13}
                          className="career-spin"
                          aria-hidden="true"
                        />
                        Transcribing...
                      </>
                    ) : (
                      <>
                        <Mic size={13} aria-hidden="true" />
                        Record 75s Pitch
                      </>
                    )}
                  </button>
                )}
                {lastFailedPitchBlob && !isTranscribingPitch && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => uploadPitchBlob(lastFailedPitchBlob)}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Retry Upload
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowPitchModel((prev) => !prev)}
                >
                  {showPitchModel ? 'Hide Model Pitch & Question' : 'View Model Pitch & Question'}
                </button>
              </div>

              {pitchAudioError && (
                <div className="career-review-note is-miss">
                  {pitchAudioError}
                </div>
              )}

              {showPitchModel && (
                <div className="career-shift-box">
                  <div className="career-pills-row">
                    <span className="career-box-label">
                      Strong-Hire 75s Reference Pitch &amp; Reverse Question
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        speakEnglishText(
                          committeeStudio.spokenPitchPrompt!.modelSpokenPitch,
                          0.97,
                          'diana'
                        )
                      }
                    >
                      <Volume2 size={13} aria-hidden="true" />
                      Hear Pitch Model
                    </button>
                  </div>
                  <p className="career-rule-text">
                    {committeeStudio.spokenPitchPrompt.modelSpokenPitch}
                  </p>
                  <p className="career-card-summary" style={{ color: '#064E3B' }}>
                    <strong>Model Reverse Question:</strong>{' '}
                    {committeeStudio.spokenPitchPrompt.modelReverseQuestion}
                  </p>
                </div>
              )}

              <div className="career-field-stack">
                <label htmlFor="career-c1-spoken-pitch">
                  Your 60–75s Spoken Pitch (Present Hook -&gt; Past &quot;I&quot;
                  Metric Proof -&gt; Future Fit)
                </label>
                <textarea
                  id="career-c1-spoken-pitch"
                  className="career-textarea"
                  rows={4}
                  autoComplete="off"
                  placeholder="Currently I lead / own... Last quarter I built / audited... cutting [metric from X to Y]... What excites me about your role is..."
                  value={spokenPitchTranscript}
                  onChange={(e) => {
                    setSpokenPitchTranscript(e.target.value);
                    if (studioSubmitted) setStudioSubmitted(null);
                  }}
                />
              </div>

              {livePitchPreview && (
                <div className="career-pillar-grid">
                  <span
                    className={`career-pillar-chip${livePitchPreview.pillarChecklist.presentHook ? ' is-hit' : ''}`}
                  >
                    Present Hook:{' '}
                    {livePitchPreview.pillarChecklist.presentHook
                      ? 'Locked'
                      : 'Open in Present'}
                  </span>
                  <span
                    className={`career-pillar-chip${livePitchPreview.pillarChecklist.pastProof ? ' is-hit' : ''}`}
                  >
                    Past &quot;I&quot; Proof + Metric:{' '}
                    {livePitchPreview.pillarChecklist.pastProof
                      ? 'Locked'
                      : 'Add Metric / [VERIFY METRIC]'}
                  </span>
                  <span
                    className={`career-pillar-chip${livePitchPreview.pillarChecklist.futureAlignment ? ' is-hit' : ''}`}
                  >
                    Future Role Fit:{' '}
                    {livePitchPreview.pillarChecklist.futureAlignment
                      ? 'Locked'
                      : 'Bridge to Role'}
                  </span>
                  <span
                    className={`career-pillar-chip${livePitchPreview.pillarChecklist.executiveProsody ? ' is-hit' : ''}`}
                  >
                    Executive Tone &amp; Budget ({livePitchPreview.signals.wordCount}w)
                  </span>
                </div>
              )}

              <div className="career-field-stack">
                <label htmlFor="career-c1-reverse-qa">
                  Final 5 Minutes: Ask Your Reverse Question to the Panel
                </label>
                <p className="career-card-summary">
                  {committeeStudio.spokenPitchPrompt.reverseQuestionContext}
                </p>
                <textarea
                  id="career-c1-reverse-qa"
                  className="career-textarea"
                  rows={2}
                  autoComplete="off"
                  placeholder="e.g., What separates someone who meets expectations from someone who excels in the first 90 days, and what is the toughest roadmap trade-off this quarter?"
                  value={reverseQuestionText}
                  onChange={(e) => {
                    setReverseQuestionText(e.target.value);
                    if (studioSubmitted) setStudioSubmitted(null);
                  }}
                />
              </div>

              {liveReverseQaPreview && (
                <div className="career-pills-row">
                  <span
                    className={`career-chip${liveReverseQaPreview.passed ? '' : ' is-alert'}`}
                  >
                    Reverse Q&amp;A Signal:{' '}
                    {liveReverseQaPreview.reverseQaBars.toFixed(2)} / 5.00 BARS
                  </span>
                  {liveReverseQaPreview.detectedArchetypes.map((arch) => (
                    <span key={arch} className="career-chip">
                      {arch.replace(/_/g, ' ')}
                    </span>
                  ))}
                  {liveReverseQaPreview.detectedTraps.map((trap) => (
                    <span key={trap} className="career-chip is-alert">
                      Trap: {trap.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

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
                  Committee Studio Result: {studioSubmitted.scorePct}% MCQ ·{' '}
                  {studioSubmitted.estimatedBarsScore.toFixed(2)} / 5.00 BARS
                </span>
              </div>
              {studioSubmitted.pitchEvaluation && (
                <p className="career-card-summary">
                  <strong>Spoken Pitch:</strong>{' '}
                  {studioSubmitted.pitchEvaluation.overallBars.toFixed(2)} BARS (
                  {studioSubmitted.pitchEvaluation.passed ? 'Passed' : 'Revise'}
                  )
                  {studioSubmitted.pitchEvaluation.coachingFlags[0]
                    ? ` — ${studioSubmitted.pitchEvaluation.coachingFlags[0]}`
                    : ''}
                </p>
              )}
              {studioSubmitted.reverseQaEvaluation && (
                <p className="career-card-summary">
                  <strong>Reverse Q&amp;A:</strong>{' '}
                  {studioSubmitted.reverseQaEvaluation.reverseQaBars.toFixed(2)}{' '}
                  BARS (
                  {studioSubmitted.reverseQaEvaluation.passed
                    ? 'Passed'
                    : 'Revise'}
                  )
                  {studioSubmitted.reverseQaEvaluation.coachingFeedback[0]
                    ? ` — ${studioSubmitted.reverseQaEvaluation.coachingFeedback[0]}`
                    : ''}
                </p>
              )}
              <p className="career-rule-text">
                {studioSubmitted.passed
                  ? 'Strong committee judgment, spoken pitch, and closing inquiry — proceed to Stage 5 to lock in your 90-second Genome Recall and earn +45 Fluency XP.'
                  : 'Review the highlighted rationales and Phase 2 coaching notes above, then re-submit to unlock Stage 5.'}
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
