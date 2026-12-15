export type OnboardingRouteKey =
  | 'today'
  | 'learning-path'
  | 'unit-overview'
  | 'lesson'
  | 'speaking-studio'
  | 'vocabulary'
  | 'skill-gym'
  | 'feedback'
  | 'progress'
  | 'placement';

export const ONBOARDING_ROUTE_KEYS: readonly OnboardingRouteKey[] = [
  'today',
  'learning-path',
  'unit-overview',
  'lesson',
  'speaking-studio',
  'vocabulary',
  'skill-gym',
  'feedback',
  'progress',
  'placement',
];

export interface OnboardingTourStep {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  urduBody: string;
  tryItHint: string;
  targetSelector: string;
  fallbackSelector?: string;
}

export interface OnboardingRouteTour {
  routeKey: OnboardingRouteKey;
  tourTitle: string;
  tourBadge: string;
  steps: readonly OnboardingTourStep[];
}

/**
 * Maps any student workspace pathname to its contextual interactive tour key.
 * Teacher analytics and auth routes intentionally return null.
 */
export function resolveOnboardingRouteKey(
  pathname: string
): OnboardingRouteKey | null {
  const cleanPath = (pathname.split('?')[0] ?? '').split('#')[0] ?? '';

  if (!cleanPath || cleanPath.startsWith('/teacher')) {
    return null;
  }
  if (cleanPath === '/dashboard' || cleanPath === '/dashboard/') {
    return 'today';
  }
  if (
    cleanPath === '/learning-path' ||
    cleanPath.startsWith('/learning-path/')
  ) {
    return 'learning-path';
  }
  if (cleanPath.startsWith('/units/')) {
    return 'unit-overview';
  }
  if (cleanPath.startsWith('/lessons/')) {
    return 'lesson';
  }
  if (
    cleanPath === '/speaking-studio' ||
    cleanPath.startsWith('/speaking-studio/')
  ) {
    return 'speaking-studio';
  }
  if (
    cleanPath === '/practice/vocabulary' ||
    cleanPath.startsWith('/practice/vocabulary/')
  ) {
    return 'vocabulary';
  }
  if (
    cleanPath === '/practice/writing-grammar' ||
    cleanPath.startsWith('/practice/writing-grammar/')
  ) {
    return 'skill-gym';
  }
  if (cleanPath === '/feedback' || cleanPath.startsWith('/feedback/')) {
    return 'feedback';
  }
  if (cleanPath === '/progress' || cleanPath.startsWith('/progress/')) {
    return 'progress';
  }
  if (cleanPath === '/placement' || cleanPath.startsWith('/placement/')) {
    return 'placement';
  }
  return null;
}

export const ONBOARDING_TOUR_REGISTRY: Readonly<
  Record<OnboardingRouteKey, OnboardingRouteTour>
