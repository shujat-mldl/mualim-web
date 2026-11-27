# Milestone 2 Prompt for Antigravity CLI (Gemini)

Save this file in `mualim-web/docs/MILESTONE_2_PROMPT.md` (or paste directly into `agy` inside `mualim-web/`).

---

```text
You are my senior staff full-stack TypeScript engineer continuing development of **Mualim** (`mualim-web`), a speaking-first English learning platform built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4) + Supabase (Auth, PostgreSQL with RLS) + Groq** designed to scale reliably to **thousands of concurrent students in Pakistani school computer labs**.

Before writing any code, inspect:
- `docs/CONTEXT_TRANSFER.md`
- `docs/ARCHITECTURE_AND_SETUP.md`
- `docs/reference/mualim_speaking_first_english_learning_platform_phase_1_prototype.html`
- The existing Milestone 1 implementation in `src/` and `supabase/migrations/`.

Create and work on a dedicated feature branch:
`git checkout -b feat/milestone-2-curriculum-lessons-progress`

Execute Milestone 2 in the following order, adhering strictly to production software engineering best practices (type safety, security, scalability, accessibility, and zero regressions to Milestone 1).

---

### PART 1 — Security, Scalability & Database Hardening

1. **Fail-Closed Production Auth Guard:**
   - In `src/lib/supabase/middleware.ts` and `src/app/(auth)/login/page.tsx`, restrict the missing-env-var local preview bypass strictly to `process.env.NODE_ENV !== 'production'`.
   - In production, if `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing, fail closed with a clear server error (never allow unauthenticated access to `/dashboard` or student routes).

2. **Database Migration `supabase/migrations/0003_triggers_rpcs_indexes.sql`:**
   - **Auto-Provision Profile Trigger:** Create an `AFTER INSERT ON auth.users` trigger (`SECURITY DEFINER`, `SET search_path = public`) that inserts a `public.profiles` row when a student account is provisioned (reading `school_id`, `full_name`, and `cohort_label` from `raw_user_meta_data` when present).
   - **Atomic XP & Progress RPCs (Anti-Race / Anti-Tamper):**
     - `public.award_fluency_xp(p_amount integer, p_reason text)` (`SECURITY DEFINER`, uses `auth.uid()`, validates `p_amount BETWEEN 1 AND 100`) so concurrent tab/device writes never drop Fluency XP updates.
   - **High-Scale Indexes (for thousands of students):**
     - `idx_lesson_progress_user_updated ON public.lesson_progress (user_id, updated_at DESC)`
     - `idx_speaking_sessions_user_completed ON public.speaking_sessions (user_id, completed_at DESC) WHERE status = 'completed'`
     - `idx_writing_submissions_user_source_updated ON public.writing_submissions (user_id, source_type, updated_at DESC)`
     - `idx_vocab_progress_user_practiced ON public.vocab_progress (user_id) WHERE practiced = true`

3. **Idempotent Curriculum Seed (`supabase/seed.sql`):**
   - Write an idempotent SQL seed (`ON CONFLICT (...) DO UPDATE`) populating:
     - Partner school `LHR-094` (`Model Secondary School, Lahore`, `shared_lab_timeout_sec = 600`).
     - All **8 unified, grade-agnostic proficiency units** (`u1`–`u8`: `Foundation` → `Developing` → `Intermediate` → `Advanced`), with zero exam-board (`NCP`, `IGCSE`, `CEFR`, `SLO`) or grade-number references.
     - Distinct 5-step lesson JSON payloads in `public.lessons` for all unlocked units — including genuinely distinct content for **`u4-l1`** (Key Words & Stress), **`u4-l2`** (Telling a Story About a Place You Visited), and **`u4-l3`** (Describing How Things Were Built — Active & Passive), matching the reference prototype.

---

### PART 2 — Scalable Data Access, Caching & Server Actions

1. **Cached Static Curriculum Layer (`src/lib/curriculum/queries.ts`):**
   - Separate static curriculum reads (`units`, `lessons`) from per-student progress reads so thousands of concurrent students do not hammer PostgreSQL with repeated identical reads.
   - Use Next.js `unstable_cache` (keyed cleanly with `revalidate: 3600` and tag `'curriculum'`) for `getAllUnitsWithLessons()`, `getUnitById(unitId)`, and `getLessonById(lessonId)`, falling back to a typed static seed module (`src/lib/curriculum/fallback-data.ts`) ONLY when `!isSupabaseServerConfigured() && process.env.NODE_ENV !== 'production'`.
   - Keep all student-specific queries (`lesson_progress`, `speaking_sessions`, `vocab_progress`, `writing_submissions`) strictly uncached and scoped to the authenticated user via RLS.

