import type {
  IeltsAdvisoryPrerequisiteConfig,
  IeltsBlueprintCatalog,
  IeltsMacroThemeBlueprint,
  IeltsModuleBlueprint,
} from '../../src/types/ielts.ts';

/**
 * Open-access advisory policy for the IELTS Preparation Module (M1–M8).
 * Learners may enter any IELTS module immediately without hard locks while
 * receiving a 5-minute readiness triage and targeted u1–u24 spiral-repair bridges.
 */
export const IELTS_ADVISORY_PREREQUISITE_CONFIG: IeltsAdvisoryPrerequisiteConfig =
  {
    recommendedCoreUnitCount: 24,
    hardLocked: false,
    policy: 'open_advisory_freedom_to_learn',
    readinessTriageMinutes: 5,
    scopeWarningSummary:
      'Completing the 24 core Mualim units builds fluent everyday and academic habits before targeting IELTS Band 6.0 to 7.5+. All IELTS modules remain openly accessible with a 5-minute readiness triage and direct spiral-repair bridges back to core units whenever a foundational gap appears.',
  };

/**
 * Twelve recurring international IELTS macro-themes shared across Reading,
 * Writing Tasks 1 & 2, Listening, Speaking, and Module M7 Idea Bank dossiers.
 */
export const IELTS_MACRO_THEMES: IeltsMacroThemeBlueprint[] = [
  {
    id: 'urbanization_housing',
    orderIndex: 1,
    title: 'Urbanization, Housing & Livable Cities',
    domainFocus:
      'City growth, affordable housing policy, mixed-use zoning, green corridors, and municipal services.',
  },
  {
    id: 'climate_energy_biodiversity',
    orderIndex: 2,
    title: 'Climate Systems, Clean Energy & Biodiversity',
    domainFocus:
      'Renewable grid transitions, water conservation, habitat restoration, and emissions accountability.',
  },
  {
    id: 'ai_automation_future_work',
    orderIndex: 3,
    title: 'AI, Automation & the Future of Work',
    domainFocus:
      'Workplace automation, algorithmic oversight, reskilling systems, and productivity trade-offs.',
  },
  {
    id: 'public_health_longevity',
    orderIndex: 4,
    title: 'Public Health, Preventive Care & Longevity',
    domainFocus:
      'Preventive medicine, nutrition policy, mental wellbeing, vaccination access, and healthcare funding.',
  },
  {
    id: 'higher_education_equity',
    orderIndex: 5,
    title: 'Higher Education, Research & Access Equity',
    domainFocus:
      'University tuition models, vocational pathways, academic integrity, and international scholarship access.',
  },
  {
    id: 'globalization_culture_tourism',
    orderIndex: 6,
    title: 'Globalization, Cultural Exchange & Sustainable Tourism',
    domainFocus:
      'Cross-border trade, local language preservation, sustainable travel, and regional identity.',
  },
  {
    id: 'crime_law_rehabilitation',
    orderIndex: 7,
    title: 'Crime Prevention, Justice & Rehabilitation',
    domainFocus:
      'Community policing, deterrence versus rehabilitation, youth diversion, and cybercrime governance.',
  },
  {
    id: 'work_life_gig_economy',
    orderIndex: 8,
    title: 'Work-Life Balance & the Modern Gig Economy',
    domainFocus:
      'Flexible schedules, remote employment rights, burnout prevention, and contract labour protections.',
  },
  {
    id: 'media_advertising_trust',
    orderIndex: 9,
    title: 'Media Ecosystems, Advertising & Public Trust',
    domainFocus:
      'Editorial standards, digital verification, consumer persuasion, and algorithmic news feeds.',
  },
  {
    id: 'transport_infrastructure',
    orderIndex: 10,
    title: 'Public Transport & Mobility Infrastructure',
    domainFocus:
      'Mass transit investment, cycling networks, congestion pricing, freight logistics, and road safety.',
  },
  {
    id: 'arts_heritage_funding',
    orderIndex: 11,
    title: 'Public Arts, Museums & Heritage Funding',
    domainFocus:
      'State arts subsidies, museum accessibility, architectural conservation, and creative economies.',
  },
  {
    id: 'demographics_aging_family',
    orderIndex: 12,
    title: 'Demographics, Aging Societies & Changing Families',
    domainFocus:
      'Population longevity, pension sustainability, multigenerational care, and shifting household patterns.',
  },
];

/**
 * Empty M1–M8 IELTS curriculum skeleton blueprint.
 * Phase 1 strictly defines structural slots, taxonomy coverage, timing plans,
 * and verified u1–u24 spiral-repair bridges (zero lesson prose).
 */
