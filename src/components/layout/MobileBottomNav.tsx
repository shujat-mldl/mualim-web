'use client';

import Link from 'next/link';
import { Dumbbell, GraduationCap, Home, Map, Mic } from 'lucide-react';

interface MobileBottomNavProps {
  pathname: string;
}

const MOBILE_BOTTOM_TABS = [
  {
    label: 'Today',
    href: '/dashboard',
    icon: Home,
    isActive: (pathname: string) => pathname === '/dashboard',
  },
  {
    label: 'Units',
    href: '/learning-path',
    icon: Map,
    isActive: (pathname: string) =>
      pathname.startsWith('/learning-path') ||
      pathname.startsWith('/units/') ||
      pathname.startsWith('/lessons/'),
  },
  {
    label: 'Speak',
    href: '/speaking-studio',
    icon: Mic,
    isActive: (pathname: string) =>
      pathname.startsWith('/speaking-studio') ||
      pathname.startsWith('/feedback'),
  },
  {
    label: 'Practice',
    href: '/practice/vocabulary',
    icon: Dumbbell,
    isActive: (pathname: string) => pathname.startsWith('/practice/'),
  },
  {
    label: 'IELTS',
    href: '/ielts',
    icon: GraduationCap,
    isActive: (pathname: string) =>
      pathname.startsWith('/ielts') ||
      pathname.startsWith('/oet') ||
      pathname.startsWith('/career') ||
      pathname.startsWith('/olevel'),
  },
] as const;

export function MobileBottomNav({ pathname }: MobileBottomNavProps) {
  if (pathname.startsWith('/teacher')) {
    return null;
  }

  return (
    <nav
      className="mobile-bottom-nav print-hide"
      aria-label="Mobile quick navigation"
    >
      {MOBILE_BOTTOM_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.isActive(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`mobile-bottom-nav-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={18} strokeWidth={2.3} aria-hidden="true" />
            <span>
              {tab.href === '/ielts' && pathname.startsWith('/oet')
                ? 'OET'
                : tab.href === '/ielts' && pathname.startsWith('/career')
                  ? 'Career'
                  : tab.href === '/ielts' && pathname.startsWith('/olevel')
                    ? 'Board'
                    : tab.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
