/**
 * Pure domain types for the SpeakUp by Mualim OET 2.0 Healthcare Module (O1–O8).
 * Zero runtime corpus imports so client bundles never pull in server blueprints.
 */

export type OetOfficialProfessionId =
  | 'medicine'
  | 'nursing'
  | 'dentistry'
  | 'dietetics'
  | 'occupational_therapy'
  | 'optometry'
  | 'pharmacy'
  | 'physiotherapy'
  | 'podiatry'
  | 'radiography'
  | 'speech_pathology'
  | 'veterinary_science';

export type OetSelectableProfession =
  | 'medicine'
  | 'nursing'
  | 'pharmacy'
  | 'dentistry'
  | 'physiotherapy';

export type OetActiveProfession =
  | 'medicine'
  | 'nursing'
  | 'pharmacy'
  | 'dentistry'
  | 'physiotherapy';

export type OetLessonTrackScope = 'shared' | 'profession_switched';

export type OetModuleId = 'o1' | 'o2' | 'o3' | 'o4' | 'o5' | 'o6' | 'o7' | 'o8';

export type OetSkillModuleId = 'o1' | 'o2' | 'o3' | 'o4' | 'o5' | 'o6';

export type OetModuleCode =
  | 'O1'
  | 'O2'
  | 'O3'
  | 'O4'
  | 'O5'
  | 'O6'
  | 'O7'
  | 'O8';

export type OetSubTestPaper =
  | 'orientation'
  | 'reading_part_a'
  | 'reading_parts_bc'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'lexis_vault'
  | 'recall_mock';

export type OetDeliveryWave = 1 | 2 | 3 | 4 | 5;

export type OetGradeLetter = 'A' | 'B' | 'C+' | 'C' | 'D' | 'E';

export type OetRegulatorId =
  | 'uk_gmc'
  | 'australia_ahpra'
  | 'uk_nmc'
  | 'us_ecfmg'
  | 'ireland_imc'
  | 'ireland_nmbi'
  | 'nz_mcnz'
  | 'uk_hcpc'
  | 'uk_gphc'
  | 'uk_gdc';

export type OetDeliveryMode = 'venue_paper_or_computer' | 'oet_at_home';

export type OetWritingCriterionId =
  | 'purpose'
  | 'content'
  | 'conciseness_clarity'
  | 'genre_style'
  | 'organisation_layout'
  | 'language';

export interface OetWritingCriteriaScores {
  /** Official OET Purpose scale: 0..3 */
  purpose: number;
  /** Official OET Content scale: 0..7 */
  content: number;
  /** Official OET Conciseness & Clarity scale: 0..7 */
  conciseness_clarity: number;
  /** Official OET Genre & Style scale: 0..7 */
  genre_style: number;
  /** Official OET Organisation & Layout scale: 0..7 */
  organisation_layout: number;
  /** Official OET Language scale: 0..7 */
  language: number;
}

export type OetSpeakingLinguisticCriterionId =
  | 'intelligibility'
  | 'fluency'
  | 'appropriateness'
  | 'grammar_expression';

export type OetSpeakingClinicalCriterionId =
  | 'relationship_building'
  | 'patient_perspective'
  | 'providing_structure'
  | 'information_gathering'
  | 'information_giving';

export type OetClinicalIndicatorCode =
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'B1'
  | 'B2'
  | 'B3'
  | 'C1'
  | 'C2'
  | 'C3'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D5'
  | 'E1'
  | 'E2'
  | 'E3'
  | 'E4'
  | 'E5';

export interface OetSpeakingCriteriaScores {
  /** Official OET Speaking Linguistic criteria: each 0..6 */
  linguistic: Record<OetSpeakingLinguisticCriterionId, number>;
  /** Official OET Speaking Clinical Communication criteria: each 0..3 */
  clinical: Record<OetSpeakingClinicalCriterionId, number>;
}

export type OetErrorGenomeId =
  | 'eg_oet_01_jargon_leakage'
  | 'eg_oet_02_chronological_case_dump'
  | 'eg_oet_03_buried_letter_purpose'
  | 'eg_oet_04_direct_imperative_advice'
  | 'eg_oet_05_compound_leading_questions'
  | 'eg_oet_06_robotic_empathy_template'
  | 'eg_oet_07_info_dump_no_chunk_check'
  | 'eg_oet_08_tense_shift_timeline'
  | 'eg_oet_09_drug_dosage_si_orthography'
  | 'eg_oet_10_part_a_overreading_pace'
  | 'eg_oet_11_listening_distractor_latch'
  | 'eg_oet_12_stance_reference_trap';

export interface OetErrorGenomeFamily {
  id: OetErrorGenomeId;
  code: string;
  title: string;
  subTestTag: string;
  criterionCodes: readonly string[];
  diagnosticPattern: string;
  microDrillRemedy: string;
}

export interface OetSpiralBridgeRef {
  coreUnitId: string;
  coreLessonId: string;
  prerequisiteSkillLabel: string;
}

