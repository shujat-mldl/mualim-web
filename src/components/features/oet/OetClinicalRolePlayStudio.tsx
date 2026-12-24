'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  Activity,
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
  Lock,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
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
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { submitOetSpeakingMasteryAction } from '@/lib/oet/actions';
import { OET_REGULATOR_PROFILES } from '@/lib/oet/score-math';
import { scanOetSpeakingConsultation } from '@/lib/oet/speaking-evaluator';
import {
  advanceVirtualPatientState,
  buildDeterministicVirtualPatientReply,
  createInitialVirtualPatientState,
} from '@/lib/oet/virtual-patient-engine';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
} from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OetActiveProfession,
  OetPatientRelationshipType,
  OetProfessionRolePlayCard,
  OetRegulatorId,
  OetRolePlayExchangeSlot,
  OetSpeakingClinicalCriterionId,
  OetSpeakingEvaluationResult,
  OetSpeakingLinguisticCriterionId,
  OetSpeakingRolePlayStudioStage,
  OetSpeakingTurnSubmission,
  OetVirtualPatientEmotionTag,
  OetVirtualPatientSessionState,
  OetVirtualPatientTurnDelta,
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
type ConsultationMode = 'adaptive_vsp' | 'solo' | 'coop';
type MobileRolePlayTab = 'card' | 'consultation';

const ALL_ACTIVE_PROFESSIONS: readonly OetActiveProfession[] = [
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
] as const;

const PROFESSION_TRACK_LABELS: Record<OetActiveProfession, string> = {
  medicine: 'Medicine',
  nursing: 'Nursing',
  pharmacy: 'Pharmacy',
  dentistry: 'Dentistry',
  physiotherapy: 'Physiotherapy',
};

const PROFESSION_CLINICIAN_ROLES: Record<OetActiveProfession, string> = {
  medicine: 'Doctor',
  nursing: 'Nurse',
  pharmacy: 'Pharmacist',
  dentistry: 'Dentist',
  physiotherapy: 'Physiotherapist',
};

function isOetActiveProfession(raw: unknown): raw is OetActiveProfession {
  return (
    typeof raw === 'string' &&
    (ALL_ACTIVE_PROFESSIONS as readonly string[]).includes(raw)
  );
}

interface AdaptiveVspMessage {
  id: string;
  speaker: 'patient' | 'clinician';
  text: string;
  nonverbalCue?: string;
  interrupted?: boolean;
  delta?: OetVirtualPatientTurnDelta;
}

const VSP_EMOTION_LABELS: Record<OetVirtualPatientEmotionTag, string> = {
  guarded: 'Guarded',
  anxious: 'Anxious',
  warming_up: 'Warming Up',
  collaborative_trust: 'Collaborative Trust',
  frustrated_escalating: 'Frustrated / Escalating',
  clammed_up: 'Clammed Up',
};

function countMessageWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter((t) => /[a-zA-Z0-9]/.test(t)).length;
}

