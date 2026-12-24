'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Keyboard,
  Loader2,
  Mic,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Unlock,
  Users,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  submitCareerArenaLoopAction,
  type SubmitCareerArenaLoopResult,
} from '@/lib/career/actions';
import {
  advanceCareerInterviewerState,
  buildDeterministicInterviewerFollowUp,
  createInitialCareerProbingState,
} from '@/lib/career/interviewer-probing-engine';
import {
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
  CAREER_EMPLOYER_BAR_ORDER,
  CAREER_EMPLOYER_BAR_PROFILES,
  CAREER_STORY_ARCHETYPE_META,
  CAREER_STORY_ARCHETYPE_ORDER,
} from '@/lib/career/rubric-math';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerEmployerBarId,
  CareerLoopFormId,
  CareerPanelTrackCard,
  CareerPanelTurnSubmission,
  CareerProbingSessionState,
  CareerSimulationBundle,
  CareerTrackId,
} from '@/types/career';

interface CareerHiringLoopSimulatorClientProps {
  studentFirstName: string;
  bundle: CareerSimulationBundle;
}

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

const TRACK_LABELS: Record<CareerTrackId, string> = {
  software_engineering: 'Software & AI',
  business_consulting: 'Product & Consulting',
  healthcare_nhs: 'Healthcare & NHS',
  global_remote_ops: 'Global Remote & Ops',
  grad_fellowships: 'Grad & Fellowships',
};

interface DialogueEntry {
  id: string;
  speaker: 'interviewer' | 'candidate';
  text: string;
  cue?: string;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CareerHiringLoopSimulatorClient({
  studentFirstName,
  bundle,
}: CareerHiringLoopSimulatorClientProps) {
  const { showToast } = useToast();
  const loopSet = bundle.loopSet!;

  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(
    bundle.activeTrack
  );
  const [employerBar, setEmployerBar] = useState<CareerEmployerBarId>(
    bundle.targetEmployerBar
  );
  const [loopForm, setLoopForm] = useState<CareerLoopFormId>(
    loopSet.defaultLoopForm ?? 'form_a'
  );
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);

  // Simulation Master Clock
  const [clockRunning, setClockRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(loopSet.totalMinutes * 60);

  // Input mode & shared mic recorder
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [recTarget, setRecTarget] = useState<string>('round1');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);

  // Full-Loop (c8-m2/c8-m3) Round 1 Cold-Camera state
  const [r1Bullets, setR1Bullets] = useState<[string, string, string]>([
    '',
    '',
    '',
  ]);
  const [r1PrepLeft, setR1PrepLeft] = useState(30);
  const [r1PrepRunning, setR1PrepRunning] = useState(false);
  const [r1Text, setR1Text] = useState('');
  const [r1Sec, setR1Sec] = useState(0);

  // Live Panel Probing state (Round 2 on c8-m2/m3 OR full c8-m5)
  const activePanelCard: CareerPanelTrackCard | null = useMemo(() => {
    if (loopSet.loopForms) {
      return loopSet.loopForms[loopForm].tracks[activeTrack].round2PanelProbing;
    }
    if (loopSet.peiGrillByTrack) {
      return loopSet.peiGrillByTrack[activeTrack];
    }
    return null;
  }, [loopSet, loopForm, activeTrack]);

  const [panelMode, setPanelMode] = useState<'adaptive_ai' | 'peer_coop'>(
    'adaptive_ai'
  );
  const [probingState, setProbingState] = useState<CareerProbingSessionState>(
    () =>
      activePanelCard
        ? createInitialCareerProbingState(activePanelCard)
        : {
            credibility: 0.45,
            skepticism: 0.3,
            satisfiedSlotIds: [],
            activeTargetSlotId: null,
            consecutiveEvasiveTurns: 0,
            earlySaturated: false,
            terminatedBySkepticism: false,
            nhsBranchViolationDetected: false,
            trajectory: [],
          }
  );
  const [panelMessages, setPanelMessages] = useState<DialogueEntry[]>(() =>
    activePanelCard
      ? [
          {
            id: `open-${activeTrack}-${loopForm}`,
            speaker: 'interviewer',
            text: activePanelCard.openingQuestion,
            cue: `[${activePanelCard.interviewerName} · ${activePanelCard.interviewerRoleTitle}]`,
          },
        ]
      : []
  );
  const [panelTurns, setPanelTurns] = useState<CareerPanelTurnSubmission[]>([]);
  const [panelDraft, setPanelDraft] = useState('');
  const [isSendingTurn, setIsSendingTurn] = useState(false);

  // Round 3 Technical / Case Scope-Clarifier & Trade-Off
  const [r3Clarifiers, setR3Clarifiers] = useState<string[]>([]);
  const [r3ClarifiersAsked, setR3ClarifiersAsked] = useState(false);
  const [r3Text, setR3Text] = useState('');
  const [r3Sec, setR3Sec] = useState(0);

  // Round 4 Workplace Authority / Negotiation + Final-5m Reverse Question
  const [r4Turn1, setR4Turn1] = useState('');
  const [r4Turn2, setR4Turn2] = useState('');
  const [r4Turn1Sec, setR4Turn1Sec] = useState(0);
  const [r4Turn2Sec, setR4Turn2Sec] = useState(0);
  const [r4Turn2Unlocked, setR4Turn2Unlocked] = useState(false);
  const [reverseQuestionText, setReverseQuestionText] = useState('');

  const savedStoryVaultList = useMemo(() => {
    return CAREER_STORY_ARCHETYPE_ORDER.map((k) => bundle.storyVault[k]).filter(
      (c) =>
        Boolean(
          c &&
            (c.storyTitle.trim().length > 0 ||
              c.personalIActions.trim().length > 0)
        )
    );
  }, [bundle.storyVault]);

  // Blitz (c8-m4) 3-Question Cold-Camera answers
  const [blitzTexts, setBlitzTexts] = useState<[string, string, string]>([
    '',
    '',
    '',
  ]);
  const [blitzSecs, setBlitzSecs] = useState<[number, number, number]>([
    0, 0, 0,
  ]);

  // Gauntlet (c8-m6) Round A & Round B
  const [gauntletAT1, setGauntletAT1] = useState('');
  const [gauntletAT2, setGauntletAT2] = useState('');
  const [gauntletBT1, setGauntletBT1] = useState('');
  const [gauntletBT2, setGauntletBT2] = useState('');

