# Milestone 3B — AI Speaking Studio & Feedback UI (Wiring the Audio Engine + Groq APIs)

You are implementing **Milestone 3B** of **Mualim** (`mualim-web`), a Speaking-First English learning platform for Pakistani secondary-school students in shared computer labs (thousands of concurrent students, budget USB headsets, variable school Wi-Fi).

## 0. Branch & Ground Rules
1. Confirm you are on an up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-3b-speaking-studio-feedback-ui
   ```
2. Read these reference files first before editing:
   - `AGENTS.md`
   - `docs/mualim_speaking_first_english_learning_platform_phase_1_prototype.html` (visual layout & interaction reference for Speaking Studio and Speaking Feedback)
   - `src/lib/audio/recorder.ts`, `src/lib/audio/speaker-test.ts`, `src/components/features/speaking/MicCheckModal.tsx`
   - `src/lib/groq/schemas.ts`, `src/lib/speaking/api-auth.ts`, `src/lib/speaking/helpers.ts`
   - `src/app/api/speaking/{session,transcribe,turn,feedback,retry}/route.ts`
   - `src/app/globals.css` (CSS variables & semantic color tokens)
3. **Non-Negotiable Invariants**:
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. NEVER display `NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, or `Matric` anywhere in UI text, labels, or comments visible to users.
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) is reserved **strictly** for active microphone recording states and `:focus-visible` outlines. Idle primary CTAs use Brand Green (`#047857`).
   - **Server-only secrets**: `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` must never be imported or referenced in any `'use client'` file.
   - **TypeScript strictness**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, zero React 19 lint warnings.
   - **Deterministic hardware cleanup**: Always stop every `MediaStreamTrack` and close any `AudioContext` on stop, unmount, modal close, or navigation.

---

## 1. Surgical Backend Polish (Before Wiring the UI)
Fix these 3 small production-readiness gaps identified during the Milestone 3A review:

1. **Sanitized Server-Side Error Logging**:
   - In `src/app/api/speaking/transcribe/route.ts`, `src/app/api/speaking/turn/route.ts`, and `src/app/api/speaking/feedback/route.ts`, update the Groq `catch (error)` blocks to log a sanitized object via `console.error` (e.g. route name, `status` if present, `name`, `message` — never API keys, raw audio, or stack traces) before returning the student-friendly `503` JSON response.
2. **Atomic Feedback Transition Guard (`src/app/api/speaking/feedback/route.ts`)**:
   - Prevent concurrent requests to `POST /api/speaking/feedback` from inserting duplicate `coaching_cards` rows:
     - Update `speaking_sessions` with `.eq('id', sessionId).eq('user_id', userId).eq('status', 'in_progress').select('id')`.
     - Only insert `coaching_cards` if that atomic transition returned `1` row; if `0` rows were updated (another request just completed it), re-read the persisted `speaking_sessions` + `coaching_cards` and return the existing feedback payload (`200`).
     - If `coaching_cards` insert fails after transitioning, log the error clearly and return `500` so the student can safely retry.
3. **Tighter Per-Turn Duration Cap (`src/lib/groq/schemas.ts`)**:
   - Tighten `speakingTurnRequestSchema.shape.durationSec` from `max(300)` to `max(120)` (a single conversational speaking turn should not exceed 2 minutes) and align any matching helper constants/tests.

---

## 2. Server Data Loaders & Preference Action

Create `src/lib/speaking/loader.ts` (strictly server-only, uncached, RLS-scoped):
1. `loadSpeakingStudioContext(searchParams)`:
   - Loads the authenticated student's profile preferences (`mic_mode`, `space_shortcut`, `urdu_support`, `current_stage`, `fluency_xp`, `daily_speaking_goal_min`) from `profiles` (with `dev_preview` fallback strictly when `NODE_ENV !== 'production'` and Supabase is unconfigured).
   - Resolves optional query parameters `?unit=...&lesson=...&topic=...` against the cached curriculum (`getAllUnitsWithLessons()`) to pre-fill `topicTitle`, `taskPrompt`, `unitId`, and `lessonId` when the student arrives from Lesson Step 5 or a Dashboard Warm-Up card.
   - Provides a clean list of 3–4 curated stage-appropriate warm-up topics when entering `/speaking-studio` directly without query params.
   - Also loads today's verified active speaking seconds (`speaking_sessions`) so the Studio header reflects real daily progress.
2. `loadSpeakingFeedbackSession(sessionId)`:
   - Validates `sessionId` is a UUID (return `null` otherwise so the page calls `notFound()`).
   - In Supabase mode, fetches the `speaking_sessions` row scoped to `user_id = auth.uid()` along with its `coaching_cards` and chronological `speaking_turns` count. Returns `null` if not found or not owned by the current student.
   - In `dev_preview` mode (`NODE_ENV !== 'production'`), reads from `getDevPreviewSessionStore().get(sessionId)`.

