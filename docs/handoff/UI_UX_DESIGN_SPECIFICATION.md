# SpeakUp by Mualim — UI/UX Design Specification

**Document Path (Target Repository Location):** `docs/handoff/UI_UX_DESIGN_SPECIFICATION.md`  
**Audience:** Product Designers, Frontend Engineers & QA Automation  
**Official Product Name:** **SpeakUp by Mualim**  
**Status Date:** December 2026 *(Synced to `origin/main` commit `53a3edd` — Rebrand, NAT Hardening, E2E Suite, Teacher Portal & Spoken Placement Diagnostic)*

---

## 1. UX Design Principles for Pakistani School Computer Labs

1. **50%+ Active Student Speaking Standard:** Every screen prioritizes spoken English output over silent clicking. Speaking counters increment strictly from Whisper-verified speech seconds—never passive reading, TTS playback, or tab idle time.
2. **Zero Exam-Board or Grade Anxiety:** Navigation, badges, and progress bars organize learning strictly across four unified proficiency stages (`Foundation` → `Developing` → `Intermediate` → `Advanced`), with zero exam-board or school grade labels.
3. **Strict Semantic Color Discipline:**
   - **Brand Forest Teal (`#04483C` / `--brand-forest`) & Brand Teal (`#0F766E` / `--teal-600`):** Primary CTAs, active stage pills, and verified states (`>= 5.47:1` white-text contrast). Vibrant SpeakUp Emerald (`#20A854` / `--brand-up`) is reserved for decorative highlights and never placed behind white body text.
   - **Cobalt (`#1D4ED8` / `--cobalt-600`):** Exclusively active microphone recording rings, recording banners, and keyboard `:focus-visible` outlines (`2px solid #1D4ED8`, `2px` offset).
   - **Crimson (`#9F1239` / `#E11D48` / `#991B1B` / `#B91C1C`):** Exclusively unmet mastery gates, wrong quiz choices, and recoverable error alerts.
   - **Amber (`#92400E` / `#B45309`):** Exclusively Nastaliq Urdu gloss cards (`.urdu-gloss`), Pakistani L1 grammar trap callouts, and Shared Computer Lab Mode inactivity warnings.
4. **Shared Workstation Privacy by Default:** Shared Computer Lab Mode defaults ON at login, disables form autofill (`autoComplete="off"`), displays an inactivity reminder at `T - 120s`, and wipes `localStorage`, `sessionStorage`, TTS LRU blobs, and active `MediaRecorder` tracks on sign-out.

---

## 2. Global AppShell, Navigation & Responsive Grid (`AppShell.tsx`, `Sidebar.tsx`, `Topbar.tsx`)

### 2.1 Persistent Sidebar & Auto-Collapsing Immersive Rail
- **Expanded Desktop Sidebar (`240px`, `--sidebar-w`):** Midnight Navy vertical gradient (`#0B1220` → `#0F172A`, `1px` `rgba(255,255,255,0.08)` border).
  - **Brand Header (`56px` height):** Renders `<BrandLogo variant="lockup" size={34} surface="on-dark" priority />` inside `.brand-surface-pill` (`#FFFFFF`, `border-radius: 10px`, `padding: 5px 10px`) so the Deep Forest Teal `#04483C` wordmark maintains crisp contrast against Midnight Navy.
  - **Navigation Groups:** *My Learning* (`Dashboard`, `Learning Path`, `Current Unit`), *Practice* (`Speaking` with `Studio` badge, `Writing & Grammar`, `Vocabulary`), and *My Progress* (`Speaking Feedback`, `My Progress`).
  - **Student Footer Card:** Initials avatar circle (`34x34px` teal-emerald gradient), full name, and `{currentStage} Stage · {cohortLabel}`.
- **Auto-Collapsed Immersive Rail (`64px`, `--sidebar-rail-w`):** Automatically activates on `/lessons/*` and `/speaking-studio` (or via manual Topbar toggle on desktop `> 960px`) to maximize horizontal workspace.
  - Renders `<BrandLogo variant="mark" size={28} surface="on-dark" priority />` inside a `40x40px` `#FFFFFF` `.brand-surface-mark` squircle and shows hover tooltips (`data-tooltip`) on icon-only nav items.
- **Mobile & Tablet Drawer (`<= 960px`):** Off-canvas `240px` drawer (`left: -260px` → `left: 0` when `.mobile-open`) backed by `.mobile-drawer-scrim` with `Escape` key dismissal. Collapsed CSS rules are strictly scoped to `.sidebar.collapsed:not(.mobile-open)` so opening the drawer on `/lessons/*` or `/speaking-studio` always displays the full horizontal **SpeakUp by Mualim** lockup and navigation labels.

