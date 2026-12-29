import {
  OB7_AUTHORED_GENRE_DOSSIERS,
  OB8_AUTHORED_MOCK_ARENA_SLOTS,
  OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID,
} from './corpus-dossiers-arena.ts';
import { OB1_AUTHORED_LESSONS, OB1_LESSON_SLOTS } from './corpus-ob1.ts';
import { OB2_AUTHORED_LESSONS, OB2_LESSON_SLOTS } from './corpus-ob2.ts';
import { OB3_AUTHORED_LESSONS, OB3_LESSON_SLOTS } from './corpus-ob3.ts';
import { OB4_AUTHORED_LESSONS, OB4_LESSON_SLOTS } from './corpus-ob4.ts';
import { OB5_AUTHORED_LESSONS, OB5_LESSON_SLOTS } from './corpus-ob5.ts';
import { OB6_AUTHORED_LESSONS, OB6_LESSON_SLOTS } from './corpus-ob6.ts';
import type {
  OlevelArenaSimulationPack,
  OlevelAuthoredLessonEntry,
  OlevelExamTrackId,
  OlevelGenreDossierItem,
  OlevelHubCatalogData,
  OlevelLessonCatalogItem,
  OlevelMockArenaSlot,
  OlevelMockFormId,
  OlevelModuleCatalog,
} from '../../types/olevel.ts';

/**
 * Complete 8-Module Cambridge O-Level (1123), IGCSE (0500 / 0510) &
 * Pakistani Board (FBISE / BISE) Curriculum Blueprint (100% Authored Parity):
 *   - OB1..OB6: 40/40 authored skill lessons live
 *   - OB7: 12/12 authored Genre, Command-Word, Sensory Lexis & Board Idiom Dossiers (144 pairs + Active Forge)
 *   - OB8: 6/6 authored Timed Mock (Form A & Form B) & Spaced Recall Arena slots
 */

const OB2_LESSONS: readonly OlevelLessonCatalogItem[] = OB2_LESSON_SLOTS;

const OB3_LESSONS: readonly OlevelLessonCatalogItem[] = OB3_LESSON_SLOTS;

const OB4_LESSONS: readonly OlevelLessonCatalogItem[] = OB4_LESSON_SLOTS;

const OB5_LESSONS: readonly OlevelLessonCatalogItem[] = OB5_LESSON_SLOTS;

const OB6_LESSONS: readonly OlevelLessonCatalogItem[] = OB6_LESSON_SLOTS;

export const OB7_GENRE_DOSSIERS: readonly OlevelGenreDossierItem[] =
  OB7_AUTHORED_GENRE_DOSSIERS;

export const OB8_MOCK_ARENA_SLOTS: readonly OlevelMockArenaSlot[] =
  OB8_AUTHORED_MOCK_ARENA_SLOTS;

