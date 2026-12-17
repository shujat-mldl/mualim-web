import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRICULUM_BLUEPRINT } from '../curriculum/blueprint.ts';
import {
  IELTS_ADVISORY_PREREQUISITE_CONFIG,
  IELTS_MACRO_THEMES,
  IELTS_MODULES_BLUEPRINT,
} from '../curriculum/ielts/blueprint.ts';
import {
  loadAndValidateAuthoredIeltsModules,
  type LoadedIeltsModulesResult,
} from '../curriculum/ielts/load-modules.ts';
import {
  findIeltsForbiddenTerms,
  IELTS_ERROR_GENOME_FAMILY_IDS,
  IELTS_LISTENING_ARCHETYPES,
  IELTS_LISTENING_SECTIONS,
  IELTS_MACRO_THEME_IDS,
  IELTS_READING_ARCHETYPES,
  IELTS_SPEAKING_PART_FOCUSES,
  IELTS_WRITING_TASK1_GENRES,
  IELTS_WRITING_TASK2_GENRES,
  ieltsBlueprintCatalogSchema,
} from '../curriculum/ielts/schema.ts';
import type { IeltsBlueprintCatalog } from '../src/types/ielts.ts';
import { MEMORIZED_SPEAKING_CLICHE_WATCHLIST } from '../src/lib/ielts/speaking-evaluator.ts';
import { scanIeltsContrastiveGrammar } from '../src/lib/ielts/writing-evaluator.ts';
import {
  compileGeneratedIeltsSource,
  GENERATED_IELTS_PATH,
  IELTS_UNITS_DIR,
} from './compile-ielts.ts';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '..');

const EXPECTED_SKILL_LESSON_COUNTS: Record<string, number> = {
  m1: 4,
  m2: 9,
  m3: 7,
  m4: 8,
  m5: 6,
  m6: 6,
};

const CORE_SOURCE_FILES_TO_SCAN = [
  'src/types/ielts.ts',
  'curriculum/ielts/schema.ts',
  'curriculum/ielts/blueprint.ts',
] as const;

const PHASE3A_RUNTIME_FILES_TO_SCAN = [
  'curriculum/ielts/load-modules.ts',
  'src/lib/ielts/generated-ielts.ts',
  'src/lib/ielts/band-math.ts',
  'src/lib/ielts/reading-evaluator.ts',
  'src/lib/ielts/writing-evaluator.ts',
  'src/lib/ielts/writing-groq-grader.ts',
  'src/lib/ielts/listening-evaluator.ts',
  'src/lib/ielts/speaking-evaluator.ts',
  'src/lib/ielts/speaking-groq-grader.ts',
  'src/lib/ielts/recall-scheduler.ts',
  'src/lib/ielts/queries.ts',
  'src/lib/ielts/actions.ts',
  'src/app/(student)/ielts/page.tsx',
  'src/components/features/ielts/IeltsHubClient.tsx',
  'src/app/(student)/ielts/lessons/[lessonId]/page.tsx',
  'src/app/(student)/ielts/simulations/[slotId]/page.tsx',
  'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
  'src/components/features/ielts/IeltsReadingMasteryStudio.tsx',
  'src/components/features/ielts/IeltsTask1VisualCanvas.tsx',
  'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
  'src/components/features/ielts/IeltsListeningMasteryStudio.tsx',
  'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
  'src/components/features/ielts/IeltsRecallVaultClient.tsx',
  'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
] as const;

export interface IeltsBlueprintValidationReport {
  ok: boolean;
  errors: string[];
  counts: {
    modules: number;
    skillLessons: number;
    lessonsPerModule: Record<string, number>;
    macroThemes: number;
    themeDossiers: number;
    recallMockSlots: number;
    verifiedSpiralBridges: number;
    uniqueCoreUnitsBridged: number;
  };
  coverage: {
    readingArchetypes: number;
    writingTask1Genres: number;
    writingTask2Genres: number;
    listeningSections: number;
    listeningArchetypes: number;
    speakingPartFocuses: number;
    macroThemesAcrossSkillLessons: number;
  };
  hardLocked: boolean;
  scannedFiles: readonly string[];
}

export interface IeltsFullValidationReport {
  ok: boolean;
  errors: string[];
  blueprint: IeltsBlueprintValidationReport;
  authored: LoadedIeltsModulesResult | null;
  generatedInSync: boolean;
  scannedRuntimeFiles: string[];
}

