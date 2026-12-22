'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Headphones,
  Lock,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { submitOetReceptiveMasteryAction } from '@/lib/oet/actions';
import {
  assignClinicalVoicesForExtract,
  type OetListeningEvaluationResult,
} from '@/lib/oet/listening-evaluator';
import { countOetWords } from '@/lib/oet/reading-evaluator';
import {
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
  type DialogueSequenceController,
} from '@/lib/speech/tts';
import type {
  OetClinicalSpellingBucket,
  OetListeningExtract,
  OetListeningStudioStage,
} from '@/types/oet';

interface OetConsultationListeningStudioProps {
  lessonId: string;
  studio: OetListeningStudioStage;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

const SPELLING_BUCKET_LABELS: Record<OetClinicalSpellingBucket, string> = {
  ae_oe_diphthong: 'ae/oe Medical Diphthong',
  silent_consonant_cluster: 'Silent Consonant Cluster',
  double_consonant: 'Double Consonant',
  compound_or_hyphen: 'Hyphen / Compound Form',
  plural_inflection: 'Plural Inflection',
  pharmacology_suffix: 'Pharmacology Suffix',
};

type ExtractAudioState = 'ready' | 'prep' | 'playing' | 'paused_mid' | 'locked';

export function OetConsultationListeningStudio({
  lessonId,
  studio,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: OetConsultationListeningStudioProps) {
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const controllerRef = useRef<DialogueSequenceController | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evaluation, setEvaluation] =
    useState<OetListeningEvaluationResult | null>(null);

  const [audioStateByExtract, setAudioStateByExtract] = useState<
    Record<string, ExtractAudioState>
  >(() => {
    const map: Record<string, ExtractAudioState> = {};
    for (const ex of studio.extracts) {
      map[ex.id] = 'ready';
    }
    return map;
  });

  const [prepCountdownByExtract, setPrepCountdownByExtract] = useState<
    Record<string, number>
  >(() => {
    const map: Record<string, number> = {};
    for (const ex of studio.extracts) {
      map[ex.id] = ex.prepSeconds;
    }
    return map;
  });

  const [activePlayingExtractId, setActivePlayingExtractId] = useState<
    string | null
  >(null);
  const [activeTurnProgress, setActiveTurnProgress] = useState<{
    extractId: string;
    turnIndex: number;
    totalTurns: number;
  } | null>(null);
  const [endCheckSecondsLeft, setEndCheckSecondsLeft] = useState<number | null>(
    null
  );

  const supportsEndCheckPhase =
    studio.extracts.length >= 2 || studio.questions.length >= 12;

  useEffect(() => {
    if (endCheckSecondsLeft === null || endCheckSecondsLeft <= 0 || evaluation) {
      return;
    }
    const id = window.setInterval(() => {
      setEndCheckSecondsLeft((prev) =>
        prev === null ? null : prev > 0 ? prev - 1 : 0
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [endCheckSecondsLeft, evaluation]);

  useEffect(() => {
    return () => {
      controllerRef.current?.stop();
      stopSpeechPlayback();
    };
  }, []);

  // Pre-listening reading pause countdown timers
  useEffect(() => {
    const activePrepIds = Object.entries(audioStateByExtract)
      .filter(([, st]) => st === 'prep')
      .map(([id]) => id);
    if (activePrepIds.length === 0) return;

    const timer = window.setInterval(() => {
      setPrepCountdownByExtract((prev) => {
        const next = { ...prev };
        for (const id of activePrepIds) {
          const cur = prev[id] ?? 0;
          if (cur > 1) {
            next[id] = cur - 1;
          } else {
            next[id] = 0;
            const extract = studio.extracts.find((ex) => ex.id === id);
            if (extract) {
              window.setTimeout(() => beginExtractAudio(extract), 0);
            }
          }
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioStateByExtract, studio.extracts]);

  const totalQuestions = studio.questions.length;
  const answeredCount = useMemo(
    () =>
      studio.questions.filter((q) => (answers[q.id] ?? '').trim().length > 0)
        .length,
    [studio.questions, answers]
  );

  function beginExtractAudio(extract: OetListeningExtract) {
    const currentStatus = audioStateByExtract[extract.id];
    if (currentStatus === 'locked' && !evaluation) {
      return;
    }

    controllerRef.current?.stop();
    stopSpeechPlayback();

    const voices = assignClinicalVoicesForExtract(extract.turns);
    const lines = extract.turns.map((t) => t.text);

    setActivePlayingExtractId(extract.id);
    setAudioStateByExtract((prev) => ({ ...prev, [extract.id]: 'playing' }));
    setActiveTurnProgress({
      extractId: extract.id,
      turnIndex: 0,
      totalTurns: extract.turns.length,
    });

    const controller = playDialogueSequence(lines, {
      rate: 0.95,
      pauseMs: 320,
      voices,
      onLineStart: (idx) => {
        setActiveTurnProgress({
          extractId: extract.id,
          turnIndex: idx,
          totalTurns: extract.turns.length,
        });
      },
      onComplete: () => {
        controllerRef.current = null;
        setActivePlayingExtractId(null);
        setActiveTurnProgress(null);
        setAudioStateByExtract((prev) => ({
          ...prev,
          [extract.id]: 'locked',
        }));
      },
      onError: () => {
        controllerRef.current = null;
        setActivePlayingExtractId(null);
        setActiveTurnProgress(null);
        setAudioStateByExtract((prev) => ({
          ...prev,
          [extract.id]: 'paused_mid',
        }));
        showToast(
          'Audio playback interrupted — click Resume Once to finish this extract.',
          'warn'
        );
      },
    });

    if (!controller) {
      setActivePlayingExtractId(null);
      setActiveTurnProgress(null);
      setAudioStateByExtract((prev) => ({ ...prev, [extract.id]: 'ready' }));
      showToast(
        'Browser speech audio is unavailable in this environment.',
        'warn'
      );
      return;
    }

    controllerRef.current = controller;
  }

  function handleStartPrepCountdown(extract: OetListeningExtract) {
    setPrepCountdownByExtract((prev) => ({
      ...prev,
      [extract.id]: extract.prepSeconds,
    }));
    setAudioStateByExtract((prev) => ({ ...prev, [extract.id]: 'prep' }));
  }

  function handleStopAudio(extractId: string) {
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopSpeechPlayback();
    setActivePlayingExtractId(null);
    setActiveTurnProgress(null);
    setAudioStateByExtract((prev) => ({
      ...prev,
      [extractId]: 'paused_mid',
    }));
  }

  function handleSubmitListening() {
    controllerRef.current?.stop();
    stopSpeechPlayback();
    setActivePlayingExtractId(null);
    setActiveTurnProgress(null);
    setEndCheckSecondsLeft(null);

    startTransition(async () => {
      const res = await submitOetReceptiveMasteryAction({
        lessonId,
        studioKind: 'listening',
        answers,
      });
      if (
        !res.ok ||
        !res.evaluation ||
        res.evaluation.studioKind !== 'listening'
      ) {
        showToast(
          res.error ?? 'Could not evaluate Listening consultation.',
          'warn'
        );
        return;
      }

      setEvaluation(res.evaluation);
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Listening passed (${res.evaluation.scorePct}% · Est. ${res.evaluation.estimatedScaledScore} ${res.evaluation.estimatedGrade})`
          : `Score ${res.evaluation.scorePct}% — inspect the unlocked clinical transcript and 6-bucket spelling report below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  }

  function handleResetRetry() {
    controllerRef.current?.stop();
    stopSpeechPlayback();
    setAnswers({});
    setEvaluation(null);
    setActivePlayingExtractId(null);
    setActiveTurnProgress(null);
    setEndCheckSecondsLeft(null);
    const resetStates: Record<string, ExtractAudioState> = {};
    const resetPrep: Record<string, number> = {};
    for (const ex of studio.extracts) {
      resetStates[ex.id] = 'ready';
      resetPrep[ex.id] = ex.prepSeconds;
    }
    setAudioStateByExtract(resetStates);
    setPrepCountdownByExtract(resetPrep);
  }

  return (
    <section className="oet-stage-panel" data-tour="oet-stage-workspace">
      <div className="oet-reading-cmd-bar">
        <div className="oet-reading-cmd-left">
          <h2 className="oet-stage-heading">
            Stage 4 · Clinical Listening Studio — {studio.title}
          </h2>
          <p className="oet-module-subtitle">{studio.instructions}</p>
        </div>

        <div className="oet-reading-cmd-pills">
          <span className="oet-cutoff-chip is-gold">
            <Lock size={13} aria-hidden="true" />
            <span>ONCE ONLY Exam Audio Lock</span>
          </span>
          <span className="oet-cutoff-chip mono">
            Answered {answeredCount} / {totalQuestions}
          </span>
          {supportsEndCheckPhase && !evaluation ? (
            endCheckSecondsLeft === null ? (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => setEndCheckSecondsLeft(120)}
              >
                <Clock size={13} aria-hidden="true" />
                <span>Start 2:00 End-of-Paper Check</span>
              </button>
            ) : (
              <span
                className={`oet-timer-pill mono${endCheckSecondsLeft <= 20 ? ' is-urgent' : ''}`}
              >
                <Clock size={14} aria-hidden="true" />
                <span>
                  {endCheckSecondsLeft === 0
                    ? '2:00 Check Complete — Submit Now'
                    : `Answer Check: ${Math.floor(endCheckSecondsLeft / 60)}:${String(endCheckSecondsLeft % 60).padStart(2, '0')}`}
                </span>
              </span>
            )
          ) : null}
        </div>
      </div>

      {/* Post-Evaluation Listening Scorecard & 6-Bucket Spelling Report */}
      {evaluation ? (
        <div
          className={`oet-verdict-banner${evaluation.passed ? '' : ' is-fail'}`}
          role="status"
        >
          <div className="oet-verdict-headline">
            {evaluation.passed ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} aria-hidden="true" />
            )}
            <span>
              Listening Score: {evaluation.score}/{evaluation.total} (
              {evaluation.scorePct}%) · Est. {evaluation.estimatedScaledScore}{' '}
              (Grade {evaluation.estimatedGrade})
            </span>
          </div>

          <div className="oet-cutoff-pills">
            <span
              className={`oet-cutoff-chip${evaluation.gmc350Ready ? '' : ' is-gold'}`}
            >
              {evaluation.gmc350Ready
                ? 'GMC / AHPRA 350+ Ready ✓'
                : 'Target: 350+ Listening'}
            </span>
            {evaluation.latchedDistractorCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {evaluation.latchedDistractorCount} Pre-Correction Latch
                (EG-OET-11)
              </span>
            ) : null}
            {evaluation.negativePolarityTrapCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {evaluation.negativePolarityTrapCount} Negative-Polarity
                Reversal Trap
              </span>
            ) : null}
            {evaluation.spellingSlipCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {evaluation.spellingSlipCount} Clinical Spelling Slip
              </span>
            ) : null}
            {Object.entries(evaluation.bucketBreakdown).map(
              ([bucket, count]) => (
                <span key={bucket} className="oet-spelling-bucket-chip">
                  {SPELLING_BUCKET_LABELS[bucket as OetClinicalSpellingBucket]}:{' '}
                  {count}
                </span>
              )
            )}
          </div>
        </div>
      ) : null}

      {/* Per-Extract Audio Control + Questions */}
      {studio.extracts.map((extract) => {
        const audioStatus = audioStateByExtract[extract.id] ?? 'ready';
        const prepLeft = prepCountdownByExtract[extract.id] ?? extract.prepSeconds;
        const isPlayingThis = activePlayingExtractId === extract.id;
        const isLocked = audioStatus === 'locked' && !evaluation;
        const extractQuestions = studio.questions.filter(
          (q) => q.extractId === extract.id
        );
        const partAGaps = extractQuestions.filter(
          (q) => q.kind === 'part_a_note_gap'
        );
        const partBCMcqs = extractQuestions.filter(
          (q) => q.kind === 'part_bc_mcq'
        );
        const extractVoices = assignClinicalVoicesForExtract(extract.turns);

        // Group Part A gaps by clinical sectionHeading
        const groupedSections: Array<{
          heading: string;
          items: typeof partAGaps;
        }> = [];
        for (const gap of partAGaps) {
          const existing = groupedSections.find(
            (sec) => sec.heading === gap.sectionHeading
          );
          if (existing) {
            existing.items.push(gap);
          } else {
            groupedSections.push({ heading: gap.sectionHeading, items: [gap] });
          }
        }

        return (
          <div key={extract.id} className="oet-listening-extract-card">
            <div className="oet-audio-lock-bar">
              <div>
                <div className="oet-module-eyebrow">
                  <span className="oet-module-code-pill">
                    PART {extract.part}
                  </span>
                  <span className="oet-scope-pill">
                    <Headphones size={12} aria-hidden="true" />{' '}
                    {extract.clinicalSettingLabel}
                  </span>
                  <span className="oet-scope-pill mono">
                    {extract.prepSeconds}s Official Pre-Read
                  </span>
                </div>
                <div className="oet-doc-title" style={{ marginTop: '6px' }}>
                  {extract.title}
                </div>
              </div>

              <div className="oet-audio-controls-row">
                {audioStatus === 'ready' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      disabled={activePlayingExtractId !== null}
                      onClick={() => handleStartPrepCountdown(extract)}
                    >
                      <Clock size={14} aria-hidden="true" />
                      <span>Start {extract.prepSeconds}s Pre-Read</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={activePlayingExtractId !== null}
                      onClick={() => beginExtractAudio(extract)}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>Begin Audio Now</span>
                    </button>
                  </>
                ) : null}

                {audioStatus === 'prep' ? (
                  <>
                    <span className="oet-timer-pill mono">
                      <Clock size={14} aria-hidden="true" />
                      <span>Pre-Read: {prepLeft}s</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => beginExtractAudio(extract)}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>Begin Audio Now</span>
                    </button>
                  </>
                ) : null}

                {isPlayingThis ? (
                  <>
                    <span className="oet-cutoff-chip is-gold mono">
                      <Volume2 size={14} aria-hidden="true" />
                      <span>
                        Turn{' '}
                        {activeTurnProgress?.extractId === extract.id
                          ? activeTurnProgress.turnIndex + 1
                          : 1}{' '}
                        of {extract.turns.length} · Audio Playing
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() => handleStopAudio(extract.id)}
                    >
                      <Square size={13} aria-hidden="true" />
                      <span>Stop Audio</span>
                    </button>
                  </>
                ) : null}

                {audioStatus === 'paused_mid' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={activePlayingExtractId !== null}
                    onClick={() => beginExtractAudio(extract)}
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>Resume Audio Once</span>
                  </button>
                ) : null}

                {isLocked ? (
                  <span className="oet-cutoff-chip is-alert">
                    <Lock size={13} aria-hidden="true" />
                    <span>Audio Played Once (Exam Lock)</span>
                  </span>
                ) : null}
              </div>
            </div>

            {/* Part A Consultation Case-Note Card */}
            {groupedSections.length > 0 ? (
              <div className="oet-gap-note-card">
                <div className="oet-module-eyebrow">
                  <span className="oet-cutoff-chip">
                    Clinical Consultation Case Notes (UK &amp; US Medical
                    Spelling Accepted)
                  </span>
                </div>

                {groupedSections.map((sec) => (
                  <div key={sec.heading} className="oet-gap-note-section">
                    <div className="oet-gap-section-heading">{sec.heading}</div>
                    {sec.items.map((gap) => {
                      const val = answers[gap.id] ?? '';
                      const wc = countOetWords(val);
                      const overLimit = wc > gap.maxWords;
                      const graded = evaluation?.itemResults[gap.id];
                      return (
                        <div key={gap.id} className="oet-gap-note-row">
                          <div className="oet-gap-sentence-line">
                            <span className="oet-scope-pill mono">
                              Q{gap.questionNumber}
                            </span>{' '}
                            <span>{gap.notePrefix} </span>
                            <input
                              type="text"
                              aria-label={`Listening Part A Question ${gap.questionNumber}`}
                              className="oet-inline-gap-input"
                              placeholder={`max ${gap.maxWords}w`}
                              value={val}
                              disabled={Boolean(evaluation)}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [gap.id]: e.target.value,
                                }))
                              }
                            />
                            <span> {gap.noteSuffix}</span>
                            <span
                              className={`oet-cutoff-chip mono${overLimit ? ' is-alert' : ''}`}
                              style={{ marginLeft: '8px' }}
                            >
                              {wc}/{gap.maxWords}w
                            </span>
                          </div>

                          {graded ? (
                            <div className="oet-graded-feedback-box">
                              <div className="oet-cutoff-pills">
                                <span
                                  className={`oet-cutoff-chip${graded.isCorrect ? '' : ' is-alert'}`}
                                >
                                  {graded.isCorrect ? 'Correct ✓' : 'Missed'}
                                </span>
                                {graded.acceptedCommonwealthVariant ? (
                                  <span className="oet-cutoff-chip">
                                    UK/US Commonwealth Equivalent Accepted ✓
                                  </span>
                                ) : null}
                                {graded.latchedPreCorrectionDistractor ? (
                                  <span className="oet-cutoff-chip is-alert">
                                    Pre-Correction Distractor Latch (EG-OET-11)
                                  </span>
                                ) : null}
                                {graded.latchedNegativePolarityTrap ? (
                                  <span className="oet-cutoff-chip is-alert">
                                    Negative-Polarity Reversal Trap
                                  </span>
                                ) : null}
                                {graded.colloquialCueHeard ? (
                                  <span className="oet-colloquial-cue-chip">
                                    Colloquial Idiom Heard: “
                                    {graded.colloquialCueHeard}”
                                  </span>
                                ) : null}
                                {graded.spellingSlipBucket ? (
                                  <span className="oet-spelling-bucket-chip">
                                    Spelling Slip:{' '}
                                    {
                                      SPELLING_BUCKET_LABELS[
                                        graded.spellingSlipBucket
                                      ]
                                    }
                                  </span>
                                ) : null}
                                {!graded.isCorrect ? (
                                  <span className="oet-cutoff-chip is-gold">
                                    Expected: {graded.expectedPrimaryAnswer}
                                  </span>
                                ) : null}
                              </div>
                              {graded.latchedNegativePolarityTrap &&
                              graded.negativePolarityTrap ? (
                                <div
                                  className="oet-override-alert-box"
                                  role="note"
                                >
                                  <strong>
                                    Negative-Polarity Reversal Trap:
                                  </strong>{' '}
                                  The speaker explicitly negated or ruled out “
                                  {graded.negativePolarityTrap}” during the
                                  consultation. Always track negation cues
                                  (“never”, “denies”, “stopped”, “ruled out”)
                                  before writing a gap answer.
                                </div>
                              ) : null}
                              <p className="oet-module-subtitle">
                                {graded.explanation}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : null}

            {/* Part B & Part C 3-Option Clinical MCQs */}
            {partBCMcqs.map((q) => {
              const val = answers[q.id] ?? '';
              const graded = evaluation?.itemResults[q.id];
              return (
                <div key={q.id} className="oet-triage-item">
                  <div className="oet-module-eyebrow">
                    <span className="oet-scope-pill mono">
                      Q{q.questionNumber}
                    </span>
                    <span className="oet-scope-pill">
                      Part {q.part} · 3 Options (A/B/C)
                    </span>
                  </div>
                  <p className="oet-quote-text">{q.stem}</p>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    {q.options.map((opt, idx) => {
                      const isSelected = val === opt;
                      const stateClass = graded
                        ? opt === q.correctAnswer
                          ? ' is-correct'
                          : isSelected
                            ? ' is-wrong'
                            : ''
                        : isSelected
                          ? ' is-selected'
                          : '';
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(evaluation)}
                          className={`oet-option-btn${stateClass}`}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                        >
                          <strong className="mono">
                            {OPTION_LETTERS[idx]}.
                          </strong>{' '}
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {graded ? (
                    <div className="oet-graded-feedback-box">
                      <p className="oet-module-subtitle">
                        <strong>Explanation:</strong> {graded.explanation}
                      </p>
                      {graded.distractorTrapNote ? (
                        <p
                          className="oet-module-subtitle"
                          style={{ color: '#78350F', fontWeight: 600 }}
                        >
                          <strong>Distractor Note:</strong>{' '}
                          {graded.distractorTrapNote}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {/* Post-Submit Interactive Transcript & Per-Turn Replay */}
            {evaluation ? (
              <details className="oet-bridges-drawer" open>
                <summary>
                  Unlocked Clinical Review Transcript ({extract.turns.length}{' '}
                  Turns — Click Any Turn to Replay)
                </summary>
                <div className="oet-transcript-list">
                  {extract.turns.map((turn, tIdx) => (
                    <div key={tIdx} className="oet-transcript-turn">
                      <div className="oet-dossier-term-row">
                        <div className="oet-module-eyebrow">
                          <span className="oet-module-code-pill">
                            {turn.speaker}
                          </span>
                          <span className="oet-scope-pill">
                            {turn.roleLabel} ·{' '}
                            {turn.gender === 'female' ? 'Female' : 'Male'} Voice
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() =>
                            speakEnglishText(
                              turn.text,
                              0.95,
                              extractVoices[tIdx] ?? 'diana'
                            )
                          }
                        >
                          <Volume2 size={13} aria-hidden="true" />
                          <span>Replay Turn</span>
                        </button>
                      </div>
                      <p className="oet-doc-paragraph">{turn.text}</p>
                    </div>
                  ))}
                </div>
              </details>
            ) : null}
          </div>
        );
      })}

      <div className="oet-stage-footer">
        <button
          type="button"
          className="btn btn-outline-teal"
          onClick={onBackToTriage}
        >
          ← Back to Triage Sprint
        </button>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {!evaluation ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isPending || answeredCount === 0}
              onClick={handleSubmitListening}
            >
              <span>Evaluate Listening &amp; Unlock Transcript</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline-teal"
                onClick={handleResetRetry}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset &amp; Retry Listening</span>
              </button>
              {evaluation.passed ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onProceedToRecall}
                >
                  <span>Proceed to Genome Recall →</span>
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
