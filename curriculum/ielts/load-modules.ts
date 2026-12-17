import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CURRICULUM_BLUEPRINT } from '../blueprint.ts';
import {
  IELTS_ADVISORY_PREREQUISITE_CONFIG,
  IELTS_MACRO_THEMES,
  IELTS_MODULES_BLUEPRINT,
} from './blueprint.ts';
import {
  findIeltsForbiddenTerms,
  ieltsAuthoredEnduranceModuleFileSchema,
  ieltsAuthoredSkillModuleFileSchema,
  ieltsAuthoredThemeModuleFileSchema,
} from './schema.ts';
import type {
  CoreSpiralBridgeTarget,
  IeltsAdvisoryPrerequisiteConfig,
  IeltsAuthoredEnduranceModuleFile,
  IeltsAuthoredLessonEntry,
  IeltsAuthoredSkillModuleFile,
  IeltsAuthoredThemeModuleFile,
  IeltsCatalogLessonItem,
  IeltsCatalogThemeDossierItem,
  IeltsCompiledModule,
  IeltsMacroThemeBlueprint,
} from '../../src/types/ielts.ts';

export interface LoadAuthoredIeltsOptions {
  unitsDir: string;
  strictAll?: boolean;
}

export interface LoadedIeltsModulesResult {
  advisoryPrerequisite: IeltsAdvisoryPrerequisiteConfig;
  macroThemes: IeltsMacroThemeBlueprint[];
  modules: IeltsCompiledModule[];
  authoredLessonsById: Record<string, IeltsAuthoredLessonEntry>;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  authoredFilesLoaded: string[];
  authoredSkillLessonCount: number;
  totalSkillLessonCount: number;
  authoredThemeDossierCount: number;
  authoredEndurancePack: IeltsAuthoredEnduranceModuleFile | null;
}

function buildCoreBridgeLookup(): {
  unitLessons: Map<string, Set<string>>;
  lookup: Record<string, CoreSpiralBridgeTarget>;
} {
  const unitLessons = new Map<string, Set<string>>();
  const lookup: Record<string, CoreSpiralBridgeTarget> = {};

  for (const unit of CURRICULUM_BLUEPRINT) {
    const lessonSet = new Set<string>();
    for (const lesson of unit.lessons) {
      lessonSet.add(lesson.id);
      lookup[lesson.id] = {
        coreUnitId: unit.id,
        coreUnitNumber: unit.orderIndex,
        coreUnitOrderIndex: unit.orderIndex,
        coreUnitTitle: unit.title,
        coreLessonId: lesson.id,
        coreLessonTitle: lesson.title,
      };
    }
    unitLessons.set(unit.id, lessonSet);
  }

  return { unitLessons, lookup };
}

/**
 * Reads all authored IELTS module JSON files present in `unitsDir` (`m1.json`..`m7.json`),
 * strictly validates every authored file and lesson against `ieltsAuthoredSkillModuleFileSchema`
 * / `ieltsAuthoredThemeModuleFileSchema`, cross-checks exact metadata parity against
 * `IELTS_MODULES_BLUEPRINT`, verifies every `spiralBridges` & `fallbackBridge` reference
 * against `CURRICULUM_BLUEPRINT` (`u1`–`u24`), and merges authored lessons cleanly with
 * unauthored `empty_skeleton` slots.
 */
