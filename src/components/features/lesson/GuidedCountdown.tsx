'use client';

import { useEffect, useState } from 'react';
import { Check, Mic } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import type { LessonContent } from '@/types/domain';

interface GuidedCountdownProps {
  content: LessonContent;
  guidedSpeakingDone: boolean;
  onCompleteRehearsal: () => Promise<void>;
}

const REHEARSAL_SECONDS = 30;

export function GuidedCountdown({
  content,
  guidedSpeakingDone,
  onCompleteRehearsal,
}: GuidedCountdownProps) {
  const { showToast } = useToast();
  const [showStarter, setShowStarter] = useState(false);
  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(REHEARSAL_SECONDS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!recording) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRecording(false);
          setSaving(true);
          void onCompleteRehearsal().finally(() => setSaving(false));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [recording, onCompleteRehearsal]);

  function handleStartRecording() {
    setSecondsLeft(REHEARSAL_SECONDS);
    setRecording(true);
  }

  async function handleFinishRehearsal() {
    setRecording(false);
    setSaving(true);
    try {
      await onCompleteRehearsal();
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setRecording(false);
    setSecondsLeft(REHEARSAL_SECONDS);
    showToast('Rehearsal cancelled', 'warn');
  }

  return (
    <>
      <div className="instruction-strip">
        <div className="instruction-strip-title">
          Step 3 · Guided Speaking (30-Second Rehearsal)
        </div>
        <div className="instruction-strip-text">{content.speakPrompt}</div>
      </div>

      <h2
        style={{
          fontSize: '20px',
          fontWeight: 800,
          marginBottom: '10px',
        }}
      >
        Practice Saying It Aloud
      </h2>

      <div style={{ marginBottom: '16px' }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--teal-700)', paddingLeft: 0 }}
          aria-expanded={showStarter}
          onClick={() => setShowStarter((prev) => !prev)}
        >
          {showStarter
            ? '▾ Hide Sentence Starters'
            : '▸ Need help starting? Show Sentence Starters'}
        </button>

        {showStarter ? (
          <div
            className="mualim-card"
            style={{
              background: 'var(--surface-muted)',
              marginTop: '8px',
              padding: '14px',
            }}
          >
            <div style={{ fontSize: '14px', color: 'var(--ink-900)' }}>
              {content.speakStarter}
            </div>
          </div>
        ) : null}
      </div>

      {recording ? (
        <div
          className="live-stt-bubble"
          role="status"
          aria-live="polite"
          style={{ marginBottom: '16px' }}
        >
          <span className="live-dot" aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <strong style={{ fontSize: '12.5px', color: 'var(--cobalt-700)' }}>
                Recording Guided Rehearsal
              </strong>
              <span
                className="mono"
                style={{ fontWeight: 700, color: 'var(--cobalt-700)' }}
              >
                00:{String(secondsLeft).padStart(2, '0')} remaining
              </span>
            </div>
            <div
              style={{
                fontSize: '13px',
                color: 'var(--ink-700)',
                marginTop: '3px',
              }}
            >
              Speak clearly at a steady pace. Click &ldquo;Finish Rehearsal&rdquo;
              whenever you complete your sentences.
            </div>
          </div>
        </div>
      ) : null}

      {/* Strict linear flow: no premature Speaking Studio detour button here */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        {recording ? (
          <>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={saving}
              onClick={() => void handleFinishRehearsal()}
            >
              <Check size={16} aria-hidden="true" />
              <span>Finish Rehearsal</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={saving}
            onClick={handleStartRecording}
          >
            <Mic size={16} aria-hidden="true" />
            <span>
              {saving
                ? 'Saving Rehearsal…'
                : guidedSpeakingDone
                  ? 'Record Again (Completed ✓)'
                  : 'Start 30-Sec Guided Recording'}
            </span>
          </button>
        )}
      </div>

      {guidedSpeakingDone && !recording ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '16px',
            background: 'var(--emerald-50)',
            borderColor: 'var(--emerald-100)',
          }}
        >
          <strong style={{ color: 'var(--emerald-700)' }}>
            ✓ Guided Rehearsal Saved (+20 Fluency XP)
          </strong>
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-700)',
              marginTop: '4px',
            }}
          >
            Great pacing and clarity! Click Continue for your quick Grammar
            &amp; Writing practice.
          </p>
        </div>
      ) : null}
    </>
  );
}
