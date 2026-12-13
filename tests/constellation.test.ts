import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  buildConstellationGraph,
  ROOT_X,
  ROOT_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../src/components/features/constellation/constellation-builder.ts';
import type {
  ConstellationUnitSnapshot,
  RecommendedLessonSummary,
  StudentShellProfile,
} from '../src/types/domain.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

function makeStudent(
  overrides: Partial<StudentShellProfile> = {}
): StudentShellProfile {
  return {
    id: 'student-1',
    role: 'student',
    fullName: 'Amina Tariq',
    firstName: 'Amina',
    initials: 'AT',
    cohortLabel: 'Cohort A',
    schoolName: 'Model Secondary School, Lahore',
    schoolCode: 'LHR-094',
    currentStage: 'Foundation',
    placedStage: null,
    placementCompleted: false,
    fluencyXp: 240,
    streakDays: 4,
    dailySpeakingGoalMin: 30,
    speakingTodayMin: 12,
    writingTodayMin: 5,
    listeningTodayMin: 3,
    activeUnitId: 'u1',
    sharedLabTimeoutSec: 600,
    urduSupport: true,
    ...overrides,
  };
}

function makeRecommendedLesson(
  overrides: Partial<RecommendedLessonSummary> = {}
): RecommendedLessonSummary {
  return {
    unitId: 'u1',
    unitNumber: 1,
    lessonId: 'u1-l2',
    title: 'Introducing Yourself Clearly',
    summary: 'Practice warm self-introductions in class.',
    speakingMin: 10,
    totalMin: 15,
    stepsDone: 2,
    totalSteps: 5,
    ...overrides,
  };
}

function makeActiveUnit1Snapshot(): ConstellationUnitSnapshot {
  return {
    unit: {
      id: 'u1',
      orderIndex: 1,
      stage: 'Foundation',
      title: 'Everyday Greetings & Introductions',
      summary: 'Introduce yourself and greet teachers and classmates naturally.',
      focusSkills: 'Present simple & polite greetings',
      speakingTargetMin: 45,
      status: 'active',
      progressPct: 32,
      lessonsCompleted: 1,
      totalLessons: 5,
      practicedVocabCount: 1,
      totalVocabCount: 4,
    },
    lessons: [
      {
        id: 'u1-l1',
        unitId: 'u1',
        orderIndex: 1,
        title: 'Warm Classroom Greetings',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        completedStepsCount: 5,
        status: 'completed',
      },
      {
        id: 'u1-l2',
        unitId: 'u1',
        orderIndex: 2,
        title: 'Introducing Yourself Clearly',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 10,
        completedStepsCount: 2,
        status: 'active',
      },
      {
        id: 'u1-l3',
        unitId: 'u1',
        orderIndex: 3,
        title: 'Talking About Your Timetable',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        completedStepsCount: 0,
        status: 'upcoming',
      },
      {
        id: 'u1-l4',
        unitId: 'u1',
        orderIndex: 4,
        title: 'Partner Introduction Roleplay',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        completedStepsCount: 0,
        status: 'upcoming',
      },
      {
        id: 'u1-l5',
        unitId: 'u1',
        orderIndex: 5,
        title: 'Unit 1 Speaking Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 11,
        completedStepsCount: 0,
        status: 'upcoming',
      },
    ],
    vocab: [
      {
        word: 'introduce',
        ipa: '/ˌɪntrəˈdjuːs/',
        urdu: 'تعارف کرانا',
        ex: 'Let me introduce my lab partner to the class.',
        practiced: true,
        pronunciationVerified: true,
      },
      {
        word: 'schedule',
        ipa: '/ˈʃedjuːl/',
        urdu: 'نظام الاوقات',
        ex: 'Our morning schedule starts with spoken English practice.',
        practiced: false,
        pronunciationVerified: false,
      },
      {
        word: 'polite',
        ipa: '/pəˈlaɪt/',
        urdu: 'شائستہ',
        ex: 'Using polite phrases makes classroom discussions welcoming.',
        practiced: false,
        pronunciationVerified: false,
      },
      {
        word: 'fluent',
        ipa: '/ˈfluːənt/',
        urdu: 'رواں',
        ex: 'Daily speaking turns help you become a more fluent speaker.',
        practiced: false,
        pronunciationVerified: false,
      },
    ],
  };
}

