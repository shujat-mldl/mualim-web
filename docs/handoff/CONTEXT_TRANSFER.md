# SpeakUp by Mualim — Comprehensive Context Transfer

**Document Path (Target Repository Location):** `docs/handoff/CONTEXT_TRANSFER.md`  
**Receiving Environment:** Carbon 4  
**Official Product Name:** SpeakUp by Mualim *(formally renamed from Mualim)*  
**Primary Repository:** `https://github.com/shujat-mldl/mualim-web`  
**Status Date:** December 2026 *(Synced to `origin/main` commit `53a3edd`)*  

> **Source-of-Truth & Provenance Notice:** Every technical claim in this document is grounded in direct inspection of live `main` at commit `53a3edd` (including `fd0a9f8` Rebrand, `b6e09a0` Shared-Lab NAT Hardening, `5fd9600` Playwright E2E Suite, `479dd26` Priority 2A Teacher & Lab Coordinator Analytics Portal, and `53a3edd` Priority 2B Adaptive 3-Minute Spoken Placement Diagnostic), verified by passing `tsc --noEmit`, 12 Node unit test suites (`111/111`), ESLint, `next build`, and 7 Playwright Chromium E2E journeys. No secrets, API keys, or live credentials appear anywhere in this document.

---

## A. Product Overview and Identity

### 1. Official Product Name & Rebranding Mandate
The application has been officially renamed from **Mualim** to **SpeakUp by Mualim**.
- **Primary Brand Identity:** **SpeakUp** (front-and-center product name representing active vocal production, confidence, and upward progress).
- **Parent Attribution:** **by Mualim** (preserves institutional credibility and continuity with the Mualim educational initiative).
- **Official Logo Asset:** Supplied as `Gemini_Generated_Image_fq4yd3fq4yd3fq4y.jpeg` (`2496×1664 px`, `3:2` canvas; lockup bounding box `2185×532 px`, `4.11:1` horizontal aspect ratio). It must be stored in the repository (recommended path: `public/brand/speakup-by-mualim-logo.jpeg` plus transparent PNG/SVG master exports) and adopted across all user-facing touchpoints. **Do not invent an alternative logo.**

### 2. Visual Anatomy of the Official Logo
- **Emblem (Left):** A right-facing human head-and-shoulders silhouette speaking aloud, seamlessly flowing into a stylized layered megaphone/soundwave bell containing three horizontal white speech-bubble dots (`•••`) and accented by three upward-right burst rays. The mark uses a smooth horizontal gradient from **Deep Forest Teal (`#04483C` / `#044C40`)** on the left through **Mid Emerald (`#149868`)** to **Vibrant SpeakUp Emerald (`#20A854` / `#28B064`)** on the right.
- **Wordmark (Right):** Bold, rounded geometric sans-serif **`SpeakUp`** split into two tones: **`Speak`** in **Deep Forest Teal (`#04483C`)** and **`Up`** in **Vibrant SpeakUp Emerald (`#20A854` / `#20AC54`)**.
- **Sub-label (Centered Below):** **`by Mualim`** in **Deep Forest Teal (`#084438`)** (`by` regular/medium weight, `Mualim` bold), flanked by thin horizontal **Sage Hairline (`#70BCA0`)** rules.

### 3. What SpeakUp by Mualim Is
**SpeakUp by Mualim** is a speaking-first, AI-coached English learning web application built specifically for **Pakistani school computer labs** (shared desktop PCs running Chrome/Edge on variable school Wi-Fi with USB/3.5mm headsets). It combines a structured, grade-agnostic 4-stage proficiency curriculum (20 units, 100 five-step lessons, 221 vocabulary items) with real-time voice recording, speech-to-text transcription, AI conversation coaching, neural text-to-speech, and targeted Pakistani L1 (Urdu-to-English) error correction.

### 4. Problem Statement, Vision & Value Proposition
- **The Problem:** Secondary school students in Pakistan often study English for years through rote memorization and silent exam prep, yet struggle to speak fluently, pronounce academic words clearly, or organize spontaneous spoken arguments. Traditional EdTech apps assume personal smartphones, fast home broadband, and silent multiple-choice clicking—failing in shared school computer labs.
- **The Vision:** Make every 30–40 minute school computer lab period a high-output speaking gym where students spend **at least 50% of their active time speaking aloud** (30-minute daily speaking goal), receiving immediate, warm, culturally grounded coaching without fear of classroom embarrassment.
- **Value Proposition:**
  - **Speaking-First Architecture:** Only verified spoken audio (via Whisper speech-to-text) counts toward speaking minutes; passive reading or idle tab time never inflates metrics.
  - **Shared-Lab Hardening:** Built-in Shared Lab Mode with inactivity warnings, automatic sign-out, strict `localStorage`/`sessionStorage`/blob cleanup on logout, and zero cross-student data leakage.
  - **Culturally Grounded Pedagogy:** Authentic Pakistani student scenarios (Lahore, Faisalabad, Multan, Peshawar, Karachi science fairs, school assemblies, community projects), optional toggleable **Nastaliq Urdu glosses** (`Noto Nastaliq Urdu`), and explicit **L1 Urdu-to-English interference traps** (e.g., *"I am having"*, *"discuss about"*, *"return back"*).
  - **Grade-Agnostic Proficiency:** Progress is organized strictly by **Foundation → Developing → Intermediate → Advanced**—never by exam board or school grade labels.

