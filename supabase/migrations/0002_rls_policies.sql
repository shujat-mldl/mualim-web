-- Mualim Phase 1 — Row Level Security (RLS) Policies
-- RLS is enabled on EVERY table.

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocab_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_submissions ENABLE ROW LEVEL SECURITY;

-- 1. Schools: authenticated students may read only their own school
-- Pre-login school code lookup runs strictly via /api/auth/verify-school using service role.
DROP POLICY IF EXISTS "Students read own school" ON public.schools;
CREATE POLICY "Students read own school"
  ON public.schools
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.school_id = schools.id
    )
  );

-- 2. Curriculum tables (units & lessons): read-only for authenticated users
DROP POLICY IF EXISTS "Authenticated users read units" ON public.units;
CREATE POLICY "Authenticated users read units"
  ON public.units
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users read lessons" ON public.lessons;
CREATE POLICY "Authenticated users read lessons"
  ON public.lessons
  FOR SELECT
  TO authenticated
  USING (true);

-- 3. Profiles: users manage only their own profile row
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4. User-owned learning progress & practice tables
DROP POLICY IF EXISTS "Users manage own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users manage own lesson progress"
  ON public.lesson_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own speaking sessions" ON public.speaking_sessions;
CREATE POLICY "Users manage own speaking sessions"
  ON public.speaking_sessions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own vocab progress" ON public.vocab_progress;
CREATE POLICY "Users manage own vocab progress"
  ON public.vocab_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own writing submissions" ON public.writing_submissions;
CREATE POLICY "Users manage own writing submissions"
  ON public.writing_submissions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Child tables scoped via parent speaking_sessions ownership
DROP POLICY IF EXISTS "Users manage turns of own speaking sessions" ON public.speaking_turns;
CREATE POLICY "Users manage turns of own speaking sessions"
  ON public.speaking_turns
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.speaking_sessions s
      WHERE s.id = speaking_turns.session_id
        AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.speaking_sessions s
      WHERE s.id = speaking_turns.session_id
        AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users manage coaching cards of own speaking sessions" ON public.coaching_cards;
CREATE POLICY "Users manage coaching cards of own speaking sessions"
  ON public.coaching_cards
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.speaking_sessions s
      WHERE s.id = coaching_cards.session_id
        AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.speaking_sessions s
      WHERE s.id = coaching_cards.session_id
        AND s.user_id = auth.uid()
    )
  );
