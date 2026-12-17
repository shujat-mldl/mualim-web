import { z } from 'zod';
import { findForbiddenTerms } from '../schema.ts';
import type {
  IeltsAuthoredEnduranceModuleFile,
  IeltsAuthoredLessonEntry,
  IeltsAuthoredSkillModuleFile,
  IeltsAuthoredThemeModuleFile,
  IeltsBandCriterion,
  IeltsBlueprintCatalog,
  IeltsErrorGenomeFamilyId,
  IeltsListeningQuestionArchetype,
  IeltsListeningSectionNumber,
  IeltsMacroThemeId,
  IeltsModuleCode,
  IeltsModuleId,
  IeltsPaper,
  IeltsReadingQuestionArchetype,
  IeltsRecallMockMode,
  IeltsRichLessonContent,
  IeltsRichThemeDossierContent,
  IeltsSkillModuleId,
  IeltsSpeakingPartFocus,
  IeltsTask1VisualKind,
  IeltsTrack,
  IeltsWritingTask1Genre,
  IeltsWritingTask2Genre,
} from '../../src/types/ielts.ts';

export const IELTS_TRACKS = [
  'academic',
  'general_training',
  'both',
] as const satisfies readonly IeltsTrack[];

export const IELTS_MODULE_IDS = [
  'm1',
  'm2',
  'm3',
  'm4',
  'm5',
  'm6',
  'm7',
  'm8',
] as const satisfies readonly IeltsModuleId[];

export const IELTS_SKILL_MODULE_IDS = [
  'm1',
  'm2',
  'm3',
  'm4',
  'm5',
  'm6',
] as const satisfies readonly IeltsSkillModuleId[];

export const IELTS_SKILL_MODULE_CODES = [
  'M1',
  'M2',
  'M3',
  'M4',
  'M5',
  'M6',
] as const;

export const IELTS_MODULE_CODES = [
  'M1',
  'M2',
  'M3',
  'M4',
  'M5',
  'M6',
  'M7',
  'M8',
] as const satisfies readonly IeltsModuleCode[];

export const IELTS_PAPERS = [
  'orientation',
  'reading',
  'writing_task1',
  'writing_task2',
  'listening',
  'speaking',
  'idea_bank',
  'recall_mock',
] as const satisfies readonly IeltsPaper[];

export const IELTS_SKILL_PAPERS = [
  'orientation',
  'reading',
  'writing_task1',
  'writing_task2',
  'listening',
  'speaking',
] as const;

export const IELTS_EXAM_CORE_PAPERS = [
  'reading',
  'writing_task1',
  'writing_task2',
  'listening',
  'speaking',
] as const;

export const IELTS_MACRO_THEME_IDS = [
  'urbanization_housing',
  'climate_energy_biodiversity',
  'ai_automation_future_work',
  'public_health_longevity',
  'higher_education_equity',
  'globalization_culture_tourism',
  'crime_law_rehabilitation',
  'work_life_gig_economy',
  'media_advertising_trust',
  'transport_infrastructure',
  'arts_heritage_funding',
  'demographics_aging_family',
] as const satisfies readonly IeltsMacroThemeId[];

export const IELTS_BAND_CRITERIA = [
  'TA',
  'TR',
  'CC',
  'LR',
  'GRA',
  'FC',
  'P',
  'RAW_ACCURACY',
  'TIME_PACING',
  'SPELLING_WORD_LIMIT',
] as const satisfies readonly IeltsBandCriterion[];

export const IELTS_READING_ARCHETYPES = [
  'true_false_not_given',
  'yes_no_not_given',
  'matching_headings',
  'matching_paragraph_info',
  'matching_features',
  'matching_sentence_endings',
  'multiple_choice_single',
  'multiple_choice_multi',
  'summary_completion_text',
  'summary_completion_box',
  'note_table_flowchart_diagram',
  'short_answer',
] as const satisfies readonly IeltsReadingQuestionArchetype[];

export const IELTS_WRITING_TASK1_ACADEMIC_GENRES = [
  'line_graph',
  'bar_chart',
  'pie_chart',
  'data_table',
  'mixed_charts',
  'process_diagram',
  'map_transformation',
] as const satisfies readonly IeltsWritingTask1Genre[];

export const IELTS_WRITING_TASK1_GT_GENRES = [
  'gt_formal_letter',
  'gt_semi_formal_letter',
  'gt_personal_letter',
] as const satisfies readonly IeltsWritingTask1Genre[];

export const IELTS_WRITING_TASK1_GENRES = [
  ...IELTS_WRITING_TASK1_ACADEMIC_GENRES,
  ...IELTS_WRITING_TASK1_GT_GENRES,
] as const satisfies readonly IeltsWritingTask1Genre[];

export const IELTS_TASK1_VISUAL_KINDS = [
  'line',
  'bar',
  'pie',
  'table',
  'process',
  'map',
] as const satisfies readonly IeltsTask1VisualKind[];

export const IELTS_WRITING_TASK2_GENRES = [
  'opinion_agree_disagree',
  'discussion_both_views',
  'problem_causes_solutions',
  'advantages_outweigh_disadvantages',
  'two_part_direct_question',
] as const satisfies readonly IeltsWritingTask2Genre[];

export const IELTS_LISTENING_SECTIONS = [
  1, 2, 3, 4,
] as const satisfies readonly IeltsListeningSectionNumber[];

export const IELTS_LISTENING_ARCHETYPES = [
  'form_note_table_completion',
  'multiple_choice',
  'map_plan_diagram_labelling',
  'matching_speakers_opinions',
  'sentence_summary_completion',
  'short_answer',
] as const satisfies readonly IeltsListeningQuestionArchetype[];

export const IELTS_SPEAKING_PART_FOCUSES = [
  'part1_interview',
  'part2_long_turn',
  'part3_discussion',
  'full_3_part_simulation',
] as const satisfies readonly IeltsSpeakingPartFocus[];

export const IELTS_RECALL_MOCK_MODES = [
  'spaced_recall_vault',
  'full_mock_academic',
  'full_mock_general_training',
  'one_skill_retake',
] as const satisfies readonly IeltsRecallMockMode[];

export const IELTS_ERROR_GENOME_FAMILY_IDS = [
  'eg_qualifier_scope_overreach',
  'eg_absence_vs_contradiction',
  'eg_pre_correction_pivot_bait',
  'eg_spatial_map_process_drift',
  'eg_word_cap_orthography',
  'eg_macro_overview_prompt_omission',
  'eg_mechanical_linker_reference',
  'eg_memorized_cliche_register',
  'eg_contrastive_valency_conjunction',
  'eg_aspect_article_clause_monotony',
  'eg_syllable_prosody_hesitation',
  'eg_pacing_weight_misallocation',
] as const satisfies readonly IeltsErrorGenomeFamilyId[];

const ACADEMIC_TASK1_GENRE_SET = new Set<string>(
  IELTS_WRITING_TASK1_ACADEMIC_GENRES
);
const GT_TASK1_GENRE_SET = new Set<string>(IELTS_WRITING_TASK1_GT_GENRES);

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

const IELTS_EXTRA_FORBIDDEN_CI = new RegExp(
  [
    ['spider', 'web'].join('-'),
    'constel' + 'lation',
    '\\b' + 'play' + 'ers?\\b',
  ].join('|'),
  'gi'
);

const IELTS_EXTRA_FORBIDDEN_CS = new RegExp('\\b' + 'L' + '1\\b', 'g');

export function findIeltsForbiddenTerms(value: unknown): string[] {
  const serialized =
    typeof value === 'string' ? value : JSON.stringify(value ?? '');
  const coreMatches = findForbiddenTerms(serialized);
  const extraCi = serialized.match(IELTS_EXTRA_FORBIDDEN_CI) ?? [];
  const extraCs = serialized.match(IELTS_EXTRA_FORBIDDEN_CS) ?? [];
  return Array.from(
    new Set([...coreMatches, ...extraCi, ...extraCs].map((m) => m.trim()))
  );
}

/**
 * Counts words in an IELTS Reading/Listening answer key under official IELTS rules:
 * trims surrounding whitespace and treats hyphenated compounds (e.g., "check-in",
 * "well-being") as 1 single word.
 */
export function countIeltsAnswerWords(answer: string): number {
  return answer.trim().split(/\s+/).filter(Boolean).length;
}

function isValidSinglePaperRetake(
  coveredPapers: readonly string[]
): boolean {
  if (coveredPapers.length === 1) {
    const only = coveredPapers[0];
    return only === 'listening' || only === 'reading' || only === 'speaking';
  }
  if (coveredPapers.length === 2) {
    return (
      coveredPapers.includes('writing_task1') &&
      coveredPapers.includes('writing_task2')
    );
  }
  return false;
}

/* ============================================================================
 * Primitive Taxonomy Schemas
 * ========================================================================== */

