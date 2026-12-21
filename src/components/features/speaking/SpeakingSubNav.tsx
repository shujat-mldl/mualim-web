'use client';

import Link from 'next/link';
import { Mic, Sparkles, Users } from 'lucide-react';

interface SpeakingSubNavProps {
  activeSurface: 'coach' | 'partner' | 'feedback';
  unitId?: string;
  lessonId?: string;
  topicTitle?: string;
}

function buildSpeakingHref(
  mode: 'coach' | 'partner',
  unitId?: string,
  lessonId?: string,
  topicTitle?: string
): string {
  const params = new URLSearchParams();
  if (mode === 'partner') {
    params.set('mode', 'partner');
  }
  if (unitId) params.set('unit', unitId);
  if (lessonId) params.set('lesson', lessonId);
  if (topicTitle) params.set('topic', topicTitle);
  const query = params.toString();
  return query ? `/speaking-studio?${query}` : '/speaking-studio';
}

export function SpeakingSubNav({
  activeSurface,
  unitId,
  lessonId,
  topicTitle,
}: SpeakingSubNavProps) {
  const coachHref = buildSpeakingHref('coach', unitId, lessonId, topicTitle);
  const partnerHref = buildSpeakingHref(
    'partner',
    unitId,
    lessonId,
    topicTitle
  );

  return (
    <nav
      className="speaking-subnav print-hide"
      aria-label="Speaking destinations"
    >
      <div className="speaking-subnav-tabs">
        <Link
          href={coachHref}
          className={`speaking-subnav-link ${
            activeSurface === 'coach' ? 'active' : ''
          }`}
          aria-current={activeSurface === 'coach' ? 'page' : undefined}
        >
          <Mic size={15} aria-hidden="true" />
          <span>1-on-1 AI Coach</span>
        </Link>

        <Link
          href={partnerHref}
          className={`speaking-subnav-link ${
            activeSurface === 'partner' ? 'active' : ''
          }`}
          aria-current={activeSurface === 'partner' ? 'page' : undefined}
        >
          <Users size={15} aria-hidden="true" />
          <span>2-Up Classmate Partner</span>
        </Link>

        <Link
          href="/feedback/latest"
          className={`speaking-subnav-link ${
            activeSurface === 'feedback' ? 'active' : ''
          }`}
          aria-current={activeSurface === 'feedback' ? 'page' : undefined}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>Speaking Feedback</span>
        </Link>
      </div>
    </nav>
  );
}