function makeLockedUnit18Snapshot(): ConstellationUnitSnapshot {
  return {
    unit: {
      id: 'u18',
      orderIndex: 18,
      stage: 'Advanced',
      title: 'Debating Public Policy & Civic Solutions',
      summary: 'Present balanced arguments with evidence and structured rebuttals.',
      focusSkills: 'Discourse markers & persuasive nuance',
      speakingTargetMin: 60,
      status: 'locked',
      progressPct: 0,
      lessonsCompleted: 0,
      totalLessons: 5,
      practicedVocabCount: 0,
      totalVocabCount: 3,
    },
    lessons: [1, 2, 3, 4, 5].map((orderIndex) => ({
      id: `u18-l${orderIndex}`,
      unitId: 'u18',
      orderIndex,
      title: `Advanced Seminar Lesson ${orderIndex}`,
      lessonType: orderIndex === 5 ? 'checkpoint' : 'standard',
      totalMin: 16,
      speakingMin: 11,
      completedStepsCount: 0,
      status: 'upcoming' as const,
    })),
    vocab: [
      {
        word: 'consensus',
        ipa: '/kənˈsensəs/',
        urdu: 'اتفاق رائے',
        ex: 'The committee reached a clear consensus after listening to both sides.',
        practiced: false,
        pronunciationVerified: false,
      },
      {
        word: 'evidence',
        ipa: '/ˈevɪdəns/',
        urdu: 'ثبوت',
        ex: 'Strong arguments rely on concrete evidence rather than guesses.',
        practiced: false,
        pronunciationVerified: false,
      },
      {
        word: 'rebuttal',
        ipa: '/rɪˈbʌtl/',
        urdu: 'جوابی دلیل',
        ex: 'She delivered a calm rebuttal that addressed the main concern.',
        practiced: false,
        pronunciationVerified: false,
      },
    ],
  };
}

