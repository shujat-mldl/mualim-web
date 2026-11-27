# Mualim — Phase 1 Comprehensive Context Transfer (`CONTEXT_TRANSFER.md`)

> **Purpose:** Single source of truth for building the production **Mualim** Phase 1 web application in **Next.js (App Router, TypeScript, Tailwind CSS) + Supabase + Groq**.  
> **Visual & UX Reference:** `docs/reference/mualim_speaking_first_english_learning_platform_phase_1_prototype.html` (approved Phase 1 HTML prototype).

---

## 1. Product Vision, Core Invariants & Progression Model

### 1.1 Product Promise
**Mualim** is a unified, speaking-first English learning web application built primarily for **Pakistani school computer laboratories** (desktop-first). It combines structured academic English instruction with an interactive AI speaking coach so students build real spoken fluency alongside writing, grammar, vocabulary, reading, and listening.

### 1.2 Non-Negotiable Product Invariants
1. **Speaking-First Standard (`≥50%` Active Student Speech):**
   - At least **50% of active learning time** (target: 30–35 minutes per 60-minute lab session) must be actual student spoken output.
   - **Passive listening, reading, and silence NEVER count toward speaking minutes.**
   - Active speaking duration increments strictly second-by-second while the student is actively recording, and cancels cleanly if a turn is aborted or released under the 2-second minimum in Hold-to-Speak mode.
2. **Unified, Grade-Agnostic Architecture:**
   - **NO** exam-board tracks (`NCP 2026`, `IGCSE 0990`, `SLO`, `Paper 1/2`, `Component 4`, or `CEFR` selectors).
   - **NO** grade-level branching (`Grade 9` / `Grade 10` selectors). Keep school/class metadata neutral (e.g., `Cohort A · Model Secondary School, Lahore`) and display the student's **proficiency stage**.
   - One continuous, extensible proficiency progression:
     **`Foundation` → `Developing` → `Intermediate` → `Advanced`** (gated by Milestone Checkpoints).
3. **Five Interconnected English Competencies:**
   - `Speaking & Communication`
   - `Writing & Grammar`
   - `Listening & Comprehension`
   - `Vocabulary Development`
   - `Reading & Understanding`
4. **Mature, Academic Gamification:**
   - Understated **Fluency Points (XP)** earned strictly for active speaking turns (`+20 XP`), lesson spoken warm-ups (`+10 XP`), guided rehearsals (`+20 XP`), vocabulary pronunciation (`+5 XP`), completed coaching retries (`+35 XP`), and completing all steps of a lesson (`+50 XP`).
   - Restrained emerald milestone celebration banners (no childish confetti or distracting game clutter).
5. **Phase 1 Scope (Student Portal Only):**
   - Phase 1 covers the **Student Portal exclusively**. Teacher (Phase 3) and School Admin (Phase 4) portals and future Listening/Achievements modules (Phase 2) are out of scope for Phase 1; zero dead-end "Soon" links may appear in the sidebar.

---

## 2. Design System & Token Contract

Extract and preserve these exact visual tokens from the approved prototype (`mualim_speaking_first_english_learning_platform_phase_1_prototype.html`).

### 2.1 Exact Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--teal-700` | `#0D5C56` | High-contrast brand text, hover state for primary buttons |
| `--teal-600` | `#0F766E` | Primary brand actions, active nav indicator, speaking progress |
| `--teal-500` | `#14B8A6` | Active speaking accents, toast left border |
| `--teal-100` | `#CCFBF1` | Subtle teal borders, badges |
| `--teal-50` | `#F0FDFA` | Active nav background, instruction strips |
| `--cobalt-700` | `#1E40AF` | Active recording label text |
| `--cobalt-600` | `#1D4ED8` | **STRICTLY RESERVED** for active mic recording & `:focus-visible` outlines |
| `--cobalt-100` | `#DBEAFE` | Active recording bubble border |
| `--cobalt-50` | `#EFF6FF` | Active recording stage tint, live STT preview bubble, retry pulse bar |
| `--emerald-700` | `#065F46` | Completed / recommended phrasing text |
| `--emerald-600` | `#047857` | Completed unit dots, mastered borders, in-range word count |
| `--emerald-100` | `#D1FAE5` | Completed badge borders |
| `--emerald-50` | `#ECFDF5` | Completed backgrounds, recommended phrasing boxes, milestone banners |
| `--amber-700` | `#92400E` | Streak badges, Urdu gloss text, gentle warnings |
| `--amber-600` | `#B45309` | Target line accents, streak icon, paused state |
| `--amber-200` | `#FDE68A` | Urdu gloss & gentle warning borders |
| `--amber-50` | `#FFFBEB` | Urdu gloss background, Shared Lab mode info/warning tint |
| `--crimson-700` | `#991B1B` | Error banner text, Needs Revision badge text |
| `--crimson-600` | `#B91C1C` | Error states, destructive/finish session buttons |
| `--crimson-200` | `#FECACA` | Error box border, Needs Revision box border |
| `--crimson-50` | `#FEF2F2` | Error background, Needs Revision sentence background |
| `--ink-900` | `#0F172A` | Primary headings & body ink |
| `--ink-700` | `#334155` | Secondary body ink |
| `--ink-500` | `#475569` | Metadata, captions, muted labels |
| `--ink-400` | `#64748B` | Section eyebrow labels, inactive icons |
| `--ink-300` | `#94A3B8` | Arrows, disabled hints |
| `--canvas` | `#F4F6F8` | Page background |
| `--surface` | `#FFFFFF` | Cards, sidebar, topbar, modals |
| `--surface-muted` | `#F8FAFC` | Subtle inset panels, table headers, checkpoint banners |
| `--border` | `#CBD5E1` | Input borders, dividers |
| `--border-subtle` | `#E2E8F0` | Card/shell hairline dividers (refined cards use `#DCE3EC`) |

