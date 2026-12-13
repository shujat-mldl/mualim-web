# SpeakUp by Mualim — Software Engineering Specification

**Document Path (Target Repository Location):** `docs/handoff/SOFTWARE_ENGINEERING_SPECIFICATION.md`  
**Audience:** Principal Engineers & Carbon 4 Development Environment  
**Official Product Name:** SpeakUp by Mualim *(repo slug: `mualim-web`)*  
**Primary Repository:** `https://github.com/shujat-mldl/mualim-web`  
**Status Date:** December 2026  

> **Verification Scope:** Architecture, schema (`0001`–`0003`), API routes (Milestone 4 set), TypeScript types, rate limiter, Groq client, and tests are directly verified from `mualim-web-review.zip`. The 20-unit / 100-lesson curriculum is directly verified from `curriculum-review.zip`. Post-Milestone 4 additions (`0004`–`0005`, `POST /api/speech/tts`, `POST /api/practice/generate-drill`, `POST /api/auth/register`, `mastery-rules.ts`, `student-identifier.ts`, `gpt-oss-120b` failover) are verified from CLI build/test logs. Late-session prompts (`vercel.json` `bom1`, `React.cache()`, NAT rate-limit bump) are marked **Proposed / Unverified on live `main`**.

---

## A. Technology Stack & Versions

Verified directly from `package.json`, `tsconfig.json`, and `next.config.ts`:

