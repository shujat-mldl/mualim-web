'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  SharedLabGuard,
  useSharedLabMode,
} from '@/components/layout/SharedLabGuard';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { subscribeFluencyXpUpdate } from '@/lib/events/student-events';
import type { StudentShellProfile } from '@/types/domain';

interface AppShellProps {
  student: StudentShellProfile;
  children: ReactNode;
}

function isImmersiveRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/lessons/') || pathname.startsWith('/speaking-studio')
  );
}

export function AppShell({ student, children }: AppShellProps) {
  const pathname = usePathname();
  const sharedLabMode = useSharedLabMode();

  const [collapseOverride, setCollapseOverride] = useState<{
    pathname: string;
    collapsed: boolean;
  } | null>(null);
  const [mobileOverride, setMobileOverride] = useState<{
    pathname: string;
    open: boolean;
  } | null>(null);
  const [labInfoOpen, setLabInfoOpen] = useState(false);
  const [signOutSignal, setSignOutSignal] = useState(0);
  const [xpOverride, setXpOverride] = useState<{
    baseXp: number;
    value: number;
  } | null>(null);

  const displayedFluencyXp =
    xpOverride && xpOverride.baseXp === student.fluencyXp
      ? xpOverride.value
      : student.fluencyXp;

  // Live Topbar Fluency XP updates from Speaking Studio turns and Coaching Retries
  useEffect(() => {
    return subscribeFluencyXpUpdate((detail) => {
      setXpOverride((prev) => {
        const current =
          prev && prev.baseXp === student.fluencyXp
            ? prev.value
            : student.fluencyXp;
        const nextValue =
          typeof detail.newTotalXp === 'number'
            ? Math.max(0, detail.newTotalXp)
            : typeof detail.delta === 'number'
              ? Math.max(0, current + detail.delta)
              : current;
        return { baseXp: student.fluencyXp, value: nextValue };
      });
    });
  }, [student.fluencyXp]);

  const sidebarCollapsed =
    collapseOverride?.pathname === pathname
      ? collapseOverride.collapsed
      : isImmersiveRoute(pathname);

  const mobileSidebarOpen =
    mobileOverride?.pathname === pathname ? mobileOverride.open : false;

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileSidebarOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOverride({ pathname, open: false });
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen, pathname]);

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth <= 960) {
      setMobileOverride({ pathname, open: !mobileSidebarOpen });
    } else {
      setCollapseOverride({ pathname, collapsed: !sidebarCollapsed });
    }
  }, [mobileSidebarOpen, pathname, sidebarCollapsed]);

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileOverride({ pathname, open: false });
  }, [pathname]);

  const handleCloseLabInfo = useCallback(() => {
    setLabInfoOpen(false);
  }, []);

  const handleSignOut = useCallback(() => {
    setSignOutSignal((prev) => prev + 1);
  }, []);

  const fullBleed = pathname.startsWith('/speaking-studio');

  return (
    <div className="app-shell">
      <div
        className={`mobile-drawer-scrim ${mobileSidebarOpen ? 'open' : ''}`}
        onClick={handleCloseMobileSidebar}
        aria-hidden="true"
      />

      <Sidebar
        pathname={pathname}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        student={student}
        onNavigate={handleCloseMobileSidebar}
      />

      <div className="main-col">
        <Topbar
          pathname={pathname}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          student={student}
          fluencyXp={displayedFluencyXp}
          sharedLabMode={sharedLabMode}
          onOpenLabInfo={() => setLabInfoOpen(true)}
          onSignOut={handleSignOut}
        />

        <main className={`workspace-content ${fullBleed ? 'full-bleed' : ''}`}>
          {children}
        </main>
      </div>

      <SharedLabGuard
        timeoutSec={student.sharedLabTimeoutSec}
        infoOpen={labInfoOpen}
        onCloseInfo={handleCloseLabInfo}
        signOutSignal={signOutSignal}
      />
    </div>
  );
}
