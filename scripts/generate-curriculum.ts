import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Groq from 'groq-sdk';
import {
  CURRICULUM_BLUEPRINT,
  type LessonBlueprint,
  type UnitBlueprint,
} from '../curriculum/blueprint.ts';
import {
  curriculumLessonFileSchema,
  curriculumUnitFileSchema,
  findForbiddenTerms,
  richLessonContentSchema,
  type CurriculumLessonFileEntry,
  type CurriculumUnitFile,
  type RichLessonContent,
} from '../curriculum/schema.ts';
import { FALLBACK_CURRICULUM_UNITS } from '../src/lib/curriculum/fallback-data.ts';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '..');
const UNITS_DIR = resolve(ROOT_DIR, 'curriculum', 'units');
const ENV_LOCAL_PATH = resolve(ROOT_DIR, '.env.local');

const REQUEST_PACING_MS = 1500;
const MAX_API_ATTEMPTS = 4;
const MAX_QUALITY_ATTEMPTS = 3; // initial attempt + up to 2 quality retries
const GROQ_REQUEST_TIMEOUT_MS = 90_000;

const RICH_LESSON_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: [
    'whatToDo',
    'whyMatters',
    'urduIntro',
    'scenario',
    'spotTheSlip',
    'conceptTitle',
    'conceptLead',
    'urduConcept',
    'keyRules',
    'badExample',
    'goodExample',
    'examples',
    'l1Traps',
    'modelDialogue',
    'pronunciationFocus',
    'shadowLines',
    'speakPrompt',
    'speakStarter',
    'speakingFrame',
    'grammarQs',
    'writingPrompt',
    'writingPlaceholder',
    'writingSample',
    'rubricKeywords',
    'writingChecklist',
  ],
  properties: {
    whatToDo: { type: 'string' },
    whyMatters: { type: 'string' },
    urduIntro: { type: 'string' },
    scenario: {
      type: 'object',
      additionalProperties: false,
      required: ['setting', 'role', 'goal'],
      properties: {
        setting: { type: 'string' },
        role: { type: 'string' },
        goal: { type: 'string' },
      },
    },
    spotTheSlip: {
      type: 'object',
      additionalProperties: false,
      required: ['prompt', 'slipSentence', 'correctedSentence', 'why'],
      properties: {
        prompt: { type: 'string' },
        slipSentence: { type: 'string' },
        correctedSentence: { type: 'string' },
        why: { type: 'string' },
      },
    },
    conceptTitle: { type: 'string' },
    conceptLead: { type: 'string' },
    urduConcept: { type: 'string' },
    keyRules: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'rule', 'example'],
        properties: {
          title: { type: 'string' },
          rule: { type: 'string' },
          example: { type: 'string' },
        },
      },
    },
    badExample: { type: 'string' },
    goodExample: { type: 'string' },
    examples: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['sentence', 'tip'],
        properties: {
          sentence: { type: 'string' },
          tip: { type: 'string' },
        },
      },
    },
    l1Traps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['commonSlip', 'naturalEnglish', 'urduHint', 'explanation'],
        properties: {
          commonSlip: { type: 'string' },
          naturalEnglish: { type: 'string' },
          urduHint: { type: 'string' },
          explanation: { type: 'string' },
        },
      },
    },
    modelDialogue: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['speaker', 'line', 'highlight', 'urduGloss'],
        properties: {
          speaker: { type: 'string' },
          line: { type: 'string' },
          highlight: { type: 'string' },
          urduGloss: { type: 'string' },
        },
      },
    },
    pronunciationFocus: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['word', 'stressGuide', 'ipa', 'tip'],
        properties: {
          word: { type: 'string' },
          stressGuide: { type: 'string' },
          ipa: { type: 'string' },
          tip: { type: 'string' },
        },
      },
    },
    shadowLines: {
      type: 'array',
      items: { type: 'string' },
    },
    speakPrompt: { type: 'string' },
    speakStarter: { type: 'string' },
    speakingFrame: {
      type: 'array',
      items: { type: 'string' },
    },
    grammarQs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'prompt', 'opts', 'ans', 'category', 'explanation'],
        properties: {
          id: { type: 'string' },
          prompt: { type: 'string' },
          opts: { type: 'array', items: { type: 'string' } },
          ans: { type: 'string' },
          category: {
            type: 'string',
            enum: ['error_spot', 'connector', 'tense', 'structure'],
          },
          explanation: { type: 'string' },
        },
      },
    },
    writingPrompt: { type: 'string' },
    writingPlaceholder: { type: 'string' },
    writingSample: { type: 'string' },
    rubricKeywords: {
      type: 'array',
      items: { type: 'string' },
    },
    writingChecklist: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};

