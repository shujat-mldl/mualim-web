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
  historicalOfficialRangeLabel?: string;
}

export interface OlevelTrackProfile {
  id: OlevelExamTrackId;
  shortLabel: string;
  fullName: string;
  syllabusCode: string;
  syllabusWindow: string;
  thresholdPolicyNote: string;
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
  primaryDossierId: string;
  urduFixHint: string;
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

export interface OlevelCambridge1123Q2SubItem {
  id: string;
  code: '2(a)' | '2(b)' | '2(c)' | '2(d)' | '2(e)';
  targetParagraphNumber: number;
  maxMarks: 1 | 2 | 3;
  kind: 'given_quote_effect' | 'candidate_raw_phrase_and_effect';
  givenQuote?: string;
  questionText: string;
  pointAnchors: readonly OlevelPaper1PointAnchor[];
  acceptedRawPhrases?: readonly {
    phrase: string;
    connotationKeywords: readonly string[];
  }[];
  modelSelectedPhrase?: string;
  modelAnswer: string;
  examinerNote: string;
}

export interface OlevelCambridge1123Q2ItemResult {
  id: string;
  code: string;
  marksAwarded: number;
  maxMarks: number;
  selectedPhraseValid?: boolean;
  selectedPhraseMatched?: string;
  matchedLabels: string[];
  bannedClicheFlagged: boolean;
  techniqueOnlyFlagged: boolean;
  feedback: string;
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
  cambridge1123Q2SubQuestions?: readonly OlevelCambridge1123Q2SubItem[];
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
  writersEffectsVariant?: 'cambridge_1123_5part' | 'igcse_0500_holistic';
  q2SubAnswers?: Record<string, string>;
  q2eSelectedRawPhrase?: string;
  activeExamTrack?: OlevelExamTrackId;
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
  variantEvaluated?: 'cambridge_1123_5part' | 'igcse_0500_holistic';
  q2SubQuestionBreakdown?: OlevelCambridge1123Q2ItemResult[];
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

export type OlevelEvaluatedBy = 'groq_llm' | 'deterministic_fallback';

export type OlevelPromptRelevance =
  | 'on_topic'
  | 'partially_relevant'
  | 'off_topic';

export interface OlevelSentenceRedline {
  originalSpan: string;
  upgradedSpan: string;
  reason: string;
}

export interface OlevelSpokenRehearsalFeedback {
  evaluated: boolean;
  wordCount: number;
  reasoningStrength: 'strong' | 'developing' | 'needs_reasoning';
  matchedAnchors: string[];
  hasCausalReasoning: boolean;
  coachingNote: string;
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
  evaluatedBy?: OlevelEvaluatedBy;
  examinerCoachingNote?: string;
  sentenceRedlines?: OlevelSentenceRedline[];
  promptRelevance?: OlevelPromptRelevance;
}

export type OlevelPaper2WorkbenchMode =
  | 'directed_writing'
  | 'composition_and_essay'
  | 'redline_and_calibration';

export type OlevelPaper2DirectedGenre =
  | 'speech'
  | 'formal_letter'
  | 'formal_report'
  | 'magazine_article'
  | 'persona_journal'
  | 'igcse_0510_email'
  | 'directed_email_1123';

export type OlevelPaper2CompositionGenre =
  | 'descriptive'
  | 'narrative'
  | 'fbise_discursive_essay';

export type OlevelPaper2TabKey =
  | 'timed_studio'
  | 'redline_surgery'
  | 'blind_calibration';

export interface OlevelPaper2StimulusText {
  id: string;
  label: string;
  authorVoice: string;
  text: string;
  hiddenFlawHint: string;
}

export interface OlevelPaper2EvaluationAnchor {
  id: string;
  label: string;
  sourceTextId: string;
  keywordGroups: readonly (readonly string[])[];
}

export interface OlevelPaper2DirectedSpec {
  genre: OlevelPaper2DirectedGenre;
  audienceLabel: string;
  registerLabel: string;
  maxReadingMarks: number;
  maxWritingMarks: number;
  minWords: number;
  maxWords: number;
  formatChecklist: readonly string[];
  taskInstruction: string;
  stimulusTexts: readonly [OlevelPaper2StimulusText, OlevelPaper2StimulusText];
  synthesisAnchors: readonly OlevelPaper2EvaluationAnchor[];
  modelBand5Script: string;
}

export interface OlevelPaper2PlannerBox {
  id: string;
  zoneLabel: string;
  guidance: string;
  placeholder: string;
}

export interface OlevelPaper2CompositionTitleOption {
  id: string;
  genre: OlevelPaper2CompositionGenre;
  label: string;
  titleText: string;
}

export interface OlevelPaper2CompositionSpec {
  primaryGenre: OlevelPaper2CompositionGenre;
  maxContentMarks: number;
  maxStyleMarks: number;
  minWords: number;
  maxWords: number;
  taskInstruction: string;
  titleOptions: readonly OlevelPaper2CompositionTitleOption[];
  plannerBoxes: readonly [
    OlevelPaper2PlannerBox,
    OlevelPaper2PlannerBox,
    OlevelPaper2PlannerBox,
    OlevelPaper2PlannerBox,
  ];
  formatChecklist: readonly string[];
  modelBand5Title: string;
  modelBand5Script: string;
}

export interface OlevelPaper2RedlineDefect {
  id: string;
  genomeId: OlevelErrorGenomeId;
  label: string;
  flawedSnippetPattern: string;
  fixHint: string;
}

export interface OlevelPaper2RedlineChallenge {
  id: string;
  title: string;
  category: 'directed_writing' | 'composition';
  startingBandLabel: string;
  targetBandLabel: string;
  minWords: number;
  maxWords: number;
  stimulusContext: string;
  flawedBand3Script: string;
  defects: readonly OlevelPaper2RedlineDefect[];
  upgradedBand5Reference: string;
}

export interface OlevelPaper2CalibrationScript {
  id: string;
  category: 'directed_writing' | 'composition';
  examLabel: string;
  taskSummary: string;
  candidateExcerpt: string;
  maxReadingOrContentMarks: number;
  maxWritingOrStyleMarks: number;
  officialReadingOrContentMarks: number;
  officialWritingOrStyleMarks: number;
  officialTotalMarks: number;
  officialGradeLabel: string;
  rationaleOptions: readonly [string, string, string];
  correctRationale: string;
  examinerCommentary: string;
}

export interface OlevelPaper2StudioSpec {
  mode: OlevelPaper2WorkbenchMode;
  defaultTab: OlevelPaper2TabKey;
  paperLabel: string;
  examConditionLabel: string;
  directedSpec?: OlevelPaper2DirectedSpec;
  alternateDirectedSpec?: OlevelPaper2DirectedSpec;
  alternateDirectedLabel?: string;
  compositionSpec?: OlevelPaper2CompositionSpec;
  redlineChallenge: OlevelPaper2RedlineChallenge;
  recommendedCalibrationIds: readonly string[];
  spokenPitchQuestion: string;
}

export interface OlevelPaper2SubmissionPayload {
  activeTab: OlevelPaper2TabKey;
  directedFormatVariant?: 'primary' | 'alternate_email_1123';
  selectedTitleId?: string;
  plannerNotes?: Record<string, string>;
  draftText?: string;
  redlineDraftText?: string;
  calibrationScriptId?: string;
  guessedReadingOrContentMarks?: number;
  guessedWritingOrStyleMarks?: number;
  selectedRationale?: string;
  spokenPitchText?: string;
}

export interface OlevelPaper2DirectedBreakdown {
  genre: OlevelPaper2DirectedGenre;
  readingEvaluationMarks: number;
  maxReadingMarks: number;
  writingStyleMarks: number;
  maxWritingMarks: number;
  wordCount: number;
  minWords: number;
  maxWords: number;
  genreConventionPassed: boolean;
  genreConventionFeedback: string;
  matchedSynthesisLabels: string[];
  missedSynthesisLabels: string[];
  hasCounterEvaluation: boolean;
  liftedSpans: string[];
  colonialCalqueHits: string[];
  commaSpliceCount: number;
  sentenceVarietyScore: number;
  offTopicOrGibberishDetected?: boolean;
}

export interface OlevelPaper2CompositionBreakdown {
  genre: OlevelPaper2CompositionGenre;
  contentStructureMarks: number;
  maxContentMarks: number;
  styleAccuracyMarks: number;
  maxStyleMarks: number;
  wordCount: number;
  minWords: number;
  maxWords: number;
  plannerBoxesCompleted: number;
  sensoryVerbCount: number;
  plotDriftDetected: boolean;
  clicheHits: string[];
  commaSpliceCount: number;
  tenseShiftDetected: boolean;
  sentenceLengthStdDev: number;
  sophisticatedPunctuationCount: number;
  offTopicOrGibberishDetected?: boolean;
}

export interface OlevelPaper2RedlineBreakdown {
  wordCount: number;
  minWords: number;
  maxWords: number;
  excisedDefectIds: string[];
  remainingDefects: Array<{
    id: string;
    genomeId: OlevelErrorGenomeId;
    label: string;
    fixHint: string;
  }>;
  upgradedMarksOutOf25: number;
}

export interface OlevelPaper2CalibrationBreakdown {
  scriptId: string;
  studentTotalMarks: number;
  officialTotalMarks: number;
  markDelta: number;
  withinTolerance: boolean;
  rationaleCorrect: boolean;
  officialGradeLabel: string;
  examinerCommentary: string;
}

export interface OlevelPaper2EvaluationResult {
  activeTab: OlevelPaper2TabKey;
  marksAwarded: number;
  maxMarks: number;
  overallPct: number;
  estimatedGradeLabel: string;
  passed: boolean;
  criticalBlockers: string[];
  triggeredGenomeIds: OlevelErrorGenomeId[];
  findings: OlevelScriptSignalFinding[];
  directedBreakdown?: OlevelPaper2DirectedBreakdown;
  compositionBreakdown?: OlevelPaper2CompositionBreakdown;
  redlineBreakdown?: OlevelPaper2RedlineBreakdown;
  calibrationBreakdown?: OlevelPaper2CalibrationBreakdown;
  evaluatedBy?: OlevelEvaluatedBy;
  examinerCoachingNote?: string;
  sentenceRedlines?: OlevelSentenceRedline[];
  promptRelevance?: OlevelPromptRelevance;
  offTopicOrGibberishDetected?: boolean;
}

export type OlevelBoardOralMode =
  | 'fbise_slo_grammar_and_stanza'
  | 'urdu_to_english_translation'
  | 'igcse_0510_listening'
  | 'oral_endorsement_and_coop_viva';

export type OlevelSloCognitiveLevel =
  | 'Knowledge'
  | 'Understanding'
  | 'Application';

export interface OlevelSloGrammarQuestion {
  id: string;
  orderIndex: number;
  cognitiveLevel: OlevelSloCognitiveLevel;
  skillTag: string;
  sentenceStem: string;
  questionText: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}

export interface OlevelPoetryStanzaSpec {
  poemTitle: string;
  poetLabel: string;
  stanzaLines: readonly string[];
  referenceAnchors: readonly {
    id: string;
    label: string;
    keywordGroups: readonly (readonly string[])[];
  }[];
  paraphraseAnchors: readonly {
    id: string;
    label: string;
    keywordGroups: readonly (readonly string[])[];
  }[];
  modelReferenceContext: string;
  modelAnalyticalParaphrase: string;
}

export interface OlevelUrduTranslationClauseAnchor {
  id: string;
  clauseNumber: number;
  urduClause: string;
  label: string;
  keywordGroups: readonly (readonly string[])[];
}

export interface OlevelUrduTranslationSpec {
  passageTitle: string;
  urduPassageFull: string;
  requiredAnchorTense: 'past' | 'present';
  tenseGuidance: string;
  clauseAnchors: readonly OlevelUrduTranslationClauseAnchor[];
  modelEnglishTranslation: string;
}

export interface OlevelListeningTurn {
  id: string;
  speaker: string;
  roleLabel: string;
  text: string;
}

export interface OlevelListeningQuestion {
  id: string;
  orderIndex: number;
  questionType: 'mcq' | 'gap_fill';
  trapBadge: string;
  questionText: string;
  options?: readonly [string, string, string, string];
  correctAnswer: string;
  acceptedGapPatterns?: readonly string[];
  maxWords?: number;
  distractorTrapWords?: readonly string[];
  explanation: string;
}

export interface OlevelListening0510Spec {
  trackTitle: string;
  scenarioIntro: string;
  turns: readonly OlevelListeningTurn[];
  questions: readonly OlevelListeningQuestion[];
}

export type OlevelOralDiscourseMove =
  | 'STRUCTURED_OPENING_CLAIM'
  | 'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM'
  | 'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE';

export interface OlevelOralTurnDelta {
  turnIndex: number;
  candidateExcerpt: string;
  newlyUnlockedMoves: OlevelOralDiscourseMove[];
  wordCount: number;
  unexpandedRisk: boolean;
  monotoneOrScriptRisk: boolean;
}

export interface OlevelOralExaminerState {
  unlockedMoves: OlevelOralDiscourseMove[];
  turnCount: number;
  unexpandedTurnCount: number;
  monotoneRiskCount: number;
  grade1HighReady: boolean;
  trajectory: OlevelOralTurnDelta[];
}

export interface OlevelOralEndorsementSpec {
  topicId: string;
  topicTitle: string;
  candidateCardCue: string;
  talkingPoints: readonly string[];
  openingExaminerQuestion: string;
  supportsCoopLab: boolean;
  peerRubricChecklist?: readonly string[];
  modelGrade1HighResponse: string;
}

export interface OlevelBoardOralStudioSpec {
  mode: OlevelBoardOralMode;
  studioLabel: string;
  examConditionLabel: string;
  sloGrammarQuestions?: readonly OlevelSloGrammarQuestion[];
  stanzaSpec?: OlevelPoetryStanzaSpec;
  translationSpec?: OlevelUrduTranslationSpec;
  listeningSpec?: OlevelListening0510Spec;
  oralSpec?: OlevelOralEndorsementSpec;
}

export interface OlevelBoardOralSubmissionPayload {
  mode: OlevelBoardOralMode;
  sloAnswers?: Record<string, string>;
  referenceContextText?: string;
  paraphraseAnalysisText?: string;
  englishTranslationText?: string;
  listeningAnswers?: Record<string, string>;
  oralTranscriptTurns?: Array<{
    text: string;
    durationSec?: number;
  }>;
  oralState?: OlevelOralExaminerState;
  peerChecklistCompletedIds?: string[];
}

export interface OlevelBoardOralEvaluationResult {
  mode: OlevelBoardOralMode;
  marksAwarded: number;
  maxMarks: number;
  overallPct: number;
  estimatedGradeLabel: string;
  passed: boolean;
  criticalBlockers: string[];
  triggeredGenomeIds: OlevelErrorGenomeId[];
  findings: OlevelScriptSignalFinding[];
  sloBreakdown?: Array<{
    id: string;
    cognitiveLevel: OlevelSloCognitiveLevel;
    skillTag: string;
    correct: boolean;
    explanation: string;
  }>;
  stanzaBreakdown?: {
    referenceMarks: number;
    maxReferenceMarks: number;
    paraphraseMarks: number;
    maxParaphraseMarks: number;
    liftedSpans: string[];
    archaicInversionHits: string[];
    techniqueOnlyFlagged: boolean;
  };
  translationBreakdown?: {
    matchedClauseLabels: string[];
    missedClauseLabels: string[];
    calqueHits: string[];
    tenseLockPassed: boolean;
  };
  listeningBreakdown?: Array<{
    id: string;
    orderIndex: number;
    correct: boolean;
    exceededWordLimit: boolean;
    hitDistractorTrap: boolean;
    explanation: string;
  }>;
  oralBreakdown?: {
    structureDevelopmentMarks: number;
    vocabRegisterMarks: number;
    interactiveResponsivenessMarks: number;
    prosodyFlowMarks: number;
    totalOutOf40: number;
    endorsementGradeLabel: string;
    unlockedMoves: OlevelOralDiscourseMove[];
    monotoneOrUnexpandedFlagged: boolean;
  };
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
  paper2Studio?: OlevelPaper2StudioSpec;
  boardOralStudio?: OlevelBoardOralStudioSpec;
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

export type OlevelDossierVoiceGender = 'female' | 'male';

export interface OlevelDossierAudioPair {
  id: string;
  weakLine: string;
  aStarUpgrade: string;
  note: string;
  followUpAnchorLine: string;
  errorGenomeId: OlevelErrorGenomeId;
  voiceGender: OlevelDossierVoiceGender;
}

export interface OlevelDossierQuickQuiz {
  question: string;
  options: readonly [string, string, string];
  correctAnswer: string;
  explanation: string;
}

export interface OlevelDossierActiveForgeSpec {
  scenarioContext: string;
  flawedDraftLine: string;
  requiredConcepts: readonly string[];
  forbiddenTraps: readonly string[];
  modelUpgradeLine: string;
  coachingTip: string;
}

export interface OlevelDossierForgeEvaluation {
  passed: boolean;
  matchedConcepts: string[];
  missingConcepts: string[];
  forbiddenTrapHits: string[];
  feedback: string;
}

export interface OlevelGenerativeRepairChallenge {
  errorGenomeId: OlevelErrorGenomeId;
  dossierId: string;
  title: string;
  scenarioPrompt: string;
  flawedDraftLine: string;
  forgeSpec: OlevelDossierActiveForgeSpec;
}

export interface OlevelGenreDossierItem {
  id: string;
  orderIndex: number;
  title: string;
  categoryLabel: string;
  summary: string;
  keyExaminerRule: string;
  urduConceptGloss?: string;
  previewPairs: readonly {
    weakLine: string;
    aStarUpgrade: string;
    note: string;
  }[];
  fullPairs?: readonly OlevelDossierAudioPair[];
  quickQuizCheck?: OlevelDossierQuickQuiz;
  activeForge?: OlevelDossierActiveForgeSpec;
  contentStatus: 'preview' | 'authored';
}

export type OlevelRecallIntervalDays = 1 | 3 | 7 | 14;

export interface OlevelRecallBaselineDrill {
  itemKey: string;
  lessonId: string;
  errorGenomeId: OlevelErrorGenomeId;
  domainLabel: string;
  scenarioPrompt: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}

export interface OlevelRecallQueueItem {
  id: string;
  lessonId: string;
  itemKey: string;
  errorGenomeTag: OlevelErrorGenomeId;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: OlevelRecallIntervalDays;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
  isDueNow: boolean;
  promptText: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}

export interface OlevelRecallVaultMetrics {
  totalTracked: number;
  dueNowCount: number;
  activeCount: number;
  masteredCount: number;
  retentionScorePct: number;
  countsByGenome: Record<OlevelErrorGenomeId, number>;
}

export type OlevelMockFormId = 'form_a' | 'form_b';

export interface OlevelCognitiveStaminaTelemetry {
  earlyHalfAccuracyPct: number;
  lateHalfAccuracyPct: number;
  deltaPct: number;
  fatigueDetected: boolean;
  coachingDiagnosis: string;
}

export interface OlevelMockAttemptSummary {
  id: string;
  slotId: string;
  mode: OlevelMockMode;
  formId?: OlevelMockFormId;
  examTrack: OlevelExamTrackId;
  targetGrade: OlevelTargetGradeId;
  achievedMarks: number;
  maxMarks: number;
  predictedGrade: string;
  passedTarget: boolean;
  queuedGenomeTags: OlevelErrorGenomeId[];
  durationSec: number;
  createdAt: string;
  staminaTelemetry?: OlevelCognitiveStaminaTelemetry;
  autoSubmittedOnExpiry?: boolean;
  strictExamMode?: boolean;
}

export interface OlevelArenaSimulationPack {
  slotId: string;
  formId: OlevelMockFormId;
  formLabel: string;
  examCodeLabel: string;
  paperTitle: string;
  examinerBriefingNote: string;
  durationMin: number;
  maxMarks: number;
  defaultTrack: OlevelExamTrackId;
  /** OB8-M2 (Cambridge 1123 Paper 1): Early Comprehension + Effects, Late <=150w Summary */
  paper1ComprehensionSpec?: OlevelPaper1StudioSpec;
  paper1WritersEffectsSpec?: OlevelPaper1StudioSpec;
  paper1SummarySpec?: OlevelPaper1StudioSpec;
  /** OB8-M3 (Cambridge 1123 Paper 2): Early Directed Writing, Late Composition */
  paper2DirectedSpec?: OlevelPaper2StudioSpec;
  paper2CompositionSpec?: OlevelPaper2StudioSpec;
  /** OB8-M4 (IGCSE 0510 150-Mark Weighted): Early <=120w Summary + Email, Late 0510 Listening */
  eslSummarySpec?: OlevelPaper1StudioSpec;
  eslEmailSpec?: OlevelPaper2StudioSpec;
  eslListeningSpec?: OlevelBoardOralStudioSpec;
  /** OB8-M5 (FBISE 100-Mark SLO): Early Sec A SLO + Sec B Stanza & Précis, Late Sec C Report & Urdu Translation */
  fbiseSloGrammarSpec?: OlevelBoardOralStudioSpec;
  fbiseStanzaSpec?: OlevelBoardOralStudioSpec;
  fbisePrecisSpec?: OlevelPaper1StudioSpec;
  fbiseReportSpec?: OlevelPaper2StudioSpec;
  fbiseTranslationSpec?: OlevelBoardOralStudioSpec;
  /** OB8-M6 (IGCSE Oral Endorsement Viva): Early 2-Min Talk + Late Socratic Probing */
  oralVivaSpec?: OlevelBoardOralStudioSpec;
}

export interface OlevelSimulationBundle {
  slot: OlevelMockArenaSlot;
  selectedTrack: OlevelExamTrackId;
  targetGrade: OlevelTargetGradeId;
  preferences: OlevelStudentPreferences;
  recallQueue: OlevelRecallQueueItem[];
  recallMetrics: OlevelRecallVaultMetrics;
  diagnosticBaselineDrills: readonly OlevelRecallBaselineDrill[];
  simulationForms?: Readonly<Record<OlevelMockFormId, OlevelArenaSimulationPack>>;
  recentAttempts: OlevelMockAttemptSummary[];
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
  completedDossierIds?: string[];
}

export interface OlevelStudentPreferences {
  selectedTrack: OlevelExamTrackId;
  targetGrade: OlevelTargetGradeId;
  examSeries: OlevelExamSeriesId;
  triageCompletedAt: string | null;
  weakestAos: OlevelAssessmentObjective[];
}

export interface OlevelLessonMasteryPayload {
  savedAt: string;
  evaluatedBy?: OlevelEvaluatedBy;
  scriptText?: string;
  spokenDefenseText?: string;
  spokenRehearsalFeedback?: OlevelSpokenRehearsalFeedback;
  paper1Submission?: Record<string, unknown>;
  paper2Submission?: Record<string, unknown>;
  boardOralSubmission?: Record<string, unknown>;
  signalAnalysis?: OlevelScriptSignalAnalysis;
  paper1Evaluation?: OlevelPaper1EvaluationResult;
  paper2Evaluation?: OlevelPaper2EvaluationResult;
  boardOralEvaluation?: OlevelBoardOralEvaluationResult;
  anchorHits?: string[];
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
  masteryPayload?: OlevelLessonMasteryPayload | null;
}

export interface OlevelHubViewModel {
  studentFirstName: string;
  initialUrduSupport: boolean;
  catalog: OlevelHubCatalogData;
  preferences: OlevelStudentPreferences;
  progressByLessonId: Record<string, OlevelLessonProgressRecord>;
  dueRecallCount: number;
  recentMockAttempts: OlevelMockAttemptSummary[];
  completedDossierIds?: string[];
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