export function validateIeltsBlueprintCatalog(
  catalog: IeltsBlueprintCatalog = {
    advisoryPrerequisite: IELTS_ADVISORY_PREREQUISITE_CONFIG,
    macroThemes: IELTS_MACRO_THEMES,
    modules: IELTS_MODULES_BLUEPRINT,
  }
): IeltsBlueprintValidationReport {
  const errors: string[] = [];

  // 1. Zod schema validation
  const parsed = ieltsBlueprintCatalogSchema.safeParse(catalog);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const pathLabel = issue.path.length > 0 ? issue.path.join('.') : 'root';
      errors.push(`[schema] ${pathLabel}: ${issue.message}`);
    }
  }

  // 2. Advisory policy invariants
  if (catalog.advisoryPrerequisite.hardLocked !== false) {
    errors.push(
      '[policy] advisoryPrerequisite.hardLocked must strictly be false'
    );
  }
  if (catalog.advisoryPrerequisite.recommendedCoreUnitCount !== 24) {
    errors.push(
      '[policy] advisoryPrerequisite.recommendedCoreUnitCount must be 24'
    );
  }

  // 3. Macro-theme ordering & completeness
  const expectedThemeOrder = catalog.macroThemes.map((t) => t.orderIndex);
  for (let i = 0; i < 12; i += 1) {
    if (expectedThemeOrder[i] !== i + 1) {
      errors.push(
        `[themes] macroThemes orderIndex must be contiguous 1..12 (mismatch at index ${i})`
      );
      break;
    }
  }
  const declaredThemeIds = new Set(catalog.macroThemes.map((t) => t.id));
  for (const requiredTheme of IELTS_MACRO_THEME_IDS) {
    if (!declaredThemeIds.has(requiredTheme)) {
      errors.push(`[themes] Missing macro-theme "${requiredTheme}"`);
    }
  }

  // 4. Core u1–u24 lookup map for spiral-repair referential integrity
  const coreUnitLessonMap = new Map<string, Set<string>>();
  for (const unit of CURRICULUM_BLUEPRINT) {
    coreUnitLessonMap.set(
      unit.id,
      new Set(unit.lessons.map((lesson) => lesson.id))
    );
  }

  // 5. Module counts, contiguous ordering, globally unique IDs & coverage sets
  const seenGlobalIds = new Set<string>();
  const lessonsPerModule: Record<string, number> = {};
  const m2ToM6LessonIds = new Set<string>();
  let totalSkillLessons = 0;
  let totalThemeDossiers = 0;
  let totalRecallMockSlots = 0;
  let verifiedSpiralBridges = 0;
  const bridgedCoreUnits = new Set<string>();

  const readingArchetypesSeen = new Set<string>();
  const task1GenresSeen = new Set<string>();
  const task2GenresSeen = new Set<string>();
  const listeningSectionsSeen = new Set<number>();
  const listeningArchetypesSeen = new Set<string>();
  const speakingFocusesSeen = new Set<string>();
  const skillMacroThemesSeen = new Set<string>();

  if (catalog.modules.length !== 8) {
    errors.push(
      `[structure] Expected 8 modules (m1..m8), found ${catalog.modules.length}`
    );
  }

  catalog.modules.forEach((mod, modIdx) => {
    const expectedModuleId = `m${modIdx + 1}`;
    if (mod.id !== expectedModuleId || mod.orderIndex !== modIdx + 1) {
      errors.push(
        `[structure] Expected module "${expectedModuleId}" at orderIndex ${modIdx + 1}, found id="${mod.id}" orderIndex=${mod.orderIndex}`
      );
    }
    if (seenGlobalIds.has(mod.id)) {
      errors.push(`[ids] Duplicate global ID "${mod.id}"`);
    }
    seenGlobalIds.add(mod.id);

    if (mod.id in EXPECTED_SKILL_LESSON_COUNTS) {
      const lessons = mod.lessons ?? [];
      lessonsPerModule[mod.id] = lessons.length;
      totalSkillLessons += lessons.length;
      const expectedCount = EXPECTED_SKILL_LESSON_COUNTS[mod.id];
      if (lessons.length !== expectedCount) {
        errors.push(
          `[structure] Module ${mod.id} expected ${expectedCount} lessons, found ${lessons.length}`
        );
      }

      lessons.forEach((lesson, idx) => {
        if (lesson.orderIndex !== idx + 1) {
          errors.push(
            `[structure] Module ${mod.id} lesson ${lesson.id} has non-contiguous orderIndex=${lesson.orderIndex} (expected ${idx + 1})`
          );
        }
        if (seenGlobalIds.has(lesson.id)) {
          errors.push(`[ids] Duplicate global ID "${lesson.id}"`);
        }
        seenGlobalIds.add(lesson.id);

        if (mod.id !== 'm1') {
          m2ToM6LessonIds.add(lesson.id);
        }

        if (lesson.contentStatus !== 'empty_skeleton') {
          errors.push(
            `[phase1] Lesson ${lesson.id} must have contentStatus="empty_skeleton"`
          );
        }

        skillMacroThemesSeen.add(lesson.macroThemeId);

        for (const bridge of lesson.spiralBridges) {
          const validLessons = coreUnitLessonMap.get(bridge.coreUnitId);
          if (!validLessons) {
            errors.push(
              `[bridge] Lesson ${lesson.id} references unknown coreUnitId "${bridge.coreUnitId}"`
            );
          } else if (!validLessons.has(bridge.coreLessonId)) {
            errors.push(
              `[bridge] Lesson ${lesson.id} references unknown coreLessonId "${bridge.coreLessonId}" inside "${bridge.coreUnitId}"`
            );
          } else {
            verifiedSpiralBridges += 1;
            bridgedCoreUnits.add(bridge.coreUnitId);
          }
        }

        for (const arch of lesson.readingArchetypes ?? []) {
          readingArchetypesSeen.add(arch);
        }
        for (const genre of lesson.writingTask1Genres ?? []) {
          task1GenresSeen.add(genre);
        }
        for (const genre of lesson.writingTask2Genres ?? []) {
          task2GenresSeen.add(genre);
        }
        for (const sec of lesson.listeningSections ?? []) {
          listeningSectionsSeen.add(sec);
        }
        for (const arch of lesson.listeningArchetypes ?? []) {
          listeningArchetypesSeen.add(arch);
        }
        if (lesson.speakingPartFocus) {
          speakingFocusesSeen.add(lesson.speakingPartFocus);
        }
      });
    } else if (mod.id === 'm7') {
      const dossiers = mod.themeDossiers ?? [];
      totalThemeDossiers = dossiers.length;
      if (dossiers.length !== 12) {
        errors.push(
          `[structure] Module m7 expected 12 themeDossiers, found ${dossiers.length}`
        );
      }
      const dossierThemesSeen = new Set<string>();
      dossiers.forEach((dossier, idx) => {
        if (dossier.orderIndex !== idx + 1) {
          errors.push(
            `[structure] Theme dossier ${dossier.id} has non-contiguous orderIndex=${dossier.orderIndex} (expected ${idx + 1})`
          );
        }
        if (seenGlobalIds.has(dossier.id)) {
          errors.push(`[ids] Duplicate global ID "${dossier.id}"`);
        }
        seenGlobalIds.add(dossier.id);

        if (dossier.contentStatus !== 'empty_skeleton') {
          errors.push(
            `[phase1] Theme dossier ${dossier.id} must have contentStatus="empty_skeleton"`
          );
        }
        dossierThemesSeen.add(dossier.macroThemeId);

        if (dossier.linkedLessonIds.length < 2) {
          errors.push(
            `[m7-links] Theme dossier ${dossier.id} must reference at least 2 M2–M6 lesson IDs`
          );
        }
        for (const linkedId of dossier.linkedLessonIds) {
          if (!m2ToM6LessonIds.has(linkedId)) {
            errors.push(
              `[m7-links] Theme dossier ${dossier.id} references invalid or non-M2..M6 lesson ID "${linkedId}"`
            );
          }
        }
      });

      for (const requiredTheme of IELTS_MACRO_THEME_IDS) {
        if (!dossierThemesSeen.has(requiredTheme)) {
          errors.push(
            `[m7-themes] Missing m7 theme dossier for macro-theme "${requiredTheme}"`
          );
        }
      }
    } else if (mod.id === 'm8') {
      const sims = mod.mockSimulations ?? [];
      totalRecallMockSlots = sims.length;
      if (sims.length !== 7) {
        errors.push(
          `[structure] Module m8 expected 7 mockSimulations (1 recall vault + 2 full mocks + 4 single-paper one-skill retakes), found ${sims.length}`
        );
      }
      const oneSkillRetakePapers = new Set<string>();
      sims.forEach((sim, idx) => {
        if (sim.orderIndex !== idx + 1) {
          errors.push(
            `[structure] Recall/mock slot ${sim.id} has non-contiguous orderIndex=${sim.orderIndex} (expected ${idx + 1})`
          );
        }
        if (seenGlobalIds.has(sim.id)) {
          errors.push(`[ids] Duplicate global ID "${sim.id}"`);
        }
        seenGlobalIds.add(sim.id);

        if (sim.contentStatus !== 'empty_skeleton') {
          errors.push(
            `[phase1] Recall/mock slot ${sim.id} must have contentStatus="empty_skeleton"`
          );
        }

        if (sim.mode === 'one_skill_retake') {
          const paperKey =
            sim.coveredPapers.length === 2 &&
            sim.coveredPapers.includes('writing_task1') &&
            sim.coveredPapers.includes('writing_task2')
              ? 'writing'
              : sim.coveredPapers.length === 1
                ? (sim.coveredPapers[0] ?? '')
                : 'invalid';
          oneSkillRetakePapers.add(paperKey);
        }
      });

      for (const requiredPaper of [
        'listening',
        'reading',
        'writing',
        'speaking',
      ]) {
        if (!oneSkillRetakePapers.has(requiredPaper)) {
          errors.push(
            `[m8-retakes] Missing dedicated single-paper one_skill_retake slot for "${requiredPaper}"`
          );
        }
      }
    }
  });

  if (totalSkillLessons !== 40) {
    errors.push(
      `[structure] Expected exactly 40 skill lessons across M1–M6, found ${totalSkillLessons}`
    );
  }

  if (bridgedCoreUnits.size !== CURRICULUM_BLUEPRINT.length) {
    const missingUnits = CURRICULUM_BLUEPRINT.map((u) => u.id).filter(
      (id) => !bridgedCoreUnits.has(id)
    );
    errors.push(
      `[bridges] Expected 100% (${CURRICULUM_BLUEPRINT.length}/${CURRICULUM_BLUEPRINT.length}) core-unit spiral-bridge coverage, found ${bridgedCoreUnits.size}/${CURRICULUM_BLUEPRINT.length} (missing: ${missingUnits.join(', ')})`
    );
  }

  // 6. 100% taxonomy coverage verification
  for (const arch of IELTS_READING_ARCHETYPES) {
    if (!readingArchetypesSeen.has(arch)) {
      errors.push(`[coverage] Uncovered Reading archetype "${arch}"`);
    }
  }
  for (const genre of IELTS_WRITING_TASK1_GENRES) {
    if (!task1GenresSeen.has(genre)) {
      errors.push(`[coverage] Uncovered Writing Task 1 genre "${genre}"`);
    }
  }
  for (const genre of IELTS_WRITING_TASK2_GENRES) {
    if (!task2GenresSeen.has(genre)) {
      errors.push(`[coverage] Uncovered Writing Task 2 genre "${genre}"`);
    }
  }
  for (const sec of IELTS_LISTENING_SECTIONS) {
    if (!listeningSectionsSeen.has(sec)) {
      errors.push(`[coverage] Uncovered Listening section ${sec}`);
    }
  }
  for (const arch of IELTS_LISTENING_ARCHETYPES) {
    if (!listeningArchetypesSeen.has(arch)) {
      errors.push(`[coverage] Uncovered Listening archetype "${arch}"`);
    }
  }
  for (const focus of IELTS_SPEAKING_PART_FOCUSES) {
    if (!speakingFocusesSeen.has(focus)) {
      errors.push(`[coverage] Uncovered Speaking part focus "${focus}"`);
    }
  }
  for (const theme of IELTS_MACRO_THEME_IDS) {
    if (!skillMacroThemesSeen.has(theme)) {
      errors.push(
        `[coverage] Macro-theme "${theme}" is never used across M1–M6 skill lessons`
      );
    }
  }

  // 7. Source-file forbidden-terms scan
  for (const relPath of CORE_SOURCE_FILES_TO_SCAN) {
    const raw = readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
    const forbidden = findIeltsForbiddenTerms(raw);
    if (forbidden.length > 0) {
      errors.push(
        `[hygiene] Forbidden terms found in ${relPath}: ${forbidden.join(', ')}`
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      modules: catalog.modules.length,
      skillLessons: totalSkillLessons,
      lessonsPerModule,
      macroThemes: catalog.macroThemes.length,
      themeDossiers: totalThemeDossiers,
      recallMockSlots: totalRecallMockSlots,
      verifiedSpiralBridges,
      uniqueCoreUnitsBridged: bridgedCoreUnits.size,
    },
    coverage: {
      readingArchetypes: readingArchetypesSeen.size,
      writingTask1Genres: task1GenresSeen.size,
      writingTask2Genres: task2GenresSeen.size,
      listeningSections: listeningSectionsSeen.size,
      listeningArchetypes: listeningArchetypesSeen.size,
      speakingPartFocuses: speakingFocusesSeen.size,
      macroThemesAcrossSkillLessons: skillMacroThemesSeen.size,
    },
    hardLocked: catalog.advisoryPrerequisite.hardLocked,
    scannedFiles: CORE_SOURCE_FILES_TO_SCAN,
  };
}