export interface CoreSpiralBridgeTarget {
  coreUnitId: string;
  coreUnitNumber: number;
  coreUnitOrderIndex: number;
  coreUnitTitle: string;
  coreLessonId: string;
  coreLessonTitle: string;
}

export interface OetSittingScores {
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
}

export interface OetRegulatorProfile {
  id: OetRegulatorId;
  shortLabel: string;
  fullName: string;
  country: string;
  professionFocus: string;
  effectiveLabel: string;
  targetCutoffs: OetSittingScores;
  /** Optional 4-paper aggregate total required in a single sitting (e.g., 1,400 for UK HCPC). */
  minAggregateScoreAcrossFour?: number;
  allowTwoSittings: boolean;
  sittingWindowMonths: number | null;
  twoSittingMinFloors: OetSittingScores | null;
  acceptsOetAtHome: boolean;
  summaryRule: string;
}

export interface OetRegulatorPaperVerdict {
  paper: keyof OetSittingScores;
  label: string;
  requiredScore: number;
  achievedScore: number;
  passed: boolean;
  floorBreached: boolean;
  minFloor: number | null;
}

export interface OetRegulatorVerdict {
  regulatorId: OetRegulatorId;
  regulatorName: string;
  passed: boolean;
  usedTwoSittings: boolean;
  deliveryBlocked: boolean;
  headline: string;
  reasons: string[];
  paperVerdicts: OetRegulatorPaperVerdict[];
  achievedAggregateScore?: number;
  requiredAggregateScore?: number | null;
}

/* ============================================================================
 * 5-Stage Clinical Apprenticeship Lesson Contracts
 * 1. Ward Briefing -> 2. Pragmatic Shift -> 3. Triage Sprint ->
 * 4. Clinical Studio -> 5. Genome Recall
 * ========================================================================== */

export interface OetWardBriefingStage {
  clinicalContextLabel: string;
  examPaperLabel: string;
  timeBudgetLabel: string;
  targetCriteria: string[];
  cPlusPlateauTrap: string;
  gradeBPlusClinicalShift: string;
  briefingAudioScript: string;
  strategyMicroCheck: {
    question: string;
    trapOption: string;
    shiftOption: string;
    explanation: string;
  };
  coreSpiralBridges: OetSpiralBridgeRef[];
  urduBriefingGloss: string;
}

export interface OetPragmaticShiftStage {
  title: string;
  clinicalRationale: string;
  opdTrapSpecimen: {
    label: string;
    quote: string;
    whyItLosesMarks: string;
  };
  patientCenteredModel: {
    label: string;
    quote: string;
    speakerGender: 'female' | 'male';
    whyItScoresGradeBPlus: string;
  };
  urduContrastiveNote: string;
  keyTakeawayRule: string;
  verificationCheck: {
    question: string;
    options: [string, string, string];
    correctAnswer: string;
    explanation: string;
  };
}

export interface OetTriageSprintItem {
  id: string;
  clinicalSnippet: string;
  contextTag: string;
  correctCategory: string;
  criterionCode: string;
  explanation: string;
}

export interface OetTriageSprintStage {
  title: string;
  instruction: string;
  categories: [string, string] | [string, string, string];
  items: OetTriageSprintItem[];
}

export interface OetOrientationScenarioItem {
  id: string;
  scenarioTitle: string;
  clinicalCase: string;
  options: string[];
  correctAnswer: string;
  criterionTag: string;
  explanation: string;
}

/* ============================================================================
 * Wave OET-2 — Receptive Sub-Test Contracts
 * Reading Part A (4-Text Expeditious Lookup), Reading Parts B & C,
 * and Listening Parts A, B & C (ONCE ONLY Multi-Voice Audio)
 * ========================================================================== */

export type OetReadingTextId = 'A' | 'B' | 'C' | 'D';

export type OetReadingPartATextFormat =
  | 'protocol_prose'
  | 'drug_dosing_table'
  | 'triage_algorithm'
  | 'patient_leaflet';

export interface OetReadingPartATextBlock {
  id: OetReadingTextId;
  title: string;
  format: OetReadingPartATextFormat;
  clinicalSourceLabel: string;
  paragraphs: string[];
  structuredRows?: Array<{
    label: string;
    value: string;
    alertNote?: string;
  }>;
}

export type OetReadingPartAQuestionKind =
  | 'text_matching'
  | 'short_answer'
  | 'sentence_completion';

export interface OetReadingPartAQuestion {
  id: string;
  questionNumber: number;
  kind: OetReadingPartAQuestionKind;
  stem: string;
  gapPrefix?: string;
  gapSuffix?: string;
  maxWords?: number;
  acceptedVerbatimAnswers: string[];
  forbiddenInflectionOrAbbrevTraps?: string[];
  sourceTextId: OetReadingTextId;
  verbatimProofQuote: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
}

export interface OetReadingPartBCExtract {
  id: string;
  part: 'B' | 'C';
  badgeLabel: string;
  title: string;
  workplaceGenreLabel: string;
  paragraphs: string[];
}

