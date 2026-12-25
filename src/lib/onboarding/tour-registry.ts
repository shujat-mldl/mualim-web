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
  | 'ielts-simulation'
  | 'oet-hub'
  | 'oet-lesson'
  | 'oet-simulation'
  | 'career-hub'
  | 'career-lesson'
  | 'career-simulation'
  | 'olevel-hub'
  | 'olevel-lesson'
  | 'olevel-simulation';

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
  'oet-hub',
  'oet-lesson',
  'oet-simulation',
  'career-hub',
  'career-lesson',
  'career-simulation',
  'olevel-hub',
  'olevel-lesson',
  'olevel-simulation',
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

export type DockPlacement =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left';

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

function computeRectOverlapArea(a: RectBox, b: RectBox): number {
  const overlapW =
    Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const overlapH =
    Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  if (overlapW <= 0 || overlapH <= 0) return 0;
  return overlapW * overlapH;
}

/**
 * Clamps a target element's bounding rect strictly inside the visible workspace
 * below the sticky Topbar (`visibleTopFloor`) so tall partially-scrolled cards
 * never pull the spotlight ring or leader arrow beak into the upper screen corner.
 */
export function computeVisibleSpotlightRect(
  bounds: RectBox,
  viewportWidth: number,
  viewportHeight: number,
  visibleTopFloor: number,
  pad = 8
): RectBox | null {
  if (
    bounds.width <= 0 ||
    bounds.height <= 0 ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return null;
  }

  const top = Math.max(visibleTopFloor, bounds.top - pad);
  const left = Math.max(6, bounds.left - pad);
  const right = Math.min(viewportWidth - 6, bounds.left + bounds.width + pad);
  const bottom = Math.min(viewportHeight - 8, bounds.top + bounds.height + pad);

  if (right - left < 24 || bottom - top < 24) {
    return null;
  }

  return {
    top,
    left,
    width: right - left,
    height: bottom - top,
  };
}

/**
 * Chooses the corner dock placement with the smallest overlap area against
 * the active spotlight target (and optional sticky obstacles), tie-breaking
 * cleanly in order: bottom-right -> bottom-left -> top-right -> top-left.
 */
