'use client';

import type { RefObject } from 'react';
import Link from 'next/link';
import { Lock, LogOut, PanelLeft, Sparkles } from 'lucide-react';
import { getSpeakingRatioPct, type StudentShellProfile } from '@/types/domain';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface TopbarProps {
  pathname: string;
  sidebarCollapsed: boolean;
  mobileSidebarOpen?: boolean;
  sidebarToggleRef?: RefObject<HTMLButtonElement | null>;
  onToggleSidebar: () => void;
  student: StudentShellProfile;
  fluencyXp: number;
  sharedLabMode: boolean;
  onOpenLabInfo: () => void;
  onSignOut: () => void;
}

function getBreadcrumbs(
  pathname: string,
  activeUnitId: string
): BreadcrumbItem[] {
  if (pathname === '/dashboard') {
    return [{ label: 'Dashboard' }];
  }
  if (pathname.startsWith('/learning-path')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Learning Path' },
    ];
  }
  if (pathname.startsWith('/units/')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Learning Path', href: '/learning-path' },
      { label: 'Current Unit' },
    ];
  }
  if (pathname.startsWith('/lessons/')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Current Unit', href: `/units/${activeUnitId}` },
      { label: 'Lesson Workspace' },
    ];
  }
  if (pathname.startsWith('/speaking-studio')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Speaking Studio' },
    ];
  }
  if (pathname.startsWith('/practice/writing-grammar')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Writing & Grammar' },
    ];
  }
  if (pathname.startsWith('/practice/vocabulary')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Vocabulary' },
    ];
  }
  if (pathname.startsWith('/feedback')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Speaking Feedback' },
    ];
  }
  if (pathname.startsWith('/progress')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'My Progress' },
    ];
  }
  if (pathname.startsWith('/placement')) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Spoken Placement Check' },
    ];
  }
  if (pathname.startsWith('/teacher')) {
    return [{ label: 'Cohort Analytics' }];
  }

  return [{ label: 'Dashboard', href: '/dashboard' }];
}

export function Topbar({
  pathname,
  sidebarCollapsed,
  mobileSidebarOpen = false,
  sidebarToggleRef,
  onToggleSidebar,
  student,
  fluencyXp,
  sharedLabMode,
  onOpenLabInfo,
  onSignOut,
}: TopbarProps) {
  const isDashboard = pathname === '/dashboard';
  const isTeacherContext =
    pathname.startsWith('/teacher') ||
    student.role === 'teacher' ||
    student.role === 'coordinator';
  const breadcrumbs = getBreadcrumbs(pathname, student.activeUnitId);
  const ratio = getSpeakingRatioPct(
    student.speakingTodayMin,
    student.writingTodayMin,
    student.listeningTodayMin
  );

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          ref={sidebarToggleRef}
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-controls="mainSidebar"
          aria-expanded={mobileSidebarOpen ? true : !sidebarCollapsed}
          style={{ padding: '6px 8px', minWidth: '36px', minHeight: '36px' }}
        >
          <PanelLeft size={16} aria-hidden="true" />
        </button>

        <nav className="breadcrumb" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            if (isLast || !crumb.href) {
              return (
                <span key={crumb.label} className="breadcrumb-current">
                  {crumb.label}
                </span>
              );
            }
            return (
              <span
                key={crumb.label}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Link href={crumb.href} className="breadcrumb-link">
                  {crumb.label}
                </Link>
                <span aria-hidden="true">/</span>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="topbar-right">
        {isTeacherContext ? (
          <span className="badge badge-teal">
            School Analytics · Read-Only
          </span>
        ) : (
          <>
            {!isDashboard ? (
              <span
                className="speaking-pill-top"
                title={`Daily speaking goal (${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min) and active speaking share (${ratio}%, goal 50%+). Only active student speech counts.`}
              >
                <span className="speaking-dot" aria-hidden="true" />
                {student.speakingTodayMin}/{student.dailySpeakingGoalMin} min ·{' '}
                {ratio}%
              </span>
            ) : null}

            <span
              className="xp-pill-top mono"
              title="Total Fluency XP earned from speaking turns, lessons, and coaching retries"
              aria-live="polite"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{fluencyXp.toLocaleString()} XP</span>
            </span>
          </>
        )}

        {sharedLabMode ? (
          <button
            type="button"
            className="lab-neutral-pill"
            onClick={onOpenLabInfo}
            title="Shared Lab Mode active: clears drafts and transcripts on sign-out and warns after 8 minutes of inactivity"
          >
            <Lock size={13} aria-hidden="true" />
            <span>Shared Lab Mode</span>
          </button>
        ) : null}

        <button
          type="button"
          className="signout-pill-top"
          onClick={onSignOut}
          title="Sign out"
        >
          <LogOut size={14} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
