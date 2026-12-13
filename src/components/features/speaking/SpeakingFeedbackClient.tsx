'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Mic, RefreshCw } from 'lucide-react';
import { CoachingRetryCard } from '@/components/features/speaking/CoachingRetryCard';
import { dispatchFluencyXpUpdate } from '@/lib/events/student-events';
import type { PersistedCoachingCard } from '@/lib/groq/schemas';
import { formatDurationMMSS, getRubricBand } from '@/lib/speaking/helpers';
import type { SpeakingFeedbackSessionData } from '@/lib/speaking/loader';

interface SpeakingFeedbackClientProps {
  data: SpeakingFeedbackSessionData;
}

export function SpeakingFeedbackClient({ data }: SpeakingFeedbackClientProps) {
  const [cards, setCards] = useState<PersistedCoachingCard[]>(
    data.coachingCards
  );
  const [fluencyXp, setFluencyXp] = useState<number>(data.fluencyXp);
  const [activeRecordingCardId, setActiveRecordingCardId] = useState<
    string | null
  >(null);

  const masteredCount = cards.filter((c) => c.retried).length;
  const allRetriesMastered =
    cards.length > 0 && masteredCount === cards.length;

  const scorePct = Math.min(100, Math.max(0, data.overallScore));
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (scorePct / 100) * ringCircumference;

  const sortedDimensions = [...data.dimensions].sort((a, b) => b.score - a.score);
  const strongestDim = sortedDimensions[0] ?? null;
  const focusDim = sortedDimensions[sortedDimensions.length - 1] ?? null;

  const practiceAgainParams = new URLSearchParams({
    topic: data.topicTitle,
  });
  if (data.unitId) practiceAgainParams.set('unit', data.unitId);
  if (data.lessonId) practiceAgainParams.set('lesson', data.lessonId);

  return (
    <>
      {/* Overall Summary Band — Midnight Navy Hero */}
      <section className="feedback-hero-banner">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              flexWrap: 'wrap',
            }}
          >
            {/* Accessible Fluency Score Ring */}
            <svg
              width="98"
              height="98"
              viewBox="0 0 98 98"
              role="img"
              aria-label={`Overall speaking fluency score: ${scorePct} out of 100`}
              style={{ flexShrink: 0 }}
            >
              <circle
                cx="49"
                cy="49"
                r={ringRadius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.16)"
                strokeWidth="8"
              />
              <circle
                cx="49"
                cy="49"
                r={ringRadius}
                fill="none"
                stroke="#34D399"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference.toFixed(1)}
                strokeDashoffset={ringOffset.toFixed(1)}
                transform="rotate(-90 49 49)"
              />
              <text
                x="49"
                y="47"
                textAnchor="middle"
                fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                fontSize="24"
                fontWeight="800"
                fill="#FFFFFF"
                style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}
              >
                {scorePct}
              </text>
              <text
                x="49"
                y="63"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="10.5"
                fontWeight="600"
                fill="#94A3B8"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                / 100
              </text>
            </svg>

            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(11, 18, 32, 0.55)',
                  border: '1px solid rgba(52, 211, 153, 0.3)',
                  color: '#6EE7B7',
                  marginBottom: '8px',
                }}
              >
                Speaking Feedback · {data.topicTitle}
              </span>
              <h1
                style={{
                  color: '#FFFFFF',
                  fontSize: '23px',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                }}
              >
                Great effort, {data.studentFirstName}! ({data.stageLabel} Stage)
              </h1>
              <p style={{ color: '#CBD5E1', fontSize: '14px', marginTop: '5px' }}>
                Verified active speaking:{' '}
                <strong className="mono" style={{ color: '#FFFFFF' }}>
                  {formatDurationMMSS(data.activeSpeakingSec)}
                </strong>{' '}
                · {data.studentTurnCount} spoken{' '}
                {data.studentTurnCount === 1 ? 'turn' : 'turns'} ·{' '}
                <strong style={{ color: '#6EE7B7' }}>
                  {masteredCount} / {cards.length} retries completed
                </strong>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {data.lessonId ? (
              <Link href={`/lessons/${data.lessonId}`} className="btn btn-white">
                <span>Back to Lesson</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : data.unitId ? (
              <Link href={`/units/${data.unitId}`} className="btn btn-white">
                <span>Back to Unit</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : null}

            <Link
              href={`/speaking-studio?${practiceAgainParams.toString()}`}
              className="btn btn-outline-white"
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Practice Again</span>
            </Link>

            <Link href="/dashboard" className="btn btn-outline-white">
              Dashboard
            </Link>
          </div>
        </div>
      </section>

      <div className="grid-12">
        {/* 6-Dimension Speaking Rubric — Pure-White Elevated Card */}
        <section className="mualim-card col-5">
          <div className="card-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Session Rubric
              </div>
              <h2 className="card-title">How You Did</h2>
              <div className="card-subtitle">
                Six key areas of clear spoken English
              </div>
            </div>
          </div>

          {/* Semantic Micro-Tile Highlights */}
          <div className="micro-tile-grid" style={{ marginBottom: '18px' }}>
            <div className="micro-tile">
              <div className="micro-tile-header">
                <span className="status-dot emerald" aria-hidden="true" />
                <span className="kpi-eyebrow">Active Speaking</span>
              </div>
              <div
                className="mono"
                style={{
                  fontSize: '19px',
                  fontWeight: 800,
                  color: '#0F172A',
                  letterSpacing: '-0.02em',
                }}
              >
                {formatDurationMMSS(data.activeSpeakingSec)}
              </div>
            </div>

            <div className="micro-tile">
              <div className="micro-tile-header">
                <span
                  className={`status-dot ${allRetriesMastered || cards.length === 0 ? 'emerald' : 'amber'}`}
                  aria-hidden="true"
                />
                <span className="kpi-eyebrow">Retries Mastered</span>
              </div>
              <div
                className="mono"
                style={{
                  fontSize: '19px',
                  fontWeight: 800,
                  color: '#0F172A',
                  letterSpacing: '-0.02em',
                }}
              >
                {masteredCount} / {cards.length}
              </div>
            </div>

            {strongestDim ? (
              <div className="micro-tile">
                <div className="micro-tile-header">
                  <span className="status-dot emerald" aria-hidden="true" />
                  <span className="kpi-eyebrow">Strongest</span>
                </div>
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#0F172A',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                  title={strongestDim.key}
                >
                  {strongestDim.key}
                </div>
                <div
                  className="mono"
                  style={{ fontSize: '12px', fontWeight: 700, color: '#047857' }}
                >
                  {strongestDim.score}%
                </div>
              </div>
            ) : null}

            {focusDim ? (
              <div className="micro-tile">
                <div className="micro-tile-header">
                  <span
                    className={`status-dot ${focusDim.score >= 80 ? 'emerald' : 'amber'}`}
                    aria-hidden="true"
                  />
                  <span className="kpi-eyebrow">Focus Next</span>
                </div>
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#0F172A',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                  title={focusDim.key}
                >
                  {focusDim.key}
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: focusDim.score >= 80 ? '#047857' : '#B45309',
                  }}
                >
                  {focusDim.score}%
                </div>
              </div>
            ) : null}
          </div>

          {data.dimensions.map((dim) => {
            const band = getRubricBand(dim.score);
            return (
              <div key={dim.key} className="skill-row">
                <div className="skill-row-top">
                  <span style={{ fontWeight: 600, color: 'var(--ink-900)' }}>
                    {dim.key}
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      className={`badge ${band.badgeClass}`}
                      style={{ fontSize: '10.5px', padding: '1px 7px' }}
                    >
                      {band.label}
                    </span>
                    <span
                      className="mono"
                      style={{ fontWeight: 700, color: 'var(--teal-700)' }}
                    >
                      {dim.score}%
                    </span>
                  </div>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`${dim.key}: ${dim.score}%, ${band.label}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.max(0, dim.score))}
                >
                  <div
                    className={`progress-fill ${band.barClass}`}
                    style={{ width: `${Math.min(100, Math.max(0, dim.score))}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div
            style={{
              marginTop: '16px',
              padding: '12px',
              borderRadius: '10px',
              background: 'var(--surface-muted)',
              border: '1px solid var(--border-subtle)',
              fontSize: '13px',
              color: 'var(--ink-700)',
            }}
          >
            <strong>Accent Note:</strong> Natural Pakistani English is welcome —
            SpeakUp by Mualim focuses on clear pronunciation, steady pacing, and
            being easy to understand.
          </div>
        </section>

        {/* Accessible 4-Step Coaching Cards */}
        <section className="col-7">
          {allRetriesMastered ? (
            <div className="milestone-banner">
              <div>
                <span
                  className="badge badge-emerald"
                  style={{ marginBottom: '6px' }}
                >
                  <Award size={14} aria-hidden="true" />
                  <span>Speaking Coaching Milestone Complete</span>
                </span>
                <h2
                  style={{
                    fontSize: '19px',
                    fontWeight: 800,
                    color: 'var(--emerald-700)',
                  }}
                >
                  All {cards.length} Coaching Retries Mastered!
                </h2>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--ink-700)',
                    marginTop: '3px',
                  }}
                >
                  You practiced every target sentence aloud and locked in clear
                  English phrasing.
                </p>
              </div>
              <span
                className="badge badge-teal mono"
                style={{ fontSize: '13px', padding: '6px 12px' }}
              >
                {fluencyXp} XP Total
              </span>
            </div>
          ) : null}

          <div style={{ marginBottom: '12px' }}>
            <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
              Guided Coaching
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 800 }}>
              Sentences to Practice Again
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
              Listen to the model phrasing and say each sentence aloud to earn
              +35 Fluency XP.
            </p>
          </div>

          {cards.length === 0 ? (
            <div className="mualim-card">
              <p style={{ color: 'var(--ink-700)', marginBottom: '12px' }}>
                No revision cards were needed for this session — great speaking!
              </p>
              <Link href="/speaking-studio" className="btn btn-primary btn-sm">
                <Mic size={14} aria-hidden="true" />
                <span>Start Another Speaking Session</span>
              </Link>
            </div>
          ) : (
            cards.map((card) => (
              <CoachingRetryCard
                key={card.id}
                sessionId={data.sessionId}
                card={card}
                micMode={data.initialMicMode}
                isAnotherCardRecording={
                  activeRecordingCardId !== null &&
                  activeRecordingCardId !== card.id
                }
                onRecordingStateChange={(isRecording) => {
                  setActiveRecordingCardId(isRecording ? card.id : null);
                }}
                onMastered={({ cardId, xpAwarded, newTotalXp }) => {
                  setCards((prev) =>
                    prev.map((item) =>
                      item.id === cardId
                        ? {
                            ...item,
                            retried: true,
                            retriedAt: new Date().toISOString(),
                          }
                        : item
                    )
                  );
                  if (typeof newTotalXp === 'number') {
                    setFluencyXp(newTotalXp);
                  } else if (xpAwarded > 0) {
                    setFluencyXp((prev) => prev + xpAwarded);
                  }
                  if (xpAwarded > 0 || typeof newTotalXp === 'number') {
                    dispatchFluencyXpUpdate({
                      delta: xpAwarded > 0 ? xpAwarded : undefined,
                      newTotalXp,
                    });
                  }
                }}
              />
            ))
          )}
        </section>
      </div>
    </>
  );
}