export const OLEVEL_MODULE_CATALOG: readonly OlevelModuleCatalog[] = [
  {
    id: 'ob1',
    code: 'OB1',
    stageNumber: 1,
    title: 'Syllabus Architecture, Mark-Scheme Physics & Command-Word Precision',
    subtitle:
      'Official 1123, 0500, 0510 & FBISE/BISE weightings, own-words locks, Writer’s Effects zoom, <=150w summary rules, and calque unlearning.',
    accentHex: '#0F766E',
    tintHex: '#F0FDF9',
    lessons: OB1_LESSON_SLOTS,
  },
  {
    id: 'ob2',
    code: 'OB2',
    stageNumber: 2,
    title: 'Paper 1 Reading Comprehension & Implicit Attitude Mastery (R1, R2)',
    subtitle:
      '900-word Narrative Text A scanning, zero-lifting paraphrase locks, and 5-mark Q3(b) attitude proofs.',
    accentHex: '#047857',
    tintHex: '#ECFDF5',
    lessons: OB2_LESSONS,
  },
  {
    id: 'ob3',
    code: 'OB3',
    stageNumber: 3,
    title: 'Writer’s Language Effects (Q2) & Continuous Summary / Précis (Q3a)',
    subtitle:
      'Level 5 connotation analysis, 10-point R5 extraction, <=150-word continuous prose, and FBISE 1/3 précis.',
    accentHex: '#0D9488',
    tintHex: '#F0FDFA',
    lessons: OB3_LESSONS,
  },
  {
    id: 'ob4',
    code: 'OB4',
    stageNumber: 4,
    title: 'Paper 2 Directed Writing: Speeches, Letters, Reports & Articles',
    subtitle:
      'Evaluating opposing stimulus texts with modern audience register and zero colonial-application clichés.',
    accentHex: '#B45309',
    tintHex: '#FFFBEB',
    lessons: OB4_LESSONS,
  },
  {
    id: 'ob5',
    code: 'OB5',
    stageNumber: 5,
    title: 'Descriptive Sensory Framing vs. Narrative Arc & Sentence Control',
    subtitle:
      '4-zone spatial descriptions, single-scene narrative stakes, and Band 5 W5 semicolon/subordination control.',
    accentHex: '#065F46',
    tintHex: '#ECFDF5',
    lessons: OB5_LESSONS,
  },
  {
    id: 'ob6',
    code: 'OB6',
    stageNumber: 6,
    title: 'FBISE/BISE SLO Grammar, Stanza, Translation & IGCSE Oral Viva',
    subtitle:
      '20/20 SLO objective grammar, idiomatic Urdu-to-English translation, 0510 Listening, and Grade 1 High Oral Endorsement.',
    accentHex: '#0F766E',
    tintHex: '#F0FDF9',
    lessons: OB6_LESSONS,
  },
  {
    id: 'ob7',
    code: 'OB7',
    stageNumber: 7,
    title:
      '12 Command-Word, Sensory Lexis, Writer’s-Effect & Board Idiom Dossiers',
    subtitle:
      'Audio-ready weak-vs-A* reframe banks (144 pairs), Active Sentence Forge, and examiner checks across Reading, Writing & Board SLOs.',
    accentHex: '#D97706',
    tintHex: '#FFFBEB',
    dossiers: OB7_GENRE_DOSSIERS,
  },
  {
    id: 'ob8',
    code: 'OB8',
    stageNumber: 8,
    title:
      'Timed Paper 1 & 2 Mock Arena, Board Model Papers & Spaced Recall Vault',
    subtitle:
      'Form A & Form B full papers, 150-mark 0510 weighted simulator, FBISE 100-mark SLO mock, and 1d–14d Error-Genome Vault.',
    accentHex: '#F5C469',
    tintHex: '#072E27',
    mockSlots: OB8_MOCK_ARENA_SLOTS,
  },
];

export const OLEVEL_AUTHORED_LESSONS_BY_ID: Record<
  string,
  OlevelAuthoredLessonEntry
> = Object.fromEntries(
  [
    ...OB1_AUTHORED_LESSONS,
    ...OB2_AUTHORED_LESSONS,
    ...OB3_AUTHORED_LESSONS,
    ...OB4_AUTHORED_LESSONS,
    ...OB5_AUTHORED_LESSONS,
    ...OB6_AUTHORED_LESSONS,
  ].map((entry) => [entry.slot.id, entry])
);

export function getOlevelAuthoredLesson(
  lessonId: string
): OlevelAuthoredLessonEntry | null {
  return OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId] ?? null;
}

export const OLEVEL_ALL_SKILL_LESSONS: readonly OlevelLessonCatalogItem[] =
  OLEVEL_MODULE_CATALOG.flatMap((m) => m.lessons ?? []);

const CAMBRIDGE_1123_EXCLUDED_ORAL_IDS = new Set<string>([
  'ob6-l5',
  'ob6-l6',
  'ob8-m6',
]);

export function isOlevelLessonRelevantToTrack(
  lesson: OlevelLessonCatalogItem,
  track: OlevelExamTrackId
): boolean {
  if (
    track === 'cambridge_1123' &&
    CAMBRIDGE_1123_EXCLUDED_ORAL_IDS.has(lesson.id)
  ) {
    return false;
  }
  return lesson.trackRelevance.includes(track);
}