### 2.2 Strict Semantic Color Rules
- **Teal (`#0F766E`):** Primary brand actions, active navigation, speaking progress, and checkpoint borders.
- **Cobalt (`#1D4ED8`):** Active microphone recording states (`.mic-btn.recording`, `.live-stt-bubble`, `.retry-pulse-bar`, `student-speaking` waveform) and keyboard `:focus-visible` rings **only**. Never use Cobalt for unrelated badges, due counts, or non-recording CTAs.
- **Emerald (`#047857`):** Completed lessons/units, mastered vocabulary, target word-count met (`40–120` words), and Recommended Phrasing boxes.
- **Amber (`#B45309`):** Streaks, Urdu Nastaliq glosses, >120 word-count warning, paused state, and 2-minute inactivity reminders.
- **Crimson (`#B91C1C`):** Microphone/network errors, Needs Revision sentence boxes, and Stop/Finish Session actions.

### 2.3 Typography
- **Display / Headings:** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (load via `next/font/google`).
- **Body:** `'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (`14px` base, `1.5` line-height).
- **Mono / Timers / Scores:** `'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` with `font-variant-numeric: tabular-nums`.
- **Urdu Support Glosses (`.urdu-gloss`):**
  ```css
  font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Urdu Typesetting', Tahoma, sans-serif;
  direction: rtl;
  text-align: right;
  font-size: 14.5px;
  line-height: 2.1;
  ```
  Always pair with a left-to-right `URDU` micro-label pill so bilingual rendering stays clean on Windows school-lab computers.

### 2.4 Layout, Spacing, Radii & Responsive Rules
- **Desktop-first design reference:** `1440 × 900` (must also render cleanly at `1920 × 1080`, `1366 × 768`, `1280 × 800`, and `1024 × 768`).
- **App Shell:**
  - Persistent left sidebar: `240px` expanded, auto-collapses to `64px` icon rail (with hover tooltips) in immersive `/lessons/[lessonId]` and `/speaking-studio` views.
  - **Single collapse/expand toggle** in the `56px` topbar (no duplicate collapse button inside the sidebar header).
  - Below `960px`: slide-over mobile drawer with dimmed backdrop scrim (`Escape` or backdrop click closes).
  - Below `1200px`: tighten `.topbar-right` gap (`8px`) and keep topbar pills compact so breadcrumbs never squeeze.
- **Grid & Radii:** 12-column CSS grid, `24px` gutters, `8px` spacing scale; radii `6px` (sm), `10px` (md), `14px` (lg), `18px` (xl); subtle elevation (`--shadow-xs` to `--shadow-lg`).

---

## 3. Information Architecture, Route Map & Core Workflows

