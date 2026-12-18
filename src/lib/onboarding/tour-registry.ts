export type OnboardingRouteKey =
  | 'today'
  | 'learning-path'
  | 'unit-overview'
  | 'lesson'
  | 'lesson-step-1'
  | 'lesson-step-2'
  | 'lesson-step-3'
  | 'lesson-step-4-grammar'
  | 'lesson-step-4-writing'
  | 'lesson-step-5'
  | 'speaking-studio'
  | 'speaking-partner'
  | 'vocabulary'
  | 'skill-gym'
  | 'listening'
  | 'feedback'
  | 'progress'
  | 'placement'
  | 'ielts-hub'
  | 'ielts-lesson'
  | 'ielts-simulation';

export const ONBOARDING_ROUTE_KEYS: readonly OnboardingRouteKey[] = [
  'today',
  'learning-path',
  'unit-overview',
  'lesson',
  'lesson-step-1',
  'lesson-step-2',
  'lesson-step-3',
  'lesson-step-4-grammar',
  'lesson-step-4-writing',
  'lesson-step-5',
  'speaking-studio',
  'speaking-partner',
  'vocabulary',
  'skill-gym',
  'listening',
  'feedback',
  'progress',
  'placement',
  'ielts-hub',
  'ielts-lesson',
  'ielts-simulation',
];

