/**
 * Pure domain types for the Mualim IELTS Preparation Module (M1–M8).
 * Zero runtime corpus imports so client bundles never pull in blueprint or lesson payloads.
 */

export type IeltsTrack = 'academic' | 'general_training' | 'both';

export type IeltsModuleId =
  | 'm1'
  | 'm2'
  | 'm3'
  | 'm4'
  | 'm5'
  | 'm6'
  | 'm7'
  | 'm8';

export type IeltsSkillModuleId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';

export type IeltsModuleCode =
  | 'M1'
  | 'M2'
  | 'M3'
  | 'M4'
  | 'M5'
  | 'M6'
  | 'M7'
  | 'M8';

export type IeltsDeliveryWave = 1 | 2 | 3 | 4 | 5 | 6;

export type IeltsPaper =
  | 'orientation'
  | 'reading'
  | 'writing_task1'
  | 'writing_task2'
  | 'listening'
  | 'speaking'
  | 'idea_bank'
  | 'recall_mock';

export type IeltsSkillPaper = Exclude<IeltsPaper, 'idea_bank' | 'recall_mock'>;

export type IeltsExamPaperCore =
  | 'reading'
  | 'writing_task1'
  | 'writing_task2'
  | 'listening'
  | 'speaking';

export type IeltsMacroThemeId =
  | 'urbanization_housing'
  | 'climate_energy_biodiversity'
  | 'ai_automation_future_work'
  | 'public_health_longevity'
  | 'higher_education_equity'
  | 'globalization_culture_tourism'
  | 'crime_law_rehabilitation'
  | 'work_life_gig_economy'
  | 'media_advertising_trust'
  | 'transport_infrastructure'
  | 'arts_heritage_funding'
  | 'demographics_aging_family';

export type IeltsBandCriterion =
  | 'TA'
  | 'TR'
  | 'CC'
  | 'LR'
  | 'GRA'
  | 'FC'
  | 'P'
  | 'RAW_ACCURACY'
  | 'TIME_PACING'
  | 'SPELLING_WORD_LIMIT';

export type IeltsReadingQuestionArchetype =
  | 'true_false_not_given'
  | 'yes_no_not_given'
  | 'matching_headings'
  | 'matching_paragraph_info'
  | 'matching_features'
  | 'matching_sentence_endings'
  | 'multiple_choice_single'
  | 'multiple_choice_multi'
  | 'summary_completion_text'
  | 'summary_completion_box'
  | 'note_table_flowchart_diagram'
  | 'short_answer';

export type IeltsWritingTask1Genre =
  | 'line_graph'
  | 'bar_chart'
  | 'pie_chart'
  | 'data_table'
  | 'mixed_charts'
  | 'process_diagram'
  | 'map_transformation'
  | 'gt_formal_letter'
  | 'gt_semi_formal_letter'
  | 'gt_personal_letter';

export type IeltsWritingTask2Genre =
  | 'opinion_agree_disagree'
  | 'discussion_both_views'
  | 'problem_causes_solutions'
  | 'advantages_outweigh_disadvantages'
  | 'two_part_direct_question';

export type IeltsListeningSectionNumber = 1 | 2 | 3 | 4;

export type IeltsListeningQuestionArchetype =
  | 'form_note_table_completion'
  | 'multiple_choice'
  | 'map_plan_diagram_labelling'
  | 'matching_speakers_opinions'
  | 'sentence_summary_completion'
  | 'short_answer';

export type IeltsSpeakingPartFocus =
  | 'part1_interview'
  | 'part2_long_turn'
  | 'part3_discussion'
  | 'full_3_part_simulation';

export type IeltsRecallMockMode =
  | 'spaced_recall_vault'
  | 'full_mock_academic'
  | 'full_mock_general_training'
  | 'one_skill_retake';

export type IeltsTask1VisualKind =
  | 'line'
  | 'bar'
  | 'pie'
  | 'table'
  | 'process'
  | 'map';

