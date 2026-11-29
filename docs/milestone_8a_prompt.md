# Milestone 8A — Rigorous Mastery Gates, Live Criteria Checklists & Retry Loops

You are implementing **Milestone 8A** of **Mualim** (`mualim-web`): upgrading Mualim from participation-based checkmarks to **true mastery-based progression** with clear, visible pass criteria on every lesson step, a real speech depth & keyword gate, an **≥ 80% Grammar Retry-Missed-Questions loop**, and a **Pass/Revise (`≥ 70%`) Writing Evaluation gate**.

*(Note: Milestone 8B will follow next to expand unit vocabulary banks to 12–15 items and expand Step 4 exercises to 8 varied items per lesson.)*

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-8a-mastery-gates-criteria
   ```
2. Read these files first before editing:
   - `src/lib/curriculum/progress-logic.ts`
   - `src/lib/progress/actions.ts`
   - `src/lib/groq/schemas.ts`, `src/lib/groq/prompts.ts`
   - `src/app/api/writing/evaluate/route.ts`
   - `src/lib/speaking/helpers.ts` (`matchSpokenVocabularyWord`)
   - `src/components/features/lesson/QuickWarmUp.tsx`
   - `src/components/features/lesson/ConceptExamples.tsx`
   - `src/components/features/lesson/GuidedCountdown.tsx`
   - `src/components/features/lesson/GrammarWritingTabs.tsx`
   - `src/components/features/lesson/LessonWorkspaceClient.tsx`
3. **Non-Negotiable Invariants**:
   - **Transparent & Encouraging UX**: Never fail a student silently or with harsh red error screens. Always display a clear **Mastery Criteria Bar** showing what is already met (`✓`) and the exact remaining criterion (`○`) with one concrete tip to pass.
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. Zero forbidden exam-board/grade strings (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`).
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) remains strictly reserved for active microphone recording states and `:focus-visible` outlines.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.
   - **Deterministic Hardware Cleanup**: Any mic recording added to `QuickWarmUp.tsx` MUST stop all `MediaStreamTrack`s, close `AudioContext`, clear cached blobs on unmount, and listen to `'mualim:signout'`.

---

## 1. Centralized Pure Mastery Rules (`src/lib/curriculum/mastery-rules.ts`)

Create `src/lib/curriculum/mastery-rules.ts` as the single source of truth for all thresholds and pass evaluations (exported as pure, unit-testable functions):

```ts
export interface MasteryCheckItem {
  id: string;
  label: string;
  met: boolean;
  detail?: string;
}

export interface MasteryEvaluation {
  passed: boolean;
  checks: MasteryCheckItem[];
  coachingHint: string | null;
}
```

Implement these pure evaluators:
1. **`evaluateWarmUpMastery({ hasSpotTheSlip, spotSlipRevealed, verifiedDurationSec, transcript })`**:
   - Criteria:
     - If `hasSpotTheSlip`: `spotSlipRevealed === true` (`"Complete Spot the Slip"`).
     - `verifiedDurationSec >= 5` (`"Speak at least 5 seconds"`).
     - `countSpokenWords(transcript) >= 8` (`"Speak at least 8 words"`).
2. **`evaluateConceptMastery({ listenedCount, reviewedRulesAndTraps })`**:
   - Criteria:
     - `listenedCount >= 2` (`"Listen to at least 2 model examples or play the dialogue"`).
     - `reviewedRulesAndTraps === true` (or satisfied automatically once `listenedCount >= 2` + student confirms/clicks continue; if a lab PC has broken speakers, allow a clear fallback checkbox *"No speakers on this PC — I read the examples and traps aloud"*).
3. **`evaluateGuidedSpeakingMastery({ verifiedDurationSec, transcript, targetKeywords })`**:
   - Criteria (ALL 3 required):
     1. `verifiedDurationSec >= 12` (`"At least 12s of verified speech"`).
     2. `wordCount >= 20` (`"At least 20 spoken words"`).
     3. When `targetKeywords.length > 0`: at least **1** target keyword/phrase matched in `transcript` using `matchSpokenVocabularyWord` (or case-insensitive stem match) (`"Use at least 1 target lesson word/phrase"`).
   - Return a specific, encouraging `coachingHint` naming the exact missing item(s) (e.g., *"Good start — you spoke 7s (12 words). Try adding one more sentence using 'clarify' or 'collaborate'."*).
