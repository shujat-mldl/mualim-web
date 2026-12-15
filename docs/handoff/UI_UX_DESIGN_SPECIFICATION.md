# SpeakUp by Mualim — UI/UX Design Specification

**Document Path (Target Repository Location):** `docs/handoff/UI_UX_DESIGN_SPECIFICATION.md`  
**Audience:** Product Designers, Frontend Engineers & QA Automation  
**Official Product Name:** **SpeakUp by Mualim**  
**Status Date:** December 2026 *(Synced to Game-Style Daylight Overhaul, Open-Access 20-Unit Unlocking, 3D Illustrations, 2-Up Co-Op Partner Arena & 3-Layer Contextual Onboarding)*

---

## 1. UX Design Principles for Pakistani School Computer Labs

1. **50%+ Active Student Speaking Standard & Open-Access 20-Unit Learning:** Every screen prioritizes active spoken English output verified by Groq Whisper. All **20 curriculum units** and all **4 proficiency stages** (`Foundation` → `Developing` → `Intermediate` → `Advanced`) are **100% open-access** with zero locked gates, while the optional 3-Minute Spoken Placement Check highlights each student's recommended active starting unit.
2. **Zero External Exam-Board or Grade-Level Labels:** Navigation, badges, dropdowns, and progress rings organize learning strictly across the four unified SpeakUp proficiency stages (`Foundation`, `Developing`, `Intermediate`, `Advanced`), with zero external exam-board or grade-level labels anywhere in the product.
3. **High-Contrast Daylight Game Typography & Tactile Surfaces:**
   - **Readable Base Scale:** `17px` body typography (`line-height: 1.6`), deep `#09111E` headings, `#1E293B` body ink, `#334155` metadata ink, and `18px` Nastaliq Urdu (`line-height: 2.25`, `#5C2408` ink inside `<bdi>` isolation).
   - **Tactile Game Depth:** `2px` borders with `0 3px 0` / `0 4px 0` bottom lips on cards, quest nodes, dropdowns, and keycap buttons (honoring `prefers-reduced-motion: reduce` and clean A4 `@media print`).
4. **Strict Semantic Color Discipline:**
   - **Brand Forest Teal (`#04483C` / `--brand-forest`) & Brand Teal (`#0F766E` / `--teal-600`):** Primary CTAs, active stage pills, and verified states (`>= 5.47:1` white-text contrast). Vibrant SpeakUp Emerald (`#20A854` / `--brand-up`) is reserved for decorative accents and never placed behind white body text. Generic purple/violet AI gradients are forbidden.
   - **Cobalt (`#1D4ED8` / `--cobalt-600`):** Strictly reserved for active microphone recording states (`isRecording === true`), live recording waveforms/banners, and keyboard `:focus-visible` outlines (`2px solid #1D4ED8` on light surfaces; dual white + Cobalt ring on dark hero banners).
   - **Guardrail Crimson (`#991B1B` / `#B91C1C`):** Exclusively unmet mastery gates, wrong quiz choices, and recoverable error alerts.
   - **Progress Spectrum (`src/lib/ui/progress-tone.ts`):** All mastery progress bars and circular rings follow a 4-band visual spectrum — `0–24%` Red (`#DC2626`, visible `8px` starter cap at `0%`), `25–49%` Orange (`#EA580C`), `50–79%` Light Green (`#22C55E`), and `80–100%` Dark Green (`#15803D`).
   - **Jewel-Toned Stage Headings vs. Royal Gold Current Pills:** Stage headings (`Foundation` `#065F46`, `Developing` `#115E59`, `Intermediate` `#9A3412`, `Advanced` `#831843`) contrast distinctly against Royal Gold-Amber `.badge-current-stage` / `.badge-current-quest` badges (`#78350F` on `#FEF3C7`–`#FDE68A`).
   - **Amber / Gold (`#92400E` / `#F59E0B`):** Fluency XP badges, Co-Op Partner Arena primary CTA (`#09111E` ink on `#FBBF24`/`#F59E0B` gradient), prominent `.btn-feature-gold` (`Generate Fresh Drill`), Nastaliq Urdu gloss cards (`.urdu-gloss`), and Shared Computer Lab Mode inactivity warnings.
