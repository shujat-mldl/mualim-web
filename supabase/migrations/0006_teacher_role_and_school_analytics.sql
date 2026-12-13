-- SpeakUp by Mualim — Migration 0006: Teacher & Lab Coordinator Role + School-Scoped Analytics RLS
-- Adds a protected `role` column on public.profiles, extends the sensitive-column trigger
-- to prevent privilege escalation, defines a non-recursive SECURITY DEFINER school-scope
-- helper, and grants SELECT-only same-school RLS policies across analytics tables.
--
-- Privacy invariant:
--   public.speaking_turns intentionally has ZERO teacher SELECT policy so raw student
--   conversational transcripts in the Speaking Studio remain private.

-- ============================================================================
-- 1. Add Role Column, Check Constraint, and Composite Index on public.profiles
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'student';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_role_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('student', 'teacher', 'coordinator'));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_profiles_school_role_cohort
  ON public.profiles (school_id, role, cohort_label);

-- ============================================================================
-- 2. Extend Sensitive Profile Column Protection Trigger (Zero Privilege Escalation)
-- Guards fluency_xp, streak_days, last_active_date_pkt, school_id, current_stage,
-- and role against direct authenticated-client PostgREST UPDATE tampering.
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
       OR NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Protected profile fields can only be updated by the server.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. Non-Recursive School-Scope Helper for Teacher / Coordinator RLS Policies
-- SECURITY DEFINER prevents PostgreSQL infinite recursion when public.profiles
-- evaluates its own SELECT RLS policy.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_my_teacher_school_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.school_id
  FROM public.profiles p
  WHERE p.id = auth.uid()
    AND p.role IN ('teacher', 'coordinator')
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_teacher_school_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_teacher_school_id() TO authenticated, service_role;

-- ============================================================================
-- 4. Same-School Read-Only (FOR SELECT TO authenticated) RLS Policies
-- Teachers & Lab Coordinators receive strictly SELECT-only access scoped to
-- their own school_id. Zero INSERT/UPDATE/DELETE grants on student records.
-- NOTE: public.speaking_turns intentionally has NO teacher SELECT policy so
-- raw student conversation transcripts remain private.
-- ============================================================================

DROP POLICY IF EXISTS "Teachers read same-school profiles" ON public.profiles;
CREATE POLICY "Teachers read same-school profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (school_id = public.get_my_teacher_school_id());

DROP POLICY IF EXISTS "Teachers read same-school lesson progress" ON public.lesson_progress;
CREATE POLICY "Teachers read same-school lesson progress"
  ON public.lesson_progress
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles sp
      WHERE sp.id = lesson_progress.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school speaking sessions" ON public.speaking_sessions;
CREATE POLICY "Teachers read same-school speaking sessions"
  ON public.speaking_sessions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles sp
      WHERE sp.id = speaking_sessions.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school coaching cards" ON public.coaching_cards;
CREATE POLICY "Teachers read same-school coaching cards"
  ON public.coaching_cards
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.speaking_sessions ss
      JOIN public.profiles sp ON sp.id = ss.user_id
      WHERE ss.id = coaching_cards.session_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school vocab progress" ON public.vocab_progress;
CREATE POLICY "Teachers read same-school vocab progress"
  ON public.vocab_progress
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles sp
      WHERE sp.id = vocab_progress.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

DROP POLICY IF EXISTS "Teachers read same-school writing submissions" ON public.writing_submissions;
CREATE POLICY "Teachers read same-school writing submissions"
  ON public.writing_submissions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles sp
      WHERE sp.id = writing_submissions.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

-- ============================================================================
-- 5. Admin Promotion Reference (Run Manually in Supabase SQL Editor)
-- Self-signup always assigns role = 'student'. To promote a verified school
-- English teacher or computer-lab coordinator:
--
--   UPDATE public.profiles
--   SET role = 'teacher'        -- or 'coordinator'
--   WHERE id = '<auth-user-uuid>';
-- ============================================================================
