'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { CoachRate } from '@/components/features/lesson/LessonCoachDock';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateConceptMastery } from '@/lib/curriculum/mastery-rules';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { TtsVoice } from '@/lib/groq/schemas';
import { resolveDialogueVoicesForTurns } from '@/lib/speech/normalize-tts';
import {
  getTtsPlaybackSnapshot,
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type DialogueSequenceController,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { LessonContent } from '@/types/domain';

type ConceptBeatId = 'models' | 'slips' | 'dialogue' | 'stress';

interface ConceptBeatDef {
  id: ConceptBeatId;
  label: string;
}

interface ConceptExamplesProps {
  content: LessonContent;
  urduSupport: boolean;
  coachRate?: CoachRate;
  initialMastered: boolean;
  onConceptMasteryChange: (passed: boolean) => void;
}

function renderHighlightedLine(line: string, highlight?: string): ReactNode {
  if (!highlight || !highlight.trim()) {
    return line;
  }

  const target = highlight.trim();
  const lowerLine = line.toLowerCase();
  const lowerTarget = target.toLowerCase();
  const matchIdx = lowerLine.indexOf(lowerTarget);

  if (matchIdx === -1) {
    return line;
  }

  const before = line.slice(0, matchIdx);
  const matched = line.slice(matchIdx, matchIdx + target.length);
  const after = line.slice(matchIdx + target.length);

  return (
    <>
      {before}
      <strong style={{ color: 'var(--teal-700)', fontWeight: 700 }}>
        {matched}
      </strong>
      {after}
    </>
  );
}

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export function ConceptExamples({
  content,
  urduSupport,
  coachRate = 1.0,
  initialMastered,
  onConceptMasteryChange,
}: ConceptExamplesProps) {
  const { showToast } = useToast();
  const [activeBeat, setActiveBeat] = useState<ConceptBeatId>('models');
  const [activeRuleIndex, setActiveRuleIndex] = useState(0);
  const [revealedSlips, setRevealedSlips] = useState<Record<number, boolean>>(
    {}
  );
  const [listenedExamples, setListenedExamples] = useState<
    Record<number, boolean>
  >({});
  const [playingTurnIndex, setPlayingTurnIndex] = useState<number | null>(null);
  const [showDialogueUrdu, setShowDialogueUrdu] = useState(true);
  const [listenedCount, setListenedCount] = useState(initialMastered ? 2 : 0);
  const [noSpeakersFallback, setNoSpeakersFallback] = useState(false);

  const dialogueControllerRef = useRef<DialogueSequenceController | null>(null);
  const lastReportedPassedRef = useRef<boolean>(initialMastered);
  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const availableBeats = useMemo<ConceptBeatDef[]>(() => {
    const beats: ConceptBeatDef[] = [
      { id: 'models', label: '1. Rule & Model Voices' },
    ];
    if (content.l1Traps && content.l1Traps.length > 0) {
      beats.push({ id: 'slips', label: '2. Common Speaking Slips' });
    }
    if (content.modelDialogue && content.modelDialogue.length > 0) {
      beats.push({
        id: 'dialogue',
        label: `${beats.length + 1}. Karaoke Dialogue`,
      });
    }
    if (
      (content.pronunciationFocus && content.pronunciationFocus.length > 0) ||
      (content.connectedSpeech && content.connectedSpeech.length > 0)
    ) {
      beats.push({
        id: 'stress',
        label: `${beats.length + 1}. Stress & Pronunciation`,
      });
    }
    return beats;
  }, [
    content.connectedSpeech,
    content.l1Traps,
    content.modelDialogue,
    content.pronunciationFocus,
  ]);

  const currentBeatIdx = Math.max(
    0,
    availableBeats.findIndex((beat) => beat.id === activeBeat)
  );
  const resolvedBeatId = availableBeats[currentBeatIdx]?.id ?? 'models';

  const reportMasteryIfChanged = useCallback(
    (nextListens: number, nextFallback: boolean) => {
      const evaluation = evaluateConceptMastery({
        listenedCount: nextListens,
        reviewedRulesAndTraps:
          nextListens >= 2 || nextFallback || initialMastered,
        noSpeakersFallback: nextFallback,
      });
      if (evaluation.passed !== lastReportedPassedRef.current) {
        lastReportedPassedRef.current = evaluation.passed;
        onConceptMasteryChange(evaluation.passed);
      }
    },
    [initialMastered, onConceptMasteryChange]
  );

  const stopDialoguePlayback = useCallback(() => {
    dialogueControllerRef.current?.stop();
    dialogueControllerRef.current = null;
    stopSpeechPlayback();
    setPlayingTurnIndex(null);
  }, []);

  // Deterministic audio cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      stopDialoguePlayback();
    });

    return () => {
      unsubscribeSignOut();
      dialogueControllerRef.current?.stop();
      dialogueControllerRef.current = null;
      stopSpeechPlayback();
    };
  }, [stopDialoguePlayback]);

  const dialogueTurnVoices = useMemo(
    () =>
      resolveDialogueVoicesForTurns(
        (content.modelDialogue ?? []).map((turn) => turn.speaker)
      ),
    [content.modelDialogue]
  );

  function handleHearModel(
    text: string,
    rate: number = coachRate,
    exampleIndex?: number,
    voice?: TtsVoice
  ) {
    const trimmed = text.trim();
    if (
      playingTurnIndex === null &&
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === trimmed
    ) {
      stopSpeechPlayback();
      return;
    }

    stopDialoguePlayback();
    const spoken = voice
      ? speakEnglishText(text, rate, voice)
      : speakEnglishText(text, rate);
    const nextListens = listenedCount + 1;
    setListenedCount(nextListens);
    if (exampleIndex !== undefined) {
      setListenedExamples((prev) => ({ ...prev, [exampleIndex]: true }));
    }
    reportMasteryIfChanged(nextListens, noSpeakersFallback);

    if (!spoken) {
      showToast(
        'Audio playback is unavailable in this browser — read the model aloud slowly.',
        'warn'
      );
    }
  }

  function handleTogglePlayDialogue() {
    if (playingTurnIndex !== null) {
      stopDialoguePlayback();
      return;
    }

    const turns = content.modelDialogue;
    if (!turns || turns.length === 0) return;

    const controller = playDialogueSequence(
      turns.map((turn) => turn.line),
      {
        rate: coachRate,
        speakers: turns.map((turn) => turn.speaker),
        voices: dialogueTurnVoices,
        onLineStart: (idx) => setPlayingTurnIndex(idx),
        onComplete: () => {
          dialogueControllerRef.current = null;
          setPlayingTurnIndex(null);
        },
        onError: () => {
          dialogueControllerRef.current = null;
          setPlayingTurnIndex(null);
          showToast(
            'Audio playback was interrupted — click Listen on any line to replay.',
            'warn'
          );
        },
      }
    );

    const nextListens = Math.max(listenedCount + 2, 2);
    setListenedCount(nextListens);
    reportMasteryIfChanged(nextListens, noSpeakersFallback);

    if (!controller) {
      showToast(
        'Audio playback is unavailable in this browser — read the dialogue aloud with a partner.',
        'warn'
      );
      return;
    }

    dialogueControllerRef.current = controller;
  }

  function handleToggleNoSpeakersFallback(checked: boolean) {
    setNoSpeakersFallback(checked);
    reportMasteryIfChanged(listenedCount, checked);
  }

  const effectiveListens = Math.max(listenedCount, initialMastered ? 2 : 0);
  const conceptMastery = evaluateConceptMastery({
    listenedCount: effectiveListens,
    reviewedRulesAndTraps:
      effectiveListens >= 2 || noSpeakersFallback || initialMastered,
    noSpeakersFallback,
  });

  const firstSpeaker = content.modelDialogue?.[0]?.speaker ?? '';
  const hasDialogueUrdu = Boolean(
    content.modelDialogue?.some((turn) => Boolean(turn.urduGloss?.trim()))
  );

  const selectedRule = content.keyRules?.[activeRuleIndex] ?? content.keyRules?.[0];
  const goodExampleActive =
    playingTurnIndex === null &&
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === content.goodExample.trim();

  return (
    <>
      <div className="stage-step-eyebrow-row">
        <span className="badge badge-teal">
          Step 2 · Key Concept &amp; Model Examples
        </span>
        <h2>{content.conceptTitle}</h2>
      </div>

      <div data-tour="step2-pass-criteria">
        <MasteryCriteriaBar
          title="Step 2 Pass Criteria"
          checks={conceptMastery.checks}
          passed={conceptMastery.passed}
          coachingHint={conceptMastery.coachingHint}
          showHint={listenedCount > 0 && !conceptMastery.passed}
        />
      </div>

      {/* Interactive 4-Beat Stage Deck Switcher */}
      {availableBeats.length > 1 ? (
        <div
          className="beat-switcher"
          data-tour="step2-beat-tabs"
          role="group"
          aria-label="Concept learning beats"
        >
          {availableBeats.map((beat) => (
            <button
              key={beat.id}
              type="button"
              className={`beat-pill-btn ${
                resolvedBeatId === beat.id ? 'active' : ''
              }`}
              aria-pressed={resolvedBeatId === beat.id}
              onClick={() => setActiveBeat(beat.id)}
            >
              {beat.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* BEAT 1 (DEFAULT): Rule & Model Voices */}
      {resolvedBeatId === 'models' ? (
        <div className="beat-deck-panel">
          <p
            style={{
              fontSize: '16.5px',
              color: '#1E293B',
              lineHeight: 1.6,
              marginBottom: '12px',
            }}
          >
            {content.conceptLead}
          </p>

          {urduSupport ? <UrduGloss text={content.urduConcept} /> : null}

          {/* Side-by-Side Slip to Avoid vs. Natural English */}
          <div className="contrast-split-grid" data-tour="step2-slip-contrast">
            <div className="contrast-card is-avoid">
              <span className="contrast-card-label">Slip to Avoid</span>
              <p className="contrast-card-text">{content.badExample}</p>
            </div>

            <div className="contrast-card is-natural">
              <div className="contrast-card-top">
                <span className="contrast-card-label">Natural English</span>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    goodExampleActive ? 'btn-outline-teal' : 'btn-secondary'
                  }`}
                  style={{
                    padding: '6px 13px',
                    minHeight: '38px',
                    fontSize: '14px',
                    fontWeight: 700,
                  }}
                  aria-label="Listen to natural English phrasing"
                  aria-pressed={goodExampleActive}
                  onClick={() => handleHearModel(content.goodExample, coachRate)}
                >
                  {goodExampleActive ? (
                    <Square size={12} aria-hidden="true" />
                  ) : (
                    <Volume2 size={14} aria-hidden="true" />
                  )}
                  <span>{goodExampleActive ? 'Stop' : 'Listen'}</span>
                </button>
              </div>
              <p className="contrast-card-text">{content.goodExample}</p>
            </div>
          </div>

          {/* Compact Horizontal Key Rule Pills */}
          {content.keyRules && content.keyRules.length > 0 && selectedRule ? (
            <div className="rule-pill-deck">
              <div className="rule-pill-strip" role="group" aria-label="Key rules">
                {content.keyRules.map((item, idx) => (
                  <button
                    key={item.title}
                    type="button"
                    className={`rule-selector-pill ${
                      idx === activeRuleIndex ? 'active' : ''
                    }`}
                    aria-pressed={idx === activeRuleIndex}
                    onClick={() => setActiveRuleIndex(idx)}
                  >
                    <span className="mono">0{idx + 1}</span>
                    <span>{item.title}</span>
                  </button>
                ))}
              </div>
              <div className="rule-pill-detail">
                <p
                  style={{
                    fontSize: '15.5px',
                    color: '#1E293B',
                    lineHeight: 1.6,
                  }}
                >
                  {selectedRule.rule}
                </p>
                <div className="rule-pill-example">
                  &ldquo;{selectedRule.example}&rdquo;
                </div>
              </div>
            </div>
          ) : null}

          {/* Interactive Model Voice Cards (Immediately visible on Beat 1) */}
          <div className="model-voices-header">
            <h3 style={{ fontSize: '17.5px', fontWeight: 800, color: '#064E3B' }}>
              Model Voices (Listen &amp; Repeat)
            </h3>
            <span className="badge badge-teal mono" style={{ fontSize: '13.5px' }}>
              {Math.min(2, effectiveListens)} / 2 listens
            </span>
          </div>

          <div className="model-voices-grid" data-tour="step2-model-voices">
            {content.examples.map((example, index) => {
              const isLoadingExample =
                playingTurnIndex === null &&
                ttsSnapshot.phase === 'loading' &&
                ttsSnapshot.activeText === example.sentence.trim();
              const isPlayingExample =
                playingTurnIndex === null &&
                ttsSnapshot.phase === 'playing' &&
                ttsSnapshot.activeText === example.sentence.trim();
              const wasListened = Boolean(listenedExamples[index]);

              return (
                <div
                  key={example.sentence}
                  className={`model-voice-card ${
                    isPlayingExample ? 'is-playing' : ''
                  } ${wasListened ? 'is-listened' : ''}`}
                >
                  <div className="model-voice-top">
                    <div
                      style={{
                        fontSize: '16px',
                        color: '#09111E',
                        fontWeight: 700,
                        lineHeight: 1.5,
                      }}
                    >
                      {example.sentence}
                    </div>
                    <button
                      type="button"
                      className={`btn ${
                        isLoadingExample || isPlayingExample
                          ? 'btn-outline-teal'
                          : 'btn-secondary'
                      } btn-sm`}
                      aria-label={`Listen to model example ${index + 1}`}
                      aria-pressed={isLoadingExample || isPlayingExample}
                      onClick={() =>
                        handleHearModel(example.sentence, coachRate, index)
                      }
                    >
                      {isLoadingExample ? (
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isPlayingExample ? (
                        <Square size={13} aria-hidden="true" />
                      ) : (
                        <Volume2 size={15} aria-hidden="true" />
                      )}
                      <span>
                        {isLoadingExample
                          ? 'Loading…'
                          : isPlayingExample
                            ? 'Playing'
                            : 'Listen'}
                      </span>
                    </button>
                  </div>

                  <div className="model-voice-footer">
                    <span className="model-voice-tip">Tip: {example.tip}</span>
                    {wasListened ? (
                      <span className="badge badge-emerald">
                        <Check size={11} aria-hidden="true" />
                        <span>Listened</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {!conceptMastery.passed || noSpeakersFallback ? (
            <label className="no-speakers-fallback-row">
              <input
                type="checkbox"
                checked={noSpeakersFallback}
                onChange={(event) =>
                  handleToggleNoSpeakersFallback(event.target.checked)
                }
                style={{
                  accentColor: 'var(--teal-600)',
                  width: '15px',
                  height: '15px',
                  flexShrink: 0,
                }}
              />
              <span>
                My lab PC has no speakers — I read the examples and common slips
                aloud
              </span>
            </label>
          ) : null}
        </div>
      ) : null}

      {/* BEAT 2: Common Speaking Slips (Interactive Tap-to-Reveal Flip Cards) */}
      {resolvedBeatId === 'slips' &&
      content.l1Traps &&
      content.l1Traps.length > 0 ? (
        <div className="beat-deck-panel">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <Sparkles
              size={16}
              style={{ color: 'var(--amber-700)' }}
              aria-hidden="true"
            />
            <h3 style={{ fontSize: '17.5px', fontWeight: 800 }}>
              Common Speaking Slips (Tap to Flip)
            </h3>
          </div>

          <div className="slips-flip-grid">
            {content.l1Traps.map((trap, idx) => {
              const isRevealed = Boolean(revealedSlips[idx]);
              const isNaturalPlaying =
                playingTurnIndex === null &&
                ttsSnapshot.phase !== 'idle' &&
                ttsSnapshot.activeText === trap.naturalEnglish.trim();

              return (
                <div
                  key={trap.commonSlip}
                  className={`flip-slip-card ${isRevealed ? 'is-flipped' : ''}`}
                >
                  <div className="flip-slip-header">
                    <span className="badge badge-amber">
                      Speaking Slip {idx + 1}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-expanded={isRevealed}
                      onClick={() =>
                        setRevealedSlips((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                    >
                      {isRevealed ? (
                        <>
                          <EyeOff size={13} aria-hidden="true" />
                          <span>Hide Fix</span>
                        </>
                      ) : (
                        <>
                          <Eye size={13} aria-hidden="true" />
                          <span>Reveal Natural English</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flip-slip-front">
                    <span className="flip-slip-tag is-slip">
                      Watch Out For
                    </span>
                    <span>&ldquo;{trap.commonSlip}&rdquo;</span>
                  </div>

                  {isRevealed ? (
                    <div className="flip-slip-back" role="status">
                      <div className="flip-slip-back-top">
                        <span className="flip-slip-tag is-fix">
                          Say It Naturally
                        </span>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            isNaturalPlaying
                              ? 'btn-outline-teal'
                              : 'btn-secondary'
                          }`}
                          style={{
                    padding: '6px 13px',
                    minHeight: '38px',
                    fontSize: '14px',
                    fontWeight: 700,
                  }}
                          onClick={() =>
                            handleHearModel(trap.naturalEnglish, coachRate)
                          }
                        >
                          {isNaturalPlaying ? (
                            <Square size={12} aria-hidden="true" />
                          ) : (
                            <Volume2 size={13} aria-hidden="true" />
                          )}
                          <span>{isNaturalPlaying ? 'Stop' : 'Hear'}</span>
                        </button>
                      </div>

                      <div className="flip-slip-corrected">
                        &ldquo;{trap.naturalEnglish}&rdquo;
                      </div>

                      <p
                        style={{
                          fontSize: '15.5px',
                          color: '#1E293B',
                          lineHeight: 1.55,
                          marginTop: '8px',
                        }}
                      >
                        {trap.explanation}
                      </p>

                      {urduSupport ? <UrduGloss text={trap.urduHint} /> : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* BEAT 3: Karaoke Dialogue */}
      {resolvedBeatId === 'dialogue' &&
      content.modelDialogue &&
      content.modelDialogue.length > 0 ? (
        <div className="beat-deck-panel">
          <div className="dialogue-deck-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare
                size={16}
                style={{ color: 'var(--teal-700)' }}
                aria-hidden="true"
              />
              <div>
                <h3 style={{ fontSize: '17.5px', fontWeight: 800 }}>
                  Karaoke Dialogue
                </h3>
                <div style={{ fontSize: '14.5px', color: '#334155' }}>
                  Follow the highlighted turns as each speaker talks aloud.
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              {urduSupport && hasDialogueUrdu ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-pressed={showDialogueUrdu}
                  onClick={() => setShowDialogueUrdu((prev) => !prev)}
                >
                  {showDialogueUrdu ? 'Hide Urdu' : 'Show Urdu'}
                </button>
              ) : null}

              <button
                type="button"
                className={`btn btn-sm ${
                  playingTurnIndex !== null
                    ? 'btn-secondary'
                    : 'btn-primary'
                }`}
                onClick={handleTogglePlayDialogue}
              >
                {playingTurnIndex !== null ? (
                  <>
                    <Square size={13} aria-hidden="true" />
                    <span>Stop Dialogue</span>
                  </>
                ) : (
                  <>
                    <Play size={13} aria-hidden="true" />
                    <span>Play Full Dialogue</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="karaoke-dialogue-list">
            {content.modelDialogue.map((turn, idx) => {
              const isPrimarySpeaker = turn.speaker === firstSpeaker;
              const isActiveTurn = playingTurnIndex === idx;
              const isTurnAudioLoading =
                playingTurnIndex === null &&
                ttsSnapshot.phase === 'loading' &&
                ttsSnapshot.activeText === turn.line.trim();
              const isTurnAudioPlaying =
                playingTurnIndex === null &&
                ttsSnapshot.phase === 'playing' &&
                ttsSnapshot.activeText === turn.line.trim();

              return (
                <div
                  key={`${turn.speaker}-${idx}`}
                  className={`karaoke-turn-card ${
                    isPrimarySpeaker ? 'is-primary' : 'is-partner'
                  } ${isActiveTurn || isTurnAudioPlaying ? 'is-active-turn' : ''}`}
                >
                  <div className="karaoke-turn-top">
                    <span
                      className={`badge ${
                        isPrimarySpeaker ? 'badge-teal' : 'badge-neutral'
                      }`}
                    >
                      {turn.speaker}
                    </span>

                    <button
                      type="button"
                      className={`btn ${
                        isTurnAudioLoading || isTurnAudioPlaying
                          ? 'btn-outline-teal'
                          : 'btn-ghost'
                      } btn-sm`}
                      style={{ padding: '5px 11px', fontSize: '13.5px' }}
                      aria-label={`Listen to ${turn.speaker} turn ${idx + 1}`}
                      onClick={() =>
                        handleHearModel(
                          turn.line,
                          coachRate,
                          undefined,
                          dialogueTurnVoices[idx]
                        )
                      }
                    >
                      {isTurnAudioLoading ? (
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isTurnAudioPlaying ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} aria-hidden="true" />
                      )}
                      <span>
                        {isTurnAudioLoading
                          ? 'Loading…'
                          : isTurnAudioPlaying
                            ? 'Playing'
                            : 'Listen'}
                      </span>
                    </button>
                  </div>

                  <div
                    style={{
                      fontSize: '16px',
                      color: '#09111E',
                      lineHeight: 1.55,
                    }}
                  >
                    {renderHighlightedLine(turn.line, turn.highlight)}
                  </div>

                  {urduSupport && showDialogueUrdu && turn.urduGloss ? (
                    <UrduGloss text={turn.urduGloss} />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* BEAT 4: Stress & Pronunciation Spotlight */}
      {resolvedBeatId === 'stress' &&
      ((content.pronunciationFocus && content.pronunciationFocus.length > 0) ||
        (content.connectedSpeech && content.connectedSpeech.length > 0)) ? (
        <div className="beat-deck-panel">
          {content.pronunciationFocus &&
          content.pronunciationFocus.length > 0 ? (
            <>
              <h3
                style={{
                  fontSize: '17.5px',
                  fontWeight: 800,
                  marginBottom: '12px',
                }}
              >
                Stress &amp; Pronunciation Spotlight
              </h3>

              <div className="stress-spotlight-grid">
                {content.pronunciationFocus.map((item) => {
                  const isWordActive =
                    playingTurnIndex === null &&
                    ttsSnapshot.activeText === item.word.trim() &&
                    ttsSnapshot.phase !== 'idle';

                  return (
                    <div key={item.word} className="stress-spotlight-card">
                      <div className="stress-word-row">
                        <strong className="stress-word-title">
                          {item.word}
                        </strong>
                        <span className="mono stress-ipa">{item.ipa}</span>
                      </div>

                      <div className="stress-guide-banner mono">
                        {item.stressGuide}
                      </div>

                      <p
                        style={{
                          fontSize: '15.5px',
                          color: '#1E293B',
                          lineHeight: 1.55,
                        }}
                      >
                        {item.tip}
                      </p>

                      <div className="stress-audio-actions">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            isWordActive ? 'btn-outline-teal' : 'btn-secondary'
                          }`}
                          aria-label={`Listen to ${item.word} slowly at 0.85x`}
                          onClick={() => handleHearModel(item.word, 0.85)}
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>0.85x Slow</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          aria-label={`Listen to ${item.word} at natural speed`}
                          onClick={() => handleHearModel(item.word, 1.0)}
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>1.0x Natural</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}

          {content.connectedSpeech && content.connectedSpeech.length > 0 ? (
            <div
              style={{
                marginTop:
                  content.pronunciationFocus &&
                  content.pronunciationFocus.length > 0
                    ? '20px'
                    : '0',
              }}
            >
              <h3
                style={{
                  fontSize: '17.5px',
                  fontWeight: 800,
                  marginBottom: '12px',
                  color: '#064E3B',
                }}
              >
                Connected Speech &amp; Natural Rhythm
              </h3>

              <div className="stress-spotlight-grid">
                {content.connectedSpeech.map((item) => {
                  const isPhraseActive =
                    playingTurnIndex === null &&
                    ttsSnapshot.activeText === item.phrase.trim() &&
                    ttsSnapshot.phase !== 'idle';

                  return (
                    <div key={item.phrase} className="stress-spotlight-card">
                      <div className="stress-word-row">
                        <strong className="stress-word-title">
                          {item.phrase}
                        </strong>
                        {item.ipa ? (
                          <span className="mono stress-ipa">{item.ipa}</span>
                        ) : null}
                      </div>

                      <div className="stress-guide-banner mono">
                        {item.linkingGuide}
                      </div>

                      <p
                        style={{
                          fontSize: '15.5px',
                          color: '#1E293B',
                          lineHeight: 1.55,
                        }}
                      >
                        {item.tip}
                      </p>

                      <div className="stress-audio-actions">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            isPhraseActive
                              ? 'btn-outline-teal'
                              : 'btn-secondary'
                          }`}
                          aria-label={`Listen to ${item.phrase} slowly at 0.85x`}
                          onClick={() => handleHearModel(item.phrase, 0.85)}
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>0.85x Slow</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          aria-label={`Listen to ${item.phrase} at natural speed`}
                          onClick={() => handleHearModel(item.phrase, 1.0)}
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>1.0x Natural</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Micro Beat Navigation Bar */}
      {availableBeats.length > 1 ? (
        <div className="beat-micro-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={currentBeatIdx <= 0}
            onClick={() => {
              const prev = availableBeats[currentBeatIdx - 1];
              if (prev) setActiveBeat(prev.id);
            }}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Previous Beat</span>
          </button>

          <span
            className="mono"
            style={{ fontSize: '14px', fontWeight: 700, color: '#334155' }}
          >
            Beat {currentBeatIdx + 1} of {availableBeats.length}
          </span>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={currentBeatIdx >= availableBeats.length - 1}
            onClick={() => {
              const next = availableBeats[currentBeatIdx + 1];
              if (next) setActiveBeat(next.id);
            }}
          >
            <span>Next Beat</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}