### 5. Target Audience & Learning Philosophy
- **Primary Users:** Pakistani school students (typically ages 13–18) practicing in supervised school computer labs or on home/school browsers.
- **Secondary Stakeholders (Implemented):** School teachers and computer-lab coordinators monitoring same-school cohort speaking minutes, 7-day PKT activity, top coaching focus areas, stage distribution, and formula-safe CSV exports via `/teacher`.
- **Guiding Principles:**
  1. **Active Production Over Passive Consumption:** Every lesson requires real spoken production before completion.
  2. **Mastery Gates with Honest Visual Feedback:** Unmet criteria or failed scores show crisp **Crimson Red** (`#991B1B` / `#B91C1C`) with clear recovery actions (*Retry Missed Questions*, *Try Again*) rather than falsely greenwashing partial work.
  3. **Respectful Bilingual Scaffolding:** Urdu glosses clarify meaning without replacing English production; students can hide Urdu once confident.
  4. **Lab-Grade Reliability:** Graceful failover across Groq LLM models, TTS fallback to browser Web Speech, and zero orphaned audio streams or memory leaks.

---

## B. Product History and Evolution

### 1. From Mualim to SpeakUp by Mualim
- **Phase 1 Prototype (`docs/reference/mualim_speaking_first_english_learning_platform_phase_1_prototype.html`):** Started as an interactive HTML prototype under the working name **Mualim**, validating the 5-step lesson flow, Speaking Studio split-pane layout, teal/slate visual language, and shared-lab guardrails.
- **Production Next.js Application (`mualim-web`, Milestones 1–9B):** Evolved into a full-stack Next.js 16 + React 19 + Supabase + Groq production application deployed live on Vercel (`shujat-mldl/mualim-web`) backed by Supabase (`ap-south-1`, Mumbai).
- **Official Rebrand (Current Handoff):** Formally renamed **SpeakUp by Mualim** with a dedicated megaphone/speech-bubble brand mark and two-tone forest-teal/emerald identity to clearly communicate its speaking-first mission while retaining the **by Mualim** umbrella.

