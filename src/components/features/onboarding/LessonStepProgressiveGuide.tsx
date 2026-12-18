'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  CheckCircle2,
  Compass,
  Loader2,
  Sparkles,
  Square,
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

interface LessonStepProgressiveGuideProps {
  studentId: string;
  hasZeroProgress: boolean;
  lessonInitiallyUntouched: boolean;
  activeStep: number;
  step4ActiveTab?: 'grammar' | 'writing';
  warmupDone: boolean;
  conceptMastered: boolean;
  guidedSpeakingDone: boolean;
  grammarChecked: boolean;
  writingEvaluated: boolean;
  milestoneAwarded: boolean;
  urduSupport: boolean;
  onOpenFullTour: () => void;
}

interface SubBeatContent {
  badge: string;
  title: string;
  body: string;
  urduBody: string;
  isMastered: boolean;
  isPartial?: boolean;
}

const GUIDE_KEY = 'lesson-steps';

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

function buildLessonSubBeat(props: {
  activeStep: number;
  step4ActiveTab: 'grammar' | 'writing';
  warmupDone: boolean;
  conceptMastered: boolean;
  guidedSpeakingDone: boolean;
  grammarChecked: boolean;
  writingEvaluated: boolean;
  milestoneAwarded: boolean;
}): SubBeatContent {
  const {
    activeStep,
    step4ActiveTab,
    warmupDone,
    conceptMastered,
    guidedSpeakingDone,
    grammarChecked,
    writingEvaluated,
    milestoneAwarded,
  } = props;

  if (activeStep === 0) {
    if (warmupDone) {
      return {
        badge: 'STEP 1 COMPLETE · +10 FLUENCY XP',
        title: 'Step 1 Warm-Up Mastered — +10 XP!',
        body: 'Spot the Slip and your 15-second warm-up are verified. Tap Continue below to open Step 2.',
        urduBody:
          'پہلا مرحلہ مکمل (+10 XP) — اب نیچے Continue دبا کر دوسرے مرحلے پر جائیں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 1 OF 5 · GOAL & 15-SEC VOICE WARM-UP',
      title: '15-Sec Voice Warm-Up: Fix Spot the Slip, Then Speak',
      body: 'Rewrite Spot the Slip and tap Check My Fix, then record 1–2 calm sentences (5s+ & 8+ words) for +10 XP.',
      urduBody:
        'پہلے Spot the Slip درست کریں، پھر 1 سے 2 واضح جملے (5+ سیکنڈ) بول کر +10 XP کمائیں۔',
      isMastered: false,
    };
  }

  if (activeStep === 1) {
    if (conceptMastered) {
      return {
        badge: 'STEP 2 COMPLETE · PATTERNS MASTERED',
        title: 'Step 2 Concept Mastered!',
        body: 'Great rhythm! Practice more across the 4 concept tabs or click Continue below for Step 3.',
        urduBody:
          'بہترین روانی! چاہیں تو مزید دہرائیں یا Continue دبا کر تیسرے مرحلے پر جائیں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 2 OF 5 · PHONOLOGY-FIRST CONCEPT & 4 TABS',
      title: 'How to Master Step 2: Complete 100% of Tasks Across All 4 Tabs',
      body: 'Finish all items in Stress, Model Voices, Speaking Slips, and Dialogue to turn every tab green ✓.',
      urduBody:
        'چاروں ٹیبز (Stress، Models، Slips، Dialogue) کی مشقیں مکمل کریں تاکہ ہر ٹیب سبز ✓ ہو جائے۔',
      isMastered: false,
    };
  }

  if (activeStep === 2) {
    if (guidedSpeakingDone) {
      return {
        badge: 'STEP 3 COMPLETE · +20 FLUENCY XP',
        title: 'Step 3 Rehearsal Mastered (+20 XP)!',
        body: 'Replay Play My Rehearsal or Compare (Coach → Me) anytime, then tap Continue for Step 4.',
        urduBody:
          'شاباش (+20 XP)! اپنی آواز Compare سے سنیں، پھر Continue دبا کر چوتھے مرحلے پر جائیں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 3 OF 5 · 30-SEC GUIDED REHEARSAL',
      title: 'Use 3-Step Frame & Live Target Words (+20 XP)',
      body: 'Follow the 3-Step Frame, weave in 1–2 green Target Words, and record 2–3 calm sentences (12s+ & 20+ words).',
      urduBody:
        '3-Step Frame اور 1 تا 2 ہدف الفاظ کے ساتھ 2 سے 3 واضح جملے (12+ سیکنڈ) ریکارڈ کریں (+20 XP)۔',
      isMastered: false,
    };
  }

  if (activeStep === 3) {
    if (grammarChecked && writingEvaluated) {
      return {
        badge: 'STEP 4 COMPLETE · GRAMMAR & WRITING GREEN',
        title: 'Step 4 Practice Mastered!',
        body: 'Both Grammar and Writing are green — click Continue for your +50 XP Lesson Milestone on Step 5!',
        urduBody:
          'گرامر اور لکھائی دونوں مکمل — اب +50 XP سنگ میل کے لیے Continue دبائیں!',
        isMastered: true,
      };
    }
    if (step4ActiveTab === 'writing') {
      if (writingEvaluated && !grammarChecked) {
        return {
          badge: 'STEP 4 PROGRESS · WRITING PASSED (1 OF 2)',
          title: 'Writing Passed! Now Tap the Grammar Tab (≥ 80%)',
          body: 'Writing is green! Switch to the Grammar tab above and score 80%+ on Full Sheet.',
          urduBody:
            'لکھائی مکمل! اب Grammar ٹیب کھولیں اور Full Sheet پر 80%+ اسکور حاصل کریں۔',
          isMastered: false,
          isPartial: true,
        };
      }
      return {
        badge: 'STEP 4 · GUIDED WRITING STUDIO (40–120 WORDS)',
        title: 'Watch the Word Gauge & Light Up 2+ Green Keywords',
        body: 'Write 3–5 clear sentences (40–120 words) so the Word Gauge turns green and 2+ keywords light up, then check.',
        urduBody:
          '40 تا 120 الفاظ لکھیں تاکہ ورڈ گیج سبز ہو اور 2 ہدف الفاظ روشن ہوں، پھر Check My Writing دبائیں۔',
        isMastered: false,
        isPartial: grammarChecked,
      };
    }
    if (grammarChecked && !writingEvaluated) {
      return {
        badge: 'STEP 4 PROGRESS · GRAMMAR PASSED (1 OF 2)',
        title: 'Grammar Passed! Now Switch to Writing',
        body: 'Tap the Writing tab above and draft 40–120 words using at least 2 green Target Keywords.',
        urduBody:
          'گرامر مکمل! اب Writing ٹیب کھولیں اور 2 ہدف الفاظ کے ساتھ 40 تا 120 الفاظ لکھیں۔',
        isMastered: false,
        isPartial: true,
      };
    }
    return {
      badge: 'STEP 4 OF 5 · FULL SHEET GRAMMAR & GUIDED WRITING',
      title: 'Step 4 Guide: Full Sheet Grammar (80%+) & Writing (40–120w)',
      body: 'Full Sheet is open — answer all puzzles and hit Check My Answers (80%+), then switch to Writing.',
      urduBody:
        'Full Sheet پر تمام گرامر سوالات حل کر کے Check My Answers دبائیں (80%+)، پھر Writing مکمل کریں۔',
      isMastered: false,
    };
  }

  // Step 5 (activeStep === 4)
  const remainingSteps: string[] = [];
  if (!warmupDone) remainingSteps.push('Step 1 Warm-Up');
  if (!conceptMastered) remainingSteps.push('Step 2 Concept');
  if (!guidedSpeakingDone) remainingSteps.push('Step 3 Rehearsal');
  if (!grammarChecked || !writingEvaluated) {
    remainingSteps.push('Step 4 Grammar & Writing');
  }

  if (milestoneAwarded || remainingSteps.length === 0) {
    return {
      badge: 'STEP 5 OF 5 · +50 XP MILESTONE',
      title: 'Lesson Milestone Earned — Open AI Speaking Studio!',
      body: 'Your +50 XP milestone is saved! Tap Open AI Speaking Studio below for a live chat or jump to Next Lesson.',
      urduBody:
        '+50 XP سنگ میل محفوظ ہو گیا! اب لائیو گفتگو کے لیے Open AI Speaking Studio کھولیں۔',
      isMastered: true,
    };
  }

  return {
    badge: 'STEP 5 OF 5 · MILESTONE PREVIEW & LAUNCHPAD',
    title: 'Use 1-Click Jump-Backs for +50 XP or Launch Speaking Studio',
    body: `Tap Go to Step X below to finish ${remainingSteps.join(', ')} for +50 XP, or launch Speaking Studio anytime.`,
    urduBody:
      '+50 XP کے لیے نیچے سے باقی مراحل مکمل کریں، یا براہِ راست Open AI Speaking Studio کھولیں۔',
    isMastered: false,
  };
}

export function LessonStepProgressiveGuide({
  studentId,
  hasZeroProgress,
  lessonInitiallyUntouched,
  activeStep,
  step4ActiveTab = 'grammar',
  warmupDone,
  conceptMastered,
  guidedSpeakingDone,
  grammarChecked,
  writingEvaluated,
  milestoneAwarded,
  urduSupport,
  onOpenFullTour,
}: LessonStepProgressiveGuideProps) {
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
    hasZeroProgress || lessonInitiallyUntouched || (isHydrated && forcePreview);
  const dismissedInSession =
    localDismissed ||
    (isHydrated && onboardingRevision >= 0
      ? isSubGuideDismissedInSession(studentId, GUIDE_KEY)
      : false);

  if (!isEligible || dismissedInSession) {
    return null;
  }

  const beat = buildLessonSubBeat({
    activeStep,
    step4ActiveTab,
    warmupDone,
    conceptMastered,
    guidedSpeakingDone,
    grammarChecked,
    writingEvaluated,
    milestoneAwarded,
  });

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
      className={`progressive-subguide-strip ${beat.isMastered ? 'is-mastered' : ''} ${beat.isPartial ? 'is-partial' : ''}`}
      aria-label="Lesson step progressive guide"
    >
      <div className="progressive-subguide-main">
        <div className="progressive-subguide-head">
          <span
            className={`progressive-subguide-badge ${beat.isMastered ? 'is-mastered' : ''}`}
          >
            {beat.isMastered ? (
              <CheckCircle2 size={13} aria-hidden="true" />
            ) : (
              <Sparkles size={13} aria-hidden="true" />
            )}
            <span>{beat.badge}</span>
          </span>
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
          title="Point arrows at every tool inside this step"
          onClick={onOpenFullTour}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Tour Step {activeStep + 1}</span>
        </button>

        <button
          type="button"
          className="progressive-subguide-close-btn"
          aria-label="Hide lesson step guide"
          title="Hide step tips for this session"
          onClick={handleDismiss}
        >
          <X size={15} aria-hidden="true" />
          <span className="sr-only">Hide Step Tips</span>
        </button>
      </div>
    </section>
  );
}
