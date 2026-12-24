'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Unlock,
  Users,
  Volume2,
} from 'lucide-react';
import { NetworkedCoopRoomBar } from '@/components/features/speaking/NetworkedCoopRoomBar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { submitCareerPanelProbingMasteryAction } from '@/lib/career/actions';
import {
  advanceCareerInterviewerState,
  buildDeterministicInterviewerFollowUp,
  createInitialCareerProbingState,
} from '@/lib/career/interviewer-probing-engine';
import {
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
  CAREER_STORY_ARCHETYPE_META,
  CAREER_STORY_ARCHETYPE_ORDER,
} from '@/lib/career/rubric-math';
import { evaluatePersonalStoryVaultAlignment } from '@/lib/career/story-vault-pitch-evaluator';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { WhisperAcousticTelemetry } from '@/lib/speaking/helpers';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerBarsDimensionId,
  CareerEmployerBarId,
  CareerExperienceTier,
  CareerLivePanelProbingStudioStage,
  CareerPanelEvaluationResult,
  CareerPanelTurnSubmission,
  CareerProbingSessionState,
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard,
  CareerTrackId,
} from '@/types/career';

interface CareerLivePanelProbingStudioProps {
  lessonId: string;
  studio: CareerLivePanelProbingStudioStage;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  experienceTier?: CareerExperienceTier;
  storyVault?: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

type PanelInteractionMode = 'adaptive_ai' | 'peer_coop';

interface PanelDialogueMessage {
  id: string;
  speaker: 'interviewer' | 'candidate';
  text: string;
  cue?: string;
  turnIndex?: number;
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

const PEER_BARS_CHECKLIST = [
  {
    id: 'peer-i-agency',
    label: 'Isolated personal "I" decisions cleanly without hiding behind "we"',
  },
  {
    id: 'peer-tradeoff',
    label: 'Defended one rejected alternative ("Why X over Y") calmly under interruption',
  },
  {
    id: 'peer-metric',
    label: 'Named an honest baseline-to-outcome metric (or [VERIFY METRIC])',
  },
  {
    id: 'peer-reflection',
    label: 'Demonstrated stakeholder empathy, candour, or STARR/SBAR discipline',
  },
  {
    id: 'peer-pace',
    label: 'Held calm 125–155 WPM executive tone with zero deferential apology',
  },
] as const;

export function CareerLivePanelProbingStudio({
  lessonId,
  studio,
  initialTrack,
  targetEmployerBar,
  experienceTier = 'early_career',
  storyVault,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: CareerLivePanelProbingStudioProps) {
  const { showToast } = useToast();

  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(initialTrack);
  const [panelMode, setPanelMode] = useState<PanelInteractionMode>(
    lessonId === 'c4-l8' ? 'peer_coop' : 'adaptive_ai'
  );
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');

  // 2-Up Peer Co-Op seat & hidden Bar-Raiser probe card state
  const [coopChannel, setCoopChannel] = useState<'same_pc' | 'two_laptop'>(
    'same_pc'
  );
  const [peerSeat, setPeerSeat] = useState<'candidate' | 'panelist'>(
    'candidate'
  );
  const [showSecretBrief, setShowSecretBrief] = useState(false);
  const [peerCheckedIds, setPeerCheckedIds] = useState<string[]>([]);

  const card = studio.tracks[activeTrack];
  const interviewerVoice =
    card.interviewerGender === 'male' ? 'daniel' : 'diana';

  // Live Adaptive Probing State Machine
  const [probingState, setProbingState] = useState<CareerProbingSessionState>(
    () => createInitialCareerProbingState(studio.tracks[initialTrack])
  );
  const [messages, setMessages] = useState<PanelDialogueMessage[]>(() => [
    {
      id: 'open-1',
      speaker: 'interviewer',
      text: studio.tracks[initialTrack].openingQuestion,
      cue: `[${studio.tracks[initialTrack].interviewerName} · ${studio.tracks[initialTrack].interviewerRoleTitle}]`,
    },
  ]);
  const [submittedTurns, setSubmittedTurns] = useState<
    CareerPanelTurnSubmission[]
  >([]);
  const [draftTurnText, setDraftTurnText] = useState('');
  const [draftDurationSec, setDraftDurationSec] = useState<number>(30);
  const [loopWrappedUp, setLoopWrappedUp] = useState(false);
  const [showModelBenchmarks, setShowModelBenchmarks] = useState(false);

  // Voice recording + upload state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSendingTurn, setIsSendingTurn] = useState(false);
  const [isGradingLoop, setIsGradingLoop] = useState(false);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [evaluation, setEvaluation] =
    useState<CareerPanelEvaluationResult | null>(null);
  const [stagePassed, setStagePassed] = useState(false);
  const [capturedAcoustic, setCapturedAcoustic] =
    useState<WhisperAcousticTelemetry | undefined>(undefined);
  const [selectedVaultSlot, setSelectedVaultSlot] = useState<
    CareerStoryArchetypeSlot | 'scenario_brief'
  >('scenario_brief');

  const savedVaultCards = useMemo(() => {
    if (!storyVault) return [];
    return CAREER_STORY_ARCHETYPE_ORDER.map((k) => storyVault[k]).filter(
      (c): c is CareerStoryVaultCard =>
        Boolean(
          c &&
            (c.storyTitle.trim().length > 0 ||
              c.personalIActions.trim().length > 0)
        )
    );
  }, [storyVault]);

  const activeVaultCard =
    selectedVaultSlot !== 'scenario_brief' && storyVault
      ? storyVault[selectedVaultSlot]
      : null;

  const vaultAlignment = useMemo(() => {
    if (!evaluation || !activeVaultCard || submittedTurns.length === 0) {
      return null;
    }
    const combined = submittedTurns.map((t) => t.transcript).join(' ');
    return evaluatePersonalStoryVaultAlignment(combined, activeVaultCard);
  }, [evaluation, activeVaultCard, submittedTurns]);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsub();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const resetForTrack = (nextTrack: CareerTrackId) => {
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const nextCard = studio.tracks[nextTrack];
    setActiveTrack(nextTrack);
    setProbingState(createInitialCareerProbingState(nextCard));
    setMessages([
      {
        id: `open-${nextTrack}`,
        speaker: 'interviewer',
        text: nextCard.openingQuestion,
        cue: `[${nextCard.interviewerName} · ${nextCard.interviewerRoleTitle}]`,
      },
    ]);
    setSubmittedTurns([]);
    setDraftTurnText('');
    setDraftDurationSec(30);
    setLoopWrappedUp(false);
    setIsRecording(false);
    setRecordingSec(0);
    setAudioError(null);
    setLastFailedBlob(null);
    setEvaluation(null);
    setShowModelBenchmarks(false);
  };

  const uploadRecordingBlob = async (recorded: RecordedAudioResult) => {
    setIsTranscribing(true);
    setAudioError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([recorded.blob], `career-panel-turn.${ext}`, {
        type: recorded.mimeType || 'audio/webm',
      });
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('clientDurationSec', String(recorded.durationSec));
      if (recorded.vadTelemetry) {
        formData.append(
          'vadPhonationRatio',
          String(recorded.vadTelemetry.phonationRatio)
        );
      }

      const res = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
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
            'Could not transcribe your voice turn. Retry upload or type in Quiet-Lab mode.',
        });
        setAudioError(resolved.message);
        setLastFailedBlob(recorded);
        return;
      }

