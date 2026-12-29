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
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  Square,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { OlevelBoardOralMasteryStudio } from '@/components/features/olevel/OlevelBoardOralMasteryStudio';
import { OlevelPaper1ReadingSummaryStudio } from '@/components/features/olevel/OlevelPaper1ReadingSummaryStudio';
import { OlevelPaper2WritingCompositionStudio } from '@/components/features/olevel/OlevelPaper2WritingCompositionStudio';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
} from '@/lib/audio/recorder';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import {
  saveOlevelLessonStageAction,
  type SaveOlevelLessonStageResult,
} from '@/lib/olevel/actions';
import {
  buildOlevelLessonDraftKey,
  clearAllOlevelDraftSnapshots,
  loadOlevelDraftSnapshot,
  removeOlevelDraftSnapshot,
  saveOlevelDraftSnapshot,
} from '@/lib/olevel/draft-autosave';
import {
  analyzeOlevelScriptSignals,
  computeOlevelLessonCompletionPct,
  normalizeOlevelCompletedStages,
  OLEVEL_FIVE_STAGES,
  OLEVEL_TRACK_PROFILES,
} from '@/lib/olevel/mark-scheme-math';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  OlevelAuthoredLessonEntry,
  OlevelBoardOralSubmissionPayload,
  OlevelExamTrackId,
  OlevelLessonCatalogItem,
  OlevelLessonProgressRecord,
  OlevelModuleCode,
  OlevelPaper1SubmissionPayload,
  OlevelPaper2SubmissionPayload,
} from '@/types/olevel';

interface OlevelLessonWorkspaceClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  initialTrack: OlevelExamTrackId;
  moduleCode: OlevelModuleCode;
  moduleTitle: string;
  slot: OlevelLessonCatalogItem;
  authoredLesson: OlevelAuthoredLessonEntry | null;
  nextLessonId: string | null;
  initialProgress: OlevelLessonProgressRecord;
  initialStageIndex: number;
}

