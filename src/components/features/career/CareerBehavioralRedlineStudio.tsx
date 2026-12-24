'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileCheck2,
  Keyboard,
  Loader2,
  Mic,
  RotateCcw,
  Scale,
  Scissors,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  submitCareerBehavioralMasteryAction,
  submitCareerBlindCalibrationAction,
  submitCareerRedlineSurgeryAction,
} from '@/lib/career/actions';
import { CAREER_BLIND_CALIBRATION_ANCHORS } from '@/lib/career/corpus-behavioral-async';
import {
  analyzeCareerTranscriptSignals,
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
  CareerBarsDimensionScores,
  CareerBehavioralEvaluationResult,
  CareerBehavioralStarStudioStage,
  CareerBlindCommitteeEvaluation,
  CareerEmployerBarId,
  CareerExperienceTier,
  CareerRedlineSurgeryEvaluation,
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard,
  CareerTrackId,
} from '@/types/career';

interface CareerBehavioralRedlineStudioProps {
  lessonId: string;
  studio: CareerBehavioralStarStudioStage;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  experienceTier?: CareerExperienceTier;
  storyVault?: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

type WorkbenchMode = 'studio' | 'redline' | 'calibration';

const TRACK_LABELS: Record<CareerTrackId, string> = {
  software_engineering: 'Software & AI',
  business_consulting: 'Product & Consulting',
  healthcare_nhs: 'Healthcare & NHS',
  global_remote_ops: 'Global Remote & Ops',
  grad_fellowships: 'Grad & Fellowships',
};

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

export function CareerBehavioralRedlineStudio({
  lessonId,
  studio,
  initialTrack,
  targetEmployerBar,
  experienceTier = 'early_career',
  storyVault,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: CareerBehavioralRedlineStudioProps) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<WorkbenchMode>('studio');
  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(initialTrack);
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');

  // Tab 1: Spoken / Typed Behavioral Studio
  const [transcript, setTranscript] = useState('');
  const [recordedDurationSec, setRecordedDurationSec] = useState<number | null>(
    null
  );
  const [capturedAcoustic, setCapturedAcoustic] =
    useState<WhisperAcousticTelemetry | undefined>(undefined);
  const [selectedVaultSlot, setSelectedVaultSlot] = useState<
    CareerStoryArchetypeSlot | 'scenario_brief'
  >('scenario_brief');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showModelSample, setShowModelSample] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [evaluation, setEvaluation] =
    useState<CareerBehavioralEvaluationResult | null>(null);

  // Tab 2: Zero-Fabrication Redline Surgery
  const [redlineDraft, setRedlineDraft] = useState(
    studio.redlineChallenge.flawedRambleText
  );
  const [isAuditingRedline, setIsAuditingRedline] = useState(false);
  const [redlineResult, setRedlineResult] =
    useState<CareerRedlineSurgeryEvaluation | null>(null);
  const [showRedlineModel, setShowRedlineModel] = useState(false);

  // Tab 3: Blind Hiring-Committee Calibration Lab
  const [anchorIndex, setAnchorIndex] = useState(0);
  const [blindScores, setBlindScores] = useState<CareerBarsDimensionScores>({
    ownership_agency: 3.5,
    structure_concision: 3.5,
    tradeoff_rigor: 3.5,
    impact_quantification: 3.5,
    executive_pragmatics: 3.5,
  });
  const [selectedCue, setSelectedCue] = useState('');
  const [isCheckingCalibration, setIsCheckingCalibration] = useState(false);
  const [calibrationResult, setCalibrationResult] =
    useState<CareerBlindCommitteeEvaluation | null>(null);

  const [stagePassed, setStagePassed] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubSignOut = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsubSignOut();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const packet = studio.tracks[activeTrack];
  const challenge = studio.redlineChallenge;
  const currentAnchor = CAREER_BLIND_CALIBRATION_ANCHORS[anchorIndex]!;

