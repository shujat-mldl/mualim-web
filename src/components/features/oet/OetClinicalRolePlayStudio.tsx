'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  Keyboard,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
  Users,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { submitOetSpeakingMasteryAction } from '@/lib/oet/actions';
import { OET_REGULATOR_PROFILES } from '@/lib/oet/score-math';
import { scanOetSpeakingConsultation } from '@/lib/oet/speaking-evaluator';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OetActiveProfession,
  OetPatientRelationshipType,
  OetRegulatorId,
  OetRolePlayExchangeSlot,
  OetSpeakingClinicalCriterionId,
  OetSpeakingEvaluationResult,
  OetSpeakingLinguisticCriterionId,
  OetSpeakingRolePlayStudioStage,
  OetSpeakingTurnSubmission,
} from '@/types/oet';

interface OetClinicalRolePlayStudioProps {
  lessonId: string;
  studio: OetSpeakingRolePlayStudioStage;
  initialProfession: OetActiveProfession;
  targetRegulator: OetRegulatorId;
  initialPayload: Record<string, unknown>;
  onProfessionChange?: (profession: OetActiveProfession) => void;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

type RolePlayPhase = 'prep_card' | 'active_consultation';
type ConsultationMode = 'solo' | 'coop';
type MobileRolePlayTab = 'card' | 'consultation';

const EMPTY_MIC_BARS: readonly number[] = Array.from({ length: 16 }, () => 0);

const RELATIONSHIP_LABELS: Record<OetPatientRelationshipType, string> = {
  new_patient: 'New Patient',
  known_follow_up: 'Known Follow-Up Patient',
  anxious_carer_or_relative: 'Anxious Carer / Relative',
};

const COOP_PEER_CHECKLIST = [
  { id: 'warm_agenda', label: 'Warm Agenda & Role (A1 / C1)' },
  { id: 'single_stem_d3', label: 'Single-Stem Open Question (D3)' },
  { id: 'cue_empathy', label: 'Cue-Specific Empathy & ICE (A2 / B2)' },
  { id: 'lay_chunk_check', label: 'Zero Unexplained Jargon + 20s Chunk-Check (E2 / E3)' },
  { id: 'graded_safety', label: 'Collaborative Graded Modal & Safety-Net (A4 / E5)' },
] as const;

const LINGUISTIC_CRITERIA_META: ReadonlyArray<{
  key: OetSpeakingLinguisticCriterionId;
  label: string;
}> = [
  { key: 'intelligibility', label: 'Intelligibility' },
  { key: 'fluency', label: 'Fluency' },
  { key: 'appropriateness', label: 'Appropriateness of Language' },
  { key: 'grammar_expression', label: 'Resources of Grammar & Expression' },
];

const CLINICAL_CRITERIA_META: ReadonlyArray<{
  key: OetSpeakingClinicalCriterionId;
  label: string;
}> = [
  { key: 'relationship_building', label: 'A. Relationship Building (A1–A4)' },
  { key: 'patient_perspective', label: 'B. Patient’s Perspective (B1–B3)' },
  { key: 'providing_structure', label: 'C. Providing Structure (C1–C3)' },
  { key: 'information_gathering', label: 'D. Information Gathering (D1–D5)' },
  { key: 'information_giving', label: 'E. Information Giving (E1–E5)' },
];

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseSavedTurns(raw: unknown): Record<string, OetSpeakingTurnSubmission> {
  const map: Record<string, OetSpeakingTurnSubmission> = {};
  if (!Array.isArray(raw)) return map;
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<OetSpeakingTurnSubmission>;
    if (typeof rec.exchangeId === 'string' && typeof rec.transcript === 'string') {
      map[rec.exchangeId] = {
        exchangeId: rec.exchangeId,
        transcript: rec.transcript,
        durationSec:
          typeof rec.durationSec === 'number' && Number.isFinite(rec.durationSec)
            ? Math.max(0, Math.round(rec.durationSec))
            : 0,
        inputMode: rec.inputMode === 'voice' ? 'voice' : 'typed_quiet_lab',
        phonationRatio:
          typeof rec.phonationRatio === 'number' ? rec.phonationRatio : undefined,
        longPauseCount:
          typeof rec.longPauseCount === 'number' ? rec.longPauseCount : undefined,
      };
    }
  }
  return map;
}

function parseSavedEvaluation(
  raw: unknown
): OetSpeakingEvaluationResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cand = raw as Partial<OetSpeakingEvaluationResult>;
  if (
    typeof cand.scaledScore === 'number' &&
    cand.criteriaScores &&
    cand.criteriaNotes &&
    cand.telemetry
  ) {
    return cand as OetSpeakingEvaluationResult;
  }
  return null;
}