5. **Shared Workstation Privacy by Default:** Shared Computer Lab Mode defaults ON at login, disables form autofill (`autoComplete="off"`), resets its inactivity timer during active mic recording or coach TTS playback (`mualim:active-media-ping`), warns at `T - 120s`, and wipes `localStorage`, `sessionStorage`, TTS blobs, and active `MediaRecorder` tracks on sign-out (`mualim:signout`).
6. **3D Illustrated Game Mascot & Co-Op Artwork (`public/illustrations/`):**
   - `SpeakUpCoachAvatar.tsx` renders 3D game medallions using static WebP illustrations (`/illustrations/coach-mascot.webp`, `/illustrations/coach-gym.webp`, `/illustrations/coach-celebrating.webp`) with animated emerald speaking rings during Orpheus TTS playback and a Cobalt recording ring strictly when `isRecording === true`.
   - `/illustrations/partner-duo.webp` anchors the **2-Up Classmate Partner** Co-Op Arena on both `/dashboard` and `/speaking-studio?mode=partner`.

---

## 2. Prominent Daylight Primary Navigation Header & Slide-Over Drawer (`AppShell.tsx`, `Topbar.tsx`, `Sidebar.tsx`)

- **Enlarged Daylight Primary Navigation Header (`Topbar.tsx`):**
  - Renders a crisp `76px` Daylight white header (`.topbar.topbar-elevated`) with `<BrandLogo variant="lockup" size={28} surface="light" />` and tactile `44px`-tall, `2px`-bordered buttons across all student routes inside a centered `1320px` Daylight `.workspace-content` container (full-bleed only on `/speaking-studio`).
  - **Left & Primary Navigation Cluster:** Universal Slide-Over Menu Drawer button (`Menu`, `aria-controls="mainSidebar"`), official `<BrandLogo variant="lockup" />` home link to `/dashboard`, Desktop Primary Navigation Pill Bar (`Today`, `Learning Path`, `Speaking Studio`, `Practice`, `Progress`, visible at `>= 1080px`), and a compact **`← Today`** back-pill (`.hud-back-today-pill`) on inner routes below `1080px`.
  - **Right Cluster (De-cluttered, High-Contrast):** Golden Fluency XP pill (`.xp-pill-top`, live `mualim:fluency-xp-update`), single-source-of-truth **`Urdu: ON / Urdu: OFF`** persistence toggle (`mualim:urdu-support-update`), on-demand **`Guide`** replay pill (`.guide-hud-pill`, `aria-label="Open page guide"`), `Shared Lab Mode` modal trigger, and `Sign Out` button. Legacy `SK` initials chips (`.hud-avatar-chip`) and daily speaking-goal quota pills (`.speaking-pill-top`) are intentionally removed.
- **Universal Slide-Over Menu Drawer (`Sidebar.tsx` `#mainSidebar`):**
  - Stack-coordinated (`overlay-stack.ts`) slide-over drawer with body scroll lock, keyboard `Tab` focus trap, `Escape` dismissal, focus restoration, route-change TTS stop (`stopSpeechPlayback()`), and unified labels (`Today`, `Learning Path`, `Speaking Studio`, `Skill Gym`, `Vocabulary Deck`, `My Progress`).
  - `/teacher` preserves its clean Daylight Analytics layout with `School Analytics · Read-Only` topbar context.

---

## 3. Screen-by-Screen Guided Studio & Game Stage Architecture

### 3.1 School-Gated Auth & Self-Signup (`/login`)
- Split-screen hero (`.login-hero`) with official lockup on `.brand-surface-pill`, single-flight School Code lookup (`#schoolCodeInput`) with `15s` `AbortController` timeouts, and WAI-ARIA roving-tabindex `Sign In | Create Account` segmented card.