export const ieltsTrackSchema = z.enum(IELTS_TRACKS);
export const ieltsModuleIdSchema = z.enum(IELTS_MODULE_IDS);
export const ieltsSkillModuleIdSchema = z.enum(IELTS_SKILL_MODULE_IDS);
export const ieltsSkillModuleCodeSchema = z.enum(IELTS_SKILL_MODULE_CODES);
export const ieltsModuleCodeSchema = z.enum(IELTS_MODULE_CODES);
export const ieltsPaperSchema = z.enum(IELTS_PAPERS);
export const ieltsSkillPaperSchema = z.enum(IELTS_SKILL_PAPERS);
export const ieltsExamCorePaperSchema = z.enum(IELTS_EXAM_CORE_PAPERS);
export const ieltsMacroThemeIdSchema = z.enum(IELTS_MACRO_THEME_IDS);
export const ieltsBandCriterionSchema = z.enum(IELTS_BAND_CRITERIA);
export const ieltsReadingQuestionArchetypeSchema = z.enum(
  IELTS_READING_ARCHETYPES
);
export const ieltsWritingTask1GenreSchema = z.enum(IELTS_WRITING_TASK1_GENRES);
export const ieltsTask1VisualKindSchema = z.enum(IELTS_TASK1_VISUAL_KINDS);
export const ieltsWritingTask2GenreSchema = z.enum(IELTS_WRITING_TASK2_GENRES);
export const ieltsListeningSectionNumberSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);
export const ieltsListeningQuestionArchetypeSchema = z.enum(
  IELTS_LISTENING_ARCHETYPES
);
export const ieltsSpeakingPartFocusSchema = z.enum(IELTS_SPEAKING_PART_FOCUSES);
export const ieltsRecallMockModeSchema = z.enum(IELTS_RECALL_MOCK_MODES);
export const ieltsErrorGenomeFamilyIdSchema = z.enum(
  IELTS_ERROR_GENOME_FAMILY_IDS
);
export const ieltsDeliveryWaveSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
export const ieltsSpacedIntervalsSchema = z.tuple([
  z.literal(1),
  z.literal(3),
  z.literal(7),
  z.literal(14),
]);

/* ============================================================================
 * Blueprint & Skeleton Schemas
 * ========================================================================== */

export const ieltsAdvisoryPrerequisiteConfigSchema = z
  .object({
    recommendedCoreUnitCount: z.literal(24),
    hardLocked: z.literal(false),
    policy: z.literal('open_advisory_freedom_to_learn'),
    readinessTriageMinutes: z.number().int().min(3).max(15),
    scopeWarningSummary: z.string().trim().min(20),
  })
  .superRefine((cfg, ctx) => {
    const forbidden = findIeltsForbiddenTerms(cfg);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in advisory config: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsSpiralBridgeRefSchema = z
  .object({
    coreUnitId: z
      .string()
      .trim()
      .regex(/^u([1-9]|1\d|2[0-4])$/, 'coreUnitId must be between u1 and u24'),
    coreLessonId: z
      .string()
      .trim()
      .regex(
        /^u([1-9]|1\d|2[0-4])-l[1-7]$/,
        'coreLessonId must match u{1..24}-l{1..7}'
      ),
    prerequisiteSkillLabel: z.string().trim().min(6),
  })
  .superRefine((bridge, ctx) => {
    if (!bridge.coreLessonId.startsWith(`${bridge.coreUnitId}-`)) {
      ctx.addIssue({
        code: 'custom',
        path: ['coreLessonId'],
        message: `coreLessonId "${bridge.coreLessonId}" must belong to coreUnitId "${bridge.coreUnitId}"`,
      });
    }
    const forbidden = findIeltsForbiddenTerms(bridge);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in spiral bridge: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsMacroThemeBlueprintSchema = z
  .object({
    id: ieltsMacroThemeIdSchema,
    orderIndex: z.number().int().min(1).max(12),
    title: z.string().trim().min(4),
    domainFocus: z.string().trim().min(12),
  })
  .superRefine((theme, ctx) => {
    const forbidden = findIeltsForbiddenTerms(theme);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in macro-theme ${theme.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsFiveStageTimingPlanSchema = z.object({
  overviewMin: z.number().positive().max(15),
  eli5Min: z.number().positive().max(15),
  coreConceptMin: z.number().positive().max(25),
  masteryMin: z.number().positive().max(60),
  recallMin: z.number().positive().max(20),
});

const ieltsLessonSlotBaseFields = {
  id: z
    .string()
    .trim()
    .regex(/^ielts-m[1-6]-l[1-9]\d*$/, 'Lesson ID must match ielts-m{1..6}-l{n}'),
  moduleId: ieltsSkillModuleIdSchema,
  orderIndex: z.number().int().min(1).max(12),
  title: z.string().trim().min(6),
  paper: ieltsSkillPaperSchema,
  track: ieltsTrackSchema,
  macroThemeId: ieltsMacroThemeIdSchema,
  targetBandRange: z.literal('6.0_to_7.5_plus'),
  targetCriteria: z.array(ieltsBandCriterionSchema).min(1).max(5),
  estimatedTotalMin: z.number().int().min(10).max(90),
  stageTimingPlan: ieltsFiveStageTimingPlanSchema,
  spiralBridges: z.array(ieltsSpiralBridgeRefSchema).min(1).max(3),
  readingArchetypes: z
    .array(ieltsReadingQuestionArchetypeSchema)
    .min(1)
    .optional(),
  writingTask1Genres: z
    .array(ieltsWritingTask1GenreSchema)
    .min(1)
    .optional(),
  writingTask2Genres: z
    .array(ieltsWritingTask2GenreSchema)
    .min(1)
    .optional(),
  listeningSections: z
    .array(ieltsListeningSectionNumberSchema)
    .min(1)
    .optional(),
  listeningArchetypes: z
    .array(ieltsListeningQuestionArchetypeSchema)
    .min(1)
    .optional(),
  speakingPartFocus: ieltsSpeakingPartFocusSchema.optional(),
};

type LessonSlotMetaLike = {
  id: string;
  moduleId: string;
  orderIndex: number;
  paper: string;
  track: string;
  targetCriteria: readonly string[];
  estimatedTotalMin: number;
  stageTimingPlan: {
    overviewMin: number;
    eli5Min: number;
    coreConceptMin: number;
    masteryMin: number;
    recallMin: number;
  };
  spiralBridges: ReadonlyArray<{ coreLessonId: string }>;
  readingArchetypes?: readonly string[];
  writingTask1Genres?: readonly string[];
  writingTask2Genres?: readonly string[];
  listeningSections?: readonly number[];
  listeningArchetypes?: readonly string[];
  speakingPartFocus?: string;
};

function refineLessonSlotMetadata(
  slot: LessonSlotMetaLike,
  ctx: z.RefinementCtx
): void {
  const expectedPrefix = `ielts-${slot.moduleId}-l${slot.orderIndex}`;
  if (slot.id !== expectedPrefix) {
    ctx.addIssue({
      code: 'custom',
      path: ['id'],
      message: `Lesson ID "${slot.id}" must match "${expectedPrefix}"`,
    });
  }

  const timingSum = Math.round(
    slot.stageTimingPlan.overviewMin +
      slot.stageTimingPlan.eli5Min +
      slot.stageTimingPlan.coreConceptMin +
      slot.stageTimingPlan.masteryMin +
      slot.stageTimingPlan.recallMin
  );
  if (timingSum !== slot.estimatedTotalMin) {
    ctx.addIssue({
      code: 'custom',
      path: ['estimatedTotalMin'],
      message: `Stage timing plan sums to ${timingSum}m, expected estimatedTotalMin=${slot.estimatedTotalMin}m in ${slot.id}`,
    });
  }

  if (new Set(slot.targetCriteria).size !== slot.targetCriteria.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['targetCriteria'],
      message: `targetCriteria must not contain duplicates in ${slot.id}`,
    });
  }

  const bridgeLessonIds = slot.spiralBridges.map((b) => b.coreLessonId);
  if (new Set(bridgeLessonIds).size !== bridgeLessonIds.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['spiralBridges'],
      message: `spiralBridges must not reference duplicate coreLessonId entries in ${slot.id}`,
    });
  }

  if (slot.paper === 'reading') {
    if (!slot.readingArchetypes || slot.readingArchetypes.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['readingArchetypes'],
        message: `Reading slot ${slot.id} must provide non-empty readingArchetypes`,
      });
    } else if (
      new Set(slot.readingArchetypes).size !== slot.readingArchetypes.length
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['readingArchetypes'],
        message: `readingArchetypes must be unique in ${slot.id}`,
      });
    }
  } else if (slot.readingArchetypes) {
    ctx.addIssue({
      code: 'custom',
      path: ['readingArchetypes'],
      message: `Non-reading slot ${slot.id} must not declare readingArchetypes`,
    });
  }

  if (slot.paper === 'writing_task1') {
    if (!slot.writingTask1Genres || slot.writingTask1Genres.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['writingTask1Genres'],
        message: `Writing Task 1 slot ${slot.id} must provide non-empty writingTask1Genres`,
      });
    } else {
      if (
        new Set(slot.writingTask1Genres).size !== slot.writingTask1Genres.length
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['writingTask1Genres'],
          message: `writingTask1Genres must be unique in ${slot.id}`,
        });
      }
      for (const genre of slot.writingTask1Genres) {
        if (
          GT_TASK1_GENRE_SET.has(genre) &&
          slot.track !== 'general_training'
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['track'],
            message: `GT letter genre "${genre}" in ${slot.id} requires track="general_training"`,
          });
        }
        if (
          ACADEMIC_TASK1_GENRE_SET.has(genre) &&
          slot.track !== 'academic'
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['track'],
            message: `Academic Task 1 genre "${genre}" in ${slot.id} requires track="academic"`,
          });
        }
      }
    }
  } else if (slot.writingTask1Genres) {
    ctx.addIssue({
      code: 'custom',
      path: ['writingTask1Genres'],
      message: `Non-Task-1 slot ${slot.id} must not declare writingTask1Genres`,
    });
  }

  if (slot.paper === 'writing_task2') {
    if (!slot.writingTask2Genres || slot.writingTask2Genres.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['writingTask2Genres'],
        message: `Writing Task 2 slot ${slot.id} must provide non-empty writingTask2Genres`,
      });
    } else if (
      new Set(slot.writingTask2Genres).size !== slot.writingTask2Genres.length
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['writingTask2Genres'],
        message: `writingTask2Genres must be unique in ${slot.id}`,
      });
    }
  } else if (slot.writingTask2Genres) {
    ctx.addIssue({
      code: 'custom',
      path: ['writingTask2Genres'],
      message: `Non-Task-2 slot ${slot.id} must not declare writingTask2Genres`,
    });
  }

  if (slot.paper === 'listening') {
    if (!slot.listeningSections || slot.listeningSections.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningSections'],
        message: `Listening slot ${slot.id} must provide non-empty listeningSections`,
      });
    } else if (
      new Set(slot.listeningSections).size !== slot.listeningSections.length
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningSections'],
        message: `listeningSections must be unique in ${slot.id}`,
      });
    }
    if (!slot.listeningArchetypes || slot.listeningArchetypes.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningArchetypes'],
        message: `Listening slot ${slot.id} must provide non-empty listeningArchetypes`,
      });
    } else if (
      new Set(slot.listeningArchetypes).size !== slot.listeningArchetypes.length
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningArchetypes'],
        message: `listeningArchetypes must be unique in ${slot.id}`,
      });
    }
  } else {
    if (slot.listeningSections) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningSections'],
        message: `Non-listening slot ${slot.id} must not declare listeningSections`,
      });
    }
    if (slot.listeningArchetypes) {
      ctx.addIssue({
        code: 'custom',
        path: ['listeningArchetypes'],
        message: `Non-listening slot ${slot.id} must not declare listeningArchetypes`,
      });
    }
  }

  if (slot.paper === 'speaking') {
    if (!slot.speakingPartFocus) {
      ctx.addIssue({
        code: 'custom',
        path: ['speakingPartFocus'],
        message: `Speaking slot ${slot.id} must define speakingPartFocus`,
      });
    }
  } else if (slot.speakingPartFocus) {
    ctx.addIssue({
      code: 'custom',
      path: ['speakingPartFocus'],
      message: `Non-speaking slot ${slot.id} must not declare speakingPartFocus`,
    });
  }

  const forbidden = findIeltsForbiddenTerms(slot);
  if (forbidden.length > 0) {
    ctx.addIssue({
      code: 'custom',
      message: `Forbidden terms in lesson slot ${slot.id}: ${forbidden.join(', ')}`,
    });
  }
}

