# SpeakUp by Mualim — Software Engineering Specification

**Document Path (Target Repository Location):** `docs/handoff/SOFTWARE_ENGINEERING_SPECIFICATION.md`  
**Audience:** Principal Engineers & Carbon 4 Development Environment  
**Official Product Name:** SpeakUp by Mualim *(repo slug: `mualim-web`)*  
**Primary Repository:** `https://github.com/shujat-mldl/mualim-web`  
**Status Date:** December 2026 *(Synced to `origin/main` commit `53a3edd`)*  

> **Verification Scope:** Architecture, schema (`0001`–`0007`), all API route handlers (including `/api/placement/evaluate` and `/api/placement/skip`), teacher analytics (`src/lib/teacher/*`), placement evaluator (`src/lib/placement/evaluator.ts`), TypeScript types, distributed rate limiter, Groq client failover, **24 open-access units (6 units per proficiency stage) / 168 rich Four-Strands lessons / 360 vocabulary items / 840 balanced grammar MCQs**, 23 Node unit test suites, and 8 Playwright Chromium E2E journeys are directly verified in this repository.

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
| **Unit & E2E Testing** | Node native test runner (`node --test`) + Playwright Chromium (`@playwright/test@^1.66.0`) | 25 unit/contract suites (incl. `slip-feedback-engine.test.ts`, `spoken-feedback-engine.test.ts`, `contextual-onboarding.test.ts`, `teacher-analytics.test.ts` & `placement.test.ts`) + **9 Playwright E2E journeys** (`e2e/school-lab-smoke.spec.ts`) |

---

## B. Repository Directory Structure & File Responsibilities

