'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getExtraPracticeContentForUnit } from '@/lib/curriculum/extra-practice';
import { evaluateGrammarMastery } from '@/lib/curriculum/mastery-rules';
import {
  countWords,
  isLessonMilestoneEligible,
  isStep4Complete,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import { getLessonById, getUnitById } from '@/lib/curriculum/queries';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

const recordLessonStepSchema = z.object({
  lessonId: z.string().trim().min(1).max(32),
  stepIndex: z.number().int().min(0).max(4),
  warmupDone: z.boolean().optional(),
  guidedSpeakingDone: z.boolean().optional(),
});

const submitLessonGrammarSchema = z.object({
  lessonId: z.string().trim().min(1).max(32),
  answers: z.record(z.string().min(1), z.string().min(1)),
});

const submitExtraGrammarSchema = z.object({
  unitId: z.string().trim().min(1).max(32),
  answers: z.record(z.string().min(1), z.string().min(1)),
});

const saveWritingDraftSchema = z
  .object({
    unitId: z.string().trim().min(1).max(32),
    lessonId: z.string().trim().min(1).max(32).optional(),
    sourceType: z.enum(['lesson', 'extra_hub']),
    draftText: z.string().max(4000),
  })
  .refine(
    (data) => data.sourceType === 'extra_hub' || Boolean(data.lessonId),
    {
      message: 'lessonId is required when saving a lesson writing draft.',
    }
  );

const toggleVocabProgressSchema = z.object({
  unitId: z.string().trim().min(1).max(32),
  word: z.string().trim().min(1).max(64),
  practiced: z.boolean(),
  pronunciationVerified: z.boolean().optional(),
});

const updateUrduSupportSchema = z.object({
  enabled: z.boolean(),
});

const updateSpeakingPreferencesSchema = z
  .object({
    micMode: z.enum(['click', 'hold']).optional(),
    spaceShortcut: z.boolean().optional(),
  })
  .refine(
    (data) => data.micMode !== undefined || data.spaceShortcut !== undefined,
    { message: 'Provide micMode or spaceShortcut to update.' }
  );

const completeListeningQuestSchema = z.object({
  unitId: z.string().trim().min(1).max(32),
  questId: z.string().trim().min(1).max(48),
});

export interface RecordLessonStepResult {
  ok: boolean;
  error?: string;
  completedSteps: number[];
  warmupDone: boolean;
  guidedSpeakingDone: boolean;
  milestoneAwarded: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

export interface SubmitGrammarResult {
  ok: boolean;
  error?: string;
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  missedQuestionIds: string[];
  correctByQuestionId: Record<string, string>;
  step4Complete?: boolean;
  completedSteps?: number[];
  xpAwarded: number;
  newTotalXp?: number;
}

export interface SaveWritingDraftResult {
  ok: boolean;
  error?: string;
  wordCount: number;
  savedAt: string;
}

export interface ToggleVocabResult {
  ok: boolean;
  error?: string;
  practiced: boolean;
  pronunciationVerified: boolean;
  xpAwarded: number;
  newTotalXp?: number;
}

async function getAuthenticatedClient() {
  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Authentication service is not configured.');
    }
    return { mode: 'dev_preview' as const };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { mode: 'unauthenticated' as const };
  }

  return { mode: 'supabase' as const, supabase, user };
}

/**
 * Invokes the service-role-only atomic XP RPC strictly after server-side
 * authentication and domain-rule verification have succeeded.
 */
async function awardServerFluencyXp(
  userId: string,
  amount: number,
  reason: string
): Promise<{ awarded: boolean; newTotalXp?: number }> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { awarded: false };
  }

  const serviceClient = createSupabaseServiceRoleClient();
  const { data, error } = await serviceClient.rpc('award_fluency_xp', {
    p_user_id: userId,
    p_amount: Math.min(100, Math.max(1, amount)),
    p_reason: reason.slice(0, 120),
  });

  if (error) {
    return { awarded: false };
  }

  return {
    awarded: true,
    newTotalXp: typeof data === 'number' ? data : undefined,
  };
}

