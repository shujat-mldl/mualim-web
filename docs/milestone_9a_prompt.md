# Milestone 9A — 20-Unit (100-Lesson) Blueprint, Stage-Scoped Unit Strip & Direct Supabase Seeder (`npm run db:seed`)

You are implementing **Milestone 9A (Step 1 of scaling Mualim to 20 units / 100 rich lessons)** on `mualim-web`. This milestone prepares the 20-unit blueprint, updates the Unit Strip UI so 20 units stay clean on one row, and adds a 3-second direct Supabase seeder (`npm run db:seed`) so you never have to copy-paste a 1 MB SQL file into the browser again.

*(Step 2 will immediately follow in 4 clean batches where you author `curriculum/units/u9.json` … `u20.json` directly on disk—3 units / 15 lessons per batch—without touching Groq's daily token cap.)*

## 0. Branch & Ground Rules
1. Confirm you are on a clean, up-to-date `main` branch (`git status && git pull origin main`), then create and switch to a new feature branch:
   ```bash
   git checkout -b feat/milestone-9a-20-unit-blueprint-seeder
   ```
2. Read these files first before editing:
   - `curriculum/blueprint.ts`, `curriculum/schema.ts`
   - `scripts/compile-seed.ts`
   - `src/components/features/learning-path/UnitOverviewClient.tsx`, `src/app/(student)/units/[unitId]/page.tsx`
   - `src/lib/curriculum/progress-logic.ts`
   - `tests/milestone6b.test.ts`, `package.json`
3. **Non-Negotiable Invariants**:
   - **Preserve existing `u1`–`u8` IDs and `u1-l1`..`u8-l5` lesson IDs**: Do NOT rename or delete any existing unit/lesson JSON files (`u1.json`–`u8.json`).
   - **Unified, grade-agnostic progression**: `Foundation → Developing → Intermediate → Advanced` (5 units per stage = 20 units total). Zero forbidden exam-board/grade strings (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`).
   - **Strict Semantic Color Contract**: Cobalt (`#1D4ED8` / `var(--cobalt)`) remains strictly reserved for active microphone recording states and `:focus-visible` outlines.
   - **Strict TypeScript**: Keep `"strict": true` and `"noUncheckedIndexedAccess": true`. Zero `any`, zero `@ts-ignore`, zero ESLint warnings.

---

## 1. Expand `curriculum/blueprint.ts` to 20 Units (100 Lessons, 5 Units per Stage)

Update `curriculum/blueprint.ts` to define **all 20 units** ordered sequentially (`orderIndex: 1..20`) with **5 units per stage**:

- **Foundation (`orderIndex` 1–5):**
  1. `u1` (`orderIndex: 1`, existing): Everyday School & Teamwork
  2. `u9` (`orderIndex: 2`, new): Daily Routines, Time & Polite Requests
  3. `u10` (`orderIndex: 3`, new): Describing People, Family & Community Helpers
  4. `u11` (`orderIndex: 4`, new): Asking Questions & Navigating School Life
  5. `u12` (`orderIndex: 5`, new): Clear Storytelling: Simple Past & Everyday Events
- **Developing (`orderIndex` 6–10):**
  6. `u2` (`orderIndex: 6`, existing)
  7. `u3` (`orderIndex: 7`, existing)
  8. `u13` (`orderIndex: 8`, new): Comparing Choices, Health & Healthy Habits
  9. `u14` (`orderIndex: 9`, new): Explaining How Things Work (Science & Everyday Tech)
  10. `u15` (`orderIndex: 10`, new): Giving Advice, Solving Problems & Making Plans
- **Intermediate (`orderIndex` 11–15):**
  11. `u4` (`orderIndex: 11`, existing)
  12. `u5` (`orderIndex: 12`, existing)
  13. `u6` (`orderIndex: 13`, existing)
  14. `u16` (`orderIndex: 14`, new): Interview Skills, Career Goals & Self-Introduction
  15. `u17` (`orderIndex: 15`, new): Media Literacy, Evaluating Claims & Summarizing News
- **Advanced (`orderIndex` 16–20):**
  16. `u7` (`orderIndex: 16`, existing)
  17. `u8` (`orderIndex: 17`, existing)
  18. `u18` (`orderIndex: 18`, new): Persuasive Pitching, Community Entrepreneurship & Impact
  19. `u19` (`orderIndex: 19`, new): Academic Discussion, Interpreting Data & Cause-Effect
  20. `u20` (`orderIndex: 20`, new): Capstone Fluency: Panel Discussion & Real-World Synthesis

Requirements for every new unit (`u9`–`u20`) in `curriculum/blueprint.ts`:
- Exactly **5 lessons** (`uX-l1`..`uX-l5`) following the proven 5-lesson arc: `standard` → `standard` → `roleplay` → `standard` → `checkpoint`.
- **10–12 rich vocabulary items** per new unit (mixing core words and high-utility speaking collocations, each with accurate IPA, natural Nastaliq Urdu gloss, and a Pakistani-school example sentence).
- Distinct, culturally authentic Pakistani school/community scenarios (Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Quetta, Multan, Faisalabad, Sialkot, Hyderabad) and distinct Urdu-to-English interference traps for every single lesson.
- Keep `u1.json`–`u8.json` untouched on disk for now, updating their `orderIndex` cleanly when compiled/seeded so existing 40 lessons remain 100% valid.

---

## 2. Stage-Scoped Learning Path Unit Strip (`UnitOverviewClient.tsx`)

Update `src/components/features/learning-path/UnitOverviewClient.tsx` (and `src/app/(student)/units/[unitId]/page.tsx` if needed):
- Keep the `← All Units` link (showing total count, e.g., `← All 20 Units` or `← All Units (${allUnits.length})`).
- Filter the horizontal Unit Strip pills to show the **units in the current unit's stage** (e.g., `Foundation Stage` → Units `1 · 2 · 3 · 4 · 5`, ordered by `orderIndex`), with a subtle stage label pill right beside `← All Units`.
- This ensures the top Unit Strip stays clean on a single row whether the curriculum has 8 units or 20 units.
- Also double-check `src/lib/curriculum/progress-logic.ts` (`deriveUnitStatuses`) sorts units by `orderIndex` (`1..20`) so progressive unlocking flows cleanly from `orderIndex: 1` (`u1`) → `2` (`u9`) → … → `20` (`u20`) with zero hardcoded `'u1'`–`'u8'` assumptions!

---

## 3. Direct 3-Second Supabase Seeder (`scripts/push-seed-supabase.ts` + `npm run db:seed`)

Create `scripts/push-seed-supabase.ts` (using existing `@supabase/supabase-js` and Node built-ins—zero new dependencies):
1. Loads `.env.local` (or process env) and requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (unless `--dry-run` is passed).
2. Reads all authored unit JSON files present in `curriculum/units/` (`u1.json` … `u20.json`) matched against `curriculum/blueprint.ts`, validates every unit and lesson with `richLessonContentSchema` + forbidden-term checks (failing fast if any file is invalid!).
3. Supports `--dry-run` (validates and prints counts without touching Supabase) and `--strict-20` (requires all 20 units / 100 lessons to be present on disk).
4. When pushing to Supabase:
   - Upserts partner school **`LHR-094`** into `public.schools` (`onConflict: 'code'`).
   - **Handles `units.order_index` UNIQUE constraint safely**: before upserting units whose `order_index` changed (e.g., `u2` moving from `order_index = 2` to `6`), temporarily shifts existing unit `order_index` values by `+1000` (or updates safely via two-phase upsert) so PostgreSQL never throws a transient `23505 duplicate key value violates unique constraint "units_order_index_key"` error!
   - Upserts all validated units into `public.units` (`onConflict: 'id'`).
   - Upserts all validated lessons in chunks of 25 into `public.lessons` (`onConflict: 'id'`).
   - Prints a crisp summary: `[db:seed] Upserted 1 school, N units, M lessons in X.Xs`.
5. Update `scripts/compile-seed.ts`:
   - Support compiling all authored unit JSON files present on disk (defaulting to `--allow-partial` while `u9`–`u20` are being authored, and supporting `--strict-20` once all 20 units exist).
   - Emit a safe two-phase `UPDATE public.units SET order_index = order_index + 1000;` before the `INSERT ... ON CONFLICT (id) DO UPDATE` block in `supabase/seed.sql` so `seed.sql` also never hits a transient `order_index` unique collision when upgrading from 8 units to 20 units.
6. Wire `"db:seed": "node scripts/push-seed-supabase.ts"` into `package.json`.

---

## 4. Tests, Verification & PR Prep

1. Add `tests/milestone9a.test.ts` (wired into `npm run test:all` in `package.json`) verifying:
   - `curriculum/blueprint.ts` defines **20 units** with unique IDs (`u1`–`u20`), unique sequential `orderIndex` `1..20`, **5 units per stage** (`Foundation`, `Developing`, `Intermediate`, `Advanced`), and **100 unique lesson IDs** (`uX-l1`..`uX-l5`).
   - Every new unit (`u9`–`u20`) defines **10–12 vocabulary items** with non-empty word, IPA, Nastaliq Urdu, and example.
   - Zero forbidden exam-board/grade strings (`NCP`, `IGCSE`, `CEFR`, `Grade 9`, `Grade 10`, `Matric`) anywhere in `curriculum/blueprint.ts`.
   - `deriveUnitStatuses` unlocks strictly by `orderIndex` (`orderIndex: 1` active first, `2..20` locked until prior unit completes).
2. Keep `tests/milestone6b.test.ts` passing cleanly with the updated `orderIndex` alignment.
3. Run the full verification suite and confirm **0 errors and 0 warnings**:
   ```bash
   npm run db:seed -- --dry-run
   npm run curriculum:validate
   npm run test:all
   npm run typecheck
   npm run lint
   npm run build
   ```
4. Run the 3 invariant audits (zero forbidden terms, zero client secret leaks, strict Cobalt `#1D4ED8` contract).
5. Commit cleanly (never commit `.env.local`), push `feat/milestone-9a-20-unit-blueprint-seeder` to `origin`, and report the PR link and verification summary.
