import { z } from 'zod';
import { getLessonById, getUnitById } from '@/lib/curriculum/queries';
import {
  speakingFeedbackDimensionSchema,
  type PersistedCoachingCard,
} from '@/lib/groq/schemas';
import { getDevPreviewSessionStore } from '@/lib/speaking/api-auth';
import { parseSpeakingQueryParams } from '@/lib/speaking/helpers';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { MicModeDb, ProficiencyStageDb } from '@/types/database';
import { toDisplayStage, type ProficiencyStage } from '@/types/domain';

const uuidSchema = z.string().uuid();

export interface CuratedSpeakingTopic {
  id: string;
  topicTitle: string;
  taskPrompt: string;
  unitId: string | null;
  lessonId: string | null;
}

export interface SpeakingStudioContext {
  studentFirstName: string;
  stageDb: ProficiencyStageDb;
  stageLabel: ProficiencyStage;
  fluencyXp: number;
  dailySpeakingGoalMin: number;
  todaySpeakingSec: number;
  initialMicMode: MicModeDb;
  initialSpaceShortcut: boolean;
  urduSupport: boolean;
  initialTopic: CuratedSpeakingTopic;
  curatedTopics: CuratedSpeakingTopic[];
}

export interface SpeakingFeedbackSessionData {
  sessionId: string;
  topicTitle: string;
  unitId: string | null;
  lessonId: string | null;
  activeSpeakingSec: number;
  studentTurnCount: number;
  overallScore: number;
  dimensions: Array<z.infer<typeof speakingFeedbackDimensionSchema>>;
  coachingCards: PersistedCoachingCard[];
  initialMicMode: MicModeDb;
  studentFirstName: string;
  stageLabel: ProficiencyStage;
  fluencyXp: number;
}

function getCuratedTopicsForStage(
  stage: ProficiencyStage
): CuratedSpeakingTopic[] {
  if (stage === 'Foundation') {
    return [
      {
        id: 'curated-teamwork',
        topicTitle: 'Everyday School & Teamwork',
        taskPrompt:
          'Describe a group project you did with classmates and explain how you shared roles politely.',
        unitId: 'u1',
        lessonId: 'u1-l1',
      },
      {
        id: 'curated-science-fair',
        topicTitle: 'Planning a School Science Fair',
        taskPrompt:
          'Explain your project idea clearly and invite a partner to contribute one detail.',
        unitId: 'u1',
        lessonId: 'u1-l3',
      },
      {
        id: 'curated-favorite-place',
        topicTitle: 'Describing Your Favorite Place in Pakistan',
        taskPrompt:
          'Share 2–3 clear sentences about a place you enjoyed visiting with family or school.',
        unitId: null,
        lessonId: null,
      },
    ];
  }

  if (stage === 'Developing') {
    return [
      {
        id: 'curated-digital',
        topicTitle: 'Checking Online News Before Sharing',
        taskPrompt:
          'Give your opinion with two clear reasons on why students should verify headlines first.',
        unitId: 'u2',
        lessonId: 'u2-l1',
      },
      {
        id: 'curated-tenses',
        topicTitle: 'Explaining a Challenge You Solved',
        taskPrompt:
          'Describe a learning challenge using past-tense verbs along with "although" and "because".',
        unitId: 'u3',
        lessonId: 'u3-l2',
      },
      {
        id: 'curated-lahore',
        topicTitle: 'Telling a Story About Lahore Fort',
        taskPrompt:
          'Describe a visit to a historic landmark using consistent past-tense verbs and vivid details.',
        unitId: 'u4',
        lessonId: 'u4-l2',
      },
    ];
  }

  return [
    {
      id: 'curated-lahore-fort',
      topicTitle: 'Telling a Story About Lahore Fort',
      taskPrompt:
        'Describe a place you visited recently using past-tense verbs and 2–3 vivid details.',
      unitId: 'u4',
      lessonId: 'u4-l2',
    },
    {
      id: 'curated-science-exp',
      topicTitle: 'Explaining a School Science Experiment',
      taskPrompt:
        'Explain what problem your experiment tested, the sequence of steps, and what you discovered.',
      unitId: 'u1',
      lessonId: 'u1-l3',
    },
    {
      id: 'curated-conservation',
      topicTitle: 'Proposing a Water or Energy Conservation Idea',
      taskPrompt:
        'State a school campus challenge, propose a sustainable solution using polite modals, and explain the benefit.',
      unitId: 'u5',
      lessonId: 'u5-l1',
    },
    {
      id: 'curated-class-view',
      topicTitle: 'Sharing Your View in a Class Discussion',
      taskPrompt:
        'Present a clear opinion with two signposted supporting points and one real-world school example.',
      unitId: 'u6',
      lessonId: 'u6-l1',
    },
  ];
}

