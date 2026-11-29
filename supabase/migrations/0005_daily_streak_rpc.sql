-- Mualim Migration 0005 — PKT-Aware (Asia/Karachi) Daily Streak Tracking RPC
-- Adds last_active_date_pkt to public.profiles, protects it against direct
-- authenticated-client tampering, and exposes a server-only atomic RPC.

-- ============================================================================
-- 1. Track Last Active Calendar Date in Asia/Karachi (PKT) Time
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_active_date_pkt date;

-- ============================================================================
-- 2. Extend Sensitive Profile Column Protection Trigger
-- Guard fluency_xp, streak_days, last_active_date_pkt, school_id, current_stage
-- against direct authenticated-client PostgREST UPDATE tampering.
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
       OR NEW.current_stage IS DISTINCT FROM OLD.current_stage THEN
      RAISE EXCEPTION 'Protected profile fields can only be updated by the server.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. Atomic Server-Only PKT Daily Streak RPC
-- Computes today's date in Asia/Karachi (PKT) and atomically updates
-- streak_days and last_active_date_pkt on public.profiles.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.record_daily_streak(
  p_user_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today date := (timezone('Asia/Karachi', now()))::date;
  v_streak integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required to record daily streak.';
  END IF;

  UPDATE public.profiles
  SET
    streak_days = CASE
      WHEN last_active_date_pkt = v_today THEN GREATEST(1, streak_days)
      WHEN last_active_date_pkt = (v_today - 1) THEN GREATEST(0, streak_days) + 1
      WHEN last_active_date_pkt > v_today THEN GREATEST(1, streak_days)
      ELSE 1
    END,
    last_active_date_pkt = CASE
      WHEN last_active_date_pkt IS NOT NULL AND last_active_date_pkt > v_today THEN last_active_date_pkt
      ELSE v_today
    END
  WHERE id = p_user_id
  RETURNING streak_days INTO v_streak;

  IF v_streak IS NULL THEN
    RAISE EXCEPTION 'Student profile not found for target user.';
  END IF;

  RETURN v_streak;
END;
$$;

REVOKE ALL ON FUNCTION public.record_daily_streak(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_daily_streak(uuid) TO service_role;
