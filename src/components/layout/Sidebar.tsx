'use client';

import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  Home,
  Layers,
  Map,
  Mic,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { StudentShellProfile } from '@/types/domain';

interface SidebarProps {
  pathname: string;
  collapsed: boolean;
  mobileOpen: boolean;
  student: StudentShellProfile;
  onNavigate?: () => void;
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
}: SidebarProps) {
  const groups: NavGroupConfig[] = [
    {
      title: 'My Learning',
      items: [
        {
          label: 'Dashboard',
          tooltip: 'Dashboard',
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
          label: 'Speaking',
          tooltip: 'Speaking Studio',
          href: '/speaking-studio',
          isActive: (path) => path.startsWith('/speaking-studio'),
          icon: Mic,
          badge: 'Studio',
        },
        {
          label: 'Writing & Grammar',
          tooltip: 'Writing & Grammar',
          href: '/practice/writing-grammar',
          isActive: (path) => path.startsWith('/practice/writing-grammar'),
          icon: PenLine,
        },
        {
          label: 'Vocabulary',
          tooltip: 'Vocabulary',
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
        >
          <BrandLogo size={30} />
          <div className="brand-text" style={{ textAlign: 'left' }}>
            <span className="brand-name">Mualim</span>
            <span className="brand-sub">Speaking-First English</span>
          </div>
        </Link>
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
                  title={collapsed ? item.tooltip : undefined}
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
        <div className="sidebar-student-card">
          <div className="avatar-circle" aria-hidden="true">
            {student.initials}
          </div>
          <div className="sidebar-footer-text" style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {student.fullName}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--ink-500)' }}>
              {student.currentStage} Stage · {student.cohortLabel}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