export const ieltsLessonBlueprintSlotSchema = z
  .object({
    ...ieltsLessonSlotBaseFields,
    contentStatus: z.literal('empty_skeleton'),
  })
  .superRefine((slot, ctx) => {
    refineLessonSlotMetadata(slot, ctx);
  });

const ieltsThemeDossierBaseFields = {
  id: z
    .string()
    .trim()
    .regex(
      /^ielts-m7-t([1-9]|1[0-2])$/,
      'Theme dossier ID must match ielts-m7-t{1..12}'
    ),
  moduleId: z.literal('m7'),
  orderIndex: z.number().int().min(1).max(12),
  macroThemeId: ieltsMacroThemeIdSchema,
  title: z.string().trim().min(6),
  linkedLessonIds: z
    .array(
      z
        .string()
        .trim()
        .regex(
          /^ielts-m[2-6]-l[1-9]\d*$/,
          'linkedLessonIds must reference M2–M6 lesson IDs'
        )
    )
    .min(2),
  plannedCollocationClusterCount: z.number().int().min(4).max(12),
  plannedThesisDebatePairCount: z.number().int().min(2).max(8),
};

export const ieltsThemeDossierBlueprintSlotSchema = z
  .object({
    ...ieltsThemeDossierBaseFields,
    contentStatus: z.literal('empty_skeleton'),
  })
  .superRefine((dossier, ctx) => {
    const expectedId = `ielts-m7-t${dossier.orderIndex}`;
    if (dossier.id !== expectedId) {
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message: `Theme dossier ID "${dossier.id}" must match "${expectedId}"`,
      });
    }
    if (new Set(dossier.linkedLessonIds).size !== dossier.linkedLessonIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['linkedLessonIds'],
        message: `linkedLessonIds must be unique in ${dossier.id}`,
      });
    }
    const forbidden = findIeltsForbiddenTerms(dossier);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in theme dossier ${dossier.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsRecallMockBlueprintSlotSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(
        /^ielts-m8-s[1-7]$/,
        'Recall/Mock slot ID must match ielts-m8-s{1..7}'
      ),
    moduleId: z.literal('m8'),
    orderIndex: z.number().int().min(1).max(7),
    title: z.string().trim().min(6),
    mode: ieltsRecallMockModeSchema,
    track: ieltsTrackSchema,
    coveredPapers: z.array(ieltsExamCorePaperSchema).min(1).max(5),
    durationMin: z.number().int().min(10).max(200),
    spacedIntervalsDays: ieltsSpacedIntervalsSchema.optional(),
    contentStatus: z.literal('empty_skeleton'),
  })
  .superRefine((slot, ctx) => {
    const expectedId = `ielts-m8-s${slot.orderIndex}`;
    if (slot.id !== expectedId) {
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message: `Recall/mock slot ID "${slot.id}" must match "${expectedId}"`,
      });
    }
    if (new Set(slot.coveredPapers).size !== slot.coveredPapers.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['coveredPapers'],
        message: `coveredPapers must be unique in ${slot.id}`,
      });
    }
    if (slot.mode === 'spaced_recall_vault' && !slot.spacedIntervalsDays) {
      ctx.addIssue({
        code: 'custom',
        path: ['spacedIntervalsDays'],
        message: `spaced_recall_vault slot ${slot.id} must define spacedIntervalsDays [1, 3, 7, 14]`,
      });
    }
    if (slot.mode === 'full_mock_academic' && slot.track !== 'academic') {
      ctx.addIssue({
        code: 'custom',
        path: ['track'],
        message: `full_mock_academic slot ${slot.id} requires track="academic"`,
      });
    }
    if (
      slot.mode === 'full_mock_general_training' &&
      slot.track !== 'general_training'
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['track'],
        message: `full_mock_general_training slot ${slot.id} requires track="general_training"`,
      });
    }
    if (
      slot.mode === 'one_skill_retake' &&
      !isValidSinglePaperRetake(slot.coveredPapers)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['coveredPapers'],
        message: `one_skill_retake slot ${slot.id} must cover strictly one official exam paper (['listening'], ['reading'], ['speaking'], or ['writing_task1', 'writing_task2']), found [${slot.coveredPapers.join(', ')}]`,
      });
    }
    const forbidden = findIeltsForbiddenTerms(slot);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in recall/mock slot ${slot.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsModuleBlueprintSchema = z
  .object({
    id: ieltsModuleIdSchema,
    orderIndex: z.number().int().min(1).max(8),
    code: ieltsModuleCodeSchema,
    title: z.string().trim().min(6),
    paperFocus: ieltsPaperSchema,
    track: ieltsTrackSchema,
    deliveryWave: ieltsDeliveryWaveSchema,
    lessons: z.array(ieltsLessonBlueprintSlotSchema).optional(),
    themeDossiers: z.array(ieltsThemeDossierBlueprintSlotSchema).optional(),
    mockSimulations: z.array(ieltsRecallMockBlueprintSlotSchema).optional(),
  })
  .superRefine((mod, ctx) => {
    const expectedCode = mod.id.toUpperCase();
    if (mod.code !== expectedCode) {
      ctx.addIssue({
        code: 'custom',
        path: ['code'],
        message: `Module ${mod.id} must have code "${expectedCode}", found "${mod.code}"`,
      });
    }
    if (mod.id === 'm7') {
      if (!mod.themeDossiers || mod.themeDossiers.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['themeDossiers'],
          message: 'Module m7 must declare non-empty themeDossiers',
        });
      }
      if (mod.lessons || mod.mockSimulations) {
        ctx.addIssue({
          code: 'custom',
          message: 'Module m7 must only contain themeDossiers',
        });
      }
    } else if (mod.id === 'm8') {
      if (!mod.mockSimulations || mod.mockSimulations.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['mockSimulations'],
          message: 'Module m8 must declare non-empty mockSimulations',
        });
      }
      if (mod.lessons || mod.themeDossiers) {
        ctx.addIssue({
          code: 'custom',
          message: 'Module m8 must only contain mockSimulations',
        });
      }
    } else {
      if (!mod.lessons || mod.lessons.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons'],
          message: `Module ${mod.id} must declare non-empty lessons`,
        });
      } else {
        for (const lesson of mod.lessons) {
          if (lesson.moduleId !== mod.id) {
            ctx.addIssue({
              code: 'custom',
              path: ['lessons'],
              message: `Lesson ${lesson.id} has moduleId="${lesson.moduleId}" inside module "${mod.id}"`,
            });
          }
          if (lesson.paper !== mod.paperFocus) {
            ctx.addIssue({
              code: 'custom',
              path: ['lessons'],
              message: `Lesson ${lesson.id} paper="${lesson.paper}" does not match module paperFocus="${mod.paperFocus}"`,
            });
          }
        }
      }
      if (mod.themeDossiers || mod.mockSimulations) {
        ctx.addIssue({
          code: 'custom',
          message: `Skill module ${mod.id} must only contain lessons`,
        });
      }
    }

    const forbidden = findIeltsForbiddenTerms(mod);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in module ${mod.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsBlueprintCatalogSchema = z
  .object({
    advisoryPrerequisite: ieltsAdvisoryPrerequisiteConfigSchema,
    macroThemes: z.array(ieltsMacroThemeBlueprintSchema).length(12),
    modules: z.array(ieltsModuleBlueprintSchema).length(8),
  })
  .superRefine((catalog, ctx) => {
    const themeIds = catalog.macroThemes.map((t) => t.id);
    if (new Set(themeIds).size !== 12) {
      ctx.addIssue({
        code: 'custom',
        path: ['macroThemes'],
        message: 'macroThemes must contain all 12 unique IeltsMacroThemeId values',
      });
    }

    const moduleIds = catalog.modules.map((m) => m.id);
    if (new Set(moduleIds).size !== 8) {
      ctx.addIssue({
        code: 'custom',
        path: ['modules'],
        message: 'modules must contain all 8 unique module IDs (m1..m8)',
      });
    }

    const forbidden = findIeltsForbiddenTerms(catalog);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in IELTS blueprint catalog: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsBlueprintCatalog = z.infer<
  typeof ieltsBlueprintCatalogSchema
>;

/* ============================================================================
 * Universal 5-Stage Rich Lesson Content Schemas
 * Overview -> ELI5 -> Core Concept -> Mastery -> Recall
 * ========================================================================== */

export const ieltsOverviewStageSchema = z.object({
  examPaperLabel: z.string().trim().min(4),
  timeBudgetLabel: z.string().trim().min(4),
  scoreWeightLabel: z.string().trim().min(4),
  targetCriteria: z.array(ieltsBandCriterionSchema).min(1).max(5),
  band6CeilingTrap: z.string().trim().min(12),
  band75TargetShift: z.string().trim().min(12),
  postU24ScopeNote: z.string().trim().min(12),
  spiralBridges: z.array(ieltsSpiralBridgeRefSchema).min(1).max(3),
});

export const ieltsEli5StageSchema = z
  .object({
    analogyTitle: z.string().trim().min(4),
    everydayMentalModel: z.string().trim().min(20),
    urduMentalModel: z.string().trim().min(10),
    oneLineTakeaway: z.string().trim().min(10),
  })
  .superRefine((stage, ctx) => {
    if (!URDU_SCRIPT_REGEX.test(stage.urduMentalModel)) {
      ctx.addIssue({
        code: 'custom',
        path: ['urduMentalModel'],
        message:
          'eli5.urduMentalModel must contain Nastaliq Urdu script characters ([\\u0600-\\u06FF])',
      });
    }
  });

export const ieltsClauseTapItemSchema = z.object({
  id: z.string().trim().min(1),
  text: z.string().trim().min(4),
  isCeilingSlip: z.boolean(),
  diagnosticFeedback: z.string().trim().min(12),
});

export const ieltsClauseTapNoticingSchema = z
  .object({
    instruction: z.string().trim().min(12),
    violatedCriterion: ieltsBandCriterionSchema,
    clauses: z.array(ieltsClauseTapItemSchema).min(3).max(5),
  })
  .superRefine((noticing, ctx) => {
    const ids = noticing.clauses.map((c) => c.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['clauses'],
        message: 'clauseTapNoticing.clauses must have unique IDs',
      });
    }
    const slipCount = noticing.clauses.filter((c) => c.isCeilingSlip).length;
    if (slipCount !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['clauses'],
        message: `clauseTapNoticing.clauses must mark strictly 1 clause with isCeilingSlip=true, found ${slipCount}`,
      });
    }
  });

