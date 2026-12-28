-- SpeakUp by Mualim — Migration 0018:
-- Admin Portal Roles, Tenant Classification, Independent 15-Day Trials &
-- PKR 5,000 Monthly Subscriptions, School Lab Workstations, Personal Device
-- Binding (Max 1 Personal Device, Admin-Only Reset), and Permanent
-- PostgreSQL service_role Grant Repair (Eliminates 42501 Errors).
-- Strictly additive, idempotent, clean-slate-safe, Forced-RLS schema.

-- ============================================================================
-- 1. Tenant Columns, Constraints & System Seeds on public.schools
-- ============================================================================
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS tenant_kind text NOT NULL DEFAULT 'school';

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS lab_setup_pin_sha256 text;

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS lab_setup_pin_hint text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'schools_tenant_kind_check'
      AND conrelid = 'public.schools'::regclass
  ) THEN
    ALTER TABLE public.schools DROP CONSTRAINT schools_tenant_kind_check;
  END IF;

  ALTER TABLE public.schools
    ADD CONSTRAINT schools_tenant_kind_check
    CHECK (tenant_kind IN ('school', 'independent_pool', 'mualim_hq'));

  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'schools_lab_setup_pin_sha256_check'
      AND conrelid = 'public.schools'::regclass
  ) THEN
    ALTER TABLE public.schools DROP CONSTRAINT schools_lab_setup_pin_sha256_check;
  END IF;

  ALTER TABLE public.schools
    ADD CONSTRAINT schools_lab_setup_pin_sha256_check
    CHECK (lab_setup_pin_sha256 IS NULL OR lab_setup_pin_sha256 ~ '^[0-9a-f]{64}$');
END
$$;

CREATE INDEX IF NOT EXISTS idx_schools_tenant_kind_active
  ON public.schools (tenant_kind, is_active);

-- Upsert reserved internal system tenants (clean-slate-safe + preserves existing IDs)
INSERT INTO public.schools (
  id,
  code,
  name,
  city,
  shared_lab_timeout_sec,
  tenant_kind,
  is_active
)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  'IND-DIRECT',
  'SpeakUp Independent Learners',
  'Pakistan & Global',
  1800,
  'independent_pool',
  true
)
ON CONFLICT (code) DO UPDATE
  SET tenant_kind = 'independent_pool',
      is_active = true;

INSERT INTO public.schools (
  id,
  code,
  name,
  city,
  shared_lab_timeout_sec,
  tenant_kind,
  is_active
)
VALUES (
  '00000000-0000-4000-8000-000000000002',
  'MUALIM-HQ',
  'Mualim Staff & Administration',
  'Pakistan',
  3600,
  'mualim_hq',
  true
)
ON CONFLICT (code) DO UPDATE
  SET tenant_kind = 'mualim_hq',
      is_active = true;

-- ============================================================================
-- 2. 5-Role Check Constraint & Tenant-Role Guard Trigger on public.profiles
-- Roles: student, teacher, coordinator, mualim_staff, super_admin
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'student';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_role_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
  END IF;

  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('student', 'teacher', 'coordinator', 'mualim_staff', 'super_admin'));
END
$$;

CREATE OR REPLACE FUNCTION public.guard_direct_pool_no_staff()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_school_code text;
  v_tenant_kind text;
BEGIN
  SELECT s.code, s.tenant_kind
    INTO v_school_code, v_tenant_kind
  FROM public.schools s
  WHERE s.id = NEW.school_id;

  IF (v_school_code = 'IND-DIRECT' OR v_tenant_kind = 'independent_pool')
     AND NEW.role <> 'student' THEN
    RAISE EXCEPTION 'Only student accounts are permitted on the IND-DIRECT independent learner pool.';
  END IF;

  IF NEW.role IN ('mualim_staff', 'super_admin')
     AND v_tenant_kind = 'independent_pool' THEN
    RAISE EXCEPTION 'Mualim staff and super_admin roles cannot be assigned to an independent_pool tenant.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_direct_pool_no_staff ON public.profiles;
CREATE TRIGGER trg_profiles_guard_direct_pool_no_staff
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_direct_pool_no_staff();

-- ============================================================================
-- 3. public.independent_learner_subscriptions
-- 15-Day Full-Access Trial & PKR 5,000 Monthly Subscription
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.independent_learner_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  trial_started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  trial_ends_at timestamptz NOT NULL DEFAULT (timezone('utc', now()) + interval '15 days'),
  subscription_status text NOT NULL DEFAULT 'trialing'
    CHECK (subscription_status IN ('trialing', 'active', 'expired', 'cancelled')),
  monthly_price_pkr integer NOT NULL DEFAULT 5000
    CHECK (monthly_price_pkr > 0),
  current_period_start timestamptz,
  current_period_end timestamptz,
  activated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  billing_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_independent_subs_status_trial
  ON public.independent_learner_subscriptions (subscription_status, trial_ends_at);

DROP TRIGGER IF EXISTS trg_independent_learner_subscriptions_updated_at
  ON public.independent_learner_subscriptions;
CREATE TRIGGER trg_independent_learner_subscriptions_updated_at
  BEFORE UPDATE ON public.independent_learner_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.independent_learner_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.independent_learner_subscriptions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students select own independent subscription"
  ON public.independent_learner_subscriptions;
CREATE POLICY "Students select own independent subscription"
  ON public.independent_learner_subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. public.school_lab_workstations & public.student_personal_devices
-- Max 1 Personal Device per Student (PRIMARY KEY user_id), Admin-Only Reset
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.school_lab_workstations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  station_label text NOT NULL
    CHECK (char_length(station_label) BETWEEN 2 AND 64),
  token_sha256 text NOT NULL UNIQUE
    CHECK (token_sha256 ~ '^[0-9a-f]{64}$'),
  authorized_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  revoked_at timestamptz,
  last_seen_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_school_lab_workstations_school_active
  ON public.school_lab_workstations (school_id, revoked_at);

ALTER TABLE public.school_lab_workstations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_lab_workstations FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.student_personal_devices (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  device_token_sha256 text NOT NULL
    CHECK (device_token_sha256 ~ '^[0-9a-f]{64}$'),
  device_label text NOT NULL DEFAULT 'Personal Device',
  bound_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  last_seen_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  reset_count integer NOT NULL DEFAULT 0
    CHECK (reset_count >= 0),
  last_reset_at timestamptz,
  last_reset_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_student_personal_devices_school
  ON public.student_personal_devices (school_id);

ALTER TABLE public.student_personal_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_personal_devices FORCE ROW LEVEL SECURITY;

-- Student SELECT-only own device row; ZERO teacher/coordinator policies
-- and ZERO client write policies (strictly Admin-only reset via server).
DROP POLICY IF EXISTS "Students select own personal device"
  ON public.student_personal_devices;
CREATE POLICY "Students select own personal device"
  ON public.student_personal_devices
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 5. Permanent service_role & Least-Privilege Grant Repair (Fixes 42501)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL ON public.independent_learner_subscriptions,
  public.school_lab_workstations,
  public.student_personal_devices
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.independent_learner_subscriptions,
  public.student_personal_devices
TO authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;
