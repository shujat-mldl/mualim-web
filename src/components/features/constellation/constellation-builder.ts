import type {
  ConstellationBranchId,
  ConstellationNodeVisualKind,
  ConstellationUnitSnapshot,
  RecommendedLessonSummary,
  StudentShellProfile,
} from '../../../types/domain.ts';

export const WORLD_WIDTH = 2000;
export const WORLD_HEIGHT = 1500;
export const ROOT_X = 1000;
export const ROOT_Y = 740;

export interface ConstellationNode {
  id: string;
  branch: ConstellationBranchId;
  visualKind: ConstellationNodeVisualKind;
  x: number;
  y: number;
  tier: 'root' | 'branch' | 'leaf';
  badge: string;
  statusTone: 'completed' | 'active' | 'unlocked' | 'locked' | 'coach';
  title: string;
  urduSubtitle?: string;
  ipa?: string;
  summary: string;
  metaPills: string[];
  ttsPreviewText?: string;
  ttsRate?: number;
  ctaLabel: string;
  href?: string;
  actionKind: 'navigate' | 'open_pulse_drawer' | 'locked';
  connectedIds: string[];
}

export interface ConstellationEdge {
  id: string;
  from: string;
  to: string;
  branch: ConstellationBranchId;
}

export interface ConstellationFilament {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ConstellationGraph {
  nodes: ConstellationNode[];
  edges: ConstellationEdge[];
  filaments: ConstellationFilament[];
}

export interface BuildConstellationGraphParams {
  student: StudentShellProfile;
  snapshot: ConstellationUnitSnapshot;
  recommendedLesson: RecommendedLessonSummary;
  pendingRetriesCount: number;
  retriesSummary: string;
  latestFeedbackSessionId: string;
  warmUpTopics: string[];
  overallProgressPct: number;
}

const LESSON_LEAF_COORDS: ReadonlyArray<readonly [number, number]> = [
  [1245, 235],
  [1445, 215],
  [1640, 285],
  [1715, 470],
  [1645, 650],
];

const VOCAB_LEAF_COORDS: ReadonlyArray<readonly [number, number]> = [
  [1640, 885],
  [1685, 1080],
  [1475, 1225],
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function buildOuterFilaments(
  nodes: readonly ConstellationNode[]
): ConstellationFilament[] {
  const leafNodes = nodes.filter((node) => node.tier === 'leaf');
  const selected = leafNodes.slice(0, 12);

  return selected.map((node, index) => {
    const dx = node.x - ROOT_X;
    const dy = node.y - ROOT_Y;
    const dist = Math.hypot(dx, dy) || 1;
    const extend = index % 2 === 0 ? 175 : 145;
    const x2 = Math.round(clamp(node.x + (dx / dist) * extend, 60, WORLD_WIDTH - 60));
    const y2 = Math.round(clamp(node.y + (dy / dist) * extend, 60, WORLD_HEIGHT - 60));
    return {
      id: `filament-${index + 1}`,
      x1: node.x,
      y1: node.y,
      x2,
      y2,
    };
  });
}

export function buildConstellationGraph(
  params: BuildConstellationGraphParams
): ConstellationGraph {
  const {
    student,
    snapshot,
    recommendedLesson,
    pendingRetriesCount,
    retriesSummary,
    latestFeedbackSessionId,
    warmUpTopics,
    overallProgressPct,
  } = params;

  const { unit, lessons, vocab } = snapshot;
  const isUnitLocked = unit.status === 'locked';
  const primaryWarmUp =
    warmUpTopics[0] ?? 'Describing Your Favorite Place in Lahore';

  const nodes: ConstellationNode[] = [];
  const edges: ConstellationEdge[] = [];

  // -------------------------------------------------------------------------
  // ROOT HUB — Center Campus (1000, 740)
  // -------------------------------------------------------------------------
  nodes.push({
    id: 'root-campus',
    branch: 'hub',
    visualKind: 'hub',
    x: ROOT_X,
    y: ROOT_Y,
    tier: 'root',
    badge: `${student.currentStage} Stage`,
    statusTone: 'active',
    title: `${student.firstName}'s SpeakUp Campus`,
    urduSubtitle: 'آپ کا اسپیک اپ کیمپس',
    summary: `Today's speaking: ${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min · Recommended next: Unit ${recommendedLesson.unitNumber} — ${recommendedLesson.title} (${recommendedLesson.stepsDone}/${recommendedLesson.totalSteps} steps).`,
    metaPills: [
      `${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min today`,
      `${student.fluencyXp.toLocaleString()} XP`,
      `${overallProgressPct}% path`,
    ],
    ttsPreviewText: `Assalam-o-Alaikum ${student.firstName}! Ready to practice spoken English in Unit ${recommendedLesson.unitNumber}?`,
    ttsRate: 1.0,
    ctaLabel: 'Resume Recommended Lesson →',
    href: `/lessons/${recommendedLesson.lessonId}`,
    actionKind: 'navigate',
    connectedIds: [],
  });

  // -------------------------------------------------------------------------
  // BRANCH 1 (Top-Left): Live AI Speaking Studio & Coach Speed Lab
  // -------------------------------------------------------------------------
  nodes.push({
    id: 'speaking-hub',
    branch: 'speaking',
    visualKind: 'coach',
    x: 620,
    y: 470,
    tier: 'branch',
    badge: 'AI Coach',
    statusTone: 'coach',
    title: 'Live AI Speaking Studio',
    urduSubtitle: 'لائیو اے آئی اسپیکنگ اسٹوڈیو',
    summary:
      'Practice live back-and-forth English conversations with your SpeakUp AI Coach and earn instant 6-skill feedback.',
    metaPills: ['Voice-first studio', '6-skill rubric'],
    ttsPreviewText:
      'Welcome to the SpeakUp Speaking Studio! Pick a topic and let us build confident fluency together.',
    ttsRate: 1.0,
    ctaLabel: 'Enter Speaking Studio →',
    href: '/speaking-studio',
    actionKind: 'navigate',
    connectedIds: [],
  });

  edges.push({
    id: 'edge-root-speaking',
    from: 'root-campus',
    to: 'speaking-hub',
    branch: 'speaking',
  });

  const speakingLeaves: ConstellationNode[] = [
    {
      id: 'speed-calm',
      branch: 'speaking',
      visualKind: 'speed_calm',
      x: 360,
      y: 310,
      tier: 'leaf',
      badge: '0.85x Speed',
      statusTone: 'coach',
      title: '0.85x Calm Coach',
      urduSubtitle: 'پُرسکون اور واضح رفتار (0.85x)',
      summary:
        'Gentle, unhurried pace built for crisp pronunciation practice and stress-free warm-up turns.',
      metaPills: ['0.85x calm pace', 'Clear articulation'],
      ttsPreviewText:
        'Take a calm breath. We will speak slowly and clearly together so every sentence feels easy.',
      ttsRate: 0.85,
      ctaLabel: 'Enter Studio (0.85x) →',
      href: '/speaking-studio?speed=0.85',
      actionKind: 'navigate',
      connectedIds: [],
    },
    {
      id: 'speed-natural',
      branch: 'speaking',
      visualKind: 'speed_natural',
      x: 550,
      y: 235,
      tier: 'leaf',
      badge: '1.0x Speed',
      statusTone: 'coach',
      title: '1.0x Natural Coach',
      urduSubtitle: 'قدرتی اسکول لیب رفتار (1.0x)',
      summary:
        'Balanced classroom conversation speed for confident everyday discussions and presentations.',
      metaPills: ['1.0x natural pace', 'Everyday rhythm'],
      ttsPreviewText:
        'Hello! Let us practice at a natural everyday pace and build steady spoken confidence.',
      ttsRate: 1.0,
      ctaLabel: 'Enter Studio (1.0x) →',
      href: '/speaking-studio?speed=1.0',
      actionKind: 'navigate',
      connectedIds: [],
    },
    {
      id: 'speed-fast',
      branch: 'speaking',
      visualKind: 'speed_fast',
      x: 755,
      y: 250,
      tier: 'leaf',
      badge: '1.15x Speed',
      statusTone: 'coach',
      title: '1.15x Energetic Coach',
      urduSubtitle: 'تیز روانی کی مشق (1.15x)',
      summary:
        'Lively fluency stretch to train quicker thinking, smooth connectors, and natural momentum.',
      metaPills: ['1.15x energetic pace', 'Fluency stretch'],
      ttsPreviewText:
        'Ready for a lively fluency sprint? Jump right in and share your ideas without hesitating!',
      ttsRate: 1.15,
      ctaLabel: 'Enter Studio (1.15x) →',
      href: '/speaking-studio?speed=1.15',
      actionKind: 'navigate',
      connectedIds: [],
    },
    {
      id: 'partner-lab',
      branch: 'speaking',
      visualKind: 'partner_lab',
      x: 330,
      y: 515,
      tier: 'leaf',
      badge: '5-Min Warm-Up',
      statusTone: 'unlocked',
      title: 'Shared-PC Warm-Up',
      urduSubtitle: 'کمپیوٹر لیب ۵ منٹ بول چال',
      summary: `Warm-up prompt: "${primaryWarmUp}". Great for kicking off a shared school-lab session with clear speech.`,
      metaPills: ['5 min warm-up', 'Shared-PC ready'],
      ttsPreviewText: `Let us try a quick warm-up: ${primaryWarmUp}. Share two clear sentences to begin!`,
      ttsRate: 1.0,
      ctaLabel: 'Speak This Warm-Up →',
      href: `/speaking-studio?topic=${encodeURIComponent(primaryWarmUp)}`,
      actionKind: 'navigate',
      connectedIds: [],
    },
  ];

  for (const leaf of speakingLeaves) {
    nodes.push(leaf);
    edges.push({
      id: `edge-speaking-${leaf.id}`,
      from: 'speaking-hub',
      to: leaf.id,
      branch: 'speaking',
    });
  }

  // -------------------------------------------------------------------------
  // BRANCH 2 (Top-Right): Selected Unit Classroom & All 5 Lessons (L1..L5)
  // -------------------------------------------------------------------------
  nodes.push({
    id: 'unit-hub',
    branch: 'classroom',
    visualKind: 'unit_hub',
    x: 1390,
    y: 465,
    tier: 'branch',
    badge: `Unit ${unit.orderIndex} · ${unit.stage}`,
    statusTone: unit.status,
    title: `Unit ${unit.orderIndex}: ${unit.title}`,
    urduSubtitle: 'یونٹ کلاس روم اور اسباق',
    summary: isUnitLocked
      ? `Locked until earlier units are finished. Focus preview: ${unit.focusSkills}.`
      : unit.summary,
    metaPills: [
      `${unit.progressPct}% complete`,
      `${unit.lessonsCompleted}/${unit.totalLessons} lessons`,
      `${unit.speakingTargetMin} min speaking`,
    ],
    ctaLabel: isUnitLocked
      ? 'Locked · Finish Previous Unit'
      : `Open Unit ${unit.orderIndex} Classroom →`,
    href: isUnitLocked ? undefined : `/units/${unit.id}`,
    actionKind: isUnitLocked ? 'locked' : 'navigate',
    connectedIds: [],
  });

  edges.push({
    id: 'edge-root-classroom',
    from: 'root-campus',
    to: 'unit-hub',
    branch: 'classroom',
  });

  lessons.forEach((lesson, idx) => {
    const coord = LESSON_LEAF_COORDS[idx] ?? [
      1260 + idx * 95,
      230 + idx * 80,
    ];
    const lessonId = `lesson-${lesson.id}`;
    const statusTone: ConstellationNode['statusTone'] = isUnitLocked
      ? 'locked'
      : lesson.status === 'completed'
        ? 'completed'
        : lesson.status === 'active'
          ? 'active'
          : 'unlocked';

    const lessonBadge =
      lesson.lessonType === 'checkpoint'
        ? `Unit Checkpoint · ${lesson.completedStepsCount}/5`
        : `Lesson ${lesson.orderIndex} · ${lesson.completedStepsCount}/5`;

    const lessonUrdu =
      lesson.lessonType === 'checkpoint'
        ? 'یونٹ چیک پوائنٹ — عملی جائزہ'
        : lesson.lessonType === 'roleplay'
          ? 'مکالمہ اور کردار نگاری کی مشق'
          : '۵ مرحلوں کا منظم سبق';

    const lessonCta = isUnitLocked
      ? 'Locked · Finish Previous Unit'
      : lesson.status === 'completed'
        ? 'Review Lesson →'
        : lesson.status === 'active'
          ? 'Continue Lesson →'
          : 'Step Inside Lesson →';

    nodes.push({
      id: lessonId,
      branch: 'classroom',
      visualKind: 'lesson',
      x: coord[0],
      y: coord[1],
      tier: 'leaf',
      badge: lessonBadge,
      statusTone,
      title: lesson.title,
      urduSubtitle: lessonUrdu,
      summary: isUnitLocked
        ? `Complete earlier units in order to unlock Unit ${unit.orderIndex}, Lesson ${lesson.orderIndex}.`
        : `${lesson.speakingMin} min active speaking inside a ${lesson.totalMin}-min guided lesson (${lesson.completedStepsCount}/5 steps done).`,
      metaPills: [
        `${lesson.speakingMin} min speaking`,
        `${lesson.completedStepsCount}/5 steps done`,
      ],
      ctaLabel: lessonCta,
      href: isUnitLocked ? undefined : `/lessons/${lesson.id}`,
      actionKind: isUnitLocked ? 'locked' : 'navigate',
      connectedIds: [],
    });

    edges.push({
      id: `edge-classroom-${lessonId}`,
      from: 'unit-hub',
      to: lessonId,
      branch: 'classroom',
    });
  });

  // -------------------------------------------------------------------------
  // BRANCH 3 (Bottom-Right): Unit Vocabulary Constellation
  // -------------------------------------------------------------------------
  const allVocabPracticed =
    unit.totalVocabCount > 0 &&
    unit.practicedVocabCount >= unit.totalVocabCount;

  nodes.push({
    id: 'vocab-hub',
    branch: 'vocabulary',
    visualKind: 'vocab_hub',
    x: 1370,
    y: 995,
    tier: 'branch',
    badge: 'Vocabulary Lab',
    statusTone: isUnitLocked
      ? 'locked'
      : allVocabPracticed
        ? 'completed'
        : 'unlocked',
    title: `Unit ${unit.orderIndex} Vocabulary (${unit.practicedVocabCount}/${unit.totalVocabCount})`,
    urduSubtitle: 'ذخیرہ الفاظ اور تلفظ',
    summary: isUnitLocked
      ? `Unlock Unit ${unit.orderIndex} to explore its flashcard deck and pronunciation practice.`
      : `Hear natural pronunciation, read Nastaliq Urdu meanings, and verify ${unit.totalVocabCount} unit words aloud.`,
    metaPills: [
      `${unit.practicedVocabCount}/${unit.totalVocabCount} practiced`,
      'Audio + IPA',
    ],
    ctaLabel: isUnitLocked
      ? 'Locked · Finish Previous Unit'
      : 'Open Flashcard Deck →',
    href: isUnitLocked ? undefined : `/practice/vocabulary?unit=${unit.id}`,
    actionKind: isUnitLocked ? 'locked' : 'navigate',
    connectedIds: [],
  });

  edges.push({
    id: 'edge-root-vocabulary',
    from: 'root-campus',
    to: 'vocab-hub',
    branch: 'vocabulary',
  });

  // Prioritize unpracticed words first while keeping deterministic curriculum order
  const prioritizedVocab = [
    ...vocab.filter((item) => !item.practiced),
    ...vocab.filter((item) => item.practiced),
  ].slice(0, 3);

  prioritizedVocab.forEach((item, idx) => {
    const coord = VOCAB_LEAF_COORDS[idx] ?? [1640, 885 + idx * 140];
    const vocabNodeId = `vocab-word-${idx}`;

    nodes.push({
      id: vocabNodeId,
      branch: 'vocabulary',
      visualKind: 'vocab_word',
      x: coord[0],
      y: coord[1],
      tier: 'leaf',
      badge: item.pronunciationVerified
        ? 'Voice Verified'
        : item.practiced
          ? 'Practiced Word'
          : 'Vocab Word',
      statusTone: isUnitLocked
        ? 'locked'
        : item.practiced
          ? 'completed'
          : 'unlocked',
      title: item.word,
      urduSubtitle: item.urdu,
      ipa: item.ipa,
      summary: item.ex,
      metaPills: [
        item.ipa,
        item.pronunciationVerified
          ? 'Pronunciation verified'
          : item.practiced
            ? 'Practiced'
            : 'Hear audio preview',
      ],
      ttsPreviewText: `${item.word}. ${item.ex}`,
      ttsRate: 0.95,
      ctaLabel: isUnitLocked
        ? 'Locked · Finish Previous Unit'
        : 'Open in Vocab Deck →',
      href: isUnitLocked
        ? undefined
        : `/practice/vocabulary?unit=${unit.id}&q=${encodeURIComponent(item.word)}`,
      actionKind: isUnitLocked ? 'locked' : 'navigate',
      connectedIds: [],
    });

    edges.push({
      id: `edge-vocab-${vocabNodeId}`,
      from: 'vocab-hub',
      to: vocabNodeId,
      branch: 'vocabulary',
    });
  });

  // -------------------------------------------------------------------------
  // BRANCH 4 (Bottom-Left): SpeakUp Skill Gym (Grammar Drills & Writing)
  // -------------------------------------------------------------------------
  nodes.push({
    id: 'gym-hub',
    branch: 'gym',
    visualKind: 'gym_hub',
    x: 630,
    y: 1000,
    tier: 'branch',
    badge: 'Skill Gym',
    statusTone: isUnitLocked ? 'locked' : 'unlocked',
    title: 'SpeakUp Skill Gym',
    urduSubtitle: 'گرامر اور تحریری مشق',
    summary: isUnitLocked
      ? `Unlock Unit ${unit.orderIndex} to practice its grammar drills and guided writing studio.`
      : `Zero-penalty tactile grammar drills and structured 40–120 word writing practice for Unit ${unit.orderIndex}.`,
    metaPills: ['Zero-penalty drills', 'Guided writing'],
    ctaLabel: isUnitLocked
      ? 'Locked · Finish Previous Unit'
      : 'Enter Skill Gym →',
    href: isUnitLocked
      ? undefined
      : `/practice/writing-grammar?unit=${unit.id}`,
    actionKind: isUnitLocked ? 'locked' : 'navigate',
    connectedIds: [],
  });

  edges.push({
    id: 'edge-root-gym',
    from: 'root-campus',
    to: 'gym-hub',
    branch: 'gym',
  });

  const gymLeaves: ConstellationNode[] = [
    {
      id: 'gym-grammar',
      branch: 'gym',
      visualKind: 'gym_grammar',
      x: 355,
      y: 920,
      tier: 'leaf',
      badge: 'Grammar Drills',
      statusTone: isUnitLocked ? 'locked' : 'unlocked',
      title: 'Grammar Pattern Drills',
      urduSubtitle: 'گرامر اور جملوں کی درست ساخت',
      summary: `Practice ${unit.focusSkills} with clear explanations and unlimited stress-free attempts.`,
      metaPills: [`Unit ${unit.orderIndex} patterns`, 'Instant checks'],
      ctaLabel: isUnitLocked
        ? 'Locked · Finish Previous Unit'
        : 'Start Grammar Drills →',
      href: isUnitLocked
        ? undefined
        : `/practice/writing-grammar?unit=${unit.id}`,
      actionKind: isUnitLocked ? 'locked' : 'navigate',
      connectedIds: [],
    },
    {
      id: 'gym-writing',
      branch: 'gym',
      visualKind: 'gym_writing',
      x: 420,
      y: 1155,
      tier: 'leaf',
      badge: 'Writing Studio',
      statusTone: isUnitLocked ? 'locked' : 'unlocked',
      title: 'Guided Writing Studio',
      urduSubtitle: 'رہنمائی کے ساتھ تحریری مشق',
      summary: `Draft a 40–120 word response for Unit ${unit.orderIndex} and check rubric keywords before polishing.`,
      metaPills: ['40–120 word range', 'Rubric checklist'],
      ctaLabel: isUnitLocked
        ? 'Locked · Finish Previous Unit'
        : 'Open Writing Studio →',
      href: isUnitLocked
        ? undefined
        : `/practice/writing-grammar?unit=${unit.id}#writing`,
      actionKind: isUnitLocked ? 'locked' : 'navigate',
      connectedIds: [],
    },
  ];

  for (const leaf of gymLeaves) {
    nodes.push(leaf);
    edges.push({
      id: `edge-gym-${leaf.id}`,
      from: 'gym-hub',
      to: leaf.id,
      branch: 'gym',
    });
  }

  // -------------------------------------------------------------------------
  // BRANCH 5 (Bottom-Center): 20-Unit World Map, Coaching Retries & Live Pulse
  // -------------------------------------------------------------------------
  nodes.push({
    id: 'mastery-hub',
    branch: 'mastery',
    visualKind: 'world_map',
    x: 1000,
    y: 1110,
    tier: 'branch',
    badge: 'World Map',
    statusTone: 'active',
    title: `20-Unit Quest Map (${overallProgressPct}%)`,
    urduSubtitle: 'مکمل کورس کا نقشہ اور پیش رفت',
    summary:
      'Navigate all 20 units across Foundation, Developing, Intermediate, and Advanced stages in sequence.',
    metaPills: [`${overallProgressPct}% mastered`, '20 Units · 4 Stages'],
    ctaLabel: 'Open 20-Unit Map →',
    href: '/learning-path',
    actionKind: 'navigate',
    connectedIds: [],
  });

  edges.push({
    id: 'edge-root-mastery',
    from: 'root-campus',
    to: 'mastery-hub',
    branch: 'mastery',
  });

  const hasPendingRetries = pendingRetriesCount > 0;
  const retriesHref =
    hasPendingRetries && latestFeedbackSessionId
      ? `/feedback/${latestFeedbackSessionId}`
      : '/speaking-studio';

  const masteryLeaves: ConstellationNode[] = [
    {
      id: 'mastery-retries',
      branch: 'mastery',
      visualKind: 'retries',
      x: 835,
      y: 1305,
      tier: 'leaf',
      badge: hasPendingRetries
        ? `${pendingRetriesCount} Pending`
        : 'Retries Clear',
      statusTone: hasPendingRetries ? 'active' : 'completed',
      title: `Coaching Retries (${pendingRetriesCount})`,
      urduSubtitle: 'بہتر جملے دہرانے کی مشق',
      summary: retriesSummary,
      metaPills: [
        hasPendingRetries
          ? `${pendingRetriesCount} sentences to retry`
          : 'All retries complete',
        '+XP on spoken retry',
      ],
      ctaLabel: hasPendingRetries
        ? 'Practice Retries →'
        : 'Start Speaking Session →',
      href: retriesHref,
      actionKind: 'navigate',
      connectedIds: [],
    },
    {
      id: 'mastery-pulse',
      branch: 'mastery',
      visualKind: 'pulse',
      x: 1165,
      y: 1305,
      tier: 'leaf',
      badge: 'Live Pulse',
      statusTone: 'active',
      title: 'Today’s Speaking Goal & Pulse',
      urduSubtitle: 'آج کی بول چال کا ہدف اور پیش رفت',
      summary: `${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min spoken today · Open your daily goal ring, 5 competencies, weekly speaking chart, and assignments.`,
      metaPills: [
        `${student.speakingTodayMin}/${student.dailySpeakingGoalMin} min today`,
        '5 Competencies',
      ],
      ctaLabel: 'Inspect Live Pulse',
      actionKind: 'open_pulse_drawer',
      connectedIds: [],
    },
  ];

  for (const leaf of masteryLeaves) {
    nodes.push(leaf);
    edges.push({
      id: `edge-mastery-${leaf.id}`,
      from: 'mastery-hub',
      to: leaf.id,
      branch: 'mastery',
    });
  }

  // -------------------------------------------------------------------------
  // Compute bidirectional adjacency (`connectedIds`) from edges
  // -------------------------------------------------------------------------
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }
  for (const edge of edges) {
    const fromList = adjacency.get(edge.from);
    const toList = adjacency.get(edge.to);
    if (fromList && !fromList.includes(edge.to)) {
      fromList.push(edge.to);
    }
    if (toList && !toList.includes(edge.from)) {
      toList.push(edge.from);
    }
  }
  for (const node of nodes) {
    node.connectedIds = adjacency.get(node.id) ?? [];
  }

  const filaments = buildOuterFilaments(nodes);

  return {
    nodes,
    edges,
    filaments,
  };
}