export const ieltsBand7CeilingSpecimenSchema = z.object({
  label: z.string().trim().min(4),
  excerpt: z.string().trim().min(15),
  plateauNote: z.string().trim().min(12),
});

export const ieltsSpokenBand8ModelSchema = z
  .object({
    stressMarkedTranscript: z.string().trim().min(20),
    cleanSpokenText: z.string().trim().min(20),
  })
  .superRefine((model, ctx) => {
    if (!model.stressMarkedTranscript.includes('|')) {
      ctx.addIssue({
        code: 'custom',
        path: ['stressMarkedTranscript'],
        message:
          'band8SpokenModel.stressMarkedTranscript must contain at least one "|" thought-group pause marker',
      });
    }
    if (/[|*]/.test(model.cleanSpokenText)) {
      ctx.addIssue({
        code: 'custom',
        path: ['cleanSpokenText'],
        message:
          'band8SpokenModel.cleanSpokenText must not contain "|" or "*" markup characters',
      });
    }
  });

export const ieltsCoreConceptStageSchema = z
  .object({
    principleTitle: z.string().trim().min(4),
    explanation: z.string().trim().min(20),
    clauseTapNoticing: ieltsClauseTapNoticingSchema.optional(),
    band6Specimen: z.object({
      label: z.string().trim().min(4),
      excerpt: z.string().trim().min(15),
      weaknessSummary: z.string().trim().min(12),
    }),
    band7CeilingSpecimen: ieltsBand7CeilingSpecimenSchema.optional(),
    band8Specimen: z.object({
      label: z.string().trim().min(4),
      excerpt: z.string().trim().min(15),
      strengthSummary: z.string().trim().min(12),
    }),
    criterionAnnotations: z
      .array(
        z.object({
          criterion: ieltsBandCriterionSchema,
          note: z.string().trim().min(10),
        })
      )
      .min(1)
      .max(6),
    trapEliminationSteps: z.array(z.string().trim().min(10)).min(3).max(5),
    microCheck: z.object({
      prompt: z.string().trim().min(10),
      awkwardBand6Sentence: z.string().trim().min(10),
      naturalBand8Sentence: z.string().trim().min(10),
      why: z.string().trim().min(12),
    }),
  })
  .superRefine((stage, ctx) => {
    if (
      stage.microCheck.awkwardBand6Sentence.trim().toLowerCase() ===
      stage.microCheck.naturalBand8Sentence.trim().toLowerCase()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['microCheck', 'naturalBand8Sentence'],
        message:
          'coreConcept.microCheck awkwardBand6Sentence and naturalBand8Sentence must differ',
      });
    }
  });

export const ieltsOrientationMasteryStageSchema = z
  .object({
    kind: z.literal('orientation'),
    triageItems: z
      .array(
        z
          .object({
            id: z.string().trim().min(2),
            skill: z.enum(['reading', 'writing', 'listening', 'speaking']),
            prompt: z.string().trim().min(10),
            options: z.array(z.string().trim().min(1)).min(3).max(4),
            answer: z.string().trim().min(1),
            explanation: z.string().trim().min(10),
            fallbackBridge: ieltsSpiralBridgeRefSchema,
          })
          .superRefine((item, ctx) => {
            if (!item.options.includes(item.answer)) {
              ctx.addIssue({
                code: 'custom',
                path: ['answer'],
                message: `Triage answer "${item.answer}" must match one of options in ${item.id}`,
              });
            }
            if (new Set(item.options).size !== item.options.length) {
              ctx.addIssue({
                code: 'custom',
                path: ['options'],
                message: `Triage options must be unique in ${item.id}`,
              });
            }
          })
      )
      .min(1),
  })
  .superRefine((stage, ctx) => {
    const ids = stage.triageItems.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['triageItems'],
        message: 'orientation triageItems must have unique IDs',
      });
    }
  });

