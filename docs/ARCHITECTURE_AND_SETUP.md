# SpeakUp by Mualim — Architecture & Production Setup Guide (`ARCHITECTURE_AND_SETUP.md`)

> **Stack:** Next.js 16.4 (App Router, React 19.3, TypeScript, Tailwind CSS v4) · Supabase (`ap-south-1` Auth, PostgreSQL with RLS) · Groq (`whisper-large-v3-turbo` STT + `openai/gpt-oss-120b` → `openai/gpt-oss-20b` LLM failover + `canopylabs/orpheus-v1-english` neural TTS) · Upstash Redis (`mualim:rl:*`)  
> **Target Environment:** Desktop-first Pakistani school computer labs (variable Wi-Fi, budget headsets, shared PCs).
> **Authoritative Specs:** See [`docs/handoff/`](./handoff/CONTEXT_TRANSFER.md) for the complete 4-document production handoff pack.

---

## 1. Recommended Repository & Folder Structure

Place the finalized HTML prototype inside `docs/reference/` so engineers and coding agents can inspect it directly alongside the Markdown handoff docs.

```text
mualim-web/
├── curriculum/
│   ├── blueprint.ts                        # 20-unit, 100-lesson curriculum blueprint (u1–u20)
│   └── units/u1.json .. u20.json           # Authored rich lesson & vocab JSON
├── docs/
│   ├── handoff/                            # Authoritative SpeakUp by Mualim specs (4 docs)
│   ├── ARCHITECTURE_AND_SETUP.md
│   └── DEPLOYMENT_RUNBOOK.md
├── e2e/
│   └── school-lab-smoke.spec.ts            # Hermetic 5-journey Playwright Chromium suite
├── public/brand/                           # Official SpeakUp by Mualim lockup, mark & master logo
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   ├── 0002_rls_policies.sql
│   │   ├── 0003_triggers_rpcs_indexes.sql
│   │   ├── 0004_role_grants.sql
│   │   └── 0005_daily_streak_rpc.sql
│   └── seed.sql                            # Compiled 20 units (u1–u20, 100 lessons) + LHR-094
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── (student)/
│   │   │   ├── layout.tsx                  # Persistent Sidebar (240px/64px) + 56px Topbar + SharedLabGuard
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── learning-path/page.tsx
│   │   │   ├── units/[unitId]/page.tsx
│   │   │   ├── lessons/[lessonId]/page.tsx
│   │   │   ├── speaking-studio/page.tsx
│   │   │   ├── practice/
│   │   │   │   ├── writing-grammar/page.tsx
│   │   │   │   └── vocabulary/page.tsx
│   │   │   ├── feedback/[sessionId]/page.tsx
│   │   │   └── progress/page.tsx
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── verify-school/route.ts  # School code lookup (250/15m shared-lab NAT limit)
│   │   │   │   └── register/route.ts       # Roll-ID/email signup (150/15m shared-lab NAT limit)
│   │   │   ├── health/route.ts             # Production readiness check
│   │   │   ├── practice/
│   │   │   │   └── generate-drill/route.ts # GPT-OSS extra grammar/writing drill generator
│   │   │   ├── speaking/
│   │   │   │   ├── session/route.ts        # Speaking session lifecycle
│   │   │   │   ├── transcribe/route.ts     # Groq Whisper STT
│   │   │   │   ├── turn/route.ts           # Groq GPT-OSS conversational coach + hints
│   │   │   │   ├── feedback/route.ts       # Groq GPT-OSS 6-dim scores + coaching cards
│   │   │   │   └── retry/route.ts          # Coaching card spoken retry verification
│   │   │   ├── speech/
│   │   │   │   └── tts/route.ts            # Groq Orpheus neural TTS
│   │   │   └── writing/
│   │   │       └── evaluate/route.ts       # Groq GPT-OSS rubric feedback
│   │   ├── globals.css                     # SpeakUp by Mualim design tokens + Tailwind v4 theme
│   │   ├── layout.tsx                      # next/font (Plus Jakarta Sans, IBM Plex Sans/Mono, Noto Nastaliq Urdu)
│   │   └── page.tsx                        # Redirects to /dashboard or /login
│   ├── components/
│   │   ├── ui/                             # BrandLogo, Modal, Toast, UrduGloss, etc.
│   │   ├── layout/                         # AppShell, Sidebar, Topbar, SharedLabGuard
│   │   └── features/
│   │       ├── dashboard/                  # HeroLessonCard, SpeakingGoalRing, StageProgressBar, WeeklySpeakingChart
│   │       ├── learning-path/              # VisualPathView, StructuredStudyView
│   │       ├── lesson/                     # FiveStepStepper, QuickWarmUp, GuidedSpeaking, GrammarWritingTabs
│   │       ├── speaking/                   # RecordingDock, MicCheckModal, TranscriptFeed, SpeakingFeedbackClient
│   │       └── practice/                   # WritingGrammarLabClient, VocabularyLabClient
│   ├── lib/
│   │   ├── auth/
│   │   │   └── student-identifier.ts       # Roll-ID normalization + shared-lab NAT rate-limit constants
│   │   ├── supabase/
│   │   │   ├── client.ts                   # Browser client (@supabase/ssr createBrowserClient)
│   │   │   ├── server.ts                   # Server Component & Route Handler client
│   │   │   └── middleware.ts               # Auth session refresh + route protection
│   │   ├── groq/
│   │   │   ├── client.ts                   # Server-only Groq SDK instance + 120b->20b failover
│   │   │   ├── prompts.ts                  # SpeakUp by Mualim system prompts & guardrails
│   │   │   └── schemas.ts                  # Zod schemas for structured JSON AI outputs
│   │   ├── rate-limit.ts                   # Upstash Redis (`mualim:rl:*`) + in-memory failover
│   │   ├── speech/
│   │   │   └── tts.ts                      # Orpheus TTS client cache + speechSynthesis fallback
│   │   └── audio/
│   │       └── recorder.ts                 # MediaRecorder (webm/opus) + Web Audio AnalyserNode
│   ├── types/
│   │   ├── database.ts
│   │   └── domain.ts
│   └── proxy.ts                            # Next.js 16 proxy calling lib/supabase/middleware.ts
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── playwright.config.ts
└── tsconfig.json
```

