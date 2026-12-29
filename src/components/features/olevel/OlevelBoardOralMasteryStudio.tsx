'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  MessageSquare,
  Mic,
  Play,
  Send,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { NetworkedCoopRoomBar } from '@/components/features/speaking/NetworkedCoopRoomBar';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  advanceOlevelOralExaminerState,
  buildDeterministicOlevelOralFollowUp,
  createInitialOlevelOralState,
  detectUrduTranslationCalques,
} from '@/lib/olevel/board-oral-evaluator';
import { detectConsecutiveContentWordLifts } from '@/lib/olevel/paper1-reading-evaluator';
import { permuteOlevelMcqOptions } from '@/lib/olevel/recall-scheduler';
import {
  playDialogueSequence,
  speakEnglishText,
  stopSpeechPlayback,
} from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OlevelBoardOralEvaluationResult,
  OlevelBoardOralStudioSpec,
  OlevelBoardOralSubmissionPayload,
  OlevelOralDiscourseMove,
  OlevelOralExaminerState,
} from '@/types/olevel';

interface OlevelBoardOralMasteryStudioProps {
  spec: OlevelBoardOralStudioSpec;
  isSubmitting: boolean;
  evaluation: OlevelBoardOralEvaluationResult | null;
  stageCompleted: boolean;
  onSubmitBoardOral: (payload: OlevelBoardOralSubmissionPayload) => void;
  onProceedToStage5: () => void;
}

interface OralMessageItem {
  id: string;
  role: 'examiner' | 'candidate';
  text: string;
  durationSec?: number;
  source?: 'groq' | 'deterministic_fallback' | 'peer';
}

type VivaInteractionMode = 'ai_examiner' | 'same_pc_viva' | 'two_laptop_pair';

