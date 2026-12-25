/**
 * Cambridge O-Level English Language (1123), IGCSE (0500 / 0510) &
 * Pakistani Board (FBISE SLO / Provincial BISE) Mastery Studio types.
 */

export type OlevelExamTrackId =
  | 'cambridge_1123'
  | 'igcse_0500'
  | 'igcse_0510'
  | 'pak_fbise_bise';

export type OlevelTargetGradeId = 'A_star' | 'A' | 'B' | 'A1_board_90';

export type OlevelExamSeriesId = 'may_june' | 'oct_nov' | 'annual_board';

export type OlevelAssessmentObjective =
  | 'R1_explicit'
  | 'R2_implicit_attitude'
  | 'R3_analyze_evaluate'
  | 'R4_writers_effects'
  | 'R5_summary_selection'
  | 'W1_articulate_experience'
  | 'W2_organize_structure'
  | 'W3_vocab_sentence_range'
  | 'W4_register_audience'
  | 'W5_spag_accuracy'
  | 'SL_oral_endorsement'
  | 'BOARD_slo_precis_translation';

export type OlevelModuleId =
  | 'ob1'
  | 'ob2'
  | 'ob3'
  | 'ob4'
  | 'ob5'
  | 'ob6'
  | 'ob7'
  | 'ob8';

export type OlevelSkillModuleId = 'ob1' | 'ob2' | 'ob3' | 'ob4' | 'ob5' | 'ob6';

export type OlevelModuleCode =
  | 'OB1'
  | 'OB2'
  | 'OB3'
  | 'OB4'
  | 'OB5'
  | 'OB6'
  | 'OB7'
  | 'OB8';

export type OlevelErrorGenomeId =
  | 'EG-OB-01'
  | 'EG-OB-02'
  | 'EG-OB-03'
  | 'EG-OB-04'
  | 'EG-OB-05'
  | 'EG-OB-06'
  | 'EG-OB-07'
  | 'EG-OB-08'
  | 'EG-OB-09'
  | 'EG-OB-10'
  | 'EG-OB-11'
  | 'EG-OB-12';

export type OlevelTaskKind =
  | 'explicit_implicit_own_words'
  | 'writers_effects'
  | 'summary_150w'
  | 'board_precis'
  | 'directed_writing'
  | 'descriptive_composition'
  | 'narrative_composition'
  | 'oral_endorsement';

export type OlevelMockMode =
  | 'spaced_recall_vault'
  | 'paper1_reading_summary_form_a'
  | 'paper2_directed_composition_form_a'
  | 'full_1123_double_paper_form_b'
  | 'fbise_bise_slo_model_paper'
  | 'igcse_oral_endorsement_viva';

export interface OlevelTrackComponentSpec {
  id: string;
  label: string;
  durationMin: number;
  rawMaxMarks: number;
  weightedMaxMarks: number;
  weightMultiplier: number;
  weightPct: number;
  summaryNote: string;
  separateEndorsementOnly?: boolean;
}

export interface OlevelGradeThresholdBand {
  gradeLabel: string;
  minWeightedMarks: number;
  targetGradeIds: readonly OlevelTargetGradeId[];
}

export interface OlevelTrackProfile {
  id: OlevelExamTrackId;
  shortLabel: string;
  fullName: string;
  syllabusCode: string;
  syllabusWindow: string;
  totalWeightedMarks: number;
  summaryWordLimitLabel: string;
  dictionaryPolicy: string;
  quickPolicyRibbon: readonly string[];
  components: readonly OlevelTrackComponentSpec[];
  gradeThresholds: readonly OlevelGradeThresholdBand[];
  speakingEndorsementNote?: string;
}

export interface OlevelErrorGenomeFamily {
  id: OlevelErrorGenomeId;
  slug: string;
  title: string;
  aoImpact: OlevelAssessmentObjective;
  pakistaniHabitSummary: string;
  examinerFixRule: string;
  primaryLessonId: string;
}

export interface OlevelGradeSimulatorInput {
  track: OlevelExamTrackId;
  targetGrade: OlevelTargetGradeId;
  componentRawScores: Record<string, number>;
  speakingEndorsementRaw?: number;
}

export interface OlevelGradeSimulatorResult {
  track: OlevelExamTrackId;
  achievedWeightedMarks: number;
  maxWeightedMarks: number;
  overallPct: number;
  predictedGrade: string;
  targetGradeLabel: string;
  targetRequiredMarks: number;
  gapToTargetMarks: number;
  meetsTarget: boolean;
  componentBreakdown: Array<{
    id: string;
    label: string;
    rawMarks: number;
    rawMaxMarks: number;
    weightedMarks: number;
    weightedMaxMarks: number;
    pct: number;
    separateEndorsementOnly?: boolean;
  }>;
  speakingEndorsementGrade?: string;
  roiAdvice: string;
}

