'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  MapPin,
  Mic,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { UrduGloss } from '@/components/ui/UrduGloss';
import type { CurriculumLesson, CurriculumUnit } from '@/types/domain';

interface QuickWarmUpProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  urduSupport: boolean;
  warmupDone: boolean;
  onCompleteWarmUp: () => Promise<void>;
}

const WARMUP_SECONDS = 15;

export function QuickWarmUp({
  unit,
  lesson,
  urduSupport,
  warmupDone,
  onCompleteWarmUp,
}: QuickWarmUpProps) {
  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(WARMUP_SECONDS);
  const [saving, setSaving] = useState(false);
  const [slipRevealed, setSlipRevealed] = useState(false);

  useEffect(() => {
    if (!recording) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRecording(false);
          setSaving(true);
          void onCompleteWarmUp().finally(() => setSaving(false));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [recording, onCompleteWarmUp]);

  function handleStartWarmUp() {
    setSecondsLeft(WARMUP_SECONDS);
    setRecording(true);
  }

  async function handleFinishEarly() {
    setRecording(false);
    setSaving(true);
    try {
      await onCompleteWarmUp();
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setRecording(false);
    setSecondsLeft(WARMUP_SECONDS);
  }

  const lc = lesson.content;

  return (
    <>
      <div className="instruction-strip">
        <div className="instruction-strip-title">
          Step 1 · Goal &amp; 15-Second Spoken Warm-Up
        </div>
        <div className="instruction-strip-text">{lc.whatToDo}</div>
      </div>

      <h2
        style={{
          fontSize: '21px',
          fontWeight: 800,
          marginBottom: '8px',
        }}
      >
        {lesson.title}
      </h2>
      <p
        style={{
          color: 'var(--ink-700)',
          fontSize: '14.5px',
          maxWidth: '760px',
        }}
      >
        {unit.summary}
      </p>

      {urduSupport ? <UrduGloss text={lc.urduIntro} /> : null}

      {/* Real-World Scenario Card (Milestone 6A optional) */}
      {lc.scenario ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '16px',
            background: 'var(--surface-muted)',
            padding: '15px 18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '10px',
              flexWrap: 'wrap',
            }}
          >
            <strong
              style={{
                fontSize: '12.5px',
                color: 'var(--teal-700)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Real-World Scenario
            </strong>
            <span className="badge badge-teal">Context</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <MapPin
                size={15}
                style={{ color: 'var(--teal-700)', marginTop: '2px', flexShrink: 0 }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Setting
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.setting}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <UserCheck
                size={15}
                style={{ color: 'var(--teal-700)', marginTop: '2px', flexShrink: 0 }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Your Role
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.role}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <Target
                size={15}
                style={{ color: 'var(--teal-700)', marginTop: '2px', flexShrink: 0 }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Goal
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.goal}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Interactive Spot the Slip Warm-Up Card (Milestone 6A optional) */}
      {lc.spotTheSlip ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '14px',
            background: 'var(--amber-50)',
            borderColor: 'var(--amber-200)',
            padding: '15px 18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles
                size={15}
                style={{ color: 'var(--amber-700)' }}
                aria-hidden="true"
              />
              <strong style={{ fontSize: '13.5px', color: 'var(--amber-700)' }}>
                Spot the Slip
              </strong>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-expanded={slipRevealed}
              onClick={() => setSlipRevealed((prev) => !prev)}
            >
              {slipRevealed ? (
                <>
                  <EyeOff size={14} aria-hidden="true" />
                  <span>Hide Natural English</span>
                </>
              ) : (
                <>
                  <Eye size={14} aria-hidden="true" />
                  <span>Reveal Natural English</span>
                </>
              )}
            </button>
          </div>

          <p
            style={{
              fontSize: '13px',
              color: 'var(--ink-700)',
              marginBottom: '8px',
            }}
          >
            {lc.spotTheSlip.prompt}
          </p>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              background: '#FFFFFF',
              border: '1px solid var(--amber-200)',
              fontSize: '14px',
              color: 'var(--ink-900)',
              fontStyle: 'italic',
            }}
          >
            &ldquo;{lc.spotTheSlip.slipSentence}&rdquo;
          </div>

          {slipRevealed ? (
            <div
              role="status"
              style={{
                marginTop: '10px',
                padding: '11px 13px',
                borderRadius: '9px',
                background: 'var(--emerald-50)',
                border: '1px solid var(--emerald-100)',
              }}
            >
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--emerald-700)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginBottom: '3px',
                }}
              >
                Natural English
              </div>
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--emerald-700)',
                }}
              >
                &ldquo;{lc.spotTheSlip.correctedSentence}&rdquo;
              </div>
              <p
                style={{
                  fontSize: '12.5px',
                  color: 'var(--ink-700)',
                  marginTop: '5px',
                }}
              >
                <strong>Why it works:</strong> {lc.spotTheSlip.why}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid-12" style={{ marginTop: '16px' }}>
        <div
          className="mualim-card col-7"
          style={{
            background: 'var(--teal-50)',
            borderColor: 'var(--teal-100)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '6px',
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ fontSize: '13.5px', color: 'var(--teal-700)' }}>
              Quick 15-Second Spoken Warm-Up
            </strong>
            {warmupDone ? (
              <span className="badge badge-emerald">
                <Check size={13} aria-hidden="true" />
                <span>Done (+10 XP)</span>
              </span>
            ) : (
              <span className="badge badge-teal">Speak Right Away</span>
            )}
          </div>

          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-900)',
              marginBottom: '12px',
            }}
          >
            Say 1–2 quick sentences aloud right now: <em>{lc.speakPrompt}</em>
          </p>

          {recording ? (
            <div
              className="retry-pulse-bar"
              role="status"
              aria-live="polite"
              style={{
                marginBottom: '12px',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  className="live-dot"
                  style={{ marginTop: 0 }}
                  aria-hidden="true"
                />
                <span>Listening to your 15-second warm-up…</span>
              </div>
              <span className="mono" style={{ fontWeight: 700 }}>
                00:{String(secondsLeft).padStart(2, '0')}
              </span>
            </div>
          ) : null}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {recording ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={saving}
                  onClick={() => void handleFinishEarly()}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Finish Warm-Up</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`btn ${warmupDone ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                disabled={saving}
                onClick={handleStartWarmUp}
              >
                <Mic size={14} aria-hidden="true" />
                <span>
                  {saving
                    ? 'Saving Warm-Up…'
                    : warmupDone
                      ? 'Try Warm-Up Again'
                      : 'Record 15-Sec Warm-Up'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div
          className="mualim-card col-5"
          style={{ background: 'var(--surface-muted)' }}
        >
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--teal-700)',
              marginBottom: '6px',
            }}
          >
            Why This Matters
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-700)' }}>
            {lc.whyMatters}
          </p>
        </div>
      </div>
    </>
  );
}
