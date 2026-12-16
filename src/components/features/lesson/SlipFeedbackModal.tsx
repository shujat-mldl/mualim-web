'use client';

import { Fragment } from 'react';
import { AlertCircle, Lightbulb, PenLine } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  isUrduHintSafeForNoSpoilers,
  type WrittenSlipEvaluation,
} from '@/lib/curriculum/slip-feedback';

export interface SlipFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  onEditRetry: () => void;
  contextLabel: string;
  slipSentence: string;
  correctedSentence: string;
  evaluation: WrittenSlipEvaluation | null;
  urduSupport?: boolean;
  urduHint?: string;
}

export function SlipFeedbackModal({
  open,
  onClose,
  onEditRetry,
  contextLabel,
  slipSentence,
  correctedSentence,
  evaluation,
  urduSupport = false,
  urduHint,
}: SlipFeedbackModalProps) {
  const shouldShowModal = Boolean(open && evaluation && !evaluation.isCorrect);

  const safeUrduHint =
    urduSupport &&
    urduHint &&
    isUrduHintSafeForNoSpoilers(urduHint, slipSentence, correctedSentence)
      ? urduHint
      : null;

  const modalTitle =
    evaluation?.verdict === 'incomplete_sentence'
      ? 'Write the Complete Sentence'
      : evaluation?.verdict === 'unchanged_slip'
        ? 'Spot & Fix the Highlighted Slip'
        : 'Closer! Check the Highlighted Slip';

  const footerNode = (
    <button
      type="button"
      className="btn btn-primary slip-feedback-retry-btn"
      onClick={onEditRetry}
    >
      <PenLine size={15} aria-hidden="true" />
      <span>Edit My Sentence &amp; Try Again</span>
    </button>
  );

  return (
    <Modal
      open={shouldShowModal}
      title={modalTitle}
      onClose={onClose}
      footer={footerNode}
    >
      {evaluation && !evaluation.isCorrect ? (
        <div className="slip-feedback-modal">
          <div className="slip-feedback-context">{contextLabel}</div>

          {/* 1. Warm Amber Diagnostic Banner */}
          <div
            className="slip-feedback-banner"
            role="status"
            aria-live="polite"
          >
            <div className="slip-feedback-banner-top">
              <strong className="slip-feedback-headline">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{evaluation.headline}</span>
              </strong>
              <span className="slip-feedback-word-pill mono">
                {evaluation.studentWordCount}{' '}
                {evaluation.studentWordCount === 1 ? 'word' : 'words'} typed
              </span>
            </div>
            <p className="slip-feedback-summary">{evaluation.summary}</p>
          </div>

          {/* 2. Compact Reference Strip of the Original Awkward Slip */}
          <div className="slip-feedback-reference">
            <span className="flip-slip-tag is-slip">Awkward Slip to Fix</span>
            <p className="slip-feedback-reference-text">
              &ldquo;{slipSentence}&rdquo;
            </p>
          </div>

          {/* 3. Your Draft Analysis with Tactile Word Chips */}
          <div
            className="slip-feedback-draft-box"
            role="region"
            aria-label="Your draft word analysis"
          >
            <div className="slip-feedback-draft-header">
              <span className="kpi-eyebrow">Your Draft Analysis</span>
              <div className="slip-feedback-legend" aria-label="Highlight key">
                <span className="slip-legend-pill is-ok">Looks clear</span>
                <span className="slip-legend-pill is-flagged">
                  Check this spot
                </span>
              </div>
            </div>

            {evaluation.studentTokens.length > 0 ? (
              <div className="slip-token-list">
                {evaluation.studentTokens.map((chip, idx) => (
                  <Fragment key={`${chip.text}-${idx}`}>
                    <span
                      className={`slip-token-chip ${
                        chip.status === 'flagged' ? 'is-flagged' : 'is-ok'
                      }`}
                    >
                      {chip.text}
                    </span>
                    {chip.missingAfter ? (
                      <span
                        className="slip-missing-marker"
                        aria-label="Missing connecting word here"
                      >
                        &#9652; missing word
                      </span>
                    ) : null}
                  </Fragment>
                ))}
              </div>
            ) : (
              <p className="slip-feedback-empty">
                No words typed yet — write the complete corrected sentence to
                check your fix.
              </p>
            )}
          </div>

          {/* 4. Zero-Spoiler Numbered Pedagogical Clues */}
          <div
            className="slip-clues-box"
            role="region"
            aria-label="How to spot and fix it without spoilers"
          >
            <div className="slip-clues-head">
              <Lightbulb size={15} aria-hidden="true" />
              <span>How to Spot &amp; Fix It (No Spoilers)</span>
            </div>
            <ol className="slip-clue-list">
              {evaluation.diagnosticClues.map((clue, idx) => (
                <li key={`${idx}-${clue.slice(0, 24)}`} className="slip-clue-item">
                  <span className="slip-clue-num mono" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span className="slip-clue-text">{clue}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 5. Optional Bilingual Hint ONLY when guaranteed zero English answer leakage */}
          {safeUrduHint ? <UrduGloss text={safeUrduHint} /> : null}
        </div>
      ) : null}
    </Modal>
  );
}