2. **Pure Domain Helpers (`src/lib/curriculum/progress-logic.ts`):**
   - Extract pure, unit-testable functions matching the approved prototype semantics:
     - `getLessonStatus(lesson, completedSteps)` → `'completed'` if `completedSteps.length >= 5`, `'active'` if `> 0`, else `'upcoming'`.
     - `getUnitProgressPct(unit, progressByLessonId)` → aggregates strictly across the unit's lessons.
     - `isStep4Complete(grammarChecked, writingEvaluated)` → requires **both** tabs.
     - `isLessonMilestoneEligible(completedSteps)` → requires Steps `0, 1, 2, 3` complete.
     - `getWordCountStatus(wordCount)` → `'below'` (`<40`), `'in_range'` (`40–120`), `'above'` (`>120`).

3. **Zod-Validated Server Actions (`src/lib/progress/actions.ts`):**
   - Implement server-validated mutations (verifying `supabase.auth.getUser()`, validating inputs with Zod, calling `revalidatePath` sparingly):
     - `recordLessonStepAction({ lessonId, stepIndex, warmupDone?, guidedSpeakingDone? })`
     - `submitLessonGrammarAction({ lessonId, answers })` (server-side grading against `lessons.content_json` — never trust client-submitted scores!)
     - `saveWritingDraftAction({ unitId, lessonId?, sourceType, draftText })`
     - `toggleVocabProgressAction({ unitId, word, practiced, pronunciationVerified? })`
   - Ensure `sourceType: 'extra_hub'` writes strictly to `writing_submissions` and NEVER mutates `lesson_progress` or the student's active unit.

4. **Groq Writing Evaluation Route Handler (`src/app/api/writing/evaluate/route.ts`):**
   - Authenticate via Supabase server client (`401` if unauthenticated when Supabase is configured).
   - Validate request body with `writingEvaluateRequestSchema` from `src/lib/groq/schemas.ts`.
   - Add a lightweight per-user rate limit guard (e.g., max 20 writing evaluations per 15 minutes; return `429` with a friendly retry message).
   - Call Groq Llama (`llama-3.3-70b-versatile`) via `withGroqResilience()` + `buildWritingEvaluateSystemPrompt()` with `response_format: { type: 'json_object' }`, validate output with `writingEvaluateResponseSchema`, persist feedback to `writing_submissions` / `lesson_progress`, and return structured JSON.
   - Handle timeouts/network errors gracefully without losing the student's draft.

---

### PART 3 — Build Milestone 2 Student Screens (Exact Prototype UX Parity)

Follow `docs/CONTEXT_TRANSFER.md` and `docs/reference/mualim_speaking_first_english_learning_platform_phase_1_prototype.html` strictly — especially the **Semantic Color Contract** (Cobalt `#1D4ED8` strictly reserved for active recording & `:focus-visible`; zero Cobalt on badges, checkpoints, or non-recording buttons) and the **Urdu Nastaliq RTL typography** (`UrduGloss` component).

1. **Learning Path (`/learning-path/page.tsx` + `src/components/features/learning-path/*`):**
   - Clickable **Filter by Stage** chips (`All Stages`, `Foundation`, `Developing`, `Intermediate`, `Advanced`) synced to URL `?stage=` search param.
   - **Visual Path ↔ Structured Study** segmented toggle (exclusively on this screen).
   - **Visual Path:** Connected unit cards with exact dot/line alignment, Milestone Checkpoints 1 & 2 (subtle teal/neutral when not passed), and locked-unit explanation modal.
   - **Structured Study:** Academic syllabus cards displaying each unlocked unit's **Learning Objectives** alongside an inline clickable list of its individual lessons with dynamic `getLessonStatus()` (`✓ Review`, `● Continue`, `Start`) and speaking-time weight.

2. **Unit Overview (`/units/[unitId]/page.tsx`):**
   - Unit hero with stage badge, focus skills, summary, *Why it matters*, progress bar, active speaking minutes, and **Urdu Support** toggle.
   - Ordered lesson list using dynamic `getLessonStatus()`, Unit Speaking Checkpoint card, Learning Objectives, and Key Words preview linking to `/practice/vocabulary?unit=[unitId]`.
   - Return `notFound()` cleanly for invalid `unitId`.

