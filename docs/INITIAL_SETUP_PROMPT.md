# Initial Setup Prompt for Antigravity CLI (Gemini)

Copy and paste the entire prompt below into **Antigravity CLI** inside the parent directory where you want to create the `mualim-web` project (or inside your new project folder after placing the handoff docs in `docs/`).

---

```text
You are my senior full-stack TypeScript engineer helping me build **Mualim**, a speaking-first English learning web application for Pakistani school computer labs.

Follow these steps carefully and in order. Do not skip verification steps.

### STEP 1 — Initialize the Next.js + TypeScript + Tailwind CSS Project
1. Initialize a new Next.js (App Router) project named `mualim-web` using TypeScript, Tailwind CSS, ESLint, and the `src/` directory:
   - `npx create-next-app@latest mualim-web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --yes`
   - `cd mualim-web`
2. Install the core production and dev dependencies:
   - Production: `npm install @supabase/supabase-js @supabase/ssr groq-sdk zod lucide-react`
   - Dev: `npm install -D prettier eslint-config-prettier`
3. Configure strict TypeScript (`"strict": true`, `"noUncheckedIndexedAccess": true` in `tsconfig.json`), add `.prettierrc` (`{ "singleQuote": true, "semi": true, "tabWidth": 2, "trailingComma": "es5" }`), and add a `"typecheck": "tsc --noEmit"` script to `package.json`.
4. Create `.env.example` with:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL=http://localhost:3000`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `GROQ_API_KEY` (server-only)
   Never expose `GROQ_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to any client component.
5. Create the exact folder structure defined in `docs/ARCHITECTURE_AND_SETUP.md`:
   - `docs/reference/`
   - `supabase/migrations/`
   - `src/app/(auth)/login/`
   - `src/app/(student)/dashboard/`, `learning-path/`, `units/[unitId]/`, `lessons/[lessonId]/`, `speaking-studio/`, `practice/writing-grammar/`, `practice/vocabulary/`, `feedback/[sessionId]/`, `progress/`
   - `src/app/api/speaking/transcribe/`, `turn/`, `feedback/`, `src/app/api/writing/evaluate/`, `src/app/api/auth/verify-school/`
   - `src/components/ui/`, `src/components/layout/`, `src/components/features/dashboard/`
   - `src/lib/supabase/`, `src/lib/groq/`, `src/lib/audio/`, `src/types/`

### STEP 2 — Initialize Git & Push to a New Private GitHub Repository
1. Ensure `.gitignore` ignores `.env*` (except `!.env.example`), `node_modules/`, `.next/`, `out/`, and `.DS_Store`.
2. Initialize Git (`git init -b main`), stage all scaffolded files, and make the initial commit:
   - `git add . && git commit -m "chore: initialize Next.js + Supabase + Groq Mualim scaffold"`
3. Create and push to a new private GitHub repository named `mualim-web`:
   - Preferred (if GitHub CLI `gh` is authenticated):
     `gh repo create mualim-web --private --source=. --remote=origin --push`
   - Fallback (if `gh` is not installed or authenticated, pause and ask me for the new empty repo SSH/HTTPS URL, then run):
     `git remote add origin <REPO_URL>`
     `git push -u origin main`

### STEP 3 — Read the Handoff Docs & Approved Prototype (Source of Truth)
Before writing any UI or styling code, confirm that these three files exist in the repository (if I haven't copied them in yet, pause and ask me to drop them into `docs/` and `docs/reference/` before continuing):
1. `docs/CONTEXT_TRANSFER.md`
2. `docs/ARCHITECTURE_AND_SETUP.md`
3. `docs/reference/mualim_speaking_first_english_learning_platform_phase_1_prototype.html`

Read all three carefully. Treat `mualim_speaking_first_english_learning_platform_phase_1_prototype.html` as the exact visual and UX source of truth — **excluding** all prototype-only artifacts (do NOT build `.proto-ribbon`, `#protoDemoDrawer`, or `Reset Demo`).

### STEP 4 — Build Milestone 1 (Design System, App Shell, Login & 3-Band Dashboard)
Using the exact tokens, typography, and layout rules from `docs/CONTEXT_TRANSFER.md` and the reference HTML prototype:
1. **Design Tokens & Fonts (`src/app/globals.css` & `src/app/layout.tsx`):**
   - Configure `Plus Jakarta Sans`, `IBM Plex Sans`, `IBM Plex Mono`, and `Noto Nastaliq Urdu` via `next/font/google`.
   - Define the exact Teal, Emerald, Amber, Crimson, Neutral, and Cobalt CSS variables (enforcing the strict semantic color rule: **Cobalt `#1D4ED8` is reserved strictly for active microphone recording states and `:focus-visible` outlines**).
2. **Supabase & Groq Client Scaffolds (`src/lib/supabase/*`, `src/lib/groq/*`):**
   - Create typed browser/server Supabase helpers (`@supabase/ssr`), server-only Groq client (`groq-sdk`), and Zod schemas.
   - Add initial SQL migration files in `supabase/migrations/0001_initial_schema.sql` and `0002_rls_policies.sql` matching `docs/ARCHITECTURE_AND_SETUP.md`.
3. **App Shell (`src/components/layout/AppShell.tsx` + `src/app/(student)/layout.tsx`):**
   - `240px` persistent desktop sidebar collapsible to a `64px` icon rail with hover tooltips (single collapse toggle in the `56px` topbar; mobile slide-over drawer + scrim below `960px`).
   - Clean Phase 1 Student-only navigation (zero "Soon" dead ends): `Dashboard`, `Learning Path`, `Current Unit`, `Speaking`, `Writing & Grammar`, `Vocabulary`, `Speaking Feedback`, `My Progress`.
   - Topbar hides speaking pills on `/dashboard` and shows one compact speaking pill on other routes, plus the calm neutral `Shared Lab Mode` indicator (with 2-minute inactivity modal and full session/storage cleanup on sign-out) and `Sign Out`.
4. **Login Screen (`src/app/(auth)/login/page.tsx`):**
   - Split-screen layout matching the prototype: left hero with 60-minute Speaking-First balance bar, right Student Sign-In card with School Code verification, email/password, and Shared Computer Lab Mode checkbox.
5. **3-Band Student Dashboard (`src/app/(student)/dashboard/page.tsx`):**
   - Greeting row with `Streak` and `XP` badges.
   - Band 1: Single primary CTA (`Continue Learning`) Hero card with inline 5-step progress bar + crisp `Today's Speaking Goal` radial ring card.
   - Band 2: 4-Stage Proficiency Bar (`Foundation → Developing → Intermediate → Advanced`) + `Assignments & Retries` (secondary buttons) + `5-Minute Speaking Warm-Up` (outline teal button).
   - Band 3: `Five English Competencies` + single-series `Weekly Active Speaking` SVG chart with foreground `30m goal` line.

### STEP 5 — Verify & Stop for Review
Run:
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Fix any TypeScript, ESLint, or build issues until all three pass cleanly. Then summarize what was built, commit on a feature branch (or `main` if initial Milestone 1), and stop so I can review Milestone 1 before we build the Learning Path, 5-Step Lesson Workspace, and Groq-powered AI Speaking Studio.
```
