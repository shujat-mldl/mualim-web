'use client';

import { useRef } from 'react';
import {
  ArrowRight,
  Loader2,
  Mic,
  RefreshCw,
  Square,
  X,
} from 'lucide-react';
import {
  formatDurationMMSS,
  type RetryRecoveryStrategy,
  type StudioMachineState,
} from '@/lib/speaking/helpers';
import type { MicModeDb } from '@/types/database';

interface RecordingDockProps {
  studioState: StudioMachineState;
  sessionReady: boolean;
  micMode: MicModeDb;
  spaceShortcut: boolean;
  recordingElapsedSec: number;
  meterBars: number[];
  studentTurnCount: number;
  shouldWrapUp: boolean;
  errorMessage: string | null;
  recoveryStrategy: RetryRecoveryStrategy;
  fastHoldTapHint?: boolean;
  onSwitchToClickMode?: () => void;
  onDismissFastHoldTapHint?: () => void;
  onClickMic: () => void;
  onHoldPointerDown: () => void;
  onHoldPointerUp: () => void;
  onCancelRecording: () => void;
  onRetryUploadOrTurn: () => void;
  onDismissErrorAndRecordAgain: () => void;
  onViewFeedback: () => void;
}

const TOTAL_SEGMENTS = 16;

export function RecordingDock({
  studioState,
  sessionReady,
  micMode,
  spaceShortcut,
  recordingElapsedSec,
  meterBars,
  studentTurnCount,
  shouldWrapUp,
  errorMessage,
  recoveryStrategy,
  fastHoldTapHint = false,
  onSwitchToClickMode,
  onDismissFastHoldTapHint,
  onClickMic,
  onHoldPointerDown,
  onHoldPointerUp,
  onCancelRecording,
  onRetryUploadOrTurn,
  onDismissErrorAndRecordAgain,
  onViewFeedback,
}: RecordingDockProps) {
  const keyboardHoldActiveRef = useRef(false);
  const isRecording = studioState === 'recording';
  const isBusy =
    studioState === 'initializing' ||
    studioState === 'transcribing' ||
    studioState === 'thinking' ||
    studioState === 'generating_feedback';
  const isMicDisabled = isBusy || !sessionReady;

  const canViewFeedback =
    sessionReady && studentTurnCount >= 1 && !isBusy && !isRecording;

  const micLabel = isRecording
    ? micMode === 'hold'
      ? 'Release to Finish'
      : 'Stop & Send Turn'
    : studioState === 'initializing'
      ? 'Starting…'
      : studioState === 'transcribing'
        ? 'Transcribing…'
        : studioState === 'thinking'
          ? 'Coach Thinking…'
          : studioState === 'generating_feedback'
            ? 'Building Feedback…'
            : micMode === 'hold'
              ? 'Hold to Speak'
              : 'Click to Speak';

  const statusText = isRecording
    ? micMode === 'hold'
      ? 'Listening — release when you finish speaking'
      : 'Listening — speak clearly, then click Stop'
    : studioState === 'initializing'
      ? 'Connecting to SpeakUp Coach…'
      : studioState === 'transcribing'
        ? 'Checking your audio with Groq Whisper…'
        : studioState === 'thinking'
          ? 'SpeakUp Coach is preparing your follow-up…'
          : studioState === 'generating_feedback'
            ? 'Evaluating your speaking session…'
            : studioState === 'upload_error'
              ? sessionReady
                ? 'Connection paused — your turn is preserved below'
                : 'Connection paused — retry starting your speaking session below'
              : spaceShortcut
                ? `Ready — ${micMode === 'hold' ? 'hold the mic' : 'click the mic'} or press Space`
                : `Ready — ${micMode === 'hold' ? 'press and hold the mic while speaking' : 'click the mic to begin speaking'}`;

  return (
    <div
      className={`recording-dock studio-tactile-dock ${isRecording ? 'is-recording' : ''}`}
    >
      {/* Wi-Fi drop / API recovery banner */}
      {studioState === 'upload_error' && errorMessage ? (
        <div
          role="alert"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'var(--crimson-50)',
            border: '1px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span>{errorMessage}</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!sessionReady ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onRetryUploadOrTurn}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Retry</span>
              </button>
            ) : (
              <>
                {recoveryStrategy !== 'none' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onRetryUploadOrTurn}
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>
                      {recoveryStrategy === 'retry_turn'
                        ? 'Retry Coach Reply'
                        : 'Resend Saved Audio'}
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onDismissErrorAndRecordAgain}
                >
                  Record Again
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Fast-tap Hold-Mode recovery banner */}
      {fastHoldTapHint && micMode === 'hold' && !isRecording ? (
        <div className="recording-fast-tap-banner" role="status">
          <span className="recording-fast-tap-copy">
            Tapped too fast! In Hold mode, keep pressing while you speak — or
            switch to 1-tap Click mode.
          </span>
          <div className="recording-fast-tap-actions">
            {onSwitchToClickMode ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onSwitchToClickMode}
              >
                Switch to Click Mode
              </button>
            ) : null}
            {onDismissFastHoldTapHint ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Dismiss hold tip"
                onClick={onDismissFastHoldTapHint}
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Status + Live 16-Segment Spectrum */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minWidth: 0,
          }}
        >
          {isRecording ? (
            <span
              className="recording-status-pill mono"
              role="status"
              aria-live="polite"
            >
              <span
                className="live-dot"
                style={{ marginTop: 0 }}
                aria-hidden="true"
              />
              <span>REC {formatDurationMMSS(recordingElapsedSec)}</span>
            </span>
          ) : null}
          <span
            aria-live="polite"
            style={{
              fontSize: '12.5px',
              fontWeight: 600,
              color: isRecording ? 'var(--cobalt-700)' : 'var(--ink-700)',
            }}
          >
            {statusText}
          </span>
        </div>

        {shouldWrapUp && studentTurnCount >= 1 ? (
          <span className="badge badge-emerald">
            ✓ Session ready for feedback
          </span>
        ) : null}
      </div>

      {/* Live 16-Segment Meter (Cobalt strictly during active recording) */}
      <div
        className="studio-meter-track"
        role="meter"
        aria-label="Live microphone input level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          isRecording
            ? Math.round(
                (meterBars.reduce((s, v) => s + v, 0) /
                  Math.max(1, meterBars.length)) *
                  100
              )
            : 0
        }
      >
        {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => {
          const level = isRecording ? (meterBars[index] ?? 0) : 0;
          const isLit = isRecording && level > 0.08;
          const scaleY = isLit ? Math.max(0.25, Math.min(1, level)) : 0.22;
          return (
            <div
              key={index}
              className={`studio-meter-seg ${isLit ? 'recording-lit' : ''}`}
              style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
            />
          );
        })}
      </div>

      {/* Controls Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        {/* Left slot: Cancel button while recording */}
        <div style={{ minWidth: '120px' }}>
          {isRecording ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onCancelRecording}
            >
              <X size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                {micMode === 'hold'
                  ? 'Hold ≥2s in noisy labs'
                  : 'Speak 2–3 clear sentences'}
              </span>
              {spaceShortcut && !isBusy ? (
                <span
                  className="badge badge-neutral mono"
                  style={{ fontSize: '12px', alignSelf: 'flex-start' }}
                >
                  [Space] shortcut active
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Center slot: Primary Mic Button (Brand Green idle, Cobalt strictly recording) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {micMode === 'hold' ? (
            <button
              type="button"
              className={`studio-mic-btn ${isRecording ? 'recording' : ''}`}
              disabled={isMicDisabled}
              aria-label={micLabel}
              onPointerDown={(event) => {
                if (isMicDisabled) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                onHoldPointerDown();
              }}
              onPointerUp={onHoldPointerUp}
              onPointerCancel={onHoldPointerUp}
              onKeyDown={(event) => {
                if (
                  !isMicDisabled &&
                  !event.repeat &&
                  (event.key === ' ' || event.key === 'Enter')
                ) {
                  event.preventDefault();
                  keyboardHoldActiveRef.current = true;
                  onHoldPointerDown();
                }
              }}
              onKeyUp={(event) => {
                if (
                  keyboardHoldActiveRef.current &&
                  (event.key === ' ' || event.key === 'Enter')
                ) {
                  event.preventDefault();
                  keyboardHoldActiveRef.current = false;
                  onHoldPointerUp();
                }
              }}
              onBlur={() => {
                if (keyboardHoldActiveRef.current && isRecording) {
                  keyboardHoldActiveRef.current = false;
                  onHoldPointerUp();
                }
              }}
            >
              {isBusy ? (
                <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              ) : (
                <Mic size={24} aria-hidden="true" />
              )}
            </button>
          ) : (
            <button
              type="button"
              className={`studio-mic-btn ${isRecording ? 'recording' : ''}`}
              disabled={isMicDisabled}
              aria-label={micLabel}
              onClick={onClickMic}
            >
              {isBusy ? (
                <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <Square size={20} aria-hidden="true" />
              ) : (
                <Mic size={24} aria-hidden="true" />
              )}
            </button>
          )}
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: isRecording ? 'var(--cobalt-700)' : 'var(--ink-700)',
            }}
          >
            {micLabel}
          </span>
        </div>

        {/* Right slot: View Feedback CTA */}
        <div
          style={{
            minWidth: '140px',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            className={`btn ${
              shouldWrapUp || studentTurnCount >= 1
                ? 'btn-primary'
                : 'btn-secondary'
            } btn-sm`}
            disabled={!canViewFeedback}
            onClick={onViewFeedback}
            title={
              studentTurnCount < 1
                ? 'Complete at least 1 spoken turn to unlock feedback'
                : 'Finish session and view detailed speaking feedback'
            }
          >
            {studioState === 'generating_feedback' ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                <span>Generating…</span>
              </>
            ) : (
              <>
                <span>View Feedback</span>
                <ArrowRight size={14} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
