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
        <span
          className="badge"
          style={{
            background: 'rgba(255, 255, 255, 0.18)',
            color: '#FFFFFF',
          }}
        >
          Next Recommended Lesson · Unit {lesson.unitNumber}
        </span>

        <h2>{lesson.title}</h2>
        <p>{lesson.summary}</p>

        <div style={{ margin: '18px 0 20px', maxWidth: '500px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12.5px',
              color: '#CCFBF1',
              marginBottom: '6px',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span className="meta-inline">
              <Mic size={14} aria-hidden="true" />
              <span>
                {lesson.speakingMin} min speaking / {lesson.totalMin} min total
              </span>
            </span>
            <strong className="mono" style={{ color: '#FFFFFF' }}>
              {lesson.stepsDone} of {lesson.totalSteps} steps ({stepProgress}%)
            </strong>
          </div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              height: '8px',
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.min(100, Math.max(0, stepProgress))}%`,
                height: '100%',
                background: '#5EEAD4',
                borderRadius: '999px',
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
