-- SpeakUp by Mualim — Migration 0016: Commercialization, Multi-Institution Seat Licensing,
-- SHA-256 Checksummed Access Vouchers & 5-Pillar Entitlement Kernel
-- Strictly additive, idempotent, zero-downtime, Forced-RLS PostgreSQL schema.
-- Zero anon grants; zero direct authenticated client write grants on commercial tables;
-- atomic FOR UPDATE seat-claim and voucher-redemption RPCs.

-- ============================================================================
-- 1. Seed Reserved Direct Self-Serve Independent Learner Tenant (`IND-DIRECT`)
-- ============================================================================
INSERT INTO public.schools (code, name, city, shared_lab_timeout_sec)
VALUES (
  'IND-DIRECT',
  'SpeakUp Direct Independent Learners',
  'Pakistan & Global',
  1800
)
ON CONFLICT (code) DO NOTHING;

-- Prevent teacher or coordinator staff accounts from ever being assigned to the
-- IND-DIRECT independent B2C pool, guaranteeing independent learners never share
-- a teacher cohort or analytics scope.
CREATE OR REPLACE FUNCTION public.guard_direct_pool_no_staff()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_school_code text;
BEGIN
  IF NEW.role IN ('teacher', 'coordinator') THEN
    SELECT s.code
      INTO v_school_code
    FROM public.schools s
    WHERE s.id = NEW.school_id;

    IF v_school_code = 'IND-DIRECT' THEN
      RAISE EXCEPTION 'Staff roles (teacher, coordinator) are not permitted on the IND-DIRECT independent learner pool.';
    END IF;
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
-- 2. public.school_licenses (Institutional B2B Seat & Vertical Contracts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.school_licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL UNIQUE REFERENCES public.schools(id) ON DELETE CASCADE,
  plan_tier text NOT NULL DEFAULT 'pilot_all_access'
    CHECK (
      plan_tier IN (
        'pilot_all_access',
        'school_olevel_core',
        'medical_college_oet',
        'university_career_ielts',
        'enterprise_all_pillars',
        'direct_b2c_pool'
      )
    ),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'grace_period', 'expired', 'suspended')),
  allowed_pillars text[] NOT NULL
    DEFAULT ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[]
    CHECK (
      allowed_pillars <@ ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[]
    ),
  seat_limit integer NOT NULL DEFAULT 250
    CHECK (seat_limit >= 1 AND seat_limit <= 50000),
  seats_used integer NOT NULL DEFAULT 0
    CHECK (seats_used >= 0),
  starts_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  expires_at timestamptz,
  billing_notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_school_licenses_status_expires
  ON public.school_licenses (status, expires_at);

DROP TRIGGER IF EXISTS trg_school_licenses_updated_at ON public.school_licenses;
CREATE TRIGGER trg_school_licenses_updated_at
  BEFORE UPDATE ON public.school_licenses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Seed reserved IND-DIRECT B2C license (Core Fluency included; exam verticals unlocked via vouchers)
INSERT INTO public.school_licenses (
  school_id,
  plan_tier,
  status,
  allowed_pillars,
  seat_limit,
  seats_used,
  billing_notes
)
SELECT
  s.id,
  'direct_b2c_pool',
  'active',
  ARRAY['core_fluency']::text[],
  50000,
  COALESCE((
    SELECT COUNT(*)::integer
    FROM public.profiles p
    WHERE p.school_id = s.id
      AND p.role = 'student'
  ), 0),
  'Reserved direct B2C independent learner tenant — Core Fluency open; exam verticals unlocked via access vouchers.'
FROM public.schools s
WHERE s.code = 'IND-DIRECT'
ON CONFLICT (school_id) DO NOTHING;

-- Zero-downtime backfill for all existing institutional pilot schools
INSERT INTO public.school_licenses (
  school_id,
  plan_tier,
  status,
  allowed_pillars,
  seat_limit,
  seats_used,
  billing_notes
)
SELECT
  s.id,
  'pilot_all_access',
  'active',
  ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[],
  LEAST(50000, GREATEST(250, COALESCE(cnt.student_count, 0) + 100)),
  COALESCE(cnt.student_count, 0),
  'Zero-downtime pilot school backfill — full 5-pillar access preserved.'
FROM public.schools s
LEFT JOIN (
  SELECT school_id, COUNT(*)::integer AS student_count
  FROM public.profiles
  WHERE role = 'student'
  GROUP BY school_id
) cnt ON cnt.school_id = s.id
WHERE s.code <> 'IND-DIRECT'
ON CONFLICT (school_id) DO NOTHING;