  const savedVaultCards = useMemo(() => {
    if (!storyVault) return [];
    return CAREER_STORY_ARCHETYPE_ORDER.map((slotKey) => storyVault[slotKey]).filter(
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
    if (!evaluation || !activeVaultCard || !transcript.trim()) return null;
    return evaluatePersonalStoryVaultAlignment(transcript, activeVaultCard);
  }, [evaluation, activeVaultCard, transcript]);

  const liveSignals = useMemo(() => {
    if (!transcript.trim()) return null;
    return analyzeCareerTranscriptSignals(
      transcript,
      recordedDurationSec ?? undefined,
      capturedAcoustic
    );
  }, [transcript, recordedDurationSec, capturedAcoustic]);

  const redlineWordCount = useMemo(() => {
    const t = redlineDraft.trim();
    return t ? t.split(/\s+/).filter(Boolean).length : 0;
  }, [redlineDraft]);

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
      const file = new File([recorded.blob], `career-star.${ext}`, {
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
            'Could not transcribe your recording. Retry upload or switch to Quiet-Lab typed mode.',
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
          'No clear speech was detected. Check your headset mute switch or switch to Quiet-Lab typed mode.'
        );
        setLastFailedBlob(recorded);
        return;
      }

      setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
      setRecordedDurationSec(
        Math.max(
          1,
          data.verifiedDurationSec ||
            data.verifiedSpeechSec ||
            recorded.durationSec
        )
      );
      if (data.acousticTelemetry) {
        setCapturedAcoustic(data.acousticTelemetry);
      }
      setLastFailedBlob(null);
      showToast('Voice response transcribed cleanly.', 'success');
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

  const handleGradeBehavioral = async () => {
    if (transcript.trim().length < 10) {
      showToast(
        'Record or type your behavioral response before submitting.',
        'warn'
      );
      return;
    }
    stopSpeechPlayback();
    setIsGrading(true);
    try {
      const res = await submitCareerBehavioralMasteryAction({
        lessonId,
        track: activeTrack,
        employerBar: targetEmployerBar,
        transcript,
        durationSec: recordedDurationSec ?? undefined,
        inputMode,
        experienceTier,
        acousticTelemetry: capturedAcoustic,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Unable to grade response right now.', 'warn');
        return;
      }
      setEvaluation(res.evaluation);
      if (res.evaluation.passed) {
        setStagePassed(true);
      }
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Cleared bar: ${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS!`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — review upgrade actions below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsGrading(false);
    }
  };

  const handleAuditRedline = async () => {
    setIsAuditingRedline(true);
    try {
      const res = await submitCareerRedlineSurgeryAction({
        lessonId,
        editedText: redlineDraft,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not audit redline draft.', 'warn');
        return;
      }
      setRedlineResult(res.evaluation);
      if (res.evaluation.passedSurgery) {
        setStagePassed(true);
      }
      onEvaluationSaved(res.completedStages, res.evaluation.passedSurgery);
      showToast(
        res.evaluation.passedSurgery
          ? `Zero-Fabrication Redline passed (${res.evaluation.upgradedBarsScore.toFixed(2)} BARS)!`
          : 'Review remaining defects or ungrounded numbers below.',
        res.evaluation.passedSurgery ? 'success' : 'warn'
      );
    } finally {
      setIsAuditingRedline(false);
    }
  };

  const handleCheckCalibration = async () => {
    if (!selectedCue) {
      showToast('Select the primary hiring-committee cue first.', 'warn');
      return;
    }
    setIsCheckingCalibration(true);
    try {
      const res = await submitCareerBlindCalibrationAction({
        anchorId: currentAnchor.id,
        userScores: blindScores,
        selectedDiagnosticCue: selectedCue,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Unable to verify calibration.', 'warn');
        return;
      }
      setCalibrationResult(res.evaluation);
      showToast(
        res.evaluation.calibrated
          ? `Calibrated! MAE ${res.evaluation.meanAbsoluteBarsError.toFixed(2)} BARS.`
          : `MAE ${res.evaluation.meanAbsoluteBarsError.toFixed(2)} BARS — inspect the official anchor rationale.`,
        res.evaluation.calibrated ? 'success' : 'warn'
      );
    } finally {
      setIsCheckingCalibration(false);
    }
  };

  return (
    <section
      className="career-stage-panel"
      data-tour="career-stage-workspace"
      aria-label="Stage 4 Behavioral STAR SCORE and Redline Workbench"
    >
      <div className="career-pills-row">
        <span className="career-chip is-gold">
          Stage 4 · Behavioral &amp; Zero-Fabrication Workbench
        </span>
        <span className="career-scope-pill">
          Pass Target: {studio.passBarsScore.toFixed(1)} / 5.0 BARS
        </span>
      </div>

      <h2 className="career-stage-heading">{studio.title}</h2>
      <p className="career-subtitle">{studio.instructions}</p>

      {/* ── 3-Mode Workbench Switcher ── */}
      <div
        className="career-workbench-tabs"
        role="tablist"
        aria-label="Behavioral Workbench Modes"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'studio'}
          className={`career-track-btn${mode === 'studio' ? ' is-active' : ''}`}
          onClick={() => setMode('studio')}
        >
          <Mic size={15} aria-hidden="true" />
          1. Spoken / Typed STAR &amp; SCORE Studio
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'redline'}
          className={`career-track-btn${mode === 'redline' ? ' is-active' : ''}`}
          onClick={() => setMode('redline')}
        >
          <Scissors size={15} aria-hidden="true" />
          2. Zero-Fabrication Redline Surgery
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'calibration'}
          className={`career-track-btn${mode === 'calibration' ? ' is-active' : ''}`}
          onClick={() => setMode('calibration')}
        >
          <Scale size={15} aria-hidden="true" />
          3. Blind Committee Calibration (6 Anchors)
        </button>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
       * MODE 1: Spoken / Typed 5-Track Behavioral Studio
       * ════════════════════════════════════════════════════════════════════ */}
      {mode === 'studio' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="career-control-block">
            <span className="career-control-label">
              Switch Career Track Scenario (5 Tracks)
            </span>
            <div className="career-track-toggle" role="group">
              {ALL_TRACKS.map((trk) => (
                <button
                  key={trk}
                  type="button"
                  className={`career-track-btn${activeTrack === trk ? ' is-active' : ''}`}
                  aria-pressed={activeTrack === trk}
                  onClick={() => {
                    stopSpeechPlayback();
                    setActiveTrack(trk);
                    setEvaluation(null);
                    setShowModelSample(false);
                  }}
                >
                  {TRACK_LABELS[trk]}
                </button>
              ))}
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
                  {(vc.storyTitle || 'Saved Story').slice(0, 28)}
                </button>
              ))}
            </div>
            {savedVaultCards.length === 0 ? (
              <p className="career-card-summary">
                No saved personal stories yet — draft your Ownership or Trade-Off
                story inside the 6-Story Evidence Vault on /career to practice
                with your own 3-bullet mental scratchpad here.
              </p>
            ) : activeVaultCard ? (
              <div className="career-vault-scratchpad">
                <div className="career-box-label" style={{ color: '#065F46' }}>
                  3-Bullet Mental Scratchpad ·{' '}
                  {activeVaultCard.storyTitle ||
                    CAREER_STORY_ARCHETYPE_META[activeVaultCard.archetypeSlot]
                      .label}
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
                    {activeVaultCard.quantifiedMetricResult ||
                      '[VERIFY METRIC]'}
                  </li>
                </ul>
              </div>
            ) : null}
          </div>

          <div className="career-check-card">
            <div className="career-pills-row">
              <span className="career-code-pill">{packet.frameworkTag}</span>
              <span className="career-chip is-gold">
                {packet.roleContextLabel}
              </span>
              <span className="career-scope-pill">
                Target: {packet.recommendedMinWords}–{packet.recommendedMaxWords}{' '}
                words (~{packet.recommendedTargetSec}s)
              </span>
            </div>
            <p className="career-quote-text">{packet.interviewQuestion}</p>
            <div className="career-pills-row">
              <span className="career-scope-pill">Include signals:</span>
              {packet.requiredActionVerbsOrSignals.map((sig) => (
                <span key={sig} className="career-chip">
                  {sig}
                </span>
              ))}
              <span className="career-scope-pill">Avoid traps:</span>
              {packet.mustAvoidTraps.map((trap) => (
                <span key={trap} className="career-chip is-alert">
                  {trap}
                </span>
              ))}
            </div>
          </div>

          {/* Voice vs Quiet-Lab Typed Controls */}
          <div className="career-recorder-bar">
            <div className="career-pills-row">
              <button
                type="button"
                className={`career-track-btn${inputMode === 'voice' ? ' is-active' : ''}`}
                onClick={() => setInputMode('voice')}
              >
                <Mic size={14} aria-hidden="true" />
                Voice Mic Mode
              </button>
              <button
                type="button"
                className={`career-track-btn${inputMode === 'typed' ? ' is-active' : ''}`}
                onClick={() => setInputMode('typed')}
              >
                <Keyboard size={14} aria-hidden="true" />
                Quiet-Lab Typed Fallback
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowModelSample((prev) => !prev)}
              >
                {showModelSample ? (
                  <EyeOff size={14} aria-hidden="true" />
                ) : (
                  <Eye size={14} aria-hidden="true" />
                )}
                {showModelSample ? 'Hide Model Answer' : 'View Strong-Hire Model'}
              </button>
            </div>

            {inputMode === 'voice' && (
              <div className="career-pills-row">
                <button
                  type="button"
                  className={`btn ${isRecording ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                  disabled={isTranscribing}
                  onClick={handleToggleRecording}
                >
                  {isRecording ? (
                    <>
                      <Square size={14} aria-hidden="true" />
                      Stop Recording ({recordingSec}s)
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
                      Record Spoken Answer
                    </>
                  )}
                </button>
                {isRecording && (
                  <div
                    className="career-mic-meter"
                    aria-label="Live microphone volume"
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
                    onClick={() => uploadRecordingBlob(lastFailedBlob)}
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
          </div>

          {showModelSample && (
            <div className="career-shift-box">
              <div className="career-pills-row">
                <span className="career-box-label">
                  Strong-Hire Reference Model ({packet.frameworkTag})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      packet.modelStrongHireTranscript,
                      0.96,
                      packet.speakerGender === 'male' ? 'daniel' : 'diana'
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Listen Model Delivery (1.0x)
                </button>
              </div>
              <p className="career-rule-text">
                {packet.modelStrongHireTranscript}
              </p>
            </div>
          )}

          <div className="career-field-stack">
            <label htmlFor="career-behavioral-transcript">
              Your Behavioral Transcript (Speak via Mic or Type in Quiet Lab)
            </label>
            <textarea
              id="career-behavioral-transcript"
              className="career-textarea"
              style={{ minHeight: '148px' }}
              placeholder="Anchor in a dated situation (<=20%), state your personal 'I' actions & rejected trade-off (60%), and close with a verified baseline-to-outcome delta or [VERIFY METRIC: ...] (20%)..."
              value={transcript}
              onChange={(event) => {
                setTranscript(event.target.value);
                if (evaluation) setEvaluation(null);
              }}
            />
          </div>

          {/* Live Agency Ratio / Metric / Prosody Telemetry Strip */}
          {liveSignals && (
            <div className="career-hud-strip">
              <span className="career-scope-pill">
                {liveSignals.wordCount} words
              </span>
              <span
                className={`career-chip${liveSignals.hasCollectiveWeMasking ? ' is-alert' : ''}`}
              >
                &quot;I&quot; / &quot;We&quot; Ratio:{' '}
                {liveSignals.agencyRatio.toFixed(2)} (
                {liveSignals.firstPersonSingularCount} I /{' '}
                {liveSignals.collectiveWeCount} We)
              </span>
              <span
                className={`career-chip${liveSignals.missingQuantifiedResult ? ' is-alert' : ''}`}
              >
                Metrics:{' '}
                {liveSignals.quantifiedMetricMatches.length > 0
                  ? liveSignals.quantifiedMetricMatches.slice(0, 2).join(', ')
                  : 'Add delta or [VERIFY METRIC]'}
              </span>
              {liveSignals.estimatedWpm !== null && (
                <span
                  className={`career-chip${liveSignals.wpmStatus !== 'optimal_125_155' ? ' is-alert' : ''}`}
                >
                  Pace: {liveSignals.estimatedWpm} WPM (target 125–155)
                </span>
              )}
              {liveSignals.honorificOrApologyMatches.length > 0 && (
                <span className="career-chip is-alert">
                  Deference Flag: {liveSignals.honorificOrApologyMatches[0]}
                </span>
              )}
            </div>
          )}

          <div className="career-pills-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isGrading || transcript.trim().length < 10}
              onClick={handleGradeBehavioral}
            >
              {isGrading ? (
                <>
                  <Loader2
                    size={15}
                    className="career-spin"
                    aria-hidden="true"
                  />
                  Evaluating on Hiring-Committee Rubric...
                </>
              ) : (
                <>
                  <Award size={15} aria-hidden="true" />
                  Grade Behavioral Response
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setTranscript('');
                setRecordedDurationSec(null);
                setEvaluation(null);
              }}
            >
              Clear Draft
            </button>
          </div>

          {/* 5-Dimension BARS / NHS Scorecard */}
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
                    Overall BARS: {evaluation.overallBars.toFixed(2)} / 5.00 ·{' '}
                    {evaluation.hireVerdict.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  {evaluation.nhsEquivalentOutOf3 !== null && (
                    <span className="career-chip is-gold">
                      NHS Equivalent: {evaluation.nhsEquivalentOutOf3.toFixed(2)}{' '}
                      / 3.00
                    </span>
                  )}
                  <span className="career-scope-pill">
                    {evaluation.evaluatedBy === 'groq_llm'
                      ? 'Committee AI + Rubric Ceilings'
                      : 'Deterministic BARS Rubric'}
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

              {vaultAlignment && (
                <div className="career-shared-note">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>
                    <strong>
                      Personal Story Vault Fidelity ({vaultAlignment.fidelityPct}
                      %):
                    </strong>{' '}
                    {vaultAlignment.coachingNote}
                  </span>
                </div>
              )}

              <div className="career-bars-grid">
                {CAREER_BARS_DIMENSION_KEYS.map((dim: CareerBarsDimensionId) => {
                  const score = evaluation.dimensionScores[dim];
                  return (
                    <div key={dim} className="career-bar-metric-card">
                      <div className="career-bar-metric-head">
                        <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                        <strong>{score.toFixed(1)} / 5.0</strong>
                      </div>
                      <div className="career-progress-track">
                        <div
                          className="career-progress-fill"
                          style={{ width: `${(score / 5) * 100}%` }}
                        />
                      </div>
                      <p className="career-card-summary">
                        {evaluation.dimensionNotes[dim]}
                      </p>
                    </div>
                  );
                })}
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
                    Next High-ROI Upgrades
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
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
       * MODE 2: Zero-Fabrication Redline Surgery
       * ════════════════════════════════════════════════════════════════════ */}
      {mode === 'redline' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="career-redline-grid">
            <div className="career-check-card">
              <div className="career-pills-row">
                <span className="career-code-pill">Zero-Fabrication Guard</span>
                {challenge.requiresVerifyMetricPlaceholder && (
                  <span className="career-chip is-gold">
                    Requires [VERIFY METRIC: ...]
                  </span>
                )}
              </div>
              <div className="career-card-title">{challenge.title}</div>
              <div className="career-box-label" style={{ color: '#065F46' }}>
                Verified Source Resume Facts (Use ONLY These Numbers)
              </div>
              <ul className="career-verdict-reasons">
                {challenge.sourceResumeFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>

              <div className="career-box-label" style={{ color: '#991B1B' }}>
                Defects to Excise ({challenge.embeddedDefects.length})
              </div>
              <div className="career-pills-row">
                {challenge.embeddedDefects.map((def) => {
                  const stillPresent = redlineDraft
                    .toLowerCase()
                    .includes(def.offendingSubstring.toLowerCase());
                  return (
                    <span
                      key={def.offendingSubstring}
                      className={`career-chip${stillPresent ? ' is-alert' : ''}`}
                    >
                      {stillPresent ? 'Fix: ' : 'Removed: '}
                      &quot;{def.offendingSubstring}&quot;
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="career-field-stack career-redline-editor-card">
              <div className="career-pills-row">
                <label htmlFor="career-redline-editor">
                  Surgical Editor ({redlineWordCount} words · Target{' '}
                  {challenge.targetMinWords}–{challenge.targetMaxWords}w)
                </label>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setRedlineDraft(
                      (prev) =>
                        `${prev.trim()} [VERIFY METRIC: exact baseline-to-outcome delta]`
                    )
                  }
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Insert [VERIFY METRIC]
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setRedlineDraft(challenge.flawedRambleText);
                    setRedlineResult(null);
                  }}
                >
                  Reset Ramble
                </button>
              </div>
              <textarea
                id="career-redline-editor"
                className="career-textarea career-redline-textarea"
                value={redlineDraft}
                onChange={(event) => {
                  setRedlineDraft(event.target.value);
                  if (redlineResult) setRedlineResult(null);
                }}
              />
              <div className="career-pills-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isAuditingRedline}
                  onClick={handleAuditRedline}
                >
                  {isAuditingRedline ? (
                    <Loader2
                      size={15}
                      className="career-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileCheck2 size={15} aria-hidden="true" />
                  )}
                  Audit Zero-Fabrication Redline
                </button>
                {redlineResult && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowRedlineModel((prev) => !prev)}
                  >
                    {showRedlineModel
                      ? 'Hide Reference Surgery'
                      : 'Show Reference Surgery'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {redlineResult && (
            <div
              className={`career-verdict-banner${redlineResult.passedSurgery ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                {redlineResult.passedSurgery ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={18} aria-hidden="true" />
                )}
                <span>
                  Redline Surgery:{' '}
                  {redlineResult.passedSurgery ? 'PASSED' : 'NEEDS REVISION'} ·
                  Upgraded BARS {redlineResult.upgradedBarsScore.toFixed(2)} /
                  5.00
                </span>
                <span className="career-scope-pill">
                  Facts Preserved: {redlineResult.preservedFactsCount}/
                  {redlineResult.totalRequiredFacts}
                </span>
                <span className="career-scope-pill">
                  Words: {redlineResult.wordCount} (
                  {redlineResult.withinWordBudget ? 'In Budget' : 'Out of Budget'}
                  )
                </span>
              </div>

              {redlineResult.fabricatedNumbersDetected.length > 0 && (
                <div className="career-review-note is-miss">
                  <strong>Zero-Fabrication Alert:</strong> Ungrounded metric(s)
                  detected ({redlineResult.fabricatedNumbersDetected.join(', ')}
                  ). Remove invented numbers and use{' '}
                  <code>[VERIFY METRIC: ...]</code> instead!
                </div>
              )}

              {redlineResult.remainingDefects.length > 0 && (
                <ul className="career-verdict-reasons">
                  {redlineResult.remainingDefects.map((d) => (
                    <li key={d.offendingSubstring}>
                      Still present: &quot;{d.offendingSubstring}&quot; —{' '}
                      {d.fixHint}
                    </li>
                  ))}
                </ul>
              )}

              {redlineResult.missingFacts.length > 0 && (
                <p className="career-rule-text">
                  Missing verified facts:{' '}
                  {redlineResult.missingFacts.join(', ')}
                </p>
              )}

              {challenge.requiresVerifyMetricPlaceholder &&
                !redlineResult.hasRequiredVerifyPlaceholder && (
                  <p className="career-rule-text">
                    Missing required <code>[VERIFY METRIC: ...]</code> honesty
                    placeholder for unverified supporting data.
                  </p>
                )}
            </div>
          )}

          {showRedlineModel && (
            <div className="career-shift-box">
              <span className="career-box-label">
                Reference Zero-Fabrication Redlined Cut
              </span>
              <p className="career-rule-text">{challenge.modelRedlinedText}</p>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
       * MODE 3: Blind Hiring-Committee & NHS 0–3 Rubric Calibration Lab
       * ════════════════════════════════════════════════════════════════════ */}
      {mode === 'calibration' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="career-nav-dots" aria-label="Calibration anchor tabs">
            {CAREER_BLIND_CALIBRATION_ANCHORS.map((anc, idx) => (
              <button
                key={anc.id}
                type="button"
                className={`career-track-btn${idx === anchorIndex ? ' is-active' : ''}`}
                onClick={() => {
                  setAnchorIndex(idx);
                  setSelectedCue('');
                  setCalibrationResult(null);
                }}
              >
                Anchor #{idx + 1}
              </button>
            ))}
          </div>

          <div className="career-check-card">
            <div className="career-pills-row">
              <span className="career-code-pill">Blind Transcript</span>
              <span className="career-chip is-gold">
                {currentAnchor.roleLabel.split('(')[0]?.trim()}
              </span>
            </div>
            <p className="career-card-summary">
              <strong>Committee Question:</strong>{' '}
              {currentAnchor.candidateQuestion}
            </p>
            <p className="career-quote-text">
              &quot;{currentAnchor.anonymizedTranscript}&quot;
            </p>
          </div>

          <div className="career-sliders-grid">
            {CAREER_BARS_DIMENSION_KEYS.map((dim) => (
              <div key={dim} className="career-slider-box">
                <label htmlFor={`blind-score-${dim}`}>
                  {CAREER_BARS_DIMENSION_LABELS[dim]}
                </label>
                <input
                  id={`blind-score-${dim}`}
                  type="range"
                  min={1}
                  max={5}
                  step={0.1}
                  value={blindScores[dim]}
                  className="career-range-input"
                  onChange={(event) => {
                    const num = Number.parseFloat(event.target.value);
                    setBlindScores((prev) => ({
                      ...prev,
                      [dim]: Number.isFinite(num) ? num : 3.5,
                    }));
                  }}
                />
                <strong style={{ fontSize: '13px', color: '#065F46' }}>
                  {blindScores[dim].toFixed(1)} / 5.0
                </strong>
              </div>
            ))}
          </div>

          <div className="career-check-card">
            <div className="career-box-label" style={{ color: '#065F46' }}>
              Committee Diagnostic Cue
            </div>
            <p className="career-quote-text">
              {currentAnchor.diagnosticCueQuestion}
            </p>
            <div className="career-options-stack">
              {currentAnchor.diagnosticCueOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`career-option-btn${selectedCue === opt ? ' is-selected' : ''}`}
                  onClick={() => setSelectedCue(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isCheckingCalibration || !selectedCue}
                onClick={handleCheckCalibration}
              >
                {isCheckingCalibration ? (
                  <Loader2
                    size={15}
                    className="career-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ClipboardCheck size={15} aria-hidden="true" />
                )}
                Compare Against Official Committee Anchor
              </button>
            </div>
          </div>

          {calibrationResult && (
            <div
              className={`career-verdict-banner${calibrationResult.calibrated ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                {calibrationResult.calibrated ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <ShieldAlert size={18} aria-hidden="true" />
                )}
                <span>
                  Official Anchor: {currentAnchor.officialOverallBars.toFixed(2)}{' '}
                  BARS
                  {currentAnchor.officialNhsOutOf3 !== null
                    ? ` (NHS ${currentAnchor.officialNhsOutOf3.toFixed(2)}/3.0)`
                    : ''}{' '}
                  · Your MAE: {calibrationResult.meanAbsoluteBarsError.toFixed(2)}{' '}
                  BARS
                </span>
              </div>
              <p className="career-rule-text">
                {calibrationResult.coachingFeedback}
              </p>
              <p className="career-card-summary">
                <strong>Assessor Rationale:</strong>{' '}
                {currentAnchor.assessorRationale}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Footer Navigation ── */}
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