interface CliOptions {
  unitFilter: string | null;
  lessonFilter: string | null;
  force: boolean;
}

function parseCliArgs(argv: readonly string[]): CliOptions {
  let unitFilter: string | null = null;
  let lessonFilter: string | null = null;
  let force = false;

  for (const arg of argv) {
    if (arg === '--force') {
      force = true;
    } else if (arg.startsWith('--unit=')) {
      unitFilter = arg.slice('--unit='.length).trim() || null;
    } else if (arg.startsWith('--lesson=')) {
      lessonFilter = arg.slice('--lesson='.length).trim() || null;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: npm run curriculum:generate -- [options]',
          '',
          'Options:',
          '  --unit=u2         Generate only Unit 2',
          '  --lesson=u2-l3    Generate only one specific lesson',
          '  --force           Regenerate even if already valid in JSON',
        ].join('\n')
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  return { unitFilter, lessonFilter, force };
}

function loadEnvLocal(): void {
  if (!existsSync(ENV_LOCAL_PATH)) {
    return;
  }

  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(ENV_LOCAL_PATH);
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function getFlagshipU1L1Content(): RichLessonContent {
  const unit1 = FALLBACK_CURRICULUM_UNITS.find((u) => u.id === 'u1');
  const u1l1 = unit1?.lessons.find((l) => l.id === 'u1-l1');
  if (!u1l1) {
    throw new Error(
      'Verified flagship lesson u1-l1 not found in src/lib/curriculum/fallback-data.ts'
    );
  }
  const parsed = richLessonContentSchema.safeParse(u1l1.content);
  if (!parsed.success) {
    throw new Error(
      `Flagship u1-l1 failed richLessonContentSchema: ${parsed.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
  }
  return parsed.data;
}

function buildEmptyUnitFile(unit: UnitBlueprint): CurriculumUnitFile {
  return {
    id: unit.id,
    orderIndex: unit.orderIndex,
    stage: unit.stageDb,
    title: unit.title,
    focusSkills: unit.focusSkills,
    summary: unit.summary,
    whyItMatters: unit.whyItMatters,
    speakingTargetMin: unit.speakingTargetMin,
    objectives: [...unit.objectives],
    vocab: unit.vocab.map((v) => ({ ...v })),
    requiresCheckpoint: unit.requiresCheckpoint,
    lessons: [],
  };
}

function getUnitFilePath(unitId: string): string {
  return resolve(UNITS_DIR, `${unitId}.json`);
}

function readExistingUnitFile(unit: UnitBlueprint): CurriculumUnitFile {
  const filePath = getUnitFilePath(unit.id);
  const base = buildEmptyUnitFile(unit);

  if (!existsSync(filePath)) {
    return base;
  }

  try {
    const raw: unknown = JSON.parse(readFileSync(filePath, 'utf8'));
    if (
      raw &&
      typeof raw === 'object' &&
      'lessons' in raw &&
      Array.isArray(raw.lessons)
    ) {
      const validLessons: CurriculumLessonFileEntry[] = [];
      for (const candidate of raw.lessons) {
        const parsed = curriculumLessonFileSchema.safeParse(candidate);
        if (parsed.success && parsed.data.unitId === unit.id) {
          validLessons.push(parsed.data);
        }
      }
      base.lessons = validLessons.sort((a, b) => a.orderIndex - b.orderIndex);
    }
  } catch {
    console.warn(
      `[warn] Existing ${unit.id}.json could not be parsed cleanly; rebuilding incrementally.`
    );
  }

  return base;
}

function saveUnitFile(unitFile: CurriculumUnitFile): void {
  mkdirSync(UNITS_DIR, { recursive: true });
  const sortedUnit: CurriculumUnitFile = {
    ...unitFile,
    lessons: [...unitFile.lessons].sort((a, b) => a.orderIndex - b.orderIndex),
  };
  const checked = curriculumUnitFileSchema.parse(sortedUnit);
  writeFileSync(
    getUnitFilePath(unitFile.id),
    `${JSON.stringify(checked, null, 2)}\n`,
    'utf8'
  );
}

function upsertLessonInUnitFile(
  unitFile: CurriculumUnitFile,
  lessonEntry: CurriculumLessonFileEntry
): CurriculumUnitFile {
  const remaining = unitFile.lessons.filter((l) => l.id !== lessonEntry.id);
  return {
    ...unitFile,
    lessons: [...remaining, lessonEntry].sort(
      (a, b) => a.orderIndex - b.orderIndex
    ),
  };
}

function isLessonUpToDate(
  existing: CurriculumLessonFileEntry | undefined,
  blueprint: LessonBlueprint
): boolean {
  if (!existing) return false;
  if (
    existing.id !== blueprint.id ||
    existing.unitId !== blueprint.unitId ||
    existing.orderIndex !== blueprint.orderIndex ||
    existing.title !== blueprint.title ||
    existing.lessonType !== blueprint.lessonType ||
    existing.totalMin !== blueprint.totalMin ||
    existing.speakingMin !== blueprint.speakingMin
  ) {
    return false;
  }
  const parsed = richLessonContentSchema.safeParse(existing.content);
  if (!parsed.success) return false;
  return findForbiddenTerms(existing).length === 0;
}

function buildSystemPrompt(flagshipExample: RichLessonContent): string {
  return [
    'You are the Lead Curriculum Author for Mualim, a speaking-first English fluency platform for secondary school students across Pakistan.',
    '',
    'NON-NEGOTIABLE RULES:',
    '1. Return ONLY a single valid JSON object matching the exact schema of the gold-standard example below. No markdown fences, no commentary.',
    '2. Unified, grade-agnostic progression ONLY: Foundation -> Developing -> Intermediate -> Advanced.',
    '   STRICTLY FORBIDDEN TERMS (must NEVER appear anywhere in your JSON, in any casing): NCP, IGCSE, CEFR, Grade 9, Grade 10, Matric.',
    '3. Culturally authentic Pakistani school & community contexts (computer labs, science exhibitions, courtyards, assemblies, heritage landmarks, libraries, clean-energy projects, polite classmate names like Ayesha, Bilal, Hamza, Sana, Zainab, Usman, Hina, Tariq, Fatima, Saad, Mariam, Omar).',
    '4. Warm, clear, encouraging English appropriate to the unit proficiency stage. Natural Nastaliq Urdu (not Roman Urdu) for `urduIntro`, `urduConcept`, `l1Traps[].urduHint`, and every `modelDialogue[].urduGloss`.',
    '5. STRICT ARRAY LENGTHS (count items carefully before responding!):',
    '   - `scenario`: { setting, role, goal }',
    '   - `spotTheSlip`: { prompt, slipSentence, correctedSentence, why }',
    '   - `keyRules`: EXACTLY 3 objects { title, rule, example } (NEVER 4!)',
    '   - `examples`: EXACTLY 3 objects { sentence, tip }',
    '   - `l1Traps`: EXACTLY 2 objects { commonSlip, naturalEnglish, urduHint, explanation } targeting real Urdu-to-English interference errors',
    '   - `modelDialogue`: EXACTLY 5 turns { speaker, line, highlight, urduGloss } with 2 distinct speakers alternating naturally; `highlight` MUST appear verbatim inside `line`',
    '   - `pronunciationFocus`: EXACTLY 3 objects { word, stressGuide, ipa, tip } (example stressGuide: "col-LAB-o-rate", ipa: "/kəˈlæb.ə.reɪt/")',
    '   - `shadowLines`: EXACTLY 2 natural model sentences for shadowing practice',
    '   - `speakingFrame`: EXACTLY 3 numbered speaking-frame steps ("1. ...", "2. ...", "3. ...")',
    '   - `grammarQs`: EXACTLY 5 ORIGINAL questions with ids "q1".."q5", prompts numbered "1.".."5.", EXACTLY 3 unique `opts`, `ans` matching ONE of `opts` EXACTLY (character-for-character), `category` strictly one of "error_spot" | "connector" | "tense" | "structure", and a concise teaching `explanation`. Question 4 and Question 5 MUST test THIS lesson’s own two `l1Traps` (NEVER copy "discuss about" or "repeat again" from the u1-l1 reference example, and NEVER use academic jargon like "L1 slip" in student-facing prompts — write natural prompts like "Which sentence avoids a common grammar slip?").',
    '   - `writingPrompt`: invites a focused 40–100 or 40–120 word paragraph (or 3–4 clear sentences at Foundation)',
    '   - `writingPlaceholder`: helpful starter example text',
    '   - `writingSample`: a polished 45–95 word model paragraph',
    '   - `rubricKeywords`: EXACTLY 6 lowercase keyword stems/words relevant to the lesson',
    '   - `writingChecklist`: EXACTLY 3 concrete self-check items tailored to THIS lesson’s target language and L1 traps (NEVER copy u1-l1’s checklist!).',
    '6. Use standard ASCII hyphens (-) and apostrophes/quotes; keep every lesson 100% original and distinct from u1-l1.',
    '',
    'GOLD-STANDARD REFERENCE LESSON JSON (u1-l1):',
    JSON.stringify(flagshipExample),
  ].join('\n');
}

function buildUserPrompt(
  unit: UnitBlueprint,
  lesson: LessonBlueprint,
  previousError?: string
): string {
  const unitVocabSummary =
    unit.vocab.length > 0
      ? unit.vocab.map((v) => `${v.word} (${v.ipa}, Urdu: ${v.urdu})`).join('; ')
      : 'None pre-seeded on unit; draw naturally from lesson topic expressions and debate vocabulary.';

  const lines = [
    `Generate the complete rich lesson content JSON for lesson "${lesson.id}".`,
    '',
    `Unit ${unit.orderIndex} (${unit.stageLabel} Stage): ${unit.title}`,
    `Focus Skills: ${unit.focusSkills}`,
    `Unit Summary: ${unit.summary}`,
    `Unit Objectives: ${unit.objectives.join(' | ')}`,
    `Unit Vocabulary: ${unitVocabSummary}`,
    '',
    `Lesson ID: ${lesson.id} (Lesson ${lesson.orderIndex} of 5)`,
    `Lesson Title: ${lesson.title}`,
    `Lesson Type: ${lesson.lessonType}`,
    `Arc Role: ${lesson.arcRole}`,
    `Pakistani School / Community Context: ${lesson.pakistaniContext}`,
    `Target Language Focus: ${lesson.targetLanguageFocus}`,
    `Required Urdu-to-English L1 Traps to Teach: 1) ${lesson.l1TrapsFocus[0]}  2) ${lesson.l1TrapsFocus[1]}`,
    `Suggested Pronunciation Focus Words: ${lesson.pronunciationWords.join(', ')}`,
    '',
    'Double-check before outputting JSON:',
    '- Every grammar question `ans` MUST be an exact string match to one element in its `opts` array.',
    '- Include 5 original grammar questions (q1..q5) tailored strictly to THIS lesson — q4 and q5 MUST test THIS lesson’s two L1 traps above (do NOT reuse u1-l1 questions).',
    '- Every modelDialogue turn (5 turns, 2 alternating speakers) MUST include `speaker`, `line`, verbatim `highlight`, and Nastaliq `urduGloss`.',
    '- NEVER mention any exam board or grade level (forbidden: NCP, IGCSE, CEFR, Grade 9, Grade 10, Matric).',
  ];

  if (previousError) {
    lines.push(
      '',
      'IMPORTANT — YOUR PREVIOUS ATTEMPT FAILED VALIDATION. FIX THESE EXACT ISSUES:',
      previousError
    );
  }

  return lines.join('\n');
}

function extractRetryAfterMs(error: unknown): number | null {
  if (!error || typeof error !== 'object' || !('headers' in error)) {
    return null;
  }

  const headers = error.headers;
  if (!headers || typeof headers !== 'object') {
    return null;
  }

  const getHeader = (name: string): string | null => {
    if (
      'get' in headers &&
      typeof headers.get === 'function'
    ) {
      const value: unknown = headers.get(name);
      return typeof value === 'string' ? value : null;
    }
    const record = headers as Record<string, unknown>;
    const raw = record[name] ?? record[name.toLowerCase()];
    return typeof raw === 'string' ? raw : null;
  };

  const retryAfterMs = getHeader('retry-after-ms');
  if (retryAfterMs) {
    const parsed = Number.parseFloat(retryAfterMs);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(Math.ceil(parsed), 60_000);
    }
  }

  const retryAfter = getHeader('retry-after');
  if (retryAfter) {
    const seconds = Number.parseFloat(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(Math.ceil(seconds * 1000), 60_000);
    }
    const asDate = Date.parse(retryAfter);
    if (Number.isFinite(asDate)) {
      const delta = asDate - Date.now();
      if (delta > 0) {
        return Math.min(delta, 60_000);
      }
    }
  }

  return null;
}

function isRetryableStatus(error: unknown): {
  retryable: boolean;
  status?: number;
  message: string;
} {
  const status =
    error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number'
      ? error.status
      : undefined;

  const name =
    error &&
    typeof error === 'object' &&
    'name' in error &&
    typeof error.name === 'string'
      ? error.name
      : '';

  const rawMsg =
    error instanceof Error ? error.message : 'Unexpected Groq API error';
  const safeMsg = rawMsg
    .replace(/\b(gsk_[A-Za-z0-9_-]+|Bearer\s+[A-Za-z0-9._-]+)\b/gi, '[REDACTED]')
    .slice(0, 220);

  const retryable =
    status === 429 ||
    (status !== undefined && status >= 500) ||
    name === 'AbortError' ||
    name === 'APIConnectionError' ||
    name === 'APIConnectionTimeoutError';

  return { retryable, status, message: safeMsg };
}

async function callGroqWithBackoff(
  groq: Groq,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  useJsonSchema: boolean
): Promise<string> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_API_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GROQ_REQUEST_TIMEOUT_MS);

    try {
      const responseFormat = useJsonSchema
        ? {
            type: 'json_schema' as const,
            json_schema: {
              name: 'mualim_rich_lesson',
              strict: false,
              schema: RICH_LESSON_JSON_SCHEMA,
            },
          }
        : { type: 'json_object' as const };

      const configuredMaxTokens = Number.parseInt(
        process.env.GROQ_MAX_COMPLETION_TOKENS ?? '',
        10
      );
      const maxCompletionTokens =
        Number.isFinite(configuredMaxTokens) && configuredMaxTokens >= 1500
          ? configuredMaxTokens
          : 3800;

      const completion = await groq.chat.completions.create(
        {
          model,
          temperature: 0.45,
          max_completion_tokens: maxCompletionTokens,
          ...(model.includes('gpt-oss')
            ? { reasoning_effort: 'low' as const }
            : {}),
          response_format: responseFormat,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
        { signal: controller.signal }
      );
      clearTimeout(timer);

      const content = completion.choices[0]?.message?.content;
      if (!content || !content.trim()) {
        throw new Error('Groq returned an empty message payload.');
      }
      return content;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      const info = isRetryableStatus(error);
      if (attempt < MAX_API_ATTEMPTS && info.retryable) {
        const retryAfter = extractRetryAfterMs(error);
        const backoffMs =
          retryAfter ?? Math.min(2000 * 2 ** (attempt - 1), 30_000);
        console.warn(
          `[retry ${attempt}/${MAX_API_ATTEMPTS - 1}] Transient Groq error (${info.status ?? 'network'}): ${info.message}. Waiting ${backoffMs}ms...`
        );
        await sleep(backoffMs);
        continue;
      }

      throw new Error(
        `Groq API request failed (${info.status ?? 'error'}): ${info.message}`
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Groq API request failed after retries.');
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function generateValidatedLesson(
  groq: Groq,
  model: string,
  systemPrompt: string,
  unit: UnitBlueprint,
  lesson: LessonBlueprint,
  state: { hasMadeRequest: boolean }
): Promise<RichLessonContent> {
  let lastErrorSummary = '';

  for (let attempt = 1; attempt <= MAX_QUALITY_ATTEMPTS; attempt += 1) {
    if (state.hasMadeRequest) {
      await sleep(REQUEST_PACING_MS);
    }
    state.hasMadeRequest = true;

    const userPrompt = buildUserPrompt(
      unit,
      lesson,
      attempt > 1 ? lastErrorSummary : undefined
    );

    let rawText: string;
    try {
      const useJsonSchema = attempt === 1 && model.includes('gpt-oss');
      rawText = await callGroqWithBackoff(
        groq,
        model,
        systemPrompt,
        userPrompt,
        useJsonSchema
      );
    } catch (apiErr) {
      const msg = apiErr instanceof Error ? apiErr.message : String(apiErr);
      if (
        attempt < MAX_QUALITY_ATTEMPTS &&
        (msg.includes('json_validate_failed') ||
          msg.includes('does not match the expected schema') ||
          msg.includes('Failed to generate JSON'))
      ) {
        lastErrorSummary = `Previous structured output failed JSON schema check (${msg.slice(0, 180)}). Return a complete JSON object with ALL 25 required top-level fields.`;
        console.warn(
          `  [quality retry ${attempt}/${MAX_QUALITY_ATTEMPTS}] ${lesson.id}: Groq JSON schema validation failed, retrying with json_object mode...`
        );
        continue;
      }
      throw apiErr;
    }

    let parsedJson: unknown;
    try {
      const normalizedText = stripJsonCodeFences(rawText).replace(/\u2011/g, '-');
      parsedJson = JSON.parse(normalizedText);
    } catch (parseErr) {
      lastErrorSummary = `Invalid JSON syntax: ${
        parseErr instanceof Error ? parseErr.message : 'parse error'
      }`;
      console.warn(
        `  [quality retry ${attempt}/${MAX_QUALITY_ATTEMPTS}] ${lesson.id}: ${lastErrorSummary}`
      );
      continue;
    }

    const forbidden = findForbiddenTerms(parsedJson);
    if (forbidden.length > 0) {
      lastErrorSummary = `Contains forbidden exam-board/grade terms: ${forbidden.join(', ')}. Remove them completely.`;
      console.warn(
        `  [quality retry ${attempt}/${MAX_QUALITY_ATTEMPTS}] ${lesson.id}: ${lastErrorSummary}`
      );
      continue;
    }

    const validated = richLessonContentSchema.safeParse(parsedJson);
    if (!validated.success) {
      lastErrorSummary = validated.error.issues
        .slice(0, 8)
        .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; ');
      console.warn(
        `  [quality retry ${attempt}/${MAX_QUALITY_ATTEMPTS}] ${lesson.id} schema error: ${lastErrorSummary}`
      );
      continue;
    }

    return validated.data;
  }

  throw new Error(
    `Failed to generate a valid rich lesson for ${lesson.id} after ${MAX_QUALITY_ATTEMPTS} attempts. Last issue: ${lastErrorSummary}`
  );
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  loadEnvLocal();

  const flagshipU1L1 = getFlagshipU1L1Content();
  const model = process.env.GROQ_LLM_MODEL?.trim() || 'openai/gpt-oss-120b';

  const targetUnits = CURRICULUM_BLUEPRINT.filter((unit) => {
    if (options.unitFilter && unit.id !== options.unitFilter) {
      return false;
    }
    if (
      options.lessonFilter &&
      !unit.lessons.some((l) => l.id === options.lessonFilter)
    ) {
      return false;
    }
    return true;
  });

  if (targetUnits.length === 0) {
    throw new Error(
      `No matching units/lessons found for filter (${options.unitFilter ?? options.lessonFilter ?? 'all'}).`
    );
  }

  let groqClient: Groq | null = null;
  const ensureGroq = (): Groq => {
    if (groqClient) return groqClient;
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        'GROQ_API_KEY is required in .env.local or the environment to generate lessons.'
      );
    }
    groqClient = new Groq({ apiKey, maxRetries: 0 });
    return groqClient;
  };

  const systemPrompt = buildSystemPrompt(flagshipU1L1);
  const requestState = { hasMadeRequest: false };

  let seededCount = 0;
  let skippedCount = 0;
  let generatedCount = 0;

  console.log(
    `Mualim Curriculum Pipeline — model=${model}, force=${String(options.force)}`
  );

  for (const unit of targetUnits) {
    let unitFile = readExistingUnitFile(unit);
    let unitDirty = !existsSync(getUnitFilePath(unit.id));

    const targetLessons = unit.lessons.filter((lesson) =>
      options.lessonFilter ? lesson.id === options.lessonFilter : true
    );

    for (const lesson of targetLessons) {
      const existing = unitFile.lessons.find((l) => l.id === lesson.id);

      // Protect and seed verified Milestone 6A flagship u1-l1 directly unless explicitly targeted with --lesson=u1-l1 --force
      const isExplicitForceU1L1 =
        lesson.id === 'u1-l1' &&
        options.force &&
        options.lessonFilter === 'u1-l1';

      if (lesson.id === 'u1-l1' && !isExplicitForceU1L1) {
        if (
          isLessonUpToDate(existing, lesson) &&
          JSON.stringify(existing?.content) === JSON.stringify(flagshipU1L1)
        ) {
          console.log(`[skip] ${lesson.id} — verified flagship already saved`);
          skippedCount += 1;
          continue;
        }

        const flagshipEntry: CurriculumLessonFileEntry = {
          id: lesson.id,
          unitId: lesson.unitId,
          orderIndex: lesson.orderIndex,
          title: lesson.title,
          lessonType: lesson.lessonType,
          totalMin: lesson.totalMin,
          speakingMin: lesson.speakingMin,
          content: flagshipU1L1,
        };
        unitFile = upsertLessonInUnitFile(unitFile, flagshipEntry);
        saveUnitFile(unitFile);
        unitDirty = false;
        seededCount += 1;
        console.log(
          `[seed] ${lesson.id} — seeded verified Milestone 6A flagship into curriculum/units/u1.json`
        );
        continue;
      }

      if (!options.force && isLessonUpToDate(existing, lesson)) {
        console.log(`[skip] ${lesson.id} — already valid`);
        skippedCount += 1;
        continue;
      }

      const startMs = Date.now();
      console.log(
        `[gen ] ${lesson.id} (${unit.stageLabel}) — "${lesson.title}"...`
      );

      const content = await generateValidatedLesson(
        ensureGroq(),
        model,
        systemPrompt,
        unit,
        lesson,
        requestState
      );

      const entry: CurriculumLessonFileEntry = {
        id: lesson.id,
        unitId: lesson.unitId,
        orderIndex: lesson.orderIndex,
        title: lesson.title,
        lessonType: lesson.lessonType,
        totalMin: lesson.totalMin,
        speakingMin: lesson.speakingMin,
        content,
      };

      unitFile = upsertLessonInUnitFile(unitFile, entry);
      saveUnitFile(unitFile);
      unitDirty = false;
      generatedCount += 1;

      const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
      console.log(
        `[done] ${lesson.id} saved (${elapsedSec}s, ${content.modelDialogue.length} dialogue turns, ${content.grammarQs.length} grammarQs)`
      );
    }

    if (unitDirty) {
      saveUnitFile(unitFile);
    }
  }

  console.log('');
  console.log(
    `Pipeline complete: generated=${generatedCount}, seeded=${seededCount}, skipped=${skippedCount}`
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[error] ${message}`);
  process.exit(1);
});