export function filterOlevelCatalogForTrack(
  catalog: OlevelHubCatalogData,
  track: OlevelExamTrackId,
  showAllTracks = false
): OlevelHubCatalogData {
  if (showAllTracks) return catalog;

  const filteredModules: OlevelModuleCatalog[] = [];
  let totalSkillLessons = 0;
  let authoredSkillLessons = 0;
  let totalMockSlots = 0;

  for (const mod of catalog.modules) {
    if (mod.lessons) {
      const matchedLessons = mod.lessons.filter((lesson) =>
        isOlevelLessonRelevantToTrack(lesson, track)
      );
      if (matchedLessons.length === 0) continue;
      totalSkillLessons += matchedLessons.length;
      authoredSkillLessons += matchedLessons.filter(
        (lesson) => lesson.contentStatus === 'authored'
      ).length;
      filteredModules.push({
        ...mod,
        lessons: matchedLessons,
      });
    } else if (mod.mockSlots) {
      const matchedMocks = mod.mockSlots.filter((slot) => {
        if (slot.id === 'ob8-m1') return true;
        if (
          track === 'cambridge_1123' &&
          CAMBRIDGE_1123_EXCLUDED_ORAL_IDS.has(slot.id)
        ) {
          return false;
        }
        return slot.tracksSupported.includes(track);
      });
      totalMockSlots += matchedMocks.length;
      filteredModules.push({
        ...mod,
        mockSlots: matchedMocks,
      });
    } else {
      filteredModules.push(mod);
    }
  }

  return {
    totalSkillLessons,
    authoredSkillLessons,
    totalDossiers: catalog.totalDossiers,
    totalMockSlots,
    modules: filteredModules,
  };
}

export function resolveNextOlevelLessonIdForTrack(
  currentLessonId: string,
  track: OlevelExamTrackId
): string | null {
  const currentIdx = OLEVEL_ALL_SKILL_LESSONS.findIndex(
    (lesson) => lesson.id === currentLessonId
  );
  if (currentIdx < 0) return null;
  for (let i = currentIdx + 1; i < OLEVEL_ALL_SKILL_LESSONS.length; i += 1) {
    const candidate = OLEVEL_ALL_SKILL_LESSONS[i]!;
    if (isOlevelLessonRelevantToTrack(candidate, track)) {
      return candidate.id;
    }
  }
  return null;
}

export function getOlevelHubCatalogData(): OlevelHubCatalogData {
  const totalSkillLessons = OLEVEL_ALL_SKILL_LESSONS.length;
  const authoredSkillLessons = OLEVEL_ALL_SKILL_LESSONS.filter(
    (l) => l.contentStatus === 'authored'
  ).length;
  return {
    totalSkillLessons,
    authoredSkillLessons,
    totalDossiers: OB7_GENRE_DOSSIERS.length,
    totalMockSlots: OB8_MOCK_ARENA_SLOTS.length,
    modules: OLEVEL_MODULE_CATALOG,
  };
}

export function findOlevelLessonSlot(lessonId: string): {
  module: OlevelModuleCatalog;
  slot: OlevelLessonCatalogItem;
  authoredLesson: OlevelAuthoredLessonEntry | null;
  nextLessonId: string | null;
} | null {
  for (const mod of OLEVEL_MODULE_CATALOG) {
    if (!mod.lessons) continue;
    const idx = mod.lessons.findIndex((l) => l.id === lessonId);
    if (idx < 0) continue;
    const slot = mod.lessons[idx]!;
    const globalIdx = OLEVEL_ALL_SKILL_LESSONS.findIndex(
      (l) => l.id === lessonId
    );
    const nextLessonId =
      globalIdx >= 0 && globalIdx + 1 < OLEVEL_ALL_SKILL_LESSONS.length
        ? OLEVEL_ALL_SKILL_LESSONS[globalIdx + 1]!.id
        : null;
    return {
      module: mod,
      slot,
      authoredLesson: OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId] ?? null,
      nextLessonId,
    };
  }
  return null;
}

export function findOlevelMockSlot(slotId: string): OlevelMockArenaSlot | null {
  return OB8_MOCK_ARENA_SLOTS.find((s) => s.id === slotId) ?? null;
}

export function getOlevelSimulationForms(
  slotId: string
): Readonly<Record<OlevelMockFormId, OlevelArenaSimulationPack>> | null {
  return OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID[slotId] ?? null;
}

export function getOlevelSimulationPack(
  slotId: string,
  formId: OlevelMockFormId = 'form_a'
): OlevelArenaSimulationPack | null {
  const forms = OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID[slotId];
  if (!forms) return null;
  return forms[formId] ?? forms.form_a;
}
