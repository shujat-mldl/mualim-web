'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Loader2, Play, Sparkles, Square, Volume2 } from 'lucide-react';
import type { StudioMachineState } from '@/lib/speaking/helpers';
import {
  getTtsPlaybackSnapshot,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export interface StudioTranscriptMessage {
  id: string;
  speaker: 'ai' | 'student';
  transcript: string;
  inlineTip?: string | null;
  durationSec?: number;
  xpAwarded?: number;
  audioUrl?: string;
}

interface TranscriptFeedProps {
  messages: StudioTranscriptMessage[];
  studentFirstName: string;
  studioState: StudioMachineState;
  speechNotice: string | null;
  playingStudentMessageId: string | null;
  onReplayCoach: (text: string) => void;
  onTogglePlayStudentAudio: (messageId: string, audioUrl: string) => void;
}

export function TranscriptFeed({
  messages,
  studentFirstName,
  studioState,
  speechNotice,
  playingStudentMessageId,
  onReplayCoach,
  onTogglePlayStudentAudio,
}: TranscriptFeedProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      const reduce = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: reduce ? 'auto' : 'smooth',
      });
    }
  }, [messages.length, studioState, speechNotice]);

  return (
    <div
      ref={scrollContainerRef}
      className="transcript-scroll-area studio-glass-stream"
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      aria-label="Speaking Conversation Transcript"
    >
      {studioState === 'initializing' && messages.length === 0 ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: 'var(--ink-500)',
            fontSize: '13.5px',
            padding: '12px',
          }}
        >
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          <span>Starting your speaking session with SpeakUp Coach…</span>
        </div>
      ) : null}

      {messages.map((msg) => (
        <div key={msg.id} className={`msg-bubble ${msg.speaker}`}>
          <div className="msg-meta">
            <span>
              {msg.speaker === 'ai'
                ? 'SpeakUp AI Coach'
                : `${studentFirstName} (You)`}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {msg.speaker === 'student' &&
              typeof msg.durationSec === 'number' &&
              msg.durationSec > 0 ? (
                <span className="badge badge-neutral mono">
                  {msg.durationSec}s
                </span>
              ) : null}

              {msg.speaker === 'student' &&
              typeof msg.xpAwarded === 'number' &&
              msg.xpAwarded > 0 ? (
                <span className="badge badge-emerald">
                  <Sparkles size={11} aria-hidden="true" />
                  <span>+{msg.xpAwarded} XP</span>
                </span>
              ) : null}

              {msg.speaker === 'student' && msg.audioUrl ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 7px', fontSize: '11.5px' }}
                  aria-label={
                    playingStudentMessageId === msg.id
                      ? 'Stop playing your recorded voice'
                      : 'Play your recorded voice'
                  }
                  aria-pressed={playingStudentMessageId === msg.id}
                  onClick={() =>
                    onTogglePlayStudentAudio(msg.id, msg.audioUrl!)
                  }
                >
                  {playingStudentMessageId === msg.id ? (
                    <>
                      <Square size={12} aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play size={12} aria-hidden="true" />
                      <span>Play My Voice</span>
                    </>
                  )}
                </button>
              ) : null}

              {msg.speaker === 'ai' ? (() => {
                const isCoachLoading =
                  ttsSnapshot.phase === 'loading' &&
                  ttsSnapshot.activeText === msg.transcript.trim();
                const isCoachPlaying =
                  ttsSnapshot.phase === 'playing' &&
                  ttsSnapshot.activeText === msg.transcript.trim();
                const isCoachActive = isCoachLoading || isCoachPlaying;

                return (
                  <button
                    type="button"
                    className={`btn ${isCoachActive ? 'btn-outline-teal' : 'btn-ghost'} btn-sm`}
                    style={{ padding: '2px 7px', fontSize: '11.5px' }}
                    aria-label="Listen to coach reply again"
                    aria-pressed={isCoachActive}
                    onClick={() => {
                      if (isCoachActive) {
                        stopSpeechPlayback();
                      } else {
                        onReplayCoach(msg.transcript);
                      }
                    }}
                  >
                    {isCoachLoading ? (
                      <Loader2
                        size={13}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : isCoachPlaying ? (
                      <Square size={12} aria-hidden="true" />
                    ) : (
                      <Volume2 size={13} aria-hidden="true" />
                    )}
                    <span>
                      {isCoachLoading
                        ? 'Loading…'
                        : isCoachPlaying
                          ? 'Playing'
                          : 'Listen'}
                    </span>
                  </button>
                );
              })() : null}
            </div>
          </div>

          <div style={{ color: 'var(--ink-900)' }}>{msg.transcript}</div>

          {msg.speaker === 'ai' && msg.inlineTip ? (
            <div className="inline-tip-callout">
              <strong>Coach Tip:</strong> {msg.inlineTip}
            </div>
          ) : null}
        </div>
      ))}

      {speechNotice ? (
        <div
          role="alert"
          style={{
            alignSelf: 'center',
            maxWidth: '520px',
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'var(--crimson-50)',
            border: '1px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          {speechNotice}
        </div>
      ) : null}

      {studioState === 'transcribing' ? (
        <div
          style={{
            alignSelf: 'flex-end',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '10px',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink-500)',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          <span>Transcribing your speech…</span>
        </div>
      ) : null}

      {studioState === 'thinking' ? (
        <div
          style={{
            alignSelf: 'flex-start',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '10px',
            background: 'var(--teal-50)',
            border: '1px solid var(--teal-100)',
            color: 'var(--teal-700)',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          <span>SpeakUp Coach is preparing a reply…</span>
        </div>
      ) : null}
    </div>
  );
}