### 2. Milestone Progression & Key Architectural Decisions
| Milestone | Verified Scope & Decisions | Status |
| :--- | :--- | :--- |
| **Milestone 1** | Core Next.js 16 App Router shell, design tokens (`globals.css`), `AppShell` / `Sidebar` / `Topbar` / `SharedLabGuard`, `/login` with school code verification, initial Supabase schema (`0001`–`0002`). | **Implemented** (verified in repo zip) |
| **Milestone 2** | Triggers, server-only `award_fluency_xp` RPC, `protect_profile_sensitive_columns()` trigger (`0003`), Dashboard, Learning Path, Unit Overview, 5-Step Lesson Workspace, Extra Writing & Grammar + Vocabulary Labs. | **Implemented** (verified in repo zip) |
| **Milestone 3A–3B** | Live Groq Whisper transcription (`whisper-large-v3-turbo`), Speaking Studio AI Coach (`/api/speaking/session`, `transcribe`, `turn`, `feedback`, `retry`), 6-dimension rubric, 4-step Coaching Retry cards, live Writing evaluation. | **Implemented** (verified in repo zip) |
| **Milestone 4** | Production hardening: fail-closed auth middleware (`src/proxy.ts`), Upstash Redis distributed rate limiting with in-memory failover, `/api/health`, security headers (`next.config.ts`), `tests/domain.test.ts`, `tests/speaking.test.ts`, `tests/hardening.test.ts`. | **Implemented** (verified in repo zip) |
| **Post-M4 Hotfix** | Switched default Groq LLM from `llama-3.3-70b-versatile` (Enterprise-only Aug 2026) to `openai/gpt-oss-120b`; added `0004_role_grants.sql`. | **Implemented** (verified via CLI logs) |
| **Milestone 5** | Real mic + Whisper verification in Vocabulary Lab (`matchSpokenVocabularyWord`) & Step 3 Guided Countdown; `POST /api/practice/generate-drill`; live Topbar XP sync; `autoComplete="off"` in Shared Lab Mode. | **Implemented** (verified via CLI logs, commit `436cbcb`) |
| **Milestone 6A–6B** | Rich `LessonContent` schema (`scenario`, `spotTheSlip`, `keyRules`, `l1Traps`, `modelDialogue`, `pronunciationFocus`, `shadowLines`, `speakingFrame`, `writingChecklist`), `playDialogueSequence`, `Hide/Show Urdu` toggle, curriculum generator & compiler scripts. | **Implemented** (verified via CLI logs, commits `818d7d8`, `58c53c7`, `c7ce162`) |
| **Milestone 7A** | `POST /api/speech/tts` (Groq `canopylabs/orpheus-v1-english` + 40-entry client LRU cache + Web Speech fallback), `withGroqLlmFailover` (`gpt-oss-120b` → `gpt-oss-20b`), `0005_daily_streak_rpc.sql` (PKT `Asia/Karachi` `record_daily_streak`), in-memory `Play My Voice` / `Play My Retry`. | **Implemented** (verified via CLI logs, commit `02bf55a`) |
| **Milestone 8A + Polish** | `src/lib/curriculum/mastery-rules.ts` (7 pure evaluators), `MasteryCriteriaBar`, strict mastery gates across Steps 1–4, zero-start Dashboard honesty, strict Crimson Red failed states, stage-scoped Learning Path Unit Strip. | **Implemented** (verified via CLI logs, commits `7070971`, `0142006`) |
| **Milestone 9A–9B** | Full 20-unit / 100-lesson / 221-vocab curriculum (`u1.json`–`u20.json`) + quality audit polish (500 balanced MCQs, 500 dialogue turns, 200 unique L1 traps, 300 IPA items, 0 forbidden terms) + `scripts/push-seed-supabase.ts`. | **Implemented** (verified in `curriculum-review.zip` + CLI logs, commit `dfffeaf`) |
| **Student Self-Signup** | `src/lib/auth/student-identifier.ts` (`normalizeStudentLoginEmail`), `POST /api/auth/register` (school-code-gated, `email_confirm: true`), `Sign In \| Create Account` tabs on `/login`, Roll ID + email login (82/82 tests passing). | **Implemented** (verified via CLI logs, commit `4aea0a8`) |
| **Priority 0 — Rebrand & NAT Hardening** | Vercel Mumbai `bom1` + `React.cache()` + `(student)/loading.tsx`; Midnight Navy Chrome UI Facelift (`#0B1220` sidebar + `#FFFFFF` brand containers); full **SpeakUp by Mualim** Rebrand (`fd0a9f8`); Shared School-Lab NAT rate-limit increase (`verify-school` 250/15m, `register` 150/15m + single-flight/`onBlur` dedupe, `b6e09a0`). | **Implemented** (verified on `main`, commits `fd0a9f8`, `b6e09a0`) |
| **Priority 1 — Playwright E2E Smoke Suite** | Hermetic Playwright Chromium E2E suite (`e2e/school-lab-smoke.spec.ts`), mobile topbar drawer fix, and synced handoff docs. | **Implemented** (verified on `main`, commit `5fd9600`) |
| **Priority 2A — Teacher & Lab Coordinator Portal** | Migration `0006_teacher_role_and_school_analytics.sql` (`profiles.role`, `get_my_teacher_school_id()` non-recursive RLS, zero `speaking_turns` access), `/teacher` portal (`TeacherAnalyticsClient.tsx`), pure cohort analytics & OWASP CWE-1236 formula-safe CSV export (`src/lib/teacher/analytics.ts`), role-aware routing, `tests/teacher-analytics.test.ts`, and E2E Journey 6. | **Implemented** (verified on `main`, commit `479dd26`) |
| **Priority 2B — Adaptive 3-Min Spoken Placement** | Migration `0007_spoken_placement_diagnostic.sql` (`placed_stage`, `placement_completed_at`, 8-column sensitive trigger guard, idempotent monotonic `complete_spoken_placement` RPC), hybrid 60% LLM + 40% deterministic speech-floor evaluator (`src/lib/placement/evaluator.ts`), `POST /api/placement/evaluate` & `/api/placement/skip`, Dashboard `PlacementInviteBanner`, `/placement` 3-prompt voice studio, `placedStage` unlock bridge across `deriveUnitStatuses` & `buildDynamicStages`, `tests/placement.test.ts`, and E2E Journey 7 (111/111 unit tests, 7/7 E2E passing). | **Implemented** (verified on `main`, commit `53a3edd`) |