export type IeltsErrorGenomeFamilyId =
  | 'eg_qualifier_scope_overreach'
  | 'eg_absence_vs_contradiction'
  | 'eg_pre_correction_pivot_bait'
  | 'eg_spatial_map_process_drift'
  | 'eg_word_cap_orthography'
  | 'eg_macro_overview_prompt_omission'
  | 'eg_mechanical_linker_reference'
  | 'eg_memorized_cliche_register'
  | 'eg_contrastive_valency_conjunction'
  | 'eg_aspect_article_clause_monotony'
  | 'eg_syllable_prosody_hesitation'
  | 'eg_pacing_weight_misallocation';

export interface IeltsAdvisoryPrerequisiteConfig {
  recommendedCoreUnitCount: 24;
  hardLocked: false;
  policy: 'open_advisory_freedom_to_learn';
  readinessTriageMinutes: number;
  scopeWarningSummary: string;
}

export interface IeltsSpiralBridgeRef {
  coreUnitId: string;
  coreLessonId: string;
  prerequisiteSkillLabel: string;
}

export interface IeltsMacroThemeBlueprint {
  id: IeltsMacroThemeId;
  orderIndex: number;
  title: string;
  domainFocus: string;
}

export interface IeltsFiveStageTimingPlan {
  overviewMin: number;
  eli5Min: number;
  coreConceptMin: number;
  masteryMin: number;
  recallMin: number;
}

export interface IeltsLessonBlueprintSlot {
  id: string;
  moduleId: IeltsSkillModuleId;
  orderIndex: number;
  title: string;
  paper: IeltsSkillPaper;
  track: IeltsTrack;
  macroThemeId: IeltsMacroThemeId;
  targetBandRange: '6.0_to_7.5_plus';
  targetCriteria: IeltsBandCriterion[];
  estimatedTotalMin: number;
  stageTimingPlan: IeltsFiveStageTimingPlan;
  spiralBridges: IeltsSpiralBridgeRef[];
  readingArchetypes?: IeltsReadingQuestionArchetype[];
  writingTask1Genres?: IeltsWritingTask1Genre[];
  writingTask2Genres?: IeltsWritingTask2Genre[];
  listeningSections?: IeltsListeningSectionNumber[];
  listeningArchetypes?: IeltsListeningQuestionArchetype[];
  speakingPartFocus?: IeltsSpeakingPartFocus;
  contentStatus: 'empty_skeleton';
}

export interface IeltsThemeDossierBlueprintSlot {
  id: string;
  moduleId: 'm7';
  orderIndex: number;
  macroThemeId: IeltsMacroThemeId;
  title: string;
  linkedLessonIds: string[];
  plannedCollocationClusterCount: number;
  plannedThesisDebatePairCount: number;
  contentStatus: 'empty_skeleton';
}

export interface IeltsRecallMockBlueprintSlot {
  id: string;
  moduleId: 'm8';
  orderIndex: number;
  title: string;
  mode: IeltsRecallMockMode;
  track: IeltsTrack;
  coveredPapers: IeltsExamPaperCore[];
  durationMin: number;
  spacedIntervalsDays?: readonly [1, 3, 7, 14];
  contentStatus: 'empty_skeleton';
}

export interface IeltsModuleBlueprint {
  id: IeltsModuleId;
  orderIndex: number;
  code: IeltsModuleCode;
  title: string;
  paperFocus: IeltsPaper;
  track: IeltsTrack;
  deliveryWave: IeltsDeliveryWave;
  lessons?: IeltsLessonBlueprintSlot[];
  themeDossiers?: IeltsThemeDossierBlueprintSlot[];
  mockSimulations?: IeltsRecallMockBlueprintSlot[];
}

export interface IeltsBlueprintCatalog {
  advisoryPrerequisite: IeltsAdvisoryPrerequisiteConfig;
  macroThemes: IeltsMacroThemeBlueprint[];
  modules: IeltsModuleBlueprint[];
}

/* ============================================================================
 * Universal 5-Stage Rich Lesson Content Contracts
 * Overview -> ELI5 -> Core Concept -> Mastery -> Recall
 * ========================================================================== */

