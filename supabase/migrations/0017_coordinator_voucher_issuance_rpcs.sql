-- SpeakUp by Mualim — Migration 0017: Coordinator Batch Access Voucher Issuance & Revocation RPCs
-- Strictly additive, idempotent, SECURITY DEFINER with empty search_path.
-- Stores ONLY SHA-256 hashes (code_sha256) and non-secret 8-char prefixes (code_prefix);
-- zero plaintext codes are ever accepted or persisted in PostgreSQL.

-- ============================================================================
-- 1. public.issue_school_access_vouchers
-- ============================================================================
CREATE OR REPLACE FUNCTION public.issue_school_access_vouchers(
  p_bundle_id text,
  p_vouchers jsonb,
  p_duration_days integer DEFAULT 180,
  p_max_redemptions integer DEFAULT 1,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := timezone('utc', now());
  v_role text;
  v_school_id uuid;
  v_school_code text;
  v_granted_pillars text[];
  v_batch_len integer;
  v_license_status text;
  v_allowed_pillars text[];
  v_license_expires_at timestamptz;
  v_item jsonb;
  v_code_sha256 text;
  v_code_prefix text;
  v_seen_hashes text[] := ARRAY[]::text[];
  v_inserted_row public.access_vouchers%ROWTYPE;
  v_inserted_jsonb jsonb := '[]'::jsonb;
  v_count integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'UNAUTHENTICATED'
    );
  END IF;

  SELECT p.role, p.school_id, s.code
    INTO v_role, v_school_id, v_school_code
  FROM public.profiles p
  JOIN public.schools s ON s.id = p.school_id
  WHERE p.id = v_uid;

  IF NOT FOUND OR v_role IS DISTINCT FROM 'coordinator' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'COORDINATOR_ROLE_REQUIRED'
    );
  END IF;

  IF upper(COALESCE(v_school_code, '')) = 'IND-DIRECT' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'DIRECT_POOL_ISSUANCE_FORBIDDEN'
    );
  END IF;

  CASE p_bundle_id
    WHEN 'olevel_board_pass' THEN
      v_granted_pillars := ARRAY['olevel']::text[];
    WHEN 'ielts_band8_pass' THEN
      v_granted_pillars := ARRAY['ielts']::text[];
    WHEN 'oet_clinical_pass' THEN
      v_granted_pillars := ARRAY['oet']::text[];
    WHEN 'career_exec_pass' THEN
      v_granted_pillars := ARRAY['career']::text[];
    WHEN 'all_access_pass' THEN
      v_granted_pillars := ARRAY['core_fluency', 'olevel', 'ielts', 'oet', 'career']::text[];
    ELSE
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'INVALID_BUNDLE_ID'
      );
  END CASE;

  IF p_duration_days IS NULL OR NOT (p_duration_days BETWEEN 7 AND 1095) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_DURATION_DAYS'
    );
  END IF;

  IF p_max_redemptions IS NULL OR NOT (p_max_redemptions BETWEEN 1 AND 5000) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_MAX_REDEMPTIONS'
    );
  END IF;

  IF p_expires_at IS NOT NULL AND p_expires_at <= v_now THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_EXPIRES_AT'
    );
  END IF;

  IF p_vouchers IS NULL OR jsonb_typeof(p_vouchers) <> 'array' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_VOUCHER_BATCH'
    );
  END IF;

  v_batch_len := jsonb_array_length(p_vouchers);
  IF NOT (v_batch_len BETWEEN 1 AND 100) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_BATCH_SIZE'
    );
  END IF;

  SELECT sl.status, sl.allowed_pillars, sl.expires_at
    INTO v_license_status, v_allowed_pillars, v_license_expires_at
  FROM public.school_licenses sl
  WHERE sl.school_id = v_school_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_license_status NOT IN ('active', 'grace_period')
       OR (v_license_expires_at IS NOT NULL AND v_license_expires_at <= v_now) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'SCHOOL_LICENSE_INACTIVE'
      );
    END IF;

    IF NOT (v_granted_pillars <@ v_allowed_pillars) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'BUNDLE_EXCEEDS_SCHOOL_PILLARS'
      );
    END IF;
  END IF;

  -- First pass: validate every voucher payload item before writing any rows
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_vouchers)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'INVALID_VOUCHER_ITEM'
      );
    END IF;

    v_code_sha256 := lower(trim(COALESCE(v_item ->> 'code_sha256', '')));
    v_code_prefix := upper(trim(COALESCE(v_item ->> 'code_prefix', '')));

    IF v_code_sha256 !~ '^[0-9a-f]{64}$'
       OR v_code_prefix !~ '^SPK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'INVALID_VOUCHER_ITEM'
      );
    END IF;

    IF v_code_sha256 = ANY(v_seen_hashes) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'DUPLICATE_VOUCHER_HASH'
      );
    END IF;

    v_seen_hashes := array_append(v_seen_hashes, v_code_sha256);
  END LOOP;

  -- Second pass: atomically insert validated hashed vouchers
  BEGIN
    FOR v_item IN SELECT value FROM jsonb_array_elements(p_vouchers)
    LOOP
      v_code_sha256 := lower(trim(COALESCE(v_item ->> 'code_sha256', '')));
      v_code_prefix := upper(trim(COALESCE(v_item ->> 'code_prefix', '')));

      INSERT INTO public.access_vouchers (
        code_sha256,
        code_prefix,
        school_id,
        bundle_id,
        granted_pillars,
        duration_days,
        max_redemptions,
        redemptions_count,
        expires_at,
        status,
        created_by
      )
      VALUES (
        v_code_sha256,
        v_code_prefix,
        v_school_id,
        p_bundle_id,
        v_granted_pillars,
        p_duration_days,
        p_max_redemptions,
        0,
        p_expires_at,
        'active',
        v_uid
      )
      RETURNING * INTO v_inserted_row;

      v_count := v_count + 1;
      v_inserted_jsonb := v_inserted_jsonb || jsonb_build_array(
        jsonb_build_object(
          'id', v_inserted_row.id,
          'code_prefix', v_inserted_row.code_prefix,
          'bundle_id', v_inserted_row.bundle_id,
          'granted_pillars', to_jsonb(v_inserted_row.granted_pillars),
          'duration_days', v_inserted_row.duration_days,
          'max_redemptions', v_inserted_row.max_redemptions,
          'redemptions_count', v_inserted_row.redemptions_count,
          'expires_at', v_inserted_row.expires_at,
          'status', v_inserted_row.status,
          'created_at', v_inserted_row.created_at
        )
      );
    END LOOP;
  EXCEPTION
    WHEN unique_violation THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'DUPLICATE_VOUCHER_HASH'
      );
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'issued_count', v_count,
    'vouchers', v_inserted_jsonb
  );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_school_access_vouchers(text, jsonb, integer, integer, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_school_access_vouchers(text, jsonb, integer, integer, timestamptz) TO authenticated, service_role;

-- ============================================================================
-- 2. public.revoke_school_access_voucher
-- ============================================================================
CREATE OR REPLACE FUNCTION public.revoke_school_access_voucher(
  p_voucher_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_school_id uuid;
  v_school_code text;
  v_voucher_school_id uuid;
  v_voucher_status text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'UNAUTHENTICATED'
    );
  END IF;

  IF p_voucher_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_NOT_FOUND'
    );
  END IF;

  SELECT p.role, p.school_id, s.code
    INTO v_role, v_school_id, v_school_code
  FROM public.profiles p
  JOIN public.schools s ON s.id = p.school_id
  WHERE p.id = v_uid;

  IF NOT FOUND OR v_role IS DISTINCT FROM 'coordinator' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'COORDINATOR_ROLE_REQUIRED'
    );
  END IF;

  IF upper(COALESCE(v_school_code, '')) = 'IND-DIRECT' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'DIRECT_POOL_ISSUANCE_FORBIDDEN'
    );
  END IF;

  SELECT av.school_id, av.status
    INTO v_voucher_school_id, v_voucher_status
  FROM public.access_vouchers av
  WHERE av.id = p_voucher_id
  FOR UPDATE;

  IF NOT FOUND OR v_voucher_school_id IS DISTINCT FROM v_school_id THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'VOUCHER_NOT_FOUND'
    );
  END IF;

  IF v_voucher_status = 'revoked' THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_revoked', true,
      'voucher_id', p_voucher_id
    );
  END IF;

  UPDATE public.access_vouchers
  SET status = 'revoked'
  WHERE id = p_voucher_id;

  RETURN jsonb_build_object(
    'ok', true,
    'already_revoked', false,
    'voucher_id', p_voucher_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_school_access_voucher(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_school_access_voucher(uuid) TO authenticated, service_role;
