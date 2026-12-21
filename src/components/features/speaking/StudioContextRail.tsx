'use client';

import { useState } from 'react';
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
import type { StudioMachineState } from '@/lib/speaking/helpers';
import type { CuratedSpeakingTopic } from '@/lib/speaking/loader';
import type { MicModeDb } from '@/types/database';

interface StudioContextRailProps {
  selectedTopic: CuratedSpeakingTopic;
  curatedTopics: CuratedSpeakingTopic[];
  canChangeTopic: boolean;
  onSelectTopic: (topicId: string) => void;
  activeSpeakingSec?: number;
  studentTurnCount?: number;
  studioState: StudioMachineState;
  micMode: MicModeDb;
  spaceShortcut: boolean;
  onMicModeChange: (mode: MicModeDb) => void;
  onSpaceShortcutToggle: () => void;
  onSpeakHint: (hint: string) => void;
  hints: string[];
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
  studioState,
  micMode,
  spaceShortcut,
  onMicModeChange,
  onSpaceShortcutToggle,
  onSpeakHint,
  hints,
}: StudioContextRailProps) {
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [hintsExpanded, setHintsExpanded] = useState(true);
  const [revealedCount, setRevealedCount] = useState(3);
  const [selectedHint, setSelectedHint] = useState<string | null>(null);

  const visibleHints = hints.slice(0, Math.min(hints.length, revealedCount));
  const activeHint =
    selectedHint && visibleHints.includes(selectedHint)
      ? selectedHint
      : (visibleHints[0] ?? null);

  return (
    <aside
      className={`studio-rail studio-mission-rail studio-context-rail ${tabletDrawerOpen ? 'is-mobile-open' : 'is-mobile-collapsed'}`}
      aria-label="Speaking Session Mission and Cue Deck"
    >
      {/* <= 1120px Collapsible Top Mission & Cues Accordion Trigger */}
      <button
        type="button"
        className="studio-rail-mobile-toggle"
        aria-expanded={tabletDrawerOpen}
        aria-controls="studioContextRailBody"
        onClick={() => setTabletDrawerOpen((prev) => !prev)}
      >
        <span className="studio-rail-mobile-summary">
          <span className="badge badge-teal">
            <Sparkles size={11} aria-hidden="true" />
            <span>Mission &amp; Cues</span>
          </span>
          <span className="studio-rail-mobile-title">
            {selectedTopic.topicTitle}
          </span>
        </span>
        <span className="studio-rail-mobile-meta">
          <span>
            {hints.length > 0 ? `${hints.length} cues` : 'Lab Mic'}
          </span>
          {tabletDrawerOpen ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </span>
      </button>

      <div id="studioContextRailBody" className="studio-rail-collapsible-body">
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
          </div>

          <h1 style={{ fontSize: '16px', fontWeight: 800, lineHeight: 1.3 }}>
            {selectedTopic.topicTitle}
          </h1>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--ink-700)',
              marginTop: '5px',
              lineHeight: 1.44,
            }}
          >
            {selectedTopic.taskPrompt}
          </p>

          {canChangeTopic && curatedTopics.length > 1 ? (
            <div style={{ marginTop: '8px' }}>
              <label
                htmlFor="studioTopicSelector"
                className="form-label"
                style={{ fontSize: '12px', marginBottom: '4px' }}
              >
                Switch Topic (before Turn 1)
              </label>
              <select
                id="studioTopicSelector"
                className="form-select"
                value={selectedTopic.id}
                onChange={(event) => onSelectTopic(event.target.value)}
                disabled={studioState !== 'idle'}
                style={{
                  fontSize: '12.5px',
                  padding: '6px 10px',
                  minHeight: '36px',
                }}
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

        {/* Interactive Tap-to-Use Speaking Cue Chips (Single Active Warm-Up) */}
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
                  fontSize: '12px',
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
                  Helpful sentence starters will appear once your coach greets
                  you.
                </div>
              ) : (
                visibleHints.map((hint) => {
                  const isSelected = activeHint === hint;
                  const cue = extractSpeakableCue(hint);
                  return (
                    <div
                      key={hint}
                      className="studio-cue-card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                      }}
                    >
                      <button
                        type="button"
                        className={`studio-cue-chip ${isSelected ? 'is-selected' : ''}`}
                        disabled={studioState === 'recording'}
                        aria-pressed={isSelected}
                        title="Tap to select and hear this starter cue aloud"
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
                      {hint === activeHint ? (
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
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          ) : null}
        </div>

        {/* Collapsible Lab Microphone Controls (Collapsed by Default) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-expanded={controlsExpanded}
            aria-controls="studioSessionControlsPanel"
            onClick={() => setControlsExpanded((prev) => !prev)}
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
              <span>
                Lab Mic · {micMode === 'hold' ? 'Hold' : 'Click'}
                {spaceShortcut ? ' · Space ON' : ''}
              </span>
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
                    fontSize: '12px',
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
                    style={{ fontSize: '12px', padding: '5px 6px' }}
                  >
                    Click to Speak
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${micMode === 'hold' ? 'active' : ''}`}
                    aria-pressed={micMode === 'hold'}
                    disabled={studioState === 'recording'}
                    onClick={() => onMicModeChange('hold')}
                    style={{ fontSize: '12px', padding: '5px 6px' }}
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
      </div>
    </aside>
  );
}
