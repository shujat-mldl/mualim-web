# Milestone 6B — Dialogue Urdu Toggle + Offline AI Curriculum Pipeline (40 Rich Lessons)

You are implementing **Milestone 6B (Phase 2)** of **Mualim** (`mualim-web`): adding a quick Step 2 Model Dialogue Urdu toggle, building a resumable offline AI Curriculum Authoring Pipeline (`scripts/generate-curriculum.ts` + `scripts/compile-seed.ts`), and generating **40 rich, validated, culturally authentic Pakistani-school lessons** (8 units × 5 lessons each) compiled into an idempotent `supabase/seed.sql`.

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-6b-curriculum-pipeline-40-lessons
   ```
2. Read these files first before editing:
   - `src/components/features/lesson/ConceptExamples.tsx`
   - `src/lib/curriculum/schemas.ts`, `src/lib/curriculum/fallback-data.ts`
   - `src/lib/groq/client.ts`
   - `supabase/seed.sql` (inspect existing 8 units `u1`–`u8`, `u1-l1`, and `LHR-094` school seed)
   - `package.json` (note how `node --test` runs TypeScript files in this repo)
3. **Non-Negotiable Invariants**:
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced`. NEVER allow `NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, or `Matric` anywhere in generated lessons, JSON files, or `supabase/seed.sql`.
   - **Preserve existing IDs**: Keep all 8 existing unit IDs (`u1`–`u8`) and existing lesson IDs (`u1-l1`..`u1-l3`, `u4-l1`..`u4-l3`, etc.) intact so existing student `lesson_progress` rows remain valid. Keep the verified flagship `u1-l1` intact as the gold-standard reference.
   - **Zero new heavy dependencies**: Use the existing `groq-sdk`, `zod`, and Node built-ins (load `.env.local` with Node's built-in `process.loadEnvFile` or a small `.env.local` parser).
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.

---

## 1. Quick Step 2 Polish — "Hide/Show Urdu in Dialogue" Toggle

In `src/components/features/lesson/ConceptExamples.tsx`:
- Add a local state `const [showDialogueUrdu, setShowDialogueUrdu] = useState(true);`.
- Inside the **Model Dialogue** card header (right beside the **Play Full Dialogue** button), when global `urduSupport === true` and at least one dialogue turn has a non-empty `urduGloss`, render a compact secondary button:
  - Label: `showDialogueUrdu ? 'Hide Urdu' : 'Show Urdu'`
  - `aria-pressed={showDialogueUrdu}`
- Render each turn's `<UrduGloss text={turn.urduGloss} />` only when `urduSupport && showDialogueUrdu && turn.urduGloss`.
- This lets students collapse Urdu glosses inside long 5-turn dialogues with one click while keeping the global `Urdu Support: ON/OFF` toggle intact.

---

## 2. Structured 40-Lesson Curriculum Blueprint (`curriculum/blueprint.ts`)

Create `curriculum/blueprint.ts` defining all **8 units (`u1`–`u8`) × 5 lessons each = 40 lessons** across the unified progression:
- **Foundation** (`u1`, `u2`), **Developing** (`u3`, `u4`), **Intermediate** (`u5`, `u6`), **Advanced** (`u7`, `u8`) — preserving the exact existing unit metadata (titles, focus skills, summaries, objectives, vocabulary) from `supabase/seed.sql`.
- Standardize every unit into a cohesive **5-lesson arc**:
  1. `uX-l1` (`standard`, ~7–8 min speaking / 12–14 min total): **Core Pattern & Everyday Speaking**
  2. `uX-l2` (`standard`, ~8 min speaking / 14 min total): **Accuracy & Common Urdu-to-English Mistake Repair**
  3. `uX-l3` (`roleplay`, ~9 min speaking / 15 min total): **Real-World Pakistani School / Community Roleplay**
  4. `uX-l4` (`standard`, ~8 min speaking / 14 min total): **Extended Speaking & Structured Paragraph Writing**
  5. `uX-l5` (`checkpoint`, ~10 min speaking / 16 min total): **Unit Speaking & Mastery Checkpoint**
- Give every one of the 40 lessons a distinct, concrete title, Pakistani-student context (Lahore/Karachi/Islamabad school labs, science fairs, library debates, community projects, family visits), and clear target language focus so zero lessons feel repetitive.

---

## 3. Offline AI Curriculum Authoring Pipeline

Create two clean, strictly typed scripts in `scripts/`:

### A. `scripts/generate-curriculum.ts`
- Loads `.env.local` cleanly (using `GROQ_API_KEY` and `process.env.GROQ_LLM_MODEL?.trim() || 'openai/gpt-oss-120b'`).
- Supports CLI flags:
  - `--unit=u2` (generate only Unit 2)
  - `--lesson=u2-l3` (generate only one specific lesson)
  - `--force` (regenerate even if already valid in JSON)
- Reads/writes per-unit JSON files in **`curriculum/units/u1.json` … `curriculum/units/u8.json`** (saving after each generated lesson so progress is never lost if interrupted!).
- **Resumability**: Automatically skips any lesson already saved in `curriculum/units/uX.json` that passes strict rich-lesson validation (including `u1-l1`, which is seeded directly from our verified Milestone 6A flagship lesson).
- **Rate-Limit & Quality Resilience**:
  - Waits `1500ms` between Groq requests and retries with exponential backoff (up to 4 attempts, honoring `retry-after` headers on `429` or `5xx`).
  - Validates every generated lesson with a strict `richLessonContentSchema` (requiring all Milestone 6A fields: `scenario`, `spotTheSlip`, `keyRules` (2–3), `l1Traps` (2), `modelDialogue` (4–6 turns with `highlight` + `urduGloss`), `pronunciationFocus` (2–3), `shadowLines` (2), `speakingFrame` (3), `grammarQs` (5 questions where every `ans` matches one of `opts` and every question has a non-empty `explanation` + valid `category`), and `writingChecklist` (3)).
  - Rejects and retries (up to 2 times) if any forbidden board/grade term (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`) appears anywhere in the generated lesson.

