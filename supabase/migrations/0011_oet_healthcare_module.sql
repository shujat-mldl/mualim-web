-- SpeakUp by Mualim — Migration 0011: OET 2.0 Healthcare Module (O1–O8)
-- Additive, idempotent schema strictly decoupled from core u1–u24 curriculum
-- and ielts_* tables so existing student progress and foreign keys remain
-- 100% untouched.

-- ============================================================================
-- 1. Student OET Healthcare Preferences (Profession, Regulator & Target Score)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.oet_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  selected_profession text NOT NULL DEFAULT 'medicine'
    CHECK (selected_profession IN ('medicine', 'nursing', 'pharmacy', 'dentistry', 'physiotherapy')),
  target_regulator text NOT NULL DEFAULT 'uk_gmc'
    CHECK (target_regulator IN ('uk_gmc', 'australia_ahpra', 'uk_nmc', 'us_ecfmg', 'ireland_imc', 'ireland_nmbi', 'nz_mcnz')),
  target_score integer NOT NULL DEFAULT 360
    CHECK (target_score >= 300 AND target_score <= 500 AND target_score % 10 = 0),
  triage_completed_at timestamptz,
  weakest_criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- 2. OET 5-Stage Clinical Apprenticeship Lesson Progress
--    (Ward Briefing -> Pragmatic Shift -> Triage Sprint -> Clinical Studio -> Genome Recall)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.oet_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  module_id text NOT NULL
    CHECK (module_id IN ('o1', 'o2', 'o3', 'o4', 'o5', 'o6')),
  profession_track text NOT NULL DEFAULT 'shared'
    CHECK (profession_track IN ('shared', 'medicine', 'nursing', 'pharmacy', 'dentistry', 'physiotherapy')),
  completed_stages integer[] NOT NULL DEFAULT '{}',
  core_micro_check_passed boolean NOT NULL DEFAULT false,
  mastery_passed boolean NOT NULL DEFAULT false,
  mastery_score_pct integer
    CHECK (mastery_score_pct IS NULL OR (mastery_score_pct >= 0 AND mastery_score_pct <= 100)),
  estimated_scaled_score integer
    CHECK (estimated_scaled_score IS NULL OR (estimated_scaled_score >= 0 AND estimated_scaled_score <= 500)),
  mastery_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recall_passed boolean NOT NULL DEFAULT false,
  recall_score_pct integer
    CHECK (recall_score_pct IS NULL OR (recall_score_pct >= 0 AND recall_score_pct <= 100)),
  milestone_awarded boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, lesson_id)
);

-- ============================================================================
-- 3. OET Clinical Error-Genome Spaced Recall Vault (1d / 3d / 7d / 14d Schedule)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.oet_recall_items (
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
-- 4. OET Mock & Blitz Arena Attempts (O8)
--    Note: Official OET reports four independent 0–500 paper scores with NO
--    overall averaged composite across sub-tests.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.oet_mock_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  mode text NOT NULL
    CHECK (mode IN (
      'spaced_recall_vault',
      'full_mock_medicine',
      'full_mock_nursing',
      'reading_part_a_blitz',
      'case_note_triage_gauntlet',
      'dual_card_osce'
    )),
  profession_track text NOT NULL
    CHECK (profession_track IN ('shared', 'medicine', 'nursing', 'pharmacy', 'dentistry', 'physiotherapy')),
  target_regulator text NOT NULL DEFAULT 'uk_gmc',
  paper_scores_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  regulator_passed boolean,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed')),
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  completed_at timestamptz
);

-- ============================================================================
-- 5. Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_oet_lesson_progress_user_module
  ON public.oet_lesson_progress (user_id, module_id);

CREATE INDEX IF NOT EXISTS idx_oet_recall_items_user_due
  ON public.oet_recall_items (user_id, next_due_at)
  WHERE mastered = false;

CREATE INDEX IF NOT EXISTS idx_oet_mock_attempts_user_started
  ON public.oet_mock_attempts (user_id, started_at DESC);

-- ============================================================================
-- 6. Row Level Security (RLS) Policies — Strict Student Self-Ownership
-- ============================================================================
ALTER TABLE public.oet_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oet_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oet_recall_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oet_mock_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own oet preferences" ON public.oet_preferences;
CREATE POLICY "Users manage own oet preferences"
  ON public.oet_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own oet lesson progress" ON public.oet_lesson_progress;
CREATE POLICY "Users manage own oet lesson progress"
  ON public.oet_lesson_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own oet recall items" ON public.oet_recall_items;
CREATE POLICY "Users manage own oet recall items"
  ON public.oet_recall_items
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own oet mock attempts" ON public.oet_mock_attempts;
CREATE POLICY "Users manage own oet mock attempts"
  ON public.oet_mock_attempts
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. Least-Privilege PostgreSQL Role Grants (Aligned with 0004_role_grants.sql)
-- ============================================================================
REVOKE ALL ON TABLE
  public.oet_preferences,
  public.oet_lesson_progress,
  public.oet_recall_items,
  public.oet_mock_attempts
FROM anon;

REVOKE ALL ON TABLE
  public.oet_preferences,
  public.oet_lesson_progress,
  public.oet_recall_items,
  public.oet_mock_attempts
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.oet_preferences,
  public.oet_lesson_progress,
  public.oet_recall_items,
  public.oet_mock_attempts
TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.oet_preferences,
  public.oet_lesson_progress,
  public.oet_recall_items,
  public.oet_mock_attempts
TO service_role;

-- ============================================================================
-- 8. Authenticated Self-Owned One-Time OET Lesson Milestone XP RPC
--    Allows createSupabaseServerClient() (without service_role) to credit +45 XP
--    exactly once when a learner completes all 5 clinical apprenticeship stages.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.award_oet_lesson_xp(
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
    RAISE EXCEPTION 'Authentication required to award OET lesson Fluency XP.';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 60 THEN
    RAISE EXCEPTION 'p_amount must be between 1 and 60.';
  END IF;

  SELECT milestone_awarded, COALESCE(array_length(completed_stages, 1), 0)
    INTO v_already_awarded, v_stages_count
  FROM public.oet_lesson_progress
  WHERE user_id = v_uid
    AND lesson_id = p_lesson_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'OET lesson progress record not found.';
  END IF;

  IF v_already_awarded OR v_stages_count < 5 THEN
    SELECT fluency_xp INTO v_new_xp FROM public.profiles WHERE id = v_uid;
    RETURN COALESCE(v_new_xp, 0);
  END IF;

  UPDATE public.oet_lesson_progress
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

REVOKE ALL ON FUNCTION public.award_oet_lesson_xp(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_oet_lesson_xp(text, integer) TO authenticated, service_role;
