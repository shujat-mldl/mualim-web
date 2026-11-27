# Milestone 3A Prompt for Antigravity CLI (Gemini)

Save this file as `mualim-web/docs/MILESTONE_3A_PROMPT.md` (or pass directly to `agy` inside `mualim-web/`).

---

```text
You are my senior staff full-stack TypeScript engineer continuing development of **Mualim** (`mualim-web`) on **Next.js 16 (App Router, TypeScript, Tailwind CSS v4) + Supabase + Groq**.

Milestone 2 is merged cleanly into `main`. We are splitting Milestone 3 into two focused, testable PRs:
- **Milestone 3A (this prompt):** Real browser Audio Engine (`MediaRecorder` + Web Audio `AnalyserNode`), reusable `MicCheckModal`, and all server-side Groq Speaking API Route Handlers (`session`, `transcribe`, `turn`, `feedback`, `retry`) built for thousands of concurrent students in Pakistani school computer labs.
- **Milestone 3B (next prompt):** Wiring the full 3-zone `/speaking-studio` UI and `/feedback/[sessionId]` UI to these APIs.

First, pull the latest `main` and create a feature branch:
`git checkout main && git pull origin main && git checkout -b feat/milestone-3a-audio-and-groq-speaking-apis`

Inspect `docs/CONTEXT_TRANSFER.md`, `docs/ARCHITECTURE_AND_SETUP.md`, `src/lib/groq/*`, `src/lib/rate-limit.ts`, and `supabase/migrations/*` before writing code.

---

### PART 1 — Browser Audio Engine & Mic/Headset Check (`src/lib/audio/` & `MicCheckModal.tsx`)

1. **Audio Recorder & Waveform Monitor (`src/lib/audio/recorder.ts`):**
   - **Codec & Bitrate Optimization (School-Lab Wi-Fi):** Pick the best supported MIME type in order: `audio/webm;codecs=opus` → `audio/webm` → `audio/mp4` → default, targeting `audioBitsPerSecond: 24000` so a 30-second turn stays lightweight (~90–120 KB).
   - **Recorder Controller (`createAudioRecorder()`):**
     - Exposes `start()`, `stop(): Promise<{ blob: Blob; mimeType: string; durationSec: number }>`, `cancel()`, and `getLastBlob()` (so if Wi-Fi drops during upload, Milestone 3B can retry uploading without forcing the student to re-speak).
     - Enforces deterministic resource cleanup: always stops all `MediaStreamTrack`s and closes `AudioContext` on `stop()`, `cancel()`, or error so the browser microphone indicator never stays stuck on.
   - **Live Mic Level Monitor (`createMicLevelMonitor(stream, onLevels)`):**
     - Uses Web Audio API `AudioContext` + `AnalyserNode` (`fftSize = 256`) to emit normalized `0..1` overall volume + 16-segment bar levels (`number[]`) at ~15–20fps via `requestAnimationFrame` for both the Mic Check meter and the Speaking Studio waveform.
   - **School-Lab Error Mapper (`mapAudioError(err)`):**
     - Maps `NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, and missing `MediaRecorder` support into calm, plain-English guidance suitable for teenagers on budget headsets (mentioning the headset's inline mute switch and browser microphone permission).

2. **Headset Speaker Test (`src/lib/audio/speaker-test.ts`):**
   - Implement `playHeadsetTestChime(): Promise<void>` using Web Audio API (`OscillatorNode` + gentle gain envelope playing a pleasant 2-note chime, zero external MP3 dependencies) with clean `AudioContext` closure afterwards.

3. **Reusable Mic & Headset Check Modal (`src/components/features/speaking/MicCheckModal.tsx`):**
   - Build on the existing accessible `Modal` component (`src/components/ui/Modal.tsx`).
   - **Step 1 — Check Speakers:** "Play Test Sound" button invoking `playHeadsetTestChime()` with clear visual status confirmation.
   - **Step 2 — Check Microphone:** "Test Microphone" toggle requesting `navigator.mediaDevices.getUserMedia({ audio: true })`, rendering a real live 16-segment level bar (`.mic-meter-track` / `.mic-meter-seg`, lighting teal/amber smoothly), displaying the inline mute-switch tip, and cleanly releasing the mic stream when toggled off or when the modal closes.
   - Primary CTA: **"All Set — Ready to Speak"** (`onComplete()` callback).

---

### PART 2 — Server-Side Groq Speaking API Route Handlers (`src/app/api/speaking/**`)

All endpoints MUST:
- Run strictly server-side (never import `groq-sdk` or `SUPABASE_SERVICE_ROLE_KEY` in client code).
- Enforce authentication via Supabase (`401` if unauthenticated when Supabase is configured).
- Fail closed (`503`) in production (`process.env.NODE_ENV === 'production'`) if Supabase or `GROQ_API_KEY` is missing.
- Allow clean Zod-validated mock fallback ONLY when `process.env.NODE_ENV !== 'production'` and `GROQ_API_KEY` / Supabase is unconfigured (for local dev preview).
- Enforce per-user sliding-window rate limits via `src/lib/rate-limit.ts` (`429` with clear retry-after message).
- Use `withGroqResilience()` (`12s` timeout for Whisper, `15s` for Llama, 1 automatic retry on transient `429`/`5xx`/timeout).

Build these 5 endpoints + update `src/lib/groq/schemas.ts` with any missing request/response Zod schemas:

1. **`POST /api/speaking/session` (`src/app/api/speaking/session/route.ts`):**
   - Inputs (Zod): `{ unitId?, lessonId?, topicTitle, taskPrompt?, spaceShortcut?: boolean }`.
   - Creates a `speaking_sessions` row (`status: 'in_progress'`, `active_speaking_sec: 0`) for `auth.uid()`.
   - Generates a warm, topic-matched opening AI Coach prompt (strictly omitting any mention of pressing Space when `spaceShortcut` is `false`), saves Turn 0 (`speaker: 'ai'`) in `speaking_turns`, and returns `{ sessionId, openingTurn, initialHints }`.

2. **`POST /api/speaking/transcribe` (`src/app/api/speaking/transcribe/route.ts`):**
   - Rate limit: `60 requests / 60 minutes` per user.
   - Accepts `multipart/form-data`: `audio` (`File`, reject `> 5 MB` with `413` and empty files with `400`) + `clientDurationSec` (optional int).
   - Calls Groq Whisper (`GROQ_MODELS.whisper` = `whisper-large-v3-turbo`, `language: 'en'`, `response_format: 'verbose_json'`).
   - **Speaking-First Verification Helper (`computeVerifiedSpeechSec` in `src/lib/speaking/helpers.ts`):** Compute verified active speaking seconds strictly from Whisper's non-empty speech segments (capped safely against `clientDurationSec` if provided). If the transcript is empty or whitespace-only, return `{ transcript: '', verifiedDurationSec: 0 }` so background lab noise NEVER counts toward speaking time.
   - Validate output with `transcribeResponseSchema`.

3. **`POST /api/speaking/turn` (`src/app/api/speaking/turn/route.ts`):**
   - Rate limit: `60 requests / 60 minutes` per user.
   - Validate body with `speakingTurnRequestSchema` (`durationSec >= 2`).
   - Verify `speaking_sessions` ownership (`user_id === auth.uid()` and `status === 'in_progress'`).
   - Call Groq Llama (`GROQ_MODELS.llm` = `llama-3.3-70b-versatile`, `response_format: { type: 'json_object' }`, `temperature: 0.5`) with `buildSpeakingCoachSystemPrompt()`, validate JSON with `speakingTurnResponseSchema`.
   - Persist both student turn and AI reply to `speaking_turns`, increment `speaking_sessions.active_speaking_sec` by `durationSec`, and award `+20 Fluency XP` via the `service_role` `award_fluency_xp` RPC (never trusting client XP!).
   - Return `{ coachReply, inlineTip, nextHints, shouldWrapUp, activeSpeakingSec, xpAwarded: 20 }`.

4. **`POST /api/speaking/feedback` (`src/app/api/speaking/feedback/route.ts`):**
   - Rate limit: `20 requests / 60 minutes` per user.
   - Validate body with `speakingFeedbackRequestSchema` (`sessionId`).
   - Verify session ownership. **Idempotency:** if the session is already `status === 'completed'` and already has `coaching_cards`, return the persisted `overallScore`, `dimensions`, and `coachingCards` without calling Groq again!
   - Load chronological `speaking_turns` for the session. If the student has zero student turns, return a friendly `400` asking them to complete at least one spoken turn before generating feedback.
   - Call Groq Llama (`response_format: { type: 'json_object' }`, `temperature: 0.3`) with `buildSpeakingFeedbackSystemPrompt(session.topic_title)` and validate with `speakingFeedbackResponseSchema`.
   - Persist `overall_score`, `dimensions_json`, `status: 'completed'`, `completed_at` on `speaking_sessions`, insert `coaching_cards`, and return the full persisted feedback payload (including generated card `id`s).

5. **`POST /api/speaking/retry` (`src/app/api/speaking/retry/route.ts`):**
   - Validate body: `{ sessionId: uuid, cardId: uuid, retryTranscript?: string }`.
   - Verify card belongs to a `speaking_sessions` row owned by `auth.uid()`.
   - **Strict Idempotency:** Only award `+35 Fluency XP` (via `service_role` `award_fluency_xp` RPC) if `coaching_cards.retried === false`! Update `retried = true`, `retried_at = now()`.
   - Check if all `coaching_cards` for that `sessionId` are now `retried === true`, and return `{ cardId, retried: true, xpAwarded, allRetriesMastered }`.

---

### PART 3 — Unit Tests & Verification Gate

1. Extract pure speaking helpers into `src/lib/speaking/helpers.ts`:
   - `computeVerifiedSpeechSec(segments, transcript, clientDurationSec)`
   - `validateAudioUpload(sizeBytes, mimeType)` (max 5 MB, allowed audio MIME prefixes)
   - `buildOpeningCoachMessage(topicTitle, spaceShortcut)` (verifies Space is omitted when `spaceShortcut === false`)
2. Add comprehensive tests in `tests/speaking.test.ts` (and run them inside `npm run test:domain` or add `"test:all": "npm run test:domain && npm run test:speaking"` and wire into `.github/workflows/ci.yml`) covering:
   - `computeVerifiedSpeechSec` (empty transcript = `0s`, noisy/silent segments excluded, valid segments summed accurately)
   - `validateAudioUpload` (oversized `>5MB` rejected, empty `0B` rejected, `audio/webm;codecs=opus` accepted)
   - `buildOpeningCoachMessage` (`spaceShortcut: false` omits Space; `true` includes Space)
   - New Zod schemas (`session`, `transcribe`, `turn`, `feedback`, `retry`).
3. Run all verification gates and fix every error or warning:
   - `npm run test:domain` (and `npm run test:speaking` if separate)
   - `npm run typecheck`
   - `npm run lint`
   - `npm run build`
4. Commit cleanly on `feat/milestone-3a-audio-and-groq-speaking-apis`, push to GitHub, and **stop for my review** before we build Milestone 3B (the `/speaking-studio` and `/feedback/[sessionId]` UI).
```