export type OetReadingPartBCFocusTag =
  | 'directive_gist'
  | 'distractor_scope'
  | 'authorial_stance'
  | 'pronoun_reference'
  | 'lexical_nuance'
  | 'evidence_synthesis'
  | 'figurative_metaphor'
  | 'clinician_knowledge_override';

export interface OetReadingPartBCQuestion {
  id: string;
  questionNumber: number;
  part: 'B' | 'C';
  extractId: string;
  focusTag: OetReadingPartBCFocusTag;
  stem: string;
  /** Part B MUST have exactly 3 options; Part C MUST have exactly 4 options. */
  options: [string, string, string] | [string, string, string, string];
  correctAnswer: string;
  verbatimProofQuote: string;
  distractorTrapNote: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
  /** 1-indexed paragraph anchor ([¶1]..[¶7]) for Part C reference/metaphor items. */
  targetParagraphNumber?: number;
  /** Option representing a real-world medical truth NOT supported by the printed extract. */
  clinicianKnowledgeOverrideOption?: string;
}

export type OetClinicalSpellingBucket =
  | 'ae_oe_diphthong'
  | 'silent_consonant_cluster'
  | 'double_consonant'
  | 'compound_or_hyphen'
  | 'plural_inflection'
  | 'pharmacology_suffix';

export interface OetListeningDialogueTurn {
  speaker: string;
  roleLabel: string;
  gender: 'female' | 'male';
  text: string;
}

export interface OetListeningExtract {
  id: string;
  part: 'A' | 'B' | 'C';
  title: string;
  clinicalSettingLabel: string;
  prepSeconds: number;
  turns: OetListeningDialogueTurn[];
}

export type OetListeningQuestion =
  | {
      kind: 'part_a_note_gap';
      id: string;
      extractId: string;
      questionNumber: number;
      sectionHeading: string;
      notePrefix: string;
      noteSuffix: string;
      maxWords: number;
      acceptedAnswers: string[];
      distractorPreCorrectionTrap?: string;
      /** Colloquial everyday patient wording heard aloud in the recording. */
      colloquialCueHeard?: string;
      /** Ruled-out or negated condition/trigger mentioned only to be dismissed by the speaker. */
      negativePolarityTrap?: string;
      spellingBucket?: OetClinicalSpellingBucket;
      errorGenomeId: OetErrorGenomeId;
      explanation: string;
    }
  | {
      kind: 'part_bc_mcq';
      id: string;
      part: 'B' | 'C';
      extractId: string;
      questionNumber: number;
      stem: string;
      /** Strictly 3 options (A/B/C) for BOTH Listening Part B and Listening Part C. */
      options: [string, string, string];
      correctAnswer: string;
      distractorTrapNote: string;
      errorGenomeId: OetErrorGenomeId;
      explanation: string;
    };

export interface OetReadingPartAStudioStage {
  kind: 'reading_part_a';
  title: string;
  instructions: string;
  timeLimitSeconds: number;
  headerMapWarmupSeconds: number;
  passThresholdPct: number;
  clinicalTopic: string;
  texts: [
    OetReadingPartATextBlock,
    OetReadingPartATextBlock,
    OetReadingPartATextBlock,
    OetReadingPartATextBlock,
  ];
  questions: OetReadingPartAQuestion[];
}

export interface OetReadingPartsBCStudioStage {
  kind: 'reading_parts_bc';
  title: string;
  instructions: string;
  timeLimitSeconds: number;
  passThresholdPct: number;
  extracts: OetReadingPartBCExtract[];
  questions: OetReadingPartBCQuestion[];
}

export interface OetListeningStudioStage {
  kind: 'listening';
  title: string;
  instructions: string;
  passThresholdPct: number;
  singlePlayEnforced: true;
  extracts: OetListeningExtract[];
  questions: OetListeningQuestion[];
}

/* ============================================================================
 * Wave OET-3 — Case-Note Triage & Clinical Letter Writing Contracts
 * 5m Reading & Triage + 40m Drafting (180–200 Body Words) across Medicine & Nursing
 * ========================================================================== */

export type OetCaseNoteTriageDecision = 'keep' | 'synthesize' | 'omit';

export type OetLetterGenre =
  | 'new_specialist_referral'
  | 'urgent_acute_transfer'
  | 'discharge_continuity_handover'
  | 'known_recipient_update'
  | 'lay_patient_carer_advice';

export type OetRecipientAudience =
  | 'peer_clinician'
  | 'known_clinician'
  | 'lay_patient_or_carer';

export interface OetCaseNoteBullet {
  id: string;
  sectionHeading: string;
  rawNoteText: string;
  expectedDecision: OetCaseNoteTriageDecision;
  /** Key tokens/phrases verifying whether kept or improperly dumped */
  clinicalKeywords: string[];
  triageRationale: string;
}

export interface OetShorthandGlossaryEntry {
  shorthand: string;
  expansion: string;
}

export type OetSerialRowClinicalSignificance =
  | 'critical_keep'
  | 'trend_synthesize'
  | 'normal_omit';

