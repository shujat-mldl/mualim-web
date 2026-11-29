import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { PARTNER_SCHOOL_SEED } from '../curriculum/blueprint.ts';
import { loadAndValidateAuthoredUnits } from '../curriculum/load-units.ts';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '..');
const UNITS_DIR = resolve(ROOT_DIR, 'curriculum', 'units');
const ENV_LOCAL_PATH = resolve(ROOT_DIR, '.env.local');

const LESSON_UPSERT_CHUNK_SIZE = 25;

interface SeedCliOptions {
  dryRun: boolean;
  strict20: boolean;
}

function parseCliArgs(argv: readonly string[]): SeedCliOptions {
  let dryRun = false;
  let strict20 = false;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--strict-20') {
      strict20 = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: npm run db:seed -- [options]',
          '',
          'Options:',
          '  --dry-run    Validate all authored curriculum JSON files without touching Supabase',
          '  --strict-20  Require all 20 blueprint units (100 lessons) to exist on disk',
        ].join('\n')
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  return { dryRun, strict20 };
}

function loadEnvLocal(): void {
  if (!existsSync(ENV_LOCAL_PATH)) {
    return;
  }

  const raw = readFileSync(ENV_LOCAL_PATH, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function main(): Promise<void> {
  const startedAt = Date.now();
  const options = parseCliArgs(process.argv.slice(2));
  loadEnvLocal();

  const result = loadAndValidateAuthoredUnits({
    unitsDir: UNITS_DIR,
    strict20: options.strict20,
  });

  if (options.dryRun) {
    const modeLabel = options.strict20 ? 'strict-20' : 'allow-partial';
    console.log(
      `[db:seed:dry-run] Validated ${result.units.length}/${result.blueprintUnitCount} units and ${result.totalLessons}/${result.blueprintLessonCount} rich lessons (${modeLabel}) with 0 errors.`
    );
    if (result.missingUnitIds.length > 0) {
      console.log(
        `[db:seed:dry-run] Pending unauthored blueprint units (${result.missingUnitIds.length}): ${result.missingUnitIds.join(', ')}`
      );
    }
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in .env.local or the process environment (or pass --dry-run to validate offline).'
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // 1. Upsert partner school LHR-094
  const { error: schoolError } = await supabase.from('schools').upsert(
    {
      code: PARTNER_SCHOOL_SEED.code,
      name: PARTNER_SCHOOL_SEED.name,
      city: PARTNER_SCHOOL_SEED.city,
      shared_lab_timeout_sec: PARTNER_SCHOOL_SEED.sharedLabTimeoutSec,
    },
    { onConflict: 'code' }
  );

  if (schoolError) {
    throw new Error(
      `Failed to upsert partner school ${PARTNER_SCHOOL_SEED.code}: ${schoolError.message}`
    );
  }

  // 2. Safely handle public.units.order_index UNIQUE constraint via two-phase shift
  const { data: existingUnitsData, error: existingUnitsError } = await supabase
    .from('units')
    .select('id, order_index');

  if (existingUnitsError) {
    throw new Error(
      `Failed to inspect existing units before upsert: ${existingUnitsError.message}`
    );
  }

  const existingUnits: Array<{ id: string; order_index: number }> = (
    existingUnitsData ?? []
  ).map((row) => ({
    id: String(row.id),
    order_index: Number(row.order_index),
  }));

  const targetOrderByUnitId = new Map(
    result.units.map((unit) => [unit.id, unit.orderIndex])
  );
  const incomingOrderIndices = new Set(
    result.units.map((unit) => unit.orderIndex)
  );

  const rowsNeedingShift = existingUnits.filter((row) => {
    const targetOrder = targetOrderByUnitId.get(row.id);
    if (targetOrder !== undefined) {
      return row.order_index !== targetOrder;
    }
    return incomingOrderIndices.has(row.order_index);
  });

  if (rowsNeedingShift.length > 0) {
    const maxExistingOrder = existingUnits.reduce(
      (max, row) => Math.max(max, row.order_index),
      0
    );
    const safeTempBase = Math.max(1000, maxExistingOrder + 1000);

    for (let idx = 0; idx < rowsNeedingShift.length; idx += 1) {
      const row = rowsNeedingShift[idx];
      if (!row) continue;
      const tempOrderIndex = safeTempBase + idx + 1;
      const { error: shiftError } = await supabase
        .from('units')
        .update({ order_index: tempOrderIndex })
        .eq('id', row.id);

      if (shiftError) {
        throw new Error(
          `Failed during two-phase order_index shift for unit "${row.id}": ${shiftError.message}`
        );
      }
    }
  }

  // 3. Upsert all validated units
  const unitRows = result.units.map((unit) => ({
    id: unit.id,
    order_index: unit.orderIndex,
    stage: unit.stage,
    title: unit.title,
    focus_skills: unit.focusSkills,
    summary: unit.summary,
    why_it_matters: unit.whyItMatters,
    speaking_target_min: unit.speakingTargetMin,
    objectives: unit.objectives,
    vocab_json: unit.vocab,
    requires_checkpoint: unit.requiresCheckpoint,
  }));

  const { error: unitsUpsertError } = await supabase
    .from('units')
    .upsert(unitRows, { onConflict: 'id' });

  if (unitsUpsertError) {
    throw new Error(`Failed to upsert units: ${unitsUpsertError.message}`);
  }

  // 4. Upsert all validated lessons in chunks of 25
  const lessonRows = result.units.flatMap((unit) =>
    unit.lessons.map((lesson) => ({
      id: lesson.id,
      unit_id: lesson.unitId,
      order_index: lesson.orderIndex,
      title: lesson.title,
      lesson_type: lesson.lessonType,
      total_min: lesson.totalMin,
      speaking_min: lesson.speakingMin,
      content_json: lesson.content,
    }))
  );

  const lessonChunks = chunkArray(lessonRows, LESSON_UPSERT_CHUNK_SIZE);
  for (let chunkIdx = 0; chunkIdx < lessonChunks.length; chunkIdx += 1) {
    const chunk = lessonChunks[chunkIdx];
    if (!chunk || chunk.length === 0) continue;

    const { error: lessonsUpsertError } = await supabase
      .from('lessons')
      .upsert(chunk, { onConflict: 'id' });

    if (lessonsUpsertError) {
      throw new Error(
        `Failed to upsert lessons batch ${chunkIdx + 1}/${lessonChunks.length}: ${lessonsUpsertError.message}`
      );
    }
  }

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `[db:seed] Upserted 1 school, ${unitRows.length} units, ${lessonRows.length} lessons in ${elapsedSec}s`
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[db:seed:error] ${message}`);
  process.exit(1);
});
