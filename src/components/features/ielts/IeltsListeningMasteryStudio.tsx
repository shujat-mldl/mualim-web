'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Headphones,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Subtitles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import { submitIeltsListeningMasteryAction } from '@/lib/ielts/actions';
import {
  assignVoicesForListeningScript,
  countListeningAnswerWords,
  type IeltsListeningEvaluationResult,
  type IeltsListeningItemEvaluation,
} from '@/lib/ielts/listening-evaluator';
import {
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
  type DialogueSequenceController,
} from '@/lib/speech/tts';
import type {
  CoreSpiralBridgeTarget,
  IeltsListeningMapPlanSpec,
  IeltsMasteryStage,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

type ListeningMasteryPayload = Extract<IeltsMasteryStage, { kind: 'listening' }>;
type SinglePlayPhase = 'ready' | 'playing' | 'completed';

interface IeltsListeningMasteryStudioProps {
  lessonId: string;
  urduSupport?: boolean;
  mastery: ListeningMasteryPayload;
  spiralBridges: readonly IeltsSpiralBridgeRef[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialPayload: Record<string, unknown>;
  isStageCompleted: boolean;
  onBackToCore: () => void;
  onMasterySaved: (completedStages: number[]) => void;
  onAdvanceToRecall: () => void;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseInitialAnswers(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === 'string') {
      out[key] = val;
    }
  }
  return out;
}

function parseInitialEvaluation(
  raw: unknown
): IeltsListeningEvaluationResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<IeltsListeningEvaluationResult>;
  if (
    typeof candidate.correctCount === 'number' &&
    typeof candidate.totalQuestions === 'number' &&
    typeof candidate.estimatedBand === 'number' &&
    Array.isArray(candidate.items)
  ) {
    return candidate as IeltsListeningEvaluationResult;
  }
  return null;
}

function formatArchetypeLabel(archetype: string): string {
  switch (archetype) {
    case 'form_note_table_completion':
      return 'Form / Note Completion';
    case 'multiple_choice':
      return 'Multiple Choice';
    case 'map_plan_diagram_labelling':
      return 'Map / Floor-Plan Labelling';
    case 'matching_speakers_opinions':
      return 'Matching Speakers';
    case 'sentence_summary_completion':
      return 'Summary Completion';
    case 'short_answer':
      return 'Short Answer';
    default:
      return archetype.replace(/_/g, ' ');
  }
}

function ListeningNorthUpMapCanvas({
  spec,
  selectedLetters,
}: {
  spec: IeltsListeningMapPlanSpec;
  selectedLetters: ReadonlySet<string>;
}) {
  const toSvgX = (pct: number) => 42 + (Math.min(100, Math.max(0, pct)) / 100) * 416;
  const toSvgY = (pct: number) => 48 + (Math.min(100, Math.max(0, pct)) / 100) * 228;

  return (
    <div className="ielts-listening-map-card">
      <div className="ielts-listening-map-head">
        <div className="ielts-listening-map-title-row">
          <Compass size={16} aria-hidden="true" />
          <h3>{spec.title}</h3>
        </div>
        <span className="badge badge-teal mono">North-Up Plan</span>
      </div>

      <svg
        viewBox="0 0 500 340"
        className="ielts-listening-map-svg"
        role="img"
        aria-label={spec.title}
      >
        <rect
          x="14"
          y="14"
          width="472"
          height="312"
          rx="14"
          fill="#FBFDFC"
          stroke="#CBD5E1"
          strokeWidth="2"
        />

        {/* Dashed main corridors / walkways */}
        <line
          x1="44"
          y1="162"
          x2="456"
          y2="162"
          stroke="#94A3B8"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <line
          x1="250"
          y1="44"
          x2="250"
          y2="292"
          stroke="#94A3B8"
          strokeWidth="2"
          strokeDasharray="6 6"
        />

        {/* North-Up Compass Rose */}
        <g transform="translate(454, 48)">
          <circle
            cx="0"
            cy="0"
            r="20"
            fill="#F2FAF5"
            stroke="#0D6930"
            strokeWidth="1.5"
          />
          <polygon points="0,-13 -5,-2 5,-2" fill="#0D6930" />
          <text
            x="0"
            y="12"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill="#0F291E"
          >
            N
          </text>
        </g>

        {/* Fixed Landmarks */}
        {spec.fixedLandmarks.map((lm, idx) => {
          const cx = toSvgX(lm.xPct);
          const cy = toSvgY(lm.yPct);
          const boxWidth = Math.min(136, Math.max(76, lm.label.length * 7 + 18));
          return (
            <g key={`${lm.label}-${idx}`}>
              <rect
                x={cx - boxWidth / 2}
                y={cy - 14}
                width={boxWidth}
                height="28"
                rx="7"
                fill="#E2E8F0"
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#0F291E"
              >
                {lm.label}
              </text>
            </g>
          );
        })}

        {/* Candidate Zones (A–I) */}
        {spec.candidateZones.map((zone) => {
          const cx = toSvgX(zone.xPct);
          const cy = toSvgY(zone.yPct);
          const isChosen = selectedLetters.has(zone.letter.toUpperCase());
          return (
            <g key={zone.letter}>
              <circle
                cx={cx}
                cy={cy}
                r="17"
                fill={isChosen ? '#0D6930' : '#FFFFFF'}
                stroke="#0D6930"
                strokeWidth="2.5"
              />
              <text
                x={cx}
                y={cy + 5}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill={isChosen ? '#FFFFFF' : '#0F291E'}
              >
                {zone.letter}
              </text>
            </g>
          );
        })}

        {/* Bottom Entrance Marker */}
        <g transform="translate(250, 306)">
          <rect
            x="-92"
            y="-14"
            width="184"
            height="26"
            rx="13"
            fill="#0D6930"
          />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#FFFFFF"
          >
            Entrance: {spec.entranceLabel}
          </text>
        </g>
      </svg>
    </div>
  );
}

