# Mualim — Architecture & Production Setup Guide (`ARCHITECTURE_AND_SETUP.md`)

> **Stack:** Next.js (App Router, TypeScript, Tailwind CSS) · Supabase (Auth, PostgreSQL with RLS, Storage) · Groq (`whisper-large-v3-turbo` STT + `llama-3.3-70b-versatile` LLM)  
> **Target Environment:** Desktop-first Pakistani school computer labs (variable Wi-Fi, budget headsets, shared PCs).

---

## 1. Recommended Repository & Folder Structure

Place the finalized HTML prototype inside `docs/reference/` so engineers and coding agents can inspect it directly alongside the Markdown handoff docs.

```text
mualim-web/
├── docs/
│   ├── CONTEXT_TRANSFER.md
│   ├── ARCHITECTURE_AND_SETUP.md
│   ├── INITIAL_SETUP_PROMPT.md
│   └── reference/
│       └── mualim_speaking_first_english_learning_platform_phase_1_prototype.html
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   └── 0002_rls_policies.sql
│   └── seed.sql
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
│   │   │   ├── speaking/
│   │   │   │   ├── transcribe/route.ts     # Groq Whisper STT
│   │   │   │   ├── turn/route.ts           # Groq Llama conversational coach + hints
│   │   │   │   └── feedback/route.ts       # Groq Llama 6-dim scores + 4-step coaching cards
│   │   │   ├── writing/
│   │   │   │   └── evaluate/route.ts       # Groq Llama rubric feedback
│   │   │   └── auth/
│   │   │       └── verify-school/route.ts  # School code lookup (safe public projection)
│   │   ├── globals.css                     # Mualim design tokens + Tailwind theme
│   │   ├── layout.tsx                      # next/font (Plus Jakarta Sans, IBM Plex Sans/Mono, Noto Nastaliq Urdu)
│   │   └── page.tsx                        # Redirects to /dashboard or /login
│   ├── components/
│   │   ├── ui/                             # Button, Card, Badge, ProgressBar, Modal (with focus trap/restore), Toast, SegmentedControl, UrduGloss
│   │   ├── layout/                         # AppShell, Sidebar, Topbar, SharedLabModal
│   │   └── features/
│   │       ├── dashboard/                  # HeroLessonCard, SpeakingGoalRing, StageProgressBar, WeeklySpeakingChart
│   │       ├── learning-path/              # VisualPathView, StructuredStudyView
│   │       ├── lesson/                     # FiveStepStepper, QuickWarmUp, GuidedCountdown, GrammarWritingTabs
│   │       ├── speaking/                   # AiTutorAvatar, MicDock, MicCheckModal, WaveformCanvas, TranscriptPanel
│   │       └── feedback/                   # RubricPanel, CoachingCard
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                   # Browser client (@supabase/ssr createBrowserClient)
│   │   │   ├── server.ts                   # Server Component & Route Handler client
│   │   │   └── middleware.ts               # Auth session refresh + route protection
│   │   ├── groq/
│   │   │   ├── client.ts                   # Server-only Groq SDK instance
│   │   │   ├── prompts.ts                  # System prompts & pedagogical guardrails
│   │   │   └── schemas.ts                  # Zod schemas for structured JSON AI outputs
│   │   └── audio/
│   │       └── recorder.ts                 # MediaRecorder (webm/opus) + Web Audio AnalyserNode
│   ├── types/
│   │   ├── database.ts                     # Generated via `supabase gen types typescript`
│   │   └── domain.ts                       # Shared UI/API domain types
│   └── middleware.ts                       # Next.js middleware calling lib/supabase/middleware.ts
├── .env.example
├── .eslintrc.json
├── .prettierrc
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 2. Supabase Architecture (Auth, PostgreSQL Schema & RLS)

### 2.1 Authentication & Shared Computer Lab Mode
1. **School Code Verification:** Before sign-in, `/login` validates the school code via `POST /api/auth/verify-school` (returns only `{ id, code, name }` — never leaks student rosters).
2. **Student Sign-In:** Uses `supabase.auth.signInWithPassword({ email, password })`, verifying that the authenticated user's `profiles.school_id` matches the verified school.
3. **Shared Lab Mode Enforcement (`SharedLabGuard` in `(student)/layout.tsx`):**
   - Stores `shared_lab_mode` flag in `sessionStorage` (default `true` on school PCs).
   - Tracks idle time silently; at **8 minutes idle (2 minutes left)** opens the accessible warning modal (**Stay Signed In** / **Sign Out Now**).
   - On sign-out or timeout: calls `supabase.auth.signOut()`, wipes `localStorage` and `sessionStorage`, resets React state, and hard-navigates to `/login`.

### 2.2 Core PostgreSQL Tables (`supabase/migrations/0001_initial_schema.sql`)

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| `schools` | `id (uuid PK)`, `code (text unique)`, `name`, `city`, `shared_lab_timeout_sec (int default 600)` | Multi-school tenancy & lab timeout config |
| `profiles` | `id (uuid PK FK auth.users)`, `school_id`, `full_name`, `cohort_label`, `current_stage`, `fluency_xp (int)`, `streak_days (int)`, `daily_speaking_goal_min (int default 30)`, `urdu_support (bool)`, `mic_mode (text)`, `space_shortcut (bool)` | Student profile, preferences & gamification |
| `units` | `id (text PK)`, `order_index`, `stage`, `title`, `focus_skills`, `summary`, `why_it_matters`, `speaking_target_min`, `objectives (jsonb)`, `vocab_json (jsonb)`, `requires_checkpoint (bool)` | Unified proficiency curriculum units |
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
2. **`POST /api/speaking/turn` (Groq Llama):**
   - Inputs (Zod-validated): `sessionId`, `topicTitle`, `stage`, `recentTurns[]`, `studentTranscript`.
   - Calls `groq.chat.completions.create({ model: 'llama-3.3-70b-versatile', response_format: { type: 'json_object' }, temperature: 0.5 })`.
   - Zod-validated JSON output: `{ coachReply: string, inlineTip: string | null, nextHints: string[], shouldWrapUp: boolean }`.
   - Saves both student & AI turns to `speaking_turns` and increments `speaking_sessions.active_speaking_sec` atomically.
3. **`POST /api/speaking/feedback` (Groq Llama):**
   - Reads full session turns from Supabase, generates Zod-validated JSON: `{ overallScore, dimensions[6], coachingCards[2] }` (each card strictly containing `focusArea`, `title`, `originalText`, `mistakeSummary`, `explanation`, `improvedText`).
   - Persists to `speaking_sessions` and `coaching_cards`.
4. **`POST /api/writing/evaluate` (Groq Llama):**
   - Evaluates `draftText` against the unit/lesson rubric (`wordCount`, `targetRange`, `tenseConsistency`, `vocabularyUsed`, `encouragingFeedback`) without rewriting the student's work.

### 3.3 Resilience for Pakistani School-Lab Internet
- Wrap every Groq request in an `AbortController` timeout (`12s` for Whisper, `15s` for Llama) with 1 automatic retry on transient `429`/`5xx` errors.
- Keep the recorded `Blob` in client memory until `POST /api/speaking/transcribe` succeeds — if Wi-Fi drops, transition cleanly to the `Error` studio state with a **Reconnect / Retry Upload** button so the student never loses their spoken turn.
- Enforce per-user rate limits (e.g., max 60 speaking turns/hour) to protect school API budgets.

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
GROQ_API_KEY=gsk_your_groq_api_key
```

### 4.3 Git & GitHub Workflow
- Default branch: `main` (protected; always green).
- Feature branches: `feat/phase1-shell-dashboard`, `feat/lesson-workspace`, `feat/speaking-studio-groq`, `feat/supabase-schema`.
- Lightweight GitHub Actions CI (`.github/workflows/ci.yml`) running on every push/PR:
  1. `npm ci`
  2. `npm run typecheck` (`tsc --noEmit`)
  3. `npm run lint`
  4. `npm run build`
