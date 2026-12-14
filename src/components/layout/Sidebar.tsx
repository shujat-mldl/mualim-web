'use client';

import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Home,
  Layers,
  Map,
  Mic,
  PanelLeftOpen,
  PenLine,
  Sparkles,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { StudentShellProfile } from '@/types/domain';

interface SidebarProps {
  pathname: string;
  collapsed: boolean;
  mobileOpen: boolean;
  student: StudentShellProfile;
  onNavigate?: () => void;
  onClose?: () => void;
  onExpandRail?: () => void;
}

interface NavItemConfig {
  label: string;
  tooltip: string;
  href: string;
  isActive: (pathname: string) => boolean;
  icon: typeof Home;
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
  onNavigate,
  onClose,
  onExpandRail,
}: SidebarProps) {
  const isStaff =
    student.role === 'teacher' || student.role === 'coordinator';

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
        },
        {
          label: 'Learning Path',
          tooltip: 'Learning Path',
          href: '/learning-path',
          isActive: (path) => path.startsWith('/learning-path'),
          icon: Map,
        },
        {
          label: 'Current Unit',
          tooltip: 'Current Unit',
          href: `/units/${student.activeUnitId}`,
          isActive: (path) =>
            path.startsWith('/units') || path.startsWith('/lessons'),
          icon: BookOpen,
        },
      ],
    },
    {
      title: 'Practice',
      items: [
        {
          label: 'Speaking Studio',
          tooltip: 'Speaking Studio',
          href: '/speaking-studio',
          isActive: (path) => path.startsWith('/speaking-studio'),
          icon: Mic,
          badge: 'Studio',
        },
        {
          label: 'Skill Gym',
          tooltip: 'Skill Gym · Writing & Grammar',
          href: '/practice/writing-grammar',
          isActive: (path) => path.startsWith('/practice/writing-grammar'),
          icon: PenLine,
        },
        {
          label: 'Vocabulary Deck',
          tooltip: 'Vocabulary Flashcard Studio',
          href: '/practice/vocabulary',
          isActive: (path) => path.startsWith('/practice/vocabulary'),
          icon: Layers,
        },
      ],
    },
    {
      title: 'My Progress',
      items: [
        {
          label: 'Speaking Feedback',
          tooltip: 'Speaking Feedback',
          href: '/feedback/latest',
          isActive: (path) => path.startsWith('/feedback'),
          icon: Sparkles,
        },
        {
          label: 'My Progress',
          tooltip: 'My Progress',
          href: '/progress',
          isActive: (path) => path.startsWith('/progress'),
          icon: BarChart3,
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
            size={showCompactMark ? 28 : 30}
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
                  onClick={onNavigate}
                  className={`nav-item ${active ? 'active' : ''}`}
                  data-tooltip={item.tooltip}
                  title={showCompactMark ? item.tooltip : undefined}
                  aria-label={showCompactMark ? item.tooltip : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="nav-label">{item.label}</span>
                  {item.badge ? (
                    <span className="nav-badge">{item.badge}</span>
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
          <div className="avatar-circle" aria-hidden="true">
            {student.initials}
          </div>
          <div className="sidebar-footer-text" style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar-student-name">{student.fullName}</div>
            <div className="sidebar-student-meta">
              {isStaff
                ? `${student.role === 'coordinator' ? 'Lab Coordinator' : 'School Teacher'}${student.schoolCode ? ` · ${student.schoolCode}` : ''}`
                : `${student.currentStage} Stage · ${student.cohortLabel}`}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