/**
 * Uncached, RLS-scoped server loader for /speaking-studio.
 */
export async function loadSpeakingStudioContext(searchParams: {
  unit?: string | string[];
  lesson?: string | string[];
  topic?: string | string[];
}): Promise<SpeakingStudioContext> {
  const parsedParams = parseSpeakingQueryParams(searchParams);

  // Start targeted single-lesson or single-unit lookup in parallel (skip full curriculum read!)
  const lessonBundlePromise = parsedParams.lessonId
    ? getLessonById(parsedParams.lessonId)
    : Promise.resolve(null);
  const unitOnlyPromise =
    !parsedParams.lessonId && parsedParams.unitId
      ? getUnitById(parsedParams.unitId)
      : Promise.resolve(null);

  // Resolve student preferences & today's verified active speaking time
  let studentFirstName = 'Learner';
  let stageDb: ProficiencyStageDb = 'intermediate';
  let fluencyXp = 420;
  let dailySpeakingGoalMin = 30;
  let todaySpeakingSec = 18 * 60;
  let initialMicMode: MicModeDb = 'click';
  let initialSpaceShortcut = false;
  let urduSupport = true;

  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Supabase configuration is required in production.');
    }
  } else {
    const [user, supabase] = await Promise.all([
      getAuthenticatedUser(),
      createSupabaseServerClient(),
    ]);

    if (!user) {
      throw new Error('Authentication required for Speaking Studio.');
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [profileRes, sessionsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'full_name, current_stage, fluency_xp, daily_speaking_goal_min, mic_mode, space_shortcut, urdu_support'
        )
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('speaking_sessions')
        .select('active_speaking_sec')
        .eq('user_id', user.id)
        .gte('started_at', startOfToday.toISOString()),
    ]);

    const profile = profileRes.data;
    if (profile) {
      studentFirstName =
        profile.full_name.trim().split(/\s+/)[0] ?? profile.full_name;
      stageDb = profile.current_stage;
      fluencyXp = profile.fluency_xp;
      dailySpeakingGoalMin = profile.daily_speaking_goal_min;
      initialMicMode = profile.mic_mode;
      initialSpaceShortcut = profile.space_shortcut;
      urduSupport = profile.urdu_support;
    }

    todaySpeakingSec = (sessionsRes.data ?? []).reduce(
      (sum, row) => sum + (row.active_speaking_sec ?? 0),
      0
    );
  }

  const stageLabel = toDisplayStage(stageDb);
  const curatedTopics = getCuratedTopicsForStage(stageLabel);

  // Resolve optional ?unit= & ?lesson= & ?topic= against targeted cached queries
  const [lessonBundle, unitOnly] = await Promise.all([
    lessonBundlePromise,
    unitOnlyPromise,
  ]);
  const matchedLesson = lessonBundle?.lesson ?? null;
  let matchedUnit = lessonBundle?.unit ?? unitOnly ?? null;

  if (!matchedLesson && !matchedUnit && parsedParams.unitId) {
    matchedUnit = await getUnitById(parsedParams.unitId);
  }

  let initialTopic: CuratedSpeakingTopic;

  if (matchedLesson && matchedUnit) {
    initialTopic = {
      id: `lesson-${matchedLesson.id}`,
      topicTitle: parsedParams.topic ?? matchedLesson.title,
      taskPrompt: matchedLesson.content.speakPrompt,
      unitId: matchedUnit.id,
      lessonId: matchedLesson.id,
    };
  } else if (matchedUnit) {
    const firstLesson = matchedUnit.lessons[0];
    initialTopic = {
      id: `unit-${matchedUnit.id}`,
      topicTitle: parsedParams.topic ?? matchedUnit.title,
      taskPrompt: firstLesson?.content.speakPrompt ?? matchedUnit.summary,
      unitId: matchedUnit.id,
      lessonId: firstLesson?.id ?? null,
    };
  } else if (parsedParams.topic) {
    const curatedMatch = curatedTopics.find(
      (c) => c.topicTitle.toLowerCase() === parsedParams.topic!.toLowerCase()
    );
    initialTopic = curatedMatch ?? {
      id: 'custom-topic',
      topicTitle: parsedParams.topic,
      taskPrompt: `Speak clearly in 2–3 complete sentences about "${parsedParams.topic}". Take your time and use the helpful hints if you need ideas.`,
      unitId: null,
      lessonId: null,
    };
  } else {
    initialTopic = curatedTopics[0]!;
  }

  // Ensure initialTopic is included in the selectable topic list without duplicates
  const hasInitial = curatedTopics.some(
    (item) =>
      item.topicTitle.toLowerCase() === initialTopic.topicTitle.toLowerCase()
  );
  const allTopics = hasInitial ? curatedTopics : [initialTopic, ...curatedTopics];

  return {
    studentFirstName,
    stageDb,
    stageLabel,
    fluencyXp,
    dailySpeakingGoalMin,
    todaySpeakingSec,
    initialMicMode,
    initialSpaceShortcut,
    urduSupport,
    initialTopic,
    curatedTopics: allTopics,
  };
}

