# SpeakUp by Mualim — Production Deployment Runbook

This runbook guides engineers and school-network administrators through deploying **SpeakUp by Mualim** (`mualim-web`) to production for Pakistani secondary-school computer labs on **Supabase + Groq + Upstash Redis + Vercel**.

---

## 1. Supabase Setup (Database, Auth, RLS & Seed)

1. **Create a Supabase Project**
   - Choose the region with the lowest latency for your partner schools (typically **South Asia / Mumbai (`ap-south-1`)** or **Middle East**).
   - Record **Project URL**, **Anon Public Key**, and **Service Role Key** from **Project Settings → API**.

2. **Apply SQL Migrations in Strict Order**
   Run the five migrations from `supabase/migrations/` in strict order (`0001` → `0002` → `0003` → `0004_role_grants.sql` → `0005_daily_streak_rpc.sql` → `seed.sql`) via the Supabase SQL Editor or Supabase CLI (`supabase db push`):
   1. `supabase/migrations/0001_initial_schema.sql` — creates `schools`, `profiles`, `units`, `lessons`, `lesson_progress`, `vocab_progress`, `writing_submissions`, `speaking_sessions`, `speaking_turns`, and `coaching_cards` (unified proficiency stages: `foundation`, `developing`, `intermediate`, `advanced`).
   2. `supabase/migrations/0002_rls_policies.sql` — enables Row Level Security (RLS) on every table and restricts read/write access strictly to each student's own rows (`auth.uid()`).
   3. `supabase/migrations/0003_triggers_rpcs_indexes.sql` — provisions `handle_new_user()`, server-only atomic `award_fluency_xp(p_user_id, p_amount, p_reason)`, `protect_profile_sensitive_columns()`, and high-scale composite indexes.
   4. `supabase/migrations/0004_role_grants.sql` — grants least-privilege PostgreSQL schema, table, and sequence permissions to `anon`, `authenticated`, and `service_role` so fresh Supabase projects never hit `42501` permission errors.
   5. `supabase/migrations/0005_daily_streak_rpc.sql` — adds `profiles.last_active_date_pkt`, protects it in `protect_profile_sensitive_columns()`, and creates the server-only atomic `record_daily_streak(p_user_id)` RPC in `Asia/Karachi` (PKT) time.

3. **Apply the Idempotent Curriculum & Partner School Seed**
   - Run `supabase/seed.sql` after `0005_daily_streak_rpc.sql` (safe to re-run repeatedly via `ON CONFLICT ... DO UPDATE`).
   - Seeds partner school **`LHR-094`** (*Model Secondary School, Lahore*, 10-minute shared lab timeout) and all 20 curriculum units (`u1`–`u20`, 100 lessons).

4. **Verify Database Security & Seed State**
   Run these quick SQL verification queries in the Supabase SQL Editor:
   ```sql
   -- Confirm partner school LHR-094 exists
   SELECT id, code, name, shared_lab_timeout_sec FROM public.schools WHERE code = 'LHR-094';

   -- Confirm RLS is enabled on all public tables
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE schemaname = 'public'
   ORDER BY tablename;

   -- Confirm award_fluency_xp and record_daily_streak are executable ONLY by service_role (NOT anon/authenticated/public)
   SELECT routine_name, grantee, privilege_type
   FROM information_schema.routine_privileges
   WHERE routine_schema = 'public'
     AND routine_name IN ('award_fluency_xp', 'record_daily_streak')
   ORDER BY routine_name, grantee;
   ```
   - Expected: every table has `rowsecurity = true`, and both `award_fluency_xp` and `record_daily_streak` list `service_role` (with `PUBLIC`, `anon`, and `authenticated` revoked).

5. **Provision Initial Pilot Student Account(s)**
   - In **Authentication → Users → Add User**, create a pilot student account with `user_metadata` containing `{"school_code": "LHR-094", "full_name": "Amina Tariq", "cohort_label": "Cohort A"}`.
   - Confirm `public.profiles` automatically receives the matching student row via `on_auth_user_created` (`handle_new_user()`).

---

## 2. Groq API Setup (Speech-to-Text, Orpheus TTS & Coaching LLM Failover)