### 3. Abandoned or Explicitly Forbidden Concepts
- **Zero Exam-Board or Grade-Level Labels:** Never introduce exam-board acronyms, external framework codes, or school grade numbers anywhere in UI copy, curriculum JSON, prompts, SQL comments, tests, or metadata.
- **No Client-Side Sensitive Profile Mutation:** Early prototype patterns that updated XP or stage directly from client state are permanently replaced by server-only `SECURITY DEFINER` RPCs (`award_fluency_xp`, `record_daily_streak`, `complete_spoken_placement`) plus the `protect_profile_sensitive_columns()` database trigger guarding all 8 sensitive columns.
- **No `llama-3.3-70b-versatile` Default:** Deprecated due to Groq Enterprise-tier gating; use `openai/gpt-oss-120b` with automatic failover to `openai/gpt-oss-20b`.
- **No Unverified "Mualim" Primary Branding:** Legacy `Mualim` text strings and the old 32×32 teal SVG icon in `BrandLogo.tsx` must be replaced with **SpeakUp by Mualim** and the supplied official logo.

---

## C. Features and Functional Requirements

### 1. School-Gated Authentication, Self-Signup & Shared Lab Mode
- **Purpose:** Allow students in Pakistani school computer labs to sign in (using school email or Roll ID) or self-register under a verified partner school code (e.g., `LHR-094`) while protecting shared workstations.
- **User Workflow:** Enter School Code → `POST /api/auth/verify-school` resolves school name & `shared_lab_timeout_sec` → choose `Sign In` (email or Roll ID normalized via `normalizeStudentLoginEmail`) or `Create Account` (`POST /api/auth/register`) → toggle `Shared Lab Mode` → redirect to `/dashboard`.
- **UI Components:** `src/app/(auth)/login/page.tsx`, `src/components/layout/SharedLabGuard.tsx`.
- **Backend Dependencies:** Supabase Auth, `schools` table, `profiles` auto-provisioning trigger (`handle_new_user`), `/api/auth/verify-school`, `/api/auth/register`, `src/proxy.ts`.
- **Validation & Error Handling:** Zod validation on school code & signup payload; IP-based rate limiting; crisp inline error banners.
- **Status:** **Implemented** (Sign-In, Self-Signup, Roll-ID auth, and Shared-Lab NAT rate-limit hardening `250/15m` verify-school & `150/15m` register + single-flight `onBlur` dedupe all verified on `main` in commits `4aea0a8` and `b6e09a0`).

### 2. Student Dashboard (`/dashboard`)
- **Purpose:** Daily command center showing active unit/lesson continuation, speaking goal progress, weekly speaking chart, competencies, and pending coaching retries.
- **UI Components:** `HeroLessonCard`, `SpeakingGoalRing`, `StageProgressBar`, `SpeakingWarmUpCard`, `AssignmentsRetriesCard`, `CompetenciesCard`, `WeeklySpeakingChart`.
- **Backend Dependencies:** `src/lib/dashboard/loader.ts` reading `profiles`, `units`, `lessons`, `lesson_progress`, `speaking_sessions`, `coaching_cards`.
- **Status:** **Implemented** (zero-start honest metrics verified in commit `0142006`).

### 3. Unified 4-Stage Learning Path & Unit Overview (`/learning-path`, `/units/[unitId]`)
- **Purpose:** Displays all 20 units across 4 proficiency stages (**Foundation** `u1, u9–u12`, **Developing** `u2–u3, u13–u15`, **Intermediate** `u4–u6, u16–u17`, **Advanced** `u7–u8, u18–u20`) with stage filters, mastery progress, vocabulary preview, and 5-lesson unit breakdown.
- **Curriculum Scale (Verified in `curriculum-review.zip`):**
  - **20 Units**, **100 Lessons** (5 per unit: standard, roleplay, checkpoint), **221 Vocabulary items** (11–12 per unit).
  - **500 Balanced Grammar MCQs** (167 A / 167 B / 166 C), **500 Model Dialogue turns** with verbatim highlights & Nastaliq Urdu, **200 Unique L1 Urdu-to-English Traps**, **300 IPA Pronunciation items**.
- **UI Components:** `LearningPathClient.tsx`, `UnitOverviewClient.tsx`.
- **Status:** **Implemented**.

