'use client';

import Link from 'next/link';
import { ArrowLeft, Dumbbell, Headphones, Layers } from 'lucide-react';

interface PracticeSubNavProps {
  activeStudio: 'vocabulary' | 'skill-gym' | 'listening';
  unitId?: string;
  todayHref?: string;
}

export function PracticeSubNav({
  activeStudio,
  unitId,
  todayHref,
}: PracticeSubNavProps) {
  const unitSuffix =
    unitId && unitId !== 'all' ? `?unit=${encodeURIComponent(unitId)}` : '';
  const resolvedTodayHref = todayHref ?? `/dashboard${unitSuffix}`;

  return (
    <nav className="practice-subnav" aria-label="Practice studios">
      <div className="practice-subnav-tabs">
        <Link
          href={`/practice/vocabulary${unitSuffix}`}
          className={`practice-subnav-link ${
            activeStudio === 'vocabulary' ? 'active' : ''
          }`}
          aria-current={activeStudio === 'vocabulary' ? 'page' : undefined}
        >
          <Layers size={15} aria-hidden="true" />
          <span>Vocabulary Flashcards</span>
        </Link>

        <Link
          href={`/practice/writing-grammar${unitSuffix}`}
          className={`practice-subnav-link ${
            activeStudio === 'skill-gym' ? 'active' : ''
          }`}
          aria-current={activeStudio === 'skill-gym' ? 'page' : undefined}
        >
          <Dumbbell size={15} aria-hidden="true" />
          <span>Skill Gym · Grammar &amp; Writing</span>
        </Link>

        <Link
          href={`/practice/listening${unitSuffix}`}
          className={`practice-subnav-link ${
            activeStudio === 'listening' ? 'active' : ''
          }`}
          aria-current={activeStudio === 'listening' ? 'page' : undefined}
        >
          <Headphones size={15} aria-hidden="true" />
          <span>Listening Quests</span>
        </Link>
      </div>

      <Link href={resolvedTodayHref} className="practice-subnav-today-link">
        <ArrowLeft size={14} aria-hidden="true" />
        <span>Today’s Studio</span>
      </Link>
    </nav>
  );
}
