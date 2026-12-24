'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Keyboard,
  Loader2,
  MessageSquare,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { NetworkedCoopRoomBar } from '@/components/features/speaking/NetworkedCoopRoomBar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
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
import { submitIeltsSpeakingMasteryAction } from '@/lib/ielts/actions';
import {
  scanIeltsSpeakingSubmission,
  type IeltsSpeakingEvaluationResult,
  type IeltsSpeakingPromptResponseInput,
} from '@/lib/ielts/speaking-evaluator';
import { createInitialPart3ExaminerState } from '@/lib/ielts/v2-rigor-engine';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CoreSpiralBridgeTarget,
  IeltsMasteryStage,
  IeltsPart3DiscourseMoveId,
  IeltsPart3ExaminerFollowUp,
  IeltsPart3ExaminerState,
  IeltsPart3ExaminerTurnDelta,
  IeltsSpiralBridgeRef,
  IeltsSpokenBand8Model,
} from '@/types/ielts';

type SpeakingMasteryPayload = Extract<IeltsMasteryStage, { kind: 'speaking' }>;
type SimulationPartFilter = 'all' | 'part1' | 'part2' | 'part3';
type VivaLabMode = 'solo' | 'socratic_part3' | 'coop';

interface SocraticChatMessage {
  id: string;
  role: 'examiner' | 'candidate';
  text: string;
  cue?: string;
  alerts?: string[];
  unlockedMoves?: IeltsPart3DiscourseMoveId[];
}

const PART3_DISCOURSE_MOVE_META: ReadonlyArray<{
  id: IeltsPart3DiscourseMoveId;
  label: string;
}> = [
  { id: 'SOCIETAL_GENERALIZATION', label: 'Societal Zoom-Out' },
  { id: 'CAUSAL_MECHANISM_OR_COMPARISON', label: 'Causal Comparison' },
  {
    id: 'CONCESSION_OR_FUTURE_IMPLICATION',
    label: 'Concession & Future Trade-Off',
  },
];

const COOP_PEER_CHECKLIST_ITEMS = [
  { id: 'expansion', label: '3-Sentence Expansion' },
  { id: 'no_cliches', label: 'Zero Canned Idioms' },
  { id: 'no_double_conj', label: 'No Double Conjunctions' },
  { id: 'smooth_pausing', label: 'Smooth Clause Pausing' },
] as const;

interface SpeakingPromptSlot {
  promptId: string;
  partLabel: 'part1' | 'part2' | 'part3';
  badgeLabel: string;
  promptText: string;
  bulletPrompts?: readonly string[];
  examinerPushbackProbe?: string;
  band8SampleAngle?: string;
  modelTemporalSpineNotes?: readonly string[];
  band8SpokenModel?: IeltsSpokenBand8Model;
}

interface PromptDraftEntry {
  transcript: string;
  durationSec: number;
  inputMode: 'voice' | 'typed_quiet_lab';
  phonationRatio?: number;
  longPauseCount?: number;
}

interface IeltsSpeakingMasteryStudioProps {
  lessonId: string;
  urduSupport?: boolean;
  mastery: SpeakingMasteryPayload;
  spiralBridges: readonly IeltsSpiralBridgeRef[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialPayload: Record<string, unknown>;
  isStageCompleted: boolean;
  onBackToCore: () => void;
  onMasterySaved: (completedStages: number[]) => void;
  onAdvanceToRecall: () => void;
}

const EMPTY_MIC_BARS: readonly number[] = Array.from({ length: 16 }, () => 0);

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/u).filter(Boolean).length;
}

function buildPromptSlots(
  mastery: SpeakingMasteryPayload
): SpeakingPromptSlot[] {
  const slots: SpeakingPromptSlot[] = [];

  if (mastery.part1Questions && mastery.part1Questions.length > 0) {
    mastery.part1Questions.forEach((question, idx) => {
      slots.push({
        promptId: `part1-q${idx + 1}`,
        partLabel: 'part1',
        badgeLabel: `Part 1 · Q${idx + 1}`,
        promptText: question,
        band8SpokenModel: mastery.part1ModelResponses?.[idx],
      });
    });
  }

  if (mastery.cueCard) {
    slots.push({
      promptId: 'part2-cue-card',
      partLabel: 'part2',
      badgeLabel: 'Part 2 · 120s Long Turn Cue Card',
      promptText: mastery.cueCard.topicPrompt,
      bulletPrompts: mastery.cueCard.bulletPrompts,
      modelTemporalSpineNotes: mastery.cueCard.modelTemporalSpineNotes,
      band8SpokenModel: mastery.cueCard.band8SpokenModel,
    });
  }

  if (mastery.part3FollowUps && mastery.part3FollowUps.length > 0) {
    mastery.part3FollowUps.forEach((item, idx) => {
      slots.push({
        promptId: `part3-q${idx + 1}`,
        partLabel: 'part3',
        badgeLabel: `Part 3 · Analytical Q${idx + 1}`,
        promptText: item.question,
        examinerPushbackProbe: item.examinerPushbackProbe,
        band8SampleAngle: item.band8SampleAngle,
        band8SpokenModel: item.band8SpokenModel,
      });
    });
  }

  return slots;
}

function parseInitialDraftMap(raw: unknown): Record<string, PromptDraftEntry> {
  const map: Record<string, PromptDraftEntry> = {};
  if (!Array.isArray(raw)) return map;
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<IeltsSpeakingPromptResponseInput>;
    if (typeof rec.promptId === 'string' && typeof rec.transcript === 'string') {
      map[rec.promptId] = {
        transcript: rec.transcript,
        durationSec:
          typeof rec.durationSec === 'number' && Number.isFinite(rec.durationSec)
            ? Math.max(0, Math.round(rec.durationSec))
            : 0,
        inputMode: rec.inputMode === 'voice' ? 'voice' : 'typed_quiet_lab',
        phonationRatio:
          typeof rec.phonationRatio === 'number' &&
          Number.isFinite(rec.phonationRatio)
            ? rec.phonationRatio
            : undefined,
        longPauseCount:
          typeof rec.longPauseCount === 'number' &&
          Number.isFinite(rec.longPauseCount)
            ? rec.longPauseCount
            : undefined,
      };
    }
  }
  return map;
}

function parseInitialEvaluation(
  raw: unknown
): IeltsSpeakingEvaluationResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<IeltsSpeakingEvaluationResult>;
  if (
    typeof candidate.overallBand === 'number' &&
    candidate.criteria &&
    candidate.telemetry
  ) {
    return candidate as IeltsSpeakingEvaluationResult;
  }
  return null;
}

function formatPartFocusTitle(partFocus: SpeakingMasteryPayload['partFocus']): string {
  switch (partFocus) {
    case 'part1_interview':
      return 'Part 1 Everyday Interview · 3-Sentence Expansion';
    case 'part2_long_turn':
      return 'Part 2 Cue Card · 60s Prep + 120s Uninterrupted Turn';
    case 'part3_discussion':
      return 'Part 3 Analytical Discussion · Examiner Pushback Probes';
    case 'full_3_part_simulation':
      return 'Full 3-Part IELTS Speaking Simulation (Parts 1, 2 & 3)';
  }
}

const SPEAKING_CRITERION_URDU_TIPS: Record<string, string> = {
  FC: 'روانی اور ربط (FC): رٹے ہوئے جملوں سے گریز کریں؛ بات کو فطری ربط کے ساتھ دلیل اور مثال سے آگے بڑھائیں۔',
  LR: 'ذخیرۂ الفاظ (LR): روزمرہ موضوعات کو اپنے الفاظ اور فطری محاورات (collocations) میں بیان کریں۔',
  GRA: 'گرامر (GRA): ماضی، حال اور شرطیہ جملوں کو درست سیاق و سباق کے ساتھ استعمال کریں۔',
  P: 'تلفظ (P): الفاظ کے دباؤ (word stress) اور آواز کے اتار چڑھاؤ کو واضح رکھیں تاکہ بات آسانی سے سمجھ آئے۔',
};