### 4. Five-Step Lesson Workspace (`/lessons/[lessonId]`)
- **Purpose:** Structured, speaking-first lesson delivery with strict per-step mastery gates.
- **Workflow & Mastery Rules (`src/lib/curriculum/mastery-rules.ts`):**
  1. **Step 1 — Quick Warm-Up (`QuickWarmUp.tsx`):** Audio warm-up prompt + `Spot the Slip` interactive Pakistani L1 error check; requires real spoken response (`≥5s` and `≥8 words`) + Spot the Slip completion.
  2. **Step 2 — Concept & Examples (`ConceptExamples.tsx`):** Scenario context, key rules, L1 Urdu-to-English traps, Model Dialogue with `Play Full Dialogue` (`playDialogueSequence`) and `Hide/Show Urdu` toggle, IPA pronunciation focus; requires `≥2` audio listens (with explicit *No Speakers Available* fallback).
  3. **Step 3 — Guided Speaking (`GuidedCountdown.tsx`):** Structured speaking frame, shadow lines, real microphone recording + Whisper verification + `Play My Voice`; requires `≥12s`, `≥20 words`, and `≥1` target keyword.
  4. **Step 4 — Grammar & Writing (`GrammarWritingTabs.tsx`):** 5-question MCQ quiz (`≥80%` required, with `Retry Missed Questions` mode and strict Crimson Red failed states) + AI-evaluated Writing Lab (`40–120 words`, `≥2` target keywords, score `≥70%`, autosaved draft keyed by `lessonId`).
  5. **Step 5 — Lesson Summary & Handoff (`LessonSummaryHandoff.tsx`):** Mastery recap, XP award confirmation, and direct handoff to Speaking Studio or next lesson.
- **Status:** **Implemented**.

### 5. AI Speaking Studio (`/speaking-studio`)
- **Purpose:** Full-bleed, real-time multi-turn voice conversation with the AI Speaking Coach.
- **Workflow:** Pre-flight `MicCheckModal` (mic permission + speaker test) → `POST /api/speaking/session` creates session & opening AI turn → Student records via click-to-talk or push-to-talk (optional Space shortcut) → `POST /api/speaking/transcribe` (Groq Whisper `whisper-large-v3-turbo`) computes verified active speech seconds → `POST /api/speaking/turn` (Groq LLM `openai/gpt-oss-120b` → `gpt-oss-20b` failover) returns coach reply, inline tip, next hints, and atomic XP → `POST /api/speech/tts` speaks reply aloud → End Session triggers `POST /api/speaking/feedback` and routes to `/feedback/[sessionId]`.
- **UI Components:** `SpeakingStudioClient`, `StudioContextRail`, `TranscriptFeed`, `RecordingDock`, `MicCheckModal`.
- **Status:** **Implemented**.

### 6. Speaking Feedback & Coaching Retries (`/feedback/[sessionId]`)
- **Purpose:** Delivers a 6-dimension speaking rubric (*Grammar Accuracy*, *Clear Pronunciation*, *Sentence Structure*, *Vocabulary Choice*, *Fluency & Pacing*, *Staying on Topic*) plus 1–2 topic-aware 4-step **Coaching Retry Cards** (Original → Mistake → Explanation → Improved Target) where students record a corrected retry (`POST /api/speaking/retry`) for bonus Fluency XP.
- **UI Components:** `SpeakingFeedbackClient.tsx`, `CoachingRetryCard.tsx`.
- **Status:** **Implemented**.

### 7. Extra Skill Practice Hubs (`/practice/writing-grammar`, `/practice/vocabulary`)
- **Purpose:** Standalone practice outside the 5-step lesson sequence.
  - **Writing & Grammar Lab (`WritingGrammarLabClient.tsx`):** Unit-scoped writing evaluation (`source_type: 'extra_hub'`, isolated from lesson drafts) + AI-generated grammar drills (`POST /api/practice/generate-drill`).
  - **Vocabulary Lab (`VocabularyLabClient.tsx`):** Unit vocabulary cards with IPA, Nastaliq Urdu, example sentence, neural TTS playback, and real mic + Whisper spoken pronunciation verification (`matchSpokenVocabularyWord`) persisted to `vocab_progress`.
- **Status:** **Implemented**.

### 8. Progress Analytics (`/progress`)
- **Purpose:** Student-facing summary of Fluency XP, PKT daily streak, completed lessons, active speaking minutes, and per-unit completion breakdown (`ProgressUnitList.tsx`).
- **Status:** **Implemented**.

### 9. Teacher & Lab Coordinator Analytics Portal (`/teacher`)
- **Purpose:** Gives verified school English teachers and computer-lab coordinators a read-only, school-scoped view of student speaking minutes (7-day PKT & total), active learner rates, at-risk learners (`0 min` in 7 days), top coaching focus areas, proficiency stage distribution, cohort/search filtering, and OWASP CWE-1236 formula-safe RFC-4180 CSV export.
- **Privacy & Security Invariants:** Enforced via `0006_teacher_role_and_school_analytics.sql` (`profiles.role`, non-recursive `get_my_teacher_school_id()` `FOR SELECT` RLS policies). `speaking_turns` intentionally has **zero** teacher SELECT policy so raw student conversation transcripts remain private.
- **UI & Server Modules:** `src/app/(student)/teacher/page.tsx`, `src/components/features/teacher/TeacherAnalyticsClient.tsx`, `src/lib/teacher/analytics.ts`, `src/lib/teacher/loader.ts`.
- **Status:** **Implemented** (commit `479dd26`).

