'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  MessageSquare,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateConceptMastery } from '@/lib/curriculum/mastery-rules';
import { subscribeLabSignOut } from '@/lib/events/student-events';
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

interface ConceptExamplesProps {
  content: LessonContent;
  urduSupport: boolean;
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
  initialMastered,
  onConceptMasteryChange,
}: ConceptExamplesProps) {
  const { showToast } = useToast();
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

  function handleHearModel(text: string, rate = 0.95) {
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
    const spoken = speakEnglishText(text, rate);
    const nextListens = listenedCount + 1;
    setListenedCount(nextListens);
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
        rate: 0.93,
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

  return (
    <>
      <div className="instruction-strip">
        <div className="instruction-strip-title">
          Step 2 · Key Concept &amp; Model Examples
        </div>
        <div className="instruction-strip-text">
          {content.conceptLead} Tap &ldquo;Listen&rdquo; or &ldquo;Hear
          Model&rdquo; below to practice natural stress and rhythm.
        </div>
      </div>

      <MasteryCriteriaBar
        title="Step 2 Pass Criteria"
        checks={conceptMastery.checks}
        passed={conceptMastery.passed}
        coachingHint={conceptMastery.coachingHint}
        showHint={listenedCount > 0 && !conceptMastery.passed}
      />

      {!conceptMastery.passed || noSpeakersFallback ? (
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12.5px',
            color: 'var(--ink-700)',
            cursor: 'pointer',
            marginBottom: '12px',
          }}
        >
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
            My lab PC has no speakers — I read the examples and traps aloud
          </span>
        </label>
      ) : null}

      <h2
        style={{
          fontSize: '20px',
          fontWeight: 800,
          marginBottom: '10px',
        }}
      >
        {content.conceptTitle}
      </h2>

      {urduSupport ? <UrduGloss text={content.urduConcept} /> : null}

      {/* Key Rules Summary Grid (Milestone 6A optional) */}
      {content.keyRules && content.keyRules.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            marginTop: '16px',
          }}
        >
          {content.keyRules.map((item, idx) => (
            <div
              key={item.title}
              className="mualim-card"
              style={{
                background: 'var(--surface-muted)',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                <span className="badge badge-teal mono">0{idx + 1}</span>
                <strong style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {item.title}
                </strong>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--ink-700)' }}>
                {item.rule}
              </p>
              <div
                style={{
                  fontSize: '12.5px',
                  color: 'var(--teal-700)',
                  background: 'var(--teal-50)',
                  border: '1px solid var(--teal-100)',
                  borderRadius: '8px',
                  padding: '6px 9px',
                  marginTop: 'auto',
                }}
              >
                &ldquo;{item.example}&rdquo;
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Existing Needs Revision vs. Natural English comparison */}
      <div className="grid-12" style={{ margin: '16px 0 20px' }}>
        <div
          className="mualim-card col-6"
          style={{
            background: 'var(--crimson-50)',
            borderColor: 'var(--crimson-200)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--crimson-700)',
              marginBottom: '6px',
            }}
          >
            Needs Revision
          </div>
          <p style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
            {content.badExample}
          </p>
        </div>

        <div
          className="mualim-card col-6"
          style={{
            background: 'var(--emerald-50)',
            borderColor: 'var(--emerald-100)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--emerald-700)',
              marginBottom: '6px',
            }}
          >
            Recommended Phrasing
          </div>
          <p style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
            {content.goodExample}
          </p>
        </div>
      </div>

      {/* Existing Model Examples (Listen & Repeat) */}
      <h3
        style={{
          fontSize: '15.5px',
          fontWeight: 700,
          marginBottom: '10px',
        }}
      >
        Model Examples (Listen &amp; Repeat)
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {content.examples.map((example, index) => {
          const isLoadingExample =
            playingTurnIndex === null &&
            ttsSnapshot.phase === 'loading' &&
            ttsSnapshot.activeText === example.sentence.trim();
          const isPlayingExample =
            playingTurnIndex === null &&
            ttsSnapshot.phase === 'playing' &&
            ttsSnapshot.activeText === example.sentence.trim();

          return (
            <div
              key={example.sentence}
              className="mualim-card"
              style={{
                background: 'var(--surface-muted)',
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
                  {example.sentence}
                </div>
                <button
                  type="button"
                  className={`btn ${isLoadingExample || isPlayingExample ? 'btn-outline-teal' : 'btn-secondary'} btn-sm`}
                  aria-label={`Hear model example ${index + 1}`}
                  aria-pressed={isLoadingExample || isPlayingExample}
                  onClick={() => handleHearModel(example.sentence)}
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
                        : 'Hear Model'}
                  </span>
                </button>
              </div>
              <div
                style={{
                  fontSize: '12.5px',
                  color: 'var(--teal-700)',
                  marginTop: '5px',
                }}
              >
                Tip: {example.tip}
              </div>
            </div>
          );
        })}
      </div>

      {/* Common Urdu-to-English Traps (Milestone 6A optional) */}
      {content.l1Traps && content.l1Traps.length > 0 ? (
        <div style={{ marginTop: '22px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '10px',
            }}
          >
            <AlertTriangle
              size={16}
              style={{ color: 'var(--amber-700)' }}
              aria-hidden="true"
            />
            <h3 style={{ fontSize: '15.5px', fontWeight: 700 }}>
              Common Urdu-to-English Traps (Watch Out)
            </h3>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '12px',
            }}
          >
            {content.l1Traps.map((trap) => (
              <div
                key={trap.commonSlip}
                className="mualim-card"
                style={{
                  padding: '14px 16px',
                  background: 'var(--surface)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: 'var(--amber-50)',
                      border: '1px solid var(--amber-200)',
                      fontSize: '13.5px',
                      color: 'var(--amber-700)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        display: 'block',
                        marginBottom: '2px',
                      }}
                    >
                      Common Slip
                    </span>
                    &ldquo;{trap.commonSlip}&rdquo;
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--ink-400)',
                      fontSize: '11.5px',
                      fontWeight: 600,
                    }}
                  >
                    <ArrowRight size={13} aria-hidden="true" />
                    <span>Say it naturally like this</span>
                  </div>

                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: 'var(--emerald-50)',
                      border: '1px solid var(--emerald-100)',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      color: 'var(--emerald-700)',
                    }}
                  >
                    &ldquo;{trap.naturalEnglish}&rdquo;
                  </div>

                  <p style={{ fontSize: '12.5px', color: 'var(--ink-700)' }}>
                    {trap.explanation}
                  </p>

                  {urduSupport ? <UrduGloss text={trap.urduHint} /> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Interactive Model Dialogue (Milestone 6A optional) */}
      {content.modelDialogue && content.modelDialogue.length > 0 ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '22px',
            padding: '18px',
            background: 'var(--surface-muted)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare
                size={16}
                style={{ color: 'var(--teal-700)' }}
                aria-hidden="true"
              />
              <div>
                <h3 style={{ fontSize: '15.5px', fontWeight: 700 }}>
                  Model Dialogue
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                  Listen to how classmates paraphrase and build on ideas
                  naturally.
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
                    : 'btn-outline-teal'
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

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {content.modelDialogue.map((turn, idx) => {
              const isPrimarySpeaker = turn.speaker === firstSpeaker;
              const isActiveTurn = playingTurnIndex === idx;

              return (
                <div
                  key={`${turn.speaker}-${idx}`}
                  style={{
                    alignSelf: isPrimarySpeaker ? 'flex-start' : 'flex-end',
                    width: 'min(100%, 640px)',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: isPrimarySpeaker
                      ? 'var(--teal-50)'
                      : 'var(--surface)',
                    border: `1px solid ${
                      isActiveTurn
                        ? 'var(--teal-600)'
                        : isPrimarySpeaker
                          ? 'var(--teal-100)'
                          : 'var(--border-subtle)'
                    }`,
                    boxShadow: isActiveTurn
                      ? '0 0 0 2px rgba(15, 118, 110, 0.14)'
                      : 'var(--shadow-xs)',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      marginBottom: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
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
                        playingTurnIndex === null &&
                        ttsSnapshot.activeText === turn.line.trim() &&
                        ttsSnapshot.phase !== 'idle'
                          ? 'btn-outline-teal'
                          : 'btn-ghost'
                      } btn-sm`}
                      style={{ padding: '3px 8px', fontSize: '12px' }}
                      aria-label={`Listen to ${turn.speaker} turn ${idx + 1}`}
                      onClick={() => handleHearModel(turn.line, 0.93)}
                    >
                      {playingTurnIndex === null &&
                      ttsSnapshot.phase === 'loading' &&
                      ttsSnapshot.activeText === turn.line.trim() ? (
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : playingTurnIndex === null &&
                        ttsSnapshot.phase === 'playing' &&
                        ttsSnapshot.activeText === turn.line.trim() ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} aria-hidden="true" />
                      )}
                      <span>
                        {playingTurnIndex === null &&
                        ttsSnapshot.phase === 'loading' &&
                        ttsSnapshot.activeText === turn.line.trim()
                          ? 'Loading…'
                          : playingTurnIndex === null &&
                              ttsSnapshot.phase === 'playing' &&
                              ttsSnapshot.activeText === turn.line.trim()
                            ? 'Playing'
                            : 'Listen'}
                      </span>
                    </button>
                  </div>

                  <div style={{ fontSize: '14px', color: 'var(--ink-900)' }}>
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

      {/* Pronunciation & Stress Spotlight (Milestone 6A optional) */}
      {content.pronunciationFocus && content.pronunciationFocus.length > 0 ? (
        <div style={{ marginTop: '22px' }}>
          <h3
            style={{
              fontSize: '15.5px',
              fontWeight: 700,
              marginBottom: '10px',
            }}
          >
            Pronunciation &amp; Stress Spotlight
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {content.pronunciationFocus.map((item) => (
              <div
                key={item.word}
                className="mualim-card"
                style={{
                  padding: '14px 16px',
                  background: 'var(--surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <strong
                    style={{
                      fontSize: '16px',
                      fontFamily: 'var(--font-plus-jakarta-sans), sans-serif',
                    }}
                  >
                    {item.word}
                  </strong>
                  <button
                    type="button"
                    className={`btn ${
                      playingTurnIndex === null &&
                      ttsSnapshot.activeText === item.word.trim() &&
                      ttsSnapshot.phase !== 'idle'
                        ? 'btn-outline-teal'
                        : 'btn-secondary'
                    } btn-sm`}
                    style={{ padding: '3px 9px' }}
                    aria-label={`Listen to ${item.word}`}
                    onClick={() => handleHearModel(item.word, 0.88)}
                  >
                    {playingTurnIndex === null &&
                    ttsSnapshot.phase === 'loading' &&
                    ttsSnapshot.activeText === item.word.trim() ? (
                      <Loader2
                        size={14}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : playingTurnIndex === null &&
                      ttsSnapshot.phase === 'playing' &&
                      ttsSnapshot.activeText === item.word.trim() ? (
                      <Square size={12} aria-hidden="true" />
                    ) : (
                      <Volume2 size={14} aria-hidden="true" />
                    )}
                    <span>
                      {playingTurnIndex === null &&
                      ttsSnapshot.phase === 'loading' &&
                      ttsSnapshot.activeText === item.word.trim()
                        ? 'Loading…'
                        : playingTurnIndex === null &&
                            ttsSnapshot.phase === 'playing' &&
                            ttsSnapshot.activeText === item.word.trim()
                          ? 'Playing'
                          : 'Listen'}
                    </span>
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="badge badge-teal mono">
                    {item.stressGuide}
                  </span>
                  <span
                    className="mono"
                    style={{ fontSize: '12px', color: 'var(--ink-500)' }}
                  >
                    {item.ipa}
                  </span>
                </div>

                <p
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--ink-700)',
                    marginTop: '2px',
                  }}
                >
                  {item.tip}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
