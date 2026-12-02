import { cache } from 'react';
import { z } from 'zod';
import {
  buildDevPreviewLessonProgressMap,
  buildDevPreviewVocabProgress,
} from '@/lib/curriculum/fallback-data';
import { normalizeCompletedSteps } from '@/lib/curriculum/progress-logic';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type {
  ExtraWritingRecord,
  LessonProgressRecord,
  VocabProgressItem,
} from '@/types/domain';

const grammarAnswersSchema = z.record(z.string(), z.string());

function parseGrammarAnswers(json: Json): Record<string, string> {
  const parsed = grammarAnswersSchema.safeParse(json);
  return parsed.success ? parsed.data : {};
}

export function buildEmptyLessonProgress(
  lessonId: string
): LessonProgressRecord {
  return {
    lessonId,
    completedSteps: [],
    warmupDone: false,
    guidedSpeakingDone: false,
    grammarAnswers: {},
    grammarChecked: false,
    grammarScore: null,
    writingDraft: '',
    writingEvaluated: false,
    writingFeedback: null,
    milestoneAwarded: false,
  };
}

/**
 * Request-deduplicated (never cross-request cached), RLS-scoped read of all
 * lesson_progress rows for the authenticated student.
 */
export const getStudentLessonProgressMap = cache(
  async (): Promise<Record<string, LessonProgressRecord>> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return buildDevPreviewLessonProgressMap();
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return {};
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', user.id);

    if (error || !data) {
      return {};
    }

    const map: Record<string, LessonProgressRecord> = {};
    for (const row of data) {
      map[row.lesson_id] = {
        lessonId: row.lesson_id,
        completedSteps: normalizeCompletedSteps(row.completed_steps ?? []),
        warmupDone: row.warmup_done,
        guidedSpeakingDone: row.guided_speaking_done,
        grammarAnswers: parseGrammarAnswers(row.grammar_answers),
        grammarChecked: row.grammar_checked,
        grammarScore: row.grammar_score,
        writingDraft: row.writing_draft,
        writingEvaluated: row.writing_evaluated,
        writingFeedback: row.writing_feedback,
        milestoneAwarded: row.milestone_awarded,
      };
    }

    return map;
  }
);

export const getStudentLessonProgress = cache(
  async (lessonId: string): Promise<LessonProgressRecord> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        const preview = buildDevPreviewLessonProgressMap();
        return preview[lessonId] ?? buildEmptyLessonProgress(lessonId);
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return buildEmptyLessonProgress(lessonId);
    }

    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', user.id)
      .eq('lesson_id', lessonId)
      .maybeSingle();

    if (!data) {
      return buildEmptyLessonProgress(lessonId);
    }

    return {
      lessonId: data.lesson_id,
      completedSteps: normalizeCompletedSteps(data.completed_steps ?? []),
      warmupDone: data.warmup_done,
      guidedSpeakingDone: data.guided_speaking_done,
      grammarAnswers: parseGrammarAnswers(data.grammar_answers),
      grammarChecked: data.grammar_checked,
      grammarScore: data.grammar_score,
      writingDraft: data.writing_draft,
      writingEvaluated: data.writing_evaluated,
      writingFeedback: data.writing_feedback,
      milestoneAwarded: data.milestone_awarded,
    };
  }
);

/**
 * Request-deduplicated (never cross-request cached), RLS-scoped read of
 * student vocabulary mastery rows.
 */
export const getStudentVocabProgress = cache(
  async (): Promise<VocabProgressItem[]> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return buildDevPreviewVocabProgress();
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return [];
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('vocab_progress')
      .select('unit_id, word, practiced, pronunciation_verified')
      .eq('user_id', user.id);

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      unitId: row.unit_id,
      word: row.word,
      practiced: row.practiced,
      pronunciationVerified: row.pronunciation_verified,
    }));
  }
);

/**
 * Request-deduplicated (never cross-request cached), RLS-scoped read of Extra
 * Skill Practice writing submissions only (strictly isolated from Lesson Step 4
 * via source_type = 'extra_hub').
 */
export const getStudentExtraWritingMap = cache(
  async (): Promise<Record<string, ExtraWritingRecord>> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV !== 'production') {
        return {};
      }
      throw new Error('Supabase configuration is required in production.');
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return {};
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('writing_submissions')
      .select('unit_id, draft_text, word_count, feedback_json, updated_at')
      .eq('user_id', user.id)
      .eq('source_type', 'extra_hub')
      .order('updated_at', { ascending: false });

    if (error || !data) {
      return {};
    }

    const map: Record<string, ExtraWritingRecord> = {};
    for (const row of data) {
      if (map[row.unit_id]) continue;
      const feedbackObj =
        row.feedback_json &&
        typeof row.feedback_json === 'object' &&
        !Array.isArray(row.feedback_json)
          ? row.feedback_json
          : null;
      const feedbackText =
        feedbackObj &&
        'encouragingFeedback' in feedbackObj &&
        typeof feedbackObj.encouragingFeedback === 'string'
          ? feedbackObj.encouragingFeedback
          : null;

      const score =
        feedbackObj &&
        'score' in feedbackObj &&
        typeof feedbackObj.score === 'number'
          ? feedbackObj.score
          : undefined;
      const passed =
        feedbackObj &&
        'passed' in feedbackObj &&
        typeof feedbackObj.passed === 'boolean'
          ? feedbackObj.passed
          : undefined;
      const tenseConsistency =
        feedbackObj &&
        'tenseConsistency' in feedbackObj &&
        typeof feedbackObj.tenseConsistency === 'string'
          ? feedbackObj.tenseConsistency
          : undefined;
      const vocabularyUsed =
        feedbackObj &&
        'vocabularyUsed' in feedbackObj &&
        Array.isArray(feedbackObj.vocabularyUsed)
          ? feedbackObj.vocabularyUsed.filter(
              (v): v is string => typeof v === 'string'
            )
          : undefined;
      const revisionSteps =
        feedbackObj &&
        'revisionSteps' in feedbackObj &&
        Array.isArray(feedbackObj.revisionSteps)
          ? feedbackObj.revisionSteps.filter(
              (v): v is string => typeof v === 'string'
            )
          : undefined;

      map[row.unit_id] = {
        unitId: row.unit_id,
        draftText: row.draft_text,
        wordCount: row.word_count,
        feedbackText,
        evaluated: Boolean(feedbackText),
        ...(score !== undefined ? { score } : {}),
        ...(passed !== undefined ? { passed } : {}),
        ...(tenseConsistency !== undefined ? { tenseConsistency } : {}),
        ...(vocabularyUsed !== undefined ? { vocabularyUsed } : {}),
        ...(revisionSteps !== undefined ? { revisionSteps } : {}),
      };
    }

    return map;
  }
);
