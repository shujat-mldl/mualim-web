'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  SharedLabGuard,
  useSharedLabMode,
} from '@/components/layout/SharedLabGuard';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import {
  dispatchUrduSupportUpdate,
  subscribeFluencyXpUpdate,
  subscribeSpeakingMinutesUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { updateUrduSupportAction } from '@/lib/progress/actions';
import { stopSpeechPlayback } from '@/lib/speech/tts';
import {
  getActiveOverlayCount,
  isTopmostOverlay,
  pushOverlay,
  removeOverlay,
} from '@/lib/ui/overlay-stack';
import type { StudentShellProfile } from '@/types/domain';

interface AppShellProps {
  student: StudentShellProfile;
  children: ReactNode;
}

export function AppShell({ student, children }: AppShellProps) {
  const pathname = usePathname();
  const sharedLabMode = useSharedLabMode();

  const [drawerOverride, setDrawerOverride] = useState<{
    pathname: string;
    open: boolean;
  } | null>(null);
  const [labInfoOpen, setLabInfoOpen] = useState(false);
  const [signOutSignal, setSignOutSignal] = useState(0);
  const [xpOverride, setXpOverride] = useState<{
    baseXp: number;
    value: number;
  } | null>(null);
  const [speakingOverride, setSpeakingOverride] = useState<{
    baseMin: number;
    addedSec: number;
    explicitMin: number | null;
  } | null>(null);
  const [urduSupport, setUrduSupport] = useState<boolean>(student.urduSupport);
  const [urduUpdating, setUrduUpdating] = useState(false);

  const displayedFluencyXp =
    xpOverride && xpOverride.baseXp === student.fluencyXp
      ? xpOverride.value
      : student.fluencyXp;

  const displayedSpeakingTodayMin =
    speakingOverride && speakingOverride.baseMin === student.speakingTodayMin
      ? speakingOverride.explicitMin !== null
        ? speakingOverride.explicitMin
        : student.speakingTodayMin + Math.floor(speakingOverride.addedSec / 60)
      : student.speakingTodayMin;

  const liveStudent = useMemo(
    () =>
      displayedSpeakingTodayMin === student.speakingTodayMin
        ? student
        : { ...student, speakingTodayMin: displayedSpeakingTodayMin },
    [displayedSpeakingTodayMin, student]
  );

  // Silence any playing Orpheus/browser speech immediately on route navigation
  useEffect(() => {
    stopSpeechPlayback();
  }, [pathname]);

  // Live Topbar speaking minutes updates from verified speech across routes
  useEffect(() => {
    return subscribeSpeakingMinutesUpdate((detail) => {
      setSpeakingOverride((prev) => {
        const prevAdded =
          prev && prev.baseMin === student.speakingTodayMin ? prev.addedSec : 0;
        if (typeof detail.newTodayMin === 'number') {
          return {
            baseMin: student.speakingTodayMin,
            addedSec: 0,
            explicitMin: Math.max(0, Math.round(detail.newTodayMin)),
          };
        }
        const added =
          typeof detail.addedSeconds === 'number' && detail.addedSeconds > 0
            ? detail.addedSeconds
            : 0;
        if (added <= 0) return prev;
        return {
          baseMin: student.speakingTodayMin,
          addedSec: prevAdded + added,
          explicitMin: null,
        };
      });
    });
  }, [student.speakingTodayMin]);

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

  // Keep global Urdu support pill synchronized across Topbar and workspace toggles
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  const sidebarToggleRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusOnCloseRef = useRef(false);

  const drawerOpen =
    drawerOverride?.pathname === pathname ? drawerOverride.open : false;

  // Universal slide-over Menu drawer: stack-coordinated scroll lock, focus trap inside #mainSidebar, Escape close & focus restore
  useEffect(() => {
    if (!drawerOpen) return;

    const drawerOverlayId = 'app-shell-drawer';
    pushOverlay(drawerOverlayId);
    const toggleButton = sidebarToggleRef.current;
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
      if (!isTopmostOverlay(drawerOverlayId)) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        restoreFocusOnCloseRef.current = true;
        setDrawerOverride({ pathname, open: false });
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
      removeOverlay(drawerOverlayId);
      document.body.style.overflow =
        getActiveOverlayCount() === 0 ? '' : 'hidden';
      if (restoreFocusOnCloseRef.current) {
        restoreFocusOnCloseRef.current = false;
        toggleButton?.focus();
      }
    };
  }, [drawerOpen, pathname]);

  const handleToggleSidebar = useCallback(() => {
    setDrawerOverride({ pathname, open: !drawerOpen });
  }, [drawerOpen, pathname]);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOverride({ pathname, open: false });
  }, [pathname]);

  const handleScrimCloseDrawer = useCallback(() => {
    restoreFocusOnCloseRef.current = true;
    setDrawerOverride({ pathname, open: false });
  }, [pathname]);

  const handleToggleUrduSupport = useCallback(async () => {
    if (urduUpdating) return;
    const next = !urduSupport;
    setUrduSupport(next);
    dispatchUrduSupportUpdate(next);
    setUrduUpdating(true);
    try {
      const result = await updateUrduSupportAction({ enabled: next });
      if (!result.ok) {
        setUrduSupport(!next);
        dispatchUrduSupportUpdate(!next);
      }
    } catch {
      setUrduSupport(!next);
      dispatchUrduSupportUpdate(!next);
    } finally {
      setUrduUpdating(false);
    }
  }, [urduSupport, urduUpdating]);

  const handleCloseLabInfo = useCallback(() => {
    setLabInfoOpen(false);
  }, []);

  const handleSignOut = useCallback(() => {
    setSignOutSignal((prev) => prev + 1);
  }, []);

  const isTeacherRoute = pathname.startsWith('/teacher');
  const fullBleed = pathname.startsWith('/speaking-studio');

  const mainClassName = fullBleed
    ? 'workspace-content full-bleed'
    : isTeacherRoute
      ? 'workspace-content teacher-daylight-content'
      : 'workspace-content';

  return (
    <div
      className={`app-shell ${isTeacherRoute ? 'is-teacher-route' : ''}`.trim()}
    >
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div
        className={`sidebar-backdrop mobile-drawer-scrim ${drawerOpen ? 'open' : ''}`}
        onClick={handleScrimCloseDrawer}
        aria-hidden="true"
      />

      <Sidebar
        pathname={pathname}
        collapsed={false}
        mobileOpen={drawerOpen}
        student={liveStudent}
        onNavigate={handleCloseDrawer}
        onClose={handleScrimCloseDrawer}
      />

      <div className="main-col main-wrapper">
        <Topbar
          pathname={pathname}
          drawerOpen={drawerOpen}
          sidebarToggleRef={sidebarToggleRef}
          onToggleSidebar={handleToggleSidebar}
          student={liveStudent}
          fluencyXp={displayedFluencyXp}
          urduSupport={urduSupport}
          urduUpdating={urduUpdating}
          onToggleUrduSupport={() => void handleToggleUrduSupport()}
          sharedLabMode={sharedLabMode}
          onOpenLabInfo={() => setLabInfoOpen(true)}
          onSignOut={handleSignOut}
        />

        <main id="main-content" tabIndex={-1} className={mainClassName}>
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
