'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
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

  const sidebarToggleRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusOnCloseRef = useRef(false);

  const sidebarCollapsed =
    collapseOverride?.pathname === pathname
      ? collapseOverride.collapsed
      : isImmersiveRoute(pathname);

  const mobileSidebarOpen =
    mobileOverride?.pathname === pathname ? mobileOverride.open : false;

  // Mobile drawer: body scroll lock, focus trap inside #mainSidebar, Escape close & focus restore
  useEffect(() => {
    if (!mobileSidebarOpen) return;

    const toggleButton = sidebarToggleRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sidebarEl = document.getElementById('mainSidebar');
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    if (sidebarEl) {
      const firstLink = sidebarEl.querySelector<HTMLElement>('a[href]');
      const firstFocusable =
        firstLink ?? sidebarEl.querySelector<HTMLElement>(focusableSelector);
      firstFocusable?.focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        restoreFocusOnCloseRef.current = true;
        setMobileOverride({ pathname, open: false });
        return;
      }

      if (event.key === 'Tab' && sidebarEl) {
        const focusable = Array.from(
          sidebarEl.querySelectorAll<HTMLElement>(focusableSelector)
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (restoreFocusOnCloseRef.current) {
        restoreFocusOnCloseRef.current = false;
        toggleButton?.focus();
      }
    };
  }, [mobileSidebarOpen, pathname]);

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth <= 960) {
      setMobileOverride({ pathname, open: !mobileSidebarOpen });
    } else {
      setCollapseOverride({ pathname, collapsed: !sidebarCollapsed });
    }
  }, [mobileSidebarOpen, pathname, sidebarCollapsed]);

  const handleExpandRail = useCallback(() => {
    setCollapseOverride({ pathname, collapsed: false });
  }, [pathname]);

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileOverride({ pathname, open: false });
  }, [pathname]);

  const handleScrimCloseMobileSidebar = useCallback(() => {
    restoreFocusOnCloseRef.current = true;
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
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div
        className={`mobile-drawer-scrim ${mobileSidebarOpen ? 'open' : ''}`}
        onClick={handleScrimCloseMobileSidebar}
        aria-hidden="true"
      />

      <Sidebar
        pathname={pathname}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        student={student}
        onNavigate={handleCloseMobileSidebar}
        onExpandRail={handleExpandRail}
      />

      <div className="main-col">
        <Topbar
          pathname={pathname}
          sidebarCollapsed={sidebarCollapsed}
          mobileSidebarOpen={mobileSidebarOpen}
          sidebarToggleRef={sidebarToggleRef}
          onToggleSidebar={handleToggleSidebar}
          student={student}
          fluencyXp={displayedFluencyXp}
          sharedLabMode={sharedLabMode}
          onOpenLabInfo={() => setLabInfoOpen(true)}
          onSignOut={handleSignOut}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className={`workspace-content ${fullBleed ? 'full-bleed' : ''}`}
        >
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