export function selectLeastOverlappingDockPlacement(
  targetRect: RectBox | null,
  candidates: Record<DockPlacement, RectBox>,
  viewportWidth: number,
  extraObstacles: readonly RectBox[] = []
): DockPlacement {
  if (!targetRect && extraObstacles.length === 0) {
    return 'bottom-right';
  }

  const obstacleWeight = 4;

  if (viewportWidth < 760) {
    if (!targetRect) return 'bottom-right';
    const bottomOverlap =
      computeRectOverlapArea(targetRect, candidates['bottom-right']) +
      obstacleWeight *
        extraObstacles.reduce(
          (sum, obs) =>
            sum + computeRectOverlapArea(obs, candidates['bottom-right']),
          0
        );
    const topOverlap =
      computeRectOverlapArea(targetRect, candidates['top-right']) +
      obstacleWeight *
        extraObstacles.reduce(
          (sum, obs) =>
            sum + computeRectOverlapArea(obs, candidates['top-right']),
          0
        );
    return bottomOverlap > topOverlap ? 'top-right' : 'bottom-right';
  }

  const order: readonly DockPlacement[] = [
    'bottom-right',
    'bottom-left',
    'top-right',
    'top-left',
  ];

  let bestPlacement: DockPlacement = 'bottom-right';
  let bestOverlap = Number.POSITIVE_INFINITY;

  for (const placement of order) {
    const candidate = candidates[placement];
    const targetOverlap = targetRect
      ? computeRectOverlapArea(targetRect, candidate)
      : 0;
    const obstacleOverlap =
      obstacleWeight *
      extraObstacles.reduce(
        (sum, obs) => sum + computeRectOverlapArea(obs, candidate),
        0
      );
    const totalOverlap = targetOverlap + obstacleOverlap;
    if (totalOverlap === 0) {
      return placement;
    }
    if (totalOverlap < bestOverlap) {
      bestOverlap = totalOverlap;
      bestPlacement = placement;
    }
  }

  return bestPlacement;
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
  if (cleanPath === '/oet' || cleanPath === '/oet/') {
    return 'oet-hub';
  }
  if (cleanPath.startsWith('/oet/lessons/')) {
    return 'oet-lesson';
  }
  if (cleanPath.startsWith('/oet/simulations/')) {
    return 'oet-simulation';
  }
  if (cleanPath === '/career' || cleanPath === '/career/') {
    return 'career-hub';
  }
  if (cleanPath.startsWith('/career/lessons/')) {
    return 'career-lesson';
  }
  if (cleanPath.startsWith('/career/simulations/')) {
    return 'career-simulation';
  }
  if (cleanPath === '/olevel' || cleanPath === '/olevel/') {
    return 'olevel-hub';
  }
  if (cleanPath.startsWith('/olevel/simulations/')) {
    return 'olevel-simulation';
  }
  if (cleanPath.startsWith('/olevel/')) {
    return 'olevel-lesson';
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
        title: 'Your Active Unit & Next Guided Lesson',
        body: 'Your next 5-step speaking lesson sits right at the top — tap Start Lesson or Continue Lesson to jump straight in.',
        highlights: [
          'UP NEXT & Speaking Minutes: see your active unit, current lesson number, and target speaking duration at a glance',
          'Start / Continue Lesson: jump straight into your next unmastered step with one click',
          'Full Unit Classroom: open the complete unit workspace anytime from the Guided Lesson Spine footer below',
        ],
        urduBody:
          'یہاں آپ کا فعال یونٹ اور اگلا سبق موجود ہے — فوراً Start Lesson یا Continue Lesson دبائیں۔',
        tryItHint:
          'Click Start Lesson → or Continue Lesson → inside this highlighted banner to begin.',
        targetSelector: '[data-tour="today-mission-hero"]',
        fallbackSelector: '.today-mission-hero',
      },
      {
        id: 'today-units',
        eyebrow: 'Open-Access Curriculum',
        title: 'Stage-Grouped Unit Picker (100% Unlocked)',
        body: 'Pick any open unit across 4 stages here — your Guided Lesson Spine below updates right away.',
        highlights: [
          '4 Stages Open Day 1: Foundation, Developing, Intermediate & Advanced',
          'Status Markers: ★ Current marks your recommended quest and ✓ marks mastered units',
          'Live Workspace Sync: switching units updates the Guided Lesson Spine below immediately',
        ],
        urduBody:
          'چاروں مراحل کے تمام یونٹس کھلے ہیں — کوئی بھی یونٹ چنیں اور نیچے تمام اسباق فوراً اپڈیٹ دیکھیں۔',
        tryItHint:
          'Open the Unit menu right now to preview another unit — nothing is locked!',
        targetSelector: '[data-tour="today-unit-selector"]',
        fallbackSelector: '.today-unit-selector-wrap',
      },
      {
        id: 'today-spine',
        eyebrow: 'Inside Your Unit · Lesson Arc',
        title: 'Inside Your Unit: The Guided Lesson Spine',
        body: 'Track every lesson from L1 to the unit checkpoint with 5-dot step meters, then tap Start → on any row.',
        highlights: [
          'Core Lessons (starting at L1): build speaking patterns, fix common Urdu-to-English slips & practice grammar/writing',
          'Roleplay & Speaking Checkpoint: rehearse real school dialogues and complete the unit capstone',
          '5-Dot Step Tracker: see exact inner-step completion (0/5 to 5/5) and speaking minutes on every lesson',
        ],
        urduBody:
          'ہر یونٹ کے اسباق L1 سے چیک پوائنٹ تک یہاں ترتیب سے ہیں — کسی بھی سبق پر Start → دبائیں۔',
        tryItHint:
          'Click Start → or Continue → on any lesson row here to open its 5-step interactive stage.',
        targetSelector: '[data-tour="today-lesson-spine"]',
        fallbackSelector: '.today-lesson-spine-card',
      },
      {
        id: 'today-urdu-guide',
        eyebrow: 'Bilingual Support & Replay',
        title: 'Live Nastaliq Urdu Toggle, Fluency XP & Guide Replay',
        body: 'Switch Urdu glosses ON/OFF anytime, watch your XP climb live, and tap Guide whenever you want a quick tip.',
        highlights: [
          'Urdu: ON/OFF switches Nastaliq Urdu glosses live across every screen',
          'Fluency XP updates live — tap your XP · Progress pill anytime to open My Progress',
          'Speaking & Practice Topbar menus open AI Coach, Partner, Vocabulary, and Skill Gym from any screen, and Guide replays this tour anytime',
        ],
        urduBody:
          'اوپر سے جب چاہیں اردو مدد آن یا آف کریں، XP بڑھتا دیکھیں، اور کسی بھی صفحے پر Guide کھولیں۔',
        tryItHint:
          'Try toggling Urdu: ON/OFF now to see Nastaliq support update live across the screen.',
        targetSelector: '[data-tour="topbar-urdu-xp"]',
        fallbackSelector: '.urdu-hud-pill',
      },
    ],
  },

  'learning-path': {
    routeKey: 'learning-path',
    tourTitle: 'All Units Guide',
    tourBadge: 'All Units',
    steps: [
      {
        id: 'world-stages',
        eyebrow: '4 Proficiency Stages',
        title: 'Filter Across 4 Jewel-Toned Stages',
        body: 'Your active stage opens automatically — tap any Stage card, filter pill, or Expand All anytime.',
        highlights: [
          'Collapsible Stage Command Cards: tap any color-coded Stage card or Expand All in the hero bar to reveal units cleanly',
          'One-Click Filtering: focus on a single stage to auto-expand its units without losing your spot',
          'Royal Gold Current Badge & Inline Milestones: highlights your active stage, Mastery Ring, and Checkpoint goals at a glance',
        ],
        urduBody:
          'کسی بھی مرحلے کے کارڈ یا اوپر فلٹر پر کلک کر کے اپنے لیول کے تمام یونٹس فوراً کھولیں۔',
        tryItHint:
          'Tap any Stage card, Expand All, or a stage filter pill above to reveal its units.',
        targetSelector: '[data-tour="world-stage-filters"]',
        fallbackSelector: '.world-map-stage-filters',
      },
      {
        id: 'world-quest',
        eyebrow: 'Direct Lesson Access',
        title: 'Track Segmented Lesson Progress & Jump Right In',
        body: 'Tap any segment on the 7-segment lesson bar to open a lesson, or use Start/Continue Unit and Pin to Today.',
        highlights: [
          '7-Segment Clickable Lesson Bar: tap any segment to jump directly into that lesson and see completed, active, or upcoming bars',
          '4-Band Mastery Ring: shifts smoothly from Red -> Orange -> Light Green -> Dark Green',
          'Start / Continue Unit & Pin to Today: open the Unit Classroom directly or pin the unit to Today’s Studio with the compass icon',
        ],
        urduBody:
          'ہر یونٹ کارڈ پر 7 اسباق کی بار اور مہارت کا دائرہ دیکھیں، کسی بھی سبق پر کلک کریں یا یونٹ کو Today پر پن کریں۔',
        tryItHint:
          'Tap any bar segment to open a lesson directly, or click Start/Continue Unit or Pin to Today.',
        targetSelector: '[data-tour="world-active-quest"]',
        fallbackSelector: '.roadmap-node.quest-unit-node',
      },
      {
        id: 'world-view',
        eyebrow: 'Map or Syllabus Layout',
        title: 'Switch Between Map & Collapsible Syllabus',
        body: 'Flip between the visual Map and the collapsible Syllabus with per-unit lesson drawers without losing your filter.',
        highlights: [
          'Map: compact collapsible stage cards with unit mastery rings, inline checkpoints, and 7-segment lesson bars',
          'Syllabus: collapsible stages and per-unit lesson drawers so you can scan objectives and lessons on demand',
          'Browser History Sync: switching back to Map cleans the URL while Back/Forward remembers your selected view',
        ],
        urduBody:
          'مکمل اسباق اور اہداف دیکھنے کے لیے یہاں سے Map یا Syllabus پر سوئچ کریں۔',
        tryItHint:
          'Try toggling between Map and Syllabus right now to expand any unit’s lesson drawer.',
        targetSelector: '[data-tour="world-view-toggle"]',
        fallbackSelector: '.world-map-hero',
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
        body: 'Hop between sibling units in this stage in one tap, or return to All Units (24-unit map) anytime.',
        highlights: [
          'Jump instantly between all sibling units in this Proficiency Stage',
          'Green ✓ pills mark completed units in the stage',
          'Tap All Units to return to the full 24-unit All Units overview',
        ],
        urduBody:
          'اسی مرحلے کے یونٹس میں فوراً سوئچ کریں یا All Units دبا کر مکمل نقشے پر جائیں۔',
        tryItHint:
          'Click any sibling Unit pill here to inspect its lessons and vocabulary.',
        targetSelector: '[data-tour="unit-stage-strip"]',
        fallbackSelector: 'nav',
      },
      {
        id: 'unit-hero',
        eyebrow: 'Unit Mission & Speaking Target',
        title: 'Unit Mission, Real-World Purpose & Mastery Ring',
        body: 'See why this unit matters in real school life, check your mastery ring, and launch straight into speaking.',
        highlights: [
          'Why It Matters shows real school, interview & teamwork situations where you will use this unit',
          'Color-Graded Mastery Ring shifts from Red -> Orange -> Light Green -> Dark Green',
          'Resume Next Lesson or launch Unit Speaking Studio pre-loaded with this unit’s topic',
        ],
        urduBody:
          'یونٹ کا عملی مقصد اور مہارت کا دائرہ دیکھیں، پھر فوراً اگلا سبق یا اسپیکنگ اسٹوڈیو شروع کریں۔',
        tryItHint:
          'Click Resume Next Lesson to jump straight into your next uncompleted lesson step.',
        targetSelector: '[data-tour="unit-hero"]',
        fallbackSelector: '.unit-quest-hero',
      },
      {
        id: 'unit-lessons',
        eyebrow: 'Inside the Unit · Connected Arc',
        title: 'Inside the Connected Unit Lesson Arc',
        body: 'Follow the open lesson arc from core phrases to roleplays and the capstone — tap any lesson to step inside.',
        highlights: [
          'Each lesson orb tracks its 5 inner beats (15s Warm-Up, Concept, 30s Rehearsal, Grammar/Writing & Milestone)',
          'Badges distinguish Standard lessons, Roleplay dialogues, and the final Checkpoint',
          'Step Inside any lesson in any order — nothing is locked',
        ],
        urduBody:
          'ہر یونٹ کے جڑے ہوئے اسباق ترتیب سے کھلے ہیں — کسی بھی سبق پر کلک کر کے 5 مراحل شروع کریں۔',
        tryItHint:
          'Click Step Inside or Continue on Lesson 1 to enter the 5-step lesson stage.',
        targetSelector: '[data-tour="unit-lessons-list"]',
        fallbackSelector: 'a[href^="/lessons/"]',
      },
      {
        id: 'unit-checkpoint',
        eyebrow: 'Unit Capstone Conversation',
        title: 'Unit Speaking Checkpoint (2-Minute Capstone)',
        body: 'Test the whole unit in a lively 2-minute AI conversation and unlock your 6-Skill Fluency Radar anytime.',
        highlights: [
          'Synthesize the whole unit in a 2-minute spoken conversation with your AI Coach',
          'Receives a full 6-Skill Fluency Radar score and sentence upgrade cards',
          'Can be practiced before or after finishing every lesson in the unit arc',
        ],
        urduBody:
          '2 منٹ کے اسپیکنگ چیک پوائنٹ میں پورے یونٹ کی مہارتیں اے آئی کوچ کے ساتھ براہِ راست آزمائیں۔',
        tryItHint:
          'Click Try Checkpoint whenever you want to test yourself on this full unit topic.',
        targetSelector: '[data-tour="unit-checkpoint-banner"]',
        fallbackSelector: '.checkpoint-banner',
      },
      {
        id: 'unit-vocab-objectives',
        eyebrow: 'Can-Do Outcomes & Audio Words',
        title: 'Can-Do Outcomes, Word Stress & Whole-Sentence Repeat (+5 XP)',
        body: 'Check your unit goals, tap a speaker icon for word stress, and repeat full sentences aloud for +5 XP.',
        highlights: [
          '"What You Will Be Able to Do" lists the exact speaking skills this unit builds',
          'Word Audio & Stress Badges: tap any word’s speaker icon to hear crisp model pronunciation first',
          'Hear Sentence & Repeat Sentence (+5 XP): verify the whole example sentence right here toward the 75% unit vocab goal',
        ],
        urduBody:
          'یونٹ کے اہداف اور الفاظ کا زور سنیں، پھر Repeat Sentence (+5 XP) سے پورا جملہ دہرائیں۔',
        tryItHint:
          'Tap a word’s speaker icon first, then click Hear Sentence and Repeat Sentence (+5 XP) on any unit card.',
        targetSelector: '[data-tour="unit-objectives-vocab"]',
        fallbackSelector: '.unit-vocab-preview-grid',
      },
      {
        id: 'unit-practice',
        eyebrow: 'Unit-Scoped Practice Labs',
        title: 'Unit-Scoped Full Vocab Studio & Skill Gym',
        body: 'Jump straight into Vocab Studio, Skill Gym, or Listening Quests already filtered to this exact unit.',
        highlights: [
          'Open Full Vocab Studio pre-filtered to this unit for 3D flashcards & Sound & Stress Gym checks',
          'Enter Unit Skill Gym pre-loaded with this unit’s 5-question grammar drills & writing keywords',
          'Open Ear-First Listening Quests for 2 multi-voice Pakistani scenes & 20-second spoken summaries (+20 XP)',
        ],
        urduBody:
          'ایک کلک میں اسی یونٹ کی وکیبلری فلیش کارڈز، اسکل جم یا لسنگ کوئسٹ کھولیں۔',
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
        body: 'Cruise through 5 quick beats from Warm-Up to +50 XP Summary — click any step tab anytime to peek ahead.',
        highlights: [
          '5 Connected Beats: 15s Warm-Up, Concept & Models, 30s Rehearsal, Grammar/Writing & +50 XP Summary',
          'Top Quick Jumps: hop to this unit’s Vocab Deck, Skill Gym, or Unit Quest Hub anytime',
          'Click any step tab in this stepper to preview upcoming activities freely',
        ],
        urduBody:
          'ہر سبق پانچ آسان مراحل میں بٹا ہے — کسی بھی مرحلے پر کلک کر کے آگے دیکھ سکتے ہیں۔',
        tryItHint:
          'Click any step tab in this stepper to preview upcoming beats without losing progress.',
        targetSelector: '[data-tour="lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 'lesson-criteria',
        eyebrow: 'Clear Mastery Feedback',
        title: 'Live Step Goals & Red-to-Dark-Green Mastery Bar',
        body: 'Zero guesswork: each chip flips emerald green the instant you hit a step goal until the bar hits 100%.',
        highlights: [
          'Exact Pass Counts: shows live spoken seconds, model listens, or grammar/writing targets',
          'Individual Goal Chips: each chip flips green the moment you satisfy that requirement',
          'Honest Coaching Feedback: unmet goals tell you clearly what to try next',
        ],
        urduBody:
          'یہ بار واضح اہداف دکھاتی ہے — جیسے ہی ہر ہدف پورا ہوگا چپ سبز ہو جائے گی۔',
        tryItHint:
          'Glance at the goal chips here before tapping Record or Check My Answers.',
        targetSelector: '[data-tour="lesson-mastery-criteria"]',
        fallbackSelector: '[data-tour="lesson-stage-shell"]',
      },
      {
        id: 'lesson-speaking-tools',
        eyebrow: 'Inside Concept & Speaking Beats',
        title: 'Inside Concept & Speaking Beats (Slips, Rewrites & Frames)',
        body: 'Fix common speaking slips, follow the 3-step frame, and watch target words light up green as you speak.',
        highlights: [
          'Concept Beat contrasts Common Slips vs. Natural English + interactive Urdu-to-English Speaking Slip rewrite cards',
          'Rehearsal Beat gives you a Sentence Starter, 3-Step Speaking Frame & Echo Shadow Lines',
          'Target-Word chips light up emerald green automatically when heard in your speech',
        ],
        urduBody:
          'عام غلطیاں درست کریں، تین نکاتی فریم استعمال کریں، اور ہدف الفاظ کو سبز ہوتے دیکھیں۔',
        tryItHint:
          'Try listening to the model audio or tapping Record right inside this main lesson stage.',
        targetSelector: '[data-tour="lesson-stage-shell"]',
        fallbackSelector: '.lesson-stage-shell',
      },
      {
        id: 'lesson-coach',
        eyebrow: 'Calm Pace & Urdu Hints',
        title: 'Lesson Coach Dock & 0.85x Calm Audio Speed',
        body: 'Want slower English audio? Switch to 0.85x Calm here, replay coach tips, or open a Nastaliq Urdu hint.',
        highlights: [
          'Switch between 0.85x Calm, 1.0x Natural & 1.15x Brisk coach speech',
          'Replay the current step’s spoken explanation as many times as needed',
          'Open the step-scoped Nastaliq Urdu Coach Hint whenever a pattern feels tricky',
        ],
        urduBody:
          'آواز آہستہ سننے کے لیے 0.85x Calm چنیں یا کوچ کی اردو وضاحت یہیں سے کھولیں۔',
        tryItHint:
          'Try tapping 0.85x Calm on the Coach Dock if you prefer slower, crystal-clear English.',
        targetSelector: '.coach-dock, .lesson-coach-dock',
        fallbackSelector: '[data-tour="lesson-transport"]',
      },
      {
        id: 'lesson-transport',
        eyebrow: 'Preview vs. Mastery',
        title: 'Flexible Previewing & +50 XP Milestone Handoff',
        body: 'Move back or forward anytime without losing XP — finish Steps 1–4 to claim +50 Fluency XP on Step 5.',
        highlights: [
          'Preview upcoming steps freely or complete current goals to lock in green mastery',
          'Step back anytime to rehearse again without losing already-earned XP',
          'Finishing all 4 active steps awards your +50 Fluency XP Lesson Milestone on Step 5',
        ],
        urduBody:
          'ہر مرحلہ محفوظ ہوتا رہتا ہے — چاروں مراحل مکمل کر کے +50 Fluency XP حاصل کریں۔',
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
        body: 'Follow these 5 orbs from a quick 15s warm-up to live speaking — each orb turns green ✓ once mastered.',
        highlights: [
          'Connected Progression: Warm-Up -> Concept -> Rehearsal -> Grammar & Writing -> Summary & Speaking',
          'Live Green Checkmarks: each orb flips to dark green (✓ Done) the moment its goals pass',
          'Open Previewing: click any step tab freely to peek ahead without losing progress',
        ],
        urduBody:
          'یہ پانچ مراحل آپ کو وارم اپ سے لائیو گفتگو تک لے جاتے ہیں اور مکمل ہوتے ہی سبز ہو جاتے ہیں۔',
        tryItHint:
          'Glance across the 5 orbs above — Step 1 is highlighted in active gold right now.',
        targetSelector: '[data-tour="lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 's1-criteria',
        eyebrow: 'Clear Step 1 Goals',
        title: 'How to Pass Step 1 (3 Bite-Sized Goals)',
        body: 'Hit 3 quick wins to pass Step 1: fix Spot the Slip, speak 5+ seconds, and say at least 8 clear words.',
        highlights: [
          '3 Live Requirement Chips: Complete Spot the Slip, Speak at least 5 seconds & Speak at least 8 words',
          'Red -> Orange -> Dark Green Bar: fills up and shifts color live as each chip flips to ✓',
          'Instant Mastery Badge: turns emerald green automatically once all three chips are satisfied',
        ],
        urduBody:
          'پہلا مرحلہ پاس کرنے کے 3 ہدف ہیں: غلطی درست کریں، 5 سیکنڈ بولیں، اور 8 الفاظ ادا کریں۔',
        tryItHint:
          'Keep an eye on these 3 goal chips — they will flip emerald green as soon as you complete each part.',
        targetSelector: '[data-tour="step1-pass-criteria"]',
        fallbackSelector: '[data-tour="lesson-mastery-criteria"]',
      },
      {
        id: 's1-briefing',
        eyebrow: 'Real-World Context',
        title: 'Mission Briefing, Why This Matters & Real-Life Role Tiles',
        body: 'Scan your setting, role, and goal first so your spoken sentences sound natural and real from word one.',
        highlights: [
          'Why This Matters Drawer: tap to read how this speaking skill helps in real classrooms and interviews',
          'Nastaliq Urdu Overview: toggled live from the top bar (Urdu: ON) for instant clarity',
          'Setting · Your Role · Goal Tiles: anchor who you are talking to and what you want to express',
        ],
        urduBody:
          'بولنے سے پہلے اپنا کردار، ماحول اور مقصد پڑھیں تاکہ آپ کے جملے قدرتی لگیں۔',
        tryItHint:
          'Try clicking Why this matters on this card to preview how the lesson applies to real conversations.',
        targetSelector: '[data-tour="step1-mission-briefing"]',
        fallbackSelector: '.mission-ticket-card',
      },
      {
        id: 's1-slip',
        eyebrow: 'Whole-Sentence Rewrite Challenge',
        title: 'Spot the Slip: Rewrite the Whole Sentence & Check',
        body: 'Type the fixed sentence (or tap Use Slip as Draft) and hit Check My Fix for instant clues or celebration.',
        highlights: [
          'Type the full corrected sentence (or tap Use Slip as Draft to load and edit the awkward sentence)',
          'Click Check My Fix: a clean rewrite unlocks inline emerald feedback, Hear Natural Fix & Repeat Fix — checking off Goal 1!',
          'If a slip remains or the draft is incomplete, a no-spoiler diagnostic popup highlights where to look and lets you edit right away',
        ],
        urduBody:
          'پورا درست جملہ لکھیں اور Check My Fix دبائیں — درست جواب پر فوری شاباش اور آڈیو کھلے گی۔',
        tryItHint:
          'Tap Use Slip as Draft or type the full corrected sentence right here, then click Check My Fix to unlock Hear Natural Fix and Repeat Fix.',
        targetSelector: '[data-tour="step1-spot-slip"]',
        fallbackSelector: '[data-tour="step1-mission-briefing"]',
      },
      {
        id: 's1-warmup',
        eyebrow: 'Verified Voice Warm-Up',
        title: 'Quick 15-Second Spoken Warm-Up (+10 Fluency XP)',
        body: 'Tap Record 15-Sec Warm-Up, speak 1–2 calm sentences (5s+ & 8+ words), and earn your first +10 Fluency XP.',
        highlights: [
          'Read the italic speaking question, then click Record 15-Sec Warm-Up and watch the 16-bar live voice meter',
          'Click Finish & Verify Warm-Up after 1–2 clear sentences (at least 5 seconds & 8 words)',
          'Review "What we heard" below the mic and use Try Warm-Up Again freely anytime',
        ],
        urduBody:
          'Record 15-Sec Warm-Up دبا کر 1 سے 2 واضح جملے بولیں اور فوری +10 Fluency XP کمائیں۔',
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
        body: 'Listen to or repeat any 2 words, sentences, or dialogue lines to master Step 2 — or use the no-speakers box.',
        highlights: [
          '2 Listens or Spoken Repeats Pass Automatically: works across stressed words, model sentences, and dialogue turns',
          'Instant Diagnostic Feedback: repeating any word or whole sentence highlights missed or close words right away',
          'Silent Lab PC Fallback: tick "My lab PC has no speakers" above the bottom Continue bar from any tab if needed',
        ],
        urduBody:
          'دوسرا مرحلہ پاس کرنے کے لیے کسی بھی 2 الفاظ یا ماڈل جملوں کو سنیں یا دہرائیں۔',
        tryItHint:
          'Listen to or say 2 words or model sentences and watch this Step 2 Pass Criteria bar turn dark green.',
        targetSelector: '[data-tour="step2-pass-criteria"]',
        fallbackSelector: '[data-tour="lesson-mastery-criteria"]',
      },
      {
        id: 's2-beats',
        eyebrow: 'Phonology-First 4-Tab Flow',
        title: '4 Phonology-First Concept Tabs (Words -> Sentences -> Dialogue)',
        body: 'Build from sounds to full dialogue across 4 tabs — each tab turns green ✓ when 100% of its tasks are done.',
        highlights: [
          '1. Stress & Pronunciation -> 2. Rule & Model Voices: verify every stressed word, linking chunk, rule example, and model sentence to turn each tab green ✓',
          '3. Common Speaking Slips: rewrite every awkward sentence in full (100% solved) for instant inline verification or no-spoiler coaching clues',
          '4. Karaoke Dialogue: hear both speakers back-to-back and repeat every dialogue turn to complete the tab',
        ],
        urduBody:
          'آواز سے مکالمے تک چاروں ٹیبز کی مشقیں مکمل کریں تاکہ ہر ٹیب سبز ✓ ہو جائے۔',
        tryItHint:
          'Complete 100% of the items in Tab 1 (1. Stress & Pronunciation), then move through Tabs 2, 3, and 4 until every tab shows a green ✓.',
        targetSelector: '[data-tour="step2-beat-tabs"]',
        fallbackSelector: '[data-tour="step2-stress-spotlight"]',
      },
      {
        id: 's2-stress-words',
        eyebrow: 'Beat 1 · Key Stressed Words',
        title: 'Stress & Pronunciation Spotlight (Listen & Say Word)',
        body: 'Spot the CAPS stressed syllable, hear 0.85x Slow or 1.0x Natural audio, and tap Say Word for instant checks.',
        highlights: [
          'CAPS Stress Guide & IPA: spot which syllable carries the strongest beat at a single glance',
          '0.85x Slow vs. 1.0x Natural: listen at a calm pace first, then at natural conversation speed',
          'Say Word Mic Check: record the word and get instant coaching if a syllable needs a second try',
        ],
        urduBody:
          'اہم الفاظ پر زور (CAPS) دیکھیں، آواز سنیں اور Say Word دبا کر فوری تلفظ جانچیں۔',
        tryItHint:
          'Tap 0.85x Slow or 1.0x Natural on a word card here, then click Say Word to check your pronunciation.',
        targetSelector: '[data-tour="step2-stress-spotlight"]',
        fallbackSelector: '.stress-spotlight-grid',
      },
      {
        id: 's2-connected-chunks',
        eyebrow: 'Beat 1 · Natural Rhythm',
        title: 'Connected Speech & Natural Rhythm (2–3 Word Linking Chunks)',
        body: 'Practice smooth 2–3 word chunks with Say Phrase, then jump to Tab 2 to repeat full model sentences.',
        highlights: [
          'Linking Guides: learn how natural speakers glide smoothly between neighboring words',
          'Say Phrase Practice: record each 2–3 word chunk with immediate spoken clarity feedback',
          'Ready for Tab 2: once chunks feel smooth, open 2. Rule & Model Voices to repeat complete sentences',
        ],
        urduBody:
          '2 تا 3 الفاظ کے جڑے حصے Say Phrase سے بولیں، پھر Tab 2 میں مکمل جملے دہرائیں۔',
        tryItHint:
          'Try 0.85x Slow and Say Phrase on a linking chunk, then open Tab 2 (2. Rule & Model Voices) above.',
        targetSelector: '[data-tour="step2-connected-speech"]',
        fallbackSelector: '[data-tour="step2-stress-spotlight"]',
      },
      {
        id: 's2-coach-dock',
        eyebrow: 'Personal Pacing & Urdu Support',
        title: 'SpeakUp Coach Dock: 0.85x Calm Speed & Urdu Hints',
        body: 'Slow all lesson audio to 0.85x Calm, replay Hear Coach Tip, or open a Nastaliq Urdu hint right here.',
        highlights: [
          '0.85x Calm · 1.0x Natural · 1.15x Fast: adjusts playback speed across every Listen button on the page',
          'Hear Coach Tip: replays a spoken summary of how to succeed on the current step',
          'Show Coach Urdu Hint: opens a step-focused Nastaliq Urdu coaching tip whenever needed',
        ],
        urduBody:
          'آواز آہستہ کرنے کے لیے 0.85x Calm منتخب کریں یا Show Coach Urdu Hint کھولیں۔',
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
        body: 'Hit 3 easy targets in one short rehearsal — 12s+ spoken, 20+ words, and 1 target word — for +20 Fluency XP.',
        highlights: [
          'At Least 12 Seconds of Verified Speech: 2–3 steady sentences easily reach this mark',
          'At Least 20 Spoken Words: full, natural thoughts beat rushed single words',
          'Use At Least 1 Target Lesson Word/Phrase: weaves today’s lesson language into your voice',
        ],
        urduBody:
          'تیسرا مرحلہ پاس کرنے کے لیے 12 سیکنڈ بولیں، 20 الفاظ ادا کریں اور 1 ہدف لفظ شامل کریں۔',
        tryItHint:
          'Review these 3 targets first so you know exactly how to turn the whole bar dark green.',
        targetSelector: '[data-tour="step3-pass-criteria"]',
        fallbackSelector: '[data-tour="lesson-mastery-criteria"]',
      },
      {
        id: 's3-cues',
        eyebrow: 'Confidence Warm-Up Tab',
        title: 'Speaking Frame vs. Echo & Shadow Lines Warm-Up Tab',
        body: 'Want a quick warm-up first? Flip to Echo & Shadow Lines to practice full sentences before recording.',
        highlights: [
          'Echo & Shadow Lines Tab: listen at 0.85x or 1.0x and click Repeat Line to check full-sentence delivery automatically',
          'Speaking Frame & Target Words Tab: combines your speaking question, Hear Starter / Repeat Starter, 3-step outline, and keyword radar',
          'Switch freely between tabs before pressing Start 30-Second Rehearsal',
        ],
        urduBody:
          'ریکارڈنگ سے پہلے Echo & Shadow Lines ٹیب میں آواز سن کر جملہ دہرانے کی مشق کریں۔',
        tryItHint:
          'Try opening Echo & Shadow Lines to listen and test Repeat Line on a shadow sentence before you record.',
        targetSelector: '[data-tour="step3-cue-tabs"]',
        fallbackSelector: '[data-tour="step3-starter-frame"]',
      },
      {
        id: 's3-frame',
        eyebrow: 'Never Freeze Mid-Sentence',
        title: 'Rehearsal Question, Hear & Repeat Starter & 3-Step Frame',
        body: 'Test your opener with Hear & Repeat Starter, then follow the numbered 1 -> 2 -> 3 cues so you never stall.',
        highlights: [
          'Hear Starter & Repeat Starter: listen to the opening line and test saying the full sentence aloud before rehearsing',
          '3-Step Speaking Frame (1 -> 2 -> 3): glance down each numbered cue while speaking so your thoughts never stall',
          'Repair Phrases: hear and repeat quick thinking-time phrases whenever you need a calm pause',
        ],
        urduBody:
          'Hear & Repeat Starter سے آغاز آزمائیں اور 3-Step Frame کے ساتھ روانی سے بولیں۔',
        tryItHint:
          'Click Hear Starter and try Repeat Starter right now to lock in your opening sentence before recording.',
        targetSelector: '[data-tour="step3-starter-frame"]',
        fallbackSelector: '.mission-ticket-card',
      },
      {
        id: 's3-keywords',
        eyebrow: 'Live Keyword Radar',
        title: 'Live-Lighting Target Words Radar',
        body: 'Pick 1–2 target words before you record — they light up emerald green ✓ automatically when heard in your voice.',
        highlights: [
          'Choose 1–2 Favorite Words Ahead of Time so they sit ready at the tip of your tongue',
          'Automatic Emerald ✓ Glow: every target word heard in your voice lights up green on verification',
          'Hitting just 1 target word satisfies Step 3’s vocabulary target immediately',
        ],
        urduBody:
          'بولنے سے پہلے 1 یا 2 ہدف الفاظ چنیں — آپ کے بولتے ہی وہ خود سبز ✓ ہو جائیں گے۔',
        tryItHint:
          'Pick 1 or 2 target word chips here right now and plan how to drop them into your answer.',
        targetSelector: '[data-tour="step3-target-words"]',
        fallbackSelector: '[data-tour="step3-starter-frame"]',
      },
      {
        id: 's3-stage',
        eyebrow: '30-Second Rehearsal Mic',
        title: '30-Second Voice Rehearsal, Self-Compare & +20 XP',
        body: 'Record 2–3 calm sentences, claim +20 XP, and tap Play My Rehearsal or Compare (Coach → Me) to hear yourself.',
        highlights: [
          '00:30 Circular Countdown Ring: finish early anytime once you speak 2–3 clear sentences (12s+ is plenty)',
          'Play My Rehearsal & Compare (Coach → Me): hear your in-memory recording right beside the Coach starter (auto-cleared on sign-out)',
          'Verified Transcript & Unlimited Retries: check what was heard, earn +20 XP, and retry freely',
        ],
        urduBody:
          '2 سے 3 پراعتماد جملے ریکارڈ کر کے +20 XP کمائیں اور Compare سے اپنی آواز سنیں۔',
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
        body: 'Step 4 has two quick tabs: pass Grammar (80%+) and Writing (40–120w, 70%+) to earn both green checkmarks ✓.',
        highlights: [
          'Grammar Tab (≥ 80%): solve the lesson’s sentence puzzles and read instant explanations',
          'Writing Tab (40–120w, ≥ 70%): write a short paragraph using at least 2 target keywords',
          'Live Tab Checkmarks (✓): see immediately which half is passed and which half remains',
        ],
        urduBody:
          'چوتھے مرحلے کے دو حصے ہیں: گرامر (80%+) اور لکھائی (70%+) — دونوں پر ✓ حاصل کریں۔',
        tryItHint:
          'Finish Grammar here first, then switch to the Writing tab right next to it (with its own guided tour!).',
        targetSelector: '[data-tour="step4-mode-tabs"]',
        fallbackSelector: '[aria-label="Grammar or Writing Tab"]',
      },
      {
        id: 's4g-criteria',
        eyebrow: 'Grammar Pass Target',
        title: 'Grammar Mastery Target (Score ≥ 80%)',
        body: 'Score 80% or higher (4/5+) to flip the Grammar bar dark green — missed items can be retried zero-penalty.',
        highlights: [
          'Transparent 80% Threshold: clearly displays your current correct score out of total questions',
          'Zero-Penalty Retries: missing a question never locks you out — fix only missed items',
          'Turns Dark Emerald Green as soon as your checked score reaches 80%+',
        ],
        urduBody:
          'گرامر پاس کرنے کے لیے 80% یا زیادہ اسکور حاصل کریں — غلط سوالات دوبارہ حل کر سکتے ہیں۔',
        tryItHint:
          'Watch this bar update immediately after you click Check My Answers below.',
        targetSelector: '[data-tour="step4-grammar-criteria"]',
        fallbackSelector: '[data-tour="lesson-mastery-criteria"]',
      },
      {
        id: 's4g-layout',
        eyebrow: 'Full Sheet Default & Deck Mode',
        title: 'Full Sheet (Default) vs. Card Deck & Q1–Q5 Pills',
        body: 'Full Sheet shows every puzzle on one page by default — flip to Card Deck anytime for one card at a time.',
        highlights: [
          'Full Sheet (Default): view and answer all questions together without extra clicking',
          'Card Deck Mode: isolate one puzzle at a time with automatic jump to the next unanswered card',
          'Q1–Q5 Status Pills: mark answered dots, emerald ✓ correct answers, and crimson ! items to fix',
        ],
        urduBody:
          'Full Sheet میں تمام سوالات ایک ساتھ ہیں؛ ایک سوال پر توجہ کے لیے Card Deck چنیں۔',
        tryItHint:
          'Notice Full Sheet is already selected by default — click Card Deck anytime if you prefer single-card focus.',
        targetSelector: '[data-tour="step4-layout-toolbar"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 's4g-questions',
        eyebrow: 'Interactive Sentence Puzzles',
        title: 'Word-Tile Sentence Puzzles & Instant Explanations',
        body: 'Tap tile A, B, or C to snap natural English into each blank, then read the quick Why note after checking.',
        highlights: [
          'Live Sentence Blank Preview: your chosen option fills directly into the sentence so you can read it naturally',
          'Category Badges: shows whether each item tests Verb Tense, Connector, Structure, or Spot the Error',
          'Instant "Why:" Coaching Notes: explain every answer right below the card after you check',
        ],
        urduBody:
          'A، B یا C ٹائل چن کر خالی جگہ پُر کریں اور جانچ کے بعد "Why:" وضاحت پڑھیں۔',
        tryItHint:
          'Tap an option tile on Q1 right now and watch it snap directly into the sentence blank.',
        targetSelector: '[data-tour="step4-grammar-questions"]',
        fallbackSelector: '.puzzle-deck-body',
      },
      {
        id: 's4g-footer',
        eyebrow: 'Smart Check & Retry Missed',
        title: 'Check My Answers, Smart Retry Missed & Switch to Writing ->',
        body: 'Click Check My Answers — Retry Missed keeps correct items green so you fix only slips, then jump to Writing.',
        highlights: [
          'Check My Answers: grades your sheet immediately and updates your Mastery Criteria bar',
          'Smart Retry Missed Questions: keeps every correct answer locked green so you fix only missed ones',
          'Switch to Writing ->: jumps straight into the Guided Writing pad and opens the Writing guide',
        ],
        urduBody:
          'Check My Answers دبائیں؛ غلطی پر صرف غلط سوالات دہرائیں، پھر Switch to Writing پر جائیں۔',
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
        body: 'Aim for 40–120 words, weave in 2+ target keywords, and score 70%+ to pass the Writing half of Step 4.',
        highlights: [
          '40–120 Words: a crisp 3–5 sentence paragraph is the exact sweet spot',
          'At Least 2 Target Keywords: weave today’s lesson vocabulary naturally into your sentences',
          'Coach Rubric Score ≥ 70%: evaluates clarity, tense accuracy, and topic focus',
        ],
        urduBody:
          'لکھائی پاس کرنے کے لیے 40 تا 120 الفاظ، 2 ہدف الفاظ اور 70%+ کوچ اسکور حاصل کریں۔',
        tryItHint:
          'Check these 3 target pills — the word-count and keyword chips turn green live while you type!',
        targetSelector: '[data-tour="step4-writing-criteria"]',
        fallbackSelector: '[data-tour="lesson-mastery-criteria"]',
      },
      {
        id: 's4w-sidebar',
        eyebrow: 'Live Writing Coach Rail',
        title: 'Color-Graded Word Gauge, Live Green Target Keywords & Sample Peek',
        body: 'Watch your Word Gauge climb green as you type, light up 2+ keyword chips, or peek at the model sample.',
        highlights: [
          'Word Gauge (0 / 40–120w): shifts from Red -> Orange -> Light Green -> Dark Green as you write',
          'Live Target Keywords: each chip lights up emerald green (✓) the second you type that word',
          'Peek at Model Sample & Checklist: view an inspiration example and tick off quality checks before submitting',
        ],
        urduBody:
          'ورڈ گیج کو سبز ہوتے دیکھیں، ہدف الفاظ روشن کریں، یا ماڈل مثال پر نظر ڈالیں۔',
        tryItHint:
          'Try clicking Peek at Model Sample here if you want to see how a strong 3–5 sentence answer looks.',
        targetSelector: '[data-tour="step4-writing-sidebar"]',
        fallbackSelector: '.writing-studio-sidebar',
      },
      {
        id: 's4w-editor',
        eyebrow: 'Auto-Saving Writing Pad',
        title: 'Auto-Saving Writing Pad',
        body: 'Write 3–5 clear sentences in your own words — your draft auto-saves continuously and wipes cleanly on sign-out.',
        highlights: [
          'Continuous Auto-Save: protects your draft automatically after every pause in typing',
          'Shared Lab Privacy: signing out wipes local device drafts so the next classmate starts fresh',
          'Write Naturally: focus on clear, complete sentences using today’s speaking pattern',
        ],
        urduBody:
          '3 سے 5 واضح جملے لکھیں — آپ کا ڈرافٹ خود محفوظ ہوتا ہے اور سائن آؤٹ پر صاف ہو جاتا ہے۔',
        tryItHint:
          'Click inside the writing box and type your first sentence — watch the Word Gauge respond live.',
        targetSelector: '[data-tour="step4-writing-editor"]',
        fallbackSelector: '#lessonWritingInput',
      },
      {
        id: 's4w-actions',
        eyebrow: 'Instant Rubric Coaching',
        title: 'Check My Writing, Coach Rubric Feedback & Revision Steps',
        body: 'Hit Check My Writing for an instant 0–100 score and quick revision tips — or use Save Draft anytime.',
        highlights: [
          'Save Draft & Try Sample Text: save manually anytime or load a sample to see how evaluation works',
          'Check My Writing: returns a 0–100 score, encouraging notes, tense tips & matched vocabulary badges',
          'Actionable Revision Steps: if under 70%, follow the quick bullet tips and re-check to unlock Step 5',
        ],
        urduBody:
          'فوری اسکور اور اصلاحی مشوروں کے لیے Check My Writing پر کلک کریں۔',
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
        body: 'Finish Steps 1–4 to claim +50 Fluency XP automatically — or tap any Go to Step X button to wrap up fast.',
        highlights: [
          '+50 Fluency XP Milestone: awarded automatically the moment Steps 1–4 are all green',
          '1-Click Go to Step X -> Buttons: if any beat is still pending, jump straight back without hunting',
          'Live XP Sync: your Topbar Fluency XP and Unit Progress ring update immediately',
        ],
        urduBody:
          'پہلے چار مراحل مکمل کر کے +50 Fluency XP کمائیں یا باقی مرحلے پر ایک کلک میں جائیں۔',
        tryItHint:
          'Check this banner — if any earlier step is listed, tap Go to Step X -> to claim your +50 XP.',
        targetSelector: '[data-tour="step5-milestone-banner"]',
        fallbackSelector: '.summary-launchpad',
      },
      {
        id: 's5-studio',
        eyebrow: 'Live Speaking Handoff',
        title: 'Open AI Speaking Studio (Live Conversation on This Lesson!)',
        body: 'Launch a live AI conversation pre-loaded with this lesson’s topic and unlock your 6-Skill Fluency Radar.',
        highlights: [
          'Pre-Loaded Lesson Topic: your AI Coach opens a live back-and-forth chat tuned to this lesson',
          'Solo 1-on-1 or 2-Up Classmate Partner: practice alone or switch to 4-round co-op with a lab partner',
          '6-Skill Fluency Radar: unlock detailed pronunciation, grammar & sentence upgrade cards after Turn 1',
        ],
        urduBody:
          'اسی سبق کے موضوع پر اے آئی کوچ کے ساتھ لائیو گفتگو شروع کرنے کے لیے یہ بٹن دبائیں۔',
        tryItHint:
          'Click Open AI Speaking Studio right here whenever you are ready for a live voice conversation.',
        targetSelector: '[data-tour="step5-studio-handoff"]',
        fallbackSelector: '.summary-studio-handoff',
      },
      {
        id: 's5-metrics',
        eyebrow: 'Live Progress Snapshot',
        title: 'Live Lesson Snapshot (Steps Completed, Speaking Today, Next Step)',
        body: 'Check your 5/5 step score, verified speaking minutes today, and recommended next move at a glance.',
        highlights: [
          'Steps Completed (out of 5): confirms full 5 / 5 mastery once Steps 1–4 and the milestone are done',
          'Speaking Today (min): tracks your real verified voice minutes across lessons and studios today',
          'Next Step Indicator: keeps your momentum pointing straight into live AI Speaking Studio practice',
        ],
        urduBody:
          'اپنے مکمل مراحل، آج کی اسپیکنگ منٹس اور اگلے قدم کا فوری خلاصہ یہاں دیکھیں۔',
        tryItHint:
          'Check your Steps Completed count here — 5 / 5 means this lesson is completely mastered!',
        targetSelector: '[data-tour="step5-metrics-grid"]',
        fallbackSelector: '.summary-launchpad',
      },
      {
        id: 's5-next',
        eyebrow: 'Keep Your Momentum',
        title: 'Continue Your Learning Hub (Next Lesson, Vocab Deck, Skill Gym, Today)',
        body: 'Keep your streak rolling: jump straight to Next Lesson, Vocab Deck, Skill Gym, or Today’s Studio.',
        highlights: [
          'Next Lesson or Unit Quest Hub: advance smoothly along the connected unit lesson arc',
          'Unit Vocabulary Deck & Unit Skill Gym: drill 3D pronunciation cards or extra 5-question grammar puzzles',
          'Back to Today’s Studio: return to your daily dashboard with this unit still focused',
        ],
        urduBody:
          'یہاں سے فوراً اگلے سبق، وکیبلری ڈیک، اسکل جم یا Today’s Studio پر جائیں۔',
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
    tourBadge: '1-on-1 AI Coach',
    steps: [
      {
        id: 'studio-coach-question',
        eyebrow: 'Face-to-Face AI Coach',
        title: 'Meet Your 1-on-1 AI Speaking Coach',
        body: 'Read or listen to your AI Coach’s question here, and tap Replay Question anytime before recording your answer.',
        highlights: [
          'Live Coach Question: see and hear your current speaking question inside the green Coach card',
          'Replay Question: tap anytime to listen to the AI Coach repeat the question aloud',
          '5-Turn Tracker: follow your progress across all 5 turns toward your 6-skill feedback report',
        ],
        urduBody:
          'یہاں اپنے AI کوچ کا سوال پڑھیں یا سنیں، اور بولنے سے پہلے جب چاہیں Replay Question دبائیں۔',
        tryItHint:
          'Tap Replay Question inside the green Coach card anytime you want to hear the question again.',
        targetSelector: '[data-tour="studio-coach-spotlight"]',
        fallbackSelector: '.studio-coach-spotlight',
      },
      {
        id: 'studio-audio',
        eyebrow: 'Headset & Pacing Controls',
        title: 'Test Mic & Speakers + Set 0.85x Calm Coach',
        body: 'Run a 10s headset check before Turn 1 and set Coach voice speed to 0.85x Calm whenever you want slower audio.',
        highlights: [
          'Mic & Speakers Check: 10-second workstation check confirms audio input and shows ✓ Mic Ready',
          '3 Coach Speeds: switch between 0.85x Calm, 1.0x Natural, and 1.15x Energetic anytime',
          'Latest Feedback & Verified Timer: open your 6-Skill Radar & Voice-Duel retries anytime alongside the live verified speaking clock',
        ],
        urduBody:
          'بولنے سے پہلے Mic & Speakers چیک کریں اور ضرورت پر 0.85x Calm رفتار منتخب کریں۔',
        tryItHint:
          'Click Mic & Speakers Check right here if this is your first turn at this computer.',
        targetSelector: '[data-tour="studio-audio-controls"]',
        fallbackSelector: '.studio-top-hud-right',
      },
      {
        id: 'studio-topic-hints',
        eyebrow: 'Mission & Starter Cues',
        title: 'Choose Your Topic, Mic Mode & Practice Cue Chips',
        body: 'Pick your topic, tap any starter chip for single-cue warm-up, or expand the Lab Mic pill for Hold/Space.',
        highlights: [
          'Topic Switcher: pick from stage-curated school topics before your first spoken turn',
          'Single-Active-Cue Warm-Up: tap any starter chip to reveal Hear Cue and Practice Cue with instant spoken feedback',
          'Collapsed Lab Mic Pill: expand anytime to switch Click/Hold to Speak or toggle the Spacebar shortcut',
        ],
        urduBody:
          'یہاں سے موضوع بدلیں، کسی ایک کیو چپ پر وارم اپ کریں، یا Lab Mic کھول کر Hold to Speak چنیں۔',
        tryItHint:
          'Tap any starter chip on the left to warm up with Hear Cue and Practice Cue, or expand Lab Mic.',
        targetSelector: '.studio-context-rail',
        fallbackSelector: '[data-tour="studio-stage"]',
      },
      {
        id: 'studio-mic',
        eyebrow: 'Natural Voice Turns',
        title: 'Click or Hold to Speak Naturally (+20 XP)',
        body: 'Press the mic and speak 2–4 natural sentences — SpeakUp replies warmly and lets you replay your own voice.',
        highlights: [
          'Press once to start recording and again to stop (or hold in Hold to Speak mode)',
          'Live transcript appends to the conversation stream with a Play your recorded voice button',
          'Wi-Fi Resilience: if school Wi-Fi blips, your recording is preserved for 1-click retry',
        ],
        urduBody:
          'مائیک دبا کر 2 سے 4 قدرتی جملے بولیں اور ہر باری کے بعد اپنی آواز دوبارہ سنیں۔',
        tryItHint:
          'Click the microphone button when ready — you can replay your own voice after every turn.',
        targetSelector: '.studio-mic-btn',
        fallbackSelector: '[data-tour="studio-stage"]',
      },
      {
        id: 'studio-feedback',
        eyebrow: '6-Skill Fluency Radar',
        title: 'Unlock Your 6-Skill Feedback After 1+ Turns',
        body: 'Just 1 spoken turn unlocks View Feedback with your 6-Skill Fluency Radar and bonus-XP sentence retries.',
        highlights: [
          'Unlocks immediately after Turn 1 — aim for 2–4 turns for the richest rubric insights',
          'Evaluates Clarity, Grammar, Vocabulary, Sentence Structure, Fluency & Staying on Topic',
          'Includes Voice-Duel retry cards so you can say upgraded sentences aloud for bonus XP',
        ],
        urduBody:
          'صرف ایک باری کے بعد View Feedback دبا کر 6 مہارتوں کی رپورٹ اور بونس XP حاصل کریں۔',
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
        eyebrow: 'Online Pair Key Co-Op Lab',
        title: 'Welcome to 2-Up Online Classmate Co-Op!',
        body: 'Pick or shuffle your Co-Op topic here, then connect with a classmate on any device to complete 4 live rounds (+25 XP).',
        highlights: [
          'Pick or shuffle any curated Co-Op speaking topic right inside the arena banner',
          'Connect live with a classmate across two student accounts on any device using a Pair Key',
          'Complete all 4 alternating rounds to unlock the Co-Op Scorecard and +25 Fluency XP',
        ],
        urduBody:
          'یہاں موضوع چنیں اور عارضی Pair Key کے ذریعے کسی بھی ڈیوائس پر ہم جماعت کے ساتھ 4 راؤنڈز مکمل کریں (+25 XP)۔',
        tryItHint:
          'Choose or shuffle a Co-Op speaking topic here before generating or joining a Pair Key.',
        targetSelector: '[data-tour="partner-arena-header"]',
        fallbackSelector: '.partner-arena-banner',
      },
      {
        id: 'partner-names',
        eyebrow: 'Cross-Account Temporary Pairing',
        title: 'Pair Two Accounts with a Temporary Key',
        body: 'Host clicks Generate Pair Key for a 10-minute 6-character code, while Guest enters that key and taps Pair & Join.',
        highlights: [
          'Seat A (Host) enters a display name and clicks Generate Pair Key for a 10-minute 6-character code',
          'Seat B (Guest) enters their display name and the 6-character key, then taps Pair & Join',
          'Instant Clean Disconnect: rooms close cleanly when you disconnect or sign out on shared lab PCs',
        ],
        urduBody:
          'میزبان Generate Pair Key دبائے اور مہمان 6 حروف کی Pair Key درج کر کے Pair & Join پر کلک کرے۔',
        tryItHint:
          'Click Generate Pair Key on Seat A or enter your classmate’s 6-character key on Seat B to connect.',
        targetSelector: '[data-tour="partner-name-inputs"]',
        fallbackSelector: '.partner-pair-lobby-card',
      },
      {
        id: 'partner-rounds',
        eyebrow: '4-Round Turn Structure',
        title: 'The 4-Round Speaking Baton (R1 → R4)',
        body: 'Track all 4 live rounds here: Seat A opens (R1) and gives an example (R3); Seat B asks Why/How (R2) and wraps up (R4).',
        highlights: [
          'R1 (Seat A): Open the topic with your main idea in 2–3 clear sentences',
          'R2 (Seat B): Paraphrase one point from Seat A and ask a polite Why or How question',
          'R3 (Seat A) & R4 (Seat B): Share a concrete example, then summarize both views together',
        ],
        urduBody:
          'چار لائیو راؤنڈز کا تسلسل دیکھیں: آغاز (R1)، سوال (R2)، مثال (R3)، اور خلاصہ (R4)۔',
        tryItHint:
          'Follow the active round badge here as turns pass automatically between Seat A and Seat B.',
        targetSelector: '[data-tour="partner-rounds-strip"]',
        fallbackSelector: '.partner-rounds-strip',
      },
      {
        id: 'partner-baton',
        eyebrow: 'Live Turn Card & Quiet-Lab',
        title: 'Record Your Turn or Use Quiet-Lab Typed Mode',
        body: 'When it is your seat’s turn, press Record Round to speak aloud or use Quiet-Lab Typed Turn when practicing without a mic.',
        highlights: [
          'Record Round captures your live spoken response and syncs the verified transcript to your classmate',
          'Quiet-Lab Typed Turn lets you type a full sentence when practicing in a quiet lab without a mic',
          'While your classmate is speaking, listen and prepare to build on their ideas on your next round',
        ],
        urduBody:
          'اپنی باری پر Record Round دبا کر بولیں یا بغیر مائیک کے Quiet-Lab Typed Turn استعمال کریں۔',
        tryItHint:
          'Once paired, press Record Round or Quiet-Lab Typed Turn whenever your seat holds the mic.',
        targetSelector: '[data-tour="partner-active-baton"]',
        fallbackSelector: '.partner-pair-lobby-card',
      },
      {
        id: 'partner-footer',
        eyebrow: 'Co-Op Scorecard & Replay',
        title: '4/4 Co-Op Scorecard, +25 XP & Live Replay',
        body: 'Replay each turn with Hear Turn as it arrives, unlock your 4/4 Co-Op Scorecard and +25 XP, or tap New Topic Rematch!',
        highlights: [
          'Replay any completed turn aloud with Hear Turn in the Co-Op Dialogue Script below',
          'Finish all 4 rounds to unlock your Dialogue Score, role-goal checks, and +25 Fluency XP',
          'Tap New Topic Rematch to stay paired with the same classmate on a fresh speaking topic',
        ],
        urduBody:
          'ہر باری کو Hear Turn سے دوبارہ سنیں، 4/4 اسکورکارڈ اور +25 XP جیتیں، یا New Topic Rematch شروع کریں۔',
        tryItHint:
          'Complete all 4 rounds to unlock your Co-Op Scorecard, or tap New Topic Rematch for another round.',
        targetSelector: '[data-tour="partner-pair-lobby"]',
        fallbackSelector: '.partner-arena-banner',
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
        body: 'Browse spoken words from any of the 24 open units without changing your active lesson on Today’s Studio.',
        highlights: [
          'Stage-Grouped Unit Picker: focus on one unit’s vocabulary or browse all open units across 4 stages at once',
          'Live Search & Status Filters: filter by All, Needs Practice, or Verified pronunciation',
          'Zero Disruption: drilling words here never resets your active lesson progress',
        ],
        urduBody:
          'کسی بھی یونٹ کے الفاظ کی مشق کریں — اس سے آپ کا فعال سبق متاثر نہیں ہوگا۔',
        tryItHint:
          'Choose any unit from the dropdown to focus on its exact target vocabulary.',
        targetSelector: '[data-tour="vocab-unit-filter"]',
        fallbackSelector: '.game-unit-select-wrap',
      },
      {
        id: 'vocab-view',
        eyebrow: '2 Flashcard Layout Modes',
        title: 'Switch Between All Cards Grid & Flashcard Deck',
        body: 'Scan words side-by-side on All Cards Grid, or flip 1-by-1 in Flashcard Deck (Sound & Stress Gym lives in Practice).',
        highlights: [
          'All Cards Grid (Default): skim meanings, IPA guides, and Nastaliq Urdu translations side-by-side with instant audio and voice checks',
          'Flashcard Deck: focused 1-card view with Recall Flip Challenge & ← / → keyboard navigation',
          'Sound & Stress Gym: launch anytime from the Practice menu or sub-nav bar',
        ],
        urduBody:
          'All Cards Grid اور Flashcard Deck کے درمیان کسی بھی وقت سوئچ کریں۔',
        tryItHint:
          'Switch between All Cards Grid and Flashcard Deck here anytime.',
        targetSelector: '[data-tour="vocab-view-switcher"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'vocab-deck',
        eyebrow: 'Stress First, Then Whole Sentence',
        title: 'Word Stress Warm-Up, Context Meaning & Repeat Whole Sentence (+5 XP)',
        body: 'Warm up the stressed word first, then hit Repeat Whole Sentence (+5 XP) for instant word-by-word coaching.',
        highlights: [
          '1. Word Stress & Warm Up Word: check the CAPS syllable beat, hear 0.85x Slow / 1.0x Natural, and test the word first',
          '2. Context Sentence & Repeat Whole Sentence (+5 XP): repeat the full example sentence aloud to verify the word in natural context',
          '3. Instant Diagnostic Popup & Self-Compare: incomplete or slipped sentences open word-by-word coaching with live retry and Coach-vs-You playback',
        ],
        urduBody:
          'پہلے لفظ کا زور آزمائیں، پھر Repeat Whole Sentence (+5 XP) دبا کر پورا جملہ بولیں۔',
        tryItHint:
          'Warm up the stressed word at the top, hear the sentence, then click Repeat Whole Sentence (+5 XP) to verify full-sentence delivery.',
        targetSelector: '[data-tour="vocab-stage"]',
        fallbackSelector: '.vocab-deck-stage',
      },
      {
        id: 'vocab-workout',
        eyebrow: 'Sound & Stress Gym',
        title: 'Pakistani Minimal-Pair Ear Checks, Syllable Tapping & Diagnostic Coaching',
        body: 'Sharpen tricky /v/-/w/, /p/-/f/, and -ed sound pairs and tap stressed syllables with instant voice feedback.',
        highlights: [
          'Minimal-Pair Ear & Voice (12): test your ear on /v/ vs. /w/, /p/ vs. /f/, Past -ed, and /θ/ vs. /t/, then repeat the full contrast sentence with instant popup coaching',
          'Unit Syllable-Stress Tapper: tap the strongest syllable beat on multi-syllable curriculum words and click Say With Beat (+5 XP)',
          'Side-by-Side Voice Check: compare your contrast sentence or stressed word directly against the Coach voice',
        ],
        urduBody:
          'مشکل آوازوں کے جوڑوں اور الفاظ کے زور والے حصے پر ٹیپ کر کے فوری تلفظ کی مشق کریں۔',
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
        body: 'Zero-penalty workout room! Pick any open unit across 4 stages to drill grammar or writing risk-free.',
        highlights: [
          'All Open Units Ready: choose any unit from Foundation through Advanced to drill right away',
          'Zero-Penalty Star Streak: build accuracy momentum without risking lesson locks',
          'Safe Sandbox: your Today’s Studio active lesson stays completely untouched',
        ],
        urduBody:
          'اسکل جم میں کسی بھی یونٹ کی گرامر یا لکھائی کی آزاد مشق کریں — فعال سبق محفوظ رہے گا۔',
        tryItHint:
          'Pick the unit you want to drill from the Unit selector above.',
        targetSelector: '[data-tour="gym-unit-filter"]',
        fallbackSelector: '#skillGymUnitSelect',
      },
      {
        id: 'gym-mode',
        eyebrow: 'Grammar & Guided Writing',
        title: 'Switch Between Word-Tile Grammar & Guided Writing',
        body: 'Snap word tiles into grammar blanks or write short paragraphs while target keyword chips light up green live.',
        highlights: [
          'Grammar Pattern Gym: snap crisp word tiles into sentence blanks and review clear explanations',
          'Guided Writing Studio: watch target unit keywords light up emerald green live as you write',
          'Auto-Saving Drafts: your writing draft saves automatically while you polish your ideas',
        ],
        urduBody:
          'ٹائل چن کر گرامر مکمل کریں یا رائٹنگ موڈ میں ہدف الفاظ کی لائٹس سبز کریں۔',
        tryItHint:
          'Use these mode tabs to switch between Grammar Pattern Gym and Guided Writing Studio.',
        targetSelector: '[data-tour="gym-mode-tabs"]',
        fallbackSelector: '[aria-label="Skill Gym practice mode"]',
      },
      {
        id: 'gym-layout',
        eyebrow: 'Focused Deck or Full Sheet',
        title: 'Practice Card-by-Card or on One Full Sheet',
        body: 'Full Sheet opens all 5 puzzles at once by default, or switch to Card Deck for calm one-card-at-a-time focus.',
        highlights: [
          'Full Sheet (Default): view all 5 grammar questions together before clicking Check Extra Drill',
          'Card Deck: focus on one sentence puzzle at a time with Q1–Q5 jumper pills',
          'Instant Color Feedback: see exact green matches and natural-form fixes after checking',
        ],
        urduBody:
          'پانچوں سوالات ایک ساتھ دیکھنے کے لیے Full Sheet یا ایک سوال کے لیے Card Deck چنیں۔',
        tryItHint:
          'Try switching between Card Deck and Full Sheet to find what feels clearest.',
        targetSelector: '[data-tour="gym-view-switcher"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'gym-drill',
        eyebrow: 'Endless Fresh Practice',
        title: 'Generate Fresh 5-Question Drills Anytime',
        body: 'Finished this set? Tap Generate Fresh Drill anytime for a brand-new 5-question round or writing topic.',
        highlights: [
          'Fresh 5-Question Sets: generates new contextual sentences aligned to the chosen unit’s skills',
          'Fresh Writing Topics: creates a new paragraph mission with updated rubric keywords',
          'Unit Default Reset: return to the curated core unit drill anytime in one click',
        ],
        urduBody:
          'نئے 5 سوالات یا تازہ تحریری موضوع کے لیے Generate Fresh Drill پر کلک کریں۔',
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
        body: 'Every unit packs 2 real-world multi-voice dialogues — pick any unit or toggle Quest 1 & 2 for +20 XP.',
        highlights: [
          'Stage-Grouped Unit Selector: jump to any of the 24 open units across Foundation through Advanced',
          '2 Quests Per Unit: toggle between Quest 1 and Quest 2 for varied real-life conversations',
          'Zero Lesson Disruption: extra listening practice earns +20 XP while keeping Today’s Studio untouched',
        ],
        urduBody:
          'ہر یونٹ میں 2 مکالماتی کوئسٹ ہیں — کوئی بھی یونٹ یا کوئسٹ چنیں اور +20 XP کمائیں۔',
        tryItHint:
          'Choose a unit from the dropdown or toggle between Quest 1 and Quest 2 here.',
        targetSelector: '[data-tour="listening-unit-filter"]',
        fallbackSelector: '#listeningUnitSelect',
      },
      {
        id: 'listening-audio',
        eyebrow: 'Beat 1 · Listen Before Reading',
        title: 'Hear Multi-Voice Audio First While the Transcript Stays Veiled',
        body: 'Hit Play Scene Audio at 0.85x or 1.0x ear-first, or tap No Speakers / Quiet-Lab in the top bar for text mode.',
        highlights: [
          'Character-Matched Voices: distinct natural voices speak each turn while the active turn pill highlights live',
          '0.85x Calm vs. 1.0x Natural: slow down tricky phrases anytime without losing clarity',
          'No Speakers / Quiet-Lab Button: speakerless school PCs can toggle Quiet-Lab right in the Beat 1 top audio bar to unlock the reading transcript',
        ],
        urduBody:
          'پہلے Play Scene Audio سنیں اور بولنے والے کردار پر نظر رکھیں — تحریر بعد میں کھلے گی۔',
        tryItHint:
          'Tap Play Scene Audio now and follow which speaker is talking on each turn.',
        targetSelector: '[data-tour="listening-audio-stage"]',
        fallbackSelector: '[aria-label="Beat 1: Ear-first multi-voice audio scene"]',
      },
      {
        id: 'listening-checks',
        eyebrow: 'Beat 2 · Comprehension Unlock',
        title: 'Pass 2 Quick Checks to Unlock Synced Transcript & Repeat Turn',
        body: 'Solve 2 quick meaning checks to unlock the full transcript, Urdu glosses, and Repeat Turn shadowing.',
        highlights: [
          '2 Meaning-Focused Checks: verify both the speakers’ main goal and a key detail from the scene',
          'Replay at 0.85x & Retry Missed: already-correct answers stay locked green while you re-listen to missed items',
          'Unlocked Transcript Shadowing: tap Listen and Repeat Turn on any unlocked line for whole-sentence pronunciation feedback',
        ],
        urduBody:
          'دو مختصر سوالات حل کریں تاکہ مکمل مکالمہ، اردو ترجمہ اور Repeat Turn کھل جائیں۔',
        tryItHint:
          'Select options A, B, or C for both questions, click Check & Unlock Transcript, then try Repeat Turn on a dialogue line.',
        targetSelector: '[data-tour="listening-comprehension"]',
        fallbackSelector: '[aria-label="Beat 2: Comprehension checks"]',
      },
      {
        id: 'listening-summary',
        eyebrow: 'Beat 3 · Spoken Summary Output',
        title: 'Record a 20-Second Spoken Summary & Replay Your Voice (+20 XP)',
        body: 'Summarize the scene in 2–3 sentences with 1 glowing keyword to earn +20 XP, then tap Play My Summary.',
        highlights: [
          'Clear 3-Check Bar: speak at least 6 seconds, 10+ words, and weave in 1+ green scene keyword',
          'In-Memory Play My Summary: listen back to your own spoken summary (auto-wiped on sign-out)',
          '+20 Fluency XP & Daily Streak: verified spoken summaries award real server-backed XP immediately',
        ],
        urduBody:
          '2 سے 3 جملوں میں خلاصہ بولیں، 1 ہدف لفظ شامل کریں اور +20 XP کما کر اپنی آواز سنیں۔',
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
        body: 'Check your Strongest and Focus Next tiles plus 6 accent-neutral skill bars — clarity beats accent every time.',
        highlights: [
          '6-Axis Fluency Radar + Strongest & Focus Next Tiles: pinpoint your top skill and #1 next upgrade immediately',
          'Color-Graded Bars: Red -> Orange -> Light Green -> Dark Green bands highlight exact growth',
          'Accent-Neutral Scoring: focuses on clear, steady communication rather than imitating foreign accents',
        ],
        urduBody:
          'Strongest اور Focus Next ٹائلز کے ساتھ 6 مہارتوں کے بارز دیکھیں — واضح تلفظ لہجے سے زیادہ اہم ہے۔',
        tryItHint:
          'Check your Strongest and Focus Next tiles and review the 6 skill rows here.',
        targetSelector: '[data-tour="feedback-rubric"]',
        fallbackSelector: '.skill-row',
      },
      {
        id: 'feedback-filter',
        eyebrow: 'Focused Retry Queue',
        title: 'Filter Down to Sentences That Still Need a Retry',
        body: 'Tap Needs Retry to isolate unpracticed coaching cards and turn every spoken upgrade into quick bonus XP.',
        highlights: [
          'All Cards vs. Needs Retry: focus strictly on sentences you have not yet practiced aloud',
          'Live Completion Counter: tracks how many coaching retries you have mastered in this session',
        ],
        urduBody:
          'Needs Retry فلٹر سے صرف باقی رہ جانے والے جملوں کی فوری دہرائی کریں۔',
        tryItHint:
          'Tap Needs Retry to isolate the quickest bonus-XP speaking upgrades.',
        targetSelector: '[data-tour="feedback-filter"]',
        fallbackSelector: '.deck-view-switcher',
      },
      {
        id: 'feedback-retry',
        eyebrow: 'Learn by Saying It Better',
        title: 'Compare, Listen & Repeat the Complete Improved Sentence (+35 XP)',
        body: 'Compare your sentence to the upgrade, hear 0.85x/1.0x audio, and repeat the full sentence aloud for +35 XP.',
        highlights: [
          'Side-by-Side Comparison: contrasts "1. What You Said" with "2. Try Saying It Like This"',
          'Dual-Speed Model Audio: hear the natural version at 0.85x Slow or 1.0x Natural pace',
          'Whole-Sentence Retry & Instant Popup Coaching: repeat the full sentence for +35 Fluency XP, with automatic word-by-word coaching if incomplete',
        ],
        urduBody:
          'بہتر جملہ سنیں اور پورا جملہ بلند آواز میں دہرا کر +35 Fluency XP کمائیں۔',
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
        body: 'Track overall path mastery, XP, and earned milestone badges in one place — press Ctrl+P for a clean A4 sheet.',
        highlights: [
          'Live Overall Mastery Ring & KPI Strip: tracks total progress, XP, and open units',
          '5 Milestone Badges: unlock deterministic fluency badges as you complete lessons and speaking sessions',
          'Clean A4 Print Report: press Ctrl+P anytime for a crisp teacher/parent progress sheet',
        ],
        urduBody:
          'اپنی مجموعی پیشرفت، XP اور اعزازات یہاں دیکھیں، یا Ctrl+P سے صاف رپورٹ پرنٹ کریں۔',
        tryItHint:
          'Review your mastery ring and KPI strip here, or press Ctrl+P for an A4 print preview.',
        targetSelector: '[data-tour="progress-summary"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'progress-competencies',
        eyebrow: '5 Balanced Language Skills',
        title: 'Read Your 5 English Competency Bars',
        body: 'Watch all 5 English skills grow from Red to Dark Green — pick your lowest bar to see what to train next.',
        highlights: [
          '5-Competency Pentagon Chart: spot skill balance across all five English domains at a glance',
          '4-Band Progress Bars: shift from Red -> Orange -> Light Green -> Dark Green with real practice',
          'Actionable Next Step: pick your lowest bar to decide which studio to visit next',
        ],
        urduBody:
          'پانچوں انگریزی مہارتوں کو سبز ہوتے دیکھیں اور سب سے کم بار پر اگلی مشق کریں۔',
        tryItHint:
          'Spot your lowest competency bar to decide whether to visit Speaking Studio, Vocab, or Skill Gym next.',
        targetSelector: '[data-tour="progress-competencies"]',
        fallbackSelector: '[role="progressbar"]',
      },
      {
        id: 'progress-units',
        eyebrow: 'Per-Unit Passport Grid',
        title: 'Filter All Open Units & Jump Back to Any Stage',
        body: 'Filter all 24 units by stage using the dropdown, then open any unit or pin it onto Today’s Studio.',
        highlights: [
          'Stage Filter Dropdown: view all open units across 4 stages or narrow down to Foundation, Developing, Intermediate, or Advanced',
          '1-Click Unit Return: open any unit classroom or pin it onto Today’s Studio with Focus Today',
        ],
        urduBody:
          'ڈراپ ڈاؤن سے مرحلہ فلٹر کریں اور ایک کلک میں کوئی بھی یونٹ کھولیں۔',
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
        title: '3 Short Voice Questions (+30 Fluency XP)',
        body: 'Answer 3 relaxed voice questions (~3 min) to get your ideal starting stage and +30 XP — all 24 units stay open.',
        highlights: [
          '3 Graduated Questions: takes about 3 minutes and awards +30 bonus Fluency XP',
          'Personalized Stage Recommendation: highlights Foundation, Developing, or Intermediate as your active start',
          '100% Open Access: all open units across 4 stages remain unlocked regardless of your recommendation',
        ],
        urduBody:
          '3 مختصر سوالات کے جواب بولیں، بہترین آغاز پائیں اور +30 XP کمائیں — تمام یونٹس کھلے رہیں گے۔',
        tryItHint:
          'Tap Listen to Question to hear the question clearly before you record.',
        targetSelector: '[data-tour="placement-hero"]',
        fallbackSelector: '.mualim-card',
      },
      {
        id: 'placement-recorder',
        eyebrow: 'Speak Naturally for 15–30s',
        title: 'Record, Review Your Voice & Re-Record Anytime',
        body: 'Speak 2–4 natural sentences per question — listen back and re-record as often as you like before submitting.',
        highlights: [
          '1-Click Start & Stop Recording with instant verified duration feedback',
          'Re-Record Freely: try any question again before moving to the next question',
          'Honest 3-Bar Skill Preview: see Fluency, Grammar & Vocabulary range at the finish',
        ],
        urduBody:
          'ہر سوال پر 2 سے 4 قدرتی جملے بولیں، سنیں اور چاہیں تو دوبارہ ریکارڈ کریں۔',
        tryItHint:
          'Click the microphone below when ready to try Question 1.',
        targetSelector: '[data-tour="placement-recorder"]',
        fallbackSelector: 'button',
      },
      {
        id: 'placement-skip',
        eyebrow: 'No Headset? Zero Pressure',
        title: 'Skip Anytime & Start Fresh at Unit 1',
        body: 'No headset right now or ready for Unit 1? Skip smoothly with zero penalty — everything stays 100% unlocked.',
        highlights: [
          'Skip Check & Start at Unit 1 returns you immediately to Today’s Studio',
          'All open units across 4 stages and every guided walkthrough remain 100% available',
        ],
        urduBody:
          'اگر ہیڈسیٹ نہ ہو یا سیدھا یونٹ 1 سے شروع کرنا ہو تو بلا جھجک اسکیپ کریں۔',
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
        title: '100% Open-Access IELTS Mastery With Zero Locks',
        body: 'Track all 40 live 5-stage IELTS lessons in the hero mastery box and launch Start M1 Lesson 1 → with zero locks.',
        highlights: [
          'Hero Mastery Box: tracks completed IELTS skill lessons alongside the 100% Open Access status with zero clutter',
          'Single Primary Launch: click Start M1 Lesson 1 → (or Continue) right inside the calm 2-line Hero Command Bar',
        ],
        urduBody:
          'ہیرو ماسٹری باکس میں اپنے 40 IELTS اسباق کی پیشرفت دیکھیں اور بغیر کسی لاک کے فوراً M1 Lesson 1 شروع کریں۔',
        tryItHint:
          'Check your IELTS mastery progress in the Hero or click Start M1 Lesson 1 → to begin immediately.',
        targetSelector: '[data-tour="ielts-advisory-banner"]',
        fallbackSelector: '.ielts-hero',
      },
      {
        id: 'ielts-hub-track',
        eyebrow: 'Academic vs. General Training',
        title: 'Choose Your IELTS Track, Target Band & Lesson Filter',
        body: 'Choose track, band, and filter from three quick dropdowns, then use Quick-Jump pills or Expand All below.',
        highlights: [
          'Active IELTS Track & Lesson Filter Dropdowns: switch tracks anytime with live visual highlights showing added and filtered lessons',
          'Co-Located Quick-Jump Pills & Expand All: jump directly to M1–M6, M7 Dossiers, M8 Recall/Mocks, or toggle all modules inline',
        ],
        urduBody:
          'تینوں ڈراپ ڈاؤن مینو سے ٹریک، بینڈ اور فلٹر چنیں، اور نیچے Quick-Jump یا Expand All استعمال کریں۔',
        tryItHint:
          'Switch Track or Filter above, or tap any Quick-Jump pill or Expand All right inside this bar.',
        targetSelector: '[data-tour="ielts-track-switcher"]',
        fallbackSelector: '.ielts-controls-card',
      },
      {
        id: 'ielts-hub-modules',
        eyebrow: 'M1–M8 Exam Roadmap',
        title: 'Explore All 8 Modules, M7 Synthesis Forge & 40-Item M8 Mocks',
        body: 'Use Quick-Jump pills, tap any M1–M8 Module card, or click Expand All to open lessons, dossiers, and mocks.',
        highlights: [
          'Collapsible Module Command Cards: click any M1–M8 card or Expand All to open lessons, dossiers, or capstone simulators on demand',
          'M7 Active Synthesis Forge & M8 Endurance Mocks: draft Band 7.5+ concession-refutation paragraphs and launch 40-item mocks or the Spaced Recall Vault',
        ],
        urduBody:
          'کسی بھی M1 تا M8 ماڈیول کارڈ یا Expand All پر کلک کر کے اسباق، ڈوزیئرز اور امتحانات کھولیں۔',
        tryItHint:
          'Click any Module card or Expand All, then launch M1 Lesson 1 to open the 9-band mechanics studio.',
        targetSelector: '[data-tour="ielts-module-grid"]',
        fallbackSelector: '.ielts-modules-stack',
      },
      {
        id: 'ielts-hub-bridges',
        eyebrow: '1-Click Spiral Repair',
        title: 'Jump Back to Core SpeakUp Foundations Anytime',
        body: 'Need a refresher? Tap any Core Refresh: U1 → chip on a lesson card to open its matching core unit lesson.',
        highlights: [
          'Verified Core Refresh: U1 → Chips: open the exact Unit 1–24 refresher in one click without hunting',
          'Zero Re-Teaching Bloat: IELTS lessons stay laser-focused on exam scoring strategy',
        ],
        urduBody:
          'ضرورت پڑنے پر کسی بھی Core Refresh: U1 → چپ پر کلک کر کے متعلقہ بنیادی سبق کھولیں۔',
        tryItHint:
          'Hover or click any Core Refresh: U1 → chip to inspect its linked core SpeakUp lesson.',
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
        body: 'Cruise through 5 exam stages — complete Stage 3 Clause-Tap + Micro-Check, pass Mastery, and prove recall.',
        highlights: [
          'Stage 3 Clause-Tap Noticing & Band-8 Micro-Check: complete BOTH tasks (pinpoint the ceiling-breaching clause AND pass the Band-8 Micro-Check) to turn the Core tab green ✓',
          'Closed-Book Lock: tabs 1–4 lock automatically only while the Stage 5 retrieval timer is running',
        ],
        urduBody:
          'ہر آئی ایل ٹی ایس سبق پانچ مراحل میں چلتا ہے — اصول سمجھیں، مشق کریں اور یادداشت ثابت کریں۔',
        tryItHint:
          'Click any numbered stage tab above to inspect how the 5-stage loop fits together.',
        targetSelector: '[data-tour="ielts-five-stage-stepper"]',
        fallbackSelector: '.ielts-stepper',
      },
      {
        id: 'ielts-lesson-bridges',
        eyebrow: 'Targeted Core Refreshers',
        title: 'Use 1-Click Spiral Foundation Bridges When Needed',
        body: 'Spot a rusty grammar or speaking pattern? Tap any Spiral Bridge chip to refresh the exact Core Unit lesson.',
        highlights: [
          'Direct Core Unit Links: jumps straight to the matching Unit 1–24 foundation lesson',
          'Just-in-Time Repair: missed Mastery items automatically highlight the exact bridge to review',
        ],
        urduBody:
          'کسی اصول میں اضافی مشق کے لیے ایک کلک میں متعلقہ بنیادی سبق کھولیں۔',
        tryItHint:
          'Click any Spiral Foundation Bridge chip here whenever you want a quick core refresher.',
        targetSelector: '[data-tour="ielts-lesson-bridges"]',
        fallbackSelector: '.ielts-spiral-bridges-wrap',
      },
      {
        id: 'ielts-lesson-eli5',
        eyebrow: 'Stage 2 · Intuitive Analogy',
        title: 'Lock In the Everyday & Nastaliq Urdu Mental Model',
        body: 'Stage 2 turns tough examiner rules into a simple everyday analogy with 1-tap audio and an Urdu mental model.',
        highlights: [
          'Audio Analogy Playback: listen to the mental model aloud with one tap',
          'On-Demand Nastaliq Urdu: view the Urdu mental model even when global Urdu glosses are off',
        ],
        urduBody:
          'اسٹیج 2 مشکل امتحانی اصول کو سادہ مثال اور اردو ذہنی خاکے میں بدل دیتا ہے۔',
        tryItHint:
          'Open Stage 2 (ELI5) and tap Hear Analogy or toggle the Urdu Mental Model.',
        targetSelector: '[data-tour="ielts-eli5-card"]',
        fallbackSelector: '.ielts-stage-panel',
      },
      {
        id: 'ielts-lesson-mastery',
        eyebrow: 'Stage 4 · Applied Exam Studio',
        title: 'Run Timed Simulations, 1.0x/0.85x Shadowing & 2-Up Viva Co-Op',
        body: 'Train in each paper’s exam studio — pin reading proofs, shadow 1.0x/0.85x audio models, or run 2-Up Viva Co-Op.',
        highlights: [
          'Paper-Specific Exam Engine: supports Split-Pane Reading proof pinning, 1.0x/0.85x spoken shadowing exemplars, and 2-Up Classmate Viva Co-Op on shared lab PCs',
          'Honest Pass Threshold & Repair: missed items highlight verbatim passage evidence and 1-click Spiral Foundation Bridges',
        ],
        urduBody:
          'اسٹیج 4 میں ہر پرچے کے مخصوص اسٹوڈیو میں وقت کی پابندی کے ساتھ عملی مشق کریں۔',
        tryItHint:
          'Open Stage 4 to pin passage proof spans, test word limits, or simulate your 9-band score under exam rules.',
        targetSelector: '[data-tour="ielts-mastery-stage"]',
        fallbackSelector: '.ielts-stage-panel',
      },
      {
        id: 'ielts-lesson-recall',
        eyebrow: 'Stage 5 · Closed-Book Sprint',
        title: 'Prove Retention Under the Clock & Earn +40 Fluency XP',
        body: 'Launch the closed-book sprint to prove recall without notes, route misses to your Vault, and earn +40 XP.',
        highlights: [
          '67%+ Retention Pass: verifies durable recall while Stages 1–4 notes stay locked',
          '12-Family Error-Genome Vault: clusters missed rules into canonical cross-paper families for 1d, 3d, 7d, and 14d spaced review',
        ],
        urduBody:
          'اسٹیج 5 میں بغیر نوٹس کے یادداشت ثابت کریں اور تمام 5 مراحل پر +40 XP حاصل کریں۔',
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
        body: 'Control your timed exam clock or Vault metrics up top, and toggle Academic vs. General Training before starting.',
        highlights: [
          'Unified Command Header: inspect your countdown clock and compact 4-cell retention metrics in one space-efficient command card',
          'Track Parity: dual-track Reading and Writing retakes swap Academic visuals and General Training tasks cleanly',
        ],
        urduBody:
          'اوپر سے امتحان کا ٹائمر چلائیں یا اکیڈمک اور جنرل ٹریننگ ٹریک منتخب کریں۔',
        tryItHint:
          'Start the exam clock here before working through your questions to build real test-day pacing.',
        targetSelector: '[data-tour="ielts-sim-header"]',
        fallbackSelector: '.ielts-mock-header',
      },
      {
        id: 'ielts-sim-navigation',
        eyebrow: 'Paper & Queue Tabs',
        title: 'Switch Smoothly Across Exam Papers or Recall Queues',
        body: 'Hop between Listening, Reading, Writing, and Speaking — or filter your Spaced Recall Vault by error family.',
        highlights: [
          'Comfortable Queue & Paper Tabs: switch between Due Now, Active Queue, and the 12-Item Diagnostic Vault—or inspect live answered counts per exam paper',
          'Tactile 12-Family Error-Genome Pills: isolate recurring cross-paper weakness families and launch Spiral Bridge repairs in one click',
        ],
        urduBody:
          'یہاں سے چاروں امتحانی پرچوں یا اسپیسڈ ریکال کیو کے درمیان آسانی سے سوئچ کریں۔',
        tryItHint:
          'Click across the paper, queue, or family filter controls above to inspect every section included in this simulation.',
        targetSelector: '[data-tour="ielts-sim-papers"]',
        fallbackSelector: '.ielts-mock-paper-bar',
      },
      {
        id: 'ielts-sim-engine',
        eyebrow: 'Authentic Exam Engine',
        title: 'Execute 40-Item Endurance Papers, 90s/Item Pacing & Commonwealth Ear Rules',
        body: 'Train under real 40-item pacing with single-play Listening, 90s/item Reading, Writing, and 3-part Speaking.',
        highlights: [
          'Real Rubric & Orthography Guardrails: 90s/item endurance pacing gauge, dual UK/US Commonwealth spelling support, and copied-question word discounting stay live',
          'Quiet-Lab Friendly: captions and typed speaking fallback remain available for shared school computer labs',
        ],
        urduBody:
          'اصل آئی ایل ٹی ایس اصولوں کے تحت لسنگ، ریڈنگ، رائٹنگ اور اسپیکنگ کی مکمل مشق کریں۔',
        tryItHint:
          'Work through the active section below—watch the live word-limit and word-count indicators as you answer.',
        targetSelector: '[data-tour="ielts-sim-workspace"]',
        fallbackSelector: '.ielts-mock-workspace',
      },
      {
        id: 'ielts-sim-trf',
        eyebrow: 'Official 9-Band Scorecard',
        title: 'Generate Your Test Report Form & 1-Click Spiral Bridges',
        body: 'Submit for your 9-band Test Report Form with 1-click Spiral Bridges, or level up 12-Family Error-Genome Vault items.',
        highlights: [
          'Transparent Band Math: inspect exact paper bands, raw averages, and weakest-paper examiner diagnostics',
          'Targeted Family & Spiral Repair Links: spot recurring Error-Genome clusters and jump straight into matched Core Units 1–24 lessons',
        ],
        urduBody:
          'جمع کرانے پر 9-بینڈ اسکور کارڈ، کمزور پرچے کی تشخیص اور بنیادی اصلاحی لنکس فوری ملیں گے۔',
        tryItHint:
          'Review your readiness summary here and submit when finished to generate your saved Band Report.',
        targetSelector: '[data-tour="ielts-sim-scorecard"]',
        fallbackSelector: '.ielts-mock-trf',
      },
    ],
  },

  'oet-hub': {
    routeKey: 'oet-hub',
    tourTitle: 'OET 2.0 Clinical Studio Guide',
    tourBadge: 'OET Healthcare',
    steps: [
      {
        id: 'oet-hub-hero',
        eyebrow: 'Clinical Command Banner',
        title: 'Launch Your Next Clinical Lesson & Track O1–O8 Mastery',
        body: 'Resume your current OET lesson in one click, toggle Map or Syllabus view, and follow your inline Priority Path.',
        highlights: [
          'Decluttered Hero Command Bar: one primary Continue CTA, circular mastery ring, and Map/Syllabus switcher',
          'Guided Priority Path & Lesson Badges: take the 12-Min Diagnostic to surface 1-click priority chips and ★ Priority #1–#3 badges right inside O1–O6',
        ],
        urduBody:
          'ہیرو بار سے ایک کلک میں اگلا OET سبق کھولیں، میپ یا سلیبس ویو منتخب کریں اور اپنے ترجیحی اسباق دیکھیں۔',
        tryItHint:
          'Click your primary OET lesson button in the hero or follow the Guided Priority Path bar above Stage 1.',
        targetSelector: '[data-tour="oet-hub-hero"]',
        fallbackSelector: '.oet-hero-banner',
      },
      {
        id: 'oet-hub-controls',
        eyebrow: '5 Active Professions & 10 Regulators',
        title: 'Switch 5 Clinical Professions & 10 Verified 2026 Regulators',
        body: 'Switch across 5 active professions and 10 verified 2026 regulators to view live cutoffs and venue rules.',
        highlights: [
          '5-Profession Parity: switches Writing (O5), Speaking (O6), and Full 185m Mock Arena (O8) cases while Listening and Reading remain shared across all 12 OET professions',
          '10 Verified 2026 Policies: enforces UK HCPC 1,400 aggregate, AHPRA 360 R/S venue-only rules, UK GPhC, UK GDC, UK NMC, and GMC cutoffs live',
        ],
        urduBody:
          'میڈیسن، نرسنگ، فارمیسی، ڈینٹسٹری یا فزیوتھراپی ٹریک منتخب کریں اور 10 تصدیق شدہ 2026 ریگولیٹرز کے عین مطابق قوانین دیکھیں۔',
        tryItHint:
          'Switch across all 5 active profession buttons or select your 2026 regulator from the dropdown above.',
        targetSelector: '[data-tour="oet-track-controls"]',
        fallbackSelector: '.oet-controls-card',
      },
      {
        id: 'oet-hub-checker',
        eyebrow: 'Co-Located Policy & Score Verifier',
        title: 'Verify Single-Sitting, Two-Sitting Floors & UK HCPC Totals',
        body: 'Open Verify Scores & Clubbing beside the regulator menu (or inside Stage 8) to test 1- and 2-sitting totals.',
        highlights: [
          'Co-Located With Regulator Cutoffs: test Sitting 1 and optional 12-month Sitting 2 directly beside your chosen regulator policy',
          'Stage 8 Arena Shortcut: jump straight into the clubbing calculator right after finishing an O8 mock simulation',
        ],
        urduBody:
          'ریگولیٹر مینو کے ساتھ یا Stage 8 میں موجود Verify Scores & Clubbing کھول کر ایک یا دو سٹنگز کے اسکور فوری جانچیں۔',
        tryItHint:
          'Click Verify Scores & Clubbing beside the regulator dropdown to test your Sitting 1 and Sitting 2 totals.',
        targetSelector: '[data-tour="oet-regulator-checker"]',
        fallbackSelector: '.oet-checker-card',
      },
      {
        id: 'oet-hub-modules',
        eyebrow: 'O1–O8 Full Clinical Curriculum',
        title: 'Master 44 Lessons, 80-Idiom Ear Decoder, VSP & Form A/B Mocks',
        body: 'Open 44 O1–O6 lessons, 12 O7 Dossiers, the 80-Idiom Ear Decoder, and Form A/B 84-item endurance mocks.',
        highlights: [
          'Complete Depth Architecture: Redline Surgery & Blind Assessor Calibration (O5), Trust-Gated Virtual Patient OSCEs (O6), and 144 O7 Lay-Register pairs',
          'Zero-Overlap Form A & Form B 185m Endurance Mocks: launch O8-M2 or O8-M3 for 42 Listening + 42 Reading items with Cognitive Fatigue Telemetry',
        ],
        urduBody:
          'تمام 44 فعال کلینیکل اسباق، 80 محاوراتی مریض جملے، O7 ڈوزیئرز اور O8 میں فارم A اور فارم B کے مکمل 185 منٹ ماک امتحانات شروع کریں۔',
        tryItHint:
          'Click Open Lesson on a prescribed module or expand Stage 8 to launch Form A or Form B endurance mocks.',
        targetSelector: '[data-tour="oet-modules-list"]',
        fallbackSelector: '.oet-modules-stack',
      },
    ],
  },

  'oet-lesson': {
    routeKey: 'oet-lesson',
    tourTitle: 'OET 5-Stage Clinical Apprenticeship Guide',
    tourBadge: '5-Stage Clinical Loop',
    steps: [
      {
        id: 'oet-lesson-stepper',
        eyebrow: '5-Stage Clinical Flow',
        title: 'Progress Through Briefing, Pragmatic Shift, Triage, Studio & Recall',
        body: 'Move across five clinical apprenticeship stages from Ward Briefing and Pragmatic Shift to Genome Recall.',
        highlights: [
          'Structured Clinical Progression: Ward Briefing -> Pragmatic Shift -> Triage Sprint -> Clinical Studio -> Genome Recall',
          'Open Stage Navigation: inspect any stage freely while completed stages light up emerald green',
        ],
        urduBody:
          'ہر کلینیکل سبق پانچ مربوط مراحل پر مشتمل ہے — کسی بھی مرحلے پر کلک کر کے آگے پیچھے جا سکتے ہیں۔',
        tryItHint:
          'Click any numbered stage tab above to inspect how the five clinical apprenticeship beats connect.',
        targetSelector: '[data-tour="oet-lesson-stepper"]',
        fallbackSelector: '.oet-stepper',
      },
      {
        id: 'oet-lesson-workspace',
        eyebrow: 'Contrastive Clinical Practice',
        title: 'Unlearn Grade C+ Habits & Lock In Grade B+ Clinical Moves',
        body: 'Contrast Grade C+ OPD habits against Grade B+ clinical models, hear audio, and pass each strategy check.',
        highlights: [
          'Audio Models at 1.0x & 0.85x: listen to natural patient-centered phrasing with male and female clinical voices',
          'Instant Criterion Feedback: every triage item and simulator case explains the exact OET rubric rule',
        ],
        urduBody:
          'گریڈ C+ کی عام عادات اور گریڈ B+ کے معیاری کلینیکل انداز کا موازنہ کریں، آڈیو سنیں اور فوری چیک پاس کریں۔',
        tryItHint:
          'Listen to the model audio and complete the interactive check inside this stage panel.',
        targetSelector: '[data-tour="oet-stage-workspace"]',
        fallbackSelector: '.oet-stage-panel',
      },
      {
        id: 'oet-lesson-bridges',
        eyebrow: 'Optional Core Refreshers',
        title: 'Jump to Matched Core SpeakUp Foundation Lessons Anytime',
        body: 'Open optional Core SpeakUp Foundation Bridges anytime to refresh underlying grammar or speaking skills.',
        highlights: [
          'Zero Re-Teaching Clutter: keeps OET focused on clinical assessment while linking back to Units 1–24 on demand',
          '1-Click Skill Refresher: jump directly to matching formal writing, polite questioning, or summarizing lessons',
        ],
        urduBody:
          'اگر کسی بنیادی گرامر یا گفتگو کے اصول کی دہرائی درکار ہو تو نیچے Core SpeakUp Bridges کھول کر فوری مشق کریں۔',
        tryItHint:
          'Expand the Core SpeakUp Foundation Bridges drawer whenever you want a quick foundation refresher.',
        targetSelector: '[data-tour="oet-lesson-bridges"]',
        fallbackSelector: '.oet-bridges-drawer',
      },
      {
        id: 'oet-lesson-recall',
        eyebrow: 'Stage 5 · 90s Genome Recall',
        title: 'Prove Clinical Retention Under the Clock & Earn +45 Fluency XP',
        body: 'Finish the 90-second closed-book recall check to tag Error-Genome gaps and earn +45 Fluency XP.',
        highlights: [
          '12-Family Clinical Error Genome: any missed question automatically queues into your 1d -> 3d -> 7d -> 14d spaced vault',
          'One-Time +45 Fluency XP Milestone: awarded automatically once all five stages of the clinical lesson pass',
        ],
        urduBody:
          'اسٹیج 5 میں 90 سیکنڈ کا ریکال چیک مکمل کر کے اپنی کمزوریاں محفوظ کریں اور +45 Fluency XP حاصل کریں۔',
        tryItHint:
          'Open Stage 5 when ready and click Start 90-Second Genome Recall Sprint to lock in mastery.',
        targetSelector: '[data-tour="oet-recall-panel"]',
        fallbackSelector: '.oet-stage-panel',
      },
    ],
  },

  'oet-simulation': {
    routeKey: 'oet-simulation',
    tourTitle: 'OET Arena & Error-Genome Vault Guide',
    tourBadge: 'OET Capstone Arena',
    steps: [
      {
        id: 'oet-sim-clock',
        eyebrow: '185-Minute Endurance Command',
        title: 'Switch Form A / Form B Banks, 5 Professions & 10 Regulators',
        body: 'Control your clock, switch Form A/Form B 84-item banks, and select from 5 professions or 10 regulators.',
        highlights: [
          'Zero-Overlap Form A & Form B Banks: sit two distinct 42-Listening + 42-Reading (84-item) full mocks without paper memorization',
          '5-Profession Full-Mock Parity: Medicine, Nursing, Pharmacy, Dentistry, and Physiotherapy all run complete 4-sub-test mocks against 10 verified 2026 regulators',
        ],
        urduBody:
          'اوپر سے ٹائمر، فارم A یا فارم B کا 84 سوالوں پر مشتمل الگ پرچہ، پانچوں فعال پروفیشنز یا 10 ریگولیٹرز منتخب کریں۔',
        tryItHint:
          'Choose Form A or Form B, pick your clinical profession and 2026 regulator, and start the clock here.',
        targetSelector: '[data-tour="oet-sim-header"]',
        fallbackSelector: '.oet-hero-banner',
      },
      {
        id: 'oet-sim-navigation',
        eyebrow: 'Sub-Test & Family Navigation',
        title: 'Switch Sub-Test Papers or Filter 12 Error-Genome Families',
        body: 'Switch across 42-item Listening, 42-item Reading, Writing, and Dual OSCE—or filter your recall vault.',
        highlights: [
          'Instant Paper Switching: inspect live answered counts across all 84 receptive items, 180–200w clinical letters, and Dual OSCE role-plays',
          '12-Family Error-Genome Pills: isolate specific EG-OET-01..12 habits inside your 1d -> 3d -> 7d -> 14d spaced vault',
        ],
        urduBody:
          'یہاں سے چاروں او ای ٹی پرچوں یا 12 ایرر جینوم خاندانوں کے درمیان آسانی سے سوئچ کریں۔',
        tryItHint:
          'Tap across the sub-test paper tabs or Error-Genome family pills above to navigate this simulation.',
        targetSelector: '[data-tour="oet-sim-nav"]',
        fallbackSelector: '.oet-controls-card',
      },
      {
        id: 'oet-sim-engine',
        eyebrow: 'Official 84-Item Clinical Assessment Engine',
        title: 'Train Under ONCE ONLY Audio, 15m Part A Lock & Dual OSCE Rules',
        body: 'Complete 42-item Listening, 20-item 15m Part A, 780–840w Part C, 180–200w letters, and Dual OSCEs.',
        highlights: [
          'Authentic Exam Guardrails: enforces single-play Listening, 15m Part A lock (<= 45s/item benchmark), [¶1]–[¶7] Part C anchors, and Quiet-Lab fallback',
          'Dual-Card OSCE & 2-Up Co-Op: record live voice turns or run peer-observed consultations across all 5 active healthcare tracks',
        ],
        urduBody:
          'اصل او ای ٹی قواعد کے تحت 42 سوالوں کی لسنگ، 42 سوالوں کی ریڈنگ، کلینیکل خط اور OSCE رول پلے مکمل کریں۔',
        tryItHint:
          'Work through the active clinical task below and watch live word-count and pragmatic coaching indicators.',
        targetSelector: '[data-tour="oet-sim-workspace"]',
        fallbackSelector: '.oet-sim-workspace-card',
      },
      {
        id: 'oet-sim-results',
        eyebrow: 'Independent 0–500 Statement & Fatigue Telemetry',
        title: 'Inspect Statement of Results & Q1–Q21 vs. Q22–Q42 Stamina Telemetry',
        body: 'Inspect 0–500 paper verdicts, Early-vs-Late Cognitive Fatigue Telemetry, and 1d–14d repair links here.',
        highlights: [
          'Cognitive Fatigue & Pace Telemetry: compares Early Half (Q1–Q21) vs. Late Half (Q22–Q42) accuracy to flag >= 15pp drop-off plus Part A seconds/item pace',
          'No Averaged Overall Score: every sub-test is verified independently and missed habits route automatically into O8-M1 Spaced Recall',
        ],
        urduBody:
          'جمع کرانے پر ہر پرچے کا الگ 0 تا 500 اسکور، پہلے اور آخری نصف کی تھکاوٹ کی تشخیص اور اسپیسڈ ریکال والٹ لنکس یہاں دیکھیں۔',
        tryItHint:
          'Submit your simulation to generate a printable Statement of Results and inspect your Cognitive Fatigue Telemetry.',
        targetSelector: '[data-tour="oet-sim-scorecard"]',
        fallbackSelector: '.oet-checker-card',
      },
    ],
  },

  'career-hub': {
    routeKey: 'career-hub',
    tourTitle: 'Career & Interviews Studio Guide',
    tourBadge: 'Career Studio',
    steps: [
      {
        id: 'career-hub-hero',
        eyebrow: 'Global Hiring Readiness Command',
        title: 'Launch Your Next Interview Lesson & Track C1–C8 Mastery',
        body: 'Resume your current Career lesson in one click, switch Map or Syllabus view, and open your 6-Story Vault below.',
        highlights: [
          'Calm Hero Command Bar: one focused Continue CTA, circular mastery ring, and inline stage-group filter pills',
          'Inline Priority Badges: complete the 10-Min Diagnostic to tag ★ Priority #1–#3 lessons directly inside C1–C6',
        ],
        urduBody:
          'ہیرو بار سے ایک کلک میں اگلا کیریئر سبق شروع کریں، میپ یا سلیبس ویو بدلیں اور ذیل میں اپنا 6-Story Vault کھولیں۔',
        tryItHint:
          'Click your primary Career lesson button in the hero or switch tracks and hiring bars directly below.',
        targetSelector: '[data-tour="career-hub-hero"]',
        fallbackSelector: '.career-hero-banner',
      },
      {
        id: 'career-hub-controls',
        eyebrow: '5 Career Tracks & 5 Hiring Frameworks',
        title: 'Switch Career Tracks & Verified 2026 Employer Hiring Bars',
        body: 'Switch across 5 active career tracks and 5 global hiring bars to view exact BARS and NHS cutoffs live.',
        highlights: [
          '5 Active Tracks: Software & AI, Product & Consulting, Healthcare & NHS, Global Remote & Ops, and Grad Fellowships',
          '5 Employer Hiring Bars: Big Tech Bar-Raiser, McKinsey 4-Pillar PEI, UK NHS 0–3 Values Panel, HireVue Cold-Camera AVI, and Chevening/Fulbright',
        ],
        urduBody:
          'اپنا کیریئر ٹریک اور 2026 ایمپلائر ہائرنگ فریم ورک منتخب کر کے عین مطابق اسکورنگ قوانین اور وقت کے اصول دیکھیں۔',
        tryItHint:
          'Switch across the 5 track buttons or choose your target employer framework from the menu above.',
        targetSelector: '[data-tour="career-track-controls"]',
        fallbackSelector: '.career-controls-card',
      },
      {
        id: 'career-hub-diagnostic',
        eyebrow: '10-Min Diagnostic & High-ROI Study Plan',
        title: 'Diagnose All 12 Career Error-Genome Habits in 10 Minutes',
        body: 'Run the 10-minute 12-case diagnostic to uncover Error-Genome gaps and unlock a personalized C1–C8 study plan.',
        highlights: [
          '12-Case Rapid Intake: audits collective "we" masking, missing metrics, honorific over-deference, cold-camera pacing, and BLUF standups',
          'Persistent Study Prescription: saves your priority lessons and queues missed Error-Genome tags for 1d–14d spaced recall',
        ],
        urduBody:
          '10 منٹ کا 12 سوالات پر مشتمل تشخیصی ٹیسٹ مکمل کر کے اپنی کمزوریاں جانیں اور ذاتی اسٹڈی پلان حاصل کریں۔',
        tryItHint:
          'Click Start 10-Min Career Diagnostic here to benchmark your baseline BARS readiness.',
        targetSelector: '[data-tour="career-diagnostic-intake"]',
        fallbackSelector: '.career-diagnostic-card',
      },
      {
        id: 'career-hub-modules',
        eyebrow: 'C1–C8 Structured Career Curriculum',
        title: 'Master 40 Skill Lessons, 12 Executive Dossiers & C8 Arena',
        body: 'Open C1 foundation lessons, preview C7 executive audio dossiers, and explore C2–C8 hiring-loop modules below.',
        highlights: [
          'Focused 2-Item Previews: expand any C1–C8 stage cleanly to open live C1 lessons or inspect upcoming wave modules',
          'C7 Executive Audio Dossiers: tap Preview Dossier to hear deferential-to-executive reframes across 12 workplace roles',
        ],
        urduBody:
          'ذیل میں C1 کے فعال اسباق کھولیں، C7 ایگزیکٹو آڈیو ڈوزیئرز سنیں اور C2 سے C8 تک مکمل کیریئر روڈ میپ دیکھیں۔',
        tryItHint:
          'Open any live C1 lesson card or expand Stage 7 to listen to C7 Executive Phrasebook audio pairs.',
        targetSelector: '[data-tour="career-modules-list"]',
        fallbackSelector: '.career-modules-stack',
      },
    ],
  },

  'career-lesson': {
    routeKey: 'career-lesson',
    tourTitle: 'Career 5-Stage Mastery Workspace Guide',
    tourBadge: '5-Stage Career Loop',
    steps: [
      {
        id: 'career-lesson-stepper',
        eyebrow: '5-Stage Mastery Loop',
        title: 'Progress Through Briefing, Contrast, Triage, Studio & Recall',
        body: 'Move across five mastery beats from Hiring Bar Briefing and Pragmatic Contrast to 90-second Genome Recall.',
        highlights: [
          'Structured I-O Flow: Hiring Bar Briefing -> Pragmatic Contrast -> Signal Triage -> Committee Studio -> Genome Recall',
          'Open Stage Navigation: jump freely across stages while completed beats glow emerald green',
        ],
        urduBody:
          'ہر کیریئر سبق پانچ مربوط مراحل پر مشتمل ہے — کسی بھی مرحلے پر کلک کر کے آگے پیچھے جا سکتے ہیں۔',
        tryItHint:
          'Tap any stage tab above to inspect how all five career mastery steps build toward interview fluency.',
        targetSelector: '[data-tour="career-lesson-stepper"]',
        fallbackSelector: '.career-stepper',
      },
      {
        id: 'career-lesson-workspace',
        eyebrow: 'Contrastive Executive Practice',
        title: 'Unlearn Lean-No Habits & Lock In Bar-Raiser Executive Moves',
        body: 'Compare deferential habits against Strong-Hire audio models, triage hiring signals, and pass committee cases.',
        highlights: [
          '1.0x & 0.85x Executive Audio: hear natural flat-hierarchy phrasing delivered with clear comprehensibility pacing',
          'Committee Rationale Feedback: every triage snippet and hiring case explains the exact BARS or NHS scoring rule',
        ],
        urduBody:
          'کمزور انٹرویو عادات اور مضبوط ایگزیکٹو انداز کا موازنہ کریں، آڈیو سنیں اور فوری کمیٹی چیک پاس کریں۔',
        tryItHint:
          'Play the model audio and complete the interactive hiring check inside this workspace panel.',
        targetSelector: '[data-tour="career-stage-workspace"]',
        fallbackSelector: '.career-stage-panel',
      },
      {
        id: 'career-lesson-bridges',
        eyebrow: 'Optional Core Refreshers',
        title: 'Link Back to Core SpeakUp Units 1–24 Whenever Needed',
        body: 'Open optional Core SpeakUp Foundation Bridges anytime to refresh underlying speaking or grammar patterns.',
        highlights: [
          'Zero Re-Teaching Clutter: keeps Career Mastery focused on hiring bars while offering 1-click refreshers to Units 1–24',
          'Targeted Skill Links: jump straight to matched formal communication, persuasion, or concise reporting lessons',
        ],
        urduBody:
          'بنیادی گرامر یا گفتگو کی دہرائی کے لیے نیچے Core SpeakUp Foundation Bridges کھول کر فوراً مشق کریں۔',
        tryItHint:
          'Expand the Core SpeakUp Foundation Bridges drawer whenever you want a quick foundation refresher.',
        targetSelector: '[data-tour="career-lesson-bridges"]',
        fallbackSelector: '.career-bridges-drawer',
      },
      {
        id: 'career-lesson-recall',
        eyebrow: 'Stage 5 · 90s Genome Recall',
        title: 'Lock In Hiring Signals Under the Clock & Earn +45 Fluency XP',
        body: 'Pass the 90-second closed-book recall sprint to queue missed habits for spaced review and earn +45 Fluency XP.',
        highlights: [
          '12-Family Career Error Genome: missed recall items queue automatically into your 1d -> 3d -> 7d -> 14d spaced vault',
          'One-Time +45 Fluency XP Milestone: credited automatically once all five stages of the career lesson pass',
        ],
        urduBody:
          'اسٹیج 5 میں 90 سیکنڈ کا ریکال چیک مکمل کر کے اپنی کمزوریاں محفوظ کریں اور +45 Fluency XP حاصل کریں۔',
        tryItHint:
          'Open Stage 5 when ready and click Start 90-Second Genome Recall Sprint to lock in mastery.',
        targetSelector: '[data-tour="career-recall-panel"]',
        fallbackSelector: '.career-stage-panel',
      },
    ],
  },

  'career-simulation': {
    routeKey: 'career-simulation',
    tourTitle: 'Career Arena & Spaced Vault Guide',
    tourBadge: 'C8 Hiring Arena',
    steps: [
      {
        id: 'career-sim-clock',
        eyebrow: '45-Minute Loop Command',
        title: 'Control Your Loop Clock, Form A/B Banks & 5 Career Tracks',
        body: 'Control your 45-minute loop clock, switch Form A/B banks, and set your 5-track hiring bar here.',
        highlights: [
          'Zero-Overlap Form A & Form B: sit two completely separate 4-round hiring loops across all 5 active career tracks',
          'Live Employer Cutoffs: switch between Big Tech Bar-Raiser, McKinsey PEI, UK NHS 0–3, HireVue AVI, and Fellowships',
        ],
        urduBody:
          'اوپر سے 45 منٹ کا کلاک، فارم A یا فارم B کا الگ پرچہ اور پانچوں کیریئر ٹریکس میں سے اپنا ہدف منتخب کریں۔',
        tryItHint:
          'Pick Form A or Form B, choose your target track and employer bar, and start your loop clock here.',
        targetSelector: '[data-tour="career-sim-header"]',
        fallbackSelector: '.career-hero-banner',
      },
      {
        id: 'career-sim-nav',
        eyebrow: 'Round & Error-Genome Switcher',
        title: 'Switch Hiring Rounds or Filter 12 Career Error-Genome Families',
        body: 'Jump across all four hiring rounds or filter all 12 Career Error-Genome families inside C8-M1.',
        highlights: [
          '4 Hiring Rounds: Cold-Camera Screen, 3-Layer Skeptical Panel, Scope Trade-Offs, and Workplace Pushback/Negotiation',
          '1d -> 14d Spaced Vault: filter EG-CAR-01..12 habits inside C8-M1 and jump to matched Core SpeakUp bridges',
        ],
        urduBody:
          'یہاں سے چاروں انٹرویو راؤنڈز یا 12 کیریئر ایرر جینوم خاندانوں کے درمیان فوراً سوئچ کریں۔',
        tryItHint:
          'Tap the round tabs or EG-CAR family filter pills above to navigate this capstone simulation.',
        targetSelector: '[data-tour="career-sim-nav"]',
        fallbackSelector: '.career-controls-card',
      },
      {
        id: 'career-sim-workspace',
        eyebrow: 'Voice Mic, Quiet Lab & 2-Up Co-Op',
        title: 'Practice Under Real Cold-Camera, Probing & Pushback Rules',
        body: 'Record voice turns or type under real 30s cold-camera prep, live probes, and scope pushback.',
        highlights: [
          'Live Adaptive Skeptical Prober: defends your story against /api/career/interviewer-turn or 2-Up Peer Panel Co-Op',
          'Quiet-Lab Parity: switch cleanly between live microphone transcription and typed responses anytime',
        ],
        urduBody:
          'مائیکروفون یا کوائٹ لیب ٹائپنگ کے ذریعے اصل 30 سیکنڈ تیاری، لائیو پروبنگ اور سیلری نیگوشی ایشن کی مشق کریں۔',
        tryItHint:
          'Complete the active hiring round below and switch Voice or Quiet-Lab mode whenever needed.',
        targetSelector: '[data-tour="career-sim-workspace"]',
        fallbackSelector: '.career-stage-panel',
      },
      {
        id: 'career-sim-scorecard',
        eyebrow: 'Printable Hiring-Committee Debrief',
        title: 'Review BARS / NHS Scores, Stamina Drop-Off & Spaced Vault Queue',
        body: 'Inspect your printable BARS or NHS debrief, stamina drop-off telemetry, and spaced vault links.',
        highlights: [
          'Early-vs-Late Stamina Telemetry: compares Rounds 1–2 vs. Rounds 3–4 BARS to flag late-loop cognitive fatigue',
          'Auto-Queued Retention: missed EG-CAR habits route automatically into C8-M1 for 1d -> 14d reinforcement',
        ],
        urduBody:
          'جمع کرانے کے بعد پرنٹ ایبل BARS یا NHS کمیٹی رپورٹ، اسٹیمینا گراف اور اسپیسڈ ریکال والٹ لنکس یہاں دیکھیں۔',
        tryItHint:
          'Click Score Simulation above to generate your printable Hiring-Committee Debrief Packet.',
        targetSelector: '[data-tour="career-sim-scorecard"]',
        fallbackSelector: '.career-checker-card',
      },
    ],
  },

  'olevel-hub': {
    routeKey: 'olevel-hub',
    tourTitle: 'O-Level & Board Studio Guide',
    tourBadge: 'O-Level & Board',
    steps: [
      {
        id: 'olevel-hub-hero',
        eyebrow: 'Exam Mastery Command Bar',
        title: 'Resume Your Current Lesson & Track OB1–OB8 Progress',
        body: 'Resume your current exam lesson in one click, switch Map or Syllabus view, and open OB1–OB8 stages below.',
        highlights: [
          'Calm Daylight Hero: one clear Continue CTA, circular SVG mastery ring, and stage-group filters',
          'Map & Syllabus Toggle: switch freely between visual Quest Cards and structured lesson rows',
        ],
        urduBody:
          'ہیرو بار سے ایک کلک میں اپنا اگلا امتحان کا سبق شروع کریں اور میپ یا سلیبس ویو بدلیں۔',
        tryItHint:
          'Click your main lesson button in the hero or filter Reading, Writing, and Board stages below.',
        targetSelector: '[data-tour="olevel-hub-hero"]',
        fallbackSelector: '.olevel-hero-banner',
      },
      {
        id: 'olevel-hub-tracks',
        eyebrow: '4 Official Pakistani & Cambridge Tracks',
        title: 'Switch Between 1123, 0500, 0510 & FBISE/BISE Mark Schemes',
        body: 'Switch across 1123, 0500, 0510, and FBISE tracks to inspect official syllabus cutoffs and grade thresholds.',
        highlights: [
          'Exact 2024–2029 Weights: Cambridge 1123 (50+50), 0500 (80+80), 0510 (150 weighted), and FBISE/BISE (100)',
          'Live Threshold Simulator: open the inline Grade Verifier anytime to audit raw marks against A* / A1 cutoffs',
        ],
        urduBody:
          'اپنا تعلیمی ٹریک اور ہدف گریڈ منتخب کریں تاکہ عین مطابق مارک اسکیم اور حدیں سامنے آ جائیں۔',
        tryItHint:
          'Switch track buttons or expand Verify Marks & Grade Thresholds directly inside this bar.',
        targetSelector: '[data-tour="olevel-track-controls"]',
        fallbackSelector: '.olevel-controls-card',
      },
      {
        id: 'olevel-hub-diagnostic',
        eyebrow: '10-Min 12-Case Diagnostic Triage',
        title: 'Pinpoint Your Top 3 High-ROI Lessons Across OB1–OB6',
        body: 'Take the 10-minute 12-case diagnostic to pinpoint Error-Genome gaps and highlight ★ Priority lessons.',
        highlights: [
          '12 Pakistani Exam Habits: audits verbatim lifting, 150w overflow, feature-spotting, plot drift, and L1 calques',
          'Auto-Seeded Recall Queue: missed rules flow straight into OB8-M1 for 1d–14d spaced reinforcement',
        ],
        urduBody:
          '10 منٹ کا تشخیصی ٹیسٹ مکمل کر کے اپنی اہم کمزوریاں جانیں اور ذاتی اسٹڈی پلان حاصل کریں۔',
        tryItHint:
          'Click Start 10-Min Diagnostic here to highlight your highest-impact OB1–OB6 lessons.',
        targetSelector: '[data-tour="olevel-diagnostic-triage"]',
        fallbackSelector: '.olevel-guided-path-bar',
      },
      {
        id: 'olevel-hub-modules',
        eyebrow: '100% Authored OB1–OB8 Roadmap',
        title: 'Master 40 Lessons, 12 Audio Dossiers & 6 Timed Mock Arenas',
        body: 'Explore all 40 skill lessons, 12 audio-ready OB7 dossiers with Active Forge, and 6 OB8 timed arenas below.',
        highlights: [
          'OB7 Active Forge & 144 Audio Pairs: practice upgrading Band C/D drafts into Band 5 A* syntax with audio models',
          'OB8 Form A & Form B Arena: launch timed papers, multi-voice 0510 listening, and your 1d–14d Recall Vault',
        ],
        urduBody:
          'نیچے 40 اسباق، 12 آڈیو ڈوزیئرز اور 6 ٹائمڈ ماک پیپرز پر مشتمل مکمل روڈ میپ دریافت کریں۔',
        tryItHint:
          'Expand any stage card below to open a 5-stage lesson, OB7 Dossier Lab, or OB8 Timed Mock.',
        targetSelector: '[data-tour="olevel-modules-list"]',
        fallbackSelector: '.olevel-modules-stack',
      },
    ],
  },

  'olevel-lesson': {
    routeKey: 'olevel-lesson',
    tourTitle: 'O-Level 5-Stage Exam Lesson Guide',
    tourBadge: '5-Stage Exam Loop',
    steps: [
      {
        id: 'olevel-lesson-stepper',
        eyebrow: 'Connected 5-Stage Loop',
        title: 'Navigate Briefing, Contrast, Triage, Timed Studio & Recall',
        body: 'Move freely across five exam stages from Examiner Briefing and Mark-Scheme Contrast to 90s Genome Recall.',
        highlights: [
          'Clear 5-Stage Arc: Examiner Briefing -> Band C/D vs. A* Contrast -> Triage -> Timed Studio -> 90s Recall',
          'Keyboard & Open Navigation: jump across stages anytime while completed orbs light up emerald green',
        ],
        urduBody:
          'ہر سبق پانچ مربوط مراحل پر مشتمل ہے — کسی بھی مرحلے پر کلک کر کے آگے یا پیچھے جا سکتے ہیں۔',
        tryItHint:
          'Tap any stage orb above to inspect how each beat builds toward A* and A1 mastery.',
        targetSelector: '[data-tour="olevel-lesson-stepper"]',
        fallbackSelector: '.stepper-connected',
      },
      {
        id: 'olevel-lesson-workspace',
        eyebrow: 'Examiner Mark-Scheme Practice',
        title: 'Train With Live Lifting, Word-Ceiling & Calque Diagnostics',
        body: 'Compare Band C/D traps against Band 5 A* models, pass triage checks, and complete your timed exam studio.',
        highlights: [
          'Live Error-Genome Linting: flags 5-word copying, 150w summary overflow, colonial petitions, and comma splices',
          'Bilingual Nastaliq Support: toggle Urdu: ON in the Topbar anytime for clear Nastaliq examiner summaries',
        ],
        urduBody:
          'کمزور اور ممتاز جوابات کا موازنہ کریں اور لائیو ایرر چیک کے ساتھ اپنی تحریر بہتر بنائیں۔',
        tryItHint:
          'Complete the active check or timed exam workbench inside this panel to unlock the next stage.',
        targetSelector: '[data-tour="olevel-stage-workspace"]',
        fallbackSelector: '.olevel-stage-panel',
      },
      {
        id: 'olevel-lesson-bridges',
        eyebrow: 'Core SpeakUp Refreshers',
        title: 'Jump to Matched Core Units 1–24 Whenever Needed',
        body: 'Open matched Core SpeakUp Foundation Bridges anytime to refresh paraphrasing, formal register, or fluency.',
        highlights: [
          'Targeted Spiral Links: refresh core paraphrasing, formal email clarity, or calm spoken defense in one click',
          'Zero Re-Teaching Bloat: keeps exam lessons laser-focused on official Cambridge and Board criteria',
        ],
        urduBody:
          'بنیادی گرامر یا پیرا فریزنگ کی دہرائی کے لیے نیچے Core SpeakUp Bridges لنکس کھولیں۔',
        tryItHint:
          'Click any Core SpeakUp Bridge pill whenever you want a quick foundation refresher.',
        targetSelector: '[data-tour="olevel-lesson-bridges"]',
        fallbackSelector: '.olevel-stage-panel',
      },
      {
        id: 'olevel-lesson-recall',
        eyebrow: 'Stage 5 · 90s Genome Recall',
        title: 'Lock In Mark-Scheme Rules Under the Clock (+45 Fluency XP)',
        body: 'Pass the 90-second closed-book recall check to queue missed rules for spaced review and earn +45 Fluency XP.',
        highlights: [
          '1d -> 14d Retention Queue: any missed rule automatically enters OB8-M1 for active spaced repair',
          '+45 Fluency XP Milestone: awarded automatically once all five lesson stages pass cleanly',
        ],
        urduBody:
          'اسٹیج 5 میں 90 سیکنڈ کا ریکال چیک مکمل کر کے اپنی کمزوریاں محفوظ کریں اور +45 XP حاصل کریں۔',
        tryItHint:
          'Open Stage 5 when ready and press Start 90s Genome Recall to lock in your mastery.',
        targetSelector: '[data-tour="olevel-lesson-recall"]',
        fallbackSelector: '.olevel-stage-panel',
      },
    ],
  },

  'olevel-simulation': {
    routeKey: 'olevel-simulation',
    tourTitle: 'OB8 Timed Mock Arena & Spaced Vault Guide',
    tourBadge: 'OB8 Exam Arena',
    steps: [
      {
        id: 'olevel-sim-header',
        eyebrow: 'Exam Command & Form Switcher',
        title: 'Control Your Exam Clock & Switch Zero-Overlap Form A / Form B',
        body: 'Control your timed countdown clock, switch zero-overlap Form A or Form B papers, and track exam readiness.',
        highlights: [
          'Zero-Overlap Form A & Form B: practice two completely unseen exam papers on every OB8 simulation slot',
          'Live Tabular Clock: pause, resume, or reset your official sitting countdown anytime',
        ],
        urduBody:
          'اوپر سے ٹائمر کنٹرول کریں اور فارم A یا فارم B کا بالکل نیا پرچہ منتخب کریں۔',
        tryItHint:
          'Switch between Form A and Form B or pause/reset your exam timer inside the header.',
        targetSelector: '[data-tour="olevel-sim-header"]',
        fallbackSelector: '.olevel-vault-header',
      },
      {
        id: 'olevel-sim-nav',
        eyebrow: 'Section & Error-Genome Navigator',
        title: 'Switch Exam Sections or Filter All 12 EG-OB Recall Families',
        body: 'Jump across early and late exam sections or filter all 12 Pakistani Error-Genome families inside OB8-M1.',
        highlights: [
          'Early vs. Late Section Map: track Reading, Summary, Directed Writing, SLO Grammar, Stanza, and Translation',
          '1d -> 14d Recall Filters: filter Due Now, Active Ladder, or All 12 Baseline EG-OB drills inside OB8-M1',
        ],
        urduBody:
          'یہاں سے امتحان کے مختلف حصوں یا 12 ایرر جینوم خاندانوں کے درمیان فوراً سوئچ کریں۔',
        tryItHint:
          'Use the section tabs or Error-Genome family filter above to navigate this arena.',
        targetSelector: '[data-tour="olevel-sim-nav"]',
        fallbackSelector: '.olevel-stage-panel',
      },
      {
        id: 'olevel-sim-workspace',
        eyebrow: 'Authentic Exam & 15s Spoken Repair Engine',
        title: 'Complete Timed Papers, 0510 Audio & 14d Spoken Repair Gates',
        body: 'Write under real 150-word cutoffs, listen to multi-voice 0510 tracks, or practice live oral endorsement turns.',
        highlights: [
          'Full Multimodal Support: RTL Nastaliq Urdu translation, multi-voice 0510 audio, and 2-Laptop Co-Op viva rooms',
          '15s Spoken Repair Gate: speak repaired rules aloud inside OB8-M1 to graduate permanent 14-day mastery',
        ],
        urduBody:
          '150 الفاظ کی حد، کثیر الآواز لسنگ، اردو ترجمے اور 15 سیکنڈ کی زبانی اصلاح کے ساتھ اصل امتحان کی مشق کریں۔',
        tryItHint:
          'Work through the active section below or open Practice 15s Spoken Repair inside the Recall Vault.',
        targetSelector: '[data-tour="olevel-sim-workspace"]',
        fallbackSelector: '.olevel-stage-panel',
      },
      {
        id: 'olevel-sim-scorecard',
        eyebrow: 'Weighted Grade & Cognitive Stamina Debrief',
        title: 'Review Predicted Grades, Stamina Drop-Off & Queued Vault Items',
        body: 'Inspect weighted grade predictions, Early-vs-Late Cognitive Stamina Telemetry, and spaced vault repair links.',
        highlights: [
          'Early-vs-Late Stamina Telemetry: detects >= 12% late-paper drop-off so you protect your final 35 minutes',
          'Auto-Seeded Recall Queue: missed EG-OB tags route straight to OB8-M1 for 1d -> 14d reinforcement',
        ],
        urduBody:
          'جمع کرانے کے بعد متوقع گریڈ، تھکاوٹ کی تشخیص اور اسپیسڈ ریکال والٹ لنکس یہاں دیکھیں۔',
        tryItHint:
          'Click Submit & Grade Full Mock Paper above to generate your examiner scorecard.',
        targetSelector: '[data-tour="olevel-sim-scorecard"]',
        fallbackSelector: '.olevel-stage-panel',
      },
    ],
  },
};

export function getOnboardingTourForRoute(
  routeKey: OnboardingRouteKey
): OnboardingRouteTour {
  return ONBOARDING_TOUR_REGISTRY[routeKey];
}