### 2.2 Sticky 56px Topbar (`Topbar.tsx`)
- **Left Cluster:** Sidebar toggle button (`PanelLeft` icon, accessible `Expand sidebar` / `Collapse sidebar` label) + contextual breadcrumb trail (`Dashboard / Current Unit / Lesson Workspace`).
- **Right Cluster:**
  - Active speaking goal & ratio pill (`{speakingTodayMin}/{dailySpeakingGoalMin} min · {ratio}%`, hidden on `/dashboard` where the hero ring displays it).
  - Live Fluency XP pill (`.xp-pill-top.mono`, `aria-live="polite"`, updates instantaneously via `mualim:fluency-xp-update` events).
  - `Shared Lab Mode` status pill (opens the informational modal with a `Preview 2-Min Warning` test trigger).
  - `Sign Out` button (`signout-pill-top`, triggers deterministic hardware + storage cleanup in `SharedLabGuard`).

### 2.3 Responsive 12-Column Grid Breakpoints (`globals.css`)
- **Desktop (`> 1200px`):** `.workspace-content` centered up to `1360px` (`24px` padding; `.full-bleed` `100%` width on `/speaking-studio`), `.grid-12` with `24px` gap.
- **`<= 1200px`:** Compact `8px` topbar utility spacing.
- **`<= 1180px`:** `.col-8` and `.col-4` stack to `span 12`.
- **`<= 960px`:** Split-screen `/login` collapses to single column; sidebar switches to off-canvas mobile drawer; `.col-7`, `.col-6`, `.col-5`, `.col-4`, and `.col-3` stack cleanly to `span 12`.
- **`<= 520px`:** `.micro-tile-grid` collapses to single column.

---

## 3. Screen-by-Screen UI/UX Specification

### 3.1 School-Gated Auth & Self-Signup (`/login`)
- **Left Hero Panel (`.login-hero`):** Deep forest gradient (`#093E3A` → `#0F766E` → `#134E4A`) with subtle architectural arch SVG pattern, official **SpeakUp by Mualim** lockup on `.brand-surface-pill`, headline *"Build real English fluency in every school lab session"*, and the 60-minute Speaking-First Lab Standard ratio breakdown (`55%` Speaking, `33%` Writing & Grammar, `12%` Listening).
- **Right Auth Card (`.login-card`, `max-width: 448px`):**
  - Centered official **SpeakUp by Mualim** lockup on `#FFFFFF`, followed by a 2-tab `Sign In | Create Account` segmented control (`role="tablist"`).
  - **School Code Field (`#schoolCodeInput`):** Uppercase mono input + `Verify` button. Uses `shouldSkipBlurSchoolVerify` and single-flight `inFlightVerifyRef` so partial `< 3`-char blurs, already-verified codes, and `onBlur` + `onSubmit` clicks never fire duplicate lookups. Displays an emerald `Verified: {school.name}` confirmation or Crimson `role="alert"` banner.
  - **Sign In Mode:** Heading `Sign in to SpeakUp by Mualim`, Student ID or School Email (`2026-042` or email), Password, and `Shared Computer Lab Mode` Amber checkbox card (default checked).
  - **Create Account Mode:** Heading `Create your SpeakUp account`, Full Name + Cohort/Section 2-column row, Student ID/Email, Password + Confirm Password (`minLength={8}`), and `409` duplicate-account shortcut button (`Switch to Sign In`).

### 3.2 Student Dashboard (`/dashboard`)
- **Band 1 (8 / 4 Split):** `HeroLessonCard` (dark navy-to-teal gradient banner highlighting active unit/lesson with direct `Continue Lesson` CTA and speaking duration) + `SpeakingGoalRing` (SVG circular ring tracking verified speaking minutes against the `30 min` daily goal, honest `0 min` zero-start state for new accounts).
- **Band 2 (12-Col Strip):** `StageProgressBar` showing all 4 proficiency stages (`Foundation` → `Developing` → `Intermediate` → `Advanced`) and 20-unit overall completion percentage.
- **Band 3 & 4 (6 / 6 Splits):** `SpeakingWarmUpCard` (quick launch into curated Speaking Studio topics) + `AssignmentsRetriesCard` (dynamic lesson continuation & pending Coaching Retry count) followed by `WeeklySpeakingChart` (7-day PKT bar chart) + `CompetenciesCard` (5 skill bars).