1. Sign in to the [Groq Console](https://console.groq.com/) and create a dedicated **Production** API key (`GROQ_API_KEY`).
2. Confirm your organization has active access to all required models:
   - **STT:** `whisper-large-v3-turbo` (`/api/speaking/transcribe`)
   - **LLM (Primary + Automatic 429 Failover):** `openai/gpt-oss-120b` with automatic `429`/`503`/timeout failover to `openai/gpt-oss-20b` (`/api/speaking/turn`, `/api/speaking/feedback`, `/api/writing/evaluate`, `/api/practice/generate-drill`; optionally overridable via `GROQ_LLM_MODEL` and `GROQ_LLM_FALLBACK_MODEL`)
   - **TTS (Natural Coach & Lesson Audio):** `canopylabs/orpheus-v1-english` (`/api/speech/tts`, with client-side LRU caching and instant automatic fallback to browser `window.speechSynthesis`; optionally overridable via `GROQ_TTS_MODEL`)
3. Configure **usage limits & billing alerts** sized for concurrent computer-lab periods (e.g., 30–40 students per lab running simultaneous 3–5 turn sessions).
4. Remember: `GROQ_API_KEY` is strictly server-only and must **never** use a `NEXT_PUBLIC_` prefix.

---

## 3. Upstash Redis Setup (Recommended for >100 Concurrent Students)

SpeakUp by Mualim enforces per-user and per-IP rate limits (`mualim:rl:*` Redis key prefix) across all AI and pre-auth routes (`/api/speaking/*`, `/api/writing/evaluate`, `/api/practice/generate-drill`, `/api/auth/verify-school` at **250/15m** per school NAT IP, and `/api/auth/register` at **150/15m** per school NAT IP). Without Redis, rate limits run per serverless instance in memory; for multi-school traffic on Vercel, configure Upstash Redis REST:

1. Create a free or Pay-As-You-Go Redis database in [Upstash Console](https://console.upstash.com/) in the region closest to your Vercel deployment.
2. Copy the **REST URL** and **REST Token** from the database dashboard:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
3. **Classroom Failover Guarantee:** SpeakUp by Mualim uses standard `fetch` against Upstash REST with a `2000ms` timeout. If Upstash is transiently unreachable, the server logs a sanitized warning (without credentials) and fails over automatically to its in-memory sliding-window limiter so a live school period is never disrupted.

---

## 4. Vercel Deployment & Readiness Check

1. **Connect Repository**
   - Import the private GitHub repo (`shujat-mldl/mualim-web`) in Vercel.
   - Framework Preset: **Next.js** (Node.js **22.x**).
   - Build Command: `npm run build` (CI also runs `typecheck`, `lint`, `test:all`, `build`, and `test:e2e`).

2. **Configure Environment Variables (Production & Preview)**
   Add every variable documented in `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (set to your production HTTPS domain)
   - `SUPABASE_SERVICE_ROLE_KEY` (Server-only)
   - `GROQ_API_KEY` (Server-only)
   - `UPSTASH_REDIS_REST_URL` (Server-only, recommended)
   - `UPSTASH_REDIS_REST_TOKEN` (Server-only, recommended)

3. **Verify Production Readiness Endpoint**
   After deployment completes, query `/api/health`:
   ```bash
   curl -i https://<your-production-domain>/api/health
   ```
   Confirm:
   - HTTP status is **`200 OK`** (returns `503` in production if critical Supabase or Groq keys are missing).
   - Header `Cache-Control: no-store` is present.
   - Security headers are present on HTML/API responses:
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()`
     - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - JSON body contains strictly boolean checks with all four `true`:
     ```json
     {
       "status": "ok",
       "environment": "production",
       "checks": {
         "supabaseConfigured": true,
         "serviceRoleConfigured": true,
         "groqConfigured": true,
         "distributedRateLimitConfigured": true
       },
       "timestamp": "..."
     }
     ```

---

## 5. School-Lab End-to-End Smoke Test Checklist

Run all 10 checks on a real school-lab workstation (Chromium / Edge + wired headset) before onboarding students:

1. **School Code & Login (`/login`)** — Enter `LHR-094`, confirm school name loads (*Model Secondary School, Lahore*), keep **Shared Computer Lab Mode** checked, and sign in with a pilot student account.
2. **Dashboard 3-Band Load (`/dashboard`)** — Confirm Hero lesson card, Daily Speaking Goal Ring, unified Stage Progress Bar (`Foundation → Developing → Intermediate → Advanced`), Topbar Fluency XP pill, Competencies, and Weekly Speaking chart render cleanly with live student data.
3. **5-Step Lesson + Grammar & Writing (`/lessons/u4-l1`)** — Complete Steps 1–4, verify Grammar check feedback, submit a 40–120 word paragraph via **Check My Writing** (`POST /api/writing/evaluate`), reload the page, and confirm progress persists.
4. **Headset & Microphone Check (`MicCheckModal`)** — Open **Check Mic & Speakers** inside Speaking Studio, grant microphone permission, verify the 16-segment live input meter reacts to speech, run the speaker tone test, and close the modal (confirm browser mic indicator turns off).
5. **AI Speaking Studio Multi-Turn Session (`/speaking-studio`)** — Record at least 2 spoken turns in **Click to Speak** (and test **Hold to Speak** ≥2s), confirm Whisper transcribes speech accurately, SpeakUp AI Coach (`openai/gpt-oss-120b` → `openai/gpt-oss-20b` failover) replies with inline tips and hints, and the Topbar Fluency XP pill increments immediately (`+20 XP`) without a page reload.
6. **Lab Wi-Fi Drop Recovery** — Open DevTools → Network → **Offline**, finish a spoken turn, confirm the crimson recovery banner appears with **Retry Upload** (preserving the cached audio blob), switch back to **Online**, and click **Retry Upload** to submit without re-recording.
7. **Speaking Feedback & Coaching Retry (`/feedback/[sessionId]`)** — Click **View Feedback**, verify the overall score ring, 6-dimension rubric, Accent Note, and 4-step coaching cards; click **Hear Model**, then record an inline retry aloud to verify mastery status, idempotent **`+35 Fluency XP`**, and immediate Topbar XP update.
8. **Shared Lab Sign-Out & Hardware Stop** — Start a recording in Speaking Studio, click **Sign Out** in the Topbar (and test the **Preview 2-Min Warning** modal in Shared Lab Mode), and verify the browser microphone indicator shuts off immediately, TTS stops, `localStorage`/`sessionStorage` are cleared, and the browser redirects to `/login`.
9. **Resilience & Boundaries** — Visit an invalid route (e.g. `/does-not-exist`) and an invalid feedback ID (`/feedback/not-a-uuid`) to confirm SpeakUp by Mualim's calm, student-friendly 404 page renders with working **Back to Dashboard** and **Open Learning Path** links.
10. **Console & Network Cleanliness** — Review DevTools Console and Network tabs across the full session: confirm **0 uncaught console errors**, **0 unexpected 4xx/5xx responses**, and **0 server secrets** in client bundles or network payloads.