export const IELTS_MODULES_BLUEPRINT: IeltsModuleBlueprint[] = [
  /* ==========================================================================
   * M1 — Orientation, 9-Band Rubric Mechanics & Readiness Triage (4 lessons)
   * ======================================================================== */
  {
    id: 'm1',
    orderIndex: 1,
    code: 'M1',
    title: 'IELTS Exam Orientation, 9-Band Scoring & Readiness Triage',
    paperFocus: 'orientation',
    track: 'both',
    deliveryWave: 1,
    lessons: [
      {
        id: 'ielts-m1-l1',
        moduleId: 'm1',
        orderIndex: 1,
        title:
          'Exam Mechanics, 9-Band Rounding & Writing Task 2 Double Weighting',
        paper: 'orientation',
        track: 'both',
        macroThemeId: 'higher_education_equity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING'],
        estimatedTotalMin: 15,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 5,
          recallMin: 2,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l1',
            prerequisiteSkillLabel:
              'Interpreting score tables, proportions, and weighted averages clearly',
          },
          {
            coreUnitId: 'u9',
            coreLessonId: 'u9-l1',
            prerequisiteSkillLabel:
              'Building a sustainable daily practice schedule',
          },
        ],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m1-l2',
        moduleId: 'm1',
        orderIndex: 2,
        title:
          'Breaking the Band 6.0 Ceiling: Decoding Official Negative Descriptors',
        paper: 'orientation',
        track: 'both',
        macroThemeId: 'ai_automation_future_work',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'LR', 'GRA'],
        estimatedTotalMin: 16,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 6,
          recallMin: 2,
        },
        spiralBridges: [
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l2',
            prerequisiteSkillLabel:
              'Paraphrasing core claims accurately without copying source wording',
          },
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l2',
            prerequisiteSkillLabel:
              'Using nuanced academic register and precise lexical choices',
          },
        ],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m1-l3',
        moduleId: 'm1',
        orderIndex: 3,
        title:
          'Academic vs. General Training Clock Management & Section Triage Pacing',
        paper: 'orientation',
        track: 'both',
        macroThemeId: 'work_life_gig_economy',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TIME_PACING', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 15,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 5,
          recallMin: 2,
        },
        spiralBridges: [
          {
            coreUnitId: 'u15',
            coreLessonId: 'u15-l4',
            prerequisiteSkillLabel:
              'Executing a step-by-step timed action plan under pressure',
          },
          {
            coreUnitId: 'u24',
            coreLessonId: 'u24-l3',
            prerequisiteSkillLabel:
              'Recognizing timeline bottlenecks early and reallocating effort',
          },
        ],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m1-l4',
        moduleId: 'm1',
        orderIndex: 4,
        title:
          '5-Minute Readiness Triage & Personalized Weakest-Criterion Study Map',
        paper: 'orientation',
        track: 'both',
        macroThemeId: 'public_health_longevity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'FC', 'LR', 'GRA'],
        estimatedTotalMin: 17,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 6,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u16',
            coreLessonId: 'u16-l2',
            prerequisiteSkillLabel:
              'Auditing current strengths and gaps honestly with concrete evidence',
          },
          {
            coreUnitId: 'u13',
            coreLessonId: 'u13-l2',
            prerequisiteSkillLabel:
              'Prioritizing study trade-offs based on highest score return',
          },
        ],
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M2 — IELTS Reading Precision (9 lessons covering all 12 archetypes + GT S1/S2)
   * ======================================================================== */
  {
    id: 'm2',
    orderIndex: 2,
    code: 'M2',
    title: 'IELTS Reading Precision: All 12 Archetypes & Proof-Span Evidence',
    paperFocus: 'reading',
    track: 'both',
    deliveryWave: 2,
    lessons: [
      {
        id: 'ielts-m2-l1',
        moduleId: 'm2',
        orderIndex: 1,
        title:
          'True / False / Not Given & Short-Answer Fact Verification Under Time Limits',
        paper: 'reading',
        track: 'academic',
        macroThemeId: 'climate_energy_biodiversity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT', 'TIME_PACING'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l1',
            prerequisiteSkillLabel:
              'Separating explicit text evidence from unsupported assumptions',
          },
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l1',
            prerequisiteSkillLabel:
              'Locating a writer’s exact factual claim and supporting proof',
          },
        ],
        readingArchetypes: ['true_false_not_given', 'short_answer'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l2',
        moduleId: 'm2',
        orderIndex: 2,
        title:
          'Yes / No / Not Given & Single-Choice Writer Attitude Inference',
        paper: 'reading',
        track: 'academic',
        macroThemeId: 'ai_automation_future_work',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l5',
            prerequisiteSkillLabel:
              'Detecting author stance, hedging qualifiers, and subtle bias',
          },
          {
            coreUnitId: 'u2',
            coreLessonId: 'u2-l1',
            prerequisiteSkillLabel:
              'Distinguishing stated opinions from verifiable facts',
          },
        ],
        readingArchetypes: ['yes_no_not_given', 'multiple_choice_single'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l3',
        moduleId: 'm2',
        orderIndex: 3,
        title:
          'Matching Headings vs. Matching Paragraph Information: Main Idea vs. Detail',
        paper: 'reading',
        track: 'both',
        macroThemeId: 'urbanization_housing',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l4',
            prerequisiteSkillLabel:
              'Distilling whole-paragraph central claims into concise summaries',
          },
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l2',
            prerequisiteSkillLabel:
              'Recognizing synonym paraphrases rather than word-matching traps',
          },
        ],
        readingArchetypes: ['matching_headings', 'matching_paragraph_info'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l4',
        moduleId: 'm2',
        orderIndex: 4,
        title:
          'Matching Features (Researchers/Dates) & Matching Sentence Endings',
        paper: 'reading',
        track: 'both',
        macroThemeId: 'higher_education_equity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'GRA'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l2',
            prerequisiteSkillLabel:
              'Tracking neutral attribution and which source holds each view',
          },
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l5',
            prerequisiteSkillLabel:
              'Comparing contrasting viewpoints across multiple named researchers',
          },
        ],
        readingArchetypes: ['matching_features', 'matching_sentence_endings'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l5',
        moduleId: 'm2',
        orderIndex: 5,
        title:
          'Summary Completion (Passage Words & Word-Box Synonyms) With Grammar Clues',
        paper: 'reading',
        track: 'academic',
        macroThemeId: 'public_health_longevity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT', 'LR'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l2',
            prerequisiteSkillLabel:
              'Mapping condensed summary phrasing back to original passage clauses',
          },
          {
            coreUnitId: 'u3',
            coreLessonId: 'u3-l2',
            prerequisiteSkillLabel:
              'Using clause connectors to predict missing grammatical word classes',
          },
        ],
        readingArchetypes: ['summary_completion_text', 'summary_completion_box'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l6',
        moduleId: 'm2',
        orderIndex: 6,
        title:
          'Note, Table, Flowchart & Technical Diagram Labelling Precision',
        paper: 'reading',
        track: 'both',
        macroThemeId: 'transport_infrastructure',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 28,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 16,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u14',
            coreLessonId: 'u14-l1',
            prerequisiteSkillLabel:
              'Following sequential mechanical and technical process stages',
          },
          {
            coreUnitId: 'u14',
            coreLessonId: 'u14-l2',
            prerequisiteSkillLabel:
              'Tracing cause, mechanism, and result across process steps',
          },
        ],
        readingArchetypes: ['note_table_flowchart_diagram'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l7',
        moduleId: 'm2',
        orderIndex: 7,
        title:
          'Multi-Select Multiple Choice & High-Difficulty Distractor Elimination',
        paper: 'reading',
        track: 'both',
        macroThemeId: 'media_advertising_trust',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING'],
        estimatedTotalMin: 30,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 18,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l5',
            prerequisiteSkillLabel:
              'Spotting overgeneralization and qualifier traps ("always", "solely")',
          },
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l5',
            prerequisiteSkillLabel:
              'Filtering out-of-context quotes and partial-truth distractors',
          },
        ],
        readingArchetypes: ['multiple_choice_multi', 'true_false_not_given'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l8',
        moduleId: 'm2',
        orderIndex: 8,
        title:
          'General Training Section 1 Multi-Text Survival Scanning & 34/40 Score Precision',
        paper: 'reading',
        track: 'general_training',
        macroThemeId: 'transport_infrastructure',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 26,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 15,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u22',
            coreLessonId: 'u22-l3',
            prerequisiteSkillLabel:
              'Scanning multi-notice transit schedules, transfer rules, and fare exceptions quickly',
          },
          {
            coreUnitId: 'u22',
            coreLessonId: 'u22-l1',
            prerequisiteSkillLabel:
              'Comparing service conditions, prices, and warranty restrictions accurately',
          },
        ],
        readingArchetypes: [
          'true_false_not_given',
          'matching_paragraph_info',
          'short_answer',
        ],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m2-l9',
        moduleId: 'm2',
        orderIndex: 9,
        title:
          'General Training Section 2 Workplace Handbooks, Contracts & Policy Details',
        paper: 'reading',
        track: 'general_training',
        macroThemeId: 'work_life_gig_economy',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 28,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 16,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u24',
            coreLessonId: 'u24-l4',
            prerequisiteSkillLabel:
              'Extracting concrete action rules and obligations from workplace handbooks',
          },
          {
            coreUnitId: 'u22',
            coreLessonId: 'u22-l2',
            prerequisiteSkillLabel:
              'Verifying procedural eligibility and refund or leave conditions in formal policies',
          },
        ],
        readingArchetypes: [
          'matching_paragraph_info',
          'note_table_flowchart_diagram',
          'short_answer',
        ],
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M3 — IELTS Writing Task 1 (7 lessons covering all 10 Ac + GT genres)
   * ======================================================================== */
  {
    id: 'm3',
    orderIndex: 3,
    code: 'M3',
    title: 'IELTS Writing Task 1: Academic Visual Data & General Training Letters',
    paperFocus: 'writing_task1',
    track: 'both',
    deliveryWave: 3,
    lessons: [
      {
        id: 'ielts-m3-l1',
        moduleId: 'm3',
        orderIndex: 1,
        title:
          'Academic Line Graphs & Bar Charts: The Band 7.5+ Overview & Trend Precision',
        paper: 'writing_task1',
        track: 'academic',
        macroThemeId: 'climate_energy_biodiversity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'CC', 'LR', 'GRA'],
        estimatedTotalMin: 33,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l1',
            prerequisiteSkillLabel:
              'Summarizing visual trends, peaks, and key comparisons objectively',
          },
          {
            coreUnitId: 'u3',
            coreLessonId: 'u3-l1',
            prerequisiteSkillLabel:
              'Maintaining clean past vs. present tense control across time axes',
          },
        ],
        writingTask1Genres: ['line_graph', 'bar_chart'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l2',
        moduleId: 'm3',
        orderIndex: 2,
        title:
          'Academic Pie Charts & Data Tables: Proportion Grouping & Comparative Structures',
        paper: 'writing_task1',
        track: 'academic',
        macroThemeId: 'demographics_aging_family',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'LR', 'GRA'],
        estimatedTotalMin: 33,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u13',
            coreLessonId: 'u13-l4',
            prerequisiteSkillLabel:
              'Grouping contrasting figures cleanly instead of listing raw numbers',
          },
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l1',
            prerequisiteSkillLabel:
              'Expressing shares, rankings, and proportional gaps accurately',
          },
        ],
        writingTask1Genres: ['pie_chart', 'data_table'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l3',
        moduleId: 'm3',
        orderIndex: 3,
        title:
          'Academic Mixed Charts: Cross-Visual Synthesis Without Mechanical Listing',
        paper: 'writing_task1',
        track: 'academic',
        macroThemeId: 'higher_education_equity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'CC', 'GRA'],
        estimatedTotalMin: 33,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l5',
            prerequisiteSkillLabel:
              'Synthesizing relationships across two separate information sources',
          },
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l5',
            prerequisiteSkillLabel:
              'Reporting data relationships objectively without speculative causes',
          },
        ],
        writingTask1Genres: ['mixed_charts'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l4',
        moduleId: 'm3',
        orderIndex: 4,
        title:
          'Academic Process Diagrams: Passive Voice Sequencing & Stage Cohesion',
        paper: 'writing_task1',
        track: 'academic',
        macroThemeId: 'transport_infrastructure',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'CC', 'GRA'],
        estimatedTotalMin: 33,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u14',
            coreLessonId: 'u14-l1',
            prerequisiteSkillLabel:
              'Explaining a multi-stage system from initial input to final output',
          },
          {
            coreUnitId: 'u14',
            coreLessonId: 'u14-l4',
            prerequisiteSkillLabel:
              'Writing clear passive-voice process descriptions with smooth linkers',
          },
        ],
        writingTask1Genres: ['process_diagram'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l5',
        moduleId: 'm3',
        orderIndex: 5,
        title:
          'Academic Map Transformations: Spatial Lexis & Present Perfect Passive Changes',
        paper: 'writing_task1',
        track: 'academic',
        macroThemeId: 'urbanization_housing',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'LR', 'GRA'],
        estimatedTotalMin: 33,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u4',
            coreLessonId: 'u4-l3',
            prerequisiteSkillLabel:
              'Describing architectural structures and redevelopment using passive forms',
          },
          {
            coreUnitId: 'u11',
            coreLessonId: 'u11-l2',
            prerequisiteSkillLabel:
              'Using exact directional and spatial prepositions unambiguously',
          },
        ],
        writingTask1Genres: ['map_transformation'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l6',
        moduleId: 'm3',
        orderIndex: 6,
        title:
          'General Training Formal Letters: Consistent Register & Full 3-Bullet Coverage',
        paper: 'writing_task1',
        track: 'general_training',
        macroThemeId: 'work_life_gig_economy',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'CC', 'LR'],
        estimatedTotalMin: 32,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u5',
            coreLessonId: 'u5-l2',
            prerequisiteSkillLabel:
              'Structuring formal correspondence with clear purpose and sign-off',
          },
          {
            coreUnitId: 'u5',
            coreLessonId: 'u5-l5',
            prerequisiteSkillLabel:
              'Converting complaints into diplomatic formal requests',
          },
        ],
        writingTask1Genres: ['gt_formal_letter'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m3-l7',
        moduleId: 'm3',
        orderIndex: 7,
        title:
          'General Training Semi-Formal & Personal Letters: Tone Calibration & Natural Idiom',
        paper: 'writing_task1',
        track: 'general_training',
        macroThemeId: 'globalization_culture_tourism',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TA', 'LR', 'GRA'],
        estimatedTotalMin: 32,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 20,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u9',
            coreLessonId: 'u9-l5',
            prerequisiteSkillLabel:
              'Calibrating politeness and register between peers, hosts, and officials',
          },
          {
            coreUnitId: 'u23',
            coreLessonId: 'u23-l1',
            prerequisiteSkillLabel:
              'Writing warm apologies, invitations, and explanations naturally',
          },
        ],
        writingTask1Genres: ['gt_semi_formal_letter', 'gt_personal_letter'],
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M4 — IELTS Writing Task 2 (8 lessons covering all 5 genres + LR/GRA/CC)
   * ======================================================================== */
  {
    id: 'm4',
    orderIndex: 4,
    code: 'M4',
    title: 'IELTS Writing Task 2: Essay Architecture, Cohesion & Band 8.0 Range',
    paperFocus: 'writing_task2',
    track: 'both',
    deliveryWave: 3,
    lessons: [
      {
        id: 'ielts-m4-l1',
        moduleId: 'm4',
        orderIndex: 1,
        title:
          'Prompt Paraphrasing, Copied-Word Discounting & Clear Thesis Architecture',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'higher_education_equity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'LR', 'CC'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u7',
            coreLessonId: 'u7-l2',
            prerequisiteSkillLabel:
              'Rebuilding prompt concepts in original syntax to avoid copied-word penalties',
          },
          {
            coreUnitId: 'u18',
            coreLessonId: 'u18-l1',
            prerequisiteSkillLabel:
              'Framing a crisp central thesis before expanding supporting arguments',
          },
        ],
        writingTask2Genres: ['opinion_agree_disagree', 'discussion_both_views'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l2',
        moduleId: 'm4',
        orderIndex: 2,
        title:
          'Qualified Opinion Essays (Agree / Disagree): Consistent Position Without Extremism',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'crime_law_rehabilitation',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'GRA'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u8',
            coreLessonId: 'u8-l4',
            prerequisiteSkillLabel:
              'Developing a focused claim-evidence-explanation argument paragraph',
          },
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l2',
            prerequisiteSkillLabel:
              'Qualifying claims precisely instead of using sweeping generalizations',
          },
        ],
        writingTask2Genres: ['opinion_agree_disagree'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l3',
        moduleId: 'm4',
        orderIndex: 3,
        title:
          'Discussion & Own View Essays: Balanced Steelmanning Without Fence-Sitting',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'ai_automation_future_work',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'LR'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u8',
            coreLessonId: 'u8-l5',
            prerequisiteSkillLabel:
              'Representing opposing views fairly before defending your own stance',
          },
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l1',
            prerequisiteSkillLabel:
              'Bridging divergent perspectives into a coherent final conclusion',
          },
        ],
        writingTask2Genres: ['discussion_both_views'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l4',
        moduleId: 'm4',
        orderIndex: 4,
        title:
          'Problem, Causes & Policy Solutions: Logical Causal Chains Over Generic Lists',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'public_health_longevity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'LR'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l4',
            prerequisiteSkillLabel:
              'Writing evidence-backed cause-and-effect chains with hedged precision',
          },
          {
            coreUnitId: 'u5',
            coreLessonId: 'u5-l4',
            prerequisiteSkillLabel:
              'Linking specific policy remedies directly to root causes',
          },
        ],
        writingTask2Genres: ['problem_causes_solutions'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l5',
        moduleId: 'm4',
        orderIndex: 5,
        title:
          'Advantages Outweigh Disadvantages: Comparative Value Weighting & Trade-Offs',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'globalization_culture_tourism',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'GRA'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u13',
            coreLessonId: 'u13-l2',
            prerequisiteSkillLabel:
              'Weighing competing benefits and drawbacks explicitly',
          },
          {
            coreUnitId: 'u18',
            coreLessonId: 'u18-l5',
            prerequisiteSkillLabel:
              'Addressing trade-offs and risks while justifying a clear verdict',
          },
        ],
        writingTask2Genres: ['advantages_outweigh_disadvantages'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l6',
        moduleId: 'm4',
        orderIndex: 6,
        title:
          'Two-Part Direct Questions: Equal Task Response Across Dual Sub-Prompts',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'arts_heritage_funding',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['TR', 'CC', 'LR'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l4',
            prerequisiteSkillLabel:
              'Structuring multi-part synthesis essays so no sub-question is under-developed',
          },
          {
            coreUnitId: 'u4',
            coreLessonId: 'u4-l4',
            prerequisiteSkillLabel:
              'Articulating public-value arguments for heritage and cultural stewardship',
          },
        ],
        writingTask2Genres: ['two_part_direct_question'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l7',
        moduleId: 'm4',
        orderIndex: 7,
        title:
          'Band 7.5+ Lexical Chaining, Nominalization & Eliminating Mechanical Linkers',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'media_advertising_trust',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['CC', 'LR'],
        estimatedTotalMin: 42,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 28,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u3',
            coreLessonId: 'u3-l2',
            prerequisiteSkillLabel:
              'Upgrading mechanical transition words into natural clause-level cohesion',
          },
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l4',
            prerequisiteSkillLabel:
              'Replacing repetitive verbs with concise academic noun phrases',
          },
        ],
        writingTask2Genres: ['discussion_both_views', 'problem_causes_solutions'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m4-l8',
        moduleId: 'm4',
        orderIndex: 8,
        title:
          'Band 8.0 Grammatical Range: Complex Clauses, Concession & Error-Free Editing',
        paper: 'writing_task2',
        track: 'both',
        macroThemeId: 'demographics_aging_family',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['GRA', 'CC', 'TR'],
        estimatedTotalMin: 44,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 6,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l2',
            prerequisiteSkillLabel:
              'Combining hedged modals, conditionals, and subordinate clauses cleanly',
          },
          {
            coreUnitId: 'u15',
            coreLessonId: 'u15-l2',
            prerequisiteSkillLabel:
              'Controlling complex conditional clauses without punctuation splices',
          },
        ],
        writingTask2Genres: [
          'opinion_agree_disagree',
          'advantages_outweigh_disadvantages',
        ],
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M5 — IELTS Listening Single-Play Mastery (6 lessons, Sections 1–4, 6 types)
   * ======================================================================== */
  {
    id: 'm5',
    orderIndex: 5,
    code: 'M5',
    title: 'IELTS Listening Single-Play Mastery: Distractors, Maps & Lectures',
    paperFocus: 'listening',
    track: 'both',
    deliveryWave: 4,
    lessons: [
      {
        id: 'ielts-m5-l1',
        moduleId: 'm5',
        orderIndex: 1,
        title:
          'Section 1 Transactional Forms: Mid-Sentence Self-Corrections & Alphanumerics',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'urbanization_housing',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 27,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 15,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u22',
            coreLessonId: 'u22-l5',
            prerequisiteSkillLabel:
              'Confirming booking codes, dates, and spoken revisions accurately',
          },
          {
            coreUnitId: 'u21',
            coreLessonId: 'u21-l5',
            prerequisiteSkillLabel:
              'Capturing appointment times and rescheduled details on first listen',
          },
        ],
        listeningSections: [1],
        listeningArchetypes: ['form_note_table_completion', 'short_answer'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m5-l2',
        moduleId: 'm5',
        orderIndex: 2,
        title:
          'Section 2 Public Briefings: Spatial Map & Floor-Plan Compass Vectors',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'arts_heritage_funding',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'TIME_PACING'],
        estimatedTotalMin: 27,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 15,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u11',
            coreLessonId: 'u11-l2',
            prerequisiteSkillLabel:
              'Following relative spatial directions, landmarks, and turns accurately',
          },
          {
            coreUnitId: 'u4',
            coreLessonId: 'u4-l1',
            prerequisiteSkillLabel:
              'Recognizing spoken place descriptors and layout features',
          },
        ],
        listeningSections: [2],
        listeningArchetypes: ['map_plan_diagram_labelling', 'multiple_choice'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m5-l3',
        moduleId: 'm5',
        orderIndex: 3,
        title:
          'Section 3 Academic Tutorials: Multi-Speaker Consensus & Attitude Matching',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'higher_education_equity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'LR'],
        estimatedTotalMin: 28,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 16,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u1',
            coreLessonId: 'u1-l5',
            prerequisiteSkillLabel:
              'Distinguishing polite partial agreement from genuine rejection in dialogue',
          },
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l3',
            prerequisiteSkillLabel:
              'Tracking seminar peer-critique turns and final consensus decisions',
          },
        ],
        listeningSections: [3],
        listeningArchetypes: ['matching_speakers_opinions', 'multiple_choice'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m5-l4',
        moduleId: 'm5',
        orderIndex: 4,
        title:
          'Section 3 Research Flow-Charts, Project Tables & Dual-Option MCQs',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'climate_energy_biodiversity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT'],
        estimatedTotalMin: 28,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 16,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u3',
            coreLessonId: 'u3-l3',
            prerequisiteSkillLabel:
              'Following step-by-step experimental procedures in spoken sequence',
          },
          {
            coreUnitId: 'u14',
            coreLessonId: 'u14-l2',
            prerequisiteSkillLabel:
              'Linking spoken experimental adjustments to intended research outcomes',
          },
        ],
        listeningSections: [3],
        listeningArchetypes: ['form_note_table_completion', 'multiple_choice'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m5-l5',
        moduleId: 'm5',
        orderIndex: 5,
        title:
          'Section 4 Academic Lectures: Signpost Anchors & Word-Class Gap Prediction',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'public_health_longevity',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT', 'TIME_PACING'],
        estimatedTotalMin: 28,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 16,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u1',
            coreLessonId: 'u1-l1',
            prerequisiteSkillLabel:
              'Retaining key spoken concepts during uninterrupted extended input',
          },
          {
            coreUnitId: 'u17',
            coreLessonId: 'u17-l1',
            prerequisiteSkillLabel:
              'Identifying signpost shifts between background claims and findings',
          },
        ],
        listeningSections: [4],
        listeningArchetypes: ['sentence_summary_completion', 'short_answer'],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m5-l6',
        moduleId: 'm5',
        orderIndex: 6,
        title:
          'Full 4-Part Single-Play Stamina, Plural-S Traps & High-Mortality Spelling',
        paper: 'listening',
        track: 'both',
        macroThemeId: 'transport_infrastructure',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['RAW_ACCURACY', 'SPELLING_WORD_LIMIT', 'TIME_PACING'],
        estimatedTotalMin: 42,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 30,
          recallMin: 4,
        },
        spiralBridges: [
          {
            coreUnitId: 'u24',
            coreLessonId: 'u24-l5',
            prerequisiteSkillLabel:
              'Recovering focus immediately after a missed word without losing the next cue',
          },
          {
            coreUnitId: 'u11',
            coreLessonId: 'u11-l5',
            prerequisiteSkillLabel:
              'Checking word-limit and grammatical-fit constraints systematically',
          },
        ],
        listeningSections: [1, 2, 3, 4],
        listeningArchetypes: [
          'form_note_table_completion',
          'sentence_summary_completion',
          'matching_speakers_opinions',
        ],
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M6 — IELTS Speaking Fluency, Long Turn & Pushback (6 lessons, all 4 modes)
   * ======================================================================== */
  {
    id: 'm6',
    orderIndex: 6,
    code: 'M6',
    title: 'IELTS Speaking Mastery: Interview Expansion, Cue Cards & Pushback',
    paperFocus: 'speaking',
    track: 'both',
    deliveryWave: 5,
    lessons: [
      {
        id: 'ielts-m6-l1',
        moduleId: 'm6',
        orderIndex: 1,
        title:
          'Part 1 Interview Fluency: Natural 3-Sentence Expansion Without Memorized Scripts',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'work_life_gig_economy',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'LR', 'P'],
        estimatedTotalMin: 24,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 12,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u16',
            coreLessonId: 'u16-l1',
            prerequisiteSkillLabel:
              'Delivering natural personal introductions without robotic phrasing',
          },
          {
            coreUnitId: 'u8',
            coreLessonId: 'u8-l1',
            prerequisiteSkillLabel:
              'Using natural everyday expressions smoothly in live conversation',
          },
          {
            coreUnitId: 'u10',
            coreLessonId: 'u10-l2',
            prerequisiteSkillLabel:
              'Describing people, habits, and community roles naturally without rehearsed clichés',
          },
        ],
        speakingPartFocus: 'part1_interview',
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m6-l2',
        moduleId: 'm6',
        orderIndex: 2,
        title:
          'Part 2 Cue Card Architecture: 60-Second Notepad & Temporal Narrative Spine',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'globalization_culture_tourism',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'GRA'],
        estimatedTotalMin: 24,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 12,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u12',
            coreLessonId: 'u12-l1',
            prerequisiteSkillLabel:
              'Setting time, place, and narrative background smoothly in past tense',
          },
          {
            coreUnitId: 'u6',
            coreLessonId: 'u6-l1',
            prerequisiteSkillLabel:
              'Organizing an uninterrupted multi-minute spoken monologue with clear transitions',
          },
        ],
        speakingPartFocus: 'part2_long_turn',
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m6-l3',
        moduleId: 'm6',
        orderIndex: 3,
        title:
          'Part 2 Sustained 120-Second Delivery: Band 7.5+ Collocations & Smooth Self-Repair',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'arts_heritage_funding',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'LR', 'GRA'],
        estimatedTotalMin: 24,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 12,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u4',
            coreLessonId: 'u4-l2',
            prerequisiteSkillLabel:
              'Describing vivid places and personal experiences with rich detail',
          },
          {
            coreUnitId: 'u16',
            coreLessonId: 'u16-l5',
            prerequisiteSkillLabel:
              'Extending concrete anecdotes with reflection and takeaway',
          },
        ],
        speakingPartFocus: 'part2_long_turn',
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m6-l4',
        moduleId: 'm6',
        orderIndex: 4,
        title:
          'Part 3 Analytical Discussion: Societal Zoom-Out & Cause-Effect Framing',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'crime_law_rehabilitation',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'LR', 'GRA'],
        estimatedTotalMin: 24,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 12,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u19',
            coreLessonId: 'u19-l2',
            prerequisiteSkillLabel:
              'Explaining societal cause-effect chains aloud with careful hedging',
          },
          {
            coreUnitId: 'u6',
            coreLessonId: 'u6-l5',
            prerequisiteSkillLabel:
              'Supporting abstract claims with clear public examples',
          },
        ],
        speakingPartFocus: 'part3_discussion',
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m6-l5',
        moduleId: 'm6',
        orderIndex: 5,
        title:
          'Part 3 Speculation, Hedging & Handling Examiner Pushback Probes Calmly',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'media_advertising_trust',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'LR', 'GRA'],
        estimatedTotalMin: 24,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 5,
          masteryMin: 12,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u8',
            coreLessonId: 'u8-l3',
            prerequisiteSkillLabel:
              'Responding calmly to counter-arguments and follow-up challenges',
          },
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l6',
            prerequisiteSkillLabel:
              'Buying thinking time naturally and answering unexpected Q&A probes',
          },
        ],
        speakingPartFocus: 'part3_discussion',
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m6-l6',
        moduleId: 'm6',
        orderIndex: 6,
        title:
          'Band 8.0 Pronunciation, Connected Speech & Full 11–14 Minute 3-Part Rehearsal',
        paper: 'speaking',
        track: 'both',
        macroThemeId: 'demographics_aging_family',
        targetBandRange: '6.0_to_7.5_plus',
        targetCriteria: ['FC', 'LR', 'GRA', 'P'],
        estimatedTotalMin: 25,
        stageTimingPlan: {
          overviewMin: 2,
          eli5Min: 2,
          coreConceptMin: 4,
          masteryMin: 14,
          recallMin: 3,
        },
        spiralBridges: [
          {
            coreUnitId: 'u6',
            coreLessonId: 'u6-l2',
            prerequisiteSkillLabel:
              'Sustaining poise, vocal clarity, and stress timing under live questioning',
          },
          {
            coreUnitId: 'u20',
            coreLessonId: 'u20-l5',
            prerequisiteSkillLabel:
              'Synthesizing multi-perspective viewpoints fluently in extended speech',
          },
        ],
        speakingPartFocus: 'full_3_part_simulation',
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M7 — Band 7.5+ Thematic Idea Bank & Collocation Vault (12 theme dossiers)
   * ======================================================================== */
  {
    id: 'm7',
    orderIndex: 7,
    code: 'M7',
    title: 'Band 7.5+ Idea Bank, Collocation Clusters & Thesis Debate Vault',
    paperFocus: 'idea_bank',
    track: 'both',
    deliveryWave: 6,
    themeDossiers: [
      {
        id: 'ielts-m7-t1',
        moduleId: 'm7',
        orderIndex: 1,
        macroThemeId: 'urbanization_housing',
        title: 'Urbanization & Housing: Band 7.5+ Collocations & Policy Angles',
        linkedLessonIds: ['ielts-m2-l3', 'ielts-m3-l5', 'ielts-m5-l1'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t2',
        moduleId: 'm7',
        orderIndex: 2,
        macroThemeId: 'climate_energy_biodiversity',
        title:
          'Climate, Energy & Biodiversity: Band 7.5+ Collocations & Debate Angles',
        linkedLessonIds: ['ielts-m2-l1', 'ielts-m3-l1', 'ielts-m5-l4'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t3',
        moduleId: 'm7',
        orderIndex: 3,
        macroThemeId: 'ai_automation_future_work',
        title:
          'AI & Automation: Advanced Academic Register & Reskilling Theses',
        linkedLessonIds: ['ielts-m2-l2', 'ielts-m4-l3'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t4',
        moduleId: 'm7',
        orderIndex: 4,
        macroThemeId: 'public_health_longevity',
        title:
          'Public Health & Longevity: Band 7.5+ Collocations & Preventive Care Arguments',
        linkedLessonIds: ['ielts-m2-l5', 'ielts-m4-l4', 'ielts-m5-l5'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t5',
        moduleId: 'm7',
        orderIndex: 5,
        macroThemeId: 'higher_education_equity',
        title:
          'Higher Education & Equity: Funding, Research & Access Debate Vault',
        linkedLessonIds: [
          'ielts-m2-l4',
          'ielts-m3-l3',
          'ielts-m4-l1',
          'ielts-m5-l3',
        ],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t6',
        moduleId: 'm7',
        orderIndex: 6,
        macroThemeId: 'globalization_culture_tourism',
        title:
          'Globalization & Sustainable Tourism: Cultural Exchange Collocations',
        linkedLessonIds: ['ielts-m3-l7', 'ielts-m4-l5', 'ielts-m6-l2'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t7',
        moduleId: 'm7',
        orderIndex: 7,
        macroThemeId: 'crime_law_rehabilitation',
        title:
          'Crime, Law & Rehabilitation: Deterrence vs. Reintegration Thesis Vault',
        linkedLessonIds: ['ielts-m4-l2', 'ielts-m6-l4'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t8',
        moduleId: 'm7',
        orderIndex: 8,
        macroThemeId: 'work_life_gig_economy',
        title:
          'Work-Life Balance & Gig Economy: Labour Rights & Flexibility Lexis',
        linkedLessonIds: ['ielts-m2-l9', 'ielts-m3-l6', 'ielts-m6-l1'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t9',
        moduleId: 'm7',
        orderIndex: 9,
        macroThemeId: 'media_advertising_trust',
        title:
          'Media, Advertising & Trust: Verification & Regulation Debate Pairs',
        linkedLessonIds: ['ielts-m2-l7', 'ielts-m4-l7', 'ielts-m6-l5'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t10',
        moduleId: 'm7',
        orderIndex: 10,
        macroThemeId: 'transport_infrastructure',
        title:
          'Transport & Mobility Infrastructure: Mass Transit Collocations & Policy',
        linkedLessonIds: [
          'ielts-m2-l6',
          'ielts-m2-l8',
          'ielts-m3-l4',
          'ielts-m5-l6',
        ],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t11',
        moduleId: 'm7',
        orderIndex: 11,
        macroThemeId: 'arts_heritage_funding',
        title:
          'Arts & Heritage Funding: Public Subsidy vs. Commercial Viability Vault',
        linkedLessonIds: ['ielts-m4-l6', 'ielts-m5-l2', 'ielts-m6-l3'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m7-t12',
        moduleId: 'm7',
        orderIndex: 12,
        macroThemeId: 'demographics_aging_family',
        title:
          'Demographics, Aging & Family: Longevity & Intergenerational Policy Lexis',
        linkedLessonIds: ['ielts-m3-l2', 'ielts-m4-l8', 'ielts-m6-l6'],
        plannedCollocationClusterCount: 6,
        plannedThesisDebatePairCount: 4,
        contentStatus: 'empty_skeleton',
      },
    ],
  },

  /* ==========================================================================
   * M8 — Spaced Recall Vault, Full Mock Exams & One-Skill Retakes (7 slots)
   * ======================================================================== */
  {
    id: 'm8',
    orderIndex: 8,
    code: 'M8',
    title: 'Spaced Recall Vault, Full Exam Simulations & One-Skill Retakes',
    paperFocus: 'recall_mock',
    track: 'both',
    deliveryWave: 6,
    mockSimulations: [
      {
        id: 'ielts-m8-s1',
        moduleId: 'm8',
        orderIndex: 1,
        title:
          'Error-Genome Spaced Recall Vault (Day 1, 3, 7 & 14 Closed-Book Retrieval)',
        mode: 'spaced_recall_vault',
        track: 'both',
        coveredPapers: [
          'reading',
          'writing_task1',
          'writing_task2',
          'listening',
          'speaking',
        ],
        durationMin: 20,
        spacedIntervalsDays: [1, 3, 7, 14],
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s2',
        moduleId: 'm8',
        orderIndex: 2,
        title:
          'Full IELTS Academic Mock Examination (Listening, Reading, Writing & Speaking)',
        mode: 'full_mock_academic',
        track: 'academic',
        coveredPapers: [
          'listening',
          'reading',
          'writing_task1',
          'writing_task2',
          'speaking',
        ],
        durationMin: 165,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s3',
        moduleId: 'm8',
        orderIndex: 3,
        title:
          'Full IELTS General Training Mock Examination (Listening, Reading, Writing & Speaking)',
        mode: 'full_mock_general_training',
        track: 'general_training',
        coveredPapers: [
          'listening',
          'reading',
          'writing_task1',
          'writing_task2',
          'speaking',
        ],
        durationMin: 165,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s4',
        moduleId: 'm8',
        orderIndex: 4,
        title:
          'One-Skill Retake Simulator: 4-Part Single-Play Listening (30 Minutes)',
        mode: 'one_skill_retake',
        track: 'both',
        coveredPapers: ['listening'],
        durationMin: 30,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s5',
        moduleId: 'm8',
        orderIndex: 5,
        title:
          'One-Skill Retake Simulator: 3-Section Reading Endurance (60 Minutes)',
        mode: 'one_skill_retake',
        track: 'both',
        coveredPapers: ['reading'],
        durationMin: 60,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s6',
        moduleId: 'm8',
        orderIndex: 6,
        title:
          'One-Skill Retake Simulator: Writing Task 1 & Task 2 Crucible (60 Minutes)',
        mode: 'one_skill_retake',
        track: 'both',
        coveredPapers: ['writing_task1', 'writing_task2'],
        durationMin: 60,
        contentStatus: 'empty_skeleton',
      },
      {
        id: 'ielts-m8-s7',
        moduleId: 'm8',
        orderIndex: 7,
        title:
          'One-Skill Retake Simulator: Full 3-Part Live Speaking Examiner (14 Minutes)',
        mode: 'one_skill_retake',
        track: 'both',
        coveredPapers: ['speaking'],
        durationMin: 14,
        contentStatus: 'empty_skeleton',
      },
    ],
  },
];

export const IELTS_BLUEPRINT_CATALOG: IeltsBlueprintCatalog = {
  advisoryPrerequisite: IELTS_ADVISORY_PREREQUISITE_CONFIG,
  macroThemes: IELTS_MACRO_THEMES,
  modules: IELTS_MODULES_BLUEPRINT,
};
