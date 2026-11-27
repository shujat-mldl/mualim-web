'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import {
  createMicLevelMonitor,
  mapAudioError,
  type MicLevelMonitor,
} from '@/lib/audio/recorder';
import { playHeadsetTestChime } from '@/lib/audio/speaker-test';

interface MicCheckModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const TOTAL_SEGMENTS = 16;

export function MicCheckModal({
  open,
  onClose,
  onComplete,
}: MicCheckModalProps) {
  const [speakerStatus, setSpeakerStatus] = useState<string>('');
  const [playingChime, setPlayingChime] = useState(false);

  const [testingMic, setTestingMic] = useState(false);
  const [litSegments, setLitSegments] = useState(0);
  const [micDetectedVoice, setMicDetectedVoice] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const monitorRef = useRef<MicLevelMonitor | null>(null);

  const stopMicResources = useCallback(() => {
    if (monitorRef.current) {
      monitorRef.current.stop();
      monitorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Track may already be ended.
        }
      }
      streamRef.current = null;
    }

    setTestingMic(false);
    setLitSegments(0);
  }, []);

  // Deterministically release microphone stream whenever modal closes or unmounts
  useEffect(() => {
    if (!open) {
      const handle = window.setTimeout(() => {
        stopMicResources();
      }, 0);
      return () => window.clearTimeout(handle);
    }
    return () => {
      stopMicResources();
    };
  }, [open, stopMicResources]);

  async function handlePlaySpeakerTest() {
    setPlayingChime(true);
    setSpeakerStatus('');
    try {
      await playHeadsetTestChime();
      setSpeakerStatus('✓ Test chime played — speakers ready');
    } catch {
      setSpeakerStatus(
        'Could not play chime — check your headset volume wheel and PC audio.'
      );
    } finally {
      setPlayingChime(false);
    }
  }

  async function handleToggleMicTest() {
    if (testingMic) {
      stopMicResources();
      return;
    }

    setMicError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMicError(mapAudioError(new Error('getUserMedia unavailable')));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      setTestingMic(true);

      monitorRef.current = createMicLevelMonitor(stream, (frame) => {
        const count = Math.min(
          TOTAL_SEGMENTS,
          Math.max(0, Math.round(frame.volume * TOTAL_SEGMENTS * 1.25))
        );
        setLitSegments(count);
        if (count >= 3) {
          setMicDetectedVoice(true);
        }
      });
    } catch (error) {
      stopMicResources();
      setMicError(mapAudioError(error));
    }
  }

  function handleClose() {
    stopMicResources();
    onClose();
  }

  function handleComplete() {
    stopMicResources();
    onComplete();
  }

  return (
    <Modal
      open={open}
      title="School Lab Mic & Headset Check"
      onClose={handleClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleClose}
          >
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleComplete}
          >
            All Set — Ready to Speak
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Step 1: Headset Speakers */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              fontWeight: 700,
              fontSize: '13.5px',
              color: 'var(--ink-900)',
              marginBottom: '4px',
            }}
          >
            1. Check Your Headset Speakers
          </div>
          <p
            style={{
              fontSize: '12.5px',
              color: 'var(--ink-500)',
              marginBottom: '8px',
            }}
          >
            Click below to test audio output before speaking with your AI coach.
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={playingChime}
              onClick={() => void handlePlaySpeakerTest()}
            >
              <Volume2 size={15} aria-hidden="true" />
              <span>{playingChime ? 'Playing…' : 'Play Test Sound'}</span>
            </button>
            {speakerStatus ? (
              <span
                role="status"
                aria-live="polite"
                style={{
                  fontSize: '12.5px',
                  color: speakerStatus.startsWith('✓')
                    ? 'var(--teal-700)'
                    : 'var(--amber-700)',
                  fontWeight: 600,
                }}
              >
                {speakerStatus}
              </span>
            ) : null}
          </div>
        </div>

        {/* Step 2: Live Microphone Input Meter */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '4px',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                fontSize: '13.5px',
                color: 'var(--ink-900)',
              }}
            >
              2. Check Your Microphone Input Level
            </div>
            {micDetectedVoice ? (
              <span className="badge badge-emerald">✓ Voice detected</span>
            ) : null}
          </div>

          <p style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}>
            Say &ldquo;Hello, testing one two three&rdquo; and watch the level
            bar move:
          </p>

          <div
            className="mic-meter-track"
            role="meter"
            aria-label="Live microphone input level"
            aria-valuemin={0}
            aria-valuemax={TOTAL_SEGMENTS}
            aria-valuenow={litSegments}
          >
            {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => {
              const isLit = index < litSegments;
              const isHigh = isLit && index >= 12;
              return (
                <div
                  key={index}
                  className={`mic-meter-seg ${isLit ? 'lit' : ''} ${isHigh ? 'high' : ''}`}
                />
              );
            })}
          </div>

          {micError ? (
            <div
              role="alert"
              style={{
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                borderRadius: '8px',
                padding: '8px 10px',
                fontSize: '12.5px',
                marginBottom: '10px',
              }}
            >
              {micError}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleToggleMicTest()}
            >
              {testingMic ? (
                <>
                  <MicOff size={15} aria-hidden="true" />
                  <span>Stop Mic Test</span>
                </>
              ) : (
                <>
                  <Mic size={15} aria-hidden="true" />
                  <span>Test Microphone</span>
                </>
              )}
            </button>

            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--amber-700)',
                fontWeight: 600,
              }}
            >
              Tip: Check your headset cable’s inline mute switch if the bar
              stays flat.
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
