# Milestone 4 — Pre-Launch Hardening, Polish & Deployment Runbook

You are implementing **Milestone 4 (Final Pre-Launch Hardening)** of **Mualim** (`mualim-web`), preparing the completed application for production deployment to thousands of secondary-school students across Pakistani school computer labs.

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create a new feature branch:
   ```bash
   git checkout -b feat/milestone-4-hardening-deployment
   ```
2. Read these files first before editing:
   - `next.config.ts`
   - `src/lib/rate-limit.ts`
   - `src/components/layout/AppShell.tsx`, `src/components/layout/Topbar.tsx`, `src/components/layout/SharedLabGuard.tsx`
   - `src/components/features/speaking/SpeakingStudioClient.tsx`, `src/components/features/speaking/CoachingRetryCard.tsx`
   - `src/app/api/speaking/{session,transcribe,turn,feedback,retry}/route.ts`, `src/app/api/writing/evaluate/route.ts`, `src/app/api/auth/verify-school/route.ts`
3. **Non-Negotiable Invariants**:
   - **Zero new heavy dependencies**: Use standard `fetch` for Upstash Redis REST so the bundle stays lean and zero unnecessary packages are added.
   - **Grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. Never introduce `NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, or `Matric`.
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) remains strictly reserved for active recording states and `:focus-visible`.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.
   - **No secret exposure**: Never log or return raw environment variable values, API keys, or stack traces to clients.

---

## 1. Speaking Studio & Shell Polish (From Milestone 3B Review)

1. **Initial Session-Load Retry (`src/components/features/speaking/SpeakingStudioClient.tsx`)**:
   - Add a `sessionInitNonce` state (incremented by a `retryInitSession` callback) included in the session-init `useEffect` dependency array.
   - When `POST /api/speaking/session` fails on initial load (leaving `sessionId === null` and `studioState === 'upload_error'`), clicking **Retry** in `RecordingDock` must call `retryInitSession()` (re-attempting `POST /api/speaking/session`) rather than silently falling back to `idle` with `sessionId === null`.
2. **Live Topbar Fluency XP Sync (`src/components/layout/AppShell.tsx` / `Topbar.tsx` + Speaking Components)**:
   - Create a tiny client helper (e.g. `src/lib/events/student-events.ts`) exporting:
     - `dispatchFluencyXpUpdate(detail: { delta?: number; newTotalXp?: number })`
     - `dispatchLabSignOut()` (`'mualim:signout'` custom window event)
   - In `AppShell.tsx`, listen for Fluency XP updates and update the displayed `fluencyXp` state passed to `Topbar` (preferring authoritative `newTotalXp` when provided, otherwise adding `delta`) so earning `+20 XP` per speaking turn or `+35 XP` per mastered coaching retry reflects immediately in the Topbar without waiting for a route refresh.
   - Dispatch `dispatchFluencyXpUpdate` from `SpeakingStudioClient.tsx` (on turn XP) and `SpeakingFeedbackClient.tsx` (on coaching retry XP).
3. **Immediate Hardware Stop on Shared Lab Sign-Out (`SharedLabGuard.tsx` + Speaking Components)**:
   - In `SharedLabGuard.tsx`, call `dispatchLabSignOut()` at the very start of `performFullSignOut` before calling `supabase.auth.signOut()` and `window.location.replace('/login')`.
   - In `SpeakingStudioClient.tsx` and `CoachingRetryCard.tsx`, listen for `'mualim:signout'` and immediately stop any active `AudioRecorder`, clear cached audio blobs, and cancel `window.speechSynthesis`.

---

## 2. Distributed Rate Limiting (Upstash Redis REST + In-Memory Fallback)

Upgrade `src/lib/rate-limit.ts` without breaking any existing tests:
1. Keep the existing synchronous `checkRateLimit(key, maxRequests, windowMs)` exported as the in-memory sliding-window fallback.
2. Add `export async function checkDistributedRateLimit(key: string, maxRequests: number, windowMs: number): Promise<RateLimitResult>`:
   - Checks `process.env.UPSTASH_REDIS_REST_URL` and `process.env.UPSTASH_REDIS_REST_TOKEN`.
   - When both are configured:
     - Calls Upstash Redis REST pipeline (`POST ${url}/pipeline`) with a short `2000ms` `AbortController` timeout executing an atomic fixed-window counter:
       1. `["INCR", "mualim:rl:<key>"]`
       2. `["PTTL", "mualim:rl:<key>"]`
     - If `count === 1` or `pttl < 0`, sets expiry via `["PEXPIRE", "mualim:rl:<key>", windowMs]`.
     - Computes `{ allowed: count <= maxRequests, remaining: Math.max(0, maxRequests - count), retryAfterSec }` cleanly.
     - On network timeout or Upstash error, logs a sanitized warning via `console.warn` and **fails over cleanly** to in-memory `checkRateLimit(key, maxRequests, windowMs)` so a transient Redis blip never takes down a live school classroom.
   - When env vars are not configured, delegates directly to `checkRateLimit(key, maxRequests, windowMs)`.
3. Wire `await checkDistributedRateLimit(...)` across all rate-limited API routes:
   - `src/app/api/speaking/session/route.ts`
   - `src/app/api/speaking/transcribe/route.ts`
   - `src/app/api/speaking/turn/route.ts`
   - `src/app/api/speaking/feedback/route.ts`
   - `src/app/api/speaking/retry/route.ts`
   - `src/app/api/writing/evaluate/route.ts`
   - `src/app/api/auth/verify-school/route.ts` (if not already rate-limited, add IP-based rate limiting e.g. `30` requests per `15 min` to prevent school-code brute forcing).

---

## 3. Production Security Headers, Error Boundaries & Health Endpoint

1. **Security Headers (`next.config.ts`)**:
   - Add an `async headers()` block applying to `source: '/(.*)'` with:
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()` (explicitly permits microphone on same-origin for school-lab headsets while blocking unnecessary sensors)
     - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (applied when `process.env.NODE_ENV === 'production'`)
   - Preserve the existing `turbopack` configuration intact.