export function IeltsSpeakingMasteryStudio({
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
}: IeltsSpeakingMasteryStudioProps) {
  const { showToast } = useToast();
  const storageKey = `ielts_speaking_draft_${lessonId}`;

  const promptSlots = useMemo(() => buildPromptSlots(mastery), [mastery]);

  const [draftsByPromptId, setDraftsByPromptId] = useState<
    Record<string, PromptDraftEntry>
  >(() => parseInitialDraftMap(initialPayload.responses));

  const [part2NotepadNotes, setPart2NotepadNotes] = useState<string>(() =>
    typeof initialPayload.part2NotepadNotes === 'string'
      ? initialPayload.part2NotepadNotes
      : ''
  );

  const [evaluation, setEvaluation] =
    useState<IeltsSpeakingEvaluationResult | null>(() =>
      parseInitialEvaluation(initialPayload.evaluation)
    );

  const [activePartFilter, setActivePartFilter] =
    useState<SimulationPartFilter>('all');
  const [typedModeOpenIds, setTypedModeOpenIds] = useState<
    Record<string, boolean>
  >({});
  const [revealedProbeIds, setRevealedProbeIds] = useState<
    Record<string, boolean>
  >({});
  const [showPart2SpineNotes, setShowPart2SpineNotes] =
    useState<boolean>(false);
  const [showPart3ModelIds, setShowPart3ModelIds] = useState<
    Record<string, boolean>
  >({});
  const [showSpokenModelIds, setShowSpokenModelIds] = useState<
    Record<string, boolean>
  >({});

  // 2-Up School-Lab Live IELTS Viva Co-Op & Live Socratic Part-3 Examiner state
  const [vivaMode, setVivaMode] = useState<VivaLabMode>('solo');
  const [coopRoomMode, setCoopRoomMode] = useState<'same_pc' | 'two_laptop'>(
    'same_pc'
  );
  const [showUrduStrategy, setShowUrduStrategy] = useState<boolean>(false);
  const [seatAExaminer, setSeatAExaminer] = useState<string>('Examiner A');
  const [seatBCandidate, setSeatBCandidate] = useState<string>('Candidate B');
  const [peerChecklistByPrompt, setPeerChecklistByPrompt] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const socraticOpeningQuestion = useMemo(() => {
    const p3 = mastery.part3FollowUps?.[0]?.question;
    if (p3) return p3;
    return 'How do you think urban work patterns and public transport will change for younger generations over the next twenty years?';
  }, [mastery.part3FollowUps]);

  const [socraticState, setSocraticState] = useState<IeltsPart3ExaminerState>(
    () => createInitialPart3ExaminerState()
  );
  const [socraticMessages, setSocraticMessages] = useState<
    SocraticChatMessage[]
  >(() => [
    {
      id: 'examiner-open',
      role: 'examiner',
      cue: '[Part 3 British Council Analytical Examiner]',
      text: socraticOpeningQuestion,
    },
  ]);
  const [socraticDraft, setSocraticDraft] = useState<string>('');
  const [isSocraticBusy, setIsSocraticBusy] = useState<boolean>(false);
  const [isSocraticRecording, setIsSocraticRecording] =
    useState<boolean>(false);
  const [isSocraticTranscribing, setIsSocraticTranscribing] =
    useState<boolean>(false);
  const [socraticWrappedUp, setSocraticWrappedUp] = useState<boolean>(false);

  // Part 2 official 60s Prep & 120s Speaking timers
  const [prepSecondsLeft, setPrepSecondsLeft] = useState<number>(
    mastery.cueCard?.prepSeconds ?? 60
  );
  const [isPrepRunning, setIsPrepRunning] = useState<boolean>(false);
  const [speakSecondsLeft, setSpeakSecondsLeft] = useState<number>(
    mastery.cueCard?.speakSeconds ?? 120
  );
  const [isSpeakTimerRunning, setIsSpeakTimerRunning] =
    useState<boolean>(false);

  // Live microphone & transcription state
  const [recordingPromptId, setRecordingPromptId] = useState<string | null>(
    null
  );
  const [transcribingPromptId, setTranscribingPromptId] = useState<
    string | null
  >(null);
  const [failedRecordingsByPromptId, setFailedRecordingsByPromptId] = useState<
    Record<string, RecordedAudioResult>
  >({});
  const [recordingElapsedSec, setRecordingElapsedSec] = useState<number>(0);
  const [micBars, setMicBars] = useState<readonly number[]>(EMPTY_MIC_BARS);
  const [micError, setMicError] = useState<string | null>(null);
  const [isEvaluating, startEvaluating] = useTransition();

  const recorderRef = useRef<AudioRecorderController | null>(null);

  const getRecorder = (): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  };

  // Defer post-mount localStorage hydration inside requestAnimationFrame (React 19 ESLint clean)
  useEffect(() => {
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          draftsByPromptId?: Record<string, PromptDraftEntry>;
          part2NotepadNotes?: string;
        };
        if (
          parsed.draftsByPromptId &&
          typeof parsed.draftsByPromptId === 'object'
        ) {
          const savedDrafts = parsed.draftsByPromptId;
          setDraftsByPromptId((prev) =>
            Object.keys(prev).length > 0 ? prev : savedDrafts
          );
        }
        if (typeof parsed.part2NotepadNotes === 'string') {
          const savedNotes = parsed.part2NotepadNotes;
          setPart2NotepadNotes((prev) => (prev.trim().length > 0 ? prev : savedNotes));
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

  // Persist local draft & Part 2 scratchpad
  useEffect(() => {
    try {
      const hasAnyDraft =
        part2NotepadNotes.trim().length > 0 ||
        Object.values(draftsByPromptId).some(
          (entry) => entry.transcript.trim().length > 0
        );
      if (hasAnyDraft) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ draftsByPromptId, part2NotepadNotes })
        );
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [draftsByPromptId, part2NotepadNotes, storageKey]);

  // Shared Computer Lab privacy: stop audio, cancel mic, clear storage, reset state on sign-out
  useEffect(() => {
    return subscribeLabSignOut(() => {
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      setRecordingPromptId(null);
      setTranscribingPromptId(null);
      setRecordingElapsedSec(0);
      setMicBars(EMPTY_MIC_BARS);
      setMicError(null);
      setFailedRecordingsByPromptId({});
      setDraftsByPromptId({});
      setPart2NotepadNotes('');
      setEvaluation(null);
      setIsPrepRunning(false);
      setIsSpeakTimerRunning(false);
      setPrepSecondsLeft(mastery.cueCard?.prepSeconds ?? 60);
      setSpeakSecondsLeft(mastery.cueCard?.speakSeconds ?? 120);
      setShowSpokenModelIds({});
      setVivaMode('solo');
      setCoopRoomMode('same_pc');
      setSeatAExaminer('Examiner A');
      setSeatBCandidate('Candidate B');
      setPeerChecklistByPrompt({});
      setSocraticState(createInitialPart3ExaminerState());
      setSocraticMessages([
        {
          id: 'examiner-open',
          role: 'examiner',
          cue: '[Part 3 British Council Analytical Examiner]',
          text: socraticOpeningQuestion,
        },
      ]);
      setSocraticDraft('');
      setIsSocraticRecording(false);
      setIsSocraticTranscribing(false);
      setSocraticWrappedUp(false);
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    });
  }, [
    mastery.cueCard?.prepSeconds,
    mastery.cueCard?.speakSeconds,
    socraticOpeningQuestion,
    storageKey,
  ]);

  // Cleanup active recorder & TTS on unmount
  useEffect(() => {
    return () => {
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
    };
  }, []);

  // Recording elapsed seconds ticker
  useEffect(() => {
    if (!recordingPromptId) return;
    const timerId = window.setInterval(() => {
      setRecordingElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [recordingPromptId]);

  // Part 2 60s Prep Timer
  useEffect(() => {
    if (!isPrepRunning) return;
    const timerId = window.setInterval(() => {
      setPrepSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsPrepRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [isPrepRunning]);

  // Part 2 120s Long Turn Timer
  useEffect(() => {
    if (!isSpeakTimerRunning) return;
    const timerId = window.setInterval(() => {
      setSpeakSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsSpeakTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [isSpeakTimerRunning]);

  const structuredResponses: IeltsSpeakingPromptResponseInput[] = useMemo(
    () =>
      promptSlots.map((slot) => {
        const entry = draftsByPromptId[slot.promptId];
        return {
          promptId: slot.promptId,
          partLabel: slot.partLabel,
          promptText: slot.promptText,
          transcript: entry?.transcript ?? '',
          durationSec: entry?.durationSec ?? 0,
          inputMode: entry?.inputMode ?? 'typed_quiet_lab',
          phonationRatio: entry?.phonationRatio,
          longPauseCount: entry?.longPauseCount,
        };
      }),
    [draftsByPromptId, promptSlots]
  );

  const liveTelemetry = useMemo(
    () =>
      scanIeltsSpeakingSubmission({
        partFocus: mastery.partFocus,
        responses: structuredResponses,
      }),
    [mastery.partFocus, structuredResponses]
  );

  const visibleSlots = useMemo(() => {
    if (
      mastery.partFocus !== 'full_3_part_simulation' ||
      activePartFilter === 'all'
    ) {
      return promptSlots;
    }
    return promptSlots.filter((s) => s.partLabel === activePartFilter);
  }, [activePartFilter, mastery.partFocus, promptSlots]);

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const uploadRecordedPromptAudio = async (
    slot: SpeakingPromptSlot,
    recorded: RecordedAudioResult
  ) => {
    setMicError(null);
    setTranscribingPromptId(slot.promptId);

    const extension = recorded.mimeType.includes('mp4')
      ? 'm4a'
      : recorded.mimeType.includes('ogg')
        ? 'ogg'
        : 'webm';
    const file = new File([recorded.blob], `${slot.promptId}.${extension}`, {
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
      const response = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      let payload:
        | {
            error?: string;
            transcript?: string;
            verifiedDurationSec?: number;
          }
        | undefined;
      try {
        payload = (await response.json()) as typeof payload;
      } catch {
        payload = undefined;
      }

      if (!response.ok) {
        setFailedRecordingsByPromptId((prev) => ({
          ...prev,
          [slot.promptId]: recorded,
        }));
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload?.error,
          fallbackMessage:
            'Could not transcribe audio on school Wi-Fi — your recording is safe. Click Retry Upload or use Quiet-Lab Typed Mode.',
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

      const transcript = (payload?.transcript ?? '').trim();
      const verifiedDurationSec =
        typeof payload?.verifiedDurationSec === 'number'
          ? payload.verifiedDurationSec
          : 0;

      if (!transcript || verifiedDurationSec <= 0) {
        const emptyMsg =
          'No speech detected — check your microphone and speak clearly in English rather than remaining silent.';
        setMicError(emptyMsg);
        setDraftsByPromptId((prev) => {
          if (!prev[slot.promptId]) return prev;
          const next = { ...prev };
          delete next[slot.promptId];
          return next;
        });
        showToast(emptyMsg, 'warn');
        return;
      }

      setDraftsByPromptId((prev) => ({
        ...prev,
        [slot.promptId]: {
          transcript,
          durationSec: verifiedDurationSec,
          inputMode: 'voice',
          phonationRatio: recorded.vadTelemetry?.phonationRatio,
          longPauseCount: recorded.vadTelemetry?.longPauseCount,
        },
      }));
      showToast(
        `Voice response transcribed (${verifiedDurationSec}s verified).`,
        'success'
      );
    } catch (error) {
      setFailedRecordingsByPromptId((prev) => ({
        ...prev,
        [slot.promptId]: recorded,
      }));
      const friendly = isAbortTimeoutError(error)
        ? resolveNetworkCatchError(
            error,
            'School Wi-Fi dropped during upload — your recording is preserved. Click Retry Upload.'
          )
        : resolveNetworkCatchError(
            error,
            'School Wi-Fi dropped during upload — your recording is preserved. Click Retry Upload.'
          );
      setMicError(friendly);
      showToast(friendly, 'warn');
    } finally {
      window.clearTimeout(timeoutId);
      setTranscribingPromptId(null);
      setRecordingElapsedSec(0);
    }
  };

  const handleRetryUpload = async (slot: SpeakingPromptSlot) => {
    const savedRecording = failedRecordingsByPromptId[slot.promptId];
    if (!savedRecording) return;
    await uploadRecordedPromptAudio(slot, savedRecording);
  };

  const handleToggleRecording = async (slot: SpeakingPromptSlot) => {
    setMicError(null);

    if (recordingPromptId === slot.promptId) {
      const recorder = getRecorder();
      setRecordingPromptId(null);
      setMicBars(EMPTY_MIC_BARS);
      if (slot.partLabel === 'part2') {
        setIsSpeakTimerRunning(false);
      }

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
          setDraftsByPromptId((prev) => {
            if (!prev[slot.promptId]) return prev;
            const next = { ...prev };
            delete next[slot.promptId];
            return next;
          });
          showToast(silentMsg, 'warn');
          setRecordingElapsedSec(0);
          return;
        }

        await uploadRecordedPromptAudio(slot, recorded);
      } catch (error) {
        const friendly = mapAudioError(error);
        setMicError(friendly);
        showToast(friendly, 'warn');
        setRecordingElapsedSec(0);
      }
      return;
    }

    // Cancel any other active recording before starting a new one
    if (recordingPromptId !== null) {
      getRecorder().cancel();
      setRecordingPromptId(null);
    }

    stopSpeechPlayback();
    setRecordingElapsedSec(0);
    setMicBars(EMPTY_MIC_BARS);
    setFailedRecordingsByPromptId((prev) => {
      if (!prev[slot.promptId]) return prev;
      const next = { ...prev };
      delete next[slot.promptId];
      return next;
    });

    try {
      await getRecorder().start({
        onLevels: (frame) => {
          setMicBars(frame.bars);
        },
      });
      setRecordingPromptId(slot.promptId);
      if (slot.partLabel === 'part2') {
        setIsPrepRunning(false);
        setIsSpeakTimerRunning(true);
      }
    } catch (error) {
      const friendly = mapAudioError(error);
      setMicError(friendly);
      showToast(friendly, 'warn');
    }
  };

  const handleTypedChange = (promptId: string, nextText: string) => {
    setDraftsByPromptId((prev) => {
      const existing = prev[promptId];
      return {
        ...prev,
        [promptId]: {
          transcript: nextText,
          durationSec: existing?.inputMode === 'voice' ? existing.durationSec : 0,
          inputMode:
            existing?.inputMode === 'voice' ? 'voice' : 'typed_quiet_lab',
          phonationRatio:
            existing?.inputMode === 'voice' ? existing.phonationRatio : undefined,
          longPauseCount:
            existing?.inputMode === 'voice' ? existing.longPauseCount : undefined,
        },
      };
    });
  };

  const handleResetSocraticSession = () => {
    stopSpeechPlayback();
    setSocraticState(createInitialPart3ExaminerState());
    setSocraticMessages([
      {
        id: 'examiner-open',
        role: 'examiner',
        cue: '[Part 3 British Council Analytical Examiner]',
        text: socraticOpeningQuestion,
      },
    ]);
    setSocraticDraft('');
    setSocraticWrappedUp(false);
  };

  const handleToggleSocraticVoice = async () => {
    if (isSocraticTranscribing || isSocraticBusy) return;
    if (isSocraticRecording) {
      setIsSocraticRecording(false);
      setIsSocraticTranscribing(true);
      try {
        const recorded = await getRecorder().stop();
        const formData = new FormData();
        formData.append('audio', recorded.blob, 'part3-turn.webm');
        formData.append('durationSec', String(recorded.durationSec));
        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_UPLOAD_TIMEOUT_MS
        );
        const res = await fetch('/api/speaking/transcribe', {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        }).finally(() => window.clearTimeout(timeoutId));
        let payload: { transcript?: string; error?: string } | undefined;
        try {
          payload = (await res.json()) as { transcript?: string; error?: string };
        } catch {
          payload = undefined;
        }
        if (!res.ok) {
          const resolved = resolveApiClientError({
            status: res.status,
            retryAfterHeader: res.headers.get('Retry-After'),
            payloadError: payload?.error,
            fallbackMessage: 'Could not transcribe your Part 3 response.',
          });
          showToast(resolved.message, 'warn');
          return;
        }
        if (payload?.transcript?.trim()) {
          setSocraticDraft((prev) =>
            prev.trim()
              ? `${prev.trim()} ${payload.transcript!.trim()}`
              : payload.transcript!.trim()
          );
        }
      } catch (err) {
        showToast(
          isAbortTimeoutError(err)
            ? 'Transcription timed out — please retry or type in Quiet-Lab mode.'
            : resolveNetworkCatchError(err, 'Microphone transcription failed.'),
          'warn'
        );
      } finally {
        setIsSocraticTranscribing(false);
      }
      return;
    }

    stopSpeechPlayback();
    try {
      await getRecorder().start();
      setIsSocraticRecording(true);
    } catch (err) {
      showToast(mapAudioError(err), 'warn');
    }
  };

  const handleSendSocraticTurn = async () => {
    const clean = socraticDraft.trim();
    if (!clean || isSocraticBusy || socraticWrappedUp) return;

    setIsSocraticBusy(true);
    try {
      const historyPayload = socraticMessages.slice(-8).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const res = await fetch('/api/ielts/examiner-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          topicLabel: socraticOpeningQuestion.slice(0, 180),
          candidateTranscript: clean,
          currentState: socraticState,
          conversationHistory: historyPayload,
        }),
      });
      let rawPayload:
        | {
            error?: string;
            state?: IeltsPart3ExaminerState;
            delta?: IeltsPart3ExaminerTurnDelta;
            followUp?: IeltsPart3ExaminerFollowUp;
          }
        | undefined;
      try {
        rawPayload = (await res.json()) as typeof rawPayload;
      } catch {
        rawPayload = undefined;
      }
      if (!res.ok || !rawPayload?.state || !rawPayload?.delta || !rawPayload?.followUp) {
        const resolved = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError: rawPayload?.error,
          fallbackMessage: 'Could not reach the Part 3 Socratic Examiner.',
        });
        showToast(resolved.message, 'warn');
        return;
      }
      const data = {
        state: rawPayload.state,
        delta: rawPayload.delta,
        followUp: rawPayload.followUp,
      };

      const alerts: string[] = [];
      if (data.delta.personalAnecdoteDrift) {
        alerts.push(
          'Personal anecdote drift detected — lift to societal/policy level'
        );
      }
      if (data.delta.cannedIdiomsFlagged.length > 0) {
        alerts.push(
          `Memorized phrase flagged: ${data.delta.cannedIdiomsFlagged.join(', ')}`
        );
      }
      if (data.delta.oneSidedAbsoluteFlagged) {
        alerts.push('Unhedged absolute flagged — weigh a trade-off or counter-view');
      }

      setSocraticState(data.state);
      setSocraticMessages((prev) => [
        ...prev,
        {
          id: `cand-${Date.now()}`,
          role: 'candidate',
          text: clean,
          alerts,
          unlockedMoves: data.delta.newlyUnlockedMoves,
        },
        {
          id: `exam-${Date.now() + 1}`,
          role: 'examiner',
          cue: data.followUp.examinerCue,
          text: data.followUp.examinerReply,
        },
      ]);
      setSocraticDraft('');
      setSocraticWrappedUp(data.followUp.shouldWrapUp);
      speakEnglishText(data.followUp.examinerReply, 0.95, 'diana');
    } catch (err) {
      showToast(
        resolveNetworkCatchError(
          err,
          'Could not reach the Part 3 Socratic Examiner.'
        ),
        'warn'
      );
    } finally {
      setIsSocraticBusy(false);
    }
  };

  const handleSubmitForExaminer = () => {
    if (recordingPromptId !== null) {
      showToast(
        'Stop your active microphone recording first before submitting to the Examiner.',
        'warn'
      );
      return;
    }

    if (liveTelemetry.answeredPromptCount === 0) {
      showToast(
        'Record or type at least one spoken response before submitting for Examiner grading.',
        'warn'
      );
      return;
    }

    startEvaluating(async () => {
      const res = await submitIeltsSpeakingMasteryAction({
        lessonId,
        responses: structuredResponses,
        part2NotepadNotes,
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not grade your IELTS Speaking session.',
          'warn'
        );
        return;
      }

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
          ? `Speaking Examiner Score: Band ${res.evaluation.overallBand.toFixed(1)} — Stage 4 Passed!`
          : `Graded at Band ${res.evaluation.overallBand.toFixed(1)} — Answer every question with full 3-sentence expansion to pass.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  };

  const handleResetSession = () => {
    stopSpeechPlayback();
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    setRecordingPromptId(null);
    setTranscribingPromptId(null);
    setRecordingElapsedSec(0);
    setMicBars(EMPTY_MIC_BARS);
    setMicError(null);
    setDraftsByPromptId({});
    setPart2NotepadNotes('');
    setEvaluation(null);
    setIsPrepRunning(false);
    setIsSpeakTimerRunning(false);
    setPrepSecondsLeft(mastery.cueCard?.prepSeconds ?? 60);
    setSpeakSecondsLeft(mastery.cueCard?.speakSeconds ?? 120);
    setPeerChecklistByPrompt({});
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const canRevealModels = evaluation !== null || isStageCompleted;
  const needsRepairBridges =
    evaluation !== null &&
    (!evaluation.passed ||
      evaluation.criteria.FC.band < 6.5 ||
      evaluation.criteria.LR.band < 6.5 ||
      evaluation.criteria.GRA.band < 6.5 ||
      evaluation.criteria.P.band < 6.5);

  const criterionCards = evaluation
    ? ([
        {
          code: 'FC',
          label: 'Fluency & Coherence',
          band: evaluation.criteria.FC.band,
          note: evaluation.criteria.FC.note,
        },
        {
          code: 'LR',
          label: 'Lexical Resource',
          band: evaluation.criteria.LR.band,
          note: evaluation.criteria.LR.note,
        },
        {
          code: 'GRA',
          label: 'Grammatical Range & Accuracy',
          band: evaluation.criteria.GRA.band,
          note: evaluation.criteria.GRA.note,
        },
        {
          code: 'P',
          label: 'Pronunciation',
          band: evaluation.criteria.P.band,
          note: evaluation.criteria.P.note,
        },
      ] as const)
    : [];

  return (
    <div className="ielts-speaking-studio">
      {/* Live Fluency & Anti-Memorization Telemetry HUD */}
      <div className="ielts-speaking-hud">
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
                  ? 'Hide Urdu Speaking Rubric Strategy'
                  : 'Urdu Speaking Rubric Strategy'}
              </span>
            </button>
            {showUrduStrategy ? (
              <UrduGloss
                text="اسپیکنگ حکمتِ عملی: رٹے ہوئے جوابات سے بچیں۔ Part 1 میں مختصر جواب کے ساتھ ایک واضح وجہ یا مثال جوڑیں، Part 2 میں پورے دو منٹ مسلسل بولیں، اور Part 3 میں تجزیاتی موازنہ پیش کریں۔"
              />
            ) : null}
          </div>
        ) : null}

        <div className="ielts-speaking-hud-top">
          <div className="ielts-speaking-hud-title-group">
            <span className="badge badge-emerald">
              {formatPartFocusTitle(mastery.partFocus)}
            </span>
            <span className="badge badge-gold mono">
              {liveTelemetry.answeredPromptCount} / {liveTelemetry.promptCount}{' '}
              Questions Answered
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div
              className="segmented"
              role="group"
              aria-label="Select IELTS Speaking practice mode"
              data-tour="ielts-viva-mode-switch"
            >
              <button
                type="button"
                className={`segmented-btn ${vivaMode === 'solo' ? 'active' : ''}`}
                aria-pressed={vivaMode === 'solo'}
                onClick={() => setVivaMode('solo')}
              >
                1-on-1 Solo Viva
              </button>
              <button
                type="button"
                className={`segmented-btn ${vivaMode === 'socratic_part3' ? 'active' : ''}`}
                aria-pressed={vivaMode === 'socratic_part3'}
                onClick={() => setVivaMode('socratic_part3')}
              >
                <MessageSquare size={13} aria-hidden="true" />
                <span>Live Part-3 Socratic Examiner</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${vivaMode === 'coop' ? 'active' : ''}`}
                aria-pressed={vivaMode === 'coop'}
                onClick={() => setVivaMode('coop')}
              >
                <Users size={13} aria-hidden="true" />
                <span>2-Up Classmate Viva Co-Op</span>
              </button>
            </div>

            {mastery.partFocus === 'full_3_part_simulation' ? (
              <div
                className="segmented"
                role="group"
                aria-label="Filter speaking exam part"
              >
                {(
                  [
                    ['all', 'All Parts'],
                    ['part1', 'Part 1'],
                    ['part2', 'Part 2'],
                    ['part3', 'Part 3'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`segmented-btn ${activePartFilter === key ? 'active' : ''}`}
                    aria-pressed={activePartFilter === key}
                    onClick={() => setActivePartFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* 2-Up School-Lab Live IELTS Viva Co-Op Desk Bar (Same-PC + 2-Laptop Networked) */}
        {vivaMode === 'coop' ? (
          <div className="ielts-coop-desk-wrap">
            <div className="ielts-coop-mode-row">
              <div
                className="segmented"
                role="group"
                aria-label="Choose Classmate Co-Op Setup"
              >
                <button
                  type="button"
                  className={`segmented-btn ${coopRoomMode === 'same_pc' ? 'active' : ''}`}
                  aria-pressed={coopRoomMode === 'same_pc'}
                  onClick={() => setCoopRoomMode('same_pc')}
                >
                  Same-PC Pass Headset
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${coopRoomMode === 'two_laptop' ? 'active' : ''}`}
                  aria-pressed={coopRoomMode === 'two_laptop'}
                  onClick={() => setCoopRoomMode('two_laptop')}
                >
                  2-Laptop Live Pair Code
                </button>
              </div>
            </div>

            {coopRoomMode === 'two_laptop' ? (
              <NetworkedCoopRoomBar
                topicId={`ielts-${lessonId}`}
                topicTitle={formatPartFocusTitle(mastery.partFocus)}
                taskCue={
                  promptSlots[0]?.promptText ??
                  'Conduct a timed IELTS Speaking interview and exchange live examiner follow-up probes.'
                }
                hostRoleLabel="Examiner (Seat A)"
                partnerRoleLabel="Candidate (Seat B)"
                draftTurnTranscript={
                  draftsByPromptId[promptSlots[0]?.promptId ?? '']?.transcript
                }
              />
            ) : (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(13, 105, 48, 0.25)',
                  background: 'rgba(13, 105, 48, 0.06)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span className="badge badge-emerald">
                    <Users size={13} aria-hidden="true" />
                    <span>Shared-PC Viva Desk</span>
                  </span>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    <span>Examiner (Seat A):</span>
                    <input
                      type="text"
                      value={seatAExaminer}
                      onChange={(e) => setSeatAExaminer(e.target.value)}
                      aria-label="Examiner Seat A name"
                      maxLength={24}
                      style={{
                        width: '120px',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        border: '1px solid rgba(15, 36, 25, 0.2)',
                        background: '#FFFFFF',
                        fontSize: '0.82rem',
                      }}
                    />
                  </label>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    <span>Candidate (Seat B):</span>
                    <input
                      type="text"
                      value={seatBCandidate}
                      onChange={(e) => setSeatBCandidate(e.target.value)}
                      aria-label="Candidate Seat B name"
                      maxLength={24}
                      style={{
                        width: '120px',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        border: '1px solid rgba(15, 36, 25, 0.2)',
                        background: '#FFFFFF',
                        fontSize: '0.82rem',
                      }}
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const nextExaminer = seatBCandidate.trim() || 'Examiner A';
                    const nextCandidate = seatAExaminer.trim() || 'Candidate B';
                    setSeatAExaminer(nextExaminer);
                    setSeatBCandidate(nextCandidate);
                    showToast(
                      `Roles swapped: ${nextExaminer} is now Examiner (Seat A) and ${nextCandidate} is Candidate (Seat B).`,
                      'success'
                    );
                  }}
                >
                  <ArrowLeftRight size={13} aria-hidden="true" />
                  <span>Swap Examiner &amp; Candidate Roles</span>
                </button>
              </div>
            )}
          </div>
        ) : null}

        {/* Wave DEPTH-5: Live Adaptive Part-3 Socratic Examiner Mode */}
        {vivaMode === 'socratic_part3' ? (
          <section
            className="ielts-socratic-panel"
            aria-label="Live Adaptive Speaking Part-3 Socratic Examiner"
          >
            <div className="ielts-socratic-head">
              <div>
                <span className="badge badge-gold">
                  Live Adaptive British Council Part-3 Prober
                </span>
                <h2 className="ielts-v2-lab-title">
                  Part-3 Socratic Analytical Examiner
                </h2>
                <p className="ielts-v2-lab-subtitle">
                  Deliver 3–4 analytical turns to unlock all 3 Band 8.0
                  discourse moves while avoiding personal-anecdote drift and
                  memorized idioms.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetSocraticSession}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Restart Discussion</span>
              </button>
            </div>

            <div
              className="ielts-socratic-moves-strip"
              role="status"
              aria-label="Band 8.0 Part 3 discourse moves tracker"
            >
              {PART3_DISCOURSE_MOVE_META.map((move) => {
                const unlocked = socraticState.unlockedMoves.includes(move.id);
                return (
                  <span
                    key={move.id}
                    className={`badge ${unlocked ? 'badge-emerald' : 'badge-neutral'}`}
                  >
                    {unlocked ? '✓ ' : '○ '}
                    {move.label}
                  </span>
                );
              })}
              <span className="badge badge-teal mono">
                Turns: {socraticState.turnCount}/4
              </span>
            </div>

            <div className="ielts-socratic-stream">
              {socraticMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`ielts-socratic-bubble ${msg.role === 'examiner' ? 'is-examiner' : 'is-candidate'}`}
                >
                  <div className="ielts-socratic-bubble-head">
                    <strong>
                      {msg.role === 'examiner' ? 'Examiner' : 'Your Turn'}
                    </strong>
                    {msg.cue ? (
                      <span className="ielts-socratic-cue">{msg.cue}</span>
                    ) : null}
                    {msg.role === 'examiner' ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => speakEnglishText(msg.text, 0.95, 'diana')}
                      >
                        <Volume2 size={13} aria-hidden="true" />
                        <span>Hear</span>
                      </button>
                    ) : null}
                  </div>
                  <p className="ielts-socratic-bubble-text">{msg.text}</p>
                  {msg.unlockedMoves && msg.unlockedMoves.length > 0 ? (
                    <div className="ielts-criteria-row">
                      {msg.unlockedMoves.map((m) => (
                        <span key={m} className="badge badge-emerald">
                          Unlocked: {m.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {msg.alerts && msg.alerts.length > 0 ? (
                    <div className="ielts-socratic-alerts">
                      {msg.alerts.map((alert, aIdx) => (
                        <span key={aIdx} className="badge badge-amber">
                          {alert}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            {!socraticWrappedUp ? (
              <div className="ielts-socratic-composer">
                <textarea
                  rows={3}
                  className="ielts-speaking-textarea"
                  aria-label="Your Part 3 Socratic discussion response"
                  placeholder="Speak or type an analytical societal response — compare groups, explain causal mechanisms, and concede counter-arguments…"
                  value={socraticDraft}
                  onChange={(e) => setSocraticDraft(e.target.value)}
                />
                <div className="ielts-socratic-composer-actions">
                  <button
                    type="button"
                    className={`ielts-speaking-mic-btn ${isSocraticRecording ? 'is-recording' : ''}`}
                    disabled={isSocraticTranscribing || isSocraticBusy}
                    onClick={() => void handleToggleSocraticVoice()}
                  >
                    {isSocraticTranscribing ? (
                      <>
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        <span>Transcribing…</span>
                      </>
                    ) : isSocraticRecording ? (
                      <>
                        <Square size={14} aria-hidden="true" />
                        <span>Stop &amp; Transcribe Turn</span>
                      </>
                    ) : (
                      <>
                        <Mic size={15} aria-hidden="true" />
                        <span>Speak Turn</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isSocraticBusy || socraticDraft.trim().length < 8}
                    onClick={() => void handleSendSocraticTurn()}
                  >
                    <MessageSquare size={15} aria-hidden="true" />
                    <span>
                      {isSocraticBusy
                        ? 'Examiner Responding…'
                        : 'Send Turn to Examiner'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="ielts-feedback-banner is-success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  Part-3 Socratic Discussion Complete —{' '}
                  {socraticState.unlockedMoves.length}/3 Band 8.0 discourse
                  moves demonstrated.
                </span>
              </div>
            )}
          </section>
        ) : null}

        {/* Live Telemetry Bar */}
        <div className="ielts-speaking-telemetry-strip" role="status">
          <span className="ielts-speaking-telemetry-pill mono">
            Total Words: {liveTelemetry.totalWords}
          </span>

          {liveTelemetry.estimatedWpm !== null ? (
            <span className="ielts-speaking-telemetry-pill mono is-good">
              Pace: ~{liveTelemetry.estimatedWpm} WPM
            </span>
          ) : null}

          {liveTelemetry.meanPhonationRatio !== null ? (
            <span
              className={`ielts-speaking-telemetry-pill mono ${
                liveTelemetry.meanPhonationRatio >= 0.64 &&
                liveTelemetry.totalLongPauses <= 2
                  ? 'is-good'
                  : liveTelemetry.meanPhonationRatio < 0.46 ||
                      liveTelemetry.totalLongPauses >= 5
                    ? 'is-alert'
                    : ''
              }`}
            >
              Speech Continuity:{' '}
              {Math.round(liveTelemetry.meanPhonationRatio * 100)}%
              {liveTelemetry.totalLongPauses > 0
                ? ` · ${liveTelemetry.totalLongPauses} Long Pause(s)`
                : ''}
            </span>
          ) : null}

          <span
            className={`ielts-speaking-telemetry-pill ${
              liveTelemetry.answeredPromptCount > 0 &&
              liveTelemetry.shortClippedAnswerCount === 0
                ? 'is-good'
                : liveTelemetry.shortClippedAnswerCount > 0
                  ? 'is-warn'
                  : ''
            }`}
          >
            3-Sentence Target:{' '}
            {liveTelemetry.answeredPromptCount === 0
              ? 'Aim for 25–45 words/question'
              : liveTelemetry.shortClippedAnswerCount === 0
                ? 'Well-Expanded ✓'
                : `${liveTelemetry.shortClippedAnswerCount} Short / Clipped Answer(s)`}
          </span>

          <span
            className={`ielts-speaking-telemetry-pill ${
              liveTelemetry.voiceRecordedCount > 0 ? 'is-good' : ''
            }`}
          >
            Voice Clips: {liveTelemetry.voiceRecordedCount} /{' '}
            {liveTelemetry.promptCount}
          </span>

          {liveTelemetry.memorizedClichesFound.length > 0 ? (
            <span className="ielts-speaking-telemetry-pill is-alert">
              Memorized Cliché Alert:{' '}
              {liveTelemetry.memorizedClichesFound.join(', ')}
            </span>
          ) : null}
        </div>

        {micError ? (
          <div className="ielts-feedback-banner is-warning" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{micError}</span>
          </div>
        ) : null}
      </div>

      {/* Prompt Cards Stack */}
      <div className="ielts-speaking-prompts-stack">
        {visibleSlots.map((slot) => {
          const entry = draftsByPromptId[slot.promptId];
          const transcript = entry?.transcript ?? '';
          const wordCount = countWords(transcript);
          const isThisRecording = recordingPromptId === slot.promptId;
          const isThisTranscribing = transcribingPromptId === slot.promptId;
          const isTypedOpen =
            Boolean(typedModeOpenIds[slot.promptId]) ||
            (transcript.length > 0 && entry?.inputMode === 'typed_quiet_lab');
          const isProbeOpen = Boolean(revealedProbeIds[slot.promptId]);
          const isModelOpen = Boolean(showPart3ModelIds[slot.promptId]);
          const isSpokenModelOpen = Boolean(showSpokenModelIds[slot.promptId]);
          const peerChecks = peerChecklistByPrompt[slot.promptId] ?? {};

          return (
            <article
              key={slot.promptId}
              className={`ielts-speaking-prompt-card ${
                isThisRecording ? 'is-recording-card' : ''
              } ${wordCount > 0 ? 'is-answered' : ''}`}
            >
              <div className="ielts-speaking-card-head">
                <div className="ielts-speaking-card-badges">
                  <span className="badge badge-teal mono">
                    {slot.badgeLabel}
                  </span>
                  {entry?.inputMode === 'voice' && wordCount > 0 ? (
                    <span className="badge badge-emerald mono">
                      Voice Captured · {entry.durationSec}s
                    </span>
                  ) : wordCount > 0 ? (
                    <span className="badge badge-gold">
                      Quiet-Lab Typed ({wordCount} words)
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => speakEnglishText(slot.promptText, 0.95, 'diana')}
                >
                  <Volume2 size={14} aria-hidden="true" />
                  <span>Hear Examiner Ask</span>
                </button>
              </div>

              <p className="ielts-speaking-prompt-text">{slot.promptText}</p>

              {/* Part 2 Cue Card Bullets, 60s Prep Notepad & 120s Speak Timer */}
              {slot.partLabel === 'part2' && slot.bulletPrompts ? (
                <div className="ielts-speaking-cuecard-box">
                  <div className="ielts-speaking-cuecard-bullets">
                    <span className="ielts-kpi-label">You should say:</span>
                    <ul>
                      {slot.bulletPrompts.map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="ielts-speaking-timers-row">
                    <div className="ielts-speaking-timer-group">
                      <span
                        className={`ielts-countdown-pill mono ${prepSecondsLeft <= 10 && isPrepRunning ? 'is-urgent' : ''}`}
                      >
                        <Clock size={14} aria-hidden="true" />
                        <span>60s Prep: {formatClock(prepSecondsLeft)}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setIsPrepRunning((prev) => !prev)}
                      >
                        {isPrepRunning ? (
                          <Pause size={13} aria-hidden="true" />
                        ) : (
                          <Play size={13} aria-hidden="true" />
                        )}
                        <span>{isPrepRunning ? 'Pause' : 'Start Prep'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setIsPrepRunning(false);
                          setPrepSecondsLeft(mastery.cueCard?.prepSeconds ?? 60);
                        }}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="ielts-speaking-timer-group">
                      <span
                        className={`ielts-countdown-pill mono ${speakSecondsLeft <= 20 && isSpeakTimerRunning ? 'is-urgent' : ''}`}
                      >
                        <Clock size={14} aria-hidden="true" />
                        <span>
                          120s Long Turn: {formatClock(speakSecondsLeft)}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setIsSpeakTimerRunning((prev) => !prev)}
                      >
                        {isSpeakTimerRunning ? (
                          <Pause size={13} aria-hidden="true" />
                        ) : (
                          <Play size={13} aria-hidden="true" />
                        )}
                        <span>
                          {isSpeakTimerRunning ? 'Pause' : 'Start 2m Clock'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setIsSpeakTimerRunning(false);
                          setSpeakSecondsLeft(
                            mastery.cueCard?.speakSeconds ?? 120
                          );
                        }}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <label className="ielts-speaking-notepad-wrap">
                    <span className="ielts-kpi-label">
                      60-Second Prep Scratchpad Notepad (Keywords Only)
                    </span>
                    <textarea
                      value={part2NotepadNotes}
                      onChange={(e) => setPart2NotepadNotes(e.target.value)}
                      rows={3}
                      placeholder="Jot 4 temporal spine beats: Setting -> Key Moment -> Turning Point -> Reflection…"
                      className="ielts-speaking-notepad"
                    />
                  </label>

                  {canRevealModels && slot.modelTemporalSpineNotes ? (
                    <div className="ielts-speaking-model-reveal">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowPart2SpineNotes((prev) => !prev)}
                      >
                        {showPart2SpineNotes ? (
                          <EyeOff size={14} aria-hidden="true" />
                        ) : (
                          <Eye size={14} aria-hidden="true" />
                        )}
                        <span>
                          {showPart2SpineNotes
                            ? 'Hide Band 8.0 Temporal Spine Notes'
                            : 'Reveal Band 8.0 Temporal Spine Notes'}
                        </span>
                      </button>

                      {showPart2SpineNotes ? (
                        <ul className="ielts-speaking-spine-list">
                          {slot.modelTemporalSpineNotes.map((note, nIdx) => (
                            <li key={nIdx}>{note}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Live Voice Recorder Bar & Quiet-Lab Typed Fallback Toggle */}
              <div className="ielts-speaking-capture-row">
                <button
                  type="button"
                  disabled={
                    isThisTranscribing ||
                    (recordingPromptId !== null && !isThisRecording)
                  }
                  onClick={() => void handleToggleRecording(slot)}
                  className={`ielts-speaking-mic-btn ${isThisRecording ? 'is-recording' : ''}`}
                >
                  {isThisTranscribing ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Transcribing Speech…</span>
                    </>
                  ) : isThisRecording ? (
                    <>
                      <Square size={15} aria-hidden="true" />
                      <span>
                        Stop &amp; Transcribe ({formatClock(recordingElapsedSec)}
                        )
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic size={16} aria-hidden="true" />
                      <span>
                        {entry?.inputMode === 'voice' && wordCount > 0
                          ? 'Re-Record Voice Answer'
                          : 'Record Voice Answer'}
                      </span>
                    </>
                  )}
                </button>

                {failedRecordingsByPromptId[slot.promptId] &&
                !isThisRecording ? (
                  <button
                    type="button"
                    disabled={isThisTranscribing}
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleRetryUpload(slot)}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>
                      {isThisTranscribing ? 'Retrying…' : 'Retry Upload'}
                    </span>
                  </button>
                ) : null}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={isTypedOpen}
                  onClick={() =>
                    setTypedModeOpenIds((prev) => ({
                      ...prev,
                      [slot.promptId]: !isTypedOpen,
                    }))
                  }
                >
                  <Keyboard size={14} aria-hidden="true" />
                  <span>
                    {isTypedOpen
                      ? 'Hide Quiet-Lab Typed Input'
                      : 'Quiet-Lab Typed Response Mode'}
                  </span>
                </button>
              </div>

              {/* 16-Bar Live Microphone Level Equalizer */}
              {isThisRecording ? (
                <div
                  className="ielts-speaking-eq-wrap"
                  role="status"
                  aria-label="Live microphone audio level meter"
                >
                  <div className="ielts-speaking-eq-bars" aria-hidden="true">
                    {micBars.map((level, barIdx) => (
                      <span
                        key={barIdx}
                        className="ielts-speaking-eq-bar"
                        style={{
                          height: `${Math.max(14, Math.round(level * 100))}%`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="ielts-speaking-eq-label mono">
                    Recording Live · {formatClock(recordingElapsedSec)}
                  </span>
                </div>
              ) : null}

              {/* Voice Transcript Display OR Quiet-Lab Typed Editor */}
              {isTypedOpen ? (
                <div className="ielts-speaking-typed-box">
                  <textarea
                    value={transcript}
                    onChange={(e) =>
                      handleTypedChange(slot.promptId, e.target.value)
                    }
                    rows={3}
                    placeholder="Deliver a natural 3-sentence response: Direct Answer -> Specific Reason -> Concrete Personal Example…"
                    aria-label={`Spoken response text for ${slot.badgeLabel}`}
                    className="ielts-speaking-textarea"
                  />
                  <div className="ielts-speaking-typed-meta">
                    <span className="mono">{wordCount} words</span>
                    {entry?.inputMode !== 'voice' ? (
                      <span className="ielts-speaking-quiet-note">
                        Quiet-Lab typed mode: live Pronunciation (P) stays
                        provisionally capped at Band 6.0 until you submit a
                        voice recording.
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : wordCount > 0 ? (
                <div className="ielts-speaking-transcript-preview">
                  <span className="ielts-kpi-label">
                    Verified Voice Transcript ({wordCount} words):
                  </span>
                  <p>{transcript}</p>
                </div>
              ) : null}

              {/* Part 3 Examiner Pushback Probe & Post-Attempt Band 8 Angle */}
              {slot.partLabel === 'part3' && slot.examinerPushbackProbe ? (
                <div className="ielts-speaking-part3-extras">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setRevealedProbeIds((prev) => ({
                        ...prev,
                        [slot.promptId]: !isProbeOpen,
                      }))
                    }
                  >
                    <MessageSquare size={14} aria-hidden="true" />
                    <span>
                      {isProbeOpen
                        ? 'Hide Examiner Pushback Probe'
                        : 'Reveal Examiner Pushback Probe'}
                    </span>
                  </button>

                  {isProbeOpen ? (
                    <div className="ielts-speaking-probe-card">
                      <div className="ielts-speaking-probe-head">
                        <strong>Examiner Follow-Up Pushback Probe:</strong>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            speakEnglishText(
                              slot.examinerPushbackProbe!,
                              0.95,
                              'diana'
                            )
                          }
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>Hear Probe</span>
                        </button>
                      </div>
                      <p>{slot.examinerPushbackProbe}</p>
                    </div>
                  ) : null}

                  {canRevealModels && slot.band8SampleAngle ? (
                    <div className="ielts-speaking-model-reveal">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setShowPart3ModelIds((prev) => ({
                            ...prev,
                            [slot.promptId]: !isModelOpen,
                          }))
                        }
                      >
                        {isModelOpen ? (
                          <EyeOff size={14} aria-hidden="true" />
                        ) : (
                          <Eye size={14} aria-hidden="true" />
                        )}
                        <span>
                          {isModelOpen
                            ? 'Hide Band 8.0 Analytical Angle'
                            : 'Reveal Band 8.0 Analytical Angle'}
                        </span>
                      </button>
                      {isModelOpen ? (
                        <p className="ielts-speaking-sample-angle">
                          {slot.band8SampleAngle}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Playable 1.0x / 0.85x Band 8.0 Spoken Shadowing Exemplar */}
              {slot.band8SpokenModel ? (
                <div
                  className="ielts-speaking-model-reveal"
                  style={{ marginTop: '10px' }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-expanded={isSpokenModelOpen}
                    onClick={() =>
                      setShowSpokenModelIds((prev) => ({
                        ...prev,
                        [slot.promptId]: !isSpokenModelOpen,
                      }))
                    }
                  >
                    {isSpokenModelOpen ? (
                      <EyeOff size={14} aria-hidden="true" />
                    ) : (
                      <Volume2 size={14} aria-hidden="true" />
                    )}
                    <span>
                      {isSpokenModelOpen
                        ? 'Hide Band 8.0 Spoken Exemplar'
                        : 'Show Band 8.0 Spoken Exemplar'}
                    </span>
                  </button>

                  {isSpokenModelOpen ? (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: '1px solid rgba(13, 105, 48, 0.25)',
                        background: 'rgba(13, 105, 48, 0.05)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginBottom: '8px',
                        }}
                      >
                        <span className="ielts-kpi-label">
                          Band 8.0 Stress-Timed Exemplar (| = chunk pause · CAPS
                          = tonic stress)
                        </span>
                        <div
                          style={{
                            display: 'inline-flex',
                            flexWrap: 'wrap',
                            gap: '6px',
                          }}
                        >
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                slot.band8SpokenModel!.cleanSpokenText,
                                1.0,
                                'daniel'
                              )
                            }
                          >
                            <Volume2 size={13} aria-hidden="true" />
                            <span>Listen 1.0x Natural</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                slot.band8SpokenModel!.cleanSpokenText,
                                0.85,
                                'daniel'
                              )
                            }
                          >
                            <Volume2 size={13} aria-hidden="true" />
                            <span>Shadow 0.85x Calm</span>
                          </button>
                        </div>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.92rem',
                          lineHeight: 1.65,
                        }}
                      >
                        {slot.band8SpokenModel.stressMarkedTranscript}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* 2-Up Co-Op Assistant Examiner Peer Rubric Checklist */}
              {vivaMode === 'coop' ? (
                <div
                  style={{
                    marginTop: '12px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: '1px dashed rgba(180, 83, 9, 0.35)',
                    background: '#FFFBEB',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <span
                      className="ielts-kpi-label"
                      style={{ color: '#92400E' }}
                    >
                      Assistant Examiner ({seatAExaminer || 'Seat A'}) Checklist
                      for {seatBCandidate || 'Seat B'}
                    </span>
                    <div
                      style={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          speakEnglishText(slot.promptText, 0.95, 'diana')
                        }
                      >
                        <Volume2 size={12} aria-hidden="true" />
                        <span>Deliver Question Cue</span>
                      </button>
                      {slot.examinerPushbackProbe ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setRevealedProbeIds((prev) => ({
                              ...prev,
                              [slot.promptId]: true,
                            }));
                            speakEnglishText(
                              slot.examinerPushbackProbe!,
                              0.95,
                              'diana'
                            );
                          }}
                        >
                          <MessageSquare size={12} aria-hidden="true" />
                          <span>Fire Pushback Probe</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                    }}
                  >
                    {COOP_PEER_CHECKLIST_ITEMS.map((item) => {
                      const checked = Boolean(peerChecks[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={checked}
                          onClick={() =>
                            setPeerChecklistByPrompt((prev) => ({
                              ...prev,
                              [slot.promptId]: {
                                ...(prev[slot.promptId] ?? {}),
                                [item.id]: !checked,
                              },
                            }))
                          }
                          className={`badge ${checked ? 'badge-emerald' : 'badge-gold'}`}
                          style={{
                            cursor: 'pointer',
                            padding: '5px 10px',
                            border: checked
                              ? '1px solid #0D6930'
                              : '1px solid rgba(180, 83, 9, 0.35)',
                          }}
                        >
                          {checked ? '✓ ' : '○ '}
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Rubric Focus Notes Reference */}
      <div className="ielts-speaking-rubric-box">
        <span className="ielts-kpi-label">
          Official IELTS Speaking Examiner Focus Notes (Equal 25% Weight Each)
        </span>
        <div className="ielts-annotations-grid">
          {Object.entries(mastery.rubricFocusNotes).map(([code, note]) => (
            <div key={code} className="ielts-annotation-card">
              <span className="ielts-criterion-chip mono">{code}</span>
              <p>{note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Action Bar */}
      <div className="ielts-speaking-submit-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isEvaluating || recordingPromptId !== null}
          onClick={handleSubmitForExaminer}
        >
          <Award size={16} aria-hidden="true" />
          <span>
            {isEvaluating
              ? 'Evaluating 4-Criterion Speaking Rubric…'
              : 'Grade My Speaking (FC · LR · GRA · P)'}
          </span>
        </button>

        {evaluation || liveTelemetry.answeredPromptCount > 0 ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResetSession}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset &amp; Rehearse Again</span>
          </button>
        ) : null}
      </div>

      {/* 4-Criterion Official IELTS Speaking Scorecard */}
      {evaluation ? (
        <div className="ielts-speaking-scorecard" role="status">
          <div
            className={`ielts-feedback-banner ${evaluation.passed ? 'is-success' : 'is-warning'}`}
          >
            {evaluation.passed ? (
              <ShieldCheck size={20} aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} aria-hidden="true" />
            )}
            <div className="ielts-reading-summary-body">
              <strong>
                Estimated Speaking Band: Band{' '}
                {evaluation.overallBand.toFixed(1)} —{' '}
                {evaluation.passed
                  ? 'Stage 4 Speaking Mastery Passed!'
                  : 'Target: Band 6.0+ & All Questions Expanded'}
              </strong>
              <div className="ielts-reading-summary-metrics mono">
                <span>Words: {evaluation.telemetry.totalWords}</span>
                <span>
                  Voice Clips: {evaluation.telemetry.voiceRecordedCount}/
                  {evaluation.telemetry.promptCount}
                </span>
                <span>
                  Examiner:{' '}
                  {evaluation.graderMode === 'groq_rubric'
                    ? 'AI Speaking Examiner + Ceiling Engine'
                    : 'Deterministic Rubric Engine'}
                </span>
              </div>
            </div>
          </div>

          {evaluation.ceilingAppliedReasons.length > 0 ? (
            <div className="ielts-writing-ceilings-box" role="alert">
              <strong>Official IELTS Speaking Ceiling Rules Applied:</strong>
              <ul>
                {evaluation.ceilingAppliedReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="ielts-writing-criteria-grid">
            {criterionCards.map((c) => {
              const pct = Math.round((c.band / 9) * 100);
              const tone = getProgressTone(pct);
              return (
                <div key={c.code} className="ielts-writing-criterion-card">
                  <div className="ielts-writing-criterion-top">
                    <span className="ielts-writing-criterion-name">
                      <strong className="mono">{c.code}</strong> · {c.label}
                    </span>
                    <span
                      className="badge badge-teal mono"
                      style={{ fontWeight: 800 }}
                    >
                      Band {c.band.toFixed(1)}
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`${c.label} sub-band score`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                  >
                    <div
                      className={tone.fillClass}
                      style={{ width: tone.barWidthCss }}
                    />
                  </div>
                  <p className="ielts-writing-criterion-note">{c.note}</p>
                  {urduSupport && SPEAKING_CRITERION_URDU_TIPS[c.code] ? (
                    <UrduGloss text={SPEAKING_CRITERION_URDU_TIPS[c.code]!} />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="ielts-contrast-grid">
            <div className="ielts-contrast-card is-shift">
              <div className="ielts-contrast-head">
                <CheckCircle2 size={16} aria-hidden="true" />
                <h3>Speaking Strengths</h3>
              </div>
              <ul className="ielts-writing-feedback-list">
                {evaluation.strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="ielts-contrast-card is-trap">
              <div className="ielts-contrast-head">
                <Sparkles size={16} aria-hidden="true" />
                <h3>Band 7.5+ Upgrade Actions</h3>
              </div>
              <ul className="ielts-writing-feedback-list">
                {evaluation.upgradeActions.map((u, idx) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>
          </div>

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
