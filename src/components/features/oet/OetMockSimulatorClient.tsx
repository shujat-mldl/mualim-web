'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  Pause,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Square,
  Stethoscope,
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
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  submitOetArenaMockAction,
  type SubmitOetArenaMockResult,
} from '@/lib/oet/actions';
import { assignClinicalVoicesForExtract } from '@/lib/oet/listening-evaluator';
import {
  countOetWords,
  highlightOetProofSpans,
} from '@/lib/oet/reading-evaluator';
import {
  mapOetScoreToGrade,
  OET_REGULATOR_ORDER,
  OET_REGULATOR_PROFILES,
} from '@/lib/oet/score-math';
import { scanOetSpeakingConsultation } from '@/lib/oet/speaking-evaluator';
import {
  extractOetLetterBody,
  scanOetClinicalLetterDraft,
} from '@/lib/oet/writing-evaluator';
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
  OetActiveProfession,
  OetCaseNoteTriageDecision,
  OetMockAttemptSummary,
  OetMockExamFormId,
  OetProfessionRolePlayCard,
  OetProfessionWritingCasePacket,
  OetRegulatorId,
  OetSimulationBundle,
  OetSpeakingTurnSubmission,
} from '@/types/oet';

interface OetMockSimulatorClientProps {
  studentFirstName: string;
  bundle: OetSimulationBundle;
}

type ArenaPaperTab =
  | 'listening'
  | 'reading_part_a'
  | 'reading_parts_bc'
  | 'writing'
  | 'speaking';

const EMPTY_MIC_BARS: readonly number[] = Array.from({ length: 16 }, () => 0);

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

const PROFESSION_SIGNOFF_ROLES: Record<OetActiveProfession, string> = {
  medicine: 'General Practitioner',
  nursing: 'Registered Nurse',
  pharmacy: 'Pharmacist',
  dentistry: 'Dentist',
  physiotherapy: 'Physiotherapist',
};

const COOP_PEER_CHECKLIST = [
  { id: 'warm_agenda', label: 'Warm Agenda & Role (A1 / C1)' },
  { id: 'single_stem_d3', label: 'Single-Stem Open Question (D3)' },
  { id: 'cue_empathy', label: 'Cue-Specific Empathy & ICE (A2 / B2)' },
  {
    id: 'lay_chunk_check',
    label: 'Zero Unexplained Jargon + 20s Chunk-Check (E2 / E3)',
  },
  {
    id: 'graded_safety',
    label: 'Collaborative Graded Modal & Safety-Net (A4 / E5)',
  },
] as const;

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildFormalHeaderScaffold(
  packet: OetProfessionWritingCasePacket
): string {
  const salutationName = packet.recipientNameAndTitle.split(',')[0]?.trim() ?? 'Colleague';
  const signOffRole =
    PROFESSION_SIGNOFF_ROLES[packet.profession] ?? 'General Practitioner';
  return [
    packet.recipientNameAndTitle,
    ...packet.recipientAddressLines,
    '',
    '18 October 2026',
    '',
    `Dear ${salutationName},`,
    '',
    `Re: ${packet.patientHeaderLine}`,
    '',
    'I am writing to ',
    '',
    'Yours sincerely,',
    '',
    signOffRole,
  ].join('\n');
}

