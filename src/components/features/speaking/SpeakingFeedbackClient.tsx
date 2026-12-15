'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Compass,
  Layers,
  Mic,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { CoachingRetryCard } from '@/components/features/speaking/CoachingRetryCard';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { dispatchFluencyXpUpdate } from '@/lib/events/student-events';
import type { PersistedCoachingCard } from '@/lib/groq/schemas';
import { formatDurationMMSS, getRubricBand } from '@/lib/speaking/helpers';
import type { SpeakingFeedbackSessionData } from '@/lib/speaking/loader';
import { getProgressTone } from '@/lib/ui/progress-tone';

interface SpeakingFeedbackClientProps {
  data: SpeakingFeedbackSessionData;
}

const RADAR_SHORT_LABELS: Record<string, string> = {
  'Grammar Accuracy': 'Grammar',
  'Clear Pronunciation': 'Pronunc.',
  'Sentence Structure': 'Structure',
  'Vocabulary Choice': 'Vocab',
  'Fluency & Pacing': 'Fluency',
  'Staying on Topic': 'On Topic',
};

function getRadarPoint(
  index: number,
  total: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(1, total);
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

export function SpeakingFeedbackClient({ data }: SpeakingFeedbackClientProps) {
  const [cards, setCards] = useState<PersistedCoachingCard[]>(
    data.coachingCards
  );
  const [fluencyXp, setFluencyXp] = useState<number>(data.fluencyXp);
  const [activeRecordingCardId, setActiveRecordingCardId] = useState<
    string | null
  >(null);
  const [cardFilter, setCardFilter] = useState<'all' | 'pending'>('all');

  const masteredCount = cards.filter((c) => c.retried).length;
  const pendingCount = Math.max(0, cards.length - masteredCount);
  const allRetriesMastered =
    cards.length > 0 && masteredCount === cards.length;
  const visibleCards =
    cardFilter === 'pending' ? cards.filter((c) => !c.retried) : cards;

  const scorePct = Math.min(100, Math.max(0, data.overallScore));
  const scoreTone = getProgressTone(scorePct);
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (scoreTone.ringEffectivePct / 100) * ringCircumference;

  const sortedDimensions = [...data.dimensions].sort((a, b) => b.score - a.score);
  const strongestDim = sortedDimensions[0] ?? null;
  const focusDim = sortedDimensions[sortedDimensions.length - 1] ?? null;

  const practiceAgainParams = new URLSearchParams({
    topic: data.topicTitle,
  });
  if (data.unitId) practiceAgainParams.set('unit', data.unitId);
  if (data.lessonId) practiceAgainParams.set('lesson', data.lessonId);

  const campusHref = data.unitId
    ? `/dashboard?unit=${encodeURIComponent(data.unitId)}`
    : '/dashboard';

  // 6-Axis Spoken Fluency Radar Geometry (viewBox 0 0 260 220)
  const radarCx = 130;
  const radarCy = 110;
  const radarMaxR = 62;
  const radarDims = data.dimensions.slice(0, 6);
  const radarRings = [0.33, 0.66, 1.0];
  const radarDataPoints = radarDims.map((dim, idx) => {
    const pct = Math.min(100, Math.max(12, dim.score));
    return getRadarPoint(
      idx,
      radarDims.length,
      (pct / 100) * radarMaxR,
      radarCx,
      radarCy
    );
  });
  const radarPolygonPoints = radarDataPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');
  const radarAriaSummary = radarDims
    .map((dim) => `${dim.key} ${dim.score}%`)
    .join(', ');

  return (
    <>
      {/* Overall Summary Band — Expressive Coach & Fluency Score Hero */}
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
              gap: '18px',
              flexWrap: 'wrap',
            }}
          >
            <div className="feedback-hero-visuals">
              <SpeakUpCoachAvatar
                size={84}
                variant={
                  scorePct >= 80 || allRetriesMastered
                    ? 'celebrating'
                    : 'natural'
                }
              />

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
                  stroke={scoreTone.ringStrokeHex}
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
                  style={{
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '-0.02em',
                  }}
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
            </div>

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
            <Link href={campusHref} className="btn btn-outline-white">
              <Compass size={15} aria-hidden="true" />
              <span>{"← Today's Studio"}</span>
            </Link>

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
          </div>
        </div>
      </section>

      <div className="grid-12">
        {/* 6-Dimension Speaking Rubric + 6-Axis Radar — Pure-White Elevated Card */}
        <section className="mualim-card col-5" data-tour="feedback-rubric">
          <div className="card-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Session Rubric
              </div>
              <h2
                className="card-title"
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  color: '#064E3B',
                }}
              >
                How You Did
              </h2>
              <div className="card-subtitle">
                Six key areas of clear spoken English
              </div>
            </div>
          </div>

          {/* 6-Axis Spoken Fluency Radar Chart */}
          {radarDims.length >= 3 ? (
            <div className="fluency-radar-wrap">
              <svg
                width="260"
                height="220"
                viewBox="0 0 260 220"
                role="img"
                aria-label={`6-axis spoken fluency radar: ${radarAriaSummary}`}
                className="fluency-radar-svg"
              >
                {/* Concentric hexagon guide rings (33%, 66%, 100%) */}
                {radarRings.map((ratio) => {
                  const ringPts = radarDims
                    .map((_, idx) => {
                      const pt = getRadarPoint(
                        idx,
                        radarDims.length,
                        radarMaxR * ratio,
                        radarCx,
                        radarCy
                      );
                      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={ratio}
                      points={ringPts}
                      fill={
                        ratio === 1.0
                          ? 'rgba(15, 118, 110, 0.03)'
                          : 'none'
                      }
                      stroke={ratio === 1.0 ? '#94A3B8' : '#CBD5E1'}
                      strokeWidth={ratio === 1.0 ? '1.2' : '1'}
                      strokeDasharray={ratio === 1.0 ? undefined : '3 3'}
                    />
                  );
                })}

                {/* Radial spokes from center to each dimension vertex */}
                {radarDims.map((dim, idx) => {
                  const outer = getRadarPoint(
                    idx,
                    radarDims.length,
                    radarMaxR,
                    radarCx,
                    radarCy
                  );
                  return (
                    <line
                      key={`spoke-${dim.key}`}
                      x1={radarCx}
                      y1={radarCy}
                      x2={outer.x.toFixed(1)}
                      y2={outer.y.toFixed(1)}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Student fluency polygon */}
                <polygon
                  points={radarPolygonPoints}
                  fill="rgba(20, 152, 104, 0.22)"
                  stroke="#0F766E"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* Vertex dots */}
                {radarDataPoints.map((pt, idx) => (
                  <circle
                    key={`dot-${radarDims[idx]?.key ?? idx}`}
                    cx={pt.x.toFixed(1)}
                    cy={pt.y.toFixed(1)}
                    r="3.8"
                    fill="#04483C"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                  />
                ))}

                {/* Axis short labels */}
                {radarDims.map((dim, idx) => {
                  const labelPt = getRadarPoint(
                    idx,
                    radarDims.length,
                    radarMaxR + 17,
                    radarCx,
                    radarCy
                  );
                  const dx = labelPt.x - radarCx;
                  const anchor =
                    Math.abs(dx) < 8
                      ? 'middle'
                      : dx > 0
                        ? 'start'
                        : 'end';
                  const dy =
                    labelPt.y < radarCy - radarMaxR * 0.8
                      ? -2
                      : labelPt.y > radarCy + radarMaxR * 0.8
                        ? 8
                        : 3;
                  const shortTag =
                    RADAR_SHORT_LABELS[dim.key] ??
                    dim.key.split(' ')[0] ??
                    dim.key;
                  return (
                    <text
                      key={`label-${dim.key}`}
                      x={labelPt.x.toFixed(1)}
                      y={(labelPt.y + dy).toFixed(1)}
                      textAnchor={anchor}
                      fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#334155"
                    >
                      {shortTag}
                    </text>
                  );
                })}
              </svg>
            </div>
          ) : null}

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
            const dimTone = getProgressTone(dim.score);
            return (
              <div key={dim.key} className="skill-row">
                <div className="skill-row-top">
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: '#09111E',
                    }}
                  >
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
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 700,
                        padding: '3px 9px',
                      }}
                    >
                      {band.label}
                    </span>
                    <span
                      className="mono"
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 800,
                        color: dimTone.textHex,
                      }}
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
                  aria-valuenow={dimTone.clampedPct}
                >
                  <div
                    className={dimTone.fillClass}
                    style={{
                      width: dimTone.barWidthCss,
                    }}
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

        {/* Accessible Voice-Duel Coaching Cards */}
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

          <div className="feedback-deck-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Voice-Duel Guided Coaching
              </div>
              <h2
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  color: '#064E3B',
                }}
              >
                Sentences to Practice Again
              </h2>
              <p style={{ fontSize: '14.5px', color: '#334155', lineHeight: 1.5 }}>
                Compare slow and natural coach audio, then speak each sentence
                aloud to earn Fluency XP.
              </p>
            </div>

            {cards.length > 0 ? (
              <div
                className="deck-view-switcher"
                role="group"
                aria-label="Filter coaching retry cards"
                data-tour="feedback-filter"
              >
                <button
                  type="button"
                  className={`deck-view-btn ${cardFilter === 'all' ? 'active' : ''}`}
                  aria-pressed={cardFilter === 'all'}
                  onClick={() => setCardFilter('all')}
                >
                  <Layers size={16} aria-hidden="true" />
                  <span>All Cards ({cards.length})</span>
                </button>
                <button
                  type="button"
                  className={`deck-view-btn ${cardFilter === 'pending' ? 'active' : ''}`}
                  aria-pressed={cardFilter === 'pending'}
                  onClick={() => setCardFilter('pending')}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Needs Retry ({pendingCount})</span>
                </button>
              </div>
            ) : null}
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
          ) : visibleCards.length === 0 ? (
            <div className="mualim-card">
              <p style={{ color: 'var(--emerald-700)', fontWeight: 700, marginBottom: '8px' }}>
                Every retry card in this session is mastered!
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCardFilter('all')}
              >
                Show All {cards.length} Cards
              </button>
            </div>
          ) : (
            visibleCards.map((card, cardIdx) => (
              <div
                key={card.id}
                data-tour={
                  cardIdx === 0 ? 'feedback-coaching-card' : undefined
                }
              >
                <CoachingRetryCard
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
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}
