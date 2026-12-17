'use client';

import type { RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  GraduationCap,
  HelpCircle,
  Languages,
  Lock,
  LogOut,
  Menu,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { StudentShellProfile } from '@/types/domain';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PrimaryNavItem {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
}

const PRIMARY_NAV_ITEMS: PrimaryNavItem[] = [
  {
    label: 'Today',
    href: '/dashboard',
    isActive: (pathname) => pathname === '/dashboard',
  },
  {
    label: 'Learning Path',
    href: '/learning-path',
    isActive: (pathname) =>
      pathname.startsWith('/learning-path') || pathname.startsWith('/units/'),
  },
  {
    label: 'Speaking Studio',
    href: '/speaking-studio',
    isActive: (pathname) =>
      pathname.startsWith('/speaking-studio') ||
      pathname.startsWith('/feedback'),
  },
  {
    label: 'Practice',
    href: '/practice/vocabulary',
    isActive: (pathname) => pathname.startsWith('/practice/'),
  },
  {
    label: 'Progress',
    href: '/progress',
    isActive: (pathname) => pathname.startsWith('/progress'),
  },
  {
    label: 'IELTS',
    href: '/ielts',
    isActive: (pathname) => pathname.startsWith('/ielts'),
  },
];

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
  isGuideActive?: boolean;
  onOpenGuide?: () => void;
  sharedLabMode: boolean;
  onOpenLabInfo: () => void;
  onSignOut: () => void;
}

function getCurrentRouteLabel(pathname: string): string {
  if (pathname === '/dashboard') return "Today's Studio";
  if (pathname.startsWith('/learning-path')) return 'Quest Learning Path';
  if (pathname.startsWith('/units/')) return 'Unit Classroom';
  if (pathname.startsWith('/lessons/')) return '5-Step Lesson';
  if (pathname.startsWith('/speaking-studio')) return 'AI Speaking Studio';
  if (pathname.startsWith('/practice/writing-grammar'))
    return 'Skill Gym · Writing & Grammar';
  if (pathname.startsWith('/practice/vocabulary')) return 'Vocabulary Deck';
  if (pathname.startsWith('/feedback')) return 'Speaking Feedback';
  if (pathname.startsWith('/progress')) return 'My Progress';
  if (pathname === '/ielts') return 'IELTS Preparation Studio';
  if (pathname.startsWith('/ielts/simulations/'))
    return 'IELTS Mock & Recall Lab';
  if (pathname.startsWith('/ielts/')) return 'IELTS 5-Stage Lesson';
  if (pathname.startsWith('/placement')) return 'Spoken Placement Check';
  if (pathname.startsWith('/teacher')) return 'Cohort Analytics';
  return 'SpeakUp by Mualim';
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
  isGuideActive = false,
  onOpenGuide,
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

  const headerClassName = isTeacherRoute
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
          title={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-label={drawerOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-controls="mainSidebar"
          aria-expanded={drawerOpen}
        >
          <Menu size={18} aria-hidden="true" />
          <span className="hud-map-label">Menu</span>
        </button>

        <Link
          href="/dashboard"
          className="hud-brand-link"
          aria-label="SpeakUp by Mualim — Today's Studio"
        >
          <BrandLogo variant="lockup" size={42} surface="light" priority />
        </Link>

        {!isTeacherRoute ? (
          <>
            <nav className="topbar-primary-nav" aria-label="Primary">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = item.isActive(pathname);
                const isIelts = item.href === '/ielts';
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`topbar-nav-pill ${isIelts ? 'topbar-nav-pill-ielts' : ''} ${active ? 'active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {isIelts ? (
                      <GraduationCap size={14} aria-hidden="true" />
                    ) : null}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {!isDashboard ? (
              <Link
                href="/dashboard"
                className="hud-back-today-pill"
                aria-label="Back to Today"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Today</span>
              </Link>
            ) : null}
          </>
        ) : (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span className="breadcrumb-current">{routeLabel}</span>
          </nav>
        )}
      </div>

      <div className="topbar-right">
        {isTeacherContext ? (
          <span className="badge badge-teal">
            School Analytics · Read-Only
          </span>
        ) : (
          <>
            <span
              className="xp-pill-top mono"
              title="Total Fluency XP earned from speaking turns, lessons, and coaching retries"
              aria-live="polite"
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{fluencyXp.toLocaleString()} XP</span>
            </span>

            <button
              type="button"
              className={`urdu-hud-pill ${urduSupport ? 'is-on' : 'is-off'}`}
              data-tour="topbar-urdu-xp"
              aria-pressed={urduSupport}
              disabled={urduUpdating}
              onClick={onToggleUrduSupport}
              title="Toggle Nastaliq Urdu glosses across the app"
            >
              <Languages size={15} aria-hidden="true" />
              <span>{urduSupport ? 'Urdu: ON' : 'Urdu: OFF'}</span>
            </button>

            <button
              type="button"
              className={`guide-hud-pill${isGuideActive ? ' is-active' : ''}`}
              onClick={onOpenGuide}
              aria-pressed={isGuideActive}
              aria-label={
                isGuideActive ? 'Close active page guide' : 'Open page guide'
              }
              title={
                isGuideActive
                  ? 'Interactive guide is active — click to close guide'
                  : 'Open interactive step-by-step guide for this screen'
              }
            >
              {isGuideActive ? (
                <span className="guide-active-dot" aria-hidden="true" />
              ) : null}
              <HelpCircle size={15} aria-hidden="true" />
              <span className="guide-pill-label">Guide</span>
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
            <Lock size={15} aria-hidden="true" />
            <span className="lab-pill-label">Shared Lab Mode</span>
          </button>
        ) : null}

        <button
          type="button"
          className="signout-pill-top"
          onClick={onSignOut}
          aria-label="Sign Out"
          title="Sign out"
        >
          <LogOut size={16} aria-hidden="true" />
          <span className="signout-pill-label">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