export function loadAndValidateAuthoredIeltsModules({
  unitsDir,
  strictAll = false,
}: LoadAuthoredIeltsOptions): LoadedIeltsModulesResult {
  const errors: string[] = [];
  const { unitLessons, lookup: fullCoreLookup } = buildCoreBridgeLookup();
  const usedBridgeLookup: Record<string, CoreSpiralBridgeTarget> = {};
  const authoredLessonsById: Record<string, IeltsAuthoredLessonEntry> = {};
  const authoredFilesLoaded: string[] = [];

  const recordCoreBridge = (
    contextLabel: string,
    coreUnitId: string,
    coreLessonId: string
  ) => {
    const lessonsInUnit = unitLessons.get(coreUnitId);
    if (!lessonsInUnit || !lessonsInUnit.has(coreLessonId)) {
      errors.push(
        `${contextLabel} references invalid core spiral bridge (${coreUnitId} / ${coreLessonId})`
      );
      return;
    }
    const target = fullCoreLookup[coreLessonId];
    if (target) {
      usedBridgeLookup[coreLessonId] = target;
    }
  };

  // Detect unexpected JSON files in unitsDir
  const allowedJsonFiles = new Set([
    'm1.json',
    'm2.json',
    'm3.json',
    'm4.json',
    'm5.json',
    'm6.json',
    'm7.json',
    'm8.json',
  ]);
  if (existsSync(unitsDir)) {
    for (const entry of readdirSync(unitsDir)) {
      if (entry.endsWith('.json') && !allowedJsonFiles.has(entry)) {
        errors.push(
          `Unexpected JSON file in curriculum/ielts/units/: ${entry}`
        );
      }
    }
  }

  const compiledModules: IeltsCompiledModule[] = [];
  let totalSkillLessonCount = 0;
  let authoredSkillLessonCount = 0;
  let authoredThemeDossierCount = 0;
  let authoredEndurancePack: IeltsAuthoredEnduranceModuleFile | null = null;

  for (const blueprintMod of IELTS_MODULES_BLUEPRINT) {
    if (blueprintMod.id === 'm8') {
      const sims = blueprintMod.mockSimulations ?? [];
      const m8FilePath = resolve(unitsDir, 'm8.json');

      if (existsSync(m8FilePath)) {
        authoredFilesLoaded.push('curriculum/ielts/units/m8.json');
        let rawJson: unknown;
        try {
          rawJson = JSON.parse(readFileSync(m8FilePath, 'utf8'));
        } catch (parseErr) {
          errors.push(
            `Invalid JSON in curriculum/ielts/units/m8.json: ${
              parseErr instanceof Error ? parseErr.message : String(parseErr)
            }`
          );
          rawJson = null;
        }

        if (rawJson !== null) {
          const forbidden = findIeltsForbiddenTerms(rawJson);
          if (forbidden.length > 0) {
            errors.push(
              `Forbidden terms in curriculum/ielts/units/m8.json: ${forbidden.join(', ')}`
            );
          }

          const parsed = ieltsAuthoredEnduranceModuleFileSchema.safeParse(rawJson);
          if (!parsed.success) {
            for (const issue of parsed.error.issues) {
              errors.push(
                `m8.json [${issue.path.join('.') || 'root'}]: ${issue.message}`
              );
            }
          } else {
            authoredEndurancePack = parsed.data;
            for (const entry of [
              ...parsed.data.listeningSections,
              ...parsed.data.academicReadingPassages,
              ...parsed.data.generalTrainingReadingPassages,
            ]) {
              for (const bridge of entry.spiralBridges) {
                recordCoreBridge(
                  `M8 endurance ${entry.id}`,
                  bridge.coreUnitId,
                  bridge.coreLessonId
                );
              }
            }
          }
        }
      } else if (strictAll) {
        errors.push('Missing authored module file: curriculum/ielts/units/m8.json');
      }

      compiledModules.push({
        id: blueprintMod.id,
        orderIndex: blueprintMod.orderIndex,
        code: blueprintMod.code,
        title: blueprintMod.title,
        paperFocus: blueprintMod.paperFocus,
        track: blueprintMod.track,
        deliveryWave: blueprintMod.deliveryWave,
        mockSimulations: sims,
        authoredLessonCount: authoredEndurancePack ? sims.length : 0,
        totalSlotCount: sims.length,
      });
      continue;
    }

    if (blueprintMod.id === 'm7') {
      const blueprintDossiers = blueprintMod.themeDossiers ?? [];
      const filePath = resolve(unitsDir, 'm7.json');
      let authoredThemeFile: IeltsAuthoredThemeModuleFile | null = null;

      if (existsSync(filePath)) {
        authoredFilesLoaded.push('curriculum/ielts/units/m7.json');
        let rawJson: unknown;
        try {
          rawJson = JSON.parse(readFileSync(filePath, 'utf8'));
        } catch (parseErr) {
          errors.push(
            `Invalid JSON in curriculum/ielts/units/m7.json: ${
              parseErr instanceof Error ? parseErr.message : String(parseErr)
            }`
          );
          rawJson = null;
        }

        if (rawJson !== null) {
          const forbidden = findIeltsForbiddenTerms(rawJson);
          if (forbidden.length > 0) {
            errors.push(
              `Forbidden terms in curriculum/ielts/units/m7.json: ${forbidden.join(', ')}`
            );
          }

          const parsed = ieltsAuthoredThemeModuleFileSchema.safeParse(rawJson);
          if (!parsed.success) {
            for (const issue of parsed.error.issues) {
              errors.push(
                `m7.json [${issue.path.join('.') || 'root'}]: ${issue.message}`
              );
            }
          } else {
            authoredThemeFile = parsed.data;
          }
        }
      } else if (strictAll) {
        errors.push('Missing authored module file: curriculum/ielts/units/m7.json');
      }

      const authoredById = new Map(
        (authoredThemeFile?.themeDossiers ?? []).map((d) => [d.id, d])
      );

      const compiledDossiers: IeltsCatalogThemeDossierItem[] =
        blueprintDossiers.map((slot) => {
          const authored = authoredById.get(slot.id);
          if (authored) {
            if (authored.macroThemeId !== slot.macroThemeId) {
              errors.push(
                `m7.json dossier ${slot.id} macroThemeId="${authored.macroThemeId}" does not match blueprint "${slot.macroThemeId}"`
              );
            }
            authoredThemeDossierCount += 1;
            return { ...authored, isAuthored: true as const };
          }
          return { ...slot, isAuthored: false as const };
        });

      compiledModules.push({
        id: blueprintMod.id,
        orderIndex: blueprintMod.orderIndex,
        code: blueprintMod.code,
        title: blueprintMod.title,
        paperFocus: blueprintMod.paperFocus,
        track: blueprintMod.track,
        deliveryWave: blueprintMod.deliveryWave,
        themeDossiers: compiledDossiers,
        authoredLessonCount: compiledDossiers.filter((d) => d.isAuthored).length,
        totalSlotCount: compiledDossiers.length,
      });
      continue;
    }

    // Skill module m1..m6
    const blueprintLessons = blueprintMod.lessons ?? [];
    totalSkillLessonCount += blueprintLessons.length;

    const filePath = resolve(unitsDir, `${blueprintMod.id}.json`);
    let authoredSkillFile: IeltsAuthoredSkillModuleFile | null = null;

    if (existsSync(filePath)) {
      authoredFilesLoaded.push(`curriculum/ielts/units/${blueprintMod.id}.json`);
      let rawJson: unknown;
      try {
        rawJson = JSON.parse(readFileSync(filePath, 'utf8'));
      } catch (parseErr) {
        errors.push(
          `Invalid JSON in curriculum/ielts/units/${blueprintMod.id}.json: ${
            parseErr instanceof Error ? parseErr.message : String(parseErr)
          }`
        );
        rawJson = null;
      }

      if (rawJson !== null) {
        const forbidden = findIeltsForbiddenTerms(rawJson);
        if (forbidden.length > 0) {
          errors.push(
            `Forbidden terms in curriculum/ielts/units/${blueprintMod.id}.json: ${forbidden.join(', ')}`
          );
        }

        const parsed = ieltsAuthoredSkillModuleFileSchema.safeParse(rawJson);
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            errors.push(
              `${blueprintMod.id}.json [${issue.path.join('.') || 'root'}]: ${issue.message}`
            );
          }
        } else {
          authoredSkillFile = parsed.data;
          if (authoredSkillFile.id !== blueprintMod.id) {
            errors.push(
              `${blueprintMod.id}.json id="${authoredSkillFile.id}" does not match expected "${blueprintMod.id}"`
            );
          }
          if (authoredSkillFile.code !== blueprintMod.code) {
            errors.push(
              `${blueprintMod.id}.json code="${authoredSkillFile.code}" does not match expected "${blueprintMod.code}"`
            );
          }
          if (authoredSkillFile.orderIndex !== blueprintMod.orderIndex) {
            errors.push(
              `${blueprintMod.id}.json orderIndex=${authoredSkillFile.orderIndex} does not match expected ${blueprintMod.orderIndex}`
            );
          }
          if (authoredSkillFile.paperFocus !== blueprintMod.paperFocus) {
            errors.push(
              `${blueprintMod.id}.json paperFocus="${authoredSkillFile.paperFocus}" does not match expected "${blueprintMod.paperFocus}"`
            );
          }
        }
      }
    } else if (strictAll) {
      errors.push(
        `Missing authored module file: curriculum/ielts/units/${blueprintMod.id}.json`
      );
    }

    const blueprintLessonIds = new Set(blueprintLessons.map((l) => l.id));
    const authoredById = new Map<string, IeltsAuthoredLessonEntry>();

    for (const authoredLesson of authoredSkillFile?.lessons ?? []) {
      if (!blueprintLessonIds.has(authoredLesson.id)) {
        errors.push(
          `${blueprintMod.id}.json contains unexpected lesson "${authoredLesson.id}" not in IELTS_MODULES_BLUEPRINT`
        );
        continue;
      }
      authoredById.set(authoredLesson.id, authoredLesson);
    }

    const compiledLessons: IeltsCatalogLessonItem[] = [];

    for (const slot of blueprintLessons) {
      // Register every blueprint spiral bridge so client UI can resolve Unit N + Lesson Title
      for (const bridge of slot.spiralBridges) {
        recordCoreBridge(
          `Blueprint slot ${slot.id}`,
          bridge.coreUnitId,
          bridge.coreLessonId
        );
      }

      const authored = authoredById.get(slot.id);
      if (!authored) {
        if (strictAll) {
          errors.push(
            `Strict IELTS check failed: lesson ${slot.id} is not yet authored in ${blueprintMod.id}.json`
          );
        }
        compiledLessons.push({ ...slot, isAuthored: false });
        continue;
      }

      // Cross-check exact blueprint parity on metadata fields
      if (authored.moduleId !== slot.moduleId) {
        errors.push(
          `Authored ${authored.id} moduleId="${authored.moduleId}" mismatches blueprint "${slot.moduleId}"`
        );
      }
      if (authored.orderIndex !== slot.orderIndex) {
        errors.push(
          `Authored ${authored.id} orderIndex=${authored.orderIndex} mismatches blueprint ${slot.orderIndex}`
        );
      }
      if (authored.title !== slot.title) {
        errors.push(
          `Authored ${authored.id} title mismatches blueprint ("${authored.title}" vs "${slot.title}")`
        );
      }
      if (authored.paper !== slot.paper) {
        errors.push(
          `Authored ${authored.id} paper="${authored.paper}" mismatches blueprint "${slot.paper}"`
        );
      }
      if (authored.track !== slot.track) {
        errors.push(
          `Authored ${authored.id} track="${authored.track}" mismatches blueprint "${slot.track}"`
        );
      }
      if (authored.macroThemeId !== slot.macroThemeId) {
        errors.push(
          `Authored ${authored.id} macroThemeId="${authored.macroThemeId}" mismatches blueprint "${slot.macroThemeId}"`
        );
      }

      const expectedBridgeKey = slot.spiralBridges
        .map((b) => `${b.coreUnitId}:${b.coreLessonId}`)
        .join('|');
      const actualBridgeKey = authored.spiralBridges
        .map((b) => `${b.coreUnitId}:${b.coreLessonId}`)
        .join('|');
      if (actualBridgeKey !== expectedBridgeKey) {
        errors.push(
          `Authored ${authored.id} spiralBridges (${actualBridgeKey}) must match blueprint (${expectedBridgeKey})`
        );
      }

      // Verify all content-level spiral bridges and orientation fallbackBridges resolve cleanly
      for (const bridge of authored.content.overview.spiralBridges) {
        recordCoreBridge(
          `Authored ${authored.id} overview.spiralBridges`,
          bridge.coreUnitId,
          bridge.coreLessonId
        );
      }
      if (authored.content.mastery.kind === 'orientation') {
        for (const item of authored.content.mastery.triageItems) {
          recordCoreBridge(
            `Authored ${authored.id} triageItem ${item.id}`,
            item.fallbackBridge.coreUnitId,
            item.fallbackBridge.coreLessonId
          );
        }
      }

      authoredLessonsById[authored.id] = authored;
      authoredSkillLessonCount += 1;
      compiledLessons.push({ ...authored, isAuthored: true });
    }

    compiledModules.push({
      id: blueprintMod.id,
      orderIndex: blueprintMod.orderIndex,
      code: blueprintMod.code,
      title: blueprintMod.title,
      paperFocus: blueprintMod.paperFocus,
      track: blueprintMod.track,
      deliveryWave: blueprintMod.deliveryWave,
      lessons: compiledLessons,
      authoredLessonCount: compiledLessons.filter((l) => l.isAuthored).length,
      totalSlotCount: compiledLessons.length,
    });
  }

  if (errors.length > 0) {
    throw new Error(
      `IELTS module loading failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`
    );
  }

  return {
    advisoryPrerequisite: IELTS_ADVISORY_PREREQUISITE_CONFIG,
    macroThemes: IELTS_MACRO_THEMES,
    modules: compiledModules,
    authoredLessonsById,
    spiralBridgeLookup: usedBridgeLookup,
    authoredFilesLoaded,
    authoredSkillLessonCount,
    totalSkillLessonCount,
    authoredThemeDossierCount,
    authoredEndurancePack,
  };
}