export interface OetSerialLabOrVitalRow {
  timestampLabel: string;
  parameterLabel: string;
  valueText: string;
  clinicalSignificance: OetSerialRowClinicalSignificance;
}

export interface OetProfessionWritingCasePacket {
  profession: OetActiveProfession;
  caseTitle: string;
  patientHeaderLine: string;
  recipientNameAndTitle: string;
  recipientAddressLines: string[];
  recipientAudience: OetRecipientAudience;
  letterGenre: OetLetterGenre;
  writingTaskInstruction: string;
  expectedPurposeVerbsAndKeywords: string[];
  caseNotes: OetCaseNoteBullet[];
  shorthandGlossary?: OetShorthandGlossaryEntry[];
  serialLabOrVitalRows?: OetSerialLabOrVitalRow[];
  forbiddenJargonForLayLetter?: string[];
  modelGradeALetter: string;
  modelBodyWordCount: number;
}

export interface OetWritingCaseNotesStudioStage {
  kind: 'writing_case_notes';
  title: string;
  instructions: string;
  readingTimeSeconds: number;
  writingTimeSeconds: number;
  recommendedMinBodyWords: number;
  recommendedMaxBodyWords: number;
  passScaledScore: number;
  tracks: {
    medicine: OetProfessionWritingCasePacket;
    nursing: OetProfessionWritingCasePacket;
    pharmacy?: OetProfessionWritingCasePacket;
    dentistry?: OetProfessionWritingCasePacket;
    physiotherapy?: OetProfessionWritingCasePacket;
  };
}

export type OetBodyLengthStatus =
  | 'empty'
  | 'severely_under'
  | 'under_target'
  | 'optimal'
  | 'acceptable'
  | 'over_target'
  | 'severely_over';

export interface OetLetterBodyExtraction {
  bodyText: string;
  bodyParagraphs: string[];
  bodyWordCount: number;
  totalRawWordCount: number;
  hasSalutation: boolean;
  hasReferenceLine: boolean;
  hasSignOff: boolean;
  lengthStatus: OetBodyLengthStatus;
}

export interface OetCaseNoteTriageBulletFeedback {
  bulletId: string;
  sectionHeading: string;
  rawNoteText: string;
  expectedDecision: OetCaseNoteTriageDecision;
  selectedDecision: OetCaseNoteTriageDecision | null;
  isCorrect: boolean;
  triageRationale: string;
}

export interface OetCaseNoteTriageEvaluation {
  correctCount: number;
  totalBullets: number;
  accuracyPct: number;
  missedEssentialIds: string[];
  dumpedDistractorIds: string[];
  bulletFeedback: OetCaseNoteTriageBulletFeedback[];
}

export interface OetUnsafeAbbreviationMatch {
  matchedText: string;
  category:
    | 'trailing_zero_dose'
    | 'naked_leading_decimal'
    | 'unsafe_latin_frequency'
    | 'unsafe_unit_abbrev'
    | 'cramped_si_unit';
  safeReplacementHint: string;
}

export interface OetClinicalGrammarSlipMatch {
  matchedText: string;
  category:
    | 'clinical_timeline_tense'
    | 'double_conjunction'
    | 'verb_preposition_valency';
  fixHint: string;
}

export interface OetWritingDraftScan {
  extraction: OetLetterBodyExtraction;
  validBodyWordCount: number;
  gibberishWordCount: number;
  isNonAttemptOrGibberish: boolean;
  buriedOrMissingPurpose: boolean;
  matchedPurposeKeywords: string[];
  hasPurposeOpeningCue: boolean;
  essentialTotalCount: number;
  essentialCoveredCount: number;
  essentialCoverageRatio: number;
  missingEssentialBulletIds: string[];
  dumpedDistractorBulletIds: string[];
  dumpedDistractorLabels: string[];
  chronologicalDiarySentenceCount: number;
  hasChronologicalDiaryTrap: boolean;
  hasRawBulletCopying: boolean;
  layJargonMatches: string[];
  authoritarianImperativeMatches: string[];
  informalRegisterMatches: string[];
  judgmentalLabelMatches: string[];
  bureaucraticCalqueMatches: string[];
  subjectiveAdjectiveMatches: string[];
  thirdPersonRecipientAwarenessMatches: string[];
  unsafeAbbreviationMatches: OetUnsafeAbbreviationMatch[];
  clinicalGrammarSlips: OetClinicalGrammarSlipMatch[];
  liveWarnings: string[];
}

export interface OetWritingCriteriaNotes {
  purpose: string;
  content: string;
  conciseness_clarity: string;
  genre_style: string;
  organisation_layout: string;
  language: string;
}

export interface OetWritingEvaluationResult {
  profession: OetActiveProfession;
  criteriaScores: OetWritingCriteriaScores;
  criteriaNotes: OetWritingCriteriaNotes;
  rawTotalOutOf38: number;
  scaledScore: number;
  grade: OetGradeLetter;
  passed: boolean;
  nmc300Ready: boolean;
  gmcAhpra350Ready: boolean;
  scan: OetWritingDraftScan;
  triage: OetCaseNoteTriageEvaluation | null;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: OetErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
}