### B. `scripts/compile-seed.ts`
- Reads `curriculum/units/u1.json` … `curriculum/units/u8.json`.
- Validates all 8 units and all 40 lessons against `lessonContentSchema`, rich-field completeness, grammar answer integrity (`ans ∈ opts`), unique IDs, and zero forbidden terms.
- Supports `--check-only` (validates without writing `supabase/seed.sql`).
- Deterministically generates **`supabase/seed.sql`** containing:
  1. Partner school **`LHR-094`** (*Model Secondary School, Lahore*, `shared_lab_timeout_sec = 600`) via `ON CONFLICT (code) DO UPDATE`.
  2. All 8 units (`u1`–`u8`) via `ON CONFLICT (id) DO UPDATE`.
  3. All 40 lessons (`u1-l1` … `u8-l5`) via `ON CONFLICT (id) DO UPDATE`, using safe SQL string escaping so apostrophes, quotes, and Nastaliq Urdu UTF-8 text execute cleanly in Supabase SQL Editor with zero syntax errors.
- Wire npm scripts into `package.json`:
  - `"curriculum:generate"`
  - `"curriculum:compile"`
  - `"curriculum:validate"`

---

## 4. Run the Pipeline to Generate All 40 Rich Lessons

1. Seed `curriculum/units/u1.json` with the verified flagship `u1-l1` first, then run `npm run curriculum:generate` locally using your `.env.local` `GROQ_API_KEY` to generate the remaining 39 rich lessons across `u1.json` … `u8.json`.
2. Run `npm run curriculum:compile` to compile all 8 units and all 40 rich lessons into `supabase/seed.sql`.
3. Run `npm run curriculum:validate` and confirm **40/40 lessons pass** with zero schema errors and zero forbidden terms.

---

## 5. Tests, Verification & PR Prep

1. Add `tests/milestone6b.test.ts` (wired into `npm run test:all` in `package.json`) verifying:
   - All 8 unit JSON files (`curriculum/units/u1.json` … `u8.json`) exist and contain exactly 5 lessons each (**40 lessons total**).
   - Every one of the 40 lessons passes `lessonContentSchema`, has all Milestone 6A rich fields populated (`scenario`, `spotTheSlip`, `keyRules`, `l1Traps`, `modelDialogue`, `pronunciationFocus`, `shadowLines`, `speakingFrame`, 5 explained `grammarQs` with `ans ∈ opts`, and 3 `writingChecklist` items), and contains zero forbidden exam-board/grade strings.
   - `supabase/seed.sql` contains `LHR-094`, all 8 unit IDs, and all 40 lesson IDs.
2. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run curriculum:validate
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Run the 3 invariant audits (zero forbidden terms, zero client secret leaks, strict Cobalt `#1D4ED8` contract).
4. Commit cleanly (never commit `.env.local`), push `feat/milestone-6b-curriculum-pipeline-40-lessons` to `origin`, and report the PR link, generation stats, and verification summary.
