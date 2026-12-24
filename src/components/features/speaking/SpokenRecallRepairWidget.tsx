'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Keyboard,
  Loader2,
  Mic,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  evaluateSpokenRecallRepair,
  type SpokenRecallRepairResult,
  type SpokenRecallRepairVertical,
} from '@/lib/speaking/spoken-recall-repair';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';

export interface SpokenRecallRepairWidgetProps {
  vertical: SpokenRecallRepairVertical;
  targetModelAnswer: string;
  isFinal14dGate?: boolean;
  verifiedTranscript?: string;
  onRepairVerified: (
    transcript: string,
    result: SpokenRecallRepairResult
  ) => void;
}

const MAX_REPAIR_SECONDS = 15;

export function SpokenRecallRepairWidget({
  vertical,
  targetModelAnswer,
  isFinal14dGate = false,
  verifiedTranscript,
  onRepairVerified,
}: SpokenRecallRepairWidgetProps) {
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [transcript, setTranscript] = useState(verifiedTranscript ?? '');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_REPAIR_SECONDS);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [result, setResult] = useState<SpokenRecallRepairResult | null>(() =>
    verifiedTranscript
      ? evaluateSpokenRecallRepair({
          spokenTranscript: verifiedTranscript,
          targetModelAnswer,
          vertical,
        })
      : null
  );

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
      setTranscript('');
      setResult(null);
      setAudioError(null);
      setLastFailedBlob(null);
    });
    return () => {
      unsub();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const runVerification = (text: string, durationSec?: number) => {
    const clean = text.trim();
    if (!clean) return;
    const evalRes = evaluateSpokenRecallRepair({
      spokenTranscript: clean,
      targetModelAnswer,
      durationSec,
      vertical,
    });
    setResult(evalRes);
    if (evalRes.passed) {
      onRepairVerified(clean, evalRes);
    }
  };

  const uploadAudio = async (recorded: RecordedAudioResult) => {
    setIsTranscribing(true);
    setAudioError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([recorded.blob], `spoken-repair-${vertical}.${ext}`, {
        type: recorded.mimeType || 'audio/webm',
      });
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
        verifiedDurationSec?: number;
        error?: string;
      };
      if (!res.ok || !payload.transcript) {
        const mapped = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage:
            'Could not transcribe audio. Retry or switch to Quiet-Lab typed mode.',
        });
        setAudioError(mapped.message);
        setLastFailedBlob(recorded);
        return;
      }

      const spokenText = payload.transcript.trim();
      setTranscript(spokenText);
      setLastFailedBlob(null);
      runVerification(
        spokenText,
        payload.verifiedDurationSec ?? recorded.durationSec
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

  const stopRecordingNow = async () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    try {
      const recorded = await recorderRef.current?.stop();
      if (recorded && recorded.blob.size > 0) {
        await uploadAudio(recorded);
      }
    } catch (err) {
      setAudioError(mapAudioError(err));
    }
  };

  const handleToggleMic = async () => {
    stopSpeechPlayback();
    setAudioError(null);
    if (isRecording) {
      await stopRecordingNow();
      return;
    }
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    try {
      setSecondsLeft(MAX_REPAIR_SECONDS);
      await recorderRef.current.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            void stopRecordingNow();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  return (
    <div
      className={`spoken-repair-box${result?.passed ? ' is-verified' : isFinal14dGate ? ' is-gate-required' : ''}`}
      aria-label="15-Second Retrieval-Induced Spoken Repair"
    >
      <div className="spoken-repair-head">
        <div className="spoken-repair-title-group">
          <span className="spoken-repair-badge">
            {isFinal14dGate
              ? 'Final 14d Mastery Gate · 15s Spoken Repair Required'
              : '15s Retrieval-Induced Spoken Repair'}
          </span>
          {result?.passed && (
            <span className="spoken-repair-verified-pill">
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>Verified ({result.coveragePct}% coverage)</span>
            </span>
          )}
        </div>

        <div className="spoken-repair-controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => speakEnglishText(targetModelAnswer, 0.96)}
          >
            <Volume2 size={13} aria-hidden="true" />
            <span>Hear Target Model</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${inputMode === 'voice' ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setInputMode('voice')}
          >
            <Mic size={13} aria-hidden="true" />
            <span>Mic</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${inputMode === 'typed' ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setInputMode('typed')}
          >
            <Keyboard size={13} aria-hidden="true" />
            <span>Quiet-Lab</span>
          </button>
        </div>
      </div>

      <p className="spoken-repair-hint">
        {isFinal14dGate
          ? 'Final 14d Mastery Gate: Speak the 15s repaired line aloud to lock in permanent mastery.'
          : 'Say the repaired English line aloud within 15 seconds so active speaking replaces the recurring slip.'}
      </p>

      {inputMode === 'voice' && (
        <div className="spoken-repair-mic-row">
          <button
            type="button"
            className={`btn btn-sm ${isRecording ? 'btn-secondary' : 'btn-primary'}`}
            disabled={isTranscribing}
            onClick={handleToggleMic}
          >
            {isRecording ? (
              <>
                <Square size={13} aria-hidden="true" />
                <span>Stop &amp; Verify ({secondsLeft}s left)</span>
              </>
            ) : isTranscribing ? (
              <>
                <Loader2 size={13} aria-hidden="true" />
                <span>Transcribing...</span>
              </>
            ) : (
              <>
                <Mic size={13} aria-hidden="true" />
                <span>Record 15s Spoken Repair</span>
              </>
            )}
          </button>

          {lastFailedBlob && !isTranscribing && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => uploadAudio(lastFailedBlob)}
            >
              Retry Upload
            </button>
          )}
        </div>
      )}

      <div className="spoken-repair-input-row">
        <input
          type="text"
          className="spoken-repair-input"
          autoComplete="off"
          aria-label="Spoken repair transcript"
          placeholder={
            inputMode === 'voice'
              ? 'Your transcribed 15s spoken repair appears here (or edit to verify)...'
              : 'Quiet-Lab fallback: type the repaired line cleanly from memory...'
          }
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={transcript.trim().length < 5}
          onClick={() => runVerification(transcript)}
        >
          Verify Spoken Repair
        </button>
      </div>

      {audioError && (
        <div className="spoken-repair-alert" role="alert">
          {audioError}
        </div>
      )}

      {result && (
        <div
          className={`spoken-repair-feedback${result.passed ? ' is-pass' : ' is-retry'}`}
          role="status"
        >
          <div className="spoken-repair-feedback-head">
            {result.passed ? (
              <CheckCircle2 size={14} aria-hidden="true" />
            ) : (
              <ShieldAlert size={14} aria-hidden="true" />
            )}
            <span>{result.coachingNote}</span>
          </div>
          {result.relapseAlerts.length > 0 && (
            <ul className="spoken-repair-alerts-list">
              {result.relapseAlerts.map((alert) => (
                <li key={alert}>{alert}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
