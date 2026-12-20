'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  Dumbbell,
  GraduationCap,
  HelpCircle,
  Languages,
  Lock,
  LogOut,
  Menu,
  Mic,
  Sparkles,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { StudentShellProfile } from '@/types/domain';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PrimaryNavItem {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
  group: 'direct' | 'studio';
  description?: string;
  icon?: LucideIcon;
}

interface StudioDropdownItem {
  label: string;
  href: string;
  isActive: (pathname: string, isPartnerMode: boolean) => boolean;
  description: string;
  icon: LucideIcon;
}

const PRIMARY_NAV_ITEMS: PrimaryNavItem[] = [
  {
    label: 'Today',
    href: '/dashboard',
    isActive: (pathname) => pathname === '/dashboard',
    group: 'direct',
  },
  {
    label: 'Learning Path',
    href: '/learning-path',
    isActive: (pathname) =>
      pathname.startsWith('/learning-path') || pathname.startsWith('/units/'),
    group: 'direct',
  },
  {
    label: '1-on-1 AI Coach',
    href: '/speaking-studio',
    isActive: (pathname) =>
      pathname.startsWith('/speaking-studio') ||
      pathname.startsWith('/feedback'),
    group: 'studio',
    description: 'Live AI Speaking Coach & 6-Skill Rubric',
    icon: Mic,
  },
  {
    label: 'Practice',
    href: '/practice/vocabulary',
    isActive: (pathname) => pathname.startsWith('/practice/'),
    group: 'studio',
    description: 'Vocab Grid, Skill Gym & Listening',
    icon: Dumbbell,
  },
  {
    label: 'Progress',
    href: '/progress',
    isActive: (pathname) => pathname.startsWith('/progress'),
    group: 'studio',
    description: 'Milestones & 24-Unit Summary',
    icon: Trophy,
  },
  {
    label: 'IELTS',
    href: '/ielts',
    isActive: (pathname) => pathname.startsWith('/ielts'),
    group: 'direct',
  },
];

const DIRECT_BEFORE_DROPDOWN = PRIMARY_NAV_ITEMS.filter(
  (item) => item.group === 'direct' && item.href !== '/ielts'
);

const STUDIO_DROPDOWN_ITEMS: StudioDropdownItem[] = [
  {
    label: '1-on-1 AI Coach',
    href: '/speaking-studio',
    isActive: (pathname, isPartnerMode) =>
      (pathname.startsWith('/speaking-studio') && !isPartnerMode) ||
      pathname.startsWith('/feedback'),
    description: 'Live AI Speaking Coach & 6-Skill Rubric',
    icon: Mic,
  },
  {
    label: '2-Up Classmate Partner',
    href: '/speaking-studio?mode=partner',
    isActive: (pathname, isPartnerMode) =>
      pathname.startsWith('/speaking-studio') && isPartnerMode,
    description: 'Shared PC or Online Pair Key Co-Op',
    icon: Users,
  },
  {
    label: 'Practice',
    href: '/practice/vocabulary',
    isActive: (pathname) => pathname.startsWith('/practice/'),
    description: 'Vocab Grid, Skill Gym & Listening',
    icon: Dumbbell,
  },
  {
    label: 'Progress',
    href: '/progress',
    isActive: (pathname) => pathname.startsWith('/progress'),
    description: 'Milestones & 24-Unit Summary',
    icon: Trophy,
  },
];