2. **Student-Friendly Error & 404 Boundaries**:
   - Create `src/app/not-found.tsx`: Calm, supportive 404 page using Mualim styling with clear buttons to return to `/dashboard` or `/learning-path`.
   - Create `src/app/error.tsx` (`'use client'`): Root error boundary with a friendly school-lab message ("Something interrupted this page — your saved progress is safe"), a **Try Again** (`reset()`) button, and a **Back to Dashboard** link. Never render raw error stacks to students.
   - Create `src/app/(student)/error.tsx` (`'use client'`): In-shell error boundary keeping navigation accessible if a student route throws unexpectedly.
3. **Readiness Health Endpoint (`src/app/api/health/route.ts`)**:
   - Export `GET` returning `200` (or `503` in production if critical Supabase or Groq config is missing) with `Cache-Control: no-store` and a strictly boolean JSON payload:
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
   - Never expose env values, URLs, or key prefixes.

---

## 4. Environment Template & Deployment Runbook

1. **`.env.example`** (at repo root `mualim-web/.env.example`):
   - Document every required and optional variable with clear inline comments and placeholder values (zero real keys):
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `GROQ_API_KEY`
     - `UPSTASH_REDIS_REST_URL` (optional in dev, recommended for production scale)
     - `UPSTASH_REDIS_REST_TOKEN` (optional in dev, recommended for production scale)
2. **`docs/DEPLOYMENT_RUNBOOK.md`**:
   - Write a crisp, practical, step-by-step production runbook covering:
     1. **Supabase Setup**: Creating the project, applying `0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_triggers_rpcs_indexes.sql`, and `supabase/seed.sql` (idempotent), verifying RLS + `award_fluency_xp` grants + `LHR-094` school row.
     2. **Groq API Setup**: Creating a production API key, verifying access to `whisper-large-v3-turbo` and `llama-3.3-70b-versatile`, and setting spend/rate alerts for multi-school traffic.
     3. **Upstash Redis Setup (Optional / Recommended for >100 concurrent students)**: Creating a regional REST database and setting `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
     4. **Vercel Deployment**: Connecting the GitHub repo, configuring all environment variables for Production & Preview, and verifying `/api/health` returns `200` with all checks `true`.
     5. **School-Lab End-to-End Smoke Test Checklist**: 10 concrete checks (School Code `LHR-094` login, Dashboard load, 5-step Lesson + Grammar + Writing evaluation, Mic & Speakers check, Speaking Studio multi-turn Whisper+Llama conversation, Wi-Fi offline Retry Upload test, Feedback 6-dimension rubric + `+35 XP` coaching retry, Shared Lab 10-min/Sign-Out localStorage wipe, and confirming zero console/network errors).

---

## 5. Tests, Verification & PR Prep

1. Add unit tests in `tests/hardening.test.ts` (and wire `test:hardening` into `package.json`'s `test:all` script) covering:
   - `checkDistributedRateLimit` fallback to in-memory limiter when Upstash env vars are absent.
   - `checkDistributedRateLimit` behavior when mocked Upstash REST returns under-limit, over-limit, and network-error failover.
   - Health check boolean evaluation logic (no secret leakage).
2. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run the invariant checks:
   - Zero forbidden board/grade terms (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`) in UI or `supabase/`.
   - Zero server secret references in `'use client'` files.
   - Strict Cobalt `#1D4ED8` color contract preserved.
4. Commit cleanly, push `feat/milestone-4-hardening-deployment` to `origin`, and report the PR link and verification summary.