Add `updateSpeakingPreferencesAction` in `src/lib/progress/actions.ts` (Zod-validated Server Action):
- Allows updating only `mic_mode` (`'click' | 'hold'`) and `space_shortcut` (`boolean`) on `profiles` for `auth.uid()` (permitted by `protect_profile_sensitive_columns` trigger).
- Returns `{ ok: true }` (no-op success in `dev_preview` mode).

---

## 3. Build the AI Speaking Studio (`/speaking-studio`)

Replace the placeholder in `src/app/(student)/speaking-studio/page.tsx` with a Server Component that loads context via `loadSpeakingStudioContext` and renders `src/components/features/speaking/SpeakingStudioClient.tsx`.

Split the UI cleanly into modular components under `src/components/features/speaking/`:
- `SpeakingStudioClient.tsx` — top-level state machine & 3-zone layout
- `StudioContextRail.tsx` — Zone 1 (left rail on desktop, collapsible top summary on smaller screens)
- `TranscriptFeed.tsx` — Zone 2 (scrollable live transcript with Coach/Student bubbles & inline tips)
- `RecordingDock.tsx` — Zone 3 (bottom recording bar, live 16-segment `AnalyserNode` meter, Retry Upload banner, View Feedback CTA)

### Required Behavior & School-Lab UX Details:
1. **3-Zone Layout (Auto-Collapsed 64px Sidebar)**:
   - Keep the existing auto-collapsed 64px icon sidebar from `AppShell`/`Sidebar` on `/speaking-studio`.
   - **Zone 1 (Context & Controls Rail)**:
     - Current Topic title & task prompt (with a "Change Topic" selector before the first student turn is recorded).
     - Verified Active Speaking timer (`MM:SS`, updated from `activeSpeakingSec` returned by `/api/speaking/turn`), student turn counter, and target indicator (`Goal: 3–4 turns, ≥50% active speaking`).
     - **Mic & Speakers Check** button that opens the existing `MicCheckModal`.
     - **Mic Mode** segmented control (`Click to Speak` / `Hold to Speak`) and **Spacebar Shortcut** switch (default `OFF`), both persisted via `updateSpeakingPreferencesAction`.
     - **Helpful Speaking Hints** panel showing `initialHints` / `nextHints` (click-to-expand or always visible, non-intrusive).
   - **Zone 2 (Live Conversation Transcript)**:
     - Accessible `role="log" aria-live="polite"` auto-scrolling transcript.
     - On mount (or when starting a selected topic), calls `POST /api/speaking/session` once to create the session and render `openingTurn` + `initialHints`.
     - Each student turn displays the transcribed text + verified speaking duration chip (e.g., `14s`) + `+20 XP` toast/indicator.
     - Each coach turn displays `coachReply` and, when `inlineTip` is non-null, a subtle, encouraging tip callout directly underneath.
     - If Whisper returns `verifiedDurationSec === 0` or empty transcript, show a friendly inline notice ("We didn't catch clear speech — check your headset mic and try again") without appending an empty bubble or penalizing the student.
   - **Zone 3 (Recording Dock & Resilience)**:
     - Explicit finite state machine: `'initializing' | 'idle' | 'recording' | 'transcribing' | 'thinking' | 'upload_error' | 'generating_feedback'`.
     - **Double-submit lock**: Recording and View Feedback buttons are disabled while `'transcribing'`, `'thinking'`, or `'generating_feedback'`.
     - **Click Mode**: Click once to start recording, click again to stop and submit.
     - **Hold Mode**: Pointer down starts recording, pointer up (or pointer cancel) stops and submits.
     - **Spacebar Shortcut**: Active **only** when `spaceShortcut === true`, no modal is open, and `document.activeElement` is not an interactive input/button/textarea/select. Handle `e.repeat` cleanly so holding Space doesn't fire repeated start events.
     - **Strict Cobalt Usage**: Recording button and live 16-segment meter switch to Cobalt (`#1D4ED8`) **only** during `'recording'`. Idle button is Brand Green (`#047857`).
     - **Cancel Recording**: While recording, provide a secondary "Cancel" button that stops tracks cleanly and discards the audio without uploading.
     - **Wi-Fi Drop / Retry Upload Recovery**:
       - If `POST /api/speaking/transcribe` fails (network error or `5xx`/`429`), enter `'upload_error'` state, keep `recorder.getLastBlob()` intact, and display a clear **Retry Upload** button + **Record Again** option.
       - If `POST /api/speaking/turn` fails after transcription succeeds, preserve the transcript in state and allow **Retry Coach Reply** without forcing the student to re-record or re-transcribe.
     - **View Feedback CTA**:
       - Disabled until at least 1 student turn has completed.
       - Visually emphasized when `shouldWrapUp === true` (e.g., soft badge "Session ready for feedback").
       - Clicking calls `POST /api/speaking/feedback` with `{ sessionId }` and navigates via `router.push(\`/feedback/\${sessionId}\`)`.
     - **Hardware Cleanup**: Guarantee `recorder.cleanup()` and mic-level monitor stop run on component unmount and before opening `MicCheckModal` (never hold two simultaneous `getUserMedia` streams).