export function IeltsListeningMasteryStudio({
  lessonId,
  urduSupport = false,
  mastery,
  spiralBridges,
  spiralBridgeLookup,
  initialPayload,
  isStageCompleted,
  onBackToCore,
  onMasterySaved,
  onAdvanceToRecall,
}: IeltsListeningMasteryStudioProps) {
  const { showToast } = useToast();
  const storageKey = `ielts_listening_draft_${lessonId}`;

  const [answersByQuestionId, setAnswersByQuestionId] = useState<
    Record<string, string>
  >(() => parseInitialAnswers(initialPayload.answersByQuestionId));

  const [evaluation, setEvaluation] =
    useState<IeltsListeningEvaluationResult | null>(() =>
      parseInitialEvaluation(initialPayload.evaluation)
    );

  const [previewSecondsLeft, setPreviewSecondsLeft] = useState<number>(
    mastery.previewSeconds
  );
  const [isPreviewRunning, setIsPreviewRunning] = useState<boolean>(false);
  const [playbackPhase, setPlaybackPhase] = useState<SinglePlayPhase>(() =>
    parseInitialEvaluation(initialPayload.evaluation) ? 'completed' : 'ready'
  );
  const [activeTurnIndex, setActiveTurnIndex] = useState<number | null>(null);
  const [captionsEnabled, setCaptionsEnabled] = useState<boolean>(false);
  const [showUrduStrategy, setShowUrduStrategy] = useState<boolean>(false);
  const [usedTranscriptFallback, setUsedTranscriptFallback] = useState<boolean>(
    () => Boolean(initialPayload.usedTranscriptFallback)
  );
  const [isChecking, startChecking] = useTransition();

  const dialogueCtrlRef = useRef<DialogueSequenceController | null>(null);

  const voices = useMemo(
    () => assignVoicesForListeningScript(mastery.scriptTurns),
    [mastery.scriptTurns]
  );

  // Hydrate locally saved answers after mount without synchronous setState in effect
  useEffect(() => {
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as unknown;
        const saved = parseInitialAnswers(parsed);
        if (Object.keys(saved).length > 0) {
          setAnswersByQuestionId((prev) =>
            Object.keys(prev).length > 0 ? prev : saved
          );
        }
      } catch {
        // Ignore storage errors in restricted lab browsers
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [storageKey]);

  // Persist answer draft locally for flaky school-lab Wi-Fi resilience
  useEffect(() => {
    try {
      const hasAny = Object.values(answersByQuestionId).some(
        (v) => v.trim().length > 0
      );
      if (hasAny) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify(answersByQuestionId)
        );
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [answersByQuestionId, storageKey]);

  // Shared Computer Lab privacy: stop audio, clear storage, reset state on sign-out
  useEffect(() => {
    return subscribeLabSignOut(() => {
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      stopSpeechPlayback();
      setAnswersByQuestionId({});
      setEvaluation(null);
      setPlaybackPhase('ready');
      setActiveTurnIndex(null);
      setIsPreviewRunning(false);
      setPreviewSecondsLeft(mastery.previewSeconds);
      setCaptionsEnabled(false);
      setUsedTranscriptFallback(false);
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    });
  }, [mastery.previewSeconds, storageKey]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      stopSpeechPlayback();
    };
  }, []);

  // Pre-listen preview countdown
  useEffect(() => {
    if (!isPreviewRunning) return;
    const timerId = window.setInterval(() => {
      setPreviewSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsPreviewRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [isPreviewRunning]);

  const answeredCount = useMemo(
    () =>
      mastery.questions.filter(
        (q) => (answersByQuestionId[q.id] ?? '').trim().length > 0
      ).length,
    [answersByQuestionId, mastery.questions]
  );

  const itemEvaluationById = useMemo(() => {
    const map: Record<string, IeltsListeningItemEvaluation> = {};
    for (const item of evaluation?.items ?? []) {
      map[item.questionId] = item;
    }
    return map;
  }, [evaluation]);

  const selectedMapLetters = useMemo(() => {
    const set = new Set<string>();
    for (const q of mastery.questions) {
      if (q.archetype === 'map_plan_diagram_labelling') {
        const val = (answersByQuestionId[q.id] ?? '').trim().toUpperCase();
        if (/^[A-I]$/.test(val)) {
          set.add(val);
        }
      }
    }
    return set;
  }, [answersByQuestionId, mastery.questions]);

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const handleBeginSinglePlay = () => {
    if (playbackPhase !== 'ready') return;

    setIsPreviewRunning(false);
    setPlaybackPhase('playing');
    setActiveTurnIndex(0);

    const lines = mastery.scriptTurns.map((turn) => turn.line);
    const controller = playDialogueSequence(lines, {
      rate: 0.94,
      pauseMs: 340,
      voices,
      onLineStart: (idx) => {
        setActiveTurnIndex(idx);
      },
      onComplete: () => {
        dialogueCtrlRef.current = null;
        setActiveTurnIndex(null);
        setPlaybackPhase('completed');
        showToast(
          'Single-Play audio completed. Audit your spelling and word limits, then click Check Answers.',
          'success'
        );
      },
      onError: () => {
        dialogueCtrlRef.current = null;
        setActiveTurnIndex(null);
        setPlaybackPhase('completed');
        showToast(
          'Audio could not play in this browser—toggle Quiet-Lab Live Captions to complete the listening check.',
          'warn'
        );
      },
    });

    if (!controller) {
      setActiveTurnIndex(null);
      setPlaybackPhase('completed');
      showToast(
        'Audio synthesis is unavailable here—use Quiet-Lab Live Captions below.',
        'warn'
      );
      return;
    }

    dialogueCtrlRef.current = controller;
  };

  const handleStopSinglePlay = () => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    stopSpeechPlayback();
    setActiveTurnIndex(null);
    setPlaybackPhase('completed');
  };

  const handleToggleCaptions = () => {
    setCaptionsEnabled((prev) => {
      const next = !prev;
      if (next) {
        setUsedTranscriptFallback(true);
      }
      return next;
    });
  };

  const handleSubmitAnswers = () => {
    if (playbackPhase === 'playing') {
      handleStopSinglePlay();
    }

    startChecking(async () => {
      const res = await submitIeltsListeningMasteryAction({
        lessonId,
        answersByQuestionId,
        usedTranscriptFallback,
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not check your IELTS Listening answers.',
          'warn'
        );
        return;
      }

      setPlaybackPhase('completed');
      setEvaluation(res.evaluation);
      onMasterySaved(res.completedStages);

      if (res.xpAwarded > 0 || res.newTotalXp !== undefined) {
        dispatchFluencyXpUpdate({
          delta: res.xpAwarded,
          newTotalXp: res.newTotalXp,
        });
      }

      showToast(
        res.evaluation.passed
          ? `Listening Mastery Passed — ${res.evaluation.correctCount}/${res.evaluation.totalQuestions} (Est. Band ${res.evaluation.estimatedBand.toFixed(1)})!`
          : `Scored ${res.evaluation.correctCount}/${res.evaluation.totalQuestions} (${res.evaluation.scorePct}%). Review the distractor transcript and aim for 65%+.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  };

  const handleResetFreshAttempt = () => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    stopSpeechPlayback();
    setAnswersByQuestionId({});
    setEvaluation(null);
    setPlaybackPhase('ready');
    setActiveTurnIndex(null);
    setIsPreviewRunning(false);
    setPreviewSecondsLeft(mastery.previewSeconds);
    setCaptionsEnabled(false);
    setUsedTranscriptFallback(false);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const activeTurn =
    activeTurnIndex !== null ? mastery.scriptTurns[activeTurnIndex] : null;
  const visibleCaptionTurns =
    playbackPhase === 'playing' && activeTurnIndex !== null
      ? mastery.scriptTurns.slice(0, activeTurnIndex + 1)
      : mastery.scriptTurns;

  const needsRepairBridges =
    evaluation !== null &&
    (!evaluation.passed ||
      evaluation.wordLimitViolationCount > 0 ||
      evaluation.spellingNearMissCount > 0 ||
      evaluation.correctCount < evaluation.totalQuestions);

  return (
    <div className="ielts-listening-studio">
      {/* Header Strip & Pre-Listen Preview HUD */}
      <div className="ielts-listening-hud">
        <div className="ielts-listening-hud-top">
          <div className="ielts-listening-hud-badges">
            <span className="badge badge-emerald mono">
              Section {mastery.section} · Official Single-Play Protocol
            </span>
            <span className="badge badge-gold mono">
              {answeredCount} / {mastery.questions.length} Answered
            </span>
            {usedTranscriptFallback ? (
              <span className="badge badge-amber">
                Quiet-Lab Captions Used
              </span>
            ) : null}
          </div>

          <div className="ielts-listening-preview-controls">
            <div
              className={`ielts-countdown-pill mono ${previewSecondsLeft <= 8 && isPreviewRunning ? 'is-urgent' : ''}`}
              role="timer"
              aria-live="off"
            >
              <Clock size={14} aria-hidden="true" />
              <span>Pre-Read {formatClock(previewSecondsLeft)}</span>
            </div>

            {playbackPhase === 'ready' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsPreviewRunning((prev) => !prev)}
              >
                {isPreviewRunning ? (
                  <>
                    <Pause size={14} aria-hidden="true" />
                    <span>Pause Pre-Read</span>
                  </>
                ) : (
                  <>
                    <Clock size={14} aria-hidden="true" />
                    <span>Start Pre-Read Countdown</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>

        <p className="ielts-listening-context">{mastery.contextSummary}</p>

        {urduSupport ? (
          <div className="ielts-urdu-strategy-bar">
            <button
              type="button"
              className="btn btn-ghost btn-sm ielts-urdu-strategy-toggle"
              aria-expanded={showUrduStrategy}
              onClick={() => setShowUrduStrategy((prev) => !prev)}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {showUrduStrategy
                  ? 'Hide Urdu Listening & Distractor Strategy'
                  : 'Urdu Listening & Distractor Strategy'}
              </span>
            </button>
            {showUrduStrategy ? (
              <UrduGloss
                text="لسننگ حکمتِ عملی: آڈیو صرف ایک بار چلے گی۔ مقرر اکثر پہلے ایک غلط اطلاع بول کر فوراً Sorry / Actually کہہ کر تصحیح کرتا ہے—ہمیشہ آخری تصحیح شدہ جواب اور درست ہجے لکھیں۔"
              />
            ) : null}
          </div>
        ) : null}

        {/* Single-Play Multi-Voice Orpheus Audio Deck */}
        <div className="ielts-listening-audio-deck">
          <div className="ielts-listening-audio-main">
            <div className="ielts-listening-audio-icon" aria-hidden="true">
              <Headphones size={20} />
            </div>

            <div className="ielts-listening-audio-copy">
              <strong>
                {playbackPhase === 'ready'
                  ? 'Exam Audio Ready (Plays Strictly ONCE)'
                  : playbackPhase === 'playing'
                    ? `Live Audio Playing · Turn ${(activeTurnIndex ?? 0) + 1} of ${mastery.scriptTurns.length}`
                    : 'Single-Play Completed — Finalize & Check Answers'}
              </strong>
              <span>
                {playbackPhase === 'ready'
                  ? 'Scan the questions and word limits first, then launch the single-play recording.'
                  : playbackPhase === 'playing' && activeTurn
                    ? `Active Speaker: ${activeTurn.speaker}`
                    : 'Primary exam replay is locked until you check answers, mirroring real IELTS exam conditions.'}
              </span>
            </div>
          </div>

          <div className="ielts-listening-audio-actions">
            {playbackPhase === 'ready' ? (
              <button
                type="button"
                className="btn btn-primary ielts-listening-play-btn"
                onClick={handleBeginSinglePlay}
              >
                <Play size={16} aria-hidden="true" />
                <span>Begin Single-Play Audio Now</span>
              </button>
            ) : playbackPhase === 'playing' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleStopSinglePlay}
              >
                <Square size={14} aria-hidden="true" />
                <span>End Audio Track</span>
              </button>
            ) : (
              <span className="ielts-listening-locked-pill">
                <Lock size={14} aria-hidden="true" />
                <span>Single-Play Locked</span>
              </span>
            )}

            <button
              type="button"
              className={`btn btn-secondary btn-sm ${captionsEnabled ? 'is-active' : ''}`}
              aria-pressed={captionsEnabled}
              onClick={handleToggleCaptions}
            >
              <Subtitles size={15} aria-hidden="true" />
              <span>
                {captionsEnabled
                  ? 'Hide Quiet-Lab Captions'
                  : 'Quiet-Lab / Accessible Live Captions'}
              </span>
            </button>
          </div>
        </div>

        {/* Synchronized Accessible Quiet-Lab Live Captions */}
        {captionsEnabled && evaluation === null ? (
          <div
            className="ielts-listening-captions-box"
            role="region"
            aria-label="Quiet-Lab Accessible Live Captions"
          >
            <div className="ielts-listening-captions-head">
              <strong>
                Quiet-Lab / Accessible Live Captions (Transcript Mode Active)
              </strong>
              <span className="mono">
                {visibleCaptionTurns.length} / {mastery.scriptTurns.length} turns
              </span>
            </div>
            <div className="ielts-listening-captions-list">
              {visibleCaptionTurns.map((turn, idx) => (
                <p
                  key={idx}
                  className={`ielts-listening-caption-line ${activeTurnIndex === idx ? 'is-speaking' : ''}`}
                >
                  <strong>{turn.speaker}:</strong> {turn.line}
                </p>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Conditional North-Up Map / Floor-Plan SVG Canvas */}
      {mastery.mapPlanSpec ? (
        <ListeningNorthUpMapCanvas
          spec={mastery.mapPlanSpec}
          selectedLetters={selectedMapLetters}
        />
      ) : null}

      {/* 6-Archetype Listening Question Workbench */}
      <div className="ielts-listening-questions-grid">
        {mastery.questions.map((question, idx) => {
          const currentVal = answersByQuestionId[question.id] ?? '';
          const liveWordCount = countListeningAnswerWords(currentVal);
          const isOverWordLimit =
            question.maxWords !== undefined &&
            liveWordCount > question.maxWords;
          const itemEval = itemEvaluationById[question.id] ?? null;

          const isOptionChoice =
            (question.archetype === 'multiple_choice' ||
              question.archetype === 'matching_speakers_opinions') &&
            Boolean(question.options && question.options.length > 0);
          const isMapLabelling =
            question.archetype === 'map_plan_diagram_labelling';
          const mapZoneLetters =
            mastery.mapPlanSpec?.candidateZones.map((z) => z.letter) ??
            question.options ??
            ['A', 'B', 'C', 'D', 'E', 'F'];

          return (
            <article
              key={question.id}
              className={`ielts-listening-question-card ${
                itemEval
                  ? itemEval.isCorrect
                    ? 'is-correct'
                    : 'is-missed'
                  : ''
              }`}
            >
              <div className="ielts-listening-q-head">
                <div className="ielts-listening-q-badges">
                  <span className="badge badge-teal mono">Q{idx + 1}</span>
                  <span className="ielts-criterion-chip">
                    {formatArchetypeLabel(question.archetype)}
                  </span>
                  {question.maxWords !== undefined ? (
                    <span className="badge badge-gold mono">
                      Max {question.maxWords}{' '}
                      {question.maxWords === 1 ? 'Word' : 'Words'}
                    </span>
                  ) : null}
                </div>

                {itemEval ? (
                  itemEval.isCorrect ? (
                    <span className="badge badge-emerald">Correct ✓</span>
                  ) : itemEval.exceededWordLimit ? (
                    <span className="badge badge-amber">
                      Word Limit Exceeded (0 Marks)
                    </span>
                  ) : itemEval.nearMissSpellingOrPlural ? (
                    <span className="badge badge-amber">
                      Spelling Near-Miss (0 Marks)
                    </span>
                  ) : (
                    <span className="badge badge-amber">Missed</span>
                  )
                ) : null}
              </div>

              <p className="ielts-question-prompt">{question.prompt}</p>

              {isOptionChoice && question.options ? (
                <div
                  className="ielts-options-list"
                  role="radiogroup"
                  aria-label={`Question ${idx + 1} options`}
                >
                  {question.options.map((opt) => {
                    const isPicked = currentVal === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        className={`ielts-option-btn ${isPicked ? 'is-selected' : ''}`}
                        onClick={() =>
                          setAnswersByQuestionId((prev) => ({
                            ...prev,
                            [question.id]: opt,
                          }))
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : isMapLabelling ? (
                <div
                  className="ielts-listening-zone-pills"
                  role="radiogroup"
                  aria-label={`Question ${idx + 1} map zone selector`}
                >
                  {mapZoneLetters.map((letter) => {
                    const isPicked =
                      currentVal.trim().toUpperCase() === letter.toUpperCase();
                    return (
                      <button
                        key={letter}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        className={`ielts-listening-zone-pill mono ${isPicked ? 'is-selected' : ''}`}
                        onClick={() =>
                          setAnswersByQuestionId((prev) => ({
                            ...prev,
                            [question.id]: letter,
                          }))
                        }
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="ielts-listening-input-wrap">
                  <input
                    type="text"
                    value={currentVal}
                    onChange={(e) =>
                      setAnswersByQuestionId((prev) => ({
                        ...prev,
                        [question.id]: e.target.value,
                      }))
                    }
                    placeholder="Type exact spoken answer…"
                    aria-label={`Question ${idx + 1} answer`}
                    autoComplete="off"
                    spellCheck={false}
                    className={`ielts-listening-text-input ${isOverWordLimit ? 'is-over-limit' : ''}`}
                  />

                  {question.maxWords !== undefined ? (
                    <div
                      className={`ielts-listening-word-gauge mono ${isOverWordLimit ? 'is-over-limit' : ''}`}
                    >
                      <span>
                        Words: {liveWordCount} / {question.maxWords}
                        {isOverWordLimit ? ' — Exceeds Limit!' : ''}
                      </span>
                      <span className="ielts-listening-hyphen-note">
                        Hyphenated compounds (e.g. check-in) = 1 word
                      </span>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Post-Check Per-Question Diagnostics */}
              {itemEval ? (
                <div className="ielts-listening-item-feedback">
                  <div className="ielts-listening-answer-row">
                    {itemEval.isCorrect ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <XCircle size={16} aria-hidden="true" />
                    )}
                    <span>
                      Accepted Answer:{' '}
                      <strong className="mono">
                        {itemEval.primaryAcceptedAnswer}
                      </strong>
                    </span>
                  </div>

                  {itemEval.highMortalitySpellingSlip ||
                  itemEval.nearMissSpellingOrPlural ? (
                    <div
                      className="ielts-listening-spelling-alert"
                      role="alert"
                    >
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>
                        <strong>Spelling Mortality Trap:</strong> You heard the
                        right concept (&ldquo;{itemEval.submittedAnswer}&rdquo;),
                        but IELTS Listening awards 0 marks for spelling or
                        plural slips. Lock in exact letters:{' '}
                        <strong className="mono">
                          {itemEval.highMortalitySpellingWord ??
                            itemEval.primaryAcceptedAnswer}
                        </strong>
                        .
                      </span>
                    </div>
                  ) : null}

                  <p className="ielts-listening-trap-note">
                    <strong>Distractor Audit:</strong>{' '}
                    {itemEval.distractorTrapNote}
                  </p>
                  {urduSupport ? (
                    <UrduGloss
                      text={
                        itemEval.highMortalitySpellingSlip ||
                        itemEval.nearMissSpellingOrPlural
                          ? 'ہجے اور واحد/جمع کا جال: IELTS لسننگ میں معمولی ہجے کی غلطی پر بھی نمبر صفر ملتا ہے—الفاظ کی حد اور ہجے دوبارہ چیک کریں۔'
                          : 'ڈسٹریکٹر چیک: گفتگو میں بدلے گئے بیان (self-correction) اور مترادف الفاظ پر توجہ دیں۔'
                      }
                    />
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Primary Check Answers Action Bar */}
      <div className="ielts-listening-submit-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isChecking}
          onClick={handleSubmitAnswers}
        >
          <Award size={16} aria-hidden="true" />
          <span>
            {isChecking
              ? 'Auditing Listening Accuracy…'
              : 'Finalize & Check Listening Answers'}
          </span>
        </button>

        {evaluation ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResetFreshAttempt}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Retry Fresh Single-Play Attempt</span>
          </button>
        ) : null}
      </div>

      {/* Post-Check Diagnostic Scorecard & Unlocked Interactive Transcript */}
      {evaluation ? (
        <div className="ielts-listening-postcheck-stack">
          <div
            className={`ielts-feedback-banner ${evaluation.passed ? 'is-success' : 'is-warning'}`}
            role="status"
          >
            {evaluation.passed ? (
              <ShieldCheck size={20} aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} aria-hidden="true" />
            )}
            <div className="ielts-reading-summary-body">
              <strong>
                Listening Score: {evaluation.correctCount}/
                {evaluation.totalQuestions} ({evaluation.scorePct}%) · Estimated
                Band {evaluation.estimatedBand.toFixed(1)} —{' '}
                {evaluation.passed
                  ? 'Stage 4 Listening Mastery Passed!'
                  : 'Score 65%+ to pass Stage 4 Mastery'}
              </strong>
              <div className="ielts-reading-summary-metrics mono">
                <span>
                  Word-Limit Violations: {evaluation.wordLimitViolationCount}
                </span>
                <span>
                  Spelling Near-Misses: {evaluation.spellingNearMissCount}
                </span>
              </div>
            </div>
          </div>

          {/* Unlocked Post-Check Diagnostic Transcript Review */}
          <section
            className="ielts-listening-transcript-panel"
            aria-label="Unlocked Post-Check Diagnostic Transcript Review"
          >
            <div className="ielts-listening-transcript-head">
              <div className="ielts-contrast-head">
                <FileText size={17} aria-hidden="true" />
                <h3>Unlocked Diagnostic Transcript &amp; Distractor Replay</h3>
              </div>
              <span className="badge badge-teal">
                Click any turn to train your ear on pivot cues
              </span>
            </div>

            <div className="ielts-listening-transcript-list">
              {mastery.scriptTurns.map((turn, idx) => (
                <div
                  key={idx}
                  className={`ielts-listening-turn-row ${turn.isDistractorTurn ? 'is-distractor' : ''}`}
                >
                  <div className="ielts-listening-turn-body">
                    <div className="ielts-listening-turn-meta">
                      <span className="ielts-listening-speaker-badge">
                        {turn.speaker}
                      </span>
                      {turn.isDistractorTurn ? (
                        <span className="ielts-listening-distractor-pill">
                          <Sparkles size={12} aria-hidden="true" />
                          <span>Self-Correction / Distractor Pivot</span>
                        </span>
                      ) : null}
                    </div>
                    <p className="ielts-listening-turn-text">{turn.line}</p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm ielts-listening-replay-btn"
                    onClick={() =>
                      speakEnglishText(turn.line, 0.94, voices[idx] ?? 'diana')
                    }
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    <span>Replay Turn</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 1-Click Spiral Foundation Repair Bridges */}
          {needsRepairBridges && spiralBridges.length > 0 ? (
            <div className="ielts-repair-bridge-card">
              <span className="ielts-repair-bridge-tag">
                1-Click Spiral Foundation Repair Bridges
              </span>
              <div className="ielts-spiral-chips">
                {spiralBridges.map((bridge) => (
                  <Link
                    key={bridge.coreLessonId}
                    href={`/lessons/${bridge.coreLessonId}`}
                    className="ielts-spiral-chip"
                    title={bridge.prerequisiteSkillLabel}
                  >
                    <span>Repair: {resolveBridgeLabel(bridge)}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Stage Footer */}
      <div className="ielts-stage-footer">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onBackToCore}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Core Concept</span>
        </button>

        <div className="ielts-stage-footer-right">
          {isStageCompleted || evaluation?.passed ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAdvanceToRecall}
            >
              <span>Continue to Stage 5: Recall →</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