/* ============================================================================
 * Wave OET-D2 — Redline Surgery (310 C+ -> 450 A) & Blind OET Assessor Lab
 * ========================================================================== */

export type OetRedlineDefectTag =
  | 'buried_purpose'
  | 'dumped_distractors'
  | 'bureaucratic_calque'
  | 'subjective_or_judgmental'
  | 'unsafe_abbrev_or_timeline'
  | 'bloated_word_count';

export interface OetRedlineEmbeddedDefect {
  tag: OetRedlineDefectTag;
  offendingSubstring: string;
  surgicalFixInstruction: string;
}

export interface OetRedlineSurgeryChallenge {
  id: string;
  lessonId: string;
  profession: 'medicine' | 'nursing';
  title: string;
  flawedDraftText: string;
  baselineFlawedScore: number;
  embeddedDefects: OetRedlineEmbeddedDefect[];
  mustPreserveClinicalFacts: string[];
  targetMinBodyWords: number;
  targetMaxBodyWords: number;
}

export interface OetRedlineSurgeryEvaluation {
  removedDefectTags: OetRedlineDefectTag[];
  remainingDefects: OetRedlineEmbeddedDefect[];
  preservedFactsCount: number;
  totalRequiredFacts: number;
  missingClinicalFacts: string[];
  bodyWordCount: number;
  withinWordBudget: boolean;
  upgradedWritingEvaluation: OetWritingEvaluationResult;
  passedSurgery: boolean;
}

export interface OetBlindCalibrationAnchorScript {
  id: string;
  title: string;
  profession: OetActiveProfession;
  taskSummary: string;
  essentialCaseFacts: string[];
  distractorCaseFacts: string[];
  candidateLetterText: string;
  josPredictiveQuestion: string;
  josPredictiveOptions: [string, string, string];
  josCorrectOption: string;
  officialScores: OetWritingCriteriaScores;
  officialScaledScore: number;
  officialGrade: OetGradeLetter;
  assessorCommentaryByCriterion: OetWritingCriteriaNotes;
}

export interface OetBlindCalibrationCriterionDelta {
  user: number;
  official: number;
  delta: number;
  note: string;
}

export interface OetBlindCalibrationEvaluation {
  anchorId: string;
  josCueCorrect: boolean;
  purposeExactMatch: boolean;
  meanAbsoluteCriterionError: number;
  calibrationAccuracyPct: number;
  calibrated: boolean;
  criterionDeltas: Record<
    OetWritingCriterionId,
    OetBlindCalibrationCriterionDelta
  >;
  inflationBiasLabel:
    | 'well_calibrated'
    | 'over_generous_inflation'
    | 'over_strict';
}

/* ============================================================================
 * Wave OET-4 — Speaking OSCE Role-Play & Calgary-Cambridge (A1–E5) Contracts
 * 3m Role-Play Card Prep + 5m Multi-Turn Consultation & 2-Up Colleague Co-Op
 * ========================================================================== */

export type OetPatientRelationshipType =
  | 'new_patient'
  | 'known_follow_up'
  | 'anxious_carer_or_relative';

export interface OetRolePlayExchangeSlot {
  id: string;
  turnNumber: number;
  stageFocusLabel: string;
  targetIndicatorCodes: OetClinicalIndicatorCode[];
  patientCueText: string;
  patientHiddenContextForCoop: string;
  expectedTaskGoal: string;
  requiredTaskKeywords: string[];
  gradeBPlusClinicianModel: string;
}

export interface OetGatedIceSecret {
  id: string;
  cueLabel: string;
  trustThreshold: number;
  topicProbeKeywords: string[];
  guardedHesitationReply: string;
  unlockedDisclosureText: string;
  targetIndicatorCode: OetClinicalIndicatorCode;
}

export type OetVirtualPatientEmotionTag =
  | 'guarded'
  | 'anxious'
  | 'warming_up'
  | 'collaborative_trust'
  | 'frustrated_escalating'
  | 'clammed_up';

export interface OetVirtualPatientTurnDelta {
  turnIndex: number;
  clinicianExcerpt: string;
  trustBefore: number;
  trustAfter: number;
  frustrationBefore: number;
  frustrationAfter: number;
  emotionTag: OetVirtualPatientEmotionTag;
  positiveDrivers: string[];
  negativePenalties: string[];
  newlyUnlockedSecretIds: string[];
  interceptedLockedSecretId: string | null;
}

export interface OetVirtualPatientSessionState {
  trust: number;
  frustration: number;
  emotionTag: OetVirtualPatientEmotionTag;
  unlockedSecretIds: string[];
  consecutiveEmpathyFailures: number;
  encounterTerminatedEarly: boolean;
  trajectory: OetVirtualPatientTurnDelta[];
}