/**
 * Looks up the student's most recently completed speaking session UUID
 * (used when navigating to /feedback/latest from the sidebar).
 */
export async function findLatestCompletedFeedbackSessionId(): Promise<
  string | null
> {
  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Supabase configuration is required in production.');
    }
    const entries = Array.from(getDevPreviewSessionStore().values());
    const completed = [...entries]
      .reverse()
      .find((session) => session.status === 'completed');
    return completed?.id ?? null;
  }

  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('speaking_sessions')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.id ?? null;
}

/**
 * Uncached, RLS-scoped server loader for /feedback/[sessionId].
 * Strictly validates UUID format and returns null if invalid, missing, or unowned.
 */
export async function loadSpeakingFeedbackSession(
  sessionId: string
): Promise<SpeakingFeedbackSessionData | null> {
  if (!uuidSchema.safeParse(sessionId).success) {
    return null;
  }

  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Supabase configuration is required in production.');
    }

    const devSession = getDevPreviewSessionStore().get(sessionId);
    if (
      !devSession ||
      devSession.status !== 'completed' ||
      !devSession.dimensions ||
      !devSession.coachingCards ||
      typeof devSession.overallScore !== 'number'
    ) {
      return null;
    }

    return {
      sessionId: devSession.id,
      topicTitle: devSession.topicTitle,
      unitId: devSession.unitId,
      lessonId: devSession.lessonId,
      activeSpeakingSec: devSession.activeSpeakingSec,
      studentTurnCount: devSession.turns.filter((t) => t.speaker === 'student')
        .length,
      overallScore: devSession.overallScore,
      dimensions: devSession.dimensions,
      coachingCards: devSession.coachingCards,
      initialMicMode: 'click',
      studentFirstName: 'Learner',
      stageLabel: 'Intermediate',
      fluencyXp: 420,
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const [sessionRes, cardsRes, turnsRes, profileRes] = await Promise.all([
    supabase
      .from('speaking_sessions')
      .select(
        'id, user_id, unit_id, lesson_id, topic_title, active_speaking_sec, overall_score, dimensions_json, status'
      )
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase.from('coaching_cards').select('*').eq('session_id', sessionId),
    supabase
      .from('speaking_turns')
      .select('id, speaker')
      .eq('session_id', sessionId)
      .order('turn_index', { ascending: true }),
    supabase
      .from('profiles')
      .select('full_name, current_stage, fluency_xp, mic_mode')
      .eq('id', user.id)
      .maybeSingle(),
  ]);

  const session = sessionRes.data;
  if (!session || session.status !== 'completed') {
    return null;
  }

  const parsedDims = z
    .array(speakingFeedbackDimensionSchema)
    .length(6)
    .safeParse(session.dimensions_json);

  if (!parsedDims.success || typeof session.overall_score !== 'number') {
    return null;
  }

  const cards: PersistedCoachingCard[] = (cardsRes.data ?? []).map((c) => ({
    id: c.id,
    focusArea: c.focus_area,
    title: c.title,
    originalText: c.original_text,
    mistakeSummary: c.mistake_summary,
    explanation: c.explanation,
    improvedText: c.improved_text,
    retried: c.retried,
    retriedAt: c.retried_at,
  }));

  const studentTurnCount = (turnsRes.data ?? []).filter(
    (t) => t.speaker === 'student'
  ).length;
  const profile = profileRes.data;
  const studentFirstName =
    profile?.full_name.trim().split(/\s+/)[0] ?? 'Learner';

  return {
    sessionId: session.id,
    topicTitle: session.topic_title,
    unitId: session.unit_id,
    lessonId: session.lesson_id,
    activeSpeakingSec: session.active_speaking_sec,
    studentTurnCount,
    overallScore: session.overall_score,
    dimensions: parsedDims.data,
    coachingCards: cards,
    initialMicMode: profile?.mic_mode ?? 'click',
    studentFirstName,
    stageLabel: toDisplayStage(profile?.current_stage ?? 'intermediate'),
    fluencyXp: profile?.fluency_xp ?? 0,
  };
}
