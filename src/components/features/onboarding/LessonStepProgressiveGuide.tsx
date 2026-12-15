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
  warmupDone: boolean;
  conceptMastered: boolean;
  guidedSpeakingDone: boolean;
  grammarChecked: boolean;
  writingEvaluated: boolean;
  milestoneAwarded: boolean;
}): SubBeatContent {
  const {
    activeStep,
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
        body: 'Click Continue at the bottom right to unlock Step 2: Key Concept & Model Examples.',
        urduBody:
          'شاباش! پہلا مرحلہ مکمل ہو گیا (+10 XP)۔ اب نیچے دائیں طرف Continue دبا کر دوسرے مرحلے کی طرف بڑھیں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 1 OF 5 · 15-SEC VOICE WARM-UP',
      title: '15-Sec Voice Warm-Up: Listen First, Then Speak',
      body: 'Tap the speaker button to hear the model phrase first, then click Record 15-Sec Warm-Up and speak clearly for a few seconds to earn +10 Fluency XP.',
      urduBody:
        'پہلے ماڈل جملہ سنیں، پھر Record 15-Sec Warm-Up دبا کر چند سیکنڈ واضح انگریزی بولیں اور +10 Fluency XP حاصل کریں۔',
      isMastered: false,
    };
  }

  if (activeStep === 1) {
    if (conceptMastered) {
      return {
        badge: 'STEP 2 COMPLETE · PATTERNS MASTERED',
        title: 'Step 2 Concept Mastered!',
        body: 'You heard the natural patterns — click Continue below for your 30-second Guided Rehearsal.',
        urduBody:
          'آپ نے قدرتی جملے سن لیے ہیں — اب نیچے Continue دبا کر 30 سیکنڈ کی گائیڈڈ مشق شروع کریں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 2 OF 5 · KEY CONCEPT & MODEL EXAMPLES',
      title: 'How to Master Step 2: Listen to 2 Model Examples',
      body: 'Compare the Common Slip vs. Natural English, then tap the speaker buttons to listen to at least 2 model examples aloud.',
      urduBody:
        'عام غلطی اور قدرتی انگریزی کا موازنہ کریں، پھر اسپیکر بٹن دبا کر کم از کم دو ماڈل مثالیں غور سے سنیں۔',
      isMastered: false,
    };
  }

  if (activeStep === 2) {
    if (guidedSpeakingDone) {
      return {
        badge: 'STEP 3 COMPLETE · +20 FLUENCY XP',
        title: 'Step 3 Rehearsal Mastered (+20 XP)!',
        body: 'Great spoken fluency! Click Continue below to lock in Grammar & Writing.',
        urduBody:
          'بہترین روانی! اب نیچے Continue دبا کر گرامر اور لکھائی کی مشق مکمل کریں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 3 OF 5 · 30-SEC GUIDED REHEARSAL',
      title: 'Use the Sentence Starter, 3-Step Frame & Target Words (+20 XP)',
      body: 'Lean on the Sentence Starter, 3-Step Speaking Frame, and live green Target-Word chips to structure a confident 30-second spoken answer (+20 Fluency XP).',
      urduBody:
        'بائیں طرف دیے گئے جملے کے آغاز، تین نکاتی فریم اور ہدف الفاظ کی مدد سے 30 سیکنڈ کا پراعتماد جواب بولیں (+20 XP)۔',
      isMastered: false,
    };
  }

  if (activeStep === 3) {
    if (grammarChecked && writingEvaluated) {
      return {
        badge: 'STEP 4 COMPLETE · GRAMMAR & WRITING GREEN',
        title: 'Step 4 Practice Mastered!',
        body: 'Both Grammar and Writing are green — click Continue for your +50 XP Lesson Milestone!',
        urduBody:
          'گرامر اور لکھائی دونوں سبز ہو گئے ہیں — اب +50 XP سبق کا سنگ میل حاصل کرنے کے لیے Continue دبائیں!',
        isMastered: true,
      };
    }
    if (grammarChecked && !writingEvaluated) {
      return {
        badge: 'STEP 4 PROGRESS · PART 1 OF 2 DONE',
        title: 'Part 1 of 2 Done (Grammar Passed)!',
        body: 'Now tap the Writing tab right below and write 40+ words using at least 2 target keywords.',
        urduBody:
          'گرامر کا حصہ کامیابی سے مکمل ہو گیا! اب نیچے Writing ٹیب کھولیں اور کم از کم 2 ہدف الفاظ کے ساتھ 40+ الفاظ لکھیں۔',
        isMastered: false,
        isPartial: true,
      };
    }
    if (!grammarChecked && writingEvaluated) {
      return {
        badge: 'STEP 4 PROGRESS · PART 1 OF 2 DONE',
        title: 'Part 1 of 2 Done (Writing Passed)!',
        body: 'Now tap the Grammar tab and score 80%+ to finish Step 4.',
        urduBody:
          'لکھائی کا حصہ مکمل ہو گیا! اب Grammar ٹیب پر جائیں اور 80% یا زیادہ اسکور کر کے مرحلہ مکمل کریں۔',
        isMastered: false,
        isPartial: true,
      };
    }
    return {
      badge: 'STEP 4 OF 5 · TWO QUICK PARTS',
      title: 'Step 4 Guide: Pass Grammar (80%+) & Writing (40+ Words)',
      body: 'Step 4 has two quick parts: (1) Score 80%+ on the Grammar questions (use Retry Missed if needed), then (2) switch to the Writing tab and write 40+ words using 2+ target keywords.',
      urduBody:
        'اس مرحلے کے دو آسان حصے ہیں: پہلے گرامر میں 80% یا زیادہ اسکور کریں، پھر Writing ٹیب کھول کر کم از کم 40 الفاظ اور 2 ہدف الفاظ کے ساتھ پیراگراف لکھیں۔',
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
      title: 'Lesson Milestone Earned — Practice Live in Speaking Studio!',
      body: 'Your +50 Fluency XP lesson milestone is saved! Click Open AI Speaking Studio below to use these exact patterns in live conversation.',
      urduBody:
        'آپ کا +50 Fluency XP سنگ میل محفوظ ہو گیا ہے! اب نیچے Open AI Speaking Studio پر کلک کر کے براہِ راست گفتگو میں مشق کریں۔',
      isMastered: true,
    };
  }

  return {
    badge: 'STEP 5 OF 5 · MILESTONE PREVIEW',
    title: 'Complete Earlier Beats for Your +50 Fluency XP Milestone',
    body: `You are previewing the finish line — complete ${remainingSteps.join(', ')} to claim your +50 Fluency XP lesson milestone, or open Open AI Speaking Studio anytime to practice this topic live.`,
    urduBody:
      'اپنا +50 Fluency XP سنگ میل حاصل کرنے کے لیے پچھلے باقی مراحل مکمل کریں، یا اس موضوع پر براہِ راست گفتگو کے لیے Open AI Speaking Studio کھولیں۔',
    isMastered: false,
  };
}

export function LessonStepProgressiveGuide({
  studentId,
  hasZeroProgress,
  lessonInitiallyUntouched,
  activeStep,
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
          onClick={onOpenFullTour}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Full Tour</span>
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