export function OetMockSimulatorClient({
  studentFirstName,
  bundle,
}: OetMockSimulatorClientProps) {
  const { showToast } = useToast();
  const [isSubmitting, startSubmitTransition] = useTransition();

  const paperSet = useMemo(() => bundle.paperSet ?? {}, [bundle.paperSet]);
  const canSwitchProfession =
    bundle.slot.mode === 'full_mock_medicine' ||
    bundle.slot.mode === 'full_mock_nursing' ||
    bundle.slot.mode === 'case_note_triage_gauntlet' ||
    bundle.slot.mode === 'dual_card_osce';

  const hasExamForms = Boolean(paperSet.examForms);
  const [selectedExamForm, setSelectedExamForm] = useState<OetMockExamFormId>(
    paperSet.defaultExamForm ?? 'form_a'
  );

  const activeFormBank = paperSet.examForms?.[selectedExamForm] ?? null;
  const activeListeningPaper =
    activeFormBank?.listeningPaper ?? paperSet.listeningPaper;
  const activeReadingPartAPaper =
    activeFormBank?.readingPartAPaper ?? paperSet.readingPartAPaper;
  const activeReadingPartsBCPaper =
    activeFormBank?.readingPartsBCPaper ?? paperSet.readingPartsBCPaper;

  const availableTabs = useMemo<ArenaPaperTab[]>(() => {
    const tabs: ArenaPaperTab[] = [];
    if (activeListeningPaper) tabs.push('listening');
    if (activeReadingPartAPaper) tabs.push('reading_part_a');
    if (activeReadingPartsBCPaper) tabs.push('reading_parts_bc');
    if (paperSet.writingCasePacketByProfession) tabs.push('writing');
    if (paperSet.speakingCardsByProfession) tabs.push('speaking');
    return tabs;
  }, [
    activeListeningPaper,
    activeReadingPartAPaper,
    activeReadingPartsBCPaper,
    paperSet.writingCasePacketByProfession,
    paperSet.speakingCardsByProfession,
  ]);

  const [activeTab, setActiveTab] = useState<ArenaPaperTab>(
    availableTabs[0] ?? 'reading_part_a'
  );
  const [activeProfession, setActiveProfession] = useState<OetActiveProfession>(
    bundle.activeProfession
  );
  const [targetRegulator, setTargetRegulator] = useState<OetRegulatorId>(
    bundle.targetRegulator
  );

  // Main countdown clock + Reading Part A dedicated 15m lock clock
  const totalExamSeconds = bundle.slot.durationMin * 60;
  const [remainingSec, setRemainingSec] = useState(totalExamSeconds);
  const [timerRunning, setTimerRunning] = useState(false);

  const partATimeLimit = activeReadingPartAPaper?.timeLimitSeconds ?? 900;
  const [partARemainingSec, setPartARemainingSec] = useState(partATimeLimit);
  const [partATimerRunning, setPartATimerRunning] = useState(false);
  const [partALocked, setPartALocked] = useState(false);

  // Listening state (strict ONCE ONLY play tracking per extract + Quiet-Lab transcript reveal)
  const [listeningAnswers, setListeningAnswers] = useState<
    Record<string, string>
  >({});
  const [playedExtractIds, setPlayedExtractIds] = useState<
    Record<string, boolean>
  >({});
  const [playingExtractId, setPlayingExtractId] = useState<string | null>(null);
  const [quietTranscriptOpen, setQuietTranscriptOpen] = useState<
    Record<string, boolean>
  >({});

  // Reading state
  const [readingPartAAnswers, setReadingPartAAnswers] = useState<
    Record<string, string>
  >({});
  const [readingPartsBCAnswers, setReadingPartsBCAnswers] = useState<
    Record<string, string>
  >({});

  // Writing state (preserved per profession track across all 5 active professions)
  const [triageByProf, setTriageByProf] = useState<
    Record<OetActiveProfession, Record<string, OetCaseNoteTriageDecision>>
  >({
    medicine: {},
    nursing: {},
    pharmacy: {},
    dentistry: {},
    physiotherapy: {},
  });
  const [draftByProf, setDraftByProf] = useState<
    Record<OetActiveProfession, string>
  >({
    medicine: '',
    nursing: '',
    pharmacy: '',
    dentistry: '',
    physiotherapy: '',
  });
  const [showGradeAModel, setShowGradeAModel] = useState(false);

  // Dual-Card OSCE Speaking state (Card 1 + Card 2 preserved per profession track)
  const [activeOsceCardIndex, setActiveOsceCardIndex] = useState<0 | 1>(0);
  const [coopMode, setCoopMode] = useState(false);
  const [coopSwapped, setCoopSwapped] = useState(false);
  const [secretBriefVisible, setSecretBriefVisible] = useState(false);
  const [peerCheckedIds, setPeerCheckedIds] = useState<Record<string, boolean>>(
    {}
  );
  const [speakingTurnsByKey, setSpeakingTurnsByKey] = useState<
    Record<string, OetSpeakingTurnSubmission>
  >({});
  const [quietTypedTurnIds, setQuietTypedTurnIds] = useState<
    Record<string, boolean>
  >({});

  // Voice recording controller state
  const [recordingTurnId, setRecordingTurnId] = useState<string | null>(null);
  const [transcribingTurnId, setTranscribingTurnId] = useState<string | null>(
    null
  );
  const [micBars, setMicBars] = useState<readonly number[]>(EMPTY_MIC_BARS);
  const [pendingRetryAudio, setPendingRetryAudio] = useState<{
    turnId: string;
    result: RecordedAudioResult;
  } | null>(null);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const recordingStartRef = useRef<number>(0);

  // Submission & Attempt History state
  const [result, setResult] = useState<SubmitOetArenaMockResult | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<OetMockAttemptSummary[]>(
    bundle.recentAttempts
  );

  // Main countdown effect
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Reading Part A 15m lock countdown effect
  useEffect(() => {
    if (!partATimerRunning || partALocked) return;
    const id = window.setInterval(() => {
      setPartARemainingSec((prev) => {
        if (prev <= 1) {
          setPartATimerRunning(false);
          setPartALocked(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [partATimerRunning, partALocked]);

  // Cleanup audio & recorder on unmount / lab sign-out
  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current = null;
      setRecordingTurnId(null);
      setMicBars(EMPTY_MIC_BARS);
    });
    return () => {
      unsub();
      stopSpeechPlayback();
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  const activeWritingPacket: OetProfessionWritingCasePacket | null =
    paperSet.writingCasePacketByProfession
      ? (paperSet.writingCasePacketByProfession[activeProfession] ??
        paperSet.writingCasePacketByProfession.medicine)
      : null;

  const activeWritingDraft = draftByProf[activeProfession] ?? '';
  const activeWritingTriage = triageByProf[activeProfession] ?? {};

  const writingBodyExtraction = useMemo(
    () => extractOetLetterBody(activeWritingDraft),
    [activeWritingDraft]
  );

  const writingLiveScan = useMemo(() => {
    if (!activeWritingPacket || activeWritingDraft.trim().length < 20) {
      return null;
    }
    return scanOetClinicalLetterDraft(activeWritingPacket, activeWritingDraft);
  }, [activeWritingPacket, activeWritingDraft]);

  const activeOsceCards: [
    OetProfessionRolePlayCard,
    OetProfessionRolePlayCard,
  ] | null = paperSet.speakingCardsByProfession
    ? (paperSet.speakingCardsByProfession[activeProfession] ??
      paperSet.speakingCardsByProfession.medicine)
    : null;

  const activeOsceCard: OetProfessionRolePlayCard | null = activeOsceCards
    ? activeOsceCards[activeOsceCardIndex]
    : null;

  const activeOsceLiveScan = useMemo(() => {
    if (!activeOsceCard) return null;
    const cardTurns: OetSpeakingTurnSubmission[] = activeOsceCard.exchanges
      .map((ex) => speakingTurnsByKey[ex.id])
      .filter((t): t is OetSpeakingTurnSubmission => Boolean(t));
    if (cardTurns.length === 0) return null;
    return scanOetSpeakingConsultation(activeOsceCard, cardTurns);
  }, [activeOsceCard, speakingTurnsByKey]);

  const regulatorProfile = OET_REGULATOR_PROFILES[targetRegulator];

  function handleSwitchExamForm(nextForm: OetMockExamFormId) {
    if (nextForm === selectedExamForm) return;
    stopSpeechPlayback();
    setSelectedExamForm(nextForm);
    setListeningAnswers({});
    setPlayedExtractIds({});
    setPlayingExtractId(null);
    setQuietTranscriptOpen({});
    setReadingPartAAnswers({});
    setReadingPartsBCAnswers({});
    const nextLimit =
      paperSet.examForms?.[nextForm]?.readingPartAPaper.timeLimitSeconds ?? 900;
    setPartARemainingSec(nextLimit);
    setPartATimerRunning(false);
    setPartALocked(false);
    setResult(null);
    showToast(
      `Switched to ${nextForm === 'form_a' ? 'Form A' : 'Form B'} — fresh 84-item receptive bank loaded.`,
      'success'
    );
  }

  function handlePlayListeningExtract(extractId: string) {
    const extract = activeListeningPaper?.extracts.find(
      (e) => e.id === extractId
    );
    if (!extract) return;
    if (playedExtractIds[extractId]) {
      showToast(
        'Official OET Listening audio plays ONCE ONLY per extract.',
        'warn'
      );
      return;
    }

    stopSpeechPlayback();
    setPlayedExtractIds((prev) => ({ ...prev, [extractId]: true }));
    setPlayingExtractId(extractId);

    const voices = assignClinicalVoicesForExtract(extract.turns);
    const lines = extract.turns.map((turn) => turn.text);
    const controller = playDialogueSequence(lines, {
      voices,
      rate: 0.96,
      onComplete: () => {
        setPlayingExtractId((curr) => (curr === extractId ? null : curr));
      },
      onError: () => {
        setPlayingExtractId((curr) => (curr === extractId ? null : curr));
      },
    });
    if (!controller) {
      setPlayingExtractId((curr) => (curr === extractId ? null : curr));
    }
  }

  async function uploadRecordedTurn(
    turnId: string,
    recorded: RecordedAudioResult
  ) {
    setTranscribingTurnId(turnId);
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const formData = new FormData();
      const ext = recorded.mimeType.includes('mp4')
        ? 'm4a'
        : recorded.mimeType.includes('ogg')
          ? 'ogg'
          : 'webm';
      formData.append('audio', recorded.blob, `oet-osce-${turnId}.${ext}`);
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

      const response = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      let data:
        | {
            error?: string;
            transcript?: string;
            verifiedDurationSec?: number;
          }
        | undefined;
      try {
        data = (await response.json()) as typeof data;
      } catch {
        data = undefined;
      }

      if (!response.ok) {
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: data?.error,
          fallbackMessage: 'Could not transcribe your clinical response.',
        });
        setPendingRetryAudio({ turnId, result: recorded });
        showToast(resolved.message, 'warn');
        return;
      }

      const transcript = (data?.transcript ?? '').trim();
      setPendingRetryAudio(null);

      setSpeakingTurnsByKey((prev) => ({
        ...prev,
        [turnId]: {
          exchangeId: turnId,
          transcript,
          durationSec:
            typeof data?.verifiedDurationSec === 'number' &&
            data.verifiedDurationSec > 0
              ? data.verifiedDurationSec
              : recorded.durationSec,
          inputMode: 'voice',
          phonationRatio: recorded.vadTelemetry?.phonationRatio,
          longPauseCount: recorded.vadTelemetry?.longPauseCount ?? 0,
        },
      }));
      showToast('Voice consultation turn transcribed cleanly.', 'success');
    } catch (err) {
      setPendingRetryAudio({ turnId, result: recorded });
      showToast(
        resolveNetworkCatchError(
          err,
          'Network hiccup while uploading audio — tap Retry Upload.'
        ),
        'warn'
      );
    } finally {
      window.clearTimeout(timer);
      setTranscribingTurnId((curr) => (curr === turnId ? null : curr));
    }
  }

  async function handleToggleRecordTurn(turnId: string) {
    if (recordingTurnId === turnId && recorderRef.current) {
      const activeRec = recorderRef.current;
      recorderRef.current = null;
      setRecordingTurnId(null);
      setMicBars(EMPTY_MIC_BARS);
      try {
        const recorded = await activeRec.stop();
        const elapsed = Math.max(
          recorded.durationSec,
          Math.round((Date.now() - recordingStartRef.current) / 1000)
        );
        await uploadRecordedTurn(turnId, { ...recorded, durationSec: elapsed });
      } catch (err) {
        showToast(mapAudioError(err), 'warn');
      }
      return;
    }

    stopSpeechPlayback();
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }

    try {
      const rec = createAudioRecorder();
      recorderRef.current = rec;
      await rec.start({
        onLevels: (frame) => {
          setMicBars(frame.bars);
        },
      });
      recordingStartRef.current = Date.now();
      setRecordingTurnId(turnId);
    } catch (err) {
      showToast(mapAudioError(err), 'warn');
    }
  }

  function handleTypedTurnChange(turnId: string, transcript: string) {
    const words = countOetWords(transcript);
    setSpeakingTurnsByKey((prev) => ({
      ...prev,
      [turnId]: {
        exchangeId: turnId,
        transcript,
        durationSec: Math.max(15, Math.round((words / 115) * 60)),
        inputMode: 'typed_quiet_lab',
      },
    }));
  }

  function handleSubmitSimulation() {
    stopSpeechPlayback();
    setTimerRunning(false);
    setPartATimerRunning(false);

    const card1Turns: OetSpeakingTurnSubmission[] = activeOsceCards
      ? activeOsceCards[0].exchanges
          .map((ex) => speakingTurnsByKey[ex.id])
          .filter((t): t is OetSpeakingTurnSubmission => Boolean(t))
      : [];
    const card2Turns: OetSpeakingTurnSubmission[] = activeOsceCards
      ? activeOsceCards[1].exchanges
          .map((ex) => speakingTurnsByKey[ex.id])
          .filter((t): t is OetSpeakingTurnSubmission => Boolean(t))
      : [];

    startSubmitTransition(async () => {
      const res = await submitOetArenaMockAction({
        slotId: bundle.slot.id,
        professionTrack:
          bundle.slot.mode === 'reading_part_a_blitz'
            ? 'shared'
            : activeProfession,
        targetRegulator,
        examForm: hasExamForms ? selectedExamForm : undefined,
        partAElapsedSec: activeReadingPartAPaper
          ? Math.max(0, partATimeLimit - partARemainingSec)
          : undefined,
        listeningAnswers: activeListeningPaper ? listeningAnswers : undefined,
        readingPartAAnswers: activeReadingPartAPaper
          ? readingPartAAnswers
          : undefined,
        readingPartsBCAnswers: activeReadingPartsBCPaper
          ? readingPartsBCAnswers
          : undefined,
        writingTriageDecisions: activeWritingPacket
          ? activeWritingTriage
          : undefined,
        writingDraftText: activeWritingPacket ? activeWritingDraft : undefined,
        speakingCard1Turns: activeOsceCards ? card1Turns : undefined,
        speakingCard2Turns: activeOsceCards ? card2Turns : undefined,
        elapsedSec: Math.max(1, totalExamSeconds - remainingSec),
      });

      if (!res.ok) {
        showToast(res.error ?? 'Could not score OET simulation.', 'warn');
        return;
      }

      setResult(res);
      if (res.attempt) {
        setRecentAttempts((prev) => [res.attempt!, ...prev].slice(0, 12));
      }
      showToast(
        res.regulatorVerdict?.passed
          ? `Statement of Results generated — ${res.regulatorVerdict.headline}!`
          : 'Statement of Results generated — inspect paper cutoffs & queued Error-Genome tags below.',
        res.regulatorVerdict?.passed ? 'success' : 'warn'
      );
    });
  }

  const tabLabels: Record<ArenaPaperTab, { label: string; badge: string }> = {
    listening: {
      label: 'Listening (ONCE ONLY)',
      badge: `${Object.values(listeningAnswers).filter((v) => v.trim()).length}/${activeListeningPaper?.questions.length ?? 0}`,
    },
    reading_part_a: {
      label: 'Reading Part A (15m Lock)',
      badge: `${Object.values(readingPartAAnswers).filter((v) => v.trim()).length}/${activeReadingPartAPaper?.questions.length ?? 0}`,
    },
    reading_parts_bc: {
      label: 'Reading Parts B & C',
      badge: `${Object.values(readingPartsBCAnswers).filter((v) => v.trim()).length}/${activeReadingPartsBCPaper?.questions.length ?? 0}`,
    },
    writing: {
      label: 'Writing Case Notes',
      badge: `${writingBodyExtraction.bodyWordCount} body w`,
    },
    speaking: {
      label: 'Dual-Card OSCE Speaking',
      badge: `${
        activeOsceCards
          ? [
              ...activeOsceCards[0].exchanges,
              ...activeOsceCards[1].exchanges,
            ].filter((ex) => (speakingTurnsByKey[ex.id]?.transcript ?? '').trim())
              .length
          : 0
      }/${
        activeOsceCards
          ? activeOsceCards[0].exchanges.length +
            activeOsceCards[1].exchanges.length
          : 0
      } turns`,
    },
  };

  return (
    <div className="oet-hub-shell oet-sim-shell">
      {/* Unified "Units" Daylight Top Bar */}
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/oet" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>OET Healthcare · O8 Arena</span>
          </Link>
        </div>
        <div className="oet-sim-top-pills">
          <span
            className="badge badge-stage-prominent mono"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <Stethoscope size={13} aria-hidden="true" />
            <span>{bundle.slot.id.toUpperCase()} · Official OET Arena</span>
          </span>
          <span className="badge badge-neutral">
            Candidate: {studentFirstName}
          </span>
        </div>
      </div>

      {/* Unified Daylight Exam Command Card */}
      <header
        className="mualim-card oet-sim-command-card"
        data-tour="oet-sim-header"
      >
        <div className="oet-sim-command-top">
          <div className="oet-sim-command-identity">
            <SpeakUpCoachAvatar size={44} variant="natural" />
            <div>
              <h1 className="lesson-stage-heading">{bundle.slot.title}</h1>
              <p className="oet-sim-command-sub">
                Candidate: {studentFirstName} · {bundle.slot.summary}
              </p>
            </div>
          </div>

          <div className="oet-sim-clock-box is-daylight">
            <span className="oet-sim-clock-label">Simulation Clock</span>
            <span className="oet-sim-clock-readout mono">
              <Clock size={17} aria-hidden="true" />
              <span>{formatClock(remainingSec)}</span>
            </span>
            <div className="oet-sim-clock-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setTimerRunning((prev) => !prev)}
              >
                {timerRunning ? (
                  <Pause size={14} aria-hidden="true" />
                ) : (
                  <Play size={14} aria-hidden="true" />
                )}
                <span>{timerRunning ? 'Pause' : 'Start Clock'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setTimerRunning(false);
                  setRemainingSec(totalExamSeconds);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        <div className="oet-sim-controls-strip is-daylight">
          <div className="oet-sim-regulator-picker">
            <label
              htmlFor="oetArenaRegulator"
              className="oet-sim-control-label"
            >
              Target 2026 Regulator
            </label>
            <select
              id="oetArenaRegulator"
              className="oet-sim-select is-daylight"
              value={targetRegulator}
              onChange={(e) =>
                setTargetRegulator(e.target.value as OetRegulatorId)
              }
            >
              {OET_REGULATOR_ORDER.map((regId) => (
                <option key={regId} value={regId}>
                  {OET_REGULATOR_PROFILES[regId].shortLabel}
                </option>
              ))}
            </select>
          </div>

          {hasExamForms && paperSet.examForms ? (
            <div
              className="oet-exam-form-switcher"
              role="group"
              aria-label="Select Full Mock Exam Form"
            >
              <span className="oet-sim-control-label">
                Endurance Paper Bank (Zero-Overlap Retakes)
              </span>
              <div className="oet-exam-form-pills">
                {(['form_a', 'form_b'] as const).map((formId) => (
                  <button
                    key={formId}
                    type="button"
                    className={`oet-exam-form-btn is-daylight${selectedExamForm === formId ? ' is-active' : ''}`}
                    aria-pressed={selectedExamForm === formId}
                    onClick={() => handleSwitchExamForm(formId)}
                  >
                    <span>
                      {formId === 'form_a'
                        ? 'Form A (84 Receptive Items)'
                        : 'Form B (84 Receptive Items)'}
                    </span>
                  </button>
                ))}
              </div>
              {activeFormBank ? (
                <span className="oet-exam-form-caption is-daylight">
                  {activeFormBank.formLabel}
                </span>
              ) : null}
            </div>
          ) : null}

          {canSwitchProfession ? (
            <div
              className="oet-profession-toggle oet-profession-toggle-five"
              role="group"
              aria-label="Switch simulation profession track"
            >
              {ALL_ACTIVE_PROFESSIONS.map((prof) => (
                <button
                  key={prof}
                  type="button"
                  className={`oet-prof-btn${activeProfession === prof ? ' is-active' : ''}`}
                  aria-pressed={activeProfession === prof}
                  onClick={() => setActiveProfession(prof)}
                >
                  <Stethoscope size={14} aria-hidden="true" />
                  <span>{PROFESSION_TRACK_LABELS[prof]}</span>
                </button>
              ))}
            </div>
          ) : (
            <span className="oet-cutoff-chip is-gold">
              Track: {bundle.slot.professionScope}
            </span>
          )}
        </div>
      </header>

      {/* Paper Switcher Tabs & Primary Submit Action */}
      <section className="oet-controls-card" data-tour="oet-sim-nav">
        <div className="oet-sim-nav-row">
          <div
            className="oet-sim-tab-bar"
            role="tablist"
            aria-label="Simulation sub-test papers"
          >
            {availableTabs.map((tab) => {
              const info = tabLabels[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  className={`oet-sim-tab-btn${activeTab === tab ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  <span>{info.label}</span>
                  <span className="oet-sim-tab-badge mono">{info.badge}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={isSubmitting}
            onClick={handleSubmitSimulation}
          >
            {isSubmitting ? (
              <Loader2 size={16} className="oet-spin" aria-hidden="true" />
            ) : (
              <Award size={16} aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? 'Scoring Official OET Sub-Tests...'
                : 'Submit & Generate Statement of Results'}
            </span>
          </button>
        </div>
      </section>

      {/* Active Paper Engine Workspace */}
      <section className="oet-sim-workspace-card" data-tour="oet-sim-workspace">
        {/* 1. LISTENING PAPER (ONCE ONLY AUDIO) */}
        {activeTab === 'listening' && activeListeningPaper ? (
          <div className="oet-sim-paper-stack">
            <div className="oet-sim-paper-head">
              <div>
                <h2 className="oet-checker-title">
                  {activeListeningPaper.title}
                </h2>
                <p className="oet-module-subtitle">
                  {activeListeningPaper.instructions}
                </p>
              </div>
              <span className="oet-cutoff-chip is-alert">
                <Headphones size={14} aria-hidden="true" />
                <span>ONCE ONLY Audio Lock Enforced</span>
              </span>
            </div>

            {activeListeningPaper.extracts.map((extract) => {
              const hasPlayed = Boolean(playedExtractIds[extract.id]);
              const isPlaying = playingExtractId === extract.id;
              const extractQuestions = activeListeningPaper.questions.filter(
                (q) => q.extractId === extract.id
              );

              return (
                <article key={extract.id} className="oet-sim-extract-card">
                  <div className="oet-checker-head">
                    <div>
                      <div className="oet-module-eyebrow">
                        <span className="oet-module-code-pill">
                          PART {extract.part}
                        </span>
                        <span className="oet-scope-pill">
                          {extract.clinicalSettingLabel}
                        </span>
                      </div>
                      <div className="oet-lesson-card-title">
                        {extract.title}
                      </div>
                    </div>

                    <div className="oet-sim-clock-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={hasPlayed}
                        onClick={() => handlePlayListeningExtract(extract.id)}
                      >
                        {isPlaying ? (
                          <Volume2 size={14} aria-hidden="true" />
                        ) : hasPlayed ? (
                          <Lock size={14} aria-hidden="true" />
                        ) : (
                          <Play size={14} aria-hidden="true" />
                        )}
                        <span>
                          {isPlaying
                            ? 'Playing Extract...'
                            : hasPlayed
                              ? 'Played Once (Locked)'
                              : 'Play Audio (1× Only)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          setQuietTranscriptOpen((prev) => ({
                            ...prev,
                            [extract.id]: !prev[extract.id],
                          }))
                        }
                      >
                        {quietTranscriptOpen[extract.id] ? (
                          <EyeOff size={14} aria-hidden="true" />
                        ) : (
                          <Eye size={14} aria-hidden="true" />
                        )}
                        <span>Quiet-Lab Script</span>
                      </button>
                    </div>
                  </div>

                  {quietTranscriptOpen[extract.id] ? (
                    <div className="oet-quiet-transcript-box">
                      {extract.turns.map((turn, tIdx) => (
                        <p key={`${extract.id}-t-${tIdx}`}>
                          <strong>
                            {turn.speaker} ({turn.roleLabel}):
                          </strong>{' '}
                          {turn.text}
                        </p>
                      ))}
                    </div>
                  ) : null}

                  <div className="oet-sim-questions-list">
                    {extractQuestions.map((q) => {
                      const itemEval =
                        result?.listeningResult?.itemResults[q.id];
                      return (
                        <div key={q.id} className="oet-sim-question-row">
                          {q.kind === 'part_a_note_gap' ? (
                            <div className="oet-parta-gap-wrap">
                              <span className="oet-scope-pill mono">
                                Q{q.questionNumber} · {q.sectionHeading} (Max{' '}
                                {q.maxWords}w)
                              </span>
                              <label
                                htmlFor={`list-${q.id}`}
                                className="oet-gap-sentence"
                              >
                                <span>{q.notePrefix}</span>
                                <input
                                  id={`list-${q.id}`}
                                  type="text"
                                  className="oet-score-input oet-inline-gap-input"
                                  placeholder="Exact spoken words"
                                  value={listeningAnswers[q.id] ?? ''}
                                  onChange={(e) =>
                                    setListeningAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: e.target.value,
                                    }))
                                  }
                                />
                                <span>{q.noteSuffix}</span>
                              </label>
                            </div>
                          ) : (
                            <div className="oet-mcq-block">
                              <p className="oet-vault-question-text">
                                <span className="mono">
                                  Q{q.questionNumber}.
                                </span>{' '}
                                {q.stem}
                              </p>
                              <div className="oet-vault-options-grid">
                                {q.options.map((opt) => {
                                  const selected =
                                    listeningAnswers[q.id] === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      className={`oet-vault-option-btn${selected ? ' is-selected' : ''}`}
                                      onClick={() =>
                                        setListeningAnswers((prev) => ({
                                          ...prev,
                                          [q.id]: opt,
                                        }))
                                      }
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {itemEval ? (
                            <div
                              className={`oet-item-review-note${itemEval.isCorrect ? ' is-pass' : ' is-miss'}`}
                            >
                              <strong>
                                {itemEval.isCorrect
                                  ? 'Correct ✓'
                                  : `Expected: ${itemEval.expectedPrimaryAnswer}`}
                              </strong>{' '}
                              — {itemEval.explanation}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}

        {/* 2. READING PART A (4-TEXT SPLIT LOOKUP + 15M LOCK) */}
        {activeTab === 'reading_part_a' && activeReadingPartAPaper ? (
          <div className="oet-sim-paper-stack">
            <div className="oet-sim-paper-head">
              <div>
                <h2 className="oet-checker-title">
                  {activeReadingPartAPaper.title}
                </h2>
                <p className="oet-module-subtitle">
                  {activeReadingPartAPaper.instructions}
                </p>
              </div>
              <div className="oet-sim-clock-actions">
                <span
                  className={`oet-cutoff-chip mono${partALocked ? ' is-alert' : ' is-gold'}`}
                >
                  <Clock size={14} aria-hidden="true" />
                  <span>
                    Part A Lock: {formatClock(partARemainingSec)}
                    {partALocked ? ' (LOCKED)' : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={() => setPartATimerRunning((prev) => !prev)}
                  disabled={partALocked}
                >
                  <span>{partATimerRunning ? 'Pause 15m' : 'Start 15m'}</span>
                </button>
                {partALocked ? (
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => {
                      setPartALocked(false);
                      setPartARemainingSec(partATimeLimit);
                    }}
                  >
                    <span>Unlock for Review</span>
                  </button>
                ) : null}
              </div>
            </div>

            <div className="oet-split-reading-grid">
              {/* Left: 4 Clinical Texts A–D */}
              <div className="oet-parta-texts-col">
                {activeReadingPartAPaper.texts.map((textBlock) => {
                  const proofsForText = result?.readingPartAResult
                    ? activeReadingPartAPaper.questions
                        .filter((q) => q.sourceTextId === textBlock.id)
                        .map((q) => ({
                          questionNumber: q.questionNumber,
                          quote: q.verbatimProofQuote,
                        }))
                    : [];

                  return (
                    <article key={textBlock.id} className="oet-text-card">
                      <div className="oet-module-eyebrow">
                        <span className="oet-module-code-pill">
                          TEXT {textBlock.id}
                        </span>
                        <span className="oet-scope-pill">
                          {textBlock.clinicalSourceLabel}
                        </span>
                      </div>
                      <div className="oet-lesson-card-title">
                        {textBlock.title}
                      </div>

                      {textBlock.paragraphs.map((para, pIdx) => {
                        const segs =
                          proofsForText.length > 0
                            ? highlightOetProofSpans(para, proofsForText)
                            : [{ text: para, matchedQuestionNumbers: [] }];
                        return (
                          <p key={`${textBlock.id}-p-${pIdx}`} className="oet-text-para">
                            {segs.map((seg, sIdx) =>
                              seg.matchedQuestionNumbers.length > 0 ? (
                                <mark
                                  key={sIdx}
                                  className="oet-proof-highlight"
                                >
                                  {seg.text}{' '}
                                  <span className="mono">
                                    [Q{seg.matchedQuestionNumbers.join(',Q')}]
                                  </span>
                                </mark>
                              ) : (
                                <span key={sIdx}>{seg.text}</span>
                              )
                            )}
                          </p>
                        );
                      })}

                      {textBlock.structuredRows &&
                      textBlock.structuredRows.length > 0 ? (
                        <div className="oet-dosing-table-list">
                          {textBlock.structuredRows.map((row, rIdx) => (
                            <div
                              key={`${textBlock.id}-r-${rIdx}`}
                              className="oet-dosing-row"
                            >
                              <strong>{row.label}:</strong>{' '}
                              <span>{row.value}</span>
                              {row.alertNote ? (
                                <div className="oet-dosing-alert">
                                  Note: {row.alertNote}
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {/* Right: Part A Rapid Questions */}
              <div className="oet-parta-questions-col">
                {activeReadingPartAPaper.questions.map((q) => {
                  const ans = readingPartAAnswers[q.id] ?? '';
                  const wc = countOetWords(ans);
                  const overLimit =
                    typeof q.maxWords === 'number' && wc > q.maxWords;
                  const itemEval =
                    result?.readingPartAResult?.itemResults[q.id];

                  return (
                    <div key={q.id} className="oet-sim-question-row">
                      <div className="oet-module-eyebrow">
                        <span className="oet-scope-pill mono">
                          Q{q.questionNumber}
                        </span>
                        <span className="oet-scope-pill">
                          {q.kind.replace('_', ' ')}
                        </span>
                        {q.maxWords ? (
                          <span
                            className={`oet-cutoff-chip mono${overLimit ? ' is-alert' : ''}`}
                          >
                            {wc}/{q.maxWords} words
                          </span>
                        ) : null}
                      </div>

                      <p className="oet-vault-question-text">{q.stem}</p>

                      {q.kind === 'text_matching' ? (
                        <div
                          className="oet-text-match-pills"
                          role="group"
                          aria-label={`Choose text A B C or D for question ${q.questionNumber}`}
                        >
                          {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                            <button
                              key={letter}
                              type="button"
                              disabled={partALocked}
                              className={`oet-match-pill${ans === letter ? ' is-active' : ''}`}
                              onClick={() =>
                                setReadingPartAAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: letter,
                                }))
                              }
                            >
                              Text {letter}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="oet-gap-sentence">
                          {q.gapPrefix ? <span>{q.gapPrefix}</span> : null}
                          <input
                            type="text"
                            aria-label={`Answer for question ${q.questionNumber}`}
                            disabled={partALocked}
                            className="oet-score-input oet-inline-gap-input"
                            placeholder="Exact verbatim text"
                            value={ans}
                            onChange={(e) =>
                              setReadingPartAAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                          />
                          {q.gapSuffix ? <span>{q.gapSuffix}</span> : null}
                        </div>
                      )}

                      {itemEval ? (
                        <div
                          className={`oet-item-review-note${itemEval.isCorrect ? ' is-pass' : ' is-miss'}`}
                        >
                          <strong>
                            {itemEval.isCorrect
                              ? `Correct ✓ (Text ${itemEval.sourceTextId})`
                              : `Expected: ${itemEval.expectedPrimaryAnswer} (Text ${itemEval.sourceTextId})`}
                          </strong>{' '}
                          — {itemEval.explanation}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* 3. READING PARTS B & C */}
        {activeTab === 'reading_parts_bc' && activeReadingPartsBCPaper ? (
          <div className="oet-sim-paper-stack">
            <div className="oet-sim-paper-head">
              <div>
                <h2 className="oet-checker-title">
                  {activeReadingPartsBCPaper.title}
                </h2>
                <p className="oet-module-subtitle">
                  {activeReadingPartsBCPaper.instructions}
                </p>
              </div>
            </div>

            {activeReadingPartsBCPaper.extracts.map((ext) => {
              const extQuestions = activeReadingPartsBCPaper.questions.filter(
                (q) => q.extractId === ext.id
              );

              return (
                <article key={ext.id} className="oet-sim-extract-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      {ext.badgeLabel}
                    </span>
                    <span className="oet-scope-pill">
                      {ext.workplaceGenreLabel}
                    </span>
                  </div>
                  <div className="oet-lesson-card-title">{ext.title}</div>

                  {ext.paragraphs.map((para, pIdx) =>
                    ext.part === 'C' ? (
                      <div
                        key={`${ext.id}-p-${pIdx}`}
                        className="oet-para-gutter-row"
                      >
                        <span
                          className="oet-para-gutter-badge mono"
                          aria-label={`Paragraph ${pIdx + 1}`}
                        >
                          [¶{pIdx + 1}]
                        </span>
                        <p className="oet-text-para">{para}</p>
                      </div>
                    ) : (
                      <p key={`${ext.id}-p-${pIdx}`} className="oet-text-para">
                        {para}
                      </p>
                    )
                  )}

                  <div className="oet-sim-questions-list">
                    {extQuestions.map((q) => {
                      const itemEval =
                        result?.readingPartsBCResult?.itemResults[q.id];
                      return (
                        <div key={q.id} className="oet-sim-question-row">
                          <p className="oet-vault-question-text">
                            <span className="mono">Q{q.questionNumber}.</span>{' '}
                            {q.stem}
                          </p>
                          <div className="oet-vault-options-grid">
                            {q.options.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                className={`oet-vault-option-btn${readingPartsBCAnswers[q.id] === opt ? ' is-selected' : ''}`}
                                onClick={() =>
                                  setReadingPartsBCAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: opt,
                                  }))
                                }
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                          {itemEval ? (
                            <div
                              className={`oet-item-review-note${itemEval.isCorrect ? ' is-pass' : ' is-miss'}`}
                            >
                              <strong>
                                {itemEval.isCorrect
                                  ? 'Correct ✓'
                                  : `Expected: ${itemEval.correctAnswer}`}
                              </strong>{' '}
                              — {itemEval.explanation}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}

        {/* 4. WRITING CASE-NOTE TRIAGE & CLINICAL LETTER */}
        {activeTab === 'writing' && activeWritingPacket ? (
          <div className="oet-sim-paper-stack">
            <div className="oet-sim-paper-head">
              <div>
                <h2 className="oet-checker-title">
                  {activeWritingPacket.caseTitle}
                </h2>
                <p className="oet-module-subtitle">
                  Read the Writing Task first, triage each bullet (Keep /
                  Synthesize / Omit), then write 180–200 body words.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => {
                  setDraftByProf((prev) => ({
                    ...prev,
                    [activeProfession]: buildFormalHeaderScaffold(
                      activeWritingPacket
                    ),
                  }));
                }}
              >
                <FileText size={14} aria-hidden="true" />
                <span>Insert Formal Address &amp; Re: Header</span>
              </button>
            </div>

            <div className="oet-split-writing-grid">
              {/* Left: Writing Task + Triage Case Notes */}
              <div className="oet-writing-notes-col">
                <div className="oet-roleplay-card-box">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      OFFICIAL WRITING TASK
                    </span>
                    <span className="oet-scope-pill">
                      {activeWritingPacket.recipientNameAndTitle}
                    </span>
                  </div>
                  <p className="oet-text-para">
                    <strong>Patient:</strong>{' '}
                    {activeWritingPacket.patientHeaderLine}
                  </p>
                  <p className="oet-text-para">
                    {activeWritingPacket.writingTaskInstruction}
                  </p>
                </div>

                <div className="oet-triage-bullets-stack">
                  {activeWritingPacket.caseNotes.map((bullet) => {
                    const decision = activeWritingTriage[bullet.id];
                    return (
                      <div
                        key={bullet.id}
                        className={`oet-triage-bullet-row${decision === 'omit' ? ' is-omitted' : decision === 'keep' ? ' is-kept' : decision === 'synthesize' ? ' is-synth' : ''}`}
                      >
                        <div className="oet-triage-bullet-text">
                          <span className="oet-scope-pill">
                            {bullet.sectionHeading}
                          </span>
                          <p>{bullet.rawNoteText}</p>
                        </div>
                        <div
                          className="oet-triage-pill-group"
                          role="group"
                          aria-label={`Triage decision for ${bullet.sectionHeading}`}
                        >
                          {(['keep', 'synthesize', 'omit'] as const).map(
                            (tag) => (
                              <button
                                key={tag}
                                type="button"
                                className={`oet-triage-pill is-${tag}${decision === tag ? ' is-active' : ''}`}
                                onClick={() =>
                                  setTriageByProf((prev) => ({
                                    ...prev,
                                    [activeProfession]: {
                                      ...prev[activeProfession],
                                      [bullet.id]: tag,
                                    },
                                  }))
                                }
                              >
                                {tag === 'keep'
                                  ? 'Keep'
                                  : tag === 'synthesize'
                                    ? 'Synth'
                                    : 'Omit'}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Letter Editor + Live Telemetry */}
              <div className="oet-writing-editor-col">
                <div className="oet-telemetry-strip">
                  <span
                    className={`oet-cutoff-chip mono${
                      writingBodyExtraction.bodyWordCount >= 180 &&
                      writingBodyExtraction.bodyWordCount <= 200
                        ? ''
                        : writingBodyExtraction.bodyWordCount > 220
                          ? ' is-alert'
                          : ' is-gold'
                    }`}
                  >
                    Body Words: {writingBodyExtraction.bodyWordCount} / 180–200
                  </span>
                  <span className="oet-scope-pill">
                    Address, date, Dear, Re: &amp; sign-off excluded per OET
                    rules
                  </span>
                </div>

                <textarea
                  aria-label="Clinical referral or discharge letter editor"
                  className="oet-letter-textarea"
                  rows={18}
                  placeholder="Write your clinical letter here (180–200 body words)..."
                  value={activeWritingDraft}
                  onChange={(e) =>
                    setDraftByProf((prev) => ({
                      ...prev,
                      [activeProfession]: e.target.value,
                    }))
                  }
                />

                {writingLiveScan && writingLiveScan.liveWarnings.length > 0 ? (
                  <div className="oet-live-warnings-box">
                    {writingLiveScan.liveWarnings.map((warn) => (
                      <div key={warn} className="oet-live-warning-item">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{warn}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {result?.writingResult ? (
                  <div className="oet-model-compare-drawer">
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() => setShowGradeAModel((prev) => !prev)}
                    >
                      <BookOpen size={14} aria-hidden="true" />
                      <span>
                        {showGradeAModel
                          ? 'Hide Grade A (450+) Model Letter'
                          : `Compare With Grade A Model (${activeWritingPacket.modelBodyWordCount} body words)`}
                      </span>
                    </button>

                    {showGradeAModel ? (
                      <div className="oet-model-letter-box">
                        <div className="oet-checker-head">
                          <strong>Grade A Benchmark Letter</strong>
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                activeWritingPacket.modelGradeALetter,
                                0.96,
                                'diana'
                              )
                            }
                          >
                            <Volume2 size={14} aria-hidden="true" />
                            <span>Listen</span>
                          </button>
                        </div>
                        <pre className="oet-model-letter-pre">
                          {activeWritingPacket.modelGradeALetter}
                        </pre>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* 5. DUAL-CARD OSCE SPEAKING ARENA */}
        {activeTab === 'speaking' && activeOsceCards && activeOsceCard ? (
          <div className="oet-sim-paper-stack">
            <div className="oet-sim-paper-head">
              <div className="oet-sim-clock-actions">
                <button
                  type="button"
                  className={`oet-sim-tab-btn${activeOsceCardIndex === 0 ? ' is-active' : ''}`}
                  onClick={() => setActiveOsceCardIndex(0)}
                >
                  <span>OSCE Card 1 (5m)</span>
                </button>
                <button
                  type="button"
                  className={`oet-sim-tab-btn${activeOsceCardIndex === 1 ? ' is-active' : ''}`}
                  onClick={() => setActiveOsceCardIndex(1)}
                >
                  <span>OSCE Card 2 (5m)</span>
                </button>
              </div>

              <div className="oet-sim-clock-actions">
                <button
                  type="button"
                  className={`oet-prof-btn${!coopMode ? ' is-active' : ''}`}
                  onClick={() => setCoopMode(false)}
                >
                  <Mic size={14} aria-hidden="true" />
                  <span>Solo AI Patient</span>
                </button>
                <button
                  type="button"
                  className={`oet-prof-btn${coopMode ? ' is-active' : ''}`}
                  onClick={() => setCoopMode(true)}
                >
                  <Users size={14} aria-hidden="true" />
                  <span>2-Up Colleague Co-Op</span>
                </button>
              </div>
            </div>

            {coopMode ? (
              <div className="oet-coop-panel">
                <div className="oet-checker-head">
                  <div>
                    <div className="oet-lesson-card-title">
                      2-Up Colleague OSCE Co-Op Mode
                    </div>
                    <p className="oet-module-subtitle">
                      Seat A acts as the clinician; Seat B reads the Patient
                      Interlocutor secret brief and ticks the Calgary-Cambridge
                      checklist.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => setCoopSwapped((prev) => !prev)}
                  >
                    <ArrowLeftRight size={14} aria-hidden="true" />
                    <span>Swap OSCE Seats</span>
                  </button>
                </div>

                <div className="oet-coop-seats-grid">
                  <div className="oet-coop-seat-card">
                    <span className="oet-module-code-pill">
                      {coopSwapped ? 'SEAT B · CLINICIAN' : 'SEAT A · CLINICIAN'}
                    </span>
                    <p>
                      {PROFESSION_SIGNOFF_ROLES[activeProfession]} — follows the
                      Clinician Card below and responds live.
                    </p>
                  </div>
                  <div className="oet-coop-seat-card">
                    <span className="oet-module-code-pill">
                      {coopSwapped
                        ? 'SEAT A · INTERLOCUTOR'
                        : 'SEAT B · INTERLOCUTOR'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() => setSecretBriefVisible((prev) => !prev)}
                    >
                      {secretBriefVisible ? (
                        <EyeOff size={14} aria-hidden="true" />
                      ) : (
                        <Eye size={14} aria-hidden="true" />
                      )}
                      <span>
                        {secretBriefVisible
                          ? 'Hide Secret Interlocutor Brief'
                          : 'Reveal Seat B Secret Brief'}
                      </span>
                    </button>
                    {secretBriefVisible ? (
                      <p className="oet-text-para">
                        {activeOsceCard.interlocutorSecretBrief}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="oet-peer-checklist-grid">
                  {COOP_PEER_CHECKLIST.map((item) => (
                    <label
                      key={item.id}
                      className="oet-peer-check-item"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(peerCheckedIds[item.id])}
                        onChange={(e) =>
                          setPeerCheckedIds((prev) => ({
                            ...prev,
                            [item.id]: e.target.checked,
                          }))
                        }
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="oet-split-writing-grid">
              {/* Left: Role-Play Card */}
              <div className="oet-roleplay-card-box">
                <div className="oet-module-eyebrow">
                  <span className="oet-module-code-pill">
                    CARD {activeOsceCardIndex + 1} ·{' '}
                    {activeOsceCard.clinicalSetting}
                  </span>
                  <span className="oet-scope-pill">
                    {activeOsceCard.patientPersonaName}
                  </span>
                </div>
                <div className="oet-lesson-card-title">
                  {activeOsceCard.cardTitle}
                </div>
                <p className="oet-text-para">
                  {activeOsceCard.candidateBackgroundText}
                </p>
                <div className="oet-roleplay-bullets-list">
                  {activeOsceCard.candidateTaskBullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="oet-roleplay-bullet-check">
                      <ClipboardCheck size={15} aria-hidden="true" />
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Cue-Responsive Consultation Turns */}
              <div className="oet-exchanges-stack">
                {activeOsceCard.exchanges.map((ex) => {
                  const turnSub = speakingTurnsByKey[ex.id];
                  const isRecording = recordingTurnId === ex.id;
                  const isTranscribing = transcribingTurnId === ex.id;
                  const isQuietTyped = Boolean(quietTypedTurnIds[ex.id]);
                  const hasRetry = pendingRetryAudio?.turnId === ex.id;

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

                      <div className="oet-patient-cue-bubble">
                        <div className="oet-checker-head">
                          <strong>{activeOsceCard.patientPersonaName}:</strong>
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                ex.patientCueText,
                                0.96,
                                activeOsceCard.patientGender === 'female'
                                  ? 'diana'
                                  : 'daniel'
                              )
                            }
                          >
                            <Volume2 size={14} aria-hidden="true" />
                            <span>Play Patient Cue</span>
                          </button>
                        </div>
                        <p>{ex.patientCueText}</p>
                      </div>

                      <div className="oet-turn-recorder-bar">
                        <button
                          type="button"
                          className={`btn btn-sm ${isRecording ? 'btn-danger' : 'btn-primary'}`}
                          disabled={isTranscribing}
                          onClick={() => handleToggleRecordTurn(ex.id)}
                        >
                          {isRecording ? (
                            <Square size={14} aria-hidden="true" />
                          ) : (
                            <Mic size={14} aria-hidden="true" />
                          )}
                          <span>
                            {isRecording
                              ? 'Stop & Transcribe'
                              : isTranscribing
                                ? 'Transcribing...'
                                : 'Record Voice Turn'}
                          </span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() =>
                            setQuietTypedTurnIds((prev) => ({
                              ...prev,
                              [ex.id]: !prev[ex.id],
                            }))
                          }
                        >
                          <Keyboard size={14} aria-hidden="true" />
                          <span>
                            {isQuietTyped
                              ? 'Hide Quiet-Lab Input'
                              : 'Quiet-Lab Typed Fallback'}
                          </span>
                        </button>

                        {hasRetry && pendingRetryAudio ? (
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              uploadRecordedTurn(
                                ex.id,
                                pendingRetryAudio.result
                              )
                            }
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                            <span>Retry Upload</span>
                          </button>
                        ) : null}
                      </div>

                      {isRecording ? (
                        <div className="oet-mic-meter" aria-hidden="true">
                          {micBars.map((bar, mIdx) => (
                            <div
                              key={mIdx}
                              className="oet-mic-bar"
                              style={{
                                height: `${Math.max(12, Math.round(bar * 100))}%`,
                              }}
                            />
                          ))}
                        </div>
                      ) : null}

                      {isQuietTyped || turnSub?.transcript ? (
                        <textarea
                          aria-label={`Clinician response for turn ${ex.turnNumber}`}
                          className="oet-turn-textarea"
                          rows={3}
                          placeholder="Speak using the microphone above or type your patient-centered response here..."
                          value={turnSub?.transcript ?? ''}
                          onChange={(e) =>
                            handleTypedTurnChange(ex.id, e.target.value)
                          }
                        />
                      ) : null}

                      {result ? (
                        <div className="oet-item-review-note is-pass">
                          <div className="oet-checker-head">
                            <strong>Grade B+/A Clinician Model:</strong>
                            <button
                              type="button"
                              className="btn btn-outline-teal btn-sm"
                              onClick={() =>
                                speakEnglishText(
                                  ex.gradeBPlusClinicianModel,
                                  0.95,
                                  'hannah'
                                )
                              }
                            >
                              <Volume2 size={14} aria-hidden="true" />
                              <span>Listen Model</span>
                            </button>
                          </div>
                          <p>{ex.gradeBPlusClinicianModel}</p>
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                {activeOsceLiveScan &&
                activeOsceLiveScan.liveWarnings.length > 0 ? (
                  <div className="oet-live-warnings-box">
                    {activeOsceLiveScan.liveWarnings.map((warn) => (
                      <div key={warn} className="oet-live-warning-item">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{warn}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Official OET Statement of Results & Recent Attempts History */}
      <section className="oet-checker-card oet-statement-card" data-tour="oet-sim-scorecard">
        <div className="oet-checker-head">
          <div>
            <h2 className="oet-checker-title">
              Official OET Statement of Results &amp; Regulator Verdict
            </h2>
            <p className="oet-module-subtitle">
              Official OET reports 4 independent sub-test scores (0–500) with NO
              overall averaged composite score.
            </p>
          </div>

          {result ? (
            <button
              type="button"
              className="btn btn-outline-teal btn-sm oet-no-print"
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden="true" />
              <span>Print Statement</span>
            </button>
          ) : null}
        </div>

        {result && result.regulatorVerdict ? (
          <div className="oet-statement-body">
            <div
              className={`oet-verdict-banner${result.regulatorVerdict.passed ? '' : ' is-fail'}`}
              role="status"
            >
              <div className="oet-verdict-headline">
                {result.regulatorVerdict.passed ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={18} aria-hidden="true" />
                )}
                <span>{result.regulatorVerdict.headline}</span>
                {typeof result.regulatorVerdict.requiredAggregateScore ===
                  'number' &&
                typeof result.regulatorVerdict.achievedAggregateScore ===
                  'number' ? (
                  <span
                    className={`oet-hcpc-aggregate-pill mono${
                      result.regulatorVerdict.achievedAggregateScore >=
                      result.regulatorVerdict.requiredAggregateScore
                        ? ' is-pass'
                        : ' is-fail'
                    }`}
                  >
                    4-Paper Total:{' '}
                    {result.regulatorVerdict.achievedAggregateScore.toLocaleString()}{' '}
                    /{' '}
                    {result.regulatorVerdict.requiredAggregateScore.toLocaleString()}
                  </span>
                ) : null}
              </div>
              {!regulatorProfile.acceptsOetAtHome ? (
                <p className="oet-regulator-rule-text">
                  Venue Advisory: {regulatorProfile.fullName} requires an
                  official paper or computer test venue (OET@Home is not
                  accepted).
                </p>
              ) : null}
              {result.regulatorVerdict.reasons.length > 0 ? (
                <ul className="oet-verdict-reasons">
                  {result.regulatorVerdict.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="oet-statement-papers-grid">
              {result.regulatorVerdict.paperVerdicts.map((pv) => (
                <div
                  key={pv.paper}
                  className={`oet-statement-paper-tile${pv.passed ? ' is-pass' : ' is-shortfall'}`}
                >
                  <span className="oet-scope-pill">{pv.label}</span>
                  <div className="oet-statement-score-row mono">
                    <span className="oet-statement-score">
                      {pv.achievedScore}
                    </span>
                    <span className="oet-grade-pill">
                      Grade {mapOetScoreToGrade(pv.achievedScore)}
                    </span>
                  </div>
                  <span className="oet-statement-cutoff mono">
                    Target: {pv.requiredScore} ({pv.passed ? 'PASS ✓' : 'SHORTFALL'})
                  </span>
                </div>
              ))}
            </div>

            {result.staminaTelemetry ? (
              <div className="oet-stamina-telemetry-card">
                <div className="oet-checker-head">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      <Activity size={13} aria-hidden="true" />{' '}
                      <span>COGNITIVE FATIGUE &amp; ENDURANCE TELEMETRY</span>
                    </span>
                    <span className="oet-scope-pill mono">
                      {result.staminaTelemetry.examForm === 'form_b'
                        ? 'FORM B'
                        : 'FORM A'}
                    </span>
                  </div>
                </div>

                <div className="oet-lesson-card-title">
                  {result.staminaTelemetry.staminaVerdictHeadline}
                </div>

                <div className="oet-stamina-metrics-grid">
                  {result.staminaTelemetry.listeningHalfSplit ? (
                    <div className="oet-stamina-metric-box">
                      <div className="oet-checker-head">
                        <span className="oet-control-label">
                          Listening Half-Split (Q1–Q21 vs Q22–Q42)
                        </span>
                        <span
                          className={`oet-cutoff-chip mono${
                            result.staminaTelemetry.listeningHalfSplit
                              .fatigueDetected
                              ? ' is-alert'
                              : ''
                          }`}
                        >
                          {result.staminaTelemetry.listeningHalfSplit
                            .dropOffPctPoints > 0
                            ? `-${result.staminaTelemetry.listeningHalfSplit.dropOffPctPoints}pp`
                            : `+${Math.abs(result.staminaTelemetry.listeningHalfSplit.dropOffPctPoints)}pp`}
                        </span>
                      </div>
                      <div className="oet-stamina-split-row">
                        <span className="mono">
                          Early (Q1–Q
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .earlyTotal
                          }
                          ):{' '}
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .earlyCorrect
                          }
                          /
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .earlyTotal
                          }{' '}
                          (
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .earlyAccuracyPct
                          }
                          %)
                        </span>
                        <div className="oet-stamina-bar-track">
                          <div
                            className="oet-stamina-bar-fill"
                            style={{
                              width: `${result.staminaTelemetry.listeningHalfSplit.earlyAccuracyPct}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="oet-stamina-split-row">
                        <span className="mono">
                          Late (Q
                          {result.staminaTelemetry.listeningHalfSplit
                            .earlyTotal + 1}
                          –Q
                          {result.staminaTelemetry.listeningHalfSplit
                            .earlyTotal +
                            result.staminaTelemetry.listeningHalfSplit
                              .lateTotal}
                          ):{' '}
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .lateCorrect
                          }
                          /
                          {result.staminaTelemetry.listeningHalfSplit.lateTotal}{' '}
                          (
                          {
                            result.staminaTelemetry.listeningHalfSplit
                              .lateAccuracyPct
                          }
                          %)
                        </span>
                        <div className="oet-stamina-bar-track">
                          <div
                            className={`oet-stamina-bar-fill${
                              result.staminaTelemetry.listeningHalfSplit
                                .fatigueDetected
                                ? ' is-fatigue'
                                : ''
                            }`}
                            style={{
                              width: `${result.staminaTelemetry.listeningHalfSplit.lateAccuracyPct}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {result.staminaTelemetry.readingHalfSplit ? (
                    <div className="oet-stamina-metric-box">
                      <div className="oet-checker-head">
                        <span className="oet-control-label">
                          Reading Half-Split (Items 1–21 vs 22–42)
                        </span>
                        <span
                          className={`oet-cutoff-chip mono${
                            result.staminaTelemetry.readingHalfSplit
                              .fatigueDetected
                              ? ' is-alert'
                              : ''
                          }`}
                        >
                          {result.staminaTelemetry.readingHalfSplit
                            .dropOffPctPoints > 0
                            ? `-${result.staminaTelemetry.readingHalfSplit.dropOffPctPoints}pp`
                            : `+${Math.abs(result.staminaTelemetry.readingHalfSplit.dropOffPctPoints)}pp`}
                        </span>
                      </div>
                      <div className="oet-stamina-split-row">
                        <span className="mono">
                          Early (1–
                          {result.staminaTelemetry.readingHalfSplit.earlyTotal}
                          ):{' '}
                          {
                            result.staminaTelemetry.readingHalfSplit
                              .earlyCorrect
                          }
                          /{result.staminaTelemetry.readingHalfSplit.earlyTotal}{' '}
                          (
                          {
                            result.staminaTelemetry.readingHalfSplit
                              .earlyAccuracyPct
                          }
                          %)
                        </span>
                        <div className="oet-stamina-bar-track">
                          <div
                            className="oet-stamina-bar-fill"
                            style={{
                              width: `${result.staminaTelemetry.readingHalfSplit.earlyAccuracyPct}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="oet-stamina-split-row">
                        <span className="mono">
                          Late (
                          {result.staminaTelemetry.readingHalfSplit.earlyTotal +
                            1}
                          –
                          {result.staminaTelemetry.readingHalfSplit.earlyTotal +
                            result.staminaTelemetry.readingHalfSplit.lateTotal}
                          ):{' '}
                          {result.staminaTelemetry.readingHalfSplit.lateCorrect}
                          /{result.staminaTelemetry.readingHalfSplit.lateTotal}{' '}
                          (
                          {
                            result.staminaTelemetry.readingHalfSplit
                              .lateAccuracyPct
                          }
                          %)
                        </span>
                        <div className="oet-stamina-bar-track">
                          <div
                            className={`oet-stamina-bar-fill${
                              result.staminaTelemetry.readingHalfSplit
                                .fatigueDetected
                                ? ' is-fatigue'
                                : ''
                            }`}
                            style={{
                              width: `${result.staminaTelemetry.readingHalfSplit.lateAccuracyPct}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {typeof result.staminaTelemetry.partASecondsPerItem ===
                  'number' ? (
                    <div className="oet-stamina-metric-box">
                      <span className="oet-control-label">
                        Part A Endurance Lookup Pace
                      </span>
                      <div className="oet-statement-score-row mono">
                        <span className="oet-statement-score">
                          {result.staminaTelemetry.partASecondsPerItem}s
                        </span>
                        <span className="oet-scope-pill">/ item</span>
                      </div>
                      <span
                        className={`oet-cutoff-chip${
                          result.staminaTelemetry.partAMeets45SecPace
                            ? ''
                            : ' is-alert'
                        }`}
                      >
                        {result.staminaTelemetry.partAMeets45SecPace
                          ? 'Meets <= 45s/item AHPRA Pace ✓'
                          : 'Above 45s/item AHPRA Target'}
                      </span>
                    </div>
                  ) : null}
                </div>

                <p className="oet-regulator-rule-text">
                  {result.staminaTelemetry.coachingRecommendation}
                </p>
              </div>
            ) : null}

            {result.queuedRecallTags.length > 0 ? (
              <div className="oet-queued-recall-strip">
                <div className="oet-module-eyebrow">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <strong>
                    {result.queuedRecallTags.length} Clinical Error-Genome
                    Habits Queued for 1d → 14d Spaced Repair:
                  </strong>
                </div>
                <div className="oet-criteria-row">
                  {result.queuedRecallTags.map((tag) => (
                    <span key={tag} className="oet-criterion-chip mono">
                      {tag}
                    </span>
                  ))}
                </div>
                <Link
                  href="/oet/simulations/o8-m1"
                  className="btn btn-primary btn-sm oet-no-print"
                >
                  <span>Open Spaced Error-Genome Vault →</span>
                </Link>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="oet-statement-preview-strip">
            <div className="oet-cutoff-pills">
              <span className="oet-cutoff-chip mono">
                L {regulatorProfile.targetCutoffs.listening}
              </span>
              <span className="oet-cutoff-chip mono">
                R {regulatorProfile.targetCutoffs.reading}
              </span>
              <span className="oet-cutoff-chip mono">
                W {regulatorProfile.targetCutoffs.writing}
              </span>
              <span className="oet-cutoff-chip mono">
                S {regulatorProfile.targetCutoffs.speaking}
              </span>
              <span className="oet-cutoff-chip is-gold">
                {regulatorProfile.fullName}
              </span>
            </div>
            <p className="oet-regulator-rule-text">
              Complete the active sub-test tabs above, then click Submit &amp;
              Generate Statement of Results to evaluate each paper independently
              and save your attempt.
            </p>
          </div>
        )}

        {recentAttempts.length > 0 ? (
          <div className="oet-attempts-history-box">
            <div className="oet-lesson-card-title">
              Recent Saved Arena Attempts ({recentAttempts.length})
            </div>
            <div className="oet-attempts-list">
              {recentAttempts.slice(0, 5).map((att) => (
                <div key={att.id} className="oet-attempt-row">
                  <span className="oet-scope-pill mono">
                    {att.completedAt
                      ? new Date(att.completedAt).toLocaleDateString()
                      : 'Today'}
                  </span>
                  <span className="oet-scope-pill">
                    {OET_REGULATOR_PROFILES[att.targetRegulator]?.shortLabel ??
                      att.targetRegulator}
                  </span>
                  <span className="mono oet-attempt-scores">
                    {Object.entries(att.paperScores)
                      .map(([k, v]) => `${k[0]!.toUpperCase()} ${v}`)
                      .join(' · ')}
                  </span>
                  <span
                    className={`oet-cutoff-chip${att.regulatorPassed ? '' : ' is-alert'}`}
                  >
                    {att.regulatorPassed ? 'PASS ✓' : 'SHORTFALL'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
