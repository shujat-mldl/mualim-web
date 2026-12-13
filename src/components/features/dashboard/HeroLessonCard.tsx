import Link from 'next/link';
import { Mic, Play } from 'lucide-react';
import type { RecommendedLessonSummary } from '@/types/domain';

interface HeroLessonCardProps {
  lesson: RecommendedLessonSummary;
}

export function HeroLessonCard({ lesson }: HeroLessonCardProps) {
  const stepProgress = Math.round(
    (lesson.stepsDone / Math.max(1, lesson.totalSteps)) * 100
  );

  const unitLabel = `UNIT ${String(lesson.unitNumber).padStart(2, '0')}`;

  return (
    <section
      className="mualim-card hero-lesson-card col-8"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span
            className="badge mono"
            style={{
              background: 'rgba(16, 185, 129, 0.18)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              color: '#6EE7B7',
              letterSpacing: '0.06em',
            }}
          >
            {unitLabel}
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: '#94A3B8',
            }}
          >
            Next Recommended Lesson
          </span>
        </div>

        <h2>{lesson.title}</h2>
        <p>{lesson.summary}</p>

        <div style={{ margin: '18px 0 22px', maxWidth: '500px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12.5px',
              color: '#CBD5E1',
              marginBottom: '7px',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span className="meta-inline">
              <Mic size={14} aria-hidden="true" style={{ color: '#34D399' }} />
              <span>
                {lesson.speakingMin} min speaking / {lesson.totalMin} min total
              </span>
            </span>
            <strong className="mono" style={{ color: '#FFFFFF' }}>
              {lesson.stepsDone} of {lesson.totalSteps} steps ({stepProgress}%)
            </strong>
          </div>

          <div
            role="progressbar"
            aria-label="Recommended lesson step completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, stepProgress))}
            style={{
              background: 'rgba(255, 255, 255, 0.14)',
              height: '8px',
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.min(100, Math.max(0, stepProgress))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
                borderRadius: '999px',
                boxShadow: '0 0 12px rgba(52, 211, 153, 0.45)',
                transition: 'width 0.35s ease',
              }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <Link
          href={`/lessons/${lesson.lessonId}`}
          className="btn btn-white btn-lg"
        >
          <Play size={16} aria-hidden="true" />
          <span>Continue Learning</span>
        </Link>

        <Link href="/speaking-studio" className="btn btn-outline-white">
          <Mic size={16} aria-hidden="true" />
          <span>Practice Speaking Now</span>
        </Link>
      </div>
    </section>
  );
}
