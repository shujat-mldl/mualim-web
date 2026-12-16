-- SpeakUp by Mualim — Migration 0008: IELTS Preparation Module (M1–M8)
-- Additive, idempotent schema decoupled from core u1–u24 curriculum tables so
-- existing student progress and foreign keys remain 100% untouched.

-- ============================================================================
-- 1. Student IELTS Preferences (Track, Target Band & Readiness Triage)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ielts_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  selected_track text NOT NULL DEFAULT 'academic'
    CHECK (selected_track IN ('academic', 'general_training')),
  target_band numeric(2,1) NOT NULL DEFAULT 7.5
    CHECK (target_band >= 5.0 AND target_band <= 9.0),
  triage_completed_at timestamptz,
  weakest_criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 2. IELTS 5-Stage Lesson Progress (Overview -> ELI5 -> Core -> Mastery -> Recall)
-- Decoupled from public.lessons so u1–u24 foreign keys remain completely isolated.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ielts_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  module_id text NOT NULL
    CHECK (module_id IN ('m1', 'm2', 'm3', 'm4', 'm5', 'm6')),
  completed_stages integer[] NOT NULL DEFAULT '{}',
  core_micro_check_passed boolean NOT NULL DEFAULT false,
  mastery_passed boolean NOT NULL DEFAULT false,
  mastery_score_pct integer
    CHECK (mastery_score_pct IS NULL OR (mastery_score_pct >= 0 AND mastery_score_pct <= 100)),
  estimated_band numeric(2,1)
    CHECK (estimated_band IS NULL OR (estimated_band >= 0.0 AND estimated_band <= 9.0)),
  mastery_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recall_passed boolean NOT NULL DEFAULT false,
  recall_score_pct integer
    CHECK (recall_score_pct IS NULL OR (recall_score_pct >= 0 AND recall_score_pct <= 100)),
  milestone_awarded boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id)
);

-- ============================================================================
-- 3. IELTS Error-Genome Spaced Recall Vault (1d / 3d / 7d / 14d Schedule)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ielts_recall_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  item_key text NOT NULL,
  error_genome_tag text NOT NULL,
  interval_index integer NOT NULL DEFAULT 0
    CHECK (interval_index >= 0 AND interval_index <= 3),
  interval_days integer NOT NULL DEFAULT 1
    CHECK (interval_days IN (1, 3, 7, 14)),
  next_due_at timestamptz NOT NULL DEFAULT (timezone('utc', now()) + interval '1 day'),
  last_reviewed_at timestamptz,
  mastered boolean NOT NULL DEFAULT false,
  UNIQUE (user_id, lesson_id, item_key)
);

-- ============================================================================
-- 4. IELTS Mock & One-Skill Retake Attempts (M8)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ielts_mock_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  mode text NOT NULL
    CHECK (mode IN ('spaced_recall_vault', 'full_mock_academic', 'full_mock_general_training', 'one_skill_retake')),
  track text NOT NULL
    CHECK (track IN ('academic', 'general_training', 'both')),
  overall_band numeric(2,1)
    CHECK (overall_band IS NULL OR (overall_band >= 0.0 AND overall_band <= 9.0)),
  paper_bands_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed')),
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  completed_at timestamptz
);

-- ============================================================================
-- 5. Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_ielts_lesson_progress_user_module
  ON public.ielts_lesson_progress (user_id, module_id);

CREATE INDEX IF NOT EXISTS idx_ielts_recall_items_user_due
  ON public.ielts_recall_items (user_id, next_due_at)
  WHERE mastered = false;

CREATE INDEX IF NOT EXISTS idx_ielts_mock_attempts_user_started
  ON public.ielts_mock_attempts (user_id, started_at DESC);

-- ============================================================================
-- 6. Row Level Security (RLS) Policies — Strict Student Self-Ownership
-- ============================================================================
ALTER TABLE public.ielts_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_recall_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_mock_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ielts preferences" ON public.ielts_preferences;
CREATE POLICY "Users manage own ielts preferences"
  ON public.ielts_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own ielts lesson progress" ON public.ielts_lesson_progress;
CREATE POLICY "Users manage own ielts lesson progress"
  ON public.ielts_lesson_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own ielts recall items" ON public.ielts_recall_items;
CREATE POLICY "Users manage own ielts recall items"
  ON public.ielts_recall_items
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own ielts mock attempts" ON public.ielts_mock_attempts;
CREATE POLICY "Users manage own ielts mock attempts"
  ON public.ielts_mock_attempts
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. Least-Privilege PostgreSQL Role Grants (Aligned with 0004_role_grants.sql)
-- ============================================================================
REVOKE ALL ON TABLE
  public.ielts_preferences,
  public.ielts_lesson_progress,
  public.ielts_recall_items,
  public.ielts_mock_attempts
FROM anon;

REVOKE ALL ON TABLE
  public.ielts_preferences,
  public.ielts_lesson_progress,
  public.ielts_recall_items,
  public.ielts_mock_attempts
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.ielts_preferences,
  public.ielts_lesson_progress,
  public.ielts_recall_items,
  public.ielts_mock_attempts
TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.ielts_preferences,
  public.ielts_lesson_progress,
  public.ielts_recall_items,
  public.ielts_mock_attempts
TO service_role;