### 10. Adaptive 3-Minute Spoken Placement Diagnostic (`/placement`)
- **Purpose:** Optional first-login 3-prompt voice check (`+30 Fluency XP`) allowing confident learners to place directly into **Developing** (`u2`, Unit 6) or **Intermediate** (`u4`, Unit 11) while keeping **Advanced** earned through Intermediate mastery and allowing hesitant or silent-PC learners to skip straight to **Foundation** Unit 1 (`u1`).
- **Hybrid Anti-Overplacement Evaluator:** `src/lib/placement/evaluator.ts` blends 60% Groq LLM subscores (`withGroqLlmFailover`) with 40% deterministic speech-output subscores and enforces hard verified-duration, word-count, unique-vocabulary, and prompt-completion floors before persisting via server-only idempotent monotonic RPC `complete_spoken_placement` (`0007_spoken_placement_diagnostic.sql`).
- **UI & API Modules:** `PlacementInviteBanner.tsx` (Dashboard), `src/app/(student)/placement/page.tsx`, `PlacementDiagnosticClient.tsx`, `POST /api/placement/evaluate`, `POST /api/placement/skip`.
- **Status:** **Implemented** (commit `53a3edd`).

### 11. Planned / Intentionally Excluded Features
- **Teacher / Lab Coordinator Analytics Portal:** **Implemented on `main`** (`479dd26`).
- **Automated Spoken Placement Diagnostic:** **Implemented on `main`** (`53a3edd`).
- **Persistent Cloud Audio Storage / Teacher Audio Playback:** **Intentionally Excluded** — student voice recordings remain in-memory `Blob` URLs revoked on unmount/sign-out for student privacy and zero storage cost.
- **Multi-School District Super-Admin Tooling:** **Planned / Future** — school onboarding and teacher role promotion currently run via Supabase SQL Editor (`UPDATE public.profiles SET role = 'teacher' ...`).

---

## D. User Roles and Permissions

| Role | Current Implementation Status | Capabilities & Access Boundaries |
| :--- | :--- | :--- |
| **Unauthenticated Visitor** | **Implemented** | Can access `/login`, `POST /api/auth/verify-school`, `POST /api/auth/register`, and `GET /api/health`. All `(student)/*` routes redirect to `/login` via `src/proxy.ts`. |
| **Authenticated Student** | **Implemented** | Full read access to `units` and `lessons`; read access to own `schools` row; read/write access strictly to own `profiles` (UI prefs only—protected columns blocked by trigger), `lesson_progress`, `speaking_sessions`, `speaking_turns`, `coaching_cards`, `vocab_progress`, `writing_submissions`. Cannot invoke `award_fluency_xp` or `record_daily_streak` directly from browser. |
| **Server / Service Role** | **Implemented** | Server-only Next.js Route Handlers & Server Actions using `SUPABASE_SERVICE_ROLE_KEY`. Authorized to execute `verify-school`, `register`, `award_fluency_xp`, `record_daily_streak`, and `complete_spoken_placement`. |
| **Teacher / Lab Coordinator** | **Implemented** | Promoted via service-role SQL (`profiles.role IN ('teacher', 'coordinator')`). Automatically routed to `/teacher`; read-only `FOR SELECT` RLS access scoped strictly to own `school_id` via `get_my_teacher_school_id()` across `profiles`, `lesson_progress`, `speaking_sessions`, `coaching_cards`, `vocab_progress`, and `writing_submissions`. Zero access to `speaking_turns` and zero write privileges on student records. |

---

## E. User Journeys

### 1. Lab Onboarding & Sign-In Flow
```mermaid
flowchart TD
    A["Open SpeakUp by Mualim (/login)"] --> B["Enter School Code (e.g., LHR-094)"]
    B --> C["POST /api/auth/verify-school"]
    C -- "Invalid / Rate Limited" --> D["Show Inline Error Banner"]
    C -- "Valid School" --> E{"Existing Account?"}
    E -- "Yes (Sign In)" --> F["Enter Email or Roll ID + Password"]
    E -- "No (Create Account)" --> G["Enter Name, Cohort, Roll ID/Email, Password"]
    G --> H["POST /api/auth/register"]
    H --> I["Auto-Sign-In + Provision Profile"]
    F --> J["Supabase Auth Sign-In"]
    I --> K["Enable Shared Lab Mode (Default On)"]
    J --> K
    K --> L["Redirect to /dashboard"]
```