export function validateIeltsFullPipeline(): IeltsFullValidationReport {
  const blueprint = validateIeltsBlueprintCatalog();
  const errors = [...blueprint.errors];
  let authored: LoadedIeltsModulesResult | null = null;
  let generatedInSync = false;

  // 1. Validate all authored JSON files in curriculum/ielts/units/*.json
  try {
    authored = loadAndValidateAuthoredIeltsModules({
      unitsDir: IELTS_UNITS_DIR,
      strictAll: false,
    });
  } catch (err) {
    errors.push(
      `[authored] ${err instanceof Error ? err.message : String(err)}`
    );
  }

  // 2. Verify compiled src/lib/ielts/generated-ielts.ts exists & matches compiler output
  if (authored) {
    const expectedCompiled = compileGeneratedIeltsSource(authored);
    if (!existsSync(GENERATED_IELTS_PATH)) {
      errors.push(
        '[compile-sync] Missing src/lib/ielts/generated-ielts.ts. Run `npm run ielts:compile`.'
      );
    } else {
      const existing = readFileSync(GENERATED_IELTS_PATH, 'utf8');
      if (existing !== expectedCompiled) {
        errors.push(
          '[compile-sync] src/lib/ielts/generated-ielts.ts is out of sync with curriculum/ielts/. Run `npm run ielts:compile`.'
        );
      } else {
        generatedInSync = true;
      }
    }
  }

  // 3. Wave A Build-Time Psychometric, Chronology & 12-Family Error-Genome Gates
  if (authored && authored.authoredSkillLessonCount === 40) {
    const countWords = (text: string): number =>
      text.trim().split(/\s+/).filter(Boolean).length;
    const isStrictlyLongest = (
      options: readonly string[],
      answer: string
    ): boolean => {
      const answerWords = countWords(answer);
      const others = options.filter((opt) => opt !== answer);
      return (
        others.length > 0 && others.every((opt) => answerWords > countWords(opt))
      );
    };

    const canonicalFamilySet = new Set<string>(IELTS_ERROR_GENOME_FAMILY_IDS);
    const observedFamilies = new Set<string>();

    const recallIndexCounts = [0, 0, 0];
    let recallTotal = 0;
    let recallLongestWins = 0;

    let microCheckTotal = 0;
    let microCheckNaturalLonger = 0;

    const triageIndexCounts = [0, 0, 0, 0];
    let triageTotal = 0;
    let triageLongestWins = 0;

    const m5McqLetterCounts: Record<'A' | 'B' | 'C', number> = {
      A: 0,
      B: 0,
      C: 0,
    };
    let m5McqTotal = 0;
    let m5McqLongestWins = 0;

    const authoredLessons = Object.values(authored.authoredLessonsById);

    for (const lesson of authoredLessons) {
      // (a) Canonical 12-Family Error Genome tags
      for (const tag of lesson.content.recall.errorGenomeTags) {
        if (!canonicalFamilySet.has(tag)) {
          errors.push(
            `[error-genome] Lesson ${lesson.id} uses non-canonical errorGenomeTag "${tag}"`
          );
        } else {
          observedFamilies.add(tag);
        }
      }

      // (b) Stage 5 Recall de-cueing
      for (const item of lesson.content.recall.retrievalItems) {
        if (!item.options || item.options.length !== 3 || !item.answer) {
          errors.push(
            `[psychometrics] Recall item ${item.id} must supply 3 options and an answer`
          );
          continue;
        }
        const idx = item.options.indexOf(item.answer);
        if (idx < 0 || idx > 2) {
          errors.push(
            `[psychometrics] Recall item ${item.id} answer is missing from options`
          );
          continue;
        }
        recallTotal += 1;
        recallIndexCounts[idx] = (recallIndexCounts[idx] ?? 0) + 1;
        if (isStrictlyLongest(item.options, item.answer)) {
          recallLongestWins += 1;
        }
      }

      // (c) Stage 3 microCheck length parity + Wave B Clause-Tap Noticing & Band 7.0 Plateau Specimen
      const mc = lesson.content.coreConcept.microCheck;
      microCheckTotal += 1;
      if (
        countWords(mc.naturalBand8Sentence) >
        countWords(mc.awkwardBand6Sentence)
      ) {
        microCheckNaturalLonger += 1;
      }

      const noticing = lesson.content.coreConcept.clauseTapNoticing;
      if (!noticing) {
        errors.push(
          `[wave-b] Lesson ${lesson.id} is missing coreConcept.clauseTapNoticing`
        );
      } else {
        if (noticing.clauses.length < 3 || noticing.clauses.length > 5) {
          errors.push(
            `[wave-b] Lesson ${lesson.id} clauseTapNoticing must contain 3..5 clauses`
          );
        }
        const slipCount = noticing.clauses.filter((c) => c.isCeilingSlip).length;
        if (slipCount !== 1) {
          errors.push(
            `[wave-b] Lesson ${lesson.id} clauseTapNoticing must mark strictly 1 clause as isCeilingSlip=true (found ${slipCount})`
          );
        }
      }

      if (!lesson.content.coreConcept.band7CeilingSpecimen) {
        errors.push(
          `[wave-b] Lesson ${lesson.id} is missing coreConcept.band7CeilingSpecimen`
        );
      }

      // Wave B Gate: M6 Playable Band 8.0 Spoken Models (chunk markers, 0 clichés, 0 contrastive slips)
      if (lesson.content.mastery.kind === 'speaking') {
        const sp = lesson.content.mastery;
        const modelsToVerify: Array<{
          label: string;
          model:
            | { stressMarkedTranscript: string; cleanSpokenText: string }
            | undefined;
        }> = [];

        if (sp.part1Questions && sp.part1Questions.length > 0) {
          if (
            !sp.part1ModelResponses ||
            sp.part1ModelResponses.length !== sp.part1Questions.length
          ) {
            errors.push(
              `[wave-b] Speaking lesson ${lesson.id} part1ModelResponses must match part1Questions.length (${sp.part1Questions.length})`
            );
          } else {
            sp.part1ModelResponses.forEach((m, idx) =>
              modelsToVerify.push({ label: `part1[${idx}]`, model: m })
            );
          }
        }
        if (sp.cueCard) {
          modelsToVerify.push({
            label: 'cueCard',
            model: sp.cueCard.band8SpokenModel,
          });
        }
        if (sp.part3FollowUps && sp.part3FollowUps.length > 0) {
          sp.part3FollowUps.forEach((item, idx) =>
            modelsToVerify.push({
              label: `part3FollowUps[${idx}]`,
              model: item.band8SpokenModel,
            })
          );
        }

        for (const entry of modelsToVerify) {
          if (!entry.model) {
            errors.push(
              `[wave-b] Speaking lesson ${lesson.id} ${entry.label} is missing band8SpokenModel`
            );
            continue;
          }
          if (!entry.model.stressMarkedTranscript.includes('|')) {
            errors.push(
              `[wave-b] Speaking lesson ${lesson.id} ${entry.label} stressMarkedTranscript must include '|' thought-group markers`
            );
          }
          const lowerClean = entry.model.cleanSpokenText.toLowerCase();
          for (const cliche of MEMORIZED_SPEAKING_CLICHE_WATCHLIST) {
            if (lowerClean.includes(cliche.toLowerCase())) {
              errors.push(
                `[wave-b] Speaking lesson ${lesson.id} ${entry.label} contains memorized cliché "${cliche}"`
              );
            }
          }
          const slips = scanIeltsContrastiveGrammar(
            entry.model.cleanSpokenText
          );
          if (slips.length > 0) {
            errors.push(
              `[wave-b] Speaking lesson ${lesson.id} ${entry.label} triggered contrastive slip(s): ${slips.map((s) => s.matchedText).join(', ')}`
            );
          }
        }
      }

      // (d) M1 Orientation triageItems de-cueing
      if (lesson.content.mastery.kind === 'orientation') {
        for (const t of lesson.content.mastery.triageItems) {
          const idx = t.options.indexOf(t.answer);
          if (t.options.length !== 4 || idx < 0 || idx > 3) {
            errors.push(
              `[psychometrics] M1 triage item ${t.id} must have 4 options containing answer`
            );
            continue;
          }
          triageTotal += 1;
          triageIndexCounts[idx] = (triageIndexCounts[idx] ?? 0) + 1;
          if (isStrictlyLongest(t.options, t.answer)) {
            triageLongestWins += 1;
          }
        }
      }

      // (e) & (f) M5 Listening MCQ balance + Single-Play Chronology Monotonicity
      if (lesson.content.mastery.kind === 'listening') {
        const turns = lesson.content.mastery.scriptTurns;
        const questions = lesson.content.mastery.questions;
        for (let i = 0; i < questions.length; i += 1) {
          const q = questions[i]!;
          if (
            typeof q.evidenceTurnIndex !== 'number' ||
            !Number.isInteger(q.evidenceTurnIndex) ||
            q.evidenceTurnIndex < 0 ||
            q.evidenceTurnIndex >= turns.length
          ) {
            errors.push(
              `[chronology] Listening question ${q.id} in ${lesson.id} must define a valid 0-based evidenceTurnIndex`
            );
          } else {
            if (turns[q.evidenceTurnIndex]?.isDistractorTurn === true) {
              errors.push(
                `[chronology] Listening question ${q.id} in ${lesson.id} evidenceTurnIndex=${q.evidenceTurnIndex} points to a distractor turn`
              );
            }
            if (i > 0) {
              const prevIdx = questions[i - 1]?.evidenceTurnIndex;
              if (
                typeof prevIdx === 'number' &&
                prevIdx > q.evidenceTurnIndex
              ) {
                errors.push(
                  `[chronology] Listening chronology inversion in ${lesson.id}: ${questions[i - 1]!.id} (turn ${prevIdx}) precedes ${q.id} (turn ${q.evidenceTurnIndex})`
                );
              }
            }
          }

          if (q.archetype === 'multiple_choice' && q.options) {
            const letter = q.acceptedAnswers[0]?.trim().toUpperCase();
            if (letter === 'A' || letter === 'B' || letter === 'C') {
              m5McqTotal += 1;
              m5McqLetterCounts[letter] += 1;
              const fullMatch =
                q.options.find((opt) => opt.startsWith(`${letter} — `)) ??
                q.acceptedAnswers[1] ??
                q.acceptedAnswers[0] ??
                '';
              if (isStrictlyLongest(q.options, fullMatch)) {
                m5McqLongestWins += 1;
              }
            }
          }
        }
      }
    }

    for (const familyId of IELTS_ERROR_GENOME_FAMILY_IDS) {
      if (!observedFamilies.has(familyId)) {
        errors.push(
          `[error-genome] Canonical family "${familyId}" is missing across authored M1–M6 lessons`
        );
      }
    }

    if (recallTotal > 0) {
      recallIndexCounts.forEach((count, idx) => {
        const share = count / recallTotal;
        if (share < 0.28 || share > 0.38) {
          errors.push(
            `[psychometrics] Stage 5 Recall option index ${idx} share ${(share * 100).toFixed(1)}% (${count}/${recallTotal}) is outside [28%, 38%]`
          );
        }
      });
      const recallLongShare = recallLongestWins / recallTotal;
      if (recallLongShare > 0.38) {
        errors.push(
          `[psychometrics] Stage 5 Recall strictly-longest-option-wins rate ${(recallLongShare * 100).toFixed(1)}% (${recallLongestWins}/${recallTotal}) exceeds 38%`
        );
      }
    }

    if (microCheckTotal > 0) {
      const microShare = microCheckNaturalLonger / microCheckTotal;
      if (microShare < 0.4 || microShare > 0.6) {
        errors.push(
          `[psychometrics] Stage 3 microCheck naturalBand8-longer share ${(microShare * 100).toFixed(1)}% (${microCheckNaturalLonger}/${microCheckTotal}) is outside [40%, 60%]`
        );
      }
    }

    if (triageTotal > 0) {
      triageIndexCounts.forEach((count, idx) => {
        if (count < 4 || count > 6) {
          errors.push(
            `[psychometrics] M1 triage option index ${idx} count ${count}/${triageTotal} is outside [4, 6]`
          );
        }
      });
      const triageLongShare = triageLongestWins / triageTotal;
      if (triageLongShare > 0.35) {
        errors.push(
          `[psychometrics] M1 triage strictly-longest-option-wins rate ${(triageLongShare * 100).toFixed(1)}% (${triageLongestWins}/${triageTotal}) exceeds 35%`
        );
      }
    }

    if (m5McqTotal > 0) {
      for (const letter of ['A', 'B', 'C'] as const) {
        const count = m5McqLetterCounts[letter];
        if (count < 1 || count > 3) {
          errors.push(
            `[psychometrics] M5 Listening MCQ letter ${letter} count ${count}/${m5McqTotal} is outside [1, 3]`
          );
        }
      }
      const m5LongShare = m5McqLongestWins / m5McqTotal;
      if (m5LongShare > 0.5) {
        errors.push(
          `[psychometrics] M5 Listening MCQ strictly-longest-option-wins rate ${(m5LongShare * 100).toFixed(1)}% (${m5McqLongestWins}/${m5McqTotal}) exceeds 50%`
        );
      }
    }

    // Wave B Gate: M8 Full-Density Endurance Pack (m8.json)
    const endurance = authored.authoredEndurancePack;
    if (!endurance) {
      errors.push(
        '[wave-b] Missing authored M8 Full-Endurance Pack (curriculum/ielts/units/m8.json)'
      );
    } else {
      if (endurance.listeningSections.length !== 4) {
        errors.push(
          `[wave-b] m8.json expected 4 listeningSections, found ${endurance.listeningSections.length}`
        );
      }
      let m8LstQuestions = 0;
      let m8LstWords = 0;
      for (const sec of endurance.listeningSections) {
        const turns = sec.mastery.scriptTurns;
        m8LstWords += turns.reduce((acc, t) => acc + countWords(t.line), 0);
        const distractorCount = turns.filter((t) => t.isDistractorTurn).length;
        if (distractorCount < 2) {
          errors.push(
            `[wave-b] m8.json listening ${sec.id} requires >= 2 distractor buffer turns (found ${distractorCount})`
          );
        }
        if (
          sec.mastery.section === 2 &&
          sec.mastery.mapPlanSpec?.compassOrientation !== 'north_up'
        ) {
          errors.push(
            `[wave-b] m8.json listening Section 2 (${sec.id}) must define a north_up mapPlanSpec`
          );
        }
        const qs = sec.mastery.questions;
        m8LstQuestions += qs.length;
        for (let i = 0; i < qs.length; i += 1) {
          const q = qs[i]!;
          if (
            typeof q.evidenceTurnIndex !== 'number' ||
            q.evidenceTurnIndex < 0 ||
            q.evidenceTurnIndex >= turns.length
          ) {
            errors.push(
              `[wave-b] m8.json listening question ${q.id} missing valid evidenceTurnIndex`
            );
          } else {
            if (turns[q.evidenceTurnIndex]?.isDistractorTurn === true) {
              errors.push(
                `[wave-b] m8.json listening question ${q.id} evidenceTurnIndex points to distractor turn`
              );
            }
            if (i > 0) {
              const prevIdx = qs[i - 1]?.evidenceTurnIndex;
              if (
                typeof prevIdx === 'number' &&
                prevIdx > q.evidenceTurnIndex
              ) {
                errors.push(
                  `[wave-b] m8.json listening chronology inversion in ${sec.id} at ${q.id}`
                );
              }
            }
          }
        }
      }
      if (m8LstQuestions !== 40) {
        errors.push(
          `[wave-b] m8.json listeningSections must total 40 questions (found ${m8LstQuestions})`
        );
      }
      if (m8LstWords < 2200) {
        errors.push(
          `[wave-b] m8.json listeningSections total words (${m8LstWords}) must be >= 2,200`
        );
      }

      if (endurance.academicReadingPassages.length !== 3) {
        errors.push(
          `[wave-b] m8.json expected 3 academicReadingPassages, found ${endurance.academicReadingPassages.length}`
        );
      }
      let m8AcadQs = 0;
      let m8AcadWords = 0;
      for (const p of endurance.academicReadingPassages) {
        m8AcadQs += p.mastery.questions.length;
        m8AcadWords += p.mastery.paragraphs.reduce(
          (acc, para) => acc + countWords(para.text),
          0
        );
      }
      if (m8AcadQs !== 40) {
        errors.push(
          `[wave-b] m8.json academicReadingPassages must total 40 questions (found ${m8AcadQs})`
        );
      }
      if (m8AcadWords < 2450) {
        errors.push(
          `[wave-b] m8.json academicReadingPassages total words (${m8AcadWords}) must be >= 2,450`
        );
      }

      if (endurance.generalTrainingReadingPassages.length !== 3) {
        errors.push(
          `[wave-b] m8.json expected 3 generalTrainingReadingPassages, found ${endurance.generalTrainingReadingPassages.length}`
        );
      }
      let m8GtQs = 0;
      let m8GtWords = 0;
      endurance.generalTrainingReadingPassages.forEach((p, idx) => {
        m8GtQs += p.mastery.questions.length;
        m8GtWords += p.mastery.paragraphs.reduce(
          (acc, para) => acc + countWords(para.text),
          0
        );
        if (idx < 2) {
          const missingSubTitles = p.mastery.paragraphs.filter(
            (para) => !para.subTextTitle?.trim()
          );
          if (missingSubTitles.length > 0) {
            errors.push(
              `[wave-b] m8.json GT Section ${idx + 1} (${p.id}) paragraphs must define subTextTitle notices`
            );
          }
        }
      });
      if (m8GtQs !== 40) {
        errors.push(
          `[wave-b] m8.json generalTrainingReadingPassages must total 40 questions (found ${m8GtQs})`
        );
      }
      if (m8GtWords < 2200) {
        errors.push(
          `[wave-b] m8.json generalTrainingReadingPassages total words (${m8GtWords}) must be >= 2,200`
        );
      }
    }
  }

  // 4. Scan authored JSON files and Phase-3A runtime IELTS source files for forbidden terms
  const scannedRuntimeFiles: string[] = [];
  const filesToCheck = [
    ...(authored?.authoredFilesLoaded ?? []),
    ...PHASE3A_RUNTIME_FILES_TO_SCAN,
  ];
  for (const relPath of filesToCheck) {
    const absPath = resolve(ROOT_DIR, relPath);
    if (!existsSync(absPath)) continue;
    scannedRuntimeFiles.push(relPath);
    const raw = readFileSync(absPath, 'utf8');
    const forbidden = findIeltsForbiddenTerms(raw);
    if (forbidden.length > 0) {
      errors.push(
        `[hygiene] Forbidden terms found in ${relPath}: ${forbidden.join(', ')}`
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    blueprint,
    authored,
    generatedInSync,
    scannedRuntimeFiles,
  };
}

const isDirectRun =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const full = validateIeltsFullPipeline();
  if (!full.ok) {
    console.error(
      `[ielts:validate] FAIL — ${full.errors.length} error(s) detected:`
    );
    for (const err of full.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const report = full.blueprint;
  const modBreakdown = Object.entries(report.counts.lessonsPerModule)
    .map(([k, v]) => `${k.toUpperCase()}:${v}`)
    .join(' ');
  const authoredCount = full.authored?.authoredSkillLessonCount ?? 0;

  console.log(
    `[ielts:validate] PASS — ${report.counts.modules} modules (${modBreakdown} = ${report.counts.skillLessons} skill lessons, ${authoredCount} authored), ${report.counts.themeDossiers} M7 dossiers, ${report.counts.recallMockSlots} M8 recall/mock slots | ` +
      `Coverage: Reading ${report.coverage.readingArchetypes}/12, Task1 ${report.coverage.writingTask1Genres}/10, Task2 ${report.coverage.writingTask2Genres}/5, ` +
      `Listening ${report.coverage.listeningSections}/4 sec & ${report.coverage.listeningArchetypes}/6 types, Speaking ${report.coverage.speakingPartFocuses}/4 modes, Themes ${report.coverage.macroThemesAcrossSkillLessons}/12 | ` +
      `Bridges: ${report.counts.verifiedSpiralBridges} verified across ${report.counts.uniqueCoreUnitsBridged}/${CURRICULUM_BLUEPRINT.length} core units (hardLocked=${String(report.hardLocked)}) | generated-ielts.ts in sync (${full.scannedRuntimeFiles.length} runtime/JSON files scanned) | 0 schema errors, 0 forbidden terms.`
  );
}
