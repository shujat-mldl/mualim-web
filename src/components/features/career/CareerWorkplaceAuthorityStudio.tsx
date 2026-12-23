'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Keyboard,
  Loader2,
  MessageSquare,
  Mic,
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
import { submitCareerWorkplaceAuthorityMasteryAction } from '@/lib/career/actions';
import {
  analyzeCareerTranscriptSignals,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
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
  CareerTrackId,
  CareerWorkplaceAuthorityEvaluationResult,
  CareerWorkplaceAuthorityStudioStage,
  CareerWorkplaceGenre,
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

  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [activeTurn, setActiveTurn] = useState<1 | 2>(1);
  const [turn1Text, setTurn1Text] = useState('');
  const [turn2Text, setTurn2Text] = useState('');
  const [turn1Sec, setTurn1Sec] = useState(0);
  const [turn2Sec, setTurn2Sec] = useState(0);
  const [turn2Unlocked, setTurn2Unlocked] = useState(false);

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
    targetTurn: 1 | 2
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
        `career-workplace-t${targetTurn}.${ext}`,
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

      const dur = Math.round(payload.durationSec ?? recorded.durationSec);
      if (targetTurn === 1) {
        setTurn1Text((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setTurn1Sec((prev) => Math.max(prev, dur));
      } else {
        setTurn2Text((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setTurn2Sec((prev) => Math.max(prev, dur));
      }

      setLastFailedBlob(null);
      showToast(`Turn ${targetTurn} transcribed cleanly.`, 'success');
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

  const handleToggleRecording = async (targetTurn: 1 | 2) => {
    stopSpeechPlayback();
    setAudioError(null);
    setActiveTurn(targetTurn);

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
          await uploadRecordingBlob(recorded, targetTurn);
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
      if (targetTurn === 1) setTurn1Sec(0);
      else setTurn2Sec(0);
      await recorderRef.current.start({
        onLevels: (frame) => setMicLevel(frame.volume),
      });
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        if (targetTurn === 1) {
          setTurn1Sec((prev) => prev + 1);
        } else {
          setTurn2Sec((prev) => prev + 1);
        }
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  const handleUnlockPushbackTurn = () => {
    if (turn1Text.trim().length < 18) {
      showToast(
        'Deliver your Turn 1 opening first before facing the stakeholder pushback.',
        'warn'
      );
      return;
    }
    setTurn2Unlocked(true);
    setActiveTurn(2);
    speakEnglishText(
      packet.stakeholderPushbackFollowUp,
      0.98,
      stakeholderVoice
    );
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
                onClick={() => handleToggleRecording(1)}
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
                disabled={turn1Text.trim().length < 18}
                onClick={handleUnlockPushbackTurn}
              >
                <MessageSquare size={14} aria-hidden="true" />
                Submit Turn 1 &amp; Face Stakeholder Pushback
              </button>
            </div>
          )}
        </div>

        {/* Turn 2: Counterparty Pushback + Anchor Hold */}
        {turn2Unlocked && (
          <>
            <div className="career-chat-bubble is-interviewer">
              <div className="career-chat-meta">
                <strong>
                  Turn 2 Pushback · {packet.stakeholderPersonaName}
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(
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
                {packet.stakeholderPushbackFollowUp}
              </p>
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
                    onClick={() => handleToggleRecording(2)}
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
              onClick={() => uploadRecordingBlob(lastFailedBlob, activeTurn)}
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