export interface IeltsOverviewStage {
  examPaperLabel: string;
  timeBudgetLabel: string;
  scoreWeightLabel: string;
  targetCriteria: IeltsBandCriterion[];
  band6CeilingTrap: string;
  band75TargetShift: string;
  postU24ScopeNote: string;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface IeltsEli5Stage {
  analogyTitle: string;
  everydayMentalModel: string;
  urduMentalModel: string;
  oneLineTakeaway: string;
}

export interface IeltsCoreConceptSpecimen {
  label: string;
  excerpt: string;
  weaknessSummary?: string;
  strengthSummary?: string;
}

export interface IeltsClauseTapItem {
  id: string;
  text: string;
  isCeilingSlip: boolean;
  diagnosticFeedback: string;
}

export interface IeltsClauseTapNoticing {
  instruction: string;
  violatedCriterion: IeltsBandCriterion;
  clauses: IeltsClauseTapItem[];
}

export interface IeltsBand7CeilingSpecimen {
  label: string;
  excerpt: string;
  plateauNote: string;
}

export interface IeltsSpokenBand8Model {
  stressMarkedTranscript: string;
  cleanSpokenText: string;
}

export interface IeltsCoreConceptStage {
  principleTitle: string;
  explanation: string;
  clauseTapNoticing?: IeltsClauseTapNoticing;
  band6Specimen: {
    label: string;
    excerpt: string;
    weaknessSummary: string;
  };
  band7CeilingSpecimen?: IeltsBand7CeilingSpecimen;
  band8Specimen: {
    label: string;
    excerpt: string;
    strengthSummary: string;
  };
  criterionAnnotations: Array<{
    criterion: IeltsBandCriterion;
    note: string;
  }>;
  trapEliminationSteps: string[];
  microCheck: {
    prompt: string;
    awkwardBand6Sentence: string;
    naturalBand8Sentence: string;
    why: string;
  };
}

export interface IeltsOrientationTriageItem {
  id: string;
  skill: 'reading' | 'writing' | 'listening' | 'speaking';
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  fallbackBridge: IeltsSpiralBridgeRef;
}

export interface IeltsReadingParagraph {
  label: string;
  subTextTitle?: string;
  text: string;
}

export interface IeltsReadingQuestion {
  id: string;
  archetype: IeltsReadingQuestionArchetype;
  prompt: string;
  options?: string[];
  maxWords?: number;
  acceptedAnswers: string[];
  proofParagraphLabel: string | null;
  proofQuote: string | null;
  explanation: string;
}

export interface IeltsTask1SecondaryChart {
  visualKind: 'line' | 'bar' | 'pie' | 'table';
  chartTitle: string;
  unitLabel: string;
  categories: string[];
  series: Array<{
    name: string;
    values: number[];
  }>;
}

export interface IeltsTask1VisualDataset {
  visualKind: IeltsTask1VisualKind;
  chartTitle: string;
  unitLabel: string;
  categories: string[];
  series: Array<{
    name: string;
    values: number[];
  }>;
  secondaryChart?: IeltsTask1SecondaryChart;
  processStages?: string[];
  mapBeforeAfterNotes?: {
    before: string[];
    after: string[];
  };
}

export interface IeltsListeningMapPlanSpec {
  title: string;
  entranceLabel: string;
  compassOrientation: 'north_up';
  fixedLandmarks: Array<{
    label: string;
    xPct: number;
    yPct: number;
  }>;
  candidateZones: Array<{
    letter: string;
    xPct: number;
    yPct: number;
  }>;
}

export interface IeltsListeningScriptTurn {
  speaker: string;
  voiceHint?: 'female' | 'male';
  line: string;
  isDistractorTurn?: boolean;
}

export interface IeltsListeningQuestion {
  id: string;
  archetype: IeltsListeningQuestionArchetype;
  prompt: string;
  options?: string[];
  maxWords?: number;
  acceptedAnswers: string[];
  distractorTrapNote: string;
  highMortalitySpellingWord?: string;
  evidenceTurnIndex?: number;
}

export interface IeltsSpeakingCueCard {
  topicPrompt: string;
  bulletPrompts: [string, string, string, string];
  prepSeconds: 60;
  speakSeconds: 120;
  modelTemporalSpineNotes: string[];
  band8SpokenModel?: IeltsSpokenBand8Model;
}

export interface IeltsSpeakingPart3FollowUp {
  question: string;
  examinerPushbackProbe: string;
  band8SampleAngle: string;
  band8SpokenModel?: IeltsSpokenBand8Model;
}

export type IeltsMasteryStage =
  | {
      kind: 'orientation';
      triageItems: IeltsOrientationTriageItem[];
    }
  | {
      kind: 'reading';
      timeLimitMin: number;
      passageTitle: string;
      paragraphs: IeltsReadingParagraph[];
      questions: IeltsReadingQuestion[];
    }
  | {
      kind: 'writing_task1';
      timeLimitMin: 20;
      minWords: 150;
      track: 'academic' | 'general_training';
      genre: IeltsWritingTask1Genre;
      prompt: string;
      visualDataset?: IeltsTask1VisualDataset;
      letterBullets?: [string, string, string];
      requiredOverviewTrends: string[];
      band8ModelResponse: string;
      rubricFocusNotes: Record<'TA' | 'CC' | 'LR' | 'GRA', string>;
    }
  | {
      kind: 'writing_task2';
      timeLimitMin: 40;
      minWords: 250;
      genre: IeltsWritingTask2Genre;
      prompt: string;
      copiedPromptPhrasesToDiscount: string[];
      mechanicalLinkerWatchlist: string[];
      ideaSupportHints: string[];
      band8ModelEssay: string;
      rubricFocusNotes: Record<'TR' | 'CC' | 'LR' | 'GRA', string>;
    }
  | {
      kind: 'listening';
      playedOnce: true;
      previewSeconds: number;
      section: IeltsListeningSectionNumber;
      contextSummary: string;
      mapPlanSpec?: IeltsListeningMapPlanSpec;
      scriptTurns: IeltsListeningScriptTurn[];
      questions: IeltsListeningQuestion[];
    }
  | {
      kind: 'speaking';
      partFocus: IeltsSpeakingPartFocus;
      part1Questions?: string[];
      part1ModelResponses?: IeltsSpokenBand8Model[];
      cueCard?: IeltsSpeakingCueCard;
      part3FollowUps?: IeltsSpeakingPart3FollowUp[];
      rubricFocusNotes: Record<'FC' | 'LR' | 'GRA' | 'P', string>;
    };

export interface IeltsRecallRetrievalItem {
  id: string;
  prompt: string;
  expectedKeyPoints: string[];
  options?: string[];
  answer?: string;
  explanation: string;
}

export interface IeltsRecallStage {
  sprintTitle: string;
  timeLimitSec: number;
  closedBookRule: true;
  retrievalItems: IeltsRecallRetrievalItem[];
  errorGenomeTags: string[];
  spacedIntervalsDays: readonly [1, 3, 7, 14];
}

export interface IeltsRichLessonContent {
  overview: IeltsOverviewStage;
  eli5: IeltsEli5Stage;
  coreConcept: IeltsCoreConceptStage;
  mastery: IeltsMasteryStage;
  recall: IeltsRecallStage;
}

/* ============================================================================
 * Module M7 Rich Theme Dossier & Authored Module JSON File Contracts
 * ========================================================================== */

export interface IeltsCollocationCluster {
  phrase: string;
  partOfSpeechOrPattern: string;
  avoidBand6Equivalent: string;
  band8ExampleSentence: string;
  urduGloss: string;
}

export interface IeltsThesisDebatePair {
  debateQuestion: string;
  propositionThesis: string;
  propositionMechanism: string;
  counterThesis: string;
  counterMechanism: string;
  balancedBand8Synthesis: string;
}

export interface IeltsRichThemeDossierContent {
  overviewSummary: string;
  urduOverview: string;
  collocationClusters: IeltsCollocationCluster[];
  thesisDebatePairs: IeltsThesisDebatePair[];
  speakingPart3PracticePrompts: string[];
}

export interface IeltsAuthoredLessonEntry
  extends Omit<IeltsLessonBlueprintSlot, 'contentStatus'> {
  contentStatus: 'authored';
  content: IeltsRichLessonContent;
}

export interface IeltsAuthoredThemeDossierEntry
  extends Omit<IeltsThemeDossierBlueprintSlot, 'contentStatus'> {
  contentStatus: 'authored';
  content: IeltsRichThemeDossierContent;
}

export interface IeltsAuthoredSkillModuleFile {
  id: IeltsSkillModuleId;
  orderIndex: number;
  code: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6';
  title: string;
  paperFocus: IeltsSkillPaper;
  track: IeltsTrack;
  deliveryWave: IeltsDeliveryWave;
  lessons: IeltsAuthoredLessonEntry[];
}

export interface IeltsAuthoredThemeModuleFile {
  id: 'm7';
  orderIndex: 7;
  code: 'M7';
  title: string;
  paperFocus: 'idea_bank';
  track: 'both';
  deliveryWave: 6;
  themeDossiers: IeltsAuthoredThemeDossierEntry[];
}

export interface IeltsEnduranceListeningSectionEntry {
  id: string;
  title: string;
  spiralBridges: IeltsSpiralBridgeRef[];
  mastery: Extract<IeltsMasteryStage, { kind: 'listening' }>;
}

export interface IeltsEnduranceReadingPassageEntry {
  id: string;
  title: string;
  track: 'academic' | 'general_training';
  spiralBridges: IeltsSpiralBridgeRef[];
  mastery: Extract<IeltsMasteryStage, { kind: 'reading' }>;
}

export interface IeltsAuthoredEnduranceModuleFile {
  id: 'm8';
  orderIndex: 8;
  code: 'M8';
  title: string;
  listeningSections: IeltsEnduranceListeningSectionEntry[];
  academicReadingPassages: IeltsEnduranceReadingPassageEntry[];
  generalTrainingReadingPassages: IeltsEnduranceReadingPassageEntry[];
}

/* ============================================================================
 * Phase 3A Runtime Compiled Catalog, Progress & Advisory Bridge Types
 * ========================================================================== */

export type IeltsActiveTrack = 'academic' | 'general_training';

export type IeltsCatalogLessonItem =
  | (IeltsLessonBlueprintSlot & { isAuthored: false })
  | (IeltsAuthoredLessonEntry & { isAuthored: true });

export type IeltsCatalogThemeDossierItem =
  | (IeltsThemeDossierBlueprintSlot & { isAuthored: false })
  | (IeltsAuthoredThemeDossierEntry & { isAuthored: true });

export interface IeltsCompiledModule
  extends Omit<IeltsModuleBlueprint, 'lessons' | 'themeDossiers'> {
  lessons?: IeltsCatalogLessonItem[];
  themeDossiers?: IeltsCatalogThemeDossierItem[];
  authoredLessonCount: number;
  totalSlotCount: number;
}

export interface CoreSpiralBridgeTarget {
  coreUnitId: string;
  coreUnitNumber: number;
  coreUnitOrderIndex: number;
  coreUnitTitle: string;
  coreLessonId: string;
  coreLessonTitle: string;
}

export interface IeltsStudentPreferences {
  selectedTrack: IeltsActiveTrack;
  targetBand: number;
  triageCompletedAt: string | null;
  weakestCriteria: IeltsBandCriterion[];
}

export interface IeltsLessonProgressRecord {
  lessonId: string;
  moduleId: IeltsSkillModuleId;
  completedStages: number[];
  coreMicroCheckPassed: boolean;
  masteryPassed: boolean;
  masteryScorePct: number | null;
  estimatedBand: number | null;
  masteryPayload: Record<string, unknown>;
  recallPassed: boolean;
  recallScorePct: number | null;
  milestoneAwarded: boolean;
  updatedAt: string | null;
}

export interface IeltsHubCatalogData {
  advisoryPrerequisite: IeltsAdvisoryPrerequisiteConfig;
  macroThemes: IeltsMacroThemeBlueprint[];
  modules: IeltsCompiledModule[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  totalSkillLessons: number;
  authoredSkillLessons: number;
}

/* ============================================================================
 * Phase 6 — Module M8 Spaced Recall Vault, Mock Exam & Test Report Form Types
 * ========================================================================== */

export interface IeltsRecallVaultCardItem {
  lessonId: string;
  lessonTitle: string;
  moduleCode: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6';
  itemKey: string;
  errorGenomeTag: string;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: 1 | 3 | 7 | 14;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
  isDiagnosticSeed: boolean;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export type IeltsMockPaperBandKey =
  | 'listening'
  | 'reading'
  | 'writing'
  | 'writing_task1'
  | 'writing_task2'
  | 'speaking';

export interface IeltsMockAttemptSummary {
  id: string;
  slotId: string;
  mode: IeltsRecallMockMode;
  track: IeltsTrack;
  overallBand: number;
  paperBands: Partial<Record<IeltsMockPaperBandKey, number>>;
  status: 'in_progress' | 'completed';
  completedAt: string | null;
}

export interface IeltsM8HubSummary {
  dueRecallCount: number;
  scheduledRecallCount: number;
  masteredRecallCount: number;
  latestAttemptBySlotId: Record<string, IeltsMockAttemptSummary>;
}

export interface IeltsAssembledListeningSection {
  lessonId: string;
  title: string;
  mastery: Extract<IeltsMasteryStage, { kind: 'listening' }>;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface IeltsAssembledReadingPassage {
  lessonId: string;
  title: string;
  track: IeltsTrack;
  mastery: Extract<IeltsMasteryStage, { kind: 'reading' }>;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface IeltsAssembledWritingTask1 {
  academicLessonId: string;
  academicMastery: Extract<IeltsMasteryStage, { kind: 'writing_task1' }>;
  gtLessonId: string;
  gtMastery: Extract<IeltsMasteryStage, { kind: 'writing_task1' }>;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface IeltsAssembledWritingTask2 {
  lessonId: string;
  mastery: Extract<IeltsMasteryStage, { kind: 'writing_task2' }>;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export interface IeltsAssembledSpeakingSection {
  lessonId: string;
  mastery: Extract<IeltsMasteryStage, { kind: 'speaking' }>;
  spiralBridges: IeltsSpiralBridgeRef[];
}

export type IeltsMockFormId = 'form_a' | 'form_b';

export interface IeltsMockFormVariantPack {
  listeningSections?: IeltsAssembledListeningSection[];
  readingPassages?: IeltsAssembledReadingPassage[];
  gtReadingPassages?: IeltsAssembledReadingPassage[];
  writingTask1?: IeltsAssembledWritingTask1;
  writingTask2?: IeltsAssembledWritingTask2;
  speakingSection?: IeltsAssembledSpeakingSection;
}

export interface IeltsAssembledMockSimulationBundle {
  slot: IeltsRecallMockBlueprintSlot;
  effectiveTrack: IeltsActiveTrack;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  latestAttempt: IeltsMockAttemptSummary | null;
  defaultFormId?: IeltsMockFormId;
  queuedVaultItems?: IeltsRecallVaultCardItem[];
  diagnosticSeedItems?: IeltsRecallVaultCardItem[];
  listeningSections?: IeltsAssembledListeningSection[];
  readingPassages?: IeltsAssembledReadingPassage[];
  gtReadingPassages?: IeltsAssembledReadingPassage[];
  writingTask1?: IeltsAssembledWritingTask1;
  writingTask2?: IeltsAssembledWritingTask2;
  speakingSection?: IeltsAssembledSpeakingSection;
  formB?: IeltsMockFormVariantPack;
}

/* ============================================================================
 * Wave DEPTH-5 — IELTS v2.0 Depth Parity Contracts
 * (10m Diagnostic Triage, Band 6->8 Redline Surgery, Blind Examiner Calibration,
 *  Live Socratic Part-3 Examiner & Form A/B Cognitive Fatigue Telemetry)
 * ========================================================================== */

export type IeltsDiagnosticPaper =
  | 'reading'
  | 'writing'
  | 'listening'
  | 'speaking';

export interface IeltsDiagnosticTriageItem {
  id: string;
  orderIndex: number;
  paper: IeltsDiagnosticPaper;
  paperLabel: string;
  errorGenomeTag: string;
  criterionCode: IeltsBandCriterion;
  vignette: string;
  questionStem: string;
  options: [string, string, string, string];
  correctAnswer: string;
  band6TrapNote: string;
  explanation: string;
  recommendedLessonId: string;
  recommendedModuleCode: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6';
  coreBridgeLessonId: string;
}

export interface IeltsDiagnosticPrescriptionItem {
  lessonId: string;
  moduleCode: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'M8';
  title: string;
  reason: string;
  errorGenomeTag: string;
  href: string;
  priorityRank: number;
}

export interface IeltsDiagnosticTriageEvaluation {
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  estimatedBaselineBand: number;
  targetBandGap: number;
  readinessHeadline: string;
  paperBreakdown: Record<
    IeltsDiagnosticPaper,
    { correct: number; total: number; accuracyPct: number }
  >;
  weakestCriteria: IeltsBandCriterion[];
  weakestErrorGenomes: string[];
  studyPrescription: IeltsDiagnosticPrescriptionItem[];
}

export interface IeltsWritingRedlineChallenge {
  id: string;
  taskKind: 'academic_task1' | 'gt_task1' | 'task2_essay';
  badgeLabel: string;
  title: string;
  taskQuestion: string;
  flawedBand6Text: string;
  embeddedDefectPatterns: {
    id: string;
    label: string;
    snippet: string;
  }[];
  requiredCoreConcepts: string[];
  minTargetWords: number;
  modelBand8Text: string;
}

export interface IeltsWritingRedlineEvaluation {
  challengeId: string;
  estimatedBand: number;
  passed: boolean;
  wordCount: number;
  remainingFatalDefects: string[];
  excisedDefectCount: number;
  totalDefectCount: number;
  preservedCoreConceptRatio: number;
  hedgingDetected: boolean;
  overviewOrPositionDetected: boolean;
  upgradeTips: string[];
}

export interface IeltsBlindExaminerAnchor {
  id: string;
  paperKind: 'writing_task2' | 'speaking_part3';
  title: string;
  taskQuestion: string;
  specimenText: string;
  officialBand: number;
  criterionBands: Record<string, number>;
  examinerRationale: string;
}

export type IeltsBlindCalibrationVerdict =
  | 'exact_match'
  | 'calibrated_within_half_band'
  | 'over_lenient'
  | 'over_strict';

export interface IeltsBlindCalibrationEvaluation {
  anchorId: string;
  studentEstimatedBand: number;
  officialBand: number;
  bandDelta: number;
  verdict: IeltsBlindCalibrationVerdict;
  calibrated: boolean;
  criterionBands: Record<string, number>;
  examinerRationale: string;
  coachingNote: string;
}

export type IeltsPart3DiscourseMoveId =
  | 'SOCIETAL_GENERALIZATION'
  | 'CAUSAL_MECHANISM_OR_COMPARISON'
  | 'CONCESSION_OR_FUTURE_IMPLICATION';

export interface IeltsPart3ExaminerTurnDelta {
  turnIndex: number;
  candidateExcerpt: string;
  newlyUnlockedMoves: IeltsPart3DiscourseMoveId[];
  personalAnecdoteDrift: boolean;
  cannedIdiomsFlagged: string[];
  oneSidedAbsoluteFlagged: boolean;
}

export interface IeltsPart3ExaminerState {
  unlockedMoves: IeltsPart3DiscourseMoveId[];
  turnCount: number;
  personalDriftCount: number;
  cannedIdiomCount: number;
  saturatedBand8Ready: boolean;
  trajectory: IeltsPart3ExaminerTurnDelta[];
}

export interface IeltsPart3ExaminerFollowUp {
  examinerCue: string;
  examinerReply: string;
  shouldWrapUp: boolean;
  targetMove: IeltsPart3DiscourseMoveId | null;
}

export interface IeltsEnduranceFatigueTelemetry {
  formId: IeltsMockFormId;
  totalItemsEvaluated: number;
  earlyHalfCount: number;
  lateHalfCount: number;
  earlyAccuracyPct: number;
  lateAccuracyPct: number;
  dropOffPctPoints: number;
  cognitiveFatigueDetected: boolean;
  pacingPrescription: string;
}