### 3.3 4-Stage Learning Path & Unit Overview (`/learning-path`, `/units/[unitId]`)
- **Learning Path (`LearningPathClient.tsx`):** Stage filter pills (`All Stages`, `Foundation`, `Developing`, `Intermediate`, `Advanced`) and unit cards displaying `orderIndex` (`Unit 1`..`Unit 20`), unlock status (`Completed`, `Active`, `Locked`), focus skills, speaking target minutes, and percentage progress bar.
- **Unit Overview (`UnitOverviewClient.tsx`):** Stage-scoped horizontal `.path-strip` showing the 5 units in the current proficiency stage + `All Units (20)` link, unit objectives & *Why It Matters* panel, 5-lesson sequential list (`standard` → `standard` → `roleplay` → `standard` → `checkpoint`), and interactive 10–12 word Vocabulary Preview with IPA and Nastaliq Urdu glosses.

### 3.4 Five-Step Lesson Workspace (`/lessons/[lessonId]`)
- **Header & Controls:** `Unit {orderIndex} · {lesson.title}`, speaking/total minutes subtitle, and `Urdu Support: ON/OFF` toggle (`aria-pressed`) — intentionally free of premature Speaking Studio detour buttons so students complete structured scaffolding first.
- **Horizontal `FiveStepStepper` & `MasteryCriteriaBar`:** Students can preview steps freely, but a step badge only turns emerald once every mastery criterion passes; unmet attempted criteria render in strict Crimson Red.
  1. **Step 1 — Quick Warm-Up (`QuickWarmUp.tsx`):** Interactive `Spot the Slip` Pakistani L1 grammar check + real microphone warm-up (`>= 5s`, `>= 8 words` via Whisper) with Cobalt active recording banner and 16-bar live `AnalyserNode` meter.
  2. **Step 2 — Concept & Examples (`ConceptExamples.tsx`):** Scenario card, numbered Key Rules, L1 interference trap comparison (*Needs Revision* vs. *Natural English*), 5-turn `Model Dialogue` with `Play Full Dialogue` (`playDialogueSequence`), per-line TTS, `Hide/Show Urdu` toggle, and IPA pronunciation focus (`>= 2` audio listens or explicit silent-PC read-aloud fallback).
  3. **Step 3 — Guided Speaking (`GuidedCountdown.tsx`):** Speaking frame, echo shadow lines, real mic rehearsal (`>= 12s`, `>= 20 words`, `>= 1` target keyword), and in-memory `Play My Voice` self-review.
  4. **Step 4 — Grammar & Writing (`GrammarWritingTabs.tsx`):** 5-question 3-option MCQ quiz (`>= 80%` `4/5` pass gate, Crimson failed banner + `Retry Missed Questions` mode) paired with AI-evaluated Writing Lab (`40–120 words`, `>= 2` target keywords, `>= 70%` score, autosaved to `mualim_draft_lesson_${lesson.id}`).
  5. **Step 5 — Summary & Studio Handoff (`LessonSummaryHandoff.tsx`):** Awards `+50 Fluency XP` once Steps 1–4 are complete and hands off directly to `/speaking-studio?unit=...&lesson=...&topic=...`.

### 3.5 AI Speaking Studio (`/speaking-studio`)
- **Full-Bleed Split Workspace:** Left `StudioContextRail` (topic selector, task prompt, sentence-starter hints, verified active speaking timer, `Click to Speak` vs. `Hold to Speak` mode, optional `Space` shortcut, `0.85x / 1.0x / 1.15x` TTS speed, and `Mic & Headset Check` trigger opening `MicCheckModal`) + Right conversation column.
- **`TranscriptFeed` (`role="log"`, `aria-live="polite"`):** Distinct bubbles for `SpeakUp AI Coach` (with replay TTS button and gentle inline grammar tip callout) and `{FirstName} (You)` (with verified seconds pill, `+XP` emerald badge, and in-memory `Play My Voice` button).
- **`RecordingDock`:** Primary circular mic button turns Cobalt (`#1D4ED8`) with `mualimPulseRing` animation ONLY during active recording, flanked by Cancel and `End Session & View Feedback`. Preserves recorded blobs and transcripts in memory with 1-click `Retry Upload` / `Retry Coach Reply` banners if school Wi-Fi drops.

