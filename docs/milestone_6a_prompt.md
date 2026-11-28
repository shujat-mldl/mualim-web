# Milestone 6A — Rich Lesson Schema & Interactive 5-Step Lesson UI (Phase 1)

You are implementing **Milestone 6A (Phase 1)** of **Mualim** (`mualim-web`): upgrading the 5-step lesson architecture and UI so every lesson can deliver deep, structured, Pakistani-context English learning (scenarios, Urdu-to-English interference traps, interactive model dialogues, pronunciation spotlights, scaffolded speaking, explained grammar, and writing checklists) while remaining **100% backwards-compatible** with existing lessons and preserving the ≥50% Speaking-First balance.

*(Phase 2 — Milestone 6B — will build the offline AI Curriculum Generator pipeline to populate all 40+ lessons across all 8 units into this exact verified schema.)*

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-6a-rich-lesson-ui-schema
   ```
2. Read these files first before editing:
   - `src/types/domain.ts`
   - `src/lib/curriculum/queries.ts`
   - `src/lib/curriculum/fallback-data.ts`
   - `src/components/features/lesson/QuickWarmUp.tsx`
   - `src/components/features/lesson/ConceptExamples.tsx`
   - `src/components/features/lesson/GuidedCountdown.tsx`
   - `src/components/features/lesson/GrammarWritingTabs.tsx`
   - `src/components/features/lesson/LessonWorkspaceClient.tsx`
   - `supabase/seed.sql` (inspect lesson `u1-l1` and `u4-l1`)
3. **Non-Negotiable Invariants**:
   - **100% Backwards-Compatible Schema**: Every new field added to `LessonContent` and `lessonContentSchema` MUST be `.optional()` so existing seeded lessons render cleanly without errors or missing-field fallbacks.
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. NEVER display `NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, or `Matric` anywhere in UI, types, or seed data.
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) is reserved **strictly** for active microphone recording states and `:focus-visible` outlines.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, zero React 19 lint warnings.
   - **Clean, Scannable UX (No Walls of Text)**: Use compact cards, interactive audio buttons, and collapsible sections so students stay engaged and spend ≥50% of their lesson speaking.

---

## 1. Upgrade `LessonContent` Type & Zod Schema (Backwards-Compatible)

Update `src/types/domain.ts` and `src/lib/curriculum/queries.ts` (`lessonContentSchema`) to support these optional rich fields:

1. **Step 1 — Scenario & Notice-the-Slip Warm-Up**:
   - `scenario?: { setting: string; role: string; goal: string }` — real-world Pakistani school/community context (e.g., *"School Science Exhibition in Lahore"*).
   - `spotTheSlip?: { prompt: string; slipSentence: string; correctedSentence: string; why: string }` — optional interactive 1-click "Reveal Fix" warm-up card before the 15-second spoken warm-up.
2. **Step 2 — Deep Concept, L1 Interference Traps, Model Dialogue & Pronunciation**:
   - `keyRules?: Array<{ title: string; rule: string; example: string }>` — 2–3 crisp, scannable sub-rules.
   - `l1Traps?: Array<{ commonSlip: string; naturalEnglish: string; urduHint: string; explanation: string }>` — common Urdu-to-English transfer mistakes (*"Watch Out For"*).
   - `modelDialogue?: Array<{ speaker: string; line: string; highlight?: string; urduGloss?: string }>` — 4–6 turn realistic dialogue between Pakistani students/teachers with audio playback.
   - `pronunciationFocus?: Array<{ word: string; stressGuide: string; ipa: string; tip: string }>` — 2–3 high-value words from the lesson (e.g., `ex-PER-i-ment`, `/ɪkˈsper.ɪ.mənt/`).
3. **Step 3 — Scaffolded Guided Speaking**:
   - `shadowLines?: string[]` — 2 short model sentences students can listen to and echo aloud before the 30-second verified rehearsal.
   - `speakingFrame?: string[]` — 3 structured sentence-starter lines (e.g., `1. Last week, ...`, `2. What stood out was ...`, `3. Overall, I learned ...`) shown inside the collapsible starter card.
4. **Step 4 — Explained Grammar & Writing Checklist**:
   - Extend each item in `grammarQs` with optional `explanation?: string` and `category?: 'error_spot' | 'connector' | 'tense' | 'structure'`.
   - Add `writingChecklist?: string[]` (3 concrete checklist items, e.g., *"Open with a clear time/place cue"*, *"Use at least 2 target vocabulary words"*, *"Close with one personal takeaway"*).

---

## 2. Upgrade the 5-Step Lesson UI Components

Keep every existing interaction intact and render the new sections cleanly whenever present:

