'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronDown,
  Dumbbell,
  GraduationCap,
  Headphones,
  HelpCircle,
  Languages,
  Layers,
  Lock,
  LogOut,
  Menu,
  Mic,
  PenLine,
  Sparkles,
  Stethoscope,
  Trophy,
  Users,
  Volume2,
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

interface DropdownRouteFlags {
  isPartnerMode: boolean;
  isSoundStressMode: boolean;
}

export type DropdownIconTone = 'emerald' | 'gold' | 'teal' | 'amber';

interface DomainDropdownItem {
  label: string;
  href: string;
  isActive: (pathname: string, flags: DropdownRouteFlags) => boolean;
  description: string;
  icon: LucideIcon;
  tone: DropdownIconTone;
}

type DomainDropdownKey = 'speaking' | 'practice' | 'exams';

const PRIMARY_NAV_ITEMS: PrimaryNavItem[] = [
  {
    label: 'Today',
    href: '/dashboard',
    isActive: (pathname) => pathname === '/dashboard',
    group: 'direct',
  },
  {
    label: 'All Units',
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

export const SPEAKING_DROPDOWN_ITEMS: DomainDropdownItem[] = [
  {
    label: '1-on-1 AI Coach',
    href: '/speaking-studio',
    isActive: (pathname, { isPartnerMode }) =>
      pathname.startsWith('/speaking-studio') && !isPartnerMode,
    description: 'Live AI Speaking Coach & 6-Skill Rubric',
    icon: Mic,
    tone: 'emerald',
  },
  {
    label: '2-Up Classmate Partner',
    href: '/speaking-studio?mode=partner',
    isActive: (pathname, { isPartnerMode }) =>
      pathname.startsWith('/speaking-studio') && isPartnerMode,
    description: 'Online Pair Key Co-Op · 4 Rounds',
    icon: Users,
    tone: 'gold',
  },
  {
    label: 'Speaking Feedback',
    href: '/feedback/latest',
    isActive: (pathname) => pathname.startsWith('/feedback'),
    description: '6-Skill Radar & Voice-Duel Retries',
    icon: Sparkles,
    tone: 'teal',
  },
];

export const PRACTICE_DROPDOWN_ITEMS: DomainDropdownItem[] = [
  {
    label: 'Vocabulary Flashcards',
    href: '/practice/vocabulary',
    isActive: (pathname, { isSoundStressMode }) =>
      pathname.startsWith('/practice/vocabulary') && !isSoundStressMode,
    description: 'Bilingual Cards & Tactile Flip Deck',
    icon: Layers,
    tone: 'emerald',
  },
  {
    label: 'Sound & Stress Gym',
    href: '/practice/vocabulary?view=workout',
    isActive: (pathname, { isSoundStressMode }) =>
      pathname.startsWith('/practice/vocabulary') && isSoundStressMode,
    description: 'Minimal Pairs & Syllable Stress',
    icon: Volume2,
    tone: 'amber',
  },
  {
    label: 'Skill Gym',
    href: '/practice/writing-grammar',
    isActive: (pathname) => pathname.startsWith('/practice/writing-grammar'),
    description: 'Grammar Patterns & Guided Writing',
    icon: PenLine,
    tone: 'gold',
  },
  {
    label: 'Listening Quests',
    href: '/practice/listening',
    isActive: (pathname) => pathname.startsWith('/practice/listening'),
    description: 'Ear-First Dialogues & Summaries',
    icon: Headphones,
    tone: 'teal',
  },
];

export const EXAMS_DROPDOWN_ITEMS: DomainDropdownItem[] = [
  {
    label: 'IELTS',
    href: '/ielts',
    isActive: (pathname) => pathname.startsWith('/ielts'),
    description: 'Academic & GT · Band 7.5+ Studio',
    icon: GraduationCap,
    tone: 'gold',
  },
  {
    label: 'OET Healthcare',
    href: '/oet',
    isActive: (pathname) => pathname.startsWith('/oet'),
    description: 'Medicine & Nursing · Grade B / 360+ Studio',
    icon: Stethoscope,
    tone: 'teal',
  },
  {
    label: 'Career & Interviews',
    href: '/career',
    isActive: (pathname) => pathname.startsWith('/career'),
    description: '5-Track Hiring Panels · Executive English',
    icon: Briefcase,
    tone: 'emerald',
  },
  {
    label: 'O-Level & Board',
    href: '/olevel',
    isActive: (pathname) => pathname.startsWith('/olevel'),
    description: 'Cambridge 1123, 0500/0510 & FBISE · A* Studio',
    icon: BookOpen,
    tone: 'amber',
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
  if (pathname.startsWith('/learning-path')) return 'All Units';
  if (pathname.startsWith('/units/')) return 'Unit Classroom';
  if (pathname.startsWith('/lessons/')) return '5-Step Lesson';
  if (pathname.startsWith('/speaking-studio')) return '1-on-1 AI Coach';
  if (pathname.startsWith('/practice/writing-grammar'))
    return 'Skill Gym · Writing & Grammar';
  if (pathname.startsWith('/practice/vocabulary'))
    return 'Vocabulary Flashcards';
  if (pathname.startsWith('/feedback')) return 'Speaking Feedback';
  if (pathname.startsWith('/progress')) return 'My Progress';
  if (pathname === '/ielts') return 'IELTS Preparation Studio';
  if (pathname.startsWith('/ielts/simulations/'))
    return 'IELTS Mock & Recall Lab';
  if (pathname.startsWith('/ielts/')) return 'IELTS 5-Stage Lesson';
  if (pathname === '/oet') return 'OET 2.0 Clinical Mastery Studio';
  if (pathname.startsWith('/oet/simulations/'))
    return 'OET Mock & Error-Genome Arena';
  if (pathname.startsWith('/oet/')) return 'OET 5-Stage Clinical Lesson';
  if (pathname === '/career') return 'Career & Interviews Mastery Studio';
  if (pathname.startsWith('/career/simulations/'))
    return 'Career Hiring Loop & Recall Arena';
  if (pathname.startsWith('/career/'))
    return 'Career 5-Stage Executive Lesson';
  if (pathname === '/olevel') return 'O-Level & Board Mastery Studio';
  if (pathname.startsWith('/olevel/simulations/'))
    return 'O-Level Mock Paper & Recall Arena';
  if (pathname.startsWith('/olevel/')) return 'O-Level 5-Stage Exam Lesson';
  if (pathname.startsWith('/placement')) return 'Spoken Placement Check';
  if (pathname.startsWith('/teacher')) return 'Cohort Analytics';
  return 'SpeakUp by Mualim';
}

function resolveSearchQueryFromHref(href: string): string {
  const queryIdx = href.indexOf('?');
  return queryIdx >= 0 ? href.slice(queryIdx) : '';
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

  const [openMenu, setOpenMenu] = useState<{
    pathname: string;
    key: DomainDropdownKey;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const dropdownRefs = useRef<Record<DomainDropdownKey, HTMLDivElement | null>>(
    {
      speaking: null,
      practice: null,
      exams: null,
    }
  );
  const triggerButtonRefs = useRef<
    Record<DomainDropdownKey, HTMLButtonElement | null>
  >({
    speaking: null,
    practice: null,
    exams: null,
  });
  const menuContainerRefs = useRef<
    Record<DomainDropdownKey, HTMLDivElement | null>
  >({
    speaking: null,
    practice: null,
    exams: null,
  });

  const activeOpenKey: DomainDropdownKey | null =
    openMenu && openMenu.pathname === pathname ? openMenu.key : null;
  const speakingOpen = activeOpenKey === 'speaking';
  const practiceOpen = activeOpenKey === 'practice';
  const examsOpen = activeOpenKey === 'exams';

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

  const queryParams = new URLSearchParams(searchQuery);
  const isPartnerMode =
    pathname.startsWith('/speaking-studio') &&
    queryParams.get('mode') === 'partner';
  const isSoundStressMode =
    pathname.startsWith('/practice/vocabulary') &&
    queryParams.get('view') === 'workout';
  const routeFlags: DropdownRouteFlags = {
    isPartnerMode,
    isSoundStressMode,
  };

  const speakingActive = SPEAKING_DROPDOWN_ITEMS.some((item) =>
    item.isActive(pathname, routeFlags)
  );
  const practiceActive = pathname.startsWith('/practice/');
  const examsActive =
    pathname.startsWith('/ielts') ||
    pathname.startsWith('/oet') ||
    pathname.startsWith('/career') ||
    pathname.startsWith('/olevel');

  useEffect(() => {
    if (!activeOpenKey) return;

    const handlePointerOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      const activeContainer = dropdownRefs.current[activeOpenKey];
      if (
        activeContainer &&
        target instanceof Node &&
        !activeContainer.contains(target)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const closingKey = activeOpenKey;
        setOpenMenu(null);
        triggerButtonRefs.current[closingKey]?.focus();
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
  }, [activeOpenKey]);

  useEffect(() => {
    return subscribeLabSignOut(() => {
      setOpenMenu(null);
    });
  }, []);

  const handleToggleMenu = (key: DomainDropdownKey) => {
    setSearchQuery(window.location.search);
    setOpenMenu((prev) =>
      prev && prev.pathname === pathname && prev.key === key
        ? null
        : { pathname, key }
    );
  };

  const handleTriggerKeyDown = (
    key: DomainDropdownKey,
    event: ReactKeyboardEvent<HTMLButtonElement>
  ) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setSearchQuery(window.location.search);
      setOpenMenu({ pathname, key });
      const focusLast = event.key === 'ArrowUp';
      window.requestAnimationFrame(() => {
        const items =
          menuContainerRefs.current[key]?.querySelectorAll<HTMLElement>(
            '[role="menuitem"]'
          );
        if (!items || items.length === 0) return;
        (focusLast ? items[items.length - 1] : items[0])?.focus();
      });
    }
  };

  const handleMenuKeyDown = (
    key: DomainDropdownKey,
    event: ReactKeyboardEvent<HTMLDivElement>
  ) => {
    const items = Array.from(
      menuContainerRefs.current[key]?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]'
      ) ?? []
    );
    if (items.length === 0) return;
    const currentIdx = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % items.length : 0;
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
      setOpenMenu(null);
      triggerButtonRefs.current[key]?.focus();
    }
  };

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

              <div
                className="topbar-dropdown-wrap"
                ref={(node) => {
                  dropdownRefs.current.speaking = node;
                }}
              >
                <button
                  ref={(node) => {
                    triggerButtonRefs.current.speaking = node;
                  }}
                  type="button"
                  className={`topbar-nav-pill topbar-dropdown-trigger ${speakingActive ? 'active' : ''} ${speakingOpen ? 'is-open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={speakingOpen}
                  onClick={() => handleToggleMenu('speaking')}
                  onKeyDown={(event) => handleTriggerKeyDown('speaking', event)}
                >
                  <span>Speaking</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`topbar-dropdown-chevron ${speakingOpen ? 'is-rotated' : ''}`}
                  />
                </button>

                {speakingOpen ? (
                  <div
                    ref={(node) => {
                      menuContainerRefs.current.speaking = node;
                    }}
                    className="topbar-dropdown-menu"
                    role="menu"
                    aria-label="Speaking"
                    onKeyDown={(event) => handleMenuKeyDown('speaking', event)}
                  >
                    {SPEAKING_DROPDOWN_ITEMS.map((item) => {
                      const itemActive = item.isActive(pathname, routeFlags);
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
                              resolveSearchQueryFromHref(item.href)
                            );
                            setOpenMenu(null);
                          }}
                        >
                          <span
                            className={`topbar-dropdown-item-icon tone-${item.tone}`}
                            aria-hidden="true"
                          >
                            <Icon size={18} strokeWidth={2.2} />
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

              <div
                className="topbar-dropdown-wrap"
                ref={(node) => {
                  dropdownRefs.current.practice = node;
                }}
              >
                <button
                  ref={(node) => {
                    triggerButtonRefs.current.practice = node;
                  }}
                  type="button"
                  className={`topbar-nav-pill topbar-dropdown-trigger ${practiceActive ? 'active' : ''} ${practiceOpen ? 'is-open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={practiceOpen}
                  onClick={() => handleToggleMenu('practice')}
                  onKeyDown={(event) => handleTriggerKeyDown('practice', event)}
                >
                  <span>Practice</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`topbar-dropdown-chevron ${practiceOpen ? 'is-rotated' : ''}`}
                  />
                </button>

                {practiceOpen ? (
                  <div
                    ref={(node) => {
                      menuContainerRefs.current.practice = node;
                    }}
                    className="topbar-dropdown-menu"
                    role="menu"
                    aria-label="Practice"
                    onKeyDown={(event) => handleMenuKeyDown('practice', event)}
                  >
                    {PRACTICE_DROPDOWN_ITEMS.map((item) => {
                      const itemActive = item.isActive(pathname, routeFlags);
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
                              resolveSearchQueryFromHref(item.href)
                            );
                            setOpenMenu(null);
                          }}
                        >
                          <span
                            className={`topbar-dropdown-item-icon tone-${item.tone}`}
                            aria-hidden="true"
                          >
                            <Icon size={18} strokeWidth={2.2} />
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

              <div
                className="topbar-dropdown-wrap"
                ref={(node) => {
                  dropdownRefs.current.exams = node;
                }}
              >
                <button
                  ref={(node) => {
                    triggerButtonRefs.current.exams = node;
                  }}
                  type="button"
                  className={`topbar-nav-pill topbar-nav-pill-ielts topbar-dropdown-trigger ${examsActive ? 'active' : ''} ${examsOpen ? 'is-open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={examsOpen}
                  onClick={() => handleToggleMenu('exams')}
                  onKeyDown={(event) => handleTriggerKeyDown('exams', event)}
                >
                  <GraduationCap size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>IELTS &amp; Beyond</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`topbar-dropdown-chevron ${examsOpen ? 'is-rotated' : ''}`}
                  />
                </button>

                {examsOpen ? (
                  <div
                    ref={(node) => {
                      menuContainerRefs.current.exams = node;
                    }}
                    className="topbar-dropdown-menu topbar-dropdown-menu-right"
                    role="menu"
                    aria-label="IELTS & Beyond"
                    onKeyDown={(event) => handleMenuKeyDown('exams', event)}
                  >
                    {EXAMS_DROPDOWN_ITEMS.map((item) => {
                      const itemActive = item.isActive(pathname, routeFlags);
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
                              resolveSearchQueryFromHref(item.href)
                            );
                            setOpenMenu(null);
                          }}
                        >
                          <span
                            className={`topbar-dropdown-item-icon tone-${item.tone}`}
                            aria-hidden="true"
                          >
                            <Icon size={18} strokeWidth={2.2} />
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
          isTeacherRoute ? (
            <span className="badge badge-teal">
              School Analytics · Read-Only
            </span>
          ) : (
            <Link
              href="/teacher"
              className="topbar-staff-return-pill"
              title="Return to Teacher Cohort Analytics"
            >
              <BarChart3 size={15} aria-hidden="true" />
              <span>Cohort Analytics</span>
            </Link>
          )
        ) : (
          <>
            <Link
              href="/progress"
              className={`xp-pill-top mono${pathname.startsWith('/progress') ? ' active' : ''}`}
              aria-current={
                pathname.startsWith('/progress') ? 'page' : undefined
              }
              title="Open My Progress, Fluency Milestones & Printable Report"
            >
              <Trophy size={15} aria-hidden="true" />
              <span aria-live="polite">
                {fluencyXp.toLocaleString('en-US')} XP
              </span>
              <span className="xp-progress-label">· Progress</span>
            </Link>

            <button
              type="button"
              className={`urdu-hud-pill ${urduSupport ? 'is-on' : 'is-off'}`}
              data-tour="topbar-urdu-xp"
              aria-pressed={urduSupport}
              aria-label={urduSupport ? 'Urdu: ON' : 'Urdu: OFF'}
              disabled={urduUpdating}
              onClick={onToggleUrduSupport}
              title="Toggle Nastaliq Urdu glosses across the app"
            >
              <Languages size={15} aria-hidden="true" />
              <span className="urdu-pill-label-full">
                {urduSupport ? 'Urdu: ON' : 'Urdu: OFF'}
              </span>
              <span className="urdu-pill-label-compact" aria-hidden="true">
                <bdi lang="ur" dir="rtl">
                  اردو
                </bdi>
              </span>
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
