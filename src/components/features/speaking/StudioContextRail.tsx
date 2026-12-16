'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Keyboard,
  Lightbulb,
  Mic,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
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
  studentTurnCount: number;
  studioState: StudioMachineState;
  micMode: MicModeDb;
  spaceShortcut: boolean;
  onMicModeChange: (mode: MicModeDb) => void;
  onSpaceShortcutToggle: () => void;
  onSpeakHint: (hint: string) => void;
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

function extractSpeakableCue(rawHint: string): {
  text: string;
  mode: 'sentence' | 'word_or_chunk';
} {
  const stripEllipses = (value: string) =>
    value
      .replace(/(?:\.\.\.|…)+$/g, '')
      .replace(/^["“”']+/, '')
      .replace(/["“”']+$/, '')
      .trim();

  const quotedMatches = Array.from(rawHint.matchAll(/"([^"]{4,})"/g))
    .map((match) => stripEllipses(match[1] ?? ''))
    .filter((candidate) => candidate.length > 0);

  let extracted = '';
  if (quotedMatches.length > 0) {
    extracted = quotedMatches.reduce((longest, current) =>
      current.length > longest.length ? current : longest
    );
  } else {
    const colonIdx = rawHint.indexOf(': ');
    if (colonIdx !== -1) {
      const afterColon = stripEllipses(rawHint.slice(colonIdx + 2));
      const afterWords = afterColon.match(/[A-Za-z0-9]+/g)?.length ?? 0;
      extracted = afterWords >= 2 ? afterColon : stripEllipses(rawHint);
    } else {
      extracted = stripEllipses(rawHint);
    }
  }

  const finalText = extracted || rawHint.trim();
  const wordCount = finalText.match(/[A-Za-z0-9]+/g)?.length ?? 0;
  return {
    text: finalText,
    mode: wordCount >= 4 ? 'sentence' : 'word_or_chunk',
  };
}

export function StudioContextRail({
  selectedTopic,
  curatedTopics,
  canChangeTopic,
  onSelectTopic,
  activeSpeakingSec,
  studentTurnCount,
  studioState,
  micMode,
  spaceShortcut,
  onMicModeChange,
  onSpaceShortcutToggle,
  onSpeakHint,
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
  const [revealedCount, setRevealedCount] = useState(3);
  const [selectedHint, setSelectedHint] = useState<string | null>(null);

  const visibleHints = hints.slice(0, Math.min(hints.length, revealedCount));

  return (
    <aside
      className="studio-rail studio-mission-rail"
      aria-label="Speaking Session Mission and Cue Deck"
    >
      {/* Compact Mission Ticket Card */}
      <div className="studio-mission-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '6px',
          }}
        >
          <span className="badge badge-teal">
            <Sparkles size={11} aria-hidden="true" />
            <span>Mission Prompt</span>
          </span>
          <span className="badge badge-neutral mono">
            Turn {Math.min(studentTurnCount + 1, 5)} / 5
          </span>
        </div>

        <h1 style={{ fontSize: '16.5px', fontWeight: 800, lineHeight: 1.3 }}>
          {selectedTopic.topicTitle}
        </h1>
        <p
          style={{
            fontSize: '13px',
            color: 'var(--ink-700)',
            marginTop: '6px',
            lineHeight: 1.48,
          }}
        >
          {selectedTopic.taskPrompt}
        </p>

        {canChangeTopic && curatedTopics.length > 1 ? (
          <div style={{ marginTop: '10px' }}>
            <label
              htmlFor="studioTopicSelector"
              className="form-label"
              style={{ fontSize: '11px', marginBottom: '4px' }}
            >
              Switch Topic (before Turn 1)
            </label>
            <select
              id="studioTopicSelector"
              className="form-select"
              value={selectedTopic.id}
              onChange={(event) => onSelectTopic(event.target.value)}
              disabled={studioState !== 'idle'}
              style={{ fontSize: '12.5px', padding: '6px 10px', minHeight: '36px' }}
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

      {/* Active Session Time Card */}
      <div className="studio-goal-mini-card">
        <div
          aria-hidden="true"
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #0F766E 0%, #04483C 100%)',
            color: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 3px 0 #022C22',
          }}
        >
          <Mic size={20} />
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="kpi-eyebrow">Active Session Time</div>
          <div
            className="mono"
            style={{ fontSize: '16px', fontWeight: 800, color: 'var(--teal-700)' }}
          >
            {formatDurationMMSS(activeSpeakingSec)}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-500)', fontWeight: 600 }}>
            {studentTurnCount}{' '}
            {studentTurnCount === 1 ? 'spoken turn' : 'spoken turns'} completed
          </div>
        </div>
      </div>

      {/* Interactive Tap-to-Use Speaking Cue Chips */}
      <div className="studio-cue-deck">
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
            style={{ padding: '2px 4px', fontSize: '12.5px', fontWeight: 700 }}
          >
            <Lightbulb size={14} aria-hidden="true" />
            <span>Speaking Cue Chips</span>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {visibleHints.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                Helpful sentence starters will appear once your coach greets you.
              </div>
            ) : (
              visibleHints.map((hint) => {
                const isSelected = selectedHint === hint;
                const cue = extractSpeakableCue(hint);
                return (
                  <div
                    key={hint}
                    className="studio-cue-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <button
                      type="button"
                      className={`studio-cue-chip ${isSelected ? 'is-selected' : ''}`}
                      disabled={studioState === 'recording'}
                      aria-pressed={isSelected}
                      title="Tap to hear this starter cue aloud"
                      onClick={() => {
                        setSelectedHint(hint);
                        onSpeakHint(hint);
                      }}
                    >
                      <Volume2
                        size={13}
                        aria-hidden="true"
                        style={{
                          flexShrink: 0,
                          marginTop: '2px',
                          color: 'var(--teal-700)',
                        }}
                      />
                      <span>{hint}</span>
                    </button>
                    <InlineListenRepeatRow
                      key={`cue-${hint}`}
                      targetText={cue.text}
                      mode={cue.mode}
                      compact
                      showSlowButton={false}
                      disabled={studioState !== 'idle'}
                      contextLabel="Speaking Cue Warm-Up"
                      listenLabel="Hear Cue"
                      repeatLabel="Practice Cue"
                    />
                  </div>
                );
              })
            )}
          </div>
        ) : null}
      </div>

      {/* Collapsible Lab Microphone Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
            <span>Lab Mic Settings</span>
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
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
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
          </div>
        ) : null}
      </div>
    </aside>
  );
}
