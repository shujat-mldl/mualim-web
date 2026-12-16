'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SlipFeedbackModal } from '@/components/features/lesson/SlipFeedbackModal';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  evaluateWrittenSlipFix,
  formatSlipCardPrompt,
  type WrittenSlipEvaluation,
} from '@/lib/curriculum/slip-feedback';
import type { SpokenPronunciationHint } from '@/lib/speech/spoken-feedback';

export interface SpotTheSlipCardProps {
  cardId: string;
  title: string;
  titleStyle?: 'heading' | 'badge';
  prompt?: string;
  slipTagLabel?: string;
  fixTagLabel?: string;
  slipSentence: string;
  correctedSentence: string;
  explanation: string;
  explanationPrefix?: string;
  urduSupport?: boolean;
  urduHint?: string;
  coachRate?: number;
  disabled?: boolean;
  initialSolved?: boolean;
  contextLabel: string;
  listenLabel?: string;
  repeatLabel?: string;
  pronunciationHints?: readonly SpokenPronunciationHint[];
  dataTour?: string;
  onSolved?: () => void;
  onListen?: () => void;
  onVoiceVerified?: () => void;
}

export function SpotTheSlipCard({
  cardId,
  title,
  titleStyle = 'heading',
  prompt,
  slipTagLabel = 'Awkward Slip',
  fixTagLabel = 'Natural English',
  slipSentence,
  correctedSentence,
  explanation,
  explanationPrefix,
  urduSupport = false,
  urduHint,
  coachRate = 1.0,
  disabled = false,
  initialSolved = false,
  contextLabel,
  listenLabel = 'Hear Natural Fix',
  repeatLabel = 'Repeat Fix',
  pronunciationHints,
  dataTour,
  onSolved,
  onListen,
  onVoiceVerified,
}: SpotTheSlipCardProps) {
  const reactId = useId();
  const inputId = `slip-rewrite-${cardId}-${reactId}`;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const solvedNotifiedRef = useRef<boolean>(Boolean(initialSolved));

  const [draft, setDraft] = useState('');
  const [solvedLocally, setSolvedLocally] = useState(false);
  const [verifiedEvaluation, setVerifiedEvaluation] =
    useState<WrittenSlipEvaluation | null>(null);
  const [failedEvaluation, setFailedEvaluation] =
    useState<WrittenSlipEvaluation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const isSolved = Boolean(initialSolved) || solvedLocally;
  const displayPrompt = formatSlipCardPrompt(prompt);

  function focusTextareaAtEnd() {
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch {
        // Ignore selection range errors on unsupported inputs.
      }
    });
  }

  function handleCheckFix() {
    if (disabled || draft.trim().length === 0) return;

    const result = evaluateWrittenSlipFix({
      slipSentence,
      correctedSentence,
      studentInput: draft,
      prompt,
      explanation,
    });

    if (result.isCorrect) {
      // Strictly inline emerald celebration — NEVER open a popup when correct
      setModalOpen(false);
      setFailedEvaluation(null);
      setSolvedLocally(true);
      setVerifiedEvaluation(result);
      if (!solvedNotifiedRef.current) {
        solvedNotifiedRef.current = true;
        onSolved?.();
      }
      return;
    }

    // Incorrect attempt — open zero-spoiler diagnostic modal, reveal NO inline answer
    setFailedEvaluation(result);
    setModalOpen(true);
  }

  function handleUseSlipAsDraft() {
    if (disabled) return;
    setDraft(slipSentence);
    focusTextareaAtEnd();
  }

  function handleClearDraft() {
    if (disabled) return;
    setDraft('');
    focusTextareaAtEnd();
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleCheckFix();
    }
  }

  function handleEditRetryFromModal() {
    setModalOpen(false);
    focusTextareaAtEnd();
  }

  return (
    <>
      <div
        data-tour={dataTour}
        className={`flip-slip-card ${isSolved ? 'is-flipped' : ''}`}
      >
        <div className="flip-slip-header">
          {titleStyle === 'badge' ? (
            <div className="slip-card-title-group">
              <span className="badge badge-amber">{title}</span>
              {isSolved ? (
                <span className="badge badge-emerald">
                  <Check size={11} aria-hidden="true" />
                  <span>Solved</span>
                </span>
              ) : (
                <span className="slip-challenge-pill">Rewrite Challenge</span>
              )}
            </div>
          ) : (
            <div className="slip-card-title-group">
              <Sparkles
                size={15}
                style={{ color: 'var(--amber-700)' }}
                aria-hidden="true"
              />
              <strong style={{ fontSize: '15.5px', color: 'var(--amber-700)' }}>
                {title}
              </strong>
              {isSolved ? (
                <span className="badge badge-emerald">
                  <Check size={11} aria-hidden="true" />
                  <span>Solved</span>
                </span>
              ) : (
                <span className="slip-challenge-pill">Rewrite Challenge</span>
              )}
            </div>
          )}
        </div>

        {displayPrompt ? (
          <p
            style={{
              fontSize: '15.5px',
              color: '#1E293B',
              lineHeight: 1.55,
              marginBottom: '10px',
            }}
          >
            {displayPrompt}
          </p>
        ) : null}

        <div className="flip-slip-front">
          <span className="flip-slip-tag is-slip">{slipTagLabel}</span>
          <span>&ldquo;{slipSentence}&rdquo;</span>
        </div>

        {/* Interactive Whole-Sentence Rewrite Input */}
        <div className="slip-rewrite-box">
          <div className="slip-rewrite-label-row">
            <label htmlFor={inputId} className="slip-rewrite-label">
              Rewrite the whole sentence naturally
            </label>
            <span className="slip-rewrite-helper-pill">Whole sentence</span>
          </div>

          <textarea
            ref={textareaRef}
            id={inputId}
            rows={2}
            className="slip-rewrite-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="sentences"
            placeholder="Type the complete corrected sentence here…"
            disabled={disabled}
          />

          <div className="slip-rewrite-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm slip-check-btn"
              disabled={disabled || draft.trim().length === 0}
              aria-label={`Check my fix for ${title}`}
              onClick={handleCheckFix}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Check My Fix</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm slip-draft-btn"
              disabled={disabled}
              onClick={handleUseSlipAsDraft}
            >
              <ClipboardCopy size={14} aria-hidden="true" />
              <span>Use Slip as Draft</span>
            </button>

            {draft.length > 0 && !isSolved ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm slip-clear-btn"
                disabled={disabled}
                onClick={handleClearDraft}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Clear</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Inline Emerald Feedback & Audio Practice ONLY after solved */}
        {isSolved ? (
          <div className="slip-solved-stack" role="status" aria-live="polite">
            <div className="slip-inline-success">
              <CheckCircle2
                size={17}
                className="slip-inline-success-icon"
                aria-hidden="true"
              />
              <div>
                <strong className="slip-inline-success-title">
                  Slip Spotted &amp; Fixed!
                </strong>
                <p className="slip-inline-success-copy">
                  {verifiedEvaluation?.summary ??
                    'Great catch — your whole-sentence rewrite removes the slip cleanly.'}
                </p>
              </div>
            </div>

            <div className="flip-slip-back">
              <div className="flip-slip-back-top">
                <span className="flip-slip-tag is-fix">{fixTagLabel}</span>
              </div>

              <div className="flip-slip-corrected">
                &ldquo;{correctedSentence}&rdquo;
              </div>

              <div style={{ marginTop: '10px' }}>
                <InlineListenRepeatRow
                  key={`spot-slip-${cardId}-${correctedSentence}`}
                  targetText={correctedSentence}
                  mode="sentence"
                  compact
                  disabled={disabled}
                  defaultRate={coachRate}
                  contextLabel={contextLabel}
                  pronunciationHints={pronunciationHints}
                  listenLabel={listenLabel}
                  repeatLabel={repeatLabel}
                  onListen={() => onListen?.()}
                  onVerified={() => onVoiceVerified?.()}
                />
              </div>

              <p
                style={{
                  fontSize: '15px',
                  color: '#1E293B',
                  lineHeight: 1.55,
                  marginTop: '8px',
                }}
              >
                {explanationPrefix ? (
                  <>
                    <strong>{explanationPrefix}</strong> {explanation}
                  </>
                ) : (
                  explanation
                )}
              </p>

              {urduSupport && urduHint ? <UrduGloss text={urduHint} /> : null}
            </div>
          </div>
        ) : null}
      </div>

      <SlipFeedbackModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onEditRetry={handleEditRetryFromModal}
        contextLabel={contextLabel}
        slipSentence={slipSentence}
        correctedSentence={correctedSentence}
        evaluation={failedEvaluation}
        urduSupport={urduSupport}
        urduHint={urduHint}
      />
    </>
  );
}