export const ieltsReadingMasteryStageSchema = z
  .object({
    kind: z.literal('reading'),
    timeLimitMin: z.number().int().min(5).max(60),
    passageTitle: z.string().trim().min(5),
    paragraphs: z
      .array(
        z.object({
          label: z.string().trim().min(1),
          subTextTitle: z.string().trim().min(3).optional(),
          text: z.string().trim().min(30),
        })
      )
      .min(1),
    questions: z
      .array(
        z.object({
          id: z.string().trim().min(2),
          archetype: ieltsReadingQuestionArchetypeSchema,
          prompt: z.string().trim().min(8),
          options: z.array(z.string().trim().min(1)).min(2).optional(),
          maxWords: z.number().int().min(1).max(4).optional(),
          acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
          proofParagraphLabel: z.string().trim().min(1).nullable(),
          proofQuote: z.string().trim().min(4).nullable(),
          explanation: z.string().trim().min(10),
        })
      )
      .min(1),
  })
  .superRefine((stage, ctx) => {
    const paragraphMap = new Map<string, (typeof stage.paragraphs)[number]>();
    for (const p of stage.paragraphs) {
      if (paragraphMap.has(p.label)) {
        ctx.addIssue({
          code: 'custom',
          path: ['paragraphs'],
          message: `Duplicate reading paragraph label "${p.label}"`,
        });
      }
      paragraphMap.set(p.label, p);
    }

    const qIds = stage.questions.map((q) => q.id);
    if (new Set(qIds).size !== qIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'Reading questions must have unique IDs',
      });
    }

    stage.questions.forEach((q, idx) => {
      if (q.maxWords !== undefined) {
        for (const ans of q.acceptedAnswers) {
          const wordCount = countIeltsAnswerWords(ans);
          if (wordCount > q.maxWords) {
            ctx.addIssue({
              code: 'custom',
              path: ['questions', idx, 'acceptedAnswers'],
              message: `Reading question ${q.id} accepted answer "${ans}" has ${wordCount} words, exceeding maxWords=${q.maxWords}`,
            });
          }
        }
      }

      const isNotGiven =
        (q.archetype === 'true_false_not_given' ||
          q.archetype === 'yes_no_not_given') &&
        q.acceptedAnswers.some(
          (ans) => ans.trim().toLowerCase() === 'not given'
        );

      if (isNotGiven) {
        if (q.proofParagraphLabel !== null) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofParagraphLabel'],
            message: `Not Given question ${q.id} must have proofParagraphLabel=null`,
          });
        }
        if (q.proofQuote !== null) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofQuote'],
            message: `Not Given question ${q.id} must have proofQuote=null`,
          });
        }
      } else {
        const matchedParagraph =
          q.proofParagraphLabel !== null
            ? paragraphMap.get(q.proofParagraphLabel)
            : undefined;
        if (q.proofParagraphLabel === null) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofParagraphLabel'],
            message: `Grounded reading question ${q.id} must specify proofParagraphLabel`,
          });
        } else if (!matchedParagraph) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofParagraphLabel'],
            message: `proofParagraphLabel "${q.proofParagraphLabel}" in ${q.id} does not match any passage paragraph label`,
          });
        }
        if (q.proofQuote === null) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofQuote'],
            message: `Grounded reading question ${q.id} must provide a non-empty proofQuote`,
          });
        } else if (
          matchedParagraph &&
          !matchedParagraph.text.includes(q.proofQuote.trim())
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'proofQuote'],
            message: `proofQuote in ${q.id} must be an exact verbatim substring of paragraph "${matchedParagraph.label}"`,
          });
        }
      }
    });
  });

export const ieltsTask1SecondaryChartSchema = z
  .object({
    visualKind: z.enum(['line', 'bar', 'pie', 'table']),
    chartTitle: z.string().trim().min(5),
    unitLabel: z.string().trim().min(1),
    categories: z.array(z.string().trim().min(1)).min(1),
    series: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          values: z.array(z.number()),
        })
      )
      .min(1),
  })
  .superRefine((chart, ctx) => {
    for (let i = 0; i < chart.series.length; i += 1) {
      const s = chart.series[i];
      if (s && s.values.length !== chart.categories.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['series', i, 'values'],
          message: `Secondary chart series "${s.name}" length (${s.values.length}) must match categories length (${chart.categories.length})`,
        });
      }
    }
  });

export const ieltsTask1VisualDatasetSchema = z
  .object({
    visualKind: ieltsTask1VisualKindSchema,
    chartTitle: z.string().trim().min(5),
    unitLabel: z.string().trim().min(1),
    categories: z.array(z.string().trim().min(1)),
    series: z.array(
      z.object({
        name: z.string().trim().min(1),
        values: z.array(z.number()),
      })
    ),
    secondaryChart: ieltsTask1SecondaryChartSchema.optional(),
    processStages: z.array(z.string().trim().min(4)).min(3).optional(),
    mapBeforeAfterNotes: z
      .object({
        before: z.array(z.string().trim().min(4)).min(2),
        after: z.array(z.string().trim().min(4)).min(2),
      })
      .optional(),
  })
  .superRefine((dataset, ctx) => {
    for (let i = 0; i < dataset.series.length; i += 1) {
      const s = dataset.series[i];
      if (s && s.values.length !== dataset.categories.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['series', i, 'values'],
          message: `Series "${s.name}" length (${s.values.length}) must match categories length (${dataset.categories.length})`,
        });
      }
    }
  });

export const ieltsWritingTask1MasteryStageSchema = z
  .object({
    kind: z.literal('writing_task1'),
    timeLimitMin: z.literal(20),
    minWords: z.literal(150),
    track: z.enum(['academic', 'general_training']),
    genre: ieltsWritingTask1GenreSchema,
    prompt: z.string().trim().min(20),
    visualDataset: ieltsTask1VisualDatasetSchema.optional(),
    letterBullets: z
      .tuple([
        z.string().trim().min(6),
        z.string().trim().min(6),
        z.string().trim().min(6),
      ])
      .optional(),
    requiredOverviewTrends: z.array(z.string().trim().min(8)).min(1),
    band8ModelResponse: z.string().trim().min(100),
    rubricFocusNotes: z.object({
      TA: z.string().trim().min(10),
      CC: z.string().trim().min(10),
      LR: z.string().trim().min(10),
      GRA: z.string().trim().min(10),
    }),
  })
  .superRefine((stage, ctx) => {
    if (stage.track === 'academic') {
      if (!ACADEMIC_TASK1_GENRE_SET.has(stage.genre)) {
        ctx.addIssue({
          code: 'custom',
          path: ['genre'],
          message: `Academic Writing Task 1 cannot use GT genre "${stage.genre}"`,
        });
      }
      if (!stage.visualDataset) {
        ctx.addIssue({
          code: 'custom',
          path: ['visualDataset'],
          message: 'Academic Writing Task 1 must supply a visualDataset payload',
        });
      } else {
        if (
          stage.genre === 'process_diagram' &&
          (!stage.visualDataset.processStages ||
            stage.visualDataset.processStages.length < 3)
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['visualDataset', 'processStages'],
            message:
              'process_diagram Academic Task 1 requires at least 3 processStages',
          });
        } else if (
          stage.genre === 'map_transformation' &&
          !stage.visualDataset.mapBeforeAfterNotes
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['visualDataset', 'mapBeforeAfterNotes'],
            message:
              'map_transformation Academic Task 1 requires mapBeforeAfterNotes',
          });
        } else if (
          stage.genre !== 'process_diagram' &&
          stage.genre !== 'map_transformation' &&
          (stage.visualDataset.categories.length === 0 ||
            stage.visualDataset.series.length === 0)
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['visualDataset'],
            message: `Chart/table genre "${stage.genre}" requires non-empty categories and series`,
          });
        }

        if (
          stage.genre === 'mixed_charts' &&
          (!stage.visualDataset.secondaryChart ||
            stage.visualDataset.secondaryChart.categories.length === 0 ||
            stage.visualDataset.secondaryChart.series.length === 0)
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['visualDataset', 'secondaryChart'],
            message:
              'mixed_charts Academic Task 1 requires visualDataset.secondaryChart with non-empty categories and series',
          });
        }
      }
      if (stage.letterBullets) {
        ctx.addIssue({
          code: 'custom',
          path: ['letterBullets'],
          message: 'Academic Writing Task 1 must not include letterBullets',
        });
      }
    } else {
      if (!GT_TASK1_GENRE_SET.has(stage.genre)) {
        ctx.addIssue({
          code: 'custom',
          path: ['genre'],
          message: `General Training Writing Task 1 must use a gt_* letter genre, found "${stage.genre}"`,
        });
      }
      if (!stage.letterBullets) {
        ctx.addIssue({
          code: 'custom',
          path: ['letterBullets'],
          message:
            'General Training Writing Task 1 must supply exactly 3 letterBullets',
        });
      }
    }
  });

