# Milestone 7A — Natural Orpheus TTS, LLM 429 Failover, PKT Daily Streaks & Student Voice Replay

You are implementing **Milestone 7A (Pre-Pilot Tier 1 Upgrades)** of **Mualim** (`mualim-web`): upgrading Coach & Lesson audio to Groq's natural Orpheus TTS (`canopylabs/orpheus-v1-english`) with instant browser fallback, adding automatic `429` failover (`openai/gpt-oss-120b` → `openai/gpt-oss-20b`), tracking daily streaks in `Asia/Karachi` (PKT) time, and enabling zero-storage in-memory playback of a student's own recordings.

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-7a-orpheus-tts-failover-streaks-replay
   ```
2. Read these files first before editing:
   - `src/lib/groq/client.ts`, `src/lib/groq/schemas.ts`
   - `src/lib/speech/tts.ts`
   - `src/app/api/speaking/turn/route.ts`, `src/app/api/speaking/feedback/route.ts`, `src/app/api/writing/evaluate/route.ts`, `src/app/api/practice/generate-drill/route.ts`
   - `src/components/features/speaking/SpeakingStudioClient.tsx`, `src/components/features/speaking/TranscriptFeed.tsx`, `src/components/features/speaking/CoachingRetryCard.tsx`
   - `supabase/migrations/0003_triggers_rpcs_indexes.sql`, `src/types/database.ts`, `src/lib/speaking/api-auth.ts`, `src/lib/progress/actions.ts`
   - `docs/DEPLOYMENT_RUNBOOK.md`
3. **Non-Negotiable Invariants**:
   - **Zero new heavy dependencies**: Use existing `groq-sdk`, `zod`, and browser `<audio>` / Web Speech API.
   - **Shared Lab Privacy**: Every in-memory `blob:` URL created for TTS or student self-playback MUST be revoked (`URL.revokeObjectURL`) on component unmount and immediately on `'mualim:signout'`. Never persist student audio in `localStorage` or external storage.
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. Zero forbidden board/grade strings (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`).
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) remains strictly reserved for active microphone recording states and `:focus-visible` outlines.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.

---

## 1. Natural AI Coach Voice via Groq Orpheus TTS (`/api/speech/tts`) + Instant Fallback

1. **Check `groq-sdk` Speech API & Add Schema (`src/lib/groq/schemas.ts`)**:
   - Inspect `node_modules/groq-sdk/resources/audio/speech.d.ts` to verify the exact `groq.audio.speech.create(...)` parameters (`model`, `input`, `voice`, `response_format`).
   - Add `ttsRequestSchema` in `src/lib/groq/schemas.ts`:
     - `text`: trimmed string, `min(1)`, `max(500)`
     - `voice`: optional enum of valid `canopylabs/orpheus-v1-english` voices (e.g., `'autumn' | 'diana' | 'hannah' | 'austin' | 'daniel' | 'troy'`, defaulting to `'diana'`).
2. **Create Server Route (`src/app/api/speech/tts/route.ts`)**:
   - Authenticate via `authenticateSpeakingApi()` (fail-closed `503`/`401` in prod; `dev_preview` only in non-prod).
   - Rate-limit with `await checkDistributedRateLimit(\`speech-tts:\${auth.userId}\`, 120, 60 * 60 * 1000)`.
   - If `!process.env.GROQ_API_KEY`, return `503` (so client cleanly falls back to `window.speechSynthesis`).
   - Call `groq.audio.speech.create({ model: GROQ_MODELS.tts, input: text, voice, response_format: 'wav' })` wrapped in `withGroqResilience(..., 10_000)`.
   - Return raw audio bytes (`new Response(arrayBuffer, { status: 200, headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'private, max-age=3600' } })`).
   - On any Groq error, log via `logSanitizedGroqError('/api/speech/tts', error)` and return `503`.
3. **Upgrade `src/lib/speech/tts.ts`**:
   - Maintain an in-memory client LRU cache (max 40 entries) mapping `${voice}::${text}` → `blob:` URL so repeated clicks on the same word, dialogue line, or model sentence replay instantaneously with zero network round-trips.
   - Upgrade `speakEnglishText(text, rate = 1.0)` (and `playDialogueSequence`) so it:
     - Stops any currently playing audio or speech synthesis first.
     - Fetches `/api/speech/tts` (using cached `blob:` URL if present, with a `4500ms` abort timeout), plays via HTML5 `Audio` with `audio.playbackRate = rate`, and **seamlessly falls back** to `window.speechSynthesis` if `/api/speech/tts` returns non-200, times out, or throws (e.g. offline/rate-limited).
   - Ensure `stopSpeechPlayback()` stops both active `Audio` playback and `window.speechSynthesis`.
   - Export `clearTtsAudioCache()` (revoking all cached `blob:` URLs) and hook it into `'mualim:signout'` (or call from `SharedLabGuard` / `tts.ts` listener) so zero audio blobs linger across shared-lab sessions.

---

## 2. Automatic Groq LLM Quota Failover (`openai/gpt-oss-120b` → `openai/gpt-oss-20b`)

In `src/lib/groq/client.ts`:
1. Add:
   - `llmFallback: process.env.GROQ_LLM_FALLBACK_MODEL?.trim() || 'openai/gpt-oss-20b'`
   - `tts: process.env.GROQ_TTS_MODEL?.trim() || 'canopylabs/orpheus-v1-english'`