| Route | Sidebar Group | Purpose & Key UI |
| :--- | :--- | :--- |
| `/login` | *(Public)* | Split-screen layout: left brand hero with 60-min Speaking-First bar; right login card with School Code verification, email/ID, password, and **Shared Computer Lab Mode** toggle. |
| `/dashboard` | **MY LEARNING** → `Dashboard` | Calm 3-band layout. **Topbar hides speaking pills here** to avoid duplication. Greeting + `Streak` & `XP` badges. **Band 1:** Single primary CTA (`Continue Learning`) hero card (inline step progress + speaking estimate, no nested dark box) + crisp `Today's Speaking Goal` radial ring (`18m of 30m`, `56% active speaking`, `✓ 50%+ goal met`). **Band 2:** 4-Stage Proficiency Bar (`Foundation ✓ → Developing ✓ → Intermediate (Active) → Advanced (Locked)` + `View Full Path →`), followed by `Assignments & Retries` (secondary buttons) and `5-Minute Speaking Warm-Up` (outline teal button). **Band 3:** `Five English Competencies` + single-series `Weekly Active Speaking` chart (`30m goal` line in foreground). |
| `/learning-path` | **MY LEARNING** → `Learning Path` | Continuous proficiency path (`Foundation → Developing → Intermediate → Advanced`) with clickable Stage filter pills and exclusive **Visual Path ↔ Structured Study** toggle. **Visual Path:** connected unit cards + Milestone Checkpoints. **Structured Study:** academic syllabus cards displaying per-unit Learning Objectives + inline clickable individual lessons with dynamic `getLessonStatus()` (`✓ Review`, `● Continue`, `Start`). |
| `/units/[unitId]` | **MY LEARNING** → `Current Unit` | Unit header (stage, focus skills, summary, why it matters, progress bar, active speaking minutes, Urdu toggle), ordered lessons with dynamic statuses, Unit Speaking Checkpoint banner, Learning Objectives, and Key Words preview linking to `/practice/vocabulary`. |
| `/lessons/[lessonId]` | *(From Unit / Dashboard)* | Auto-collapsed `64px` sidebar. **5-step horizontal stepper** (`role="tablist"`, `role="tab"`, `aria-selected`) with linear speaking flow (no premature Speaking Studio buttons in header or Step 3): **1. Goal & 15s Spoken Warm-Up** → **2. Concept & Model Examples** (audio playback) → **3. Guided Speaking** (30s recording countdown + Cancel/Finish) → **4. Grammar & Writing** (sub-tabs with individual `✓` checkmarks, `1/2 done` indicator, color-coded 40–120 word-count pill; Step 4 marks `✓ Done` only when BOTH tabs finish) → **5. Summary & Speaking Handoff** (shows remaining steps checklist if Steps 1–4 are incomplete; awards `+50 Fluency XP` milestone banner only when Steps 1–4 are complete). |
| `/speaking-studio` | **PRACTICE** → `Speaking` | Immersive 3-zone desktop workspace (`64px` rail, central conversational stage, right `360px` live transcript + progressive hints). Features **1-click `Test Mic & Audio`** modal + dismissible first-visit lab check banner, **Click to Speak / Hold to Speak (Noisy Lab)** toggle (`pointerdown`/`pointerup`/`pointercancel`, 2-second minimum hold), **opt-in Spacebar shortcut** (OFF by default), live STT preview bubble, **Cancel / Redo Turn** (rolls back cancelled seconds), `0.85x / 1.0x / 1.15x` playback speed, and 7 clear visual states (`Ready`, `AI Speaking`, `Listening`, `Processing`, `Feedback`, `Error`, `Paused`) with `aria-live="polite"`. |
| `/practice/writing-grammar` | **PRACTICE** → `Writing & Grammar` | Dedicated **Extra Skill Practice** hub with isolated unit selection (`writingLabUnitId`) and separate grammar/writing state so practicing here never overwrites the student's active unit or Lesson Step 4 answers. |
| `/practice/vocabulary` | **PRACTICE** → `Vocabulary` | Filterable word cards across unlocked units with IPA, toggleable RTL Urdu gloss, example sentence, **Hear** audio playback, **Say Aloud** pronunciation check (`+5 Fluency XP`), and practiced counter. |
| `/feedback/[sessionId]` | **MY PROGRESS** → `Speaking Feedback` | Topic-aware session summary banner with **Back to Current Unit** (primary forward exit), **Practice Again**, and **Dashboard** buttons; 6-dimension rubric; accessible 4-step coaching cards (`1. What You Said [Needs Revision]` → `2. What to Notice` → `3. Why It Helps` → `4. Try Saying It Like This [Recommended Phrasing]` + `.sr-only` labels); interactive retry recording pulse (`+35 Fluency XP`) and milestone celebration when all retries are mastered. |
| `/progress` | **MY PROGRESS** → `My Progress` | Full student analytics view: Stage Readiness, Weekly Speaking total, Units Completed, Vocabulary Practiced, Five English Competencies, Weekly Active Speaking chart with today's speaking/writing/listening split, and clickable Per-Unit Completion Summary. |

---

## 4. State & Domain Data Model

