-- Mualim Milestone 2 — Triggers, Atomic XP RPC & High-Scale Indexes
-- Designed for thousands of concurrent students in Pakistani school computer labs.

-- ============================================================================
-- 1. Auto-Provision Student Profile on auth.users Insert
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_school_id uuid;
  v_school_code text;
  v_full_name text;
  v_cohort text;
BEGIN
  -- Resolve school_id from raw_user_meta_data.school_id (UUID) or school_code
  IF NEW.raw_user_meta_data ? 'school_id'
     AND NULLIF(trim(NEW.raw_user_meta_data->>'school_id'), '') IS NOT NULL THEN
    BEGIN
      v_school_id := (NEW.raw_user_meta_data->>'school_id')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      v_school_id := NULL;
    END;
  END IF;

  IF v_school_id IS NULL THEN
    v_school_code := UPPER(NULLIF(trim(NEW.raw_user_meta_data->>'school_code'), ''));
    IF v_school_code IS NOT NULL THEN
      SELECT id INTO v_school_id
      FROM public.schools
      WHERE code = v_school_code
      LIMIT 1;
    END IF;
  END IF;

  -- If no school could be resolved, skip auto-provisioning rather than failing auth.users insert
  IF v_school_id IS NULL THEN
    RETURN NEW;
  END IF;

  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Student Learner'
  );

  v_cohort := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'cohort_label'), ''),
    'Cohort A'
  );

  INSERT INTO public.profiles (
    id,
    school_id,
    full_name,
    cohort_label
  )
  VALUES (
    NEW.id,
    v_school_id,
    v_full_name,
    v_cohort
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. Atomic Fluency XP RPC (Server-Only / Anti-Race / Anti-Tamper)
-- Direct client (anon/authenticated) EXECUTE is explicitly revoked so students
-- cannot invoke this RPC from browser DevTools. Call strictly from verified
-- Next.js Server Actions / Route Handlers using the server-only service_role.
-- ============================================================================
DROP FUNCTION IF EXISTS public.award_fluency_xp(integer, text);

CREATE OR REPLACE FUNCTION public.award_fluency_xp(
  p_user_id uuid,
  p_amount integer,
  p_reason text DEFAULT 'learning_activity'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_xp integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required to award Fluency XP.';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 100 THEN
    RAISE EXCEPTION 'p_amount must be between 1 and 100.';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) = 0 OR length(p_reason) > 120 THEN
    RAISE EXCEPTION 'p_reason must be a non-empty description (max 120 chars).';
  END IF;

  UPDATE public.profiles
  SET fluency_xp = fluency_xp + p_amount
  WHERE id = p_user_id
  RETURNING fluency_xp INTO v_new_xp;

  IF v_new_xp IS NULL THEN
    RAISE EXCEPTION 'Student profile not found for target user.';
  END IF;

  RETURN v_new_xp;
END;
$$;

REVOKE ALL ON FUNCTION public.award_fluency_xp(uuid, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_fluency_xp(uuid, integer, text) TO service_role;

-- Guard sensitive profile columns (fluency_xp, streak_days, school_id, current_stage)
-- against direct authenticated-client PostgREST UPDATE tampering while permitting
-- student UI preference updates (urdu_support, mic_mode, space_shortcut).
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'authenticated' THEN
    IF NEW.fluency_xp IS DISTINCT FROM OLD.fluency_xp
       OR NEW.streak_days IS DISTINCT FROM OLD.streak_days
       OR NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.current_stage IS DISTINCT FROM OLD.current_stage THEN
      RAISE EXCEPTION 'Protected profile fields can only be updated by the server.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_sensitive ON public.profiles;
CREATE TRIGGER trg_profiles_protect_sensitive
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- ============================================================================
-- 3. High-Scale Indexes for Concurrent School Lab Workloads
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_updated
  ON public.lesson_progress (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_speaking_sessions_user_completed
  ON public.speaking_sessions (user_id, completed_at DESC)
  WHERE status = 'completed';

CREATE INDEX IF NOT EXISTS idx_writing_submissions_user_source_updated
  ON public.writing_submissions (user_id, source_type, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_vocab_progress_user_practiced
  ON public.vocab_progress (user_id)
  WHERE practiced = true;