### 2. Core 5-Step Lesson & Speaking Studio Loop
```mermaid
flowchart LR
    D["Dashboard (/dashboard)"] --> U["Unit Overview (/units/[unitId])"]
    U --> S1["Step 1: Warm-Up + Spot the Slip"]
    S1 --> S2["Step 2: Concept, L1 Traps & Model Dialogue"]
    S2 --> S3["Step 3: Guided Speaking (Mic + Whisper)"]
    S3 --> S4["Step 4: Grammar MCQ (>=80%) & AI Writing (>=70%)"]
    S4 --> S5["Step 5: Mastery Summary & XP"]
    S5 --> SS["Speaking Studio (/speaking-studio)"]
    SS --> FB["Speaking Feedback & Retries (/feedback/[sessionId])"]
    FB --> D
```

### 3. Shared Lab Sign-Out & Cleanup Flow
```mermaid
flowchart TD
    A["Idle Warning (timeout - 120s) OR Click Sign Out"] --> B["Dispatch mualim:signout CustomEvent"]
    B --> C["Stop Active MediaRecorder & Mic Tracks"]
    B --> D["Cancel TTS & Revoke Audio Blob URLs"]
    B --> E["Clear localStorage & sessionStorage Keys"]
    C --> F["Supabase auth.signOut()"]
    D --> F
    E --> F
    F --> G["Redirect to /login (Clean Workstation)"]
```

---

## F. Current Development Status (Honest Audit)

| Area | Status | Evidence & Notes |
| :--- | :--- | :--- |
| **Core Web App (Next.js 16 + React 19)** | **Implemented** | Verified live on Vercel + Milestone 4 repo zip + Milestones 5–9B CLI logs. |
| **Database Schema, RLS, Triggers, RPCs** | **Implemented** | Migrations `0001`–`0007` verified on `main` (including `0006` teacher role/RLS & `0007` spoken placement columns, 8-column sensitive trigger, and `complete_spoken_placement` RPC). |
| **20-Unit / 100-Lesson Curriculum** | **Implemented** | All 20 JSON files (`u1.json`–`u20.json`) validated with `0` schema errors and `0` forbidden terms. |
| **AI Pipeline (Whisper, GPT-OSS, Orpheus TTS)** | **Implemented** | Whisper STT, `openai/gpt-oss-120b` → `20b` failover (incl. `/api/placement/evaluate`), and Orpheus TTS verified on `main`. |
| **Student Self-Signup & Roll ID Auth** | **Implemented** | Verified on `main` (`4aea0a8`). |
| **Rebrand to SpeakUp by Mualim** | **Implemented** | Completed in commit `fd0a9f8`: official assets in `public/brand/` & `src/app/`, `BrandLogo.tsx`, `layout.tsx`, `Sidebar.tsx`, `/login`, error/loading pages, Speaking Studio, all Groq prompts, `recorder.ts`, Unit 20 capstone, and WCAG AA brand tokens. |
| **Shared-Lab NAT Rate-Limit Fix** | **Implemented** | Completed in commit `b6e09a0`: `verify-school` 250/15m, `register` 150/15m, `shouldSkipBlurSchoolVerify`, and single-flight `inFlightVerifyRef` promise sharing on `/login`. |
| **Vercel `bom1` Region & `React.cache()` Perf** | **Implemented** | Verified in `vercel.json` (`bom1`), `React.cache()` across auth/curriculum/progress/dashboard loaders, and `src/app/(student)/loading.tsx`. |
| **Midnight Navy Chrome UI Facelift** | **Implemented** | Verified in `globals.css` (`--navy-950: #0B1220`) harmonized with `.brand-surface-pill` / `.brand-surface-mark` `#FFFFFF` containers (`fd0a9f8`). |
| **Playwright Chromium E2E Smoke Suite** | **Implemented** | 7 hermetic school-lab E2E journeys in `e2e/school-lab-smoke.spec.ts` (`5fd9600`, extended in `479dd26` & `53a3edd`). |
| **Teacher & Lab Coordinator Portal** | **Implemented** | Completed in commit `479dd26` (`/teacher`, school-scoped read-only RLS, CWE-1236 formula-safe CSV export, `tests/teacher-analytics.test.ts`). |
| **Adaptive 3-Min Spoken Placement** | **Implemented** | Completed in commit `53a3edd` (`/placement`, `/api/placement/evaluate` & `skip`, hybrid speech-floor evaluator, `placedStage` unlock bridge, `tests/placement.test.ts`). |

---

## G. Development Decisions and Non-Negotiable Constraints

