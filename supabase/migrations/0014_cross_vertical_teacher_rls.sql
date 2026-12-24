-- SpeakUp by Mualim — Migration 0014: Cross-Vertical School-Scoped Read-Only Teacher RLS
-- Extends Migration 0006 (`public.get_my_teacher_school_id()`) so verified school
-- teachers and computer-lab coordinators receive strictly SELECT-only same-school
-- analytics visibility across IELTS, OET Healthcare, and Career & Interviews
-- progress, mock attempts, and Error-Genome spaced recall tables.
--
-- PRIVACY INVARIANT (CRITICAL):
--   1. public.career_story_vault intentionally has ZERO teacher SELECT policy so
--      students' personal resume stories and private workplace episodes remain
--      strictly accessible only to auth.uid() = user_id.
--   2. public.speaking_turns continues to have ZERO teacher SELECT policy (Migration 0006).
--   3. ZERO INSERT, UPDATE, or DELETE policies are granted to teachers or coordinators.

-- ============================================================================
-- 1. IELTS Band 7.5+ Studio — Same-School Read-Only Teacher RLS (3 Tables)
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.ielts_lesson_progress') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school ielts lesson progress" ON public.ielts_lesson_progress;
    CREATE POLICY "Teachers read same-school ielts lesson progress"
      ON public.ielts_lesson_progress
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = ielts_lesson_progress.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.ielts_mock_attempts') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school ielts mock attempts" ON public.ielts_mock_attempts;
    CREATE POLICY "Teachers read same-school ielts mock attempts"
      ON public.ielts_mock_attempts
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = ielts_mock_attempts.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.ielts_recall_items') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school ielts recall items" ON public.ielts_recall_items;
    CREATE POLICY "Teachers read same-school ielts recall items"
      ON public.ielts_recall_items
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = ielts_recall_items.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

-- ============================================================================
-- 2. OET 2.0 Healthcare Studio — Same-School Read-Only Teacher RLS (3 Tables)
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.oet_lesson_progress') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school oet lesson progress" ON public.oet_lesson_progress;
    CREATE POLICY "Teachers read same-school oet lesson progress"
      ON public.oet_lesson_progress
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = oet_lesson_progress.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.oet_mock_attempts') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school oet mock attempts" ON public.oet_mock_attempts;
    CREATE POLICY "Teachers read same-school oet mock attempts"
      ON public.oet_mock_attempts
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = oet_mock_attempts.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.oet_recall_items') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school oet recall items" ON public.oet_recall_items;
    CREATE POLICY "Teachers read same-school oet recall items"
      ON public.oet_recall_items
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = oet_recall_items.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

-- ============================================================================
-- 3. Career & Interviews Studio — Same-School Read-Only Teacher RLS (3 Tables)
--    NOTE: public.career_story_vault intentionally has NO teacher SELECT policy.
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.career_lesson_progress') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school career lesson progress" ON public.career_lesson_progress;
    CREATE POLICY "Teachers read same-school career lesson progress"
      ON public.career_lesson_progress
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = career_lesson_progress.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.career_mock_attempts') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school career mock attempts" ON public.career_mock_attempts;
    CREATE POLICY "Teachers read same-school career mock attempts"
      ON public.career_mock_attempts
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = career_mock_attempts.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.career_recall_items') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Teachers read same-school career recall items" ON public.career_recall_items;
    CREATE POLICY "Teachers read same-school career recall items"
      ON public.career_recall_items
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles sp
          WHERE sp.id = career_recall_items.user_id
            AND sp.school_id = public.get_my_teacher_school_id()
        )
      );
  END IF;
END
$$;