const IELTS_NAV_ITEM = PRIMARY_NAV_ITEMS.find((item) => item.href === '/ielts');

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
  if (pathname.startsWith('/learning-path')) return 'Learning Path';
  if (pathname.startsWith('/units/')) return 'Unit Classroom';
  if (pathname.startsWith('/lessons/')) return '5-Step Lesson';
  if (pathname.startsWith('/speaking-studio')) return '1-on-1 AI Coach';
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

  const [openForPathname, setOpenForPathname] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const dropdownOpen = openForPathname === pathname;

  useEffect(() => {
    const syncSearch = () => {
      setSearchQuery(window.location.search);
    };
    const frameId = window.requestAnimationFrame(syncSearch);
    window.addEventListener('popstate', syncSearch);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('popstate', syncSearch);
    };
  }, [pathname]);

  const isPartnerMode =
    pathname.startsWith('/speaking-studio') &&
    new URLSearchParams(searchQuery).get('mode') === 'partner';

  const activeDropdownItem = STUDIO_DROPDOWN_ITEMS.find((item) =>
    item.isActive(pathname, isPartnerMode)
  );

  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      if (
        dropdownRef.current &&
        target instanceof Node &&
        !dropdownRef.current.contains(target)
      ) {
        setOpenForPathname(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenForPathname(null);
        triggerButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerOutside);
    document.addEventListener('touchstart', handlePointerOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerOutside);
      document.removeEventListener('touchstart', handlePointerOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    return subscribeLabSignOut(() => {
      setOpenForPathname(null);
    });
  }, []);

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
              {DIRECT_BEFORE_DROPDOWN.map((item) => {
                const active = item.isActive(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`topbar-nav-pill ${active ? 'active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="topbar-dropdown-wrap" ref={dropdownRef}>
                <button
                  ref={triggerButtonRef}
                  type="button"
                  className={`topbar-nav-pill topbar-dropdown-trigger ${activeDropdownItem ? 'active' : ''} ${dropdownOpen ? 'is-open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={dropdownOpen}
                  onClick={() => {
                    setSearchQuery(window.location.search);
                    setOpenForPathname((prev) =>
                      prev === pathname ? null : pathname
                    );
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                      event.preventDefault();
                      setSearchQuery(window.location.search);
                      setOpenForPathname(pathname);
                      const focusLast = event.key === 'ArrowUp';
                      window.requestAnimationFrame(() => {
                        const items =
                          menuContainerRef.current?.querySelectorAll<HTMLElement>(
                            '[role="menuitem"]'
                          );
                        if (!items || items.length === 0) return;
                        (focusLast ? items[items.length - 1] : items[0])?.focus();
                      });
                    }
                  }}
                >
                  <span>More</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`topbar-dropdown-chevron ${dropdownOpen ? 'is-rotated' : ''}`}
                  />
                </button>

                {dropdownOpen ? (
                  <div
                    ref={menuContainerRef}
                    className="topbar-dropdown-menu"
                    role="menu"
                    aria-label="More"
                    onKeyDown={(event) => {
                      const items = Array.from(
                        menuContainerRef.current?.querySelectorAll<HTMLElement>(
                          '[role="menuitem"]'
                        ) ?? []
                      );
                      if (items.length === 0) return;
                      const currentIdx = items.indexOf(
                        document.activeElement as HTMLElement
                      );
                      if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        const nextIdx =
                          currentIdx >= 0 ? (currentIdx + 1) % items.length : 0;
                        items[nextIdx]?.focus();
                      } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        const prevIdx =
                          currentIdx >= 0
                            ? (currentIdx - 1 + items.length) % items.length
                            : items.length - 1;
                        items[prevIdx]?.focus();
                      } else if (event.key === 'Home') {
                        event.preventDefault();
                        items[0]?.focus();
                      } else if (event.key === 'End') {
                        event.preventDefault();
                        items[items.length - 1]?.focus();
                      } else if (event.key === 'Escape') {
                        event.preventDefault();
                        setOpenForPathname(null);
                        triggerButtonRef.current?.focus();
                      }
                    }}
                  >
                    {STUDIO_DROPDOWN_ITEMS.map((item) => {
                      const itemActive = item.isActive(pathname, isPartnerMode);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          className={`topbar-dropdown-item ${itemActive ? 'active' : ''}`}
                          aria-current={itemActive ? 'page' : undefined}
                          onClick={() => {
                            setSearchQuery(
                              item.href.includes('mode=partner')
                                ? '?mode=partner'
                                : ''
                            );
                            setOpenForPathname(null);
                          }}
                        >
                          <span
                            className="topbar-dropdown-item-icon"
                            aria-hidden="true"
                          >
                            <Icon size={16} />
                          </span>
                          <span className="topbar-dropdown-item-copy">
                            <span className="topbar-dropdown-item-label">
                              {item.label}
                            </span>
                            <span className="topbar-dropdown-item-desc">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {IELTS_NAV_ITEM ? (
                <Link
                  key={IELTS_NAV_ITEM.href}
                  href={IELTS_NAV_ITEM.href}
                  className={`topbar-nav-pill topbar-nav-pill-ielts ${IELTS_NAV_ITEM.isActive(pathname) ? 'active' : ''}`}
                  aria-current={
                    IELTS_NAV_ITEM.isActive(pathname) ? 'page' : undefined
                  }
                >
                  <GraduationCap size={14} aria-hidden="true" />
                  <span>{IELTS_NAV_ITEM.label}</span>
                </Link>
              ) : null}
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
              <span>{fluencyXp.toLocaleString('en-US')} XP</span>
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
