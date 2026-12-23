-- SpeakUp by Mualim — Migration 0013: Career & Interviews Module (C1–C8)
-- Additive, idempotent schema strictly decoupled from core u1–u24 curriculum,
-- ielts_* tables, and oet_* tables so existing student progress and foreign keys
-- remain 100% untouched.

-- ============================================================================
-- 1. Student Career & Interview Preferences (Track, Employer Bar & Experience)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  selected_track text NOT NULL DEFAULT 'software_engineering'
    CHECK (selected_track IN (
      'software_engineering',
      'business_consulting',
      'healthcare_nhs',
      'global_remote_ops',
      'grad_fellowships'
    )),
  target_employer_bar text NOT NULL DEFAULT 'big_tech_bar_raiser'
    CHECK (target_employer_bar IN (
      'big_tech_bar_raiser',
      'mckinsey_pei_consulting',
      'uk_nhs_values_panel',
      'global_remote_async_avi',
      'scholarship_fellowship_panel'
    )),
  experience_tier text NOT NULL DEFAULT 'early_career'
    CHECK (experience_tier IN ('fresh_grad', 'early_career', 'senior_lead')),
  diagnostic_completed_at timestamptz,
  weakest_dimensions jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 2. Career 5-Stage Mastery Lesson Progress
--    (Hiring Bar Briefing -> Pragmatic Contrast -> Signal Triage ->
--     Hiring Committee Studio -> 90s Genome Recall)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  module_id text NOT NULL
    CHECK (module_id IN ('c1', 'c2', 'c3', 'c4', 'c5', 'c6')),
  career_track text NOT NULL DEFAULT 'shared'
    CHECK (career_track IN (
      'shared',
      'software_engineering',
      'business_consulting',
      'healthcare_nhs',
      'global_remote_ops',
      'grad_fellowships'
    )),
  completed_stages integer[] NOT NULL DEFAULT '{}',
  core_micro_check_passed boolean NOT NULL DEFAULT false,
  mastery_passed boolean NOT NULL DEFAULT false,
  mastery_score_pct integer
    CHECK (mastery_score_pct IS NULL OR (mastery_score_pct >= 0 AND mastery_score_pct <= 100)),
  estimated_bars_score numeric(3,2)
    CHECK (estimated_bars_score IS NULL OR (estimated_bars_score >= 1.00 AND estimated_bars_score <= 5.00)),
  mastery_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recall_passed boolean NOT NULL DEFAULT false,
  recall_score_pct integer
    CHECK (recall_score_pct IS NULL OR (recall_score_pct >= 0 AND recall_score_pct <= 100)),
  milestone_awarded boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id)
);

-- ============================================================================
-- 3. Personal 6-Story Resume-to-Spoken-STAR Evidence Matrix Vault
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_story_vault (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  archetype_slot text NOT NULL
    CHECK (archetype_slot IN (
      'ownership_delivery',
      'hard_tradeoff',
      'stakeholder_conflict',
      'honest_failure',
      'ambiguity_pivot',
      'leadership_without_authority'
    )),
  story_title text NOT NULL DEFAULT '',
  situation_stakes text NOT NULL DEFAULT '',
  personal_i_actions text NOT NULL DEFAULT '',
  quantified_metric_result text NOT NULL DEFAULT '',
  transferable_reflection text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, archetype_slot)
);