export const ieltsWritingTask2MasteryStageSchema = z.object({
  kind: z.literal('writing_task2'),
  timeLimitMin: z.literal(40),
  minWords: z.literal(250),
  genre: ieltsWritingTask2GenreSchema,
  prompt: z.string().trim().min(20),
  copiedPromptPhrasesToDiscount: z.array(z.string().trim().min(4)).min(1),
  mechanicalLinkerWatchlist: z.array(z.string().trim().min(2)).min(1),
  ideaSupportHints: z.array(z.string().trim().min(10)).min(2),
  band8ModelEssay: z.string().trim().min(150),
  rubricFocusNotes: z.object({
    TR: z.string().trim().min(10),
    CC: z.string().trim().min(10),
    LR: z.string().trim().min(10),
    GRA: z.string().trim().min(10),
  }),
});

export const ieltsListeningMapPlanSpecSchema = z
  .object({
    title: z.string().trim().min(4),
    entranceLabel: z.string().trim().min(2),
    compassOrientation: z.literal('north_up'),
    fixedLandmarks: z
      .array(
        z.object({
          label: z.string().trim().min(2),
          xPct: z.number().min(0).max(100),
          yPct: z.number().min(0).max(100),
        })
      )
      .min(1),
    candidateZones: z
      .array(
        z.object({
          letter: z
            .string()
            .trim()
            .regex(/^[A-I]$/, 'Candidate zone letter must be uppercase A–I'),
          xPct: z.number().min(0).max(100),
          yPct: z.number().min(0).max(100),
        })
      )
      .min(3)
      .max(9),
  })
  .superRefine((spec, ctx) => {
    const letters = spec.candidateZones.map((zItem) => zItem.letter);
    if (new Set(letters).size !== letters.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['candidateZones'],
        message: 'mapPlanSpec.candidateZones letters must be unique',
      });
    }
  });

export const ieltsListeningMasteryStageSchema = z
  .object({
    kind: z.literal('listening'),
    playedOnce: z.literal(true),
    previewSeconds: z.number().int().min(15).max(90),
    section: ieltsListeningSectionNumberSchema,
    contextSummary: z.string().trim().min(15),
    mapPlanSpec: ieltsListeningMapPlanSpecSchema.optional(),
    scriptTurns: z
      .array(
        z.object({
          speaker: z.string().trim().min(1),
          voiceHint: z.enum(['female', 'male']).optional(),
          line: z.string().trim().min(4),
          isDistractorTurn: z.boolean().optional(),
        })
      )
      .min(2),
    questions: z
      .array(
        z.object({
          id: z.string().trim().min(2),
          archetype: ieltsListeningQuestionArchetypeSchema,
          prompt: z.string().trim().min(8),
          options: z.array(z.string().trim().min(1)).min(2).optional(),
          maxWords: z.number().int().min(1).max(3).optional(),
          acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
          distractorTrapNote: z.string().trim().min(10),
          highMortalitySpellingWord: z.string().trim().min(3).optional(),
          evidenceTurnIndex: z.number().int().min(0).optional(),
        })
      )
      .min(1),
  })
  .superRefine((stage, ctx) => {
    const qIds = stage.questions.map((q) => q.id);
    if (new Set(qIds).size !== qIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'Listening questions must have unique IDs',
      });
    }

    const hasMapQuestion = stage.questions.some(
      (q) => q.archetype === 'map_plan_diagram_labelling'
    );
    if (hasMapQuestion && !stage.mapPlanSpec) {
      ctx.addIssue({
        code: 'custom',
        path: ['mapPlanSpec'],
        message:
          'Listening mastery with map_plan_diagram_labelling questions must supply mapPlanSpec',
      });
    }

    stage.questions.forEach((q, idx) => {
      if (q.maxWords !== undefined) {
        for (const ans of q.acceptedAnswers) {
          const wordCount = countIeltsAnswerWords(ans);
          if (wordCount > q.maxWords) {
            ctx.addIssue({
              code: 'custom',
              path: ['questions', idx, 'acceptedAnswers'],
              message: `Listening question ${q.id} accepted answer "${ans}" has ${wordCount} words, exceeding maxWords=${q.maxWords}`,
            });
          }
        }
      }

      if (q.evidenceTurnIndex !== undefined) {
        if (q.evidenceTurnIndex >= stage.scriptTurns.length) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'evidenceTurnIndex'],
            message: `Listening question ${q.id} evidenceTurnIndex=${q.evidenceTurnIndex} is out of bounds for scriptTurns.length=${stage.scriptTurns.length}`,
          });
        } else if (stage.scriptTurns[q.evidenceTurnIndex]?.isDistractorTurn === true) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', idx, 'evidenceTurnIndex'],
            message: `Listening question ${q.id} evidenceTurnIndex=${q.evidenceTurnIndex} points to a turn marked isDistractorTurn=true`,
          });
        }
      }
    });

    const distinctSpeakers = new Set(
      stage.scriptTurns.map((t) => t.speaker.trim().toLowerCase())
    ).size;

    if (stage.section === 1 && distinctSpeakers !== 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['scriptTurns'],
        message: `Listening Section 1 requires exactly 2 distinct speakers, found ${distinctSpeakers}`,
      });
    } else if (
      stage.section === 3 &&
      (distinctSpeakers < 2 || distinctSpeakers > 4)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['scriptTurns'],
        message: `Listening Section 3 requires 2 to 4 distinct speakers, found ${distinctSpeakers}`,
      });
    } else if (
      (stage.section === 2 || stage.section === 4) &&
      (distinctSpeakers < 1 || distinctSpeakers > 2)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['scriptTurns'],
        message: `Listening Section ${stage.section} requires 1 to 2 distinct speakers (monologue + optional intro announcer), found ${distinctSpeakers}`,
      });
    }
  });

export const ieltsSpeakingMasteryStageSchema = z
  .object({
    kind: z.literal('speaking'),
    partFocus: ieltsSpeakingPartFocusSchema,
    part1Questions: z.array(z.string().trim().min(8)).optional(),
    part1ModelResponses: z.array(ieltsSpokenBand8ModelSchema).optional(),
    cueCard: z
      .object({
        topicPrompt: z.string().trim().min(12),
        bulletPrompts: z.tuple([
          z.string().trim().min(4),
          z.string().trim().min(4),
          z.string().trim().min(4),
          z.string().trim().min(4),
        ]),
        prepSeconds: z.literal(60),
        speakSeconds: z.literal(120),
        modelTemporalSpineNotes: z.array(z.string().trim().min(6)).min(3),
        band8SpokenModel: ieltsSpokenBand8ModelSchema.optional(),
      })
      .optional(),
    part3FollowUps: z
      .array(
        z.object({
          question: z.string().trim().min(10),
          examinerPushbackProbe: z.string().trim().min(10),
          band8SampleAngle: z.string().trim().min(12),
          band8SpokenModel: ieltsSpokenBand8ModelSchema.optional(),
        })
      )
      .optional(),
    rubricFocusNotes: z.object({
      FC: z.string().trim().min(10),
      LR: z.string().trim().min(10),
      GRA: z.string().trim().min(10),
      P: z.string().trim().min(10),
    }),
  })
  .superRefine((stage, ctx) => {
    const needsPart1 =
      stage.partFocus === 'part1_interview' ||
      stage.partFocus === 'full_3_part_simulation';
    const needsPart2 =
      stage.partFocus === 'part2_long_turn' ||
      stage.partFocus === 'full_3_part_simulation';
    const needsPart3 =
      stage.partFocus === 'part3_discussion' ||
      stage.partFocus === 'full_3_part_simulation';

    if (needsPart1 && (!stage.part1Questions || stage.part1Questions.length < 4)) {
      ctx.addIssue({
        code: 'custom',
        path: ['part1Questions'],
        message: `Speaking partFocus="${stage.partFocus}" requires at least 4 part1Questions`,
      });
    }
    if (
      stage.part1Questions &&
      stage.part1ModelResponses &&
      stage.part1ModelResponses.length !== stage.part1Questions.length
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['part1ModelResponses'],
        message: `part1ModelResponses length (${stage.part1ModelResponses.length}) must equal part1Questions length (${stage.part1Questions.length})`,
      });
    }
    if (needsPart2 && !stage.cueCard) {
      ctx.addIssue({
        code: 'custom',
        path: ['cueCard'],
        message: `Speaking partFocus="${stage.partFocus}" requires a cueCard (60s prep / 120s speak)`,
      });
    }
    if (needsPart3 && (!stage.part3FollowUps || stage.part3FollowUps.length < 3)) {
      ctx.addIssue({
        code: 'custom',
        path: ['part3FollowUps'],
        message: `Speaking partFocus="${stage.partFocus}" requires at least 3 part3FollowUps`,
      });
    }
  });

