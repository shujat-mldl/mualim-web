'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  dispatchOpenContextualGuide,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import {
  dismissStarterQuestForSession,
  getOnboardingRevision,
  getServerOnboardingRevision,
  isOnboardingPreviewQueryActive,
  isStarterQuestDismissedInSession,
  subscribeOnboardingState,
} from '@/lib/onboarding/onboarding-state';
import { getOnboardingTourForRoute } from '@/lib/onboarding/tour-registry';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { StudentShellProfile } from '@/types/domain';

interface FirstStepsQuestCardProps {
  student: StudentShellProfile;
  firstLessonId: string;
  showPlacementInvite: boolean;
  urduSupport: boolean;
  liveFluencyXp: number;
}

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

const WELCOME_URDU_SUMMARY =
  'SpeakUp میں خوش آمدید! پہلے 15 سیکنڈ کے وارم اپ سے آغاز کریں، پھر کوچ یا ہم جماعت کے ساتھ گفتگو کریں — تمام یونٹس پہلے ہی دن سے کھلے ہیں۔';

export function FirstStepsQuestCard({
  student,
  firstLessonId,
  showPlacementInvite,
  urduSupport,
  liveFluencyXp,
}: FirstStepsQuestCardProps) {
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

  const forceOnboardingPreview = useSyncExternalStore(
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

  const isStudentRole =
    student.role !== 'teacher' && student.role !== 'coordinator';
  const isZeroProgressEligible =
    (Boolean(student.hasZeroProgress) && liveFluencyXp <= student.fluencyXp) ||
    forceOnboardingPreview;
  const dismissedInSession =
    localDismissed ||
    (isHydrated && onboardingRevision >= 0
      ? isStarterQuestDismissedInSession(student.id)
      : false);

  if (!isHydrated || !isStudentRole || !isZeroProgressEligible || dismissedInSession) {
    return null;
  }

  const welcomeAudioText = `Welcome to SpeakUp, ${student.firstName}! Here are your first three wins. First, jump into Lesson 1 for a friendly 15-second spoken warm-up to earn 10 Fluency XP. Second, chat one-on-one with your AI Coach or practice side-by-side with a classmate in Partner mode. Third, explore all open units anytime or take the optional 3-minute voice check for 30 bonus XP.`;

  const isAudioLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === welcomeAudioText.trim();
  const isAudioPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === welcomeAudioText.trim();
  const isAudioActive = isAudioLoading || isAudioPlaying;

  const handleToggleWelcomeAudio = () => {
    if (isAudioActive) {
      stopSpeechPlayback();
      return;
    }
    speakEnglishText(welcomeAudioText, 0.96);
  };

  const handleHideForSession = () => {
    stopSpeechPlayback();
    setLocalDismissed(true);
    dismissStarterQuestForSession(student.id);
  };

  const todayStepCount = getOnboardingTourForRoute('today').steps.length;
  const thirdWinHref = showPlacementInvite ? '/placement' : '/learning-path';
  const thirdWinCta = showPlacementInvite
    ? 'Take 3-Min Voice Check (+30 XP)'
    : 'Explore All Open Units';

  return (
    <section
      className="first-steps-quest-card"
      aria-label="Welcome starter quest"
    >
      <div className="first-steps-quest-top">
        <div className="first-steps-quest-heading-wrap">
          <span className="first-steps-gold-badge">
            <Sparkles size={13} aria-hidden="true" />
            <span>FIRST-TIME LEARNER GUIDE · 0% PROGRESS</span>
          </span>
          <h2 className="first-steps-quest-title">
            Welcome to SpeakUp! Here Are Your First 3 Wins
          </h2>
        </div>

        <div className="first-steps-quest-controls">
          <button
            type="button"
            className="btn-feature-gold"
            onClick={() =>
              dispatchOpenContextualGuide({ routeKey: 'today', restart: true })
            }
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Start {todayStepCount}-Step Page Tour</span>
          </button>

          <button
            type="button"
            className={`btn ${isAudioActive ? 'btn-outline-teal' : 'btn-secondary'} btn-sm`}
            aria-pressed={isAudioActive}
            onClick={handleToggleWelcomeAudio}
          >
            {isAudioLoading ? (
              <>
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
                <span>Loading…</span>
              </>
            ) : isAudioPlaying ? (
              <>
                <Square size={14} aria-hidden="true" />
                <span>Stop Audio</span>
              </>
            ) : (
              <>
                <Volume2 size={15} aria-hidden="true" />
                <span>Hear Welcome</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="first-steps-dismiss-btn"
            aria-label="Hide for This Session"
            title="Hide starter guide for this session"
            onClick={handleHideForSession}
          >
            <X size={16} aria-hidden="true" />
            <span className="sr-only">Hide for This Session</span>
          </button>
        </div>
      </div>

      {urduSupport ? (
        <div className="first-steps-urdu-wrap">
          <UrduGloss text={WELCOME_URDU_SUMMARY} />
        </div>
      ) : null}

      <div className="first-steps-win-grid">
        <Link href={`/lessons/${firstLessonId}`} className="first-steps-win-tile">
          <div className="first-steps-win-head">
            <span className="first-steps-win-icon is-emerald" aria-hidden="true">
              <Mic size={17} />
            </span>
            <span className="first-steps-win-title">
              1. Speak for 15 Seconds (+10 XP)
            </span>
          </div>
          <p className="first-steps-win-copy">
            Step 1 of Lesson 1 is a friendly 15-second warm-up where you hear a
            clear model line and try saying it aloud right away.
          </p>
          <span className="first-steps-win-cta">
            <span>Start Lesson 1 Warm-Up</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>

        <Link href="/speaking-studio" className="first-steps-win-tile">
          <div className="first-steps-win-head">
            <span className="first-steps-win-icon is-gold" aria-hidden="true">
              <Users size={17} />
            </span>
            <span className="first-steps-win-title">
              2. Chat with Coach or a Classmate (+20 XP)
            </span>
          </div>
          <p className="first-steps-win-copy">
            Try 1-on-1 AI Coach conversation or launch 2-Up Classmate Partner
            co-op mode when two students share one school computer.
          </p>
          <span className="first-steps-win-cta">
            <span>Open Speaking Studio</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>

        <Link href={thirdWinHref} className="first-steps-win-tile">
          <div className="first-steps-win-head">
            <span className="first-steps-win-icon is-teal" aria-hidden="true">
              <Compass size={17} />
            </span>
            <span className="first-steps-win-title">
              3. Every Unit &amp; Stage Is Unlocked
            </span>
          </div>
          <p className="first-steps-win-copy">
            Every stage is already open from Day 1 — take the optional 3-minute
            voice check (+30 XP) for a starting recommendation or start Unit 1
            right away.
          </p>
          <span className="first-steps-win-cta">
            <span>{thirdWinCta}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  );
}
