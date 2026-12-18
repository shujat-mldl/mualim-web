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

interface BasePracticeGuideProps {
  studentId: string;
  hasZeroProgress: boolean;
  labInitiallyUntouched: boolean;
  urduSupport: boolean;
  onOpenFullTour: () => void;
}

interface VocabularyPracticeGuideProps extends BasePracticeGuideProps {
  variant: 'vocabulary';
  practicedCount: number;
  totalCount: number;
  viewMode: 'deck' | 'grid' | 'workout';
}

interface SkillGymPracticeGuideProps extends BasePracticeGuideProps {
  variant: 'skill-gym';
  activeTab: 'grammar' | 'writing';
  drillChecked: boolean;
  writingEvaluated: boolean;
}

interface ListeningPracticeGuideProps extends BasePracticeGuideProps {
  variant: 'listening';
  hasListened: boolean;
  transcriptUnlocked: boolean;
  summaryMastered: boolean;
}

type PracticeLabProgressiveGuideProps =
  | VocabularyPracticeGuideProps
  | SkillGymPracticeGuideProps
  | ListeningPracticeGuideProps;

interface PracticeSubBeat {
  badge: string;
  title: string;
  body: string;
  urduBody: string;
  isMastered: boolean;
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

function buildPracticeSubBeat(
  props: PracticeLabProgressiveGuideProps
): PracticeSubBeat {
  if (props.variant === 'vocabulary') {
    if (props.viewMode === 'workout') {
      return {
        badge: 'VOCAB STUDIO · SOUND & STRESS GYM',
        title: 'Train Minimal Pairs, Syllable Beats & Instant Coaching',
        body: 'Test your ear on 12 tricky sound pairs, repeat full contrast sentences, and compare Coach right beside your voice.',
        urduBody:
          '12 اہم آوازوں کے جوڑوں کی شناخت کریں، مکمل جملہ بولیں اور کوچ سے اپنی آواز کا موازنہ کریں۔',
        isMastered: props.practicedCount > 0,
      };
    }

    if (props.practicedCount > 0) {
      return {
        badge: `VOCAB STUDIO · ${props.practicedCount} OF ${props.totalCount} ACTIVE`,
        title: `Whole-Sentence Mastery Started! ${props.practicedCount} of ${props.totalCount} active`,
        body:
          props.viewMode === 'deck'
            ? 'Warm up on Word Stress up top, then tap Repeat Whole Sentence (+5 XP) for instant word-by-word coaching.'
            : 'Hear or repeat any sentence on the grid for +5 XP, or jump into Flashcard Deck and Sound & Stress Gym above.',
        urduBody:
          'بہترین آغاز! Word Stress آزمائیں اور Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ بولیں۔',
        isMastered: true,
      };
    }

    if (props.viewMode === 'grid') {
      return {
        badge: 'VOCAB STUDIO GUIDE · ALL CARDS GRID',
        title: 'Scan Words, IPA & Urdu Side-by-Side, Then Speak (+5 XP)',
        body: 'Browse words with IPA and Urdu right here — tap Hear or Repeat Sentence (+5 XP) or switch modes above.',
        urduBody:
          'الفاظ، IPA اور اردو معنی ایک ساتھ دیکھیں — کسی بھی کارڈ پر Repeat Sentence (+5 XP) آزمائیں۔',
        isMastered: false,
      };
    }

    return {
      badge: 'VOCAB STUDIO GUIDE · STRESS FIRST -> WHOLE SENTENCE',
      title: 'Word Stress First, Then Repeat Whole Sentence (+5 XP)',
      body: 'Check Word Stress and tap Warm Up Word first, then hit Repeat Whole Sentence (+5 XP) for instant coaching.',
      urduBody:
        'پہلے Word Stress اور Warm Up Word آزمائیں، پھر Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ بولیں۔',
      isMastered: false,
    };
  }

  if (props.variant === 'listening') {
    if (props.summaryMastered) {
      return {
        badge: 'LISTENING QUEST · +20 FLUENCY XP EARNED',
        title: 'Listening Quest Mastered! Ready for Quest 2',
        body: 'You listened ear-first and nailed your spoken summary (+20 XP). Switch to Quest 2 or any unit above.',
        urduBody:
          'شاباش (+20 XP)! اب Quest 2 آزمائیں یا اوپر سے کوئی بھی نیا یونٹ منتخب کریں۔',
        isMastered: true,
      };
    }

    if (props.transcriptUnlocked) {
      return {
        badge: 'LISTENING QUEST · BEAT 3 OF 3 (+20 XP)',
        title: 'Transcript Unlocked! Shadow Turns or Record Your Summary',
        body: 'Try Repeat Turn on any dialogue line, then record a 20-second summary (2–3 sentences + 1 keyword) for +20 XP.',
        urduBody:
          'مکالمہ کھل گیا! چاہیں تو Repeat Turn آزمائیں، پھر Beat 3 میں 20 سیکنڈ کا خلاصہ بول کر +20 XP کمائیں۔',
        isMastered: false,
      };
    }

    if (props.hasListened) {
      return {
        badge: 'LISTENING QUEST · BEAT 2 OF 3',
        title: 'Answer Both Checks to Unlock the Transcript',
        body: 'Answer the 2 quick meaning checks below and tap Check & Unlock Transcript to reveal every turn and Urdu gloss.',
        urduBody:
          'دونوں آسان سوالات کے جواب چنیں اور مکمل مکالمہ کھولنے کے لیے Check & Unlock Transcript دبائیں۔',
        isMastered: false,
      };
    }

    return {
      badge: 'LISTENING QUEST · BEAT 1 OF 3 (EAR-FIRST)',
      title: 'Listen Before Reading: Press Play Scene Audio First',
      body: 'Tap Play Scene Audio at 0.85x or 1.0x while the transcript stays veiled to sharpen real-world listening first.',
      urduBody:
        'متن پڑھے بغیر پہلے Play Scene Audio سنیں تاکہ حقیقی انگریزی فہم مضبوط ہو۔',
      isMastered: false,
    };
  }

  // variant === 'skill-gym'
  if (props.activeTab === 'writing') {
    if (props.writingEvaluated) {
      return {
        badge: 'SKILL GYM · WRITING CHECKED',
        title: 'Writing Feedback Ready — Polish or Try a Fresh Prompt!',
        body: 'Review your coaching notes below, refine your draft risk-free, or tap Generate Fresh Writing Prompt.',
        urduBody:
          'کوچ کے مشورے دیکھیں، تحریر بہتر بنائیں یا نیا موضوع حاصل کرنے کے لیے Generate Fresh Writing Prompt دبائیں۔',
        isMastered: true,
      };
    }

    return {
      badge: 'SKILL GYM · GUIDED WRITING GUIDE',
      title: 'Watch Target-Keyword Chips Light Up Green Live',
      body: 'Draft your paragraph and watch target-keyword chips light up green live — your active unit lesson stays safe.',
      urduBody:
        'پیراگراف لکھیں اور ہدف الفاظ کو سبز ہوتے دیکھیں — آپ کا فعال سبق محفوظ رہتا ہے۔',
      isMastered: false,
    };
  }

  if (props.drillChecked) {
    return {
      badge: 'SKILL GYM · GRAMMAR DRILL CHECKED',
      title: 'Grammar Drill Checked — Try a Fresh 5-Question Round!',
      body: 'Review your tips below, tap Generate Fresh Drill for endless rounds, or switch to Guided Writing Studio.',
      urduBody:
        'وضاحتیں پڑھیں، نئے سوالات کے لیے Generate Fresh Drill دبائیں یا Writing ٹیب پر جائیں۔',
      isMastered: true,
    };
  }

  return {
    badge: 'SKILL GYM · GRAMMAR DRILL GUIDE',
    title: 'Snap Word Tiles into Blanks Across Card Deck or Full Sheet',
    body: 'Tap word tiles to fill each blank across Card Deck or Full Sheet, then tap Generate Fresh Drill anytime.',
    urduBody:
      'درست ٹائل چن کر جملے مکمل کریں اور نئے 5 سوالات کے لیے Generate Fresh Drill دبائیں۔',
    isMastered: false,
  };
}

export function PracticeLabProgressiveGuide(
  props: PracticeLabProgressiveGuideProps
) {
  const {
    studentId,
    hasZeroProgress,
    labInitiallyUntouched,
    urduSupport,
    onOpenFullTour,
    variant,
  } = props;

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

  const guideKey =
    variant === 'vocabulary'
      ? 'practice-vocabulary'
      : variant === 'listening'
        ? 'practice-listening'
        : 'practice-skill-gym';
  const isEligible =
    hasZeroProgress || labInitiallyUntouched || (isHydrated && forcePreview);
  const dismissedInSession =
    localDismissed ||
    (isHydrated && onboardingRevision >= 0
      ? isSubGuideDismissedInSession(studentId, guideKey)
      : false);

  if (!isEligible || dismissedInSession) {
    return null;
  }

  const beat = buildPracticeSubBeat(props);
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
    dismissSubGuideForSession(studentId, guideKey);
  };

  return (
    <section
      className={`progressive-subguide-strip ${beat.isMastered ? 'is-mastered' : ''}`}
      aria-label={
        variant === 'vocabulary'
          ? 'Vocabulary studio progressive guide'
          : variant === 'listening'
            ? 'Listening quests progressive guide'
            : 'Skill gym progressive guide'
      }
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
          aria-label="Hide practice lab guide"
          title="Hide practice tips for this session"
          onClick={handleDismiss}
        >
          <X size={15} aria-hidden="true" />
          <span className="sr-only">Hide Practice Tips</span>
        </button>
      </div>
    </section>
  );
}