export interface OnboardingTourStep {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  highlights: readonly string[];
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

export interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface LeaderArrowGeometry {
  pathD: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  arrowPolygonPoints: string;
  beakPosition: 'top' | 'bottom';
  beakLeft: number;
  beakTop: number;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function round1(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

/**
 * Pure deterministic geometry engine for the curved SVG leader arrow connecting
 * the floating Coach Guide Card directly to the spotlighted feature, plus the
 * 3D target pointer beak badge perched above or below the spotlight frame.
 */
export function computeLeaderArrowGeometry(params: {
  dock: RectBox;
  target: RectBox;
  viewportWidth: number;
  viewportHeight: number;
}): LeaderArrowGeometry | null {
  const { dock, target, viewportWidth, viewportHeight } = params;
  if (
    dock.width <= 0 ||
    dock.height <= 0 ||
    target.width <= 0 ||
    target.height <= 0 ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return null;
  }

  const dockRight = dock.left + dock.width;
  const dockBottom = dock.top + dock.height;
  const dockCenterX = dock.left + dock.width / 2;

  const targetRight = target.left + target.width;
  const targetBottom = target.top + target.height;
  const targetCenterX = target.left + target.width / 2;
  const targetCenterY = target.top + target.height / 2;

  let startX: number;
  let startY: number;
  let endX: number;
  let endY: number;
  let cx1: number;
  let cy1: number;
  let cx2: number;
  let cy2: number;

  if (dock.left >= targetRight - 20) {
    // Dock is to the right of Target: curve leftward from Dock's left edge into Target's right edge
    startX = dock.left - 2;
    startY = clamp(targetCenterY, dock.top + 32, dockBottom - 32);
    endX = targetRight + 5;
    endY = clamp(startY, target.top + 20, targetBottom - 20);
    const dx = Math.max(38, Math.abs(startX - endX) * 0.48);
    cx1 = startX - dx;
    cy1 = startY;
    cx2 = endX + dx;
    cy2 = endY;
  } else if (dockRight <= target.left + 20) {
    // Dock is to the left of Target: curve rightward from Dock's right edge into Target's left edge
    startX = dockRight + 2;
    startY = clamp(targetCenterY, dock.top + 32, dockBottom - 32);
    endX = target.left - 5;
    endY = clamp(startY, target.top + 20, targetBottom - 20);
    const dx = Math.max(38, Math.abs(endX - startX) * 0.48);
    cx1 = startX + dx;
    cy1 = startY;
    cx2 = endX - dx;
    cy2 = endY;
  } else if (dock.top >= targetBottom - 16) {
    // Dock is below Target: curve upward from Dock's top edge into Target's bottom edge
    startX = clamp(targetCenterX, dock.left + 44, dockRight - 44);
    startY = dock.top - 2;
    endX = clamp(startX, target.left + 24, targetRight - 24);
    endY = targetBottom + 6;
    const dy = Math.max(34, Math.abs(startY - endY) * 0.5);
    cx1 = startX;
    cy1 = startY - dy;
    cx2 = endX;
    cy2 = endY + dy;
  } else if (dockBottom <= target.top + 16) {
    // Dock is above Target: curve downward from Dock's bottom edge into Target's top edge
    startX = clamp(targetCenterX, dock.left + 44, dockRight - 44);
    startY = dockBottom + 2;
    endX = clamp(startX, target.left + 24, targetRight - 24);
    endY = target.top - 6;
    const dy = Math.max(34, Math.abs(endY - startY) * 0.5);
    cx1 = startX;
    cy1 = startY + dy;
    cx2 = endX;
    cy2 = endY - dy;
  } else if (dockCenterX >= viewportWidth / 2) {
    // Partial overlap fallback (dock on right half): arc cleanly toward Target's exposed left/top edge
    startX = dock.left - 2;
    startY = clamp(dock.top + 42, 88, viewportHeight - 36);
    endX = clamp(
      target.left + Math.min(target.width * 0.35, 140),
      18,
      Math.max(18, dock.left - 24)
    );
    endY = clamp(target.top + 20, 86, Math.max(86, viewportHeight - 24));
    cx1 = startX - 56;
    cy1 = startY - 34;
    cx2 = endX + 36;
    cy2 = endY - 28;
  } else {
    // Partial overlap fallback (dock on left half): arc cleanly toward Target's exposed right/top edge
    startX = dockRight + 2;
    startY = clamp(dock.top + 42, 88, viewportHeight - 36);
    endX = clamp(
      targetRight - Math.min(target.width * 0.35, 140),
      Math.min(viewportWidth - 18, dockRight + 24),
      viewportWidth - 18
    );
    endY = clamp(target.top + 20, 86, Math.max(86, viewportHeight - 24));
    cx1 = startX + 56;
    cy1 = startY - 34;
    cx2 = endX - 36;
    cy2 = endY - 28;
  }

  const tangentDx = endX - cx2;
  const tangentDy = endY - cy2;
  const angle =
    Math.hypot(tangentDx, tangentDy) >= 0.01
      ? Math.atan2(tangentDy, tangentDx)
      : Math.atan2(endY - startY, endX - startX);

  const headLength = 16;
  const headHalfWidth = 7.5;
  const backX = endX - headLength * Math.cos(angle);
  const backY = endY - headLength * Math.sin(angle);
  const leftWingX = backX + headHalfWidth * Math.sin(angle);
  const leftWingY = backY - headHalfWidth * Math.cos(angle);
  const rightWingX = backX - headHalfWidth * Math.sin(angle);
  const rightWingY = backY + headHalfWidth * Math.cos(angle);

  const arrowPolygonPoints = `${round1(endX)},${round1(endY)} ${round1(leftWingX)},${round1(leftWingY)} ${round1(rightWingX)},${round1(rightWingY)}`;
  const pathD = `M ${round1(startX)} ${round1(startY)} C ${round1(cx1)} ${round1(cy1)}, ${round1(cx2)} ${round1(cy2)}, ${round1(endX)} ${round1(endY)}`;

  const beakPosition: 'top' | 'bottom' = target.top >= 118 ? 'top' : 'bottom';
  const beakLeft = clamp(
    target.left + 12,
    12,
    Math.max(12, viewportWidth - 216)
  );
  const beakTop =
    beakPosition === 'top'
      ? Math.max(80, target.top - 40)
      : Math.min(viewportHeight - 44, targetBottom + 10);

  return {
    pathD,
    startX,
    startY,
    endX,
    endY,
    arrowPolygonPoints,
    beakPosition,
    beakLeft,
    beakTop,
  };
}

/**
 * Maps any student workspace pathname to its base contextual interactive tour key.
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
  if (
    cleanPath === '/practice/listening' ||
    cleanPath.startsWith('/practice/listening/')
  ) {
    return 'listening';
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
  if (cleanPath === '/ielts' || cleanPath === '/ielts/') {
    return 'ielts-hub';
  }
  if (cleanPath.startsWith('/ielts/lessons/')) {
    return 'ielts-lesson';
  }
  if (cleanPath.startsWith('/ielts/simulations/')) {
    return 'ielts-simulation';
  }
  return null;
}

/**
 * Resolves the active contextual tour key:
 * - Upgrades `/lessons/[lessonId]` to the active step's dedicated spotlight walkthrough
 *   (`lesson-step-1`..`lesson-step-5`, splitting Step 4 into Grammar vs. Writing sub-stages).
 * - Upgrades `/speaking-studio` to the dedicated 5-step `'speaking-partner'` co-op walkthrough
 *   whenever Partner Lab mode is active via live UI state or `?mode=partner`.
 */
export function resolveActiveOnboardingTourKey(
  pathname: string,
  options?: {
    studioMode?: 'coach' | 'partner' | null;
    lessonStep?: number | null;
    step4Tab?: 'grammar' | 'writing' | null;
    search?: string;
  }
): OnboardingRouteKey | null {
  const baseKey = resolveOnboardingRouteKey(pathname);

  if (baseKey === 'lesson') {
    let stepNum: number | null =
      typeof options?.lessonStep === 'number' &&
      Number.isInteger(options.lessonStep) &&
      options.lessonStep >= 1 &&
      options.lessonStep <= 5
        ? options.lessonStep
        : null;

    if (stepNum === null) {
      try {
        const rawStep = new URLSearchParams(options?.search ?? '').get('step');
        if (rawStep) {
          const parsed = Number.parseInt(rawStep, 10);
          if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
            stepNum = parsed;
          }
        }
      } catch {
        // Ignore malformed query strings gracefully.
      }
    }

    const resolvedStep = stepNum ?? 1;
    if (resolvedStep === 1) return 'lesson-step-1';
    if (resolvedStep === 2) return 'lesson-step-2';
    if (resolvedStep === 3) return 'lesson-step-3';
    if (resolvedStep === 4) {
      return options?.step4Tab === 'writing'
        ? 'lesson-step-4-writing'
        : 'lesson-step-4-grammar';
    }
    return 'lesson-step-5';
  }

  if (baseKey !== 'speaking-studio') {
    return baseKey;
  }

  if (options?.studioMode === 'partner') {
    return 'speaking-partner';
  }
  if (options?.studioMode === 'coach') {
    return 'speaking-studio';
  }

  try {
    const rawSearch = options?.search ?? '';
    if (new URLSearchParams(rawSearch).get('mode') === 'partner') {
      return 'speaking-partner';
    }
  } catch {
    // Ignore malformed query strings gracefully.
  }

  return 'speaking-studio';
}

export const ONBOARDING_TOUR_REGISTRY: Readonly<
  Record<OnboardingRouteKey, OnboardingRouteTour>
> = {
  today: {
    routeKey: 'today',
    tourTitle: "Today's Studio Complete Walkthrough",
    tourBadge: "Today's Studio",
    steps: [
      {
        id: 'today-mission',
        eyebrow: 'Guided Daily Launchpad',
        title: 'Your Active Unit & 5-Step Lesson Quest',
        body: 'This hero card anchors your active study unit and shows exactly which 5-step lesson is next, so you can begin speaking in 15 seconds without guessing.',
        highlights: [
          '5-Step Readiness Pills: track Warm-Up -> Concept -> Rehearsal -> Practice -> Summary',
          'Start / Continue Lesson: jump straight to your next unmastered step',
          'Hear Coach Briefing & Unit Overview: listen to a spoken overview or open the full Unit Classroom',
        ],
        urduBody:
          'یہ کارڈ آپ کا موجودہ یونٹ اور اگلا پانچ مرحلہ سبق دکھاتا ہے تاکہ آپ پہلے کوچ کی آواز سن کر فوراً 15 سیکنڈ کے وارم اپ سے آغاز کر سکیں۔',
        tryItHint:
          'Try clicking Hear Coach Briefing, Start Lesson, or Unit Overview right inside this highlighted card.',
        targetSelector: '[data-tour="today-mission-hero"]',
        fallbackSelector: '.today-mission-hero',
      },
      {
        id: 'today-units',
        eyebrow: 'Open-Access Curriculum',
        title: 'Stage-Grouped Unit Picker (100% Unlocked)',
        body: 'Every unit across all four proficiency stages is unlocked from Day 1. Switch topics anytime to match your school lesson or explore ahead.',
        highlights: [
          '4 Stages Open Day 1: Foundation, Developing, Intermediate & Advanced',
          'Status Markers: ★ Current marks your recommended quest and ✓ marks mastered units',
          'Live Workspace Sync: switching units updates the Guided Lesson Spine, Vocab & Skill Gym below',
        ],
        urduBody:
          'فاؤنڈیشن سے ایڈوانسڈ تک تمام یونٹس پہلے ہی دن سے کھلے ہیں۔ یونٹ تبدیل کرتے ہی نیچے اسباق، الفاظ اور اسکل جم فوراً اپڈیٹ ہو جاتے ہیں۔',
        tryItHint:
          'Open the Unit menu right now to preview another unit — nothing is locked!',
        targetSelector: '[data-tour="today-unit-selector"]',
        fallbackSelector: '.today-unit-selector-wrap',
      },
      {
        id: 'today-partner',
        eyebrow: 'Shared-PC Co-Op Speaking',
        title: '2-Up Classmate Partner Co-Op Arena (Detailed Guide)',
        body: 'Designed specifically for Pakistani school computer labs where two classmates share one PC — alternate speaking turns cleanly across four guided rounds.',
        highlights: [
          '2 Students · 1 Computer: sit side-by-side and pass the mic across 4 structured rounds',
          '4-Round Baton Flow: (1) Student 1 Opens -> (2) Student 2 Asks Why/How -> (3) Student 1 Gives Example -> (4) Student 2 Wraps Up',
          'Flexible Launch: tap Next Topic to shuffle scenarios, Play 2-Up Classmate Partner for co-op, or 1-on-1 / 0.85x Calm Coach for solo practice',
        ],
        urduBody:
          'جب اسکول کمپیوٹر لیب میں دو ہم جماعت ایک کمپیوٹر پر بیٹھیں تو 2-Up پارٹنر موڈ میں چار منظم راؤنڈز کے ذریعے باری باری انگریزی بولیں یا Next Topic سے نیا موضوع منتخب کریں۔',
        tryItHint:
          'Click Next Topic to shuffle a fresh scenario, or launch Play 2-Up Classmate Partner for the 4-round co-op stage.',
        targetSelector: '[data-tour="today-partner-arena"]',
        fallbackSelector: '.today-partner-arena-card',
      },
      {
        id: 'today-spine',
        eyebrow: 'Inside Your Unit · Lesson Arc',
        title: 'Inside Your Unit: The Guided Lesson Spine',
        body: 'Every unit unfolds through a connected lesson arc from L1 foundational speaking patterns to classroom roleplays and a unit speaking checkpoint.',
        highlights: [
          'Core Lessons (starting at L1): build speaking patterns, fix common Urdu-to-English slips & practice grammar/writing',
          'Roleplay & Speaking Checkpoint: rehearse real school dialogues and complete the unit capstone',
          '5-Dot Step Tracker: see exact inner-step completion (0/5 to 5/5) and speaking minutes on every lesson',
        ],
        urduBody:
          'ہر یونٹ کے اندر جڑے ہوئے اسباق ہوتے ہیں جو آپ کو L1 کی بنیادی مہارتوں سے رول پلے اور اسپیکنگ چیک پوائنٹ تک لے جاتے ہیں۔',
        tryItHint:
          'Click Start → or Continue → on any lesson row here to open its 5-step interactive stage.',
        targetSelector: '[data-tour="today-lesson-spine"]',
        fallbackSelector: '.today-lesson-spine-card',
      },
      {
        id: 'today-vocab',
        eyebrow: 'Inside Your Unit · Spoken Words',
        title: 'Inside Your Unit: Word Stress, Whole-Sentence Repeat (+5 XP) & 3D Deck',
        body: 'Preview high-impact words for your selected unit right on Today’s Studio — hear the word and syllable stress first, then tap Hear Sentence and Repeat Sentence (+5 XP) with instant popup coaching if any word slips.',
        highlights: [
          'Word Audio & Syllable Stress: tap the speaker button and check the CAPS beat & IPA guide first',
          'Hear Sentence & Repeat Sentence (+5 XP): repeat the full example sentence aloud with instant diagnostic feedback',
          'Full Flashcard Deck: open 3D flip cards and Sound & Stress Gym workouts for this unit',
        ],
        urduBody:
          'اپنے منتخب یونٹ کے اہم الفاظ اور ان کے زور (Stress) کی آواز یہیں سنیں، پھر Hear Sentence اور Repeat Sentence (+5 XP) کے ساتھ پورا جملہ بول کر فوری فیڈبیک حاصل کریں۔',
        tryItHint:
          'Tap the speaker button for the word first, then click Hear Sentence and Repeat Sentence (+5 XP) right inside this card.',
        targetSelector: '[data-tour="today-vocab-preview"]',
        fallbackSelector: '.today-vocab-card',
      },
      {
        id: 'today-gym-retries',
        eyebrow: 'Inside Your Unit · Drills & Retries',
        title: 'Inside Your Unit: Skill Gym & Coaching Retries',
        body: 'Strengthen grammar speed, paragraph writing, and past spoken sentences in a zero-penalty workout space tailored to your selected unit.',
        highlights: [
          'Zero-Penalty Skill Gym & Ear-First Listening Quests: drill grammar puzzles, guided writing, and multi-voice listening scenes without losing your lesson spot',
          'Voice Coaching Retries: re-record improved sentences from past speaking sessions for bonus XP',
          '5-Skill Breakdown: open your live Speaking, Listening, Grammar, Vocabulary & Reading drawer',
        ],
        urduBody:
          'اسکل جم میں بغیر کسی نقصان کے گرامر اور رائٹنگ کی اضافی مشق کریں، اور پچھلی گفتگو کے بہتر جملے دہرا کر اضافی Fluency XP کمائیں۔',
        tryItHint:
          'Try opening Grammar Puzzle Deck, Guided Writing Pad, or 5-Skill Breakdown right here.',
        targetSelector: '[data-tour="today-practice-retries"]',
        fallbackSelector: '.today-band-3',
      },
      {
        id: 'today-urdu-guide',
        eyebrow: 'Bilingual Support & Replay',
        title: 'Live Nastaliq Urdu Toggle, Fluency XP & Guide Replay',
        body: 'Control bilingual support live from the top bar, watch your Fluency XP rise in real time, and reopen any screen’s interactive guide whenever you want.',
        highlights: [
          'Urdu: ON/OFF switches Nastaliq Urdu glosses live across every screen',
          'Fluency XP updates instantly as you complete speaking turns and lessons',
          'Tap Guide anytime on any page to launch that screen’s pointed walkthrough',
        ],
        urduBody:
          'اوپر بار سے جب چاہیں اردو مدد آن یا آف کریں، اپنا Fluency XP بڑھتا دیکھیں، اور کسی بھی صفحے کی رہنمائی کے لیے Guide دبائیں۔',
        tryItHint:
          'Try toggling Urdu: ON/OFF now to see Nastaliq support update live across the screen.',
        targetSelector: '[data-tour="topbar-urdu-xp"]',
        fallbackSelector: '.urdu-hud-pill',
      },
    ],
  },

  'learning-path': {
    routeKey: 'learning-path',
    tourTitle: 'Quest World Map Guide',
    tourBadge: 'World Map',
    steps: [
      {
        id: 'world-stages',
        eyebrow: '4 Proficiency Stages',
        title: 'Filter Across 4 Jewel-Toned Stages',
        body: 'All open units across Foundation, Developing, Intermediate, and Advanced start cleanly collapsed as sculpted Stage Command Cards — click any stage dropdown card, filter pill, or Expand All Stages to reveal its units.',
        highlights: [
          'Collapsible Stage Command Cards: tap any color-coded Stage dropdown card or Expand All Stages to reveal units cleanly',
          'One-Click Filtering: focus on a single stage to auto-expand its units without losing your spot',
          'Royal Gold Current Badge: highlights your recommended active stage and live Stage Mastery Ring at a glance',
        ],
        urduBody:
          'آپ کے تمام یونٹس چار واضح مراحل کے کارڈز میں تقسیم ہیں۔ کسی بھی مرحلے کے کارڈ یا اوپر موجود فلٹر پر کلک کر کے اپنے لیول کے اسباق فوراً کھولیں۔',
        tryItHint:
          'Tap any Stage dropdown card, Expand All Stages, or a stage filter pill above to reveal its units.',
        targetSelector: '[data-tour="world-stage-filters"]',
        fallbackSelector: '.world-map-stage-filters',
      },
      {
        id: 'world-quest',
        eyebrow: 'Direct Lesson Access',
        title: 'Track Unit Lesson Orbs & Jump Right In',
        body: 'Each unit card previews every lesson orb in the unit and a live color-graded mastery ring so you know exactly how much of the unit is complete.',
        highlights: [
          'Unit Lesson Orbs: see completed, active, and upcoming lessons inside each unit at a glance',
          '4-Band Mastery Ring: shifts smoothly from Red -> Orange -> Light Green -> Dark Green',
          'Play Unit Quest or Focus Today: enter the Unit Classroom directly or pin the unit onto Today’s Studio',
        ],
        urduBody:
          'ہر یونٹ کارڈ پر تمام اسباق کے نشانات اور مہارت کا دائرہ دکھائی دیتا ہے۔ فوراً سبق کھولیں یا Focus Today سے اسے آج کے اسٹوڈیو میں منتخب کریں۔',
        tryItHint:
          'Click Continue Unit or Focus Today on any unit card to set your study target.',
        targetSelector: '[data-tour="world-active-quest"]',
        fallbackSelector: '.roadmap-node.quest-unit-node',
      },
      {
        id: 'world-view',
        eyebrow: 'Visual or Syllabus Layout',
        title: 'Switch Between World Map & Structured Index',
        body: 'Switch layouts anytime depending on whether you want a visual quest map or a compact lesson-by-lesson syllabus list.',
        highlights: [
          'Quest World Map: rich visual cards with mastery rings and stage checkpoints',
          'Structured Index: scan every lesson title across all 4 stages quickly and open any lesson in one click',
          'Browser History Sync: Back/Forward remembers your selected view cleanly',
        ],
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
    tourTitle: 'Unit Classroom Complete Guide',
    tourBadge: 'Unit Classroom',
    steps: [
      {
        id: 'unit-stage-strip',
        eyebrow: 'Stage Navigation Strip',
        title: 'Stage Unit Switcher',
        body: 'Move smoothly across sibling units inside the same proficiency stage or hop back out to all open units across 4 stages on the World Map.',
        highlights: [
          'Jump instantly between all sibling units in this Proficiency Stage',
          'Green ✓ pills mark completed units in the stage',
          'Tap All Units to return to the full World Map',
        ],
        urduBody:
          'اس پٹی سے اسی مرحلے کے تمام یونٹس کے درمیان فوراً سوئچ کریں یا All Units دبا کر مکمل نقشے پر واپس جائیں۔',
        tryItHint:
          'Click any sibling Unit pill here to inspect its lessons and vocabulary.',
        targetSelector: '[data-tour="unit-stage-strip"]',
        fallbackSelector: 'nav',
      },
      {
        id: 'unit-hero',
        eyebrow: 'Unit Mission & Speaking Target',
        title: 'Unit Mission, Real-World Purpose & Mastery Ring',
        body: 'Understand why this unit matters in real school conversations, track your exact unit mastery ring, and launch straight into speaking.',
        highlights: [
          'Why It Matters shows real school, interview & teamwork situations where you will use this unit',
          'Color-Graded Mastery Ring shifts from Red -> Orange -> Light Green -> Dark Green',
          'Resume Next Lesson or launch Unit Speaking Studio pre-loaded with this unit’s topic',
        ],
        urduBody:
          'یہاں آپ کو یونٹ کا عملی مقصد، آپ کی موجودہ مہارت کا دائرہ، اور اگلے سبق یا اسپیکنگ اسٹوڈیو کے فوری بٹن ملتے ہیں۔',
        tryItHint:
          'Click Resume Next Lesson to jump straight into your next uncompleted lesson step.',
        targetSelector: '[data-tour="unit-hero"]',
        fallbackSelector: '.unit-quest-hero',
      },
      {
        id: 'unit-lessons',
        eyebrow: 'Inside the Unit · Connected Arc',
        title: 'Inside the Connected Unit Lesson Arc',
        body: 'Follow the connected unit lesson arc from foundational phrases through classroom roleplays and capstone speaking fluency.',
        highlights: [
          'Each lesson orb tracks its 5 inner beats (15s Warm-Up, Concept, 30s Rehearsal, Grammar/Writing & Milestone)',
          'Badges distinguish Standard lessons, Roleplay dialogues, and the final Checkpoint',
          'Step Inside any lesson in any order — nothing is locked',
        ],
        urduBody:
          'ہر یونٹ کے جڑے ہوئے اسباق ترتیب سے آپ کو بنیادی جملوں سے رول پلے اور اسپیکنگ چیک پوائنٹ تک لے جاتے ہیں، اور ہر سبق 5 مراحل پر مشتمل ہے۔',
        tryItHint:
          'Click Step Inside or Continue on Lesson 1 to enter the 5-step lesson stage.',
        targetSelector: '[data-tour="unit-lessons-list"]',
        fallbackSelector: 'a[href^="/lessons/"]',
      },
      {
        id: 'unit-checkpoint',
        eyebrow: 'Unit Capstone Conversation',
        title: 'Unit Speaking Checkpoint (2-Minute Capstone)',
        body: 'Put everything from this unit together in a dedicated 2-minute live AI conversation built around the unit’s core speaking goal.',
        highlights: [
          'Synthesize the whole unit in a 2-minute spoken conversation with your AI Coach',
          'Receives a full 6-Skill Fluency Radar score and sentence upgrade cards',
          'Can be practiced before or after finishing every lesson in the unit arc',
        ],
        urduBody:
          'اس 2 منٹ کے اسپیکنگ چیک پوائنٹ میں یونٹ کی تمام سیکھی ہوئی مہارتیں اے آئی کوچ کے ساتھ براہِ راست گفتگو میں آزمائیں۔',
        tryItHint:
          'Click Try Checkpoint whenever you want to test yourself on this full unit topic.',
        targetSelector: '[data-tour="unit-checkpoint-banner"]',
        fallbackSelector: '.checkpoint-banner',
      },
      {
        id: 'unit-vocab-objectives',
        eyebrow: 'Can-Do Outcomes & Audio Words',
        title: 'Can-Do Outcomes, Word Stress & Whole-Sentence Repeat (+5 XP)',
        body: 'Review the concrete real-world abilities this unit unlocks, hear individual unit words with syllable stress guides, and repeat each full example sentence aloud (+5 XP) right inside the Unit Classroom.',
        highlights: [
          '"What You Will Be Able to Do" lists the exact speaking skills this unit builds',
          'Word Audio & Stress Badges: tap any word’s speaker icon to hear crisp model pronunciation first',
          'Hear Sentence & Repeat Sentence (+5 XP): verify the whole example sentence right here toward the 75% unit vocab goal',
        ],
        urduBody:
          'یہاں یونٹ کے عملی اہداف اور اہم الفاظ موجود ہیں؛ پہلے لفظ کی آواز اور زور سنیں، پھر Repeat Sentence (+5 XP) دبا کر پورا مثالی جملہ بلند آواز میں دہرائیں۔',
        tryItHint:
          'Tap a word’s speaker icon first, then click Hear Sentence and Repeat Sentence (+5 XP) on any unit card.',
        targetSelector: '[data-tour="unit-objectives-vocab"]',
        fallbackSelector: '.unit-vocab-preview-grid',
      },
      {
        id: 'unit-practice',
        eyebrow: 'Unit-Scoped Practice Labs',
        title: 'Unit-Scoped Full Vocab Studio & Skill Gym',
        body: 'Launch either standalone practice studio already pre-filtered to this exact unit so every extra drill reinforces what you are studying.',
        highlights: [
          'Open Full Vocab Studio pre-filtered to this unit for 3D flashcards & Sound & Stress Gym checks',
          'Enter Unit Skill Gym pre-loaded with this unit’s 5-question grammar drills & writing keywords',
          'Open Ear-First Listening Quests for 2 multi-voice Pakistani scenes & 20-second spoken summaries (+20 XP)',
        ],
        urduBody:
          'ایک کلک میں اسی یونٹ کی مکمل وکیبلری فلیش کارڈز یا اسکل جم گرامر اور رائٹنگ مشق کھولیں۔',
        tryItHint:
          'Click Open Full Vocab Studio or Enter Unit Skill Gym below to start unit-scoped drills.',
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
        title: '5 Bite-Sized Lesson Beats & Quick Lab Jumps',
        body: 'Every lesson keeps cognitive load low by breaking speaking, concept rules, rehearsal, grammar, and writing into five quick beats.',
        highlights: [
          '5 Connected Beats: 15s Warm-Up, Concept & Models, 30s Rehearsal, Grammar/Writing & +50 XP Summary',
          'Top Quick Jumps: hop to this unit’s Vocab Deck, Skill Gym, or Unit Quest Hub anytime',
          'Click any step tab in this stepper to preview upcoming activities freely',
        ],
        urduBody:
          'ہر سبق پانچ آسان حصوں میں بٹا ہوا ہے تاکہ آپ سن کر، بول کر، اور مشق کر کے مکمل اعتماد حاصل کریں۔',
        tryItHint:
          'Click any step tab in this stepper to preview upcoming beats without losing progress.',
        targetSelector: '[data-tour="lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 'lesson-criteria',
        eyebrow: 'Clear Mastery Feedback',
        title: 'Live Step Goals & Red-to-Dark-Green Mastery Bar',
        body: 'Never guess what is required to pass a step — this live bar spells out each exact goal and turns dark emerald green as you complete it.',
        highlights: [
          'Exact Pass Counts: shows live spoken seconds, model listens, or grammar/writing targets',
          'Individual Goal Chips: each chip flips green the moment you satisfy that requirement',
          'Honest Coaching Feedback: unmet goals tell you clearly what to try next',
        ],
        urduBody:
          'یہ بار آپ کو بتاتی ہے کہ موجودہ مرحلہ مکمل کرنے کے لیے کیا ضروری ہے؛ جیسے جیسے آپ ہدف پورے کریں گے یہ سبز ہوتی جائے گی۔',
        tryItHint:
          'Glance at the goal chips here before tapping Record or Check My Answers.',
        targetSelector: '[role="region"][aria-label="Step mastery criteria"]',
        fallbackSelector: '[data-tour="lesson-stage-shell"]',
      },
      {
        id: 'lesson-speaking-tools',
        eyebrow: 'Inside Concept & Speaking Beats',
        title: 'Inside Concept & Speaking Beats (Slips, Rewrites & Frames)',
        body: 'Each stage inside this workspace equips you with targeted speaking scaffolds built specifically for Pakistani English learners.',
        highlights: [
          'Concept Beat contrasts Common Slips vs. Natural English + interactive Urdu-to-English Speaking Slip rewrite cards',
          'Rehearsal Beat gives you a Sentence Starter, 3-Step Speaking Frame & Echo Shadow Lines',
          'Target-Word chips light up emerald green automatically when heard in your speech',
        ],
        urduBody:
          'اس حصے میں عام اردو سے انگریزی غلطیوں کی اصلاح، تین نکاتی بولنے کا فریم، اور ہدف الفاظ کے چپس شامل ہیں جو بولنے پر خود سبز ہو جاتے ہیں۔',
        tryItHint:
          'Try listening to the model audio or tapping Record right inside this main lesson stage.',
        targetSelector: '[data-tour="lesson-stage-shell"]',
        fallbackSelector: '.lesson-stage-shell',
      },
      {
        id: 'lesson-coach',
        eyebrow: 'Calm Pace & Urdu Hints',
        title: 'Lesson Coach Dock & 0.85x Calm Audio Speed',
        body: 'Need English spoken a bit slower while learning a new expression? Adjust the coach voice speed and replay tips as many times as you like.',
        highlights: [
          'Switch between 0.85x Calm, 1.0x Natural & 1.15x Brisk coach speech',
          'Replay the current step’s spoken explanation as many times as needed',
          'Open the step-scoped Nastaliq Urdu Coach Hint whenever a pattern feels tricky',
        ],
        urduBody:
          'اگر انگریزی آواز تیز لگے تو یہاں سے 0.85x سست رفتار منتخب کریں اور کوچ کی وضاحت جتنی بار چاہیں سنیں۔',
        tryItHint:
          'Try tapping 0.85x Calm on the Coach Dock if you prefer slower, crystal-clear English.',
        targetSelector: '.coach-dock, .lesson-coach-dock',
        fallbackSelector: '[data-tour="lesson-transport"]',
      },
      {
        id: 'lesson-transport',
        eyebrow: 'Preview vs. Mastery',
        title: 'Flexible Previewing & +50 XP Milestone Handoff',
        body: 'Move forward or backward across steps smoothly — mastery saves automatically as each step turns green.',
        highlights: [
          'Preview upcoming steps freely or complete current goals to lock in green mastery',
          'Step back anytime to rehearse again without losing already-earned XP',
          'Finishing all 4 active steps awards your +50 Fluency XP Lesson Milestone on Step 5',
        ],
        urduBody:
          'مرحلہ مکمل ہوتے ہی آپ کی پیشرفت محفوظ ہو جاتی ہے اور چاروں مراحل مکمل کرنے پر پانچویں مرحلے میں +50 Fluency XP ملتا ہے۔',
        tryItHint:
          'Complete the current step activity, then click Continue here to move forward.',
        targetSelector: '[data-tour="lesson-transport"]',
        fallbackSelector: '.lesson-stage-transport',
      },
    ],
  },

  'lesson-step-1': {
    routeKey: 'lesson-step-1',
    tourTitle: 'Step 1 · Goal & 15-Second Warm-Up Guide',
    tourBadge: 'Step 1 · Goal & Warm-Up',
    steps: [
      {
        id: 's1-stepper',
        eyebrow: '5-Step Lesson Track',
        title: 'Your 5-Step Lesson Roadmap (Step 1 -> Step 5)',
        body: 'These 5 connected orbs guide you from a relaxed 15-second warm-up all the way to a live AI Speaking Studio conversation, turning dark green as each step is mastered.',
        highlights: [
          'Connected Progression: Warm-Up -> Concept -> Rehearsal -> Grammar & Writing -> Summary & Speaking',
          'Live Green Checkmarks: each orb flips to dark green (✓ Done) the moment its goals pass',
          'Open Previewing: click any step tab freely to peek ahead without losing progress',
        ],
        urduBody:
          'یہ پانچ جڑے ہوئے مراحل آپ کو 15 سیکنڈ کے آسان وارم اپ سے لائیو اے آئی اسپیکنگ اسٹوڈیو تک لے جاتے ہیں، اور ہر مرحلہ مکمل ہوتے ہی سبز ہو جاتا ہے۔',
        tryItHint:
          'Glance across the 5 orbs above — Step 1 is highlighted in active gold right now.',
        targetSelector: '[data-tour="lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 's1-criteria',
        eyebrow: 'Clear Step 1 Goals',
        title: 'How to Pass Step 1 (3 Bite-Sized Goals)',
        body: 'Before you touch the microphone, this live criteria bar shows the exact three mini-goals needed to master Step 1 so there is zero guesswork.',
        highlights: [
          '3 Live Requirement Chips: Complete Spot the Slip, Speak at least 5 seconds & Speak at least 8 words',
          'Red -> Orange -> Dark Green Bar: fills up and shifts color live as each chip flips to ✓',
          'Instant Mastery Badge: turns emerald green automatically once all three chips are satisfied',
        ],
        urduBody:
          'یہ بار آپ کو پہلا مرحلہ پاس کرنے کے تین واضح اہداف دکھاتی ہے: غلطی پکڑیں، کم از کم 5 سیکنڈ بولیں، اور کم از کم 8 الفاظ ادا کریں۔',
        tryItHint:
          'Keep an eye on these 3 goal chips — they will flip emerald green as soon as you complete each part.',
        targetSelector: '[data-tour="step1-pass-criteria"]',
        fallbackSelector: '[aria-label="Step mastery criteria"]',
      },
      {
        id: 's1-briefing',
        eyebrow: 'Real-World Context',
        title: 'Mission Briefing, Why This Matters & Real-Life Role Tiles',
        body: 'Picture the real school or everyday situation before you speak so your sentences sound purposeful instead of memorized.',
        highlights: [
          'Why This Matters Drawer: tap to read how this speaking skill helps in real classrooms and interviews',
          'Nastaliq Urdu Overview: toggled live from the top bar (Urdu: ON) for instant clarity',
          'Setting · Your Role · Goal Tiles: anchor who you are talking to and what you want to express',
        ],
        urduBody:
          'بولنے سے پہلے ماحول، اپنا کردار اور مقصد پڑھیں، اور چاہیں تو Why this matters کھول کر اس سبق کی عملی اہمیت دیکھیں۔',
        tryItHint:
          'Try clicking Why this matters on this card to preview how the lesson applies to real conversations.',
        targetSelector: '[data-tour="step1-mission-briefing"]',
        fallbackSelector: '.mission-ticket-card',
      },
      {
        id: 's1-slip',
        eyebrow: 'Whole-Sentence Rewrite Challenge',
        title: 'Spot the Slip: Rewrite the Whole Sentence & Check',
        body: 'Spot the awkward phrasing first, type the complete corrected sentence in the box (or tap Use Slip as Draft to edit the original sentence), and click Check My Fix — you get instant inline celebration and audio practice when right, or a detailed clue popup without spoilers when a slip remains.',
        highlights: [
          'Type the full corrected sentence (or tap Use Slip as Draft to load and edit the awkward sentence)',
          'Click Check My Fix: a clean rewrite unlocks inline emerald feedback, Hear Natural Fix & Repeat Fix — checking off Goal 1!',
          'If a slip remains or the draft is incomplete, a no-spoiler diagnostic popup highlights where to look and lets you edit right away',
        ],
        urduBody:
          'پہلے غلط جملہ غور سے پڑھیں، پھر پورا درست جملہ خود لکھیں (یا Use Slip as Draft دبا کر اصل جملے میں ترمیم کریں) اور Check My Fix پر کلک کریں۔ درست جواب پر کارڈ کے اندر ہی شاباش اور آڈیو مشق کھل جاتی ہے، جبکہ غلطی باقی رہنے پر بغیر جواب بتائے واضح اشاروں والا ڈائیلاگ کھلتا ہے۔',
        tryItHint:
          'Tap Use Slip as Draft or type the full corrected sentence right here, then click Check My Fix to unlock Hear Natural Fix and Repeat Fix.',
        targetSelector: '[data-tour="step1-spot-slip"]',
        fallbackSelector: '[data-tour="step1-mission-briefing"]',
      },
      {
        id: 's1-warmup',
        eyebrow: 'Verified Voice Warm-Up',
        title: 'Quick 15-Second Spoken Warm-Up (+10 Fluency XP)',
        body: 'Speak 1–2 relaxed full sentences aloud right here to wake up your speaking voice and earn your first +10 Fluency XP for this lesson.',
        highlights: [
          'Read the italic speaking prompt, then click Record 15-Sec Warm-Up and watch the 16-bar live voice meter',
          'Click Finish & Verify Warm-Up after 1–2 clear sentences (at least 5 seconds & 8 words)',
          'Review "What we heard" below the mic and use Try Warm-Up Again freely anytime',
        ],
        urduBody:
          'Record 15-Sec Warm-Up دبا کر 1 سے 2 واضح جملے بولیں، پھر Finish & Verify Warm-Up پر کلک کر کے اپنا ٹرانسکرپٹ دیکھیں اور +10 XP کمائیں۔',
        tryItHint:
          'Click Record 15-Sec Warm-Up when ready — even 6–8 clear seconds is enough to pass Step 1!',
        targetSelector: '[data-tour="step1-warmup-stage"]',
        fallbackSelector: '.voice-coach-stage',
      },
    ],
  },

  'lesson-step-2': {
    routeKey: 'lesson-step-2',
    tourTitle: 'Step 2 · Concept & Model Examples Guide',
    tourBadge: 'Step 2 · Concept & Examples',
    steps: [
      {
        id: 's2-criteria',
        eyebrow: 'Step 2 Mastery Rule',
        title: 'How to Pass Step 2 (Listen or Repeat Any 2 Models)',
        body: 'Master Step 2 effortlessly by listening to or repeating any 2 stressed words, connected phrases, model sentences, or dialogue turns — or playing the full Karaoke Dialogue in Tab 4.',
        highlights: [
          '2 Listens or Spoken Repeats Pass Automatically: works across stressed words, model sentences, and dialogue turns',
          'Instant Diagnostic Feedback: repeating any word or whole sentence highlights missed or close words right away',
          'Silent Lab PC Fallback: tick "My lab PC has no speakers" above Previous/Next Beat from any tab if needed',
        ],
        urduBody:
          'دوسرا مرحلہ مکمل کرنے کے لیے کسی بھی 2 الفاظ، ماڈل جملوں یا مکالمے کی لائنوں کو سنیں یا دہرائیں؛ اگر کمپیوٹر میں اسپیکر نہ ہوں تو نیچے دیا گیا آپشن منتخب کریں۔',
        tryItHint:
          'Listen to or say 2 words or model sentences and watch this Step 2 Pass Criteria bar turn dark green.',
        targetSelector: '[data-tour="step2-pass-criteria"]',
        fallbackSelector: '[aria-label="Step mastery criteria"]',
      },
      {
        id: 's2-beats',
        eyebrow: 'Phonology-First 4-Tab Flow',
        title: '4 Phonology-First Concept Tabs (Words -> Sentences -> Dialogue)',
        body: 'Step 2 builds your speaking confidence from small to big: each tab turns green ✓ only when 100% of the tasks inside it are completed across stressed words, model sentences, slip fixes, and dialogue turns.',
        highlights: [
          '1. Stress & Pronunciation -> 2. Rule & Model Voices: verify every stressed word, linking chunk, rule example, and model sentence to turn each tab green ✓',
          '3. Common Speaking Slips: rewrite every awkward sentence in full (100% solved) for instant inline verification or no-spoiler coaching clues',
          '4. Karaoke Dialogue: hear both speakers back-to-back and repeat every dialogue turn to complete the tab',
        ],
        urduBody:
          'دوسرا مرحلہ آواز سے جملے کی ترتیب میں چلتا ہے اور ہر ٹیب صرف اس وقت سبز ✓ ہوتا ہے جب اس کی 100 فیصد مشقیں مکمل ہوں: 1. Stress & Pronunciation، 2. Rule & Model Voices، 3. Common Speaking Slips اور 4. Karaoke Dialogue۔',
        tryItHint:
          'Complete 100% of the items in Tab 1 (1. Stress & Pronunciation), then move through Tabs 2, 3, and 4 until every tab shows a green ✓.',
        targetSelector: '[data-tour="step2-beat-tabs"]',
        fallbackSelector: '[data-tour="step2-stress-spotlight"]',
      },
      {
        id: 's2-stress-words',
        eyebrow: 'Beat 1 · Key Stressed Words',
        title: 'Stress & Pronunciation Spotlight (Listen & Say Word)',
        body: 'Start by mastering the tricky stressed words for this lesson — check the CAPS syllable beat and IPA guide, hear 0.85x Slow or 1.0x Natural audio, and click Say Word for instant pronunciation feedback.',
        highlights: [
          'CAPS Stress Guide & IPA: spot which syllable carries the strongest beat at a single glance',
          '0.85x Slow vs. 1.0x Natural: listen at a calm pace first, then at natural conversation speed',
          'Say Word Mic Check: record the word and get instant coaching if a syllable needs a second try',
        ],
        urduBody:
          'سب سے پہلے سبق کے اہم الفاظ پر زور (CAPS) اور IPA دیکھیں، 0.85x Slow یا 1.0x Natural آواز سنیں، اور Say Word دبا کر فوری تلفظ کی جانچ کریں۔',
        tryItHint:
          'Tap 0.85x Slow or 1.0x Natural on a word card here, then click Say Word to check your pronunciation.',
        targetSelector: '[data-tour="step2-stress-spotlight"]',
        fallbackSelector: '.stress-spotlight-grid',
      },
      {
        id: 's2-connected-chunks',
        eyebrow: 'Beat 1 · Natural Rhythm',
        title: 'Connected Speech & Natural Rhythm (2–3 Word Linking Chunks)',
        body: 'Practice smooth 2–3 word phrases right below the word cards using Say Phrase so your words link cleanly together — then switch to Tab 2 (2. Rule & Model Voices) to repeat full model sentences!',
        highlights: [
          'Linking Guides: learn how natural speakers glide smoothly between neighboring words',
          'Say Phrase Practice: record each 2–3 word chunk with immediate spoken clarity feedback',
          'Ready for Tab 2: once chunks feel smooth, open 2. Rule & Model Voices to repeat complete sentences',
        ],
        urduBody:
          'دو سے تین الفاظ کے جڑے ہوئے حصوں کو Say Phrase کے ساتھ روانی سے بولیں، پھر Tab 2 (2. Rule & Model Voices) کھول کر مکمل ماڈل جملے دہرائیں۔',
        tryItHint:
          'Try 0.85x Slow and Say Phrase on a linking chunk, then open Tab 2 (2. Rule & Model Voices) above.',
        targetSelector: '[data-tour="step2-connected-speech"]',
        fallbackSelector: '[data-tour="step2-stress-spotlight"]',
      },
      {
        id: 's2-coach-dock',
        eyebrow: 'Personal Pacing & Urdu Support',
        title: 'SpeakUp Coach Dock: 0.85x Calm Speed & Urdu Hints',
        body: 'Your persistent Coach Dock stays right below every step so you can slow all lesson audio down to 0.85x Calm or open an instant Nastaliq Urdu coach explanation.',
        highlights: [
          '0.85x Calm · 1.0x Natural · 1.15x Fast: adjusts playback speed across every Listen button on the page',
          'Hear Coach Tip: replays a spoken summary of how to succeed on the current step',
          'Show Coach Urdu Hint: opens a step-focused Nastaliq Urdu coaching tip whenever needed',
        ],
        urduBody:
          'اگر انگریزی آواز تیز لگے تو یہاں سے 0.85x Calm منتخب کریں، Hear Coach Tip سنیں، یا Show Coach Urdu Hint کھولیں۔',
        tryItHint:
          'Try clicking 0.85x Calm or Show Coach Urdu Hint on the Coach Dock right now.',
        targetSelector: '[data-tour="lesson-coach-dock"]',
        fallbackSelector: '.coach-dock',
      },
    ],
  },

  'lesson-step-3': {
    routeKey: 'lesson-step-3',
    tourTitle: 'Step 3 · Guided Speaking Rehearsal Guide',
    tourBadge: 'Step 3 · Guided Speaking',
    steps: [
      {
        id: 's3-criteria',
        eyebrow: 'Step 3 Spoken Targets',
        title: 'How to Pass Step 3 (3 Clear Spoken Targets)',
        body: 'Step 3 rewards calm, connected speaking — hit these three transparent targets in one short rehearsal to unlock +20 Fluency XP.',
        highlights: [
          'At Least 12 Seconds of Verified Speech: 2–3 steady sentences easily reach this mark',
          'At Least 20 Spoken Words: full, natural thoughts beat rushed single words',
          'Use At Least 1 Target Lesson Word/Phrase: weaves today’s lesson language into your voice',
        ],
        urduBody:
          'تیسرا مرحلہ پاس کرنے کے تین واضح ہدف ہیں: کم از کم 12 سیکنڈ بولیں، کم از کم 20 الفاظ ادا کریں، اور کم از کم 1 ہدف لفظ استعمال کریں۔',
        tryItHint:
          'Review these 3 targets first so you know exactly how to turn the whole bar dark green.',
        targetSelector: '[data-tour="step3-pass-criteria"]',
        fallbackSelector: '[aria-label="Step mastery criteria"]',
      },
      {
        id: 's3-cues',
        eyebrow: 'Confidence Warm-Up Tab',
        title: 'Speaking Frame vs. Echo & Shadow Lines Warm-Up Tab',
        body: 'Feeling unsure before recording? Flip to Echo & Shadow Lines first to listen at 0.85x or 1.0x speed and click Repeat Line to verify your full-sentence delivery before starting the 30-second rehearsal.',
        highlights: [
          'Echo & Shadow Lines Tab: listen at 0.85x or 1.0x and click Repeat Line to check full-sentence delivery automatically',
          'Speaking Frame & Target Words Tab: combines your prompt, Hear Starter / Repeat Starter, 3-step outline, and keyword radar',
          'Switch freely between tabs before pressing Start 30-Second Rehearsal',
        ],
        urduBody:
          'اگر بولنے سے پہلے جھجک محسوس ہو تو پہلے Echo & Shadow Lines ٹیب میں 0.85x یا 1.0x آواز سنیں اور Repeat Line دبا کر پورا جملہ جانچ لیں، پھر 30 سیکنڈ کی مشق شروع کریں۔',
        tryItHint:
          'Try opening Echo & Shadow Lines to listen and test Repeat Line on a shadow sentence before you record.',
        targetSelector: '[data-tour="step3-cue-tabs"]',
        fallbackSelector: '[data-tour="step3-starter-frame"]',
      },
      {
        id: 's3-frame',
        eyebrow: 'Never Freeze Mid-Sentence',
        title: 'Rehearsal Prompt, Hear & Repeat Starter & 3-Step Frame',
        body: 'This left coaching card lets you hear and repeat the Sentence Starter (and optional thinking-time phrases) with instant feedback, plus follow a numbered 1 -> 2 -> 3 blueprint during your 30-second rehearsal.',
        highlights: [
          'Hear Starter & Repeat Starter: listen to the opening line and test saying the full sentence aloud before rehearsing',
          '3-Step Speaking Frame (1 -> 2 -> 3): glance down each numbered cue while speaking so your thoughts never stall',
          'Repair Phrases: hear and repeat quick thinking-time phrases whenever you need a calm pause',
        ],
        urduBody:
          'یہاں آپ کا مشقی موضوع، Hear Starter اور Repeat Starter کے ذریعے ابتدائی جملے کی فوری جانچ، اور تین نکاتی بولنے کا فریم دیا گیا ہے تاکہ 30 سیکنڈ کی مشق میں تسلسل نہ ٹوٹے۔',
        tryItHint:
          'Click Hear Starter and try Repeat Starter right now to lock in your opening sentence before recording.',
        targetSelector: '[data-tour="step3-starter-frame"]',
        fallbackSelector: '.mission-ticket-card',
      },
      {
        id: 's3-keywords',
        eyebrow: 'Live Keyword Radar',
        title: 'Live-Lighting Target Words Radar',
        body: 'Pick one or two target words from these chips before you start recording — the moment SpeakUp verifies them in your transcript, they light up emerald green!',
        highlights: [
          'Choose 1–2 Favorite Words Ahead of Time so they sit ready at the tip of your tongue',
          'Automatic Emerald ✓ Glow: every target word heard in your voice lights up green on verification',
          'Hitting just 1 target word satisfies Step 3’s vocabulary target immediately',
        ],
        urduBody:
          'ریکارڈنگ سے پہلے ان ہدف الفاظ میں سے 1 یا 2 الفاظ ذہن میں رکھیں — جیسے ہی آپ انہیں بولیں گے، وہ خود بخود سبز ہو جائیں گے۔',
        tryItHint:
          'Pick 1 or 2 target word chips here right now and plan how to drop them into your answer.',
        targetSelector: '[data-tour="step3-target-words"]',
        fallbackSelector: '[data-tour="step3-starter-frame"]',
      },
      {
        id: 's3-stage',
        eyebrow: '30-Second Rehearsal Mic',
        title: '30-Second Voice Rehearsal, Self-Compare & +20 XP',
        body: 'Press record, follow the 3-step frame for 2–3 calm sentences, and click Finish & Verify Rehearsal — then tap Play My Rehearsal or Compare (Coach → Me) to hear your voice side-by-side with the Coach starter.',
        highlights: [
          '00:30 Circular Countdown Ring: finish early anytime once you speak 2–3 clear sentences (12s+ is plenty)',
          'Play My Rehearsal & Compare (Coach → Me): hear your in-memory recording right beside the Coach starter (auto-cleared on sign-out)',
          'Verified Transcript & Unlimited Retries: check what was heard, earn +20 XP, and retry freely',
        ],
        urduBody:
          'Start 30-Second Rehearsal دبا کر 2 سے 3 پراعتماد جملے بولیں، Finish & Verify Rehearsal پر کلک کر کے +20 XP کمائیں، اور Play My Rehearsal یا Compare (Coach → Me) سے اپنی آواز کا کوچ سے موازنہ کریں۔',
        tryItHint:
          'Click Start 30-Second Rehearsal when ready, then try Play My Rehearsal or Compare (Coach → Me) after verifying.',
        targetSelector: '[data-tour="step3-rehearsal-stage"]',
        fallbackSelector: '.voice-coach-stage',
      },
    ],
  },

  'lesson-step-4-grammar': {
    routeKey: 'lesson-step-4-grammar',
    tourTitle: 'Step 4 · Grammar Practice Complete Guide',
    tourBadge: 'Step 4 · Grammar Practice',
    steps: [
      {
        id: 's4g-tabs',
        eyebrow: 'Two Parts to Step 4',
        title: 'Two Parts to Master Step 4: Grammar + Writing',
        body: 'Step 4 locks in both accuracy and expression through two quick tabs at the top right — each earns its own green checkmark, and passing both completes Step 4.',
        highlights: [
          'Grammar Tab (≥ 80%): solve the lesson’s sentence puzzles and read instant explanations',
          'Writing Tab (40–120w, ≥ 70%): write a short paragraph using at least 2 target keywords',
          'Live Tab Checkmarks (✓): see immediately which half is passed and which half remains',
        ],
        urduBody:
          'چوتھے مرحلے کے دو حصے ہیں: گرامر (80% یا زیادہ) اور لکھائی (40 تا 120 الفاظ، 70% یا زیادہ)۔ دونوں پر ✓ آتے ہی چوتھا مرحلہ مکمل ہو جاتا ہے۔',
        tryItHint:
          'Finish Grammar here first, then switch to the Writing tab right next to it (with its own guided tour!).',
        targetSelector: '[data-tour="step4-mode-tabs"]',
        fallbackSelector: '[aria-label="Grammar or Writing Tab"]',
      },
      {
        id: 's4g-criteria',
        eyebrow: 'Grammar Pass Target',
        title: 'Grammar Mastery Target (Score ≥ 80%)',
        body: 'Score 80% or higher (for example, 4 out of 5 questions correct) to turn the Grammar mastery bar emerald green and check off the Grammar tab.',
        highlights: [
          'Transparent 80% Threshold: clearly displays your current correct score out of total questions',
          'Zero-Penalty Retries: missing a question never locks you out — fix only missed items',
          'Turns Dark Emerald Green as soon as your checked score reaches 80%+',
        ],
        urduBody:
          'گرامر کا حصہ پاس کرنے کے لیے 80% یا زیادہ اسکور درکار ہے (مثلاً 5 میں سے کم از کم 4 درست جواب) تاکہ یہ بار سبز ہو جائے۔',
        tryItHint:
          'Watch this bar update immediately after you click Check My Answers below.',
        targetSelector: '[data-tour="step4-grammar-criteria"]',
        fallbackSelector: '[aria-label="Step mastery criteria"]',
      },
      {
        id: 's4g-layout',
        eyebrow: 'Full Sheet Default & Deck Mode',
        title: 'Full Sheet (Default) vs. Card Deck & Q1–Q5 Pills',
        body: 'Full Sheet opens by default so you can scan and answer every grammar puzzle on one clean page — or flip to Card Deck anytime for one-card-at-a-time focus.',
        highlights: [
          'Full Sheet (Default): view and answer all questions together without extra clicking',
          'Card Deck Mode: isolate one puzzle at a time with automatic jump to the next unanswered card',
          'Q1–Q5 Status Pills: mark answered dots, emerald ✓ correct answers, and crimson ! items to fix',
        ],
        urduBody:
          'Full Sheet پہلے سے کھلا ہوتا ہے تاکہ تمام سوالات ایک ہی صفحے پر نظر آئیں؛ اگر ایک وقت میں ایک سوال حل کرنا ہو تو Card Deck چنیں یا Q1–Q5 بٹن دبائیں۔',
        tryItHint:
          'Notice Full Sheet is already selected by default — click Card Deck anytime if you prefer single-card focus.',
        targetSelector: '[data-tour="step4-layout-toolbar"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 's4g-questions',
        eyebrow: 'Interactive Sentence Puzzles',
        title: 'Word-Tile Sentence Puzzles & Instant Explanations',
        body: 'Tap option tile A, B, or C on each sentence puzzle to snap the natural English phrasing right into the blank slot and check your instinct.',
        highlights: [
          'Live Sentence Blank Preview: your chosen option fills directly into the sentence so you can read it naturally',
          'Category Badges: shows whether each item tests Verb Tense, Connector, Structure, or Spot the Error',
          'Instant "Why:" Coaching Notes: explain every answer right below the card after you check',
        ],
        urduBody:
          'ہر سوال میں A، B یا C ٹائل پر کلک کر کے خالی جگہ پُر کریں اور جملہ مکمل پڑھیں؛ جانچ کے بعد ہر کارڈ کے نیچے "Why:" وضاحت بھی ملتی ہے۔',
        tryItHint:
          'Tap an option tile on Q1 right now and watch it snap directly into the sentence blank.',
        targetSelector: '[data-tour="step4-grammar-questions"]',
        fallbackSelector: '.puzzle-deck-body',
      },
      {
        id: 's4g-footer',
        eyebrow: 'Smart Check & Retry Missed',
        title: 'Check My Answers, Smart Retry Missed & Switch to Writing ->',
        body: 'Submit your sheet with one click — if any items miss the mark, Retry Missed Questions locks your correct answers in green so you only redo what needs fixing.',
        highlights: [
          'Check My Answers: grades your sheet immediately and updates your Mastery Criteria bar',
          'Smart Retry Missed Questions: keeps every correct answer locked green so you fix only missed ones',
          'Switch to Writing ->: jumps straight into the Guided Writing pad and opens the Writing guide',
        ],
        urduBody:
          'جوابات منتخب کرنے کے بعد Check My Answers دبائیں؛ غلطی کی صورت میں Retry Missed Questions صرف غلط سوالات دوبارہ حل کرواتا ہے، پھر Switch to Writing دبائیں۔',
        tryItHint:
          'After answering all questions, click Check My Answers here — then tap Switch to Writing ->.',
        targetSelector: '[data-tour="step4-grammar-footer"]',
        fallbackSelector: '.puzzle-footer-actions',
      },
    ],
  },

  'lesson-step-4-writing': {
    routeKey: 'lesson-step-4-writing',
    tourTitle: 'Step 4 · Guided Writing Studio Guide',
    tourBadge: 'Step 4 · Guided Writing',
    steps: [
      {
        id: 's4w-criteria',
        eyebrow: 'Clear Writing Rubric',
        title: 'Writing Pass Criteria (40–120 Words · ≥ 2 Keywords · ≥ 70%)',
        body: 'Know the exact writing targets up front before you type a single word so your short paragraph passes smoothly on the first or second check.',
        highlights: [
          '40–120 Words: a crisp 3–5 sentence paragraph is the exact sweet spot',
          'At Least 2 Target Keywords: weave today’s lesson vocabulary naturally into your sentences',
          'Coach Rubric Score ≥ 70%: evaluates clarity, tense accuracy, and prompt focus',
        ],
        urduBody:
          'لکھائی کا حصہ پاس کرنے کے تین واضح معیار ہیں: 40 سے 120 الفاظ لکھیں، کم از کم 2 ہدف الفاظ شامل کریں، اور کوچ اسکور 70% یا زیادہ حاصل کریں۔',
        tryItHint:
          'Check these 3 target pills — the word-count and keyword chips turn green live while you type!',
        targetSelector: '[data-tour="step4-writing-criteria"]',
        fallbackSelector: '[aria-label="Step mastery criteria"]',
      },
      {
        id: 's4w-sidebar',
        eyebrow: 'Live Writing Coach Rail',
        title: 'Color-Graded Word Gauge, Live Green Target Keywords & Sample Peek',
        body: 'This left coaching panel tracks your paragraph live as you write — showing your word gauge climb, lighting up used keywords, and offering an optional model peek.',
        highlights: [
          'Word Gauge (0 / 40–120w): shifts from Red -> Orange -> Light Green -> Dark Green as you write',
          'Live Target Keywords: each chip lights up emerald green (✓) the second you type that word',
          'Peek at Model Sample & Checklist: view an inspiration example and tick off quality checks before submitting',
        ],
        urduBody:
          'بائیں پینل میں ورڈ گیج لائیو بڑھتا ہے، استعمال شدہ ہدف الفاظ فوراً سبز ہو جاتے ہیں، اور آپ ماڈل مثال یا چیک لسٹ بھی دیکھ سکتے ہیں۔',
        tryItHint:
          'Try clicking Peek at Model Sample here if you want to see how a strong 3–5 sentence answer looks.',
        targetSelector: '[data-tour="step4-writing-sidebar"]',
        fallbackSelector: '.writing-studio-sidebar',
      },
      {
        id: 's4w-editor',
        eyebrow: 'Auto-Saving Writing Pad',
        title: 'Auto-Saving Writing Pad',
        body: 'Draft a relaxed 3–5 sentence paragraph in your own words — SpeakUp auto-saves as you type so a school Wi-Fi hiccup never wipes your work.',
        highlights: [
          'Continuous Auto-Save: protects your draft automatically after every pause in typing',
          'Shared Lab Privacy: signing out wipes local device drafts so the next classmate starts fresh',
          'Write Naturally: focus on clear, complete sentences using today’s speaking pattern',
        ],
        urduBody:
          'یہاں 3 سے 5 سادہ اور واضح جملوں کا پیراگراف لکھیں؛ آپ کی تحریر خود بخود محفوظ ہوتی رہتی ہے اور سائن آؤٹ پر کمپیوٹر سے صاف ہو جاتی ہے۔',
        tryItHint:
          'Click inside the writing box and type your first sentence — watch the Word Gauge respond live.',
        targetSelector: '[data-tour="step4-writing-editor"]',
        fallbackSelector: '#lessonWritingInput',
      },
      {
        id: 's4w-actions',
        eyebrow: 'Instant Rubric Coaching',
        title: 'Check My Writing, Coach Rubric Feedback & Revision Steps',
        body: 'Use the bottom action strip to save your draft, test grading with Try Sample Text, or run Check My Writing for instant coaching and revision steps.',
        highlights: [
          'Save Draft & Try Sample Text: save manually anytime or load a sample to see how evaluation works',
          'Check My Writing: returns a 0–100 score, encouraging notes, tense tips & matched vocabulary badges',
          'Actionable Revision Steps: if under 70%, follow the quick bullet tips and re-check to unlock Step 5',
        ],
        urduBody:
          'تحریر مکمل کر کے Check My Writing دبائیں تاکہ فوری اسکور اور بہتری کے مشورے ملیں؛ آپ Save Draft یا Try Sample Text بھی استعمال کر سکتے ہیں۔',
        tryItHint:
          'Once you hit 40+ words and 2+ green keywords, click Check My Writing to master Step 4.',
        targetSelector: '[data-tour="step4-writing-actions"]',
        fallbackSelector: '.writing-studio-editor',
      },
    ],
  },

  'lesson-step-5': {
    routeKey: 'lesson-step-5',
    tourTitle: 'Step 5 · Summary & Speaking Studio Handoff Guide',
    tourBadge: 'Step 5 · Summary & Speaking',
    steps: [
      {
        id: 's5-milestone',
        eyebrow: 'Lesson Milestone Banner',
        title: '+50 Fluency XP Milestone Banner (or 1-Click Step Jump-Backs)',
        body: 'Step 5 celebrates your lesson mastery automatically when Steps 1–4 are complete — or gives you instant jump-back buttons if you previewed ahead early.',
        highlights: [
          '+50 Fluency XP Milestone: awarded automatically the moment Steps 1–4 are all green',
          '1-Click Go to Step X -> Buttons: if any beat is still pending, jump straight back without hunting',
          'Live XP Sync: your Topbar Fluency XP and Unit Progress ring update immediately',
        ],
        urduBody:
          'پہلے چار مراحل مکمل ہونے پر یہاں خود بخود +50 Fluency XP سنگ میل مل جاتا ہے، ورنہ باقی مراحل پر فوراً جانے کے لیے بٹن نظر آتے ہیں۔',
        tryItHint:
          'Check this banner — if any earlier step is listed, tap Go to Step X -> to claim your +50 XP.',
        targetSelector: '[data-tour="step5-milestone-banner"]',
        fallbackSelector: '.summary-launchpad',
      },
      {
        id: 's5-studio',
        eyebrow: 'Live Speaking Handoff',
        title: 'Open AI Speaking Studio (Live Conversation on This Lesson!)',
        body: 'Turn what you just rehearsed into real spoken confidence — this button launches the Speaking Studio pre-loaded with this exact lesson’s topic and target phrases.',
        highlights: [
          'Pre-Loaded Lesson Topic: your AI Coach opens a live back-and-forth chat tuned to this lesson',
          'Solo 1-on-1 or 2-Up Classmate Partner: practice alone or switch to 4-round co-op with a lab partner',
          '6-Skill Fluency Radar: unlock detailed pronunciation, grammar & sentence upgrade cards after Turn 1',
        ],
        urduBody:
          'Open AI Speaking Studio پر کلک کرتے ہی اسی سبق کا موضوع لائیو گفتگو میں کھل جاتا ہے جہاں آپ اے آئی کوچ یا ہم جماعت پارٹنر کے ساتھ بول سکتے ہیں۔',
        tryItHint:
          'Click Open AI Speaking Studio right here whenever you are ready for a live voice conversation.',
        targetSelector: '[data-tour="step5-studio-handoff"]',
        fallbackSelector: '.summary-studio-handoff',
      },
      {
        id: 's5-metrics',
        eyebrow: 'Live Progress Snapshot',
        title: 'Live Lesson Snapshot (Steps Completed, Speaking Today, Next Step)',
        body: 'See your lesson completion tally and verified speaking minutes earned today at one clean glance before choosing your next move.',
        highlights: [
          'Steps Completed (out of 5): confirms full 5 / 5 mastery once Steps 1–4 and the milestone are done',
          'Speaking Today (min): tracks your real verified voice minutes across lessons and studios today',
          'Next Step Indicator: keeps your momentum pointing straight into live AI Speaking Studio practice',
        ],
        urduBody:
          'یہ تین کارڈز آپ کے مکمل شدہ مراحل (5 میں سے)، آج کی تصدیق شدہ اسپیکنگ منٹس، اور اگلے بہترین قدم کا فوری خلاصہ دکھاتے ہیں۔',
        tryItHint:
          'Check your Steps Completed count here — 5 / 5 means this lesson is completely mastered!',
        targetSelector: '[data-tour="step5-metrics-grid"]',
        fallbackSelector: '.summary-launchpad',
      },
      {
        id: 's5-next',
        eyebrow: 'Keep Your Momentum',
        title: 'Continue Your Learning Hub (Next Lesson, Vocab Deck, Skill Gym, Today)',
        body: 'Choose how to build on this lesson right from this four-tile launch strip — move directly to the next lesson or reinforce unit vocabulary and drills.',
        highlights: [
          'Next Lesson or Unit Quest Hub: advance smoothly along the connected unit lesson arc',
          'Unit Vocabulary Deck & Unit Skill Gym: drill 3D pronunciation cards or extra 5-question grammar puzzles',
          'Back to Today’s Studio: return to your daily dashboard with this unit still focused',
        ],
        urduBody:
          'یہاں سے آپ فوراً اگلے سبق، یونٹ وکیبلری ڈیک، اسکل جم، یا واپس Today’s Studio پر جا کر اپنی سیکھنے کی رفتار برقرار رکھ سکتے ہیں۔',
        tryItHint:
          'Pick any of these 4 launch tiles to continue your learning journey right away.',
        targetSelector: '[data-tour="step5-next-steps"]',
        fallbackSelector: '.summary-next-steps-strip',
      },
    ],
  },

  'speaking-studio': {
    routeKey: 'speaking-studio',
    tourTitle: '1-on-1 AI Speaking Studio Guide',
    tourBadge: 'Speaking Studio',
    steps: [
      {
        id: 'studio-mode',
        eyebrow: 'Solo or Co-Op Lab Mode',
        title: 'Switch Between 1-on-1 AI Coach & 2-Up Partner Lab',
        body: 'Practice solo in natural back-and-forth AI dialogue, or switch to 2-Up Partner Lab when two classmates share one school workstation.',
        highlights: [
          '1-on-1 AI Coach: real-time back-and-forth voice conversation with follow-up questions',
          '2-Up Partner Lab: dedicated 4-round side-by-side co-op arena for two classmates at one PC',
          'Switching modes keeps your chosen topic loaded and automatically opens the matching tour',
        ],
        urduBody:
          'اکیلے گفتگو کے لیے 1-on-1 اے آئی کوچ چنیں، یا ایک کمپیوٹر پر ساتھی کے ساتھ باری باری بولنے کے لیے 2-Up پارٹنر لیب منتخب کریں۔',
        tryItHint:
          'Switch between 1-on-1 AI Coach and 2-Up Partner Lab here anytime.',
        targetSelector: '[data-tour="studio-mode-switch"]',
        fallbackSelector: '[aria-label="Speaking Studio Mode"]',
      },
      {
        id: 'studio-audio',
        eyebrow: 'Headset & Pacing Controls',
        title: 'Test Mic & Speakers + Set 0.85x Calm Coach',
        body: 'Verify your lab headset before speaking and tune the AI Coach voice speed so every question is effortless to follow.',
        highlights: [
          'Mic & Speakers Check: 10-second workstation check confirms audio input and shows ✓ Mic Ready',
          '3 Coach Speeds: switch between 0.85x Calm, 1.0x Natural, and 1.15x Energetic anytime',
          'Live Verified Timer: tracks real spoken seconds verified in this session',
        ],
        urduBody:
          'اسکول لیب میں بولنے سے پہلے Mic & Speakers چیک کریں اور اگر آواز آہستہ سننی ہو تو 0.85x رفتار منتخب کریں۔',
        tryItHint:
          'Click Mic & Speakers Check right here if this is your first turn at this computer.',
        targetSelector: '[data-tour="studio-audio-controls"]',
        fallbackSelector: '.studio-top-hud-right',
      },
      {
        id: 'studio-topic-hints',
        eyebrow: 'Mission & Starter Cues',
        title: 'Choose Your Topic, Mic Mode & Practice Cue Chips',
        body: 'Use the left cue deck to pick a curated topic before Turn 1, set Click vs. Hold to Speak, or warm up on starter cues with Hear Cue and Practice Cue mic feedback before taking your live turn.',
        highlights: [
          'Topic Switcher: pick from stage-curated school topics before your first spoken turn',
          'Hear Cue & Practice Cue: listen to any starter cue and rehearse it aloud with instant spoken feedback',
          'Lab Mic Controls: choose Click to Speak or Hold to Speak for noisy computer labs',
        ],
        urduBody:
          'بائیں پینل سے موضوع بدلیں، شور والی لیب کے لیے Hold to Speak چنیں، یا لائیو باری سے پہلے Hear Cue اور Practice Cue کے ذریعے ابتدائی جملے کی مشق کریں۔',
        tryItHint:
          'Try Hear Cue and Practice Cue on a starter chip on the left before pressing the main microphone.',
        targetSelector: '.studio-context-rail',
        fallbackSelector: '[data-tour="studio-stage"]',
      },
      {
        id: 'studio-mic',
        eyebrow: 'Natural Voice Turns',
        title: 'Click or Hold to Speak Naturally (+20 XP)',
        body: 'Speak 2–4 relaxed sentences into your headset; SpeakUp transcribes your verified voice, replies warmly, and lets you replay your own audio.',
        highlights: [
          'Press once to start recording and again to stop (or hold in Hold to Speak mode)',
          'Live transcript appends to the conversation stream with a Play your recorded voice button',
          'Wi-Fi Resilience: if school Wi-Fi blips, your recording is preserved for 1-click retry',
        ],
        urduBody:
          'مائیکروفون بٹن دبا کر قدرتی انداز میں دو سے چار جملے بولیں۔ SpeakUp آپ کی آواز سن کر حوصلہ افزا جواب دے گا۔',
        tryItHint:
          'Click the microphone button when ready — you can replay your own voice after every turn.',
        targetSelector: '.studio-mic-btn',
        fallbackSelector: '[data-tour="studio-stage"]',
      },
      {
        id: 'studio-feedback',
        eyebrow: '6-Skill Fluency Radar',
        title: 'Unlock Your 6-Skill Feedback After 1+ Turns',
        body: 'Even a single spoken turn unlocks your personalized 6-Skill Fluency Radar report with clear sentence upgrades and bonus retry XP.',
        highlights: [
          'Unlocks immediately after Turn 1 — aim for 2–4 turns for the richest rubric insights',
          'Evaluates Clarity, Grammar, Vocabulary, Sentence Structure, Fluency & Staying on Topic',
          'Includes Voice-Duel retry cards so you can say upgraded sentences aloud for bonus XP',
        ],
        urduBody:
          'صرف ایک باری بولنے کے بعد ہی آپ View Feedback دبا کر اپنی چھ مہارتوں کی تفصیلی رپورٹ اور بہتری کے مشورے دیکھ سکتے ہیں۔',
        tryItHint:
          'After finishing at least one spoken turn, tap View Feedback at the bottom dock.',
        targetSelector: '[data-tour="studio-stage"]',
        fallbackSelector: '.studio-shell-stack',
      },
    ],
  },

  'speaking-partner': {
    routeKey: 'speaking-partner',
    tourTitle: '2-Up Classmate Partner Co-Op Guide',
    tourBadge: '2-Up Partner Lab',
    steps: [
      {
        id: 'partner-header',
        eyebrow: 'Side-by-Side Co-Op Lab',
        title: 'Welcome to 2-Up Classmate Partner Co-Op!',
        body: 'Turn one shared school computer into a lively two-student speaking arena where classmates listen closely and build on each other’s ideas.',
        highlights: [
          'Designed for 2 classmates sitting side-by-side at 1 school computer or laptop',
          'Shared speaking prompt keeps both students focused on one collaborative topic',
          'Live counter tracks 0 / 4 verified spoken rounds toward your Co-Op Trophy',
        ],
        urduBody:
          'یہ کوآپ موڈ خاص طور پر دو ہم جماعتوں کے لیے بنایا گیا ہے جو ایک کمپیوٹر پر ساتھ بیٹھ کر چار منظم راؤنڈز میں انگریزی گفتگو کرتے ہیں۔',
        tryItHint:
          'Read the shared topic prompt together here before entering both classmate names.',
        targetSelector: '[data-tour="partner-arena-header"]',
        fallbackSelector: '.partner-arena-banner',
      },
      {
        id: 'partner-names',
        eyebrow: 'Personalize Both Seats',
        title: 'Enter Student 1 & Student 2 Names First',
        body: 'Type both classmates’ first names into these badges so SpeakUp calls out whose turn it is on every round and transcript card.',
        highlights: [
          'Type both classmates’ names right inside these two badges',
          'Every round pill, microphone button, and verified transcript updates with your names live',
          'Names and round progress stay preserved if you peek at 1-on-1 AI Coach mode',
        ],
        urduBody:
          'ان دونوں خانوں میں Student 1 اور Student 2 کے نام درج کریں تاکہ ہر راؤنڈ اور مائیک بٹن پر درست نام دکھائی دے۔',
        tryItHint:
          'Click inside Student 1 and Student 2 right now to enter both classmates’ names.',
        targetSelector: '[data-tour="partner-name-inputs"]',
        fallbackSelector: '.partner-name-pills',
      },
      {
        id: 'partner-rounds',
        eyebrow: '4-Round Turn Structure',
        title: 'The 4-Round Speaking Baton (R1 → R4)',
        body: 'Every co-op session guides both classmates through four alternating rounds so neither student runs out of things to say.',
        highlights: [
          'R1 (Student 1): Open the topic with your main idea in 2–3 clear sentences',
          'R2 (Student 2): Paraphrase one point from Student 1 and ask a polite Why or How question',
          'R3 (Student 1) & R4 (Student 2): Share a concrete example, then summarize both views together',
        ],
        urduBody:
          'چار راؤنڈز دونوں ساتھیوں کو ترتیب سے موقع دیتے ہیں: راؤنڈ 1 آغاز، راؤنڈ 2 سوال، راؤنڈ 3 مثال، اور راؤنڈ 4 مشترکہ خلاصہ۔',
        tryItHint:
          'You can also click any R1–R4 pill here to review or jump directly to a specific round.',
        targetSelector: '[data-tour="partner-rounds-strip"]',
        fallbackSelector: '.partner-rounds-strip',
      },
      {
        id: 'partner-baton',
        eyebrow: 'Holds the Mic Card',
        title: 'Active "Holds the Mic" Card, Practice Starter & Passing the Mic',
        body: 'The highlighted emerald card shows who currently holds the microphone — hear and rehearse the full starter sentence with Hear Starter Example and Practice Starter before pressing Record Round.',
        highlights: [
          'Hear Starter Example & Practice Starter: listen and rehearse the full starter sentence with instant feedback before recording',
          'Click Record Round, speak clearly into the shared headset, and view your verified transcript',
          'Tap Pass Mic to Partner -> so the waiting classmate takes the next round',
        ],
        urduBody:
          'جس کارڈ پر Holds the Mic لکھا ہو وہ طالب علم بولے گا: پہلے Hear Starter Example اور Practice Starter سے مکمل ابتدائی جملہ آزمائیں، پھر Record Round دبائیں اور مکمل ہونے پر Pass Mic to Partner کریں۔',
        tryItHint:
          'Try Hear Starter Example and Practice Starter on the highlighted partner card before pressing Record Round 1.',
        targetSelector: '[data-tour="partner-active-baton"]',
        fallbackSelector: '.partner-baton-card.has-baton',
      },
      {
        id: 'partner-footer',
        eyebrow: 'Co-Op Trophy & Individual Rubric',
        title: '4/4 Co-Op Trophy, Pair Reset & Individual AI Rubric',
        body: 'Finish all four rounds to celebrate together, reset cleanly for the next pair of classmates, or switch into 1-on-1 AI Coach for individual scoring.',
        highlights: [
          'Verify all 4 rounds to unlock the celebratory 4/4 Co-Op Trophy banner',
          'Tap Reset Pair Rounds when a new pair of students sits down at the workstation',
          'Click Continue with 1-on-1 AI Coach to earn your individual 6-Skill Fluency Radar',
        ],
        urduBody:
          'چاروں راؤنڈز مکمل کر کے Co-Op ٹرافی جیتیں، نئی جوڑی کے لیے Reset Pair Rounds دبائیں یا انفرادی رپورٹ کے لیے 1-on-1 کوچ کھولیں۔',
        tryItHint:
          'Use Reset Pair Rounds for a new pair or Continue with 1-on-1 AI Coach when finished.',
        targetSelector: '[data-tour="partner-footer-handoff"]',
        fallbackSelector: '.partner-stage-footer',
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
        eyebrow: 'Spoken Curriculum Words',
        title: 'Filter Across All Open Units Without Losing Your Lesson',
        body: 'Explore high-impact spoken words across all open units across 4 stages without changing your active unit on Today’s Studio.',
        highlights: [
          'Stage-Grouped Unit Picker: focus on one unit’s vocabulary or browse all open units across 4 stages at once',
          'Live Search & Status Filters: filter by All, Needs Practice, or Verified pronunciation',
          'Zero Disruption: drilling words here never resets your active lesson progress',
        ],
        urduBody:
          'یہاں آپ تمام چاروں مراحل کے یونٹس کے اہم الفاظ کی مشق کر سکتے ہیں، اور اس سے آپ کا فعال سبق تبدیل نہیں ہوتا۔',
        tryItHint:
          'Choose any unit from the dropdown to focus on its exact target vocabulary.',
        targetSelector: '[data-tour="vocab-unit-filter"]',
        fallbackSelector: '.game-unit-select-wrap',
      },
      {
        id: 'vocab-view',
        eyebrow: '3 Interactive Study Modes',
        title: 'Switch Between All Cards Grid, Flashcard Deck & Sound & Stress Gym',
        body: 'Start on All Cards Grid to scan meanings, IPA, and Urdu side-by-side, or switch anytime to focused 1-card Flashcard Deck recall and the dedicated Sound & Stress Gym.',
        highlights: [
          'All Cards Grid (Default): skim meanings, IPA guides, and Nastaliq Urdu translations side-by-side with instant audio and voice checks',
          'Flashcard Deck: focused 1-card view with Recall Flip Challenge & ← / → keyboard navigation',
          'Sound & Stress Gym: drill 12 Pakistani minimal pairs and interactive unit syllable-stress beats',
        ],
        urduBody:
          'تمام الفاظ ایک ساتھ دیکھنے کے لیے All Cards Grid، ایک ایک کارڈ پر توجہ کے لیے Flashcard Deck، یا آوازوں اور تال کی مشق کے لیے Sound & Stress Gym منتخب کریں۔',
        tryItHint:
          'Switch between All Cards Grid, Flashcard Deck, and Sound & Stress Gym here anytime.',
        targetSelector: '[data-tour="vocab-view-switcher"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'vocab-deck',
        eyebrow: 'Stress First, Then Whole Sentence',
        title: 'Word Stress Warm-Up, Context Meaning & Repeat Whole Sentence (+5 XP)',
        body: 'Follow the phonology-first card loop: check Word Stress (CAPS beat) and Warm Up Word at the top, read the Urdu meaning and context sentence, then click Repeat Whole Sentence (+5 XP) — partial sentences automatically open a word-by-word diagnostic feedback popup so you can polish and retry right away!',
        highlights: [
          '1. Word Stress & Warm Up Word: check the CAPS syllable beat, hear 0.85x Slow / 1.0x Natural, and test the word first',
          '2. Context Sentence & Repeat Whole Sentence (+5 XP): repeat the full example sentence aloud to verify the word in natural context',
          '3. Instant Diagnostic Popup & Self-Compare: incomplete or slipped sentences open word-by-word coaching with live retry and Coach-vs-You playback',
        ],
        urduBody:
          'پہلے اوپر Word Stress (CAPS) اور Warm Up Word سے لفظ کا تلفظ درست کریں، پھر اردو معنی اور مکمل جملہ پڑھیں، اور Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ بولیں — اگر جملہ ادھورا یا غلط ہو تو فوری فیڈبیک پاپ اپ کھل جاتا ہے!',
        tryItHint:
          'Warm up the stressed word at the top, hear the sentence, then click Repeat Whole Sentence (+5 XP) to verify full-sentence delivery.',
        targetSelector: '[data-tour="vocab-stage"]',
        fallbackSelector: '.vocab-deck-stage',
      },
      {
        id: 'vocab-workout',
        eyebrow: 'Sound & Stress Gym',
        title: 'Pakistani Minimal-Pair Ear Checks, Syllable Tapping & Diagnostic Coaching',
        body: 'Open Sound & Stress Gym to sharpen tricky English sound contrasts and train natural word-stress rhythm across all 24 units, backed by instant word-by-word pronunciation feedback popups.',
        highlights: [
          'Minimal-Pair Ear & Voice (12): test your ear on /v/ vs. /w/, /p/ vs. /f/, Past -ed, and /θ/ vs. /t/, then repeat the full contrast sentence with instant popup coaching',
          'Unit Syllable-Stress Tapper: tap the strongest syllable beat on multi-syllable curriculum words and click Say With Beat (+5 XP)',
          'Side-by-Side Voice Check: compare your contrast sentence or stressed word directly against the Coach voice',
        ],
        urduBody:
          'Sound & Stress Gym میں /v/ بمقابلہ /w/، /p/ بمقابلہ /f/، اور Past -ed کی آوازوں کا فرق سن کر مکمل جملے کی فوری جانچ کریں اور الفاظ کے زور والے حصے پر ٹیپ کر کے بولنے کی مشق کریں۔',
        tryItHint:
          'Open Sound & Stress Gym above and try one Mystery Ear Check, Contrast Sentence, or Syllable-Stress Tap.',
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
        body: 'Skill Gym is your zero-penalty workout room: pick any unit across all open units across 4 stages here to sharpen grammar patterns or paragraph writing.',
        highlights: [
          'All Open Units Ready: choose any unit from Foundation through Advanced to drill right away',
          'Zero-Penalty Star Streak: build accuracy momentum without risking lesson locks',
          'Safe Sandbox: your Today’s Studio active lesson stays completely untouched',
        ],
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
        body: 'Train sentence accuracy with tactile word-tile blanks or strengthen structured paragraphs with live keyword coaching.',
        highlights: [
          'Grammar Pattern Gym: snap crisp word tiles into sentence blanks and review clear explanations',
          'Guided Writing Studio: watch target unit keywords light up emerald green live as you write',
          'Auto-Saving Drafts: your writing draft saves automatically while you polish your ideas',
        ],
        urduBody:
          'گرامر موڈ میں درست الفاظ کے ٹائل چن کر جملے مکمل کریں، اور رائٹنگ موڈ میں اہم الفاظ استعمال کر کے پیراگراف کی لائٹس سبز کریں۔',
        tryItHint:
          'Use these mode tabs to switch between Grammar Pattern Gym and Guided Writing Studio.',
        targetSelector: '[data-tour="gym-mode-tabs"]',
        fallbackSelector: '[aria-label="Skill Gym practice mode"]',
      },
      {
        id: 'gym-layout',
        eyebrow: 'Focused Deck or Full Sheet',
        title: 'Practice Card-by-Card or on One Full Sheet',
        body: 'Pick the grammar layout that feels calmest and clearest for your eyes.',
        highlights: [
          'Card Deck: focus on one sentence puzzle at a time with Q1–Q5 jumper pills',
          'Full Sheet: view all 5 grammar questions together before clicking Check Extra Drill',
          'Instant Color Feedback: see exact green matches and natural-form fixes after checking',
        ],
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
        body: 'Never run out of practice rounds — generate a fresh 5-question grammar set or a brand-new writing prompt tailored to your selected unit.',
        highlights: [
          'Fresh 5-Question Sets: generates new contextual sentences aligned to the chosen unit’s skills',
          'Fresh Writing Prompts: creates a new paragraph mission with updated rubric keywords',
          'Unit Default Reset: return to the curated core unit drill anytime in one click',
        ],
        urduBody:
          'مشق مکمل ہونے کے بعد Generate Fresh Drill دبا کر اسی یونٹ کے پانچ نئے سوالات فوراً حاصل کریں۔',
        tryItHint:
          'Click Generate Fresh Drill whenever you want a brand-new set of practice items.',
        targetSelector: '[data-tour="gym-fresh-drill"]',
        fallbackSelector: '.btn-feature-gold',
      },
    ],
  },

  listening: {
    routeKey: 'listening',
    tourTitle: 'Ear-First Listening Quests Guide',
    tourBadge: 'Listening Quests',
    steps: [
      {
        id: 'listening-unit',
        eyebrow: '48 Multi-Voice Listening Scenes',
        title: 'Pick Any Unit & Switch Between Quest 1 and Quest 2',
        body: 'Every open unit across all 4 stages includes 2 real-world Pakistani classroom and community dialogues you can train independently without changing your active lesson.',
        highlights: [
          'Stage-Grouped Unit Selector: jump to any of the 24 open units across Foundation through Advanced',
          '2 Quests Per Unit: toggle between Quest 1 and Quest 2 for varied real-life conversations',
          'Zero Lesson Disruption: extra listening practice earns +20 XP while keeping Today’s Studio untouched',
        ],
        urduBody:
          'ہر یونٹ میں 2 پاکستانی مکالماتی کوئسٹ موجود ہیں؛ اوپر سے کوئی بھی یونٹ یا کوئسٹ منتخب کریں، اس سے آپ کا فعال سبق متاثر نہیں ہوگا۔',
        tryItHint:
          'Choose a unit from the dropdown or toggle between Quest 1 and Quest 2 here.',
        targetSelector: '[data-tour="listening-unit-filter"]',
        fallbackSelector: '#listeningUnitSelect',
      },
      {
        id: 'listening-audio',
        eyebrow: 'Beat 1 · Listen Before Reading',
        title: 'Hear Multi-Voice Audio First While the Transcript Stays Veiled',
        body: 'Press Play Scene Audio at 0.85x Calm or 1.0x Natural pace and follow the live speaker chips — keeping the written text hidden first strengthens real-world listening comprehension.',
        highlights: [
          'Character-Matched Voices: distinct natural voices speak each turn while the active speaker highlights live',
          '0.85x Calm vs. 1.0x Natural: slow down tricky phrases anytime without losing clarity',
          'Accessible No-Speakers Option: labs without speakers can tick the checkbox to reveal the reading transcript',
        ],
        urduBody:
          'پہلے Play Scene Audio سنیں جب کہ تحریر چھپی ہو، اور بولنے والے کردار کے بیجز پر نظر رکھیں — اس سے حقیقی انگریزی سننے کی مہارت تیز ہوتی ہے۔',
        tryItHint:
          'Tap Play Scene Audio now and follow which speaker is talking on each turn.',
        targetSelector: '[data-tour="listening-audio-stage"]',
        fallbackSelector: '[aria-label="Beat 1: Ear-first multi-voice audio scene"]',
      },
      {
        id: 'listening-checks',
        eyebrow: 'Beat 2 · Comprehension Unlock',
        title: 'Pass 2 Quick Checks to Unlock Synced Transcript & Repeat Turn',
        body: 'Answer one gist check and one specific-detail check to unlock the full English transcript, per-turn Listen and whole-sentence Repeat Turn shadowing with instant popup coaching, and Nastaliq Urdu translations.',
        highlights: [
          '2 Meaning-Focused Checks: verify both the speakers’ main goal and a key detail from the scene',
          'Replay at 0.85x & Retry Missed: already-correct answers stay locked green while you re-listen to missed items',
          'Unlocked Transcript Shadowing: tap Listen and Repeat Turn on any unlocked line for whole-sentence pronunciation feedback',
        ],
        urduBody:
          'دو مختصر فہم کے سوالات درست حل کرتے ہی مکمل مکالمہ اور اردو وضاحت کھل جائیں گے، جہاں آپ ہر سطر پر Listen اور Repeat Turn کے ذریعے مکمل جملہ دہرا کر فوری فیڈبیک پا سکتے ہیں۔',
        tryItHint:
          'Select options A, B, or C for both questions, click Check & Unlock Transcript, then try Repeat Turn on a dialogue line.',
        targetSelector: '[data-tour="listening-comprehension"]',
        fallbackSelector: '[aria-label="Beat 2: Comprehension checks"]',
      },
      {
        id: 'listening-summary',
        eyebrow: 'Beat 3 · Spoken Summary Output',
        title: 'Record a 20-Second Spoken Summary & Replay Your Voice (+20 XP)',
        body: 'Turn listening input into fluent spoken output: summarize what the speakers decided in 2 to 3 sentences using at least 1 glowing keyword, then replay Play My Summary.',
        highlights: [
          'Clear 3-Check Bar: speak at least 6 seconds, 10+ words, and weave in 1+ green scene keyword',
          'In-Memory Play My Summary: listen back to your own spoken summary (auto-wiped on sign-out)',
          '+20 Fluency XP & Daily Streak: verified spoken summaries award real server-backed XP immediately',
        ],
        urduBody:
          'سننے کے بعد 20 سیکنڈ میں 2 سے 3 جملوں کا خلاصہ بولیں، کم از کم 1 ہدف لفظ شامل کریں، +20 Fluency XP کمائیں اور Play My Summary سے اپنی آواز سنیں۔',
        tryItHint:
          'Tap Start 20-Second Summary when ready, weave in a green keyword, and click Finish & Verify Summary.',
        targetSelector: '[data-tour="listening-summary-mic"]',
        fallbackSelector: '[aria-label="Beat 3: 20-second spoken summary challenge"]',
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
        body: 'SpeakUp scores clarity, grammar, vocabulary, sentence structure, pacing, and staying on topic — welcoming your natural Pakistani English accent.',
        highlights: [
          '6-Axis Fluency Radar: visualize your strongest skill and your #1 Focus Next area instantly',
          'Color-Graded Bars: Red -> Orange -> Light Green -> Dark Green bands highlight exact growth',
          'Accent-Neutral Scoring: focuses on clear, steady communication rather than imitating foreign accents',
        ],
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
        body: 'Isolate unpracticed coaching cards quickly so you can turn every spoken upgrade into verified fluency.',
        highlights: [
          'All Cards vs. Needs Retry: focus strictly on sentences you have not yet practiced aloud',
          'Live Completion Counter: tracks how many coaching retries you have mastered in this session',
        ],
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
        title: 'Compare, Listen & Repeat the Complete Improved Sentence (+35 XP)',
        body: 'Compare what you said against "2. Try Saying It Like This", listen at 0.85x Slow or 1.0x Natural speed, and repeat the complete improved sentence aloud — if any words slip, a word-by-word diagnostic coaching popup opens automatically so you can polish and earn bonus XP!',
        highlights: [
          'Side-by-Side Comparison: contrasts "1. What You Said" with "2. Try Saying It Like This"',
          'Dual-Speed Model Audio: hear the natural version at 0.85x Slow or 1.0x Natural pace',
          'Whole-Sentence Retry & Instant Popup Coaching: repeat the full sentence for +35 Fluency XP, with automatic word-by-word coaching if incomplete',
        ],
        urduBody:
          'اپنے کہے ہوئے جملے کا "2. Try Saying It Like This" سے موازنہ کریں، ماڈل آواز سنیں، اور پورا بہتر جملہ بلند آواز میں دہرائیں — کسی لفظ کی کمی پر فوری لفظ بہ لفظ فیڈبیک پاپ اپ کھل جاتا ہے!',
        tryItHint:
          'Listen at 0.85x Slow or 1.0x Natural, then click Try Saying It Again and speak the complete improved sentence aloud.',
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
        body: 'Your Mastery Passport gathers overall path mastery, Fluency XP, and earned milestone badges across all open units across 4 stages in one clean overview.',
        highlights: [
          'Live Overall Mastery Ring & KPI Strip: tracks total progress, XP, and open units',
          '5 Milestone Badges: unlock deterministic fluency badges as you complete lessons and speaking sessions',
          'Clean A4 Print Report: press Ctrl+P anytime for a crisp teacher/parent progress sheet',
        ],
        urduBody:
          'یہ آپ کا مہارت پاسپورٹ ہے جہاں تمام چاروں مراحل کے یونٹس کی مجموعی پیشرفت اور اعزازات جمع ہوتے ہیں۔ آپ Ctrl+P سے صاف رپورٹ پرنٹ بھی کر سکتے ہیں۔',
        tryItHint:
          'Review your mastery ring and KPI strip here, or press Ctrl+P for an A4 print preview.',
        targetSelector: '[data-tour="progress-summary"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'progress-competencies',
        eyebrow: '5 Balanced Language Skills',
        title: 'Read Your 5 English Competency Bars',
        body: 'Watch Speaking, Writing & Grammar, Listening, Vocabulary, and Reading grow together from verified work across the platform.',
        highlights: [
          '5-Competency Pentagon Chart: spot skill balance across all five English domains at a glance',
          '4-Band Progress Bars: shift from Red -> Orange -> Light Green -> Dark Green with real practice',
          'Actionable Next Step: pick your lowest bar to decide which studio to visit next',
        ],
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
        title: 'Filter All Open Units & Jump Back to Any Stage',
        body: 'Inspect every unit’s completion percentage across all four stages and jump straight back into any unit.',
        highlights: [
          'Stage Filter Dropdown: view all open units across 4 stages or narrow down to Foundation, Developing, Intermediate, or Advanced',
          '1-Click Unit Return: open any unit classroom or pin it onto Today’s Studio with Focus Today',
        ],
        urduBody:
          'کسی بھی مرحلے کے مطابق یونٹس کو فلٹر کریں اور ایک کلک میں یونٹ کھولیں یا اسے آج کے اسٹوڈیو میں منتخب کریں۔',
        tryItHint:
          'Choose a stage from the Stage Filter Dropdown or click Open Unit on a card to continue building mastery.',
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
        body: 'Answer three relaxed everyday questions aloud so SpeakUp can recommend your ideal starting stage — while keeping all open units across 4 stages unlocked.',
        highlights: [
          '3 Graduated Prompts: takes about 3 minutes and awards +30 bonus Fluency XP',
          'Personalized Stage Recommendation: highlights Foundation, Developing, or Intermediate as your active start',
          '100% Open Access: all open units across 4 stages remain unlocked regardless of your recommendation',
        ],
        urduBody:
          'تین مختصر سوالات کے جواب آواز میں دیں تاکہ SpeakUp آپ کے لیے بہترین آغاز تجویز کرے اور آپ کو +30 XP ملے۔ تمام یونٹس ہر حال میں کھلے رہیں گے۔',
        tryItHint:
          'Tap Listen to Prompt to hear the question clearly before you record.',
        targetSelector: '[data-tour="placement-hero"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'placement-recorder',
        eyebrow: 'Speak Naturally for 15–30s',
        title: 'Record, Review Your Voice & Re-Record Anytime',
        body: 'Speak 2–4 natural sentences per prompt using the starter cues if helpful — you can listen back and re-record before submitting.',
        highlights: [
          '1-Click Start & Stop Recording with instant verified duration feedback',
          'Re-Record Freely: try any prompt again before moving to the next question',
          'Honest 3-Bar Skill Preview: see Fluency, Grammar & Vocabulary range at the finish',
        ],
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
        body: 'No headset available right now, or prefer starting right at Unit 1? Skip smoothly with zero penalty.',
        highlights: [
          'Skip Check & Start at Unit 1 returns you immediately to Today’s Studio',
          'All open units across 4 stages and every guided walkthrough remain 100% available',
        ],
        urduBody:
          'اگر آج ہیڈسیٹ دستیاب نہ ہو یا آپ سیدھا یونٹ 1 سے شروع کرنا چاہیں تو یہاں سے یہ چیک اسکیپ کر سکتے ہیں۔',
        tryItHint:
          'Use this link anytime to return directly to Today’s Studio at Unit 1.',
        targetSelector: '[data-tour="placement-skip"]',
        fallbackSelector: 'a[href="/dashboard"]',
      },
    ],
  },

  'ielts-hub': {
    routeKey: 'ielts-hub',
    tourTitle: 'IELTS Preparation Studio Guide',
    tourBadge: 'IELTS Band 7.5+',
    steps: [
      {
        id: 'ielts-hub-advisory',
        eyebrow: 'Post-Unit-24 Open Access',
        title: 'Check Your Core Readiness Without Any Hard Locks',
        body: 'IELTS Prep builds on Units 1–24 for Band 6.0 to 7.5+ exam execution, yet every module from M1 to M8 stays 100% open right away.',
        highlights: [
          'Live Core Readiness Bar: tracks how many of the 24 core SpeakUp units you have mastered',
          'Zero Hard Locks: launch M1 Lesson 1 immediately or jump back to your active core unit anytime',
        ],
        urduBody:
          'یہ آئی ایل ٹی ایس اسٹوڈیو بنیادی 24 یونٹس کے بعد بینڈ 6.0 سے 7.5+ کی تیاری کے لیے ہے، لیکن تمام 8 ماڈیولز پہلے دن سے کھلے ہیں۔',
        tryItHint:
          'Review your readiness count here or click Start M1 Lesson 1 to begin immediately.',
        targetSelector: '[data-tour="ielts-advisory-banner"]',
        fallbackSelector: '.ielts-advisory-banner',
      },
      {
        id: 'ielts-hub-track',
        eyebrow: 'Academic vs. General Training',
        title: 'Pick Your IELTS Track & Target Band Goal',
        body: 'Switch seamlessly between Academic and General Training tracks, set your target band from 6.5 to 8.0+, and filter lessons to match your exam.',
        highlights: [
          'Instant Track Switcher: adapts Reading and Writing Task 1 slots to Academic or General Training',
          'Target Band Selector: saves your 6.5, 7.0, 7.5, or 8.0+ goal across sessions',
        ],
        urduBody:
          'اپنا مطلوبہ آئی ایل ٹی ایس ٹریک (اکیڈمک یا جنرل ٹریننگ) اور ہدف بینڈ یہاں منتخب کریں تاکہ اسباق آپ کے امتحان کے مطابق فلٹر ہوں۔',
        tryItHint:
          'Try toggling between Academic Track and General Training Track to see tailored lesson cards.',
        targetSelector: '[data-tour="ielts-track-switcher"]',
        fallbackSelector: '.ielts-controls-card',
      },
      {
        id: 'ielts-hub-modules',
        eyebrow: 'M1–M8 Exam Roadmap',
        title: 'Explore All 8 Modules, M7 Synthesis Forge & 40-Item M8 Mocks',
        body: 'All 8 modules (Orientation, Reading, Writing Task 1 & 2, Listening, Speaking, 12 Global Theme Dossiers with Active Synthesis Forge, and M8 Capstone Simulators) start cleanly collapsed as color-themed Module Command Cards — click any module dropdown card or Expand All Modules to inspect lessons.',
        highlights: [
          'Collapsible Module Command Cards: click any M1–M8 dropdown card or Expand All Modules to open lessons, dossiers, or capstone simulators on demand',
          'M7 Active Synthesis Forge & M8 Endurance Mocks: draft Band 7.5+ concession-refutation paragraphs and launch 40-item mocks or the Spaced Recall Vault',
        ],
        urduBody:
          'یہاں M1 سے M8 تک تمام ماڈیولز رنگین کارڈز کی صورت میں ترتیب سے موجود ہیں۔ کسی بھی ماڈیول کارڈ یا Expand All Modules پر کلک کر کے اسباق اور امتحانات فوراً کھولیں۔',
        tryItHint:
          'Click any Module dropdown card or Expand All Modules, then launch M1 Lesson 1 to open the 9-band mechanics studio.',
        targetSelector: '[data-tour="ielts-module-grid"]',
        fallbackSelector: '.ielts-modules-stack',
      },
      {
        id: 'ielts-hub-bridges',
        eyebrow: '1-Click Spiral Repair',
        title: 'Jump Back to Core SpeakUp Foundations Anytime',
        body: 'Every IELTS lesson links directly to the exact core SpeakUp unit lessons that build its underlying grammar, reading, or speaking skill.',
        highlights: [
          'Verified Unit 1–24 Links: open the exact core refresher in one click without hunting',
          'Zero Re-Teaching Bloat: IELTS lessons stay laser-focused on exam scoring strategy',
        ],
        urduBody:
          'ہر آئی ایل ٹی ایس سبق کے ساتھ بنیادی 24 یونٹس کے درست لنکس موجود ہیں تاکہ ضرورت پڑنے پر آپ ایک کلک میں بنیاد مضبوط کر سکیں۔',
        tryItHint:
          'Hover or click any Spiral Foundation Bridge chip to inspect its linked core SpeakUp lesson.',
        targetSelector: '[data-tour="ielts-spiral-bridges"]',
        fallbackSelector: '.ielts-spiral-bridges-wrap',
      },
    ],
  },

  'ielts-lesson': {
    routeKey: 'ielts-lesson',
    tourTitle: 'IELTS 5-Stage Lesson Guide',
    tourBadge: '5-Stage Exam Loop',
    steps: [
      {
        id: 'ielts-lesson-stepper',
        eyebrow: 'Universal 5-Stage Flow',
        title: 'Move Smoothly Across Overview, ELI5, Core Noticing, Mastery & Recall',
        body: 'Every IELTS lesson follows five clear cognitive stages: understand the rule, build intuition, pinpoint traps in Stage 3 Clause-Tap Noticing & Band 7.0 Plateau Ladders, practice in Mastery, and prove recall.',
        highlights: [
          'Stage 3 Clause-Tap Noticing & Band-8 Micro-Check: complete BOTH tasks (pinpoint the ceiling-breaching clause AND pass the Band-8 Micro-Check) to turn the Core tab green ✓',
          'Closed-Book Lock: tabs 1–4 lock automatically only while the Stage 5 retrieval timer is running',
        ],
        urduBody:
          'ہر آئی ایل ٹی ایس سبق پانچ منظم مراحل پر مشتمل ہے تاکہ آپ اصول سمجھیں، مثالیں دیکھیں، مشق کریں اور یادداشت کی تصدیق کریں۔',
        tryItHint:
          'Click any numbered stage tab above to inspect how the 5-stage loop fits together.',
        targetSelector: '[data-tour="ielts-five-stage-stepper"]',
        fallbackSelector: '.ielts-stepper',
      },
      {
        id: 'ielts-lesson-bridges',
        eyebrow: 'Targeted Core Refreshers',
        title: 'Use 1-Click Spiral Foundation Bridges When Needed',
        body: 'Spot a grammar or speaking pattern that feels rusty? Open the linked core SpeakUp lesson directly from Stage 1 or any missed Stage 4 item.',
        highlights: [
          'Direct Core Unit Links: jumps straight to the matching Unit 1–24 foundation lesson',
          'Just-in-Time Repair: missed Mastery items automatically highlight the exact bridge to review',
        ],
        urduBody:
          'اگر کسی اصول میں بنیادی مشق کی ضرورت ہو تو اسٹیج 1 یا اسٹیج 4 سے ایک کلک میں متعلقہ بنیادی سبق کھول سکتے ہیں۔',
        tryItHint:
          'Click any Spiral Foundation Bridge chip here whenever you want a quick core refresher.',
        targetSelector: '[data-tour="ielts-lesson-bridges"]',
        fallbackSelector: '.ielts-spiral-bridges-wrap',
      },
      {
        id: 'ielts-lesson-eli5',
        eyebrow: 'Stage 2 · Intuitive Analogy',
        title: 'Lock In the Everyday & Nastaliq Urdu Mental Model',
        body: 'Stage 2 turns abstract IELTS examiner rubrics into a memorable everyday analogy paired with a clear Nastaliq Urdu mental model and one-line rule.',
        highlights: [
          'Audio Analogy Playback: listen to the mental model aloud with one tap',
          'On-Demand Nastaliq Urdu: view the Urdu mental model even when global Urdu glosses are off',
        ],
        urduBody:
          'اسٹیج 2 مشکل امتحانی اصولوں کو سادہ روزمرہ مثال اور واضح اردو ذہنی خاکے میں بدل دیتا ہے تاکہ اصول فوری ذہن نشین ہو جائے۔',
        tryItHint:
          'Open Stage 2 (ELI5) and tap Hear Analogy or toggle the Urdu Mental Model.',
        targetSelector: '[data-tour="ielts-eli5-card"]',
        fallbackSelector: '.ielts-stage-panel',
      },
      {
        id: 'ielts-lesson-mastery',
        eyebrow: 'Stage 4 · Applied Exam Studio',
        title: 'Run Timed Simulations, 1.0x/0.85x Shadowing & 2-Up Viva Co-Op',
        body: 'Practice in each paper’s dedicated exam studio—from Split-Pane Reading proof pinning and Writing contrast scanners to playable 1.0x/0.85x spoken models, acoustic continuity checks, and 2-Up Classmate Viva Co-Op.',
        highlights: [
          'Paper-Specific Exam Engine: supports Split-Pane Reading proof pinning, 1.0x/0.85x spoken shadowing exemplars, and 2-Up Classmate Viva Co-Op on shared lab PCs',
          'Honest Pass Threshold & Repair: missed items highlight verbatim passage evidence and 1-click Spiral Foundation Bridges',
        ],
        urduBody:
          'اسٹیج 4 میں ہر پرچے کے مخصوص امتحانی اسٹوڈیو میں وقت کی پابندی کے ساتھ مشق کریں—چاہے اسپلٹ پین ریڈنگ میں عبارت کے شواہد نشان زد کرنے ہوں یا 9-بینڈ کیلکولیٹر آزمانا ہو—اور غلطیوں پر فوری رہنمائی اور بنیادی لنکس حاصل کریں۔',
        tryItHint:
          'Open Stage 4 to pin passage proof spans, test word limits, or simulate your 9-band score under exam rules.',
        targetSelector: '[data-tour="ielts-mastery-stage"]',
        fallbackSelector: '.ielts-stage-panel',
      },
      {
        id: 'ielts-lesson-recall',
        eyebrow: 'Stage 5 · Closed-Book Sprint',
        title: 'Prove Retention Under the Clock & Earn +40 Fluency XP',
        body: 'Start the timed closed-book retrieval sprint to verify you can recall exam rules without notes, route missed rules into the 12-Family Error-Genome Vault, and unlock your +40 Fluency XP milestone.',
        highlights: [
          '67%+ Retention Pass: verifies durable recall while Stages 1–4 notes stay locked',
          '12-Family Error-Genome Vault: clusters missed rules into canonical cross-paper families for 1d, 3d, 7d, and 14d spaced review',
        ],
        urduBody:
          'اسٹیج 5 میں وقت کی پابندی کے ساتھ بغیر نوٹس کے جوابات دے کر اپنی یادداشت ثابت کریں اور تمام 5 مراحل مکمل ہونے پر +40 XP حاصل کریں۔',
        tryItHint:
          'When ready, open Stage 5 and click Start Closed-Book Recall Sprint to lock in mastery.',
        targetSelector: '[data-tour="ielts-recall-stage"]',
        fallbackSelector: '.ielts-stage-panel',
      },
    ],
  },

  'ielts-simulation': {
    routeKey: 'ielts-simulation',
    tourTitle: 'IELTS Mock & Spaced Vault Guide',
    tourBadge: 'Exam & Recall Lab',
    steps: [
      {
        id: 'ielts-sim-clock',
        eyebrow: 'Official Exam Pacing',
        title: 'Track Your Countdown Clock, Track & Session Status',
        body: 'Manage the official timed exam clock or the unified Spaced Recall Vault command card right from the top bar, and switch Academic vs. General Training on dual-track One-Skill Retakes before submitting.',
        highlights: [
          'Unified Command Header: inspect your countdown clock and compact 4-cell retention metrics in one space-efficient command card',
          'Track Parity: dual-track Reading and Writing retakes swap Academic visuals and General Training prompts cleanly',
        ],
        urduBody:
          'اوپر موجود بار سے امتحان کا اصل ٹائمر شروع یا روک سکتے ہیں اور دوہرے ٹریک والے ری ٹیک میں اکیڈمک یا جنرل ٹریننگ منتخب کر سکتے ہیں۔',
        tryItHint:
          'Start the exam clock here before working through your questions to build real test-day pacing.',
        targetSelector: '[data-tour="ielts-sim-header"]',
        fallbackSelector: '.ielts-mock-header',
      },
      {
        id: 'ielts-sim-navigation',
        eyebrow: 'Paper & Queue Tabs',
        title: 'Switch Smoothly Across Exam Papers or Recall Queues',
        body: 'Jump between Listening, Reading, Writing Task 1, Writing Task 2 (double weighted), and Speaking—or use the unified Spaced Recall Vault queue tabs and tactile 12-Family Error-Genome filter pills right below the metric ribbon.',
        highlights: [
          'Comfortable Queue & Paper Tabs: switch between Due Now, Active Queue, and the 12-Item Diagnostic Vault—or inspect live answered counts per exam paper',
          'Tactile 12-Family Error-Genome Pills: isolate recurring cross-paper weakness families and launch Spiral Bridge repairs in one click',
        ],
        urduBody:
          'اس بار کے ذریعے لسنگ، ریڈنگ، رائٹنگ اور اسپیکنگ کے پرچوں یا اسپیسڈ ریکال کے مختلف حصوں کے درمیان آسانی سے منتقل ہو سکتے ہیں۔',
        tryItHint:
          'Click across the paper, queue, or family filter controls above to inspect every section included in this simulation.',
        targetSelector: '[data-tour="ielts-sim-papers"]',
        fallbackSelector: '.ielts-mock-paper-bar',
      },
      {
        id: 'ielts-sim-engine',
        eyebrow: 'Authentic Exam Engine',
        title: 'Execute 40-Item Endurance Papers, 90s/Item Pacing & Commonwealth Ear Rules',
        body: 'Practice under real IELTS endurance rules: 40-item single-play Listening with North-Up floor plans and Commonwealth UK format tips, 40-item Reading passages at 90s/item with zero extra transfer time, Writing, and 3-part Speaking.',
        highlights: [
          'Real Rubric & Orthography Guardrails: 90s/item endurance pacing gauge, dual UK/US Commonwealth spelling support, and copied-prompt discounting stay live',
          'Quiet-Lab Friendly: captions and typed speaking fallback remain available for shared school computer labs',
        ],
        urduBody:
          'یہاں اصل آئی ایل ٹی ایس اصولوں کے مطابق سنگل پلے لسنگ، ریڈنگ عبارات، رائٹنگ اور اسپیکنگ کی مکمل مشق ایک ہی جگہ دستیاب ہے۔',
        tryItHint:
          'Work through the active section below—watch the live word-limit and word-count indicators as you answer.',
        targetSelector: '[data-tour="ielts-sim-workspace"]',
        fallbackSelector: '.ielts-mock-workspace',
      },
      {
        id: 'ielts-sim-trf',
        eyebrow: 'Official 9-Band Scorecard',
        title: 'Generate Your Test Report Form & 1-Click Spiral Bridges',
        body: 'Submit to compute your official 9-band Test Report Form with transparent 2:1 Writing weighting and .25/.75 rounding, or promote verified 12-Family Error-Genome Vault items up the 1d → 3d → 7d → 14d ladder.',
        highlights: [
          'Transparent Band Math: inspect exact paper bands, raw averages, and weakest-paper examiner diagnostics',
          'Targeted Family & Spiral Repair Links: spot recurring Error-Genome clusters and jump straight into matched Core Units 1–24 lessons',
        ],
        urduBody:
          'جمع کرانے پر آپ کا مکمل 9-بینڈ اسکور کارڈ، کمزور ترین پرچے کی تشخیص اور بنیادی اصلاحی لنکس فوری سامنے آ جاتے ہیں۔',
        tryItHint:
          'Review your readiness summary here and submit when finished to generate your saved Band Report.',
        targetSelector: '[data-tour="ielts-sim-scorecard"]',
        fallbackSelector: '.ielts-mock-trf',
      },
    ],
  },
};

export function getOnboardingTourForRoute(
  routeKey: OnboardingRouteKey
): OnboardingRouteTour {
  return ONBOARDING_TOUR_REGISTRY[routeKey];
}