      const data = (await res.json()) as {
        transcript?: string;
        verifiedDurationSec?: number;
        verifiedSpeechSec?: number;
        acousticTelemetry?: WhisperAcousticTelemetry;
      };
      const text = (data.transcript ?? '').trim();
      if (!text) {
        setAudioError(
          'No clear speech detected — verify headset mute switch or type your turn below.'
        );
        setLastFailedBlob(recorded);
        return;
      }

      setDraftTurnText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
      setDraftDurationSec(
        Math.max(
          10,
          data.verifiedDurationSec ||
            data.verifiedSpeechSec ||
            recorded.durationSec
        )
      );
      if (data.acousticTelemetry) {
        setCapturedAcoustic(data.acousticTelemetry);
      }
      setLastFailedBlob(null);
      showToast('Panel turn transcribed — review or send now.', 'success');
    } catch (error) {
      setAudioError(
        resolveNetworkCatchError(
          error,
          'Upload interrupted on slow Wi-Fi — your recording is preserved. Click Retry Upload.'
        )
      );
      setLastFailedBlob(recorded);
    } finally {
      window.clearTimeout(timeoutId);
      setIsTranscribing(false);
    }
  };

  const handleToggleRecording = async () => {
    stopSpeechPlayback();
    setAudioError(null);

    if (isRecording) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setMicLevel(0);
      try {
        const recorded = await recorderRef.current?.stop();
        if (recorded && recorded.blob.size > 0) {
          await uploadRecordingBlob(recorded);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }

    try {
      setRecordingSec(0);
      await recorderRef.current.start({
        onLevels: (frame) => setMicLevel(frame.volume),
      });
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  const handleSendCandidateTurn = async () => {
    const cleanText = draftTurnText.trim();
    if (cleanText.length < 6 || isSendingTurn) return;

    stopSpeechPlayback();
    setIsSendingTurn(true);
    const nextTurnIndex = submittedTurns.length + 1;
    const durationSec = Math.max(
      8,
      inputMode === 'voice'
        ? draftDurationSec
        : Math.round((cleanText.split(/\s+/).length / 138) * 60)
    );

    const newTurn: CareerPanelTurnSubmission = {
      turnIndex: nextTurnIndex,
      transcript: cleanText,
      durationSec,
      inputMode,
    };

    const updatedTurns = [...submittedTurns, newTurn];
    const historyPayload = messages.map((m) => ({
      speaker: m.speaker,
      text: m.text,
    }));

    setSubmittedTurns(updatedTurns);
    setMessages((prev) => [
      ...prev,
      {
        id: `cand-${activeTrack}-${nextTurnIndex}`,
        speaker: 'candidate',
        text: cleanText,
        turnIndex: nextTurnIndex,
      },
    ]);
    setDraftTurnText('');

    try {
      const res = await fetch('/api/career/interviewer-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonOrSlotId: lessonId,
          track: activeTrack,
          currentState: probingState,
          conversationHistory: historyPayload,
          candidateTranscript: cleanText,
          durationSec,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          interviewerReply: string;
          panelCue: string;
          shouldWrapUp: boolean;
          nextState: CareerProbingSessionState;
        };
        setProbingState(data.nextState);
        setMessages((prev) => [
          ...prev,
          {
            id: `int-${activeTrack}-${nextTurnIndex}`,
            speaker: 'interviewer',
            text: data.interviewerReply,
            cue: data.panelCue,
          },
        ]);
        if (data.shouldWrapUp || updatedTurns.length >= 5) {
          setLoopWrappedUp(true);
        }
        speakEnglishText(data.interviewerReply, 0.96, interviewerVoice);
        return;
      }

      throw new Error('Fallback to deterministic panelist.');
    } catch {
      const local = advanceCareerInterviewerState({
        card,
        prevState: probingState,
        candidateTranscript: cleanText,
        durationSec,
      });
      const followUp = buildDeterministicInterviewerFollowUp({
        card,
        nextState: local.nextState,
        lastCandidateTranscript: cleanText,
        targetSlot: local.targetSlot,
      });
      setProbingState(local.nextState);
      setMessages((prev) => [
        ...prev,
        {
          id: `int-fb-${activeTrack}-${nextTurnIndex}`,
          speaker: 'interviewer',
          text: followUp.interviewerReply,
          cue: followUp.panelCue,
        },
      ]);
      if (followUp.shouldWrapUp || updatedTurns.length >= 5) {
        setLoopWrappedUp(true);
      }
      speakEnglishText(followUp.interviewerReply, 0.96, interviewerVoice);
    } finally {
      setIsSendingTurn(false);
    }
  };

  const handleGradeFullLoop = async () => {
    if (submittedTurns.length === 0) {
      showToast('Submit at least one panel response before grading.', 'warn');
      return;
    }
    stopSpeechPlayback();
    setIsGradingLoop(true);
    try {
      const res = await submitCareerPanelProbingMasteryAction({
        lessonId,
        track: activeTrack,
        employerBar: targetEmployerBar,
        turns: submittedTurns,
        coopModeUsed: panelMode === 'peer_coop',
        peerChecklistIds: peerCheckedIds,
        experienceTier,
        acousticTelemetry: capturedAcoustic,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not grade panel loop right now.', 'warn');
        return;
      }
      setEvaluation(res.evaluation);
      if (res.evaluation.passed) {
        setStagePassed(true);
      }
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Panel Loop Passed: ${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS!`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — inspect Credibility Trajectory below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsGradingLoop(false);
    }
  };

  // Build SVG Credibility & Skepticism Trajectory Geometry (viewBox 0 0 640 220)
  const trajectoryChart = useMemo(() => {
    const sourceState = evaluation?.replayedState ?? probingState;
    const points = [
      {
        label: 'Start',
        credibility: 0.45,
        skepticism: 0.3,
        unlockedCount: 0,
      },
      ...sourceState.trajectory.map((t) => ({
        label: `T${t.turnIndex}`,
        credibility: t.credibilityAfter,
        skepticism: t.skepticismAfter,
        unlockedCount: t.newlySatisfiedSlotIds.length,
      })),
    ];

    const leftPad = 52;
    const rightPad = 24;
    const topPad = 24;
    const bottomPad = 36;
    const plotW = 640 - leftPad - rightPad;
    const plotH = 220 - topPad - bottomPad;
    const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;

    const coords = points.map((pt, idx) => {
      const x = Math.round(leftPad + idx * stepX);
      const yCred = Math.round(topPad + (1 - pt.credibility) * plotH);
      const ySkep = Math.round(topPad + (1 - pt.skepticism) * plotH);
      return { ...pt, x, yCred, ySkep };
    });

    const credPolyline = coords.map((c) => `${c.x},${c.yCred}`).join(' ');
    const skepPolyline = coords.map((c) => `${c.x},${c.ySkep}`).join(' ');
    return { coords, credPolyline, skepPolyline };
  }, [evaluation, probingState]);

  const credibilityPct = Math.round(probingState.credibility * 100);
  const skepticismPct = Math.round(probingState.skepticism * 100);

  return (
    <section
      className="career-stage-panel"
      data-tour="career-stage-workspace"
      aria-label="Stage 4 Live 3-Layer Skeptical Panel Probing Studio"
    >
      <div className="career-pills-row">
        <span className="career-chip is-gold">
          Stage 4 · Live 3-Layer Skeptical Panel Studio
        </span>
        <span className="career-scope-pill">
          {card.panelArchetype.replace(/_/g, ' ').toUpperCase()}
        </span>
        {card.nhsExpectedBranch && (
          <span
            className={`career-chip${probingState.nhsBranchViolationDetected ? ' is-alert' : ''}`}
          >
            NHS Branch:{' '}
            {card.nhsExpectedBranch === 'abcde_sbar_acute_escalation'
              ? 'Acute ABCDE + SBAR'
              : 'Dated STARR Past Episode'}
          </span>
        )}
      </div>

      <h2 className="career-stage-heading">{studio.title}</h2>
      <p className="career-subtitle">{studio.instructions}</p>

      {/* ── Track Switcher + Mode Toggle ── */}
      <div className="career-controls-grid">
        <div className="career-control-block">
          <span className="career-control-label">
            1. Career Track Panel Scenario (5 Tracks)
          </span>
          <div className="career-track-toggle" role="group">
            {ALL_TRACKS.map((trk) => (
              <button
                key={trk}
                type="button"
                className={`career-track-btn${activeTrack === trk ? ' is-active' : ''}`}
                aria-pressed={activeTrack === trk}
                onClick={() => resetForTrack(trk)}
              >
                {TRACK_LABELS[trk]}
              </button>
            ))}
          </div>
        </div>

        <div className="career-control-block">
          <span className="career-control-label">2. Live Panel Mode</span>
          <div className="career-track-toggle" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={panelMode === 'adaptive_ai'}
              className={`career-track-btn${panelMode === 'adaptive_ai' ? ' is-active' : ''}`}
              onClick={() => setPanelMode('adaptive_ai')}
            >
              <Sparkles size={14} aria-hidden="true" />
              1-on-1 Adaptive Skeptical AI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelMode === 'peer_coop'}
              className={`career-track-btn${panelMode === 'peer_coop' ? ' is-active' : ''}`}
              onClick={() => setPanelMode('peer_coop')}
            >
              <Users size={14} aria-hidden="true" />
              2-Up Peer Panel Co-Op
            </button>
          </div>
        </div>
      </div>

      {/* ── 2-Up Peer Hiring Panel Co-Op Drawer ── */}
      {panelMode === 'peer_coop' && (
        <div className="career-coop-card">
          <div className="career-checker-head">
            <div className="career-pills-row">
              <button
                type="button"
                className={`career-track-btn${coopChannel === 'same_pc' ? ' is-active' : ''}`}
                aria-pressed={coopChannel === 'same_pc'}
                onClick={() => setCoopChannel('same_pc')}
              >
                Same-PC Pass Headset
              </button>
              <button
                type="button"
                className={`career-track-btn${coopChannel === 'two_laptop' ? ' is-active' : ''}`}
                aria-pressed={coopChannel === 'two_laptop'}
                onClick={() => setCoopChannel('two_laptop')}
              >
                2-Laptop Live Pair Code
              </button>
            </div>
          </div>

          {coopChannel === 'two_laptop' && (
            <NetworkedCoopRoomBar
              topicId={`career-${lessonId}-${activeTrack}`}
              topicTitle={`${studio.title} (${TRACK_LABELS[activeTrack]})`}
              taskCue={card.openingQuestion}
              hostRoleLabel="Candidate (Seat A)"
              partnerRoleLabel="Bar-Raiser / Panelist (Seat B)"
              draftTurnTranscript={draftTurnText}
              surface="career"
            />
          )}

          <div className="career-checker-head">
            <div className="career-pills-row">
              <span className="career-gold-crest">
                Active Seat:{' '}
                {peerSeat === 'candidate'
                  ? 'Seat A · Candidate'
                  : 'Seat B · Bar-Raiser / Panelist'}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setPeerSeat((prev) =>
                    prev === 'candidate' ? 'panelist' : 'candidate'
                  )
                }
              >
                <ArrowLeftRight size={14} aria-hidden="true" />
                Swap Seats
              </button>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#FEF3C7' }}
              onClick={() => setShowSecretBrief((prev) => !prev)}
            >
              {showSecretBrief ? (
                <EyeOff size={14} aria-hidden="true" />
              ) : (
                <Eye size={14} aria-hidden="true" />
              )}
              {showSecretBrief
                ? 'Hide Panelist Secret Brief'
                : 'Reveal Panelist Secret Probe Card'}
            </button>
          </div>

          {showSecretBrief && (
            <div className="career-secret-brief-box">
              <div className="career-box-label" style={{ color: '#FBD992' }}>
                Seat B Hidden Bar-Raiser Probe Instructions
              </div>
              <p className="career-cold-hint">
                {card.peerCoopInterviewerSecretBrief}
              </p>
              <div className="career-pills-row">
                {card.evidenceSlots.map((slot) => (
                  <span key={slot.slotId} className="career-scope-pill">
                    Probe: {slot.skepticalProbeQuestion}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="career-peer-checklist">
            <div className="career-box-label" style={{ color: '#FBD992' }}>
              Peer BARS Live Observation Checklist ({peerCheckedIds.length}/5)
            </div>
            <div className="career-peer-checks-grid">
              {PEER_BARS_CHECKLIST.map((item) => {
                const checked = peerCheckedIds.includes(item.id);
                return (
                  <label key={item.id} className="career-peer-check-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setPeerCheckedIds((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((id) => id !== item.id)
                            : [...prev, item.id]
                        )
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Live 4-Slot Evidence Saturation & Credibility HUD ── */}
      <div className="career-slot-hud">
        <div className="career-checker-head">
          <div className="career-pills-row">
            <span className="career-chip">
              <Activity size={14} aria-hidden="true" />
              Credibility: {credibilityPct}%
            </span>
            <span
              className={`career-chip${skepticismPct >= 55 ? ' is-alert' : ' is-gold'}`}
            >
              Panel Skepticism: {skepticismPct}%
            </span>
            <span className="career-scope-pill">
              Evidence Slots: {probingState.satisfiedSlotIds.length} / 4
            </span>
            {probingState.earlySaturated && (
              <span className="career-chip">
                <CheckCircle2 size={14} aria-hidden="true" />
                Early Saturation Cleared
              </span>
            )}
            {probingState.terminatedBySkepticism && (
              <span className="career-chip is-alert">
                <ShieldAlert size={14} aria-hidden="true" />
                3-Strike Skeptical Wrap-Up
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => resetForTrack(activeTrack)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Restart Panel Loop
          </button>
        </div>

        <div className="career-slots-grid">
          {card.evidenceSlots.map((slot, idx) => {
            const satisfied = probingState.satisfiedSlotIds.includes(
              slot.slotId
            );
            const isTarget = probingState.activeTargetSlotId === slot.slotId;
            return (
              <div
                key={slot.slotId}
                className={`career-slot-pill-card${satisfied ? ' is-satisfied' : isTarget ? ' is-probing' : ''}`}
              >
                <div className="career-slot-pill-head">
                  {satisfied ? (
                    <Unlock size={14} aria-hidden="true" />
                  ) : (
                    <Lock size={14} aria-hidden="true" />
                  )}
                  <span>
                    {idx + 1}. {slot.slotLabel}
                  </span>
                </div>
                <span className="career-slot-status-text">
                  {satisfied
                    ? 'Verified on scorecard'
                    : isTarget
                      ? 'Active probe target'
                      : 'Pending evidence'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Practice Mode: Scenario Brief vs. My Saved 6-Story Vault (Gap I1) ── */}
      <div className="career-vault-selector-strip">
        <div className="career-pills-row">
          <span className="career-scope-pill">
            Practice Mode: Scenario Brief vs. My Saved 6-Story Vault
          </span>
          <button
            type="button"
            className={`career-pill-btn${selectedVaultSlot === 'scenario_brief' ? ' is-active' : ''}`}
            onClick={() => setSelectedVaultSlot('scenario_brief')}
          >
            Scenario Brief
          </button>
          {savedVaultCards.map((vc) => (
            <button
              key={vc.archetypeSlot}
              type="button"
              className={`career-pill-btn${selectedVaultSlot === vc.archetypeSlot ? ' is-active' : ''}`}
              onClick={() => setSelectedVaultSlot(vc.archetypeSlot)}
            >
              {CAREER_STORY_ARCHETYPE_META[vc.archetypeSlot].shortTag}:{' '}
              {(vc.storyTitle || 'Saved Story').slice(0, 26)}
            </button>
          ))}
        </div>
        {activeVaultCard && (
          <div className="career-vault-scratchpad">
            <div className="career-box-label" style={{ color: '#065F46' }}>
              Active Personal Story Cue ·{' '}
              {activeVaultCard.storyTitle ||
                CAREER_STORY_ARCHETYPE_META[activeVaultCard.archetypeSlot].label}
            </div>
            <ul className="career-bullet-list">
              <li>
                <strong>Situation:</strong>{' '}
                {activeVaultCard.situationStakes || '—'}
              </li>
              <li>
                <strong>Personal &quot;I&quot; Actions:</strong>{' '}
                {activeVaultCard.personalIActions || '—'}
              </li>
              <li>
                <strong>Metric Result:</strong>{' '}
                {activeVaultCard.quantifiedMetricResult || '[VERIFY METRIC]'}
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* ── Live Multi-Turn Panel Dialogue Stream ── */}
      <div className="career-dialogue-stream" aria-live="polite">
        <div className="career-shared-note">
          <span>
            <strong>Candidate Prep Cue:</strong> {card.candidateContextHint}
          </span>
        </div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`career-chat-bubble ${msg.speaker === 'interviewer' ? 'is-interviewer' : 'is-candidate'}`}
          >
            <div className="career-chat-meta">
              <strong>
                {msg.speaker === 'interviewer'
                  ? `${card.interviewerName} (${card.interviewerRoleTitle})`
                  : `Your Response (Turn ${msg.turnIndex ?? 1})`}
              </strong>
              {msg.speaker === 'interviewer' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(msg.text, 0.96, interviewerVoice)
                  }
                >
                  <Volume2 size={13} aria-hidden="true" />
                  Replay Audio
                </button>
              )}
            </div>
            {msg.cue && <div className="career-chat-cue">{msg.cue}</div>}
            <p className="career-rule-text">{msg.text}</p>
          </div>
        ))}
      </div>

      {/* ── Turn Input Console (Voice Mic + Quiet-Lab Typed Fallback) ── */}
      {!loopWrappedUp && (
        <div className="career-recorder-bar">
          <div className="career-pills-row">
            <button
              type="button"
              className={`career-track-btn${inputMode === 'voice' ? ' is-active' : ''}`}
              onClick={() => setInputMode('voice')}
            >
              <Mic size={14} aria-hidden="true" />
              Voice Turn
            </button>
            <button
              type="button"
              className={`career-track-btn${inputMode === 'typed' ? ' is-active' : ''}`}
              onClick={() => setInputMode('typed')}
            >
              <Keyboard size={14} aria-hidden="true" />
              Quiet-Lab Typed Turn
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowModelBenchmarks((prev) => !prev)}
            >
              {showModelBenchmarks ? 'Hide 3-Turn Model' : 'View 3-Turn Model'}
            </button>
          </div>

          {inputMode === 'voice' && (
            <div className="career-pills-row">
              <button
                type="button"
                className={`btn ${isRecording ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                disabled={isTranscribing || isSendingTurn}
                onClick={handleToggleRecording}
              >
                {isRecording ? (
                  <>
                    <Square size={14} aria-hidden="true" />
                    Stop Voice Turn ({recordingSec}s)
                  </>
                ) : isTranscribing ? (
                  <>
                    <Loader2
                      size={14}
                      className="career-spin"
                      aria-hidden="true"
                    />
                    Transcribing...
                  </>
                ) : (
                  <>
                    <Mic size={14} aria-hidden="true" />
                    Record Panel Reply
                  </>
                )}
              </button>
              {isRecording && (
                <div
                  className="career-mic-meter"
                  aria-label="Live microphone input level"
                >
                  <div
                    className="career-mic-meter-fill"
                    style={{
                      width: `${Math.max(8, Math.round(micLevel * 100))}%`,
                    }}
                  />
                </div>
              )}
              {lastFailedBlob && !isTranscribing && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void uploadRecordingBlob(lastFailedBlob)}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Retry Upload
                </button>
              )}
            </div>
          )}

          {audioError && (
            <div className="career-review-note is-miss">{audioError}</div>
          )}

          <textarea
            className="career-textarea"
            style={{ minHeight: '100px' }}
            placeholder="Answer the interviewer’s specific follow-up directly (30–45s): isolate personal 'I' decisions, defend your rejected alternative, and cite concrete metrics..."
            value={draftTurnText}
            onChange={(event) => setDraftTurnText(event.target.value)}
          />

          <div className="career-pills-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                isSendingTurn || isTranscribing || draftTurnText.trim().length < 6
              }
              onClick={handleSendCandidateTurn}
            >
              {isSendingTurn ? (
                <Loader2 size={15} className="career-spin" aria-hidden="true" />
              ) : (
                <Send size={15} aria-hidden="true" />
              )}
              Send Turn #{submittedTurns.length + 1} to Panelist
            </button>
            {submittedTurns.length >= 1 && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isGradingLoop}
                onClick={handleGradeFullLoop}
              >
                {isGradingLoop ? (
                  <Loader2
                    size={15}
                    className="career-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Award size={15} aria-hidden="true" />
                )}
                Finish &amp; Score Hiring-Committee Debrief
              </button>
            )}
          </div>
        </div>
      )}

      {loopWrappedUp && !evaluation && (
        <div className="career-verdict-banner">
          <div className="career-verdict-headline">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              Panel Loop Concluded ({submittedTurns.length} turns) — Generate
              Your BARS &amp; Credibility Trajectory Debrief
            </span>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isGradingLoop}
              onClick={handleGradeFullLoop}
            >
              {isGradingLoop ? (
                <Loader2 size={15} className="career-spin" aria-hidden="true" />
              ) : (
                <Award size={15} aria-hidden="true" />
              )}
              Generate Hiring-Committee Scorecard
            </button>
          </div>
        </div>
      )}

      {showModelBenchmarks && (
        <div className="career-shift-box">
          <span className="career-box-label">
            3-Turn Strong-Hire Reference Defense ({TRACK_LABELS[activeTrack]})
          </span>
          {card.exchanges.map((ex) => (
            <div key={ex.turnNumber} style={{ marginTop: '6px' }}>
              <div className="career-box-label" style={{ color: '#065F46' }}>
                {ex.probeFocusLabel}
              </div>
              <p className="career-card-summary">
                <strong>Panelist:</strong> {ex.interviewerLine}
              </p>
              <p className="career-rule-text">{ex.modelStrongHireReply}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Post-Loop BARS Debrief + Inline <svg> Credibility Trajectory Chart ── */}
      {evaluation && (
        <div className="career-scorecard-box">
          <div
            className={`career-verdict-banner${evaluation.passed ? '' : ' is-fail'}`}
          >
            <div className="career-verdict-headline">
              {evaluation.passed ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <ShieldAlert size={18} aria-hidden="true" />
              )}
              <span>
                Panel Debrief: {evaluation.overallBars.toFixed(2)} / 5.00 BARS ·{' '}
                {evaluation.hireVerdict.replace(/_/g, ' ').toUpperCase()}
              </span>
              {evaluation.nhsEquivalentOutOf3 !== null && (
                <span className="career-chip is-gold">
                  NHS Score: {evaluation.nhsEquivalentOutOf3.toFixed(2)} / 3.00
                </span>
              )}
              <span className="career-scope-pill">
                Slots Verified: {evaluation.satisfiedSlotIds.length} / 4
              </span>
            </div>
            {evaluation.ceilingAlerts.length > 0 && (
              <ul className="career-verdict-reasons">
                {evaluation.ceilingAlerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Inline SVG Credibility & Skepticism Trajectory Chart */}
          <div className="career-svg-chart-card">
            <div className="career-pills-row" style={{ marginBottom: '8px' }}>
              <span className="career-box-label" style={{ color: '#065F46' }}>
                Turn-by-Turn Credibility &amp; Evidence-Slot Saturation
                Trajectory
              </span>
              <span className="career-chip">Emerald: Credibility</span>
              <span className="career-chip is-gold">
                Dashed Amber: Panel Skepticism
              </span>
            </div>
            <svg
              viewBox="0 0 640 220"
              role="img"
              aria-label="Turn by turn panel credibility and skepticism trajectory chart"
              className="career-trajectory-svg"
            >
              {/* Horizontal reference lines (100%, 72% target, 50%, 0%) */}
              <line
                x1="52"
                y1="24"
                x2="616"
                y2="24"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <line
                x1="52"
                y1="69"
                x2="616"
                y2="69"
                stroke="#10B981"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
              <line
                x1="52"
                y1="104"
                x2="616"
                y2="104"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <line
                x1="52"
                y1="184"
                x2="616"
                y2="184"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />

              <text x="10" y="28" fontSize="11" fill="#475569" fontWeight="700">
                100%
              </text>
              <text x="14" y="73" fontSize="11" fill="#065F46" fontWeight="700">
                72%
              </text>
              <text x="14" y="108" fontSize="11" fill="#475569" fontWeight="700">
                50%
              </text>
              <text x="20" y="188" fontSize="11" fill="#475569" fontWeight="700">
                0%
              </text>

              {trajectoryChart.coords.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    points={trajectoryChart.skepPolyline}
                  />
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3.2"
                    points={trajectoryChart.credPolyline}
                  />
                </>
              )}

              {trajectoryChart.coords.map((pt) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.ySkep}
                    r="4"
                    fill="#F59E0B"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.yCred}
                    r={pt.unlockedCount > 0 ? '6.5' : '4.5'}
                    fill={pt.unlockedCount > 0 ? '#065F46' : '#10B981'}
                    stroke="#FEF3C7"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y="204"
                    textAnchor="middle"
                    fontSize="11"
                    fill="#1E293B"
                    fontWeight="700"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {vaultAlignment && (
            <div className="career-shared-note">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>
                <strong>
                  Personal Story Vault Fidelity ({vaultAlignment.fidelityPct}%):
                </strong>{' '}
                {vaultAlignment.coachingNote}
              </span>
            </div>
          )}

          <div className="career-bars-grid">
            {CAREER_BARS_DIMENSION_KEYS.map((dim: CareerBarsDimensionId) => (
              <div key={dim} className="career-bar-metric-card">
                <div className="career-bar-metric-head">
                  <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                  <strong>
                    {evaluation.dimensionScores[dim].toFixed(1)} / 5.0
                  </strong>
                </div>
                <p className="career-card-summary">
                  {evaluation.dimensionNotes[dim]}
                </p>
              </div>
            ))}
          </div>

          <div className="career-contrast-grid">
            <div className="career-shift-box">
              <span className="career-box-label">Committee Strengths</span>
              <ul className="career-verdict-reasons">
                {evaluation.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="career-check-card">
              <span className="career-box-label" style={{ color: '#9A3412' }}>
                Targeted Follow-Up Upgrades
              </span>
              <ul className="career-verdict-reasons">
                {evaluation.upgradeActions.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="career-footer-nav">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBackToTriage}
        >
          Back to Stage 3
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onProceedToRecall}
        >
          {stagePassed
            ? 'Stage 4 Passed — Proceed to Stage 5 Recall'
            : 'Proceed to Stage 5 Recall'}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
