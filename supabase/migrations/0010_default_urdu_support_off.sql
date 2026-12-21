-- Wave 7: Make Urdu: OFF the default app-wide for all new and existing learners
-- Students can toggle Urdu: ON anytime from the Topbar pill (persisted to profiles.urdu_support).

ALTER TABLE public.profiles
  ALTER COLUMN urdu_support SET DEFAULT false;

UPDATE public.profiles
  SET urdu_support = false
  WHERE urdu_support = true;

-- Re-define auto-provisioning trigger to explicitly insert urdu_support = false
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
    cohort_label,
    urdu_support
  )
  VALUES (
    NEW.id,
    v_school_id,
    v_full_name,
    v_cohort,
    false
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;
