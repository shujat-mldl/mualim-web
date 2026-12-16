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
  BookOpen,
  Check,
  Eye,
  EyeOff,
  MessageSquare,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { CoachRate } from '@/components/features/lesson/LessonCoachDock';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateConceptMastery } from '@/lib/curriculum/mastery-rules';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { resolveDialogueVoicesForTurns } from '@/lib/speech/normalize-tts';
import type { SpokenPronunciationHint } from '@/lib/speech/spoken-feedback';
import {
  getTtsPlaybackSnapshot,
  playDialogueSequence,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type DialogueSequenceController,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { LessonContent } from '@/types/domain';

type ConceptBeatId = 'stress' | 'models' | 'slips' | 'dialogue';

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
  const hasStressContent = Boolean(
    (content.pronunciationFocus && content.pronunciationFocus.length > 0) ||
      (content.connectedSpeech && content.connectedSpeech.length > 0)
  );
  const [activeBeat, setActiveBeat] = useState<ConceptBeatId>(
    hasStressContent ? 'stress' : 'models'
  );
  const [visitedBeats, setVisitedBeats] = useState<Record<string, boolean>>(
    () => ({
      [hasStressContent ? 'stress' : 'models']: true,
    })
  );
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

  const listenedCountRef = useRef(initialMastered ? 2 : 0);
  const dialogueControllerRef = useRef<DialogueSequenceController | null>(null);
  const lastReportedPassedRef = useRef<boolean>(initialMastered);
  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const lessonPronunciationHints = useMemo<SpokenPronunciationHint[]>(
    () =>
      (content.pronunciationFocus ?? []).map((item) => ({
        word: item.word,
        ipa: item.ipa,
        stress: item.stressGuide,
        tip: item.tip,
      })),
    [content.pronunciationFocus]
  );

  const availableBeats = useMemo<ConceptBeatDef[]>(() => {
    const beats: ConceptBeatDef[] = [];
    if (hasStressContent) {
      beats.push({
        id: 'stress',
        label: '1. Stress & Pronunciation',
      });
    }
    beats.push({
      id: 'models',
      label: `${beats.length + 1}. Rule & Model Voices`,
    });
    if (content.l1Traps && content.l1Traps.length > 0) {
      beats.push({
        id: 'slips',
        label: `${beats.length + 1}. Common Speaking Slips`,
      });
    }
    if (content.modelDialogue && content.modelDialogue.length > 0) {
      beats.push({
        id: 'dialogue',
        label: `${beats.length + 1}. Karaoke Dialogue`,
      });
    }
    return beats;
  }, [content.l1Traps, content.modelDialogue, hasStressContent]);

  const currentBeatIdx = Math.max(
    0,
    availableBeats.findIndex((beat) => beat.id === activeBeat)
  );
  const resolvedBeatId =
    availableBeats[currentBeatIdx]?.id ??
    (hasStressContent ? 'stress' : 'models');

  function selectBeat(beatId: ConceptBeatId) {
    setActiveBeat(beatId);
    setVisitedBeats((prev) =>
      prev[beatId] ? prev : { ...prev, [beatId]: true }
    );
  }

  const exploredBeatsCount = availableBeats.filter(
    (b) => visitedBeats[b.id] || b.id === resolvedBeatId
  ).length;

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

  const cancelDialogueSequenceOnly = useCallback(() => {
    if (playingTurnIndex !== null) {
      dialogueControllerRef.current?.stop();
      dialogueControllerRef.current = null;
      setPlayingTurnIndex(null);
    }
  }, [playingTurnIndex]);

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

  function recordModelEngagement(exampleIndex?: number) {
    const nextListens = listenedCountRef.current + 1;
    listenedCountRef.current = nextListens;
    setListenedCount(nextListens);
    if (exampleIndex !== undefined) {
      setListenedExamples((prev) => ({ ...prev, [exampleIndex]: true }));
    }
    reportMasteryIfChanged(nextListens, noSpeakersFallback);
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

    const nextListens = Math.max(listenedCountRef.current + 2, 2);
    listenedCountRef.current = nextListens;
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
    reportMasteryIfChanged(listenedCountRef.current, checked);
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
        <div className="beat-switcher-dock" data-tour="step2-beat-tabs">
          <div className="beat-switcher-head">
            <span className="beat-switcher-kicker">
              <Sparkles size={13} aria-hidden="true" />
              <span>Explore All {availableBeats.length} Lesson Tabs</span>
            </span>
            <span className="beat-switcher-progress mono">
              {exploredBeatsCount} / {availableBeats.length} explored
            </span>
          </div>

          <div
            className="beat-switcher"
            role="group"
            aria-label="Concept learning beats"
          >
            {availableBeats.map((beat) => {
              const isActive = resolvedBeatId === beat.id;
              const isVisited = Boolean(visitedBeats[beat.id]);
              const isUnvisited = !isActive && !isVisited;
              const BeatIcon =
                beat.id === 'stress'
                  ? Volume2
                  : beat.id === 'models'
                    ? BookOpen
                    : beat.id === 'slips'
                      ? Sparkles
                      : MessageSquare;

              return (
                <button
                  key={beat.id}
                  type="button"
                  className={`beat-pill-btn${isActive ? ' active' : ''}${
                    isUnvisited ? ' is-unvisited' : ''
                  }`}
                  aria-label={beat.label}
                  aria-pressed={isActive}
                  onClick={() => selectBeat(beat.id)}
                >
                  <span className="beat-pill-main">
                    <span className="beat-pill-icon" aria-hidden="true">
                      <BeatIcon size={16} />
                    </span>
                    <span className="beat-pill-label">{beat.label}</span>
                  </span>
                  {isActive ? (
                    <span
                      className="beat-pill-status is-active"
                      aria-hidden="true"
                    >
                      Open
                    </span>
                  ) : isVisited ? (
                    <span
                      className="beat-pill-status is-visited"
                      aria-hidden="true"
                    >
                      <Check size={12} />
                    </span>
                  ) : (
                    <span
                      className="beat-pill-status is-unvisited"
                      aria-hidden="true"
                    >
                      Try
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* BEAT 1 (DEFAULT — PHONOLOGY-FIRST): Stress & Pronunciation Spotlight */}
      {resolvedBeatId === 'stress' && hasStressContent ? (
        <div className="beat-deck-panel">
          <p
            style={{
              fontSize: '15.5px',
              color: '#334155',
              lineHeight: 1.55,
              marginBottom: '14px',
            }}
          >
            Warm up on the key stressed words and connected phrases first so
            full sentences feel smooth and natural.
          </p>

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

              <div
                className="stress-spotlight-grid"
                data-tour="step2-stress-spotlight"
              >
                {content.pronunciationFocus.map((item) => (
                  <div key={item.word} className="stress-spotlight-card">
                    <div className="stress-word-row">
                      <strong className="stress-word-title">{item.word}</strong>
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

                    <div style={{ marginTop: 'auto' }}>
                      <InlineListenRepeatRow
                        key={`stress-word-${item.word}`}
                        targetText={item.word}
                        mode="word_or_chunk"
                        contextLabel={`Word Stress · ${item.word}`}
                        pronunciationHints={[
                          {
                            word: item.word,
                            ipa: item.ipa,
                            stress: item.stressGuide,
                            tip: item.tip,
                          },
                        ]}
                        defaultRate={1.0}
                        slowLabel="0.85x Slow"
                        listenLabel="1.0x Natural"
                        repeatLabel="Say Word"
                        slowAriaLabel={`Listen to ${item.word} slowly at 0.85x`}
                        listenAriaLabel={`Listen to ${item.word} at natural speed`}
                        onListen={() => {
                          cancelDialogueSequenceOnly();
                          recordModelEngagement();
                        }}
                        onVerified={() => recordModelEngagement()}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {content.connectedSpeech && content.connectedSpeech.length > 0 ? (
            <div
              data-tour="step2-connected-speech"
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
                {content.connectedSpeech.map((item) => (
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

                    <div style={{ marginTop: 'auto' }}>
                      <InlineListenRepeatRow
                        key={`stress-chunk-${item.phrase}`}
                        targetText={item.phrase}
                        mode="word_or_chunk"
                        contextLabel={`Connected Speech · ${item.phrase}`}
                        pronunciationHints={[
                          {
                            word: item.phrase,
                            ipa: item.ipa,
                            stress: item.linkingGuide,
                            tip: item.tip,
                          },
                        ]}
                        defaultRate={1.0}
                        slowLabel="0.85x Slow"
                        listenLabel="1.0x Natural"
                        repeatLabel="Say Phrase"
                        slowAriaLabel={`Listen to ${item.phrase} slowly at 0.85x`}
                        listenAriaLabel={`Listen to ${item.phrase} at natural speed`}
                        onListen={() => {
                          cancelDialogueSequenceOnly();
                          recordModelEngagement();
                        }}
                        onVerified={() => recordModelEngagement()}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* BEAT 2: Rule & Model Voices */}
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
              </div>
              <p className="contrast-card-text">{content.goodExample}</p>
              <div style={{ marginTop: '10px' }}>
                <InlineListenRepeatRow
                  key={`good-example-${content.goodExample}`}
                  targetText={content.goodExample}
                  mode="sentence"
                  compact
                  defaultRate={coachRate}
                  contextLabel="Natural English Phrasing"
                  pronunciationHints={lessonPronunciationHints}
                  listenAriaLabel="Listen to natural English phrasing"
                  repeatLabel="Repeat"
                  onListen={() => {
                    cancelDialogueSequenceOnly();
                    recordModelEngagement();
                  }}
                  onVerified={() => recordModelEngagement()}
                />
              </div>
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
                <div style={{ marginTop: '10px' }}>
                  <InlineListenRepeatRow
                    key={`rule-${activeRuleIndex}-${selectedRule.example}`}
                    targetText={selectedRule.example}
                    mode="sentence"
                    compact
                    defaultRate={coachRate}
                    contextLabel={`Key Rule 0${activeRuleIndex + 1} · ${selectedRule.title}`}
                    pronunciationHints={lessonPronunciationHints}
                    repeatLabel="Repeat Example"
                    onListen={() => {
                      cancelDialogueSequenceOnly();
                      recordModelEngagement();
                    }}
                    onVerified={() => recordModelEngagement()}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* Interactive Model Voice Cards */}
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
                  </div>

                  <InlineListenRepeatRow
                    key={`model-ex-${index}-${example.sentence}`}
                    targetText={example.sentence}
                    mode="sentence"
                    compact
                    defaultRate={coachRate}
                    contextLabel={`Model Sentence ${index + 1}`}
                    pronunciationHints={lessonPronunciationHints}
                    listenAriaLabel={`Listen to model example ${index + 1}`}
                    repeatAriaLabel={`Repeat model example ${index + 1}`}
                    repeatLabel="Repeat Sentence"
                    onListen={() => {
                      cancelDialogueSequenceOnly();
                      recordModelEngagement(index);
                    }}
                    onVerified={() => recordModelEngagement(index)}
                  />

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
        </div>
      ) : null}

      {/* BEAT 3: Common Speaking Slips (Interactive Tap-to-Reveal Flip Cards) */}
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
                      </div>

                      <div className="flip-slip-corrected">
                        &ldquo;{trap.naturalEnglish}&rdquo;
                      </div>

                      <div style={{ marginTop: '10px' }}>
                        <InlineListenRepeatRow
                          key={`slip-${idx}-${trap.naturalEnglish}`}
                          targetText={trap.naturalEnglish}
                          mode="sentence"
                          compact
                          defaultRate={coachRate}
                          contextLabel={`Speaking Slip ${idx + 1} · Natural English`}
                          pronunciationHints={lessonPronunciationHints}
                          listenLabel="Hear"
                          repeatLabel="Repeat Fix"
                          onListen={() => {
                            cancelDialogueSequenceOnly();
                            recordModelEngagement();
                          }}
                          onVerified={() => recordModelEngagement()}
                        />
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

      {/* BEAT 4: Karaoke Dialogue */}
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

                  <div style={{ marginTop: '8px' }}>
                    <InlineListenRepeatRow
                      key={`turn-${idx}-${turn.line}`}
                      targetText={turn.line}
                      mode="sentence"
                      compact
                      voice={dialogueTurnVoices[idx]}
                      defaultRate={coachRate}
                      contextLabel={`${turn.speaker} · Dialogue Turn ${idx + 1}`}
                      pronunciationHints={lessonPronunciationHints}
                      listenAriaLabel={`Listen to ${turn.speaker} turn ${idx + 1}`}
                      repeatLabel="Repeat Turn"
                      onListen={() => {
                        cancelDialogueSequenceOnly();
                        recordModelEngagement();
                      }}
                      onVerified={() => recordModelEngagement()}
                    />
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

      {/* Micro Beat Navigation Bar */}
      {availableBeats.length > 1 ? (
        <div className="beat-micro-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={currentBeatIdx <= 0}
            onClick={() => {
              const prev = availableBeats[currentBeatIdx - 1];
              if (prev) selectBeat(prev.id);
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
              if (next) selectBeat(next.id);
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
