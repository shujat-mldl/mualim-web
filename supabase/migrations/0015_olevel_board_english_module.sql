-- SpeakUp by Mualim — Migration 0015: Cambridge O-Level (1123), IGCSE (0500 / 0510) & Pakistani Board (FBISE / BISE) English Module
-- Strictly additive, idempotent, forced-RLS schema with student self-ownership
-- and same-school read-only teacher/coordinator analytics SELECT visibility
-- backed by Migration 0006 (`public.get_my_teacher_school_id()`).
-- Zero service_role reliance; zero anon permissions.

-- ============================================================================
-- 1. public.olevel_preferences
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.olevel_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  selected_track text NOT NULL DEFAULT 'cambridge_1123'
    CHECK (selected_track IN ('cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise')),
  target_grade text NOT NULL DEFAULT 'A_star'
    CHECK (target_grade IN ('A_star', 'A', 'B', 'A1_board_90')),
  exam_series text NOT NULL DEFAULT 'may_june'
    CHECK (exam_series IN ('may_june', 'oct_nov', 'annual_board')),
  triage_completed_at timestamptz,
  weakest_aos jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 2. public.olevel_lesson_progress
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.olevel_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  module_id text NOT NULL
    CHECK (module_id IN ('ob1', 'ob2', 'ob3', 'ob4', 'ob5', 'ob6')),
  exam_track text NOT NULL DEFAULT 'shared'
    CHECK (exam_track IN ('shared', 'cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise')),
  completed_stages integer[] NOT NULL DEFAULT '{}',
  core_micro_check_passed boolean NOT NULL DEFAULT false,
  mastery_passed boolean NOT NULL DEFAULT false,
  mastery_score_pct integer
    CHECK (mastery_score_pct IS NULL OR (mastery_score_pct >= 0 AND mastery_score_pct <= 100)),
  estimated_grade_label text,
  mastery_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recall_passed boolean NOT NULL DEFAULT false,
  recall_score_pct integer
    CHECK (recall_score_pct IS NULL OR (recall_score_pct >= 0 AND recall_score_pct <= 100)),
  milestone_awarded boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_olevel_lesson_progress_user_module
  ON public.olevel_lesson_progress (user_id, module_id);

-- ============================================================================
-- 3. public.olevel_recall_items (1d / 3d / 7d / 14d Error-Genome Vault)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.olevel_recall_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  item_key text NOT NULL,
  error_genome_tag text NOT NULL,
  interval_index integer NOT NULL DEFAULT 0 CHECK (interval_index BETWEEN 0 AND 3),
  interval_days integer NOT NULL DEFAULT 1 CHECK (interval_days IN (1, 3, 7, 14)),
  next_due_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  last_reviewed_at timestamptz,
  mastered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id, item_key)
);

CREATE INDEX IF NOT EXISTS idx_olevel_recall_items_user_due
  ON public.olevel_recall_items (user_id, mastered, next_due_at);

