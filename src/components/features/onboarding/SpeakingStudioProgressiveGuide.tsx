'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  CheckCircle2,
  Compass,
  Headphones,
  Loader2,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  dismissSubGuideForSession,
  getOnboardingRevision,
  getServerOnboardingRevision,
  isOnboardingPreviewQueryActive,
  isSubGuideDismissedInSession,
  subscribeOnboardingState,
} from '@/lib/onboarding/onboarding-state';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';

interface SpeakingStudioProgressiveGuideProps {
  studentId: string;
  hasZeroProgress: boolean;
  studioInitiallyUntouched: boolean;
  studioMode: 'coach' | 'partner';
  studentTurnCount: number;
  micChecked: boolean;
  urduSupport: boolean;
  onOpenMicCheck: () => void;
  onOpenFullTour: () => void;
}

interface StudioSubBeat {
  badge: string;
  title: string;
  body: string;
  urduBody: string;
  isMastered: boolean;
  isPartner: boolean;
  showMicShortcut: boolean;
}

const GUIDE_KEY = 'speaking-studio-live';

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

const subscribeHydration = () => () => {};

function getClientHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

function subscribePreviewQuery(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getClientPreviewQuerySnapshot(): boolean {
  return isOnboardingPreviewQueryActive();
}

function getServerPreviewQuerySnapshot(): boolean {
  return false;
}

function buildStudioSubBeat(
  studioMode: 'coach' | 'partner',
  studentTurnCount: number
): StudioSubBeat {
  if (studioMode === 'partner') {
    return {
      badge: '2-UP CLASSMATE PARTNER · 4-ROUND CO-OP',
      title: '2-Up Classmate Partner Co-Op Guide',
      body: 'Sit 2 students side-by-side at one screen, set Student 1 & Student 2 names below, warm up with Hear Starter Example and Practice Starter if helpful, then pass the speaking baton across all 4 rounds.',
      urduBody:
        'دو ہم جماعت ایک اسکرین پر ساتھ بیٹھیں، Student 1 اور Student 2 کے نام درج کریں، چاہیں تو Hear Starter Example اور Practice Starter سے مشق کریں، اور چاروں راؤنڈز میں باری باری انگریزی بولیں۔',
      isMastered: false,
      isPartner: true,
      showMicShortcut: false,
    };
  }

  if (studentTurnCount === 0) {
    return {
      badge: 'BEFORE YOUR FIRST TURN · 1-ON-1 AI COACH',
      title: 'Before Your First Turn: Test Headset, Warm Up a Cue & Speak (+20 XP)',
      body: '(1) Tap Test Headset if you are at a school computer, (2) use 0.85x speed or warm up on a starter chip with Hear Cue and Practice Cue, then (3) press the Microphone button and speak 2–3 natural sentences (+20 XP).',
      urduBody:
        'پہلے ہیڈسیٹ ٹیسٹ کریں، ضرورت ہو تو 0.85x سست رفتار یا بائیں طرف Hear Cue اور Practice Cue سے وارم اپ کریں، پھر مائیکروفون دبا کر قدرتی انداز میں دو سے تین جملے بولیں (+20 XP)۔',
      isMastered: false,
      isPartner: false,
      showMicShortcut: true,
    };
  }

  if (studentTurnCount === 1) {
    return {
      badge: 'TURN 1 COMPLETE · NEXT CONTROLS UNLOCKED',
      title: 'First Spoken Turn Verified!',
      body: 'Tap Play your recorded voice on your bubble to hear yourself, speak 1–2 more turns to deepen the conversation, or click View Feedback anytime now to open your 6-Skill Fluency Radar.',
      urduBody:
        'پہلی باری کامیابی سے مکمل! اب اپنی ریکارڈنگ سنیں، مزید 1–2 باریاں بولیں یا اپنی 6 مہارتوں کا ریڈار دیکھنے کے لیے View Feedback دبائیں۔',
      isMastered: true,
      isPartner: false,
      showMicShortcut: false,
    };
  }

  return {
    badge: `${studentTurnCount} SPOKEN TURNS VERIFIED · RADAR READY`,
    title: 'Ready for Your 6-Skill Fluency Radar',
    body: 'Great multi-turn fluency! Click View Feedback below to see your 6-axis spoken rubric and bonus-XP voice retry cards.',
    urduBody:
      'بہترین روانی! اپنی 6 مہارتوں کا ریڈار اور بونس XP دہرائی کارڈز دیکھنے کے لیے نیچے View Feedback پر کلک کریں۔',
    isMastered: true,
    isPartner: false,
    showMicShortcut: false,
  };
}

export function SpeakingStudioProgressiveGuide({
  studentId,
  hasZeroProgress,
  studioInitiallyUntouched,
  studioMode,
  studentTurnCount,
  micChecked,
  urduSupport,
  onOpenMicCheck,
  onOpenFullTour,
}: SpeakingStudioProgressiveGuideProps) {
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const onboardingRevision = useSyncExternalStore(
    subscribeOnboardingState,
    getOnboardingRevision,
    getServerOnboardingRevision
  );

  const forcePreview = useSyncExternalStore(
    subscribePreviewQuery,
    getClientPreviewQuerySnapshot,
    getServerPreviewQuerySnapshot
  );

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const [localDismissed, setLocalDismissed] = useState(false);

  useEffect(() => {
    return subscribeLabSignOut(() => {
      setLocalDismissed(false);
    });
  }, []);

  const isEligible =
    hasZeroProgress || studioInitiallyUntouched || (isHydrated && forcePreview);
  const dismissedInSession =
    localDismissed ||
    (isHydrated && onboardingRevision >= 0
      ? isSubGuideDismissedInSession(studentId, GUIDE_KEY)
      : false);

  if (!isEligible || dismissedInSession) {
    return null;
  }

  const beat = buildStudioSubBeat(studioMode, studentTurnCount);
  const speechText = `${beat.title}. ${beat.body}`.trim();
  const isAudioLoading =
    ttsSnapshot.phase === 'loading' && ttsSnapshot.activeText === speechText;
  const isAudioPlaying =
    ttsSnapshot.phase === 'playing' && ttsSnapshot.activeText === speechText;
  const isAudioActive = isAudioLoading || isAudioPlaying;

  const handleToggleAudio = () => {
    if (isAudioActive) {
      stopSpeechPlayback();
      return;
    }
    speakEnglishText(speechText, 0.95);
  };

  const handleDismiss = () => {
    stopSpeechPlayback();
    setLocalDismissed(true);
    dismissSubGuideForSession(studentId, GUIDE_KEY);
  };

  return (
    <section
      className={`progressive-subguide-strip ${beat.isMastered ? 'is-mastered' : ''}`}
      aria-label="Speaking studio progressive guide"
    >
      <div className="progressive-subguide-main">
        <div className="progressive-subguide-head">
          <span
            className={`progressive-subguide-badge ${beat.isMastered ? 'is-mastered' : ''}`}
          >
            {beat.isMastered ? (
              <CheckCircle2 size={13} aria-hidden="true" />
            ) : beat.isPartner ? (
              <Users size={13} aria-hidden="true" />
            ) : (
              <Sparkles size={13} aria-hidden="true" />
            )}
            <span>{beat.badge}</span>
          </span>

          {beat.showMicShortcut && micChecked ? (
            <span className="progressive-subguide-status-pill">
              ✓ Mic Ready
            </span>
          ) : null}
        </div>

        <h2 className="progressive-subguide-title">{beat.title}</h2>
        <p className="progressive-subguide-body">{beat.body}</p>

        {urduSupport ? (
          <div className="progressive-subguide-urdu">
            <UrduGloss text={beat.urduBody} />
          </div>
        ) : null}
      </div>

      <div className="progressive-subguide-actions">
        {beat.showMicShortcut && !micChecked ? (
          <button
            type="button"
            className="progressive-subguide-action-btn"
            onClick={onOpenMicCheck}
          >
            <Headphones size={14} aria-hidden="true" />
            <span>Test Headset</span>
          </button>
        ) : null}

        <button
          type="button"
          className={`progressive-subguide-audio-btn ${isAudioActive ? 'is-active' : ''}`}
          aria-pressed={isAudioActive}
          onClick={handleToggleAudio}
        >
          {isAudioLoading ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              <span>Loading…</span>
            </>
          ) : isAudioPlaying ? (
            <>
              <Square size={13} aria-hidden="true" />
              <span>Stop Audio</span>
            </>
          ) : (
            <>
              <Volume2 size={14} aria-hidden="true" />
              <span>Hear Tip</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="progressive-subguide-tour-btn"
          onClick={onOpenFullTour}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Full Tour</span>
        </button>

        <button
          type="button"
          className="progressive-subguide-close-btn"
          aria-label="Hide speaking studio guide"
          title="Hide speaking studio tips for this session"
          onClick={handleDismiss}
        >
          <X size={15} aria-hidden="true" />
          <span className="sr-only">Hide Studio Tips</span>
        </button>
      </div>
    </section>
  );
}