/**
 * Atomically records the student's PKT (Asia/Karachi) daily streak via the
 * service-role-only RPC. Degrades gracefully if migration 0005 is not applied yet.
 */
async function recordServerDailyStreak(
  userId: string
): Promise<number | undefined> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return undefined;
  }

  try {
    const serviceClient = createSupabaseServiceRoleClient();
    const { data, error } = await serviceClient.rpc('record_daily_streak', {
      p_user_id: userId,
    });
    if (error) {
      return undefined;
    }
    return typeof data === 'number' ? data : undefined;
  } catch {
    return undefined;
  }
}

export async function recordLessonStepAction(
  input: z.input<typeof recordLessonStepSchema>
): Promise<RecordLessonStepResult> {
  const parsed = recordLessonStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid lesson step payload.',
      completedSteps: [],
      warmupDone: false,
      guidedSpeakingDone: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const { lessonId, stepIndex, warmupDone, guidedSpeakingDone } = parsed.data;
  const lessonBundle = await getLessonById(lessonId);
  if (!lessonBundle) {
    return {
      ok: false,
      error: 'Lesson not found.',
      completedSteps: [],
      warmupDone: false,
      guidedSpeakingDone: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your lesson progress.',
      completedSteps: [],
      warmupDone: false,
      guidedSpeakingDone: false,
      milestoneAwarded: false,
      xpAwarded: 0,
    };
  }

  if (auth.mode === 'dev_preview') {
    const nextSteps = stepIndex !== 3 ? [stepIndex] : [];
    const xpAwarded = warmupDone ? 10 : guidedSpeakingDone ? 20 : 0;
    return {
      ok: true,
      completedSteps: nextSteps,
      warmupDone: Boolean(warmupDone),
      guidedSpeakingDone: Boolean(guidedSpeakingDone),
      milestoneAwarded: false,
      xpAwarded,
    };
  }

  const { supabase, user } = auth;
  const { data: existing } = await supabase
    .from('lesson_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const currentSteps = normalizeCompletedSteps(existing?.completed_steps ?? []);
  const nextStepsSet = new Set<number>(currentSteps);

  const nextWarmupDone = Boolean(existing?.warmup_done || warmupDone);
  const nextGuidedDone = Boolean(
    existing?.guided_speaking_done || guidedSpeakingDone
  );
  const grammarChecked = Boolean(existing?.grammar_checked);
  const writingEvaluated = Boolean(existing?.writing_evaluated);

  // Enforce mastery flags per step:
  // - Step 1 (index 0): requires verified warm-up completion
  // - Step 2 (index 1): marks complete when called after concept mastery
  // - Step 3 (index 2): requires verified guided speaking completion
  // - Step 4 (index 3): requires BOTH Grammar (>=80%) AND Writing (Passed)
  if (stepIndex === 0) {
    if (nextWarmupDone) {
      nextStepsSet.add(0);
    }
  } else if (stepIndex === 1) {
    nextStepsSet.add(1);
  } else if (stepIndex === 2) {
    if (nextGuidedDone) {
      nextStepsSet.add(2);
    }
  } else if (stepIndex === 3) {
    if (isStep4Complete(grammarChecked, writingEvaluated)) {
      nextStepsSet.add(3);
    }
  }

  if (warmupDone) {
    nextStepsSet.add(0);
  }
  if (guidedSpeakingDone) {
    nextStepsSet.add(2);
  }

  let xpToAward = 0;
  const reasons: string[] = [];

  if (warmupDone && !existing?.warmup_done) {
    xpToAward += 10;
    reasons.push(`lesson_warmup:${lessonId}`);
  }

  if (guidedSpeakingDone && !existing?.guided_speaking_done) {
    xpToAward += 20;
    reasons.push(`lesson_guided_speaking:${lessonId}`);
  }

  let nextMilestoneAwarded = Boolean(existing?.milestone_awarded);
  const candidateSteps = normalizeCompletedSteps(Array.from(nextStepsSet));

  if (
    stepIndex === 4 &&
    isLessonMilestoneEligible(candidateSteps) &&
    !nextMilestoneAwarded
  ) {
    nextStepsSet.add(4);
    nextMilestoneAwarded = true;
    xpToAward += 50;
    reasons.push(`lesson_milestone:${lessonId}`);
  } else if (nextMilestoneAwarded) {
    nextStepsSet.add(4);
  }

  const finalSteps = normalizeCompletedSteps(Array.from(nextStepsSet));

  const { error: upsertError } = await supabase.from('lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      completed_steps: finalSteps,
      warmup_done: nextWarmupDone,
      guided_speaking_done: nextGuidedDone,
      milestone_awarded: nextMilestoneAwarded,
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (upsertError) {
    return {
      ok: false,
      error: 'Could not save your lesson step right now. Please try again.',
      completedSteps: currentSteps,
      warmupDone: Boolean(existing?.warmup_done),
      guidedSpeakingDone: Boolean(existing?.guided_speaking_done),
      milestoneAwarded: Boolean(existing?.milestone_awarded),
      xpAwarded: 0,
    };
  }

  let newTotalXp: number | undefined;
  let actualXpAwarded = 0;
  if (xpToAward > 0) {
    const xpResult = await awardServerFluencyXp(
      user.id,
      xpToAward,
      reasons.join(',')
    );
    if (xpResult.awarded) {
      actualXpAwarded = xpToAward;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(user.id);

  revalidatePath(`/lessons/${lessonId}`);
  revalidatePath(`/units/${lessonBundle.unit.id}`);
  revalidatePath('/dashboard');
  revalidatePath('/learning-path');
  revalidatePath('/progress');

  return {
    ok: true,
    completedSteps: finalSteps,
    warmupDone: nextWarmupDone,
    guidedSpeakingDone: nextGuidedDone,
    milestoneAwarded: nextMilestoneAwarded,
    xpAwarded: actualXpAwarded,
    newTotalXp,
  };
}

export async function submitLessonGrammarAction(
  input: z.input<typeof submitLessonGrammarSchema>
): Promise<SubmitGrammarResult> {
  const parsed = submitLessonGrammarSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid grammar submission.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  const { lessonId, answers } = parsed.data;
  const lessonBundle = await getLessonById(lessonId);
  if (!lessonBundle) {
    return {
      ok: false,
      error: 'Lesson not found.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  const questions = lessonBundle.lesson.content.grammarQs;
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  if (answeredCount < questions.length) {
    return {
      ok: false,
      error: `Please answer all ${questions.length} questions first (${answeredCount}/${questions.length} chosen).`,
      score: 0,
      total: questions.length,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  // Authoritative server-side grading across ALL questions in lesson.content.grammarQs
  const correctByQuestionId: Record<string, string> = {};
  const missedQuestionIds: string[] = [];
  let score = 0;
  for (const question of questions) {
    correctByQuestionId[question.id] = question.ans;
    if (answers[question.id] === question.ans) {
      score += 1;
    } else {
      missedQuestionIds.push(question.id);
    }
  }

  const mastery = evaluateGrammarMastery({
    correctCount: score,
    totalCount: questions.length,
    missedQuestionIds,
  });

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to check and save grammar answers.',
      score: 0,
      total: questions.length,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  if (auth.mode === 'dev_preview') {
    return {
      ok: true,
      score,
      total: questions.length,
      scorePct: mastery.scorePct,
      passed: mastery.passed,
      missedQuestionIds: mastery.missedQuestionIds,
      correctByQuestionId,
      xpAwarded: 0,
    };
  }

  const { supabase, user } = auth;
  const { data: existing } = await supabase
    .from('lesson_progress')
    .select('completed_steps, grammar_checked, writing_evaluated, grammar_score')
    .eq('user_id', user.id)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  const nextGrammarChecked = Boolean(
    existing?.grammar_checked || mastery.passed
  );
  const writingEvaluated = Boolean(existing?.writing_evaluated);
  const step4Done = isStep4Complete(nextGrammarChecked, writingEvaluated);
  const nextSteps = new Set<number>(
    normalizeCompletedSteps(existing?.completed_steps ?? [])
  );
  if (step4Done) {
    nextSteps.add(3);
  }
  const finalSteps = normalizeCompletedSteps(Array.from(nextSteps));

  const { error: upsertError } = await supabase.from('lesson_progress').upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      completed_steps: finalSteps,
      grammar_answers: answers,
      grammar_checked: nextGrammarChecked,
      grammar_score: score,
    },
    { onConflict: 'user_id,lesson_id' }
  );

  if (upsertError) {
    return {
      ok: false,
      error: 'Could not save your grammar results. Please retry.',
      score,
      total: questions.length,
      scorePct: mastery.scorePct,
      passed: mastery.passed,
      missedQuestionIds: mastery.missedQuestionIds,
      correctByQuestionId,
      xpAwarded: 0,
    };
  }

  await recordServerDailyStreak(user.id);

  revalidatePath(`/lessons/${lessonId}`);
  revalidatePath(`/units/${lessonBundle.unit.id}`);

  return {
    ok: true,
    score,
    total: questions.length,
    scorePct: mastery.scorePct,
    passed: mastery.passed,
    missedQuestionIds: mastery.missedQuestionIds,
    correctByQuestionId,
    step4Complete: step4Done,
    completedSteps: finalSteps,
    xpAwarded: 0,
  };
}

/**
 * Isolated Extra Skill Practice grammar check — NEVER mutates lesson_progress.
 */
export async function submitExtraGrammarAction(
  input: z.input<typeof submitExtraGrammarSchema>
): Promise<SubmitGrammarResult> {
  const parsed = submitExtraGrammarSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid extra drill input.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  const { unitId, answers } = parsed.data;
  const unit = await getUnitById(unitId);
  if (!unit) {
    return {
      ok: false,
      error: 'Practice unit not found.',
      score: 0,
      total: 0,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  const extra = getExtraPracticeContentForUnit(unit);
  const answeredCount = extra.grammarQs.filter((q) =>
    Boolean(answers[q.id])
  ).length;
  if (answeredCount < extra.grammarQs.length) {
    return {
      ok: false,
      error: `Please answer all ${extra.grammarQs.length} questions first (${answeredCount}/${extra.grammarQs.length} chosen).`,
      score: 0,
      total: extra.grammarQs.length,
      scorePct: 0,
      passed: false,
      missedQuestionIds: [],
      correctByQuestionId: {},
      xpAwarded: 0,
    };
  }

  const correctByQuestionId: Record<string, string> = {};
  const missedQuestionIds: string[] = [];
  let score = 0;
  for (const question of extra.grammarQs) {
    correctByQuestionId[question.id] = question.ans;
    if (answers[question.id] === question.ans) {
      score += 1;
    } else {
      missedQuestionIds.push(question.id);
    }
  }

  const mastery = evaluateGrammarMastery({
    correctCount: score,
    totalCount: extra.grammarQs.length,
    missedQuestionIds,
  });

  const auth = await getAuthenticatedClient();
  let xpAwarded = 0;
  let newTotalXp: number | undefined;

  if (auth.mode === 'supabase' && score === extra.grammarQs.length) {
    // Allow at most 1 extra-drill XP award per unit per hour to prevent farming
    const drillCooldown = checkRateLimit(
      `extra-grammar-xp:${auth.user.id}:${unitId}`,
      1,
      60 * 60 * 1000
    );
    if (drillCooldown.allowed) {
      const xpResult = await awardServerFluencyXp(
        auth.user.id,
        15,
        `extra_grammar_drill:${unitId}`
      );
      if (xpResult.awarded) {
        xpAwarded = 15;
        newTotalXp = xpResult.newTotalXp;
      }
    }
  } else if (auth.mode === 'dev_preview' && score === extra.grammarQs.length) {
    xpAwarded = 15;
  }

  return {
    ok: true,
    score,
    total: extra.grammarQs.length,
    scorePct: mastery.scorePct,
    passed: mastery.passed,
    missedQuestionIds: mastery.missedQuestionIds,
    correctByQuestionId,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}

export async function saveWritingDraftAction(
  input: z.input<typeof saveWritingDraftSchema>
): Promise<SaveWritingDraftResult> {
  const parsed = saveWritingDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid draft payload.',
      wordCount: 0,
      savedAt: new Date().toISOString(),
    };
  }

  const { unitId, lessonId, sourceType, draftText } = parsed.data;
  const wordCount = countWords(draftText);
  const savedAt = new Date().toISOString();

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save your draft.',
      wordCount,
      savedAt,
    };
  }

  if (auth.mode === 'dev_preview') {
    return { ok: true, wordCount, savedAt };
  }

  const { supabase, user } = auth;

  // Extra Skill Practice writes strictly to writing_submissions and NEVER mutates lesson_progress.
  if (sourceType === 'extra_hub') {
    const { data: existingSub } = await supabase
      .from('writing_submissions')
      .select('id')
      .eq('user_id', user.id)
      .eq('unit_id', unitId)
      .eq('source_type', 'extra_hub')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const error = existingSub
      ? (
          await supabase
            .from('writing_submissions')
            .update({ draft_text: draftText, word_count: wordCount })
            .eq('id', existingSub.id)
        ).error
      : (
          await supabase.from('writing_submissions').insert({
            user_id: user.id,
            unit_id: unitId,
            lesson_id: null,
            source_type: 'extra_hub',
            draft_text: draftText,
            word_count: wordCount,
          })
        ).error;

    if (error) {
      return {
        ok: false,
        error: 'Could not save extra practice draft.',
        wordCount,
        savedAt,
      };
    }

    return { ok: true, wordCount, savedAt };
  }

  // Lesson Step 4 writing draft
  const safeLessonId = lessonId!;
  const { error: progressError } = await supabase
    .from('lesson_progress')
    .upsert(
      {
        user_id: user.id,
        lesson_id: safeLessonId,
        writing_draft: draftText,
      },
      { onConflict: 'user_id,lesson_id' }
    );

  if (progressError) {
    return {
      ok: false,
      error: 'Could not save lesson writing draft.',
      wordCount,
      savedAt,
    };
  }

  const { data: existingLessonSub } = await supabase
    .from('writing_submissions')
    .select('id')
    .eq('user_id', user.id)
    .eq('lesson_id', safeLessonId)
    .eq('source_type', 'lesson')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingLessonSub) {
    await supabase
      .from('writing_submissions')
      .update({ draft_text: draftText, word_count: wordCount })
      .eq('id', existingLessonSub.id);
  } else {
    await supabase.from('writing_submissions').insert({
      user_id: user.id,
      unit_id: unitId,
      lesson_id: safeLessonId,
      source_type: 'lesson',
      draft_text: draftText,
      word_count: wordCount,
    });
  }

  return { ok: true, wordCount, savedAt };
}

export async function toggleVocabProgressAction(
  input: z.input<typeof toggleVocabProgressSchema>
): Promise<ToggleVocabResult> {
  const parsed = toggleVocabProgressSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid vocabulary update.',
      practiced: false,
      pronunciationVerified: false,
      xpAwarded: 0,
    };
  }

  const { unitId, word, practiced, pronunciationVerified } = parsed.data;
  const auth = await getAuthenticatedClient();

  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save vocabulary progress.',
      practiced: false,
      pronunciationVerified: false,
      xpAwarded: 0,
    };
  }

  if (auth.mode === 'dev_preview') {
    return {
      ok: true,
      practiced,
      pronunciationVerified: Boolean(pronunciationVerified),
      xpAwarded: pronunciationVerified ? 5 : 0,
    };
  }

  const { supabase, user } = auth;
  const { data: existing } = await supabase
    .from('vocab_progress')
    .select('practiced, pronunciation_verified')
    .eq('user_id', user.id)
    .eq('unit_id', unitId)
    .eq('word', word)
    .maybeSingle();

  const nextPronunciationVerified = Boolean(
    existing?.pronunciation_verified || pronunciationVerified
  );

  const { error } = await supabase.from('vocab_progress').upsert(
    {
      user_id: user.id,
      unit_id: unitId,
      word,
      practiced,
      pronunciation_verified: nextPronunciationVerified,
    },
    { onConflict: 'user_id,unit_id,word' }
  );

  if (error) {
    return {
      ok: false,
      error: 'Could not save vocabulary progress right now.',
      practiced: Boolean(existing?.practiced),
      pronunciationVerified: Boolean(existing?.pronunciation_verified),
      xpAwarded: 0,
    };
  }

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (pronunciationVerified && !existing?.pronunciation_verified) {
    const xpResult = await awardServerFluencyXp(
      user.id,
      5,
      `vocab_say_aloud:${unitId}:${word}`
    );
    if (xpResult.awarded) {
      xpAwarded = 5;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  if (practiced || pronunciationVerified) {
    await recordServerDailyStreak(user.id);
  }

  revalidatePath('/practice/vocabulary');
  revalidatePath('/progress');

  return {
    ok: true,
    practiced,
    pronunciationVerified: nextPronunciationVerified,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}

export async function updateUrduSupportAction(
  input: z.input<typeof updateUrduSupportSchema>
): Promise<{ ok: boolean; enabled: boolean }> {
  const parsed = updateUrduSupportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, enabled: true };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'supabase') {
    await auth.supabase
      .from('profiles')
      .update({ urdu_support: parsed.data.enabled })
      .eq('id', auth.user.id);
  }

  return { ok: true, enabled: parsed.data.enabled };
}

export async function updateSpeakingPreferencesAction(
  input: z.input<typeof updateSpeakingPreferencesSchema>
): Promise<{ ok: boolean; error?: string }> {
  const parsed = updateSpeakingPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? 'Invalid speaking preferences.',
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      error: 'Please sign in to save speaking preferences.',
    };
  }

  if (auth.mode === 'dev_preview') {
    return { ok: true };
  }

  const updates: { mic_mode?: 'click' | 'hold'; space_shortcut?: boolean } = {};
  if (parsed.data.micMode !== undefined) {
    updates.mic_mode = parsed.data.micMode;
  }
  if (parsed.data.spaceShortcut !== undefined) {
    updates.space_shortcut = parsed.data.spaceShortcut;
  }

  const { error } = await auth.supabase
    .from('profiles')
    .update(updates)
    .eq('id', auth.user.id);

  if (error) {
    return {
      ok: false,
      error: 'Could not save speaking preferences right now.',
    };
  }

  return { ok: true };
}