1. **Zero Exam-Board / Grade Terminology:** Never expose exam-board acronyms, external framework codes, or school grade numbers anywhere in UI, prompts, SQL comments, tests, or curriculum.
2. **Strict Semantic Color Discipline:** Cobalt (`#1D4ED8`) is **exclusively** reserved for active microphone recording states and keyboard `:focus-visible` outlines. Failed/unmet mastery states must strictly use Crimson Red (`#991B1B` / `#B91C1C`). Never place white body/button text directly on `#20A854`.
3. **Server-Only Sensitive Mutations:** All 8 sensitive `profiles` columns (`fluency_xp`, `streak_days`, `last_active_date_pkt`, `school_id`, `current_stage`, `role`, `placed_stage`, `placement_completed_at`) are protected by `protect_profile_sensitive_columns()` and updated strictly via `service_role` RPCs (`award_fluency_xp`, `record_daily_streak`, `complete_spoken_placement`).
4. **Fail-Closed Production Auth:** If Supabase env vars are missing in `production`, middleware and API routes fail closed (never falling back to dev-preview mode).
5. **Deterministic Hardware & Memory Cleanup:** Every mic stream, `AudioContext`, Web Speech utterance, and `URL.createObjectURL` audio blob must be deterministically released on component unmount and on the sign-out event.
6. **PKT Timezone for Streaks:** Daily streaks are computed strictly in Pakistan Standard Time (`Asia/Karachi`, UTC+5) inside PostgreSQL (`record_daily_streak`).
7. **Zero Secrets in Source or Docs:** Only environment variable names appear in documentation or code; never commit `.env.local` or hardcode keys.

---

## H. Completed Milestones & Remaining Operational Priorities

### Completed on `origin/main` (Commits `fd0a9f8` → `53a3edd`)
1. **Complete Rebrand to SpeakUp by Mualim (`fd0a9f8`):** Official logo assets, WCAG AA brand tokens, Midnight Navy chrome with crisp white logo containers, and updated UI/AI prompts.
2. **Shared School-Lab NAT Rate-Limit & Lookup Deduplication (`b6e09a0`):** Raised limits (`250/15m` verify-school, `150/15m` register) with `shouldSkipBlurSchoolVerify` and single-flight promise sharing.
3. **Hermetic Playwright E2E Smoke Suite (`5fd9600`, extended in `479dd26` & `53a3edd`):** 7 automated Chromium journeys covering auth/signup, responsive shell, 5-step lesson mastery, Speaking Studio + Feedback, Shared Lab sign-out wipe, Teacher Analytics + CSV export, and Spoken Placement + Intermediate unlock.
4. **Teacher & Lab Coordinator Analytics Portal (`479dd26`):** School-scoped read-only cohort KPIs, focus areas, stage distribution, filtering, and CWE-1236 formula-safe CSV export.
5. **Adaptive 3-Minute Spoken Placement Diagnostic (`53a3edd`):** Optional 3-prompt voice check with hybrid LLM + deterministic speech-floor anti-overplacement protection and `placedStage` unlock bridge.

### Remaining Production Operations & Future Roadmap
6. **Apply Migrations `0006` & `0007` + Verify Upstash Redis in Production:** Run `0006_teacher_role_and_school_analytics.sql` and `0007_spoken_placement_diagnostic.sql` against production Supabase, promote initial school teacher accounts via SQL Editor, and confirm Upstash Redis env vars are active in Vercel.
7. **Future Multi-School District Super-Admin Tooling:** Self-service school onboarding and teacher role management UI (currently handled cleanly via service-role SQL).

---

## I. Instructions for Carbon 4

1. **Read the Handoff Package in Order:**
   1. `CONTEXT_TRANSFER.md` (this file — product vision, history, status, priorities)
   2. `DESIGN_SYSTEM_AND_BRANDING.md` (official **SpeakUp by Mualim** logo, colors, rebranding checklist)
   3. `SOFTWARE_ENGINEERING_SPECIFICATION.md` (architecture, DB, APIs, security, testing)
   4. `UI_UX_DESIGN_SPECIFICATION.md` (layout, components, screen-by-screen audit)
2. **Audit Live `main` Before Editing:** Run `git log -n 15 --oneline` and `npm test` + `npm run build` in `mualim-web` to establish the exact live commit baseline and confirm the status of the 3 unverified late-session items.
3. **Preserve Internal Storage/Event Keys During Rebrand (or Migrate Safely):** Internal keys like `mualim:rl:*` (Redis), `mualim:signout` / `mualim:fluency-xp-update` (DOM events), `mualim_draft_lesson_*` (`localStorage`), and CSS class `.mualim-card` do not need to break backwards compatibility in a single risky rename—prioritize all **user-facing** branding touchpoints first, then refactor internal identifiers cleanly with tests.
4. **Never Violate the Non-Negotiable Constraints:** Keep Cobalt (`#1D4ED8`) strictly for mic recording & focus rings, keep exam-board/grade strings at zero, keep all AI calls server-side, and keep all XP/streak mutations inside server-only RPCs.
