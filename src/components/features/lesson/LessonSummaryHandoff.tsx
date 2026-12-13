'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Compass,
  Dumbbell,
  Layers,
  Map,
  Mic,
} from 'lucide-react';
import { LESSON_STEP_DEFS } from '@/components/features/lesson/FiveStepStepper';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { isLessonMilestoneEligible } from '@/lib/curriculum/progress-logic';
import type { CurriculumLesson, CurriculumUnit } from '@/types/domain';

interface LessonSummaryHandoffProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  completedSteps: number[];
  fluencyXp: number;
  speakingTodayMin: number;
  onJumpToStep: (stepIndex: number) => void;
}

export function LessonSummaryHandoff({
  unit,
  lesson,
  completedSteps,
  fluencyXp,
  speakingTodayMin,
  onJumpToStep,
}: LessonSummaryHandoffProps) {
  const missingSteps = [0, 1, 2, 3].filter(
    (idx) => !completedSteps.includes(idx)
  );
  const milestoneReached = isLessonMilestoneEligible(completedSteps);
  const studioHref = `/speaking-studio?unit=${encodeURIComponent(unit.id)}&lesson=${encodeURIComponent(lesson.id)}&topic=${encodeURIComponent(lesson.title)}`;

  const sortedLessons = [...unit.lessons].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
  const currentLessonIdx = sortedLessons.findIndex((l) => l.id === lesson.id);
  const nextLesson =
    currentLessonIdx >= 0 ? sortedLessons[currentLessonIdx + 1] : undefined;

  return (
    <div className="summary-launchpad">
      {milestoneReached ? (
        <div className="milestone-banner summary-celebration-hero">
          <div className="summary-celebration-left">
            <SpeakUpCoachAvatar variant="celebrating" size={88} />
            <div>
              <span
                className="badge badge-emerald"
                style={{ marginBottom: '6px' }}
              >
                <Award size={14} aria-hidden="true" />
                <span>Lesson Milestone Reached · +50 Fluency XP</span>
              </span>
              <h2
                style={{
                  fontSize: '21px',
                  fontWeight: 800,
                  color: 'var(--emerald-700)',
                }}
              >
                Unit {unit.orderIndex} Lesson Mastered!
              </h2>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink-700)',
                  marginTop: '3px',
                }}
              >
                Your Fluency XP ({fluencyXp} XP) and unit constellation progress
                have been updated.
              </p>
            </div>
          </div>

          <span
            className="badge badge-teal mono"
            style={{ fontSize: '13.5px', padding: '7px 14px' }}
          >
            {fluencyXp} XP
          </span>
        </div>
      ) : (
        <div
          className="mualim-card"
          style={{
            background: 'var(--amber-50)',
            borderColor: 'var(--amber-200)',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              marginBottom: '12px',
              flexWrap: 'wrap',
            }}
          >
            <SpeakUpCoachAvatar variant="celebrating" size={72} />
            <div>
              <h2
                style={{
                  fontSize: '17px',
                  fontWeight: 800,
                  color: 'var(--amber-700)',
                }}
              >
                Almost there — finish these steps to unlock +50 Fluency XP
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--ink-700)' }}>
                Jump straight back to any remaining step below, then return for
                your live Speaking Studio chat.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {missingSteps.map((stepIdx) => {
              const def = LESSON_STEP_DEFS[stepIdx];
              if (!def) return null;
              return (
                <div
                  key={stepIdx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#FFFFFF',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--amber-200)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--ink-900)',
                    }}
                  >
                    {def.short}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onJumpToStep(stepIdx)}
                  >
                    Go to Step {stepIdx + 1} →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Speaking Studio Handoff Card */}
      <div className="summary-studio-handoff">
        <div>
          <h3 style={{ fontSize: '19px', fontWeight: 800, marginBottom: '6px' }}>
            Ready to put it into live conversation?
          </h3>
          <p
            style={{
              fontSize: '14.5px',
              color: 'var(--ink-700)',
              maxWidth: '640px',
            }}
          >
            You&apos;ve rehearsed the key concepts, spoken warm-up, grammar, and
            writing for <strong>{lesson.title}</strong>. Next, join your AI
            coach in the <strong>Speaking Studio</strong>.
          </p>
        </div>

        <Link href={studioHref} className="btn btn-primary btn-lg">
          <Mic size={16} aria-hidden="true" />
          <span>Open AI Speaking Studio</span>
        </Link>
      </div>

      {/* Live Lesson Metrics */}
      <div className="grid-12" style={{ margin: '18px 0' }}>
        <div
          className="mualim-card col-4"
          style={{
            background: 'var(--teal-50)',
            borderColor: 'var(--teal-100)',
          }}
        >
          <div className="kpi-eyebrow" style={{ color: 'var(--teal-700)' }}>
            Steps Completed
          </div>
          <div
            className="mono"
            style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}
          >
            {completedSteps.length} / 5
          </div>
        </div>

        <div
          className="mualim-card col-4"
          style={{ background: 'var(--surface-muted)' }}
        >
          <div className="kpi-eyebrow">Speaking Today</div>
          <div
            className="mono"
            style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}
          >
            {speakingTodayMin} min
          </div>
        </div>

        <div
          className="mualim-card col-4"
          style={{
            background: 'var(--emerald-50)',
            borderColor: 'var(--emerald-100)',
          }}
        >
          <div className="kpi-eyebrow" style={{ color: 'var(--emerald-700)' }}>
            Next Step
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '8px' }}>
            AI Speaking Studio
          </div>
        </div>
      </div>

      {/* Connected Constellation Nodes Launch Strip */}
      <div className="summary-constellation-strip">
        <div className="kpi-eyebrow" style={{ marginBottom: '10px' }}>
          Connected Constellation Nodes
        </div>
        <div className="summary-constellation-grid">
          {nextLesson ? (
            <Link
              href={`/lessons/${nextLesson.id}`}
              className="summary-node-tile"
            >
              <ArrowRight size={16} aria-hidden="true" />
              <div>
                <div className="summary-node-title">
                  Next Lesson · L{nextLesson.orderIndex}
                </div>
                <div className="summary-node-sub">{nextLesson.title}</div>
              </div>
            </Link>
          ) : (
            <Link href={`/units/${unit.id}`} className="summary-node-tile">
              <Map size={16} aria-hidden="true" />
              <div>
                <div className="summary-node-title">
                  Unit {unit.orderIndex} Quest Hub
                </div>
                <div className="summary-node-sub">
                  Review unit lessons &amp; checkpoint
                </div>
              </div>
            </Link>
          )}

          <Link
            href={`/practice/vocabulary?unit=${encodeURIComponent(unit.id)}`}
            className="summary-node-tile"
          >
            <Layers size={16} aria-hidden="true" />
            <div>
              <div className="summary-node-title">Unit Vocabulary Deck</div>
              <div className="summary-node-sub">
                Pronunciation &amp; IPA cards
              </div>
            </div>
          </Link>

          <Link
            href={`/practice/writing-grammar?unit=${encodeURIComponent(unit.id)}`}
            className="summary-node-tile"
          >
            <Dumbbell size={16} aria-hidden="true" />
            <div>
              <div className="summary-node-title">Unit Skill Gym</div>
              <div className="summary-node-sub">
                Zero-penalty drills &amp; writing
              </div>
            </div>
          </Link>

          <Link
            href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
            className="summary-node-tile is-campus"
          >
            <Compass size={16} aria-hidden="true" />
            <div>
              <div className="summary-node-title">
                ← Return to Spider-Web Campus
              </div>
              <div className="summary-node-sub">
                Explore Unit {unit.orderIndex} on the map
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