export const ieltsMasteryStageSchema = z.discriminatedUnion('kind', [
  ieltsOrientationMasteryStageSchema,
  ieltsReadingMasteryStageSchema,
  ieltsWritingTask1MasteryStageSchema,
  ieltsWritingTask2MasteryStageSchema,
  ieltsListeningMasteryStageSchema,
  ieltsSpeakingMasteryStageSchema,
]);

export const ieltsRecallStageSchema = z
  .object({
    sprintTitle: z.string().trim().min(5),
    timeLimitSec: z.number().int().min(60).max(900),
    closedBookRule: z.literal(true),
    retrievalItems: z
      .array(
        z
          .object({
            id: z.string().trim().min(2),
            prompt: z.string().trim().min(8),
            expectedKeyPoints: z.array(z.string().trim().min(3)).min(1),
            options: z.array(z.string().trim().min(1)).min(2).optional(),
            answer: z.string().trim().min(1).optional(),
            explanation: z.string().trim().min(10),
          })
          .superRefine((item, ctx) => {
            if (item.options && item.answer && !item.options.includes(item.answer)) {
              ctx.addIssue({
                code: 'custom',
                path: ['answer'],
                message: `Recall item ${item.id} answer "${item.answer}" must match one of options`,
              });
            }
          })
      )
      .min(1),
    errorGenomeTags: z.array(z.string().trim().min(3)).min(1),
    spacedIntervalsDays: ieltsSpacedIntervalsSchema,
  })
  .superRefine((stage, ctx) => {
    const ids = stage.retrievalItems.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['retrievalItems'],
        message: 'Recall retrievalItems must have unique IDs',
      });
    }
  });

export const ieltsRichLessonContentSchema = z
  .object({
    overview: ieltsOverviewStageSchema,
    eli5: ieltsEli5StageSchema,
    coreConcept: ieltsCoreConceptStageSchema,
    mastery: ieltsMasteryStageSchema,
    recall: ieltsRecallStageSchema,
  })
  .superRefine((content, ctx) => {
    const forbidden = findIeltsForbiddenTerms(content);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden exam-board, grade, or non-academic terms detected: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsRichLessonContent = z.infer<
  typeof ieltsRichLessonContentSchema
>;

/* ============================================================================
 * Module M7 Rich Theme Dossier & Authored Module JSON File Schemas
 * ========================================================================== */

export const ieltsCollocationClusterSchema = z
  .object({
    phrase: z.string().trim().min(4),
    partOfSpeechOrPattern: z.string().trim().min(3),
    avoidBand6Equivalent: z.string().trim().min(4),
    band8ExampleSentence: z.string().trim().min(15),
    urduGloss: z.string().trim().min(4),
  })
  .superRefine((cluster, ctx) => {
    if (!URDU_SCRIPT_REGEX.test(cluster.urduGloss)) {
      ctx.addIssue({
        code: 'custom',
        path: ['urduGloss'],
        message:
          'collocationCluster.urduGloss must contain Nastaliq Urdu script characters ([\\u0600-\\u06FF])',
      });
    }
    if (
      cluster.phrase.trim().toLowerCase() ===
      cluster.avoidBand6Equivalent.trim().toLowerCase()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['avoidBand6Equivalent'],
        message:
          'collocationCluster.phrase and avoidBand6Equivalent must not be identical',
      });
    }
  });

export const ieltsThesisDebatePairSchema = z.object({
  debateQuestion: z.string().trim().min(15),
  propositionThesis: z.string().trim().min(15),
  propositionMechanism: z.string().trim().min(15),
  counterThesis: z.string().trim().min(15),
  counterMechanism: z.string().trim().min(15),
  balancedBand8Synthesis: z.string().trim().min(20),
});

export const ieltsRichThemeDossierContentSchema = z
  .object({
    overviewSummary: z.string().trim().min(20),
    urduOverview: z.string().trim().min(10),
    collocationClusters: z.array(ieltsCollocationClusterSchema).min(4),
    thesisDebatePairs: z.array(ieltsThesisDebatePairSchema).min(2),
    speakingPart3PracticePrompts: z.array(z.string().trim().min(12)).min(3),
  })
  .superRefine((dossier, ctx) => {
    if (!URDU_SCRIPT_REGEX.test(dossier.urduOverview)) {
      ctx.addIssue({
        code: 'custom',
        path: ['urduOverview'],
        message:
          'themeDossier.urduOverview must contain Nastaliq Urdu script characters ([\\u0600-\\u06FF])',
      });
    }
    const forbidden = findIeltsForbiddenTerms(dossier);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in M7 theme dossier content: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsRichThemeDossierContent = z.infer<
  typeof ieltsRichThemeDossierContentSchema
>;

export const ieltsAuthoredLessonEntrySchema = z
  .object({
    ...ieltsLessonSlotBaseFields,
    contentStatus: z.literal('authored'),
    content: ieltsRichLessonContentSchema,
  })
  .superRefine((entry, ctx) => {
    refineLessonSlotMetadata(entry, ctx);
    if (entry.content.mastery.kind !== entry.paper) {
      ctx.addIssue({
        code: 'custom',
        path: ['content', 'mastery', 'kind'],
        message: `Authored lesson ${entry.id} has paper="${entry.paper}" but mastery.kind="${entry.content.mastery.kind}"`,
      });
    }
  });

export type ValidatedIeltsAuthoredLessonEntry = z.infer<
  typeof ieltsAuthoredLessonEntrySchema
>;

export const ieltsAuthoredThemeDossierEntrySchema = z
  .object({
    ...ieltsThemeDossierBaseFields,
    contentStatus: z.literal('authored'),
    content: ieltsRichThemeDossierContentSchema,
  })
  .superRefine((dossier, ctx) => {
    const expectedId = `ielts-m7-t${dossier.orderIndex}`;
    if (dossier.id !== expectedId) {
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message: `Theme dossier ID "${dossier.id}" must match "${expectedId}"`,
      });
    }
    if (new Set(dossier.linkedLessonIds).size !== dossier.linkedLessonIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['linkedLessonIds'],
        message: `linkedLessonIds must be unique in ${dossier.id}`,
      });
    }
    const forbidden = findIeltsForbiddenTerms(dossier);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in authored theme dossier ${dossier.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export const ieltsAuthoredSkillModuleFileSchema = z
  .object({
    id: ieltsSkillModuleIdSchema,
    orderIndex: z.number().int().min(1).max(6),
    code: ieltsSkillModuleCodeSchema,
    title: z.string().trim().min(6),
    paperFocus: ieltsSkillPaperSchema,
    track: ieltsTrackSchema,
    deliveryWave: ieltsDeliveryWaveSchema,
    lessons: z.array(ieltsAuthoredLessonEntrySchema).min(1),
  })
  .superRefine((mod, ctx) => {
    if (mod.code !== mod.id.toUpperCase()) {
      ctx.addIssue({
        code: 'custom',
        path: ['code'],
        message: `Skill module ${mod.id} code must be "${mod.id.toUpperCase()}"`,
      });
    }
    const seenIds = new Set<string>();
    mod.lessons.forEach((lesson, idx) => {
      if (lesson.moduleId !== mod.id) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', idx, 'moduleId'],
          message: `Lesson ${lesson.id} moduleId="${lesson.moduleId}" mismatches file module "${mod.id}"`,
        });
      }
      if (lesson.paper !== mod.paperFocus) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', idx, 'paper'],
          message: `Lesson ${lesson.id} paper="${lesson.paper}" mismatches file paperFocus="${mod.paperFocus}"`,
        });
      }
      if (lesson.orderIndex !== idx + 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', idx, 'orderIndex'],
          message: `Lesson ${lesson.id} orderIndex=${lesson.orderIndex} must be contiguous (expected ${idx + 1})`,
        });
      }
      if (seenIds.has(lesson.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['lessons', idx, 'id'],
          message: `Duplicate lesson ID "${lesson.id}" in ${mod.id}`,
        });
      }
      seenIds.add(lesson.id);
    });
    const forbidden = findIeltsForbiddenTerms(mod);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in authored skill module ${mod.id}: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsAuthoredSkillModuleFile = z.infer<
  typeof ieltsAuthoredSkillModuleFileSchema
>;