### 3.2 Guided Today Learning Studio (`/dashboard`)
- **Daylight Game Bento + Guided Lesson Spine (`TodayStudioClient.tsx`, `loadTodayStudioViewModel`):**
  - **Top Welcome & Prominent Stage/Unit Switcher Bar:** Displays proficiency stage badge, cohort, school name, personal greeting (`Assalam-o-Alaikum, <FirstName>`), `{overallProgressPct}% Mastery` trophy pill (zero streak pills), and an oversized Stage-grouped 20-unit switcher (`aria-label="Select study unit"`, `min-height: 52px`, `min-width: 420px` on desktop, `2.5px solid #0F766E` frame, synced to `?unit=uX`) directly above `<PlacementInviteBanner />`.
  - **Band 1 (7+5 Dual-Quest Game Grid):**
    - **Today’s Main Lesson Quest Hero (`.today-mission-hero`):** Deep-Forest (`#04483C`) to Emerald-Teal (`#0F766E`) 3D game card featuring `<SpeakUpCoachAvatar size={108}>`, active/next lesson spotlight, conditional `18px` Nastaliq `<UrduGloss />`, 5-Step Lesson Quest readiness bar (`role="progressbar"`), chunky white `Continue Lesson →` / `Start Lesson →` CTA, `Hear Coach Briefing` Orpheus audio playback, and `Unit Overview` link.
    - **Prominent Illustrated `2-Up Classmate Partner` Co-Op Arena Card (`.today-partner-arena-card`):** Replaces all daily speaking-goal rings and weekly charts. Showcases `/illustrations/partner-duo.webp` with `CO-OP LAB MODE · 2 STUDENTS · 1 PC` badge, interactive Co-Op Challenge Topic shuffler (`Next Topic`), 4-round baton strip (`1. Student 1 Opens` → `2. Student 2 Asks` → `3. Student 1 Example` → `4. Student 2 Wrap-Up`), chunky amber-gold primary **`Play 2-Up Classmate Partner →`** CTA (`/speaking-studio?topic=...&mode=partner`), and secondary `1-on-1 AI Coach` / `0.85x Calm Coach` quick launches.
  - **Band 2 (7+5 Responsive Grid):**
    - **Guided 5-Lesson Unit Spine (`.today-lesson-spine-card`):** 100% open-access vertical `L1..L5` track showing mastery state, lesson type (`Standard` / `Roleplay` / `Unit Checkpoint`), speaking/total minutes, 5-step completion dots, and direct `/lessons/<id>` actions.
    - **Practice & Coaching Bento Stack:** 3-word Vocabulary Flashcard Preview with 1-click Orpheus audio, `<bdi>` Urdu glosses & `?unit=uX&q=<word>` links; SpeakUp Skill Gym card (`<SpeakUpCoachAvatar variant="gym" size={60} />`); and Coaching & 5-Skill Mastery card opening `/feedback/<sessionId>` retries or the focus-trapped **5-Skill Mastery & Stage Map** slide-over sheet (`StageProgressBar`, `CompetenciesCard`, `AssignmentsRetriesCard`).

### 3.3 Connected Unit Quest Hub & One-Beat-at-a-Time Lesson Stage (`/units/[unitId]`, `/lessons/[lessonId]`)
- **Unit Quest Hub (`UnitOverviewClient.tsx`):** Stage-scoped horizontal `.path-strip` with all sibling stage units directly clickable + `All Units (20)` link, `<SpeakUpCoachAvatar>` progress hero with `/dashboard?unit=uX` link, Connected 5-Node Lesson Quest Path (`L1`..`L5 Checkpoint`), and searchable Interactive Vocabulary Preview Deck with Orpheus playback.
- **5-Step Interactive Stage Workspace (`LessonWorkspaceClient.tsx`, `FiveStepStepper.tsx`, `LessonCoachDock.tsx`):**
  - Persists active step in `?step=1..5` with `popstate` Back/Forward sync, connected 5-step track stepper (`.stepper-connected`), and persistent bottom **`LessonCoachDock`** (`Hear Coach Tip`, `0.85x Calm / 1.0x Natural / 1.15x Fast` pace switcher, and step-scoped accessible Nastaliq Urdu Coach Hint popover).
  - **Step 1 (`QuickWarmUp.tsx`):** Split Mission Ticket + tap-to-flip `Spot the Slip` ear check alongside a face-to-face `<SpeakUpCoachAvatar>` 15-second Whisper voice stage.
  - **Step 2 (`ConceptExamples.tsx`):** 4-beat Stage Switcher (`Rule & Model Voices` → `Common Speaking Slips` flip cards → `Karaoke Dialogue` → `Stress & Pronunciation` spotlight).
  - **Step 3 (`GuidedCountdown.tsx`):** 2-tab Cue Deck (`Speaking Frame & Target Words` + `Echo & Shadow Lines`) beside the 30-second rehearsal stage.
  - **Step 4 (`GrammarWritingTabs.tsx`):** WAI-ARIA roving-tabindex `role="tablist"` switching between 1-Card-at-a-Time tactile `.puzzle-slot` Grammar Card Deck and Live-Keyword Writing Studio (`#lessonWritingInput`, 40–120 word gauge).
  - **Step 5 (`LessonSummaryHandoff.tsx`):** Celebrating 3D coach milestone launchpad (`+50 Fluency XP`) with connected links to Speaking Studio, Unit Quest Hub, Vocab Deck, Skill Gym, and Today's Studio.

