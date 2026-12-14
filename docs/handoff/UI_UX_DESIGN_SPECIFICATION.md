# SpeakUp by Mualim — UI/UX Design Specification

**Document Path (Target Repository Location):** `docs/handoff/UI_UX_DESIGN_SPECIFICATION.md`  
**Audience:** Product Designers, Frontend Engineers & QA Automation  
**Official Product Name:** **SpeakUp by Mualim**  
**Status Date:** December 2026 *(Synced to Unified Daylight Navigation, Guided Today Learning Studio & Interactive Stage Redesign)*

---

## 1. UX Design Principles for Pakistani School Computer Labs

1. **50%+ Active Student Speaking Standard:** Every screen prioritizes spoken English output over silent clicking. Speaking counters increment strictly from Whisper-verified speech seconds—never passive reading, TTS playback, or tab idle time.
2. **Zero External Exam-Board or Grade-Level Labels:** Navigation, badges, and progress rings organize learning strictly across four unified proficiency stages (`Foundation` → `Developing` → `Intermediate` → `Advanced`), with zero external exam-board or grade-level labels anywhere in the product.
3. **Strict Semantic Color Discipline:**
   - **Brand Forest Teal (`#04483C` / `--brand-forest`) & Brand Teal (`#0F766E` / `--teal-600`):** Primary CTAs, active stage pills, and verified states (`>= 5.47:1` white-text contrast). Vibrant SpeakUp Emerald (`#20A854` / `--brand-up`) is reserved for decorative highlights and never placed behind white body text. Generic purple/violet AI gradients are forbidden.
   - **Cobalt (`#1D4ED8` / `--cobalt-600`):** Strictly reserved for active microphone recording states (`isRecording === true`), live recording waveforms/banners, and keyboard `:focus-visible` outlines (`2px solid #1D4ED8`, `2px` offset).
   - **Guardrail Crimson (`#991B1B` / `#B91C1C`):** Exclusively unmet mastery gates, wrong quiz choices, and recoverable error alerts.
   - **Amber (`#92400E` / `#B45309`):** Nastaliq Urdu gloss cards (`.urdu-gloss`), common speaking-slip comparison boxes, Star Streak highlights, and Shared Computer Lab Mode inactivity warnings.
4. **Shared Workstation Privacy by Default:** Shared Computer Lab Mode defaults ON at login, disables form autofill (`autoComplete="off"`), displays an inactivity reminder at `T - 120s`, and wipes `localStorage`, `sessionStorage`, TTS LRU blobs, and active `MediaRecorder` tracks on sign-out (`mualim:signout`).
5. **Expressive Coach Companion (`SpeakUpCoachAvatar.tsx`):** Scalable geometric vector SVG companion (`calm`, `natural`, `fast`, `gym`, `celebrating` expressions) that animates subtle emerald sound waves during Orpheus TTS playback and switches to a Cobalt recording ring strictly when `isRecording === true`.

---

## 2. Unified Daylight Navigation Header & Slide-Over Menu Drawer (`AppShell.tsx`, `Topbar.tsx`, `Sidebar.tsx`)

- **Unified Daylight Primary Navigation Header (`Topbar.tsx`):**
  - Renders a consistent elevated Daylight white header (`.topbar.topbar-elevated`) with `<BrandLogo variant="lockup" size={24} surface="light" />` across all student routes inside a centered `1320px` Daylight `.workspace-content` container (full-bleed only on `/speaking-studio`).
  - **Left & Primary Navigation Cluster:** Universal Slide-Over Menu Drawer button (`aria-controls="mainSidebar"`, `Expand sidebar` / `Collapse sidebar`, `Menu` icon + label), official `<BrandLogo variant="lockup" />` home link to `/dashboard`, Desktop Primary Navigation Pill Bar (`Today`, `Learning Path`, `Speaking Studio`, `Practice`, `Progress`, visible at `>= 1080px`), and a compact **`← Today`** back-pill (`.hud-back-today-pill`) on inner student routes below `1080px`.
  - **Right Cluster:** Daily Speaking Pulse pill, live Fluency XP counter (`.xp-pill-top`, `mualim:fluency-xp-update`), global 1-click **`Urdu: ON / OFF`** persistence toggle synced live across all components via `mualim:urdu-support-update`, `Shared Lab Mode` modal trigger, avatar initials chip, and `Sign Out` button with zero horizontal overflow at `1280px` desktop and `390px` mobile.
- **Universal Slide-Over Menu Drawer (`Sidebar.tsx` `#mainSidebar`):**
  - Opens smoothly on demand on both desktop and mobile with body scroll lock (`overflow: hidden`), keyboard `Tab` focus trap, `Escape` dismissal, focus restoration, and full official lockup (`/brand/speakup-by-mualim-lockup.png`).
  - `/teacher` preserves its clean Daylight Analytics layout and switches the topbar badge to `School Analytics · Read-Only`.

---

## 3. Screen-by-Screen Guided Studio & Stage Architecture