export function OetClinicalRolePlayStudio({
  lessonId,
  studio,
  initialProfession,
  targetRegulator,
  initialPayload,
  onProfessionChange,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: OetClinicalRolePlayStudioProps) {
  const { showToast } = useToast();
  const [isEvaluating, startEvaluating] = useTransition();

  const savedTrack: OetActiveProfession =
    initialPayload.professionTrack === 'nursing' ||
    initialPayload.professionTrack === 'medicine'
      ? initialPayload.professionTrack
      : initialProfession;
  const savedTurnsMap = parseSavedTurns(initialPayload.turns);
  const savedEval = parseSavedEvaluation(initialPayload.evaluation);

  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialProfession);
  const [consultMode, setConsultMode] = useState<ConsultationMode>('solo');
  const [phase, setPhase] = useState<RolePlayPhase>(
    Object.keys(savedTurnsMap).length > 0 ? 'active_consultation' : 'prep_card'
  );
  const [mobileTab, setMobileTab] = useState<MobileRolePlayTab>('card');

  // Dual-phase 3m Prep -> 5m Active Consultation clock
  const [clockRunning, setClockRunning] = useState(false);
  const [prepSecondsLeft, setPrepSecondsLeft] = useState(studio.prepTimeSeconds);
  const [consultSecondsLeft, setConsultSecondsLeft] = useState(
    studio.rolePlayTimeSeconds
  );

  // 2-Up Colleague OSCE Co-Op Seat Swap & Secret Brief
  const [seatAClinician, setSeatAClinician] = useState('Seat A (Clinician)');
  const [seatBInterlocutor, setSeatBInterlocutor] = useState(
    'Seat B (Patient & Peer Observer)'
  );
  const [showSecretBrief, setShowSecretBrief] = useState(false);
  const [peerChecklistByTrack, setPeerChecklistByTrack] = useState<
    Record<OetActiveProfession, Record<string, boolean>>
  >({ medicine: {}, nursing: {} });

  // Per-track preserved state so Medicine <-> Nursing switching never loses progress
  const [turnsByTrack, setTurnsByTrack] = useState<
    Record<OetActiveProfession, Record<string, OetSpeakingTurnSubmission>>
  >({
    medicine: savedTrack === 'medicine' ? savedTurnsMap : {},
    nursing: savedTrack === 'nursing' ? savedTurnsMap : {},
  });
  const [prepCheckedByTrack, setPrepCheckedByTrack] = useState<
    Record<OetActiveProfession, Record<string, boolean>>
  >({ medicine: {}, nursing: {} });
  const [scratchpadByTrack, setScratchpadByTrack] = useState<
    Record<OetActiveProfession, string>
  >({ medicine: '', nursing: '' });
  const [evaluationByTrack, setEvaluationByTrack] = useState<
    Record<OetActiveProfession, OetSpeakingEvaluationResult | null>
  >({
    medicine: savedTrack === 'medicine' ? savedEval : null,
    nursing: savedTrack === 'nursing' ? savedEval : null,
  });

  // Recorder & Quiet-Lab typed fallback state
  const [typedOpenIds, setTypedOpenIds] = useState<Record<string, boolean>>({});
  const [recordingExchangeId, setRecordingExchangeId] = useState<string | null>(
    null
  );
  const [transcribingExchangeId, setTranscribingExchangeId] = useState<
    string | null
  >(null);
  const [failedRecordingsById, setFailedRecordingsById] = useState<
    Record<string, RecordedAudioResult>
  >({});
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [micBars, setMicBars] = useState<readonly number[]>(EMPTY_MIC_BARS);
  const [micError, setMicError] = useState<string | null>(null);
  const [showModelComparison, setShowModelComparison] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const getRecorder = (): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  };

  const card = studio.tracks[activeProfession];
  const activeTurnsMap = turnsByTrack[activeProfession];
  const activePrepChecked = prepCheckedByTrack[activeProfession];
  const activeScratchpad = scratchpadByTrack[activeProfession];
  const activePeerChecklist = peerChecklistByTrack[activeProfession];
  const activeEvaluation = evaluationByTrack[activeProfession];
  const regulatorProfile = OET_REGULATOR_PROFILES[targetRegulator];

  const patientVoice = card.patientGender === 'female' ? 'diana' : 'daniel';
  const clinicianModelVoice =
    card.patientGender === 'female' ? 'daniel' : 'diana';

  useEffect(() => {
    if (!clockRunning) return;
    const id = window.setInterval(() => {
      if (phase === 'prep_card') {
        setPrepSecondsLeft((prev) => {
          if (prev <= 1) {
            setPhase('active_consultation');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setConsultSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, phase]);

  useEffect(() => {
    if (!recordingExchangeId) return;
    const id = window.setInterval(() => {
      setRecordingElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recordingExchangeId]);

  useEffect(() => {
    return subscribeLabSignOut(() => {
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      setRecordingExchangeId(null);
      setTranscribingExchangeId(null);
      setFailedRecordingsById({});
      setMicBars(EMPTY_MIC_BARS);
      setMicError(null);
      setTurnsByTrack({ medicine: {}, nursing: {} });
      setScratchpadByTrack({ medicine: '', nursing: '' });
      setEvaluationByTrack({ medicine: null, nursing: null });
    });
  }, []);

  useEffect(() => {
    return () => {
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
    };
  }, []);

  const structuredTurns: OetSpeakingTurnSubmission[] = useMemo(() => {
    return card.exchanges.map((ex) => {
      const existing = activeTurnsMap[ex.id];
      return (
        existing ?? {
          exchangeId: ex.id,
          transcript: '',
          durationSec: 0,
          inputMode: 'typed_quiet_lab',
        }
      );
    });
  }, [card.exchanges, activeTurnsMap]);

  const liveTelemetry = useMemo(() => {
    return scanOetSpeakingConsultation(card, structuredTurns);
  }, [card, structuredTurns]);

  function handleSwitchProfession(nextProf: OetActiveProfession) {
    if (nextProf === activeProfession) return;
    stopSpeechPlayback();
    if (recordingExchangeId) {
      getRecorder().cancel();
      setRecordingExchangeId(null);
      setMicBars(EMPTY_MIC_BARS);
    }
    setActiveProfession(nextProf);
    onProfessionChange?.(nextProf);
  }

  function handleSwapCoopSeats() {
    setSeatAClinician(seatBInterlocutor);
    setSeatBInterlocutor(seatAClinician);
    showToast('Swapped OSCE Seats — Seat A & Seat B exchanged roles.', 'success');
  }

  function handleStartConsultation() {
    setPhase('active_consultation');
    setMobileTab('consultation');
    setClockRunning(true);
  }

  async function uploadRecordedTurnAudio(
    exchange: OetRolePlayExchangeSlot,
    recorded: RecordedAudioResult
  ) {
    setMicError(null);
    setTranscribingExchangeId(exchange.id);

    const extension = recorded.mimeType.includes('mp4')
      ? 'm4a'
      : recorded.mimeType.includes('ogg')
        ? 'ogg'
        : 'webm';
    const file = new File([recorded.blob], `${exchange.id}.${extension}`, {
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
        setFailedRecordingsById((prev) => ({
          ...prev,
          [exchange.id]: recorded,
        }));
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload?.error,
          fallbackMessage:
            'Could not transcribe audio on clinic Wi-Fi — your recording is safe. Click Retry Upload or use Quiet-Lab Typed Mode.',
        });
        setMicError(resolved.message);
        showToast(resolved.message, 'warn');
        return;
      }

      setFailedRecordingsById((prev) => {
        if (!prev[exchange.id]) return prev;
        const next = { ...prev };
        delete next[exchange.id];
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
          'No speech detected — check your microphone and speak clearly in English.';
        setMicError(emptyMsg);
        showToast(emptyMsg, 'warn');
        return;
      }

      setTurnsByTrack((prev) => ({
        ...prev,
        [activeProfession]: {
          ...prev[activeProfession],
          [exchange.id]: {
            exchangeId: exchange.id,
            transcript,
            durationSec: verifiedDurationSec,
            inputMode: 'voice',
            phonationRatio: recorded.vadTelemetry?.phonationRatio,
            longPauseCount: recorded.vadTelemetry?.longPauseCount,
          },
        },
      }));
      showToast(
        `Turn ${exchange.turnNumber} recorded (${verifiedDurationSec}s verified).`,
        'success'
      );
    } catch (error) {
      setFailedRecordingsById((prev) => ({
        ...prev,
        [exchange.id]: recorded,
      }));
      const friendly = resolveNetworkCatchError(
        error,
        'Connection interrupted during upload — your recorded audio is preserved. Click Retry Upload.'
      );
      setMicError(friendly);
      showToast(friendly, 'warn');
    } finally {
      window.clearTimeout(timeoutId);
      setTranscribingExchangeId(null);
      setRecordingElapsedSec(0);
    }
  }

  async function handleToggleRecording(exchange: OetRolePlayExchangeSlot) {
    setMicError(null);
    if (phase === 'prep_card') {
      setPhase('active_consultation');
    }

    if (recordingExchangeId === exchange.id) {
      const recorder = getRecorder();
      setRecordingExchangeId(null);
      setMicBars(EMPTY_MIC_BARS);

      try {
        const recorded = await recorder.stop();
        if (
          recorded.vadTelemetry &&
          recorded.vadTelemetry.sampledFrames >= 12 &&
          recorded.vadTelemetry.phonationRatio < 0.02
        ) {
          const silentMsg =
            'No speech detected — check your microphone and speak clearly in English.';
          setMicError(silentMsg);
          showToast(silentMsg, 'warn');
          setRecordingElapsedSec(0);
          return;
        }
        await uploadRecordedTurnAudio(exchange, recorded);
      } catch (error) {
        const friendly = mapAudioError(error);
        setMicError(friendly);
        showToast(friendly, 'warn');
        setRecordingElapsedSec(0);
      }
      return;
    }

    if (recordingExchangeId !== null) {
      getRecorder().cancel();
      setRecordingExchangeId(null);
    }

    stopSpeechPlayback();
    setRecordingElapsedSec(0);
    setMicBars(EMPTY_MIC_BARS);
    setClockRunning(true);

    try {
      await getRecorder().start({
        onLevels: (frame) => {
          setMicBars(frame.bars);
        },
      });
      setRecordingExchangeId(exchange.id);
    } catch (error) {
      const friendly = mapAudioError(error);
      setMicError(friendly);
      showToast(friendly, 'warn');
    }
  }

  function handleTypedTurnChange(exchangeId: string, nextText: string) {
    if (phase === 'prep_card') {
      setPhase('active_consultation');
    }
    setTurnsByTrack((prev) => {
      const current = prev[activeProfession][exchangeId];
      return {
        ...prev,
        [activeProfession]: {
          ...prev[activeProfession],
          [exchangeId]: {
            exchangeId,
            transcript: nextText,
            durationSec:
              current?.inputMode === 'voice' ? current.durationSec : 0,
            inputMode:
              current?.inputMode === 'voice' ? 'voice' : 'typed_quiet_lab',
            phonationRatio:
              current?.inputMode === 'voice'
                ? current.phonationRatio
                : undefined,
            longPauseCount:
              current?.inputMode === 'voice'
                ? current.longPauseCount
                : undefined,
          },
        },
      };
    });
  }

  function handleEvaluateConsultation() {
    const answered = structuredTurns.filter(
      (t) => t.transcript.trim().length > 0
    );
    if (answered.length === 0) {
      showToast(
        'Record or type at least one clinician consultation response before submitting.',
        'warn'
      );
      return;
    }

    const elapsedSec =
      studio.prepTimeSeconds -
      prepSecondsLeft +
      (studio.rolePlayTimeSeconds - consultSecondsLeft);

    const prepCheckedIds = Object.entries(activePrepChecked)
      .filter(([, checked]) => checked)
      .map(([id]) => id);
    const peerChecklistIds = Object.entries(activePeerChecklist)
      .filter(([, checked]) => checked)
      .map(([id]) => id);

    startEvaluating(async () => {
      const res = await submitOetSpeakingMasteryAction({
        lessonId,
        professionTrack: activeProfession,
        prepCheckedIds,
        turns: structuredTurns,
        coopModeUsed: consultMode === 'coop',
        peerChecklistIds,
        elapsedSec,
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not evaluate clinical consultation right now.',
          'warn'
        );
        return;
      }

      setEvaluationByTrack((prev) => ({
        ...prev,
        [activeProfession]: res.evaluation,
      }));
      setClockRunning(false);
      onEvaluationSaved(res.completedStages, res.evaluation.passed);

      showToast(
        res.evaluation.passed
          ? `OET Speaking Passed! ${res.evaluation.scaledScore} (Grade ${res.evaluation.grade})${res.evaluation.ahpra360Ready ? ' · AHPRA 360+ Ready!' : ''}`
          : `Evaluated at ${res.evaluation.scaledScore} (Grade ${res.evaluation.grade}) — inspect Calgary-Cambridge A1–E5 feedback below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  }

  const currentTimerSec =
    phase === 'prep_card' ? prepSecondsLeft : consultSecondsLeft;
  const timerUrgent = currentTimerSec > 0 && currentTimerSec <= 45;

  return (
    <section className="oet-stage-panel" data-tour="oet-stage-workspace">
      {/* Top OSCE Command Bar */}
      <div className="oet-writing-cmd-bar">
        <div className="oet-writing-cmd-top">
          <div>
            <h2 className="oet-stage-heading">
              Stage 4 · Clinical Role-Play Studio — {studio.title}
            </h2>
            <p className="oet-module-subtitle">{studio.instructions}</p>
          </div>

          <div className="oet-speaking-mode-controls">
            {/* Medicine | Nursing Track Switcher */}
            <div
              className="oet-profession-toggle"
              role="group"
              aria-label="Switch Medicine or Nursing OSCE Role-Play Card"
            >
              {(
                [
                  { id: 'medicine', label: 'Medicine (Doctors)' },
                  { id: 'nursing', label: 'Nursing' },
                ] as const
              ).map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  className={`oet-prof-btn${activeProfession === prof.id ? ' is-active' : ''}`}
                  aria-pressed={activeProfession === prof.id}
                  onClick={() => handleSwitchProfession(prof.id)}
                >
                  <Stethoscope size={15} aria-hidden="true" />
                  <span>{prof.label}</span>
                </button>
              ))}
            </div>

            {/* Solo AI Patient | 2-Up Colleague OSCE Co-Op Toggle */}
            <div
              className="oet-profession-toggle"
              role="group"
              aria-label="Select Solo AI Patient or 2-Up Colleague OSCE Co-Op mode"
            >
              <button
                type="button"
                className={`oet-prof-btn${consultMode === 'solo' ? ' is-active' : ''}`}
                aria-pressed={consultMode === 'solo'}
                onClick={() => setConsultMode('solo')}
              >
                <Mic size={15} aria-hidden="true" />
                <span>Solo AI Patient</span>
              </button>
              <button
                type="button"
                className={`oet-prof-btn${consultMode === 'coop' ? ' is-active' : ''}`}
                aria-pressed={consultMode === 'coop'}
                onClick={() => setConsultMode('coop')}
              >
                <Users size={15} aria-hidden="true" />
                <span>2-Up Colleague OSCE Co-Op</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dual-Phase 3m Prep -> 5m Consultation Clock */}
        <div className="oet-writing-timer-bar">
          <div className="oet-reading-cmd-pills">
            <span
              className={`oet-cutoff-chip${phase === 'prep_card' ? ' is-gold' : ''}`}
            >
              <span>
                {phase === 'prep_card'
                  ? 'Phase 1: 3m Role-Play Card Prep'
                  : 'Phase 2: 5m Clinical Consultation'}
              </span>
            </span>

            <span
              className={`oet-timer-pill mono${timerUrgent ? ' is-urgent' : ''}`}
            >
              <Clock size={14} aria-hidden="true" />
              <span>{formatClock(currentTimerSec)}</span>
            </span>

            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={() => setClockRunning((prev) => !prev)}
            >
              {clockRunning ? (
                <>
                  <Pause size={14} aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span>Start Clock</span>
                </>
              )}
            </button>

            <span className="oet-scope-pill mono">
              Target ({regulatorProfile.fullName.split(' ')[0]}): Speaking{' '}
              {regulatorProfile.targetCutoffs.speaking}+
            </span>
          </div>

          <div className="oet-reading-cmd-pills">
            {phase === 'prep_card' ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleStartConsultation}
              >
                <span>Finish 3m Prep &amp; Start Consultation →</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => setPhase('prep_card')}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                <span>Review 3m Prep Card</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2-Up Colleague OSCE Co-Op Banner (Seat A vs Seat B + Hidden Interlocutor Brief + A1-E5 Checklist) */}
      {consultMode === 'coop' ? (
        <div className="oet-coop-panel">
          <div className="oet-checker-head">
            <div>
              <span className="oet-gold-crest">
                2-UP COLLEAGUE OSCE CO-OP MODE
              </span>
              <div className="oet-doc-title" style={{ marginTop: '6px' }}>
                Live Partner Role-Play &amp; Calgary-Cambridge Peer Observation
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={handleSwapCoopSeats}
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
              <span>Swap OSCE Seats ⇄</span>
            </button>
          </div>

          <div className="oet-coop-seats-grid">
            <div className="oet-coop-seat-card is-clinician">
              <span className="oet-box-label">
                {seatAClinician} · Active Candidate
              </span>
              <p className="oet-module-subtitle">
                Reads ONLY the Official Clinician Role-Play Card below and
                conducts the 5-minute consultation in{' '}
                {activeProfession === 'medicine' ? 'Doctor' : 'Nurse'} role.
              </p>
            </div>
            <div className="oet-coop-seat-card is-interlocutor">
              <span className="oet-box-label">
                {seatBInterlocutor} · Patient ({card.patientPersonaName})
              </span>
              <p className="oet-module-subtitle">
                Reads the hidden patient emotional cues aloud and ticks the
                live A1–E5 peer checklist below during the consultation.
              </p>
            </div>
          </div>

          {/* Expandable Seat B Secret Interlocutor Brief */}
          <div className="oet-secret-brief-box">
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              aria-expanded={showSecretBrief}
              onClick={() => setShowSecretBrief((prev) => !prev)}
            >
              {showSecretBrief ? (
                <EyeOff size={14} aria-hidden="true" />
              ) : (
                <Eye size={14} aria-hidden="true" />
              )}
              <span>
                {showSecretBrief
                  ? 'Hide Seat B Secret Interlocutor Brief'
                  : 'Seat B Only: Reveal Secret Interlocutor Brief & Emotional Cues'}
              </span>
            </button>
            {showSecretBrief ? (
              <p className="oet-quote-text" style={{ marginTop: '10px' }}>
                {card.interlocutorSecretBrief}
              </p>
            ) : null}
          </div>

          {/* Live 5-Item Calgary-Cambridge Peer Observer Checklist (A1-E5) */}
          <div className="oet-peer-checklist">
            <div className="oet-gap-section-heading">
              Seat B Live Calgary-Cambridge Peer Observer Checklist (A1–E5)
            </div>
            <div className="oet-peer-checklist-grid">
              {COOP_PEER_CHECKLIST.map((item) => {
                const checked = Boolean(activePeerChecklist[item.id]);
                return (
                  <label key={item.id} className="oet-peer-check-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setPeerChecklistByTrack((prev) => ({
                          ...prev,
                          [activeProfession]: {
                            ...prev[activeProfession],
                            [item.id]: e.target.checked,
                          },
                        }))
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile 360px Tabs */}
      <div
        className="oet-writing-mobile-tabs"
        role="tablist"
        aria-label="Role-play card and consultation turns"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'card'}
          className={`oet-text-tab-btn${mobileTab === 'card' ? ' is-active' : ''}`}
          onClick={() => setMobileTab('card')}
        >
          Role-Play Card &amp; Prep
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'consultation'}
          className={`oet-text-tab-btn${mobileTab === 'consultation' ? ' is-active' : ''}`}
          onClick={() => setMobileTab('consultation')}
        >
          Consultation ({liveTelemetry.answeredTurns}/{liveTelemetry.totalTurns})
        </button>
      </div>

      {/* Main Split Workspace: Left Role-Play Card | Right Multi-Turn Consultation */}
      <div className="oet-writing-split">
        {/* LEFT COLUMN: Official Clinician Role-Play Card & 3-Minute Annotator */}
        <div
          className={`oet-writing-notes-pane${mobileTab !== 'card' ? ' is-mobile-hidden' : ''}`}
        >
          <div className="oet-roleplay-card-box">
            <div className="oet-module-eyebrow">
              <span className="oet-gold-crest">
                OFFICIAL CLINICIAN ROLE-PLAY CARD
              </span>
              <span className="oet-cutoff-chip">{card.clinicalSetting}</span>
              <span className="oet-scope-pill">
                {RELATIONSHIP_LABELS[card.relationshipType]}
              </span>
            </div>

            <div className="oet-doc-title">{card.cardTitle}</div>
            <div className="oet-writing-recipient-meta">
              <strong>Patient / Interlocutor:</strong> {card.patientPersonaName}
            </div>
            <p className="oet-doc-paragraph">{card.candidateBackgroundText}</p>

            <div className="oet-gap-section-heading">
              Role-Play Task Bullets (Tick Off As Covered)
            </div>
            <div className="oet-roleplay-bullets-list">
              {card.candidateTaskBullets.map((bullet, idx) => {
                const bulletKey = `${activeProfession}-b${idx}`;
                const checked = Boolean(activePrepChecked[bulletKey]);
                return (
                  <label
                    key={bulletKey}
                    className={`oet-roleplay-bullet-check${checked ? ' is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setPrepCheckedByTrack((prev) => ({
                          ...prev,
                          [activeProfession]: {
                            ...prev[activeProfession],
                            [bulletKey]: e.target.checked,
                          },
                        }))
                      }
                    />
                    <span>{bullet}</span>
                  </label>
                );
              })}
            </div>

            <div className="oet-table-alert-note">
              <strong>Jargon Watchlist (Translate Into Plain English):</strong>{' '}
              {card.forbiddenUnexplainedJargon.join(', ')}
            </div>
          </div>

          {/* 3-Minute Prep Scratchpad */}
          <div className="oet-case-notes-card">
            <label
              htmlFor={`oet-prep-scratchpad-${activeProfession}`}
              className="oet-doc-title"
            >
              3-Minute Prep Annotator (Private Clinician Notes)
            </label>
            <p className="oet-module-subtitle">
              Jot your warm opening line, one plain-English analogy, and one
              chunk-and-check / Teach-Back question.
            </p>
            <textarea
              id={`oet-prep-scratchpad-${activeProfession}`}
              className="oet-prep-scratchpad"
              rows={5}
              placeholder="Opening line: ...&#10;Plain-English analogy: ...&#10;Chunk-and-check question: ..."
              value={activeScratchpad}
              onChange={(e) =>
                setScratchpadByTrack((prev) => ({
                  ...prev,
                  [activeProfession]: e.target.value,
                }))
              }
            />
          </div>
        </div>

        {/* RIGHT COLUMN: Multi-Turn Cue-Responsive Consultation */}
        <div
          className={`oet-writing-editor-pane${mobileTab !== 'consultation' ? ' is-mobile-hidden' : ''}`}
        >
          <div className="oet-writing-editor-card">
            <div className="oet-checker-head">
              <div>
                <div className="oet-doc-title">
                  5-Minute Multi-Turn Consultation ({liveTelemetry.answeredTurns}/
                  {liveTelemetry.totalTurns} Turns)
                </div>
                <p className="oet-module-subtitle">
                  Listen to each patient cue, respond via live voice microphone
                  (recommended for AHPRA 360+) or Quiet-Lab typed mode.
                </p>
              </div>
            </div>

            {/* Live Calgary-Cambridge Pragmatic Telemetry Strip */}
            <div className="oet-writing-telemetry-bar">
              <span className="oet-word-badge mono">
                Words: {liveTelemetry.validWords} · Voice:{' '}
                {liveTelemetry.voiceRecordedCount}/{liveTelemetry.totalTurns}
              </span>
              {liveTelemetry.chunkAndCheckCount > 0 ? (
                <span className="oet-cutoff-chip">
                  Chunk-and-check ✓ ({liveTelemetry.chunkAndCheckCount})
                </span>
              ) : null}
              {liveTelemetry.empathyValidationCount > 0 ? (
                <span className="oet-cutoff-chip">
                  Empathy validated ✓ ({liveTelemetry.empathyValidationCount})
                </span>
              ) : null}
              {liveTelemetry.gradedModalCount > 0 ? (
                <span className="oet-cutoff-chip">
                  Graded modals ✓ ({liveTelemetry.gradedModalCount})
                </span>
              ) : null}
            </div>

            {micError ? (
              <div className="oet-preflight-alerts" role="alert">
                <div className="oet-box-label" style={{ color: '#991B1B' }}>
                  Microphone / Upload Notice
                </div>
                <p className="oet-regulator-rule-text">{micError}</p>
              </div>
            ) : null}

            {liveTelemetry.liveWarnings.length > 0 ? (
              <div className="oet-preflight-alerts" role="status">
                <div className="oet-box-label" style={{ color: '#991B1B' }}>
                  Live Calgary-Cambridge Pragmatic Checks (
                  {liveTelemetry.liveWarnings.length})
                </div>
                <ul className="oet-verdict-reasons">
                  {liveTelemetry.liveWarnings.slice(0, 4).map((warn) => (
                    <li key={warn}>{warn}</li>
                  ))}
                </ul>
              </div>
            ) : liveTelemetry.answeredTurns === liveTelemetry.totalTurns &&
              liveTelemetry.validWords >= 75 ? (
              <div className="oet-shared-note">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  Live pragmatic scan clean: zero D3 compound questions, zero
                  unexplained jargon, zero info-dumps detected.
                </span>
              </div>
            ) : null}

            {/* Exchange Turn Cards */}
            <div className="oet-exchanges-stack">
              {card.exchanges.map((ex) => {
                const turnSub = activeTurnsMap[ex.id];
                const isRec = recordingExchangeId === ex.id;
                const isTrans = transcribingExchangeId === ex.id;
                const failedRec = failedRecordingsById[ex.id];
                const isTypedOpen =
                  Boolean(typedOpenIds[ex.id]) ||
                  Boolean(turnSub && turnSub.transcript.trim().length > 0);

                return (
                  <div key={ex.id} className="oet-exchange-card">
                    <div className="oet-module-eyebrow">
                      <span className="oet-module-code-pill">
                        {ex.stageFocusLabel}
                      </span>
                      {ex.targetIndicatorCodes.map((code) => (
                        <span key={code} className="oet-criterion-chip mono">
                          {code}
                        </span>
                      ))}
                    </div>

                    {/* Patient Cue Bubble + Audio Controls */}
                    <div className="oet-patient-cue-bubble">
                      <div className="oet-dossier-term-row">
                        <span className="oet-box-label" style={{ color: '#065F46' }}>
                          {card.patientPersonaName} says:
                        </span>
                        <div className="oet-audio-controls-row">
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                ex.patientCueText,
                                1.0,
                                patientVoice
                              )
                            }
                          >
                            <Volume2 size={14} aria-hidden="true" />
                            <span>Play Patient Cue</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                ex.patientCueText,
                                0.85,
                                patientVoice
                              )
                            }
                          >
                            <Volume2 size={14} aria-hidden="true" />
                            <span>0.85x</span>
                          </button>
                        </div>
                      </div>
                      <p className="oet-quote-text">“{ex.patientCueText}”</p>
                      <p className="oet-module-subtitle">
                        <strong>Clinician Goal:</strong> {ex.expectedTaskGoal}
                      </p>
                      {consultMode === 'coop' && showSecretBrief ? (
                        <div className="oet-table-alert-note">
                          <strong>Seat B Cue Hint:</strong>{' '}
                          {ex.patientHiddenContextForCoop}
                        </div>
                      ) : null}
                    </div>

                    {/* Live Voice Capture & Quiet-Lab Controls */}
                    <div className="oet-turn-recorder-bar">
                      <button
                        type="button"
                        className={`btn ${isRec ? 'btn-danger' : 'btn-primary'} btn-sm`}
                        disabled={isTrans}
                        onClick={() => handleToggleRecording(ex)}
                      >
                        {isTrans ? (
                          <>
                            <Loader2
                              size={14}
                              className="spin-icon"
                              aria-hidden="true"
                            />
                            <span>Transcribing Voice...</span>
                          </>
                        ) : isRec ? (
                          <>
                            <Square size={14} aria-hidden="true" />
                            <span>
                              Stop &amp; Transcribe ({recordingElapsedSec}s)
                            </span>
                          </>
                        ) : (
                          <>
                            <Mic size={14} aria-hidden="true" />
                            <span>
                              {turnSub?.inputMode === 'voice'
                                ? 'Re-Record Voice Turn'
                                : 'Record Voice Turn'}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          setTypedOpenIds((prev) => ({
                            ...prev,
                            [ex.id]: !prev[ex.id],
                          }))
                        }
                      >
                        <Keyboard size={14} aria-hidden="true" />
                        <span>
                          {isTypedOpen
                            ? 'Hide Quiet-Lab Text'
                            : 'Quiet-Lab Typed Fallback'}
                        </span>
                      </button>

                      {failedRec ? (
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          disabled={isTrans}
                          onClick={() => uploadRecordedTurnAudio(ex, failedRec)}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Retry Upload</span>
                        </button>
                      ) : null}

                      {turnSub?.inputMode === 'voice' &&
                      turnSub.transcript.trim().length > 0 ? (
                        <span className="oet-cutoff-chip mono">
                          Live Voice ✓ ({turnSub.durationSec}s)
                        </span>
                      ) : null}
                    </div>

                    {/* 16-Bar Live Microphone Meter */}
                    {isRec ? (
                      <div
                        className="oet-mic-meter"
                        aria-label="Live microphone input level"
                      >
                        {micBars.map((level, idx) => (
                          <span
                            key={idx}
                            className="oet-mic-bar"
                            style={{
                              height: `${Math.max(16, Math.round(level * 100))}%`,
                            }}
                          />
                        ))}
                      </div>
                    ) : null}

                    {/* Quiet-Lab Typed Fallback / Editable Voice Transcript */}
                    {isTypedOpen ? (
                      <div>
                        <label
                          htmlFor={`oet-turn-text-${ex.id}`}
                          className="sr-only"
                        >
                          Clinician spoken response for Turn {ex.turnNumber}
                        </label>
                        <textarea
                          id={`oet-turn-text-${ex.id}`}
                          className="oet-turn-textarea"
                          rows={4}
                          placeholder={`Speak aloud or type your calm, empathetic response for Turn ${ex.turnNumber} (include plain-English explanation and a check-in question)...`}
                          value={turnSub?.transcript ?? ''}
                          onChange={(e) =>
                            handleTypedTurnChange(ex.id, e.target.value)
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="oet-writing-submit-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  isEvaluating ||
                  recordingExchangeId !== null ||
                  transcribingExchangeId !== null ||
                  liveTelemetry.answeredTurns === 0
                }
                onClick={handleEvaluateConsultation}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>
                  {isEvaluating
                    ? 'Grading Across 9 OET Speaking Criteria...'
                    : 'Evaluate 5-Minute Clinical Consultation (9 OET Criteria)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Submit 9-Criterion & Calgary-Cambridge Diagnostic Report */}
      {activeEvaluation ? (
        <div className="oet-writing-scorecard" role="status">
          <div className="oet-scorecard-hero">
            <div>
              <span className="oet-gold-crest">
                <Award size={14} aria-hidden="true" />
                <span>
                  OET SPEAKING DIAGNOSTIC ·{' '}
                  {activeEvaluation.evaluatedBy === 'groq_llm'
                    ? 'AI CLINICAL ASSESSOR'
                    : 'DETERMINISTIC CLINICAL RUBRIC'}
                </span>
              </span>
              <div className="oet-scorecard-headline mono">
                {activeEvaluation.scaledScore} / 500 · Grade{' '}
                {activeEvaluation.grade}{' '}
                <span className="oet-scorecard-raw">
                  ({activeEvaluation.rawTotalOutOf39}/39 Raw · Linguistic{' '}
                  {activeEvaluation.linguisticTotalOutOf24}/24 · Clinical{' '}
                  {activeEvaluation.clinicalTotalOutOf15}/15)
                </span>
              </div>
            </div>

            <div className="oet-cutoff-pills">
              <span
                className={`oet-cutoff-chip${activeEvaluation.gmc350Ready ? '' : ' is-alert'}`}
              >
                {activeEvaluation.gmc350Ready ? '✓' : '✕'} UK GMC / NMC 350+
                (Grade B)
              </span>
              <span
                className={`oet-cutoff-chip${activeEvaluation.ahpra360Ready ? '' : ' is-alert'}`}
              >
                {activeEvaluation.ahpra360Ready ? '✓' : '✕'} Australia AHPRA
                2026 360+ (Grade B+)
              </span>
            </div>
          </div>

          {activeEvaluation.ceilingAlerts.length > 0 ? (
            <div className="oet-verdict-banner is-fail">
              <div className="oet-verdict-headline">
                <AlertTriangle size={17} aria-hidden="true" />
                <span>Official OET Speaking Ceiling Diagnostics</span>
              </div>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.ceilingAlerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* 4 Linguistic Criteria (/6) */}
          <div className="oet-gap-section-heading">
            Linguistic Criteria (4 × 0–6 = {activeEvaluation.linguisticTotalOutOf24}/24)
          </div>
          <div className="oet-criteria-bars-grid">
            {LINGUISTIC_CRITERIA_META.map((crit) => {
              const score = activeEvaluation.criteriaScores.linguistic[crit.key];
              const pct = Math.round((score / 6) * 100);
              const note = activeEvaluation.criteriaNotes.linguistic[crit.key];
              const isWeak = score < 4;
              return (
                <div
                  key={crit.key}
                  className={`oet-criterion-card${isWeak ? ' is-weak' : ''}`}
                >
                  <div className="oet-criterion-card-head">
                    <span className="oet-criterion-card-title">{crit.label}</span>
                    <span className="oet-criterion-card-score mono">
                      {score} / 6
                    </span>
                  </div>
                  <div className="oet-progress-track">
                    <div
                      className={`oet-progress-fill${isWeak ? ' is-weak' : ''}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="oet-criterion-card-note">{note}</p>
                </div>
              );
            })}
          </div>

          {/* 5 Clinical Communication Criteria (/3) */}
          <div className="oet-gap-section-heading">
            Calgary-Cambridge Clinical Communication (5 × 0–3 ={' '}
            {activeEvaluation.clinicalTotalOutOf15}/15)
          </div>
          <div className="oet-criteria-bars-grid">
            {CLINICAL_CRITERIA_META.map((crit) => {
              const score = activeEvaluation.criteriaScores.clinical[crit.key];
              const pct = Math.round((score / 3) * 100);
              const note = activeEvaluation.criteriaNotes.clinical[crit.key];
              const isWeak = score < 2;
              return (
                <div
                  key={crit.key}
                  className={`oet-criterion-card${isWeak ? ' is-weak' : ''}`}
                >
                  <div className="oet-criterion-card-head">
                    <span className="oet-criterion-card-title">{crit.label}</span>
                    <span className="oet-criterion-card-score mono">
                      {score} / 3
                    </span>
                  </div>
                  <div className="oet-progress-track">
                    <div
                      className={`oet-progress-fill${isWeak ? ' is-weak' : ''}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="oet-criterion-card-note">{note}</p>
                </div>
              );
            })}
          </div>

          {/* Demonstrated vs Missed A1-E5 Indicators */}
          <div className="oet-indicator-audit-row">
            {activeEvaluation.demonstratedIndicators.map((code) => (
              <span key={`ok-${code}`} className="oet-cutoff-chip mono">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{code} Demonstrated</span>
              </span>
            ))}
            {activeEvaluation.missedIndicators.map((code) => (
              <span key={`miss-${code}`} className="oet-cutoff-chip is-alert mono">
                <AlertTriangle size={13} aria-hidden="true" />
                <span>{code} Needs Focus</span>
              </span>
            ))}
          </div>

          {/* Strengths & Upgrade Actions */}
          <div className="oet-contrast-grid">
            <div className="oet-shift-box">
              <span className="oet-box-label">Clinical Strengths</span>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="oet-microcheck-card">
              <span className="oet-box-label" style={{ color: '#78350F' }}>
                High-Leverage Upgrade Actions
              </span>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.upgradeActions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Collapsible Grade B+/A Clinician Model & Hidden Interlocutor Brief Comparison */}
          <div className="oet-model-drawer">
            <div className="oet-checker-head">
              <button
                type="button"
                className="btn btn-outline-teal"
                aria-expanded={showModelComparison}
                onClick={() => setShowModelComparison((prev) => !prev)}
              >
                {showModelComparison ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )}
                <span>
                  {showModelComparison
                    ? 'Hide Grade B+/A Clinician Model Turns'
                    : 'Compare & Listen to Grade B+/A Clinician Model Turns'}
                </span>
              </button>
            </div>

            {showModelComparison ? (
              <div className="oet-exchanges-stack">
                <div className="oet-table-alert-note">
                  <strong>Revealed Patient Hidden Perspective (ICE):</strong>{' '}
                  {card.interlocutorSecretBrief}
                </div>

                {card.exchanges.map((ex) => {
                  const userTurn = activeTurnsMap[ex.id]?.transcript ?? '';
                  return (
                    <div key={`model-${ex.id}`} className="oet-model-compare-grid">
                      <div className="oet-model-pane">
                        <div className="oet-gap-section-heading">
                          Turn {ex.turnNumber} · Your Response
                        </div>
                        <p className="oet-doc-paragraph">
                          {userTurn.trim() || '(No response recorded)'}
                        </p>
                      </div>
                      <div className="oet-model-pane is-grade-a">
                        <div className="oet-dossier-term-row">
                          <div className="oet-gap-section-heading">
                            Turn {ex.turnNumber} · Grade B+/A Model
                          </div>
                          <div className="oet-audio-controls-row">
                            <button
                              type="button"
                              className="btn btn-outline-teal btn-sm"
                              onClick={() =>
                                speakEnglishText(
                                  ex.gradeBPlusClinicianModel,
                                  1.0,
                                  clinicianModelVoice
                                )
                              }
                            >
                              <Volume2 size={13} aria-hidden="true" />
                              <span>1.0x</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-teal btn-sm"
                              onClick={() =>
                                speakEnglishText(
                                  ex.gradeBPlusClinicianModel,
                                  0.85,
                                  clinicianModelVoice
                                )
                              }
                            >
                              <Volume2 size={13} aria-hidden="true" />
                              <span>0.85x Calm</span>
                            </button>
                          </div>
                        </div>
                        <p className="oet-doc-paragraph">
                          {ex.gradeBPlusClinicianModel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Stage 4 Footer Navigation */}
      <div className="oet-stage-footer">
        <button
          type="button"
          className="btn btn-outline-teal"
          onClick={onBackToTriage}
        >
          ← Back to Triage Sprint
        </button>

        {activeEvaluation?.passed ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onProceedToRecall}
          >
            <span>Proceed to Genome Recall →</span>
          </button>
        ) : (
          <span className="oet-module-subtitle">
            Score {studio.passScaledScore}+ (Grade B; target 360+ for AHPRA) on
            Medicine or Nursing track to complete Stage 4.
          </span>
        )}
      </div>
    </section>
  );
}