### 3.4 Face-to-Face AI Speaking Studio, Illustrated 2-Up Co-Op Arena & Voice-Duel Feedback (`/speaking-studio`, `/feedback/[sessionId]`)
- **Connected Studio HUD & Coach Spotlight (`SpeakingStudioClient.tsx`, `StudioContextRail.tsx`, `TranscriptFeed.tsx`, `RecordingDock.tsx`):**
  - Accepts `?speed=0.85|1.0|1.15`, `?mode=coach|partner`, `?unit=`, `?lesson=`, and `?topic=`.
  - Features the **Face-to-Face `<SpeakUpCoachAvatar size={104}>` Spotlight Banner**, Active Session Time counter (`formatDurationMMSS` + spoken turns), interactive Starter Cue Chips, Glass Conversation Stream, overlay-safe Spacebar mic shortcut indicator (`[Space] shortcut active`), and Cobalt-only tactile `.studio-mic-btn` Recording Dock with `Mic & Speakers Check` (`✓ Mic Ready`) and Wi-Fi recovery.
- **Illustrated 2-Student Co-Op Game Arena (`PartnerTurnStage.tsx`):** Features `/illustrations/partner-duo.webp` and `<SpeakUpCoachAvatar>` in the Co-Op Arena banner, `CO-OP ROUND X OF 4` progress shields, `Student 1` & `Student 2` tactile baton cards (`autoComplete="off"` editable names, state preserved across `1-on-1 AI Coach` <-> `2-Up Partner` switches and wiped on `mualim:signout`), Groq Whisper `/api/speaking/transcribe` verification, Cobalt strictly while recording, celebratory **4/4 Co-Op Trophy Banner**, and 1-click transition to `Continue with 1-on-1 AI Coach`.
- **6-Axis Fluency Radar & Voice-Duel Retries (`SpeakingFeedbackClient.tsx`, `CoachingRetryCard.tsx`):**
  - `<SpeakUpCoachAvatar>` + Fluency Score Ring hero, pure-SVG **6-Axis Spoken Fluency Radar Polygon**, all 6 `.skill-row` rubric bars, accent-neutrality note, and side-by-side **Voice-Duel Comparison Cards** with dual-speed `0.85x Slow` / `1.0x Natural` coach audio.

### 3.5 Tactile Flashcard Vocabulary Deck & Sweatband Coach Skill Gym (`/practice/vocabulary`, `/practice/writing-grammar`)
- **Shared Practice Sub-Navigation (`PracticeSubNav.tsx`):** 1-click 2-tab pill bar (`Vocabulary Flashcards` | `Skill Gym · Grammar & Writing`) carrying `?unit=uX` across both practice studios.
- **Vocabulary Flashcard Studio (`VocabularyLabClient.tsx`):** Stage-grouped `.game-unit-select` (`#vocabUnitSelect`, all 20 open units), `?unit=uX&q=<word>&view=deck|grid` + `popstate` sync, 1-Card-at-a-Time Flashcard Deck (`Study Open` vs. `Recall Flip Challenge`, keyboard nav, `Shuffle Deck`, `0.85x Slow` / `1.0x Natural` / `Hear Sentence`, Whisper `Say Aloud to Verify (+5 XP)` with Cobalt-only recording meter), and `All Cards Grid`.
- **SpeakUp Skill Gym (`WritingGrammarLabClient.tsx`):** `<SpeakUpCoachAvatar variant="gym" />`, Stage-grouped `.game-unit-select` (`#skillGymUnitSelect`, all 20 open units), zero-penalty **Star Streak (`★ Streak`)**, `#writing` hash & `popstate` sync, roving-tabindex `role="tablist"`, **5-question** 1-Card-at-a-Time `.puzzle-slot` tactile keycap Grammar Deck (spacious `.deck-view-switcher` `Card Deck` / `Full Sheet` pills + prominent golden `.btn-feature-gold` `Generate Fresh Drill`), and Split Live-Keyword Guided Writing Studio with Red-to-Dark-Green word-count gauge and `Generate Fresh Writing Prompt`.

