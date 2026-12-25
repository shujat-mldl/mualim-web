'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Headphones,
  Layers,
  Mic,
  MicOff,
  PenLine,
  Play,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { IeltsTask1VisualCanvas } from '@/components/features/ielts/IeltsTask1VisualCanvas';
import { PrintReportButton } from '@/components/ui/PrintReportButton';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  isAbortTimeoutError,
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import {
  submitIeltsMockSimulationAction,
  type SubmitIeltsMockSimulationResult,
} from '@/lib/ielts/actions';
import {
  assignVoicesForListeningScript,
  countListeningAnswerWords,
} from '@/lib/ielts/listening-evaluator';
import {
  countIeltsReadingWords,
  splitParagraphByProofSpans,
} from '@/lib/ielts/reading-evaluator';
import type { IeltsSpeakingPromptResponseInput } from '@/lib/ielts/speaking-evaluator';
import {
  countIeltsDraftWords,
  scanIeltsWritingDraft,
} from '@/lib/ielts/writing-evaluator';
import {
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
  type DialogueSequenceController,
} from '@/lib/speech/tts';
import type {
  IeltsActiveTrack,
  IeltsAssembledMockSimulationBundle,
  IeltsListeningMapPlanSpec,
  IeltsMockFormId,
  IeltsMockPaperBandKey,
  IeltsSkillPaper,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

interface IeltsMockSimulatorClientProps {
  studentFirstName: string;
  bundle: IeltsAssembledMockSimulationBundle;
}

type SimPaperTab =
  | 'listening'
  | 'reading'
  | 'writing_task1'
  | 'writing_task2'
  | 'speaking';

interface SimSpeakingPromptSlot {
  promptId: string;
  partLabel: 'part1' | 'part2' | 'part3';
  heading: string;
  promptText: string;
  bullets?: readonly string[];
  pushbackProbe?: string;
}

interface SimSpeakingDraft {
  transcript: string;
  durationSec: number;
  inputMode: 'voice' | 'typed_quiet_lab';
  phonationRatio?: number;
  longPauseCount?: number;
}

const PAPER_TAB_META: Record<
  SimPaperTab,
  { label: string; shortLabel: string }
> = {
  listening: { label: 'Listening', shortLabel: 'Listening' },
  reading: { label: 'Reading', shortLabel: 'Reading' },
  writing_task1: { label: 'Writing Task 1', shortLabel: 'Task 1' },
  writing_task2: {
    label: 'Writing Task 2 (2× Weight)',
    shortLabel: 'Task 2 (2×)',
  },
  speaking: { label: 'Speaking', shortLabel: 'Speaking' },
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getPaperIcon(tab: SimPaperTab) {
  switch (tab) {
    case 'listening':
      return Headphones;
    case 'reading':
      return BookOpen;
    case 'writing_task1':
    case 'writing_task2':
      return PenLine;
    case 'speaking':
      return Mic;
  }
}

function SimNorthUpMapCanvas({
  spec,
  selectedLetters,
}: {
  spec: IeltsListeningMapPlanSpec;
  selectedLetters: ReadonlySet<string>;
}) {
  const toSvgX = (xPct: number) => 44 + (xPct / 100) * 412;
  const toSvgY = (yPct: number) => 44 + (yPct / 100) * 248;

  return (
    <div className="ielts-listening-map-card">
      <div className="ielts-listening-map-head">
        <span className="badge badge-emerald mono">
          <Compass size={13} aria-hidden="true" />
          <span>North-Up Floor Plan</span>
        </span>
        <strong>{spec.title}</strong>
      </div>
      <svg
        viewBox="0 0 500 340"
        role="img"
        aria-label={spec.title}
        className="ielts-listening-map-svg"
      >
        <rect
          x="20"
          y="20"
          width="460"
          height="292"
          rx="14"
          fill="#FBFDFC"
          stroke="#CBD5E1"
          strokeWidth="2"
        />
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

        {spec.candidateZones.map((zone) => {
          const cx = toSvgX(zone.xPct);
          const cy = toSvgY(zone.yPct);
          const isPicked = selectedLetters.has(zone.letter.toUpperCase());
          return (
            <g key={zone.letter}>
              <circle
                cx={cx}
                cy={cy}
                r="17"
                fill={isPicked ? '#0D6930' : '#FFFFFF'}
                stroke="#0D6930"
                strokeWidth="2.2"
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={isPicked ? '#FFFFFF' : '#0F291E'}
              >
                {zone.letter}
              </text>
            </g>
          );
        })}

        <rect
          x="146"
          y="296"
          width="208"
          height="26"
          rx="8"
          fill="#FEF9C3"
          stroke="#CA8A04"
          strokeWidth="1.5"
        />
        <text
          x="250"
          y="313"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill="#0F291E"
        >
          Entrance: {spec.entranceLabel}
        </text>
      </svg>
    </div>
  );
}

export function IeltsMockSimulatorClient({
  studentFirstName,
  bundle,
}: IeltsMockSimulatorClientProps) {
  const { showToast } = useToast();
  const storageKey = `ielts_mock_draft_${bundle.slot.id}`;

  const coveredTabs = useMemo<SimPaperTab[]>(() => {
    const order: readonly SimPaperTab[] = [
      'listening',
      'reading',
      'writing_task1',
      'writing_task2',
      'speaking',
    ];
    const coveredSet = new Set<IeltsSkillPaper>(bundle.slot.coveredPapers);
    return order.filter((tab) => coveredSet.has(tab));
  }, [bundle.slot.coveredPapers]);

  const [activeTab, setActiveTab] = useState<SimPaperTab>(
    () => coveredTabs[0] ?? 'listening'
  );
  const [selectedTrack, setSelectedTrack] = useState<IeltsActiveTrack>(
    bundle.effectiveTrack
  );
  const [activeForm, setActiveForm] = useState<IeltsMockFormId>(
    bundle.defaultFormId ?? 'form_a'
  );
  const canSwitchForm = Boolean(bundle.formB);
  const canSwitchTrack =
    bundle.slot.track === 'both' &&
    (bundle.slot.id === 'ielts-m8-s5' || bundle.slot.id === 'ielts-m8-s6');

  // Exam countdown clock
  const totalBudgetSec = bundle.slot.durationMin * 60;
  const [secondsLeft, setSecondsLeft] = useState<number>(totalBudgetSec);
  const [isClockRunning, setIsClockRunning] = useState<boolean>(false);

  // Listening state
  const [activeListeningSectionIdx, setActiveListeningSectionIdx] =
    useState<number>(0);
  const [listeningAnswers, setListeningAnswers] = useState<
    Record<string, string>
  >({});
  const [listeningPlayedByLessonId, setListeningPlayedByLessonId] = useState<
    Record<string, boolean>
  >({});
  const [playingListeningLessonId, setPlayingListeningLessonId] = useState<
    string | null
  >(null);
  const [activeTurnIdx, setActiveTurnIdx] = useState<number | null>(null);
  const [captionsByLessonId, setCaptionsByLessonId] = useState<
    Record<string, boolean>
  >({});
  const [showCommonwealthGuide, setShowCommonwealthGuide] =
    useState<boolean>(false);

  // Reading state
  const [activeReadingPassageIdx, setActiveReadingPassageIdx] =
    useState<number>(0);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>(
    {}
  );

  // Writing state
  const [writingTask1Draft, setWritingTask1Draft] = useState<string>('');
  const [writingTask2Draft, setWritingTask2Draft] = useState<string>('');

  // Speaking state
  const [speakingDrafts, setSpeakingDrafts] = useState<
    Record<string, SimSpeakingDraft>
  >({});
  const [typedModeOpenIds, setTypedModeOpenIds] = useState<
    Record<string, boolean>
  >({});
  const [revealedProbeIds, setRevealedProbeIds] = useState<
    Record<string, boolean>
  >({});
  const [part2Notepad, setPart2Notepad] = useState<string>('');
  const [prepSecLeft, setPrepSecLeft] = useState<number>(60);
  const [isPrepRunning, setIsPrepRunning] = useState<boolean>(false);
  const [recordingPromptId, setRecordingPromptId] = useState<string | null>(
    null
  );
  const [transcribingPromptId, setTranscribingPromptId] = useState<
    string | null
  >(null);
  const [failedRecordingsByPromptId, setFailedRecordingsByPromptId] = useState<
    Record<string, RecordedAudioResult>
  >({});
  const [micError, setMicError] = useState<string | null>(null);

  // Submission & TRF Scorecard state
  const [result, setResult] = useState<SubmitIeltsMockSimulationResult | null>(
    null
  );
  const [isSubmitting, startSubmitting] = useTransition();

  const dialogueCtrlRef = useRef<DialogueSequenceController | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  const getRecorder = (): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  };

  // Defer localStorage draft hydration via requestAnimationFrame (React 19 ESLint clean)
  useEffect(() => {
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          listeningAnswers?: Record<string, string>;
          readingAnswers?: Record<string, string>;
          writingTask1Draft?: string;
          writingTask2Draft?: string;
          speakingDrafts?: Record<string, SimSpeakingDraft>;
          part2Notepad?: string;
        };
        if (parsed.listeningAnswers) {
          setListeningAnswers(parsed.listeningAnswers);
        }
        if (parsed.readingAnswers) {
          setReadingAnswers(parsed.readingAnswers);
        }
        if (typeof parsed.writingTask1Draft === 'string') {
          setWritingTask1Draft(parsed.writingTask1Draft);
        }
        if (typeof parsed.writingTask2Draft === 'string') {
          setWritingTask2Draft(parsed.writingTask2Draft);
        }
        if (parsed.speakingDrafts) {
          setSpeakingDrafts(parsed.speakingDrafts);
        }
        if (typeof parsed.part2Notepad === 'string') {
          setPart2Notepad(parsed.part2Notepad);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [storageKey]);

  // Persist local draft safely
  useEffect(() => {
    try {
      const hasContent =
        Object.keys(listeningAnswers).length > 0 ||
        Object.keys(readingAnswers).length > 0 ||
        writingTask1Draft.trim().length > 0 ||
        writingTask2Draft.trim().length > 0 ||
        Object.keys(speakingDrafts).length > 0 ||
        part2Notepad.trim().length > 0;
      if (hasContent) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            listeningAnswers,
            readingAnswers,
            writingTask1Draft,
            writingTask2Draft,
            speakingDrafts,
            part2Notepad,
          })
        );
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [
    listeningAnswers,
    part2Notepad,
    readingAnswers,
    speakingDrafts,
    storageKey,
    writingTask1Draft,
    writingTask2Draft,
  ]);

  // Shared-Lab privacy sign-out & unmount cleanup
  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      recorderRef.current?.cancel();
      stopSpeechPlayback();
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
      setListeningAnswers({});
      setReadingAnswers({});
      setWritingTask1Draft('');
      setWritingTask2Draft('');
      setSpeakingDrafts({});
      setFailedRecordingsByPromptId({});
      setPart2Notepad('');
      setResult(null);
      setIsClockRunning(false);
      setIsPrepRunning(false);
      setRecordingPromptId(null);
      setPlayingListeningLessonId(null);
      setShowCommonwealthGuide(false);
      recorderRef.current?.clearLastBlob();
    });

    return () => {
      unsub();
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      stopSpeechPlayback();
    };
  }, [storageKey]);

  // Active-exam accidental tab-close / navigation guard
  const hasUnsavedExamProgress =
    !result &&
    (isClockRunning ||
      Object.keys(listeningAnswers).length > 0 ||
      Object.keys(readingAnswers).length > 0 ||
      writingTask1Draft.trim().length > 0 ||
      writingTask2Draft.trim().length > 0 ||
      Object.keys(speakingDrafts).length > 0 ||
      Object.keys(failedRecordingsByPromptId).length > 0);

  useEffect(() => {
    if (!hasUnsavedExamProgress) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedExamProgress]);

  // Exam countdown clock
  useEffect(() => {
    if (!isClockRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsClockRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isClockRunning]);

  // Speaking Part 2 60s prep timer
  useEffect(() => {
    if (!isPrepRunning) return;
    const id = window.setInterval(() => {
      setPrepSecLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsPrepRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPrepRunning]);

  const activeFormPack =
    activeForm === 'form_b' && bundle.formB ? bundle.formB : null;

  const activeListeningSections = useMemo(
    () =>
      activeFormPack?.listeningSections ?? bundle.listeningSections ?? [],
    [activeFormPack?.listeningSections, bundle.listeningSections]
  );

  const activeReadingPassages = useMemo(() => {
    if (
      bundle.slot.id === 'ielts-m8-s5' &&
      selectedTrack === 'general_training'
    ) {
      return (
        activeFormPack?.gtReadingPassages ??
        bundle.gtReadingPassages ??
        activeFormPack?.readingPassages ??
        bundle.readingPassages ??
        []
      );
    }
    return activeFormPack?.readingPassages ?? bundle.readingPassages ?? [];
  }, [
    activeFormPack?.gtReadingPassages,
    activeFormPack?.readingPassages,
    bundle.gtReadingPassages,
    bundle.readingPassages,
    bundle.slot.id,
    selectedTrack,
  ]);

  const activeWritingTask1Pack =
    activeFormPack?.writingTask1 ?? bundle.writingTask1;
  const activeWritingTask2Pack =
    activeFormPack?.writingTask2 ?? bundle.writingTask2;
  const activeSpeakingSectionPack =
    activeFormPack?.speakingSection ?? bundle.speakingSection;

  const activeWritingTask1 = useMemo(() => {
    if (!activeWritingTask1Pack) return null;
    return selectedTrack === 'general_training'
      ? activeWritingTask1Pack.gtMastery
      : activeWritingTask1Pack.academicMastery;
  }, [activeWritingTask1Pack, selectedTrack]);

  const speakingPromptSlots = useMemo<SimSpeakingPromptSlot[]>(() => {
    const mastery = activeSpeakingSectionPack?.mastery;
    if (!mastery) return [];
    const slots: SimSpeakingPromptSlot[] = [];
    (mastery.part1Questions ?? []).forEach((q, idx) => {
      slots.push({
        promptId: `sim-p1-q${idx + 1}`,
        partLabel: 'part1',
        heading: `Part 1 · Interview Question ${idx + 1}`,
        promptText: q,
      });
    });
    if (mastery.cueCard) {
      slots.push({
        promptId: 'sim-p2-cue',
        partLabel: 'part2',
        heading: 'Part 2 · 60s Prep + 120s Cue Card Long Turn',
        promptText: mastery.cueCard.topicPrompt,
        bullets: mastery.cueCard.bulletPrompts,
      });
    }
    (mastery.part3FollowUps ?? []).forEach((item, idx) => {
      slots.push({
        promptId: `sim-p3-q${idx + 1}`,
        partLabel: 'part3',
        heading: `Part 3 · Analytical Discussion ${idx + 1}`,
        promptText: item.question,
        pushbackProbe: item.examinerPushbackProbe,
      });
    });
    return slots;
  }, [activeSpeakingSectionPack]);

  // Counts for readiness badges
  const listeningTotals = useMemo(() => {
    const allQs = activeListeningSections.flatMap((s) => s.mastery.questions);
    const answered = allQs.filter(
      (q) => (listeningAnswers[q.id] ?? '').trim().length > 0
    ).length;
    return { answered, total: allQs.length };
  }, [activeListeningSections, listeningAnswers]);

  const readingTotals = useMemo(() => {
    const allQs = activeReadingPassages.flatMap((p) => p.mastery.questions);
    const answered = allQs.filter(
      (q) => (readingAnswers[q.id] ?? '').trim().length > 0
    ).length;
    return { answered, total: allQs.length };
  }, [activeReadingPassages, readingAnswers]);

  const t1WordCount = useMemo(
    () => countIeltsDraftWords(writingTask1Draft),
    [writingTask1Draft]
  );

  const t2NetWordScan = useMemo(() => {
    if (!activeWritingTask2Pack) return null;
    const mastery = activeWritingTask2Pack.mastery;
    return scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: mastery.genre,
      promptText: mastery.prompt,
      draftText: writingTask2Draft,
      minWords: mastery.minWords,
      copiedPromptPhrases: mastery.copiedPromptPhrasesToDiscount,
      mechanicalLinkerWatchlist: mastery.mechanicalLinkerWatchlist,
    });
  }, [activeWritingTask2Pack, writingTask2Draft]);

  const speakingAnsweredCount = useMemo(
    () =>
      speakingPromptSlots.filter(
        (slot) => (speakingDrafts[slot.promptId]?.transcript ?? '').trim().length > 0
      ).length,
    [speakingDrafts, speakingPromptSlots]
  );

  const currentListeningSection =
    activeListeningSections[activeListeningSectionIdx] ??
    activeListeningSections[0] ??
    null;

  const currentReadingPassage =
    activeReadingPassages[activeReadingPassageIdx] ??
    activeReadingPassages[0] ??
    null;

  const selectedMapLetters = useMemo(() => {
    const set = new Set<string>();
    if (!currentListeningSection) return set;
    for (const q of currentListeningSection.mastery.questions) {
      if (q.archetype === 'map_plan_diagram_labelling') {
        const val = (listeningAnswers[q.id] ?? '').trim().toUpperCase();
        if (/^[A-I]$/.test(val)) {
          set.add(val);
        }
      }
    }
    return set;
  }, [currentListeningSection, listeningAnswers]);

  const listeningItemsById = useMemo(() => {
    const map: Record<
      string,
      NonNullable<
        SubmitIeltsMockSimulationResult['listeningEvaluation']
      >['items'][number]
    > = {};
    for (const item of result?.listeningEvaluation?.items ?? []) {
      map[item.questionId] = item;
    }
    return map;
  }, [result]);

  const allRepairBridges = useMemo<IeltsSpiralBridgeRef[]>(() => {
    const unique = new Map<string, IeltsSpiralBridgeRef>();
    const add = (list?: readonly IeltsSpiralBridgeRef[]) => {
      for (const b of list ?? []) {
        unique.set(b.coreLessonId, b);
      }
    };
    const weakest = result?.weakestPaper;
    if (weakest === 'listening' || !weakest) {
      for (const sec of activeListeningSections) add(sec.spiralBridges);
    }
    if (weakest === 'reading' || !weakest) {
      for (const p of activeReadingPassages) add(p.spiralBridges);
    }
    if (
      weakest === 'writing' ||
      weakest === 'writing_task1' ||
      weakest === 'writing_task2' ||
      !weakest
    ) {
      add(bundle.writingTask1?.spiralBridges);
      add(bundle.writingTask2?.spiralBridges);
    }
    if (weakest === 'speaking' || !weakest) {
      add(bundle.speakingSection?.spiralBridges);
    }
    return Array.from(unique.values()).slice(0, 6);
  }, [
    activeListeningSections,
    activeReadingPassages,
    bundle.speakingSection,
    bundle.writingTask1,
    bundle.writingTask2,
    result?.weakestPaper,
  ]);

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = bundle.spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const handlePlayListeningSection = (
    section: (typeof activeListeningSections)[number]
  ) => {
    if (listeningPlayedByLessonId[section.lessonId] && !result) {
      showToast(
        'Single-Play audio has already been played for this section.',
        'warn'
      );
      return;
    }

    dialogueCtrlRef.current?.stop();
    stopSpeechPlayback();
    setPlayingListeningLessonId(section.lessonId);
    setActiveTurnIdx(0);

    const voices = assignVoicesForListeningScript(section.mastery.scriptTurns);
    const lines = section.mastery.scriptTurns.map((t) => t.line);
    const ctrl = playDialogueSequence(lines, {
      rate: 0.94,
      pauseMs: 320,
      voices,
      onLineStart: (idx) => setActiveTurnIdx(idx),
      onComplete: () => {
        dialogueCtrlRef.current = null;
        setPlayingListeningLessonId(null);
        setActiveTurnIdx(null);
        setListeningPlayedByLessonId((prev) => ({
          ...prev,
          [section.lessonId]: true,
        }));
      },
      onError: () => {
        dialogueCtrlRef.current = null;
        setPlayingListeningLessonId(null);
        setActiveTurnIdx(null);
        setListeningPlayedByLessonId((prev) => ({
          ...prev,
          [section.lessonId]: true,
        }));
        showToast(
          'Audio could not play here — toggle Quiet-Lab Captions to inspect this section.',
          'warn'
        );
      },
    });

    if (!ctrl) {
      setPlayingListeningLessonId(null);
      setActiveTurnIdx(null);
      setListeningPlayedByLessonId((prev) => ({
        ...prev,
        [section.lessonId]: true,
      }));
      return;
    }
    dialogueCtrlRef.current = ctrl;
  };

  const handleStopListeningAudio = (lessonId: string) => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    stopSpeechPlayback();
    setPlayingListeningLessonId(null);
    setActiveTurnIdx(null);
    setListeningPlayedByLessonId((prev) => ({ ...prev, [lessonId]: true }));
  };

  const handleToggleReadingMultiSelect = (
    questionId: string,
    optionValue: string,
    maxSelections = 2
  ) => {
    if (result) return;
    setReadingAnswers((prev) => {
      const current = (prev[questionId] ?? '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      const exists = current.includes(optionValue);
      let next: string[];
      if (exists) {
        next = current.filter((v) => v !== optionValue);
      } else if (current.length >= maxSelections) {
        next = [...current.slice(1), optionValue];
      } else {
        next = [...current, optionValue];
      }
      return { ...prev, [questionId]: next.join('|') };
    });
  };

  const uploadRecordedSpeakingAttempt = async (
    slot: SimSpeakingPromptSlot,
    recorded: RecordedAudioResult
  ) => {
    setMicError(null);
    setTranscribingPromptId(slot.promptId);

    const ext = recorded.mimeType.includes('mp4')
      ? 'm4a'
      : recorded.mimeType.includes('ogg')
        ? 'ogg'
        : 'webm';
    const file = new File([recorded.blob], `${slot.promptId}.${ext}`, {
      type: recorded.mimeType || 'audio/webm',
    });
    const formData = new FormData();
    formData.append('audio', file);
    formData.append(
      'clientDurationSec',
      String(Math.max(1, recorded.durationSec))
    );
    if (recorded.vadTelemetry) {
      formData.append(
        'vadPhonationRatio',
        String(recorded.vadTelemetry.phonationRatio)
      );
      formData.append(
        'vadSampledFrames',
        String(recorded.vadTelemetry.sampledFrames)
      );
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const resp = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      let data: {
        error?: string;
        transcript?: string;
        verifiedDurationSec?: number;
      } = {};
      try {
        data = (await resp.json()) as typeof data;
      } catch {
        data = {};
      }

      if (!resp.ok) {
        setFailedRecordingsByPromptId((prev) => ({
          ...prev,
          [slot.promptId]: recorded,
        }));
        const resolved = resolveApiClientError({
          status: resp.status,
          retryAfterHeader: resp.headers.get('Retry-After'),
          payloadError: data.error,
          fallbackMessage:
            'Could not transcribe speech on school Wi-Fi — your recording is safe. Click Retry Upload or use Quiet-Lab Typed Mode.',
        });
        setMicError(resolved.message);
        showToast(resolved.message, 'warn');
        return;
      }

      setFailedRecordingsByPromptId((prev) => {
        if (!prev[slot.promptId]) return prev;
        const next = { ...prev };
        delete next[slot.promptId];
        return next;
      });
      recorderRef.current?.clearLastBlob();

      const transcript = (data.transcript ?? '').trim();
      const verifiedSec =
        typeof data.verifiedDurationSec === 'number'
          ? data.verifiedDurationSec
          : 0;
      if (!transcript || verifiedSec <= 0) {
        const silentMsg =
          'No speech detected — check your microphone and speak clearly in English rather than remaining silent.';
        setMicError(silentMsg);
        setSpeakingDrafts((prev) => {
          if (!prev[slot.promptId]) return prev;
          const next = { ...prev };
          delete next[slot.promptId];
          return next;
        });
        showToast(silentMsg, 'warn');
        return;
      }
      setSpeakingDrafts((prev) => ({
        ...prev,
        [slot.promptId]: {
          transcript,
          durationSec: verifiedSec,
          inputMode: 'voice',
          phonationRatio: recorded.vadTelemetry?.phonationRatio,
          longPauseCount: recorded.vadTelemetry?.longPauseCount,
        },
      }));
      showToast(`Voice captured (${verifiedSec}s verified).`, 'success');
    } catch (err) {
      setFailedRecordingsByPromptId((prev) => ({
        ...prev,
        [slot.promptId]: recorded,
      }));
      const friendly = isAbortTimeoutError(err)
        ? resolveNetworkCatchError(
            err,
            'School Wi-Fi dropped during upload — your recording is preserved. Click Retry Upload.'
          )
        : resolveNetworkCatchError(
            err,
            'School Wi-Fi dropped during upload — your recording is preserved. Click Retry Upload.'
          );
      setMicError(friendly);
      showToast(friendly, 'warn');
    } finally {
      window.clearTimeout(timeoutId);
      setTranscribingPromptId(null);
    }
  };

  const handleRetrySpeakingUpload = async (slot: SimSpeakingPromptSlot) => {
    const savedRecording = failedRecordingsByPromptId[slot.promptId];
    if (!savedRecording) return;
    await uploadRecordedSpeakingAttempt(slot, savedRecording);
  };

  const handleToggleSpeakingRecord = async (slot: SimSpeakingPromptSlot) => {
    setMicError(null);
    if (recordingPromptId === slot.promptId) {
      const recorder = getRecorder();
      setRecordingPromptId(null);
      try {
        const recorded = await recorder.stop();
        if (
          recorded.vadTelemetry &&
          recorded.vadTelemetry.sampledFrames >= 12 &&
          recorded.vadTelemetry.phonationRatio < 0.02
        ) {
          const silentMsg =
            'No speech detected — check your microphone and speak clearly in English rather than remaining silent.';
          setMicError(silentMsg);
          setSpeakingDrafts((prev) => {
            if (!prev[slot.promptId]) return prev;
            const next = { ...prev };
            delete next[slot.promptId];
            return next;
          });
          showToast(silentMsg, 'warn');
          return;
        }

        await uploadRecordedSpeakingAttempt(slot, recorded);
      } catch (err) {
        const friendly = mapAudioError(err);
        setMicError(friendly);
        showToast(friendly, 'warn');
      }
      return;
    }

    if (recordingPromptId !== null) {
      getRecorder().cancel();
    }
    stopSpeechPlayback();
    setFailedRecordingsByPromptId((prev) => {
      if (!prev[slot.promptId]) return prev;
      const next = { ...prev };
      delete next[slot.promptId];
      return next;
    });
    try {
      await getRecorder().start();
      setRecordingPromptId(slot.promptId);
    } catch (err) {
      const friendly = mapAudioError(err);
      setMicError(friendly);
      showToast(friendly, 'warn');
    }
  };

  const handleSubmitExam = () => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    setIsClockRunning(false);
    setPlayingListeningLessonId(null);
    setRecordingPromptId(null);

    const elapsedSec = Math.max(0, totalBudgetSec - secondsLeft);
    const structuredSpeaking: IeltsSpeakingPromptResponseInput[] =
      speakingPromptSlots.map((slot) => {
        const draft = speakingDrafts[slot.promptId];
        return {
          promptId: slot.promptId,
          partLabel: slot.partLabel,
          promptText: slot.promptText,
          transcript: draft?.transcript ?? '',
          durationSec: draft?.durationSec ?? 0,
          inputMode: draft?.inputMode ?? 'typed_quiet_lab',
          phonationRatio: draft?.phonationRatio,
          longPauseCount: draft?.longPauseCount,
        };
      });

    startSubmitting(async () => {
      const res = await submitIeltsMockSimulationAction({
        slotId: bundle.slot.id as
          | 'ielts-m8-s2'
          | 'ielts-m8-s3'
          | 'ielts-m8-s4'
          | 'ielts-m8-s5'
          | 'ielts-m8-s6'
          | 'ielts-m8-s7',
        track: selectedTrack,
        examForm: activeForm,
        elapsedSec,
        listeningAnswers,
        readingAnswers,
        writingTask1Draft,
        writingTask2Draft,
        speakingResponses: structuredSpeaking,
      });

      if (!res.ok) {
        showToast(
          res.error ?? 'Could not grade this simulation right now.',
          'warn'
        );
        return;
      }

      setResult(res);
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
      if (typeof res.newTotalXp === 'number') {
        dispatchFluencyXpUpdate({ newTotalXp: res.newTotalXp });
      }
      showToast(
        `Official Band Report Ready — Band ${res.overallBand.toFixed(1)}${res.xpAwarded > 0 ? ` · +${res.xpAwarded} XP` : ''}!`,
        res.overallBand < 5.0 ? 'warn' : 'success'
      );
    });
  };

  const handleResetSimulation = () => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    setListeningAnswers({});
    setListeningPlayedByLessonId({});
    setCaptionsByLessonId({});
    setShowCommonwealthGuide(false);
    setReadingAnswers({});
    setWritingTask1Draft('');
    setWritingTask2Draft('');
    setSpeakingDrafts({});
    setPart2Notepad('');
    setSecondsLeft(totalBudgetSec);
    setIsClockRunning(false);
    setResult(null);
  };

  const modeBadgeLabel =
    bundle.slot.mode === 'full_mock_academic'
      ? `Full Academic Mock · ${bundle.slot.durationMin}m`
      : bundle.slot.mode === 'full_mock_general_training'
        ? `Full General Training Mock · ${bundle.slot.durationMin}m`
        : `One-Skill Retake · ${bundle.slot.durationMin}m`;

  const scoredPaperEntries = useMemo<
    Array<{ key: IeltsMockPaperBandKey; label: string; band: number }>
  >(() => {
    if (!result) return [];
    const entries: Array<{
      key: IeltsMockPaperBandKey;
      label: string;
      band: number;
    }> = [];
    if (typeof result.paperBands.listening === 'number') {
      entries.push({
        key: 'listening',
        label: 'Listening',
        band: result.paperBands.listening,
      });
    }
    if (typeof result.paperBands.reading === 'number') {
      entries.push({
        key: 'reading',
        label: 'Reading',
        band: result.paperBands.reading,
      });
    }
    if (typeof result.paperBands.writing === 'number') {
      entries.push({
        key: 'writing',
        label: 'Writing (T1 + 2×T2)',
        band: result.paperBands.writing,
      });
    }
    if (typeof result.paperBands.speaking === 'number') {
      entries.push({
        key: 'speaking',
        label: 'Speaking (FC·LR·GRA·P)',
        band: result.paperBands.speaking,
      });
    }
    return entries;
  }, [result]);

  return (
    <div className="ielts-shell">
      {/* Top Bar */}
      <div className="ielts-lesson-top-bar">
        <Link href="/ielts" className="lesson-node-link">
          <ArrowLeft size={13} aria-hidden="true" />
          <span>IELTS Studio · Mock Arena</span>
        </Link>

        <div className="ielts-lesson-top-pills">
          <span className="badge badge-emerald mono">{modeBadgeLabel}</span>
          <span className="badge badge-gold">
            {selectedTrack === 'academic'
              ? 'Academic Track'
              : 'General Training Track'}
          </span>
          {bundle.latestAttempt && !result ? (
            <span className="badge badge-neutral mono">
              Latest: Band {bundle.latestAttempt.overallBand.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Simulation Header & Official Clock */}
      <section
        className="mualim-card ielts-mock-header"
        data-tour="ielts-sim-header"
      >
        <div className="ielts-mock-header-main">
          <div className="ielts-mock-header-identity">
            <SpeakUpCoachAvatar size={38} variant="natural" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <p className="ielts-lesson-kicker">
                Exam Simulation Arena · Candidate: {studentFirstName}
              </p>
              <h1 className="ielts-lesson-main-title">{bundle.slot.title}</h1>
            </div>
          </div>

          <div className="ielts-mock-header-controls">
            {canSwitchForm && !result ? (
              <div
                className="segmented ielts-mock-form-switcher"
                role="group"
                aria-label="Select IELTS Mock Exam Form Bank"
              >
                <button
                  type="button"
                  className={`segmented-btn ${activeForm === 'form_a' ? 'active' : ''}`}
                  aria-pressed={activeForm === 'form_a'}
                  onClick={() => {
                    if (activeForm === 'form_a') return;
                    setActiveForm('form_a');
                    setActiveListeningSectionIdx(0);
                    setActiveReadingPassageIdx(0);
                    showToast('Switched to Official Mock Form A Bank.', 'success');
                  }}
                >
                  Form A
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${activeForm === 'form_b' ? 'active' : ''}`}
                  aria-pressed={activeForm === 'form_b'}
                  onClick={() => {
                    if (activeForm === 'form_b') return;
                    setActiveForm('form_b');
                    setActiveListeningSectionIdx(0);
                    setActiveReadingPassageIdx(0);
                    showToast(
                      'Switched to Zero-Overlap Form B Alternate Bank.',
                      'success'
                    );
                  }}
                >
                  Form B
                </button>
              </div>
            ) : null}

            {canSwitchTrack && !result ? (
              <div
                className="segmented"
                role="group"
                aria-label="Select Simulation Track"
              >
                <button
                  type="button"
                  className={`segmented-btn ${selectedTrack === 'academic' ? 'active' : ''}`}
                  aria-pressed={selectedTrack === 'academic'}
                  onClick={() => {
                    setSelectedTrack('academic');
                    setActiveReadingPassageIdx(0);
                  }}
                >
                  Academic
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${selectedTrack === 'general_training' ? 'active' : ''}`}
                  aria-pressed={selectedTrack === 'general_training'}
                  onClick={() => {
                    setSelectedTrack('general_training');
                    setActiveReadingPassageIdx(0);
                  }}
                >
                  General Training
                </button>
              </div>
            ) : null}

            <div className="ielts-vault-clock-box">
              <span className="mono ielts-vault-clock-readout">
                <Clock size={14} aria-hidden="true" />
                <span>{formatClock(secondsLeft)}</span>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={Boolean(result)}
                onClick={() => setIsClockRunning((prev) => !prev)}
              >
                {isClockRunning ? 'Pause Clock' : 'Start Exam Clock'}
              </button>
            </div>

            {!result ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isSubmitting}
                onClick={handleSubmitExam}
              >
                <span>
                  {isSubmitting
                    ? 'Grading Papers…'
                    : 'Submit Exam & Generate Official Band Report'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetSimulation}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Retake Fresh Simulation</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Paper Switcher Tabs */}
      <nav
        className="mualim-card ielts-mock-paper-bar"
        data-tour="ielts-sim-papers"
        role="tablist"
        aria-label="IELTS Exam Paper Sections"
      >
        {coveredTabs.map((tab) => {
          const Icon = getPaperIcon(tab);
          const isActive = activeTab === tab;
          const badgeText =
            tab === 'listening'
              ? `${listeningTotals.answered}/${listeningTotals.total}`
              : tab === 'reading'
                ? `${readingTotals.answered}/${readingTotals.total}`
                : tab === 'writing_task1'
                  ? `${t1WordCount}w`
                  : tab === 'writing_task2'
                    ? `${t2NetWordScan?.discountedWordCount ?? 0}w net`
                    : `${speakingAnsweredCount}/${speakingPromptSlots.length}`;

          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`ielts-mock-paper-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{PAPER_TAB_META[tab].label}</span>
              <span className="mono ielts-mock-tab-count">{badgeText}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Paper Exam Workspace */}
      <section
        className="mualim-card ielts-mock-workspace"
        data-tour="ielts-sim-workspace"
        aria-label="Active Exam Paper Workspace"
      >
        {/* ======================== LISTENING PAPER ======================== */}
        {activeTab === 'listening' && currentListeningSection ? (
          <div className="ielts-mock-section-stack">
            <div className="ielts-mock-subtabs" role="tablist">
              {activeListeningSections.map((sec, idx) => {
                const answeredInSec = sec.mastery.questions.filter(
                  (q) => (listeningAnswers[q.id] ?? '').trim().length > 0
                ).length;
                return (
                  <button
                    key={sec.lessonId}
                    type="button"
                    role="tab"
                    aria-selected={activeListeningSectionIdx === idx}
                    className={`ielts-dossier-tab-btn ${activeListeningSectionIdx === idx ? 'active' : ''}`}
                    onClick={() => setActiveListeningSectionIdx(idx)}
                  >
                    Section {sec.mastery.section} ({answeredInSec}/
                    {sec.mastery.questions.length})
                  </button>
                );
              })}
            </div>

            <div className="ielts-mock-listening-deck">
              <div className="ielts-mock-deck-copy">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span className="badge badge-gold mono">
                    Section {currentListeningSection.mastery.section} · Official
                    Single-Play
                  </span>
                  <span className="badge badge-emerald mono">
                    {listeningTotals.total} Items · 90s/Item Target · Zero Extra
                    Reading Transfer Time
                  </span>
                </div>
                <h2 className="ielts-stage-title">
                  {currentListeningSection.title}
                </h2>
                <p className="ielts-vault-sub">
                  {currentListeningSection.mastery.contextSummary}
                </p>
              </div>

              <div className="ielts-mock-deck-actions">
                {playingListeningLessonId ===
                currentListeningSection.lessonId ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      handleStopListeningAudio(currentListeningSection.lessonId)
                    }
                  >
                    <Square size={14} aria-hidden="true" />
                    <span>Stop Audio (Turn {(activeTurnIdx ?? 0) + 1})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={
                      Boolean(
                        listeningPlayedByLessonId[
                          currentListeningSection.lessonId
                        ]
                      ) && !result
                    }
                    onClick={() =>
                      handlePlayListeningSection(currentListeningSection)
                    }
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>
                      {listeningPlayedByLessonId[
                        currentListeningSection.lessonId
                      ] && !result
                        ? 'Single-Play Completed'
                        : 'Play Section Audio Once'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setCaptionsByLessonId((prev) => ({
                      ...prev,
                      [currentListeningSection.lessonId]:
                        !prev[currentListeningSection.lessonId],
                    }))
                  }
                >
                  {captionsByLessonId[currentListeningSection.lessonId]
                    ? 'Hide Quiet-Lab Captions'
                    : 'Quiet-Lab Captions'}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={showCommonwealthGuide}
                  onClick={() => setShowCommonwealthGuide((prev) => !prev)}
                >
                  <Volume2 size={13} aria-hidden="true" />
                  <span>
                    {showCommonwealthGuide
                      ? 'Hide Commonwealth Ear Guide'
                      : 'Commonwealth Ear & UK Format Guide'}
                  </span>
                </button>
              </div>
            </div>

            {showCommonwealthGuide ? (
              <div
                role="region"
                aria-label="Commonwealth Non-Rhotic and Alphanumeric Ear Briefing"
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid rgba(13, 105, 48, 0.25)',
                  background: 'rgba(13, 105, 48, 0.05)',
                  fontSize: '0.86rem',
                  lineHeight: 1.55,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <strong style={{ width: '100%' }}>
                  Commonwealth Non-Rhotic &amp; Alphanumeric Ear Briefing:
                </strong>
                <span>
                  • <strong>Non-rhotic /r/ vowel lengthening:</strong> Expect
                  lengthened vowels before final /r/ (e.g., <em>harbour</em>,{' '}
                  <em>water</em>, <em>quarter</em>).
                </span>
                <span>
                  • <strong>Alphanumeric postcodes &amp; &ldquo;double O&rdquo;:</strong>{' '}
                  Write UK postcodes like <code>MK42 8JP</code> cleanly; &ldquo;double
                  O&rdquo; means <code>00</code> in phone numbers.
                </span>
                <span>
                  • <strong>Day-month dates &amp; UK/US spelling:</strong> Both{' '}
                  <code>14 October</code> / <code>14th October</code> and dual
                  UK/US orthography (<code>colour/color</code>,{' '}
                  <code>organisation/organization</code>,{' '}
                  <code>centre/center</code>, <code>travelling/traveling</code>)
                  are accepted automatically.
                </span>
              </div>
            ) : null}

            {captionsByLessonId[currentListeningSection.lessonId] || result ? (
              <div className="ielts-mock-captions-box">
                {currentListeningSection.mastery.scriptTurns.map(
                  (turn, tIdx) => (
                    <div
                      key={`${currentListeningSection.lessonId}-t-${tIdx}`}
                      className={`ielts-mock-caption-line ${
                        playingListeningLessonId ===
                          currentListeningSection.lessonId &&
                        activeTurnIdx === tIdx
                          ? 'is-active'
                          : ''
                      }`}
                    >
                      <strong>{turn.speaker}:</strong> {turn.line}
                      {result && turn.isDistractorTurn ? (
                        <span className="badge badge-amber mono">
                          Distractor Pivot
                        </span>
                      ) : null}
                    </div>
                  )
                )}
              </div>
            ) : null}

            {currentListeningSection.mastery.mapPlanSpec ? (
              <SimNorthUpMapCanvas
                spec={currentListeningSection.mastery.mapPlanSpec}
                selectedLetters={selectedMapLetters}
              />
            ) : null}

            <div className="ielts-listening-questions-grid">
              {currentListeningSection.mastery.questions.map((q, qIdx) => {
                const value = listeningAnswers[q.id] ?? '';
                const wordCount = countListeningAnswerWords(value);
                const overLimit =
                  q.maxWords !== undefined && wordCount > q.maxWords;
                const itemEval = listeningItemsById[q.id];

                return (
                  <div
                    key={q.id}
                    className={`ielts-listening-q-card ${
                      itemEval
                        ? itemEval.isCorrect
                          ? 'is-correct'
                          : 'is-wrong'
                        : ''
                    }`}
                  >
                    <div className="ielts-listening-q-head">
                      <span className="badge badge-neutral mono">
                        Q{qIdx + 1} · {q.archetype.replace(/_/g, ' ')}
                      </span>
                      {q.maxWords !== undefined ? (
                        <span
                          className={`badge mono ${overLimit ? 'badge-amber' : 'badge-emerald'}`}
                        >
                          {wordCount}/{q.maxWords}w max
                        </span>
                      ) : null}
                    </div>
                    <p className="ielts-listening-q-prompt">{q.prompt}</p>

                    {q.archetype === 'map_plan_diagram_labelling' &&
                    currentListeningSection.mastery.mapPlanSpec ? (
                      <div className="ielts-listening-zone-pills">
                        {currentListeningSection.mastery.mapPlanSpec.candidateZones.map(
                          (zone) => (
                            <button
                              key={zone.letter}
                              type="button"
                              disabled={Boolean(result)}
                              className={`ielts-listening-zone-btn mono ${
                                value.toUpperCase() === zone.letter
                                  ? 'active'
                                  : ''
                              }`}
                              onClick={() =>
                                setListeningAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: zone.letter,
                                }))
                              }
                            >
                              {zone.letter}
                            </button>
                          )
                        )}
                      </div>
                    ) : q.options && q.options.length > 0 ? (
                      <div className="ielts-vault-options">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(result)}
                            className={`ielts-vault-option-btn ${value === opt ? 'is-selected' : ''}`}
                            onClick={() =>
                              setListeningAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }))
                            }
                          >
                            <span className="ielts-vault-option-dot" />
                            <span>{opt}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        className="mualim-input"
                        disabled={Boolean(result)}
                        aria-label={`Answer for ${q.id}`}
                        placeholder={
                          q.maxWords
                            ? `Type up to ${q.maxWords} word${q.maxWords === 1 ? '' : 's'}…`
                            : 'Type exact answer…'
                        }
                        value={value}
                        onChange={(e) =>
                          setListeningAnswers((prev) => ({
                            ...prev,
                            [q.id]: e.target.value,
                          }))
                        }
                      />
                    )}

                    {itemEval ? (
                      <div className="ielts-mock-item-feedback">
                        <strong>
                          {itemEval.isCorrect
                            ? '✓ Verified'
                            : `✗ Key: ${itemEval.primaryAcceptedAnswer}`}
                        </strong>
                        <span>{itemEval.distractorTrapNote}</span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* ======================== READING PAPER ======================== */}
        {activeTab === 'reading' && currentReadingPassage ? (
          <div className="ielts-mock-section-stack">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div className="ielts-mock-subtabs" role="tablist">
                {activeReadingPassages.map((passage, idx) => {
                  const answeredInP = passage.mastery.questions.filter(
                    (q) => (readingAnswers[q.id] ?? '').trim().length > 0
                  ).length;
                  return (
                    <button
                      key={passage.lessonId}
                      type="button"
                      role="tab"
                      aria-selected={activeReadingPassageIdx === idx}
                      className={`ielts-dossier-tab-btn ${activeReadingPassageIdx === idx ? 'active' : ''}`}
                      onClick={() => setActiveReadingPassageIdx(idx)}
                    >
                      Passage {idx + 1} ({answeredInP}/
                      {passage.mastery.questions.length})
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span className="badge badge-gold mono">
                  {readingTotals.total} Items · 90s/Item Target · Zero Extra
                  Reading Transfer Time
                </span>
                <span className="badge badge-emerald">
                  Dual UK/US Orthography Accepted
                </span>
              </div>
            </div>

            <div className="ielts-mock-reading-split">
              <article className="ielts-mock-reading-passage">
                <div className="ielts-mock-deck-copy">
                  <span className="badge badge-teal">
                    {selectedTrack === 'general_training' ||
                    currentReadingPassage.track === 'general_training'
                      ? 'General Training Section'
                      : 'Academic Reading Passage'}
                  </span>
                  <h2 className="ielts-stage-title">
                    {currentReadingPassage.mastery.passageTitle}
                  </h2>
                </div>

                {currentReadingPassage.mastery.paragraphs.map((para) => {
                  const proofSpans = result
                    ? currentReadingPassage.mastery.questions
                        .filter(
                          (q) =>
                            q.proofParagraphLabel === para.label &&
                            Boolean(q.proofQuote)
                        )
                        .map((q) => ({
                          questionId: q.id,
                          quote: q.proofQuote as string,
                        }))
                    : [];
                  const segments = splitParagraphByProofSpans(
                    para.text,
                    proofSpans
                  );

                  return (
                    <div
                      key={para.label}
                      className="ielts-reading-paragraph"
                    >
                      {para.subTextTitle ? (
                        <h3 className="ielts-reading-subtext-title">
                          {para.subTextTitle}
                        </h3>
                      ) : null}
                      <p>
                        <strong className="mono ielts-para-tag">
                          [{para.label}]
                        </strong>{' '}
                        {segments.map((seg, sIdx) =>
                          seg.questionIds.length > 0 ? (
                            <mark
                              key={`${para.label}-s-${sIdx}`}
                              className="ielts-proof-highlight"
                            >
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={`${para.label}-s-${sIdx}`}>
                              {seg.text}
                            </span>
                          )
                        )}
                      </p>
                    </div>
                  );
                })}
              </article>

              <div className="ielts-mock-reading-questions">
                {currentReadingPassage.mastery.questions.map((q, qIdx) => {
                  const val = readingAnswers[q.id] ?? '';
                  const wc = countIeltsReadingWords(val);
                  const overLimit = q.maxWords !== undefined && wc > q.maxWords;
                  const itemEval =
                    result?.readingEvaluation?.itemResults[q.id] ?? null;

                  const isMultiSelect = q.acceptedAnswers.some((ans) =>
                    ans.includes('|')
                  );
                  const selectedMulti = val
                    .split('|')
                    .map((s) => s.trim())
                    .filter(Boolean);

                  return (
                    <div
                      key={q.id}
                      className={`ielts-listening-q-card ${
                        itemEval
                          ? itemEval.isCorrect
                            ? 'is-correct'
                            : 'is-wrong'
                          : ''
                      }`}
                    >
                      <div className="ielts-listening-q-head">
                        <span className="badge badge-neutral mono">
                          Q{qIdx + 1} · {q.archetype.replace(/_/g, ' ')}
                        </span>
                        {q.maxWords !== undefined ? (
                          <span
                            className={`badge mono ${overLimit ? 'badge-amber' : 'badge-emerald'}`}
                          >
                            {wc}/{q.maxWords}w max
                          </span>
                        ) : null}
                      </div>
                      <p className="ielts-listening-q-prompt">{q.prompt}</p>

                      {q.archetype === 'true_false_not_given' ||
                      q.archetype === 'yes_no_not_given' ? (
                        <div className="ielts-listening-zone-pills">
                          {(q.archetype === 'true_false_not_given'
                            ? ['TRUE', 'FALSE', 'NOT GIVEN']
                            : ['YES', 'NO', 'NOT GIVEN']
                          ).map((choice) => (
                            <button
                              key={choice}
                              type="button"
                              disabled={Boolean(result)}
                              className={`ielts-listening-zone-btn mono ${val === choice ? 'active' : ''}`}
                              onClick={() =>
                                setReadingAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: choice,
                                }))
                              }
                            >
                              {choice}
                            </button>
                          ))}
                        </div>
                      ) : q.options && q.options.length > 0 ? (
                        <div className="ielts-vault-options">
                          {q.options.map((opt) => {
                            const active = isMultiSelect
                              ? selectedMulti.includes(opt)
                              : val === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={Boolean(result)}
                                className={`ielts-vault-option-btn ${active ? 'is-selected' : ''}`}
                                onClick={() =>
                                  isMultiSelect
                                    ? handleToggleReadingMultiSelect(q.id, opt)
                                    : setReadingAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: opt,
                                      }))
                                }
                              >
                                <span className="ielts-vault-option-dot" />
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <input
                          type="text"
                          className="mualim-input"
                          disabled={Boolean(result)}
                          aria-label={`Reading answer for ${q.id}`}
                          placeholder={
                            q.maxWords
                              ? `Exact words from passage (max ${q.maxWords}w)…`
                              : 'Type exact answer…'
                          }
                          value={val}
                          onChange={(e) =>
                            setReadingAnswers((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                        />
                      )}

                      {itemEval ? (
                        <div className="ielts-mock-item-feedback">
                          <strong>
                            {itemEval.isCorrect
                              ? '✓ Verified'
                              : `✗ Key: ${itemEval.expectedPrimaryAnswer}`}
                          </strong>
                          <span>{q.explanation}</span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* ======================== WRITING TASK 1 ======================== */}
        {activeTab === 'writing_task1' && activeWritingTask1 ? (
          <div className="ielts-mock-section-stack">
            <div className="ielts-mock-writing-head">
              <div>
                <span className="badge badge-teal">
                  Writing Task 1 · {activeWritingTask1.minWords}+ Words (1/3 of
                  Writing Band)
                </span>
                <h2 className="ielts-stage-title">{activeWritingTask1.prompt}</h2>
              </div>
              <span
                className={`badge mono ${
                  t1WordCount >= activeWritingTask1.minWords
                    ? 'badge-emerald'
                    : 'badge-amber'
                }`}
              >
                {t1WordCount} / {activeWritingTask1.minWords} words
              </span>
            </div>

            <IeltsTask1VisualCanvas
              track={activeWritingTask1.track}
              visualDataset={activeWritingTask1.visualDataset}
              letterBullets={activeWritingTask1.letterBullets}
            />

            <textarea
              className="mualim-textarea ielts-mock-textarea"
              rows={11}
              disabled={Boolean(result)}
              aria-label="IELTS Writing Task 1 response"
              placeholder={
                activeWritingTask1.track === 'academic'
                  ? 'Write your 150+ word Academic report here. Include a clear "Overall," macro-overview paragraph summarizing major trends without external speculation…'
                  : 'Write your 150+ word General Training letter here with appropriate salutation, all 3 bullet points developed cleanly, and matching sign-off…'
              }
              value={writingTask1Draft}
              onChange={(e) => setWritingTask1Draft(e.target.value)}
            />
          </div>
        ) : null}

        {/* ======================== WRITING TASK 2 ======================== */}
        {activeTab === 'writing_task2' && activeWritingTask2Pack ? (
          <div className="ielts-mock-section-stack">
            <div className="ielts-mock-writing-head">
              <div>
                <span className="badge badge-gold">
                  Writing Task 2 · Double Weighted (2/3 of Writing Band) · 250+
                  Net Words
                </span>
                <h2 className="ielts-stage-title">
                  {activeWritingTask2Pack.mastery.prompt}
                </h2>
              </div>
              <span
                className={`badge mono ${
                  (t2NetWordScan?.discountedWordCount ?? 0) >= 250
                    ? 'badge-emerald'
                    : 'badge-amber'
                }`}
              >
                {t2NetWordScan?.discountedWordCount ?? 0} / 250 net words
              </span>
            </div>

            <div className="ielts-mock-hint-pills">
              {activeWritingTask2Pack.mastery.ideaSupportHints.map((hint, idx) => (
                <span key={idx} className="ielts-criterion-chip">
                  Angle {idx + 1}: {hint}
                </span>
              ))}
            </div>

            <textarea
              className="mualim-textarea ielts-mock-textarea"
              rows={14}
              disabled={Boolean(result)}
              aria-label="IELTS Writing Task 2 essay"
              placeholder="Write your 250+ net-word Task 2 essay here (4 clear paragraphs: Thesis Intro -> Body 1 Mechanism -> Body 2 Contrast/Solution -> Qualified Conclusion)…"
              value={writingTask2Draft}
              onChange={(e) => setWritingTask2Draft(e.target.value)}
            />
          </div>
        ) : null}

        {/* ======================== SPEAKING PAPER ======================== */}
        {activeTab === 'speaking' && bundle.speakingSection ? (
          <div className="ielts-mock-section-stack">
            <div className="ielts-mock-writing-head">
              <div>
                <span className="badge badge-emerald">
                  3-Part Speaking Examiner · FC · LR · GRA · P (25% Each)
                </span>
                <h2 className="ielts-stage-title">
                  Live Microphone Capture or Quiet-Lab Typed Fallback
                </h2>
              </div>
              <span className="badge badge-neutral mono">
                {speakingAnsweredCount}/{speakingPromptSlots.length} Answered
              </span>
            </div>

            {micError ? (
              <div className="ielts-mock-alert" role="alert">
                {micError}
              </div>
            ) : null}

            <div className="ielts-vault-cards-list">
              {speakingPromptSlots.map((slot) => {
                const draft = speakingDrafts[slot.promptId];
                const isRec = recordingPromptId === slot.promptId;
                const isTrans = transcribingPromptId === slot.promptId;
                const isTypedOpen =
                  Boolean(typedModeOpenIds[slot.promptId]) ||
                  Boolean(draft?.transcript);

                return (
                  <article key={slot.promptId} className="ielts-vault-card">
                    <div className="ielts-vault-card-meta">
                      <span className="badge badge-teal mono">
                        {slot.heading}
                      </span>
                      <div className="ielts-mock-deck-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm ielts-dossier-tts-btn"
                          onClick={() => speakEnglishText(slot.promptText, 0.95)}
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Listen to Question</span>
                        </button>
                        {slot.partLabel === 'part2' ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setIsPrepRunning((prev) => !prev)}
                          >
                            {isPrepRunning
                              ? `Prep ${prepSecLeft}s`
                              : `60s Cue Prep (${prepSecLeft}s)`}
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <h3 className="ielts-vault-card-prompt">
                      {slot.promptText}
                    </h3>

                    {slot.bullets ? (
                      <ul className="ielts-mock-cue-bullets">
                        {slot.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    ) : null}

                    {slot.partLabel === 'part2' ? (
                      <textarea
                        className="mualim-textarea"
                        rows={3}
                        disabled={Boolean(result)}
                        placeholder="60-Second Keyword Scratchpad (Past Context -> Turning Point -> Present Impact -> Future Reflection)…"
                        value={part2Notepad}
                        onChange={(e) => setPart2Notepad(e.target.value)}
                      />
                    ) : null}

                    {slot.pushbackProbe ? (
                      <div className="ielts-mock-probe-row">
                        {revealedProbeIds[slot.promptId] ? (
                          <div className="ielts-speaking-probe-card">
                            <strong>Examiner Pushback Probe:</strong>
                            <p>{slot.pushbackProbe}</p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              setRevealedProbeIds((prev) => ({
                                ...prev,
                                [slot.promptId]: true,
                              }))
                            }
                          >
                            Reveal Examiner Pushback Probe
                          </button>
                        )}
                      </div>
                    ) : null}

                    <div className="ielts-mock-speaking-controls">
                      <button
                        type="button"
                        disabled={Boolean(result) || isTrans}
                        className={`btn btn-sm ielts-speaking-mic-btn ${isRec ? 'is-recording' : 'btn-primary'}`}
                        onClick={() => handleToggleSpeakingRecord(slot)}
                      >
                        {isRec ? (
                          <>
                            <MicOff size={14} aria-hidden="true" />
                            <span>Stop &amp; Transcribe</span>
                          </>
                        ) : (
                          <>
                            <Mic size={14} aria-hidden="true" />
                            <span>
                              {isTrans
                                ? 'Transcribing…'
                                : 'Record Voice Answer'}
                            </span>
                          </>
                        )}
                      </button>

                      {failedRecordingsByPromptId[slot.promptId] && !isRec ? (
                        <button
                          type="button"
                          disabled={Boolean(result) || isTrans}
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleRetrySpeakingUpload(slot)}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>{isTrans ? 'Retrying…' : 'Retry Upload'}</span>
                        </button>
                      ) : null}

                      <button
                        type="button"
                        disabled={Boolean(result)}
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setTypedModeOpenIds((prev) => ({
                            ...prev,
                            [slot.promptId]: !prev[slot.promptId],
                          }))
                        }
                      >
                        {isTypedOpen
                          ? 'Hide Typed Box'
                          : 'Quiet-Lab Typed Response Mode'}
                      </button>

                      {draft?.inputMode === 'voice' && draft.durationSec > 0 ? (
                        <span className="badge badge-emerald mono">
                          Voice · {draft.durationSec}s
                        </span>
                      ) : null}
                    </div>

                    {isTypedOpen ? (
                      <textarea
                        className="mualim-textarea"
                        rows={3}
                        disabled={Boolean(result)}
                        placeholder="Type or verify your spoken response here (Quiet-Lab typed mode caps Pronunciation provisionally at Band 6.0 until voice audio is recorded)…"
                        value={draft?.transcript ?? ''}
                        onChange={(e) =>
                          setSpeakingDrafts((prev) => ({
                            ...prev,
                            [slot.promptId]: {
                              transcript: e.target.value,
                              durationSec: prev[slot.promptId]?.durationSec ?? 0,
                              inputMode:
                                prev[slot.promptId]?.inputMode === 'voice'
                                  ? 'voice'
                                  : 'typed_quiet_lab',
                            },
                          }))
                        }
                      />
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* Official 9-Band Test Report Form (TRF) Scorecard / Readiness Checklist */}
      <section
        className="mualim-card ielts-mock-trf"
        data-tour="ielts-sim-scorecard"
        aria-label="Official IELTS Band Test Report Form Scorecard"
      >
        {!result ? (
          <div className="ielts-mock-readiness-bar">
            <div className="ielts-mock-readiness-copy">
              <span className="badge badge-gold">
                <Award size={14} aria-hidden="true" />
                <span>Exam Readiness Checklist &amp; Official Band Report</span>
              </span>
              <h2 className="ielts-stage-title">
                Ready to Grade Your Simulation?
              </h2>
              <div className="ielts-criteria-row">
                {coveredTabs.map((tab) => (
                  <span key={tab} className="badge badge-neutral mono">
                    {PAPER_TAB_META[tab].shortLabel}:{' '}
                    {tab === 'listening'
                      ? `${listeningTotals.answered}/${listeningTotals.total}`
                      : tab === 'reading'
                        ? `${readingTotals.answered}/${readingTotals.total}`
                        : tab === 'writing_task1'
                          ? `${t1WordCount}w`
                          : tab === 'writing_task2'
                            ? `${t2NetWordScan?.discountedWordCount ?? 0}w`
                            : `${speakingAnsweredCount}/${speakingPromptSlots.length}`}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting}
              onClick={handleSubmitExam}
            >
              <span>
                {isSubmitting
                  ? 'Scoring Official Band Report…'
                  : 'Submit Exam & Generate Official Band Report'}
              </span>
            </button>
          </div>
        ) : (
          <div className="ielts-mock-trf-content">
            <div className="ielts-mock-trf-hero">
              <div>
                <span className="badge badge-gold">
                  <Award size={14} aria-hidden="true" />
                  <span>Official IELTS 9-Band Test Report Form</span>
                </span>
                <h2 className="ielts-mock-trf-title">
                  Overall Band {result.overallBand.toFixed(1)}
                  {result.xpAwarded > 0
                    ? ` · +${result.xpAwarded} Fluency XP`
                    : ''}
                </h2>
                {result.overallMath ? (
                  <p className="mono ielts-mock-trf-formula">
                    {result.overallMath.formulaSummary}
                  </p>
                ) : null}
                {result.writingWeightMath ? (
                  <p className="mono ielts-mock-trf-formula">
                    Writing 2:1 Formula: (Task 1{' '}
                    {result.writingWeightMath.task1Band.toFixed(1)} + 2 × Task 2{' '}
                    {result.writingWeightMath.task2Band.toFixed(1)}) ÷ 3 ={' '}
                    {result.writingWeightMath.weightedRaw.toFixed(2)} → Band{' '}
                    {result.writingWeightMath.writingBand.toFixed(1)}
                  </p>
                ) : null}
                {result.xpAwarded === 0 && result.overallBand < 5.0 ? (
                  <p className="ielts-mock-trf-formula">
                    Fluency XP requires attempting every covered paper (Band
                    4.0+ per paper and Overall Band 5.0+).
                  </p>
                ) : null}
              </div>

              <div
                className={`ielts-mock-trf-band-plaque mono ${
                  result.overallBand >= 6.5
                    ? 'is-strong'
                    : result.overallBand >= 4.5
                      ? 'is-developing'
                      : 'is-low'
                }`}
              >
                <span>BAND</span>
                <strong>{result.overallBand.toFixed(1)}</strong>
              </div>
            </div>

            <div className="ielts-mock-trf-grid">
              {scoredPaperEntries.map((entry) => (
                <div
                  key={entry.key}
                  className={`ielts-mock-trf-paper-card ${
                    result.weakestPaper === entry.key ? 'is-weakest' : ''
                  }`}
                >
                  <div className="ielts-mock-trf-paper-top">
                    <span>{entry.label}</span>
                    {entry.band >= 6.5 ? (
                      <CheckCircle2 size={15} aria-hidden="true" />
                    ) : entry.band === 0 ? (
                      <span className="badge badge-crimson">Not Attempted</span>
                    ) : result.weakestPaper === entry.key ? (
                      <span className="badge badge-amber">Priority Focus</span>
                    ) : null}
                  </div>
                  <strong className="mono ielts-mock-trf-paper-band">
                    Band {entry.band.toFixed(1)}
                  </strong>
                  {entry.key === 'listening' && result.listeningEvaluation ? (
                    <span className="ielts-vault-kpi-sub">
                      {result.listeningEvaluation.correctCount}/
                      {result.listeningEvaluation.totalQuestions} exact (
                      {result.listeningEvaluation.scorePct}%)
                    </span>
                  ) : null}
                  {entry.key === 'reading' && result.readingEvaluation ? (
                    <span className="ielts-vault-kpi-sub">
                      {result.readingEvaluation.score}/
                      {result.readingEvaluation.total} exact (
                      {result.readingEvaluation.scorePct}%)
                    </span>
                  ) : null}
                  {entry.key === 'writing' && result.writingWeightMath ? (
                    <span className="ielts-vault-kpi-sub">
                      T1 {result.writingWeightMath.task1Band.toFixed(1)} · T2{' '}
                      {result.writingWeightMath.task2Band.toFixed(1)}
                    </span>
                  ) : null}
                  {entry.key === 'speaking' && result.speakingEvaluation ? (
                    <span className="ielts-vault-kpi-sub">
                      FC {result.speakingEvaluation.criteria.FC.band.toFixed(1)}{' '}
                      · LR {result.speakingEvaluation.criteria.LR.band.toFixed(1)}{' '}
                      · GRA{' '}
                      {result.speakingEvaluation.criteria.GRA.band.toFixed(1)} ·
                      P {result.speakingEvaluation.criteria.P.band.toFixed(1)}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>

            {result.fatigueTelemetry &&
            result.fatigueTelemetry.totalItemsEvaluated >= 2 ? (
              <div
                className={`ielts-mock-fatigue-card ${
                  result.fatigueTelemetry.cognitiveFatigueDetected
                    ? 'is-fatigued'
                    : 'is-steady'
                }`}
                role="status"
              >
                <div className="ielts-mock-fatigue-head">
                  <div className="ielts-mock-fatigue-title-row">
                    <strong>
                      Endurance &amp; Cognitive Fatigue Telemetry (
                      {result.fatigueTelemetry.formId === 'form_b'
                        ? 'Form B'
                        : 'Form A'}
                      )
                    </strong>
                    <span
                      className={`badge ${
                        result.fatigueTelemetry.cognitiveFatigueDetected
                          ? 'badge-amber'
                          : 'badge-emerald'
                      }`}
                    >
                      {result.fatigueTelemetry.cognitiveFatigueDetected
                        ? `Late-Paper Drop: −${result.fatigueTelemetry.dropOffPctPoints} pts`
                        : 'Steady Exam Stamina ✓'}
                    </span>
                  </div>
                </div>
                <div className="ielts-mock-fatigue-metrics mono">
                  <span>
                    Early Half (Q1–Q{result.fatigueTelemetry.earlyHalfCount}):{' '}
                    <strong>{result.fatigueTelemetry.earlyAccuracyPct}%</strong>
                  </span>
                  <span>
                    Late Half (Q{result.fatigueTelemetry.earlyHalfCount + 1}–Q
                    {result.fatigueTelemetry.totalItemsEvaluated}):{' '}
                    <strong>{result.fatigueTelemetry.lateAccuracyPct}%</strong>
                  </span>
                  <span>
                    Drop-Off:{' '}
                    <strong>
                      {result.fatigueTelemetry.dropOffPctPoints >= 0
                        ? `-${result.fatigueTelemetry.dropOffPctPoints}`
                        : `+${Math.abs(result.fatigueTelemetry.dropOffPctPoints)}`}{' '}
                      pts
                    </strong>
                  </span>
                </div>
                <p className="ielts-mock-fatigue-note">
                  {result.fatigueTelemetry.pacingPrescription}
                </p>
              </div>
            ) : null}

            {result.weakestPaperAdvice ? (
              <div className="ielts-mock-trf-advice">
                <XCircle size={16} aria-hidden="true" />
                <div>
                  <strong>Next-Step Examiner Diagnostic:</strong>{' '}
                  {result.weakestPaperAdvice}
                </div>
              </div>
            ) : null}

            {allRepairBridges.length > 0 ? (
              <div className="ielts-spiral-bridges-wrap">
                <span className="ielts-spiral-label">
                  1-Click Spiral Foundation Repair Bridges:
                </span>
                <div className="ielts-spiral-chips">
                  {allRepairBridges.map((bridge) => (
                    <Link
                      key={bridge.coreLessonId}
                      href={`/lessons/${bridge.coreLessonId}`}
                      className="ielts-spiral-chip"
                      title={bridge.prerequisiteSkillLabel}
                    >
                      <Layers size={12} aria-hidden="true" />
                      <span>{resolveBridgeLabel(bridge)}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="ielts-vault-result-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetSimulation}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Retake Fresh Simulation</span>
              </button>
              <PrintReportButton
                label="Print / Save TRF PDF"
                ariaLabel="Print or save IELTS Test Report Form as PDF"
              />
              <Link href="/ielts" className="btn btn-primary btn-sm">
                <span>Return to IELTS Studio →</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
