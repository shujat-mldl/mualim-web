'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Headphones,
  Keyboard,
  Lightbulb,
  Mic,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import {
  formatDurationMMSS,
  type StudioMachineState,
} from '@/lib/speaking/helpers';
import type { CuratedSpeakingTopic } from '@/lib/speaking/loader';
import type { MicModeDb } from '@/types/database';

interface StudioContextRailProps {
  selectedTopic: CuratedSpeakingTopic;
  curatedTopics: CuratedSpeakingTopic[];
  canChangeTopic: boolean;
  onSelectTopic: (topicId: string) => void;
  activeSpeakingSec: number;
  todaySpeakingSec: number;
  dailySpeakingGoalMin: number;
  studentTurnCount: number;
  studioState: StudioMachineState;
  micMode: MicModeDb;
  spaceShortcut: boolean;
  micChecked: boolean;
  onMicModeChange: (mode: MicModeDb) => void;
  onSpaceShortcutToggle: () => void;
  onOpenMicCheck: () => void;
  hints: string[];
}

function subscribeStackedViewport(callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(max-width: 1120px)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getStackedViewportSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 1120px)').matches;
}

function getServerStackedViewportSnapshot(): boolean {
  return false;
}

export function StudioContextRail({
  selectedTopic,
  curatedTopics,
  canChangeTopic,
  onSelectTopic,
  activeSpeakingSec,
  todaySpeakingSec,
  dailySpeakingGoalMin,
  studentTurnCount,
  studioState,
  micMode,
  spaceShortcut,
  micChecked,
  onMicModeChange,
  onSpaceShortcutToggle,
  onOpenMicCheck,
  hints,
}: StudioContextRailProps) {
  const isStackedViewport = useSyncExternalStore(
    subscribeStackedViewport,
    getStackedViewportSnapshot,
    getServerStackedViewportSnapshot
  );
  const [controlsOverride, setControlsOverride] = useState<boolean | null>(null);
  const controlsExpanded = controlsOverride ?? !isStackedViewport;
  const [hintsExpanded, setHintsExpanded] = useState(true);
  const [revealedCount, setRevealedCount] = useState(2);

  const todayTotalMin = Math.round(
    (todaySpeakingSec + activeSpeakingSec) / 60
  );
  const visibleHints = hints.slice(0, Math.min(hints.length, revealedCount));

  return (
    <aside
      className="studio-rail"
      aria-label="Speaking Session Context and Controls"
    >
      {/* Topic & Task Prompt */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '6px',
          }}
        >
          <span className="badge badge-teal">Speaking Topic</span>
          {micChecked ? (
            <span className="badge badge-emerald">✓ Mic Ready</span>
          ) : null}
        </div>

        <h1 style={{ fontSize: '17px', fontWeight: 800, lineHeight: 1.3 }}>
          {selectedTopic.topicTitle}
        </h1>
        <p
          style={{
            fontSize: '13px',
            color: 'var(--ink-700)',
            marginTop: '6px',
            lineHeight: 1.5,
          }}
        >
          {selectedTopic.taskPrompt}
        </p>

        {canChangeTopic && curatedTopics.length > 1 ? (
          <div style={{ marginTop: '10px' }}>
            <label
              htmlFor="studioTopicSelector"
              className="form-label"
              style={{ fontSize: '11.5px', marginBottom: '4px' }}
            >
              Change Topic (before Turn 1)
            </label>
            <select
              id="studioTopicSelector"
              className="form-select"
              value={selectedTopic.id}
              onChange={(event) => onSelectTopic(event.target.value)}
              disabled={studioState !== 'idle'}
              style={{ fontSize: '12.5px', padding: '7px 10px' }}
            >
              {curatedTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.topicTitle}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* Verified Active Speaking Metrics */}
      <div
        style={{
          padding: '12px',
          borderRadius: '12px',
          background: 'var(--surface-muted)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            className="meta-inline"
            style={{
              fontSize: '12px',
              color: 'var(--ink-500)',
              fontWeight: 600,
            }}
          >
            <Clock size={14} aria-hidden="true" />
            <span>Verified Active Speech</span>
          </span>
          <strong
            className="mono"
            style={{ fontSize: '15px', color: 'var(--teal-700)' }}
          >
            {formatDurationMMSS(activeSpeakingSec)}
          </strong>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12px',
          }}
        >
          <span
            className="meta-inline"
            style={{ color: 'var(--ink-500)', fontWeight: 600 }}
          >
            <Target size={14} aria-hidden="true" />
            <span>Student Turns</span>
          </span>
          <strong className="mono" style={{ color: 'var(--ink-900)' }}>
            {studentTurnCount} / 4
          </strong>
        </div>

        <div
          style={{
            fontSize: '11.5px',
            color: 'var(--ink-500)',
            paddingTop: '6px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <span>Goal: 3–4 turns, ≥50% active speaking</span>
          <span className="mono" style={{ color: 'var(--teal-700)' }}>
            Today: {todayTotalMin} / {dailySpeakingGoalMin} min speaking
          </span>
        </div>
      </div>

      {/* Hardware & Input Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: '100%' }}
          onClick={onOpenMicCheck}
        >
          <Headphones size={15} aria-hidden="true" />
          <span>Mic &amp; Speakers Check</span>
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-expanded={controlsExpanded}
          aria-controls="studioSessionControlsPanel"
          onClick={() => setControlsOverride(!controlsExpanded)}
          style={{
            justifyContent: 'space-between',
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-muted)',
            color: 'var(--ink-700)',
            fontSize: '12px',
          }}
        >
          <span className="meta-inline">
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span>Session Controls &amp; Hints</span>
          </span>
          {controlsExpanded ? (
            <ChevronUp size={14} aria-hidden="true" />
          ) : (
            <ChevronDown size={14} aria-hidden="true" />
          )}
        </button>

        {controlsExpanded ? (
          <div
            id="studioSessionControlsPanel"
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div>
              <div
                className="meta-inline"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--ink-500)',
                  marginBottom: '5px',
                }}
              >
                <Mic size={13} aria-hidden="true" />
                <span>Microphone Mode</span>
              </div>
              <div
                className="segmented"
                role="group"
                aria-label="Microphone Mode"
                style={{
                  width: '100%',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                }}
              >
                <button
                  type="button"
                  className={`segmented-btn ${micMode === 'click' ? 'active' : ''}`}
                  aria-pressed={micMode === 'click'}
                  disabled={studioState === 'recording'}
                  onClick={() => onMicModeChange('click')}
                  style={{ fontSize: '11.5px', padding: '5px 6px' }}
                >
                  Click to Speak
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${micMode === 'hold' ? 'active' : ''}`}
                  aria-pressed={micMode === 'hold'}
                  disabled={studioState === 'recording'}
                  onClick={() => onMicModeChange('hold')}
                  style={{ fontSize: '11.5px', padding: '5px 6px' }}
                >
                  Hold to Speak
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              role="switch"
              aria-checked={spaceShortcut}
              onClick={onSpaceShortcutToggle}
              style={{
                justifyContent: 'space-between',
                border: '1px solid var(--border-subtle)',
                background: spaceShortcut ? 'var(--teal-50)' : 'var(--surface)',
                color: spaceShortcut ? 'var(--teal-700)' : 'var(--ink-700)',
                fontSize: '12px',
              }}
            >
              <span className="meta-inline">
                <Keyboard size={14} aria-hidden="true" />
                <span>Spacebar Shortcut</span>
              </span>
              <strong>{spaceShortcut ? 'ON' : 'OFF'}</strong>
            </button>

            {/* Helpful Speaking Hints */}
            <div
              style={{
                paddingTop: '10px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-expanded={hintsExpanded}
                  onClick={() => setHintsExpanded((prev) => !prev)}
                  style={{
                    padding: '2px 4px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                  }}
                >
                  <Lightbulb size={14} aria-hidden="true" />
                  <span>Helpful Speaking Hints</span>
                </button>

                {hintsExpanded && revealedCount < hints.length ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{
                      padding: '2px 6px',
                      fontSize: '11.5px',
                      color: 'var(--teal-700)',
                    }}
                    onClick={() => setRevealedCount(hints.length)}
                  >
                    + More
                  </button>
                ) : null}
              </div>

              {hintsExpanded ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  {visibleHints.map((hint) => (
                    <div key={hint} className="hint-pill">
                      {hint}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