```text
mualim-web/
├── curriculum/                         # 24-unit (6/stage) / 168-lesson structured JSON curriculum (360 vocab, 840 MCQs)
│   ├── blueprint.ts                    # Master metadata & 24-unit blueprint + PARTNER_SCHOOL_SEED
│   ├── schema.ts                       # Strict Zod validation for rich LessonContent & Unit schemas
│   ├── load-units.ts                   # Loader/validator for u1.json–u24.json
│   └── units/u1.json ... u24.json      # 24 unit JSON files (7 Four-Strands lessons & 15 vocab each)
├── docs/                               # Architecture, runbook, handoff specs (4 docs)
├── e2e/
│   └── school-lab-smoke.spec.ts        # 8-journey hermetic Playwright Chromium smoke suite
├── public/brand/                       # Official SpeakUp by Mualim lockup, mark & master logo
├── scripts/                            # CLI tooling (generate-curriculum, compile-seed, push-seed-supabase)
├── src/
│   ├── proxy.ts                        # Next.js 16 middleware proxy -> Supabase session refresh & fail-closed auth
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, Google Fonts (4 families), Metadata, ToastProvider
│   │   ├── globals.css                 # Production CSS tokens, Tailwind @theme, component & responsive rules
│   │   ├── page.tsx                    # Role-aware root redirect -> /teacher, /dashboard, or /login
│   │   ├── error.tsx / not-found.tsx   # Global error boundary & 404 screen
│   │   ├── (auth)/login/page.tsx       # School-code verification, Sign In | Create Account, Shared Lab Mode
│   │   ├── (student)/
│   │   │   ├── layout.tsx              # Authenticated shell loader -> <AppShell> (adapts chrome for teacher role)
│   │   │   ├── loading.tsx             # Streaming workspace skeleton
│   │   │   ├── error.tsx               # Student workspace error boundary
│   │   │   ├── dashboard/page.tsx      # PlacementInviteBanner, daily goal ring, hero lesson, chart, retries, competencies
│   │   │   ├── learning-path/page.tsx  # 4-stage 24-unit learning path explorer (placedStage-aware)
│   │   │   ├── units/[unitId]/page.tsx # Unit overview, objectives, vocab preview (15/unit), 7-lesson arc
│   │   │   ├── lessons/[lessonId]/page.tsx # 5-step lesson workspace
│   │   │   ├── speaking-studio/page.tsx    # Full-bleed AI voice conversation studio
│   │   │   ├── feedback/[sessionId]/page.tsx # 6-dimension rubric + 4-step Coaching Retry cards
│   │   │   ├── practice/writing-grammar/page.tsx # Standalone Writing & AI Grammar Drill lab
│   │   │   ├── practice/vocabulary/page.tsx      # Standalone Vocabulary + Mic Pronunciation lab
│   │   │   ├── progress/page.tsx       # XP, PKT streak, speaking time, per-unit progress
│   │   │   ├── placement/page.tsx      # Adaptive 3-Minute Spoken Placement Diagnostic
│   │   │   └── teacher/page.tsx        # School-scoped Teacher & Lab Coordinator Analytics Portal
│   │   └── api/
│   │       ├── health/route.ts         # GET boolean readiness probe (200 / 503)
│   │       ├── auth/verify-school/route.ts # POST pre-auth school code lookup (250/15m per IP)
│   │       ├── auth/register/route.ts  # POST school-gated self-signup (150/15m per IP)
│   │       ├── placement/evaluate/route.ts # POST hybrid LLM + speech-floor evaluator + complete_spoken_placement RPC
│   │       ├── placement/skip/route.ts # POST skip placement straight to Foundation Unit 1 (0 bonus XP)
│   │       ├── speaking/session/route.ts   # POST create speaking session + opening AI turn
│   │       ├── speaking/transcribe/route.ts # POST audio -> Groq Whisper transcript + verified sec
│   │       ├── speaking/turn/route.ts      # POST student turn -> Groq LLM coach reply + XP RPC
│   │       ├── speaking/feedback/route.ts  # POST finalize session -> 6-dim rubric + coaching cards
│   │       ├── speaking/retry/route.ts     # POST coaching retry -> mark retried + bonus XP RPC
│   │       ├── speech/tts/route.ts     # POST neural TTS via Groq Orpheus
│   │       ├── writing/evaluate/route.ts   # POST AI writing feedback + persist submission
│   │       └── practice/generate-drill/route.ts # POST AI grammar/writing drill
│   ├── components/
│   │   ├── layout/                     # AppShell, Sidebar, Topbar (incl. Guide launcher), SharedLabGuard
│   │   ├── ui/                         # BrandLogo, Modal, Toast, UrduGloss, SpeakUpCoachAvatar
│   │   └── features/                   # dashboard/, learning-path/, lesson/, onboarding/, placement/, speaking/, practice/, progress/, teacher/, today/
│   ├── lib/
│   │   ├── audio/                      # recorder.ts (MediaRecorder + cleanup), speaker-test.ts
│   │   ├── auth/                       # student-identifier.ts
│   │   ├── curriculum/                 # queries.ts, progress-logic.ts (placedStage unlock bridge), fallback-data.ts, mastery-rules.ts, slip-feedback.ts (zero-corpus whole-sentence slip analyzer)
│   │   ├── dashboard/                  # loader.ts, metrics.ts (buildDynamicStages, computeHasZeroLearningProgress, PKT metrics)
│   │   ├── events/                     # student-events.ts (CustomEvent bus for XP, Urdu, media ping, guide replay & signout)
│   │   ├── groq/                       # client.ts, prompts.ts, schemas.ts
│   │   ├── onboarding/                 # onboarding-state.ts (sessionStorage-only store), tour-registry.ts (18 student route & sub-stage tours)
│   │   ├── placement/                  # evaluator.ts (3 graduated prompts, 60/40 hybrid evaluator & speech floors)
│   │   ├── progress/                   # actions.ts (Server Actions), queries.ts, streak.ts
│   │   ├── speaking/                   # api-auth.ts, helpers.ts, loader.ts
│   │   ├── speech/                     # tts.ts (Orpheus client LRU cache + Web Speech fallback), normalize-tts.ts, pronunciation-workout.ts, spoken-feedback.ts
│   │   ├── supabase/                   # client.ts, server.ts, middleware.ts
│   │   ├── teacher/                    # analytics.ts (KPIs, focus areas, CWE-1236 CSV), loader.ts (RLS-scoped)
│   │   ├── health.ts                   # Pure boolean health evaluator
│   │   └── rate-limit.ts               # Upstash Redis REST pipeline + in-memory sliding-window failover
│   └── types/                          # database.ts (Supabase row & RPC types), domain.ts (UI/domain models)
├── supabase/
│   ├── migrations/                     # 0001_initial_schema.sql .. 0007_spoken_placement_diagnostic.sql
│   └── seed.sql                        # Compiled SQL seed for schools, units, lessons
└── tests/                              # 25 Node unit/contract test suites (incl. milestone9a, teacher-analytics, placement, spoken-feedback-engine & slip-feedback-engine)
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
        +string role
        +string full_name
        +string cohort_label
        +string current_stage
        +string placed_stage
        +timestamptz placement_completed_at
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
    Unit "1" --> "7" Lesson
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
| `0005_daily_streak_rpc.sql` | Adds `last_active_date_pkt date` to `profiles` and server-only `record_daily_streak(p_user_id uuid)` computing consecutive active days strictly in `Asia/Karachi` (PKT, UTC+5). | Verified on `main` (`02bf55a`) |
| `0006_teacher_role_and_school_analytics.sql` | Adds `profiles.role` (`'student'\|'teacher'\|'coordinator'`), composite index `idx_profiles_school_role_cohort`, guards `role` inside `protect_profile_sensitive_columns()`, creates non-recursive `SECURITY DEFINER` `get_my_teacher_school_id()` helper, and adds same-school `FOR SELECT` RLS policies on 6 analytics tables (intentionally excluding `speaking_turns`). | Verified on `main` (`479dd26`) |
| `0007_spoken_placement_diagnostic.sql` | Adds `profiles.placed_stage` (`'foundation'\|'developing'\|'intermediate'`) and `profiles.placement_completed_at`, guards all 8 sensitive profile columns in `protect_profile_sensitive_columns()`, and creates server-only idempotent monotonic `complete_spoken_placement(p_user_id, p_recommended_stage, p_xp_bonus)` RPC (`service_role` only). | Verified on `main` (`53a3edd`) |

---

## F. Complete API Documentation

All API routes run on the Next.js server runtime, validate inputs with Zod (`src/lib/groq/schemas.ts`), apply `checkDistributedRateLimit()`, and never leak stack traces or API keys.

| Endpoint | Method | Auth | Rate Limit (Verified Baseline) | Purpose & Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | None | Returns boolean readiness (`supabaseConfigured`, `serviceRoleConfigured`, `groqConfigured`, `distributedRateLimitConfigured`). `200` OK or `503` degraded in prod. |
| `/api/auth/verify-school` | `POST` | Public | `250 / 15 min` per IP (`MAX_SCHOOL_LOOKUPS_PER_WINDOW`, verified in `b6e09a0`) | Resolves `schoolCode` via `service_role`. Returns `{ id, code, name, sharedLabTimeoutSec }`. `200`, `400`, `404`, `429`, `503`. |
| `/api/auth/register` | `POST` | Public (School-Gated) | `150 / 15 min` per IP (`MAX_REGISTRATIONS_PER_WINDOW`, verified in `b6e09a0`) | Self-registers student under verified school code using `email_confirm: true` and normalized Roll ID / email. |
| `/api/placement/evaluate` | `POST` | Authenticated | `10 / hour` per user | Evaluates 1–3 spoken placement transcripts via optional Groq LLM (`withGroqLlmFailover`) blended 60/40 with hard deterministic speech-output floors (`computePlacementRecommendation`), persists via `service_role` RPC `complete_spoken_placement(userId, stage, 30)` + `record_daily_streak`, returns unlocked unit (`u1`/`u2`/`u4`) & skill bars. `200`, `400`, `401`, `429`, `500`, `503`. |
| `/api/placement/skip` | `POST` | Authenticated | `20 / hour` per user | Skips placement straight to `'foundation'` (`u1`) with `0` bonus XP via `complete_spoken_placement(userId, 'foundation', 0)`. `200`, `401`, `429`, `500`, `503`. |
| `/api/speaking/session` | `POST` | Authenticated | `30 / hour` per user | Creates `speaking_sessions` row (`status: 'in_progress'`) + turn `0` AI opening prompt + `initialHints`. Returns `201`. |
| `/api/speaking/transcribe` | `POST` | Authenticated | `60 / hour` per user | Accepts `multipart/form-data` (`audio`), validates MIME/size, runs Groq `whisper-large-v3-turbo`, filters silence via `no_speech_prob`. Returns `{ transcript, verifiedDurationSec }`. `200`, `400`, `429`, `502`, `503`. |
| `/api/speaking/turn` | `POST` | Authenticated | `60 / hour` per user | Validates session ownership (`in_progress`), calls Groq LLM (`gpt-oss-120b` → `20b`), inserts student + AI turns, increments `active_speaking_sec`, calls `award_fluency_xp` & `record_daily_streak`. Returns `{ coachReply, inlineTip, nextHints, shouldWrapUp, activeSpeakingSec, xpAwarded, newTotalXp }`. `200`, `400`, `404`, `409`, `429`, `503`. |
| `/api/speaking/feedback` | `POST` | Authenticated | `20 / hour` per user | Idempotently finalizes session (`status: 'completed'`), generates 6-dimension rubric + 1–2 `coaching_cards`, persists to DB. Returns full feedback payload. `200`, `400`, `404`, `409`, `429`, `503`. |
| `/api/speaking/retry` | `POST` | Authenticated | `60 / hour` per user | Marks a `coaching_cards` row `retried = true`, awards bonus Fluency XP via server RPC, returns `{ cardId, retried, xpAwarded, allRetriesMastered, newTotalXp }`. `200`, `400`, `404`, `429`. |
| `/api/speech/tts` | `POST` | Authenticated | Per-user RL | Synthesizes warm, natural English speech via Groq `canopylabs/orpheus-v1-english` (`audio/wav`, default Coach voice `'troy'`, up to 600 chars); normalizes spoken blanks/symbols (`src/lib/speech/normalize-tts.ts`), chunks along sentence/clause boundaries (`<= 180` chars, `<= 200` with `[friendly] ` vocal direction), stitches multi-chunk PCM RIFF WAV buffers with `130ms` breath silence, and pairs with a 40-entry client LRU cache + offline Web Speech fallback. |
| `/api/writing/evaluate` | `POST` | Authenticated | `20 / 15 min` per user | Evaluates student writing draft (`sourceType: 'lesson' \| 'extra_hub'`), returns `{ wordCount, targetRange, tenseConsistency, vocabularyUsed, encouragingFeedback }`, persists to `writing_submissions`. `200`, `400`, `401`, `429`, `503`. |
| `/api/practice/generate-drill` | `POST` | Authenticated | Per-user RL | Generates fresh unit-aligned grammar/writing practice items on demand in the Extra Writing & Grammar Lab. |

> **Teacher Cohort CSV Export Note:** Cohort CSV export on `/teacher` is generated client-side from the already-filtered school-scoped roster via `buildTeacherCohortCsv()` in `src/lib/teacher/analytics.ts` (RFC-4180 quoting + OWASP CWE-1236 formula-injection neutralization for leading `=`, `+`, `-`, `@`, `\t`, `\r`) — avoiding any extra server endpoint or raw transcript exposure.

---

## G. Authentication & Authorization Lifecycle

1. **Session Handling (`src/proxy.ts` + `src/lib/supabase/middleware.ts`):** Every non-static request passes through `proxy(request)` → `updateSession(request)`, refreshing Supabase SSR cookies. Unauthenticated requests to `(student)/*` routes redirect to `/login`.
2. **Fail-Closed Production Guard:** When `NODE_ENV === 'production'`, missing Supabase credentials never fall back to dev-preview mode; routes return `503` or redirect to `/login`.
3. **Roll ID Normalization (`src/lib/auth/student-identifier.ts`):** Students without personal emails can sign up and sign in with a school Roll ID (e.g., `2026-041`), deterministically mapped to a school-scoped synthetic email via `normalizeStudentLoginEmail()`.
4. **Shared Lab Mode (`SharedLabGuard.tsx`):** Enabled by default on lab PCs. Tracks pointer/keyboard/recording activity, displays a warning modal 120 seconds before `shared_lab_timeout_sec` (default 600s = 10 min), and upon timeout or manual Sign Out broadcasts `LAB_SIGNOUT_EVENT` (`mualim:signout`) so every audio recorder, TTS audio engine, and storage cache wipes itself before `supabase.auth.signOut()`.

---

## H. Frontend Architecture

- **Server Components by Default:** All `(student)/*/page.tsx` routes fetch data server-side via Supabase SSR clients (`src/lib/dashboard/loader.ts`, `src/lib/curriculum/queries.ts`, `src/lib/speaking/loader.ts`, `src/lib/progress/queries.ts`) and pass typed props into `*Client.tsx` interactive components.
- **Global Shell (`AppShell.tsx`):** Manages desktop sidebar collapse (auto-collapsed to 64px rail on immersive `/lessons/*` and `/speaking-studio` routes), mobile drawer state (`<= 960px`), live Fluency XP subscription (`FLUENCY_XP_UPDATE_EVENT`), live Urdu toggle (`URDU_SUPPORT_UPDATE_EVENT`), `ContextualTourOverlay`, and `SharedLabGuard`.
- **3-Layer Contextual Onboarding & Progressive Disclosure (`src/lib/onboarding/*`, `src/components/features/onboarding/*`):**
  - `computeHasZeroLearningProgress()` (`src/lib/dashboard/metrics.ts`) computes `student.hasZeroProgress` from real learning progress (lessons, vocab, speaking sessions/turns, writing) and stays active across repeat logins and post-placement `+30 XP` states (`liveFluencyXp <= student.fluencyXp`) until new learning XP is earned.
  - `src/lib/onboarding/onboarding-state.ts` persists route tour (`mualim_tour_session_v1:*`), starter quest (`mualim_first_steps_session_v1:*`), and inline sub-guide (`mualim_subguide_session_v1:*`) dismissals strictly in `sessionStorage` (zero `localStorage` writes), clearing all markers on `LAB_SIGNOUT_EVENT` (`mualim:signout`) and supporting deterministic `?onboarding=1` preview latching on the active pathname.
  - `ContextualTourOverlay.tsx` mounts once inside `AppShell.tsx`, resolves 18 student route & sub-stage tours via `tour-registry.ts` (including `/practice/listening` → `'listening'`) targeting `[data-tour="..."]` attributes with fallback selectors, renders a `pointer-events: none` spotlight ring without calling `pushOverlay` or locking body scroll, and replays on demand via `OPEN_CONTEXTUAL_GUIDE_EVENT` (`mualim:open-contextual-guide`) from the Topbar `Guide` pill.
  - `FirstStepsQuestCard.tsx` (`/dashboard`), `LessonStepProgressiveGuide.tsx` (`/lessons/[lessonId]`), `SpeakingStudioProgressiveGuide.tsx` (`/speaking-studio`), and `PracticeLabProgressiveGuide.tsx` (`/practice/vocabulary`, `/practice/writing-grammar`, `/practice/listening`) deliver inline, bilingual (`<UrduGloss />`), Orpheus TTS-enabled progressive disclosure that flips live to Emerald mastery states as sub-beats complete.
- **Audio & Speech Layer:**
  - `src/lib/audio/recorder.ts`: Wraps `MediaRecorder` with MIME negotiation (`audio/webm;codecs=opus` fallback), real-time duration tracking, and guaranteed `track.stop()` cleanup.
  - `src/lib/speech/normalize-tts.ts` & `src/lib/speech/tts.ts`: Shared zero-server-dependency spoken prosody normalizer (`____`/`---`/`[blank]` → paused `"blank"`, numeric ranges `40–120` → `"40 to 120"`, arrows `->` → `", then "`, slash alternatives → `"or"`), `<= 180`-char Orpheus chunker + server-side RIFF/PCM WAV stitcher (`130ms` silence), `'troy'` default Coach voice alignment, Pakistani female/male dialogue speaker persona voice mapping (`diana`/`hannah`/`autumn` vs. `daniel`/`austin`/`troy`), 40-entry LRU blob cache with deterministic `URL.revokeObjectURL` cleanup, and normalized `window.speechSynthesis` fallback preserving raw `activeText` UI state matching.
  - `src/lib/speech/pronunciation-workout.ts`: Pure zero-corpus-dependency phonology engine powering `/practice/vocabulary?view=workout` (`Sound & Stress Gym`) with 12 Pakistani classroom minimal-pair drills (`/v/ vs. /w/`, `/p/ vs. /f/`, `Past -ed`, `Clusters & /θ/ vs. /t/`), `verifyMinimalPairTranscript`, and deterministic `deriveSyllableStressChallenge` covering 251 stressed multi-syllable curriculum vocabulary items; pairs with zero-storage in-memory `Play Coach` / `Play My Voice` / `Play My Rehearsal` / `Compare (Coach → Me)` audio self-comparison in `VocabularyLabClient.tsx` and `GuidedCountdown.tsx` (all `blob:` URLs tracked in `Set<string>` refs, never written to storage, and deterministically revoked via `URL.revokeObjectURL` on re-record, unmount, and `mualim:signout`).
  - `src/lib/speech/spoken-feedback.ts`, `src/components/features/speaking/SpokenFeedbackModal.tsx`, & `src/components/features/speaking/InlineListenRepeatRow.tsx`: Pure zero-corpus spoken alignment engine and universal Hear -> Record -> Diagnostic Feedback layer deployed across Lesson Steps 1–3 (`QuickWarmUp`, phonology-first `ConceptExamples`, `GuidedCountdown`), Vocabulary (`VocabularyLabClient`, `TodayStudioClient`, `UnitOverviewClient`), Speaking Studio (`StudioContextRail`, `PartnerTurnStage`, `CoachingRetryCard`), and unlocked Ear-First Listening Quests (`ListeningQuestsClient`). Normalizes contractions and cardinal numbers, runs dynamic-programming token sequence alignment, enforces whole-sentence completeness (`mode: 'sentence'` rejects isolated headwords/partial utterances as `incomplete_sentence` and enforces `requiredPhrase`), and surfaces Pakistani EFL stress & phoneme coaching tips (`-ed`, `-s`, `/v/`–`/w/`, `/p/`–`/f/`, multi-syllable CAPS beats) inside `SpokenFeedbackModal` with live in-modal retry. Zero raw audio ever persists to server storage; all in-memory `blob:` URLs revoke deterministically on unmount, close, and `mualim:signout`.
  - `src/lib/curriculum/slip-feedback.ts`, `src/components/features/lesson/SpotTheSlipCard.tsx`, & `src/components/features/lesson/SlipFeedbackModal.tsx`: Pure zero-corpus-dependency whole-sentence slip analyzer (`evaluateWrittenSlipFix`, `normalizeForSlipComparison`, `isUrduHintSafeForNoSpoilers`) deployed across all 504 `Spot the Slip` (Step 1 `QuickWarmUp`) and `Common Speaking Slips` (Step 2 Tab 3 `ConceptExamples`) cards. Runs symmetric contraction, UK/US spelling, and number normalization plus LCS edit-hunk extraction to distinguish `'correct'`, `'incomplete_sentence'`, `'unchanged_slip'`, `'slip_retained'`, and `'needs_refinement'`. Correct whole-sentence rewrites render strictly inline emerald verification (`Slip Spotted & Fixed!`) + `<InlineListenRepeatRow />` audio practice with **zero popup**; incorrect attempts open the WAI-ARIA `<SlipFeedbackModal />` (built on `<Modal>` + `overlay-stack.ts`, zero Cobalt tokens) with flagged word chips, `▴ missing word` carets, pattern-specific pedagogical clues, and a hard post-condition `redactAnswerLeaks` + Urdu-hint Latin-leak guard ensuring 0% answer leakage across all 504 cards.
  - `src/lib/curriculum/listening-quests.ts` & `/practice/listening` (`ListeningQuestsClient.tsx`): Pure zero-corpus-dependency server builder (`buildListeningUnitQuestsSummaries`) compiling **48 multi-voice Pakistani Ear-First Listening Quests** (`2` quests/unit across `24` units with character-matched Orpheus voices and balanced `[16, 16, 16]` comprehension MCQs) plus per-turn `InlineListenRepeatRow` shadowing once unlocked, deterministic 20-second spoken summary mastery (`evaluateListeningSummaryMastery`: `>= 6s`, `>= 10` words, `>= 1` scene keyword), in-memory `Play My Summary` replay (`URL.revokeObjectURL` on `mualim:signout`), and anti-tamper server action `completeListeningQuestSummaryAction` (`+20 Fluency XP` + PKT streak, rate-limited 1 XP award/quest/hour, zero DB migrations). Generic classroom, lab, and campus settings remain city-neutral across all 24 units / 168 lessons / 48 Listening Quests and Today/Dashboard fallback prompts while retaining authentic heritage monuments and demo school `Model Secondary School, Lahore` (`LHR-094`).

---

## I. Backend Architecture & Resilience

- **Groq Resilience (`src/lib/groq/client.ts`):** Strictly server-only (`typeof window !== 'undefined'` guard). Uses `AbortController` timeouts (`12s` Whisper, `15s` LLM) with automatic 1-retry on HTTP 429/5xx or timeout, plus `withGroqLlmFailover` (`openai/gpt-oss-120b` → `openai/gpt-oss-20b`). All logged errors redact `gsk_*` and `Bearer *` tokens.
- **Distributed Rate Limiting (`src/lib/rate-limit.ts`):** Uses Upstash Redis REST `/pipeline` (`INCR` + `PTTL`, then `PEXPIRE` on first hit) with a 2-second abort timeout. If Upstash env vars are absent or unreachable, automatically fails over to a bounded in-memory sliding-window `Map` (pruned above 5,000 keys).
- **Curriculum Pipeline v2 (`curriculum/` + `scripts/` + `src/lib/curriculum/`):**
  - Canonical curriculum lives in `curriculum/units/u1.json`–`u24.json` (**24 open-access units, 6 units per proficiency stage / 168 rich Four-Strands lessons / 360 vocabulary items / 840 balanced grammar MCQs** validated via `curriculum/schema.ts`, `curriculum/blueprint.ts`, and `curriculum/load-units.ts`).
  - `LessonContent` (`src/types/domain.ts`, `src/lib/curriculum/schemas.ts`, `curriculum/schema.ts`) supports the 6-category grammar taxonomy (`error_spot`, `connector`, `tense`, `structure`, `collocation`, `register`) and three backwards-compatible optional SLA extensions (`spiralReview`, `connectedSpeech`, `conversationalRepair`).
  - `scripts/compile-seed.ts` (`npm run curriculum:compile`, accepting `--strict-all` and `--strict-20`) deterministically generates both `supabase/seed.sql` and the canonical runtime fallback module `src/lib/curriculum/generated-units.ts` re-exported by `src/lib/curriculum/fallback-data.ts`, guaranteeing 100% parity between DB seeds and local/fallback builds. `npm run curriculum:validate` audits JSON schemas, forbidden terms, `supabase/seed.sql`, and `generated-units.ts` unit/lesson counts.
  - **Client Bundle & RSC Payload Isolation (`src/lib/curriculum/extra-practice.ts`):** `getExtraPracticeContentForUnit` and the lightweight `PracticeUnitSummary` / `toPracticeUnitSummary` mapper live in a pure, zero-corpus-dependency module (`extra-practice.ts`) decoupled from `generated-units.ts` (`2.53 MB`) and `fallback-data.ts`. `/practice/writing-grammar` pre-computes `PracticeUnitSummary[]` on the server so full 24-unit / 168-lesson `content_json` trees are never serialized into the RSC flight payload or bundled into client JavaScript. `package.json` declares `"type": "module"` for native ESM CLI scripts (`scripts/*.ts`) and `node --test` runs with zero `MODULE_TYPELESS_PACKAGE_JSON` warnings.
  - `src/lib/speaking/helpers.ts` (`buildInflectionVariants` + `matchSpokenVocabularyWord`) performs derivational morphology matching (`-tion`/`-ation`/`-ition`, `-able`/`-ible`/`-ability`, `-al`/`-ial`, `-ive`/`-ative`, `-ment`, `-ly`, `-y`/`-ies`/`-ied`/`-ize`/`-izing`) so clean English headword `rubricKeywords` match inflected and derived forms across spoken rehearsal and writing mastery checks.
  - Seed pushes to live Supabase run idempotently via `npm run db:seed` (`scripts/push-seed-supabase.ts`).

---

## J. Security & Privacy Audit

| Control | Implementation | Audit Status |
| :--- | :--- | :--- |
| **HTTP Security Headers** | `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()`, prod-only HSTS (`max-age=63072000; includeSubDomains; preload`). | **Verified Strong** |
| **Row Level Security** | Enabled on all 10 tables; child tables (`speaking_turns`, `coaching_cards`) verify parent `speaking_sessions.user_id = auth.uid()`; same-school teacher/coordinator `FOR SELECT` policies use non-recursive `get_my_teacher_school_id()` with **zero** policy on `speaking_turns`. | **Verified Strong** |
| **Anti-Tamper Profile RPCs** | `award_fluency_xp`, `record_daily_streak`, and `complete_spoken_placement` revoked from `PUBLIC, anon, authenticated` (`service_role` only); `protect_profile_sensitive_columns()` blocks direct client writes to all 8 sensitive columns (`fluency_xp`, `streak_days`, `last_active_date_pkt`, `school_id`, `current_stage`, `role`, `placed_stage`, `placement_completed_at`). | **Verified Strong** |
| **Audio Privacy** | Raw student audio blobs are never stored in Supabase Storage or disk; transcribed in-flight via Groq Whisper and revoked in browser memory on unmount/signout. | **Verified Strong** |
| **Shared-Lab NAT Rate Limits** | `250 / 15 min` on `/api/auth/verify-school` and `150 / 15 min` on `/api/auth/register`, paired with client `shouldSkipBlurSchoolVerify` and single-flight `inFlightVerifyRef` deduplication (`b6e09a0`). | **Verified Strong** |
| **Upstash Redis Provisioning** | In-memory fallback resets per Vercel serverless cold start. | **Verify Env Vars in Vercel** |

---

## K. Testing & QA

- **Verified Unit & Contract Test Suites (25 Suites via `npm test`):**
  - `tests/domain.test.ts` (13) — Proficiency stage logic, speaking ratio math, unit/lesson progression rules, zero-start dashboard metrics, PKT weekly speaking.
  - `tests/speaking.test.ts` (12) — Audio upload validation, Whisper verified speech seconds calculation, Zod schema guards.
  - `tests/hardening.test.ts` (6) — Health check evaluation, rate limiter window/failover, Groq error redaction.
  - `tests/milestone5.test.ts` (9) through `tests/milestone9a.test.ts` (7) — Mastery rules, spoken vocab matching, Orpheus TTS, curriculum quality audit (0 forbidden terms, balanced MCQs), zero-start dashboard honesty.
  - `tests/auth-register.test.ts` (16) — Roll-ID normalization, school-code gating, NAT rate-limit constants, single-flight lookup deduplication.
  - `tests/teacher-analytics.test.ts` (10) — Cohort KPIs, 7-day PKT at-risk detection, top focus areas, OWASP CWE-1236 formula-safe CSV export, migration `0006` RLS & zero-`speaking_turns` contracts.
  - `tests/placement.test.ts` (12) — `placedStage` unlock bridge (`deriveUnitStatuses` & `buildDynamicStages`), anti-overplacement speech-floor caps, `dev_preview` state, migration `0007` & Cobalt-only contracts.
  - `tests/contextual-onboarding.test.ts` — `computeHasZeroLearningProgress` zero-progress truth, placement-XP regression guard (`liveFluencyXp <= student.fluencyXp`), `sessionStorage`-only tour/quest/sub-guide lifecycle, 18-tour `[data-tour]` registry, non-modal spotlight, and hygiene contracts across all onboarding components.
  - `tests/spoken-feedback-engine.test.ts` (8) — Whole-sentence alignment engine, partial-sentence rejection (`incomplete_sentence`), contraction/number normalization, `requiredPhrase` enforcement, Pakistani EFL pronunciation/stress coaching tips, `word_or_chunk` mode, and Wave 1 hygiene/overlay/audio-cleanup contracts.
  - `tests/slip-feedback-engine.test.ts` — Whole-sentence written slip evaluation (`incomplete_sentence`, `unchanged_slip`, `slip_retained`, `needs_refinement`, contraction/spelling/number normalization), exhaustive 504-card corpus verification with 0% answer leakage, city-neutral scenario hygiene across all 168 lessons, and zero-Cobalt / zero-corpus-import component contracts.
- **Verified Playwright E2E Suite (`npm run test:e2e`, 9 Journeys Passing):**
  - `e2e/school-lab-smoke.spec.ts` — (1) Brand assets, lookup dedupe & Roll-ID signup; (2) Daylight navigation header & universal slide-over drawer; (3) 5-step lesson mastery (phonology-first Step 2 Beat 1 → Beat 2 diagnostic repeat modal) & Topbar XP sync; (4) Speaking Studio & 6-dimension feedback; (5) Shared Lab Mode warning & sign-out wipe; (6) Teacher Analytics portal, filtering & CSV export; (7) Adaptive 3-minute spoken placement & Intermediate (`u4`) unlock; (8) Zero-progress contextual onboarding, non-blocking spotlight tour, sub-beat progressive disclosure & sign-out session-reset guarantee; (9) Vocabulary whole-sentence repetition gate, diagnostic popup coaching on headword-only speech, and in-modal retry mastery (`+5 XP` & `Spoken Verified`).
- **Commands:** `npm run typecheck`, `npm test`, `npm run lint`, `npm run curriculum:validate`, `node scripts/compile-seed.ts --check-only --strict-all`, `npm run build`, `npm run test:e2e`, `npm run db:seed -- --strict-all`.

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
1. Install dependencies: `npm ci`
2. Apply Supabase migrations in strict order (`0001_initial_schema.sql` through `0007_spoken_placement_diagnostic.sql`) via Supabase SQL Editor or CLI.
3. Seed partner school & 24-unit / 168-lesson curriculum (360 vocab, 840 MCQs): paste `supabase/seed.sql` or run `npm run db:seed -- --strict-all`.
4. Verify locally: `npx tsc --noEmit && npm test && npm run lint && npm run build && npm run test:e2e`.
5. Deploy to Vercel with the environment variables above configured for Production & Preview; verify `GET /api/health` returns HTTP `200` with `"status": "ok"`.

---

## M. Operational Next Steps

1. **Apply Migrations `0006` & `0007` in Production Supabase:** Execute both SQL migrations in strict order and promote initial school teacher/coordinator accounts via service-role SQL (`UPDATE public.profiles SET role = 'teacher' WHERE id = '<auth-user-uuid>';`).
2. **Verify Upstash Redis in Production Vercel:** Confirm `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are active so distributed rate limits persist across serverless instances (`GET /api/health` reports `distributedRateLimitConfigured: true`).
3. **Preserve Non-Negotiable Invariants:** Maintain zero exam-board/grade labels, Cobalt strictly for active mic recording & `:focus-visible`, server-only sensitive profile RPCs, and zero raw transcript exposure to teacher roles.
