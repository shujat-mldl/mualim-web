-- SpeakUp by Mualim — Migration 0012: Allied Health OET Regulators (UK HCPC, GPhC, GDC)
-- Idempotent, zero-downtime migration widening public.oet_preferences.target_regulator
-- to support Pharmacy (UK GPhC), Dentistry (UK GDC), and Allied Health (UK HCPC).

DO $$
DECLARE
  v_constraint_name text;
BEGIN
  FOR v_constraint_name IN
    SELECT con.conname
    FROM pg_constraint con
    INNER JOIN pg_class rel ON rel.oid = con.conrelid
    INNER JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'oet_preferences'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%target_regulator%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.oet_preferences DROP CONSTRAINT IF EXISTS %I',
      v_constraint_name
    );
  END LOOP;
END
$$;

ALTER TABLE public.oet_preferences
  DROP CONSTRAINT IF EXISTS oet_preferences_target_regulator_check;

ALTER TABLE public.oet_preferences
  ADD CONSTRAINT oet_preferences_target_regulator_check
  CHECK (
    target_regulator IN (
      'uk_gmc',
      'australia_ahpra',
      'uk_nmc',
      'us_ecfmg',
      'ireland_imc',
      'ireland_nmbi',
      'nz_mcnz',
      'uk_hcpc',
      'uk_gphc',
      'uk_gdc'
    )
  );