3. **5-Step Lesson Workspace (`/lessons/[lessonId]/page.tsx` + `src/components/features/lesson/*`):**
   - Auto-collapsed `64px` sidebar (already handled by `AppShell`).
   - **Strict linear speaking flow:** Do NOT add a `Speaking Studio` button in the Lesson header or a premature `Open Full AI Speaking Studio` detour button in Step 3.
   - Horizontal **5-step stepper** (`role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`):
     1. **Goal & Warm-Up:** Plain-English goal, RTL `UrduGloss`, *Why This Matters*, and an immediate **15-second spoken warm-up** (`+10 Fluency XP`) with recording pulse.
     2. **Concept & Examples:** Side-by-side *Needs Revision* vs. *Recommended Phrasing* cards + Model Examples with browser Web Speech API (`speechSynthesis`) playback (graceful fallback if unavailable).
     3. **Guided Speaking:** Interactive **30-second countdown** (`00:30 → 00:00`) with Finish Rehearsal / Cancel controls and toggleable Sentence Starters (`+20 Fluency XP`).
     4. **Grammar & Writing Practice:** Sub-tabs (`Grammar ✓` / `Writing ✓`), stepper shows `1/2 done` when only one tab is finished, live auto-saving textarea with color-coded `40–120` word-count pill (`wc-pill`), explicit **Save Draft**, and **Check My Writing** wired to `POST /api/writing/evaluate`. Step 4 marks `✓ Done` ONLY when **both** tabs are completed.
     5. **Summary & Speaking Handoff:** Shows a clean checklist of remaining steps with direct **"Go to Step →"** buttons if Steps 1–4 are incomplete; displays the emerald **Lesson Completed (+50 Fluency XP)** milestone banner and **Open AI Speaking Studio** CTA once Steps 1–4 are complete.

4. **Writing & Grammar Extra Skill Practice (`/practice/writing-grammar/page.tsx`):**
   - Clearly badged **`Extra Skill Practice`** with its own topic/unit selector (`?unit=`) that NEVER modifies the student's active unit (`selectedUnitId`) or Lesson Step 4 state.
   - Fresh reinforcement grammar drills and guided writing prompts wired to `POST /api/writing/evaluate` and `writing_submissions (source_type = 'extra_hub')`.

5. **Vocabulary Practice (`/practice/vocabulary/page.tsx`):**
   - Filterable unlocked unit word cards with IPA, toggleable RTL `UrduGloss`, **Hear** (Web Speech API), **Say Aloud** check (`+5 Fluency XP`), **Mark Practiced** toggle, and live `X / Y words practiced` counter.

6. **My Progress (`/progress/page.tsx`):**
   - Full live student analytics: Stage Readiness, Speaking This Week, Units Completed, Vocabulary Practiced, Five English Competencies, Weekly Active Speaking chart (with today's speaking/writing/listening split), and clickable Per-Unit Completion Summary.

7. **Wire Real Data into Dashboard (`src/lib/dashboard/loader.ts`):**
   - Replace the static `recommendedLesson`, `activeUnitId`, `stages`, `weeklySpeaking`, and `competencies` mock constants with real Supabase aggregations when Supabase is configured (computing the next incomplete unit/lesson dynamically so completing Unit 4 naturally advances to Unit 5).

---

### PART 4 — Verification & Handoff Gate

1. Add clean unit tests (or a `npm run test:domain` Node/TS test script) verifying:
   - `getLessonStatus()` (0 steps = upcoming, 1–4 steps = active, 5 steps = completed)
   - `getUnitProgressPct()` (sibling lesson isolation)
   - `isStep4Complete()` (requires both Grammar & Writing)
   - `isLessonMilestoneEligible()` (requires Steps 1–4)
   - `getWordCountStatus()` (`<40`, `40–120`, `>120`)
   - All Zod schemas in `src/lib/groq/schemas.ts`.
2. Run all checks and fix every error or warning:
   - `npm run typecheck`
   - `npm run lint`
   - `npm run build`
   - Domain logic tests.
3. Commit cleanly on `feat/milestone-2-curriculum-lessons-progress` and push to GitHub.
4. Provide a concise summary of all files created/updated, verification results, and **stop for my review** before starting Milestone 3 (Real `MediaRecorder` + Web Audio `AnalyserNode` + Groq Whisper & Llama AI Speaking Studio & Feedback).
```
