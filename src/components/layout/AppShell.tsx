'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  SharedLabGuard,
  useSharedLabMode,
} from '@/components/layout/SharedLabGuard';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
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
