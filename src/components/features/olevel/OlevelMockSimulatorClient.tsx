'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { NetworkedCoopRoomBar } from '@/components/features/speaking/NetworkedCoopRoomBar';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  submitOlevelArenaMockAction,
  type SubmitOlevelArenaMockResult,
} from '@/lib/olevel/actions';
import {
  buildOlevelMockDraftKey,
  clearAllOlevelDraftSnapshots,
  loadOlevelDraftSnapshot,
  removeOlevelDraftSnapshot,
  saveOlevelDraftSnapshot,
} from '@/lib/olevel/draft-autosave';
import {
  advanceOlevelOralExaminerState,
  buildDeterministicOlevelOralFollowUp,
  createInitialOlevelOralState,
  detectUrduTranslationCalques,
} from '@/lib/olevel/board-oral-evaluator';
import { permuteOlevelMcqOptions } from '@/lib/olevel/recall-scheduler';
import {
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
} from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OlevelMockAttemptSummary,
  OlevelMockFormId,
  OlevelOralExaminerState,
  OlevelSimulationBundle,
} from '@/types/olevel';

interface OlevelMockSimulatorClientProps {
  studentFirstName: string;
  bundle: OlevelSimulationBundle;
  initialFormId: OlevelMockFormId;
}

interface OralMessage {
  id: string;
  role: 'examiner' | 'candidate';
  text: string;
  durationSec?: number;
}

interface OlevelMockDraftSnapshot {
  p1SubAnswers?: Record<string, string>;
  p1SelectedQuotes?: string[];
  p1OverviewText?: string;
  p1ZoomText?: string;
  p1SummaryText?: string;
  p2DirectedText?: string;
  p2SelectedTitleId?: string;
  p2CompositionText?: string;
  eslSummaryText?: string;
  eslEmailText?: string;
  eslListeningAnswers?: Record<string, string>;
  fbiseSloAnswers?: Record<string, string>;
  fbiseStanzaRefText?: string;
  fbiseStanzaParaText?: string;
  fbisePrecisTitle?: string;
  fbisePrecisText?: string;
  fbiseReportText?: string;
  fbiseTranslationText?: string;
  oralDraft?: string;
  peerChecklistIds?: string[];
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function formatExamClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OlevelMockSimulatorClient({
  studentFirstName,
  bundle,
  initialFormId,
}: OlevelMockSimulatorClientProps) {
  void studentFirstName;
  const { showToast } = useToast();
  const [isSubmitting, startSubmitTransition] = useTransition();

  const [formId, setFormId] = useState<OlevelMockFormId>(initialFormId);
  const pack = bundle.simulationForms?.[formId] ?? bundle.simulationForms?.form_a;
  const totalSec = (pack?.durationMin ?? bundle.slot.durationMin) * 60;

  // Countdown clock state
  const [secondsLeft, setSecondsLeft] = useState<number>(totalSec);
  const [clockRunning, setClockRunning] = useState<boolean>(true);
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0);

  // OB8-M2 Paper 1 state
  const [p1SubAnswers, setP1SubAnswers] = useState<Record<string, string>>({});
  const [p1SelectedQuotes, setP1SelectedQuotes] = useState<string[]>([]);
  const [p1OverviewText, setP1OverviewText] = useState('');
  const [p1ZoomText, setP1ZoomText] = useState('');
  const [p1SummaryText, setP1SummaryText] = useState('');

  // OB8-M3 Paper 2 state
  const [p2DirectedText, setP2DirectedText] = useState('');
  const [p2SelectedTitleId, setP2SelectedTitleId] = useState('');
  const [p2CompositionText, setP2CompositionText] = useState('');

  // OB8-M4 IGCSE 0510 state
  const [eslSummaryText, setEslSummaryText] = useState('');
  const [eslEmailText, setEslEmailText] = useState('');
  const [eslListeningAnswers, setEslListeningAnswers] = useState<
    Record<string, string>
  >({});
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [activeTurnIdx, setActiveTurnIdx] = useState<number | null>(null);
  const [showMaskedTranscript, setShowMaskedTranscript] = useState(false);
  const dialogueCtrlRef = useRef<{ stop: () => void } | null>(null);

  // OB8-M5 FBISE 100-mark state
  const [fbiseSloAnswers, setFbiseSloAnswers] = useState<
    Record<string, string>
  >({});
  const [fbiseStanzaRefText, setFbiseStanzaRefText] = useState('');
  const [fbiseStanzaParaText, setFbiseStanzaParaText] = useState('');
  const [fbisePrecisTitle, setFbisePrecisTitle] = useState('');
  const [fbisePrecisText, setFbisePrecisText] = useState('');
  const [fbiseReportText, setFbiseReportText] = useState('');
  const [fbiseTranslationText, setFbiseTranslationText] = useState('');