export interface OetProfessionRolePlayCard {
  profession: OetActiveProfession;
  cardTitle: string;
  clinicalSetting: string;
  patientPersonaName: string;
  patientGender: 'female' | 'male';
  relationshipType: OetPatientRelationshipType;
  candidateBackgroundText: string;
  candidateTaskBullets: string[];
  interlocutorSecretBrief: string;
  forbiddenUnexplainedJargon: string[];
  exchanges: OetRolePlayExchangeSlot[];
  gatedIceSecrets?: [OetGatedIceSecret, OetGatedIceSecret];
  initialPatientState?: { trust: number; frustration: number };
}

export interface OetSpeakingRolePlayStudioStage {
  kind: 'speaking_roleplay';
  title: string;
  instructions: string;
  prepTimeSeconds: number;
  rolePlayTimeSeconds: number;
  passScaledScore: number;
  tracks: {
    medicine: OetProfessionRolePlayCard;
    nursing: OetProfessionRolePlayCard;
    pharmacy?: OetProfessionRolePlayCard;
    dentistry?: OetProfessionRolePlayCard;
    physiotherapy?: OetProfessionRolePlayCard;
  };
}

export interface OetSpeakingTurnSubmission {
  exchangeId: string;
  transcript: string;
  durationSec: number;
  inputMode: 'voice' | 'typed_quiet_lab';
  phonationRatio?: number;
  longPauseCount?: number;
  interruptedPatientAudio?: boolean;
  patientWordsInExchange?: number;
  postWarningShotPauseSec?: number;
}

export interface OetSpeakingTelemetryScan {
  validWords: number;
  gibberishWords: number;
  isNonAttemptOrSilence: boolean;
  answeredTurns: number;
  totalTurns: number;
  voiceRecordedCount: number;
  totalDurationSec: number;
  estimatedWpm: number | null;
  meanPhonationRatio: number | null;
  totalLongPauses: number;
  interruptedTurnCount: number;
  overlongUnchunkedTurnCount: number;
  clinicianTalkSharePct: number | null;
  unlockedIceSecretsCount?: number;
  totalIceSecretsCount?: number;
  compoundOrLeadingQuestions: string[];
  unexplainedJargonMatches: string[];
  monologueInfoDumpTurnIds: string[];
  authoritarianImperativeMatches: string[];
  roboticEmpathyMatches: string[];
  chunkAndCheckCount: number;
  empathyValidationCount: number;
  gradedModalCount: number;
  taskBulletCoverageRatio: number;
  liveWarnings: string[];
}

export interface OetSpeakingCriteriaNotes {
  linguistic: Record<OetSpeakingLinguisticCriterionId, string>;
  clinical: Record<OetSpeakingClinicalCriterionId, string>;
}

export interface OetSpeakingEvaluationResult {
  profession: OetActiveProfession;
  criteriaScores: OetSpeakingCriteriaScores;
  criteriaNotes: OetSpeakingCriteriaNotes;
  rawTotalOutOf39: number;
  linguisticTotalOutOf24: number;
  clinicalTotalOutOf15: number;
  scaledScore: number;
  grade: OetGradeLetter;
  passed: boolean;
  gmc350Ready: boolean;
  ahpra360Ready: boolean;
  telemetry: OetSpeakingTelemetryScan;
  demonstratedIndicators: OetClinicalIndicatorCode[];
  missedIndicators: OetClinicalIndicatorCode[];
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: OetErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
}

export type OetClinicalStudioStage =
  | {
      kind: 'orientation_simulator';
      title: string;
      instructions: string;
      passThresholdPct: number;
      scenarios: OetOrientationScenarioItem[];
    }
  | OetReadingPartAStudioStage
  | OetReadingPartsBCStudioStage
  | OetListeningStudioStage
  | OetWritingCaseNotesStudioStage
  | OetSpeakingRolePlayStudioStage;

export interface OetGenomeRecallItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
}

export interface OetGenomeRecallStage {
  title: string;
  targetSeconds: number;
  passThresholdPct: number;
  items: OetGenomeRecallItem[];
}

export interface OetAuthoredLessonContent {
  wardBriefing: OetWardBriefingStage;
  pragmaticShift: OetPragmaticShiftStage;
  triageSprint: OetTriageSprintStage;
  clinicalStudio: OetClinicalStudioStage;
  genomeRecall: OetGenomeRecallStage;
}

export interface OetLessonCatalogItem {
  id: string;
  moduleId: OetSkillModuleId;
  orderIndex: number;
  title: string;
  summary: string;
  paper: Exclude<OetSubTestPaper, 'lexis_vault' | 'recall_mock'>;
  trackScope: OetLessonTrackScope;
  deliveryWave: OetDeliveryWave;
  estimatedTotalMin: number;
  targetCriteria: string[];
  errorGenomeFocus: OetErrorGenomeId[];
  coreSpiralBridges: OetSpiralBridgeRef[];
  contentStatus: 'authored' | 'upcoming';
}

export interface OetAuthoredLessonEntry {
  slot: OetLessonCatalogItem;
  content: OetAuthoredLessonContent;
}

export interface OetLayTranslationPair {
  id: string;
  biomedicalTerm: string;
  patientLayPhrase: string;
  gradedModalFrame: string;
  speakerGender: 'female' | 'male';
}

