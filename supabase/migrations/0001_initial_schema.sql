-- Mualim Phase 1 — Initial PostgreSQL Schema
-- Unified, grade-agnostic speaking-first English learning platform

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 1. Schools (Multi-school tenancy & shared computer lab timeout config)
CREATE TABLE IF NOT EXISTS public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  city text NOT NULL DEFAULT '',
  shared_lab_timeout_sec integer NOT NULL DEFAULT 600 CHECK (shared_lab_timeout_sec >= 180),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_schools_code ON public.schools (code);

-- 2. Student Profiles (Linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE RESTRICT,
  full_name text NOT NULL,
  cohort_label text NOT NULL DEFAULT 'Cohort A',
  current_stage text NOT NULL DEFAULT 'foundation'
    CHECK (current_stage IN ('foundation', 'developing', 'intermediate', 'advanced')),
  fluency_xp integer NOT NULL DEFAULT 0 CHECK (fluency_xp >= 0),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  daily_speaking_goal_min integer NOT NULL DEFAULT 30 CHECK (daily_speaking_goal_min >= 10),
  urdu_support boolean NOT NULL DEFAULT true,
  mic_mode text NOT NULL DEFAULT 'click' CHECK (mic_mode IN ('click', 'hold')),
  space_shortcut boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON public.profiles (school_id);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Unified Proficiency Curriculum Units
CREATE TABLE IF NOT EXISTS public.units (
  id text PRIMARY KEY,
  order_index integer NOT NULL UNIQUE,
  stage text NOT NULL
    CHECK (stage IN ('foundation', 'developing', 'intermediate', 'advanced')),
  title text NOT NULL,
  focus_skills text NOT NULL,
  summary text NOT NULL,
  why_it_matters text NOT NULL,
  speaking_target_min integer NOT NULL DEFAULT 30 CHECK (speaking_target_min > 0),
  objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  vocab_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  requires_checkpoint boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_units_stage_order ON public.units (stage, order_index);

-- 4. Lessons (Distinct 5-step lesson content per lesson_id)
CREATE TABLE IF NOT EXISTS public.lessons (
  id text PRIMARY KEY,
  unit_id text NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  order_index integer NOT NULL,
  title text NOT NULL,
  lesson_type text NOT NULL DEFAULT 'standard'
    CHECK (lesson_type IN ('standard', 'roleplay', 'checkpoint')),
  total_min integer NOT NULL DEFAULT 14 CHECK (total_min > 0),
  speaking_min integer NOT NULL DEFAULT 8 CHECK (speaking_min >= 0),
  content_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (unit_id, order_index)
);

CREATE INDEX IF NOT EXISTS idx_lessons_unit_id ON public.lessons (unit_id, order_index);

-- 5. Per-Lesson Progress (Keyed strictly by user_id + lesson_id)
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_steps integer[] NOT NULL DEFAULT '{}'::integer[],
  warmup_done boolean NOT NULL DEFAULT false,
  guided_speaking_done boolean NOT NULL DEFAULT false,
  grammar_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  grammar_checked boolean NOT NULL DEFAULT false,
  grammar_score integer,
  writing_draft text NOT NULL DEFAULT '',
  writing_evaluated boolean NOT NULL DEFAULT false,
  writing_feedback text,
  milestone_awarded boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON public.lesson_progress (user_id);

DROP TRIGGER IF EXISTS trg_lesson_progress_updated_at ON public.lesson_progress;
CREATE TRIGGER trg_lesson_progress_updated_at
  BEFORE UPDATE ON public.lesson_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Speaking Sessions (Verified active student speaking seconds only)
CREATE TABLE IF NOT EXISTS public.speaking_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id text REFERENCES public.units(id) ON DELETE SET NULL,
  lesson_id text REFERENCES public.lessons(id) ON DELETE SET NULL,
  topic_title text NOT NULL,
  active_speaking_sec integer NOT NULL DEFAULT 0 CHECK (active_speaking_sec >= 0),
  overall_score integer CHECK (overall_score IS NULL OR (overall_score >= 0 AND overall_score <= 100)),
  dimensions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'cancelled')),
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_speaking_sessions_user_started
  ON public.speaking_sessions (user_id, started_at DESC);

-- 7. Speaking Conversation Turns
CREATE TABLE IF NOT EXISTS public.speaking_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.speaking_sessions(id) ON DELETE CASCADE,
  turn_index integer NOT NULL CHECK (turn_index >= 0),
  speaker text NOT NULL CHECK (speaker IN ('ai', 'student')),
  transcript text NOT NULL,
  duration_sec integer NOT NULL DEFAULT 0 CHECK (duration_sec >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_speaking_turns_session_order
  ON public.speaking_turns (session_id, turn_index);

-- 8. Topic-Aware 4-Step Speaking Coaching Cards
CREATE TABLE IF NOT EXISTS public.coaching_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.speaking_sessions(id) ON DELETE CASCADE,
  focus_area text NOT NULL,
  title text NOT NULL,
  original_text text NOT NULL,
  mistake_summary text NOT NULL,
  explanation text NOT NULL,
  improved_text text NOT NULL,
  retried boolean NOT NULL DEFAULT false,
  retried_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_coaching_cards_session_id
  ON public.coaching_cards (session_id);

-- 9. Vocabulary Mastery & Pronunciation Verification
CREATE TABLE IF NOT EXISTS public.vocab_progress (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id text NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  word text NOT NULL,
  practiced boolean NOT NULL DEFAULT false,
  pronunciation_verified boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, unit_id, word)
);

DROP TRIGGER IF EXISTS trg_vocab_progress_updated_at ON public.vocab_progress;
CREATE TRIGGER trg_vocab_progress_updated_at
  BEFORE UPDATE ON public.vocab_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 10. Writing Submissions (Isolated between Lesson Step 4 and Extra Skill Practice Hub)
CREATE TABLE IF NOT EXISTS public.writing_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id text NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  lesson_id text REFERENCES public.lessons(id) ON DELETE SET NULL,
  source_type text NOT NULL CHECK (source_type IN ('lesson', 'extra_hub')),
  draft_text text NOT NULL DEFAULT '',
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  feedback_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_writing_submissions_user_unit
  ON public.writing_submissions (user_id, unit_id, source_type);

DROP TRIGGER IF EXISTS trg_writing_submissions_updated_at ON public.writing_submissions;
CREATE TRIGGER trg_writing_submissions_updated_at
  BEFORE UPDATE ON public.writing_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
