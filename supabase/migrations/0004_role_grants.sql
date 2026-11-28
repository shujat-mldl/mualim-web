-- Mualim Migration 0004 — Least-Privilege PostgreSQL Role Grants
-- Ensures fresh Supabase projects have explicit schema, table, and sequence
-- privileges aligned with RLS policies so PostgREST requests never hit 42501.

-- ============================================================================
-- 1. Schema Usage for Supabase API Roles
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ============================================================================
-- 2. Full Server-Side Privileges for service_role
-- ============================================================================
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO service_role;

-- ============================================================================
-- 3. Restrict anon Role (Zero Direct Table Access)
-- Pre-login school code lookup runs strictly through /api/auth/verify-school
-- using the server-only service_role client.
-- ============================================================================
REVOKE ALL ON TABLE
  public.schools,
  public.profiles,
  public.units,
  public.lessons,
  public.lesson_progress,
  public.speaking_sessions,
  public.speaking_turns,
  public.coaching_cards,
  public.vocab_progress,
  public.writing_submissions
FROM anon;

-- ============================================================================
-- 4. Least-Privilege RLS-Gated Grants for authenticated Students
-- Every table below has RLS enabled in 0002_rls_policies.sql.
-- ============================================================================

-- Read-only reference and curriculum tables (RLS FOR SELECT)
REVOKE ALL ON TABLE
  public.schools,
  public.units,
  public.lessons
FROM authenticated;

GRANT SELECT ON TABLE
  public.schools,
  public.units,
  public.lessons
TO authenticated;

-- Student profiles (RLS FOR SELECT + UPDATE; sensitive columns guarded by
-- trg_profiles_protect_sensitive in 0003_triggers_rpcs_indexes.sql)
REVOKE ALL ON TABLE public.profiles FROM authenticated;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- Student-owned learning progress and practice tables (RLS FOR ALL)
REVOKE ALL ON TABLE
  public.lesson_progress,
  public.speaking_sessions,
  public.speaking_turns,
  public.coaching_cards,
  public.vocab_progress,
  public.writing_submissions
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.lesson_progress,
  public.speaking_sessions,
  public.speaking_turns,
  public.coaching_cards,
  public.vocab_progress,
  public.writing_submissions
TO authenticated;

-- Sequence usage for authenticated role if future tables add serial/identity columns
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- 5. Re-Assert Server-Only Execute Privilege on Atomic Fluency XP RPC
-- ============================================================================
REVOKE ALL ON FUNCTION public.award_fluency_xp(uuid, integer, text)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.award_fluency_xp(uuid, integer, text)
  TO service_role;