2. Add a pure, testable helper:
   ```ts
   export async function withGroqLlmFailover<T>(
     route: string,
     operation: (model: string, signal: AbortSignal) => Promise<T>,
     timeoutMs: number = GROQ_TIMEOUTS_MS.llm
   ): Promise<{ result: T; modelUsed: string; usedFallback: boolean }>
   ```
   - Runs `withGroqResilience((signal) => operation(GROQ_MODELS.llm, signal), timeoutMs)`.
   - If that throws a `429` (rate limit / TPM / TPD) or `503` (or timeout) **and** `GROQ_MODELS.llmFallback !== GROQ_MODELS.llm`, logs a sanitized warning (`console.warn('[groq-llm-failover]', { route, primaryModel, fallbackModel, status })`) and retries once via `withGroqResilience((signal) => operation(GROQ_MODELS.llmFallback, signal), timeoutMs)`.
   - Does **not** fail over on `400`/`401`/`422` client errors.
3. Wire `withGroqLlmFailover` into all 4 live LLM routes:
   - `src/app/api/speaking/turn/route.ts`
   - `src/app/api/speaking/feedback/route.ts`
   - `src/app/api/writing/evaluate/route.ts`
   - `src/app/api/practice/generate-drill/route.ts`

---

## 3. PKT-Aware (`Asia/Karachi`) Daily Streak Tracking

1. **Pure Helper (`src/lib/progress/streak.ts`)**:
   - Export `computeNextStreak(lastActiveDatePkt: string | null, todayPkt: string, currentStreak: number): { nextStreak: number; changed: boolean }` (using `YYYY-MM-DD` date strings):
     - Same day (`lastActiveDatePkt === todayPkt`): `{ nextStreak: Math.max(1, currentStreak), changed: false }`
     - Consecutive day (`todayPkt` is 1 calendar day after `lastActiveDatePkt`): `{ nextStreak: Math.max(0, currentStreak) + 1, changed: true }`
     - First activity (`null`) or gap ≥ 2 days: `{ nextStreak: 1, changed: true }`
2. **Migration `supabase/migrations/0005_daily_streak_rpc.sql`**:
   - Add column `last_active_date_pkt date` to `public.profiles` (`IF NOT EXISTS`).
   - Update `protect_profile_sensitive_columns()` so `authenticated` cannot tamper with `last_active_date_pkt` either.
   - Create `public.record_daily_streak(p_user_id uuid)` (`SECURITY DEFINER`, `SET search_path = public`):
     - Computes `v_today := (timezone('Asia/Karachi', now()))::date`.
     - Atomically updates `streak_days` and `last_active_date_pkt` on `public.profiles` using the same rule above and returns the resulting `streak_days`.
   - `REVOKE ALL ON FUNCTION public.record_daily_streak(uuid) FROM PUBLIC, anon, authenticated;`
   - `GRANT EXECUTE ON FUNCTION public.record_daily_streak(uuid) TO service_role;`
3. **Update `src/types/database.ts` & Wire Server Calls**:
   - Add `last_active_date_pkt?: string | null` and `record_daily_streak` RPC typing to `src/types/database.ts`.
   - Call `record_daily_streak` via `createSupabaseServiceRoleClient()` (safely wrapped in `try/catch` so it degrades gracefully if migration `0005` hasn't been applied yet) when a student completes a verified speaking turn (`src/lib/speaking/api-auth.ts`) or completes a lesson step / vocab verification (`src/lib/progress/actions.ts`).

---

## 4. In-Memory Student Self-Playback (Hear Your Own Voice vs. Model)

1. **AI Speaking Studio (`SpeakingStudioClient.tsx` + `TranscriptFeed.tsx`)**:
   - When a student's spoken turn succeeds in `SpeakingStudioClient.tsx`, create an in-memory object URL (`URL.createObjectURL(recording.blob)`) and attach `audioUrl` to that student message in `TranscriptFeed.tsx`.
   - Render a compact **"Play My Voice"** / **"Stop"** button on student bubbles that have an `audioUrl` (stopping any other playing TTS/audio first).
2. **Speaking Feedback Retry (`CoachingRetryCard.tsx`)**:
   - After a student records a retry in `CoachingRetryCard.tsx`, preserve an in-memory `retryAudioUrl = URL.createObjectURL(recording.blob)` so they see a compact **"Play My Retry"** button right next to **"Hear Model"** to compare their own pronunciation directly against the model.
3. **Strict Cleanup**:
   - Track all created `blob:` URLs in a ref in both `SpeakingStudioClient.tsx` and `CoachingRetryCard.tsx` and revoke every single one (`URL.revokeObjectURL`) on unmount, when replaced, and immediately on `'mualim:signout'`.

---

## 5. Runbook Update, Tests & Full Verification

1. Update `docs/DEPLOYMENT_RUNBOOK.md` so the SQL migration checklist lists `0001` → `0002` → `0003` → `0004_role_grants.sql` → `0005_daily_streak_rpc.sql` → `seed.sql` (and notes `canopylabs/orpheus-v1-english` + `openai/gpt-oss-20b` failover).
2. Add `tests/milestone7a.test.ts` (wired into `npm run test:all` in `package.json`) testing:
   - `withGroqLlmFailover`: succeeds on primary without fallback, fails over to `openai/gpt-oss-20b` on `429`, does NOT fail over on `400`.
   - `computeNextStreak`: first activity (`1`), same-day idempotency, consecutive day increment, and multi-day gap reset to `1` (including month/year rollover like `2026-12-31` → `2027-01-01`).
   - `ttsRequestSchema`: validates allowed text/voice and rejects empty or >500-char payloads.
3. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run curriculum:validate
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
4. Run the 3 invariant audits (zero forbidden terms, zero client secret leaks, strict Cobalt `#1D4ED8` contract).
5. Commit cleanly (never commit `.env.local`), push `feat/milestone-7a-orpheus-tts-failover-streaks-replay` to `origin`, and report the PR link and verification summary.