4. **`evaluateGrammarMastery({ correctCount, totalCount, missedQuestionIds })`**:
   - Threshold: **`scorePct >= 80`** (`Math.round((correctCount / totalCount) * 100) >= 80`).
   - Returns `{ passed, scorePct, correctCount, totalCount, missedQuestionIds, checks, coachingHint }`.
5. **`evaluateWritingMastery({ wordCount, targetRange, vocabularyUsedCount, score })`**:
   - Threshold (ALL 3 required):
     1. `targetRange === 'in_range'` (`"Target word count (40–120 words)"`).
     2. `vocabularyUsedCount >= 2` (`"Use at least 2 lesson keywords"`).
     3. `score >= 70` (`"Writing quality score ≥ 70%"`).
6. **`evaluateSpeakingSessionMastery({ lessonType, studentTurns, activeSpeakingSec, overallScore, retriedCardsCount })`**:
   - Standard lessons: `studentTurns >= 3`, `activeSpeakingSec >= 45`, `overallScore >= 65`, `retriedCardsCount >= 1`.
   - Checkpoint lessons (`lessonType === 'checkpoint'`): `studentTurns >= 3`, `activeSpeakingSec >= 60`, `overallScore >= 70`, `retriedCardsCount >= 1`.
7. **`evaluateUnitVocabMastery({ totalUnitVocab, verifiedOrPracticedCount })`**:
   - Requires `totalUnitVocab === 0 || (verifiedOrPracticedCount / totalUnitVocab) >= 0.75` (`≥ 75%` of unit vocabulary mastered) and expose a helper used on Unit Overview / Learning Path progress badges.

---

## 2. Server-Side Mastery Enforcement

1. **Writing Pass/Revise Gate (`src/lib/groq/schemas.ts`, `src/lib/groq/prompts.ts`, `src/app/api/writing/evaluate/route.ts`)**:
   - Extend `writingEvaluateResponseSchema` with:
     - `score: z.number().int().min(0).max(100)`
     - `passed: z.boolean()`
     - `revisionSteps: z.array(z.string().min(1).max(220)).max(2)`
   - Update the writing evaluator prompt to score the paragraph fairly (`0–100`) for Pakistani secondary-school learners on clarity, grammar/tense control, and prompt relevance, returning 1–2 concrete `revisionSteps` when improvements are needed.
   - Compute `passed` strictly server-side using `evaluateWritingMastery({ wordCount, targetRange, vocabularyUsedCount: vocabularyUsed.length, score })` so the LLM cannot accidentally pass an out-of-range or off-topic 12-word draft.
   - In `src/app/api/writing/evaluate/route.ts` (and `saveWritingDraftAction` / `LessonWorkspaceClient`), always persist the student's `writing_draft` and `writing_feedback`, **but** mark `lesson_progress.writing_evaluated = true` (and count Writing toward Step 4 completion) **only when `passed === true`**.
2. **Grammar ≥ 80% Mastery Gate (`src/lib/progress/actions.ts`)**:
   - Update `submitLessonGrammarAction`:
     - Grade dynamically across all questions in `lesson.content.grammarQs` (never hardcoded to 3!).
     - Compute `evaluateGrammarMastery` (`scorePct >= 80`).
     - Always save `grammar_answers` and `grammar_score` to `lesson_progress`, **but** set `grammar_checked = true` (and add step `4` to `completed_steps` once writing is also passed) **only when `passed === true`**.
     - Return `{ ok: true, score, total, scorePct, passed, missedQuestionIds, completedSteps, xpAwarded, newTotalXp }`.

---

## 3. Reusable Live Mastery Criteria Bar (`src/components/features/lesson/MasteryCriteriaBar.tsx`)

Create a compact, accessible component `MasteryCriteriaBar` (`role="region" aria-label="Step mastery criteria"`):
- Renders a clean horizontal strip of pill/check items:
  - Met criterion: subtle emerald pill with `Check` icon (`✓ 14s / 12s speech`).
  - Unmet criterion: subtle neutral/amber pill with `Circle` icon (`○ 12 / 20 words`).
- When all criteria are met, shows a calm emerald **"Step Mastered"** badge.
- When unmet after an attempt, renders `coachingHint` directly underneath in a warm amber tip box.

---

## 4. Wire Mastery Gates into Steps 1–4 UI Components