-- ============================================================================
-- 4. Career Error-Genome Spaced Recall Vault (1d / 3d / 7d / 14d Schedule)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_recall_items (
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
-- 5. Career Hiring-Loop & Cold-Camera Arena Attempts (C8)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.career_mock_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  mode text NOT NULL
    CHECK (mode IN (
      'spaced_recall_vault',
      'full_loop_form_a',
      'full_loop_form_b',
      'async_cold_camera_blitz',
      'pei_single_story_grill',
      'workplace_offer_gauntlet'
    )),
  career_track text NOT NULL
    CHECK (career_track IN (
      'shared',
      'software_engineering',
      'business_consulting',
      'healthcare_nhs',
      'global_remote_ops',
      'grad_fellowships'
    )),
  target_employer_bar text NOT NULL DEFAULT 'big_tech_bar_raiser',
  dimension_scores_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  hire_verdict text NOT NULL DEFAULT 'borderline_lean_no',
  hire_passed boolean,
  status text NOT NULL DEFAULT 'completed'
    CHECK (status IN ('in_progress', 'completed')),
  completed_at timestamptz DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 6. Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_career_lesson_progress_user_module
  ON public.career_lesson_progress (user_id, module_id);

CREATE INDEX IF NOT EXISTS idx_career_story_vault_user
  ON public.career_story_vault (user_id);

CREATE INDEX IF NOT EXISTS idx_career_recall_items_user_due
  ON public.career_recall_items (user_id, next_due_at)
  WHERE mastered = false;

CREATE INDEX IF NOT EXISTS idx_career_mock_attempts_user_completed
  ON public.career_mock_attempts (user_id, completed_at DESC);

-- ============================================================================
-- 7. Row Level Security (RLS) Policies — Strict Student Self-Ownership
-- ============================================================================
ALTER TABLE public.career_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_story_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_recall_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_mock_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own career preferences" ON public.career_preferences;
CREATE POLICY "Users manage own career preferences"
  ON public.career_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own career lesson progress" ON public.career_lesson_progress;
CREATE POLICY "Users manage own career lesson progress"
  ON public.career_lesson_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own career story vault" ON public.career_story_vault;
CREATE POLICY "Users manage own career story vault"
  ON public.career_story_vault
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own career recall items" ON public.career_recall_items;
CREATE POLICY "Users manage own career recall items"
  ON public.career_recall_items
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own career mock attempts" ON public.career_mock_attempts;
CREATE POLICY "Users manage own career mock attempts"
  ON public.career_mock_attempts
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 8. Least-Privilege PostgreSQL Role Grants (Aligned with 0004_role_grants.sql)
-- ============================================================================
REVOKE ALL ON TABLE
  public.career_preferences,
  public.career_lesson_progress,
  public.career_story_vault,
  public.career_recall_items,
  public.career_mock_attempts
FROM anon;

REVOKE ALL ON TABLE
  public.career_preferences,
  public.career_lesson_progress,
  public.career_story_vault,
  public.career_recall_items,
  public.career_mock_attempts
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.career_preferences,
  public.career_lesson_progress,
  public.career_story_vault,
  public.career_recall_items,
  public.career_mock_attempts
TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.career_preferences,
  public.career_lesson_progress,
  public.career_story_vault,
  public.career_recall_items,
  public.career_mock_attempts
TO service_role;

-- ============================================================================
-- 9. Authenticated Self-Owned One-Time Career Lesson Milestone XP RPC
--    Allows createSupabaseServerClient() (without service_role) to credit +45 XP
--    exactly once when a learner completes all 5 career mastery stages.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.award_career_lesson_xp(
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
    RAISE EXCEPTION 'Authentication required to award Career lesson Fluency XP.';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 60 THEN
    RAISE EXCEPTION 'p_amount must be between 1 and 60.';
  END IF;

  SELECT milestone_awarded, COALESCE(array_length(completed_stages, 1), 0)
    INTO v_already_awarded, v_stages_count
  FROM public.career_lesson_progress
  WHERE user_id = v_uid
    AND lesson_id = p_lesson_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Career lesson progress record not found.';
  END IF;

  IF v_already_awarded OR v_stages_count < 5 THEN
    SELECT fluency_xp INTO v_new_xp FROM public.profiles WHERE id = v_uid;
    RETURN COALESCE(v_new_xp, 0);
  END IF;

  UPDATE public.career_lesson_progress
  SET milestone_awarded = true,
      updated_at = timezone('utc', now())
  WHERE user_id = v_uid
    AND lesson_id = p_lesson_id;

  UPDATE public.profiles
  SET fluency_xp = fluency_xp + p_amount
  WHERE id = v_uid
  RETURNING fluency_xp INTO v_new_xp;

  RETURN COALESCE(v_new_xp, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.award_career_lesson_xp(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_career_lesson_xp(text, integer) TO authenticated, service_role;