export interface OlevelScriptSignalFinding {
  genomeId: OlevelErrorGenomeId;
  severity: 'high' | 'medium';
  label: string;
  detail: string;
  matchedSnippet?: string;
}

export interface OlevelScriptSignalAnalysis {
  wordCount: number;
  sentenceCount: number;
  maxWordLimit: number | null;
  overWordLimitBy: number;
  hasBulletFormatting: boolean;
  verbatimLiftMatches: string[];
  pakistaniCalqueMatches: string[];
  clicheMatches: string[];
  commaSpliceCount: number;
  tenseShiftDetected: boolean;
  opinionInjectionDetected: boolean;
  missingPrecisTitle: boolean;
  techniqueWithoutEffect: boolean;
  descriptivePlotDrift: boolean;
  neutralFenceSitting: boolean;
  oneMarkBundlingRisk: boolean;
  flatMonotoneOralRisk: boolean;
  triggeredGenomeIds: OlevelErrorGenomeId[];
  findings: OlevelScriptSignalFinding[];
  estimatedBandPct: number;
  estimatedGradeLabel: string;
}

export interface OlevelDiagnosticItem {
  id: string;
  orderIndex: number;
  domainLabel: string;
  aoTag: OlevelAssessmentObjective;
  errorGenomeId: OlevelErrorGenomeId;
  recommendedLessonId: string;
  scenarioText: string;
  questionText: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  examinerNote: string;
}

export interface OlevelStudyPrescriptionItem {
  priorityRank: number;
  lessonId: string;
  moduleCode: OlevelModuleCode;
  lessonTitle: string;
  aoTag: OlevelAssessmentObjective;
  errorGenomeId: OlevelErrorGenomeId;
  reason: string;
  contentStatus: 'authored' | 'planned';
}

export interface OlevelDiagnosticEvaluation {
  track: OlevelExamTrackId;
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  estimatedBaselineGrade: string;
  domainBreakdown: Record<string, { correct: number; total: number }>;
  weakestAos: OlevelAssessmentObjective[];
  missedGenomeIds: OlevelErrorGenomeId[];
  prescribedLessons: OlevelStudyPrescriptionItem[];
}

export interface OlevelCoreUnitBridgeRef {
  coreUnitId: string;
  coreLessonId: string;
  coreUnitNumber: number;
  coreLessonTitle: string;
  prerequisiteSkillLabel: string;
}

export interface OlevelLessonCatalogItem {
  id: string;
  moduleId: OlevelSkillModuleId;
  moduleCode: OlevelModuleCode;
  orderIndex: number;
  title: string;
  summary: string;
  deliveryWave: number;
  estimatedTotalMin: number;
  targetAos: readonly OlevelAssessmentObjective[];
  errorGenomeFocus: readonly OlevelErrorGenomeId[];
  trackRelevance: readonly OlevelExamTrackId[];
  coreUnitBridges: readonly OlevelCoreUnitBridgeRef[];
  contentStatus: 'authored' | 'planned';
}

export interface OlevelExaminerMicroCheck {
  questionText: string;
  options: readonly [string, string, string];
  correctAnswer: string;
  examinerExplanation: string;
}

export interface OlevelContrastPair {
  id: string;
  label: string;
  weakBandLabel: string;
  weakScript: string;
  targetBandLabel: string;
  targetScript: string;
  examinerAnnotation: string;
  errorGenomeId: OlevelErrorGenomeId;
}

export interface OlevelTriageItem {
  id: string;
  stimulusLine: string;
  questionText: string;
  options: readonly [string, string, string];
  correctAnswer: string;
  explanation: string;
  errorGenomeId: OlevelErrorGenomeId;
}

export interface OlevelTimedStudioSpec {
  taskKind: OlevelTaskKind;
  taskTitle: string;
  examConditionLabel: string;
  targetMinWords: number;
  targetMaxWords: number;
  hardWordCeiling: number | null;
  stimulusTitle: string;
  stimulusText: string;
  taskInstruction: string;
  requiredContentAnchors: readonly string[];
  modelResponseTitle: string;
  modelResponseText: string;
  spokenDefenseQuestion: string;
  supportsSpokenDefense: boolean;
}

export interface OlevelRecallItemSpec {
  id: string;
  questionText: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  errorGenomeId: OlevelErrorGenomeId;
}

export type OlevelPaper1WorkbenchMode =
  | 'comprehension_and_attitude'
  | 'writers_effects_zoom'
  | 'summary_and_precis_compression';

export interface OlevelPassageParagraph {
  id: string;
  number: number;
  label: string;
  text: string;
  isSpotlightExtract?: boolean;
}

export interface OlevelPaper1PointAnchor {
  id: string;
  label: string;
  keywordGroups: readonly (readonly string[])[];
}