### 3.6 Speaking Feedback, Extra Practice Labs & Progress (`/feedback/[sessionId]`, `/practice/*`, `/progress`)
- **Speaking Feedback (`SpeakingFeedbackClient.tsx`):** Overall score banner, 6-dimension rubric bars (*Grammar Accuracy*, *Clear Pronunciation*, *Sentence Structure*, *Vocabulary Choice*, *Fluency & Pacing*, *Staying on Topic*), welcoming Pakistani English accent note, and 1–2 interactive 4-step `CoachingRetryCard` components (*What You Said* → *What Slipped* → *Why* → *Say This Improved Version Aloud* + bonus XP mic verification).
- **Writing & Grammar Lab (`/practice/writing-grammar`):** Unit-scoped writing drafts (`mualim_extra_draft_${unitId}`, isolated from lesson drafts) and on-demand 3-question AI grammar drills (`POST /api/practice/generate-drill`).
- **Vocabulary Lab (`/practice/vocabulary`):** Unit word cards with IPA, Nastaliq Urdu, neural TTS playback, and Whisper-verified spoken pronunciation (`matchSpokenVocabularyWord`).
- **My Progress (`/progress`) & Utility States:** 4 summary KPI cards (`Fluency XP`, `Daily Streak` in PKT, `Lessons Mastered`, `Verified Speaking Time`), per-unit mastery list, streaming `(student)/loading.tsx` skeleton (`prefers-reduced-motion` safe), and branded `error.tsx` / `not-found.tsx` recovery cards.

### 3.7 Teacher & Lab Coordinator Analytics Portal (`/teacher`)
- **Role-Adapted Chrome (`Sidebar.tsx`, `Topbar.tsx`):** Reuses the shared `AppShell` and `SharedLabGuard` while switching the navigation rail to `Cohort Analytics` and replacing student XP/speaking pills in the Topbar with a calm `School Analytics · Read-Only` teal badge.
- **4-KPI Summary Strip (`TeacherAnalyticsClient.tsx`):** `Active Learners (7d PKT)` (with at-risk count pill), `Verified Lab Speaking` (total & average minutes), `Lessons Mastered`, and `Avg Speaking Rubric`.
- **Analytics Insights Row:** Two side-by-side cards displaying **Top Coaching Focus Areas** (aggregated focus tags, affected student counts, retry completion rates — zero raw student transcripts) and **Proficiency Stage Distribution** (`Foundation`, `Developing`, `Intermediate`, `Advanced` skill-bar rows).
- **Cohort, Search & At-Risk Filter Bar:** Cohort selector (`All Cohorts` / per-section), student name search input, `Needs Attention (0 min / 7d)` toggle pill, conditional `Reset Filters` button, and **`Export Cohort CSV`** CTA triggering an OWASP CWE-1236 formula-safe RFC-4180 CSV download (`speakup-{schoolCode}-cohort-{date}.csv`).
- **School Cohort Roster Table:** Accessible table (`School cohort learner progress`) excluding staff profiles and displaying per-student cohort, proficiency stage badge, 7-day/total verified speaking minutes, lessons mastered, average rubric score, PKT streak, pending retries, and activity status.

### 3.8 Adaptive 3-Minute Spoken Placement Diagnostic (`PlacementInviteBanner` & `/placement`)
- **Dashboard First-Login Invite (`PlacementInviteBanner.tsx`):** Renders above Band 1 on `/dashboard` ONLY for fresh students who have neither completed nor skipped placement. Styled with Brand Teal/Emerald tokens (zero Cobalt), offering primary CTA `Take 3-Min Spoken Check (+30 XP)` (`/placement`) and secondary escape hatch `Start at Foundation Unit 1` (`POST /api/placement/skip` + toast).
- **3-Prompt Spoken Diagnostic Studio (`/placement`, `PlacementDiagnosticClient.tsx`):**
  - **Step Progress Pills:** `Prompt 1 · Everyday Routine`, `Prompt 2 · Past Event`, `Prompt 3 · Clear Opinion`, plus an already-completed summary guard card if the student revisits `/placement` after finishing or skipping.
  - **Active Prompt Card & Recording Dock:** Displays target duration badge, `Listen to Prompt` TTS button, sentence-starter frame, verified transcript review with `Play My Voice` & `Record Again`, 16-bar live `AnalyserNode` meter, and `Skip Check & Start at Unit 1` footer escape hatch.
  - **Strict Cobalt Active-Mic Rule:** Cobalt (`#1D4ED8` / `--cobalt-*`) activates **strictly** while `isRecording === true` (`.recording-dock.is-recording`, `.studio-mic-btn.recording`, `.studio-meter-seg.recording-lit`, and `.recording-status-pill`). Unmount and `mualim:signout` deterministically stop mic tracks, cancel TTS, and revoke all `URL.createObjectURL` blobs.
  - **Instant Stage-Unlock Result Card:** Displays recommended stage badge (`Foundation`, `Developing`, or `Intermediate` — `Advanced` remains earned), `+30 XP` emerald badge (synced immediately to the Topbar), verified speech seconds & word count, 3 skill bars (*Fluency & Pacing*, *Grammar & Tense Control*, *Vocabulary Range*), *Strength* & *Next Focus* cards, primary CTA `Start {Stage} Stage ({UnlockedUnitTitle}) →`, and secondary `View Full Learning Path` link.