1. **`src/components/features/lesson/QuickWarmUp.tsx` (Step 1)**:
   - If `lc.scenario` exists, render a clean **Real-World Scenario** card (Setting, Your Role, Goal) right below the lesson title.
   - If `lc.spotTheSlip` exists, render a compact interactive **"Spot the Slip"** card: shows `slipSentence`, lets the student click **Reveal Natural English**, and displays `correctedSentence` + `why` (calm emerald/amber styling, never harsh alarm red).
2. **`src/components/features/lesson/ConceptExamples.tsx` (Step 2)**:
   - Render `keyRules` (if present) as a neat 2–3 card summary grid right under the concept title + Urdu gloss.
   - Keep the existing **Needs Revision vs. Natural English** comparison + model examples.
   - If `l1Traps` is present, render a **"Common Urdu-to-English Traps (Watch Out)"** section showing each `commonSlip` → `naturalEnglish` + concise `explanation` (plus `UrduGloss` when `urduSupport` is ON).
   - If `modelDialogue` is present, render an interactive **Model Dialogue** card with:
     - Each speaker turn styled cleanly (alternating alignment or speaker badges), bolding `highlight` if present, and showing `urduGloss` when `urduSupport` is ON.
     - Per-line **Listen** button (`speakEnglishText(turn.line)`) AND a **Play Full Dialogue** button (plays lines sequentially with a clean Stop button and cancels cleanly on unmount and `'mualim:signout'`).
   - If `pronunciationFocus` is present, render a compact **Pronunciation & Stress Spotlight** strip showing `word`, `stressGuide`, `ipa`, `tip`, and a **Listen** button.
3. **`src/components/features/lesson/GuidedCountdown.tsx` (Step 3)**:
   - If `content.shadowLines` is present, render a compact **"1. Echo Model Lines (Optional Warm-Up)"** strip with **Listen** buttons right above the 30-second rehearsal.
   - Inside the collapsible **Need help starting? Show Sentence Starters** drawer, render `content.speakingFrame` as numbered fill-in-the-blank bullets (falling back to `content.speakStarter` when absent).
   - Keep all Milestone 5 real microphone + Whisper verification + Cobalt meter + Retry Upload behavior 100% intact.
4. **`src/components/features/lesson/GrammarWritingTabs.tsx` (Step 4)**:
   - In the **Grammar** tab:
     - Support 5–6 questions cleanly (with optional subtle category tag if `q.category` is present).
     - After `grammarChecked === true`, display each question's `q.explanation` (when present) in a calm callout below the options so students learn *why* the answer is right.
   - In the **Writing** tab:
     - If `lc.writingChecklist` is present, render an interactive 3-item **Before You Submit Checklist** (local checkboxes so students can self-check their paragraph before clicking **Check My Writing**).

---

## 3. Enrich One Flagship Lesson as Live Visual Proof (`u1-l1`)

Enrich **`u1-l1`** in BOTH `supabase/seed.sql` and `src/lib/curriculum/fallback-data.ts` with complete, high-quality, culturally authentic Pakistani-student content filling every new rich field:
- Realistic `scenario` & `spotTheSlip`
- 3 crisp `keyRules`
- 2 authentic `l1Traps` with accurate Urdu hints
- 5-turn `modelDialogue`
- 3 `pronunciationFocus` items
- 2 `shadowLines` & 3 `speakingFrame` bullets
- 5 progressive `grammarQs` (each with a clear `explanation`)
- 3 `writingChecklist` items

*(Leave all other lessons untouched in this PR so we verify backwards compatibility on them! Milestone 6B will generate all 40 rich lessons across `u1`–`u8`.)*

---

## 4. Tests, Verification & PR Prep

1. Add unit tests in `tests/domain.test.ts` (or a new `tests/milestone6a.test.ts` wired into `npm run test:all`) verifying:
   - `lessonContentSchema` accepts **both** legacy minimal lesson payloads (backwards compatibility) and rich Milestone 6A lesson payloads.
   - Malformed rich fields (e.g., empty `modelDialogue` speaker/line or invalid `category`) are caught cleanly by Zod.
   - Enriched `u1-l1` in `fallback-data.ts` passes strict `lessonContentSchema` validation and contains zero forbidden exam-board/grade strings.
2. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run the 3 invariant audits:
   - Zero forbidden board/grade terms (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`) in UI or `supabase/`.
   - Zero server secret references in `'use client'` files.
   - Strict Cobalt `#1D4ED8` color contract preserved.
4. Commit cleanly, push `feat/milestone-6a-rich-lesson-ui-schema` to `origin`, and report the PR link and verification summary.