export function OlevelLessonWorkspaceClient({
  studentFirstName,
  initialUrduSupport,
  initialTrack,
  moduleCode,
  moduleTitle,
  slot,
  authoredLesson,
  nextLessonId,
  initialProgress,
  initialStageIndex,
}: OlevelLessonWorkspaceClientProps) {
  void studentFirstName;

  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [activeStage, setActiveStage] = useState<number>(initialStageIndex);
  const [completedStages, setCompletedStages] = useState<number[]>(() =>
    normalizeOlevelCompletedStages(initialProgress.completedStages)
  );
  const stepperTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Stage 1 micro-check
  const [microPick, setMicroPick] = useState<string>(
    initialProgress.coreMicroCheckPassed && authoredLesson
      ? authoredLesson.content.examinerBriefing.microCheck.correctAnswer
      : ''
  );

  // Stage 3 command-word triage
  const [triagePicks, setTriagePicks] = useState<Record<string, string>>({});

  // Stage 4 timed script & optional spoken defense (hydrated from masteryPayload)
  const savedMasteryPayload = initialProgress.masteryPayload ?? null;
  const isLegacyTimedStudio = Boolean(
    authoredLesson &&
      !authoredLesson.content.boardOralStudio &&
      !authoredLesson.content.paper2Studio &&
      !authoredLesson.content.paper1Studio
  );
  const lessonDraftKey = useMemo(
    () => buildOlevelLessonDraftKey(slot.id),
    [slot.id]
  );
  const [scriptDraft, setScriptDraft] = useState(
    () => savedMasteryPayload?.scriptText ?? ''
  );
  const [spokenDefenseDraft, setSpokenDefenseDraft] = useState(
    () => savedMasteryPayload?.spokenDefenseText ?? ''
  );
  const [draftStatusLabel, setDraftStatusLabel] = useState<string | null>(null);
  const hasHydratedDraftRef = useRef(false);
  const [showModelScript, setShowModelScript] = useState(false);
  const [studioResult, setStudioResult] =
    useState<SaveOlevelLessonStageResult | null>(() => {
      if (!savedMasteryPayload) return null;
      const hasEval = Boolean(
        savedMasteryPayload.signalAnalysis ||
          savedMasteryPayload.paper1Evaluation ||
          savedMasteryPayload.paper2Evaluation ||
          savedMasteryPayload.boardOralEvaluation ||
          savedMasteryPayload.spokenRehearsalFeedback
      );
      if (!hasEval) return null;
      return {
        ok: true,
        completedStages: normalizeOlevelCompletedStages(
          initialProgress.completedStages
        ),
        stagePassed: initialProgress.masteryPassed,
        scorePct: initialProgress.masteryScorePct ?? undefined,
        estimatedGradeLabel: initialProgress.estimatedGradeLabel ?? undefined,
        signalAnalysis: savedMasteryPayload.signalAnalysis,
        paper1Evaluation: savedMasteryPayload.paper1Evaluation,
        paper2Evaluation: savedMasteryPayload.paper2Evaluation,
        boardOralEvaluation: savedMasteryPayload.boardOralEvaluation,
        spokenRehearsalFeedback: savedMasteryPayload.spokenRehearsalFeedback,
        anchorHits: savedMasteryPayload.anchorHits,
        xpAwarded: 0,
      };
    });
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  // Stage 5 90s recall
  const [recallStarted, setRecallStarted] = useState(false);
  const [recallSecondsLeft, setRecallSecondsLeft] = useState(
    authoredLesson?.content.genomeRecall.targetSeconds ?? 90
  );
  const [recallAnswers, setRecallAnswers] = useState<Record<string, string>>({});
  const [recallResult, setRecallResult] =
    useState<SaveOlevelLessonStageResult | null>(null);

  useEffect(() => {
    const unsubUrdu = subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
    const unsubOut = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
      clearAllOlevelDraftSnapshots();
    });
    return () => {
      unsubUrdu();
      unsubOut();
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    if (!isLegacyTimedStudio) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const snap = loadOlevelDraftSnapshot<{
        scriptDraft?: string;
        spokenDefenseDraft?: string;
      }>(lessonDraftKey);
      if (snap?.payload) {
        if (
          typeof snap.payload.scriptDraft === 'string' &&
          snap.payload.scriptDraft.trim().length > 0
        ) {
          setScriptDraft(snap.payload.scriptDraft);
        }
        if (
          typeof snap.payload.spokenDefenseDraft === 'string' &&
          snap.payload.spokenDefenseDraft.trim().length > 0
        ) {
          setSpokenDefenseDraft(snap.payload.spokenDefenseDraft);
        }
        setDraftStatusLabel('Saved draft restored');
      }
      hasHydratedDraftRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [isLegacyTimedStudio, lessonDraftKey]);

  useEffect(() => {
    if (!isLegacyTimedStudio || !hasHydratedDraftRef.current) return;
    if (!scriptDraft.trim() && !spokenDefenseDraft.trim()) return;
    const timer = window.setTimeout(() => {
      const ok = saveOlevelDraftSnapshot(lessonDraftKey, {
        scriptDraft,
        spokenDefenseDraft,
      });
      if (ok) {
        setDraftStatusLabel('Auto-saved locally');
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [isLegacyTimedStudio, lessonDraftKey, scriptDraft, spokenDefenseDraft]);

  useEffect(() => {
    if (!recallStarted || recallResult) return;
    const id = window.setInterval(() => {
      setRecallSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [recallStarted, recallResult]);

  const trackProfile = OLEVEL_TRACK_PROFILES[initialTrack];
  const completionPct = computeOlevelLessonCompletionPct(completedStages);
  const stepTone = getProgressTone(completionPct);
  const highestMastered =
    completedStages.length > 0 ? Math.max(...completedStages) : 0;
  const progressAnchor = Math.max(activeStage, highestMastered);
  const stepperProgressPct = Math.round((progressAnchor / 4) * 100);
  const stepperTone = getProgressTone(stepperProgressPct);

  const liveScriptSignals = useMemo(() => {
    if (!authoredLesson || !scriptDraft.trim()) return null;
    const st = authoredLesson.content.timedScriptStudio;
    return analyzeOlevelScriptSignals(scriptDraft, st.taskKind, st.stimulusText, {
      hardWordCeiling: st.hardWordCeiling,
    });
  }, [authoredLesson, scriptDraft]);

  function goToStage(nextIdx: number) {
    stopSpeechPlayback();
    const clamped = Math.min(4, Math.max(0, nextIdx));
    setActiveStage(clamped);
    router.replace(
      `/olevel/lessons/${slot.id}?track=${encodeURIComponent(initialTrack)}&stage=${clamped + 1}`,
      { scroll: false }
    );
  }

  function handleStepperKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) {
    const count = OLEVEL_FIVE_STAGES.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % count;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;
    if (nextIndex === null || nextIndex === currentIndex) return;
    event.preventDefault();
    goToStage(nextIndex);
    stepperTabRefs.current[nextIndex]?.focus();
  }

  function handleCompleteSimpleStage(stageIdx: 0 | 1 | 2) {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: stageIdx,
        examTrack: initialTrack,
        coreMicroCheckPassed: stageIdx === 0 ? true : undefined,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save stage progress.', 'warn');
        return;
      }
      setCompletedStages(res.completedStages);
      goToStage(stageIdx + 1);
    });
  }

  function handleSubmitStudio() {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: 3,
        examTrack: initialTrack,
        scriptText: scriptDraft,
        spokenDefenseText: spokenDefenseDraft || undefined,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not evaluate script.', 'warn');
        return;
      }
      setStudioResult(res);
      setCompletedStages(res.completedStages);
      removeOlevelDraftSnapshot(lessonDraftKey);
      setDraftStatusLabel(null);
      showToast(
        res.stagePassed
          ? `Stage 4 Mastery Passed (${res.scorePct}% · ${res.estimatedGradeLabel})!`
          : `Scored ${res.scorePct}% — repair the Error-Genome findings below to pass Stage 4.`,
        res.stagePassed ? 'success' : 'warn'
      );
    });
  }

  function handleSubmitPaper1Studio(payload: OlevelPaper1SubmissionPayload) {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: 3,
        examTrack: initialTrack,
        paper1Submission: payload,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not grade Paper 1 submission.', 'warn');
        return;
      }
      setStudioResult(res);
      setCompletedStages(res.completedStages);
      removeOlevelDraftSnapshot(lessonDraftKey);
      showToast(
        res.stagePassed
          ? `Paper 1 Mastery Passed (${res.scorePct}% · ${res.estimatedGradeLabel})!`
          : `Scored ${res.scorePct}% — review the examiner findings below to pass Stage 4.`,
        res.stagePassed ? 'success' : 'warn'
      );
    });
  }

  function handleSubmitPaper2Studio(payload: OlevelPaper2SubmissionPayload) {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: 3,
        examTrack: initialTrack,
        paper2Submission: payload,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not grade Paper 2 submission.', 'warn');
        return;
      }
      setStudioResult(res);
      setCompletedStages(res.completedStages);
      removeOlevelDraftSnapshot(lessonDraftKey);
      showToast(
        res.stagePassed
          ? `Paper 2 Mastery Passed (${res.scorePct}% · ${res.estimatedGradeLabel})!`
          : `Scored ${res.scorePct}% — review the examiner rubric findings below to pass Stage 4.`,
        res.stagePassed ? 'success' : 'warn'
      );
    });
  }

  function handleSubmitBoardOralStudio(
    payload: OlevelBoardOralSubmissionPayload
  ) {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: 3,
        examTrack: initialTrack,
        boardOralSubmission: payload,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not grade Stage 4 submission.', 'warn');
        return;
      }
      setStudioResult(res);
      setCompletedStages(res.completedStages);
      showToast(
        res.stagePassed
          ? `Stage 4 Mastery Passed (${res.scorePct}% · ${res.estimatedGradeLabel})!`
          : `Scored ${res.scorePct}% — repair the examiner findings below to pass Stage 4.`,
        res.stagePassed ? 'success' : 'warn'
      );
    });
  }

  function handleSubmitRecall() {
    startTransition(async () => {
      const res = await saveOlevelLessonStageAction({
        lessonId: slot.id,
        moduleId: slot.moduleId,
        stageIndex: 4,
        examTrack: initialTrack,
        recallAnswers,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not score recall check.', 'warn');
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
          `5-Stage Lesson Mastered! +${res.xpAwarded} Fluency XP awarded.`,
          'success'
        );
      } else if (res.stagePassed) {
        showToast('90s Genome Recall passed cleanly!', 'success');
      } else {
        showToast(
          'Missed Error-Genome rule queued for 1d Spaced Recall.',
          'warn'
        );
      }
    });
  }

  async function handleToggleDefenseRecording() {
    stopSpeechPlayback();
    setAudioError(null);
    if (isRecording) {
      setIsRecording(false);
      try {
        const recorded = await recorderRef.current?.stop();
        if (!recorded || recorded.blob.size === 0) return;
        setIsTranscribing(true);
        const controller = new AbortController();
        const tid = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_UPLOAD_TIMEOUT_MS
        );
        try {
          const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
          const file = new File([recorded.blob], `olevel-defense.${ext}`, {
            type: recorded.mimeType || 'audio/webm',
          });
          const fd = new FormData();
          fd.append('audio', file);
          fd.append('clientDurationSec', String(recorded.durationSec));
          const res = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: fd,
            signal: controller.signal,
          });
          if (!res.ok) {
            const resolved = resolveApiClientError({
              status: res.status,
              retryAfterHeader: res.headers.get('Retry-After'),
              payloadError: null,
              fallbackMessage:
                'Transcription unavailable — switch to typed spoken defense below.',
            });
            setAudioError(resolved.message);
            return;
          }
          const data = (await res.json()) as { transcript?: string };
          const text = (data.transcript ?? '').trim();
          if (text) {
            setSpokenDefenseDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${text}` : text
            );
            showToast('Spoken defense transcribed cleanly.', 'success');
          }
        } catch (err) {
          setAudioError(
            resolveNetworkCatchError(
              err,
              'Audio upload interrupted — you can type your oral defense directly.'
            )
          );
        } finally {
          window.clearTimeout(tid);
          setIsTranscribing(false);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    try {
      const rec = createAudioRecorder();
      recorderRef.current = rec;
      await rec.start();
      setIsRecording(true);
    } catch (err) {
      setAudioError(mapAudioError(err));
    }
  }

  /* Branch A: Planned Wave Preview (!authoredLesson) */
  if (!authoredLesson) {
    return (
      <div className="olevel-lesson-shell">
        <header className="lesson-stage-header">
          <div className="lesson-stage-top-links">
            <div className="lesson-stage-node-pills">
              <Link
                href={`/olevel?track=${initialTrack}`}
                className="lesson-node-link"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>O-Level &amp; Board Studio · {moduleCode}</span>
              </Link>
            </div>
          </div>

          <div className="lesson-stage-title-row">
            <div>
              <h1 className="lesson-stage-heading">
                Lesson {slot.orderIndex} · {slot.title}
              </h1>
              <div className="lesson-stage-meta">
                <span className="badge badge-stage-prominent">
                  {moduleTitle}
                </span>
                <span>Lesson Preview</span>
              </div>
            </div>
            <div className="lesson-stage-right-pills">
              <span className="badge badge-amber">Preview</span>
            </div>
          </div>
        </header>

        <section className="olevel-stage-panel">
          <h2 className="olevel-stage-heading">Lesson Blueprint Preview</h2>
          <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
            {slot.summary}
          </p>
          <p className="olevel-card-summary">
            Meanwhile, all foundational Unit 1 lessons and your Core SpeakUp
            spiral bridges below are 100% live today.
          </p>
          <div className="olevel-module-eyebrow">
            {slot.coreUnitBridges.map((br) => (
              <Link
                key={br.coreLessonId}
                href={`/lessons/${br.coreLessonId}`}
                className="olevel-priority-path-chip"
              >
                <span>
                  Core Refresh: Unit {br.coreUnitNumber} · {br.coreLessonTitle}{' '}
                  →
                </span>
              </Link>
            ))}
          </div>
          <div>
            <Link
              href={`/olevel/lessons/ob1-l1?track=${initialTrack}`}
              className="btn btn-primary btn-sm"
            >
              <span>Start Unit 1 · Lesson 1 →</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const {
    examinerBriefing,
    markSchemeContrast,
    commandWordTriage,
    paper1Studio,
    paper2Studio,
    boardOralStudio,
    timedScriptStudio,
    genomeRecall,
  } = authoredLesson.content;

  const microCheckCorrect =
    microPick === examinerBriefing.microCheck.correctAnswer;
  const triageAllAnswered = commandWordTriage.items.every((it) =>
    Boolean(triagePicks[it.id])
  );
  const triageCorrectCount = commandWordTriage.items.filter(
    (it) => triagePicks[it.id] === it.correctAnswer
  ).length;
  const recallAllAnswered = genomeRecall.items.every((it) =>
    Boolean(recallAnswers[it.id])
  );

  const formattedRecallClock = `${Math.floor(recallSecondsLeft / 60)}:${String(
    recallSecondsLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="olevel-lesson-shell">
      {/* Unified "Units" Daylight Lesson Header */}
      <header className="lesson-stage-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link
              href={`/olevel?track=${initialTrack}`}
              className="lesson-node-link"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>O-Level &amp; Board Studio · {moduleCode}</span>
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
                {trackProfile.shortLabel} · {slot.estimatedTotalMin} min total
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

      {/* Connected Filament 5-Stage Orb Stepper */}
      <nav
        className="stepper stepper-connected"
        data-tour="olevel-lesson-stepper"
        role="tablist"
        aria-label="O-Level 5-stage lesson progression"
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

        {OLEVEL_FIVE_STAGES.map((stage) => {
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
              onClick={() => goToStage(stage.index)}
              onKeyDown={(e) => handleStepperKeyDown(e, stage.index)}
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

      {/* STAGE 1 — EXAMINER BRIEFING */}
      {activeStage === 0 ? (
        <section
          className="olevel-stage-panel"
          data-tour="olevel-stage-workspace"
        >
          <div className="olevel-guided-path-row">
            <h2 className="olevel-stage-heading">
              Stage 1 · Principal Examiner Briefing
            </h2>
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={() =>
                speakEnglishText(
                  `${examinerBriefing.principalExaminerTruth} ${examinerBriefing.aStarShiftRule}`,
                  0.95
                )
              }
            >
              <Volume2 size={14} aria-hidden="true" />
              <span>Hear Examiner Briefing</span>
            </button>
          </div>

          <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
            {examinerBriefing.principalExaminerTruth}
          </p>

          <div className="olevel-contrast-grid">
            <div className="olevel-trap-box">
              <span className="olevel-box-label">
                Pakistani Candidate Mark-Loss Trap
              </span>
              <p className="olevel-card-summary" style={{ color: '#7F1D1D' }}>
                {examinerBriefing.pakistaniMarkLossTrap}
              </p>
            </div>
            <div className="olevel-shift-box">
              <span className="olevel-box-label">A* / A1 Mark-Scheme Shift</span>
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {examinerBriefing.aStarShiftRule}
              </p>
            </div>
          </div>

          {urduSupport ? (
            <UrduGloss text={examinerBriefing.urduSummary} />
          ) : null}

          <table className="olevel-timing-table">
            <thead>
              <tr>
                <th>Exam Component</th>
                <th>Marks</th>
                <th>Time Budget</th>
                <th>Target Pace</th>
              </tr>
            </thead>
            <tbody>
              {examinerBriefing.timeAllocationRows.map((row) => (
                <tr key={row.section}>
                  <td>{row.section}</td>
                  <td className="mono">{row.marks}</td>
                  <td className="mono">{row.timeBudget}</td>
                  <td>{row.targetPace}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {slot.coreUnitBridges.length > 0 ? (
            <div
              className="olevel-module-eyebrow"
              data-tour="olevel-lesson-bridges"
            >
              <span className="olevel-box-label">Core SpeakUp Bridges:</span>
              {slot.coreUnitBridges.map((br) => (
                <Link
                  key={br.coreLessonId}
                  href={`/lessons/${br.coreLessonId}`}
                  className="olevel-priority-path-chip"
                >
                  <span>
                    Unit {br.coreUnitNumber}: {br.coreLessonTitle} →
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          <div className="olevel-stimulus-card">
            <span className="olevel-box-label">
              15-Second Examiner Micro-Check
            </span>
            <div className="olevel-card-title">
              {examinerBriefing.microCheck.questionText}
            </div>
            {examinerBriefing.microCheck.options.map((opt) => {
              const isPicked = microPick === opt;
              const isRight =
                opt === examinerBriefing.microCheck.correctAnswer;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`olevel-option-btn${
                    isPicked ? (isRight ? ' is-correct' : ' is-wrong') : ''
                  }`}
                  onClick={() => setMicroPick(opt)}
                >
                  {opt}
                </button>
              );
            })}
            {microPick ? (
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {examinerBriefing.microCheck.examinerExplanation}
              </p>
            ) : null}
          </div>

          <div className="olevel-card-footer">
            <span className="olevel-card-summary">
              Verify the 15s Micro-Check to lock in Stage 1.
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!microCheckCorrect || isPending}
              onClick={() => handleCompleteSimpleStage(0)}
            >
              <span>Continue to Stage 2: Mark-Scheme Contrast</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {/* STAGE 2 — MARK-SCHEME CONTRAST */}
      {activeStage === 1 ? (
        <section className="olevel-stage-panel">
          <h2 className="olevel-stage-heading">
            Stage 2 · Weak C/D vs. Band 5 (A*) Script Contrast
          </h2>
          <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
            {markSchemeContrast.framingNote}
          </p>

          {markSchemeContrast.pairs.map((pair) => (
            <div
              key={pair.id}
              style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
            >
              <div className="olevel-module-eyebrow">
                <span className="olevel-card-title">{pair.label}</span>
                <span className="olevel-policy-chip is-gold mono">
                  {pair.errorGenomeId}
                </span>
              </div>
              <div className="olevel-contrast-grid">
                <div className="olevel-trap-box">
                  <span className="olevel-box-label">{pair.weakBandLabel}</span>
                  <p className="olevel-card-summary" style={{ color: '#7F1D1D' }}>
                    {pair.weakScript}
                  </p>
                </div>
                <div className="olevel-shift-box">
                  <span className="olevel-box-label">
                    {pair.targetBandLabel}
                  </span>
                  <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                    {pair.targetScript}
                  </p>
                  <p className="olevel-card-summary">
                    <strong>Examiner Note:</strong> {pair.examinerAnnotation}
                  </p>
                  <div className="olevel-module-eyebrow">
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() => speakEnglishText(pair.targetScript, 0.96)}
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Hear A* Model</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => speakEnglishText(pair.targetScript, 0.84)}
                    >
                      <span>0.85x Slow</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="olevel-card-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => goToStage(0)}
            >
              <span>← Back to Stage 1</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isPending}
              onClick={() => handleCompleteSimpleStage(1)}
            >
              <span>Mark Contrast Reviewed &amp; Continue</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {/* STAGE 3 — COMMAND-WORD TRIAGE */}
      {activeStage === 2 ? (
        <section className="olevel-stage-panel">
          <h2 className="olevel-stage-heading">
            Stage 3 · Command-Word &amp; Mark-Scheme Triage
          </h2>
          <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
            {commandWordTriage.sprintNote}
          </p>

          {commandWordTriage.items.map((item, idx) => {
            const chosen = triagePicks[item.id];
            return (
              <div key={item.id} className="olevel-stimulus-card">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-policy-chip mono">
                    Triage {idx + 1} of {commandWordTriage.items.length}
                  </span>
                  <span className="olevel-policy-chip is-gold mono">
                    {item.errorGenomeId}
                  </span>
                </div>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {item.stimulusLine}
                </p>
                <div className="olevel-card-title">{item.questionText}</div>
                {item.options.map((opt) => {
                  const isPicked = chosen === opt;
                  const isRight = opt === item.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`olevel-option-btn${
                        isPicked ? (isRight ? ' is-correct' : ' is-wrong') : ''
                      }`}
                      onClick={() =>
                        setTriagePicks((prev) => ({
                          ...prev,
                          [item.id]: opt,
                        }))
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
                {chosen ? (
                  <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                    {item.explanation}
                  </p>
                ) : null}
              </div>
            );
          })}

          <div className="olevel-card-footer">
            <span className="olevel-policy-chip mono">
              Accuracy: {triageCorrectCount}/{commandWordTriage.items.length}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!triageAllAnswered || triageCorrectCount < 3 || isPending}
              onClick={() => handleCompleteSimpleStage(2)}
            >
              <span>Continue to Stage 4: Timed Script Studio</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {/* STAGE 4 — OB6 BOARD/ORAL STUDIO, PAPER 2 STUDIO, PAPER 1 STUDIO, OR TIMED SCRIPT STUDIO */}
      {activeStage === 3 ? (
        boardOralStudio ? (
          <OlevelBoardOralMasteryStudio
            spec={boardOralStudio}
            isSubmitting={isPending}
            evaluation={studioResult?.boardOralEvaluation ?? null}
            stageCompleted={completedStages.includes(3)}
            onSubmitBoardOral={handleSubmitBoardOralStudio}
            onProceedToStage5={() => goToStage(4)}
          />
        ) : paper2Studio ? (
          <OlevelPaper2WritingCompositionStudio
            lessonId={slot.id}
            spec={paper2Studio}
            isSubmitting={isPending}
            evaluation={studioResult?.paper2Evaluation ?? null}
            initialMasteryPayload={initialProgress.masteryPayload ?? null}
            spokenRehearsalFeedback={
              studioResult?.spokenRehearsalFeedback ??
              initialProgress.masteryPayload?.spokenRehearsalFeedback ??
              null
            }
            stageCompleted={completedStages.includes(3)}
            onSubmitPaper2={handleSubmitPaper2Studio}
            onProceedToStage5={() => goToStage(4)}
          />
        ) : paper1Studio ? (
          <OlevelPaper1ReadingSummaryStudio
            lessonId={slot.id}
            spec={paper1Studio}
            isSubmitting={isPending}
            evaluation={studioResult?.paper1Evaluation ?? null}
            initialMasteryPayload={initialProgress.masteryPayload ?? null}
            spokenRehearsalFeedback={
              studioResult?.spokenRehearsalFeedback ??
              initialProgress.masteryPayload?.spokenRehearsalFeedback ??
              null
            }
            stageCompleted={completedStages.includes(3)}
            onSubmitPaper1={handleSubmitPaper1Studio}
            onProceedToStage5={() => goToStage(4)}
          />
        ) : (
        <section className="olevel-stage-panel">
          <div className="olevel-guided-path-row">
            <div>
              <span className="olevel-policy-chip is-gold">
                {timedScriptStudio.examConditionLabel}
              </span>
              <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
                Stage 4 · {timedScriptStudio.taskTitle}
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowModelScript((prev) => !prev)}
            >
              <span>
                {showModelScript ? 'Hide A* Reference' : 'Inspect A* Reference'}
              </span>
            </button>
          </div>

          <div className="olevel-studio-split">
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div className="olevel-stimulus-card">
                <span className="olevel-box-label">
                  {timedScriptStudio.stimulusTitle}
                </span>
                <p
                  className="olevel-card-summary"
                  style={{ color: '#0F172A', whiteSpace: 'pre-line' }}
                >
                  {timedScriptStudio.stimulusText}
                </p>
              </div>

              <div className="olevel-shift-box">
                <span className="olevel-box-label">Exam Task Instruction</span>
                <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                  {timedScriptStudio.taskInstruction}
                </p>
              </div>

              {showModelScript ? (
                <div className="olevel-stimulus-card">
                  <span className="olevel-box-label">
                    {timedScriptStudio.modelResponseTitle}
                  </span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', whiteSpace: 'pre-line' }}
                  >
                    {timedScriptStudio.modelResponseText}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Bounded Sticky Right Script Editor Pane */}
            <div className="olevel-editor-pane">
              <div className="olevel-guided-path-row">
                <label
                  htmlFor="olevel-script-editor"
                  className="olevel-box-label"
                >
                  Timed Exam Script Editor
                </label>
                <div className="olevel-module-eyebrow">
                  {draftStatusLabel ? (
                    <span className="olevel-autosave-pill" role="status">
                      {draftStatusLabel}
                    </span>
                  ) : null}
                  <span
                    className={`olevel-word-gauge mono${
                      liveScriptSignals && liveScriptSignals.overWordLimitBy > 0
                        ? ' is-over-limit'
                        : ''
                    }`}
                  >
                    {liveScriptSignals?.wordCount ?? 0} words
                    {timedScriptStudio.hardWordCeiling
                      ? ` / ${timedScriptStudio.hardWordCeiling} max`
                      : ` (target ${timedScriptStudio.targetMinWords}–${timedScriptStudio.targetMaxWords})`}
                  </span>
                </div>
              </div>

              <textarea
                id="olevel-script-editor"
                className="olevel-script-textarea"
                placeholder="Write your own-words exam script here. Live Error-Genome checks run automatically as you draft..."
                value={scriptDraft}
                onChange={(e) => {
                  setScriptDraft(e.target.value);
                  if (studioResult) setStudioResult(null);
                }}
              />

              {liveScriptSignals && liveScriptSignals.findings.length > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  {liveScriptSignals.findings.map((finding) => (
                    <div
                      key={`${finding.genomeId}-${finding.label}`}
                      className={`olevel-finding-card${finding.severity === 'medium' ? ' is-medium' : ''}`}
                    >
                      <strong>
                        [{finding.genomeId}] {finding.label}:
                      </strong>{' '}
                      {finding.detail}
                      {finding.matchedSnippet
                        ? ` (“${finding.matchedSnippet}”)`
                        : ''}
                    </div>
                  ))}
                </div>
              ) : null}

              {timedScriptStudio.supportsSpokenDefense ? (
                <div className="olevel-stimulus-card">
                  <div className="olevel-guided-path-row">
                    <span className="olevel-box-label">
                      Optional 30s Spoken Reasoning Rehearsal · Sharpens
                      analytical clarity (not tested on written 1123 papers)
                    </span>
                    <button
                      type="button"
                      className={`btn ${isRecording ? 'btn-danger' : 'btn-outline-teal'} btn-sm`}
                      disabled={isTranscribing}
                      onClick={handleToggleDefenseRecording}
                    >
                      {isTranscribing ? (
                        <Loader2 size={14} aria-hidden="true" />
                      ) : isRecording ? (
                        <Square size={14} aria-hidden="true" />
                      ) : (
                        <Mic size={14} aria-hidden="true" />
                      )}
                      <span>
                        {isTranscribing
                          ? 'Transcribing...'
                          : isRecording
                            ? 'Stop Recording'
                            : 'Record Reasoning Rehearsal'}
                      </span>
                    </button>
                  </div>
                  <p className="olevel-card-summary">
                    {timedScriptStudio.spokenDefenseQuestion}
                  </p>
                  {audioError ? (
                    <div className="olevel-finding-card">
                      <AlertTriangle size={13} aria-hidden="true" /> {audioError}
                    </div>
                  ) : null}
                  <input
                    type="text"
                    aria-label="Spoken defense transcript or Quiet-Lab typed note"
                    className="olevel-sim-input"
                    placeholder="Optional spoken reasoning transcript (or Quiet-Lab typed reply)..."
                    value={spokenDefenseDraft}
                    onChange={(e) => setSpokenDefenseDraft(e.target.value)}
                  />
                  {studioResult?.spokenRehearsalFeedback?.evaluated ? (
                    <div
                      className={`olevel-spoken-rehearsal-feedback is-${studioResult.spokenRehearsalFeedback.reasoningStrength}`}
                      role="status"
                    >
                      <div className="olevel-spoken-rehearsal-head">
                        <span className="olevel-spoken-rehearsal-badge">
                          {studioResult.spokenRehearsalFeedback
                            .reasoningStrength === 'strong'
                            ? 'Strong Spoken Reasoning'
                            : studioResult.spokenRehearsalFeedback
                                  .reasoningStrength === 'developing'
                              ? 'Developing Spoken Reasoning'
                              : 'Add Causal Reasoning'}
                        </span>
                        <span className="olevel-policy-chip mono">
                          {studioResult.spokenRehearsalFeedback.wordCount}w ·{' '}
                          {
                            studioResult.spokenRehearsalFeedback.matchedAnchors
                              .length
                          }{' '}
                          anchors
                        </span>
                      </div>
                      <p className="olevel-spoken-rehearsal-note">
                        {studioResult.spokenRehearsalFeedback.coachingNote}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {studioResult ? (
                <div
                  className={`olevel-verdict-banner${studioResult.stagePassed ? '' : ' is-gap'}`}
                  role="status"
                >
                  <div className="olevel-verdict-head">
                    <span>
                      Script Score: {studioResult.scorePct}% (
                      {studioResult.estimatedGradeLabel})
                    </span>
                    <span>
                      {studioResult.stagePassed
                        ? 'Mastery Gate Passed ✓'
                        : 'Aim for >= 75% & zero overflow'}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="olevel-card-footer">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isPending || scriptDraft.trim().length < 30}
                  onClick={handleSubmitStudio}
                >
                  <span>
                    {isPending
                      ? 'Auditing Script...'
                      : 'Audit Script Against Mark Scheme'}
                  </span>
                </button>

                {completedStages.includes(3) || studioResult?.stagePassed ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => goToStage(4)}
                  >
                    <span>Proceed to Stage 5: 90s Recall →</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>
        )
      ) : null}

      {/* STAGE 5 — 90s GENOME RECALL */}
      {activeStage === 4 ? (
        <section
          className="olevel-stage-panel"
          data-tour="olevel-lesson-recall"
        >
          <div className="olevel-guided-path-row">
            <h2 className="olevel-stage-heading">
              Stage 5 · 90-Second Error-Genome Recall (+45 Fluency XP)
            </h2>
            <span className="olevel-policy-chip is-gold mono">
              <Clock size={13} aria-hidden="true" /> {formattedRecallClock}
            </span>
          </div>

          {!recallStarted && !recallResult ? (
            <div className="olevel-stimulus-card">
              <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                Lock in today’s mark-scheme rules under a calm 90-second timer.
                Passing all 5 stages awards <strong>+45 Fluency XP</strong>; any
                missed rule seeds automatically into your 1d–14d Error-Genome
                Spaced Recall queue.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setRecallStarted(true)}
                >
                  <span>Start 90s Genome Recall</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {genomeRecall.items.map((item, idx) => {
                const chosen = recallAnswers[item.id];
                const revealed = recallResult !== null;
                return (
                  <div key={item.id} className="olevel-stimulus-card">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-policy-chip mono">
                        Recall {idx + 1} of {genomeRecall.items.length}
                      </span>
                      <span className="olevel-policy-chip is-gold mono">
                        {item.errorGenomeId}
                      </span>
                    </div>
                    <div className="olevel-card-title">{item.questionText}</div>
                    {item.options.map((opt) => {
                      const isPicked = chosen === opt;
                      const isRight = opt === item.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={revealed}
                          className={`olevel-option-btn${
                            revealed
                              ? isRight
                                ? ' is-correct'
                                : isPicked
                                  ? ' is-wrong'
                                  : ''
                              : isPicked
                                ? ' is-selected'
                                : ''
                          }`}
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
                    {revealed ? (
                      <p
                        className="olevel-card-summary"
                        style={{ color: '#064E3B' }}
                      >
                        {item.explanation}
                      </p>
                    ) : null}
                  </div>
                );
              })}

              {recallResult ? (
                <div
                  className={`olevel-verdict-banner${recallResult.stagePassed ? '' : ' is-gap'}`}
                  role="status"
                >
                  <div className="olevel-verdict-head">
                    <span>
                      Recall Score: {recallResult.scorePct}%
                      {recallResult.xpAwarded > 0
                        ? ` · +${recallResult.xpAwarded} Fluency XP Awarded!`
                        : ''}
                    </span>
                    <div className="olevel-module-eyebrow">
                      {nextLessonId ? (
                        <Link
                          href={`/olevel/lessons/${nextLessonId}?track=${initialTrack}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Next Lesson →</span>
                        </Link>
                      ) : null}
                      <Link
                        href={`/olevel?track=${initialTrack}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <span>Back to Hub</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="olevel-card-footer">
                  <span className="olevel-card-summary">
                    Answer both closed-book checks to complete Stage 5.
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!recallAllAnswered || isPending}
                    onClick={handleSubmitRecall}
                  >
                    <span>
                      {isPending
                        ? 'Submitting Recall...'
                        : 'Submit 90s Genome Recall'}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
