'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Mic, Play, Volume2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateUnitVocabMastery } from '@/lib/curriculum/mastery-rules';
import { getLessonStatus } from '@/lib/curriculum/progress-logic';
import { updateUrduSupportAction } from '@/lib/progress/actions';
import { speakEnglishText } from '@/lib/speech/tts';
import type { CurriculumUnit, LessonProgressRecord } from '@/types/domain';

interface UnitOverviewClientProps {
  unit: CurriculumUnit;
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitProgressPct: number;
  unitVocabMasteredCount: number;
  initialUrduSupport: boolean;
}

export function UnitOverviewClient({
  unit,
  progressByLessonId,
  unitProgressPct,
  unitVocabMasteredCount,
  initialUrduSupport,
}: UnitOverviewClientProps) {
  const vocabMastery = evaluateUnitVocabMastery({
    totalUnitVocab: unit.vocab.length,
    verifiedOrPracticedCount: unitVocabMasteredCount,
  });
  const { showToast } = useToast();
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [, startTransition] = useTransition();

  const recommendedLesson =
    unit.lessons.find(
      (lesson) =>
        getLessonStatus(
          lesson,
          progressByLessonId[lesson.id]?.completedSteps ?? []
        ) === 'active'
    ) ??
    unit.lessons.find(
      (lesson) =>
        getLessonStatus(
          lesson,
          progressByLessonId[lesson.id]?.completedSteps ?? []
        ) === 'upcoming'
    ) ??
    unit.lessons[0];

  function handleToggleUrdu() {
    const next = !urduSupport;
    setUrduSupport(next);
    startTransition(async () => {
      await updateUrduSupportAction({ enabled: next });
    });
  }

  function handleSpeakWord(word: string) {
    const spoken = speakEnglishText(word);
    if (!spoken) {
      showToast(
        `Audio playback is unavailable in this browser — practice saying "${word}" aloud.`,
        'warn'
      );
    }
  }

  const studioTopicParam = encodeURIComponent(unit.title);
  const checkpointTopicParam = encodeURIComponent(
    `Unit ${unit.orderIndex} Speaking Checkpoint: ${unit.title}`
  );

  return (
    <>
      {/* Unit Hero Card */}
      <section
        className="mualim-card"
        style={{
          marginBottom: '20px',
          background: 'linear-gradient(to right, #F0FDFA, #FFFFFF 55%)',
          borderColor: 'var(--teal-100)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ maxWidth: '740px' }}>
            <div
              style={{
                display: 'flex',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '8px',
              }}
            >
              <span className="badge badge-teal">
                Unit {unit.orderIndex} · {unit.stage} Stage
              </span>
              <span className="badge badge-neutral">{unit.focusSkills}</span>
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 800 }}>{unit.title}</h1>
            <p
              style={{
                fontSize: '14.5px',
                color: 'var(--ink-700)',
                marginTop: '6px',
              }}
            >
              {unit.summary}
            </p>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--teal-700)',
                marginTop: '6px',
              }}
            >
              <strong>Why it matters:</strong> {unit.whyItMatters}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
            {recommendedLesson ? (
              <Link
                href={`/lessons/${recommendedLesson.id}`}
                className="btn btn-primary"
              >
                <Play size={16} aria-hidden="true" />
                <span>Open Lesson</span>
              </Link>
            ) : null}
            <Link
              href={`/speaking-studio?topic=${studioTopicParam}`}
              className="btn btn-secondary"
            >
              <Mic size={16} aria-hidden="true" />
              <span>Speaking Studio</span>
            </Link>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            flexWrap: 'wrap',
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid var(--teal-100)',
          }}
        >
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12.5px',
                fontWeight: 600,
                marginBottom: '5px',
              }}
            >
              <span>Unit Progress</span>
              <span className="mono">{unitProgressPct}%</span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${unitProgressPct === 100 ? 'emerald' : ''}`}
                style={{ width: `${unitProgressPct}%` }}
              />
            </div>
          </div>

          <div
            className="meta-inline"
            style={{
              fontSize: '13px',
              color: 'var(--teal-700)',
              fontWeight: 600,
            }}
          >
            <Mic size={14} aria-hidden="true" />
            <span>{unit.speakingTargetMin} min active speaking in this unit</span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleToggleUrdu}
            aria-pressed={urduSupport}
          >
            Urdu Support: <strong>{urduSupport ? 'ON' : 'OFF'}</strong>
          </button>
        </div>
      </section>

      <div className="grid-12">
        {/* Ordered Lesson List + Speaking Checkpoint */}
        <section className="mualim-card col-7">
          <div className="card-header">
            <div>
              <h2 className="card-title">Lessons in This Unit</h2>
              <div className="card-subtitle">
                Complete lessons in order to prepare for the unit speaking
                checkpoint
              </div>
            </div>
          </div>

          {unit.lessons.length === 0 ? (
            <p style={{ fontSize: '13.5px', color: 'var(--ink-500)' }}>
              Lessons for this Advanced stage unit unlock after Milestone
              Checkpoint 2.
            </p>
          ) : (
            unit.lessons.map((lesson, idx) => {
              const completedSteps =
                progressByLessonId[lesson.id]?.completedSteps ?? [];
              const status = getLessonStatus(lesson, completedSteps);

              return (
                <div
                  key={lesson.id}
                  className="list-item-row"
                  style={
                    status === 'active'
                      ? {
                          borderColor: 'var(--teal-600)',
                          background: 'var(--teal-50)',
                        }
                      : undefined
                  }
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 700,
                        flexShrink: 0,
                        background:
                          status === 'completed'
                            ? 'var(--emerald-600)'
                            : status === 'active'
                              ? 'var(--teal-600)'
                              : 'var(--border-subtle)',
                        color:
                          status === 'upcoming' ? 'var(--ink-700)' : '#FFFFFF',
                      }}
                    >
                      {status === 'completed' ? '✓' : idx + 1}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>
                        {lesson.title}
                      </div>
                      <div
                        style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}
                      >
                        {lesson.speakingMin} min speaking · {lesson.totalMin}{' '}
                        min total
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/lessons/${lesson.id}`}
                    className={`btn ${status === 'active' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  >
                    {status === 'completed'
                      ? 'Review'
                      : status === 'active'
                        ? 'Continue'
                        : 'Start'}
                  </Link>
                </div>
              );
            })
          )}

          <div className="checkpoint-banner" style={{ marginTop: '16px' }}>
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '14px',
                  color: 'var(--teal-700)',
                }}
              >
                Unit {unit.orderIndex} Speaking Checkpoint
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--ink-700)' }}>
                A short 2-minute spoken summary to confirm you are ready for the
                next unit.
              </div>
            </div>
            <Link
              href={`/speaking-studio?topic=${checkpointTopicParam}`}
              className="btn btn-primary btn-sm"
            >
              Try Checkpoint
            </Link>
          </div>
        </section>

        {/* Learning Objectives + Key Words Preview */}
        <div
          className="col-5"
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          <section className="mualim-card">
            <h2 className="card-title" style={{ marginBottom: '10px' }}>
              What You Will Be Able to Do
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                color: 'var(--ink-700)',
                fontSize: '13.5px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {unit.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>

          <section className="mualim-card">
            <div className="card-header" style={{ marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 className="card-title">Key Words ({unit.vocab.length})</h2>
                {unit.vocab.length > 0 ? (
                  <span
                    className={`badge mono ${
                      vocabMastery.passed ? 'badge-emerald' : 'badge-neutral'
                    }`}
                  >
                    {vocabMastery.passed
                      ? `✓ ${vocabMastery.masteredPct}% Mastered`
                      : `${unitVocabMasteredCount}/${unit.vocab.length} · Goal 75%`}
                  </span>
                ) : null}
              </div>
              <Link
                href={`/practice/vocabulary?unit=${unit.id}`}
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--teal-700)' }}
              >
                Practice Deck →
              </Link>
            </div>

            {unit.vocab.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
                Vocabulary cards will appear once this unit unlocks.
              </p>
            ) : (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                {unit.vocab.slice(0, 4).map((item) => (
                  <div
                    key={item.word}
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      background: 'var(--surface-muted)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '14.5px' }}>
                          {item.word}
                        </strong>
                        <span
                          className="mono"
                          style={{
                            fontSize: '12px',
                            color: 'var(--ink-500)',
                            marginLeft: '6px',
                          }}
                        >
                          {item.ipa}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 8px' }}
                        aria-label={`Listen to ${item.word}`}
                        onClick={() => handleSpeakWord(item.word)}
                      >
                        <Volume2 size={15} aria-hidden="true" />
                      </button>
                    </div>

                    {urduSupport ? <UrduGloss text={item.urdu} /> : null}

                    <div
                      style={{
                        fontSize: '13px',
                        color: 'var(--ink-700)',
                        marginTop: '6px',
                      }}
                    >
                      &ldquo;{item.ex}&rdquo;
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
