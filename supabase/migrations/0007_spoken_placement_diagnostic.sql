-- SpeakUp by Mualim — Migration 0007: Adaptive 3-Minute Spoken Placement Diagnostic
-- Adds server-protected placement tracking columns on public.profiles, extends
-- protect_profile_sensitive_columns() against client tampering, and creates an
-- idempotent, monotonic, service-role-only RPC to record placement results.

-- ============================================================================
-- 1. Add Placement Tracking Columns & Check Constraint on public.profiles
-- Initial placement caps at 'intermediate' so 'advanced' is always earned by
-- mastering Intermediate units.
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS placed_stage text,
  ADD COLUMN IF NOT EXISTS placement_completed_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_placed_stage_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_placed_stage_check
      CHECK (
        placed_stage IS NULL
        OR placed_stage IN ('foundation', 'developing', 'intermediate')
      );
  END IF;
END
$$;

-- ============================================================================
-- 2. Extend Sensitive Profile Column Protection Trigger
-- Guards fluency_xp, streak_days, last_active_date_pkt, school_id,
-- current_stage, role, placed_stage, and placement_completed_at against
-- direct authenticated-client PostgREST UPDATE tampering.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'authenticated' THEN
    IF NEW.fluency_xp IS DISTINCT FROM OLD.fluency_xp
       OR NEW.streak_days IS DISTINCT FROM OLD.streak_days
       OR NEW.last_active_date_pkt IS DISTINCT FROM OLD.last_active_date_pkt
       OR NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.current_stage IS DISTINCT FROM OLD.current_stage
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.placed_stage IS DISTINCT FROM OLD.placed_stage
       OR NEW.placement_completed_at IS DISTINCT FROM OLD.placement_completed_at THEN
      RAISE EXCEPTION 'Protected profile fields can only be updated by the server.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. Server-Only Atomic Spoken Placement Completion RPC
-- Idempotent (zero duplicate XP farming) and monotonic (never downgrades a
-- student's current_stage if they already progressed higher).
-- ============================================================================
CREATE OR REPLACE FUNCTION public.complete_spoken_placement(
  p_user_id uuid,
  p_recommended_stage text,
  p_xp_bonus integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_placed_stage text;
  v_placement_completed_at timestamptz;
  v_current_stage text;
  v_fluency_xp integer;
  v_current_rank integer;
  v_recommended_rank integer;
  v_next_stage text;
  v_new_xp integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required to complete spoken placement.';
  END IF;

  IF p_recommended_stage IS NULL
     OR p_recommended_stage NOT IN ('foundation', 'developing', 'intermediate') THEN
    RAISE EXCEPTION 'Invalid recommended placement stage: %', COALESCE(p_recommended_stage, 'NULL');
  END IF;

  IF p_xp_bonus IS NULL OR p_xp_bonus < 0 OR p_xp_bonus > 50 THEN
    RAISE EXCEPTION 'p_xp_bonus must be between 0 and 50.';
  END IF;

  SELECT placed_stage, placement_completed_at, current_stage, fluency_xp
    INTO v_placed_stage, v_placement_completed_at, v_current_stage, v_fluency_xp
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student profile not found for target user.';
  END IF;

  -- Idempotency / anti-farming guard: return existing record with zero mutation
  IF v_placement_completed_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'alreadyCompleted', true,
      'placedStage', COALESCE(v_placed_stage, 'foundation'),
      'currentStage', v_current_stage,
      'xpAwarded', 0,
      'newTotalXp', v_fluency_xp
    );
  END IF;

  v_current_rank := CASE v_current_stage
    WHEN 'foundation' THEN 0
    WHEN 'developing' THEN 1
    WHEN 'intermediate' THEN 2
    WHEN 'advanced' THEN 3
    ELSE 0
  END;

  v_recommended_rank := CASE p_recommended_stage
    WHEN 'foundation' THEN 0
    WHEN 'developing' THEN 1
    WHEN 'intermediate' THEN 2
    ELSE 0
  END;

  v_next_stage := CASE
    WHEN v_recommended_rank > v_current_rank THEN p_recommended_stage
    ELSE v_current_stage
  END;

  UPDATE public.profiles
  SET
    placed_stage = p_recommended_stage,
    placement_completed_at = timezone('utc', now()),
    current_stage = v_next_stage,
    fluency_xp = fluency_xp + p_xp_bonus
  WHERE id = p_user_id
  RETURNING fluency_xp INTO v_new_xp;

  RETURN jsonb_build_object(
    'alreadyCompleted', false,
    'placedStage', p_recommended_stage,
    'currentStage', v_next_stage,
    'xpAwarded', p_xp_bonus,
    'newTotalXp', v_new_xp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_spoken_placement(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_spoken_placement(uuid, text, integer) TO service_role;