export const ieltsAuthoredThemeModuleFileSchema = z
  .object({
    id: z.literal('m7'),
    orderIndex: z.literal(7),
    code: z.literal('M7'),
    title: z.string().trim().min(6),
    paperFocus: z.literal('idea_bank'),
    track: z.literal('both'),
    deliveryWave: z.literal(6),
    themeDossiers: z.array(ieltsAuthoredThemeDossierEntrySchema).length(12),
  })
  .superRefine((mod, ctx) => {
    const themes = new Set<string>();
    mod.themeDossiers.forEach((dossier, idx) => {
      if (dossier.orderIndex !== idx + 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['themeDossiers', idx, 'orderIndex'],
          message: `Theme dossier ${dossier.id} orderIndex=${dossier.orderIndex} must be contiguous (expected ${idx + 1})`,
        });
      }
      themes.add(dossier.macroThemeId);
    });
    if (themes.size !== 12) {
      ctx.addIssue({
        code: 'custom',
        path: ['themeDossiers'],
        message: 'M7 authored file must cover all 12 unique macro-themes',
      });
    }
    const forbidden = findIeltsForbiddenTerms(mod);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in authored M7 file: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsAuthoredThemeModuleFile = z.infer<
  typeof ieltsAuthoredThemeModuleFileSchema
>;

export const ieltsEnduranceListeningSectionEntrySchema = z
  .object({
    id: z.string().trim().min(4),
    title: z.string().trim().min(6),
    spiralBridges: z.array(ieltsSpiralBridgeRefSchema).min(1).max(3),
    mastery: ieltsListeningMasteryStageSchema,
  })
  .superRefine((entry, ctx) => {
    const qs = entry.mastery.questions;
    const turns = entry.mastery.scriptTurns;
    if (qs.length !== 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['mastery', 'questions'],
        message: `M8 endurance Listening section ${entry.id} must have strictly 10 questions, found ${qs.length}`,
      });
    }
    const distractorCount = turns.filter((t) => t.isDistractorTurn === true).length;
    if (distractorCount < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['mastery', 'scriptTurns'],
        message: `M8 endurance Listening section ${entry.id} requires >= 2 isDistractorTurn buffer turns, found ${distractorCount}`,
      });
    }
    for (let i = 0; i < qs.length; i += 1) {
      const q = qs[i]!;
      if (q.evidenceTurnIndex === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['mastery', 'questions', i, 'evidenceTurnIndex'],
          message: `M8 endurance Listening question ${q.id} must define evidenceTurnIndex`,
        });
      } else if (i > 0) {
        const prev = qs[i - 1]?.evidenceTurnIndex;
        if (prev !== undefined && prev > q.evidenceTurnIndex) {
          ctx.addIssue({
            code: 'custom',
            path: ['mastery', 'questions', i, 'evidenceTurnIndex'],
            message: `M8 endurance Listening chronology inversion in ${entry.id}: ${qs[i - 1]!.id} (turn ${prev}) precedes ${q.id} (turn ${q.evidenceTurnIndex})`,
          });
        }
      }
    }
  });

export const ieltsEnduranceReadingPassageEntrySchema = z.object({
  id: z.string().trim().min(4),
  title: z.string().trim().min(6),
  track: z.enum(['academic', 'general_training']),
  spiralBridges: z.array(ieltsSpiralBridgeRefSchema).min(1).max(3),
  mastery: ieltsReadingMasteryStageSchema,
});

export const ieltsAuthoredEnduranceModuleFileSchema = z
  .object({
    id: z.literal('m8'),
    orderIndex: z.literal(8),
    code: z.literal('M8'),
    title: z.string().trim().min(6),
    listeningSections: z.array(ieltsEnduranceListeningSectionEntrySchema).length(4),
    academicReadingPassages: z
      .array(ieltsEnduranceReadingPassageEntrySchema)
      .length(3),
    generalTrainingReadingPassages: z
      .array(ieltsEnduranceReadingPassageEntrySchema)
      .length(3),
  })
  .superRefine((pack, ctx) => {
    // Listening Sections 1..4 in order + Section 2 north_up mapPlanSpec
    pack.listeningSections.forEach((sec, idx) => {
      const expectedSec = idx + 1;
      if (sec.mastery.section !== expectedSec) {
        ctx.addIssue({
          code: 'custom',
          path: ['listeningSections', idx, 'mastery', 'section'],
          message: `M8 listeningSections[${idx}] must be Section ${expectedSec}, found ${sec.mastery.section}`,
        });
      }
      if (expectedSec === 2 && sec.mastery.mapPlanSpec?.compassOrientation !== 'north_up') {
        ctx.addIssue({
          code: 'custom',
          path: ['listeningSections', idx, 'mastery', 'mapPlanSpec'],
          message: 'M8 Listening Section 2 must provide a north_up mapPlanSpec',
        });
      }
    });

    // Academic Reading 3 passages = 13 + 13 + 14 = 40
    const expectedAcadCounts = [13, 13, 14] as const;
    let acadTotal = 0;
    pack.academicReadingPassages.forEach((p, idx) => {
      if (p.track !== 'academic') {
        ctx.addIssue({
          code: 'custom',
          path: ['academicReadingPassages', idx, 'track'],
          message: `academicReadingPassages[${idx}] must have track="academic"`,
        });
      }
      const qCount = p.mastery.questions.length;
      acadTotal += qCount;
      if (qCount !== expectedAcadCounts[idx]) {
        ctx.addIssue({
          code: 'custom',
          path: ['academicReadingPassages', idx, 'mastery', 'questions'],
          message: `academicReadingPassages[${idx}] (${p.id}) must have ${expectedAcadCounts[idx]} questions, found ${qCount}`,
        });
      }
    });
    if (acadTotal !== 40) {
      ctx.addIssue({
        code: 'custom',
        path: ['academicReadingPassages'],
        message: `M8 Academic Reading pack must total 40 questions, found ${acadTotal}`,
      });
    }

    // General Training Reading 3 sections = 14 + 13 + 13 = 40 + subTextTitle on Sections 1 & 2
    const expectedGtCounts = [14, 13, 13] as const;
    let gtTotal = 0;
    pack.generalTrainingReadingPassages.forEach((p, idx) => {
      if (p.track !== 'general_training') {
        ctx.addIssue({
          code: 'custom',
          path: ['generalTrainingReadingPassages', idx, 'track'],
          message: `generalTrainingReadingPassages[${idx}] must have track="general_training"`,
        });
      }
      const qCount = p.mastery.questions.length;
      gtTotal += qCount;
      if (qCount !== expectedGtCounts[idx]) {
        ctx.addIssue({
          code: 'custom',
          path: ['generalTrainingReadingPassages', idx, 'mastery', 'questions'],
          message: `generalTrainingReadingPassages[${idx}] (${p.id}) must have ${expectedGtCounts[idx]} questions, found ${qCount}`,
        });
      }
      if (idx === 0 || idx === 1) {
        p.mastery.paragraphs.forEach((para, pIdx) => {
          if (!para.subTextTitle || para.subTextTitle.trim().length < 3) {
            ctx.addIssue({
              code: 'custom',
              path: [
                'generalTrainingReadingPassages',
                idx,
                'mastery',
                'paragraphs',
                pIdx,
                'subTextTitle',
              ],
              message: `GT Reading Section ${idx + 1} paragraph "${para.label}" must define subTextTitle`,
            });
          }
        });
      }
    });
    if (gtTotal !== 40) {
      ctx.addIssue({
        code: 'custom',
        path: ['generalTrainingReadingPassages'],
        message: `M8 General Training Reading pack must total 40 questions, found ${gtTotal}`,
      });
    }

    const forbidden = findIeltsForbiddenTerms(pack);
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `Forbidden terms in authored M8 endurance pack: ${forbidden.join(', ')}`,
      });
    }
  });

export type ValidatedIeltsAuthoredEnduranceModuleFile = z.infer<
  typeof ieltsAuthoredEnduranceModuleFileSchema
>;

// Compile-time type compatibility checks between Zod outputs and src/types/ielts.ts
export type _AssertBlueprintCatalogMatch =
  ValidatedIeltsBlueprintCatalog extends IeltsBlueprintCatalog ? true : never;
export type _AssertRichLessonMatch =
  ValidatedIeltsRichLessonContent extends IeltsRichLessonContent ? true : never;
export type _AssertThemeDossierMatch =
  ValidatedIeltsRichThemeDossierContent extends IeltsRichThemeDossierContent
    ? true
    : never;
export type _AssertAuthoredLessonMatch =
  ValidatedIeltsAuthoredLessonEntry extends IeltsAuthoredLessonEntry
    ? true
    : never;
export type _AssertAuthoredSkillModuleMatch =
  ValidatedIeltsAuthoredSkillModuleFile extends IeltsAuthoredSkillModuleFile
    ? true
    : never;
export type _AssertAuthoredThemeModuleMatch =
  ValidatedIeltsAuthoredThemeModuleFile extends IeltsAuthoredThemeModuleFile
    ? true
    : never;
export type _AssertEnduranceModuleMatch =
  ValidatedIeltsAuthoredEnduranceModuleFile extends IeltsAuthoredEnduranceModuleFile
    ? true
    : never;
