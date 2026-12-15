'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowRight,
  Check,
  Loader2,
  Mic,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Users,
  Volume2,
  X,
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
import type { CuratedSpeakingTopic } from '@/lib/speaking/loader';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';

type PartnerSide = 'A' | 'B';
type PartnerMicState = 'idle' | 'recording' | 'transcribing' | 'upload_error';

interface PartnerRoundDef {
  roundNumber: number;
  speaker: PartnerSide;
  roleBadge: string;
  instruction: string;
  starterExample: string;
}

export interface PartnerTurnResult {
  roundNumber: number;
  speaker: PartnerSide;
  speakerName: string;
  transcript: string;
  verifiedDurationSec: number;
}

export interface PartnerLabPersistedState {
  partnerAName: string;
  partnerBName: string;
  activeRoundIdx: number;
  completedTurns: Record<number, PartnerTurnResult>;
}

interface PartnerTurnStageProps {
  topic: CuratedSpeakingTopic;
  studentFirstName: string;
  playbackRate: number;
  hints: string[];
  persistedState?: PartnerLabPersistedState;
  onPersistedStateChange?: (next: PartnerLabPersistedState) => void;
  onSwitchToAiCoach: () => void;
}

const TRANSCRIBE_TIMEOUT_MS = 25_000;
const EMPTY_BARS = new Array<number>(16).fill(0);
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export function PartnerTurnStage({
  topic,
  studentFirstName,
  playbackRate,
  hints,
  persistedState,
  onPersistedStateChange,
  onSwitchToAiCoach,
}: PartnerTurnStageProps) {
  const { showToast } = useToast();
  const [partnerAName, setPartnerAName] = useState(
    persistedState?.partnerAName ?? (studentFirstName || 'Partner A')
  );
  const [partnerBName, setPartnerBName] = useState(
    persistedState?.partnerBName ?? 'Classmate Partner'
  );
  const [activeRoundIdx, setActiveRoundIdx] = useState(
    persistedState?.activeRoundIdx ?? 0
  );
  const [micState, setMicState] = useState<PartnerMicState>('idle');
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);
  const [completedTurns, setCompletedTurns] = useState<
    Record<number, PartnerTurnResult>
  >(persistedState?.completedTurns ?? {});

  const persistSnapshot = useCallback(
    (patch: Partial<PartnerLabPersistedState>) => {
      onPersistedStateChange?.({
        partnerAName: patch.partnerAName ?? partnerAName,
        partnerBName: patch.partnerBName ?? partnerBName,
        activeRoundIdx: patch.activeRoundIdx ?? activeRoundIdx,
        completedTurns: patch.completedTurns ?? completedTurns,
      });
    },
    [
      activeRoundIdx,
      completedTurns,
      onPersistedStateChange,
      partnerAName,
      partnerBName,
    ]
  );

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const rounds = useMemo<PartnerRoundDef[]>(() => {
    const hint1 =
      hints[0] ??
      `In my view, ${topic.topicTitle.toLowerCase()} matters because it helps students build confidence.`;
    const hint2 =
      hints[1] ??
      `I see what you mean. Could you tell me why that example stood out to you?`;
    const hint3 =
      hints[2] ??
      `For example, last term at our school we worked together and noticed a big improvement.`;
    const hint4 =
      hints[3] ??
      `So putting both of our ideas together, practicing clearly step by step makes the biggest difference.`;

    return [
      {
        roundNumber: 1,
        speaker: 'A',
        roleBadge: 'Round 1 · Open the Topic',
        instruction: `Share your main idea on "${topic.topicTitle}" in 2–3 clear sentences.`,
        starterExample: hint1,
      },
      {
        roundNumber: 2,
        speaker: 'B',
        roleBadge: 'Round 2 · Respond & Ask Why/How',
        instruction:
          'Paraphrase one detail your partner shared, add your own thought, and ask a polite "Why" or "How" question.',
        starterExample: hint2,
      },
      {
        roundNumber: 3,
        speaker: 'A',
        roleBadge: 'Round 3 · Give a Concrete Example',
        instruction:
          'Answer your partner’s question with a real school, family, or community example.',
        starterExample: hint3,
      },
      {
        roundNumber: 4,
        speaker: 'B',
        roleBadge: 'Round 4 · Summarize Together',
        instruction:
          'Connect both viewpoints in 2–3 smooth closing sentences to wrap up your pair conversation.',
        starterExample: hint4,
      },
    ];
  }, [hints, topic.topicTitle]);

  const currentRound = rounds[activeRoundIdx] ?? rounds[0]!;
  const activeSpeaker = currentRound.speaker;
  const activeSpeakerName =
    activeSpeaker === 'A'
      ? partnerAName.trim() || 'Partner A'
      : partnerBName.trim() || 'Classmate Partner';

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseHardware = useCallback(() => {
    stopTimer();
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
  }, [stopTimer]);

  useEffect(() => {
    const unsubscribe = subscribeLabSignOut(() => {
      releaseHardware();
      setMeterBars(EMPTY_BARS);
      setElapsedSec(0);
      setHasRecoverableBlob(false);
      setCompletedTurns({});
      setMicState('idle');
    });

    return () => {
      unsubscribe();
      releaseHardware();
    };
  }, [releaseHardware]);

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const uploadAndVerifyTurn = useCallback(
    async (recording: RecordedAudioResult, round: PartnerRoundDef) => {
      setMicState('transcribing');
      setErrorMsg(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `partner-r${round.roundNumber}.${extension}`,
          {
            type: recording.mimeType || 'audio/webm',
          }
        );

        const formData = new FormData();
        formData.append('audio', file);
        formData.append(
          'clientDurationSec',
          String(Math.max(1, recording.durationSec))
        );

        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_TIMEOUT_MS
        );

        let response: Response;
        try {
          response = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        const payload = (await response.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!response.ok) {
          setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
          setErrorMsg(
            payload?.error ??
              'Upload paused on school Wi-Fi. Your turn audio is saved — click Retry Upload.'
          );
          setMicState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);

        if (!transcript || verifiedDurationSec <= 0) {
          setErrorMsg(
            "We didn't catch clear speech — pass the headset closer and try recording that turn again."
          );
          setMicState('idle');
          return;
        }

        const speakerName =
          round.speaker === 'A'
            ? partnerAName.trim() || 'Partner A'
            : partnerBName.trim() || 'Classmate Partner';

        const nextCompletedTurns: Record<number, PartnerTurnResult> = {
          ...completedTurns,
          [round.roundNumber]: {
            roundNumber: round.roundNumber,
            speaker: round.speaker,
            speakerName,
            transcript,
            verifiedDurationSec,
          },
        };
        setCompletedTurns(nextCompletedTurns);
        persistSnapshot({ completedTurns: nextCompletedTurns });
        setMicState('idle');

        showToast(
          `Round ${round.roundNumber} verified for ${speakerName} (${verifiedDurationSec}s)`,
          'success'
        );
      } catch {
        setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
        setErrorMsg(
          'School Wi-Fi dropped during upload. Your turn audio is safe — click Retry Upload.'
        );
        setMicState('upload_error');
      }
    },
    [completedTurns, partnerAName, partnerBName, persistSnapshot, showToast]
  );

  async function handleStartTurnRecording() {
    if (micState === 'recording' || micState === 'transcribing') return;

    stopSpeechPlayback();
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMeterBars(EMPTY_BARS);
    setElapsedSec(0);

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setMicState('recording');
      stopTimer();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      recorder.cancel();
      stopTimer();
      setMeterBars(EMPTY_BARS);
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  async function handleFinishTurnRecording() {
    const recorder = recorderRef.current;
    if (!recorder || !recorder.isRecording()) return;

    stopTimer();
    setMeterBars(EMPTY_BARS);
    setMicState('transcribing');

    try {
      const recorded = await recorder.stop();
      setHasRecoverableBlob(true);
      await uploadAndVerifyTurn(recorded, currentRound);
    } catch (error) {
      recorder.cancel();
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  function handleCancelRecording() {
    stopTimer();
    recorderRef.current?.cancel();
    setMeterBars(EMPTY_BARS);
    setElapsedSec(0);
    setMicState('idle');
    showToast('Partner turn cancelled', 'warn');
  }

  function handleRetryUpload() {
    const blob = recorderRef.current?.getLastBlob();
    if (blob) {
      void uploadAndVerifyTurn(blob, currentRound);
      return;
    }
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMicState('idle');
  }

  function handlePassBaton() {
    if (micState === 'recording' || micState === 'transcribing') return;
    stopSpeechPlayback();
    setErrorMsg(null);
    const nextIdx = (activeRoundIdx + 1) % rounds.length;
    setActiveRoundIdx(nextIdx);
    persistSnapshot({ activeRoundIdx: nextIdx });
  }

  function handleHearStarterExample(text: string) {
    if (micState === 'recording') return;
    const trimmed = text.trim();
    if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
      stopSpeechPlayback();
      return;
    }
    const ok = speakEnglishText(trimmed, playbackRate);
    if (!ok) {
      showToast(
        'Audio preview is unavailable in this browser — read the starter aloud together.',
        'warn'
      );
    }
  }

  const isRecording = micState === 'recording';
  const isTranscribing = micState === 'transcribing';
  const starterPlaying =
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === currentRound.starterExample.trim();

  const completedCount = Object.keys(completedTurns).length;
  const allRoundsCompleted = completedCount === rounds.length;

  const partnerALastTurn = completedTurns[3] ?? completedTurns[1] ?? null;
  const partnerBLastTurn = completedTurns[4] ?? completedTurns[2] ?? null;

  return (
    <section
      className="partner-stage-shell"
      aria-label="2-Up Shared-PC Classmate Partner Lab"
    >
      {/* Illustrated 2-Student Co-Op Game Arena Banner */}
      <div className="partner-arena-banner" data-tour="partner-arena-header">
        <div className="partner-arena-banner-left">
          <div className="partner-arena-art-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/partner-duo.webp"
              alt="Two classmates practicing spoken English together at one computer"
              width={320}
              height={180}
              decoding="async"
              className="partner-arena-art"
            />
            <span className="partner-arena-art-pill">
              <Users size={12} aria-hidden="true" />
              <span>2-UP CO-OP</span>
            </span>
          </div>

          <div className="partner-stage-title-block">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <SpeakUpCoachAvatar
                size={56}
                variant={allRoundsCompleted ? 'celebrating' : 'natural'}
                isSpeaking={starterPlaying}
                isRecording={isRecording}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="badge badge-amber mono">
                    CO-OP ROUND {currentRound.roundNumber} OF {rounds.length}
                  </span>
                  <span className="badge badge-teal">
                    <Users size={12} aria-hidden="true" />
                    <span>2-Up Classmate Partner</span>
                  </span>
                  <span className="badge badge-emerald mono">
                    {completedCount} / {rounds.length} verified
                  </span>
                </div>
                <h1
                  style={{
                    fontSize: '24px',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    lineHeight: 1.2,
                  }}
                >
                  {topic.topicTitle}
                </h1>
              </div>
            </div>
            <p
              style={{
                fontSize: '15.5px',
                color: '#ECFDF5',
                marginTop: '8px',
                lineHeight: 1.5,
              }}
            >
              {topic.taskPrompt}
            </p>
          </div>
        </div>

        <div className="partner-name-pills" data-tour="partner-name-inputs">
          <label className="partner-name-field">
            <span className="partner-name-tag">Student 1</span>
            <input
              type="text"
              value={partnerAName}
              onChange={(event) => {
                const next = event.target.value;
                setPartnerAName(next);
                persistSnapshot({ partnerAName: next });
              }}
              autoComplete="off"
              aria-label="Partner A name"
              className="partner-name-input"
            />
          </label>
          <label className="partner-name-field">
            <span className="partner-name-tag">Student 2</span>
            <input
              type="text"
              value={partnerBName}
              onChange={(event) => {
                const next = event.target.value;
                setPartnerBName(next);
                persistSnapshot({ partnerBName: next });
              }}
              autoComplete="off"
              aria-label="Partner B name"
              className="partner-name-input"
            />
          </label>
        </div>
      </div>

      {/* Celebratory 4/4 Round Co-Op Trophy Banner */}
      {allRoundsCompleted ? (
        <div className="partner-trophy-banner" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="partner-trophy-crest" aria-hidden="true">
              <Trophy size={22} />
            </span>
            <div>
              <div
                style={{
                  fontSize: '17px',
                  fontWeight: 800,
                  color: '#04483C',
                }}
              >
                4/4 Co-Op Trophy Unlocked — Great Teamwork!
              </div>
              <div style={{ fontSize: '14.5px', color: '#1E293B' }}>
                Both classmates completed every speaking round. Continue into
                1-on-1 AI Coach for your individual rubric!
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSwitchToAiCoach}
          >
            <span>Continue with 1-on-1 AI Coach</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 4-Round Baton Progress Strip */}
      <div
        className="partner-rounds-strip"
        data-tour="partner-rounds-strip"
        role="group"
        aria-label="Partner conversation rounds"
      >
        {rounds.map((round, idx) => {
          const done = Boolean(completedTurns[round.roundNumber]);
          const isCurrent = idx === activeRoundIdx;
          return (
            <button
              key={round.roundNumber}
              type="button"
              disabled={isRecording || isTranscribing}
              className={`partner-round-pill ${isCurrent ? 'is-current' : ''} ${
                done ? 'is-done' : ''
              }`}
              aria-pressed={isCurrent}
              onClick={() => {
                setActiveRoundIdx(idx);
                persistSnapshot({ activeRoundIdx: idx });
              }}
            >
              <span className="mono">R{round.roundNumber}</span>
              <span>
                {round.speaker === 'A'
                  ? partnerAName.trim() || 'Partner A'
                  : partnerBName.trim() || 'Partner B'}
              </span>
              {done ? <Check size={12} aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>

      {/* 2-Up Side-by-Side Baton Cards (Partner A Left <-> Partner B Right) */}
      <div className="partner-stage-grid">
        {(['A', 'B'] as const).map((side) => {
          const isTurnOwner = activeSpeaker === side;
          const name =
            side === 'A'
              ? partnerAName.trim() || 'Partner A'
              : partnerBName.trim() || 'Classmate Partner';
          const lastTurn = side === 'A' ? partnerALastTurn : partnerBLastTurn;
          const sideRounds = rounds.filter((r) => r.speaker === side);
          const sideDoneCount = sideRounds.filter((r) =>
            Boolean(completedTurns[r.roundNumber])
          ).length;

          return (
            <article
              key={side}
              data-tour={isTurnOwner ? 'partner-active-baton' : undefined}
              className={`partner-baton-card ${
                isTurnOwner ? 'has-baton' : 'is-waiting'
              } ${isTurnOwner && isRecording ? 'is-recording' : ''}`}
            >
              <div className="partner-baton-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <SpeakUpCoachAvatar
                    size={52}
                    variant={
                      allRoundsCompleted
                        ? 'celebrating'
                        : side === 'A'
                          ? 'natural'
                          : 'calm'
                    }
                    isRecording={isTurnOwner && isRecording}
                    isSpeaking={isTurnOwner && starterPlaying}
                  />
                  <div>
                    <div className="kpi-eyebrow">Partner {side}</div>
                    <h2 style={{ fontSize: '17px', fontWeight: 800 }}>{name}</h2>
                  </div>
                </div>

                {isTurnOwner ? (
                  <span className="badge badge-emerald">
                    <Sparkles size={11} aria-hidden="true" />
                    <span>Holds the Mic</span>
                  </span>
                ) : (
                  <span className="badge badge-neutral">
                    {sideDoneCount}/{sideRounds.length} turns done
                  </span>
                )}
              </div>

              {isTurnOwner ? (
                <div className="partner-active-prompt">
                  <span className="badge badge-teal">
                    {currentRound.roleBadge}
                  </span>
                  <p
                    className="partner-prompt-text"
                    style={{ fontSize: '17.5px', fontWeight: 700, lineHeight: 1.5 }}
                  >
                    {currentRound.instruction}
                  </p>
                  <div className="partner-starter-box">
                    <div className="partner-starter-head">
                      <span className="kpi-eyebrow">Starter Idea</span>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          starterPlaying ? 'btn-outline-teal' : 'btn-secondary'
                        }`}
                        style={{ padding: '5px 12px', minHeight: '38px' }}
                        disabled={isRecording}
                        onClick={() =>
                          handleHearStarterExample(currentRound.starterExample)
                        }
                      >
                        {starterPlaying ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <Volume2 size={14} aria-hidden="true" />
                        )}
                        <span>
                          {starterPlaying ? 'Stop' : 'Hear Starter Example'}
                        </span>
                      </button>
                    </div>
                    <p style={{ fontSize: '15.5px', color: 'var(--ink-900)', marginTop: '6px', fontWeight: 600 }}>
                      &ldquo;{currentRound.starterExample}&rdquo;
                    </p>
                  </div>
                </div>
              ) : (
                <div className="partner-waiting-box">
                  <p style={{ fontSize: '15.5px', color: 'var(--ink-700)', lineHeight: 1.55 }}>
                    Listen closely to{' '}
                    <strong>{activeSpeakerName}</strong>! Notice one key idea so
                    you can build on it when the mic passes to you.
                  </p>
                </div>
              )}

              {/* Active Recording Meter (Cobalt strictly when recording) */}
              {isTurnOwner && isRecording ? (
                <div className="partner-recording-panel" role="status" aria-live="polite">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        color: 'var(--cobalt-700)',
                      }}
                    >
                      <span
                        className="live-dot"
                        style={{ marginTop: 0 }}
                        aria-hidden="true"
                      />
                      <span>Listening to {name}…</span>
                    </span>
                    <span className="recording-status-pill mono">
                      00:{String(elapsedSec).padStart(2, '0')}
                    </span>
                  </div>
                  <div
                    className="studio-meter-track"
                    role="meter"
                    aria-label={`${name} microphone level`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(
                      (meterBars.reduce((sum, v) => sum + v, 0) /
                        Math.max(1, meterBars.length)) *
                        100
                    )}
                  >
                    {meterBars.map((level, idx) => {
                      const lit = level > 0.08;
                      const scaleY = lit
                        ? Math.max(0.25, Math.min(1, level))
                        : 0.22;
                      return (
                        <div
                          key={idx}
                          className={`studio-meter-seg ${lit ? 'recording-lit' : ''}`}
                          style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {isTurnOwner && errorMsg ? (
                <div
                  role="alert"
                  style={{
                    padding: '9px 11px',
                    borderRadius: '10px',
                    background: 'var(--crimson-50)',
                    border: '1px solid var(--crimson-200)',
                    color: 'var(--crimson-700)',
                    fontSize: '12.5px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>{errorMsg}</span>
                  {hasRecoverableBlob ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleRetryUpload}
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      <span>Retry Upload</span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {isTurnOwner ? (
                <div className="partner-baton-actions">
                  {isRecording ? (
                    <>
                      <button
                        type="button"
                        className="btn"
                        style={{
                          background: 'var(--cobalt-600)',
                          color: '#FFFFFF',
                          flex: '1 1 170px',
                          minHeight: '46px',
                        }}
                        onClick={() => void handleFinishTurnRecording()}
                      >
                        <Square size={14} aria-hidden="true" />
                        <span>Finish {name}&apos;s Turn</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleCancelRecording}
                      >
                        <X size={14} aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ flex: '1 1 170px', minHeight: '46px' }}
                        disabled={isTranscribing}
                        onClick={() => void handleStartTurnRecording()}
                      >
                        {isTranscribing ? (
                          <>
                            <Loader2
                              size={15}
                              className="animate-spin"
                              aria-hidden="true"
                            />
                            <span>Verifying Speech…</span>
                          </>
                        ) : (
                          <>
                            <Mic size={15} aria-hidden="true" />
                            <span>
                              {completedTurns[currentRound.roundNumber]
                                ? `Re-Record Round ${currentRound.roundNumber}`
                                : `Record Round ${currentRound.roundNumber}`}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ minHeight: '46px' }}
                        disabled={isTranscribing}
                        onClick={handlePassBaton}
                      >
                        <span>Pass Mic to Partner →</span>
                      </button>
                    </>
                  )}
                </div>
              ) : null}

              {/* Verified Spoken Transcript Preview */}
              {lastTurn ? (
                <div className="partner-transcript-box">
                  <div className="partner-transcript-meta">
                    <span className="badge badge-emerald">
                      <Check size={11} aria-hidden="true" />
                      <span>Round {lastTurn.roundNumber} Verified</span>
                    </span>
                    <span className="badge badge-neutral mono">
                      {lastTurn.verifiedDurationSec}s
                    </span>
                  </div>
                  <p className="partner-transcript-text">
                    &ldquo;{lastTurn.transcript}&rdquo;
                  </p>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Bottom Partner Footer */}
      <div className="partner-stage-footer" data-tour="partner-footer-handoff">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={isRecording || isTranscribing}
          onClick={() => {
            setCompletedTurns({});
            setActiveRoundIdx(0);
            setErrorMsg(null);
            persistSnapshot({ completedTurns: {}, activeRoundIdx: 0 });
            showToast('Partner rounds reset — ready for another pair!', 'success');
          }}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset Pair Rounds</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          disabled={isRecording || isTranscribing}
          onClick={onSwitchToAiCoach}
        >
          <span>Continue with 1-on-1 AI Coach</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