function buildInitialVspMessages(
  card: OetProfessionRolePlayCard
): AdaptiveVspMessage[] {
  return [
    {
      id: `vsp-open-${card.profession}`,
      speaker: 'patient',
      nonverbalCue: '[Sits forward cautiously, looking slightly uncertain]',
      text:
        card.exchanges[0]?.patientCueText ??
        'Hello, thank you for seeing me today — I am a little unsure what to expect.',
    },
  ];
}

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

  const savedTrack: OetActiveProfession = isOetActiveProfession(
    initialPayload.professionTrack
  )
    ? initialPayload.professionTrack
    : initialProfession;
  const savedTurnsMap = parseSavedTurns(initialPayload.turns);
  const savedEval = parseSavedEvaluation(initialPayload.evaluation);

  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialProfession);
  const [consultMode, setConsultMode] =
    useState<ConsultationMode>('adaptive_vsp');
  const [phase, setPhase] = useState<RolePlayPhase>(
    Object.keys(savedTurnsMap).length > 0 ? 'active_consultation' : 'prep_card'
  );
  const [mobileTab, setMobileTab] = useState<MobileRolePlayTab>('card');

  const resolveTrackCard = (prof: OetActiveProfession) =>
    studio.tracks[prof] ?? studio.tracks.medicine;

  // Adaptive Trust-Gated Virtual Standardized Patient (5-7 unscripted turns) state
  const [vspStateByTrack, setVspStateByTrack] = useState<
    Record<OetActiveProfession, OetVirtualPatientSessionState>
  >({
    medicine: createInitialVirtualPatientState(resolveTrackCard('medicine')),
    nursing: createInitialVirtualPatientState(resolveTrackCard('nursing')),
    pharmacy: createInitialVirtualPatientState(resolveTrackCard('pharmacy')),
    dentistry: createInitialVirtualPatientState(resolveTrackCard('dentistry')),
    physiotherapy: createInitialVirtualPatientState(
      resolveTrackCard('physiotherapy')
    ),
  });
  const [vspMessagesByTrack, setVspMessagesByTrack] = useState<
    Record<OetActiveProfession, AdaptiveVspMessage[]>
  >({
    medicine: buildInitialVspMessages(resolveTrackCard('medicine')),
    nursing: buildInitialVspMessages(resolveTrackCard('nursing')),
    pharmacy: buildInitialVspMessages(resolveTrackCard('pharmacy')),
    dentistry: buildInitialVspMessages(resolveTrackCard('dentistry')),
    physiotherapy: buildInitialVspMessages(resolveTrackCard('physiotherapy')),
  });
  const [vspTurnsByTrack, setVspTurnsByTrack] = useState<
    Record<OetActiveProfession, OetSpeakingTurnSubmission[]>
  >({
    medicine: [],
    nursing: [],
    pharmacy: [],
    dentistry: [],
    physiotherapy: [],
  });
  const [vspDraftText, setVspDraftText] = useState('');
  const [vspSendingTurn, setVspSendingTurn] = useState(false);
  const [vspRecording, setVspRecording] = useState(false);
  const [vspTranscribing, setVspTranscribing] = useState(false);
  const [vspInterruptedFlag, setVspInterruptedFlag] = useState(false);
  const [vspLastInterruptionNotice, setVspLastInterruptionNotice] = useState<
    string | null
  >(null);

  // Dual-phase 3m Prep -> 5m Active Consultation clock
  const [clockRunning, setClockRunning] = useState(false);
  const [prepSecondsLeft, setPrepSecondsLeft] = useState(studio.prepTimeSeconds);
  const [consultSecondsLeft, setConsultSecondsLeft] = useState(
    studio.rolePlayTimeSeconds
  );

  // 2-Up Colleague OSCE Co-Op Seat Swap & Secret Brief
  const [coopChannel, setCoopChannel] = useState<'same_pc' | 'two_laptop'>(
    'same_pc'
  );
  const [seatAClinician, setSeatAClinician] = useState('Seat A (Clinician)');
  const [seatBInterlocutor, setSeatBInterlocutor] = useState(
    'Seat B (Patient & Peer Observer)'
  );
  const [showSecretBrief, setShowSecretBrief] = useState(false);
  const [peerChecklistByTrack, setPeerChecklistByTrack] = useState<
    Record<OetActiveProfession, Record<string, boolean>>
  >({
    medicine: {},
    nursing: {},
    pharmacy: {},
    dentistry: {},
    physiotherapy: {},
  });

  // Per-track preserved state so switching across all 5 professions never loses progress
  const [turnsByTrack, setTurnsByTrack] = useState<
    Record<OetActiveProfession, Record<string, OetSpeakingTurnSubmission>>
  >({
    medicine: savedTrack === 'medicine' ? savedTurnsMap : {},
    nursing: savedTrack === 'nursing' ? savedTurnsMap : {},
    pharmacy: savedTrack === 'pharmacy' ? savedTurnsMap : {},
    dentistry: savedTrack === 'dentistry' ? savedTurnsMap : {},
    physiotherapy: savedTrack === 'physiotherapy' ? savedTurnsMap : {},
  });
  const [prepCheckedByTrack, setPrepCheckedByTrack] = useState<
    Record<OetActiveProfession, Record<string, boolean>>
  >({
    medicine: {},
    nursing: {},
    pharmacy: {},
    dentistry: {},
    physiotherapy: {},
  });
  const [scratchpadByTrack, setScratchpadByTrack] = useState<
    Record<OetActiveProfession, string>
  >({
    medicine: '',
    nursing: '',
    pharmacy: '',
    dentistry: '',
    physiotherapy: '',
  });
  const [evaluationByTrack, setEvaluationByTrack] = useState<
    Record<OetActiveProfession, OetSpeakingEvaluationResult | null>
  >({
    medicine: savedTrack === 'medicine' ? savedEval : null,
    nursing: savedTrack === 'nursing' ? savedEval : null,
    pharmacy: savedTrack === 'pharmacy' ? savedEval : null,
    dentistry: savedTrack === 'dentistry' ? savedEval : null,
    physiotherapy: savedTrack === 'physiotherapy' ? savedEval : null,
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

  const card = studio.tracks[activeProfession] ?? studio.tracks.medicine;
  const activeTurnsMap = turnsByTrack[activeProfession];
  const activePrepChecked = prepCheckedByTrack[activeProfession];
  const activeScratchpad = scratchpadByTrack[activeProfession];
  const activePeerChecklist = peerChecklistByTrack[activeProfession];
  const activeEvaluation = evaluationByTrack[activeProfession];
  const activeVspState = vspStateByTrack[activeProfession];
  const activeVspMessages = vspMessagesByTrack[activeProfession];
  const activeVspTurns = vspTurnsByTrack[activeProfession];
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
    if (!recordingExchangeId && !vspRecording) return;
    const id = window.setInterval(() => {
      setRecordingElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recordingExchangeId, vspRecording]);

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
      setTurnsByTrack({
        medicine: {},
        nursing: {},
        pharmacy: {},
        dentistry: {},
        physiotherapy: {},
      });
      setScratchpadByTrack({
        medicine: '',
        nursing: '',
        pharmacy: '',
        dentistry: '',
        physiotherapy: '',
      });
      setEvaluationByTrack({
        medicine: null,
        nursing: null,
        pharmacy: null,
        dentistry: null,
        physiotherapy: null,
      });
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
    if (consultMode === 'adaptive_vsp') {
      const scan = scanOetSpeakingConsultation(card, activeVspTurns);
      return {
        ...scan,
        unlockedIceSecretsCount: activeVspState.unlockedSecretIds.length,
        totalIceSecretsCount: card.gatedIceSecrets?.length ?? 0,
      };
    }
    return scanOetSpeakingConsultation(card, structuredTurns);
  }, [consultMode, card, activeVspTurns, activeVspState.unlockedSecretIds.length, structuredTurns]);

  function handleResetAdaptiveVsp() {
    stopSpeechPlayback();
    setVspStateByTrack((prev) => ({
      ...prev,
      [activeProfession]: createInitialVirtualPatientState(card),
    }));
    setVspMessagesByTrack((prev) => ({
      ...prev,
      [activeProfession]: buildInitialVspMessages(card),
    }));
    setVspTurnsByTrack((prev) => ({
      ...prev,
      [activeProfession]: [],
    }));
    setEvaluationByTrack((prev) => ({
      ...prev,
      [activeProfession]: null,
    }));
    setVspDraftText('');
    setVspInterruptedFlag(false);
    setVspLastInterruptionNotice(null);
    showToast('Reset Adaptive Virtual Patient encounter to Turn 1.', 'success');
  }

  async function dispatchAdaptiveVspTurn(params: {
    transcript: string;
    durationSec: number;
    inputMode: 'voice' | 'typed_quiet_lab';
    phonationRatio?: number;
    longPauseCount?: number;
    interruptedPatientAudio: boolean;
  }) {
    const {
      transcript,
      durationSec,
      inputMode,
      phonationRatio,
      longPauseCount,
      interruptedPatientAudio,
    } = params;
    const cleanText = transcript.trim();
    if (!cleanText || vspSendingTurn) return;

    if (phase === 'prep_card') {
      setPhase('active_consultation');
    }
    if (!clockRunning) {
      setClockRunning(true);
    }

    const lastPatientMsg = [...activeVspMessages]
      .reverse()
      .find((m) => m.speaker === 'patient');
    const patientWordsInExchange = lastPatientMsg
      ? countMessageWords(lastPatientMsg.text)
      : 24;

    const nextTurnNumber = activeVspTurns.length + 1;
    const exchangeId = `vsp-turn-${nextTurnNumber}`;

    setVspSendingTurn(true);
    setVspDraftText('');
    setVspInterruptedFlag(false);

    if (interruptedPatientAudio) {
      setVspLastInterruptionNotice(
        'Interrupted patient mid-sentence (-0.22 Trust · +0.24 Frustration): allow patient audio to complete before speaking.'
      );
    } else {
      setVspLastInterruptionNotice(null);
    }

    const historyPayload = activeVspMessages.map((m) => ({
      speaker: m.speaker,
      text: m.text,
    }));

    let resolvedNextState: OetVirtualPatientSessionState;
    let resolvedDelta: OetVirtualPatientTurnDelta;
    let resolvedReply: string;
    let resolvedNonverbal: string;

    try {
      const response = await fetch('/api/oet/roleplay-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonOrSlotId: lessonId,
          professionTrack: activeProfession,
          currentState: activeVspState,
          conversationHistory: historyPayload,
          clinicianTranscript: cleanText,
          durationSec,
          interruptedPatientAudio,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        patientReply: string;
        nonverbalCue: string;
        nextState: OetVirtualPatientSessionState;
        delta: OetVirtualPatientTurnDelta;
      };

      resolvedNextState = data.nextState;
      resolvedDelta = data.delta;
      resolvedReply = data.patientReply;
      resolvedNonverbal = data.nonverbalCue;
    } catch {
      const localStep = advanceVirtualPatientState({
        card,
        state: activeVspState,
        clinicianTranscript: cleanText,
        durationSec,
        interruptedPatientAudio,
      });
      const localReply = buildDeterministicVirtualPatientReply({
        card,
        state: localStep.nextState,
        newlyUnlockedSecrets: localStep.newlyUnlockedSecrets,
        interceptedLockedSecret: localStep.interceptedLockedSecret,
      });
      resolvedNextState = localStep.nextState;
      resolvedDelta = localStep.delta;
      resolvedReply = localReply.patientReply;
      resolvedNonverbal = localReply.nonverbalCue;
    }

    const newClinicianSub: OetSpeakingTurnSubmission = {
      exchangeId,
      transcript: cleanText,
      durationSec,
      inputMode,
      phonationRatio,
      longPauseCount,
      interruptedPatientAudio,
      patientWordsInExchange,
    };

    setVspStateByTrack((prev) => ({
      ...prev,
      [activeProfession]: resolvedNextState,
    }));
    setVspTurnsByTrack((prev) => ({
      ...prev,
      [activeProfession]: [...prev[activeProfession], newClinicianSub],
    }));
    setVspMessagesByTrack((prev) => ({
      ...prev,
      [activeProfession]: [
        ...prev[activeProfession],
        {
          id: `clin-${nextTurnNumber}-${Date.now()}`,
          speaker: 'clinician',
          text: cleanText,
          interrupted: interruptedPatientAudio,
          delta: resolvedDelta,
        },
        {
          id: `pat-${nextTurnNumber}-${Date.now()}`,
          speaker: 'patient',
          nonverbalCue: resolvedNonverbal,
          text: resolvedReply,
        },
      ],
    }));

    setVspSendingTurn(false);

    if (resolvedDelta.newlyUnlockedSecretIds.length > 0) {
      showToast(
        `Hidden ICE Cue Unlocked! Rapport climbed to ${Math.round(resolvedNextState.trust * 100)}%.`,
        'success'
      );
    } else if (resolvedNextState.encounterTerminatedEarly) {
      showToast(
        'Patient ended the encounter early after repeated rapport breakdowns — review the Causal Debrief below.',
        'warn'
      );
    }

    speakEnglishText(resolvedReply, 1.0, patientVoice);
  }

  async function handleToggleVspVoiceRecording() {
    setMicError(null);
    if (vspRecording) {
      const recorder = getRecorder();
      setVspRecording(false);
      setMicBars(EMPTY_MIC_BARS);
      try {
        const recorded = await recorder.stop();
        if (
          recorded.vadTelemetry &&
          recorded.vadTelemetry.sampledFrames >= 12 &&
          recorded.vadTelemetry.phonationRatio < 0.02
        ) {
          showToast(
            'No speech detected — check your microphone and speak clearly in English.',
            'warn'
          );
          setRecordingElapsedSec(0);
          return;
        }
        setVspTranscribing(true);
        const extension = recorded.mimeType.includes('mp4')
          ? 'm4a'
          : recorded.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recorded.blob],
          `vsp-turn-${activeVspTurns.length + 1}.${extension}`,
          { type: recorded.mimeType || 'audio/webm' }
        );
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
          const payload = (await response.json()) as {
            error?: string;
            transcript?: string;
            verifiedDurationSec?: number;
          };
          if (!response.ok || !payload.transcript?.trim()) {
            showToast(
              payload.error ??
                'Could not transcribe clinic audio — try speaking again or use Quiet-Lab typed mode.',
              'warn'
            );
            return;
          }
          await dispatchAdaptiveVspTurn({
            transcript: payload.transcript.trim(),
            durationSec: payload.verifiedDurationSec ?? recorded.durationSec,
            inputMode: 'voice',
            phonationRatio: recorded.vadTelemetry?.phonationRatio,
            longPauseCount: recorded.vadTelemetry?.longPauseCount,
            interruptedPatientAudio: vspInterruptedFlag,
          });
        } finally {
          window.clearTimeout(timeoutId);
          setVspTranscribing(false);
          setRecordingElapsedSec(0);
        }
      } catch (error) {
        const friendly = mapAudioError(error);
        setMicError(friendly);
        showToast(friendly, 'warn');
        setVspTranscribing(false);
        setRecordingElapsedSec(0);
      }
      return;
    }

    const wasPatientSpeaking = getTtsPlaybackSnapshot().phase === 'playing';
    setVspInterruptedFlag(wasPatientSpeaking);
    if (wasPatientSpeaking) {
      showToast(
        'Interrupted patient audio (-0.22 Trust) — let the patient finish speaking next turn.',
        'warn'
      );
    }
    stopSpeechPlayback();
    setRecordingElapsedSec(0);
    setMicBars(EMPTY_MIC_BARS);
    setClockRunning(true);

    try {
      await getRecorder().start({
        onLevels: (frame) => setMicBars(frame.bars),
      });
      setVspRecording(true);
    } catch (error) {
      const friendly = mapAudioError(error);
      setMicError(friendly);
      showToast(friendly, 'warn');
    }
  }

  function handleSendTypedVspTurn() {
    const clean = vspDraftText.trim();
    if (!clean) return;
    const wasPatientSpeaking = getTtsPlaybackSnapshot().phase === 'playing';
    if (wasPatientSpeaking) {
      stopSpeechPlayback();
    }
    void dispatchAdaptiveVspTurn({
      transcript: clean,
      durationSec: Math.max(8, Math.round(countMessageWords(clean) / 2.2)),
      inputMode: 'typed_quiet_lab',
      interruptedPatientAudio: wasPatientSpeaking,
    });
  }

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
    const activeTurnPayload =
      consultMode === 'adaptive_vsp' ? activeVspTurns : structuredTurns;
    const answered = activeTurnPayload.filter(
      (t) => t.transcript.trim().length > 0
    );
    if (answered.length === 0) {
      showToast(
        'Record or type at least one clinician consultation response before submitting.',
        'warn'
      );
      return;
    }
    if (
      consultMode === 'adaptive_vsp' &&
      answered.length < 3 &&
      !activeVspState.encounterTerminatedEarly
    ) {
      showToast(
        'Complete at least 3 adaptive consultation turns before grading your full 5-minute encounter.',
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

    const localBiometrics =
      consultMode === 'adaptive_vsp'
        ? scanOetSpeakingConsultation(card, activeVspTurns)
        : null;

    startEvaluating(async () => {
      const res = await submitOetSpeakingMasteryAction({
        lessonId,
        professionTrack: activeProfession,
        prepCheckedIds,
        turns: activeTurnPayload.slice(0, 8),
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

      const mergedEval: OetSpeakingEvaluationResult = localBiometrics
        ? {
            ...res.evaluation,
            telemetry: {
              ...res.evaluation.telemetry,
              interruptedTurnCount: localBiometrics.interruptedTurnCount,
              overlongUnchunkedTurnCount:
                localBiometrics.overlongUnchunkedTurnCount,
              clinicianTalkSharePct: localBiometrics.clinicianTalkSharePct,
              unlockedIceSecretsCount: activeVspState.unlockedSecretIds.length,
              totalIceSecretsCount: card.gatedIceSecrets?.length ?? 0,
            },
          }
        : res.evaluation;

      setEvaluationByTrack((prev) => ({
        ...prev,
        [activeProfession]: mergedEval,
      }));
      setClockRunning(false);
      onEvaluationSaved(res.completedStages, mergedEval.passed);

      showToast(
        mergedEval.passed
          ? `OET Speaking Passed! ${mergedEval.scaledScore} (Grade ${mergedEval.grade})${mergedEval.ahpra360Ready ? ' · AHPRA 360+ Ready!' : ''}`
          : `Evaluated at ${mergedEval.scaledScore} (Grade ${mergedEval.grade}) — inspect Calgary-Cambridge A1–E5 feedback below.`,
        mergedEval.passed ? 'success' : 'warn'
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
            {/* 5-Profession OSCE Role-Play Track Switcher */}
            <div
              className="oet-profession-toggle oet-profession-toggle-five"
              role="group"
              aria-label="Switch clinical profession OSCE Role-Play Card"
            >
              {ALL_ACTIVE_PROFESSIONS.map((prof) => (
                <button
                  key={prof}
                  type="button"
                  className={`oet-prof-btn${activeProfession === prof ? ' is-active' : ''}`}
                  aria-pressed={activeProfession === prof}
                  onClick={() => handleSwitchProfession(prof)}
                >
                  <Stethoscope size={14} aria-hidden="true" />
                  <span>{PROFESSION_TRACK_LABELS[prof]}</span>
                </button>
              ))}
            </div>

            {/* 3-Mode Consultation Switcher: Adaptive AI Patient | Guided Script | 2-Up Co-Op */}
            <div
              className="oet-profession-toggle"
              role="group"
              aria-label="Select Adaptive AI Patient, Guided 3-Turn Script, or 2-Up Colleague OSCE Co-Op mode"
            >
              <button
                type="button"
                className={`oet-prof-btn${consultMode === 'adaptive_vsp' ? ' is-active' : ''}`}
                aria-pressed={consultMode === 'adaptive_vsp'}
                onClick={() => setConsultMode('adaptive_vsp')}
              >
                <Activity size={15} aria-hidden="true" />
                <span>Adaptive AI Patient (Trust-Gated)</span>
              </button>
              <button
                type="button"
                className={`oet-prof-btn${consultMode === 'solo' ? ' is-active' : ''}`}
                aria-pressed={consultMode === 'solo'}
                onClick={() => setConsultMode('solo')}
              >
                <Mic size={15} aria-hidden="true" />
                <span>Guided 3-Turn Script</span>
              </button>
              <button
                type="button"
                className={`oet-prof-btn${consultMode === 'coop' ? ' is-active' : ''}`}
                aria-pressed={consultMode === 'coop'}
                onClick={() => setConsultMode('coop')}
              >
                <Users size={15} aria-hidden="true" />
                <span>2-Up Colleague Co-Op</span>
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

          <div
            className="oet-profession-toggle"
            role="group"
            aria-label="Choose Same-PC Pass Headset or 2-Laptop Live Pair Code"
          >
            <button
              type="button"
              className={`oet-prof-btn${coopChannel === 'same_pc' ? ' is-active' : ''}`}
              aria-pressed={coopChannel === 'same_pc'}
              onClick={() => setCoopChannel('same_pc')}
            >
              <span>Same-PC Pass Headset</span>
            </button>
            <button
              type="button"
              className={`oet-prof-btn${coopChannel === 'two_laptop' ? ' is-active' : ''}`}
              aria-pressed={coopChannel === 'two_laptop'}
              onClick={() => setCoopChannel('two_laptop')}
            >
              <span>2-Laptop Live Pair Code</span>
            </button>
          </div>

          {coopChannel === 'two_laptop' ? (
            <NetworkedCoopRoomBar
              topicId={`oet-${lessonId}-${activeProfession}`}
              topicTitle={`${card.cardTitle} (${PROFESSION_TRACK_LABELS[activeProfession]})`}
              taskCue={card.candidateBackgroundText}
              hostRoleLabel={`Clinician (${PROFESSION_CLINICIAN_ROLES[activeProfession]})`}
              partnerRoleLabel={`Patient (${card.patientPersonaName})`}
              draftTurnTranscript={vspDraftText}
              surface="oet"
            />
          ) : null}

          <div className="oet-coop-seats-grid">
            <div className="oet-coop-seat-card is-clinician">
              <span className="oet-box-label">
                {seatAClinician} · Active Candidate
              </span>
              <p className="oet-module-subtitle">
                Reads ONLY the Official Clinician Role-Play Card below and
                conducts the 5-minute consultation in{' '}
                {PROFESSION_CLINICIAN_ROLES[activeProfession]} role.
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

        {/* RIGHT COLUMN: Adaptive Trust-Gated VSP OR Guided/Co-Op Multi-Turn Consultation */}
        <div
          className={`oet-writing-editor-pane${mobileTab !== 'consultation' ? ' is-mobile-hidden' : ''}`}
        >
          {consultMode === 'adaptive_vsp' ? (
            <div className="oet-writing-editor-card">
              <div className="oet-checker-head">
                <div>
                  <div className="oet-doc-title">
                    Adaptive Trust-Gated Virtual Patient (Turn{' '}
                    {activeVspTurns.length} / 7)
                  </div>
                  <p className="oet-module-subtitle">
                    Build authentic rapport to unlock both hidden ICE cues —
                    interrupting, lecturing, or unexplained jargon keeps cues
                    locked.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={handleResetAdaptiveVsp}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Reset Encounter</span>
                </button>
              </div>

              {/* Live Patient Rapport (tau) & Tension (phi) + Hidden ICE Cue Shields HUD */}
              <div className="oet-vsp-hud-card">
                <div className="oet-vsp-hud-top">
                  <span className="oet-gold-crest">
                    <Activity size={13} aria-hidden="true" />
                    <span>
                      PATIENT DEMEANOR:{' '}
                      {VSP_EMOTION_LABELS[activeVspState.emotionTag].toUpperCase()}
                    </span>
                  </span>
                  <span className="oet-scope-pill mono">
                    Rapport τ {Math.round(activeVspState.trust * 100)}% ·
                    Tension φ {Math.round(activeVspState.frustration * 100)}%
                  </span>
                </div>

                <div className="oet-vsp-gauges-grid">
                  <div className="oet-vsp-gauge-box">
                    <div className="oet-criterion-card-head">
                      <span className="oet-vsp-gauge-label">
                        Patient Rapport (τ)
                      </span>
                      <span className="mono oet-criterion-card-score">
                        {Math.round(activeVspState.trust * 100)}%
                      </span>
                    </div>
                    <div className="oet-progress-track">
                      <div
                        className="oet-progress-fill"
                        style={{
                          width: `${Math.round(activeVspState.trust * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="oet-vsp-gauge-box">
                    <div className="oet-criterion-card-head">
                      <span className="oet-vsp-gauge-label">
                        Patient Tension (φ)
                      </span>
                      <span
                        className="mono oet-criterion-card-score"
                        style={{ color: '#B45309' }}
                      >
                        {Math.round(activeVspState.frustration * 100)}%
                      </span>
                    </div>
                    <div className="oet-progress-track">
                      <div
                        className="oet-vsp-tension-fill"
                        style={{
                          width: `${Math.round(activeVspState.frustration * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Locked / Unlocked ICE Cue Shields (never reveals locked content!) */}
                <div className="oet-vsp-ice-shields">
                  {(card.gatedIceSecrets ?? []).map((secret, idx) => {
                    const isUnlocked = activeVspState.unlockedSecretIds.includes(
                      secret.id
                    );
                    return (
                      <div
                        key={secret.id}
                        className={`oet-vsp-ice-shield${isUnlocked ? ' is-unlocked' : ''}`}
                      >
                        {isUnlocked ? (
                          <Unlock size={14} aria-hidden="true" />
                        ) : (
                          <Lock size={14} aria-hidden="true" />
                        )}
                        <span>
                          {isUnlocked
                            ? `ICE Cue ${idx + 1} Unlocked ✓ — ${secret.cueLabel} (${secret.targetIndicatorCode})`
                            : `Hidden ICE Cue ${idx + 1}: Locked (Earn Rapport to Unlock)`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {vspLastInterruptionNotice ? (
                <div className="oet-nopen-rule-banner" role="status">
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>{vspLastInterruptionNotice}</span>
                </div>
              ) : null}

              {micError ? (
                <div className="oet-preflight-alerts" role="alert">
                  <div className="oet-box-label" style={{ color: '#991B1B' }}>
                    Microphone / Upload Notice
                  </div>
                  <p className="oet-regulator-rule-text">{micError}</p>
                </div>
              ) : null}

              {/* Live Adaptive Conversation Transcript Stream */}
              <div className="oet-vsp-transcript-stream">
                {activeVspMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`oet-vsp-bubble${msg.speaker === 'patient' ? ' is-patient' : ' is-clinician'}`}
                  >
                    <div className="oet-dossier-term-row">
                      <span className="oet-box-label">
                        {msg.speaker === 'patient'
                          ? card.patientPersonaName
                          : `${PROFESSION_CLINICIAN_ROLES[activeProfession]} (You)`}
                      </span>
                      {msg.speaker === 'patient' ? (
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() =>
                            speakEnglishText(msg.text, 1.0, patientVoice)
                          }
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>Replay</span>
                        </button>
                      ) : msg.interrupted ? (
                        <span className="oet-cutoff-chip is-alert">
                          Interrupted Patient (-0.22 τ)
                        </span>
                      ) : null}
                    </div>
                    {msg.nonverbalCue ? (
                      <div className="oet-vsp-nonverbal">{msg.nonverbalCue}</div>
                    ) : null}
                    <p className="oet-quote-text">{msg.text}</p>
                    {msg.delta ? (
                      <div className="oet-vsp-turn-deltas">
                        {msg.delta.positiveDrivers.map((drv) => (
                          <span key={drv} className="oet-cutoff-chip">
                            {drv}
                          </span>
                        ))}
                        {msg.delta.negativePenalties.map((pen) => (
                          <span key={pen} className="oet-cutoff-chip is-alert">
                            {pen}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Adaptive Voice / Typed Response Composer */}
              {!activeVspState.encounterTerminatedEarly &&
              activeVspTurns.length < 7 ? (
                <div className="oet-vsp-composer">
                  <div className="oet-turn-recorder-bar">
                    <button
                      type="button"
                      className={`btn ${vspRecording ? 'btn-danger' : 'btn-primary'} btn-sm`}
                      disabled={vspTranscribing || vspSendingTurn}
                      onClick={handleToggleVspVoiceRecording}
                    >
                      {vspTranscribing ? (
                        <>
                          <Loader2
                            size={14}
                            className="spin-icon"
                            aria-hidden="true"
                          />
                          <span>Transcribing...</span>
                        </>
                      ) : vspRecording ? (
                        <>
                          <Square size={14} aria-hidden="true" />
                          <span>
                            Stop &amp; Send Voice ({recordingElapsedSec}s)
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic size={14} aria-hidden="true" />
                          <span>Speak Next Turn (Live Voice)</span>
                        </>
                      )}
                    </button>

                    <span className="oet-scope-pill mono">
                      Turn {activeVspTurns.length + 1} of 7 · Target 3–6 turns
                    </span>
                  </div>

                  {vspRecording ? (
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

                  <label htmlFor="oet-vsp-typed-input" className="sr-only">
                    Quiet-Lab typed clinician response
                  </label>
                  <div className="oet-vsp-typed-row">
                    <textarea
                      id="oet-vsp-typed-input"
                      className="oet-turn-textarea"
                      rows={3}
                      disabled={vspSendingTurn || vspRecording}
                      placeholder="Or type a Quiet-Lab clinical turn (open question, cue empathy, plain-English chunk-and-check)..."
                      value={vspDraftText}
                      onChange={(e) => setVspDraftText(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-teal"
                      disabled={
                        vspSendingTurn ||
                        vspRecording ||
                        vspDraftText.trim().length < 4
                      }
                      onClick={handleSendTypedVspTurn}
                    >
                      <Send size={15} aria-hidden="true" />
                      <span>{vspSendingTurn ? 'Patient Replying...' : 'Send Turn'}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="oet-writing-submit-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={
                    isEvaluating ||
                    vspSendingTurn ||
                    vspRecording ||
                    vspTranscribing ||
                    (activeVspTurns.length < 3 &&
                      !activeVspState.encounterTerminatedEarly)
                  }
                  onClick={handleEvaluateConsultation}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  <span>
                    {isEvaluating
                      ? 'Grading Full 5-Minute Consultation...'
                      : 'Finish & Grade Full 5-Minute Consultation (9 OET Criteria)'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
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
          )}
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

          {/* Clinical Prosody & Conversational Biometrics Strip */}
          <div className="oet-prosody-biometrics-grid">
            <div className="oet-biometric-tile">
              <span className="oet-idiom-meta-label">
                Premature Interruptions
              </span>
              <strong className="mono">
                {activeEvaluation.telemetry.interruptedTurnCount ?? 0}
              </strong>
            </div>
            <div className="oet-biometric-tile">
              <span className="oet-idiom-meta-label">
                &gt;25s Unchunked Monologues
              </span>
              <strong className="mono">
                {activeEvaluation.telemetry.overlongUnchunkedTurnCount ?? 0}
              </strong>
            </div>
            <div className="oet-biometric-tile">
              <span className="oet-idiom-meta-label">
                Clinician Talk-Time Share
              </span>
              <strong className="mono">
                {activeEvaluation.telemetry.clinicianTalkSharePct !== null &&
                activeEvaluation.telemetry.clinicianTalkSharePct !== undefined
                  ? `${activeEvaluation.telemetry.clinicianTalkSharePct}% (Target 45–70%)`
                  : 'Guided Script'}
              </strong>
            </div>
            <div className="oet-biometric-tile">
              <span className="oet-idiom-meta-label">
                Hidden ICE Cues Unlocked
              </span>
              <strong className="mono">
                {activeEvaluation.telemetry.unlockedIceSecretsCount ??
                  activeVspState.unlockedSecretIds.length}{' '}
                / {card.gatedIceSecrets?.length ?? 2}
              </strong>
            </div>
          </div>

          {/* Post-Encounter Causal Trust-Trajectory SVG Debrief Chart */}
          {activeVspState.trajectory.length > 0 ? (
            <div className="oet-vsp-debrief-card">
              <div className="oet-checker-head">
                <div>
                  <div className="oet-doc-title">
                    Causal Trust (τ) &amp; Tension (φ) Trajectory Debrief
                  </div>
                  <p className="oet-module-subtitle">
                    Emerald line = Patient Rapport (τ); dashed amber line =
                    Frustration (φ); horizontal guides show ICE unlock thresholds
                    θ₁ and θ₂.
                  </p>
                </div>
              </div>

              {(() => {
                const startTrust = card.initialPatientState?.trust ?? 0.42;
                const startFrust = card.initialPatientState?.frustration ?? 0.38;
                const points = [
                  {
                    label: 'Start',
                    trust: startTrust,
                    frustration: startFrust,
                    unlocked: false,
                  },
                  ...activeVspState.trajectory.map((step) => ({
                    label: `T${step.turnIndex}`,
                    trust: step.trustAfter,
                    frustration: step.frustrationAfter,
                    unlocked: step.newlyUnlockedSecretIds.length > 0,
                  })),
                ];
                const padLeft = 46;
                const padRight = 56;
                const padTop = 18;
                const padBottom = 34;
                const plotW = 620 - padLeft - padRight;
                const plotH = 210 - padTop - padBottom;
                const xFor = (idx: number) =>
                  points.length <= 1
                    ? padLeft
                    : padLeft + (idx / (points.length - 1)) * plotW;
                const yFor = (val: number) =>
                  padTop + (1 - Math.max(0, Math.min(1, val))) * plotH;

                const trustPath = points
                  .map((p, idx) => `${xFor(idx)},${yFor(p.trust)}`)
                  .join(' ');
                const frustPath = points
                  .map((p, idx) => `${xFor(idx)},${yFor(p.frustration)}`)
                  .join(' ');

                const theta1 = card.gatedIceSecrets?.[0]?.trustThreshold ?? 0.55;
                const theta2 = card.gatedIceSecrets?.[1]?.trustThreshold ?? 0.68;

                return (
                  <div className="oet-vsp-svg-wrap">
                    <svg
                      viewBox="0 0 620 210"
                      className="oet-vsp-trajectory-svg"
                      role="img"
                      aria-label="Causal Trust and Frustration Trajectory Chart across consultation turns"
                    >
                      {[0, 0.5, 1].map((tick) => (
                        <g key={tick}>
                          <line
                            x1={padLeft}
                            y1={yFor(tick)}
                            x2={620 - padRight}
                            y2={yFor(tick)}
                            stroke="#E2E8F0"
                            strokeWidth="1"
                          />
                          <text
                            x={padLeft - 8}
                            y={yFor(tick) + 4}
                            textAnchor="end"
                            fontSize="12"
                            fill="#475569"
                          >
                            {Math.round(tick * 100)}%
                          </text>
                        </g>
                      ))}

                      {/* Threshold Guide Lines theta1 & theta2 */}
                      <line
                        x1={padLeft}
                        y1={yFor(theta1)}
                        x2={620 - padRight}
                        y2={yFor(theta1)}
                        stroke="#0F766E"
                        strokeDasharray="4 4"
                        strokeWidth="1.2"
                      />
                      <text
                        x={620 - padRight + 6}
                        y={yFor(theta1) + 4}
                        fontSize="12"
                        fontWeight="700"
                        fill="#0F766E"
                      >
                        θ₁ {Math.round(theta1 * 100)}%
                      </text>

                      <line
                        x1={padLeft}
                        y1={yFor(theta2)}
                        x2={620 - padRight}
                        y2={yFor(theta2)}
                        stroke="#065F46"
                        strokeDasharray="4 4"
                        strokeWidth="1.2"
                      />
                      <text
                        x={620 - padRight + 6}
                        y={yFor(theta2) + 4}
                        fontSize="12"
                        fontWeight="700"
                        fill="#065F46"
                      >
                        θ₂ {Math.round(theta2 * 100)}%
                      </text>

                      {/* Frustration (phi) dashed amber curve */}
                      <polyline
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                        points={frustPath}
                      />

                      {/* Trust (tau) solid emerald curve */}
                      <polyline
                        fill="none"
                        stroke="#059669"
                        strokeWidth="3"
                        points={trustPath}
                      />

                      {points.map((pt, idx) => (
                        <g key={`${pt.label}-${idx}`}>
                          <circle
                            cx={xFor(idx)}
                            cy={yFor(pt.frustration)}
                            r="4"
                            fill="#D97706"
                          />
                          <circle
                            cx={xFor(idx)}
                            cy={yFor(pt.trust)}
                            r={pt.unlocked ? 6.5 : 4.5}
                            fill={pt.unlocked ? '#F59E0B' : '#059669'}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                          <text
                            x={xFor(idx)}
                            y={210 - 10}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="700"
                            fill="#334155"
                          >
                            {pt.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                );
              })()}

              {/* Turn-by-Turn Causal Driver & Penalty Log */}
              <div className="oet-vsp-causal-log">
                {activeVspState.trajectory.map((step) => (
                  <div key={step.turnIndex} className="oet-vsp-causal-row">
                    <div className="oet-module-eyebrow">
                      <span className="oet-scope-pill mono">
                        Turn {step.turnIndex}
                      </span>
                      <span className="oet-cutoff-chip mono">
                        τ {Math.round(step.trustBefore * 100)}% →{' '}
                        {Math.round(step.trustAfter * 100)}%
                      </span>
                      <span className="oet-scope-pill mono">
                        φ {Math.round(step.frustrationBefore * 100)}% →{' '}
                        {Math.round(step.frustrationAfter * 100)}%
                      </span>
                      {step.newlyUnlockedSecretIds.length > 0 ? (
                        <span className="oet-cutoff-chip">
                          Unlocked ICE Cue ✓
                        </span>
                      ) : null}
                      {step.interceptedLockedSecretId ? (
                        <span className="oet-cutoff-chip is-alert">
                          Locked Cue Guarded 🔒
                        </span>
                      ) : null}
                    </div>
                    <p className="oet-criterion-card-note">
                      “{step.clinicianExcerpt}”
                    </p>
                    <div className="oet-vsp-turn-deltas">
                      {step.positiveDrivers.map((d) => (
                        <span key={d} className="oet-cutoff-chip">
                          {d}
                        </span>
                      ))}
                      {step.negativePenalties.map((p) => (
                        <span key={p} className="oet-cutoff-chip is-alert">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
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
