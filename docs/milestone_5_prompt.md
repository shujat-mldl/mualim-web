# Milestone 5 — Functionalizing All Remaining Simulated Features (Real Mic + AI Everywhere)

You are implementing **Milestone 5** of **Mualim** (`mualim-web`), replacing the final simulated/static learning interactions with real microphone verification and live Groq AI before production deployment on Vercel.

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-5-real-voice-and-dynamic-drills
   ```
2. Read these files first before editing:
   - `src/components/features/practice/VocabularyLabClient.tsx`
   - `src/components/features/lesson/GuidedCountdown.tsx`
   - `src/components/features/practice/WritingGrammarLabClient.tsx`
   - `src/lib/audio/recorder.ts`
   - `src/lib/groq/client.ts`, `src/lib/groq/schemas.ts`, `src/lib/groq/prompts.ts`
   - `src/lib/speaking/helpers.ts`, `src/lib/events/student-events.ts`
   - `src/lib/progress/actions.ts`
3. **Non-Negotiable Invariants**:
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. NEVER display `NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, or `Matric` anywhere in UI, API prompts (other than negative guardrails), or seed data.
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) is reserved **strictly** for active microphone recording states and `:focus-visible` outlines. Idle primary CTAs use Brand Green (`#047857`).
   - **Server-only secrets**: `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` must never appear in any `'use client'` file.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.
   - **Deterministic hardware cleanup**: Every new microphone flow MUST stop all `MediaStreamTrack`s, close `AudioContext`, clear cached blobs on unmount, AND listen to `'mualim:signout'` (`dispatchLabSignOut`) so Shared Lab sign-out stops the mic immediately.

---

## 1. Real Microphone + Whisper Verification in Vocabulary Lab (`/practice/vocabulary`)

Currently, `src/components/features/practice/VocabularyLabClient.tsx` simulates pronunciation verification with a `1100ms` `setTimeout` without recording audio. Replace this with real voice verification:

1. **Accent-Tolerant Word Matcher (`src/lib/speaking/helpers.ts`)**:
   - Add a pure, exported helper:
     ```ts
     export function matchSpokenVocabularyWord(
       targetWord: string,
       transcript: string
     ): { matched: boolean; normalizedTranscript: string }
     ```
   - Normalize both strings (lowercase, strip punctuation, collapse whitespace).
   - Match if:
     - The exact target word (or multi-word phrase) appears as a whole word/phrase in the transcript, OR
     - A minor inflection/stem matches (e.g., plural `-s`/`-es`, `-ed`, `-ing` for words ≥ 4 chars), OR
     - For single words ≥ 5 characters, a gentle Levenshtein edit distance `<= 1` matches any token in the transcript (so Pakistani English accent variations or minor Whisper spelling differences don't unfairly reject a clear pronunciation).
   - Strictly return `{ matched: false }` if `transcript.trim()` is empty.

2. **Real Audio Capture in `VocabularyLabClient.tsx`**:
   - Replace the `1100ms` timeout in `handleSayAloud` with `createAudioRecorder()` from `src/lib/audio/recorder.ts`.
   - Enforce a **single-card recording lock** (only one vocab card can record at a time; clicking **Stop & Check** ends recording and submits to `POST /api/speaking/transcribe`).
   - Show an active Cobalt (`#1D4ED8`) recording indicator + compact live `AnalyserNode` meter + **Cancel** button while recording.
   - On `POST /api/speaking/transcribe` response:
     - If `verifiedDurationSec <= 0` or empty transcript: show an inline friendly notice (*"We didn't catch clear speech — check your headset mic and say the word aloud again."*) and do **not** award XP.
     - If `matchSpokenVocabularyWord(card.word, transcript).matched` is `true`: call `toggleVocabProgressAction({ unitId: card.unitId, word: card.word, pronunciationVerified: true })`, mark the card verified, show a positive toast (including `"Heard: ..."`), and call `dispatchFluencyXpUpdate({ delta: 5 })` (only when newly verified) so the Topbar XP pill updates live.
     - If `matched` is `false`: show a calm, supportive hint (*"We heard \"...\" — click Listen once and try saying \"&lt;word&gt;\" clearly."*) without marking verified.
   - **Wi-Fi Resilience**: If `/api/speaking/transcribe` fails due to network/5xx, preserve `recorder.getLastBlob()` and offer a one-click **Retry Upload** button on that card.
   - **Hardware Cleanup**: Clean up recorder on unmount and on the `'mualim:signout'` window event.

---

## 2. Real Microphone + Whisper Verification in Lesson Step 3 (`GuidedCountdown.tsx`)

Currently, `src/components/features/lesson/GuidedCountdown.tsx` runs a 30-second countdown timer and marks Step 3 complete even if the student never says a word. Upgrade it to verify real speech:

1. **Real Mic Capture Alongside the 30s Rehearsal Timer**:
   - Wire `createAudioRecorder()` into `GuidedCountdown.tsx`.
   - Clicking **Start 30-Second Rehearsal** opens the microphone (`recorder.start({ onLevels })`), turns the live rehearsal banner Cobalt (`#1D4ED8`) with the live 16-segment `AnalyserNode` meter, and starts the 30-second countdown.
   - Handle mic permission/device errors cleanly using `mapAudioError(error)`.
   - When the student clicks **Finish & Verify Rehearsal** (or when the 30s timer hits `0`), stop the recorder (`await recorder.stop()`) and upload to `POST /api/speaking/transcribe`.
2. **Real Speech Verification Gate**:
   - Require `verifiedDurationSec >= 2` and a non-empty `transcript` before calling `onCompleteRehearsal()`.
   - When verified:
     - Display a calm, encouraging confirmation card showing what was heard (transcript snippet + verified seconds, e.g., `12s of clear speech verified`) and mark Step 3 complete via `onCompleteRehearsal()`.
   - When silent (`verifiedDurationSec < 2` or empty transcript):
     - Do **not** mark Step 3 complete. Display a friendly inline notice (*"We didn't hear enough clear speech yet — speak 2–3 sentences aloud using the starter above and try again."*).
   - **Wi-Fi Resilience**: If `/api/speaking/transcribe` fails, preserve `recorder.getLastBlob()` and show a **Retry Upload** button + **Record Again** button so the student doesn't lose their 30-second rehearsal.
   - **Hardware Cleanup**: Guarantee `recorder.cancel()` + `clearLastBlob()` on Cancel, unmount, and `'mualim:signout'`.

---

## 3. AI-Generated Fresh Drills in Extra Writing & Grammar Practice

Keep the instant static drills from `getExtraPracticeContentForUnit(selectedUnit)` as the immediate default on load (zero latency), and add a **"Generate Fresh Drill"** capability powered by Groq:

1. **New API Route (`src/app/api/practice/generate-drill/route.ts`)**:
   - Authenticate with `authenticateSpeakingApi()` (fail-closed `503`/`401` in production; `dev_preview` only when `NODE_ENV !== 'production'`).
   - Rate-limit with `await checkDistributedRateLimit(\`practice-drill:\${auth.userId}\`, 20, 60 * 60 * 1000)`.
   - Validate request body with a new Zod schema in `src/lib/groq/schemas.ts`:
     - `{ unitId, unitTitle, stage, focusSkills, mode: 'grammar' | 'writing' }`
   - Use `getGroqClient()` with `GROQ_MODELS.llm` (`openai/gpt-oss-120b` via env override), `withGroqResilience`, `logSanitizedGroqError`, and `response_format: { type: 'json_object' }`.
   - Validate AI output with strict Zod schemas:
     - For `mode === 'grammar'`: returns `questions` (array of 3 fresh MCQs `{ id, prompt, opts (4 strings), ans (must match one of opts), explanation }`) tailored to Pakistani secondary-school students and the unit's `focusSkills` (zero exam board / grade / CEFR mentions).
     - For `mode === 'writing'`: returns `{ prompt, placeholder, rubricKeywords (4–6 strings), sampleTip }` tailored to the unit.
   - Provide a clean deterministic fallback in non-production if `GROQ_API_KEY` is unset; fail closed (`503`) in production.
2. **Wire into `WritingGrammarLabClient.tsx`**:
   - Add a **Generate Fresh Drill** button in both the Grammar tab and Writing tab (with loading spinner + error toast on failure).
   - When fresh grammar questions are generated, render and grade them cleanly (including showing each question's concise `explanation` after checking; note: since AI-generated questions are dynamic, grade them cleanly and still support checking/feedback without breaking `submitExtraGrammarAction` on the default unit drills).
   - When a fresh writing prompt is generated, switch the prompt + target keywords cleanly so `/api/writing/evaluate` evaluates the student's paragraph against the fresh prompt and keywords.

---

## 4. Live Topbar XP Sync & Shared Lab Login Polish

1. **Live Topbar XP Across All Practice & Lesson Flows**:
   - Dispatch `dispatchFluencyXpUpdate` whenever a student earns XP in:
     - `VocabularyLabClient.tsx` (`+5 XP` on newly verified pronunciation)
     - `LessonWorkspaceClient.tsx` / `GrammarWritingTabs.tsx` (on lesson milestone or grammar XP awards, using `xpAwarded` / `newTotalXp` returned by server actions if present)
     - `WritingGrammarLabClient.tsx` (on extra grammar drill XP award)
2. **Clean Shared-Lab Login Form (`src/app/(auth)/login/page.tsx`)**:
   - Ensure no stale demo email/password is pre-filled and set `autoComplete="off"` on the password/email inputs when Shared Computer Lab Mode is checked so shared-lab browsers don't auto-populate the previous student's credentials.

---

## 5. Tests, Verification & PR Prep

1. Add unit tests in `tests/speaking.test.ts` (or a new `tests/milestone5.test.ts` wired into `npm run test:all`) covering:
   - `matchSpokenVocabularyWord`: exact match, punctuation/case insensitivity, multi-word phrases, minor inflection (`-s`/`-ed`), 1-char accent/transcription tolerance on longer words, empty/silence rejection, and wrong-word rejection.
   - Fresh drill Zod schemas (`practiceDrillRequestSchema`, `practiceGrammarDrillResponseSchema`, `practiceWritingDrillResponseSchema`), including verifying `ans` exists in `opts`.
2. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run the 3 invariant audits:
   - Zero forbidden board/grade terms (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`) in UI or `supabase/`.
   - Zero server secret references (`GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `groq-sdk`) in `'use client'` files.
   - Strict Cobalt `#1D4ED8` color contract preserved across all new mic UIs.
4. Commit cleanly, push `feat/milestone-5-real-voice-and-dynamic-drills` to `origin`, and report the PR link and verification summary.