---

## 2. Supabase Architecture (Auth, PostgreSQL Schema & RLS)

### 2.1 Authentication & Shared Computer Lab Mode
1. **School Code Verification:** Before sign-in or self-signup, `/login` validates the school code via `POST /api/auth/verify-school` (returns only `{ id, code, name, sharedLabTimeoutSec }` — never leaks student rosters; single-flight and `onBlur` deduped on the client; rate-limited at **250/15m** per school NAT IP).
2. **Student Sign-In & Self-Signup:** Supports Roll-ID (`@students.mualim.local`) and school-email sign-in via `supabase.auth.signInWithPassword` as well as first-day self-registration via `POST /api/auth/register` (**150/15m** per school NAT IP), enforcing `profiles.school_id` tenancy match.
3. **Shared Lab Mode Enforcement (`SharedLabGuard` in `(student)/layout.tsx`):**
   - Stores `shared_lab_mode` flag in `sessionStorage` (default `true` on school PCs).
   - Tracks idle time silently; at **8 minutes idle (2 minutes left)** opens the accessible warning modal (**Stay Signed In** / **Sign Out Now**).
   - On sign-out or timeout: calls `supabase.auth.signOut()`, wipes `localStorage` and `sessionStorage`, resets React state, and hard-navigates to `/login`.

