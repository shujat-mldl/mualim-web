'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronRight,
  GraduationCap,
  Headphones,
  Home,
  Layers,
  Lock,
  LogOut,
  Map,
  Mic,
  PanelLeftOpen,
  PenLine,
  Sparkles,
  Stethoscope,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import type { StudentShellProfile } from '@/types/domain';

interface SidebarProps {
  pathname: string;
  collapsed: boolean;
  mobileOpen: boolean;
  student: StudentShellProfile;
  sharedLabMode?: boolean;
  onOpenLabInfo?: () => void;
  onSignOut?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
  onExpandRail?: () => void;
}

type NavTone = 'emerald' | 'teal' | 'gold' | 'mint' | 'amber' | 'berry';

interface NavItemConfig {
  label: string;
  tooltip: string;
  href: string;
  isActive: (pathname: string) => boolean;
  icon: typeof Home;
  tone: NavTone;
  badge?: string;
}

interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

export function Sidebar({
  pathname,
  collapsed,
  mobileOpen,
  student,
  sharedLabMode = false,
  onOpenLabInfo,
  onSignOut,
  onNavigate,
  onClose,
  onExpandRail,
}: SidebarProps) {
  const isStaff =
    student.role === 'teacher' || student.role === 'coordinator';

  const [searchQuery, setSearchQuery] = useState('');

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
  }, [pathname, mobileOpen]);

  const queryParams = new URLSearchParams(searchQuery);
  const isPartnerMode =
    pathname.startsWith('/speaking-studio') &&
    queryParams.get('mode') === 'partner';
  const isSoundStressMode =
    pathname.startsWith('/practice/vocabulary') &&
    queryParams.get('view') === 'workout';

  const groups: NavGroupConfig[] = [
    ...(isStaff
      ? [
          {
            title: 'School Staff',
            items: [
              {
                label: 'Cohort Analytics',
                tooltip: 'Cohort Analytics',
                href: '/teacher',
                isActive: (path: string) => path.startsWith('/teacher'),
                icon: GraduationCap,
                tone: 'teal' as const,
                badge: 'Staff',
              },
            ],
          },
        ]
      : []),
    {
      title: 'My Learning',
      items: [
        {
          label: 'Today',
          tooltip: "Today's Studio",
          href: '/dashboard',
          isActive: (path) => path === '/dashboard',
          icon: Home,
          tone: 'emerald',
        },
        {
          label: 'All Units',
          tooltip: 'All Units',
          href: '/learning-path',
          isActive: (path) => path.startsWith('/learning-path'),
          icon: Map,
          tone: 'teal',
        },
        {
          label: 'Current Unit',
          tooltip: 'Current Unit',
          href: `/units/${student.activeUnitId}`,
          isActive: (path) =>
            path.startsWith('/units') || path.startsWith('/lessons'),
          icon: BookOpen,
          tone: 'gold',
        },
      ],
    },
    {
      title: 'Speaking',
      items: [
        {
          label: '1-on-1 AI Coach',
          tooltip: '1-on-1 AI Coach',
          href: '/speaking-studio',
          isActive: (path) =>
            path.startsWith('/speaking-studio') && !isPartnerMode,
          icon: Mic,
          tone: 'mint',
          badge: 'Studio',
        },
        {
          label: '2-Up Classmate Partner',
          tooltip: '2-Up Classmate Partner',
          href: '/speaking-studio?mode=partner',
          isActive: (path) =>
            path.startsWith('/speaking-studio') && isPartnerMode,
          icon: Users,
          tone: 'gold',
        },
        {
          label: 'Speaking Feedback',
          tooltip: 'Speaking Feedback & Retries',
          href: '/feedback/latest',
          isActive: (path) => path.startsWith('/feedback'),
          icon: Sparkles,
          tone: 'amber',
        },
      ],
    },
    {
      title: 'Practice',
      items: [
        {
          label: 'Vocabulary Flashcards',
          tooltip: 'Vocabulary Flashcards',
          href: '/practice/vocabulary',
          isActive: (path) =>
            path.startsWith('/practice/vocabulary') && !isSoundStressMode,
          icon: Layers,
          tone: 'berry',
        },
        {
          label: 'Sound & Stress Gym',
          tooltip: 'Sound & Stress Gym',
          href: '/practice/vocabulary?view=workout',
          isActive: (path) =>
            path.startsWith('/practice/vocabulary') && isSoundStressMode,
          icon: Volume2,
          tone: 'emerald',
        },
        {
          label: 'Skill Gym',
          tooltip: 'Skill Gym · Grammar & Writing',
          href: '/practice/writing-grammar',
          isActive: (path) => path.startsWith('/practice/writing-grammar'),
          icon: PenLine,
          tone: 'amber',
        },
        {
          label: 'Listening Quests',
          tooltip: 'Ear-First Listening Quests',
          href: '/practice/listening',
          isActive: (path) => path.startsWith('/practice/listening'),
          icon: Headphones,
          tone: 'teal',
        },
      ],
    },
    {
      title: 'Exam Mastery',
      items: [
        {
          label: 'IELTS Prep',
          tooltip: 'IELTS Preparation Studio (Band 7.5+)',
          href: '/ielts',
          isActive: (path) => path.startsWith('/ielts'),
          icon: GraduationCap,
          tone: 'gold',
          badge: 'Band 7.5+',
        },
        {
          label: 'OET Healthcare',
          tooltip: 'OET 2.0 Clinical Mastery Studio (Grade B / 360+)',
          href: '/oet',
          isActive: (path) => path.startsWith('/oet'),
          icon: Stethoscope,
          tone: 'emerald',
          badge: 'Grade B+',
        },
        {
          label: 'Career & Interviews',
          tooltip: 'Career & Interviews Studio (5-Track Hiring Bar)',
          href: '/career',
          isActive: (path) => path.startsWith('/career'),
          icon: Briefcase,
          tone: 'teal',
          badge: '5 Tracks',
        },
        {
          label: 'O-Level & Board',
          tooltip: 'Cambridge 1123, 0500/0510 & FBISE/BISE Studio (A* / A1)',
          href: '/olevel',
          isActive: (path) => path.startsWith('/olevel'),
          icon: BookOpen,
          tone: 'amber',
          badge: '1123 & Board',
        },
      ],
    },
    {
      title: 'My Progress',
      items: [
        {
          label: 'My Progress',
          tooltip: 'My Progress & Printable Report',
          href: '/progress',
          isActive: (path) => path.startsWith('/progress'),
          icon: BarChart3,
          tone: 'teal',
        },
      ],
    },
  ];

  const showCompactMark = collapsed && !mobileOpen;

  return (
    <aside
      id="mainSidebar"
      aria-label="Primary Navigation"
      className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
    >
      <div className="sidebar-brand">
        <Link
          href="/dashboard"
          className="brand-lockup"
          onClick={onNavigate}
          aria-label="SpeakUp by Mualim — Go to Dashboard"
        >
          <BrandLogo
            variant={showCompactMark ? 'mark' : 'lockup'}
            size={showCompactMark ? 32 : 38}
            surface="on-dark"
            priority
          />
        </Link>

        {!showCompactMark ? (
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose ?? onNavigate}
            aria-label="Close quick-jump drawer"
            title="Close navigation drawer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="nav-section-title">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = item.isActive(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    const queryIdx = item.href.indexOf('?');
                    setSearchQuery(
                      queryIdx >= 0 ? item.href.slice(queryIdx) : ''
                    );
                    onNavigate?.();
                  }}
                  className={`nav-item ${active ? 'active' : ''}`}
                  data-tooltip={item.tooltip}
                  title={showCompactMark ? item.tooltip : undefined}
                  aria-label={showCompactMark ? item.tooltip : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  <span
                    className={`nav-icon-tile tone-${item.tone}`}
                    aria-hidden="true"
                  >
                    <Icon size={18} strokeWidth={2.3} aria-hidden="true" />
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {item.badge ? (
                    <span className="nav-badge">{item.badge}</span>
                  ) : !showCompactMark ? (
                    <ChevronRight
                      size={16}
                      className="nav-item-arrow"
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        {showCompactMark && onExpandRail ? (
          <button
            type="button"
            className="nav-item"
            onClick={onExpandRail}
            aria-label="Expand navigation labels"
            data-tooltip="Expand navigation labels"
            style={{ marginBottom: '8px' }}
          >
            <PanelLeftOpen size={18} aria-hidden="true" />
          </button>
        ) : null}

        <div className="sidebar-student-card">
          {isStaff ? (
            <span
              className="nav-icon-tile tone-teal"
              style={{ width: '40px', height: '40px' }}
              aria-hidden="true"
            >
              <GraduationCap size={20} aria-hidden="true" />
            </span>
          ) : (
            <SpeakUpCoachAvatar size={42} variant="natural" />
          )}
          <div className="sidebar-footer-text" style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar-student-name">{student.fullName}</div>
            <div className="sidebar-student-meta">
              {isStaff
                ? `${student.role === 'coordinator' ? 'Lab Coordinator' : 'School Teacher'}${student.schoolCode ? ` · ${student.schoolCode}` : ''}`
                : `${student.currentStage} Stage · ${student.cohortLabel}`}
            </div>
          </div>
        </div>

        {(sharedLabMode || onSignOut) && !showCompactMark ? (
          <div className="sidebar-mobile-actions">
            {sharedLabMode && onOpenLabInfo ? (
              <button
                type="button"
                className="sidebar-drawer-action-btn"
                onClick={() => {
                  onNavigate?.();
                  onOpenLabInfo();
                }}
                aria-label="Shared Lab Mode"
              >
                <Lock size={15} aria-hidden="true" />
                <span>Shared Lab Mode</span>
              </button>
            ) : null}

            {onSignOut ? (
              <button
                type="button"
                className="sidebar-drawer-action-btn sidebar-drawer-signout-btn"
                onClick={() => {
                  onNavigate?.();
                  onSignOut();
                }}
                aria-label="Sign Out"
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
