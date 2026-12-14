'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  dispatchLabSignOut,
  subscribeActiveMediaPing,
} from '@/lib/events/student-events';
import { clearTtsAudioCache, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

export const SHARED_LAB_STORAGE_KEY = 'shared_lab_mode';
const WARNING_THRESHOLD_SEC = 120;

function subscribeSharedLabMode(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getSharedLabClientSnapshot(): boolean {
  try {
    const stored = window.sessionStorage.getItem(SHARED_LAB_STORAGE_KEY);
    if (stored === 'false') return false;
    if (stored === null) {
      window.sessionStorage.setItem(SHARED_LAB_STORAGE_KEY, 'true');
    }
    return true;
  } catch {
    return true;
  }
}

function getSharedLabServerSnapshot(): boolean {
  return true;
}

export function useSharedLabMode(): boolean {
  return useSyncExternalStore(
    subscribeSharedLabMode,
    getSharedLabClientSnapshot,
    getSharedLabServerSnapshot
  );
}

interface SharedLabGuardProps {
  timeoutSec: number;
  infoOpen: boolean;
  onCloseInfo: () => void;
  signOutSignal: number;
}

export function SharedLabGuard({
  timeoutSec,
  infoOpen,
  onCloseInfo,
  signOutSignal,
}: SharedLabGuardProps) {
  const { showToast } = useToast();
  const sharedLabMode = useSharedLabMode();
  const [warningOpen, setWarningOpen] = useState(false);
  const secondsLeftRef = useRef(timeoutSec);
  const warningShownRef = useRef(false);

  const performFullSignOut = useCallback(
    async (isAutoTimeout: boolean) => {
      // Deterministically stop active microphones, cached blobs, and TTS first
      stopSpeechPlayback();
      clearTtsAudioCache();
      dispatchLabSignOut();

      setWarningOpen(false);
      onCloseInfo();

      try {
        if (isSupabaseConfigured()) {
          const supabase = createSupabaseBrowserClient();
          await supabase.auth.signOut();
        }
      } catch {
        // Proceed with local lab wipe even if network sign-out fails.
      }

      if (sharedLabMode) {
        try {
          window.localStorage.clear();
          window.sessionStorage.clear();
        } catch {
          // Storage may be restricted in private browsing contexts.
        }
      }

      showToast(
        isAutoTimeout
          ? 'Signed out after inactivity — shared lab drafts cleared'
          : sharedLabMode
            ? 'Signed out safely — shared lab drafts cleared'
            : 'Signed out safely',
        isAutoTimeout ? 'warn' : 'success'
      );

      // Hard navigation guarantees all in-memory React state is cleared.
      const targetUrl = new URL('/login', window.location.origin).toString();
      window.location.replace(targetUrl);
    },
    [onCloseInfo, sharedLabMode, showToast]
  );

  // Trigger sign-out when parent Topbar Sign Out button is clicked
  const initialSignOutSignal = useRef(signOutSignal);
  useEffect(() => {
    if (signOutSignal !== initialSignOutSignal.current) {
      initialSignOutSignal.current = signOutSignal;
      const handle = window.setTimeout(() => {
        void performFullSignOut(false);
      }, 0);
      return () => window.clearTimeout(handle);
    }
    return undefined;
  }, [signOutSignal, performFullSignOut]);

  // Silent background inactivity timer (resets on pointer/keyboard activity)
  useEffect(() => {
    if (!sharedLabMode) return;

    secondsLeftRef.current = timeoutSec;
    warningShownRef.current = false;

    const resetIdleTimer = () => {
      if (warningShownRef.current) return;
      secondsLeftRef.current = timeoutSec;
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'scroll',
    ];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetIdleTimer, { passive: true })
    );
    const unsubscribeMediaPing = subscribeActiveMediaPing(resetIdleTimer);

    const interval = window.setInterval(() => {
      secondsLeftRef.current -= 1;

      if (
        secondsLeftRef.current <= WARNING_THRESHOLD_SEC &&
        !warningShownRef.current
      ) {
        warningShownRef.current = true;
        setWarningOpen(true);
      }

      if (secondsLeftRef.current <= 0) {
        window.clearInterval(interval);
        void performFullSignOut(true);
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      unsubscribeMediaPing();
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, resetIdleTimer)
      );
    };
  }, [sharedLabMode, timeoutSec, performFullSignOut]);

  const handleStaySignedIn = useCallback(() => {
    secondsLeftRef.current = timeoutSec;
    warningShownRef.current = false;
    setWarningOpen(false);
    showToast('Session extended — you are still signed in', 'success');
  }, [showToast, timeoutSec]);

  const handlePreviewWarning = useCallback(() => {
    onCloseInfo();
    warningShownRef.current = true;
    setWarningOpen(true);
  }, [onCloseInfo]);

  return (
    <>
      <Modal
        open={infoOpen}
        title="Shared Computer Lab Mode Active"
        onClose={onCloseInfo}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handlePreviewWarning}
            >
              Preview 2-Min Warning
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onCloseInfo}
            >
              Got it
            </button>
          </>
        }
      >
        <p>
          To protect student privacy on shared school PCs, signing out (or 10
          minutes of inactivity) automatically clears local drafts, answers, and
          conversation transcripts so the next student starts with a clean
          slate.
        </p>
        <p style={{ marginTop: '8px' }}>
          An inactivity reminder appears when 2 minutes remain.
        </p>
      </Modal>

      <Modal
        open={warningOpen}
        title="Still working? (2 minutes remaining)"
        onClose={handleStaySignedIn}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void performFullSignOut(false)}
            >
              Sign Out Now
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleStaySignedIn}
            >
              Stay Signed In
            </button>
          </>
        }
      >
        <div
          style={{
            background: 'var(--amber-50)',
            border: '1px solid var(--amber-200)',
            borderRadius: '10px',
            padding: '10px 12px',
            color: 'var(--amber-700)',
            fontWeight: 600,
            fontSize: '13px',
            marginBottom: '10px',
          }}
        >
          Shared Computer Lab Inactivity Reminder
        </div>
        <p>
          You have been inactive for 8 minutes. Click{' '}
          <strong>Stay Signed In</strong> to continue, or you will be
          automatically signed out in 2 minutes and local drafts will be cleared
          for the next student.
        </p>
      </Modal>
    </>
  );
}