export interface OlevelPaper1SubQuestion {
  id: string;
  code: string;
  targetParagraphs: readonly number[];
  maxMarks: number;
  questionType:
    | 'explicit_r1'
    | 'own_words_r1_r2'
    | 'implicit_r2'
    | 'attitude_q3b_5m'
    | 'vocab_context';
  requiresOwnWords: boolean;
  commandBadge: string;
  questionText: string;
  pointAnchors: readonly OlevelPaper1PointAnchor[];
  attitudeLexicon?: readonly string[];
  modelAnswer: string;
  examinerNote: string;
}

export interface OlevelWritersEffectQuoteOption {
  id: string;
  paragraphNumber: number;
  quoteText: string;
  isHighYield: boolean;
  distractorReason?: string;
  connotationKeywords: readonly string[];
  effectFamilyLabel: string;
}

export interface OlevelWritersEffectsSpec {
  maxMarks: number;
  targetParagraphNumbers: readonly number[];
  requiredQuoteCount: number;
  overviewTargetKeywords: readonly string[];
  overviewInstruction: string;
  analysisInstruction: string;
  quoteBank: readonly OlevelWritersEffectQuoteOption[];
  modelOverview: string;
  modelZoomAnalysis: string;
}

export interface OlevelSummaryContentPoint {
  id: string;
  label: string;
  paragraphNumber: number;
  keywordGroups: readonly (readonly string[])[];
}

export interface OlevelSummaryDistractorTrap {
  id: string;
  label: string;
  triggerKeywords: readonly string[];
  explanation: string;
}

export interface OlevelSummaryPrecisSpec {
  maxReadingMarks: number;
  maxWritingMarks: number;
  hardWordCeiling: number;
  recommendedMinWords: number;
  requiresPrecisTitle: boolean;
  sourceWordCount?: number;
  taskInstruction: string;
  contentPoints: readonly OlevelSummaryContentPoint[];
  distractorTraps: readonly OlevelSummaryDistractorTrap[];
  modelTitle?: string;
  modelSummaryText: string;
}

export interface OlevelPaper1StudioSpec {
  mode: OlevelPaper1WorkbenchMode;
  paperLabel: string;
  examConditionLabel: string;
  passageTitle: string;
  passageIntro: string;
  paragraphs: readonly OlevelPassageParagraph[];
  comprehensionQuestions?: readonly OlevelPaper1SubQuestion[];
  writersEffectsSpec?: OlevelWritersEffectsSpec;
  summaryPrecisSpec?: OlevelSummaryPrecisSpec;
  spokenDefenseQuestion: string;
}

export interface OlevelPaper1SubmissionPayload {
  mode: OlevelPaper1WorkbenchMode;
  subAnswers?: Record<string, string>;
  selectedQuoteIds?: string[];
  overviewText?: string;
  zoomAnalysisText?: string;
  precisTitle?: string;
  summaryText?: string;
  spokenDefenseText?: string;
}

export interface OlevelPaper1SubQuestionResult {
  id: string;
  code: string;
  marksAwarded: number;
  maxMarks: number;
  matchedPointLabels: string[];
  missedPointLabels: string[];
  liftedSpans: string[];
  bundlingFlagged: boolean;
  attitudeComponents?: {
    hasAttitudeLabel: boolean;
    hasTextualCue: boolean;
    hasImplicitWhy: boolean;
  };
  feedback: string;
}

export interface OlevelPaper1WritersEffectsResult {
  marksAwarded: number;
  maxMarks: number;
  highYieldSelectedCount: number;
  distractorSelectedQuotes: string[];
  overviewCredited: boolean;
  quoteZoomBreakdown: Array<{
    quoteId: string;
    quoteText: string;
    isHighYield: boolean;
    hasMeaningOrQuoteRef: boolean;
    hasConnotationDepth: boolean;
    hasReaderEffect: boolean;
  }>;
  bannedClicheMatches: string[];
  overQuotedSpans: string[];
  techniqueOnlyFlagged: boolean;
}

export interface OlevelPaper1SummaryPointResult {
  id: string;
  label: string;
  paragraphNumber: number;
  status: 'captured_before_cutoff' | 'lost_after_cutoff' | 'missed';
}

export interface OlevelPaper1SummaryResult {
  readingContentMarks: number;
  maxReadingMarks: number;
  writingConcisionMarks: number;
  maxWritingMarks: number;
  totalMarks: number;
  maxTotalMarks: number;
  totalWordCount: number;
  hardWordCeiling: number;
  wordsOverCeiling: number;
  scoredSegmentText: string;
  cutoffOverflowText: string;
  pointsCapturedBeforeCutoff: number;
  pointsLostAfterCutoff: number;
  pointBreakdown: OlevelPaper1SummaryPointResult[];
  distractorTrapHits: string[];
  liftedSpans: string[];
  hasBulletFormatting: boolean;
  hasOpinionInjection: boolean;
  precisTitleValid: boolean | null;
  precisTitleFeedback?: string;
}