-- ============================================================================
-- 3. public.access_vouchers (SHA-256 Hashed Scratch-Card / Academy / Parent Vouchers)
-- Stores ONLY `code_sha256` (64-char lowercase hex) + non-secret `code_prefix`
-- (e.g. 'SPK-9F4K'). Plaintext voucher codes are NEVER stored in PostgreSQL.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.access_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_sha256 text NOT NULL UNIQUE
    CHECK (code_sha256 ~ '^[0-9a-f]{64}$'),
  code_prefix text NOT NULL
    CHECK (char_length(code_prefix) BETWEEN 4 AND 12),
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
  bundle_id text NOT NULL
    CHECK (
      bundle_id IN (
        'olevel_board_pass',
        'ielts_band8_pass',
        'oet_clinical_pass',
        'career_exec_pass',
        'all_access_pass'
      )
    ),
  granted_pillars text[] NOT NULL
    CHECK (
      cardinality(granted_pillars) >= 1
      AND granted_pillars <@ ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[]
    ),
  duration_days integer NOT NULL DEFAULT 180
    CHECK (duration_days BETWEEN 7 AND 1095),
  max_redemptions integer NOT NULL DEFAULT 1
    CHECK (max_redemptions BETWEEN 1 AND 5000),
  redemptions_count integer NOT NULL DEFAULT 0
    CHECK (redemptions_count >= 0 AND redemptions_count <= max_redemptions),
  expires_at timestamptz,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'exhausted', 'revoked')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_access_vouchers_school_status
  ON public.access_vouchers (school_id, status);

-- ============================================================================
-- 4. public.student_entitlements (Per-Student Voucher & Scholarship Grants)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  voucher_id uuid REFERENCES public.access_vouchers(id) ON DELETE SET NULL,
  source_type text NOT NULL
    CHECK (source_type IN ('voucher', 'scholarship', 'institutional_addon')),
  bundle_id text NOT NULL
    CHECK (
      bundle_id IN (
        'olevel_board_pass',
        'ielts_band8_pass',
        'oet_clinical_pass',
        'career_exec_pass',
        'all_access_pass'
      )
    ),
  granted_pillars text[] NOT NULL
    CHECK (
      cardinality(granted_pillars) >= 1
      AND granted_pillars <@ ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[]
    ),
  activated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  expires_at timestamptz NOT NULL,
  UNIQUE (user_id, voucher_id)
);

CREATE INDEX IF NOT EXISTS idx_student_entitlements_user_expires
  ON public.student_entitlements (user_id, expires_at DESC);

-- ============================================================================
-- 5. Enable & Force Row-Level Security on All 3 Commercial Tables
-- ============================================================================
ALTER TABLE public.school_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_licenses FORCE ROW LEVEL SECURITY;

ALTER TABLE public.access_vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_vouchers FORCE ROW LEVEL SECURITY;

ALTER TABLE public.student_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_entitlements FORCE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. Strict Read-Only Authenticated RLS Policies (Zero Client Write Policies)
-- ============================================================================
DROP POLICY IF EXISTS "Users select own school license" ON public.school_licenses;
CREATE POLICY "Users select own school license"
  ON public.school_licenses
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.school_id = school_licenses.school_id
    )
  );

DROP POLICY IF EXISTS "Coordinators select own school access vouchers" ON public.access_vouchers;
CREATE POLICY "Coordinators select own school access vouchers"
  ON public.access_vouchers
  FOR SELECT
  TO authenticated
  USING (
    access_vouchers.school_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.schools s ON s.id = p.school_id
      WHERE p.id = auth.uid()
        AND p.role = 'coordinator'
        AND p.school_id = access_vouchers.school_id
        AND s.code <> 'IND-DIRECT'
    )
  );

DROP POLICY IF EXISTS "Students select own entitlements" ON public.student_entitlements;
CREATE POLICY "Students select own entitlements"
  ON public.student_entitlements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Teachers read same-school student entitlements" ON public.student_entitlements;
CREATE POLICY "Teachers read same-school student entitlements"
  ON public.student_entitlements
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles sp
      WHERE sp.id = student_entitlements.user_id
        AND sp.school_id = public.get_my_teacher_school_id()
    )
  );

-- ============================================================================
-- 7. Explicit Table Privileges (Zero anon grants; SELECT-only for authenticated)
-- ============================================================================
REVOKE ALL ON public.school_licenses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.access_vouchers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.student_entitlements FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.school_licenses FROM anon;
REVOKE ALL ON public.access_vouchers FROM anon;
REVOKE ALL ON public.student_entitlements FROM anon;

GRANT SELECT ON public.school_licenses TO authenticated;
GRANT SELECT ON public.access_vouchers TO authenticated;
GRANT SELECT ON public.student_entitlements TO authenticated;

