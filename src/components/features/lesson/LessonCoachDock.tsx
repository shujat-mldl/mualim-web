'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Languages, Loader2, Sparkles, Square, Volume2 } from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import { getActiveOverlayCount } from '@/lib/ui/overlay-stack';
import type { CurriculumLesson } from '@/types/domain';

export type CoachRate = 0.85 | 1.0 | 1.15;

interface LessonCoachDockProps {
  activeStep: number;
  lesson: CurriculumLesson;
  urduSupport?: boolean;
  coachRate: CoachRate;
  onChangeCoachRate: (rate: CoachRate) => void;
}

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

const PACE_OPTIONS: ReadonlyArray<{ rate: CoachRate; label: string }> = [
  { rate: 0.85, label: '0.85x Calm' },
  { rate: 1.0, label: '1.0x Natural' },
  { rate: 1.15, label: '1.15x Fast' },
];

function getStepCoachCopy(
  activeStep: number,
  lesson: CurriculumLesson
): {
  eyebrow: string;
  tip: string;
  audioText: string;
  urduHint: string;
} {
  const lc = lesson.content;

  switch (activeStep) {
    case 0:
      return {
        eyebrow: 'Step 1 Coach · Voice Warm-Up',
        tip: 'Check the quick slip card on the left, then speak 1–2 calm full sentences for at least 5 seconds.',
        audioText: lc.whatToDo,
        urduHint: lc.urduIntro,
      };
    case 1:
      return {
        eyebrow: 'Step 2 Coach · Model Listening',
        tip: 'Compare the phrasing side by side and tap 2 model voice cards to train natural stress and rhythm.',
        audioText: lc.goodExample,
        urduHint: lc.urduConcept,
      };
    case 2:
      return {
        eyebrow: 'Step 3 Coach · 30s Rehearsal',
        tip: 'Follow the speaking frame and try lighting up at least one emerald target keyword while you speak.',
        audioText: lc.speakStarter || lc.speakPrompt,
        urduHint: lc.urduIntro,
      };
    case 3:
      return {
        eyebrow: 'Step 4 Coach · Grammar & Writing',
        tip: 'Snap the natural phrase into each blank, then weave at least 2 target keywords into a 40–120 word paragraph.',
        audioText: lc.writingPrompt,
        urduHint: lc.urduConcept,
      };
    default:
      return {
        eyebrow: 'Step 5 Coach · Ready for Live Talk',
        tip: 'Brilliant progress! Step into the AI Speaking Studio to use these phrases in a real back-and-forth chat.',
        audioText:
          'Wonderful work! Let us try a live conversation in the Speaking Studio.',
        urduHint:
          'شاباش! اب لائیو اے آئی اسپیکنگ اسٹوڈیو میں جا کر ان جملوں کو قدرتی گفتگو میں استعمال کریں۔',
      };
  }
}

export function LessonCoachDock({
  activeStep,
  lesson,
  urduSupport = true,
  coachRate,
  onChangeCoachRate,
}: LessonCoachDockProps) {
  const { showToast } = useToast();
  const [hintOpenStep, setHintOpenStep] = useState<number | null>(null);
  const showHintPopover = urduSupport && hintOpenStep === activeStep;

  useEffect(() => {
    if (!showHintPopover) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && getActiveOverlayCount() === 0) {
        event.preventDefault();
        setHintOpenStep(null);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showHintPopover]);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const coachCopy = getStepCoachCopy(activeStep, lesson);
  const trimmedAudio = coachCopy.audioText.trim();
  const isCoachLoading =
    ttsSnapshot.phase === 'loading' && ttsSnapshot.activeText === trimmedAudio;
  const isCoachPlaying =
    ttsSnapshot.phase === 'playing' && ttsSnapshot.activeText === trimmedAudio;
  const isAnyTtsSpeaking = ttsSnapshot.phase !== 'idle';

  const avatarVariant =
    activeStep === 4
      ? 'celebrating'
      : coachRate === 0.85
        ? 'calm'
        : coachRate === 1.15
          ? 'fast'
          : 'natural';

  function handleToggleCoachAudio() {
    if (isCoachLoading || isCoachPlaying) {
      stopSpeechPlayback();
      return;
    }
    const started = speakEnglishText(trimmedAudio, coachRate);
    if (!started) {
      showToast(
        'Audio playback is unavailable in this browser — read the coach tip aloud slowly.',
        'warn'
      );
    }
  }

  return (
    <aside
      className="coach-dock"
      data-tour="lesson-coach-dock"
      role="region"
      aria-label="SpeakUp Coach assistant"
    >
      {showHintPopover ? (
        <div
          id="coach-urdu-hint-popover"
          className="coach-dock-hint-popover"
          role="status"
        >
          <div className="coach-dock-hint-head">
            <span className="coach-dock-hint-title">
              <Sparkles size={13} aria-hidden="true" />
              <span>SpeakUp Urdu Coach Hint · Step {activeStep + 1}</span>
            </span>
          </div>
          <UrduGloss text={coachCopy.urduHint} />
        </div>
      ) : null}

      <div className="coach-dock-row">
        <div className="coach-dock-identity">
          <SpeakUpCoachAvatar
            size={44}
            variant={avatarVariant}
            isSpeaking={isAnyTtsSpeaking}
          />
          <div className="coach-dock-copy">
            <div className="coach-dock-eyebrow">{coachCopy.eyebrow}</div>
            <p className="coach-dock-tip">{coachCopy.tip}</p>
          </div>
        </div>

        <div className="coach-dock-controls">
          <button
            type="button"
            className={`btn btn-sm ${
              isCoachLoading || isCoachPlaying
                ? 'btn-outline-teal'
                : 'btn-primary'
            }`}
            aria-pressed={isCoachLoading || isCoachPlaying}
            onClick={handleToggleCoachAudio}
          >
            {isCoachLoading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : isCoachPlaying ? (
              <Square size={13} aria-hidden="true" />
            ) : (
              <Volume2 size={14} aria-hidden="true" />
            )}
            <span>
              {isCoachLoading || isCoachPlaying
                ? 'Stop Coach Audio'
                : 'Hear Coach Tip'}
            </span>
          </button>

          <div
            className="coach-pace-group"
            role="group"
            aria-label="Coach speaking speed"
          >
            {PACE_OPTIONS.map((option) => (
              <button
                key={option.rate}
                type="button"
                className={`coach-pace-pill ${
                  coachRate === option.rate ? 'active' : ''
                }`}
                aria-pressed={coachRate === option.rate}
                onClick={() => onChangeCoachRate(option.rate)}
              >
                {option.label}
              </button>
            ))}
          </div>

          {urduSupport ? (
            <button
              type="button"
              className={`btn btn-sm ${
                showHintPopover ? 'btn-outline-teal' : 'btn-secondary'
              }`}
              aria-expanded={showHintPopover}
              aria-controls="coach-urdu-hint-popover"
              onClick={() =>
                setHintOpenStep((prev) =>
                  prev === activeStep ? null : activeStep
                )
              }
            >
              <Languages size={14} aria-hidden="true" />
              <span>
                {showHintPopover
                  ? 'Hide Coach Urdu Hint'
                  : 'Show Coach Urdu Hint'}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