### 2.2 Core PostgreSQL Tables (`supabase/migrations/0001_initial_schema.sql`)

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| `schools` | `id (uuid PK)`, `code (text unique)`, `name`, `city`, `shared_lab_timeout_sec (int default 600)` | Multi-school tenancy & lab timeout config |
| `profiles` | `id (uuid PK FK auth.users)`, `school_id`, `full_name`, `cohort_label`, `current_stage`, `fluency_xp (int)`, `streak_days (int)`, `daily_speaking_goal_min (int default 30)`, `urdu_support (bool)`, `mic_mode (text)`, `space_shortcut (bool)` | Student profile, preferences & gamification |
| `units` | `id (text PK)`, `order_index`, `stage`, `title`, `focus_skills`, `summary`, `why_it_matters`, `speaking_target_min`, `objectives (jsonb)`, `vocab_json (jsonb)`, `requires_checkpoint (bool)` | 20 unified proficiency curriculum units (`u1`–`u20`, 100 lessons) |
| `lessons` | `id (text PK)`, `unit_id (FK units)`, `order_index`, `title`, `lesson_type`, `total_min`, `speaking_min`, `content_json (jsonb)` | Distinct 5-step lesson content per `lesson_id` |
| `lesson_progress` | `id (uuid PK)`, `user_id (FK auth.users)`, `lesson_id (FK lessons)`, `completed_steps (int[])`, `warmup_done`, `guided_speaking_done`, `grammar_answers (jsonb)`, `grammar_checked`, `grammar_score`, `writing_draft`, `writing_evaluated`, `writing_feedback`, `milestone_awarded`, `updated_at` — **UNIQUE `(user_id, lesson_id)`** | Per-lesson progress (never collides across sibling lessons) |
| `speaking_sessions` | `id (uuid PK)`, `user_id`, `unit_id`, `lesson_id`, `topic_title`, `active_speaking_sec (int)`, `overall_score (int)`, `dimensions_json (jsonb)`, `status`, `started_at`, `completed_at` | Speaking Studio sessions & verified active speech time |
| `speaking_turns` | `id (uuid PK)`, `session_id (FK speaking_sessions)`, `turn_index`, `speaker ('ai'\|'student')`, `transcript`, `duration_sec`, `created_at` | Chronological conversation turns |
| `coaching_cards` | `id (uuid PK)`, `session_id (FK speaking_sessions)`, `focus_area`, `title`, `original_text`, `mistake_summary`, `explanation`, `improved_text`, `retried (bool)`, `retried_at` | Topic-aware 4-step speaking coaching cards |
| `vocab_progress` | `user_id`, `unit_id`, `word`, `practiced (bool)`, `pronunciation_verified (bool)`, `updated_at` — **PK `(user_id, unit_id, word)`** | Vocabulary mastery & Say Aloud tracking |
| `writing_submissions` | `id (uuid PK)`, `user_id`, `unit_id`, `lesson_id (nullable)`, `source_type ('lesson'\|'extra_hub')`, `draft_text`, `word_count`, `feedback_json (jsonb)`, `updated_at` | Keeps Extra Skill Practice isolated from Lesson Step 4 |