| Layer | Technology | Exact Version / Config |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack) | `16.4.6` |
| **UI Library** | React / React DOM | `19.3.0` |
| **Language** | TypeScript | `^5` (`strict: true`, `noUncheckedIndexedAccess: true`, `target: ES2017`) |
| **Styling** | Tailwind CSS + Custom CSS Design Tokens | `tailwindcss@4.3.3`, `@tailwindcss/turbopack@4.3.3` |
| **Icons** | `lucide-react` | `^1.82.0` |
| **Database & Auth** | Supabase PostgreSQL + Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`) | `^0.12.7` / `^2.119.2` (region `ap-south-1` Mumbai) |
| **AI Inference** | Groq SDK (`groq-sdk`) | `^1.6.0` (Whisper `whisper-large-v3-turbo`, LLM `openai/gpt-oss-120b` → `openai/gpt-oss-20b`, TTS `canopylabs/orpheus-v1-english`) |
| **Schema Validation** | Zod | `^4.6.7` |
| **Rate Limiting** | Upstash Redis REST (`fetch` pipeline) + In-Memory Sliding Window Failover | Custom (`src/lib/rate-limit.ts`) |
| **Linting & Formatting** | ESLint + `eslint-config-next` + Prettier | `eslint@^9`, `eslint-config-next@16.4.6`, `prettier@^3.10.1` |
| **Hosting** | Vercel (Hobby / Serverless Node.js Runtime) | Production live under `shujat-mldl/mualim-web` |
| **Unit Testing** | Node native test runner (`node --test` + `tsx`) | `tests/domain.test.ts`, `tests/speaking.test.ts`, `tests/hardening.test.ts` (+ post-M4 suites, 82 tests passing as of `4aea0a8`) |

---

## B. Repository Directory Structure & File Responsibilities

```text
mualim-web/
├── curriculum/                         # 20-unit / 100-lesson structured JSON curriculum (Milestone 9B)
│   ├── blueprint.ts                    # Master metadata & 20-unit blueprint + PARTNER_SCHOOL_SEED
│   ├── schema.ts                       # Strict Zod validation for rich LessonContent & Unit schemas
│   ├── load-units.ts                   # Loader/validator for u1.json–u20.json
│   └── units/u1.json ... u20.json      # 20 unit JSON files (5 lessons & 11–12 vocab each)
├── docs/                               # Architecture, runbook, milestone prompts, reference HTML
├── public/                             # Static assets (ADD: public/brand/speakup-by-mualim-logo.*)
├── scripts/                            # CLI tooling (Milestones 6B–9B: generate-curriculum, compile-seed, push-seed-supabase)
├── src/
│   ├── proxy.ts                        # Next.js 16 middleware proxy -> Supabase session refresh & fail-closed auth
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, Google Fonts (4 families), Metadata, ToastProvider
│   │   ├── globals.css                 # Production CSS tokens, Tailwind @theme, component & responsive rules
│   │   ├── page.tsx                    # Root redirect -> /dashboard or /login
│   │   ├── error.tsx / not-found.tsx   # Global error boundary & 404 screen
│   │   ├── (auth)/login/page.tsx       # School-code verification, Sign In | Create Account, Shared Lab Mode
│   │   ├── (student)/
│   │   │   ├── layout.tsx              # Authenticated student shell loader -> <AppShell>
│   │   │   ├── error.tsx               # Student workspace error boundary
│   │   │   ├── dashboard/page.tsx      # Daily goal ring, hero lesson, chart, retries, competencies
│   │   │   ├── learning-path/page.tsx  # 4-stage 20-unit learning path explorer
│   │   │   ├── units/[unitId]/page.tsx # Unit overview, objectives, vocab preview, 5-lesson list
│   │   │   ├── lessons/[lessonId]/page.tsx # 5-step lesson workspace
│   │   │   ├── speaking-studio/page.tsx    # Full-bleed AI voice conversation studio
│   │   │   ├── feedback/[sessionId]/page.tsx # 6-dimension rubric + 4-step Coaching Retry cards
│   │   │   ├── practice/writing-grammar/page.tsx # Standalone Writing & AI Grammar Drill lab
│   │   │   ├── practice/vocabulary/page.tsx      # Standalone Vocabulary + Mic Pronunciation lab
│   │   │   └── progress/page.tsx       # XP, PKT streak, speaking time, per-unit progress
│   │   └── api/
│   │       ├── health/route.ts         # GET boolean readiness probe (200 / 503)
│   │       ├── auth/verify-school/route.ts # POST pre-auth school code lookup (service_role)
│   │       ├── auth/register/route.ts  # POST school-gated self-signup [Verified CLI commit 4aea0a8]
│   │       ├── speaking/session/route.ts   # POST create speaking session + opening AI turn
│   │       ├── speaking/transcribe/route.ts # POST audio -> Groq Whisper transcript + verified sec
│   │       ├── speaking/turn/route.ts      # POST student turn -> Groq LLM coach reply + XP RPC
│   │       ├── speaking/feedback/route.ts  # POST finalize session -> 6-dim rubric + coaching cards
│   │       ├── speaking/retry/route.ts     # POST coaching retry -> mark retried + bonus XP RPC
│   │       ├── speech/tts/route.ts     # POST neural TTS via Groq Orpheus [Verified CLI commit 02bf55a]
│   │       ├── writing/evaluate/route.ts   # POST AI writing feedback + persist submission
│   │       └── practice/generate-drill/route.ts # POST AI grammar drill [Verified CLI commit 436cbcb]
│   ├── components/
│   │   ├── layout/                     # AppShell, Sidebar, Topbar, SharedLabGuard
│   │   ├── ui/                         # BrandLogo, Modal, Toast, UrduGloss, MilestonePlaceholder
│   │   └── features/                   # dashboard/, learning-path/, lesson/, speaking/, practice/, progress/
│   ├── lib/
│   │   ├── audio/                      # recorder.ts (MediaRecorder + cleanup), speaker-test.ts
│   │   ├── auth/                       # student-identifier.ts [Verified CLI commit 4aea0a8]
│   │   ├── curriculum/                 # queries.ts, progress-logic.ts, fallback-data.ts, mastery-rules.ts [M8A]
│   │   ├── dashboard/                  # loader.ts
│   │   ├── events/                     # student-events.ts (CustomEvent bus for XP & signout)
│   │   ├── groq/                       # client.ts, prompts.ts, schemas.ts
│   │   ├── progress/                   # actions.ts (Server Actions), queries.ts
│   │   ├── speaking/                   # api-auth.ts, helpers.ts, loader.ts
│   │   ├── speech/                     # tts.ts (Orpheus client LRU cache + Web Speech fallback)
│   │   ├── supabase/                   # client.ts, server.ts, middleware.ts
│   │   ├── health.ts                   # Pure boolean health evaluator
│   │   └── rate-limit.ts               # Upstash Redis REST pipeline + in-memory sliding-window failover
│   └── types/                          # database.ts (Supabase row types), domain.ts (UI/domain models)
├── supabase/
│   ├── migrations/                     # 0001_initial_schema.sql .. 0005_daily_streak_rpc.sql
│   └── seed.sql                        # Compiled SQL seed for schools, units, lessons
└── tests/                              # domain.test.ts, speaking.test.ts, hardening.test.ts (+ M5–M9B suites)
```

---

## C. System Architecture

### High-Level Architecture Diagram
```mermaid
flowchart TB
    subgraph Client["School Computer Lab Browser (Chrome / Edge)"]
        UI["Next.js App Router UI (React 19)"]
        Mic["MediaRecorder API (WebM/Opus Audio)"]
        TTS["TTS Client (40-Entry LRU Blob Cache + Web Speech Fallback)"]
        Lab["SharedLabGuard (Idle Timer + Sign-Out Cleanup)"]
    end

    subgraph Edge["Vercel Serverless Platform (Next.js 16)"]
        Proxy["src/proxy.ts (Auth Session Refresh & Fail-Closed Guard)"]
        RSC["Server Components & Server Actions"]
        API["API Route Handlers (/api/*)"]
        RL["Distributed Rate Limiter (src/lib/rate-limit.ts)"]
    end

    subgraph Data["Supabase (ap-south-1 Mumbai)"]
        Auth["Supabase Auth (JWT Cookies)"]
        PG["PostgreSQL + RLS + Triggers + SECURITY DEFINER RPCs"]
    end

    subgraph AI["Groq Cloud API (Server-Only)"]
        Whisper["whisper-large-v3-turbo (STT)"]
        LLM["openai/gpt-oss-120b -> gpt-oss-20b Failover"]
        Orpheus["canopylabs/orpheus-v1-english (TTS)"]
    end

    subgraph Cache["Upstash Redis (Optional Distributed RL)"]
        Redis["Upstash REST Pipeline (INCR/PTTL/PEXPIRE)"]
    end

    UI <--> Proxy
    Proxy --> RSC
    UI <--> API
    Mic --> API
    TTS <--> API
    API --> RL
    RL -.-> Redis
    Proxy <--> Auth
    RSC <--> PG
    API <--> PG
    API <--> Whisper
    API <--> LLM
    API <--> Orpheus