  // Scoring & Results
  const [isScoring, setIsScoring] = useState(false);
  const [scoreResult, setScoreResult] =
    useState<SubmitCareerArenaLoopResult | null>(null);
  const [recentAttempts, setRecentAttempts] = useState(bundle.recentAttempts);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const recTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsub();
      if (recTimerRef.current !== null) window.clearInterval(recTimerRef.current);
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    if (!clockRunning) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [clockRunning]);

  useEffect(() => {
    if (!r1PrepRunning) return;
    const t = window.setInterval(() => {
      setR1PrepLeft((prev) => {
        if (prev <= 1) {
          setR1PrepRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [r1PrepRunning]);

  const resetArenaState = (
    nextTrack: CareerTrackId,
    nextForm: CareerLoopFormId
  ) => {
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setActiveTrack(nextTrack);
    setLoopForm(nextForm);
    setActiveTabIdx(0);
    setClockRunning(false);
    setSecondsLeft(loopSet.totalMinutes * 60);
    setR1Bullets(['', '', '']);
    setR1PrepLeft(30);
    setR1PrepRunning(false);
    setR1Text('');
    setR1Sec(0);
    setR3Clarifiers([]);
    setR3ClarifiersAsked(false);
    setR3Text('');
    setR3Sec(0);
    setR4Turn1('');
    setR4Turn2('');
    setR4Turn1Sec(0);
    setR4Turn2Sec(0);
    setR4Turn2Unlocked(false);
    setReverseQuestionText('');
    setBlitzTexts(['', '', '']);
    setBlitzSecs([0, 0, 0]);
    setGauntletAT1('');
    setGauntletAT2('');
    setGauntletBT1('');
    setGauntletBT2('');
    setPanelTurns([]);
    setPanelDraft('');
    setScoreResult(null);
    setAudioError(null);
    setLastFailedBlob(null);

    const nextCard = loopSet.loopForms
      ? loopSet.loopForms[nextForm].tracks[nextTrack].round2PanelProbing
      : loopSet.peiGrillByTrack
        ? loopSet.peiGrillByTrack[nextTrack]
        : null;
    if (nextCard) {
      setProbingState(createInitialCareerProbingState(nextCard));
      setPanelMessages([
        {
          id: `open-${nextTrack}-${nextForm}`,
          speaker: 'interviewer',
          text: nextCard.openingQuestion,
          cue: `[${nextCard.interviewerName} · ${nextCard.interviewerRoleTitle}]`,
        },
      ]);
    }
  };

  const applyTranscriptToTarget = (
    targetKey: string,
    text: string,
    durSec: number
  ) => {
    const append = (prev: string) =>
      prev.trim() ? `${prev.trim()} ${text.trim()}` : text.trim();
    if (targetKey === 'round1') {
      setR1Text(append);
      setR1Sec((p) => Math.max(p, durSec));
    } else if (targetKey === 'round2') {
      setPanelDraft(append);
    } else if (targetKey === 'round3') {
      setR3Text(append);
      setR3Sec((p) => Math.max(p, durSec));
    } else if (targetKey === 'round4-t1') {
      setR4Turn1(append);
      setR4Turn1Sec((p) => Math.max(p, durSec));
    } else if (targetKey === 'round4-t2') {
      setR4Turn2(append);
      setR4Turn2Sec((p) => Math.max(p, durSec));
    } else if (targetKey.startsWith('blitz-')) {
      const idx = Number(targetKey.split('-')[1] ?? 0);
      setBlitzTexts((prev) => {
        const next: [string, string, string] = [...prev];
        next[idx] = append(next[idx] ?? '');
        return next;
      });
      setBlitzSecs((prev) => {
        const next: [number, number, number] = [...prev];
        next[idx] = Math.max(next[idx] ?? 0, durSec);
        return next;
      });
    } else if (targetKey === 'gauntlet-a-t1') {
      setGauntletAT1(append);
    } else if (targetKey === 'gauntlet-a-t2') {
      setGauntletAT2(append);
    } else if (targetKey === 'gauntlet-b-t1') {
      setGauntletBT1(append);
    } else if (targetKey === 'gauntlet-b-t2') {
      setGauntletBT2(append);
    }
  };

  const uploadBlob = async (recorded: RecordedAudioResult, targetKey: string) => {
    setIsTranscribing(true);
    setAudioError(null);
    const controller = new AbortController();
    const tid = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );
    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([recorded.blob], `career-arena-${targetKey}.${ext}`, {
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
      const payload = (await res.json().catch(() => ({}))) as {
        transcript?: string;
        durationSec?: number;
        error?: string;
      };
      if (!res.ok || !payload.transcript) {
        const mapped = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage:
            'Could not transcribe recording. Retry upload or use Quiet-Lab typing.',
        });
        setAudioError(mapped.message);
        setLastFailedBlob(recorded);
        return;
      }
      applyTranscriptToTarget(
        targetKey,
        payload.transcript,
        Math.round(payload.durationSec ?? recorded.durationSec)
      );
      setLastFailedBlob(null);
      showToast('Voice turn transcribed cleanly.', 'success');
    } catch (err) {
      setAudioError(
        resolveNetworkCatchError(
          err,
          'Transcription timed out. Retry upload or type directly.'
        )
      );
      setLastFailedBlob(recorded);
    } finally {
      window.clearTimeout(tid);
      setIsTranscribing(false);
    }
  };

  const handleToggleMic = async (targetKey: string) => {
    stopSpeechPlayback();
    setAudioError(null);
    if (isRecording) {
      if (recTimerRef.current !== null) {
        window.clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      setIsRecording(false);
      try {
        const recorded = await recorderRef.current?.stop();
        if (recorded && recorded.blob.size > 0) {
          await uploadBlob(recorded, recTarget);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    setRecTarget(targetKey);
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    try {
      setRecSec(0);
      await recorderRef.current.start();
      setIsRecording(true);
      recTimerRef.current = window.setInterval(() => {
        setRecSec((p) => p + 1);
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  const handleSendPanelTurn = async () => {
    if (!activePanelCard || panelDraft.trim().length < 6 || isSendingTurn) {
      return;
    }
    stopSpeechPlayback();
    setIsSendingTurn(true);
    const clean = panelDraft.trim();
    const nextIdx = panelTurns.length + 1;
    const estDur = Math.max(
      10,
      Math.round((clean.split(/\s+/).length / 138) * 60)
    );
    const newTurn: CareerPanelTurnSubmission = {
      turnIndex: nextIdx,
      transcript: clean,
      durationSec: estDur,
      inputMode,
    };
    const nextTurns = [...panelTurns, newTurn];
    setPanelTurns(nextTurns);
    setPanelMessages((prev) => [
      ...prev,
      { id: `cand-${activeTrack}-${loopForm}-${nextIdx}`, speaker: 'candidate', text: clean },
    ]);
    setPanelDraft('');

    const voice =
      activePanelCard.interviewerGender === 'male' ? 'daniel' : 'diana';
    try {
      const res = await fetch('/api/career/interviewer-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonOrSlotId: loopSet.slotId,
          track: activeTrack,
          loopForm,
          currentState: probingState,
          conversationHistory: panelMessages.map((m) => ({
            speaker: m.speaker,
            text: m.text,
          })),
          candidateTranscript: clean,
          durationSec: estDur,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          interviewerReply: string;
          panelCue: string;
          nextState: CareerProbingSessionState;
        };
        setProbingState(data.nextState);
        setPanelMessages((prev) => [
          ...prev,
          {
            id: `int-${activeTrack}-${loopForm}-${nextIdx}`,
            speaker: 'interviewer',
            text: data.interviewerReply,
            cue: data.panelCue,
          },
        ]);
        speakEnglishText(data.interviewerReply, 0.97, voice);
        return;
      }
      throw new Error('Fallback to local deterministic panelist.');
    } catch {
      const local = advanceCareerInterviewerState({
        card: activePanelCard,
        prevState: probingState,
        candidateTranscript: clean,
        durationSec: estDur,
      });
      const fb = buildDeterministicInterviewerFollowUp({
        card: activePanelCard,
        nextState: local.nextState,
        lastCandidateTranscript: clean,
        targetSlot: local.targetSlot,
      });
      setProbingState(local.nextState);
      setPanelMessages((prev) => [
        ...prev,
        {
          id: `int-fb-${activeTrack}-${loopForm}-${nextIdx}`,
          speaker: 'interviewer',
          text: fb.interviewerReply,
          cue: fb.panelCue,
        },
      ]);
      speakEnglishText(fb.interviewerReply, 0.97, voice);
    } finally {
      setIsSendingTurn(false);
    }
  };

  const handleSubmitFullSimulation = async () => {
    stopSpeechPlayback();
    setIsScoring(true);
    try {
      const slotId = loopSet.slotId as
        | 'c8-m2'
        | 'c8-m3'
        | 'c8-m4'
        | 'c8-m5'
        | 'c8-m6';

      const payload: Parameters<typeof submitCareerArenaLoopAction>[0] = {
        slotId,
        track: activeTrack,
        employerBar,
        loopForm,
        experienceTier: bundle.preferences.experienceTier,
        ...(reverseQuestionText.trim()
          ? { reverseQuestionText: reverseQuestionText.trim() }
          : {}),
      };

      if (loopSet.loopForms) {
        if (r1Text.trim()) {
          payload.round1ColdCamera = {
            transcript: r1Text.trim(),
            durationSec:
              r1Sec > 0
                ? r1Sec
                : Math.round((r1Text.trim().split(/\s+/).length / 138) * 60),
            scratchpadBullets: r1Bullets.filter((b) => b.trim().length > 0),
          };
        }
        if (panelTurns.length > 0) {
          payload.round2PanelTurns = panelTurns;
        }
        if (r3Text.trim()) {
          payload.round3Tradeoff = {
            selectedClarifierIds: r3ClarifiersAsked ? r3Clarifiers : [],
            transcript: r3Text.trim(),
            durationSec:
              r3Sec > 0
                ? r3Sec
                : Math.round((r3Text.trim().split(/\s+/).length / 138) * 60),
          };
        }
        if (r4Turn1.trim()) {
          payload.round4Workplace = {
            turn1Transcript: r4Turn1.trim(),
            turn2Transcript: r4Turn2.trim() || undefined,
            turn1DurationSec:
              r4Turn1Sec > 0
                ? r4Turn1Sec
                : Math.round((r4Turn1.trim().split(/\s+/).length / 138) * 60),
            turn2DurationSec: r4Turn2.trim()
              ? r4Turn2Sec > 0
                ? r4Turn2Sec
                : Math.round((r4Turn2.trim().split(/\s+/).length / 138) * 60)
              : 0,
          };
        }
      } else if (loopSet.coldCameraBlitzByTrack) {
        payload.blitzResponses = blitzTexts
          .map((txt, idx) => {
            const recordedDur = blitzSecs[idx] ?? 0;
            return {
              questionIndex: idx,
              transcript: txt.trim(),
              durationSec:
                recordedDur > 0
                  ? recordedDur
                  : Math.round((txt.trim().split(/\s+/).length / 138) * 60),
              scratchpadBullets: [] as string[],
            };
          })
          .filter((b) => b.transcript.length > 0);
      } else if (loopSet.peiGrillByTrack) {
        payload.round2PanelTurns = panelTurns;
      } else if (loopSet.workplaceGauntletByTrack) {
        if (gauntletAT1.trim()) {
          payload.gauntletRoundA = {
            turn1Transcript: gauntletAT1.trim(),
            turn2Transcript: gauntletAT2.trim() || undefined,
            turn1DurationSec: Math.round(
              (gauntletAT1.trim().split(/\s+/).length / 138) * 60
            ),
            turn2DurationSec: gauntletAT2.trim()
              ? Math.round((gauntletAT2.trim().split(/\s+/).length / 138) * 60)
              : 0,
          };
        }
        if (gauntletBT1.trim()) {
          payload.gauntletRoundB = {
            turn1Transcript: gauntletBT1.trim(),
            turn2Transcript: gauntletBT2.trim() || undefined,
            turn1DurationSec: Math.round(
              (gauntletBT1.trim().split(/\s+/).length / 138) * 60
            ),
            turn2DurationSec: gauntletBT2.trim()
              ? Math.round((gauntletBT2.trim().split(/\s+/).length / 138) * 60)
              : 0,
          };
        }
      }

      const res = await submitCareerArenaLoopAction(payload);
      if (!res.ok) {
        showToast(res.error ?? 'Could not score hiring simulation.', 'warn');
        return;
      }
      setScoreResult(res);
      setClockRunning(false);
      setRecentAttempts((prev) => [
        {
          id: res.attemptId ?? `local-${prev.length + 1}`,
          slotId,
          mode: loopSet.mode,
          careerTrack: activeTrack,
          targetEmployerBar: employerBar,
          overallBars: res.overallBars,
          nhsEquivalentOutOf3: res.nhsEquivalentOutOf3,
          hireVerdict: res.hireVerdict,
          hirePassed: res.hirePassed,
          loopForm: res.loopForm,
          completedAt: new Date().toISOString(),
        },
        ...prev.slice(0, 7),
      ]);
      showToast(
        res.hirePassed
          ? `Hiring Committee Passed (${res.overallBars.toFixed(2)} / 5.00 BARS)!`
          : `Scored ${res.overallBars.toFixed(2)} BARS — inspect Committee Debrief Packet below.`,
        res.hirePassed ? 'success' : 'warn'
      );
    } finally {
      setIsScoring(false);
    }
  };

  const fullPack = loopSet.loopForms
    ? loopSet.loopForms[loopForm].tracks[activeTrack]
    : null;
  const blitzPackets = loopSet.coldCameraBlitzByTrack
    ? loopSet.coldCameraBlitzByTrack[activeTrack]
    : null;
  const gauntletPack = loopSet.workplaceGauntletByTrack
    ? loopSet.workplaceGauntletByTrack[activeTrack]
    : null;

  const roundTabs = useMemo(() => {
    if (fullPack) {
      return [
        { id: 'r1', label: 'Round 1 · Cold-Camera' },
        { id: 'r2', label: 'Round 2 · Skeptical Panel' },
        { id: 'r3', label: 'Round 3 · Scope & Trade-Off' },
        { id: 'r4', label: 'Round 4 · Workplace / Offer' },
      ];
    }
    if (blitzPackets) {
      return [
        { id: 'b1', label: 'Question 1 (30s -> 90s)' },
        { id: 'b2', label: 'Question 2 (30s -> 90s)' },
        { id: 'b3', label: 'Question 3 (30s -> 90s)' },
      ];
    }
    if (gauntletPack) {
      return [
        { id: 'ga', label: 'Round A · Early Risk Escalation' },
        { id: 'gb', label: 'Round B · Scope Pushback Hold' },
      ];
    }
    return [{ id: 'pei', label: 'Single-Story PEI / Bar-Raiser Grill' }];
  }, [fullPack, blitzPackets, gauntletPack]);

  return (
    <div className="career-hub-shell">
      {/* ── Unified "Units" Daylight Top Bar ── */}
      <div className="lesson-stage-top-links career-no-print">
        <div className="lesson-stage-node-pills">
          <Link
            href={`/career?track=${activeTrack}`}
            className="lesson-node-link"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Career Studio · C8 Arena</span>
          </Link>
        </div>
        <div className="career-sim-top-pills">
          <span className="badge badge-stage-prominent mono">
            {loopSet.slotId.toUpperCase()} · {loopSet.totalMinutes}m Capstone
            Arena
          </span>
          <span className="badge badge-neutral">
            Candidate: {studentFirstName}
          </span>
        </div>
      </div>

      {/* ── Unified Daylight Simulation Command Card ── */}
      <header
        className="mualim-card career-sim-command-card"
        data-tour="career-sim-header"
        aria-label="Hiring Loop Arena Header"
      >
        <div className="career-sim-command-top">
          <div className="career-sim-command-identity">
            <SpeakUpCoachAvatar size={44} variant="natural" />
            <div>
              <h1 className="lesson-stage-heading">
                {fullPack ? fullPack.loopTitle : loopSet.headline}
              </h1>
              <p className="career-sim-command-sub">{loopSet.instructions}</p>
            </div>
          </div>

          <div className="career-sim-clock-box is-daylight career-no-print">
            <span className="career-sim-clock-label">Simulation Clock</span>
            <div className="career-sim-clock-readout mono">
              <Clock size={17} aria-hidden="true" />
              <span>{formatClock(secondsLeft)}</span>
            </div>
            <div className="career-pills-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setClockRunning((r) => !r)}
              >
                {clockRunning ? (
                  <>
                    <Pause size={13} aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play size={13} aria-hidden="true" />
                    Start Clock
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setClockRunning(false);
                  setSecondsLeft(loopSet.totalMinutes * 60);
                }}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Form A/B Switcher, 5-Track Switcher, Employer Bar & Round Tabs ── */}
      <section
        className="career-controls-card career-no-print"
        data-tour="career-sim-nav"
        aria-label="Simulation Form, Track and Round Navigation"
      >
        {loopSet.loopForms && (
          <div className="career-pills-row">
            <span className="career-scope-pill">Zero-Overlap Exam Bank:</span>
            {(['form_a', 'form_b'] as const).map((fId) => (
              <button
                key={fId}
                type="button"
                className={`career-pill-btn${loopForm === fId ? ' is-active' : ''}`}
                onClick={() => resetArenaState(activeTrack, fId)}
              >
                {loopSet.loopForms![fId].formLabel}
              </button>
            ))}
          </div>
        )}

        <div className="career-controls-grid">
          <div className="career-field-stack">
            <span className="career-box-label" style={{ color: '#065F46' }}>
              Active Career Track (All 5 Tracks Live)
            </span>
            <div className="career-track-toggle" role="tablist">
              {ALL_TRACKS.map((tr) => (
                <button
                  key={tr}
                  type="button"
                  role="tab"
                  aria-selected={activeTrack === tr}
                  className={`career-pill-btn${activeTrack === tr ? ' is-active' : ''}`}
                  onClick={() => resetArenaState(tr, loopForm)}
                >
                  {TRACK_LABELS[tr]}
                </button>
              ))}
            </div>
          </div>

          <div className="career-field-stack">
            <label htmlFor="career-sim-bar-select">
              Target 2026 Employer Hiring Bar
            </label>
            <select
              id="career-sim-bar-select"
              className="career-select"
              value={employerBar}
              onChange={(e) =>
                setEmployerBar(e.target.value as CareerEmployerBarId)
              }
            >
              {CAREER_EMPLOYER_BAR_ORDER.map((bId) => (
                <option key={bId} value={bId}>
                  {CAREER_EMPLOYER_BAR_PROFILES[bId].shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="career-gate-header">
          <div className="career-vault-mode-row" role="tablist">
            {roundTabs.map((tab, idx) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTabIdx === idx}
                className={`career-vault-mode-btn${activeTabIdx === idx ? ' is-active' : ''}`}
                onClick={() => setActiveTabIdx(idx)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="career-pills-row">
            <button
              type="button"
              className={`career-pill-btn${inputMode === 'voice' ? ' is-active' : ''}`}
              onClick={() => setInputMode('voice')}
            >
              <Mic size={13} aria-hidden="true" />
              Voice Mic
            </button>
            <button
              type="button"
              className={`career-pill-btn${inputMode === 'typed' ? ' is-active' : ''}`}
              onClick={() => setInputMode('typed')}
            >
              <Keyboard size={13} aria-hidden="true" />
              Quiet-Lab Typed
            </button>
          </div>
        </div>
      </section>

      {/* ── Active Simulation Round Workspace ── */}
      <section
        className="career-stage-panel career-no-print"
        data-tour="career-sim-workspace"
        aria-label="Active Hiring Loop Round Workspace"
      >
        {audioError && (
          <div className="career-review-note is-miss">
            {audioError}{' '}
            {lastFailedBlob && !isTranscribing && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => uploadBlob(lastFailedBlob, recTarget)}
              >
                Retry Upload
              </button>
            )}
          </div>
        )}

        {/* Full-Loop Round 1: Cold-Camera */}
        {fullPack && activeTabIdx === 0 && (
          <div className="career-debrief-stack">
            <div className="career-pills-row">
              <span className="career-chip is-gold">
                Round 1 · HireVue 30s Scratchpad -&gt; 90s Cold-Camera Screen
              </span>
              <span className="career-scope-pill">
                {fullPack.round1ColdCamera.companyContextLabel}
              </span>
            </div>
            <h2 className="career-stage-heading">
              {fullPack.round1ColdCamera.screenQuestion}
            </h2>
            <p className="career-subtitle">
              Target Cue: {fullPack.round1ColdCamera.answerFirstTargetCue}
            </p>

            {savedStoryVaultList.length > 0 && (
              <div className="career-vault-selector-strip">
                <div className="career-pills-row">
                  <span className="career-scope-pill">
                    Your 6-Story Vault Cues (Use a Distinct Story in Round 1 vs.
                    Round 2):
                  </span>
                  {savedStoryVaultList.map((vc) => (
                    <span key={vc.archetypeSlot} className="career-chip">
                      {CAREER_STORY_ARCHETYPE_META[vc.archetypeSlot].shortTag}:{' '}
                      {(vc.storyTitle || 'Saved Story').slice(0, 26)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="career-scratchpad-grid">
              {(['Situation', 'Personal "I" Action', 'Quantified Result'] as const).map(
                (label, idx) => (
                  <div key={label} className="career-field-stack">
                    <label htmlFor={`arena-r1-bullet-${idx}`}>
                      30s Bullet {idx + 1}: {label}
                    </label>
                    <input
                      id={`arena-r1-bullet-${idx}`}
                      className="career-input"
                      placeholder={
                        fullPack.round1ColdCamera.scratchpadStarterHints[idx]
                      }
                      value={r1Bullets[idx]}
                      onChange={(e) =>
                        setR1Bullets((prev) => {
                          const next: [string, string, string] = [...prev];
                          next[idx] = e.target.value;
                          return next;
                        })
                      }
                    />
                  </div>
                )
              )}
            </div>

            <div className="career-pills-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setR1PrepLeft(30);
                  setR1PrepRunning(true);
                }}
              >
                <Clock size={14} aria-hidden="true" />
                {r1PrepRunning
                  ? `30s Prep Countdown: ${r1PrepLeft}s`
                  : 'Start 30s Prep Timer'}
              </button>
              {inputMode === 'voice' && (
                <button
                  type="button"
                  className={`btn btn-sm ${isRecording && recTarget === 'round1' ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isTranscribing}
                  onClick={() => handleToggleMic('round1')}
                >
                  {isRecording && recTarget === 'round1' ? (
                    <>
                      <Square size={13} aria-hidden="true" />
                      Stop ({recSec}s)
                    </>
                  ) : (
                    <>
                      <Mic size={13} aria-hidden="true" />
                      Record Cold-Camera Answer
                    </>
                  )}
                </button>
              )}
            </div>

            <textarea
              className="career-textarea"
              rows={5}
              aria-label="Round 1 cold-camera response"
              placeholder="Land your Answer-First thesis within the first 15 seconds, own personal 'I' decisions, and close cleanly before 110s..."
              value={r1Text}
              onChange={(e) => setR1Text(e.target.value)}
            />
          </div>
        )}

        {/* Live 3-Layer Skeptical Panel (Round 2 on Full Loop OR Full c8-m5 PEI Grill) */}
        {activePanelCard &&
          ((fullPack && activeTabIdx === 1) || Boolean(loopSet.peiGrillByTrack)) && (
            <div className="career-debrief-stack">
              <div className="career-gate-header">
                <div className="career-pills-row">
                  <span className="career-chip is-gold">
                    3-Layer Skeptical Panel · {activePanelCard.interviewerName}
                  </span>
                  <span className="career-scope-pill">
                    Slots Verified: {probingState.satisfiedSlotIds.length}/4 ·
                    Credibility: {Math.round(probingState.credibility * 100)}%
                  </span>
                </div>
                <div className="career-pills-row">
                  <button
                    type="button"
                    className={`career-pill-btn${panelMode === 'adaptive_ai' ? ' is-active' : ''}`}
                    onClick={() => setPanelMode('adaptive_ai')}
                  >
                    <Activity size={13} aria-hidden="true" />
                    Adaptive AI Panelist
                  </button>
                  <button
                    type="button"
                    className={`career-pill-btn${panelMode === 'peer_coop' ? ' is-active' : ''}`}
                    onClick={() => setPanelMode('peer_coop')}
                  >
                    <Users size={13} aria-hidden="true" />
                    2-Up Peer Panel Co-Op
                  </button>
                </div>
              </div>

              <h2 className="career-stage-heading">
                {activePanelCard.interviewerRoleTitle}
              </h2>

              {savedStoryVaultList.length > 0 && (
                <div className="career-vault-selector-strip">
                  <div className="career-pills-row">
                    <span className="career-scope-pill">
                      6-Story Vault Breadth Reminder (Pick a Fresh Story Not
                      Used in Round 1):
                    </span>
                    {savedStoryVaultList.map((vc) => (
                      <span key={vc.archetypeSlot} className="career-chip">
                        {CAREER_STORY_ARCHETYPE_META[vc.archetypeSlot].shortTag}
                        : {(vc.storyTitle || 'Saved Story').slice(0, 26)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {panelMode === 'peer_coop' && (
                <div className="career-secret-brief-box">
                  <div className="career-box-label" style={{ color: '#78350F' }}>
                    <ArrowLeftRight size={13} aria-hidden="true" /> Hidden Peer
                    Bar-Raiser Secret Brief (Partner Seat Only)
                  </div>
                  <p className="career-rule-text">
                    {activePanelCard.peerCoopInterviewerSecretBrief}
                  </p>
                </div>
              )}

              <div className="career-slots-grid">
                {activePanelCard.evidenceSlots.map((slot) => {
                  const done = probingState.satisfiedSlotIds.includes(
                    slot.slotId
                  );
                  return (
                    <div
                      key={slot.slotId}
                      className={`career-slot-pill-card${done ? ' is-satisfied' : ''}`}
                    >
                      <div className="career-slot-pill-head">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{slot.slotLabel}</span>
                      </div>
                      <span className="career-slot-status-text">
                        {done ? 'Evidence Locked' : 'Pending Probe'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="career-dialogue-stream">
                {panelMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`career-chat-bubble ${msg.speaker === 'interviewer' ? 'is-interviewer' : 'is-candidate'}`}
                  >
                    <div className="career-chat-meta">
                      <strong>
                        {msg.speaker === 'interviewer'
                          ? activePanelCard.interviewerName
                          : `${studentFirstName} (Candidate)`}
                      </strong>
                      {msg.cue && (
                        <span className="career-chat-cue">{msg.cue}</span>
                      )}
                    </div>
                    <p className="career-rule-text">{msg.text}</p>
                  </div>
                ))}
              </div>

              <div className="career-pills-row">
                {inputMode === 'voice' && (
                  <button
                    type="button"
                    className={`btn btn-sm ${isRecording && recTarget === 'round2' ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={isTranscribing}
                    onClick={() => handleToggleMic('round2')}
                  >
                    {isRecording && recTarget === 'round2' ? (
                      <>
                        <Square size={13} aria-hidden="true" />
                        Stop ({recSec}s)
                      </>
                    ) : (
                      <>
                        <Mic size={13} aria-hidden="true" />
                        Record Panel Turn
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      panelMessages[panelMessages.length - 1]?.text ??
                        activePanelCard.openingQuestion,
                      0.96,
                      activePanelCard.interviewerGender === 'male'
                        ? 'daniel'
                        : 'diana'
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Replay Interviewer Question
                </button>
              </div>

              <textarea
                className="career-textarea"
                rows={4}
                aria-label="Live panel response turn"
                placeholder="Respond directly in first-person 'I' voice naming your personal decision, rejected option, and quantified delta..."
                value={panelDraft}
                onChange={(e) => setPanelDraft(e.target.value)}
              />

              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={panelDraft.trim().length < 6 || isSendingTurn}
                  onClick={handleSendPanelTurn}
                >
                  {isSendingTurn ? (
                    <Loader2
                      size={14}
                      className="career-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send size={14} aria-hidden="true" />
                  )}
                  Send Turn &amp; Receive Next Skeptical Probe
                </button>
              </div>
            </div>
          )}

        {/* Full-Loop Round 3: Technical / Case Scope-Clarifier & Trade-Off */}
        {fullPack && activeTabIdx === 2 && (
          <div className="career-debrief-stack">
            <div className="career-pills-row">
              <span className="career-chip is-gold">
                Round 3 · Scope-Clarifier Gate &amp; 10x Trade-Off Defense
              </span>
              <span className="career-scope-pill">
                {fullPack.round3TechnicalTradeoff.roleScenarioTitle}
              </span>
            </div>
            <h2 className="career-stage-heading">
              {fullPack.round3TechnicalTradeoff.ambiguousProblemBrief}
            </h2>

            <div className="career-clarifier-gate-card">
              <span className="career-box-label" style={{ color: '#065F46' }}>
                Phase 1 · Select 2–3 High-Leverage Clarifying Questions First
              </span>
              <div className="career-options-stack">
                {fullPack.round3TechnicalTradeoff.clarifyingOptions.map(
                  (opt) => {
                    const picked = r3Clarifiers.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`career-option-btn${r3ClarifiersAsked && picked ? (opt.isHighLeverage ? ' is-correct' : ' is-wrong') : picked ? ' is-selected' : ''}`}
                        onClick={() =>
                          setR3Clarifiers((prev) =>
                            prev.includes(opt.id)
                              ? prev.filter((x) => x !== opt.id)
                              : prev.length < 3
                                ? [...prev, opt.id]
                                : prev
                          )
                        }
                      >
                        <span className="career-clarifier-q-row">
                          <HelpCircle size={14} aria-hidden="true" />
                          <span>{opt.questionText}</span>
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={r3Clarifiers.length === 0}
                  onClick={() => setR3ClarifiersAsked(true)}
                >
                  <Unlock size={14} aria-hidden="true" />
                  Unlock Hidden Constraints ({r3Clarifiers.length})
                </button>
              </div>
              {r3ClarifiersAsked && (
                <div className="career-constraint-reveals">
                  {fullPack.round3TechnicalTradeoff.clarifyingOptions
                    .filter((o) => r3Clarifiers.includes(o.id))
                    .map((o) => (
                      <div
                        key={o.id}
                        className={`career-constraint-box${o.isHighLeverage ? ' is-unlocked' : ' is-trap'}`}
                      >
                        <p className="career-rule-text">
                          {o.unlockedConstraintReveal}
                        </p>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="career-pills-row">
              {inputMode === 'voice' && (
                <button
                  type="button"
                  className={`btn btn-sm ${isRecording && recTarget === 'round3' ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isTranscribing}
                  onClick={() => handleToggleMic('round3')}
                >
                  {isRecording && recTarget === 'round3' ? (
                    <>
                      <Square size={13} aria-hidden="true" />
                      Stop ({recSec}s)
                    </>
                  ) : (
                    <>
                      <Mic size={13} aria-hidden="true" />
                      Record Trade-Off Defense
                    </>
                  )}
                </button>
              )}
            </div>

            <textarea
              className="career-textarea"
              rows={5}
              aria-label="Round 3 trade-off defense"
              placeholder="Compare Option A vs. Option B explicitly, name the accepted downside, and state what breaks first at 10x scale plus your flip threshold..."
              value={r3Text}
              onChange={(e) => setR3Text(e.target.value)}
            />
          </div>
        )}

        {/* Full-Loop Round 4: Workplace Authority / Offer Counter-Anchoring */}
        {fullPack && activeTabIdx === 3 && (
          <div className="career-debrief-stack">
            <div className="career-pills-row">
              <span className="career-chip is-gold">
                Round 4 ·{' '}
                {fullPack.round4WorkplaceAuthority.workplaceContextTitle}
              </span>
            </div>
            <div className="career-chat-bubble is-interviewer">
              <div className="career-chat-meta">
                <strong>
                  {fullPack.round4WorkplaceAuthority.stakeholderPersonaName} (
                  {fullPack.round4WorkplaceAuthority.stakeholderRoleLabel})
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      fullPack.round4WorkplaceAuthority
                        .incomingStakeholderTrigger,
                      0.97,
                      fullPack.round4WorkplaceAuthority.stakeholderGender ===
                        'male'
                        ? 'daniel'
                        : 'diana'
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Play Trigger
                </button>
              </div>
              <p className="career-quote-text">
                {fullPack.round4WorkplaceAuthority.incomingStakeholderTrigger}
              </p>
            </div>

            <div className="career-pills-row">
              {inputMode === 'voice' && (
                <button
                  type="button"
                  className={`btn btn-sm ${isRecording && recTarget === 'round4-t1' ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isTranscribing}
                  onClick={() => handleToggleMic('round4-t1')}
                >
                  {isRecording && recTarget === 'round4-t1' ? (
                    <>
                      <Square size={13} aria-hidden="true" />
                      Stop ({recSec}s)
                    </>
                  ) : (
                    <>
                      <Mic size={13} aria-hidden="true" />
                      Record Turn 1
                    </>
                  )}
                </button>
              )}
            </div>

            <textarea
              className="career-textarea"
              rows={4}
              aria-label="Round 4 Turn 1 workplace response"
              placeholder="Lead with BLUF Status Colour or Market Counter-Anchor — zero diary bloat or pre-apologies..."
              value={r4Turn1}
              onChange={(e) => setR4Turn1(e.target.value)}
            />

            {!r4Turn2Unlocked ? (
              <div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={r4Turn1.trim().length < 12}
                  onClick={() => setR4Turn2Unlocked(true)}
                >
                  Reveal Turn 2 Stakeholder Pushback
                </button>
              </div>
            ) : (
              <>
                <div className="career-chat-bubble is-interviewer">
                  <div className="career-chat-meta">
                    <strong>
                      Turn 2 Pushback ·{' '}
                      {fullPack.round4WorkplaceAuthority.stakeholderPersonaName}
                    </strong>
                  </div>
                  <p className="career-quote-text">
                    {
                      fullPack.round4WorkplaceAuthority
                        .stakeholderPushbackFollowUp
                    }
                  </p>
                </div>
                <textarea
                  className="career-textarea"
                  rows={4}
                  aria-label="Round 4 Turn 2 boundary hold"
                  placeholder="Hold your boundary or value anchor calmly with Option A/B or creative non-base levers..."
                  value={r4Turn2}
                  onChange={(e) => setR4Turn2(e.target.value)}
                />
              </>
            )}

            {/* Closing 5m Reverse Question for the Hiring Panel (Gap I3) */}
            <div className="career-check-card">
              <div className="career-field-stack">
                <label htmlFor="career-arena-reverse-qa">
                  Closing 5m: Your Reverse Question for the Hiring Panel
                  (Optional / Scored on Debrief)
                </label>
                <textarea
                  id="career-arena-reverse-qa"
                  className="career-textarea"
                  rows={2}
                  autoComplete="off"
                  placeholder="e.g., What distinguishes a strong hire in the first 90 days, and what is the biggest scaling bottleneck your team faces this quarter?"
                  value={reverseQuestionText}
                  onChange={(e) => setReverseQuestionText(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* c8-m4: HireVue 3-Question Cold-Camera Blitz */}
        {blitzPackets && (
          <div className="career-debrief-stack">
            <span className="career-chip is-gold">
              Question {activeTabIdx + 1} of 3 ·{' '}
              {blitzPackets[activeTabIdx]!.companyContextLabel}
            </span>
            <h2 className="career-stage-heading">
              {blitzPackets[activeTabIdx]!.screenQuestion}
            </h2>
            <p className="career-subtitle">
              Target Cue: {blitzPackets[activeTabIdx]!.answerFirstTargetCue}
            </p>
            {inputMode === 'voice' && (
              <div>
                <button
                  type="button"
                  className={`btn btn-sm ${isRecording && recTarget === `blitz-${activeTabIdx}` ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isTranscribing}
                  onClick={() => handleToggleMic(`blitz-${activeTabIdx}`)}
                >
                  {isRecording && recTarget === `blitz-${activeTabIdx}` ? (
                    <>
                      <Square size={13} aria-hidden="true" />
                      Stop ({recSec}s)
                    </>
                  ) : (
                    <>
                      <Mic size={13} aria-hidden="true" />
                      Record Question {activeTabIdx + 1}
                    </>
                  )}
                </button>
              </div>
            )}
            <textarea
              className="career-textarea"
              rows={5}
              aria-label={`Cold-camera blitz question ${activeTabIdx + 1}`}
              placeholder="State your thesis inside the opening 15 seconds and land your quantified Result cleanly under 100s..."
              value={blitzTexts[activeTabIdx]}
              onChange={(e) =>
                setBlitzTexts((prev) => {
                  const next: [string, string, string] = [...prev];
                  next[activeTabIdx] = e.target.value;
                  return next;
                })
              }
            />
          </div>
        )}

        {/* c8-m6: Workplace Escalation & Scope Pushback Gauntlet */}
        {gauntletPack && (
          <div className="career-debrief-stack">
            {(() => {
              const activePkt =
                activeTabIdx === 0
                  ? gauntletPack.roundAStandupOrEscalation
                  : gauntletPack.roundBPushbackOrOffer;
              const t1Val = activeTabIdx === 0 ? gauntletAT1 : gauntletBT1;
              const t2Val = activeTabIdx === 0 ? gauntletAT2 : gauntletBT2;
              const setT1 =
                activeTabIdx === 0 ? setGauntletAT1 : setGauntletBT1;
              const setT2 =
                activeTabIdx === 0 ? setGauntletAT2 : setGauntletBT2;
              return (
                <>
                  <span className="career-chip is-gold">
                    {activePkt.workplaceContextTitle}
                  </span>
                  <div className="career-chat-bubble is-interviewer">
                    <div className="career-chat-meta">
                      <strong>
                        {activePkt.stakeholderPersonaName} (
                        {activePkt.stakeholderRoleLabel})
                      </strong>
                    </div>
                    <p className="career-quote-text">
                      {activePkt.incomingStakeholderTrigger}
                    </p>
                  </div>
                  <textarea
                    className="career-textarea"
                    rows={4}
                    aria-label="Gauntlet Turn 1 response"
                    placeholder="Turn 1: Lead with Risk/Status or Capacity Trade-Off + Tested Options..."
                    value={t1Val}
                    onChange={(e) => setT1(e.target.value)}
                  />
                  <div className="career-chat-bubble is-interviewer">
                    <div className="career-chat-meta">
                      <strong>
                        Turn 2 Pushback · {activePkt.stakeholderPersonaName}
                      </strong>
                    </div>
                    <p className="career-quote-text">
                      {activePkt.stakeholderPushbackFollowUp}
                    </p>
                  </div>
                  <textarea
                    className="career-textarea"
                    rows={4}
                    aria-label="Gauntlet Turn 2 boundary hold"
                    placeholder="Turn 2: Hold integrity/scope boundary calmly without apologizing or folding..."
                    value={t2Val}
                    onChange={(e) => setT2(e.target.value)}
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* Master Submit Bar */}
        <div className="career-footer-nav">
          <div className="career-pills-row">
            {activeTabIdx > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveTabIdx((i) => Math.max(0, i - 1))}
              >
                Previous Round
              </button>
            )}
            {activeTabIdx < roundTabs.length - 1 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setActiveTabIdx((i) => Math.min(roundTabs.length - 1, i + 1))
                }
              >
                Next Round
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={isScoring}
            onClick={handleSubmitFullSimulation}
          >
            {isScoring ? (
              <Loader2 size={15} className="career-spin" aria-hidden="true" />
            ) : (
              <Sparkles size={15} aria-hidden="true" />
            )}
            Score Simulation &amp; Generate Hiring-Committee Debrief
          </button>
        </div>
      </section>

      {/* ── Printable Hiring-Committee Debrief Packet & Stamina Telemetry ── */}
      <section
        className="career-checker-card"
        data-tour="career-sim-scorecard"
        aria-label="Hiring Committee Debrief Packet and Attempt History"
      >
        <div className="career-gate-header">
          <div>
            <h2 className="career-section-title">
              Hiring-Committee Debrief Packet &amp; Stamina Telemetry
            </h2>
            <p className="career-subtitle">
              Evaluated on {CAREER_EMPLOYER_BAR_PROFILES[employerBar].fullName}
              . Missed Error-Genome habits automatically schedule into C8-M1
              Spaced Vault.
            </p>
          </div>
          {scoreResult && (
            <button
              type="button"
              className="btn btn-secondary btn-sm career-no-print"
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden="true" />
              Print Committee Debrief PDF
            </button>
          )}
        </div>

        {scoreResult ? (
          <div className="career-debrief-stack">
            <div
              className={`career-verdict-banner${scoreResult.hirePassed ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                {scoreResult.hirePassed ? (
                  <CheckCircle2 size={20} aria-hidden="true" />
                ) : (
                  <ShieldAlert size={20} aria-hidden="true" />
                )}
                <span>
                  {scoreResult.committeeHeadline} ·{' '}
                  {scoreResult.overallBars.toFixed(2)} / 5.00 BARS
                  {scoreResult.nhsEquivalentOutOf3 !== null
                    ? ` (NHS ${scoreResult.nhsEquivalentOutOf3.toFixed(2)} / 3.00)`
                    : ''}
                </span>
              </div>
              <div className="career-pills-row">
                <span className="career-chip is-gold">
                  {scoreResult.loopForm === 'form_b' ? 'Form B' : 'Form A'} ·{' '}
                  {TRACK_LABELS[activeTrack]}
                </span>
                {scoreResult.vetoTriggered && (
                  <span className="career-chip is-alert">
                    Non-Compensatory Bar-Raiser Floor Veto Active
                  </span>
                )}
              </div>
            </div>

            {/* Early-vs-Late Stamina Drop-Off Telemetry */}
            {scoreResult.staminaTelemetry && (
              <div
                className={`career-stamina-card${scoreResult.staminaTelemetry.fatigueDropDetected ? ' is-fatigue' : ''}`}
              >
                <div className="career-gate-header">
                  <span className="career-box-label">
                    Early-vs-Late 45-Min Loop Stamina Telemetry
                  </span>
                  <span className="career-chip is-gold">
                    Rounds 1–2:{' '}
                    {scoreResult.staminaTelemetry.earlyRoundsMeanBars.toFixed(2)}{' '}
                    vs. Rounds 3–4:{' '}
                    {scoreResult.staminaTelemetry.lateRoundsMeanBars.toFixed(2)}
                  </span>
                </div>
                <p className="career-quote-text">
                  {scoreResult.staminaTelemetry.staminaVerdictHeadline}
                </p>
                <p className="career-rule-text">
                  {scoreResult.staminaTelemetry.coachingRecommendation}
                </p>
              </div>
            )}

            {/* Cross-Round Story Breadth & Duplicate-Reuse Telemetry (Gap I1) */}
            {scoreResult.crossRoundDuplicateReport && (
              <div
                className={`career-breadth-card${scoreResult.crossRoundDuplicateReport.duplicateStoryDetected ? ' is-duplicate' : ''}`}
              >
                <div className="career-gate-header">
                  <span className="career-box-label">
                    Cross-Round Story Breadth &amp; Duplicate-Reuse Forensics
                  </span>
                  <span
                    className={`career-chip${scoreResult.crossRoundDuplicateReport.duplicateStoryDetected ? ' is-alert' : ''}`}
                  >
                    {scoreResult.crossRoundDuplicateReport.duplicateStoryDetected
                      ? `Duplicate Story Penalty (-${scoreResult.crossRoundDuplicateReport.penaltyBars.toFixed(2)} BARS)`
                      : 'Distinct Stories Verified Across Rounds'}
                  </span>
                </div>
                <p className="career-rule-text">
                  {scoreResult.crossRoundDuplicateReport.committeeWarning ??
                    'Clean story diversity across rounds — your debrief packet presents independent evidence rather than repeating a single episode.'}
                </p>
              </div>
            )}

            {/* Final-5-Minute Reverse Q&A Signal (Gap I3) */}
            {scoreResult.reverseQaEvaluation && (
              <div className="career-check-card">
                <div className="career-gate-header">
                  <span className="career-box-label" style={{ color: '#065F46' }}>
                    Final-5-Minute Reverse Interviewing Q&amp;A Signal
                  </span>
                  <span
                    className={`career-chip${scoreResult.reverseQaEvaluation.passed ? '' : ' is-alert'}`}
                  >
                    {scoreResult.reverseQaEvaluation.reverseQaBars.toFixed(2)} /
                    5.00 BARS ·{' '}
                    {scoreResult.reverseQaEvaluation.passed
                      ? 'Executive Inquiry'
                      : 'Upgrade Question'}
                  </span>
                </div>
                <p className="career-rule-text">
                  {scoreResult.reverseQaEvaluation.coachingFeedback[0]}
                </p>
                {scoreResult.reverseQaEvaluation.upgradeSuggestions[0] && (
                  <p className="career-card-summary">
                    {scoreResult.reverseQaEvaluation.upgradeSuggestions[0]}
                  </p>
                )}
              </div>
            )}

            {/* 5 BARS Dimensions */}
            <div className="career-bars-grid">
              {CAREER_BARS_DIMENSION_KEYS.map((dim) => (
                <div key={dim} className="career-bars-cell">
                  <div className="career-bars-cell-head">
                    <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                    <strong>
                      {scoreResult.dimensionScores[dim].toFixed(2)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>

            {/* Per-Round Breakdown */}
            <div className="career-rounds-summary-grid">
              {scoreResult.roundSummaries.map((rs) => (
                <div key={rs.roundKey} className="career-check-card">
                  <div className="career-bars-cell-head">
                    <strong>{rs.roundLabel}</strong>
                    <span
                      className={`career-chip${rs.passed ? '' : ' is-alert'}`}
                    >
                      {rs.overallBars.toFixed(2)} BARS
                    </span>
                  </div>
                  <p className="career-card-summary">{rs.headlineNote}</p>
                </div>
              ))}
            </div>

            {scoreResult.queuedErrorGenomeIds.length > 0 && (
              <div className="career-shared-note career-no-print">
                <Award size={15} aria-hidden="true" />
                <span>
                  Queued {scoreResult.queuedErrorGenomeIds.length} Error-Genome
                  habit(s) into your 1d-&gt;14d Spaced Vault:{' '}
                  <strong>{scoreResult.queuedErrorGenomeIds.join(', ')}</strong>
                </span>
                <Link
                  href={`/career/simulations/c8-m1?track=${activeTrack}`}
                  className="btn btn-secondary btn-sm"
                >
                  Open C8-M1 Vault
                </Link>
              </div>
            )}
          </div>
        ) : (
          <p className="career-subtitle">
            Complete your active rounds above and click{' '}
            <strong>Score Simulation &amp; Generate Hiring-Committee Debrief</strong>{' '}
            to unlock your printable BARS / NHS scorecard and stamina analysis.
          </p>
        )}

        {recentAttempts.length > 0 && (
          <div className="career-attempts-strip">
            <span className="career-box-label" style={{ color: '#065F46' }}>
              Recent Saved Simulation Attempts ({recentAttempts.length})
            </span>
            <div className="career-pills-row">
              {recentAttempts.slice(0, 5).map((att) => (
                <span
                  key={att.id}
                  className={`career-chip${att.hirePassed ? '' : ' is-alert'}`}
                >
                  {att.slotId.toUpperCase()}
                  {att.loopForm ? ` (${att.loopForm === 'form_b' ? 'B' : 'A'})` : ''}
                  : {att.overallBars.toFixed(2)} BARS ·{' '}
                  {att.hirePassed ? 'Hire' : 'Revise'}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
