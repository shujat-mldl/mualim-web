-- SpeakUp by Mualim — Migration 0009: Cross-Account Online Classmate Pair Key Rooms
-- Additive, idempotent schema supporting temporary 6-character Pair Keys (XXX-XXX)
-- for 2-student online speaking co-op across separate devices & accounts.

CREATE TABLE IF NOT EXISTS public.partner_speaking_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pair_code text NOT NULL CHECK (char_length(pair_code) = 6),
  host_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  host_display_name text NOT NULL,
  guest_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_display_name text,
  topic_id text NOT NULL,
  topic_title text NOT NULL,
  task_prompt text NOT NULL,
  active_round_idx integer NOT NULL DEFAULT 0
    CHECK (active_round_idx >= 0 AND active_round_idx <= 3),
  turns_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'active', 'completed', 'closed')),
  xp_awarded_host boolean NOT NULL DEFAULT false,
  xp_awarded_guest boolean NOT NULL DEFAULT false,
  pair_expires_at timestamptz NOT NULL DEFAULT (timezone('utc', now()) + interval '10 minutes'),
  expires_at timestamptz NOT NULL DEFAULT (timezone('utc', now()) + interval '2 hours'),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Performance & Uniqueness Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_speaking_rooms_waiting_code
  ON public.partner_speaking_rooms (pair_code)
  WHERE status = 'waiting';

CREATE INDEX IF NOT EXISTS idx_partner_speaking_rooms_host
  ON public.partner_speaking_rooms (host_user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_speaking_rooms_guest
  ON public.partner_speaking_rooms (guest_user_id, updated_at DESC);

-- Forced Row Level Security (RLS) — Participants can SELECT their own rooms only;
-- all writes & temporary Pair Key lookups go exclusively through server-validated APIs.
ALTER TABLE public.partner_speaking_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_speaking_rooms FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.partner_speaking_rooms FROM PUBLIC, anon;
REVOKE ALL ON public.partner_speaking_rooms FROM authenticated;
GRANT SELECT ON public.partner_speaking_rooms TO authenticated;
GRANT ALL PRIVILEGES ON public.partner_speaking_rooms TO service_role;

DROP POLICY IF EXISTS "partner_rooms_select_participants" ON public.partner_speaking_rooms;
CREATE POLICY "partner_rooms_select_participants"
  ON public.partner_speaking_rooms
  FOR SELECT
  TO authenticated
  USING (auth.uid() = host_user_id OR auth.uid() = guest_user_id);