```

---

## D. Grounded UML & Technical Diagrams

### 1. Use Case Diagram
```mermaid
flowchart LR
    Student(("Student Learner"))
    System(("Server / Service Role"))

    Student --> UC1["Verify School Code & Sign In / Self-Register"]
    Student --> UC2["Browse 4-Stage Learning Path & Unit Overview"]
    Student --> UC3["Complete 5-Step Speaking-First Lesson"]
    Student --> UC4["Converse with AI Coach in Speaking Studio"]
    Student --> UC5["Review 6-Dimension Rubric & Record Coaching Retries"]
    Student --> UC6["Practice Extra Writing, Grammar Drills & Spoken Vocab"]
    Student --> UC7["Sign Out & Wipe Shared Lab Browser State"]

    System --> UC8["Transcribe Audio & Compute Verified Speech Seconds"]
    System --> UC9["Award Atomic Fluency XP & PKT Daily Streak"]
    System --> UC10["Enforce RLS & Distributed Rate Limits"]
```

### 2. Speaking Turn Sequence Diagram
```mermaid
sequenceDiagram
    actor Student
    participant Studio as SpeakingStudioClient
    participant Rec as AudioRecorder (MediaRecorder)
    participant Transcribe as POST /api/speaking/transcribe
    participant Turn as POST /api/speaking/turn
    participant Groq as Groq Cloud (Whisper + GPT-OSS)
    participant DB as Supabase PostgreSQL

    Student->>Studio: Click Record & Speak Answer
    Studio->>Rec: startRecording() [Cobalt #1D4ED8 active state]
    Student->>Studio: Click Stop
    Rec-->>Studio: Audio Blob (WebM/Opus) + In-Memory Playback URL
    Studio->>Transcribe: FormData(audio)
    Transcribe->>Groq: whisper-large-v3-turbo (verbose_json)
    Groq-->>Transcribe: text + segments (no_speech_prob)
    Transcribe-->>Studio: { transcript, verifiedDurationSec }
    Studio->>Turn: { sessionId, topicTitle, stage, recentTurns, studentTranscript, durationSec }
    Turn->>DB: Verify session ownership & status === 'in_progress'
    Turn->>Groq: openai/gpt-oss-120b (failover -> gpt-oss-20b)
    Groq-->>Turn: JSON { coachReply, inlineTip, nextHints, shouldWrapUp }
    Turn->>DB: Insert student & AI turns, increment active_speaking_sec
    Turn->>DB: RPC award_fluency_xp + record_daily_streak (service_role)
    Turn-->>Studio: { coachReply, inlineTip, nextHints, activeSpeakingSec, xpAwarded, newTotalXp }
    Studio->>Studio: Dispatch mualim:fluency-xp-update + Play TTS Reply
```

### 3. Speaking Session State Machine
```mermaid
stateDiagram-v2
    [*] --> MicCheck: Open /speaking-studio
    MicCheck --> Initializing: Mic & Speaker Verified
    Initializing --> WaitingForStudent: POST /api/speaking/session (201)
    WaitingForStudent --> Recording: Click Record / Hold Space [Cobalt #1D4ED8]
    Recording --> Transcribing: Stop Recording
    Transcribing --> WaitingForStudent: Whisper Empty / Retry Needed
    Transcribing --> CoachThinking: Valid Transcript + Verified Seconds
    CoachThinking --> CoachSpeaking: POST /api/speaking/turn (200)
    CoachThinking --> WaitingForStudent: Transient Error (Retry Coach Reply)
    CoachSpeaking --> WaitingForStudent: TTS Complete / Skip
    WaitingForStudent --> Evaluating: End Session (POST /api/speaking/feedback)
    Evaluating --> Completed: 6-Dim Rubric + Coaching Cards Persisted
    Completed --> [*]: Navigate to /feedback/[sessionId]
```

### 4. Core Domain Class / Data Model Diagram
```mermaid
classDiagram
    class School {
        +uuid id
        +string code
        +string name
        +string city
        +int shared_lab_timeout_sec
    }
    class Profile {
        +uuid id
        +uuid school_id
        +string full_name
        +string cohort_label
        +string current_stage
        +int fluency_xp
        +int streak_days
        +date last_active_date_pkt
        +int daily_speaking_goal_min
        +boolean urdu_support
        +string mic_mode
        +boolean space_shortcut
    }
    class Unit {
        +string id
        +int order_index
        +string stage
        +string title
        +string focus_skills
        +jsonb objectives
        +jsonb vocab_json
        +boolean requires_checkpoint
    }
    class Lesson {
        +string id
        +string unit_id
        +int order_index
        +string title
        +string lesson_type
        +int total_min
        +int speaking_min
        +jsonb content_json
    }
    class SpeakingSession {
        +uuid id
        +uuid user_id
        +string unit_id
        +string lesson_id
        +string topic_title
        +int active_speaking_sec
        +int overall_score
        +jsonb dimensions_json
        +string status
    }
    class SpeakingTurn {
        +uuid id
        +uuid session_id
        +int turn_index
        +string speaker
        +string transcript
        +int duration_sec
    }
    class CoachingCard {
        +uuid id
        +uuid session_id
        +string focus_area
        +string original_text
        +string improved_text
        +boolean retried
    }

    School "1" --> "*" Profile
    Unit "1" --> "5" Lesson
    Profile "1" --> "*" SpeakingSession
    SpeakingSession "1" --> "*" SpeakingTurn
    SpeakingSession "1" --> "1..2" CoachingCard
```

---

## E. Database Specification (Supabase PostgreSQL)

### 1. Entity-Relationship Diagram
```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 id"
    SCHOOLS ||--o{ PROFILES : "school_id"
    UNITS ||--o{ LESSONS : "unit_id"
    AUTH_USERS ||--o{ LESSON_PROGRESS : "user_id"
    LESSONS ||--o{ LESSON_PROGRESS : "lesson_id"
    AUTH_USERS ||--o{ SPEAKING_SESSIONS : "user_id"
    UNITS ||--o{ SPEAKING_SESSIONS : "unit_id (nullable)"
    LESSONS ||--o{ SPEAKING_SESSIONS : "lesson_id (nullable)"
    SPEAKING_SESSIONS ||--o{ SPEAKING_TURNS : "session_id"
    SPEAKING_SESSIONS ||--o{ COACHING_CARDS : "session_id"
    AUTH_USERS ||--o{ VOCAB_PROGRESS : "user_id"
    UNITS ||--o{ VOCAB_PROGRESS : "unit_id"
    AUTH_USERS ||--o{ WRITING_SUBMISSIONS : "user_id"
    UNITS ||--o{ WRITING_SUBMISSIONS : "unit_id"
    LESSONS ||--o{ WRITING_SUBMISSIONS : "lesson_id (nullable)"
```

### 2. Migration History
| Migration | Purpose | Verification |
| :--- | :--- | :--- |
| `0001_initial_schema.sql` | Creates all 10 tables (`schools`, `profiles`, `units`, `lessons`, `lesson_progress`, `speaking_sessions`, `speaking_turns`, `coaching_cards`, `vocab_progress`, `writing_submissions`), `set_updated_at()` trigger, and primary/foreign key constraints. | Directly verified in repo zip |
| `0002_rls_policies.sql` | Enables RLS on all 10 tables; scopes `schools` to member students, `units`/`lessons` to authenticated read-only, and all progress/speaking/writing/vocab tables strictly to `auth.uid() = user_id` (and parent session ownership for turns & coaching cards). | Directly verified in repo zip |
| `0003_triggers_rpcs_indexes.sql` | `handle_new_user()` profile auto-provision trigger on `auth.users`; server-only `award_fluency_xp(p_user_id, p_amount, p_reason)` (`REVOKE` from `PUBLIC, anon, authenticated`, `GRANT` to `service_role`); `protect_profile_sensitive_columns()` trigger blocking direct client tampering on `fluency_xp`, `streak_days`, `school_id`, `current_stage`; 4 high-scale partial/composite indexes. | Directly verified in repo zip |
| `0004_role_grants.sql` | Explicit schema/table/sequence grants for `service_role` and `authenticated` roles for clean deployments. | Verified via CLI logs |
| `0005_daily_streak_rpc.sql` | Adds `last_active_date_pkt date` to `profiles` and server-only `record_daily_streak(p_user_id uuid)` computing consecutive active days strictly in `Asia/Karachi` (PKT, UTC+5). | Verified via CLI logs (commit `02bf55a`) |

---

## F. Complete API Documentation

All API routes run on the Next.js server runtime, validate inputs with Zod (`src/lib/groq/schemas.ts`), apply `checkDistributedRateLimit()`, and never leak stack traces or API keys.

| Endpoint | Method | Auth | Rate Limit (Verified Baseline) | Purpose & Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | None | Returns boolean readiness (`supabaseConfigured`, `serviceRoleConfigured`, `groqConfigured`, `distributedRateLimitConfigured`). `200` OK or `503` degraded in prod. |
| `/api/auth/verify-school` | `POST` | Public | `250 / 15 min` per IP (`MAX_SCHOOL_LOOKUPS_PER_WINDOW`, verified in `b6e09a0`) | Resolves `schoolCode` via `service_role`. Returns `{ id, code, name, sharedLabTimeoutSec }`. `200`, `400`, `404`, `429`, `503`. |
| `/api/auth/register` | `POST` | Public (School-Gated) | `150 / 15 min` per IP (`MAX_REGISTRATIONS_PER_WINDOW`, verified in `b6e09a0`) | Self-registers student under verified school code using `email_confirm: true` and normalized Roll ID / email. *[Verified CLI commit `4aea0a8`]* |
| `/api/speaking/session` | `POST` | Authenticated | `30 / hour` per user | Creates `speaking_sessions` row (`status: 'in_progress'`) + turn `0` AI opening prompt + `initialHints`. Returns `201`. |
| `/api/speaking/transcribe` | `POST` | Authenticated | `60 / hour` per user | Accepts `multipart/form-data` (`audio`), validates MIME/size, runs Groq `whisper-large-v3-turbo`, filters silence via `no_speech_prob`. Returns `{ transcript, verifiedDurationSec }`. `200`, `400`, `429`, `502`, `503`. |
| `/api/speaking/turn` | `POST` | Authenticated | `60 / hour` per user | Validates session ownership (`in_progress`), calls Groq LLM (`gpt-oss-120b` → `20b`), inserts student + AI turns, increments `active_speaking_sec`, calls `award_fluency_xp` & `record_daily_streak`. Returns `{ coachReply, inlineTip, nextHints, shouldWrapUp, activeSpeakingSec, xpAwarded, newTotalXp }`. `200`, `400`, `404`, `409`, `429`, `503`. |
| `/api/speaking/feedback` | `POST` | Authenticated | `20 / hour` per user | Idempotently finalizes session (`status: 'completed'`), generates 6-dimension rubric + 1–2 `coaching_cards`, persists to DB. Returns full feedback payload. `200`, `400`, `404`, `409`, `429`, `503`. |
| `/api/speaking/retry` | `POST` | Authenticated | `60 / hour` per user | Marks a `coaching_cards` row `retried = true`, awards bonus Fluency XP via server RPC, returns `{ cardId, retried, xpAwarded, allRetriesMastered, newTotalXp }`. `200`, `400`, `404`, `429`. |
| `/api/speech/tts` | `POST` | Authenticated | Per-user RL | Synthesizes natural English speech via Groq `canopylabs/orpheus-v1-english` (`audio/wav`); client caches up to 40 blobs in LRU map with automatic Web Speech fallback. *[Verified CLI commit `02bf55a`]* |
| `/api/writing/evaluate` | `POST` | Authenticated | `20 / 15 min` per user | Evaluates student writing draft (`sourceType: 'lesson' \| 'extra_hub'`), returns `{ wordCount, targetRange, tenseConsistency, vocabularyUsed, encouragingFeedback }`, persists to `writing_submissions`. `200`, `400`, `401`, `429`, `503`. |
| `/api/practice/generate-drill` | `POST` | Authenticated | Per-user RL | Generates fresh unit-aligned grammar practice items on demand in the Extra Writing & Grammar Lab. *[Verified CLI commit `436cbcb`]* |

---

## G. Authentication & Authorization Lifecycle

1. **Session Handling (`src/proxy.ts` + `src/lib/supabase/middleware.ts`):** Every non-static request passes through `proxy(request)` → `updateSession(request)`, refreshing Supabase SSR cookies. Unauthenticated requests to `(student)/*` routes redirect to `/login`.
2. **Fail-Closed Production Guard:** When `NODE_ENV === 'production'`, missing Supabase credentials never fall back to dev-preview mode; routes return `503` or redirect to `/login`.
3. **Roll ID Normalization (`src/lib/auth/student-identifier.ts`):** Students without personal emails can sign up and sign in with a school Roll ID (e.g., `2026-041`), deterministically mapped to a school-scoped synthetic email via `normalizeStudentLoginEmail()`.
4. **Shared Lab Mode (`SharedLabGuard.tsx`):** Enabled by default on lab PCs. Tracks pointer/keyboard/recording activity, displays a warning modal 120 seconds before `shared_lab_timeout_sec` (default 600s = 10 min), and upon timeout or manual Sign Out broadcasts `LAB_SIGNOUT_EVENT` (`mualim:signout`) so every audio recorder, TTS player, and storage cache wipes itself before `supabase.auth.signOut()`.

---

## H. Frontend Architecture

- **Server Components by Default:** All `(student)/*/page.tsx` routes fetch data server-side via Supabase SSR clients (`src/lib/dashboard/loader.ts`, `src/lib/curriculum/queries.ts`, `src/lib/speaking/loader.ts`, `src/lib/progress/queries.ts`) and pass typed props into `*Client.tsx` interactive components.
- **Global Shell (`AppShell.tsx`):** Manages desktop sidebar collapse (auto-collapsed to 64px rail on immersive `/lessons/*` and `/speaking-studio` routes), mobile drawer state (`<= 960px`), live Fluency XP subscription (`FLUENCY_XP_UPDATE_EVENT`), and `SharedLabGuard`.
- **Audio & Speech Layer:**
  - `src/lib/audio/recorder.ts`: Wraps `MediaRecorder` with MIME negotiation (`audio/webm;codecs=opus` fallback), real-time duration tracking, and guaranteed `track.stop()` cleanup.
  - `src/lib/speech/tts.ts`: Calls `POST /api/speech/tts` (Orpheus) with a 40-entry LRU blob cache, `playDialogueSequence` for multi-speaker Step 2 dialogues, deterministic `URL.revokeObjectURL` cleanup, and automatic `window.speechSynthesis` fallback.

---

## I. Backend Architecture & Resilience

- **Groq Resilience (`src/lib/groq/client.ts`):** Strictly server-only (`typeof window !== 'undefined'` guard). Uses `AbortController` timeouts (`12s` Whisper, `15s` LLM) with automatic 1-retry on HTTP 429/5xx or timeout, plus `withGroqLlmFailover` (`openai/gpt-oss-120b` → `openai/gpt-oss-20b`). All logged errors redact `gsk_*` and `Bearer *` tokens.
- **Distributed Rate Limiting (`src/lib/rate-limit.ts`):** Uses Upstash Redis REST `/pipeline` (`INCR` + `PTTL`, then `PEXPIRE` on first hit) with a 2-second abort timeout. If Upstash env vars are absent or unreachable, automatically fails over to a bounded in-memory sliding-window `Map` (pruned above 5,000 keys).
- **Curriculum Pipeline (`curriculum/` + `scripts/`):** Canonical curriculum lives in `curriculum/units/u1.json`–`u20.json`, validated by `curriculum/schema.ts`, compiled to `supabase/seed.sql`, and idempotently pushed to live Supabase via `npm run db:seed` (`scripts/push-seed-supabase.ts`).

---

## J. Security & Privacy Audit

| Control | Implementation | Audit Status |
| :--- | :--- | :--- |
| **HTTP Security Headers** | `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()`, prod-only HSTS (`max-age=63072000; includeSubDomains; preload`). | **Verified Strong** |
| **Row Level Security** | Enabled on all 10 tables; child tables (`speaking_turns`, `coaching_cards`) verify parent `speaking_sessions.user_id = auth.uid()`. | **Verified Strong** |
| **Anti-Tamper XP/Streak** | `award_fluency_xp` & `record_daily_streak` revoked from `authenticated`/`anon`; `protect_profile_sensitive_columns()` blocks direct column writes. | **Verified Strong** |
| **Audio Privacy** | Raw student audio blobs are never stored in Supabase Storage or disk; transcribed in-flight via Groq Whisper and revoked in browser memory on unmount/signout. | **Verified Strong** |
| **Shared-Lab NAT Rate Limits** | `250 / 15 min` on `/api/auth/verify-school` and `150 / 15 min` on `/api/auth/register`, paired with client `shouldSkipBlurSchoolVerify` and single-flight `inFlightVerifyRef` deduplication (`b6e09a0`). | **Verified Strong** |
| **Upstash Redis Provisioning** | In-memory fallback resets per Vercel serverless cold start. | **Verify Env Vars in Vercel** |

---

## K. Testing & QA

- **Verified Test Suites:**
  - `tests/domain.test.ts` — Proficiency stage logic, speaking ratio math, unit/lesson progression rules.
  - `tests/speaking.test.ts` — Audio upload validation, Whisper verified speech seconds calculation, Zod schema guards.
  - `tests/hardening.test.ts` — Health check evaluation, rate limiter window/failover, Groq error redaction.
  - Post-M4 suites (verified via CLI logs, **82/82 tests passing** at commit `4aea0a8`): `mastery-rules.ts` evaluators, `matchSpokenVocabularyWord`, `normalizeStudentLoginEmail`, and curriculum quality audit (0 forbidden terms, balanced MCQ distribution).
- **Commands:** `npm test`, `npm run lint`, `npm run build`, `npm run db:seed`.

---

## L. Build, Deployment & Environment Setup

### Required Environment Variables (Never Commit Real Values)
```bash
# Public Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL="https://<your-project-ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<supabase-anon-key>"

# Server-Only Secrets (NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY="<supabase-service-role-key>"
GROQ_API_KEY="<groq-api-key>"

# Optional but Recommended for Production Multi-Instance Rate Limiting
UPSTASH_REDIS_REST_URL="https://<your-upstash-endpoint>.upstash.io"
UPSTASH_REDIS_REST_TOKEN="<upstash-rest-token>"
```

### Local & Production Setup Steps
1. Install dependencies: `npm install`
2. Apply Supabase migrations in order (`0001` through `0005`) via Supabase CLI or SQL Editor.
3. Seed partner school & 20-unit/100-lesson curriculum: `npm run db:seed`.
4. Verify locally: `npm test && npm run build && npm run dev`.
5. Deploy to Vercel with the environment variables above configured for Production & Preview; verify `GET /api/health` returns HTTP `200` with `"status": "ok"`.

---

## M. Engineering Recommendations for Carbon 4

1. **Immediate Audit of Live `main`:** Confirm merge status of `vercel.json` (`bom1` Mumbai region to co-locate with Supabase `ap-south-1`), `React.cache()` request deduplication, and the school-lab NAT rate-limit increase (`verify-school` 250/15m, `register` 150/15m).
2. **Complete Rebranding Pass:** Update all user-facing `Mualim` strings and `BrandLogo.tsx` to **SpeakUp by Mualim** (exact file list in `DESIGN_SYSTEM_AND_BRANDING.md`), while keeping internal keys (`mualim:rl:*`, `mualim:signout`) backwards-compatible until a dedicated refactor sprint.
3. **Add Playwright E2E Coverage:** Automate the critical lab path (School Code → Self-Signup → Step 1–4 Mastery → Speaking Studio → Sign Out cleanup) before onboarding additional partner schools.
4. **Provision Upstash Redis:** Enable distributed rate limiting in production Vercel env vars so multi-instance lab traffic is throttled consistently.