const MOVE_PILLS: ReadonlyArray<{
  id: OlevelOralDiscourseMove;
  label: string;
}> = [
  { id: 'STRUCTURED_OPENING_CLAIM', label: '1. Opening Claim' },
  {
    id: 'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM',
    label: '2. Concrete Example',
  },
  {
    id: 'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE',
    label: '3. Nuanced Concession',
  },
];

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function OlevelBoardOralMasteryStudio({
  spec,
  isSubmitting,
  evaluation,
  stageCompleted,
  onSubmitBoardOral,
  onProceedToStage5,
}: OlevelBoardOralMasteryStudioProps) {
  // Mode A1 — 10-item SLO grammar
  const [sloAnswers, setSloAnswers] = useState<Record<string, string>>({});

  // Mode A2 — Stanza Reference & Paraphrase
  const [referenceText, setReferenceText] = useState('');
  const [paraphraseText, setParaphraseText] = useState('');
  const [showStanzaModel, setShowStanzaModel] = useState(false);

  // Mode B — Urdu-to-English Translation
  const [translationText, setTranslationText] = useState('');
  const [showClauseHelpers, setShowClauseHelpers] = useState(true);
  const [showTranslationModel, setShowTranslationModel] = useState(false);

  // Mode C — IGCSE 0510 Listening
  const [listeningAnswers, setListeningAnswers] = useState<
    Record<string, string>
  >({});
  const [activeTurnIdx, setActiveTurnIdx] = useState<number | null>(null);
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [showMaskedTranscript, setShowMaskedTranscript] = useState(false);
  const dialogueCtrlRef = useRef<{ stop: () => void } | null>(null);

  // Mode D — Oral Endorsement & 2-Up Viva
  const [vivaMode, setVivaMode] = useState<VivaInteractionMode>('ai_examiner');
  const [oralState, setOralState] = useState<OlevelOralExaminerState>(() =>
    createInitialOlevelOralState()
  );
  const [messages, setMessages] = useState<OralMessageItem[]>(() =>
    spec.oralSpec
      ? [
          {
            id: 'examiner-opening',
            role: 'examiner',
            text: spec.oralSpec.openingExaminerQuestion,
          },
        ]
      : []
  );
  const [oralDraft, setOralDraft] = useState('');
  const [lastDraftDurationSec, setLastDraftDurationSec] = useState<
    number | undefined
  >(undefined);
  const [peerFollowUpInput, setPeerFollowUpInput] = useState('');
  const [peerChecklistIds, setPeerChecklistIds] = useState<string[]>([]);
  const [showOralModel, setShowOralModel] = useState(false);
  const [isSendingTurn, setIsSendingTurn] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  const canRevealModel = Boolean(evaluation !== null || stageCompleted);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      setIsPlayingTrack(false);
      setActiveTurnIdx(null);
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsub();
      dialogueCtrlRef.current?.stop();
      dialogueCtrlRef.current = null;
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const liveStanzaLifts = useMemo(() => {
    if (!spec.stanzaSpec || !paraphraseText.trim()) return [];
    return detectConsecutiveContentWordLifts(
      paraphraseText,
      spec.stanzaSpec.stanzaLines.join(' '),
      4
    );
  }, [spec.stanzaSpec, paraphraseText]);

  const liveTranslationCalques = useMemo(() => {
    if (!spec.translationSpec || !translationText.trim()) return [];
    return detectUrduTranslationCalques(translationText);
  }, [spec.translationSpec, translationText]);

  const candidateTurns = useMemo(
    () =>
      messages
        .filter((m) => m.role === 'candidate')
        .map((m) => ({
          text: m.text,
          durationSec: m.durationSec,
        })),
    [messages]
  );

  function handlePlayListeningTrack(rate: number) {
    if (!spec.listeningSpec) return;
    dialogueCtrlRef.current?.stop();
    const lines = spec.listeningSpec.turns.map((t) => t.text);
    const speakers = spec.listeningSpec.turns.map((t) => t.speaker);
    setIsPlayingTrack(true);
    setActiveTurnIdx(0);
    const ctrl = playDialogueSequence(lines, {
      rate,
      pauseMs: 360,
      speakers,
      onLineStart: (idx) => setActiveTurnIdx(idx),
      onComplete: () => {
        setIsPlayingTrack(false);
        setActiveTurnIdx(null);
      },
      onError: () => {
        setIsPlayingTrack(false);
        setActiveTurnIdx(null);
      },
    });
    dialogueCtrlRef.current = ctrl;
    if (!ctrl) {
      setIsPlayingTrack(false);
      setActiveTurnIdx(null);
    }
  }

  function handleStopListeningTrack() {
    dialogueCtrlRef.current?.stop();
    dialogueCtrlRef.current = null;
    stopSpeechPlayback();
    setIsPlayingTrack(false);
    setActiveTurnIdx(null);
  }

  async function handleToggleOralRecording() {
    stopSpeechPlayback();
    setAudioError(null);
    if (isRecording) {
      setIsRecording(false);
      try {
        const recorded = await recorderRef.current?.stop();
        if (!recorded || recorded.blob.size === 0) return;
        setIsTranscribing(true);
        const controller = new AbortController();
        const tid = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_UPLOAD_TIMEOUT_MS
        );
        try {
          const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
          const file = new File([recorded.blob], `olevel-oral-turn.${ext}`, {
            type: recorded.mimeType || 'audio/webm',
          });
          const fd = new FormData();
          fd.append('audio', file);
          fd.append('clientDurationSec', String(recorded.durationSec));
          const res = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: fd,
            signal: controller.signal,
          });
          if (!res.ok) {
            const resolved = resolveApiClientError({
              status: res.status,
              retryAfterHeader: res.headers.get('Retry-After'),
              payloadError: null,
              fallbackMessage:
                'Speech transcription unavailable — type your turn in the Quiet-Lab box below.',
            });
            setAudioError(resolved.message);
            return;
          }
          const data = (await res.json()) as {
            transcript?: string;
            durationSec?: number;
          };
          const clean = (data.transcript ?? '').trim();
          if (clean) {
            setOralDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${clean}` : clean
            );
            setLastDraftDurationSec(
              typeof data.durationSec === 'number'
                ? data.durationSec
                : recorded.durationSec
            );
          }
        } catch (err) {
          setAudioError(
            resolveNetworkCatchError(
              err,
              'Audio upload interrupted — continue typing your spoken turn below.'
            )
          );
        } finally {
          window.clearTimeout(tid);
          setIsTranscribing(false);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    try {
      const rec = createAudioRecorder();
      recorderRef.current = rec;
      await rec.start();
      setIsRecording(true);
    } catch (err) {
      setAudioError(mapAudioError(err));
    }
  }

  async function handleSendOralTurn() {
    if (!spec.oralSpec) return;
    const trimmed = oralDraft.trim();
    if (trimmed.length < 6) return;

    const candidateMsg: OralMessageItem = {
      id: `cand-${Date.now()}`,
      role: 'candidate',
      text: trimmed,
      durationSec: lastDraftDurationSec,
    };
    setMessages((prev) => [...prev, candidateMsg]);
    setOralDraft('');
    setLastDraftDurationSec(undefined);

    // Same-PC 2-Student Viva: update deterministic move tracker locally without forcing AI probe
    if (vivaMode === 'same_pc_viva') {
      const localStep = advanceOlevelOralExaminerState({
        prevState: oralState,
        candidateTranscript: trimmed,
        durationSec: lastDraftDurationSec,
      });
      setOralState(localStep.nextState);
      return;
    }

    setIsSendingTurn(true);
    setAudioError(null);
    try {
      const res = await fetch('/api/olevel/examiner-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: spec.oralSpec.topicTitle,
          candidateTranscript: trimmed,
          durationSec: lastDraftDurationSec,
          state: oralState,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          examinerLine: string;
          nextState: OlevelOralExaminerState;
          source?: 'groq' | 'deterministic_fallback';
        };
        setOralState(data.nextState);
        setMessages((prev) => [
          ...prev,
          {
            id: `exam-${Date.now()}`,
            role: 'examiner',
            text: data.examinerLine,
            source: data.source ?? 'groq',
          },
        ]);
        return;
      }
    } catch {
      // Deterministic client-side failover below guarantees zero dead-ends
    } finally {
      setIsSendingTurn(false);
    }

    const fallbackStep = advanceOlevelOralExaminerState({
      prevState: oralState,
      candidateTranscript: trimmed,
      durationSec: lastDraftDurationSec,
    });
    const followUp = buildDeterministicOlevelOralFollowUp({
      state: fallbackStep.nextState,
      lastDelta: fallbackStep.delta,
      topicTitle: spec.oralSpec.topicTitle,
    });
    setOralState(fallbackStep.nextState);
    setMessages((prev) => [
      ...prev,
      {
        id: `exam-fb-${Date.now()}`,
        role: 'examiner',
        text: followUp.examinerLine,
        source: 'deterministic_fallback',
      },
    ]);
  }

  function handleAddPeerExaminerProbe() {
    const clean = peerFollowUpInput.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `peer-${Date.now()}`,
        role: 'examiner',
        text: clean,
        source: 'peer',
      },
    ]);
    setPeerFollowUpInput('');
  }

  function handleTogglePeerCheck(id: string) {
    setPeerChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const renderEvaluationBanner = () => {
    if (!evaluation) return null;
    return (
      <div
        className={`olevel-verdict-banner${evaluation.passed ? '' : ' is-gap'}`}
        role="status"
      >
        <div className="olevel-verdict-head">
          <span>
            Score: {evaluation.marksAwarded}/{evaluation.maxMarks} (
            {evaluation.overallPct}% · {evaluation.estimatedGradeLabel})
          </span>
          <span>
            {evaluation.passed
              ? 'Stage 4 Mastery Gate Passed ✓'
              : 'Repair findings below to unlock Stage 5'}
          </span>
        </div>

        {evaluation.criticalBlockers.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {evaluation.criticalBlockers.map((blocker) => (
              <div key={blocker} className="olevel-finding-card">
                <AlertTriangle size={13} aria-hidden="true" /> {blocker}
              </div>
            ))}
          </div>
        ) : null}

        {evaluation.findings.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {evaluation.findings.slice(0, 6).map((f) => (
              <div
                key={`${f.genomeId}-${f.label}`}
                className={`olevel-finding-card${f.severity === 'medium' ? ' is-medium' : ''}`}
              >
                <strong>
                  [{f.genomeId}] {f.label}:
                </strong>{' '}
                {f.detail}
              </div>
            ))}
          </div>
        ) : null}

        {evaluation.oralBreakdown ? (
          <div className="olevel-module-eyebrow">
            <span className="olevel-policy-chip mono">
              Structure: {evaluation.oralBreakdown.structureDevelopmentMarks}/10
            </span>
            <span className="olevel-policy-chip mono">
              Vocab &amp; Register: {evaluation.oralBreakdown.vocabRegisterMarks}
              /10
            </span>
            <span className="olevel-policy-chip mono">
              Responsiveness:{' '}
              {evaluation.oralBreakdown.interactiveResponsivenessMarks}/10
            </span>
            <span className="olevel-policy-chip mono">
              Prosody &amp; Flow: {evaluation.oralBreakdown.prosodyFlowMarks}/10
            </span>
          </div>
        ) : null}
      </div>
    );
  };

  /* ==========================================================================
   * MODE A1: FBISE SLO 10-Item Cognitive Grammar Gauntlet (ob6-l1)
   * ======================================================================== */
  if (
    spec.mode === 'fbise_slo_grammar_and_stanza' &&
    spec.sloGrammarQuestions &&
    spec.sloGrammarQuestions.length > 0
  ) {
    const answeredCount = spec.sloGrammarQuestions.filter((q) =>
      Boolean(sloAnswers[q.id])
    ).length;
    const breakdownById = new Map(
      (evaluation?.sloBreakdown ?? []).map((b) => [b.id, b])
    );

    return (
      <section className="olevel-stage-panel">
        <div className="olevel-guided-path-row">
          <div>
            <span className="olevel-policy-chip is-gold">
              {spec.examConditionLabel}
            </span>
            <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
              Stage 4 · {spec.studioLabel}
            </h2>
          </div>
          <span className="olevel-policy-chip mono">
            Answered: {answeredCount}/{spec.sloGrammarQuestions.length}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {spec.sloGrammarQuestions.map((q) => {
            const chosen = sloAnswers[q.id];
            const graded = breakdownById.get(q.id);
            return (
              <div key={q.id} className="olevel-stimulus-card">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-policy-chip mono">
                    Q{q.orderIndex}
                  </span>
                  <span className="olevel-policy-chip is-gold">
                    {q.cognitiveLevel}
                  </span>
                  <span className="olevel-policy-chip">{q.skillTag}</span>
                </div>
                <p
                  className="olevel-card-summary"
                  style={{ color: '#0F172A', fontWeight: 600 }}
                >
                  “{q.sentenceStem}”
                </p>
                <div className="olevel-card-title">{q.questionText}</div>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                >
                  {permuteOlevelMcqOptions(q.options, `bo-slo:${q.id}`).map(
                    (opt) => {
                      const isPicked = chosen === opt;
                    const isRight = opt === q.correctAnswer;
                    const stateClass = graded
                      ? isRight
                        ? ' is-correct'
                        : isPicked
                          ? ' is-wrong'
                          : ''
                      : isPicked
                        ? ' is-selected'
                        : '';
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`olevel-option-btn${stateClass}`}
                        onClick={() =>
                          setSloAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {graded ? (
                  <p
                    className="olevel-card-summary"
                    style={{ color: graded.correct ? '#064E3B' : '#991B1B' }}
                  >
                    <strong>{graded.correct ? 'Correct:' : 'Review:'}</strong>{' '}
                    {q.explanation}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {renderEvaluationBanner()}

        <div className="olevel-card-footer">
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              isSubmitting || answeredCount < spec.sloGrammarQuestions.length
            }
            onClick={() =>
              onSubmitBoardOral({
                mode: spec.mode,
                sloAnswers,
              })
            }
          >
            <span>
              {isSubmitting
                ? 'Grading SLO Gauntlet...'
                : 'Grade 10-Item SLO Grammar Gauntlet'}
            </span>
          </button>

          {stageCompleted || evaluation?.passed ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onProceedToStage5}
            >
              <span>Proceed to Stage 5: 90s Recall</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  /* ==========================================================================
   * MODE A2: Poetry Stanza Reference-to-Context & Paraphrase (ob6-l2)
   * ======================================================================== */
  if (spec.mode === 'fbise_slo_grammar_and_stanza' && spec.stanzaSpec) {
    const stanza = spec.stanzaSpec;
    return (
      <section className="olevel-stage-panel">
        <div className="olevel-guided-path-row">
          <div>
            <span className="olevel-policy-chip is-gold">
              {spec.examConditionLabel}
            </span>
            <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
              Stage 4 · {spec.studioLabel}
            </h2>
          </div>
          <div className="olevel-module-eyebrow">
            {!canRevealModel ? (
              <span className="olevel-model-lock-note">
                Submit your first graded attempt to unlock the Band 5 model
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canRevealModel}
              onClick={() => setShowStanzaModel((prev) => !prev)}
            >
              {showStanzaModel && canRevealModel ? (
                <EyeOff size={14} aria-hidden="true" />
              ) : (
                <Eye size={14} aria-hidden="true" />
              )}
              <span>
                {showStanzaModel && canRevealModel
                  ? 'Hide Band 5 Stanza Model'
                  : 'Inspect Band 5 Stanza Model'}
              </span>
            </button>
          </div>
        </div>

        <div className="olevel-board-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="olevel-stanza-box">
              <div className="olevel-module-eyebrow">
                <span className="olevel-box-label">{stanza.poemTitle}</span>
                <span className="olevel-policy-chip">{stanza.poetLabel}</span>
              </div>
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                {stanza.stanzaLines.map((line, idx) => (
                  <div key={line} className="olevel-stanza-line">
                    <span className="olevel-stanza-line-gutter mono">
                      {idx + 1}
                    </span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>

            {showStanzaModel && canRevealModel ? (
              <div className="olevel-shift-box">
                <span className="olevel-box-label">
                  Band 5 Reference &amp; Analytical Paraphrase Model
                </span>
                <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                  <strong>Reference &amp; Context:</strong>{' '}
                  {stanza.modelReferenceContext}
                </p>
                <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                  <strong>Analytical Paraphrase:</strong>{' '}
                  {stanza.modelAnalyticalParaphrase}
                </p>
              </div>
            ) : null}
          </div>

          <div className="olevel-board-workbench-pane">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="olevel-stanza-ref" className="olevel-box-label">
                Part 1 · Reference &amp; Situational Context (2 Marks)
              </label>
              <textarea
                id="olevel-stanza-ref"
                className="olevel-script-textarea"
                style={{ minHeight: '92px' }}
                placeholder="Name the poem title, poet, and immediate context in 2 clear sentences..."
                value={referenceText}
                onChange={(e) => setReferenceText(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div className="olevel-guided-path-row">
                <label
                  htmlFor="olevel-stanza-para"
                  className="olevel-box-label"
                >
                  Part 2 · Natural Prose Paraphrase &amp; Analytical Effect (4
                  Marks)
                </label>
                <span className="olevel-word-gauge mono">
                  {countWords(paraphraseText)} words
                </span>
              </div>
              <textarea
                id="olevel-stanza-para"
                className="olevel-script-textarea"
                style={{ minHeight: '150px' }}
                placeholder="Paraphrase the storm contrast, the mender's work, the absence of fame, and what the warm light symbolizes in smooth modern prose..."
                value={paraphraseText}
                onChange={(e) => setParaphraseText(e.target.value)}
              />
            </div>

            {liveStanzaLifts.length > 0 ? (
              <div className="olevel-finding-card">
                <AlertTriangle size={13} aria-hidden="true" />{' '}
                <strong>Own-Words Paraphrase Warning:</strong> Replace copied
                phrase “{liveStanzaLifts[0]}” with fresh prose.
              </div>
            ) : null}

            {renderEvaluationBanner()}

            <div className="olevel-card-footer">
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  isSubmitting ||
                  referenceText.trim().length < 15 ||
                  paraphraseText.trim().length < 30
                }
                onClick={() =>
                  onSubmitBoardOral({
                    mode: spec.mode,
                    referenceContextText: referenceText,
                    paraphraseAnalysisText: paraphraseText,
                  })
                }
              >
                <span>
                  {isSubmitting
                    ? 'Auditing Stanza Paraphrase...'
                    : 'Audit Reference & Paraphrase'}
                </span>
              </button>

              {stageCompleted || evaluation?.passed ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onProceedToStage5}
                >
                  <span>Proceed to Stage 5: 90s Recall</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ==========================================================================
   * MODE B: Idiomatic Urdu-to-English Passage Translation (ob6-l3)
   * ======================================================================== */
  if (spec.mode === 'urdu_to_english_translation' && spec.translationSpec) {
    const tr = spec.translationSpec;
    return (
      <section className="olevel-stage-panel">
        <div className="olevel-guided-path-row">
          <div>
            <span className="olevel-policy-chip is-gold">
              {spec.examConditionLabel}
            </span>
            <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
              Stage 4 · {spec.studioLabel}
            </h2>
          </div>
          <div className="olevel-module-eyebrow">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowClauseHelpers((prev) => !prev)}
            >
              <span>
                {showClauseHelpers ? 'Hide 5-Clause Guide' : 'Show 5-Clause Guide'}
              </span>
            </button>
            {!canRevealModel ? (
              <span className="olevel-model-lock-note">
                Submit your first translation to unlock the idiomatic model
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canRevealModel}
              onClick={() => setShowTranslationModel((prev) => !prev)}
            >
              {showTranslationModel && canRevealModel ? (
                <EyeOff size={14} aria-hidden="true" />
              ) : (
                <Eye size={14} aria-hidden="true" />
              )}
              <span>
                {showTranslationModel && canRevealModel
                  ? 'Hide Idiomatic Model'
                  : 'Inspect Idiomatic Model'}
              </span>
            </button>
          </div>
        </div>

        <div className="olevel-board-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="olevel-urdu-translation-card">
              <span className="olevel-box-label">{tr.passageTitle}</span>
              <p style={{ margin: '8px 0 0', textAlign: 'right' }}>
                <bdi
                  lang="ur"
                  dir="rtl"
                  className="olevel-urdu-translation-bdi"
                >
                  {tr.urduPassageFull}
                </bdi>
              </p>
            </div>

            <div className="olevel-shift-box">
              <span className="olevel-box-label">Tense Lock Guidance</span>
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {tr.tenseGuidance}
              </p>
            </div>

            {showClauseHelpers ? (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                {tr.clauseAnchors.map((cl) => (
                  <div key={cl.id} className="olevel-stimulus-card">
                    <span className="olevel-policy-chip mono">
                      Clause {cl.clauseNumber} of {tr.clauseAnchors.length}
                    </span>
                    <div style={{ textAlign: 'right', marginTop: '4px' }}>
                      <bdi
                        lang="ur"
                        dir="rtl"
                        className="olevel-urdu-translation-bdi"
                        style={{ fontSize: '15px' }}
                      >
                        {cl.urduClause}
                      </bdi>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {showTranslationModel && canRevealModel ? (
              <div className="olevel-shift-box">
                <span className="olevel-box-label">
                  Full-Credit Idiomatic English Reference (15/15)
                </span>
                <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                  {tr.modelEnglishTranslation}
                </p>
              </div>
            ) : null}
          </div>

          <div className="olevel-board-workbench-pane">
            <div className="olevel-guided-path-row">
              <label
                htmlFor="olevel-translation-editor"
                className="olevel-box-label"
              >
                Continuous English Translation Editor
              </label>
              <span className="olevel-word-gauge mono">
                {countWords(translationText)} words
              </span>
            </div>

            <textarea
              id="olevel-translation-editor"
              className="olevel-script-textarea"
              style={{ minHeight: '210px' }}
              placeholder="Translate all five Urdu clauses into smooth, natural past-tense English free of literal calques..."
              value={translationText}
              onChange={(e) => setTranslationText(e.target.value)}
            />

            {liveTranslationCalques.length > 0 ? (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                {liveTranslationCalques.map((hit) => (
                  <div key={hit.label} className="olevel-finding-card">
                    <AlertTriangle size={13} aria-hidden="true" />{' '}
                    <strong>Modern Register Alert (“{hit.label}”):</strong>{' '}
                    {hit.fix}
                  </div>
                ))}
              </div>
            ) : null}

            {evaluation?.translationBreakdown ? (
              <div className="olevel-stimulus-card">
                <span className="olevel-box-label">
                  Clause Coverage (
                  {evaluation.translationBreakdown.matchedClauseLabels.length}/
                  {tr.clauseAnchors.length})
                </span>
                <div className="olevel-module-eyebrow">
                  <span
                    className={`olevel-policy-chip${
                      evaluation.translationBreakdown.tenseLockPassed
                        ? ' is-gold'
                        : ''
                    }`}
                  >
                    Tense Lock:{' '}
                    {evaluation.translationBreakdown.tenseLockPassed
                      ? 'Locked Past ✓'
                      : 'Tense Drift Flagged'}
                  </span>
                </div>
                {evaluation.translationBreakdown.missedClauseLabels.length >
                0 ? (
                  <p className="olevel-card-summary" style={{ color: '#991B1B' }}>
                    <strong>Missing Clauses:</strong>{' '}
                    {evaluation.translationBreakdown.missedClauseLabels.join(
                      ' · '
                    )}
                  </p>
                ) : null}
              </div>
            ) : null}

            {renderEvaluationBanner()}

            <div className="olevel-card-footer">
              <button
                type="button"
                className="btn btn-primary"
                disabled={isSubmitting || translationText.trim().length < 30}
                onClick={() =>
                  onSubmitBoardOral({
                    mode: spec.mode,
                    englishTranslationText: translationText,
                  })
                }
              >
                <span>
                  {isSubmitting
                    ? 'Auditing Translation...'
                    : 'Grade Urdu-to-English Translation (/15)'}
                </span>
              </button>

              {stageCompleted || evaluation?.passed ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onProceedToStage5}
                >
                  <span>Proceed to Stage 5: 90s Recall</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ==========================================================================
   * MODE C: IGCSE 0510 Multi-Voice Listening Studio (ob6-l4)
   * ======================================================================== */
  if (spec.mode === 'igcse_0510_listening' && spec.listeningSpec) {
    const ls = spec.listeningSpec;
    const breakdownById = new Map(
      (evaluation?.listeningBreakdown ?? []).map((b) => [b.id, b])
    );

    return (
      <section className="olevel-stage-panel">
        <div className="olevel-guided-path-row">
          <div>
            <span className="olevel-policy-chip is-gold">
              {spec.examConditionLabel}
            </span>
            <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
              Stage 4 · {spec.studioLabel}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowMaskedTranscript((prev) => !prev)}
          >
            {showMaskedTranscript ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
            <span>
              {showMaskedTranscript
                ? 'Hide Quiet-Lab Transcript'
                : 'Quiet Lab PC (Inspect Masked Transcript)'}
            </span>
          </button>
        </div>

        <div className="olevel-listening-player">
          <div className="olevel-guided-path-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Headphones size={18} aria-hidden="true" />
              <span className="olevel-card-title">{ls.trackTitle}</span>
            </div>
            <div className="olevel-module-eyebrow">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handlePlayListeningTrack(1.0)}
              >
                <Play size={14} aria-hidden="true" />
                <span>Play 1.0x Natural</span>
              </button>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => handlePlayListeningTrack(0.85)}
              >
                <Volume2 size={14} aria-hidden="true" />
                <span>0.85x Calm</span>
              </button>
              {isPlayingTrack ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleStopListeningTrack}
                >
                  <Square size={14} aria-hidden="true" />
                  <span>Stop</span>
                </button>
              ) : null}
            </div>
          </div>

          <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
            {ls.scenarioIntro}
          </p>

          <div className="olevel-module-eyebrow">
            {ls.turns.map((t, idx) => (
              <span
                key={t.id}
                className={`olevel-speaker-turn-chip${
                  activeTurnIdx === idx ? ' is-speaking' : ''
                }`}
              >
                Turn {idx + 1}: {t.speaker} ({t.roleLabel})
              </span>
            ))}
          </div>

          {showMaskedTranscript ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginTop: '6px',
              }}
            >
              {ls.turns.map((t, idx) => (
                <div
                  key={t.id}
                  className="olevel-stimulus-card"
                  style={{
                    borderColor: activeTurnIdx === idx ? '#0F766E' : undefined,
                  }}
                >
                  <strong>
                    {t.speaker} ({t.roleLabel}):
                  </strong>{' '}
                  {t.text}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {ls.questions.map((q) => {
            const val = listeningAnswers[q.id] ?? '';
            const wc = countWords(val);
            const limit = q.maxWords ?? 3;
            const overLimit = q.questionType === 'gap_fill' && wc > limit;
            const graded = breakdownById.get(q.id);

            return (
              <div key={q.id} className="olevel-stimulus-card">
                <div className="olevel-guided-path-row">
                  <div className="olevel-module-eyebrow">
                    <span className="olevel-policy-chip mono">
                      Q{q.orderIndex}
                    </span>
                    <span className="olevel-policy-chip is-gold">
                      {q.trapBadge}
                    </span>
                  </div>
                  {q.questionType === 'gap_fill' ? (
                    <span
                      className={`olevel-word-gauge mono${
                        overLimit ? ' is-over-limit' : ''
                      }`}
                    >
                      {wc} / {limit} max words
                    </span>
                  ) : null}
                </div>

                <div className="olevel-card-title">{q.questionText}</div>

                {q.questionType === 'gap_fill' ? (
                  <>
                    <input
                      type="text"
                      className="olevel-sim-input"
                      aria-label={`Listening Q${q.orderIndex} answer`}
                      placeholder={`Write up to ${limit} exact words from the recording...`}
                      value={val}
                      onChange={(e) =>
                        setListeningAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                    />
                    {overLimit ? (
                      <div className="olevel-finding-card">
                        <AlertTriangle size={13} aria-hidden="true" />{' '}
                        <strong>Word-Limit Disqualification:</strong>{' '}
                        {wc} words exceeds the strict {limit}-word IGCSE 0510
                        ceiling (0 marks if submitted). Trim to {limit} words!
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    {permuteOlevelMcqOptions(
                      q.options ?? [],
                      `bo-listen:${q.id}`
                    ).map((opt) => {
                      const isPicked = val === opt;
                      const isRight = opt === q.correctAnswer;
                      const stateClass = graded
                        ? isRight
                          ? ' is-correct'
                          : isPicked
                            ? ' is-wrong'
                            : ''
                        : isPicked
                          ? ' is-selected'
                          : '';
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`olevel-option-btn${stateClass}`}
                          onClick={() =>
                            setListeningAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt,
                            }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {graded ? (
                  <p
                    className="olevel-card-summary"
                    style={{ color: graded.correct ? '#064E3B' : '#991B1B' }}
                  >
                    <strong>
                      {graded.correct
                        ? 'Correct ✓'
                        : graded.exceededWordLimit
                          ? '0 Marks (Over Word Limit):'
                          : graded.hitDistractorTrap
                            ? 'Self-Correction Trap Hit:'
                            : 'Review:'}
                    </strong>{' '}
                    {q.explanation}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {renderEvaluationBanner()}

        <div className="olevel-card-footer">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isSubmitting}
            onClick={() =>
              onSubmitBoardOral({
                mode: spec.mode,
                listeningAnswers,
              })
            }
          >
            <span>
              {isSubmitting
                ? 'Grading Listening Paper...'
                : 'Grade IGCSE 0510 Listening (/6)'}
            </span>
          </button>

          {stageCompleted || evaluation?.passed ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onProceedToStage5}
            >
              <span>Proceed to Stage 5: 90s Recall</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  /* ==========================================================================
   * MODE D: IGCSE 0510/0500 Oral Endorsement & 2-Up Classmate Viva (ob6-l5..l6)
   * ======================================================================== */
  const oral = spec.oralSpec;
  if (!oral) return null;

  return (
    <section className="olevel-stage-panel">
      <div className="olevel-guided-path-row">
        <div>
          <span className="olevel-policy-chip is-gold">
            {spec.examConditionLabel}
          </span>
          <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
            Stage 4 · {spec.studioLabel}
          </h2>
        </div>
        <div className="olevel-module-eyebrow">
          {!canRevealModel ? (
            <span className="olevel-model-lock-note">
              Submit your first graded viva to unlock the Grade 1 (High) model
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!canRevealModel}
            onClick={() => setShowOralModel((prev) => !prev)}
          >
            {showOralModel && canRevealModel ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
            <span>
              {showOralModel && canRevealModel
                ? 'Hide Grade 1 (High) Model'
                : 'Inspect Grade 1 (High) Model'}
            </span>
          </button>
        </div>
      </div>

      {/* 3-Mode Switcher on OB6-L6 (2-Up Co-Op Viva Lab) */}
      {oral.supportsCoopLab ? (
        <div
          className="olevel-coop-mode-tabs"
          role="tablist"
          aria-label="Oral viva rehearsal mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={vivaMode === 'ai_examiner'}
            className={`olevel-coop-tab${vivaMode === 'ai_examiner' ? ' is-active' : ''}`}
            onClick={() => setVivaMode('ai_examiner')}
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>1-on-1 AI Examiner</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={vivaMode === 'same_pc_viva'}
            className={`olevel-coop-tab${vivaMode === 'same_pc_viva' ? ' is-active' : ''}`}
            onClick={() => setVivaMode('same_pc_viva')}
          >
            <Users size={14} aria-hidden="true" />
            <span>Same-PC 2-Student Viva</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={vivaMode === 'two_laptop_pair'}
            className={`olevel-coop-tab${vivaMode === 'two_laptop_pair' ? ' is-active' : ''}`}
            onClick={() => setVivaMode('two_laptop_pair')}
          >
            <Users size={14} aria-hidden="true" />
            <span>2-Laptop Live Pair Code</span>
          </button>
        </div>
      ) : null}

      {/* Networked 2-Laptop Pair Room Bar when enabled */}
      {oral.supportsCoopLab && vivaMode === 'two_laptop_pair' ? (
        <NetworkedCoopRoomBar
          surface="career"
          topicId={oral.topicId}
          topicTitle={oral.topicTitle}
          taskCue={oral.candidateCardCue}
          hostRoleLabel="Candidate (2m Talk & Defense)"
          partnerRoleLabel="Peer Examiner (Socratic Probe)"
          draftTurnTranscript={oralDraft}
        />
      ) : null}

      <div className="olevel-board-split">
        {/* Left Column: Candidate Topic Card + 3-Move Progress + Peer Rubric */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="olevel-stimulus-card">
            <span className="olevel-box-label">
              Candidate 2-Minute Topic Card · {oral.topicTitle}
            </span>
            <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
              {oral.candidateCardCue}
            </p>
            <ul
              style={{
                margin: '6px 0 0',
                paddingLeft: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '13.5px',
                color: '#334155',
              }}
            >
              {oral.talkingPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </div>

          <div className="olevel-stimulus-card">
            <span className="olevel-box-label">
              Grade 1 (High) 3-Move Discourse Tracker
            </span>
            <div className="olevel-move-pill-row">
              {MOVE_PILLS.map((m) => {
                const unlocked = oralState.unlockedMoves.includes(m.id);
                return (
                  <span
                    key={m.id}
                    className={`olevel-move-pill${unlocked ? ' is-unlocked' : ''}`}
                  >
                    {unlocked ? (
                      <CheckCircle2 size={13} aria-hidden="true" />
                    ) : null}
                    <span>{m.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {oral.supportsCoopLab &&
          oral.peerRubricChecklist &&
          oral.peerRubricChecklist.length > 0 ? (
            <div className="olevel-stimulus-card">
              <span className="olevel-box-label">
                Classmate Peer Examiner Rubric Checklist (4 Criteria)
              </span>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  marginTop: '6px',
                }}
              >
                {oral.peerRubricChecklist.map((criterion, idx) => {
                  const id = String(idx);
                  const checked = peerChecklistIds.includes(id);
                  return (
                    <label key={criterion} className="olevel-peer-check-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleTogglePeerCheck(id)}
                      />
                      <span>{criterion}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          {showOralModel && canRevealModel ? (
            <div className="olevel-shift-box">
              <div className="olevel-guided-path-row">
                <span className="olevel-box-label">
                  Grade 1 (High) Spoken Defense Reference
                </span>
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={() =>
                    speakEnglishText(oral.modelGrade1HighResponse, 0.96)
                  }
                >
                  <Volume2 size={13} aria-hidden="true" />
                  <span>Hear Model</span>
                </button>
              </div>
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {oral.modelGrade1HighResponse}
              </p>
            </div>
          ) : null}
        </div>

        {/* Right Sticky Workbench: Live Conversation Stream + Mic / Quiet-Lab Turn Input */}
        <div className="olevel-board-workbench-pane">
          <div className="olevel-guided-path-row">
            <span className="olevel-box-label">
              {vivaMode === 'same_pc_viva'
                ? 'Same-PC Viva Transcript Log'
                : 'Live Socratic Examiner Exchange'}
            </span>
            <span className="olevel-policy-chip mono">
              Candidate Turns: {candidateTurns.length}
            </span>
          </div>

          <div className="olevel-oral-stream" aria-live="polite">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`olevel-oral-bubble ${
                  msg.role === 'examiner' ? 'is-examiner' : 'is-candidate'
                }`}
              >
                <div className="olevel-guided-path-row">
                  <span className="olevel-box-label">
                    {msg.role === 'examiner'
                      ? msg.source === 'peer'
                        ? 'Peer Examiner'
                        : 'IGCSE Examiner'
                      : 'Candidate Response'}
                  </span>
                  {msg.role === 'examiner' ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => speakEnglishText(msg.text, 0.95)}
                    >
                      <Volume2 size={12} aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                  ) : null}
                </div>
                <p
                  className="olevel-card-summary"
                  style={{ color: '#0F172A', marginTop: '4px' }}
                >
                  {msg.text}
                </p>
              </div>
            ))}
          </div>

          {vivaMode === 'same_pc_viva' ? (
            <div className="olevel-stimulus-card">
              <span className="olevel-box-label">
                Seat B · Peer Examiner Counter-Question
              </span>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <input
                  type="text"
                  className="olevel-sim-input"
                  aria-label="Peer examiner counter-question"
                  placeholder="Type a tough stakeholder follow-up for your partner..."
                  value={peerFollowUpInput}
                  onChange={(e) => setPeerFollowUpInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  disabled={!peerFollowUpInput.trim()}
                  onClick={handleAddPeerExaminerProbe}
                >
                  <span>Log Probe</span>
                </button>
              </div>
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="olevel-guided-path-row">
              <label htmlFor="olevel-oral-turn" className="olevel-box-label">
                Your Spoken Turn (Mic or Quiet-Lab Typed Fallback)
              </label>
              <button
                type="button"
                className={`btn ${isRecording ? 'btn-danger' : 'btn-outline-teal'} btn-sm`}
                disabled={isTranscribing}
                onClick={handleToggleOralRecording}
              >
                {isTranscribing ? (
                  <Loader2 size={14} aria-hidden="true" />
                ) : isRecording ? (
                  <Square size={14} aria-hidden="true" />
                ) : (
                  <Mic size={14} aria-hidden="true" />
                )}
                <span>
                  {isTranscribing
                    ? 'Transcribing...'
                    : isRecording
                      ? 'Stop Mic'
                      : 'Record Voice Turn'}
                </span>
              </button>
            </div>

            {audioError ? (
              <div className="olevel-finding-card">
                <AlertTriangle size={13} aria-hidden="true" /> {audioError}
              </div>
            ) : null}

            <textarea
              id="olevel-oral-turn"
              className="olevel-script-textarea"
              style={{ minHeight: '98px' }}
              placeholder="Deliver 35–70 natural words per turn (Claim -> Concrete Local Example -> Nuanced Concession)..."
              value={oralDraft}
              onChange={(e) => setOralDraft(e.target.value)}
            />

            <div className="olevel-guided-path-row">
              <span className="olevel-word-gauge mono">
                Draft: {countWords(oralDraft)} words
              </span>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                disabled={isSendingTurn || oralDraft.trim().length < 6}
                onClick={handleSendOralTurn}
              >
                {isSendingTurn ? (
                  <Loader2 size={14} aria-hidden="true" />
                ) : (
                  <Send size={14} aria-hidden="true" />
                )}
                <span>
                  {isSendingTurn
                    ? 'Examiner Responding...'
                    : vivaMode === 'same_pc_viva'
                      ? 'Log Candidate Turn'
                      : 'Send Turn to Examiner'}
                </span>
              </button>
            </div>
          </div>

          {renderEvaluationBanner()}

          <div className="olevel-card-footer">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting || candidateTurns.length === 0}
              onClick={() =>
                onSubmitBoardOral({
                  mode: spec.mode,
                  oralTranscriptTurns: candidateTurns,
                  oralState,
                  peerChecklistCompletedIds: peerChecklistIds,
                })
              }
            >
              <span>
                {isSubmitting
                  ? 'Scoring Oral Endorsement...'
                  : 'Grade Oral Endorsement (/40)'}
              </span>
            </button>

            {stageCompleted || evaluation?.passed ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onProceedToStage5}
              >
                <span>Proceed to Stage 5: 90s Recall</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