export interface OetDossierQuickQuizCheck {
  question: string;
  options: [string, string, string];
  correctAnswer: string;
  explanation: string;
}

export interface OetSpecialtyDossierSlot {
  id: string;
  moduleId: 'o7';
  orderIndex: number;
  specialtyTitle: string;
  clinicalScope: string;
  linkedModules: OetModuleCode[];
  /** Four concise spotlight preview pairs kept for backwards compatibility. */
  previewPairs: OetLayTranslationPair[];
  /** Full 12-pair authored specialty biomedical-to-lay + graded-modal bank. */
  pairs: OetLayTranslationPair[];
  /** Specialty-specific safe SI units, high-alert drug suffixes & patient-safe dosing guidance. */
  pharmacologySafetyRule: string;
  /** Quick inline clinical lay-translation verification check. */
  quickQuizCheck: OetDossierQuickQuizCheck;
  contentStatus: 'preview_ready' | 'authored';
}

export type OetMockArenaMode =
  | 'spaced_recall_vault'
  | 'full_mock_medicine'
  | 'full_mock_nursing'
  | 'reading_part_a_blitz'
  | 'case_note_triage_gauntlet'
  | 'dual_card_osce';

export interface OetRecallMockSlot {
  id: string;
  moduleId: 'o8';
  orderIndex: number;
  title: string;
  mode: OetMockArenaMode;
  durationMin: number;
  professionScope: string;
  summary: string;
  contentStatus: 'upcoming' | 'authored';
}

/* ============================================================================
 * Wave OET-5 — Spaced Clinical Error-Genome Vault & 6-Mode Mock Arena Contracts
 * ========================================================================== */

export type OetRecallIntervalDays = 1 | 3 | 7 | 14;

export interface OetRecallQueueItem {
  id: string;
  lessonId: string;
  itemKey: string;
  errorGenomeTag: OetErrorGenomeId;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: OetRecallIntervalDays;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
  isDueNow: boolean;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  sourceLessonTitle: string;
}

export interface OetRecallVaultMetrics {
  totalQueued: number;
  dueNowCount: number;
  activeLearningCount: number;
  masteredCount: number;
  byFamilyCount: Record<OetErrorGenomeId, number>;
  topWeakFamilyId: OetErrorGenomeId | null;
}

export interface OetMockAttemptSummary {
  id: string;
  slotId: string;
  mode: OetRecallMockSlot['mode'];
  professionTrack: OetSelectableProfession | 'shared';
  targetRegulator: OetRegulatorId;
  paperScores: Partial<OetSittingScores>;
  regulatorPassed: boolean | null;
  completedAt: string | null;
}

export type OetMockExamFormId = 'form_a' | 'form_b';

export interface OetArenaReceptiveFormBank {
  formId: OetMockExamFormId;
  formLabel: string;
  listeningPaper: OetListeningStudioStage;
  readingPartAPaper: OetReadingPartAStudioStage;
  readingPartsBCPaper: OetReadingPartsBCStudioStage;
}

export interface OetPaperHalfStaminaMetrics {
  earlyCorrect: number;
  earlyTotal: number;
  earlyAccuracyPct: number;
  lateCorrect: number;
  lateTotal: number;
  lateAccuracyPct: number;
  dropOffPctPoints: number;
  fatigueDetected: boolean;
}

export interface OetReceptiveStaminaTelemetry {
  examForm: OetMockExamFormId;
  listeningHalfSplit: OetPaperHalfStaminaMetrics | null;
  readingHalfSplit: OetPaperHalfStaminaMetrics | null;
  partASecondsPerItem: number | null;
  partAMeets45SecPace: boolean | null;
  staminaVerdictHeadline: string;
  coachingRecommendation: string;
}

export type OetDiagnosticSkillDomain =
  | 'reading_part_a'
  | 'reading_parts_bc'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'regulator_strategy';

export interface OetDiagnosticTriageQuestion {
  id: string;
  orderIndex: number;
  domain: OetDiagnosticSkillDomain;
  domainLabel: string;
  criterionCode: string;
  errorGenomeId: OetErrorGenomeId;
  clinicalVignette: string;
  audioCueText?: string;
  speakerGender?: 'female' | 'male';
  questionStem: string;
  options: [string, string, string, string];
  correctAnswer: string;
  cPlusTrapNote: string;
  explanation: string;
  recommendedLessonId: string;
  recommendedModuleCode: OetModuleCode;
}

export interface OetDiagnosticPrescriptionItem {
  lessonId: string;
  lessonTitle: string;
  moduleCode: OetModuleCode;
  reason: string;
  criterionCode: string;
  errorGenomeId: OetErrorGenomeId;
  priorityRank: number;
}

export interface OetDiagnosticTriageEvaluation {
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  estimatedBaselineBandLabel: string;
  domainScores: Record<
    OetDiagnosticSkillDomain,
    { correct: number; total: number; accuracyPct: number }
  >;
  weakestCriteria: string[];
  triggeredErrorGenomeIds: OetErrorGenomeId[];
  prescribedLessons: OetDiagnosticPrescriptionItem[];
}