> = {
  today: {
    routeKey: 'today',
    tourTitle: "Today's Studio Starter Tour",
    tourBadge: "Today's Studio",
    steps: [
      {
        id: 'today-mission',
        eyebrow: 'Guided Daily Launchpad',
        title: 'Your Next Guided Lesson Quest',
        body: 'Every lesson flows through 5 short beats — Warm-Up, Concept, Rehearsal, Practice, and Summary — so you build speaking fluency without feeling overwhelmed. Tap Hear Coach Briefing to listen first, then start speaking in 15 seconds.',
        urduBody:
          'ہر سبق پانچ مختصر مراحل پر مشتمل ہے تاکہ آپ بغیر گھبراہٹ کے فوراً انگریزی بولنا شروع کر سکیں۔ پہلے کوچ کی رہنمائی سنیں اور پھر 15 سیکنڈ کے وارم اپ سے آغاز کریں۔',
        tryItHint:
          'Try clicking Hear Coach Briefing or Start Lesson right inside this highlighted card.',
        targetSelector: '[data-tour="today-mission-hero"]',
        fallbackSelector: '.today-mission-hero',
      },
      {
        id: 'today-units',
        eyebrow: 'Open-Access Curriculum',
        title: 'All 20 Units Are Unlocked',
        body: 'Every unit from Foundation through Advanced is open from Day 1. Switch topics anytime with this unit picker to match your class topic or challenge yourself ahead of schedule.',
        urduBody:
          'فاؤنڈیشن سے ایڈوانسڈ تک تمام 20 یونٹس پہلے ہی دن سے کھلے ہیں۔ آپ کسی بھی وقت اس فہرست سے اپنی پسند کا موضوع منتخب کر سکتے ہیں۔',
        tryItHint:
          'Open the Unit menu to preview lessons and words from any of the 20 units.',
        targetSelector: '[data-tour="today-unit-selector"]',
        fallbackSelector: '.today-unit-selector-wrap',
      },
      {
        id: 'today-partner',
        eyebrow: 'Solo or Co-Op Speaking',
        title: 'Speak 1-on-1 or Side-by-Side with a Classmate',
        body: 'Practice solo with your AI Coach or launch 2-Up Classmate Partner mode when two students share one school computer — taking turns across 4 structured speaking rounds builds real classroom confidence faster.',
        urduBody:
          'اکیلے اے آئی کوچ کے ساتھ مشق کریں یا کمپیوٹر لیب میں اپنے ہم جماعت کے ساتھ مل کر 2-Up پارٹنر موڈ میں باری باری بولیں۔',
        tryItHint:
          'Click Next Topic to shuffle a school scenario, or jump straight into Partner or 1-on-1 mode.',
        targetSelector: '[data-tour="today-partner-arena"]',
        fallbackSelector: '.today-partner-arena-card',
      },
      {
        id: 'today-urdu-guide',
        eyebrow: 'Bilingual Support & Replay',
        title: 'Live Urdu Glosses & Guide Replay',
        body: 'Toggle Urdu: ON/OFF whenever you want Nastaliq Urdu explanations alongside English prompts. Watch your Fluency XP climb live as you speak, and tap Guide next to it anytime to replay any page walkthrough.',
        urduBody:
          'جب چاہیں اردو مدد آن یا آف کریں تاکہ مشکل انگریزی جملوں کی وضاحت ساتھ نظر آئے، اور کسی بھی صفحے کی رہنمائی دوبارہ دیکھنے کے لیے Guide بٹن دبائیں۔',
        tryItHint:
          'Try toggling Urdu: ON/OFF now to see Nastaliq support update live across the screen.',
        targetSelector: '[data-tour="topbar-urdu-xp"]',
        fallbackSelector: '.urdu-hud-pill',
      },
    ],
  },

  'learning-path': {
    routeKey: 'learning-path',
    tourTitle: '20-Unit Quest World Map Guide',
    tourBadge: 'World Map',
    steps: [
      {
        id: 'world-stages',
        eyebrow: '4 Proficiency Stages',
        title: 'Filter Across 4 Jewel-Toned Stages',
        body: 'Your 20 speaking units progress cleanly through Foundation, Developing, Intermediate, and Advanced. Filter by stage to spot your current band or jump straight to a presentation or debate unit.',
        urduBody:
          'آپ کے 20 یونٹس چار واضح مراحل میں تقسیم ہیں۔ کسی بھی مرحلے پر کلک کر کے اپنے لیول کے اسباق فوراً دیکھیں۔',
        tryItHint:
          'Tap any stage pill above to focus on just those 5 units without losing your place.',
        targetSelector: '[data-tour="world-stage-filters"]',
        fallbackSelector: '.world-map-stage-filters',
      },
      {
        id: 'world-quest',
        eyebrow: 'Direct Lesson Access',
        title: 'Track L1–L5 Orbs & Jump Right In',
        body: 'Each unit card displays its 5 lesson orbs (L1 to L5) and a live color-graded mastery ring. Choose Play Unit Quest to enter the unit classroom, or Focus Today to pin that unit onto Today’s Studio.',
        urduBody:
          'ہر یونٹ کارڈ پر پانچ اسباق کے نشانات اور مہارت کا دائرہ دکھائی دیتا ہے۔ فوراً سبق کھولیں یا Focus Today سے اسے آج کے اسٹوڈیو میں منتخب کریں۔',
        tryItHint:
          'Click Continue Unit or Focus Today on any unit card to set your study target.',
        targetSelector: '[data-tour="world-active-quest"]',
        fallbackSelector: '.roadmap-node.quest-unit-node',
      },
      {
        id: 'world-view',
        eyebrow: 'Visual or Syllabus Layout',
        title: 'Switch Between World Map & Structured Index',
        body: 'Prefer a compact lesson-by-lesson syllabus list? Switch to Structured Index here to scan every lesson title across all 20 units and jump straight to a specific lesson in one click.',
        urduBody:
          'اگر آپ تمام اسباق کی مختصر فہرست دیکھنا چاہتے ہیں تو یہاں سے Structured Index پر سوئچ کریں۔',
        tryItHint:
          'Try toggling between Quest World Map and Structured Index right now.',
        targetSelector: '[data-tour="world-view-toggle"]',
        fallbackSelector: '.world-map-hero-top',
      },
    ],
  },

  'unit-overview': {
    routeKey: 'unit-overview',
    tourTitle: 'Unit Classroom Guide',
    tourBadge: 'Unit Classroom',
    steps: [
      {
        id: 'unit-hero',
        eyebrow: 'Unit Mission & Speaking Target',
        title: 'See Your Unit Goal & Launch Speaking Fast',
        body: 'This header shows why the unit matters in real school conversations, your live mastery ring, and one-click buttons to resume your next lesson or open the Unit Speaking Studio.',
        urduBody:
          'یہاں آپ کو یونٹ کا مقصد، آپ کی موجودہ مہارت، اور اگلے سبق یا اسپیکنگ اسٹوڈیو میں جانے کے فوری بٹن ملتے ہیں۔',
        tryItHint:
          'Click Resume Next Lesson to jump directly into your next uncompleted step.',
        targetSelector: '[data-tour="unit-hero"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'unit-lessons',
        eyebrow: '5-Lesson Arc',
        title: 'Follow the 5-Node Lesson Sequence',
        body: 'Each unit builds from core phrases to roleplay and a final Speaking Checkpoint. Every lesson orb fills from red to dark green as you master its 5 interactive steps.',
        urduBody:
          'ہر یونٹ میں پانچ اسباق ترتیب سے آپ کو بنیادی جملوں سے رول پلے اور اسپیکنگ چیک پوائنٹ تک لے جاتے ہیں۔',
        tryItHint:
          'Click Step Inside or Continue on Lesson 1 to begin earning Fluency XP.',
        targetSelector: '[data-tour="unit-lessons-list"]',
        fallbackSelector: 'a[href^="/lessons/"]',
      },
      {
        id: 'unit-practice',
        eyebrow: 'Unit-Scoped Drills',
        title: 'Preview Words & Launch Unit Practice',
        body: 'Listen to model pronunciation for every unit word right here, then open the Full Vocab Studio or Unit Skill Gym pre-filtered to this exact unit so your practice reinforces what you are learning.',
        urduBody:
          'یہاں یونٹ کے اہم الفاظ کا درست تلفظ سنیں اور ایک کلک میں اسی یونٹ کی وکیبلری یا گرامر مشق کھولیں۔',
        tryItHint:
          'Tap a speaker icon on any word card or launch Full Vocab Studio below.',
        targetSelector: '[data-tour="unit-practice-shortcuts"]',
        fallbackSelector: 'a[href^="/practice/"]',
      },
    ],
  },

  lesson: {
    routeKey: 'lesson',
    tourTitle: '5-Step Lesson Stage Guide',
    tourBadge: '5-Step Lesson',
    steps: [
      {
        id: 'lesson-stepper',
        eyebrow: 'Bite-Sized Learning Arc',
        title: 'Move Through 5 Guided Lesson Beats',
        body: 'Every lesson keeps cognitive load low with 5 clear beats: 15-sec Warm-Up, Concept & Models, 30-sec Rehearsal, Grammar & Writing Practice, and your +50 XP Summary Milestone.',
        urduBody:
          'ہر سبق پانچ آسان حصوں میں بٹا ہوا ہے تاکہ آپ سن کر، بول کر، اور مشق کر کے مکمل اعتماد حاصل کریں۔',
        tryItHint:
          'You can click any step tab in this stepper to preview upcoming activities anytime.',
        targetSelector: '[data-tour="lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 'lesson-criteria',
        eyebrow: 'Clear Mastery Feedback',
        title: 'Watch Step Goals Turn Emerald Green',
        body: 'No guessing what is needed to pass! This live checklist shows the exact goals for the current step and shifts from red to orange to dark emerald green as you complete each requirement.',
        urduBody:
          'یہ بار آپ کو بتاتی ہے کہ موجودہ مرحلہ مکمل کرنے کے لیے کیا ضروری ہے؛ جیسے جیسے آپ ہدف پورے کریں گے یہ سبز ہوتی جائے گی۔',
        tryItHint:
          'Check the goal chips here before tapping Record or Check My Answers.',
        targetSelector: '[role="region"][aria-label="Step mastery criteria"]',
        fallbackSelector: '[data-tour="lesson-stage-shell"]',
      },
      {
        id: 'lesson-coach',
        eyebrow: 'Calm Pace & Urdu Hints',
        title: 'Adjust Coach Speed & Hear Model Lines',
        body: 'Need English spoken a little slower while you learn a new pattern? Switch the Coach Dock to 0.85x Calm speed or open the coach hint anytime to listen as many times as you like.',
        urduBody:
          'اگر انگریزی آواز تیز لگے تو یہاں سے 0.85x سست رفتار منتخب کریں اور ماڈل جملے جتنی بار چاہیں سنیں۔',
        tryItHint:
          'Try tapping 0.85x Calm on the Coach Dock if you prefer slower, crystal-clear English.',
        targetSelector: '.coach-dock, .lesson-coach-dock',
        fallbackSelector: '[data-tour="lesson-transport"]',
      },
      {
        id: 'lesson-transport',
        eyebrow: 'Preview vs. Mastery',
        title: 'Advance Only When Ready — Or Preview Freely',
        body: 'When you pass a step’s goals, Continue lights up and saves your progress automatically. You can always step back to rehearse again without losing your earned mastery.',
        urduBody:
          'مرحلہ مکمل ہوتے ہی آپ کی پیشرفت محفوظ ہو جاتی ہے اور Continue بٹن فعال ہو جاتا ہے۔ آپ کسی بھی وقت پچھلے مرحلے پر جا کر دہرائی کر سکتے ہیں۔',
        tryItHint:
          'Complete the current step activity, then click Continue here to move forward.',
        targetSelector: '[data-tour="lesson-transport"]',
        fallbackSelector: '.lesson-stage-transport',
      },
    ],
  },

  'speaking-studio': {
    routeKey: 'speaking-studio',
    tourTitle: 'Speaking Studio & Partner Lab Guide',
    tourBadge: 'Speaking Studio',
    steps: [
      {
        id: 'studio-mode',
        eyebrow: 'Solo or Co-Op Lab Mode',
        title: 'Switch Between 1-on-1 AI Coach & 2-Up Partner Lab',
        body: 'Use 1-on-1 AI Coach for natural back-and-forth conversation practice, or switch to 2-Up Partner Lab when two classmates share one school computer and pass the speaking baton across 4 rounds.',
        urduBody:
          'اکیلے گفتگو کے لیے 1-on-1 اے آئی کوچ چنیں، یا ایک کمپیوٹر پر ساتھی کے ساتھ باری باری بولنے کے لیے 2-Up پارٹنر لیب منتخب کریں۔',
        tryItHint:
          'Switch modes here anytime — your topic stays loaded and ready.',
        targetSelector: '[data-tour="studio-mode-switch"]',
        fallbackSelector: '[aria-label="Speaking Studio Mode"]',
      },
      {
        id: 'studio-audio',
        eyebrow: 'Headset & Pacing Controls',
        title: 'Test Mic & Speakers + Set 0.85x Calm Coach',
        body: 'In a busy school computer lab, run Mic & Speakers Check first to verify your headset works cleanly. Set the coach voice to 0.85x if you want extra time to catch every word.',
        urduBody:
          'اسکول لیب میں بولنے سے پہلے Mic & Speakers چیک کریں اور اگر آواز آہستہ سننی ہو تو 0.85x رفتار منتخب کریں۔',
        tryItHint:
          'Click Mic & Speakers Check right here if this is your first turn at this workstation.',
        targetSelector: '[data-tour="studio-audio-controls"]',
        fallbackSelector: '.studio-top-hud-right',
      },
      {
        id: 'studio-mic',
        eyebrow: 'Natural Voice Turns',
        title: 'Click or Hold to Speak Naturally',
        body: 'Tap the microphone button (or switch to Hold to Speak), answer in 2–4 natural sentences, and stop when done. SpeakUp verifies your real voice, adds your transcript, and replies like a supportive coach.',
        urduBody:
          'مائیکروفون بٹن دبا کر قدرتی انداز میں دو سے چار جملے بولیں۔ SpeakUp آپ کی آواز سن کر حوصلہ افزا جواب دے گا۔',
        tryItHint:
          'Click the microphone button when ready — you can replay your own voice after every turn.',
        targetSelector: '.studio-mic-btn',
        fallbackSelector: '.partner-arena-banner',
      },
      {
        id: 'studio-feedback',
        eyebrow: '6-Skill Fluency Radar',
        title: 'Unlock Your 6-Skill Feedback After 1+ Turns',
        body: 'Even a single spoken turn unlocks your personalized 6-Skill Fluency Feedback report with clear sentence upgrades and bonus retry XP. Aim for 2–4 turns for the richest coaching.',
        urduBody:
          'صرف ایک باری بولنے کے بعد ہی آپ View Feedback دبا کر اپنی چھ مہارتوں کی تفصیلی رپورٹ اور بہتری کے مشورے دیکھ سکتے ہیں۔',
        tryItHint:
          'After finishing at least one spoken turn, tap View Feedback in the top bar.',
        targetSelector: '[data-tour="studio-stage"]',
        fallbackSelector: '.studio-shell-stack',
      },
    ],
  },

  vocabulary: {
    routeKey: 'vocabulary',
    tourTitle: 'Vocabulary Flashcard Studio Guide',
    tourBadge: 'Vocab Studio',
    steps: [
      {
        id: 'vocab-unit',
        eyebrow: '221 Spoken Curriculum Words',
        title: 'Filter Across All 20 Units Without Losing Your Lesson',
        body: 'Explore all 221 high-impact words across every stage! Filtering by unit here lets you drill vocabulary for any topic without changing your active unit on Today’s Studio.',
        urduBody:
          'یہاں آپ تمام 20 یونٹس کے 221 اہم الفاظ کی مشق کر سکتے ہیں، اور اس سے آپ کا فعال سبق تبدیل نہیں ہوتا۔',
        tryItHint:
          'Choose any unit from the dropdown to focus on its exact target vocabulary.',
        targetSelector: '[data-tour="vocab-unit-filter"]',
        fallbackSelector: '.game-unit-select-wrap',
      },
      {
        id: 'vocab-view',
        eyebrow: 'Card Deck or Full Grid',
        title: 'Study One Card at a Time or Scan the Grid',
        body: 'Use Card Deck for focused 3D flashcard flipping and pronunciation checks, or switch to Grid View when you want to skim meanings, IPA guides, and Nastaliq Urdu translations quickly.',
        urduBody:
          'ایک ایک لفظ پر توجہ دینے کے لیے Card Deck استعمال کریں، یا تمام الفاظ ایک ساتھ دیکھنے کے لیے Grid View کھولیں۔',
        tryItHint:
          'Switch between Card Deck and Grid View here to pick your favorite study style.',
        targetSelector: '[data-tour="vocab-view-switcher"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'vocab-deck',
        eyebrow: 'Hear, Flip & Say It Aloud',
        title: 'Flip for Urdu & IPA, Then Verify Your Pronunciation',
        body: 'Listen to the model pronunciation, flip the card to check the IPA sound guide, Nastaliq Urdu meaning, and example sentence, then tap the microphone to say the word aloud for verified mastery.',
        urduBody:
          'پہلے لفظ کا تلفظ سنیں، کارڈ پلٹ کر اردو معنی اور مثال دیکھیں، اور پھر مائیک دبا کر خود بول کر تصدیق کریں۔',
        tryItHint:
          'Tap Listen to hear the word, click the card to flip it, then try Say It Aloud.',
        targetSelector: '[data-tour="vocab-stage"]',
        fallbackSelector: '.vocab-deck-stage',
      },
    ],
  },

  'skill-gym': {
    routeKey: 'skill-gym',
    tourTitle: 'Skill Gym Practice Guide',
    tourBadge: 'Skill Gym',
    steps: [
      {
        id: 'gym-unit',
        eyebrow: 'Independent Practice Lab',
        title: 'Train Any Unit Without Disturbing Your Active Lesson',
        body: 'Skill Gym is your safe workout room: pick any of the 20 units here to sharpen grammar patterns or paragraph writing while your Today’s Studio lesson stays untouched.',
        urduBody:
          'اسکل جم آپ کی آزاد مشق کی جگہ ہے؛ یہاں کسی بھی یونٹ کی گرامر یا لکھائی کی مشق کریں، آپ کا مرکزی سبق محفوظ رہے گا۔',
        tryItHint:
          'Pick the unit you want to drill from the Unit selector above.',
        targetSelector: '[data-tour="gym-unit-filter"]',
        fallbackSelector: '#skillGymUnitSelect',
      },
      {
        id: 'gym-mode',
        eyebrow: 'Grammar & Guided Writing',
        title: 'Switch Between Word-Tile Grammar & Guided Writing',
        body: 'In Grammar mode, tap crisp word tiles to fill sentence slots and spot real-world slips. In Guided Writing mode, live keyword lights turn green as you weave target unit vocabulary into your paragraph.',
        urduBody:
          'گرامر موڈ میں درست الفاظ کے ٹائل چن کر جملے مکمل کریں، اور رائٹنگ موڈ میں اہم الفاظ استعمال کر کے پیراگراف کی لائٹس سبز کریں۔',
        tryItHint:
          'Use these mode tabs to switch between Grammar Drills and Guided Writing.',
        targetSelector: '[data-tour="gym-mode-tabs"]',
        fallbackSelector: '[aria-label="Skill Gym practice mode"]',
      },
      {
        id: 'gym-layout',
        eyebrow: 'Focused Deck or Full Sheet',
        title: 'Practice Card-by-Card or on One Full Sheet',
        body: 'Use Card Deck to tackle one grammar puzzle at a time with keyboard-friendly focus, or choose Full Sheet when you prefer seeing all 5 questions together before checking.',
        urduBody:
          'ایک وقت میں ایک سوال حل کرنے کے لیے Card Deck یا پانچوں سوالات ایک ساتھ دیکھنے کے لیے Full Sheet منتخب کریں۔',
        tryItHint:
          'Try switching between Card Deck and Full Sheet to find what feels clearest.',
        targetSelector: '[data-tour="gym-view-switcher"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'gym-drill',
        eyebrow: 'Endless Fresh Practice',
        title: 'Generate Fresh 5-Question Drills Anytime',
        body: 'Finished a drill and want another round? Tap Generate Fresh Drill to get a brand-new set of 5 contextual questions (or a fresh writing prompt) tailored to the selected unit.',
        urduBody:
          'مشق مکمل ہونے کے بعد Generate Fresh Drill دبا کر اسی یونٹ کے پانچ نئے سوالات فوراً حاصل کریں۔',
        tryItHint:
          'Click Generate Fresh Drill whenever you want a new set of practice items.',
        targetSelector: '[data-tour="gym-fresh-drill"]',
        fallbackSelector: '.btn-feature-gold',
      },
    ],
  },

  feedback: {
    routeKey: 'feedback',
    tourTitle: '6-Skill Speaking Feedback Guide',
    tourBadge: 'Speaking Feedback',
    steps: [
      {
        id: 'feedback-rubric',
        eyebrow: 'Clarity Over Accent',
        title: 'Understand Your 6-Skill Spoken Rubric',
        body: 'SpeakUp scores clarity, grammar, vocabulary, sentence structure, pacing, and staying on topic — never punishing your natural Pakistani English accent. Focus on the lowest bar first for the fastest gain.',
        urduBody:
          'SpeakUp آپ کے لہجے کے بجائے واضح تلفظ، گرامر، اور روانی کو پرکھتا ہے۔ سب سے کم اسکور والی مہارت پر پہلے توجہ دیں۔',
        tryItHint:
          'Review each of the 6 skill rows here to spot your strongest skill and next focus.',
        targetSelector: '[data-tour="feedback-rubric"]',
        fallbackSelector: '.skill-row',
      },
      {
        id: 'feedback-filter',
        eyebrow: 'Focused Retry Queue',
        title: 'Filter Down to Sentences That Still Need a Retry',
        body: 'Switch between All Cards and Needs Retry so you can concentrate only on sentences you have not yet practiced aloud, turning every coaching card into mastered fluency.',
        urduBody:
          'Needs Retry فلٹر کی مدد سے صرف ان جملوں پر توجہ دیں جن کی آواز میں دہرائی ابھی باقی ہے۔',
        tryItHint:
          'Tap Needs Retry to isolate the quickest bonus-XP speaking upgrades.',
        targetSelector: '[data-tour="feedback-filter"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'feedback-retry',
        eyebrow: 'Learn by Saying It Better',
        title: 'Compare, Listen & Record a Quick Voice Retry',
        body: 'Compare “1. What You Said” with “2. Try Saying It Like This”, listen to the natural model, and record a short voice retry right inside the card to earn bonus Fluency XP immediately.',
        urduBody:
          'اپنے کہے ہوئے جملے کا بہتر جملے سے موازنہ کریں، ماڈل آواز سنیں، اور کارڈ کے اندر دوبارہ بول کر اضافی Fluency XP حاصل کریں۔',
        tryItHint:
          'Tap Listen to Better Version, then click Record Retry to lock in the upgrade.',
        targetSelector: '[data-tour="feedback-coaching-card"]',
        fallbackSelector: '.coaching-card',
      },
    ],
  },

  progress: {
    routeKey: 'progress',
    tourTitle: 'Mastery Passport Guide',
    tourBadge: 'Mastery Passport',
    steps: [
      {
        id: 'progress-summary',
        eyebrow: 'Your Speaking Passport',
        title: 'Track Overall Mastery & Printable Reports',
        body: 'Your Mastery Passport brings together overall path progress, Fluency XP, and milestone stamps across all 20 units. You can press Ctrl+P anytime to print a clean A4 Progress Report for teachers or parents.',
        urduBody:
          'یہ آپ کا مہارت پاسپورٹ ہے جہاں تمام 20 یونٹس کی مجموعی پیشرفت اور اعزازات جمع ہوتے ہیں۔ آپ Ctrl+P سے صاف رپورٹ پرنٹ بھی کر سکتے ہیں۔',
        tryItHint:
          'Review your mastery ring and KPI strip here, or press Ctrl+P for an A4 print preview.',
        targetSelector: '[data-tour="progress-summary"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'progress-competencies',
        eyebrow: '5 Balanced Language Skills',
        title: 'Read Your 5 English Competency Bars',
        body: 'Watch Speaking, Writing & Grammar, Listening, Vocabulary, and Reading grow together on the pentagon chart and color-graded progress bars — every bar shifts from red to dark green as you master real work.',
        urduBody:
          'یہاں پانچ بنیادی انگریزی مہارتیں ایک ساتھ نظر آتی ہیں جو آپ کی حقیقی مشق کے ساتھ سرخ سے گہرے سبز رنگ میں بدلتی ہیں۔',
        tryItHint:
          'Spot your lowest competency bar to decide whether to visit Speaking Studio, Vocab, or Skill Gym next.',
        targetSelector: '[data-tour="progress-competencies"]',
        fallbackSelector: '[role="progressbar"]',
      },
      {
        id: 'progress-units',
        eyebrow: 'Per-Unit Passport Grid',
        title: 'Filter All 20 Units & Jump Back to Any Stage',
        body: 'Filter the 20-unit passport by stage to see exact unit completion rings, review completed units, or click Focus Today to pin any unit directly onto your Today’s Studio workspace.',
        urduBody:
          'کسی بھی مرحلے کے مطابق یونٹس کو فلٹر کریں اور ایک کلک میں یونٹ کھولیں یا اسے آج کے اسٹوڈیو میں منتخب کریں۔',
        tryItHint:
          'Click any stage filter pill or Open Unit on a card to continue building mastery.',
        targetSelector: '[data-tour="progress-units"]',
        fallbackSelector: 'a[href^="/units/"]',
      },
    ],
  },

  placement: {
    routeKey: 'placement',
    tourTitle: '3-Minute Spoken Placement Guide',
    tourBadge: 'Spoken Placement',
    steps: [
      {
        id: 'placement-hero',
        eyebrow: 'Stress-Free Starting Recommendation',
        title: '3 Short Voice Prompts (+30 Fluency XP)',
        body: 'Answer 3 short everyday questions aloud so SpeakUp can recommend whether Foundation, Developing, or Intermediate fits you best — and earn +30 bonus Fluency XP. Remember, all 20 units remain unlocked regardless!',
        urduBody:
          'تین مختصر سوالات کے جواب آواز میں دیں تاکہ SpeakUp آپ کے لیے بہترین آغاز تجویز کرے اور آپ کو +30 XP ملے۔ تمام 20 یونٹس ہر حال میں کھلے رہیں گے۔',
        tryItHint:
          'Tap Listen to Prompt to hear the question clearly before you record.',
        targetSelector: '[data-tour="placement-hero"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'placement-recorder',
        eyebrow: 'Speak Naturally for 15–30s',
        title: 'Record, Review Your Voice & Re-Record Anytime',
        body: 'Click the microphone and speak 2–4 relaxed sentences using the sentence starter if helpful. You can play back your recording or tap Record Again as many times as you want before moving on.',
        urduBody:
          'مائیک دبا کر سکون سے دو سے چار جملے بولیں۔ آگے بڑھنے سے پہلے آپ اپنی آواز سن سکتے ہیں یا دوبارہ ریکارڈ کر سکتے ہیں۔',
        tryItHint:
          'Click the microphone below when ready to try Prompt 1.',
        targetSelector: '[data-tour="placement-recorder"]',
        fallbackSelector: 'button',
      },
      {
        id: 'placement-skip',
        eyebrow: 'No Headset? Zero Pressure',
        title: 'Skip Anytime & Start Fresh at Unit 1',
        body: 'Don’t have a working microphone today or prefer to start from Unit 1 right away? Tap Skip Check & Start at Unit 1 — you can still explore every stage and all 20 units freely.',
        urduBody:
          'اگر آج ہیڈسیٹ دستیاب نہ ہو یا آپ سیدھا یونٹ 1 سے شروع کرنا چاہیں تو یہاں سے یہ چیک اسکیپ کر سکتے ہیں۔',
        tryItHint:
          'Use this link anytime to return directly to Today’s Studio at Unit 1.',
        targetSelector: '[data-tour="placement-skip"]',
        fallbackSelector: 'a[href="/dashboard"]',
      },
    ],
  },
};

export function getOnboardingTourForRoute(
  routeKey: OnboardingRouteKey
): OnboardingRouteTour {
  return ONBOARDING_TOUR_REGISTRY[routeKey];
}