export async function completeListeningQuestSummaryAction(
  input: z.input<typeof completeListeningQuestSchema>
): Promise<{
  ok: boolean;
  xpAwarded: number;
  newTotalXp?: number;
  error?: string;
}> {
  const parsed = completeListeningQuestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      xpAwarded: 0,
      error:
        parsed.error.issues[0]?.message ?? 'Invalid listening quest payload.',
    };
  }

  const { unitId, questId } = parsed.data;
  const unit = await getUnitById(unitId);
  if (!unit) {
    return {
      ok: false,
      xpAwarded: 0,
      error: 'Curriculum unit not found.',
    };
  }

  const auth = await getAuthenticatedClient();
  if (auth.mode === 'unauthenticated') {
    return {
      ok: false,
      xpAwarded: 0,
      error: 'Please sign in to earn Fluency XP for listening quests.',
    };
  }

  if (auth.mode === 'dev_preview') {
    return { ok: true, xpAwarded: 20 };
  }

  const xpLimit = checkRateLimit(
    `listening-quest-xp:${auth.user.id}:${questId}`,
    1,
    60 * 60 * 1000
  );

  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  if (xpLimit.allowed) {
    const xpResult = await awardServerFluencyXp(
      auth.user.id,
      20,
      `listening_quest:${unitId}:${questId}`
    );
    if (xpResult.awarded) {
      xpAwarded = 20;
      newTotalXp = xpResult.newTotalXp;
    }
  }

  await recordServerDailyStreak(auth.user.id);
  revalidatePath('/progress');

  return {
    ok: true,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
  };
}