export interface OetArenaSimulationPaperSet {
  defaultExamForm?: OetMockExamFormId;
  examForms?: Record<OetMockExamFormId, OetArenaReceptiveFormBank>;
  listeningPaper?: OetListeningStudioStage;
  readingPartAPaper?: OetReadingPartAStudioStage;
  readingPartsBCPaper?: OetReadingPartsBCStudioStage;
  writingCasePacketByProfession?: {
    medicine: OetProfessionWritingCasePacket;
    nursing: OetProfessionWritingCasePacket;
    pharmacy?: OetProfessionWritingCasePacket;
    dentistry?: OetProfessionWritingCasePacket;
    physiotherapy?: OetProfessionWritingCasePacket;
  };
  speakingCardsByProfession?: {
    medicine: [OetProfessionRolePlayCard, OetProfessionRolePlayCard];
    nursing: [OetProfessionRolePlayCard, OetProfessionRolePlayCard];
    pharmacy?: [OetProfessionRolePlayCard, OetProfessionRolePlayCard];
    dentistry?: [OetProfessionRolePlayCard, OetProfessionRolePlayCard];
    physiotherapy?: [OetProfessionRolePlayCard, OetProfessionRolePlayCard];
  };
}

export interface OetSimulationBundle {
  slot: OetRecallMockSlot;
  activeProfession: OetActiveProfession;
  targetRegulator: OetRegulatorId;
  recallVaultItems?: OetRecallQueueItem[];
  diagnosticBaselineDrills?: OetRecallQueueItem[];
  paperSet?: OetArenaSimulationPaperSet;
  recentAttempts: OetMockAttemptSummary[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
}

/* ============================================================================
 * Wave OET-D1 — 80-Idiom Bidirectional Commonwealth Patient Ear & Lay Decoder
 * ========================================================================== */

export type OetCommonwealthRegion =
  | 'uk_british'
  | 'australian_nz'
  | 'irish'
  | 'north_american_intl';

export type OetIdiomSystemCategory =
  | 'cardiorespiratory'
  | 'gastrointestinal'
  | 'neurological_sensory'
  | 'urogenital_renal'
  | 'musculoskeletal_pain'
  | 'dermatological_allergy'
  | 'endocrine_systemic'
  | 'mental_sleep_fatigue';

export interface OetColloquialPatientIdiom {
  id: string;
  patientColloquialPhrase: string;
  examplePatientSentence: string;
  regionTag: OetCommonwealthRegion;
  systemCategory: OetIdiomSystemCategory;
  /** Clinical concept clinicians recognize and chart in medical notes. */
  clinicalDocumentationTerm: string;
  /** Verbatim everyday patient wording expected in OET Listening Part A gaps. */
  listeningPartAGapTarget: string;
  /** Natural empathetic lay mirror phrasing for OET Speaking consultations. */
  clinicianEmpatheticMirrorLine: string;
  speakerGender: 'female' | 'male';
  /** Classic misinterpretation trap clinicians must avoid. */
  distractorClinicalMisread: string;
}

export interface OetColloquialIdiomDrillCard {
  id: string;
  idiomId: string;
  mode: 'ear_to_clinical' | 'clinical_to_lay';
  systemCategory: OetIdiomSystemCategory;
  regionTag: OetCommonwealthRegion;
  speakerGender: 'female' | 'male';
  audioText: string;
  questionStem: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  distractorWarning: string;
}

export interface OetModuleCatalog {
  id: OetModuleId;
  orderIndex: number;
  code: OetModuleCode;
  stageNumber: number;
  title: string;
  subtitle: string;
  paperFocus: OetSubTestPaper;
  trackScope: OetLessonTrackScope;
  deliveryWave: OetDeliveryWave;
  lessons?: OetLessonCatalogItem[];
  specialtyDossiers?: OetSpecialtyDossierSlot[];
  mockSlots?: OetRecallMockSlot[];
}

export interface OetHubCatalogData {
  officialProfessions: readonly OetOfficialProfessionId[];
  errorGenomeFamilies: readonly OetErrorGenomeFamily[];
  modules: readonly OetModuleCatalog[];
  totalSkillLessons: number;
  authoredSkillLessons: number;
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
}

export interface OetStudentPreferences {
  selectedProfession: OetSelectableProfession;
  targetRegulator: OetRegulatorId;
  targetScore: number;
  triageCompletedAt: string | null;
  weakestCriteria: string[];
}

export interface OetLessonProgressRecord {
  lessonId: string;
  moduleId: OetSkillModuleId;
  professionTrack: OetSelectableProfession | 'shared';
  completedStages: number[];
  coreMicroCheckPassed: boolean;
  masteryPassed: boolean;
  masteryScorePct: number | null;
  estimatedScaledScore: number | null;
  masteryPayload: Record<string, unknown>;
  recallPassed: boolean;
  recallScorePct: number | null;
  milestoneAwarded: boolean;
  updatedAt: string | null;
}