export interface OlevelPaper1EvaluationResult {
  mode: OlevelPaper1WorkbenchMode;
  marksAwarded: number;
  maxMarks: number;
  overallPct: number;
  estimatedGradeLabel: string;
  passed: boolean;
  criticalBlockers: string[];
  triggeredGenomeIds: OlevelErrorGenomeId[];
  findings: OlevelScriptSignalFinding[];
  comprehensionBreakdown?: OlevelPaper1SubQuestionResult[];
  writersEffectsBreakdown?: OlevelPaper1WritersEffectsResult;
  summaryBreakdown?: OlevelPaper1SummaryResult;
}

export interface OlevelAuthoredLessonContent {
  examinerBriefing: {
    principalExaminerTruth: string;
    pakistaniMarkLossTrap: string;
    aStarShiftRule: string;
    urduSummary: string;
    timeAllocationRows: readonly {
      section: string;
      marks: string;
      timeBudget: string;
      targetPace: string;
    }[];
    microCheck: OlevelExaminerMicroCheck;
  };
  markSchemeContrast: {
    framingNote: string;
    pairs: readonly [OlevelContrastPair, OlevelContrastPair, OlevelContrastPair];
  };
  commandWordTriage: {
    sprintNote: string;
    items: readonly [
      OlevelTriageItem,
      OlevelTriageItem,
      OlevelTriageItem,
      OlevelTriageItem,
    ];
  };
  paper1Studio?: OlevelPaper1StudioSpec;
  timedScriptStudio: OlevelTimedStudioSpec;
  genomeRecall: {
    targetSeconds: number;
    items: readonly [OlevelRecallItemSpec, OlevelRecallItemSpec];
  };
}

export interface OlevelAuthoredLessonEntry {
  slot: OlevelLessonCatalogItem;
  content: OlevelAuthoredLessonContent;
}

export interface OlevelGenreDossierItem {
  id: string;
  orderIndex: number;
  title: string;
  categoryLabel: string;
  summary: string;
  keyExaminerRule: string;
  previewPairs: readonly {
    weakLine: string;
    aStarUpgrade: string;
    note: string;
  }[];
  contentStatus: 'preview' | 'authored';
}

export interface OlevelMockArenaSlot {
  id: string;
  orderIndex: number;
  mode: OlevelMockMode;
  title: string;
  durationMin: number;
  totalMarksLabel: string;
  summary: string;
  tracksSupported: readonly OlevelExamTrackId[];
  deliveryWave: number;
  contentStatus: 'planned' | 'authored';
}

export interface OlevelModuleCatalog {
  id: OlevelModuleId;
  code: OlevelModuleCode;
  stageNumber: number;
  title: string;
  subtitle: string;
  accentHex: string;
  tintHex: string;
  lessons?: readonly OlevelLessonCatalogItem[];
  dossiers?: readonly OlevelGenreDossierItem[];
  mockSlots?: readonly OlevelMockArenaSlot[];
}

export interface OlevelHubCatalogData {
  totalSkillLessons: number;
  authoredSkillLessons: number;
  totalDossiers: number;
  totalMockSlots: number;
  modules: readonly OlevelModuleCatalog[];
}

export interface OlevelStudentPreferences {
  selectedTrack: OlevelExamTrackId;
  targetGrade: OlevelTargetGradeId;
  examSeries: OlevelExamSeriesId;
  triageCompletedAt: string | null;
  weakestAos: OlevelAssessmentObjective[];
}

export interface OlevelLessonProgressRecord {
  lessonId: string;
  moduleId: OlevelSkillModuleId;
  examTrack: string;
  completedStages: number[];
  coreMicroCheckPassed: boolean;
  masteryPassed: boolean;
  masteryScorePct: number | null;
  estimatedGradeLabel: string | null;
  recallPassed: boolean;
  recallScorePct: number | null;
  milestoneAwarded: boolean;
  updatedAt: string | null;
}

export interface OlevelHubViewModel {
  studentFirstName: string;
  initialUrduSupport: boolean;
  catalog: OlevelHubCatalogData;
  preferences: OlevelStudentPreferences;
  progressByLessonId: Record<string, OlevelLessonProgressRecord>;
  dueRecallCount: number;
}

export interface OlevelLessonViewModel {
  studentFirstName: string;
  initialUrduSupport: boolean;
  preferences: OlevelStudentPreferences;
  moduleCode: OlevelModuleCode;
  moduleTitle: string;
  slot: OlevelLessonCatalogItem;
  authoredLesson: OlevelAuthoredLessonEntry | null;
  nextLessonId: string | null;
  initialProgress: OlevelLessonProgressRecord;
}
