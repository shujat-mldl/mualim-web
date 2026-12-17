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
        body: 'Both Spot the Slip and your 15-second warm-up are verified. Click Continue at the bottom right to open Step 2: Key Concept & Model Examples.',
        urduBody:
          'شاباش! پہلا مرحلہ مکمل ہو گیا (+10 XP)۔ اب نیچے دائیں طرف Continue دبا کر دوسرے مرحلے کی طرف بڑھیں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 1 OF 5 · GOAL & 15-SEC VOICE WARM-UP',
      title: '15-Sec Voice Warm-Up: Rewrite Spot the Slip, Then Speak',
      body: 'Read the Mission Briefing (Setting, Role & Goal), rewrite the whole sentence naturally in Spot the Slip and click Check My Fix (unlocking inline celebration, Hear Natural Fix & Repeat Fix — or no-spoiler coaching clues if a slip remains), then click Record 15-Sec Warm-Up and say 1–2 clear sentences (≥ 5s & ≥ 8 words) for +10 Fluency XP.',
      urduBody:
        'پہلے مشن بریفنگ پڑھیں، Spot the Slip میں پورا درست جملہ لکھ کر Check My Fix دبائیں (درست جواب پر اندر ہی شاباش اور آڈیو مشق کھلے گی، ورنہ بغیر جواب بتائے اشارے ملیں گے)، پھر Record 15-Sec Warm-Up دبا کر 1 سے 2 واضح جملے (کم از کم 5 سیکنڈ) بولیں اور +10 XP کمائیں۔',
      isMastered: false,
    };
  }

  if (activeStep === 1) {
    if (conceptMastered) {
      return {
        badge: 'STEP 2 COMPLETE · PATTERNS MASTERED',
        title: 'Step 2 Concept Mastered!',
        body: 'Great sound and sentence rhythm — keep practicing across 1. Stress & Pronunciation, 2. Rule & Model Voices, 3. Common Speaking Slips, and 4. Karaoke Dialogue, or click Continue for Step 3.',
        urduBody:
          'بہترین تلفظ اور جملوں کی روانی! چاہیں تو چاروں ذیلی ٹیبز میں مزید سن کر دہرائیں، یا نیچے Continue دبا کر 30 سیکنڈ کی گائیڈڈ مشق شروع کریں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 2 OF 5 · PHONOLOGY-FIRST CONCEPT & 4 TABS',
      title: 'How to Master Step 2: Complete 100% of Tasks Across All 4 Tabs',
      body: 'Each tab turns green ✓ only when 100% of the tasks inside it are completed: finish 1. Stress & Pronunciation, 2. Rule & Model Voices, 3. Common Speaking Slips, and 4. Karaoke Dialogue (or fix all slips, open every tab to read aloud, and check the no-speakers box).',
      urduBody:
        'ہر ٹیب صرف اس وقت سبز ✓ ہوگا جب اس کے اندر 100 فیصد مشقیں مکمل ہو جائیں: 1. Stress & Pronunciation، 2. Rule & Model Voices، 3. Common Speaking Slips اور 4. Karaoke Dialogue مکمل کریں (یا اسپیکر نہ ہونے کی صورت میں تمام سلپس درست کر کے ہر ٹیب بلند آواز سے پڑھیں)۔',
      isMastered: false,
    };
  }

  if (activeStep === 2) {
    if (guidedSpeakingDone) {
      return {
        badge: 'STEP 3 COMPLETE · +20 FLUENCY XP',
        title: 'Step 3 Rehearsal Mastered (+20 XP)!',
        body: 'Great spoken fluency! Replay Play My Rehearsal or Compare (Coach → Me) anytime to notice your pacing, then click Continue below for Step 4: Grammar (Full Sheet) & Guided Writing.',
        urduBody:
          'بہترین روانی! اپنی رفتار سننے کے لیے Play My Rehearsal یا Compare (Coach → Me) چلائیں، پھر نیچے Continue دبا کر گرامر اور لکھائی کی مشق مکمل کریں۔',
        isMastered: true,
      };
    }
    return {
      badge: 'STEP 3 OF 5 · 30-SEC GUIDED REHEARSAL',
      title: 'Use Hear & Repeat Starter, 3-Step Frame & Live Target Words (+20 XP)',
      body: 'Use Hear Starter / Repeat Starter (or practice Echo & Shadow Lines with Repeat Line), follow the 3-Step Frame, pick 1–2 Target Words that light up emerald green when heard, then record 2–3 calm sentences (≥ 12s & ≥ 20 words) and replay Play My Rehearsal or Compare (Coach → Me).',
      urduBody:
        'بائیں طرف Hear Starter اور Repeat Starter آزمائیں (یا Echo & Shadow Lines دہرائیں)، 3-Step Frame اور 1 تا 2 ہدف الفاظ چنیں، دائیں طرف 2 سے 3 واضح جملے (کم از کم 12 سیکنڈ) ریکارڈ کریں (+20 XP)، اور پھر Play My Rehearsal یا Compare (Coach → Me) چلائیں۔',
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
          'گرامر اور لکھائی دونوں سبز ہو گئے ہیں — اب +50 XP سبق کا سنگ میل حاصل کرنے کے لیے Continue دبائیں!',
        isMastered: true,
      };
    }
    if (step4ActiveTab === 'writing') {
      if (writingEvaluated && !grammarChecked) {
        return {
          badge: 'STEP 4 PROGRESS · WRITING PASSED (1 OF 2)',
          title: 'Writing Passed! Now Tap the Grammar Tab (≥ 80%)',
          body: 'Your paragraph passed! Switch to the Grammar tab above — Full Sheet is open by default so you can answer all puzzles and score 80%+.',
          urduBody:
            'لکھائی کا حصہ مکمل ہو گیا! اب اوپر Grammar ٹیب کھولیں اور Full Sheet پر سوالات حل کر کے 80% یا زیادہ اسکور حاصل کریں۔',
          isMastered: false,
          isPartial: true,
        };
      }
      return {
        badge: 'STEP 4 · GUIDED WRITING STUDIO (40–120 WORDS)',
        title: 'Watch the Word Gauge & Light Up 2+ Green Target Keywords',
        body: 'Write 3–5 clear sentences (40–120 words) so the Word Gauge climbs green and at least 2 Target Keywords light up ✓ — Peek at Model Sample if needed, then click Check My Writing (≥ 70%).',
        urduBody:
          '3 سے 5 واضح جملے (40 تا 120 الفاظ) لکھیں تاکہ ورڈ گیج سبز ہو اور کم از کم 2 ہدف الفاظ ✓ روشن ہوں، پھر Check My Writing پر کلک کریں۔',
        isMastered: false,
        isPartial: grammarChecked,
      };
    }
    if (grammarChecked && !writingEvaluated) {
      return {
        badge: 'STEP 4 PROGRESS · GRAMMAR PASSED (1 OF 2)',
        title: 'Part 1 of 2 Done (Grammar Passed)! Switch to Writing',
        body: 'Click the Writing tab above (or Switch to Writing → below) and write 40–120 words using at least 2 green Target Keywords.',
        urduBody:
          'گرامر کا حصہ کامیابی سے مکمل ہو گیا! اب Writing ٹیب کھولیں اور کم از کم 2 ہدف الفاظ کے ساتھ 40 سے 120 الفاظ کا پیراگراف لکھیں۔',
        isMastered: false,
        isPartial: true,
      };
    }
    return {
      badge: 'STEP 4 OF 5 · FULL SHEET GRAMMAR & GUIDED WRITING',
      title: 'Step 4 Guide: Full Sheet Grammar (80%+) & Guided Writing (40–120w)',
      body: 'Step 4 has two quick parts: (1) Full Sheet is open by default — tap option tiles across all puzzles, click Check My Answers (use Retry Missed if needed), then (2) switch to Writing for a 40–120 word paragraph.',
      urduBody:
        'اس مرحلے کے دو آسان حصے ہیں: Full Sheet پہلے سے کھلا ہے — تمام گرامر سوالات حل کر کے Check My Answers دبائیں (80%+ اسکور)، پھر Writing ٹیب میں 40 تا 120 الفاظ لکھیں۔',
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
      body: 'Your +50 Fluency XP lesson milestone is saved! Click Open AI Speaking Studio below for a live conversation on this lesson, or jump to Next Lesson, Vocab Deck, or Skill Gym.',
      urduBody:
        'آپ کا +50 Fluency XP سنگ میل محفوظ ہو گیا ہے! اب نیچے Open AI Speaking Studio کھول کر لائیو گفتگو کریں یا اگلے سبق اور وکیبلری ڈیک پر جائیں۔',
      isMastered: true,
    };
  }

  return {
    badge: 'STEP 5 OF 5 · MILESTONE PREVIEW & LAUNCHPAD',
    title: 'Use 1-Click Jump-Backs for +50 XP or Launch Speaking Studio',
    body: `You are previewing Step 5 — use the Go to Step X buttons below to finish ${remainingSteps.join(', ')} for +50 Fluency XP, or click Open AI Speaking Studio anytime to practice live.`,
    urduBody:
      'اپنا +50 Fluency XP سنگ میل حاصل کرنے کے لیے نیچے دیے گئے بٹنوں سے باقی مراحل مکمل کریں، یا براہِ راست گفتگو کے لیے Open AI Speaking Studio کھولیں۔',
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