-- ============================================================================
-- 4. public.olevel_mock_attempts (OB8 Timed Papers & Oral Endorsement)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.olevel_mock_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  mode text NOT NULL
    CHECK (mode IN (
      'spaced_recall_vault',
      'paper1_reading_summary_form_a',
      'paper2_directed_composition_form_a',
      'full_1123_double_paper_form_b',
      'fbise_bise_slo_model_paper',
      'igcse_oral_endorsement_viva'
    )),
  exam_track text NOT NULL
    CHECK (exam_track IN ('cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise')),
  target_grade text NOT NULL DEFAULT 'A_star'
    CHECK (target_grade IN ('A_star', 'A', 'B', 'A1_board_90')),
  ao_scores_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  achieved_marks numeric(5,2),
  max_marks numeric(5,2),
  predicted_grade text NOT NULL DEFAULT 'C',
  passed_target boolean NOT NULL DEFAULT false,
  queued_genome_tags text[] NOT NULL DEFAULT '{}',
  duration_sec integer NOT NULL DEFAULT 0 CHECK (duration_sec >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_olevel_mock_attempts_user_created
  ON public.olevel_mock_attempts (user_id, created_at DESC);

-- ============================================================================
-- 5. Enable & Force Row-Level Security on All 4 Tables
-- ============================================================================
ALTER TABLE public.olevel_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olevel_preferences FORCE ROW LEVEL SECURITY;

ALTER TABLE public.olevel_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olevel_lesson_progress FORCE ROW LEVEL SECURITY;

ALTER TABLE public.olevel_recall_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olevel_recall_items FORCE ROW LEVEL SECURITY;

ALTER TABLE public.olevel_mock_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olevel_mock_attempts FORCE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. Student Self-Access Policies (auth.uid() = user_id)
-- ============================================================================
DROP POLICY IF EXISTS "Students select own olevel preferences" ON public.olevel_preferences;
CREATE POLICY "Students select own olevel preferences"
  ON public.olevel_preferences FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students insert own olevel preferences" ON public.olevel_preferences;
CREATE POLICY "Students insert own olevel preferences"
  ON public.olevel_preferences FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own olevel preferences" ON public.olevel_preferences;
CREATE POLICY "Students update own olevel preferences"
  ON public.olevel_preferences FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own olevel preferences" ON public.olevel_preferences;
CREATE POLICY "Students delete own olevel preferences"
  ON public.olevel_preferences FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students select own olevel lesson progress" ON public.olevel_lesson_progress;
CREATE POLICY "Students select own olevel lesson progress"
  ON public.olevel_lesson_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students insert own olevel lesson progress" ON public.olevel_lesson_progress;
CREATE POLICY "Students insert own olevel lesson progress"
  ON public.olevel_lesson_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own olevel lesson progress" ON public.olevel_lesson_progress;
CREATE POLICY "Students update own olevel lesson progress"
  ON public.olevel_lesson_progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own olevel lesson progress" ON public.olevel_lesson_progress;
CREATE POLICY "Students delete own olevel lesson progress"
  ON public.olevel_lesson_progress FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students select own olevel recall items" ON public.olevel_recall_items;
CREATE POLICY "Students select own olevel recall items"
  ON public.olevel_recall_items FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students insert own olevel recall items" ON public.olevel_recall_items;
CREATE POLICY "Students insert own olevel recall items"
  ON public.olevel_recall_items FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own olevel recall items" ON public.olevel_recall_items;
CREATE POLICY "Students update own olevel recall items"
  ON public.olevel_recall_items FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own olevel recall items" ON public.olevel_recall_items;
CREATE POLICY "Students delete own olevel recall items"
  ON public.olevel_recall_items FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students select own olevel mock attempts" ON public.olevel_mock_attempts;
CREATE POLICY "Students select own olevel mock attempts"
  ON public.olevel_mock_attempts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students insert own olevel mock attempts" ON public.olevel_mock_attempts;
CREATE POLICY "Students insert own olevel mock attempts"
  ON public.olevel_mock_attempts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own olevel mock attempts" ON public.olevel_mock_attempts;
CREATE POLICY "Students update own olevel mock attempts"
  ON public.olevel_mock_attempts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own olevel mock attempts" ON public.olevel_mock_attempts;
CREATE POLICY "Students delete own olevel mock attempts"
  ON public.olevel_mock_attempts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 7. Same-School Read-Only Teacher / Coordinator Policies (SELECT-only)
-- ============================================================================
DROP POLICY IF EXISTS "Teachers read same-school olevel preferences" ON public.olevel_preferences;
CREATE POLICY "Teachers read same-school olevel preferences"
  ON public.olevel_preferences FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles sp
      WHERE sp.id = olevel_preferences.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school olevel lesson progress" ON public.olevel_lesson_progress;
CREATE POLICY "Teachers read same-school olevel lesson progress"
  ON public.olevel_lesson_progress FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles sp
      WHERE sp.id = olevel_lesson_progress.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school olevel recall items" ON public.olevel_recall_items;
CREATE POLICY "Teachers read same-school olevel recall items"
  ON public.olevel_recall_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles sp
      WHERE sp.id = olevel_recall_items.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school olevel mock attempts" ON public.olevel_mock_attempts;
CREATE POLICY "Teachers read same-school olevel mock attempts"
  ON public.olevel_mock_attempts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles sp
      WHERE sp.id = olevel_mock_attempts.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

-- ============================================================================
-- 8. Explicit Privileges (Zero anon permissions)
-- ============================================================================
REVOKE ALL ON public.olevel_preferences FROM anon;
REVOKE ALL ON public.olevel_lesson_progress FROM anon;
REVOKE ALL ON public.olevel_recall_items FROM anon;
REVOKE ALL ON public.olevel_mock_attempts FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.olevel_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.olevel_lesson_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.olevel_recall_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.olevel_mock_attempts TO authenticated;

-- ============================================================================
-- 9. Protected Idempotent Fluency XP RPC for 5-Stage Mastery Milestone (+45 XP)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.award_olevel_lesson_xp(
  p_lesson_id text,
  p_amount integer DEFAULT 45
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_already_awarded boolean;
  v_stages_count integer;
  v_new_xp integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to award O-Level lesson Fluency XP.';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 60 THEN
    RAISE EXCEPTION 'p_amount must be between 1 and 60.';
  END IF;

  SELECT milestone_awarded, COALESCE(array_length(completed_stages, 1), 0)
    INTO v_already_awarded, v_stages_count
  FROM public.olevel_lesson_progress
  WHERE user_id = v_uid
    AND lesson_id = p_lesson_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O-Level lesson progress record not found.';
  END IF;

  IF v_already_awarded OR v_stages_count < 5 THEN
    SELECT fluency_xp INTO v_new_xp FROM public.profiles WHERE id = v_uid;
    RETURN COALESCE(v_new_xp, 0);
  END IF;

  UPDATE public.olevel_lesson_progress
  SET milestone_awarded = true,
      updated_at = timezone('utc', now())
  WHERE user_id = v_uid
    AND lesson_id = p_lesson_id;

  UPDATE public.profiles
  SET fluency_xp = COALESCE(fluency_xp, 0) + p_amount,
      updated_at = timezone('utc', now())
  WHERE id = v_uid
  RETURNING fluency_xp INTO v_new_xp;

  RETURN COALESCE(v_new_xp, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.award_olevel_lesson_xp(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_olevel_lesson_xp(text, integer) TO authenticated, service_role;