  // OB8-M6 Oral Viva state
  const [showCoopBar, setShowCoopBar] = useState(false);
  const [oralState, setOralState] = useState<OlevelOralExaminerState>(() =>
    createInitialOlevelOralState()
  );
  const [oralMessages, setOralMessages] = useState<OralMessage[]>(() =>
    pack?.oralVivaSpec?.oralSpec
      ? [
          {
            id: 'opening',
            role: 'examiner',
            text: pack.oralVivaSpec.oralSpec.openingExaminerQuestion,
          },
        ]
      : []
  );
  const [oralDraft, setOralDraft] = useState('');
  const [lastTurnDurationSec, setLastTurnDurationSec] = useState<
    number | undefined
  >(undefined);
  const [peerChecklistIds, setPeerChecklistIds] = useState<string[]>([]);
  const [isSendingOral, setIsSendingOral] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  // Scorecard & attempts
  const [scorecard, setScorecard] = useState<SubmitOlevelArenaMockResult | null>(
    null
  );
  const [recentAttempts, setRecentAttempts] = useState<
    OlevelMockAttemptSummary[]
  >(bundle.recentAttempts);
  const mockDraftKey = useMemo(
    () => buildOlevelMockDraftKey(bundle.slot.id, formId),
    [bundle.slot.id, formId]
  );
  const hasHydratedMockDraftRef = useRef(false);
  const [mockDraftStatus, setMockDraftStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!clockRunning || scorecard?.ok) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, scorecard?.ok]);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      setIsPlayingTrack(false);
      setActiveTurnIdx(null);
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
      clearAllOlevelDraftSnapshots();
    });
    return () => {
      unsub();
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    hasHydratedMockDraftRef.current = false;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const snap = loadOlevelDraftSnapshot<OlevelMockDraftSnapshot>(mockDraftKey);
      if (snap?.payload) {
        const p = snap.payload;
        if (p.p1SubAnswers) setP1SubAnswers(p.p1SubAnswers);
        if (Array.isArray(p.p1SelectedQuotes)) {
          setP1SelectedQuotes(p.p1SelectedQuotes);
        }
        if (typeof p.p1OverviewText === 'string') {
          setP1OverviewText(p.p1OverviewText);
        }
        if (typeof p.p1ZoomText === 'string') setP1ZoomText(p.p1ZoomText);
        if (typeof p.p1SummaryText === 'string') {
          setP1SummaryText(p.p1SummaryText);
        }
        if (typeof p.p2DirectedText === 'string') {
          setP2DirectedText(p.p2DirectedText);
        }
        if (typeof p.p2SelectedTitleId === 'string') {
          setP2SelectedTitleId(p.p2SelectedTitleId);
        }
        if (typeof p.p2CompositionText === 'string') {
          setP2CompositionText(p.p2CompositionText);
        }
        if (typeof p.eslSummaryText === 'string') {
          setEslSummaryText(p.eslSummaryText);
        }
        if (typeof p.eslEmailText === 'string') setEslEmailText(p.eslEmailText);
        if (p.eslListeningAnswers) setEslListeningAnswers(p.eslListeningAnswers);
        if (p.fbiseSloAnswers) setFbiseSloAnswers(p.fbiseSloAnswers);
        if (typeof p.fbiseStanzaRefText === 'string') {
          setFbiseStanzaRefText(p.fbiseStanzaRefText);
        }
        if (typeof p.fbiseStanzaParaText === 'string') {
          setFbiseStanzaParaText(p.fbiseStanzaParaText);
        }
        if (typeof p.fbisePrecisTitle === 'string') {
          setFbisePrecisTitle(p.fbisePrecisTitle);
        }
        if (typeof p.fbisePrecisText === 'string') {
          setFbisePrecisText(p.fbisePrecisText);
        }
        if (typeof p.fbiseReportText === 'string') {
          setFbiseReportText(p.fbiseReportText);
        }
        if (typeof p.fbiseTranslationText === 'string') {
          setFbiseTranslationText(p.fbiseTranslationText);
        }
        if (typeof p.oralDraft === 'string') setOralDraft(p.oralDraft);
        if (Array.isArray(p.peerChecklistIds)) {
          setPeerChecklistIds(p.peerChecklistIds);
        }
        setMockDraftStatus('Saved draft restored');
      } else {
        setMockDraftStatus(null);
      }
      hasHydratedMockDraftRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [mockDraftKey]);

  useEffect(() => {
    if (!hasHydratedMockDraftRef.current || scorecard?.ok) return;
    const hasAnyInput =
      Object.values(p1SubAnswers).some((v) => v.trim().length > 0) ||
      p1SelectedQuotes.length > 0 ||
      p1OverviewText.trim().length > 0 ||
      p1ZoomText.trim().length > 0 ||
      p1SummaryText.trim().length > 0 ||
      p2DirectedText.trim().length > 0 ||
      p2SelectedTitleId.trim().length > 0 ||
      p2CompositionText.trim().length > 0 ||
      eslSummaryText.trim().length > 0 ||
      eslEmailText.trim().length > 0 ||
      Object.values(eslListeningAnswers).some((v) => v.trim().length > 0) ||
      Object.values(fbiseSloAnswers).some((v) => v.trim().length > 0) ||
      fbiseStanzaRefText.trim().length > 0 ||
      fbiseStanzaParaText.trim().length > 0 ||
      fbisePrecisTitle.trim().length > 0 ||
      fbisePrecisText.trim().length > 0 ||
      fbiseReportText.trim().length > 0 ||
      fbiseTranslationText.trim().length > 0 ||
      oralDraft.trim().length > 0 ||
      peerChecklistIds.length > 0;
    if (!hasAnyInput) return;

    const timer = window.setTimeout(() => {
      const ok = saveOlevelDraftSnapshot<OlevelMockDraftSnapshot>(mockDraftKey, {
        p1SubAnswers,
        p1SelectedQuotes,
        p1OverviewText,
        p1ZoomText,
        p1SummaryText,
        p2DirectedText,
        p2SelectedTitleId,
        p2CompositionText,
        eslSummaryText,
        eslEmailText,
        eslListeningAnswers,
        fbiseSloAnswers,
        fbiseStanzaRefText,
        fbiseStanzaParaText,
        fbisePrecisTitle,
        fbisePrecisText,
        fbiseReportText,
        fbiseTranslationText,
        oralDraft,
        peerChecklistIds,
      });
      if (ok) setMockDraftStatus('Mock draft auto-saved');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    mockDraftKey,
    scorecard?.ok,
    p1SubAnswers,
    p1SelectedQuotes,
    p1OverviewText,
    p1ZoomText,
    p1SummaryText,
    p2DirectedText,
    p2SelectedTitleId,
    p2CompositionText,
    eslSummaryText,
    eslEmailText,
    eslListeningAnswers,
    fbiseSloAnswers,
    fbiseStanzaRefText,
    fbiseStanzaParaText,
    fbisePrecisTitle,
    fbisePrecisText,
    fbiseReportText,
    fbiseTranslationText,
    oralDraft,
    peerChecklistIds,
  ]);

  const sectionTabs = useMemo(() => {
    if (bundle.slot.id === 'ob8-m2') {
      return [
        { id: 'comp', label: '1. Early: Q1/Q3(b) Reading' },
        { id: 'fx', label: '2. Early: Q2 Writer’s Effects' },
        { id: 'sum', label: '3. Late: Q3(a) <=150w Summary' },
      ];
    }
    if (bundle.slot.id === 'ob8-m3') {
      return [
        { id: 'dir', label: '1. Early: Directed Writing (25m)' },
        { id: 'comp', label: '2. Late: Composition (25m)' },
      ];
    }
    if (bundle.slot.id === 'ob8-m4') {
      return [
        { id: 'sum', label: '1. Early: 0510 Summary (<=120w)' },
        { id: 'email', label: '2. Early: 0510 Semi-Formal Email' },
        { id: 'listen', label: '3. Late: 0510 Multi-Voice Listening' },
      ];
    }
    if (bundle.slot.id === 'ob8-m5') {
      return [
        { id: 'seca', label: '1. Early: Sec A SLO Grammar' },
        { id: 'secb', label: '2. Early: Sec B Stanza & 1/3 Précis' },
        { id: 'secc', label: '3. Late: Sec C Report & Urdu Translation' },
      ];
    }
    return [
      { id: 'card', label: '1. Early: 2-Min Topic Card Talk' },
      { id: 'viva', label: '2. Late: Live Socratic Probing & Co-Op' },
    ];
  }, [bundle.slot.id]);

  const liveTranslationCalques = useMemo(() => {
    if (!fbiseTranslationText.trim()) return [];
    return detectUrduTranslationCalques(fbiseTranslationText);
  }, [fbiseTranslationText]);

  const handleSwitchForm = (nextForm: OlevelMockFormId) => {
    if (nextForm === formId) return;
    dialogueCtrlRef.current?.stop();
    stopSpeechPlayback();
    setFormId(nextForm);
    setActiveSectionIdx(0);
    setScorecard(null);
    setP1SubAnswers({});
    setP1SelectedQuotes([]);
    setP1OverviewText('');
    setP1ZoomText('');
    setP1SummaryText('');
    setP2DirectedText('');
    setP2CompositionText('');
    setEslSummaryText('');
    setEslEmailText('');
    setEslListeningAnswers({});
    setFbiseSloAnswers({});
    setFbiseStanzaRefText('');
    setFbiseStanzaParaText('');
    setFbisePrecisTitle('');
    setFbisePrecisText('');
    setFbiseReportText('');
    setFbiseTranslationText('');
    const nextPack = bundle.simulationForms?.[nextForm];
    setSecondsLeft((nextPack?.durationMin ?? bundle.slot.durationMin) * 60);
    setClockRunning(true);
    setOralState(createInitialOlevelOralState());
    setOralMessages(
      nextPack?.oralVivaSpec?.oralSpec
        ? [
            {
              id: `opening-${nextForm}`,
              role: 'examiner',
              text: nextPack.oralVivaSpec.oralSpec.openingExaminerQuestion,
            },
          ]
        : []
    );
    setOralDraft('');
  };

  const handlePlayListening = (rate: number) => {
    const ls = pack?.eslListeningSpec?.listeningSpec;
    if (!ls) return;
    dialogueCtrlRef.current?.stop();
    setIsPlayingTrack(true);
    setActiveTurnIdx(0);
    const ctrl = playDialogueSequence(
      ls.turns.map((t) => t.text),
      {
        rate,
        pauseMs: 360,
        speakers: ls.turns.map((t) => t.speaker),
        onLineStart: (idx) => setActiveTurnIdx(idx),
        onComplete: () => {
          setIsPlayingTrack(false);
          setActiveTurnIdx(null);
        },
        onError: () => {
          setIsPlayingTrack(false);
          setActiveTurnIdx(null);
        },
      }
    );
    dialogueCtrlRef.current = ctrl;
  };

  const handleStopListening = () => {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    stopSpeechPlayback();
    setIsPlayingTrack(false);
    setActiveTurnIdx(null);
  };

  const handleToggleOralMic = async () => {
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
          const file = new File([recorded.blob], `olevel-mock-oral.${ext}`, {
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
                'Transcription unavailable — continue typing in Quiet-Lab mode.',
            });
            setAudioError(resolved.message);
            return;
          }
          const data = (await res.json()) as {
            transcript?: string;
            durationSec?: number;
          };
          const clean = (data.transcript ?? '').trim();
          if (clean) {
            setOralDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${clean}` : clean
            );
            setLastTurnDurationSec(
              typeof data.durationSec === 'number'
                ? data.durationSec
                : recorded.durationSec
            );
          }
        } catch (err) {
          setAudioError(
            resolveNetworkCatchError(
              err,
              'Audio upload interrupted — use Quiet-Lab typing below.'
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
  };

  const handleSendOralTurn = async () => {
    const oral = pack?.oralVivaSpec?.oralSpec;
    if (!oral) return;
    const trimmed = oralDraft.trim();
    if (trimmed.length < 6) return;

    setOralMessages((prev) => [
      ...prev,
      {
        id: `cand-${Date.now()}`,
        role: 'candidate',
        text: trimmed,
        durationSec: lastTurnDurationSec,
      },
    ]);
    setOralDraft('');
    setLastTurnDurationSec(undefined);
    setIsSendingOral(true);

    try {
      const res = await fetch('/api/olevel/examiner-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: oral.topicTitle,
          candidateTranscript: trimmed,
          durationSec: lastTurnDurationSec,
          state: oralState,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          examinerLine: string;
          nextState: OlevelOralExaminerState;
        };
        setOralState(data.nextState);
        setOralMessages((prev) => [
          ...prev,
          { id: `exam-${Date.now()}`, role: 'examiner', text: data.examinerLine },
        ]);
        return;
      }
    } catch {
      // Deterministic client failover below
    } finally {
      setIsSendingOral(false);
    }

    const step = advanceOlevelOralExaminerState({
      prevState: oralState,
      candidateTranscript: trimmed,
      durationSec: lastTurnDurationSec,
    });
    const followUp = buildDeterministicOlevelOralFollowUp({
      state: step.nextState,
      lastDelta: step.delta,
      topicTitle: oral.topicTitle,
    });
    setOralState(step.nextState);
    setOralMessages((prev) => [
      ...prev,
      { id: `exam-fb-${Date.now()}`, role: 'examiner', text: followUp.examinerLine },
    ]);
  };

  const handleSubmitExam = () => {
    if (!pack) return;
    const elapsedSec = Math.max(10, totalSec - secondsLeft);
    const oralTurns = oralMessages
      .filter((m) => m.role === 'candidate')
      .map((m) => ({ text: m.text, durationSec: m.durationSec }));

    startSubmitTransition(async () => {
      const res = await submitOlevelArenaMockAction({
        slotId: bundle.slot.id as
          | 'ob8-m2'
          | 'ob8-m3'
          | 'ob8-m4'
          | 'ob8-m5'
          | 'ob8-m6',
        formId,
        examTrack: pack.defaultTrack,
        targetGrade: bundle.targetGrade,
        durationSec: elapsedSec,
        p1SubAnswers,
        p1SelectedQuoteIds: p1SelectedQuotes,
        p1OverviewText,
        p1ZoomText,
        p1SummaryText,
        p2DirectedText,
        p2CompositionText,
        eslSummaryText,
        eslEmailText,
        eslListeningAnswers,
        fbiseSloAnswers,
        fbiseStanzaRefText,
        fbiseStanzaParaText,
        fbisePrecisTitle,
        fbisePrecisText,
        fbiseReportText,
        fbiseTranslationText,
        oralTranscriptTurns: oralTurns,
        peerChecklistCompletedIds: peerChecklistIds,
      });

      if (!res.ok) {
        showToast(res.error ?? 'Could not grade mock exam.', 'warn');
        return;
      }

      setClockRunning(false);
      setScorecard(res);
      removeOlevelDraftSnapshot(mockDraftKey);
      setMockDraftStatus(null);
      if (res.attempt) {
        setRecentAttempts((prev) => [res.attempt!, ...prev].slice(0, 10));
      }
      showToast(
        `Mock Sitting Graded: ${res.attempt?.predictedGrade} (${res.attempt?.achievedMarks}/${res.attempt?.maxMarks})`,
        res.attempt?.passedTarget ? 'success' : 'warn'
      );
    });
  };

  if (!pack) return null;

  return (
    <div className="olevel-lesson-shell">
      {/* Unified Daylight Exam Header + Live Clock + Form A / Form B Switcher */}
      <header className="olevel-vault-header" data-tour="olevel-sim-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link
              href={`/olevel?track=${bundle.selectedTrack}`}
              className="lesson-node-link"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>O-Level &amp; Board Studio · Mock Arena</span>
            </Link>
          </div>
          <Link
            href={`/olevel/simulations/ob8-m1?track=${bundle.selectedTrack}`}
            className="lesson-node-link"
          >
            <span>Open Error-Genome Recall Vault</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="olevel-vault-header-main">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <SpeakUpCoachAvatar size={48} />
            <div>
              <div className="olevel-module-eyebrow">
                <span className="olevel-policy-chip is-gold mono">
                  {pack.examCodeLabel}
                </span>
                <span className="olevel-policy-chip">{pack.formLabel}</span>
                {mockDraftStatus ? (
                  <span className="olevel-autosave-pill" role="status">
                    {mockDraftStatus}
                  </span>
                ) : null}
              </div>
              <h1 className="lesson-stage-heading" style={{ marginTop: '4px' }}>
                {pack.paperTitle}
              </h1>
              <p className="olevel-card-summary" style={{ marginTop: '4px' }}>
                {pack.examinerBriefingNote}
              </p>
            </div>
          </div>

          <div className="olevel-sim-clock-box is-daylight">
            <div className="olevel-box-label">
              <Clock size={12} aria-hidden="true" /> Exam Countdown
            </div>
            <div className="olevel-sim-clock-digits mono">
              {formatExamClock(secondsLeft)}
            </div>
            <div className="olevel-module-eyebrow">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setClockRunning((prev) => !prev)}
              >
                {clockRunning ? (
                  <Pause size={12} aria-hidden="true" />
                ) : (
                  <Play size={12} aria-hidden="true" />
                )}
                <span>{clockRunning ? 'Pause' : 'Resume'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSecondsLeft(totalSec);
                  setClockRunning(true);
                  removeOlevelDraftSnapshot(mockDraftKey);
                  setMockDraftStatus(null);
                }}
              >
                <RotateCcw size={12} aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        <div className="olevel-guided-path-row">
          <div
            className="olevel-form-switcher"
            role="tablist"
            aria-label="Exam paper form selector"
          >
            <button
              type="button"
              role="tab"
              aria-selected={formId === 'form_a'}
              className={`olevel-dossier-tab${formId === 'form_a' ? ' is-active' : ''}`}
              onClick={() => handleSwitchForm('form_a')}
            >
              <span>Form A (Sitting 1)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={formId === 'form_b'}
              className={`olevel-dossier-tab${formId === 'form_b' ? ' is-active' : ''}`}
              onClick={() => handleSwitchForm('form_b')}
            >
              <span>Form B (Zero-Overlap Sitting 2)</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isSubmitting}
            onClick={handleSubmitExam}
          >
            {isSubmitting ? (
              <Loader2 size={14} aria-hidden="true" />
            ) : (
              <ShieldCheck size={14} aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? 'Grading Full Sitting...'
                : 'Submit & Grade Full Mock Paper'}
            </span>
          </button>
        </div>
      </header>

      {/* Multi-Section Exam Navigator */}
      <nav
        className="olevel-stage-panel"
        data-tour="olevel-sim-nav"
        aria-label="Exam sections"
      >
        <div className="olevel-section-nav" role="tablist">
          {sectionTabs.map((tab, idx) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeSectionIdx === idx}
              className={`olevel-section-tab${activeSectionIdx === idx ? ' is-active' : ''}`}
              onClick={() => setActiveSectionIdx(idx)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Active Section Workspace */}
      <section
        className="olevel-stage-panel"
        data-tour="olevel-sim-workspace"
        aria-label="Timed exam workspace"
      >
        {/* =================== OB8-M2: CAMBRIDGE 1123 PAPER 1 =================== */}
        {bundle.slot.id === 'ob8-m2' &&
        activeSectionIdx === 0 &&
        pack.paper1ComprehensionSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.paper1ComprehensionSpec.passageTitle}
              </h2>
              {pack.paper1ComprehensionSpec.paragraphs.map((p) => (
                <div key={p.id} className="olevel-stimulus-card">
                  <span className="olevel-policy-chip mono">{p.label}</span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', marginTop: '6px' }}
                  >
                    {p.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="olevel-board-workbench-pane">
              {(pack.paper1ComprehensionSpec.comprehensionQuestions ?? []).map(
                (q) => (
                  <div key={q.id} className="olevel-stimulus-card">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-policy-chip is-gold mono">
                        {q.code} · {q.commandBadge}
                      </span>
                    </div>
                    <div className="olevel-card-title">{q.questionText}</div>
                    <textarea
                      className="olevel-script-textarea"
                      style={{ minHeight: '95px', marginTop: '6px' }}
                      aria-label={q.code}
                      placeholder="Answer cleanly in your own words..."
                      value={p1SubAnswers[q.id] ?? ''}
                      onChange={(e) =>
                        setP1SubAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                    />
                  </div>
                )
              )}
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m2' &&
        activeSectionIdx === 1 &&
        pack.paper1WritersEffectsSpec?.writersEffectsSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.paper1WritersEffectsSpec.paperLabel}
              </h2>
              {pack.paper1WritersEffectsSpec.paragraphs.map((p) => (
                <div key={p.id} className="olevel-stimulus-card">
                  <span className="olevel-policy-chip mono">{p.label}</span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', marginTop: '6px' }}
                  >
                    {p.text}
                  </p>
                </div>
              ))}
              <div className="olevel-stimulus-card">
                <span className="olevel-box-label">
                  Select 3 High-Yield Phrases ({p1SelectedQuotes.length}/3)
                </span>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '8px',
                  }}
                >
                  {pack.paper1WritersEffectsSpec.writersEffectsSpec.quoteBank.map(
                    (q) => {
                      const picked = p1SelectedQuotes.includes(q.id);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          className={`olevel-option-btn${picked ? ' is-selected' : ''}`}
                          style={{ width: 'auto' }}
                          onClick={() =>
                            setP1SelectedQuotes((prev) =>
                              prev.includes(q.id)
                                ? prev.filter((id) => id !== q.id)
                                : [...prev, q.id].slice(-3)
                            )
                          }
                        >
                          “{q.quoteText}”
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
            <div className="olevel-board-workbench-pane">
              <label htmlFor="m2-overview" className="olevel-box-label">
                Overall Atmospheric Overview (1–2 sentences)
              </label>
              <textarea
                id="m2-overview"
                className="olevel-script-textarea"
                style={{ minHeight: '85px' }}
                placeholder="State the overall mood before zooming into each phrase..."
                value={p1OverviewText}
                onChange={(e) => setP1OverviewText(e.target.value)}
              />
              <label htmlFor="m2-zoom" className="olevel-box-label">
                3-Step Connotation &amp; Effect Analysis
              </label>
              <textarea
                id="m2-zoom"
                className="olevel-script-textarea"
                style={{ minHeight: '165px' }}
                placeholder="Analyze Literal Meaning -> Word Connotation -> Emotional Effect for all 3 chosen quotes..."
                value={p1ZoomText}
                onChange={(e) => setP1ZoomText(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m2' &&
        activeSectionIdx === 2 &&
        pack.paper1SummarySpec?.summaryPrecisSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.paper1SummarySpec.passageTitle}
              </h2>
              {pack.paper1SummarySpec.paragraphs.map((p) => (
                <div key={p.id} className="olevel-stimulus-card">
                  <span className="olevel-policy-chip mono">{p.label}</span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', marginTop: '6px' }}
                  >
                    {p.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="olevel-board-workbench-pane">
              <div className="olevel-guided-path-row">
                <label htmlFor="m2-summary" className="olevel-box-label">
                  Q3(a) Continuous Prose Summary (Hard 150-Word Cutoff)
                </label>
                <span
                  className={`olevel-word-gauge mono${
                    countWords(p1SummaryText) > 150 ? ' is-over-limit' : ''
                  }`}
                >
                  {countWords(p1SummaryText)} / 150 max words
                </span>
              </div>
              <textarea
                id="m2-summary"
                className="olevel-script-textarea"
                style={{ minHeight: '220px' }}
                placeholder="Write continuous own-words prose (<=150 words). Zero bullet points or personal opinions..."
                value={p1SummaryText}
                onChange={(e) => setP1SummaryText(e.target.value)}
              />
              {countWords(p1SummaryText) > 150 ? (
                <div className="olevel-finding-card">
                  <AlertTriangle size={13} aria-hidden="true" />{' '}
                  <strong>Hard 150-Word Cutoff Exceeded:</strong>{' '}
                  Words past 150 are ignored by Cambridge examiners.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* =================== OB8-M3: CAMBRIDGE 1123 PAPER 2 =================== */}
        {bundle.slot.id === 'ob8-m3' &&
        activeSectionIdx === 0 &&
        pack.paper2DirectedSpec?.directedSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.paper2DirectedSpec.paperLabel}
              </h2>
              <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                {pack.paper2DirectedSpec.directedSpec.taskInstruction}
              </p>
              {pack.paper2DirectedSpec.directedSpec.stimulusTexts.map((st) => (
                <div key={st.id} className="olevel-stimulus-card">
                  <span className="olevel-policy-chip is-gold">{st.label}</span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', marginTop: '6px' }}
                  >
                    {st.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="olevel-board-workbench-pane">
              <div className="olevel-guided-path-row">
                <label htmlFor="m3-directed" className="olevel-box-label">
                  Directed Writing Script (250–350w target)
                </label>
                <span className="olevel-word-gauge mono">
                  {countWords(p2DirectedText)} words
                </span>
              </div>
              <textarea
                id="m3-directed"
                className="olevel-script-textarea"
                style={{ minHeight: '240px' }}
                placeholder="Evaluate both texts decisively in your assigned persona with modern formal register..."
                value={p2DirectedText}
                onChange={(e) => setP2DirectedText(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m3' &&
        activeSectionIdx === 1 &&
        pack.paper2CompositionSpec?.compositionSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.paper2CompositionSpec.paperLabel}
              </h2>
              <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                {pack.paper2CompositionSpec.compositionSpec.taskInstruction}
              </p>
              {pack.paper2CompositionSpec.compositionSpec.titleOptions.map(
                (opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`olevel-option-btn${
                      (p2SelectedTitleId ||
                        pack.paper2CompositionSpec!.compositionSpec!
                          .titleOptions[0]!.id) === opt.id
                        ? ' is-selected'
                        : ''
                    }`}
                    onClick={() => setP2SelectedTitleId(opt.id)}
                  >
                    <strong>{opt.label}:</strong> {opt.titleText}
                  </button>
                )
              )}
            </div>
            <div className="olevel-board-workbench-pane">
              <div className="olevel-guided-path-row">
                <label htmlFor="m3-comp" className="olevel-box-label">
                  Composition Script (350–450w target)
                </label>
                <span className="olevel-word-gauge mono">
                  {countWords(p2CompositionText)} words
                </span>
              </div>
              <textarea
                id="m3-comp"
                className="olevel-script-textarea"
                style={{ minHeight: '240px' }}
                placeholder="Draft your Band 5 Descriptive or Narrative script with sensory control and zero comma splices..."
                value={p2CompositionText}
                onChange={(e) => setP2CompositionText(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {/* =================== OB8-M4: IGCSE 0510 150-MARK BLITZ =================== */}
        {bundle.slot.id === 'ob8-m4' &&
        activeSectionIdx === 0 &&
        pack.eslSummarySpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.eslSummarySpec.passageTitle}
              </h2>
              {pack.eslSummarySpec.paragraphs.map((p) => (
                <div key={p.id} className="olevel-stimulus-card">
                  <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                    {p.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="olevel-board-workbench-pane">
              <div className="olevel-guided-path-row">
                <label htmlFor="m4-sum" className="olevel-box-label">
                  0510 Summary (Hard 120-Word Cutoff)
                </label>
                <span
                  className={`olevel-word-gauge mono${
                    countWords(eslSummaryText) > 120 ? ' is-over-limit' : ''
                  }`}
                >
                  {countWords(eslSummaryText)} / 120 max words
                </span>
              </div>
              <textarea
                id="m4-sum"
                className="olevel-script-textarea"
                style={{ minHeight: '200px' }}
                placeholder="Summarize all points cleanly within 120 words..."
                value={eslSummaryText}
                onChange={(e) => setEslSummaryText(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m4' &&
        activeSectionIdx === 1 &&
        pack.eslEmailSpec?.directedSpec ? (
          <div className="olevel-board-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="olevel-stage-heading">
                {pack.eslEmailSpec.paperLabel}
              </h2>
              <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                {pack.eslEmailSpec.directedSpec.taskInstruction}
              </p>
              {pack.eslEmailSpec.directedSpec.stimulusTexts.map((st) => (
                <div key={st.id} className="olevel-stimulus-card">
                  <span className="olevel-policy-chip is-gold">{st.label}</span>
                  <p
                    className="olevel-card-summary"
                    style={{ color: '#0F172A', marginTop: '6px' }}
                  >
                    {st.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="olevel-board-workbench-pane">
              <div className="olevel-guided-path-row">
                <label htmlFor="m4-email" className="olevel-box-label">
                  0510 Semi-Formal Email (120–160 words)
                </label>
                <span className="olevel-word-gauge mono">
                  {countWords(eslEmailText)} words
                </span>
              </div>
              <textarea
                id="m4-email"
                className="olevel-script-textarea"
                style={{ minHeight: '210px' }}
                placeholder="Subject: ... Dear ..., include modern register and counter-balance..."
                value={eslEmailText}
                onChange={(e) => setEslEmailText(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m4' &&
        activeSectionIdx === 2 &&
        pack.eslListeningSpec?.listeningSpec ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="olevel-listening-player">
              <div className="olevel-guided-path-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Headphones size={18} aria-hidden="true" />
                  <h2 className="olevel-stage-heading">
                    {pack.eslListeningSpec.listeningSpec.trackTitle}
                  </h2>
                </div>
                <div className="olevel-module-eyebrow">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handlePlayListening(1.0)}
                  >
                    <Play size={13} aria-hidden="true" />
                    <span>Play 1.0x</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => handlePlayListening(0.85)}
                  >
                    <Volume2 size={13} aria-hidden="true" />
                    <span>0.85x Calm</span>
                  </button>
                  {isPlayingTrack ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={handleStopListening}
                    >
                      <Square size={13} aria-hidden="true" />
                      <span>Stop</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowMaskedTranscript((p) => !p)}
                  >
                    {showMaskedTranscript ? (
                      <EyeOff size={13} aria-hidden="true" />
                    ) : (
                      <Eye size={13} aria-hidden="true" />
                    )}
                    <span>Quiet-Lab Transcript</span>
                  </button>
                </div>
              </div>
              <div className="olevel-module-eyebrow">
                {pack.eslListeningSpec.listeningSpec.turns.map((t, idx) => (
                  <span
                    key={t.id}
                    className={`olevel-speaker-turn-chip${activeTurnIdx === idx ? ' is-speaking' : ''}`}
                  >
                    Turn {idx + 1}: {t.speaker}
                  </span>
                ))}
              </div>
              {showMaskedTranscript ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                >
                  {pack.eslListeningSpec.listeningSpec.turns.map((t) => (
                    <div key={t.id} className="olevel-stimulus-card">
                      <strong>{t.speaker}:</strong> {t.text}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {pack.eslListeningSpec.listeningSpec.questions.map((q) => {
              const val = eslListeningAnswers[q.id] ?? '';
              const wc = countWords(val);
              const limit = q.maxWords ?? 3;
              return (
                <div key={q.id} className="olevel-stimulus-card">
                  <div className="olevel-guided-path-row">
                    <span className="olevel-policy-chip is-gold">
                      Q{q.orderIndex} · {q.trapBadge}
                    </span>
                    {q.questionType === 'gap_fill' ? (
                      <span
                        className={`olevel-word-gauge mono${wc > limit ? ' is-over-limit' : ''}`}
                      >
                        {wc} / {limit} max words
                      </span>
                    ) : null}
                  </div>
                  <div className="olevel-card-title">{q.questionText}</div>
                  {q.questionType === 'gap_fill' ? (
                    <input
                      type="text"
                      className="olevel-sim-input"
                      aria-label={`Listening Q${q.orderIndex}`}
                      placeholder={`Up to ${limit} words...`}
                      value={val}
                      onChange={(e) =>
                        setEslListeningAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      {permuteOlevelMcqOptions(
                        q.options ?? [],
                        `${bundle.slot.id}:${formId}:${q.id}`
                      ).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`olevel-option-btn${val === opt ? ' is-selected' : ''}`}
                          onClick={() =>
                            setEslListeningAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt,
                            }))
                          }
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* =================== OB8-M5: FBISE 100-MARK SLO MODEL =================== */}
        {bundle.slot.id === 'ob8-m5' &&
        activeSectionIdx === 0 &&
        pack.fbiseSloGrammarSpec?.sloGrammarQuestions ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 className="olevel-stage-heading">
              {pack.fbiseSloGrammarSpec.studioLabel}
            </h2>
            {pack.fbiseSloGrammarSpec.sloGrammarQuestions.map((q) => (
              <div key={q.id} className="olevel-stimulus-card">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-policy-chip mono">
                    Q{q.orderIndex}
                  </span>
                  <span className="olevel-policy-chip is-gold">
                    {q.cognitiveLevel}
                  </span>
                </div>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  “{q.sentenceStem}”
                </p>
                <div className="olevel-card-title">{q.questionText}</div>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                >
                  {permuteOlevelMcqOptions(
                    q.options,
                    `${bundle.slot.id}:${formId}:${q.id}`
                  ).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`olevel-option-btn${fbiseSloAnswers[q.id] === opt ? ' is-selected' : ''}`}
                      onClick={() =>
                        setFbiseSloAnswers((prev) => ({ ...prev, [q.id]: opt }))
                      }
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m5' &&
        activeSectionIdx === 1 &&
        pack.fbiseStanzaSpec?.stanzaSpec &&
        pack.fbisePrecisSpec?.summaryPrecisSpec ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="olevel-board-split">
              <div className="olevel-stanza-box">
                <h2 className="olevel-stage-heading">
                  Section B1 · {pack.fbiseStanzaSpec.stanzaSpec.poemTitle}
                </h2>
                {pack.fbiseStanzaSpec.stanzaSpec.stanzaLines.map((line, i) => (
                  <div key={line} className="olevel-stanza-line">
                    <span className="olevel-stanza-line-gutter mono">
                      {i + 1}
                    </span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
              <div className="olevel-board-workbench-pane">
                <label htmlFor="m5-ref" className="olevel-box-label">
                  Reference &amp; Context
                </label>
                <textarea
                  id="m5-ref"
                  className="olevel-script-textarea"
                  style={{ minHeight: '78px' }}
                  value={fbiseStanzaRefText}
                  onChange={(e) => setFbiseStanzaRefText(e.target.value)}
                />
                <label htmlFor="m5-para" className="olevel-box-label">
                  Modern Prose Paraphrase &amp; Significance
                </label>
                <textarea
                  id="m5-para"
                  className="olevel-script-textarea"
                  style={{ minHeight: '115px' }}
                  value={fbiseStanzaParaText}
                  onChange={(e) => setFbiseStanzaParaText(e.target.value)}
                />
              </div>
            </div>

            <div className="olevel-board-split">
              <div className="olevel-stimulus-card">
                <h2 className="olevel-stage-heading">
                  Section B2 · {pack.fbisePrecisSpec.passageTitle}
                </h2>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {pack.fbisePrecisSpec.paragraphs[0]?.text}
                </p>
              </div>
              <div className="olevel-board-workbench-pane">
                <label htmlFor="m5-title" className="olevel-box-label">
                  Mandatory Suitable Précis Title (3–7 words)
                </label>
                <input
                  id="m5-title"
                  type="text"
                  className="olevel-sim-input"
                  placeholder="Enter a crisp 3–7 word Title..."
                  value={fbisePrecisTitle}
                  onChange={(e) => setFbisePrecisTitle(e.target.value)}
                />
                <div className="olevel-guided-path-row">
                  <label htmlFor="m5-precis" className="olevel-box-label">
                    1/3 Précis (&lt;=
                    {pack.fbisePrecisSpec.summaryPrecisSpec.hardWordCeiling}{' '}
                    words)
                  </label>
                  <span className="olevel-word-gauge mono">
                    {countWords(fbisePrecisText)} words
                  </span>
                </div>
                <textarea
                  id="m5-precis"
                  className="olevel-script-textarea"
                  style={{ minHeight: '120px' }}
                  value={fbisePrecisText}
                  onChange={(e) => setFbisePrecisText(e.target.value)}
                />
              </div>
            </div>
          </div>
        ) : null}

        {bundle.slot.id === 'ob8-m5' &&
        activeSectionIdx === 2 &&
        pack.fbiseReportSpec?.directedSpec &&
        pack.fbiseTranslationSpec?.translationSpec ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="olevel-board-split">
              <div className="olevel-stimulus-card">
                <h2 className="olevel-stage-heading">
                  Section C1 · {pack.fbiseReportSpec.paperLabel}
                </h2>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {pack.fbiseReportSpec.directedSpec.taskInstruction}
                </p>
                {pack.fbiseReportSpec.directedSpec.stimulusTexts.map((st) => (
                  <p
                    key={st.id}
                    className="olevel-card-summary"
                    style={{ color: '#334155', marginTop: '6px' }}
                  >
                    <strong>{st.label}:</strong> {st.text}
                  </p>
                ))}
              </div>
              <div className="olevel-board-workbench-pane">
                <label htmlFor="m5-report" className="olevel-box-label">
                  Formal Subheaded Report
                </label>
                <textarea
                  id="m5-report"
                  className="olevel-script-textarea"
                  style={{ minHeight: '150px' }}
                  placeholder="To: ... From: ... Subject: ... Introduction / Findings / Recommendations..."
                  value={fbiseReportText}
                  onChange={(e) => setFbiseReportText(e.target.value)}
                />
              </div>
            </div>

            <div className="olevel-board-split">
              <div className="olevel-urdu-translation-card">
                <h2 className="olevel-stage-heading">
                  Section C2 ·{' '}
                  {pack.fbiseTranslationSpec.translationSpec.passageTitle}
                </h2>
                <p style={{ margin: '8px 0 0', textAlign: 'right' }}>
                  <bdi
                    lang="ur"
                    dir="rtl"
                    className="olevel-urdu-translation-bdi"
                  >
                    {pack.fbiseTranslationSpec.translationSpec.urduPassageFull}
                  </bdi>
                </p>
              </div>
              <div className="olevel-board-workbench-pane">
                <label htmlFor="m5-trans" className="olevel-box-label">
                  Idiomatic English Translation (Locked Past Tense)
                </label>
                <textarea
                  id="m5-trans"
                  className="olevel-script-textarea"
                  style={{ minHeight: '150px' }}
                  placeholder="Translate cleanly into natural past-tense English..."
                  value={fbiseTranslationText}
                  onChange={(e) => setFbiseTranslationText(e.target.value)}
                />
                {liveTranslationCalques.map((hit) => (
                  <div key={hit.label} className="olevel-finding-card">
                    <AlertTriangle size={13} aria-hidden="true" />{' '}
                    <strong>Modern Register Alert (“{hit.label}”):</strong> {hit.fix}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* =================== OB8-M6: IGCSE ORAL ENDORSEMENT VIVA =================== */}
        {bundle.slot.id === 'ob8-m6' && pack.oralVivaSpec?.oralSpec ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="olevel-guided-path-row">
              <h2 className="olevel-stage-heading">
                {pack.oralVivaSpec.oralSpec.topicTitle}
              </h2>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => setShowCoopBar((prev) => !prev)}
              >
                <Users size={14} aria-hidden="true" />
                <span>
                  {showCoopBar
                    ? 'Hide 2-Laptop Pair Code Room'
                    : 'Open 2-Laptop Pair Code Room'}
                </span>
              </button>
            </div>

            {showCoopBar ? (
              <NetworkedCoopRoomBar
                surface="career"
                topicId={pack.oralVivaSpec.oralSpec.topicId}
                topicTitle={pack.oralVivaSpec.oralSpec.topicTitle}
                taskCue={pack.oralVivaSpec.oralSpec.candidateCardCue}
                hostRoleLabel="Candidate (2m Talk & Viva)"
                partnerRoleLabel="Peer Examiner (Probing)"
                draftTurnTranscript={oralDraft}
              />
            ) : null}

            <div className="olevel-board-split">
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <div className="olevel-stimulus-card">
                  <span className="olevel-box-label">
                    Candidate 2-Minute Card
                  </span>
                  <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                    {pack.oralVivaSpec.oralSpec.candidateCardCue}
                  </p>
                  <ul
                    style={{
                      margin: '6px 0 0',
                      paddingLeft: '18px',
                      fontSize: '13.5px',
                      color: '#334155',
                    }}
                  >
                    {pack.oralVivaSpec.oralSpec.talkingPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>

                {pack.oralVivaSpec.oralSpec.peerRubricChecklist ? (
                  <div className="olevel-stimulus-card">
                    <span className="olevel-box-label">
                      Peer / Self Rubric Checklist
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        marginTop: '6px',
                      }}
                    >
                      {pack.oralVivaSpec.oralSpec.peerRubricChecklist.map(
                        (item, idx) => {
                          const id = String(idx);
                          return (
                            <label key={item} className="olevel-peer-check-row">
                              <input
                                type="checkbox"
                                checked={peerChecklistIds.includes(id)}
                                onChange={() =>
                                  setPeerChecklistIds((prev) =>
                                    prev.includes(id)
                                      ? prev.filter((x) => x !== id)
                                      : [...prev, id]
                                  )
                                }
                              />
                              <span>{item}</span>
                            </label>
                          );
                        }
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="olevel-board-workbench-pane">
                <div className="olevel-oral-stream" aria-live="polite">
                  {oralMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`olevel-oral-bubble ${
                        msg.role === 'examiner' ? 'is-examiner' : 'is-candidate'
                      }`}
                    >
                      <div className="olevel-guided-path-row">
                        <span className="olevel-box-label">
                          {msg.role === 'examiner'
                            ? 'IGCSE Examiner'
                            : 'Candidate'}
                        </span>
                        {msg.role === 'examiner' ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => speakEnglishText(msg.text, 0.95)}
                          >
                            <Volume2 size={12} aria-hidden="true" />
                            <span>Hear</span>
                          </button>
                        ) : null}
                      </div>
                      <p
                        className="olevel-card-summary"
                        style={{ color: '#0F172A', marginTop: '4px' }}
                      >
                        {msg.text}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="olevel-guided-path-row">
                  <label htmlFor="m6-turn" className="olevel-box-label">
                    Speak or Type Your Turn
                  </label>
                  <button
                    type="button"
                    className={`btn ${isRecording ? 'btn-danger' : 'btn-outline-teal'} btn-sm`}
                    disabled={isTranscribing}
                    onClick={handleToggleOralMic}
                  >
                    {isTranscribing ? (
                      <Loader2 size={13} aria-hidden="true" />
                    ) : isRecording ? (
                      <Square size={13} aria-hidden="true" />
                    ) : (
                      <Mic size={13} aria-hidden="true" />
                    )}
                    <span>
                      {isTranscribing
                        ? 'Transcribing...'
                        : isRecording
                          ? 'Stop Mic'
                          : 'Record Voice'}
                    </span>
                  </button>
                </div>

                {audioError ? (
                  <div className="olevel-finding-card">
                    <AlertTriangle size={13} aria-hidden="true" /> {audioError}
                  </div>
                ) : null}

                <textarea
                  id="m6-turn"
                  className="olevel-script-textarea"
                  style={{ minHeight: '95px' }}
                  placeholder="Respond naturally across Claim -> Concrete Local Example -> Nuanced Concession..."
                  value={oralDraft}
                  onChange={(e) => setOralDraft(e.target.value)}
                />

                <div className="olevel-guided-path-row">
                  <span className="olevel-word-gauge mono">
                    {countWords(oralDraft)} words
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    disabled={isSendingOral || oralDraft.trim().length < 6}
                    onClick={handleSendOralTurn}
                  >
                    <Send size={13} aria-hidden="true" />
                    <span>
                      {isSendingOral
                        ? 'Examiner Replying...'
                        : 'Send Turn to Examiner'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Examiner Dossier Scorecard + Cognitive Fatigue Telemetry + Recent Attempts */}
      <section
        className="olevel-stage-panel"
        data-tour="olevel-sim-scorecard"
        aria-label="Mock exam scorecard and stamina telemetry"
      >
        {scorecard?.ok && scorecard.attempt ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              className={`olevel-verdict-banner${scorecard.attempt.passedTarget ? '' : ' is-gap'}`}
              role="status"
            >
              <div className="olevel-verdict-head">
                <span>
                  Predicted Grade: {scorecard.attempt.predictedGrade} (
                  {scorecard.attempt.achievedMarks}/{scorecard.attempt.maxMarks}
                  )
                </span>
                <span>
                  {scorecard.attempt.passedTarget
                    ? 'Target Grade Cleared ✓'
                    : 'Review Error-Genomes Below'}
                </span>
              </div>
              {scorecard.roiAdvice ? (
                <p className="olevel-card-summary" style={{ color: 'inherit' }}>
                  {scorecard.roiAdvice}
                </p>
              ) : null}
            </div>

            {scorecard.staminaTelemetry ? (
              <div
                className={`olevel-stamina-banner${
                  scorecard.staminaTelemetry.fatigueDetected
                    ? ' is-fatigued'
                    : ''
                }`}
              >
                <div className="olevel-guided-path-row">
                  <h2 className="olevel-stage-heading">
                    Early-Half vs. Late-Half Cognitive Stamina Telemetry
                  </h2>
                  <div className="olevel-module-eyebrow">
                    <span className="olevel-policy-chip mono">
                      Early Half: {scorecard.staminaTelemetry.earlyHalfAccuracyPct}%
                    </span>
                    <span className="olevel-policy-chip mono">
                      Late Half: {scorecard.staminaTelemetry.lateHalfAccuracyPct}%
                    </span>
                    <span className="olevel-policy-chip is-gold mono">
                      Delta:{' '}
                      {scorecard.staminaTelemetry.deltaPct >= 0
                        ? `+${scorecard.staminaTelemetry.deltaPct}%`
                        : `${scorecard.staminaTelemetry.deltaPct}%`}
                    </span>
                  </div>
                </div>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {scorecard.staminaTelemetry.coachingDiagnosis}
                </p>
              </div>
            ) : null}

            {(scorecard.sections ?? []).length > 0 ? (
              <div className="olevel-prescription-grid">
                {scorecard.sections!.map((sec) => (
                  <div key={sec.sectionLabel} className="olevel-stimulus-card">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-policy-chip is-gold mono">
                        {sec.marksAwarded}/{sec.maxMarks} ({sec.pct}%)
                      </span>
                      <span className="olevel-policy-chip">
                        {sec.half === 'early' ? 'Early Half' : 'Late Half'}
                      </span>
                    </div>
                    <div className="olevel-card-title">{sec.sectionLabel}</div>
                    <p className="olevel-card-summary">{sec.feedbackSummary}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {(scorecard.queuedGenomeTags ?? []).length > 0 ? (
              <div className="olevel-guided-path-row">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-box-label">
                    Auto-Queued into Spaced Vault:
                  </span>
                  {scorecard.queuedGenomeTags!.map((tag) => (
                    <span key={tag} className="olevel-policy-chip is-gold mono">
                      {tag}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/olevel/simulations/ob8-m1?track=${bundle.selectedTrack}`}
                  className="btn btn-primary btn-sm"
                >
                  <span>Repair in Spaced Vault →</span>
                </Link>
              </div>
            ) : (
              <div className="olevel-module-eyebrow">
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>Zero Error-Genome regressions detected in this sitting.</span>
              </div>
            )}
          </div>
        ) : (
          <div className="olevel-guided-path-row">
            <div>
              <h2 className="olevel-stage-heading">
                Examiner Dossier Scorecard &amp; Recent Sittings
              </h2>
              <p className="olevel-card-summary">
                Submit your completed sections above to calculate weighted
                Cambridge/FBISE grades, Early-vs-Late Cognitive Stamina
                Telemetry, and auto-queued Error-Genome recall items.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isSubmitting}
              onClick={handleSubmitExam}
            >
              <span>Submit &amp; Grade Mock Paper</span>
            </button>
          </div>
        )}

        {recentAttempts.length > 0 ? (
          <div style={{ marginTop: '12px' }}>
            <div className="olevel-box-label">Recent Sittings on This Arena</div>
            <div className="olevel-module-eyebrow" style={{ marginTop: '6px' }}>
              {recentAttempts.slice(0, 4).map((att) => (
                <span key={att.id} className="olevel-policy-chip mono">
                  {att.formId === 'form_b' ? 'Form B' : 'Form A'} ·{' '}
                  {att.predictedGrade} ({att.achievedMarks}/{att.maxMarks})
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