### 3.1 School-Gated Auth & Self-Signup (`/login`)
- Split-screen hero (`.login-hero`) with official lockup on `.brand-surface-pill` and Speaking-First Lab ratio breakdown paired with the single-flight School Code lookup (`#schoolCodeInput`) and `Sign In | Create Account` segmented card.

### 3.2 Guided Today Learning Studio (`/dashboard`)
- **Daylight Bento + Guided Lesson Spine (`TodayStudioClient.tsx`, `loadTodayStudioViewModel`):**
  - **Top Welcome & Context Bar:** Displays proficiency stage, cohort, and school eyebrow, personal greeting (`Assalam-o-Alaikum, <FirstName>`), Streak & Overall Path Mastery pills, and a grouped 20-unit focus selector (`aria-label="Select study unit"`, synced to `?unit=uX`) directly above `<PlacementInviteBanner />`.
  - **Band 1 (8+4 Responsive Grid):**
    - **Today’s Guided Mission Spotlight Card (`.today-mission-hero`):** Deep-Forest (`#04483C`) to Emerald-Teal (`#0F766E`) hero featuring `<SpeakUpCoachAvatar size={86}>`, active/next lesson spotlight (or Locked Stage Preview callout with 1-click return to current unit), conditional Nastaliq `<UrduGloss />`, 5-Step Lesson Readiness Track (`role="progressbar"`), `Continue Lesson →` / `Start Lesson →`, `Hear Coach Briefing` Orpheus audio playback, and `Unit Overview` link.
    - **Today’s Speaking Goal & Quick-Speak Launchpad Card (`.today-speaking-card`):** Circular `#0F766E` speaking goal ring + 7-day mini bars, `7-Day Pulse` slide-over analytics drawer trigger, and an Instant 2-Min Voice Warm-Up deck launching directly into `Speak with AI Coach →`, `0.85x Calm Pace`, or `2-Up Classmate Partner`.
  - **Band 2 (7+5 Responsive Grid):**
    - **Guided 5-Lesson Unit Spine (`.today-lesson-spine-card`):** Connected vertical `L1..L5` track showing mastery state, lesson type (`Standard` / `Roleplay` / `Unit Checkpoint`), speaking/total minutes, 5-step completion dots, and direct `/lessons/<id>` actions.
    - **Practice & Coaching Bento Stack:** 3-word Vocabulary Flashcard Preview with 1-click Orpheus audio & `?unit=uX&q=<word>` links, SpeakUp Skill Gym card (`<SpeakUpCoachAvatar variant="gym" />` linking to Grammar Puzzle Deck & `#writing` Guided Writing Pad), and Coaching & Skill Pulse card opening `/feedback/<sessionId>` retries or the **7-Day Pulse & 5-Skill Mastery** slide-over sheet (`SpeakingGoalRing`, `StageProgressBar`, `CompetenciesCard`, `WeeklySpeakingChart`, `AssignmentsRetriesCard`).

### 3.3 Connected Unit Quest Hub & One-Beat-at-a-Time Lesson Stage (`/units/[unitId]`, `/lessons/[lessonId]`)
- **Unit Quest Hub (`UnitOverviewClient.tsx`):** Stage-scoped horizontal `.path-strip` + `All Units (20)` link, `<SpeakUpCoachAvatar>` progress hero with `/dashboard?unit=uX` Today's Studio link, Connected 5-Node Lesson Quest Path (`L1`..`L5 Checkpoint`), and searchable Interactive Vocabulary Preview Deck with Orpheus playback.
- **5-Step Interactive Stage Player (`LessonWorkspaceClient.tsx`, `FiveStepStepper.tsx`, `LessonCoachDock.tsx`):**
  - Connected 5-step track stepper (`.stepper-connected`) with roving keyboard navigation and persistent bottom **`LessonCoachDock`** (`Hear Coach Tip`, `0.85x Calm / 1.0x Natural / 1.15x Fast` pace switcher, and step-specific Nastaliq Urdu Coach Hint popover).
  - **Step 1 (`QuickWarmUp.tsx`):** Split Mission Ticket + tap-to-flip `Spot the Slip` ear check alongside a face-to-face `<SpeakUpCoachAvatar>` 15-second Whisper voice stage.
  - **Step 2 (`ConceptExamples.tsx`):** 4-beat Stage Switcher (`Rule & Model Voices` with immediate Beat-1 model audio examples → `Common Speaking Slips` flip cards → `Karaoke Dialogue` with `Show/Hide Urdu` toggle → `Stress & Pronunciation` spotlight).
  - **Step 3 (`GuidedCountdown.tsx`):** 2-tab Cue Deck (`Speaking Frame & Target Words` with live-lighting keyword chips + `Echo & Shadow Lines`) beside the face-to-face 30-second rehearsal stage.
  - **Step 4 (`GrammarWritingTabs.tsx`):** 1-Card-at-a-Time tactile `.puzzle-slot` Grammar Card Deck (with synchronous auto-advance, `Card Deck` / `Full Sheet` toggle, and missed-question retry) + Live-Keyword Writing Studio (`#lessonWritingInput`, 40–120 word gauge).
  - **Step 5 (`LessonSummaryHandoff.tsx`):** Celebrating coach milestone launchpad (`+50 Fluency XP`) with connected links to Speaking Studio, Unit Quest Hub, Vocab Deck, Skill Gym, and Today's Studio.

