'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Keyboard,
  Loader2,
  MessageSquare,
  Mic,
  Radio,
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
  submitCareerFloorClaimingDrillAction,
  submitCareerWorkplaceAuthorityMasteryAction,
  submitCareerWrittenArtifactAction,
} from '@/lib/career/actions';
import {
  buildDeterministicWorkplaceTurn2Pushback,
  CORPORATE_FLOOR_CLAIMING_DRILLS,
  EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES,
} from '@/lib/career/executive-corporate-depth';
import {
  analyzeCareerTranscriptSignals,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
} from '@/lib/career/rubric-math';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { WhisperAcousticTelemetry } from '@/lib/speaking/helpers';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerAdaptiveWorkplacePushback,
  CareerEmployerBarId,
  CareerFloorClaimingDrillId,
  CareerFloorClaimingEvaluation,
  CareerTrackId,
  CareerWorkplaceAuthorityEvaluationResult,
  CareerWorkplaceAuthorityStudioStage,
  CareerWorkplaceGenre,
  CareerWrittenArtifactEvaluation,
  CareerWrittenArtifactId,
} from '@/types/career';

interface CareerWorkplaceAuthorityStudioProps {
  lessonId: string;
  studio: CareerWorkplaceAuthorityStudioStage;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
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

const GENRE_LABELS: Record<CareerWorkplaceGenre, string> = {
  bluf_daily_standup_75s: '75s BLUF Daily Standup',
  minto_executive_update: 'Minto Executive Status Update',
  early_blocker_escalation: 'Edmondson Early Risk Escalation',
  scope_pushback_tradeoff: 'Scope-Creep Priority Trade-Off',
  critical_feedback_response: 'Blunt Feedback Coachability',
  cross_functional_disagreement: 'Data-Backed Disagreement',
  salary_offer_negotiation: 'Offer Counter-Anchoring',
};

const APOLOGY_FOLD_PREVIEW_RE =
  /\b(?:whatever\s+you\s+(?:think|decide)|sorry\s+(?:for\s+asking|to\s+ask|to\s+bother)|respected\s+(?:sir|madam)|no\s+worries\s+i\s+will\s+just\s+do\s+both|mistakes\s+were\s+made)\b/i;

export function CareerWorkplaceAuthorityStudio({
  lessonId,
  studio,
  initialTrack,
  targetEmployerBar,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: CareerWorkplaceAuthorityStudioProps) {
  const { showToast } = useToast();
  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(initialTrack);
  const packet = studio.tracks[activeTrack];

  // Top-level C6 Mode Tabs: Spoken Pushback | Async Executive Writing | Meeting Floor-Claiming
  const [studioTab, setStudioTab] = useState<
    'spoken_pushback' | 'written_lab' | 'floor_claiming'
  >('spoken_pushback');

  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [activeTurn, setActiveTurn] = useState<1 | 2>(1);
  const [turn1Text, setTurn1Text] = useState('');
  const [turn2Text, setTurn2Text] = useState('');
  const [turn1Sec, setTurn1Sec] = useState(0);
  const [turn2Sec, setTurn2Sec] = useState(0);
  const [turn2Unlocked, setTurn2Unlocked] = useState(false);
  const [adaptivePushback, setAdaptivePushback] =
    useState<CareerAdaptiveWorkplacePushback | null>(null);
  const [isLoadingPushback, setIsLoadingPushback] = useState(false);
  const [acousticTelemetry, setAcousticTelemetry] =
    useState<WhisperAcousticTelemetry | null>(null);

  // Tab 2: Async Executive Written Artifacts Lab (Gap C1)
  const [selectedArtifactId, setSelectedArtifactId] =
    useState<CareerWrittenArtifactId>('bluf_slack_escalation_6line');
  const [writtenDraft, setWrittenDraft] = useState('');
  const [isEvaluatingWritten, setIsEvaluatingWritten] = useState(false);
  const [writtenEval, setWrittenEval] =
    useState<CareerWrittenArtifactEvaluation | null>(null);
  const [showWrittenSpecimen, setShowWrittenSpecimen] = useState(false);

  // Tab 3: Multi-Stakeholder Floor-Claiming & Interruption Drills (Gap C3)
  const [selectedDrillId, setSelectedDrillId] =
    useState<CareerFloorClaimingDrillId>('polite_floor_claiming');
  const [floorDraft, setFloorDraft] = useState('');
  const [floorSec, setFloorSec] = useState(0);
  const [isEvaluatingFloor, setIsEvaluatingFloor] = useState(false);
  const [floorEval, setFloorEval] =
    useState<CareerFloorClaimingEvaluation | null>(null);
  const [showFloorModel, setShowFloorModel] = useState(false);
  const [recordingChannel, setRecordingChannel] = useState<
    'turn1' | 'turn2' | 'floor'
  >('turn1');

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [showModels, setShowModels] = useState(false);
  const [evaluation, setEvaluation] =
    useState<CareerWorkplaceAuthorityEvaluationResult | null>(null);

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
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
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
    setActiveTrack(nextTrack);
    setActiveTurn(1);
    setTurn1Text('');
    setTurn2Text('');
    setTurn1Sec(0);
    setTurn2Sec(0);
    setTurn2Unlocked(false);
    setAdaptivePushback(null);
    setAcousticTelemetry(null);
    setIsRecording(false);
    setMicLevel(0);
    setAudioError(null);
    setLastFailedBlob(null);
    setEvaluation(null);
    setShowModels(false);
  };

  const stakeholderVoice =
    packet.stakeholderGender === 'male' ? 'daniel' : 'diana';
  const modelVoice = packet.stakeholderGender === 'male' ? 'diana' : 'daniel';

  const livePreview = useMemo(() => {
    const combined = `${turn1Text} ${turn2Text}`.trim();
    if (!combined) return null;
    return {
      signals: analyzeCareerTranscriptSignals(combined),
      hasFoldOrApology: APOLOGY_FOLD_PREVIEW_RE.test(combined),
      overTimebox:
        packet.genre === 'bluf_daily_standup_75s' && turn1Sec > 75,
    };
  }, [turn1Text, turn2Text, turn1Sec, packet.genre]);

  const uploadRecordingBlob = async (
    recorded: RecordedAudioResult,
    channel: 'turn1' | 'turn2' | 'floor'
  ) => {
    setIsTranscribing(true);
    setAudioError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File(
        [recorded.blob],
        `career-workplace-${channel}.${ext}`,
        { type: recorded.mimeType || 'audio/webm' }
      );
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('clientDurationSec', String(recorded.durationSec));

      const res = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const payload = (await res.json().catch(() => ({}))) as {
        transcript?: string;
        durationSec?: number;
        verifiedDurationSec?: number;
        acousticTelemetry?: WhisperAcousticTelemetry;
        error?: string;
      };

      if (!res.ok || !payload.transcript) {
        const mapped = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage:
            'Could not transcribe audio. Retry upload or switch to Quiet-Lab typed mode.',
        });
        setAudioError(mapped.message);
        setLastFailedBlob(recorded);
        return;
      }