1. **Step 1 — `QuickWarmUp.tsx`**:
   - Upgrade the 15-second spoken warm-up to use real `createAudioRecorder()` + `POST /api/speaking/transcribe` (with Cobalt `#1D4ED8` active recording meter, Wi-Fi **Retry Upload** preserving `getLastBlob()`, and deterministic `'mualim:signout'` + unmount cleanup).
   - Render `MasteryCriteriaBar` showing:
     - `Spot the Slip revealed` (when `lc.spotTheSlip` exists)
     - `≥ 5s verified speech`
     - `≥ 8 spoken words`
   - Only call `onCompleteWarmUp()` (turning Step 1 green) when `evaluateWarmUpMastery(...).passed === true`.
2. **Step 2 — `ConceptExamples.tsx` & `LessonWorkspaceClient.tsx`**:
   - Track `listenedCount` in `ConceptExamples.tsx` whenever the student clicks **Hear Model**, **Listen** (on dialogue or pronunciation), or **Play Full Dialogue** (which counts as `2` immediately).
   - Render `MasteryCriteriaBar` (`Listen to ≥ 2 models or play the dialogue`), plus a clean accessible fallback toggle (*"My lab PC has no speakers — I read the examples and traps aloud"*) so broken-speaker lab PCs are never deadlocked.
   - Notify `LessonWorkspaceClient.tsx` (`onConceptMasteryChange(passed)`) so Step 2 only marks green (`✓ Done`) once the criteria are met (students can still freely browse/preview other steps if needed, or click Continue with a gentle reminder if Step 2 isn't mastered yet).
3. **Step 3 — `GuidedCountdown.tsx`**:
   - Build `targetKeywords` from the lesson's `rubricKeywords` + `pronunciationFocus[].word` (deduped) and display 3–5 compact target word chips right above the rehearsal button so students know which words to try using aloud.
   - After `POST /api/speaking/transcribe`, run `evaluateGuidedSpeakingMastery`.
   - Render `MasteryCriteriaBar` (`≥ 12s speech`, `≥ 20 words`, `≥ 1 target word/phrase`).
   - Only call `onCompleteRehearsal()` (turning Step 3 green) when `passed === true`. If unmet, display their transcript + the specific `coachingHint` and let them record again right away.
4. **Step 4 — `GrammarWritingTabs.tsx`**:
   - **Grammar tab**:
     - Render `MasteryCriteriaBar` (`Score ≥ 80%`).
     - When submitted and `scorePct < 80`:
       - Lock correct answers in green, show explanations for missed questions, and display a prominent **"Retry Missed Questions"** button (clears/unlocks only `missedQuestionIds` so the student fixes just what they missed without redoing correct answers!).
       - Turn Grammar green only when `scorePct >= 80`.
   - **Writing tab**:
     - Render `MasteryCriteriaBar` (`40–120 words`, `≥ 2 target keywords`, `AI Score ≥ 70%`).
     - When evaluated via `POST /api/writing/evaluate`:
       - Show the numeric score badge (e.g., `82 / 100 — Passed` in emerald, or `58 / 100 — Needs Revision` in calm amber) + `encouragingFeedback` + `revisionSteps` (when not passed).
       - Only mark Writing complete (and turn Step 4 green once Grammar is also ≥ 80%) when `passed === true`.

---

## 5. Tests, Verification & PR Prep

1. Create `tests/milestone8a.test.ts` (wired into `npm run test:all` in `package.json`) covering:
   - `evaluateWarmUpMastery` (rejects short/unrevealed attempts; passes with Spot-the-Slip + ≥5s + ≥8 words).
   - `evaluateGuidedSpeakingMastery` (rejects 2s "Hello okay"; rejects 15s with 0 target keywords; passes with ≥12s + ≥20 words + accent-tolerant target keyword match).
   - `evaluateGrammarMastery` (rejects 3/5 = 60% with exact `missedQuestionIds`; passes 4/5 = 80% and 5/5 = 100%).
   - `evaluateWritingMastery` (rejects below-range words, <2 keywords, or score <70; passes when all 3 hold).
   - `evaluateSpeakingSessionMastery` (standard 45s/65% vs checkpoint 60s/70%) and `evaluateUnitVocabMastery` (75% threshold).
   - Updated `writingEvaluateResponseSchema` validation.
2. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run curriculum:validate
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run the 3 invariant audits (zero forbidden terms, zero client secret leaks, strict Cobalt `#1D4ED8` contract).
4. Commit cleanly (never commit `.env.local`), push `feat/milestone-8a-mastery-gates-criteria` to `origin`, and report the PR link and verification summary.