### 2.3 Row Level Security (RLS) Policies (`0002_rls_policies.sql`)
Enable RLS on **every** table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`):
- **Curriculum tables (`units`, `lessons`):** `SELECT` allowed for all authenticated users; `INSERT/UPDATE/DELETE` restricted to service role only.
- **User-owned tables (`profiles`, `lesson_progress`, `speaking_sessions`, `vocab_progress`, `writing_submissions`):**
  ```sql
  CREATE POLICY "Users manage own records"
  ON lesson_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
  ```
- **Child tables (`speaking_turns`, `coaching_cards`):** Scope via parent ownership (`EXISTS (SELECT 1 FROM speaking_sessions s WHERE s.id = session_id AND s.user_id = auth.uid())`).
- **Storage (`audio-clips` bucket, optional):** Public read for pre-synthesized model audio; private user-folder (`{user_id}/*`) policy for any temporary student recordings, with lifecycle auto-expiry for privacy.

---

## 3. Groq AI Integration Architecture (Strictly Server-Side)

All Groq API calls run exclusively inside **Next.js Route Handlers (`src/app/api/**`)** after verifying the user's Supabase session. Never import `groq-sdk` in Client Components.

### 3.1 Audio Capture & Mic Check (Browser Client)
- **Mic & Headset Check Modal:** Uses `navigator.mediaDevices.getUserMedia({ audio: true })` + Web Audio API `AudioContext` + `AnalyserNode` (`getByteFrequencyData`) to drive the 16-segment real-time mic input level meter, plus a lightweight Web Audio oscillator chime for the speaker test.
- **Recording (`MediaRecorder`):** Captures `audio/webm;codecs=opus` (small file size, ~12–16 KB/sec for low-bandwidth Pakistani lab Wi-Fi). Supports **Click to Speak** and **Hold to Speak (Noisy Lab)** via `pointerdown`/`pointerup`/`pointercancel` with a strict **2-second minimum** before uploading.

### 3.2 Server-Side Groq Endpoints
1. **`POST /api/speaking/transcribe` (Groq Whisper):**
   - Accepts `multipart/form-data` (`audio` blob + `durationSec`).
   - Calls `groq.audio.transcriptions.create({ file, model: 'whisper-large-v3-turbo', language: 'en', response_format: 'verbose_json' })`.
   - Returns `{ transcript, verifiedDurationSec }` (ignoring empty/silent clips so noise doesn't count as speaking time).
2. **`POST /api/speaking/turn` (Groq GPT-OSS Coaching LLM):**
   - Inputs (Zod-validated): `sessionId`, `topicTitle`, `stage`, `recentTurns[]`, `studentTranscript`.
   - Calls `openai/gpt-oss-120b` (automatic failover to `openai/gpt-oss-20b` on `429`/`503`/timeout) with structured JSON output.
   - Zod-validated JSON output: `{ coachReply: string, inlineTip: string | null, nextHints: string[], shouldWrapUp: boolean }`.
   - Saves both student & AI turns to `speaking_turns` and increments `speaking_sessions.active_speaking_sec` atomically.
3. **`POST /api/speaking/feedback` (Groq GPT-OSS Evaluator):**
   - Reads full session turns from Supabase, generates Zod-validated JSON: `{ overallScore, dimensions[6], coachingCards[2] }` (each card strictly containing `focusArea`, `title`, `originalText`, `mistakeSummary`, `explanation`, `improvedText`).
   - Persists to `speaking_sessions` and `coaching_cards`.
4. **`POST /api/writing/evaluate` & `POST /api/practice/generate-drill` (Groq GPT-OSS):**
   - Evaluates `draftText` against the unit/lesson rubric (`wordCount`, `targetRange`, `score`, `passed`, `tenseConsistency`, `vocabularyUsed`, `encouragingFeedback`, `revisionSteps`) without rewriting the student's work, and generates extra grammar/writing practice drills with `openai/gpt-oss-120b` → `openai/gpt-oss-20b` failover.
5. **`POST /api/speech/tts` (Groq Orpheus Neural TTS):**
   - Synthesizes natural English model & coach speech via `canopylabs/orpheus-v1-english` (`wav` stream), backed by a client-side LRU cache and instant automatic fallback to browser `window.speechSynthesis`.

### 3.3 Resilience for Pakistani School-Lab Internet
- Wrap every Groq request in an `AbortController` timeout (`12s` for Whisper, `15s` for GPT-OSS LLM) with automatic primary→fallback (`openai/gpt-oss-120b` → `openai/gpt-oss-20b`) failover on transient `429`/`5xx`/timeout errors.
- Keep the recorded `Blob` in client memory until `POST /api/speaking/transcribe` succeeds — if Wi-Fi drops, transition cleanly to the `Error` studio state with a **Reconnect / Retry Upload** button so the student never loses their spoken turn.
- Enforce distributed per-user and per-IP rate limits (`mualim:rl:*` via Upstash Redis with in-memory failover), including `250/15m` for `/api/auth/verify-school` and `150/15m` for `/api/auth/register` to support 40–60 lab workstations behind a single school NAT IP.

---

## 4. Engineering Standards, Environment & CI

### 4.1 Code Quality & Validation
- **TypeScript:** `"strict": true`, `"noUncheckedIndexedAccess": true`, zero `any` in API routes or domain models.
- **Validation:** Validate all incoming API payloads and all Groq JSON responses with **Zod** (`safeParse`) before writing to Supabase.
- **Formatting & Linting:** ESLint (`next/core-web-vitals`, `next/typescript`) + Prettier (`singleQuote: true`, `semi: true`, `tabWidth: 2`).

### 4.2 Environment Variables (`.env.example`)
```env
# Public (safe for browser)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Server-Only Secrets (NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
GROQ_API_KEY=your_groq_api_key
UPSTASH_REDIS_REST_URL=https://your-upstash-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-redis-rest-token
```

### 4.3 Git & GitHub Workflow
- Default branch: `main` (protected; always green).
- Feature branches: `feat/phase1-shell-dashboard`, `feat/lesson-workspace`, `feat/speaking-studio-groq`, `feat/supabase-schema`.
- GitHub Actions CI (`.github/workflows/ci.yml`) running on every push/PR:
  1. `npm ci`
  2. `npm run typecheck` (`tsc --noEmit`)
  3. `npm run lint`
  4. `npm run test:all`
  5. `npm run build`
  6. `npx playwright install --with-deps chromium && npm run test:e2e`