      const dur = Math.round(
        payload.verifiedDurationSec ??
          payload.durationSec ??
          recorded.durationSec
      );
      if (channel === 'turn1') {
        setTurn1Text((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setTurn1Sec((prev) => Math.max(prev, dur));
        if (payload.acousticTelemetry) {
          setAcousticTelemetry(payload.acousticTelemetry);
        }
      } else if (channel === 'turn2') {
        setTurn2Text((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setTurn2Sec((prev) => Math.max(prev, dur));
      } else {
        setFloorDraft((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setFloorSec((prev) => Math.max(prev, dur));
      }

      setLastFailedBlob(null);
      showToast(
        channel === 'floor'
          ? 'Meeting drill response transcribed cleanly.'
          : `Turn ${channel === 'turn1' ? 1 : 2} transcribed cleanly.`,
        'success'
      );
    } catch (err) {
      setAudioError(
        resolveNetworkCatchError(
          err,
          'Transcription timed out. Retry upload or switch to Quiet-Lab typing.'
        )
      );
      setLastFailedBlob(recorded);
    } finally {
      window.clearTimeout(timeoutId);
      setIsTranscribing(false);
    }
  };

  const handleToggleRecording = async (
    channel: 'turn1' | 'turn2' | 'floor'
  ) => {
    stopSpeechPlayback();
    setAudioError(null);
    setRecordingChannel(channel);
    if (channel === 'turn1') setActiveTurn(1);
    else if (channel === 'turn2') setActiveTurn(2);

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
          await uploadRecordingBlob(recorded, channel);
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
      if (channel === 'turn1') setTurn1Sec(0);
      else if (channel === 'turn2') setTurn2Sec(0);
      else setFloorSec(0);
      await recorderRef.current.start({
        onLevels: (frame) => setMicLevel(frame.volume),
      });
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        if (channel === 'turn1') {
          setTurn1Sec((prev) => prev + 1);
        } else if (channel === 'turn2') {
          setTurn2Sec((prev) => prev + 1);
        } else {
          setFloorSec((prev) => prev + 1);
        }
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  const handleUnlockPushbackTurn = async () => {
    if (turn1Text.trim().length < 18) {
      showToast(
        'Deliver your Turn 1 opening first before facing the stakeholder pushback.',
        'warn'
      );
      return;
    }
    stopSpeechPlayback();
    setIsLoadingPushback(true);

    const localFallback = buildDeterministicWorkplaceTurn2Pushback({
      genre: packet.genre,
      track: activeTrack,
      stakeholderName: packet.stakeholderPersonaName,
      turn1Transcript: turn1Text.trim(),
      fallbackPushback: packet.stakeholderPushbackFollowUp,
    });

    try {
      const res = await fetch('/api/career/workplace-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'c6_adaptive_pushback',
          track: activeTrack,
          lessonId,
          genre: packet.genre,
          stakeholderName: packet.stakeholderPersonaName,
          fallbackPushback: packet.stakeholderPushbackFollowUp,
          candidateTranscript: turn1Text.trim(),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        pushback?: CareerAdaptiveWorkplacePushback;
      };
      const resolved =
        res.ok && payload.pushback ? payload.pushback : localFallback;
      setAdaptivePushback(resolved);
      setTurn2Unlocked(true);
      setActiveTurn(2);
      speakEnglishText(resolved.stakeholderLine, 0.98, stakeholderVoice);
    } catch {
      setAdaptivePushback(localFallback);
      setTurn2Unlocked(true);
      setActiveTurn(2);
      speakEnglishText(localFallback.stakeholderLine, 0.98, stakeholderVoice);
    } finally {
      setIsLoadingPushback(false);
    }
  };

  const handleEvaluateWrittenArtifact = async () => {
    if (writtenDraft.trim().length < 15) {
      showToast('Draft your executive artifact before evaluating.', 'warn');
      return;
    }
    setIsEvaluatingWritten(true);
    try {
      const res = await submitCareerWrittenArtifactAction({
        lessonId,
        artifactId: selectedArtifactId,
        draftText: writtenDraft.trim(),
        track: activeTrack,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not evaluate written artifact.', 'warn');
        return;
      }
      setWrittenEval(res.evaluation);
      showToast(
        res.evaluation.passed
          ? `Executive Artifact Verified (${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS).`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — check checklist & cultural alerts below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsEvaluatingWritten(false);
    }
  };

  const handleEvaluateFloorDrill = async () => {
    if (floorDraft.trim().length < 12) {
      showToast('Speak or type your meeting response before evaluating.', 'warn');
      return;
    }
    setIsEvaluatingFloor(true);
    try {
      const res = await submitCareerFloorClaimingDrillAction({
        lessonId,
        drillId: selectedDrillId,
        transcript: floorDraft.trim(),
        durationSec: floorSec || undefined,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not evaluate meeting drill.', 'warn');
        return;
      }
      setFloorEval(res.evaluation);
      showToast(
        res.evaluation.passed
          ? `Meeting Presence Verified (${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS).`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — review coaching feedback below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsEvaluatingFloor(false);
    }
  };

  const handleGradeWorkplaceExchange = async () => {
    if (turn1Text.trim().length < 18) {
      showToast('Complete Turn 1 before grading.', 'warn');
      return;
    }
    stopSpeechPlayback();
    setIsGrading(true);
    try {
      const t1Dur =
        inputMode === 'voice' && turn1Sec > 0
          ? turn1Sec
          : Math.round((turn1Text.trim().split(/\s+/).length / 138) * 60);
      const t2Dur = turn2Text.trim()
        ? inputMode === 'voice' && turn2Sec > 0
          ? turn2Sec
          : Math.round((turn2Text.trim().split(/\s+/).length / 138) * 60)
        : 0;

      const res = await submitCareerWorkplaceAuthorityMasteryAction({
        lessonId,
        track: activeTrack,
        employerBar: targetEmployerBar,
        turn1Transcript: turn1Text.trim(),
        turn2Transcript: turn2Text.trim() || undefined,
        turn1DurationSec: t1Dur,
        turn2DurationSec: t2Dur,
        inputMode,
        ...(acousticTelemetry ? { acousticTelemetry } : {}),
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Unable to grade workplace authority exchange.',
          'warn'
        );
        return;
      }

      setEvaluation(res.evaluation);
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Workplace Authority Passed (${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS).`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — inspect BLUF & Anti-Folding alerts below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsGrading(false);
    }
  };

  const standupFillPct = Math.min(
    100,
    Math.round((turn1Sec / Math.max(1, packet.targetMaxSeconds)) * 100)
  );
  const activeArtifactTemplate =
    EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES.find(
      (t) => t.id === selectedArtifactId
    ) ?? EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES[0];
  const activeFloorDrill =
    CORPORATE_FLOOR_CLAIMING_DRILLS.find((d) => d.id === selectedDrillId) ??
    CORPORATE_FLOOR_CLAIMING_DRILLS[0];
  const writtenWordCount = writtenDraft.trim()
    ? writtenDraft.trim().split(/\s+/).length
    : 0;

  return (
    <section
      className="career-stage-panel"
      data-tour="career-stage-workspace"
      aria-label="Stage 4 Workplace Authority and Offer Negotiation Studio"
    >
      <div className="career-pills-row">
        <span className="career-chip is-gold">
          <Briefcase size={14} aria-hidden="true" />
          Stage 4 · C6 {GENRE_LABELS[packet.genre]}
        </span>
        <span className="career-scope-pill">
          <Clock size={12} aria-hidden="true" />
          Timebox: &lt;= {packet.targetMaxSeconds}s · Pass Gate: &gt;={' '}
          {studio.passBarsScore.toFixed(1)} BARS
        </span>
      </div>

      <h2 className="career-stage-heading">{studio.title}</h2>
      <p className="career-subtitle">{studio.instructions}</p>

      {/* C6 3-Mode Workplace Studio Tabs */}
      <div
        className="career-workplace-mode-tabs"
        role="tablist"
        aria-label="Workplace Authority Practice Modes"
      >
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'spoken_pushback'}
          className={`career-pill-btn${studioTab === 'spoken_pushback' ? ' is-active' : ''}`}
          onClick={() => setStudioTab('spoken_pushback')}
        >
          <MessageSquare size={14} aria-hidden="true" />
          <span>1. Live Spoken Pushback &amp; Negotiation</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'written_lab'}
          className={`career-pill-btn${studioTab === 'written_lab' ? ' is-active' : ''}`}
          onClick={() => setStudioTab('written_lab')}
        >
          <FileText size={14} aria-hidden="true" />
          <span>2. Async Executive Writing Lab</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'floor_claiming'}
          className={`career-pill-btn${studioTab === 'floor_claiming' ? ' is-active' : ''}`}
          onClick={() => setStudioTab('floor_claiming')}
        >
          <Radio size={14} aria-hidden="true" />
          <span>3. Meeting Floor-Claiming &amp; Interruption Drills</span>
        </button>
      </div>

      {studioTab === 'written_lab' && (
        <div className="career-depth-lab-card">
          <div className="career-pills-row">
            {EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`career-pill-btn${selectedArtifactId === tpl.id ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedArtifactId(tpl.id);
                  setWrittenDraft('');
                  setWrittenEval(null);
                  setShowWrittenSpecimen(false);
                }}
              >
                {tpl.title}
              </button>
            ))}
          </div>

          <div className="career-brief-highlight-card">
            <div className="career-pills-row">
              <span className="career-code-pill">
                {activeArtifactTemplate.badgeLabel}
              </span>
              <span className="career-scope-pill">
                Target Length: {activeArtifactTemplate.targetWordRange[0]}–
                {activeArtifactTemplate.targetWordRange[1]} words (Current:{' '}
                {writtenWordCount})
              </span>
            </div>
            <p className="career-quote-text">
              {activeArtifactTemplate.scenarioBrief}
            </p>
            <ul className="career-bullet-list">
              {activeArtifactTemplate.checklistRequirements.map((req) => (
                <li key={req}>{req}</li>
              ))}
            </ul>
            <div className="career-scale-banner">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>{activeArtifactTemplate.fatalTrapWarning}</span>
            </div>
          </div>

          <textarea
            className="career-textarea"
            rows={7}
            aria-label={`${activeArtifactTemplate.title} draft`}
            placeholder="Write your scannable executive artifact here — lead with BLUF status or anchor, quantify impact, and avoid person-blaming or apologetic folding..."
            value={writtenDraft}
            onChange={(e) => setWrittenDraft(e.target.value)}
          />

          <div className="career-pills-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isEvaluatingWritten || writtenDraft.trim().length < 15}
              onClick={handleEvaluateWrittenArtifact}
            >
              {isEvaluatingWritten ? (
                <Loader2 size={15} className="career-spin" aria-hidden="true" />
              ) : (
                <Sparkles size={15} aria-hidden="true" />
              )}
              Evaluate Written Artifact (BARS 1.0–5.0)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowWrittenSpecimen((prev) => !prev)}
            >
              {showWrittenSpecimen
                ? 'Hide Executive Model Specimen'
                : 'Compare Executive Model Specimen'}
            </button>
          </div>

          {showWrittenSpecimen && (
            <div className="career-shift-box">
              <span className="career-box-label">
                Strong-Hire Executive Specimen ({activeArtifactTemplate.title})
              </span>
              <pre className="career-specimen-pre">
                {activeArtifactTemplate.modelSpecimen}
              </pre>
            </div>
          )}

          {writtenEval && (
            <div className="career-debrief-stack">
              <div
                className={`career-verdict-banner${writtenEval.passed ? '' : ' is-fail'}`}
              >
                <div className="career-verdict-headline">
                  {writtenEval.passed ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={18} aria-hidden="true" />
                  )}
                  <span>
                    {writtenEval.passed
                      ? 'Executive Writing Bar Cleared'
                      : 'Revision Required'}{' '}
                    · {writtenEval.overallBars.toFixed(2)} / 5.00 BARS (
                    {writtenEval.wordCount} words)
                  </span>
                </div>
              </div>

              <div className="career-pillar-grid">
                {writtenEval.checklistItems.map((item) => (
                  <span
                    key={item.id}
                    className={`career-pillar-chip${item.passed ? ' is-hit' : ''}`}
                  >
                    {item.passed ? '✓ ' : '✗ '}
                    {item.label}
                  </span>
                ))}
              </div>

              {writtenEval.detectedViolations.length > 0 && (
                <div className="career-trap-box">
                  <span className="career-box-label">
                    Detected Cultural / Genre Violations
                  </span>
                  <ul className="career-bullet-list">
                    {writtenEval.detectedViolations.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="career-shift-box">
                <span className="career-box-label">Upgrade Guidance</span>
                <ul className="career-bullet-list">
                  {writtenEval.upgradeTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {studioTab === 'floor_claiming' && (
        <div className="career-depth-lab-card">
          <div className="career-pills-row">
            {CORPORATE_FLOOR_CLAIMING_DRILLS.map((drill) => (
              <button
                key={drill.id}
                type="button"
                className={`career-pill-btn${selectedDrillId === drill.id ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedDrillId(drill.id);
                  setFloorDraft('');
                  setFloorSec(0);
                  setFloorEval(null);
                  setShowFloorModel(false);
                }}
              >
                {drill.title}
              </button>
            ))}
          </div>

          <div className="career-chat-bubble is-interviewer">
            <div className="career-chat-meta">
              <strong>
                {activeFloorDrill.badgeLabel} · Live Meeting Interjection
              </strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakEnglishText(
                    activeFloorDrill.meetingAudioCue,
                    0.98,
                    activeFloorDrill.speakerGender === 'male'
                      ? 'daniel'
                      : 'diana'
                  )
                }
              >
                <Volume2 size={14} aria-hidden="true" />
                Play Meeting Audio
              </button>
            </div>
            <p className="career-quote-text">
              {activeFloorDrill.meetingAudioCue}
            </p>
            <p className="career-card-summary">
              {activeFloorDrill.scenarioBrief}
            </p>
          </div>

          <div className="career-pills-row">
            <button
              type="button"
              className={`btn btn-sm ${isRecording && recordingChannel === 'floor' ? 'btn-secondary' : 'btn-primary'}`}
              disabled={isTranscribing}
              onClick={() => handleToggleRecording('floor')}
            >
              {isRecording && recordingChannel === 'floor' ? (
                <>
                  <Square size={13} aria-hidden="true" />
                  Stop Recording ({floorSec}s)
                </>
              ) : (
                <>
                  <Mic size={13} aria-hidden="true" />
                  Record {activeFloorDrill.targetSeconds}s Meeting Response
                </>
              )}
            </button>
            <span className="career-scope-pill">
              Voice Mic or Quiet-Lab Typed · Target &lt;={' '}
              {activeFloorDrill.targetSeconds}s
            </span>
          </div>

          <textarea
            className="career-textarea"
            rows={4}
            aria-label={`${activeFloorDrill.title} response`}
            placeholder="Deliver a crisp 2-sentence executive response — bridge collaboratively, anchor bottom line, or state an honest non-bluffing boundary with a hard UTC timestamp..."
            value={floorDraft}
            onChange={(e) => setFloorDraft(e.target.value)}
          />

          <div className="career-pills-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isEvaluatingFloor || floorDraft.trim().length < 12}
              onClick={handleEvaluateFloorDrill}
            >
              {isEvaluatingFloor ? (
                <Loader2 size={15} className="career-spin" aria-hidden="true" />
              ) : (
                <Sparkles size={15} aria-hidden="true" />
              )}
              Evaluate Meeting Presence (BARS 1.0–5.0)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowFloorModel((prev) => !prev)}
            >
              {showFloorModel
                ? 'Hide Executive Model'
                : 'Compare Executive Model'}
            </button>
          </div>

          {showFloorModel && (
            <div className="career-shift-box">
              <div className="career-gate-header">
                <span className="career-box-label">
                  Executive Model Response ({activeFloorDrill.title})
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      activeFloorDrill.modelResponse,
                      0.98,
                      modelVoice
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Hear Model
                </button>
              </div>
              <p className="career-rule-text">
                {activeFloorDrill.modelResponse}
              </p>
            </div>
          )}

          {floorEval && (
            <div className="career-debrief-stack">
              <div
                className={`career-verdict-banner${floorEval.passed ? '' : ' is-fail'}`}
              >
                <div className="career-verdict-headline">
                  {floorEval.passed ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={18} aria-hidden="true" />
                  )}
                  <span>
                    {floorEval.passed
                      ? 'Meeting Presence Verified'
                      : 'Refinement Needed'}{' '}
                    · {floorEval.overallBars.toFixed(2)} / 5.00 BARS
                  </span>
                </div>
              </div>

              <div className="career-pillar-grid">
                {floorEval.checklistItems.map((item) => (
                  <span
                    key={item.id}
                    className={`career-pillar-chip${item.passed ? ' is-hit' : ''}`}
                  >
                    {item.passed ? '✓ ' : '✗ '}
                    {item.label}
                  </span>
                ))}
              </div>

              {floorEval.detectedViolations.length > 0 && (
                <div className="career-trap-box">
                  <span className="career-box-label">Meeting Risk Flags</span>
                  <ul className="career-bullet-list">
                    {floorEval.detectedViolations.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="career-shift-box">
                <span className="career-box-label">Upgrade Coaching</span>
                <ul className="career-bullet-list">
                  {floorEval.upgradeTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {studioTab === 'spoken_pushback' && (
        <>

      {/* 5-Track Switcher */}
      <div
        className="career-track-toggle"
        role="tablist"
        aria-label="Career Track Workplace Scenario Selector"
      >
        {ALL_TRACKS.map((tr) => (
          <button
            key={tr}
            type="button"
            role="tab"
            aria-selected={activeTrack === tr}
            className={`career-pill-btn${activeTrack === tr ? ' is-active' : ''}`}
            onClick={() => resetForTrack(tr)}
          >
            {TRACK_LABELS[tr]}
          </button>
        ))}
      </div>

      {/* Mode Switch + Standup Timebox Gauge */}
      <div className="career-timebox-gauge-card">
        <div className="career-gate-header">
          <div>
            <span className="career-box-label" style={{ color: '#065F46' }}>
              {packet.workplaceContextTitle}
            </span>
            <p className="career-card-summary">
              Counterparty: {packet.stakeholderPersonaName} (
              {packet.stakeholderRoleLabel})
            </p>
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

        <div className="career-gauge-track" aria-label="Turn 1 timebox gauge">
          <div
            className={`career-gauge-fill${turn1Sec > packet.targetMaxSeconds ? ' is-over' : ''}`}
            style={{ width: `${standupFillPct}%` }}
          />
        </div>
        <div className="career-pills-row">
          <span className="career-scope-pill">
            Turn 1 Clock: {turn1Sec}s / {packet.targetMaxSeconds}s
          </span>
          {livePreview?.hasFoldOrApology && (
            <span className="career-chip is-alert">
              Apology / Folding Phrase Detected — Replace with Data Anchor
            </span>
          )}
          {livePreview?.overTimebox && (
            <span className="career-chip is-alert">
              Over 75s Standup Timebox — Tighten to BLUF Headline
            </span>
          )}
        </div>
      </div>

      {/* Turn 1: Stakeholder Trigger + Candidate Response */}
      <div className="career-dialogue-stream">
        <div className="career-chat-bubble is-interviewer">
          <div className="career-chat-meta">
            <strong>
              Turn 1 Trigger · {packet.stakeholderPersonaName} (
              {packet.stakeholderRoleLabel})
            </strong>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                speakEnglishText(
                  packet.incomingStakeholderTrigger,
                  0.98,
                  stakeholderVoice
                )
              }
            >
              <Volume2 size={14} aria-hidden="true" />
              Play Audio
            </button>
          </div>
          <p className="career-quote-text">
            {packet.incomingStakeholderTrigger}
          </p>
        </div>

        <div className="career-check-card">
          <div className="career-gate-header">
            <span className="career-box-label" style={{ color: '#065F46' }}>
              Your Turn 1 Response (BLUF Status / Risk / Counter-Anchor)
            </span>
            {inputMode === 'voice' && (
              <button
                type="button"
                className={`btn btn-sm ${isRecording && activeTurn === 1 ? 'btn-secondary' : 'btn-primary'}`}
                disabled={isTranscribing}
                onClick={() => handleToggleRecording('turn1')}
              >
                {isRecording && activeTurn === 1 ? (
                  <>
                    <Square size={13} aria-hidden="true" />
                    Stop ({turn1Sec}s)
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
            aria-label="Turn 1 workplace response"
            placeholder="Lead Sentence 1 with Status Colour (Green/Amber/Red), Risk, or your Market/Priority Anchor — zero yesterday-diary bloat or pre-apologies..."
            value={turn1Text}
            onChange={(e) => setTurn1Text(e.target.value)}
          />

          {!turn2Unlocked && (
            <div className="career-pills-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isLoadingPushback || turn1Text.trim().length < 18}
                onClick={handleUnlockPushbackTurn}
              >
                {isLoadingPushback ? (
                  <Loader2 size={14} className="career-spin" aria-hidden="true" />
                ) : (
                  <MessageSquare size={14} aria-hidden="true" />
                )}
                Submit Turn 1 &amp; Face Live Adaptive Pushback
              </button>
            </div>
          )}
        </div>

        {/* Turn 2: Adaptive Counterparty Pushback + Anchor Hold */}
        {turn2Unlocked && (
          <>
            <div className="career-chat-bubble is-interviewer">
              <div className="career-chat-meta">
                <strong>
                  Turn 2 Adaptive Pushback · {packet.stakeholderPersonaName}
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      adaptivePushback?.stakeholderLine ??
                        packet.stakeholderPushbackFollowUp,
                      0.98,
                      stakeholderVoice
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Replay Pushback
                </button>
              </div>
              <p className="career-quote-text">
                {adaptivePushback?.stakeholderLine ??
                  packet.stakeholderPushbackFollowUp}
              </p>
              {adaptivePushback?.coachingCue && (
                <p className="career-card-summary">
                  <strong>Adaptive Coaching Cue:</strong>{' '}
                  {adaptivePushback.coachingCue}
                </p>
              )}
            </div>

            <div className="career-check-card">
              <div className="career-gate-header">
                <span className="career-box-label" style={{ color: '#92400E' }}>
                  Your Turn 2 Response (Hold Boundary / Offer Creative Lever)
                </span>
                {inputMode === 'voice' && (
                  <button
                    type="button"
                    className={`btn btn-sm ${isRecording && activeTurn === 2 ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={isTranscribing}
                    onClick={() => handleToggleRecording('turn2')}
                  >
                    {isRecording && activeTurn === 2 ? (
                      <>
                        <Square size={13} aria-hidden="true" />
                        Stop ({turn2Sec}s)
                      </>
                    ) : (
                      <>
                        <Mic size={13} aria-hidden="true" />
                        Record Turn 2
                      </>
                    )}
                  </button>
                )}
              </div>

              <textarea
                className="career-textarea"
                rows={4}
                aria-label="Turn 2 boundary hold response"
                placeholder="Hold your value or safety boundary calmly without apologizing or folding — propose Option A/B or creative non-base levers (sign-on, equity, staged pilot, 6-month review)..."
                value={turn2Text}
                onChange={(e) => setTurn2Text(e.target.value)}
              />
            </div>
          </>
        )}
      </div>

      {isRecording && (
        <div className="career-pills-row">
          <span className="career-scope-pill">
            Live Mic Activity: {Math.round(micLevel * 100)}%
          </span>
        </div>
      )}

      {audioError && (
        <div className="career-review-note is-miss">
          {audioError}{' '}
          {lastFailedBlob && !isTranscribing && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                uploadRecordingBlob(lastFailedBlob, recordingChannel)
              }
            >
              Retry Upload
            </button>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="career-pills-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isGrading || turn1Text.trim().length < 18}
          onClick={handleGradeWorkplaceExchange}
        >
          {isGrading ? (
            <Loader2 size={15} className="career-spin" aria-hidden="true" />
          ) : (
            <Sparkles size={15} aria-hidden="true" />
          )}
          Grade Workplace Authority &amp; Boundary Hold
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowModels((prev) => !prev)}
        >
          {showModels
            ? 'Hide Executive Audio Models'
            : 'Compare Executive Audio Models'}
        </button>
      </div>

      {showModels && (
        <div className="career-contrast-grid">
          <div className="career-shift-box">
            <div className="career-gate-header">
              <span className="career-box-label">
                Executive Turn 1 Model ({TRACK_LABELS[activeTrack]})
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakEnglishText(
                    packet.modelExecutiveResponseTurn1,
                    0.98,
                    modelVoice
                  )
                }
              >
                <Volume2 size={14} aria-hidden="true" />
                Hear Turn 1
              </button>
            </div>
            <p className="career-rule-text">
              {packet.modelExecutiveResponseTurn1}
            </p>
          </div>
          <div className="career-shift-box">
            <div className="career-gate-header">
              <span className="career-box-label">
                Executive Turn 2 Boundary-Hold Model
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakEnglishText(
                    packet.modelExecutiveResponseTurn2,
                    0.98,
                    modelVoice
                  )
                }
              >
                <Volume2 size={14} aria-hidden="true" />
                Hear Turn 2
              </button>
            </div>
            <p className="career-rule-text">
              {packet.modelExecutiveResponseTurn2}
            </p>
          </div>
        </div>
      )}

      {/* BARS Evaluation Debrief */}
      {evaluation && (
        <div className="career-debrief-stack">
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
                {evaluation.passed
                  ? 'Executive Authority Bar Cleared'
                  : 'Refinement Needed'}{' '}
                · {evaluation.overallBars.toFixed(2)} / 5.00 BARS
                {evaluation.nhsEquivalentOutOf3 !== null
                  ? ` (NHS ${evaluation.nhsEquivalentOutOf3.toFixed(2)} / 3.00)`
                  : ''}
              </span>
            </div>
            <div className="career-pills-row">
              <span className="career-chip">
                BLUF / Anchor Opening:{' '}
                {evaluation.landedBlufOrAnchorOpening ? 'Landed' : 'Buried'}
              </span>
              <span className="career-chip">
                Options / Counter-Lever:{' '}
                {evaluation.statedOptionsOrCounterProposal ? 'Verified' : 'Missing'}
              </span>
              <span className="career-chip">
                Anti-Folding Hold:{' '}
                {evaluation.heldBoundaryUnderPushback ? 'Held Firm' : 'Folded'}
              </span>
            </div>
          </div>

          {evaluation.ceilingAlerts.length > 0 && (
            <div className="career-trap-box">
              <span className="career-box-label">Workplace Coaching Alerts</span>
              <ul className="career-bullet-list">
                {evaluation.ceilingAlerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="career-bars-grid">
            {CAREER_BARS_DIMENSION_KEYS.map((dim) => (
              <div key={dim} className="career-bars-cell">
                <div className="career-bars-cell-head">
                  <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                  <strong>{evaluation.dimensionScores[dim].toFixed(2)}</strong>
                </div>
                <p className="career-card-summary">
                  {evaluation.dimensionNotes[dim]}
                </p>
              </div>
            ))}
          </div>

          <div className="career-contrast-grid">
            <div className="career-shift-box">
              <span className="career-box-label">Executive Strengths</span>
              <ul className="career-bullet-list">
                {evaluation.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="career-check-card">
              <span className="career-box-label" style={{ color: '#92400E' }}>
                Next Upgrade Actions
              </span>
              <ul className="career-bullet-list">
                {evaluation.upgradeActions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      </>
      )}

      <div className="career-footer-nav">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBackToTriage}
        >
          Back to Stage 3
        </button>
        {evaluation?.passed && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onProceedToRecall}
          >
            Proceed to Stage 5 Recall (+45 XP)
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
