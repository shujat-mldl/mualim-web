# SpeakUp by Mualim (`mualim-web`)

**SpeakUp by Mualim** is a speaking-first, AI-coached English fluency web application engineered for Pakistani school computer labs (shared workstations, budget wired headsets, and variable school Wi-Fi).

## Product Overview

- **Speaking-First Standard:** Every 60-minute school lab session targets **>= 50% active verified speaking time**, supported by interactive listening, contextual Urdu scaffolding, grammar drills, and rubric-guided writing.
- **Unified Progression:** Four grade-agnostic proficiency stages — **Foundation → Developing → Intermediate → Advanced** — spanning **20 units (`u1`–`u20`)**, **100 distinct 5-step lessons**, and **221 vocabulary items**.
- **Shared-Lab Ready:** Multi-school code verification (`LHR-094` etc.), Roll-ID or school-email authentication, **Shared Computer Lab Mode** (10-minute idle timeout with 2-minute warning modal and full storage/hardware wipe on sign-out), and shared-NAT rate limits (`250/15m` school lookups, `150/15m` self-registrations).
- **Teacher & Lab Coordinator Analytics Portal (`/teacher`):** School-scoped read-only cohort KPIs, 7-day PKT active learner rate, top coaching focus areas, stage distribution, cohort/search/at-risk filtering, zero raw student transcript access (`speaking_turns` intentionally excluded from teacher RLS), and OWASP CWE-1236 formula-safe RFC-4180 CSV export.
- **Adaptive 3-Minute Spoken Placement Diagnostic (`/placement`, `/api/placement/evaluate`, `/api/placement/skip`):** Optional 3-prompt voice check (`+30 Fluency XP`) for new learners using a hybrid 60% LLM + 40% deterministic speech-output evaluator with hard verified-duration, word-count, and vocabulary floors to unlock **Developing** (`u2`, Unit 6) or **Intermediate** (`u4`, Unit 11) while keeping **Advanced** earned through Intermediate mastery.

## Technology Stack

- **Frontend & Server Runtime:** Next.js 16.4 (App Router, Turbopack), React 19.3, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4.
- **Database & Auth:** Supabase (`ap-south-1` PostgreSQL + Auth + strict Row Level Security on every table + non-recursive `get_my_teacher_school_id` RLS helper + server-only `service_role` RPCs `award_fluency_xp`, `record_daily_streak`, and `complete_spoken_placement` in `Asia/Karachi` PKT).
- **Speech & Coaching AI (Strictly Server-Side via Groq):**
  - **STT:** `whisper-large-v3-turbo` (`/api/speaking/transcribe`)
  - **Coaching & Evaluation LLM:** `openai/gpt-oss-120b` with automatic failover to `openai/gpt-oss-20b` (`/api/speaking/turn`, `/api/speaking/feedback`, `/api/writing/evaluate`, `/api/practice/generate-drill`, `/api/placement/evaluate`)
  - **Neural TTS:** `canopylabs/orpheus-v1-english` (`/api/speech/tts`) with client LRU cache and automatic browser `window.speechSynthesis` fallback
- **Distributed Rate Limiting:** Upstash Redis REST (`mualim:rl:*` key prefix) with automatic `2000ms` timeout failover to an in-memory sliding-window limiter.

## Local Development Setup

1. **Install dependencies (Node.js 22+):**
   ```bash
   npm ci
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and supply your project credentials (never commit `.env.local` or prefix server secrets with `NEXT_PUBLIC_`):
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable anon key
   - `NEXT_PUBLIC_APP_URL` — Canonical app URL (`http://localhost:3000` locally)
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only key for `/api/auth/*` and atomic XP/streak RPCs
   - `GROQ_API_KEY` — Server-only key for Whisper STT, GPT-OSS coaching/evaluation, and Orpheus TTS
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — Optional locally; recommended in production for multi-instance rate limiting
3. **Apply database migrations & seed (in strict order):**
   Run `supabase/migrations/0001_initial_schema.sql` through `supabase/migrations/0007_spoken_placement_diagnostic.sql` against your Supabase database, followed by `supabase/seed.sql` (or push the strict 20-unit seed via CLI with `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`):
   ```bash
   npm run db:seed -- --strict-20
   ```
4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). Without Supabase/Groq env vars configured locally, development mode runs in deterministic `dev_preview` mode (`LHR-094`).

## Verification & Quality Gates

```bash
npm run typecheck            # TypeScript strict typecheck (tsc --noEmit)
npm run lint                 # ESLint (next/core-web-vitals + typescript)
npm test                     # All 12 Node unit, schema, curriculum & security contract suites (111 tests, incl. test:teacher & test:placement)
npm run curriculum:validate  # Validate all 20 units & 100 lessons (0 forbidden terms)
npm run build                # Next.js production build
npm run test:e2e             # Hermetic Playwright Chromium 7-journey school-lab smoke suite
```

## Authoritative Documentation

- [Context Transfer & Operational Overview](docs/handoff/CONTEXT_TRANSFER.md)
- [Software Engineering Specification](docs/handoff/SOFTWARE_ENGINEERING_SPECIFICATION.md)
- [Design System & Branding Guide](docs/handoff/DESIGN_SYSTEM_AND_BRANDING.md)
- [UI/UX Design Specification](docs/handoff/UI_UX_DESIGN_SPECIFICATION.md)
- [Production Deployment Runbook](docs/DEPLOYMENT_RUNBOOK.md)
- [Architecture & Setup Guide](docs/ARCHITECTURE_AND_SETUP.md)
