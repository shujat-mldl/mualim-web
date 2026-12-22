'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  FileText,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { submitOetReceptiveMasteryAction } from '@/lib/oet/actions';
import {
  computePartAPacingMetrics,
  countOetWords,
  highlightOetProofSpans,
  type OetReadingPartAEvaluationResult,
  type OetReadingPartAFailureReason,
  type OetReadingPartsBCEvaluationResult,
} from '@/lib/oet/reading-evaluator';
import type {
  OetReadingPartAStudioStage,
  OetReadingPartsBCStudioStage,
  OetReadingTextId,
} from '@/types/oet';

interface OetExpeditiousReadingStudioProps {
  lessonId: string;
  studio: OetReadingPartAStudioStage | OetReadingPartsBCStudioStage;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

const PART_A_FAILURE_LABELS: Record<OetReadingPartAFailureReason, string> = {
  none: 'Verbatim Match',
  unanswered: 'Unanswered',
  exceeded_word_limit: 'Word Limit Exceeded',
  inflection_or_abbreviation_trap: 'Inflection / Abbreviation Trap',
  orthography_near_miss: '1-Letter Spelling Slip',
  wrong_source_or_value: 'Wrong Text / Value',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function OetExpeditiousReadingStudio({
  lessonId,
  studio,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: OetExpeditiousReadingStudioProps) {
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const textPaneRef = useRef<HTMLDivElement | null>(null);
  const questionsPaneRef = useRef<HTMLDivElement | null>(null);

  const [timerStarted, setTimerStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(studio.timeLimitSeconds);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Active source tab: Text A–D for Part A, or extractId for Parts B & C
  const [activeTextId, setActiveTextId] = useState<OetReadingTextId>('A');
  const [activeExtractId, setActiveExtractId] = useState<string>(
    studio.kind === 'reading_parts_bc' ? (studio.extracts[0]?.id ?? '') : ''
  );

  const [partAResult, setPartAResult] =
    useState<OetReadingPartAEvaluationResult | null>(null);
  const [partBCResult, setPartBCResult] =
    useState<OetReadingPartsBCEvaluationResult | null>(null);
  const [focusedProofQuestion, setFocusedProofQuestion] = useState<
    number | null
  >(null);

  const isEvaluated = partAResult !== null || partBCResult !== null;
  const isTimeExpired = timerStarted && secondsLeft === 0 && !isEvaluated;

  const elapsedSeconds = Math.max(0, studio.timeLimitSeconds - secondsLeft);
  const warmupSec =
    studio.kind === 'reading_part_a' ? studio.headerMapWarmupSeconds : 0;
  const inHeaderMapPhase =
    studio.kind === 'reading_part_a' &&
    timerStarted &&
    !isEvaluated &&
    elapsedSeconds < warmupSec;

  useEffect(() => {
    if (!timerStarted || isEvaluated || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerStarted, isEvaluated, secondsLeft]);

  const totalQuestions = studio.questions.length;
  const answeredCount = useMemo(() => {
    return studio.questions.filter(
      (q) => (answers[q.id] ?? '').trim().length > 0
    ).length;
  }, [studio.questions, answers]);

  const activeProofQuotes = useMemo(() => {
    if (!isEvaluated) return [];
    if (studio.kind === 'reading_part_a') {
      return studio.questions
        .filter((q) => q.sourceTextId === activeTextId)
        .map((q) => ({
          questionNumber: q.questionNumber,
          quote: q.verbatimProofQuote,
        }));
    }
    return studio.questions
      .filter((q) => q.extractId === activeExtractId)
      .map((q) => ({
        questionNumber: q.questionNumber,
        quote: q.verbatimProofQuote,
      }));
  }, [isEvaluated, studio, activeTextId, activeExtractId]);

  function handleAnswerChange(questionId: string, value: string) {
    if (!timerStarted) setTimerStarted(true);
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleSubmitEvaluation() {
    startTransition(async () => {
      const res = await submitOetReceptiveMasteryAction({
        lessonId,
        studioKind: studio.kind,
        answers,
        elapsedSec: elapsedSeconds,
      });
      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not evaluate clinical reading packet.',
          'warn'
        );
        return;
      }
      if (res.evaluation.studioKind === 'reading_part_a') {
        setPartAResult(res.evaluation);
      } else if (res.evaluation.studioKind === 'reading_parts_bc') {
        setPartBCResult(res.evaluation);
      }
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Stage 4 passed (${res.evaluation.scorePct}% · Est. ${res.evaluation.estimatedScaledScore} ${res.evaluation.estimatedGrade})`
          : `Score ${res.evaluation.scorePct}% — inspect proof spans below and retry to pass Stage 4.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  }

  function handleResetRetry() {
    setAnswers({});
    setPartAResult(null);
    setPartBCResult(null);
    setFocusedProofQuestion(null);
    setSecondsLeft(studio.timeLimitSeconds);
    setTimerStarted(false);
  }

  function handleLocateProofPartA(
    textId: OetReadingTextId,
    questionNumber: number
  ) {
    setActiveTextId(textId);
    setFocusedProofQuestion(questionNumber);
    textPaneRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  }

  function handleLocateProofPartBC(extractId: string, questionNumber: number) {
    setActiveExtractId(extractId);
    setFocusedProofQuestion(questionNumber);
    textPaneRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  }

  function renderHighlightedText(rawText: string) {
    if (!isEvaluated || activeProofQuotes.length === 0) {
      return rawText;
    }
    const segments = highlightOetProofSpans(rawText, activeProofQuotes);
    return segments.map((seg, idx) => {
      if (seg.matchedQuestionNumbers.length === 0) {
        return <span key={idx}>{seg.text}</span>;
      }
      const isFocused =
        focusedProofQuestion !== null &&
        seg.matchedQuestionNumbers.includes(focusedProofQuestion);
      return (
        <mark
          key={idx}
          className={`oet-proof-highlight${isFocused ? ' is-focused' : ''}`}
        >
          {seg.text}
          <span className="oet-proof-badge mono">
            {seg.matchedQuestionNumbers.map((n) => `[Q${n}]`).join('')}
          </span>
        </mark>
      );
    });
  }

  const activePartAText =
    studio.kind === 'reading_part_a'
      ? (studio.texts.find((t) => t.id === activeTextId) ?? studio.texts[0])
      : null;

  const activePartBCExtract =
    studio.kind === 'reading_parts_bc'
      ? (studio.extracts.find((ex) => ex.id === activeExtractId) ??
        studio.extracts[0] ??
        null)
      : null;

  const evaluationSummary = partAResult ?? partBCResult;
  const partAPacing = partAResult
    ? computePartAPacingMetrics(elapsedSeconds, partAResult.total)
    : null;

  return (
    <section className="oet-stage-panel" data-tour="oet-stage-workspace">
      {/* Sticky Clinical Reading Command Bar */}
      <div className="oet-reading-cmd-bar">
        <div className="oet-reading-cmd-left">
          <h2 className="oet-stage-heading">
            Stage 4 · Clinical Studio — {studio.title}
          </h2>
          <p className="oet-module-subtitle">{studio.instructions}</p>
        </div>

        <div className="oet-reading-cmd-pills">
          {inHeaderMapPhase ? (
            <span className="oet-cutoff-chip is-gold mono">
              <Search size={13} aria-hidden="true" />
              <span>
                45s Header Map ({warmupSec - elapsedSeconds}s left — scan A–D
                titles)
              </span>
            </span>
          ) : null}

          <span
            className={`oet-timer-pill mono${secondsLeft <= 60 && !isEvaluated ? ' is-urgent' : ''}`}
          >
            <Clock size={14} aria-hidden="true" />
            <span>{formatClock(secondsLeft)}</span>
          </span>

          <span className="oet-cutoff-chip mono">
            Answered {answeredCount} / {totalQuestions}
          </span>

          {studio.kind === 'reading_part_a' ? (
            <span className="oet-cutoff-chip">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Zero-Inflection Orthography Rule: Exact text wording</span>
            </span>
          ) : null}

          {!timerStarted && !isEvaluated ? (
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={() => setTimerStarted(true)}
            >
              Start Timed Clock
            </button>
          ) : null}
        </div>
      </div>

      {/* Post-Evaluation Regulatory Scorecard Banner */}
      {evaluationSummary ? (
        <div
          className={`oet-verdict-banner${evaluationSummary.passed ? '' : ' is-fail'}`}
          role="status"
        >
          <div className="oet-verdict-headline">
            {evaluationSummary.passed ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} aria-hidden="true" />
            )}
            <span>
              Reading Score: {evaluationSummary.score}/{evaluationSummary.total}{' '}
              ({evaluationSummary.scorePct}%) · Est.{' '}
              {evaluationSummary.estimatedScaledScore} (Grade{' '}
              {evaluationSummary.estimatedGrade})
            </span>
          </div>

          <div className="oet-cutoff-pills">
            <span
              className={`oet-cutoff-chip${evaluationSummary.ahpra360Ready ? '' : ' is-gold'}`}
            >
              {evaluationSummary.ahpra360Ready
                ? 'AHPRA 360+ Ready ✓'
                : 'AHPRA Target: 360 R'}
            </span>
            <span
              className={`oet-cutoff-chip${evaluationSummary.gmc350Ready ? '' : ' is-gold'}`}
            >
              {evaluationSummary.gmc350Ready
                ? 'UK GMC 350+ Ready ✓'
                : 'UK GMC Target: 350 R'}
            </span>
            {partAPacing ? (
              <span
                className={`oet-cutoff-chip mono oet-pace-gauge-chip${partAPacing.meetsAhpra45SecPace ? '' : ' is-gold'}`}
              >
                <Clock size={13} aria-hidden="true" />
                <span>{partAPacing.paceVerdictLabel}</span>
              </span>
            ) : null}
            {partAResult && partAResult.inflectionTrapCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {partAResult.inflectionTrapCount} Inflection/Abbrev Trap
              </span>
            ) : null}
            {partAResult && partAResult.orthographyNearMissCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {partAResult.orthographyNearMissCount} Spelling Near-Miss
              </span>
            ) : null}
            {partAResult && partAResult.wordLimitViolations > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                {partAResult.wordLimitViolations} Word-Limit Violation
              </span>
            ) : null}
            {partBCResult ? (
              <span className="oet-cutoff-chip mono">
                Part B: {partBCResult.partBCorrect}/{partBCResult.partBTotal} ·
                Part C: {partBCResult.partCCorrect}/{partBCResult.partCTotal}
              </span>
            ) : null}
            {partBCResult && partBCResult.clinicianKnowledgeOverrideCount > 0 ? (
              <span className="oet-cutoff-chip is-alert">
                <AlertTriangle size={13} aria-hidden="true" />
                <span>
                  {partBCResult.clinicianKnowledgeOverrideCount} Clinician
                  Knowledge Override Trap
                </span>
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Mobile Jump-to-Questions Anchor */}
      <div className="oet-mobile-jump-row">
        <button
          type="button"
          className="btn btn-outline-teal btn-sm"
          onClick={() =>
            questionsPaneRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }
        >
          <ArrowDown size={14} aria-hidden="true" />
          <span>Jump to Questions ({answeredCount}/{totalQuestions})</span>
        </button>
      </div>

      {/* Responsive Split-Pane Reading Workspace */}
      <div className="oet-reading-split">
        {/* LEFT PANE: Texts A–D (Part A) or Clinical Extracts (Parts B & C) */}
        <div className="oet-reading-text-pane" ref={textPaneRef}>
          {studio.kind === 'reading_part_a' ? (
            <>
              <div
                className="oet-text-tabs"
                role="tablist"
                aria-label="Part A clinical reference texts"
              >
                {studio.texts.map((txt) => (
                  <button
                    key={txt.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTextId === txt.id}
                    className={`oet-text-tab-btn${activeTextId === txt.id ? ' is-active' : ''}`}
                    onClick={() => setActiveTextId(txt.id)}
                  >
                    <span>Text {txt.id}</span>
                  </button>
                ))}
              </div>

              {activePartAText ? (
                <article className="oet-clinical-doc-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      TEXT {activePartAText.id}
                    </span>
                    <span className="oet-scope-pill">
                      <FileText size={12} aria-hidden="true" />{' '}
                      {activePartAText.clinicalSourceLabel}
                    </span>
                  </div>
                  <div className="oet-doc-title">{activePartAText.title}</div>

                  {activePartAText.paragraphs.map((para, pIdx) => (
                    <p key={pIdx} className="oet-doc-paragraph">
                      {renderHighlightedText(para)}
                    </p>
                  ))}

                  {activePartAText.structuredRows &&
                  activePartAText.structuredRows.length > 0 ? (
                    <div className="oet-clinical-table-wrap">
                      <table className="oet-clinical-table">
                        <thead>
                          <tr>
                            <th scope="col">Clinical Category</th>
                            <th scope="col">Protocol / Dosage Guidance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activePartAText.structuredRows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td className="oet-clinical-table-label">
                                {row.label}
                              </td>
                              <td>
                                <div>{renderHighlightedText(row.value)}</div>
                                {row.alertNote ? (
                                  <div className="oet-table-alert-note">
                                    <strong>Clinical Alert:</strong>{' '}
                                    {renderHighlightedText(row.alertNote)}
                                  </div>
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </article>
              ) : null}
            </>
          ) : (
            <>
              <div
                className="oet-text-tabs"
                role="tablist"
                aria-label="Clinical reading extracts"
              >
                {studio.extracts.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    role="tab"
                    aria-selected={activeExtractId === ex.id}
                    className={`oet-text-tab-btn${activeExtractId === ex.id ? ' is-active' : ''}`}
                    onClick={() => setActiveExtractId(ex.id)}
                  >
                    <span>{ex.badgeLabel}</span>
                  </button>
                ))}
              </div>

              {activePartBCExtract ? (
                <article className="oet-clinical-doc-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      PART {activePartBCExtract.part}
                    </span>
                    <span className="oet-scope-pill">
                      {activePartBCExtract.workplaceGenreLabel}
                    </span>
                  </div>
                  <div className="oet-doc-title">
                    {activePartBCExtract.title}
                  </div>
                  {activePartBCExtract.paragraphs.map((para, pIdx) =>
                    activePartBCExtract.part === 'C' ? (
                      <div key={pIdx} className="oet-para-gutter-row">
                        <span
                          className="oet-para-gutter-badge mono"
                          aria-label={`Paragraph ${pIdx + 1}`}
                        >
                          [¶{pIdx + 1}]
                        </span>
                        <p className="oet-doc-paragraph">
                          {renderHighlightedText(para)}
                        </p>
                      </div>
                    ) : (
                      <p key={pIdx} className="oet-doc-paragraph">
                        {renderHighlightedText(para)}
                      </p>
                    )
                  )}
                </article>
              ) : null}
            </>
          )}
        </div>

        {/* RIGHT PANE: Interactive Questions & Verbatim Proof Locators */}
        <div className="oet-reading-questions-pane" ref={questionsPaneRef}>
          {studio.kind === 'reading_part_a'
            ? studio.questions.map((q) => {
                const val = answers[q.id] ?? '';
                const words = countOetWords(val);
                const overLimit =
                  typeof q.maxWords === 'number' && words > q.maxWords;
                const graded = partAResult?.itemResults[q.id];

                return (
                  <div key={q.id} className="oet-triage-item">
                    <div className="oet-module-eyebrow">
                      <span className="oet-scope-pill mono">
                        Q{q.questionNumber}
                      </span>
                      <span className="oet-scope-pill">
                        {q.kind === 'text_matching'
                          ? 'Text Matching (A–D)'
                          : q.kind === 'short_answer'
                            ? `Short Answer (max ${q.maxWords ?? 3} words)`
                            : `Sentence Completion (max ${q.maxWords ?? 3} words)`}
                      </span>
                      {q.kind !== 'text_matching' && q.maxWords ? (
                        <span
                          className={`oet-cutoff-chip mono${overLimit ? ' is-alert' : ''}`}
                        >
                          {words} / {q.maxWords} words
                        </span>
                      ) : null}
                    </div>

                    <p className="oet-quote-text">{q.stem}</p>

                    {q.kind === 'text_matching' ? (
                      <div className="oet-triage-cat-row">
                        {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                          <button
                            key={letter}
                            type="button"
                            disabled={isEvaluated || isTimeExpired}
                            className={`oet-cat-btn${val === letter ? ' is-active' : ''}`}
                            onClick={() => handleAnswerChange(q.id, letter)}
                          >
                            Text {letter}
                          </button>
                        ))}
                      </div>
                    ) : q.kind === 'sentence_completion' ? (
                      <div className="oet-gap-sentence-line">
                        <span>{q.gapPrefix} </span>
                        <input
                          type="text"
                          aria-label={`Question ${q.questionNumber} gap completion`}
                          className="oet-inline-gap-input"
                          placeholder="Exact text words..."
                          value={val}
                          disabled={isEvaluated || isTimeExpired}
                          onChange={(e) =>
                            handleAnswerChange(q.id, e.target.value)
                          }
                        />
                        <span> {q.gapSuffix}</span>
                      </div>
                    ) : (
                      <input
                        type="text"
                        aria-label={`Question ${q.questionNumber} short answer`}
                        className="oet-score-input"
                        placeholder="Copy exact verbatim words from Texts A–D..."
                        value={val}
                        disabled={isEvaluated || isTimeExpired}
                        onChange={(e) =>
                          handleAnswerChange(q.id, e.target.value)
                        }
                      />
                    )}

                    {graded ? (
                      <div className="oet-graded-feedback-box">
                        <div className="oet-cutoff-pills">
                          <span
                            className={`oet-cutoff-chip${graded.isCorrect ? '' : ' is-alert'}`}
                          >
                            {PART_A_FAILURE_LABELS[graded.failureReason]}
                          </span>
                          {!graded.isCorrect ? (
                            <span className="oet-cutoff-chip is-gold">
                              Expected: {graded.expectedPrimaryAnswer}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              handleLocateProofPartA(
                                graded.sourceTextId,
                                graded.questionNumber
                              )
                            }
                          >
                            <Search size={13} aria-hidden="true" />
                            <span>Locate Proof in Text {graded.sourceTextId}</span>
                          </button>
                        </div>
                        <p className="oet-module-subtitle">
                          {graded.explanation}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })
            : studio.questions.map((q) => {
                const val = answers[q.id] ?? '';
                const graded = partBCResult?.itemResults[q.id];
                const extractBadge =
                  studio.extracts.find((ex) => ex.id === q.extractId)
                    ?.badgeLabel ?? `Part ${q.part}`;

                return (
                  <div key={q.id} className="oet-triage-item">
                    <div className="oet-module-eyebrow">
                      <span className="oet-scope-pill mono">
                        Q{q.questionNumber}
                      </span>
                      <span className="oet-scope-pill">
                        {extractBadge} ({q.options.length} Options)
                      </span>
                      {typeof q.targetParagraphNumber === 'number' ? (
                        <span className="oet-scope-pill mono">
                          ¶{q.targetParagraphNumber}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="oet-link-pill-btn"
                        onClick={() => setActiveExtractId(q.extractId)}
                      >
                        Open {extractBadge}
                      </button>
                    </div>

                    <p className="oet-quote-text">{q.stem}</p>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {q.options.map((opt, optIdx) => {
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
                            disabled={isEvaluated || isTimeExpired}
                            className={`oet-option-btn${stateClass}`}
                            onClick={() => handleAnswerChange(q.id, opt)}
                          >
                            <strong className="mono">
                              {OPTION_LETTERS[optIdx]}.
                            </strong>{' '}
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {graded ? (
                      <div className="oet-graded-feedback-box">
                        <div className="oet-cutoff-pills">
                          <span
                            className={`oet-cutoff-chip${graded.isCorrect ? '' : ' is-alert'}`}
                          >
                            {graded.isCorrect ? 'Correct ✓' : 'Missed'}
                          </span>
                          {graded.clinicianKnowledgeOverrideTriggered ? (
                            <span className="oet-cutoff-chip is-gold">
                              <AlertTriangle size={13} aria-hidden="true" />
                              <span>Clinician Knowledge Override Trap</span>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              handleLocateProofPartBC(
                                graded.extractId,
                                graded.questionNumber
                              )
                            }
                          >
                            <Search size={13} aria-hidden="true" />
                            <span>Locate Proof Span</span>
                          </button>
                        </div>
                        {graded.clinicianKnowledgeOverrideTriggered ? (
                          <div className="oet-override-alert-box" role="note">
                            <strong>Clinician Knowledge Override Trap:</strong>{' '}
                            Real-world ward knowledge cannot override what the
                            printed OET extract actually states. Always anchor
                            your answer strictly to the proof span in the text.
                          </div>
                        ) : null}
                        <p className="oet-module-subtitle">
                          <strong>Explanation:</strong> {graded.explanation}
                        </p>
                        <p
                          className="oet-module-subtitle"
                          style={{ color: '#78350F', fontWeight: 600 }}
                        >
                          <strong>Distractor Trap:</strong>{' '}
                          {graded.distractorTrapNote}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="oet-stage-footer">
        <button
          type="button"
          className="btn btn-outline-teal"
          onClick={onBackToTriage}
        >
          ← Back to Triage Sprint
        </button>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {!isEvaluated ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isPending || (!isTimeExpired && answeredCount === 0)}
              onClick={handleSubmitEvaluation}
            >
              <span>
                {isTimeExpired
                  ? 'Time Expired — Evaluate Packet'
                  : 'Evaluate Clinical Reading Packet'}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline-teal"
                onClick={handleResetRetry}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset &amp; Retry Packet</span>
              </button>
              {evaluationSummary?.passed ? (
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