### 4.1 Core Domain Entities
- **School:** `id`, `code` (e.g., `LHR-094`), `name`, `city`, `shared_lab_timeout_sec` (default `600`).
- **Student Profile:** `id`, `school_id`, `full_name`, `cohort_label` (e.g., `Cohort A`), `current_stage` (`foundation | developing | intermediate | advanced`), `fluency_xp`, `streak_days`, `daily_speaking_goal_min` (default `30`), `urdu_support_enabled`, `mic_mode` (`click | hold`), `space_shortcut_enabled` (default `false`).
- **Unit & Lesson (CMS):**
  - `units`: `id`, `order_index`, `stage`, `title`, `focus_skills`, `summary`, `why_it_matters`, `speaking_target_min`, `objectives[]`, `checkpoint_required_before`.
  - `lessons`: `id`, `unit_id`, `order_index`, `title`, `lesson_type` (`standard | roleplay | checkpoint`), `total_min`, `speaking_min`, `content_json` (distinct per `lessonId`: warm-up prompt, concept pair, model examples + audio URLs, guided speaking prompt + starters, 3 grammar MCQs, writing prompt + rubric keywords).
- **Per-Lesson Progress (`lesson_progress`):** Keyed strictly by `(user_id, lesson_id)` — **never** per unit:
  - `completed_steps[]` (`0..4`), `warmup_done`, `guided_speaking_done`, `grammar_answers_json`, `grammar_checked`, `grammar_score`, `writing_draft`, `writing_evaluated`, `writing_feedback`, `milestone_awarded`.
  - Dynamic lesson status rule: `'completed'` if `completed_steps.length >= 5`, `'active'` if `completed_steps.length > 0`, else `'upcoming'`.
- **Speaking Sessions & Feedback:**
  - `speaking_sessions`: `id`, `user_id`, `unit_id`, `lesson_id`, `topic_title`, `active_speaking_sec` (actual verified speech seconds only), `overall_score`, `dimensions_json` (6 dimensions), `status`, `created_at`.
  - `speaking_turns`: `id`, `session_id`, `turn_index`, `speaker` (`ai | student`), `transcript`, `duration_sec`, `audio_url` (optional).
  - `coaching_cards`: `id`, `session_id`, `focus_area`, `title`, `original_text`, `mistake_summary`, `explanation`, `improved_text`, `retried`, `retried_at`.
- **Standalone Practice:**
  - `vocab_progress`: `(user_id, vocab_id)`, `practiced`, `pronunciation_verified`, `updated_at`.
  - `writing_submissions`: `(user_id, unit_id, source_type: 'lesson' | 'extra_hub')` so Extra Skill Practice stays isolated from Lesson Step 4.

### 4.2 Shared Computer Lab Mode Privacy Rules
1. Topbar displays a calm, neutral **`Shared Lab Mode`** button (no ticking amber countdown).
2. Background inactivity timer runs silently for 10 minutes (`600s`), resetting on any pointer/keyboard interaction.
3. At **2 minutes remaining (`120s`)**, display an amber-accented modal: **"Still working? (2 minutes remaining)"** with **Stay Signed In** (resets timer) and **Sign Out Now**.
4. Focus management: every modal focuses its primary action button (`.btn-primary`) or dialog container on open and restores focus to the triggering element on close (`Escape` closes).
5. On manual sign-out OR automatic timeout while in Shared Lab Mode: execute `supabase.auth.signOut()`, clear `localStorage` and `sessionStorage`, clear any in-memory audio blobs/transcripts/drafts, and redirect to `/login`.

---

## 5. Explicit Prototype-Only Elements to EXCLUDE from Production

Do **NOT** carry any of the following prototype artifacts into the Next.js codebase:
1. **Top Dark Prototype Ribbon (`.proto-ribbon`)** — including the `Phase 1 Prototype · Simulated Demo` pill, `Demo Controls ▾` button, and `Reset Demo` button.
2. **Collapsible Prototype Drawer (`#protoDemoDrawer`)** — the manual 7-state switcher buttons and `With Tense Slip / Fluent` reply toggle.
3. **Simulated Speech & Audio Stubs** — replace hardcoded `STUDIO_TURNS`, fake `setTimeout` STT previews, fake mic level randomizer, and toast-only audio playback with real `MediaRecorder`, Web Audio `AnalyserNode`, Groq Whisper STT, Groq Llama LLM, and browser Web Speech / TTS audio.
4. **`localStorage`-Only Persistence** — move all user progress, lessons, transcripts, drafts, and scores to Supabase PostgreSQL with RLS; use `localStorage` only for ephemeral unsaved draft recovery (which must be wiped on Shared Lab sign-out).
5. **Hardcoded Student Identity (`Hamza Siddiqui`)** — load authenticated student profile and school metadata dynamically from Supabase Auth + `profiles`/`schools`.