describe('Phase A — Spider-Web Constellation Graph Engine', () => {
  it('builds a deterministic 5-branch constellation for an active Foundation unit (u1) with bidirectional edges, Nastaliq Urdu labels, and exact lesson routes', () => {
    const graph = buildConstellationGraph({
      student: makeStudent(),
      snapshot: makeActiveUnit1Snapshot(),
      recommendedLesson: makeRecommendedLesson(),
      pendingRetriesCount: 2,
      retriesSummary: '2 past-tense sentences ready to retry aloud.',
      latestFeedbackSessionId: 'sess-101',
      warmUpTopics: ['Describing Your Favorite Place in Lahore'],
      overallProgressPct: 6,
    });

    assert.equal(WORLD_WIDTH, 2000);
    assert.equal(WORLD_HEIGHT, 1500);
    assert.equal(ROOT_X, 1000);
    assert.equal(ROOT_Y, 740);

    const byId = new Map(graph.nodes.map((node) => [node.id, node]));

    // 1 root + 5 branch hubs + 4 speaking leaves + 5 lesson leaves + 3 vocab leaves + 2 gym leaves + 2 mastery leaves = 22
    assert.equal(graph.nodes.length, 22);
    assert.equal(graph.filaments.length, 12);

    const root = byId.get('root-campus');
    assert.ok(root);
    assert.equal(root.x, ROOT_X);
    assert.equal(root.y, ROOT_Y);
    assert.equal(root.tier, 'root');
    assert.equal(root.href, '/lessons/u1-l2');
    assert.ok(root.urduSubtitle && root.urduSubtitle.length > 0);
    assert.equal(root.connectedIds.length, 5);

    // All 5 branch hubs connect to root and carry Nastaliq Urdu subtitles
    for (const hubId of [
      'speaking-hub',
      'unit-hub',
      'vocab-hub',
      'gym-hub',
      'mastery-hub',
    ]) {
      const hub = byId.get(hubId);
      assert.ok(hub, `Missing branch hub ${hubId}`);
      assert.equal(hub.tier, 'branch');
      assert.ok(hub.connectedIds.includes('root-campus'));
      assert.ok(hub.urduSubtitle && hub.urduSubtitle.length > 0);
    }

    // All 5 real lesson nodes link directly to /lessons/u1-l1..u1-l5
    for (let i = 1; i <= 5; i += 1) {
      const lessonNode = byId.get(`lesson-u1-l${i}`);
      assert.ok(lessonNode, `Missing lesson node lesson-u1-l${i}`);
      assert.equal(lessonNode.href, `/lessons/u1-l${i}`);
      assert.equal(lessonNode.actionKind, 'navigate');
    }
    assert.equal(byId.get('lesson-u1-l1')?.statusTone, 'completed');
    assert.equal(byId.get('lesson-u1-l2')?.statusTone, 'active');
    assert.equal(byId.get('lesson-u1-l3')?.statusTone, 'unlocked');
    assert.match(byId.get('lesson-u1-l5')?.badge ?? '', /Unit Checkpoint/);

    // Coach speed leaves expose calibrated TTS preview rates (0.85, 1.0, 1.15)
    assert.equal(byId.get('speed-calm')?.ttsRate, 0.85);
    assert.equal(byId.get('speed-natural')?.ttsRate, 1.0);
    assert.equal(byId.get('speed-fast')?.ttsRate, 1.15);
    assert.ok(byId.get('speed-calm')?.ttsPreviewText);
    assert.ok(byId.get('partner-lab')?.ttsPreviewText);

    // Vocabulary leaves prioritize unpracticed words first and carry IPA + Urdu + TTS preview
    const v0 = byId.get('vocab-word-0');
    const v1 = byId.get('vocab-word-1');
    const v2 = byId.get('vocab-word-2');
    assert.equal(v0?.title, 'schedule');
    assert.equal(v1?.title, 'polite');
    assert.equal(v2?.title, 'fluent');
    assert.equal(v0?.urduSubtitle, 'نظام الاوقات');
    assert.equal(v0?.ipa, '/ˈʃedjuːl/');
    assert.match(v0?.ttsPreviewText ?? '', /schedule\./);
    assert.equal(v0?.href, '/practice/vocabulary?unit=u1&q=schedule');

    // Live Pulse opens drawer directly without full route hop
    const pulse = byId.get('mastery-pulse');
    assert.equal(pulse?.actionKind, 'open_pulse_drawer');

    // Bidirectional adjacency invariant holds for every edge
    for (const edge of graph.edges) {
      const from = byId.get(edge.from);
      const to = byId.get(edge.to);
      assert.ok(from && to);
      assert.ok(from.connectedIds.includes(edge.to));
      assert.ok(to.connectedIds.includes(edge.from));
    }
  });

  it('locks classroom, lesson, vocab, and skill-gym nodes for locked Advanced units (u18) while keeping Speaking Studio, World Map, and Live Pulse accessible', () => {
    const graph = buildConstellationGraph({
      student: makeStudent(),
      snapshot: makeLockedUnit18Snapshot(),
      recommendedLesson: makeRecommendedLesson(),
      pendingRetriesCount: 0,
      retriesSummary: 'All caught up — no pending retries.',
      latestFeedbackSessionId: 'latest',
      warmUpTopics: ['Explaining a School Science Experiment'],
      overallProgressPct: 6,
    });

    const byId = new Map(graph.nodes.map((node) => [node.id, node]));

    const lockedIds = [
      'unit-hub',
      'lesson-u18-l1',
      'lesson-u18-l2',
      'lesson-u18-l3',
      'lesson-u18-l4',
      'lesson-u18-l5',
      'vocab-hub',
      'vocab-word-0',
      'vocab-word-1',
      'vocab-word-2',
      'gym-hub',
      'gym-grammar',
      'gym-writing',
    ];

    for (const id of lockedIds) {
      const node = byId.get(id);
      assert.ok(node, `Missing node ${id}`);
      assert.equal(node.statusTone, 'locked', `${id} should be locked`);
      assert.equal(node.actionKind, 'locked', `${id} actionKind should be locked`);
      assert.equal(node.href, undefined, `${id} should not expose direct href while locked`);
    }

    // Speaking Studio, World Map, Retries, and Live Pulse stay open!
    assert.equal(byId.get('speaking-hub')?.actionKind, 'navigate');
    assert.equal(byId.get('speaking-hub')?.href, '/speaking-studio');
    assert.equal(byId.get('mastery-hub')?.actionKind, 'navigate');
    assert.equal(byId.get('mastery-hub')?.href, '/learning-path');
    assert.equal(byId.get('mastery-pulse')?.actionKind, 'open_pulse_drawer');
  });

  it('wires Coaching Retries badge and destination route accurately when pendingRetriesCount > 0 vs 0', () => {
    const withRetries = buildConstellationGraph({
      student: makeStudent(),
      snapshot: makeActiveUnit1Snapshot(),
      recommendedLesson: makeRecommendedLesson(),
      pendingRetriesCount: 3,
      retriesSummary: '3 sentences waiting for spoken retry.',
      latestFeedbackSessionId: 'sess-777',
      warmUpTopics: ['Sharing Your View in a Class Discussion'],
      overallProgressPct: 12,
    });

    const retriesActive = withRetries.nodes.find(
      (node) => node.id === 'mastery-retries'
    );
    assert.ok(retriesActive);
    assert.equal(retriesActive.title, 'Coaching Retries (3)');
    assert.equal(retriesActive.badge, '3 Pending');
    assert.equal(retriesActive.href, '/feedback/sess-777');
    assert.equal(retriesActive.statusTone, 'active');

    const zeroRetries = buildConstellationGraph({
      student: makeStudent(),
      snapshot: makeActiveUnit1Snapshot(),
      recommendedLesson: makeRecommendedLesson(),
      pendingRetriesCount: 0,
      retriesSummary: 'No pending retries right now.',
      latestFeedbackSessionId: 'sess-777',
      warmUpTopics: ['Sharing Your View in a Class Discussion'],
      overallProgressPct: 12,
    });

    const retriesClear = zeroRetries.nodes.find(
      (node) => node.id === 'mastery-retries'
    );
    assert.ok(retriesClear);
    assert.equal(retriesClear.title, 'Coaching Retries (0)');
    assert.equal(retriesClear.href, '/speaking-studio');
    assert.equal(retriesClear.statusTone, 'completed');
  });

  it('enforces zero forbidden exam terms and strict semantic color boundaries across Phase A components', () => {
    const avatarSource = readRepoFile('src/components/ui/SpeakUpCoachAvatar.tsx');
    const builderSource = readRepoFile(
      'src/components/features/constellation/constellation-builder.ts'
    );
    const explorerSource = readRepoFile(
      'src/components/features/constellation/ConstellationExplorerClient.tsx'
    );
    const eventsSource = readRepoFile('src/lib/events/student-events.ts');

    const forbiddenTerms = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenPattern = new RegExp(`\\b(${forbiddenTerms.join('|')})\\b`);
    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;

    for (const [label, source] of [
      ['SpeakUpCoachAvatar.tsx', avatarSource],
      ['constellation-builder.ts', builderSource],
      ['ConstellationExplorerClient.tsx', explorerSource],
      ['student-events.ts', eventsSource],
    ] as const) {
      assert.doesNotMatch(
        source,
        forbiddenPattern,
        `${label} must not contain forbidden curriculum/exam strings`
      );
    }

    assert.doesNotMatch(
      builderSource,
      cobaltPattern,
      'constellation-builder.ts must contain zero active-recording blue tokens'
    );
    assert.doesNotMatch(
      explorerSource,
      cobaltPattern,
      'ConstellationExplorerClient.tsx must contain zero active-recording blue tokens'
    );

    // SpeakUpCoachAvatar only uses #1D4ED8 gated behind isRecording
    assert.match(avatarSource, /isRecording\s*\?/);
    assert.match(
      eventsSource,
      /URDU_SUPPORT_UPDATE_EVENT\s*=\s*'mualim:urdu-support-update'/
    );
  });
});