---

## 4. Build the Speaking Feedback & Retry Page (`/feedback/[sessionId]`)

Replace the placeholder in `src/app/(student)/feedback/[sessionId]/page.tsx` with a Server Component using `loadSpeakingFeedbackSession(sessionId)` (calling `notFound()` if missing) and rendering `src/components/features/speaking/SpeakingFeedbackClient.tsx`.

Split cleanly into:
- `SpeakingFeedbackClient.tsx` — overall score header, 6-dimension rubric grid, coaching cards list, mastery celebration banner, and next-step actions.
- `CoachingRetryCard.tsx` — accessible 4-step coaching card with real inline retry recording.

### Required Behavior & Details:
1. **Overall Summary Band**:
   - Topic title, total verified active speaking time (`MM:SS`), overall fluency score (`0–100`) rendered in an accessible score ring/card, and mastered retry count (`X / N retries completed`).
2. **6-Dimension Speaking Rubric Grid**:
   - Displays all 6 dimensions (`Grammar Accuracy`, `Clear Pronunciation`, `Sentence Structure`, `Vocabulary Choice`, `Fluency & Pacing`, `Staying on Topic`) with horizontal progress bars, numeric scores, and clear, encouraging proficiency bands (`Strong` ≥ 80, `Developing` 65–79, `Focus Area` < 65).
3. **Accessible 4-Step Coaching Cards (`CoachingRetryCard.tsx`)**:
   - For each card (1–2 cards per session):
     1. **Focus Area & Title** badge + heading.
     2. **What You Said** (`originalText` + `mistakeSummary`) in calm, non-punitive styling (avoid harsh alarm red).
     3. **Try Saying It Like This** (`improvedText` + `explanation`).
     4. **Say It Aloud Retry**:
        - Uses `AudioRecorder` (Click-to-Speak or Hold-to-Speak) with Cobalt `#1D4ED8` active recording indicator + live 16-segment meter.
        - Uploads to `POST /api/speaking/transcribe` (preserving `getLastBlob()` for **Retry Upload** if school Wi-Fi drops).
        - If `verifiedDurationSec > 0`, calls `POST /api/speaking/retry` with `{ sessionId, cardId, retryTranscript }`.
        - On success, marks the card **Mastered (+35 XP)** (idempotent: shows `Mastered` without re-awarding if already retried), displays a celebratory toast, and when `allRetriesMastered === true`, displays a completion banner at the top of the cards section.
        - Always ensures only one card can record at a time and cleans up mic tracks on unmount.
4. **Next-Step Navigation**:
   - Clear buttons to return to the originating lesson (if `lessonId` & `unitId` are present), go to `/dashboard`, or start a fresh session in `/speaking-studio`.

---

## 5. Wire Entry Points Across Dashboard & Lesson Workspace
Verify and update links where needed (do not break existing Milestone 2 functionality):
- `src/components/features/lesson/LessonSummaryHandoff.tsx`: "Open Speaking Studio" CTA passes `?unit=<unitId>&lesson=<lessonId>&topic=<encodedTopic>` so Step 5 transitions seamlessly into the exact lesson speaking prompt.
- `src/components/features/dashboard/SpeakingWarmUpCard.tsx`: Clicking any warm-up topic links to `/speaking-studio?topic=<encodedTopic>`.
- `src/components/features/dashboard/AssignmentsRetriesCard.tsx`: Any pending coaching retry links directly to `/feedback/<sessionId>`.

---

## 6. Tests, Verification & PR Prep
1. Add unit tests in `tests/speaking.test.ts` (using Node's built-in `node:test` + `node:assert/strict`) covering:
   - Speaking Studio state-machine / helper functions (e.g., Spacebar shortcut eligibility check, topic query param parsing, retry upload preservation helper, rubric band labeling).
   - Updated `durationSec` schema boundary (`<= 120`).
2. Run the full verification suite and confirm **zero errors and zero warnings**:
   ```bash
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run a quick grep invariant check:
   - Confirm zero matches for `\b(NCP|IGCSE|CEFR|Grade 9|Grade 10|Matric)\b` across `src/` (except the negative prompt rule in `src/lib/groq/prompts.ts`) and `supabase/`.
   - Confirm `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` do not appear in any `'use client'` file.
   - Confirm Cobalt (`#1D4ED8` / `cobalt`) is used strictly for active recording states and `:focus-visible`.
4. Commit your changes with a clear commit message, push `feat/milestone-3b-speaking-studio-feedback-ui` to `origin`, and report the branch/PR link plus verification outputs.