### 3.4 Face-to-Face AI Speaking Studio, 2-Up Partner Lab & Voice-Duel Feedback (`/speaking-studio`, `/feedback/[sessionId]`)
- **Connected Studio HUD & Coach Spotlight (`SpeakingStudioClient.tsx`, `StudioContextRail.tsx`, `TranscriptFeed.tsx`, `RecordingDock.tsx`):**
  - Accepts `?speed=0.85|1.0|1.15`, `?mode=coach|partner`, `?unit=`, `?lesson=`, and `?topic=` directly from Today's Studio launch pills and lessons.
  - Features the **Face-to-Face `<SpeakUpCoachAvatar size={104}>` Spotlight Banner**, live Orpheus speaking sync, turn progress dots, interactive Starter Cue Chips, Glass Conversation Stream, and Cobalt-only tactile `.studio-mic-btn` Recording Dock with `Mic & Speakers Check` (`✓ Mic Ready`) and Wi-Fi recovery (`Resend Saved Audio` / `Retry Coach Reply`).
- **2-Up Shared-PC Classmate Partner Lab (`PartnerTurnStage.tsx`):** 4-round baton-pass rehearsal for `Partner A` & `Partner B` sharing one lab desktop (`autoComplete="off"` editable names, Orpheus starter audio, Groq Whisper `/api/speaking/transcribe` verification, Cobalt strictly while recording, `Pass Mic to Partner`, and 1-click switch to `1-on-1 AI Coach`).
- **6-Axis Fluency Radar & Voice-Duel Retries (`SpeakingFeedbackClient.tsx`, `CoachingRetryCard.tsx`):**
  - `<SpeakUpCoachAvatar>` + Fluency Score Ring hero with Today's Studio & Lesson links, pure-SVG **6-Axis Spoken Fluency Radar Polygon** (`viewBox="0 0 260 220"`), all 6 `.skill-row` rubric bars, accent-neutrality note, `All Cards` / `Needs Retry` deck filter, and side-by-side **Voice-Duel Comparison Cards** (`1. What You Said` vs. `2. Try Saying It Like This`) with dual-speed **`0.85x Slow`** and **`1.0x Natural`** coach audio + live target-word match check.

### 3.5 Tactile Flashcard Vocabulary Deck & Sweatband Coach Skill Gym (`/practice/vocabulary`, `/practice/writing-grammar`)
- **Vocabulary Flashcard Studio (`VocabularyLabClient.tsx`):** Wired to `?unit=uX&q=<word>&view=deck|grid` with live Topbar Urdu sync, **1-Card-at-a-Time Flashcard Deck** (`Study Open` vs. `Recall Flip Challenge`, `ArrowLeft`/`ArrowRight` keyboard nav, `Shuffle Deck`, `0.85x Slow` / `1.0x Natural` / `Hear Sentence` audio, Whisper `Say Aloud to Verify (+5 XP)` with Cobalt-only recording meter, quick-jump word chips) and a 1-click **`All Cards Grid`** mode with per-card `Focus in Deck`.
- **SpeakUp Skill Gym (`WritingGrammarLabClient.tsx`):** Features `<SpeakUpCoachAvatar variant="gym" />`, zero-penalty **Star Streak (`★ Streak`)**, `#writing` hash deep-link awareness, 1-Card-at-a-Time `.puzzle-slot` word-tile Grammar Deck (`Card Deck` / `Full Sheet` + `Generate Fresh AI Drill`), and Split Live-Keyword Guided Writing Studio (`Evaluate Writing`, 40–80 word gauge, live-lighting keyword chips, collapsible model sample).

### 3.6 Connected 4-Stage Quest World Map, Mastery Passport, Placement & Teacher Analytics (`/learning-path`, `/progress`, `/placement`, `/teacher`)
- **4-Stage / 20-Unit Quest World Map (`LearningPathClient.tsx`):** Groups units into themed `Foundation`, `Developing`, `Intermediate`, and `Advanced` stage worlds with 2-column winding `.roadmap-node` cards, circular SVG mastery rings, 5 lesson mini-orbs (`L1..L5`), Stage Checkpoint 1 & 2 banners, `Focus Today ↗` quick-jumps, and `Quest World Map` / `Structured Index` (`?view=structured`) toggle.
- **Student Mastery Passport (`/progress`, `ProgressUnitList.tsx`):** Deep-Forest/Teal passport hero with `<SpeakUpCoachAvatar>` and overall mastery ring, 5 deterministic **Earned Fluency Milestone Badges**, pure-SVG **5-Competency Pentagon Chart** paired with accessible progressbars and `WeeklySpeakingChart`, and a stage-filterable 20-Unit Passport Grid.
- **Spoken Placement Diagnostic (`/placement`) & Teacher Portal (`/teacher`):** Preserves the 3-prompt spoken placement check with instant stage unlock (`+30 XP`) and the read-only school cohort analytics dashboard with formula-safe CSV export.
