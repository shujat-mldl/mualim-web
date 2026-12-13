'use client';

import type { RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Compass,
  Languages,
  Lock,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { getSpeakingRatioPct, type StudentShellProfile } from '@/types/domain';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface TopbarProps {
  pathname: string;
  drawerOpen: boolean;
  sidebarToggleRef?: RefObject<HTMLButtonElement | null>;
  onToggleSidebar: () => void;
  student: StudentShellProfile;
  fluencyXp: number;
  urduSupport: boolean;
  urduUpdating?: boolean;
  onToggleUrduSupport: () => void;
  sharedLabMode: boolean;
  onOpenLabInfo: () => void;
  onSignOut: () => void;
}

function getCurrentRouteLabel(pathname: string): string {
  if (pathname === '/dashboard') return 'Campus Constellation';
  if (pathname.startsWith('/learning-path')) return '20-Unit Learning Path';
  if (pathname.startsWith('/units/')) return 'Unit Classroom';
  if (pathname.startsWith('/lessons/')) return '5-Step Lesson';
  if (pathname.startsWith('/speaking-studio')) return 'AI Speaking Studio';
  if (pathname.startsWith('/practice/writing-grammar'))
    return 'Skill Gym · Writing & Grammar';
  if (pathname.startsWith('/practice/vocabulary')) return 'Vocabulary Deck';
  if (pathname.startsWith('/feedback')) return 'Speaking Feedback';
  if (pathname.startsWith('/progress')) return 'My Progress';
  if (pathname.startsWith('/placement')) return 'Spoken Placement Check';
  if (pathname.startsWith('/teacher')) return 'Cohort Analytics';
  return 'SpeakUp Campus';
}

export function Topbar({
  pathname,
  drawerOpen,
  sidebarToggleRef,
  onToggleSidebar,
  student,
  fluencyXp,
  urduSupport,
  urduUpdating = false,
  onToggleUrduSupport,
  sharedLabMode,
  onOpenLabInfo,
  onSignOut,
}: TopbarProps) {
  const isDashboard = pathname === '/dashboard';
  const isTeacherRoute = pathname.startsWith('/teacher');
  const isTeacherContext =
    isTeacherRoute ||
    student.role === 'teacher' ||
    student.role === 'coordinator';

  const routeLabel = getCurrentRouteLabel(pathname);
  const ratio = getSpeakingRatioPct(
    student.speakingTodayMin,
    student.writingTodayMin,
    student.listeningTodayMin
  );

  const headerClassName = isDashboard
    ? 'topbar topbar-floating'
    : isTeacherRoute
      ? 'topbar topbar-elevated topbar-teacher'
      : 'topbar topbar-elevated';

  return (
    <header className={headerClassName}>
      <div className="topbar-left">
        <button
          ref={sidebarToggleRef}
          type="button"
          className="hud-map-trigger"
          onClick={onToggleSidebar}
          title={drawerOpen ? 'Close quick-jump map' : 'Open quick-jump map'}
          aria-label={drawerOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-controls="mainSidebar"
          aria-expanded={drawerOpen}
        >
          <Compass size={16} aria-hidden="true" />
          <span className="hud-map-label">Map</span>
        </button>

        <Link
          href="/dashboard"
          className="hud-brand-link"
          aria-label="SpeakUp by Mualim — Campus Constellation"
        >
          <BrandLogo
            variant="lockup"
            size={24}
            surface={isDashboard ? 'on-dark' : 'light'}
            priority
          />
        </Link>

        {!isDashboard && !isTeacherRoute ? (
          <nav className="hud-route-nav" aria-label="Breadcrumb">
            <Link href="/dashboard" className="hud-back-constellation-pill">
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Constellation</span>
            </Link>
            <span className="hud-route-crumb breadcrumb-current">
              {routeLabel}
            </span>
          </nav>
        ) : isTeacherRoute ? (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span className="breadcrumb-current">{routeLabel}</span>
          </nav>
        ) : null}
      </div>

      <div className="topbar-right">
        {isTeacherContext ? (
          <span className="badge badge-teal">
            School Analytics · Read-Only
          </span>
        ) : (
          <>
            <span
              className="speaking-pill-top"
              title={`Daily speaking goal (${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min) and active speaking share (${ratio}%, goal 50%+). Only active student speech counts.`}
            >
              <span className="speaking-dot" aria-hidden="true" />
              <span>
                {student.speakingTodayMin}/{student.dailySpeakingGoalMin}m ·{' '}
                {ratio}% speaking
              </span>
            </span>

            <span
              className="xp-pill-top mono"
              title="Total Fluency XP earned from speaking turns, lessons, and coaching retries"
              aria-live="polite"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{fluencyXp.toLocaleString()} XP</span>
            </span>

            <button
              type="button"
              className={`urdu-hud-pill ${urduSupport ? 'is-on' : 'is-off'}`}
              aria-pressed={urduSupport}
              disabled={urduUpdating}
              onClick={onToggleUrduSupport}
              title="Toggle Nastaliq Urdu glosses across the app"
            >
              <Languages size={13} aria-hidden="true" />
              <span>{urduSupport ? 'Urdu: ON' : 'Urdu: OFF'}</span>
            </button>
          </>
        )}

        {sharedLabMode ? (
          <button
            type="button"
            className="lab-neutral-pill"
            onClick={onOpenLabInfo}
            aria-label="Shared Lab Mode"
            title="Shared Lab Mode active: clears drafts and transcripts on sign-out and warns after 8 minutes of inactivity"
          >
            <Lock size={13} aria-hidden="true" />
            <span>Shared Lab Mode</span>
          </button>
        ) : null}

        <span
          className="hud-avatar-chip"
          aria-hidden="true"
          title={`${student.fullName} · ${student.currentStage} Stage`}
        >
          {student.initials}
        </span>

        <button
          type="button"
          className="signout-pill-top"
          onClick={onSignOut}
          aria-label="Sign Out"
          title="Sign out"
        >
          <LogOut size={14} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
