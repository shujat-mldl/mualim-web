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
        title:
          'Train Minimal-Pair Sentences, Syllable Beats & Instant Pronunciation Coaching',
        body: 'Test your ear on 12 tricky sound pairs (/v/ vs. /w/, /p/ vs. /f/, Past -ed, and /θ/ vs. /t/), repeat full contrast sentences with instant word-by-word popup feedback when a sound slips, tap stressed syllables, and compare Coach right beside your own voice.',
        urduBody:
          '12 اہم آوازوں کے جوڑوں کی شناخت کریں، مکمل کنٹراسٹ جملہ بولیں (غلطی کی صورت میں فوری فیڈبیک پاپ اپ کھلتا ہے)، یونٹ الفاظ کے زور والے حصے پر ٹیپ کریں، اور کوچ سے اپنی آواز کا موازنہ کریں۔',
        isMastered: props.practicedCount > 0,
      };
    }

    if (props.practicedCount > 0) {
      return {
        badge: `VOCAB STUDIO · ${props.practicedCount} OF ${props.totalCount} ACTIVE`,
        title: `Whole-Sentence Mastery Started! ${props.practicedCount} of ${props.totalCount} words active`,
        body:
          props.viewMode === 'deck'
            ? 'Great momentum! Keep warming up on Word Stress at the top of each card, then click Repeat Whole Sentence (+5 XP) — any incomplete sentence opens instant word-by-word coaching so you can polish and earn +5 XP right away.'
            : 'Great momentum! Hear any word or sentence on the grid, click Repeat Sentence for instant diagnostic coaching, or jump into Flashcard Deck and Sound & Stress Gym without affecting your active lesson.',
        urduBody:
          'بہترین آغاز! ہر کارڈ پر پہلے Word Stress اور لفظ کا وارم اپ کریں، پھر Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ بولیں — ادھورے جملے پر فوری رہنمائی کا پاپ اپ کھل جاتا ہے۔',
        isMastered: true,
      };
    }

    if (props.viewMode === 'grid') {
      return {
        badge: 'VOCAB STUDIO GUIDE · ALL CARDS GRID',
        title: 'Scan Words, IPA & Urdu Side-by-Side, Then Speak (+5 XP)',
        body: 'Browse every target word with its IPA pronunciation and Nastaliq Urdu gloss right on the grid — tap Hear Sentence or Repeat Sentence on any card for instant feedback (+5 XP), or switch to Flashcard Deck and Sound & Stress Gym above.',
        urduBody:
          'گرڈ پر تمام الفاظ، تلفظ (IPA) اور اردو معنی ایک ساتھ دیکھیں — کسی بھی کارڈ پر Hear Sentence یا Repeat Sentence دبا کر فوری فیڈبیک اور +5 XP حاصل کریں، یا اوپر سے Flashcard Deck اور Sound & Stress Gym کھولیں۔',
        isMastered: false,
      };
    }

    return {
      badge: 'VOCAB STUDIO GUIDE · STRESS FIRST -> WHOLE SENTENCE',
      title: 'Word Stress First, Then Repeat Whole Sentence (+5 XP)',
      body: '1. Check the Word Stress (CAPS beat) and tap Warm Up Word at the top of the card. 2. Read the Urdu meaning and full context sentence. 3. Click Repeat Whole Sentence (+5 XP) — partial or slipped sentences open instant word-by-word popup coaching with live retry.',
      urduBody:
        '1۔ کارڈ کے اوپر Word Stress (CAPS) دیکھیں اور Warm Up Word سے لفظ بولیں۔ 2۔ اردو معنی اور مکمل جملہ پڑھیں۔ 3۔ Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ دہرائیں — جملہ ادھورا ہونے پر فوری لفظ بہ لفظ فیڈبیک پاپ اپ کھل جاتا ہے۔',
      isMastered: false,
    };
  }

  if (props.variant === 'listening') {
    if (props.summaryMastered) {
      return {
        badge: 'LISTENING QUEST · +20 FLUENCY XP EARNED',
        title: 'Listening Quest Mastered! Ready for Quest 2 or Another Unit',
        body: 'Well done! You listened ear-first, unlocked the synced transcript, and delivered a clear spoken summary (+20 Fluency XP). Switch to Quest 2 or explore any unit across all 4 stages above.',
        urduBody:
          'شاباش! آپ نے پہلے سن کر گفتگو سمجھی اور 20 سیکنڈ کا واضح خلاصہ بول کر +20 Fluency XP کمایا۔ اب Quest 2 آزمائیں یا اوپر سے کوئی بھی یونٹ چنیں۔',
        isMastered: true,
      };
    }

    if (props.transcriptUnlocked) {
      return {
        badge: 'LISTENING QUEST · BEAT 3 OF 3 (+20 XP)',
        title: 'Transcript Unlocked! Shadow Turns or Record Your 20-Sec Summary',
        body: 'Review the unlocked transcript and Nastaliq Urdu glosses, tap Repeat Turn on any dialogue line for whole-sentence shadowing feedback, and record your 20-second spoken summary in Beat 3 (2–3 sentences + 1+ green keyword) for +20 Fluency XP.',
        urduBody:
          'مکمل مکالمہ اور اردو وضاحت کھل گئی ہے! چاہیں تو کسی بھی سطر پر Repeat Turn دبا کر مکمل جملے کی مشق کریں، اور Beat 3 میں 2 سے 3 واضح جملوں کا خلاصہ بول کر +20 Fluency XP حاصل کریں۔',
        isMastered: false,
      };
    }

    if (props.hasListened) {
      return {
        badge: 'LISTENING QUEST · BEAT 2 OF 3',
        title: 'Answer Both Comprehension Checks to Unlock the Transcript',
        body: 'Great listening! Now answer the 2 quick meaning checks in Beat 2 and tap Check & Unlock Transcript to reveal every turn with Nastaliq Urdu support.',
        urduBody:
          'بہت خوب! اب Beat 2 میں دونوں آسان سوالات کے جواب منتخب کریں اور مکمل مکالمہ و اردو ترجمہ کھولنے کے لیے Check & Unlock Transcript دبائیں۔',
        isMastered: false,
      };
    }

    return {
      badge: 'LISTENING QUEST · BEAT 1 OF 3 (EAR-FIRST)',
      title: 'Listen Before Reading: Press Play Scene Audio First',
      body: 'Start by pressing Play Scene Audio at 0.85x Calm or 1.0x Natural pace while the transcript stays hidden. Listening ear-first builds real-world English comprehension before you speak your summary.',
      urduBody:
        'پہلے متن پڑھے بغیر 0.85x سست یا 1.0x قدرتی رفتار پر Play Scene Audio سنیں؛ پہلے کان سے سمجھنے کی مشق حقیقی انگریزی فہم کو مضبوط بناتی ہے۔',
      isMastered: false,
    };
  }

  // variant === 'skill-gym'
  if (props.activeTab === 'writing') {
    if (props.writingEvaluated) {
      return {
        badge: 'SKILL GYM · WRITING CHECKED',
        title: 'Writing Feedback Ready — Polish or Try a Fresh Prompt!',
        body: 'Review your coaching notes below, polish your paragraph safely without disturbing your active unit lesson, or tap Generate Fresh Writing Prompt for a new challenge.',
        urduBody:
          'شاباش! نیچے کوچ کے مشورے دیکھیں، اپنا پیراگراف مزید بہتر بنائیں یا نیا موضوع حاصل کرنے کے لیے Generate Fresh Writing Prompt دبائیں۔',
        isMastered: true,
      };
    }

    return {
      badge: 'SKILL GYM · GUIDED WRITING GUIDE',
      title: 'Watch Target-Keyword Chips Light Up Green Live',
      body: 'Type your paragraph and watch the target-keyword chips light up green live as you weave them in — check your writing safely here without disturbing your active unit lesson.',
      urduBody:
        'اپنا پیراگراف لکھیں اور ہدف الفاظ کے چپس کو براہِ راست سبز ہوتے دیکھیں — یہاں کی مشق سے آپ کا فعال سبق محفوظ رہتا ہے۔',
      isMastered: false,
    };
  }

  if (props.drillChecked) {
    return {
      badge: 'SKILL GYM · GRAMMAR DRILL CHECKED',
      title: 'Grammar Drill Checked — Ready for a Fresh 5-Question Round!',
      body: 'Review any highlighted tips below, tap Generate Fresh Drill for endless 5-question rounds, or switch to the Guided Writing Studio tab.',
      urduBody:
        'نیچے وضاحتیں پڑھیں، نئے 5 سوالات کے لیے Generate Fresh Drill دبائیں یا Guided Writing Studio ٹیب پر جائیں۔',
      isMastered: true,
    };
  }

  return {
    badge: 'SKILL GYM · GRAMMAR DRILL GUIDE',
    title: 'Snap Word Tiles into Blanks Across Card Deck or Full Sheet',
    body: 'Tap word tiles to fill each sentence blank across Card Deck or Full Sheet, check your score, and tap Generate Fresh Drill anytime for endless 5-question rounds.',
    urduBody:
      'Card Deck یا Full Sheet میں درست الفاظ کے ٹائل چن کر جملے مکمل کریں، اپنا اسکور چیک کریں، اور نئے 5 سوالات کے لیے Generate Fresh Drill دبائیں۔',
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
