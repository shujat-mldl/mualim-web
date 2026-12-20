'use client';

import type { MouseEvent } from 'react';
import Link from 'next/link';
import { Dumbbell, Headphones, Layers, Volume2 } from 'lucide-react';

interface PracticeSubNavProps {
  activeStudio: 'vocabulary' | 'sound-stress' | 'skill-gym' | 'listening';
  unitId?: string;
  todayHref?: string;
  onSelectVocabularyView?: (mode: 'grid' | 'workout') => void;
}

export function PracticeSubNav({
  activeStudio,
  unitId,
  onSelectVocabularyView,
}: PracticeSubNavProps) {
  const unitSuffix =
    unitId && unitId !== 'all' ? `?unit=${encodeURIComponent(unitId)}` : '';
  const soundStressHref =
    unitId && unitId !== 'all'
      ? `/practice/vocabulary?unit=${encodeURIComponent(unitId)}&view=workout`
      : '/practice/vocabulary?view=workout';

  const handleVocabViewClick = (
    event: MouseEvent<HTMLAnchorElement>,
    mode: 'grid' | 'workout'
  ) => {
    if (
      !onSelectVocabularyView ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onSelectVocabularyView(mode);
  };

  return (
    <nav className="practice-subnav" aria-label="Practice studios">
      <div className="practice-subnav-tabs">
        <Link
          href={`/practice/vocabulary${unitSuffix}`}
          className={`practice-subnav-link ${
            activeStudio === 'vocabulary' ? 'active' : ''
          }`}
          aria-current={activeStudio === 'vocabulary' ? 'page' : undefined}
          onClick={(event) => handleVocabViewClick(event, 'grid')}
        >
          <Layers size={15} aria-hidden="true" />
          <span>Vocabulary Flashcards</span>
        </Link>

        <Link
          href={soundStressHref}
          className={`practice-subnav-link ${
            activeStudio === 'sound-stress' ? 'active' : ''
          }`}
          aria-current={activeStudio === 'sound-stress' ? 'page' : undefined}
          onClick={(event) => handleVocabViewClick(event, 'workout')}
        >
          <Volume2 size={15} aria-hidden="true" />
          <span>Sound &amp; Stress Gym</span>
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
    </nav>
  );
}