### 3.6 Open-Access 4-Stage Quest World Map, Mastery Passport, Placement & Teacher Analytics (`/learning-path`, `/progress`, `/placement`, `/teacher`)
- **Open-Access 4-Stage / 20-Unit Quest World Map (`LearningPathClient.tsx`):** Groups all 20 open units into jewel-toned `Foundation`, `Developing`, `Intermediate`, and `Advanced` stage worlds with Royal Gold `Current Stage` / `Current Quest` pills, 3D-bordered `.roadmap-node` Quest Cards (`Continue Unit →` / `Play Unit Quest →` / `Review Unit ★`, zero lock gates), Red-to-Dark-Green circular SVG mastery rings and horizontal bars, large `38px` lesson orbs (`L1..L5`), celebratory **Stage Checkpoint 1 & 2 Trophy Milestones**, `Focus Today ↗` quick-jumps, and `Quest World Map` / `Structured Index` (`?view=structured`) toggle with `popstate` sync.
- **Student Mastery Passport (`/progress`, `ProgressUnitList.tsx`):** Deep-Forest/Teal passport hero with `<SpeakUpCoachAvatar>` and overall mastery ring (zero streak pills), Fluency XP & Open Units KPI tiles, 5 deterministic **Earned Fluency Milestone Badges**, full-width pure-SVG **5-Competency Pentagon Chart** paired with accessible progressbars, and an open-access 20-Unit Passport Grid (zero lock modals).
- **Spoken Placement Diagnostic (`/placement`) & Teacher Portal (`/teacher`):** Preserves the 3-prompt spoken placement check recommending each learner's active starting stage (`+30 XP`) and the read-only school cohort analytics dashboard with `popstate` filter sync, A4 print styling, and formula-safe CSV export.

---

## 4. 3-Layer Contextual Onboarding & Progressive Disclosure System

- **Zero-Progress Truth (`student.hasZeroProgress`):** Computed server-side from actual learning activity (0 lesson progress, 0 practiced vocabulary, 0 verified speaking turns/sessions, 0 evaluated writing) — never gated on `created_at` or locked out after a `+30 XP` placement bonus (`liveFluencyXp <= student.fluencyXp`). Staff/teacher routes never display student onboarding.
- **Session-Only Dismissal & Repeat-Login Guarantee (`src/lib/onboarding/onboarding-state.ts`):** All tour, starter quest, and sub-guide dismissals persist strictly in `sessionStorage` (`mualim_tour_session_v1:*`, `mualim_first_steps_session_v1:*`, `mualim_subguide_session_v1:*` — zero `localStorage` writes) and clear automatically on `mualim:signout`, guaranteeing zero-progress learners receive guided onboarding again on every subsequent login until they earn new learning XP. Deterministic `?onboarding=1` preview override supports QA inspection on any student route.
- **Layer 1 — Zero-Progress Starter Quest (`FirstStepsQuestCard.tsx`):** Appears above the Today Studio hero on `/dashboard` with 3 actionable first-win tiles (`15-Sec Warm-Up +10 XP`, `Speaking Studio +20 XP`, `All 20 Units / Optional Voice Check`), `Hear Welcome` Orpheus TTS, conditional Nastaliq `<UrduGloss />`, `Start 4-Step Page Tour` launcher, and session-only hide control.
- **Layer 2 — 10-Route Non-Blocking Interactive Spotlight Tours (`ContextualTourOverlay.tsx`, `tour-registry.ts`):** Floating Daylight Emerald/Gold coach dock paired with a `pointer-events: none` golden spotlight ring (`.tour-spotlight-ring`) targeting `[data-tour="..."]` landmarks across all 10 student routes (`today`, `learning-path`, `unit-overview`, `lesson`, `speaking-studio`, `vocabulary`, `skill-gym`, `feedback`, `progress`, `placement`). Students interact directly with highlighted controls ("Learn by Doing"), replay any page tour via the Topbar `Guide` pill, hear bilingual guidance via `Hear Guide` TTS, and close with `Escape` only when no modal/drawer owns the overlay stack (`getActiveOverlayCount() === 0`).
- **Layer 3 — Sub-Beat Progressive Disclosure Strips (`.progressive-subguide-strip`):** Inline, non-modal, bilingual, TTS-enabled coaching strips that adapt dynamically inside multi-step workspaces and flip live to celebratory Emerald (`is-mastered`) states upon sub-goal success:
  - `LessonStepProgressiveGuide.tsx` (`/lessons/[lessonId]`): Discloses Step 1–5 mastery criteria (including 2-stage Grammar + Writing partial mastery on Step 4) across the student's first pass through an untouched lesson.
  - `SpeakingStudioProgressiveGuide.tsx` (`/speaking-studio`): Adapts live between Turn-0 first-turn calm coaching (with inline `Test Headset` shortcut), Turn 1/2+ Emerald celebrations unlocking replay & 6-Skill Radar, and `2-Up Classmate Partner Co-Op` 4-round baton guidance.
  - `PracticeLabProgressiveGuide.tsx` (`/practice/vocabulary`, `/practice/writing-grammar`): Coaches the 3-beat flashcard loop (`Listen -> Flip -> Say It Aloud`) and Skill Gym `Grammar` vs. `Writing` tabs without disrupting the active unit lesson.
- **Print & Color Hygiene:** All onboarding components use semantic `<h2>` headings, zero Cobalt tokens, and are completely hidden inside `@media print`.