-- ============================================================================
-- 8. Atomic Concurrency-Safe Seat Claim & Release RPCs (service_role ONLY)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_school_license_seat(
  p_school_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := timezone('utc', now());
  v_id uuid;
  v_tier text;
  v_status text;
  v_limit integer;
  v_used integer;
  v_expires_at timestamptz;
BEGIN
  IF p_school_id IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'INVALID_SCHOOL');
  END IF;

  SELECT id, plan_tier, status, seat_limit, seats_used, expires_at
    INTO v_id, v_tier, v_status, v_limit, v_used, v_expires_at
  FROM public.school_licenses
  WHERE school_id = p_school_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'mode', 'unlicensed_pilot_default'
    );
  END IF;

  IF v_status IN ('expired', 'suspended')
     OR (v_expires_at IS NOT NULL AND v_expires_at < v_now AND v_status <> 'grace_period') THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'LICENSE_EXPIRED',
      'status', v_status
    );
  END IF;

  IF v_used >= v_limit THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'SEAT_LIMIT_REACHED',
      'seat_limit', v_limit,
      'seats_used', v_used
    );
  END IF;

  UPDATE public.school_licenses
  SET seats_used = seats_used + 1,
      updated_at = v_now
  WHERE id = v_id
  RETURNING seats_used INTO v_used;

  RETURN jsonb_build_object(
    'allowed', true,
    'seats_used', v_used,
    'seat_limit', v_limit,
    'plan_tier', v_tier
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_school_license_seat(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_school_license_seat(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.release_school_license_seat(
  p_school_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_used integer;
BEGIN
  IF p_school_id IS NULL THEN
    RETURN 0;
  END IF;

  SELECT seats_used
    INTO v_used
  FROM public.school_licenses
  WHERE school_id = p_school_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  UPDATE public.school_licenses
  SET seats_used = GREATEST(0, seats_used - 1),
      updated_at = timezone('utc', now())
  WHERE school_id = p_school_id
  RETURNING seats_used INTO v_used;

  RETURN COALESCE(v_used, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.release_school_license_seat(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_school_license_seat(uuid) TO service_role;

-- ============================================================================
-- 9. Atomic Concurrency-Safe Voucher Redemption RPC (authenticated, service_role)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.redeem_access_voucher(
  p_code_sha256 text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := timezone('utc', now());
  v_hash text := lower(trim(COALESCE(p_code_sha256, '')));
  v_viewer_school_id uuid;
  v_voucher public.access_vouchers%ROWTYPE;
  v_expires_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to redeem an access voucher.';
  END IF;

  IF v_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_VOUCHER'
    );
  END IF;

  SELECT p.school_id
    INTO v_viewer_school_id
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'PROFILE_NOT_FOUND'
    );
  END IF;

  SELECT *
    INTO v_voucher
  FROM public.access_vouchers
  WHERE code_sha256 = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_NOT_FOUND'
    );
  END IF;

  IF v_voucher.status = 'revoked' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_REVOKED'
    );
  END IF;

  IF v_voucher.status <> 'active'
     OR v_voucher.redemptions_count >= v_voucher.max_redemptions THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_EXHAUSTED'
    );
  END IF;

  IF v_voucher.expires_at IS NOT NULL AND v_voucher.expires_at < v_now THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_EXPIRED'
    );
  END IF;

  IF v_voucher.school_id IS NOT NULL
     AND v_voucher.school_id <> v_viewer_school_id THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'SCHOOL_MISMATCH'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.student_entitlements se
    WHERE se.user_id = v_uid
      AND se.voucher_id = v_voucher.id
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'ALREADY_REDEEMED_BY_USER'
    );
  END IF;

  v_expires_at := v_now + make_interval(days => v_voucher.duration_days);

  INSERT INTO public.student_entitlements (
    user_id,
    voucher_id,
    source_type,
    bundle_id,
    granted_pillars,
    activated_at,
    expires_at
  )
  VALUES (
    v_uid,
    v_voucher.id,
    'voucher',
    v_voucher.bundle_id,
    v_voucher.granted_pillars,
    v_now,
    v_expires_at
  );

  UPDATE public.access_vouchers
  SET redemptions_count = redemptions_count + 1,
      status = CASE
        WHEN redemptions_count + 1 >= max_redemptions THEN 'exhausted'
        ELSE status
      END
  WHERE id = v_voucher.id;

  RETURN jsonb_build_object(
    'ok', true,
    'voucher_id', v_voucher.id,
    'bundle_id', v_voucher.bundle_id,
    'granted_pillars', to_jsonb(v_voucher.granted_pillars),
    'activated_at', v_now,
    'expires_at', v_expires_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_access_voucher(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_access_voucher(text) TO authenticated, service_role;
