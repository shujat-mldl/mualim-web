/**
 * Pure domain types for the SpeakUp by Mualim Career & Interviews Module (C1–C8).
 * Zero runtime corpus imports so client bundles never pull in server blueprints.
 */

export type CareerTrackId =
  | 'software_engineering'
  | 'business_consulting'
  | 'healthcare_nhs'
  | 'global_remote_ops'
  | 'grad_fellowships';

export type CareerTrackScope = 'shared' | 'track_switched';

export type CareerEmployerBarId =
  | 'big_tech_bar_raiser'
  | 'mckinsey_pei_consulting'
  | 'uk_nhs_values_panel'
  | 'global_remote_async_avi'
  | 'scholarship_fellowship_panel';

export type CareerExperienceTier =
  | 'fresh_grad'
  | 'early_career'
  | 'senior_lead';

export type CareerModuleId =
  | 'c1'
  | 'c2'
  | 'c3'
  | 'c4'
  | 'c5'
  | 'c6'
  | 'c7'
  | 'c8';

export type CareerSkillModuleId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6';

export type CareerModuleCode =
  | 'C1'
  | 'C2'
  | 'C3'
  | 'C4'
  | 'C5'
  | 'C6'
  | 'C7'
  | 'C8';

export type CareerStageFocus =
  | 'hiring_bar_foundation'
  | 'behavioral_star_score'
  | 'async_cold_camera'
  | 'live_panel_probing'
  | 'technical_case_verbalization'
  | 'workplace_bluf_negotiation'
  | 'executive_phrasebook'
  | 'hiring_loop_arena';

export type CareerDeliveryWave = 1 | 2 | 3 | 4 | 5;

export type CareerStoryArchetypeSlot =
  | 'ownership_delivery'
  | 'hard_tradeoff'
  | 'stakeholder_conflict'
  | 'honest_failure'
  | 'ambiguity_pivot'
  | 'leadership_without_authority';

export type CareerHireVerdict =
  | 'strong_hire_bar_raiser'
  | 'hire'
  | 'borderline_lean_no'
  | 'no_hire';

export type CareerErrorGenomeId =
  | 'eg_car_01_collective_we_masking'
  | 'eg_car_02_result_metric_amputation'
  | 'eg_car_03_chronological_backstory_bloat'
  | 'eg_car_04_hypothetical_generalization_drift'
  | 'eg_car_05_rehearsed_script_probe_collapse'
  | 'eg_car_06_honorific_apology_overdeference'
  | 'eg_car_07_indirect_pushback_offer_folding'
  | 'eg_car_08_passive_accountability_evasion'
  | 'eg_car_09_unchunked_monotone_monologue'
  | 'eg_car_10_burst_freeze_rate_dysfluency'
  | 'eg_car_11_cold_camera_lead_burying'
  | 'eg_car_12_non_bluf_standup_escalation';

export interface CareerErrorGenomeFamily {
  id: CareerErrorGenomeId;
  code: string;
  title: string;
  domainTag: string;
  rubricDimensions: readonly string[];
  diagnosticPattern: string;
  microDrillRemedy: string;
}

export interface CareerTrackProfile {
  id: CareerTrackId;
  shortLabel: string;
  fullLabel: string;
  targetRolesSummary: string;
  recommendedEmployerBars: readonly CareerEmployerBarId[];
}

export interface CareerBarsDimensionScores {
  /** Individual "I" ownership & personal decision clarity (1.0..5.0) */
  ownership_agency: number;
  /** Answer-first / STAR-SCORE 20-60-20 concision (1.0..5.0) */
  structure_concision: number;
  /** Depth under 2nd/3rd-order trade-off probing (1.0..5.0) */
  tradeoff_rigor: number;
  /** Quantified baseline-to-outcome metric evidence (1.0..5.0) */
  impact_quantification: number;
  /** Flat-hierarchy executive tone & 125–155 WPM prosody (1.0..5.0) */
  executive_pragmatics: number;
}

export type CareerBarsDimensionId = keyof CareerBarsDimensionScores;

export interface CareerEmployerBarProfile {
  id: CareerEmployerBarId;
  shortLabel: string;
  fullName: string;
  organizationFocus: string;
  targetOverallBars: number;
  dimensionWeights: Record<CareerBarsDimensionId, number>;
  mandatoryFloors: Partial<Record<CareerBarsDimensionId, number>>;
  usesNhsZeroToThreeScale: boolean;
  nhsMinPassScore?: number;
  idealTimeWindowLabel: string;
  prepFormatRule: string;
  summaryRule: string;
}

export interface CareerDimensionVerdict {
  dimension: CareerBarsDimensionId;
  label: string;
  achievedBars: number;
  floorRequired: number | null;
  floorBreached: boolean;
}

export interface CareerAcousticProsodyInput {
  phonationTimeRatio?: number;
  maxMidClausePauseSec?: number;
  maxInterSegmentPauseSec?: number;
  hesitationFreezeCount?: number;
  segmentWpmStdDev?: number;
  burstFreezeDetected?: boolean;
  teleprompterScriptRisk?: boolean;
}

export type CareerPolitenessRegisterStatus =
  | 'balanced_executive_parity'
  | 'over_deferential_servile'
  | 'unmitigated_blunt_imperative';

export interface CareerHireReadinessVerdict {
  employerBarId: CareerEmployerBarId;
  employerBarName: string;
  overallBars: number;
  targetOverallBars: number;
  nhsEquivalentOutOf3: number | null;
  passed: boolean;
  verdict: CareerHireVerdict;
  verdictLabel: string;
  vetoTriggered: boolean;
  headline: string;
  reasons: string[];
  upgradeActions: string[];
  dimensionVerdicts: CareerDimensionVerdict[];
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
}

export interface CareerTranscriptSignalAnalysis {
  wordCount: number;
  firstPersonSingularCount: number;
  collectiveWeCount: number;
  agencyRatio: number;
  hasCollectiveWeMasking: boolean;
  actionClauseWeCount: number;
  outcomeClauseWeCount: number;
  inclusiveOutcomeWeShared: boolean;
  quantifiedMetricMatches: string[];
  missingQuantifiedResult: boolean;
  metricHasBaselineOrDenominator: boolean;
  unanchoredRelativeMetricOnly: boolean;
  honorificOrApologyMatches: string[];
  pakistaniCorporateCalqueMatches: string[];
  bluntImperativeMatches: string[];
  politenessRegisterStatus: CareerPolitenessRegisterStatus;
  passiveEvasionMatches: string[];
  hypotheticalDriftMatches: string[];
  structureSignpostMatches: string[];
  systemicOrgLeverageSignals: string[];
  estimatedWpm: number | null;
  wpmStatus: 'unknown' | 'too_slow' | 'optimal_125_155' | 'too_fast';
  setupShareEstimatePct: number | null;
  acousticBurstFreezeDetected: boolean;
  acousticTeleprompterRisk: boolean;
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  coachingFlags: string[];
}

export interface CareerSpiralBridgeRef {
  coreUnitId: string;
  coreLessonId: string;
  prerequisiteSkillLabel: string;
}

export interface CareerCoreSpiralBridgeTarget {
  coreUnitId: string;
  coreUnitNumber: number;
  coreUnitOrderIndex: number;
  coreUnitTitle: string;
  coreLessonId: string;
  coreLessonTitle: string;
}

/* ============================================================================
 * 5-Stage Career Mastery Lesson Contracts
 * 1. Hiring Bar Briefing -> 2. Pragmatic Contrast -> 3. Signal Triage Sprint ->
 * 4. Hiring Committee Studio -> 5. 90s Genome Recall
 * ========================================================================== */

export interface CareerHiringBriefingStage {
  hiringContextLabel: string;
  frameworkLabel: string;
  timeBudgetLabel: string;
  targetDimensions: string[];
  leanNoTrap: string;
  barRaiserShift: string;
  briefingAudioScript: string;
  strategyMicroCheck: {
    question: string;
    trapOption: string;
    shiftOption: string;
    explanation: string;
  };
  coreSpiralBridges: CareerSpiralBridgeRef[];
  urduBriefingGloss: string;
}

export interface CareerPragmaticContrastStage {
  title: string;
  ioPsychologyRationale: string;
  deferentialTrapSpecimen: {
    label: string;
    quote: string;
    whyItLosesHiringSignal: string;
  };
  executiveHireModel: {
    label: string;
    quote: string;
    speakerGender: 'female' | 'male';
    whyItScoresStrongHire: string;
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

export interface CareerSignalTriageItem {
  id: string;
  candidateSnippet: string;
  contextTag: string;
  correctCategory: string;
  dimensionCode: string;
  explanation: string;
}

export interface CareerSignalTriageStage {
  title: string;
  instruction: string;
  categories: [string, string] | [string, string, string];
  items: CareerSignalTriageItem[];
}

export interface CareerCommitteeScenarioItem {
  id: string;
  scenarioTitle: string;
  hiringCase: string;
  options: [string, string, string, string];
  correctAnswer: string;
  dimensionTag: string;
  explanation: string;
}

export interface CareerSpokenPitchSpec {
  promptTitle: string;
  targetDurationSec: number;
  scenarioPrompt: string;
  reverseQuestionContext: string;
  modelSpokenPitch: string;
  modelReverseQuestion: string;
}

export interface CareerCommitteeStudioStage {
  kind: 'committee_simulator';
  title: string;
  instructions: string;
  passThresholdPct: number;
  scenarios: CareerCommitteeScenarioItem[];
  spokenPitchPrompt?: CareerSpokenPitchSpec;
}

export interface CareerResumeBulletAuditItem {
  rawBullet: string;
  hasDutyListingTrap: boolean;
  hasStrongActionVerb: boolean;
  hasAnchoredMetric: boolean;
  hasMechanismOrTradeoff: boolean;
  bulletScorePct: number;
  defectBadges: string[];
  coachingTip: string;
}

export interface CareerResumeBulletsAnalysis {
  bullets: CareerResumeBulletAuditItem[];
  readinessScorePct: number;
  dutyListingCount: number;
  unanchoredMetricCount: number;
  strongActionCount: number;
  suggestedStoryVaultDraft: Omit<
    CareerStoryVaultCard,
    'archetypeSlot' | 'updatedAt'
  >;
}

export interface CareerSpokenPitchEvaluation {
  overallBars: number;
  passed: boolean;
  presentHookDetected: boolean;
  chronologicalBioBloatDetected: boolean;
  pastProofWithMetricDetected: boolean;
  futureAlignmentDetected: boolean;
  pillarChecklist: {
    presentHook: boolean;
    pastProof: boolean;
    futureAlignment: boolean;
    executiveProsody: boolean;
  };
  signals: CareerTranscriptSignalAnalysis;
  coachingFlags: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  seniorityCalibrationNote?: string;
}

export type CareerReverseQaArchetype =
  | 'first_90_days_success_metrics'
  | 'bottleneck_or_strategic_tradeoff'
  | 'team_decision_culture';

export type CareerReverseQaTrap =
  | 'deferential_validation_trap'
  | 'premature_perks_or_basic_google_trap'
  | 'closed_yes_no_low_signal';

export interface CareerReverseInterviewQaEvaluation {
  reverseQaBars: number;
  passed: boolean;
  detectedArchetypes: CareerReverseQaArchetype[];
  detectedTraps: CareerReverseQaTrap[];
  questionCount: number;
  coachingFeedback: string[];
  upgradeSuggestions: string[];
}

export interface CareerCrossRoundDuplicatePair {
  roundALabel: string;
  roundBLabel: string;
  tokenJaccard: number;
  sharedMultiDigitMetrics: string[];
}

export interface CareerCrossRoundDuplicateReport {
  duplicateStoryDetected: boolean;
  penaltyBars: number;
  duplicatePairs: CareerCrossRoundDuplicatePair[];
  committeeWarning: string | null;
}

export interface CareerStoryVaultAlignmentEvaluation {
  archetypeSlot: CareerStoryArchetypeSlot;
  storyTitle: string;
  fidelityPct: number;
  preservedPersonalActions: boolean;
  preservedMetricAnchor: boolean;
  preservedReflection: boolean;
  driftedIntoCollectiveWe: boolean;
  matchedKeywords: string[];
  coachingNote: string;
}

/* ============================================================================
 * Wave CAR-2 Stage 4 Studios: Behavioral STAR/SCORE/STARR, Zero-Fabrication
 * Redline Surgery, Blind Hiring-Committee Calibration & Cold-Camera Async AVI
 * ========================================================================== */

export interface CareerBehavioralTrackPacket {
  track: CareerTrackId;
  roleContextLabel: string;
  interviewQuestion: string;
  frameworkTag: 'STAR' | 'SCORE' | 'STARR';
  recommendedMinWords: number;
  recommendedMaxWords: number;
  recommendedTargetSec: number;
  requiredActionVerbsOrSignals: string[];
  mustAvoidTraps: string[];
  modelStrongHireTranscript: string;
  speakerGender: 'female' | 'male';
}

export type CareerRedlineDefectTag =
  | 'collective_we_shielding'
  | 'backstory_bloat'
  | 'honorific_or_apology'
  | 'passive_evasion'
  | 'vague_unquantified_claim'
  | 'fabricated_ungrounded_metric';

export interface CareerRedlineDefectItem {
  tag: Exclude<CareerRedlineDefectTag, 'fabricated_ungrounded_metric'>;
  offendingSubstring: string;
  fixHint: string;
}

export interface CareerRedlineSurgeryChallenge {
  id: string;
  lessonId: string;
  title: string;
  sourceResumeFacts: string[];
  requiresVerifyMetricPlaceholder: boolean;
  allowedVerifiedNumbers: string[];
  flawedRambleText: string;
  embeddedDefects: CareerRedlineDefectItem[];
  mustPreserveFacts: string[];
  targetMinWords: number;
  targetMaxWords: number;
  modelRedlinedText: string;
}

export interface CareerRedlineSurgeryEvaluation {
  removedDefectTags: string[];
  remainingDefects: CareerRedlineDefectItem[];
  preservedFactsCount: number;
  totalRequiredFacts: number;
  missingFacts: string[];
  fabricatedNumbersDetected: string[];
  hasRequiredVerifyPlaceholder: boolean;
  wordCount: number;
  withinWordBudget: boolean;
  upgradedBarsScore: number;
  passedSurgery: boolean;
}

export interface CareerBlindCommitteeAnchorScript {
  id: string;
  employerBar: CareerEmployerBarId;
  roleLabel: string;
  candidateQuestion: string;
  anonymizedTranscript: string;
  officialDimensionScores: CareerBarsDimensionScores;
  officialOverallBars: number;
  officialNhsOutOf3: number | null;
  officialHireVerdict: CareerHireVerdict;
  diagnosticCueQuestion: string;
  diagnosticCueOptions: [string, string, string];
  diagnosticCueCorrectOption: string;
  assessorRationale: string;
}

export type CareerBlindCalibrationBias =
  | 'well_calibrated'
  | 'over_generous_grade_inflation'
  | 'over_strict';

export interface CareerBlindCommitteeEvaluation {
  anchorId: string;
  dimensionDeltas: Record<CareerBarsDimensionId, number>;
  meanAbsoluteBarsError: number;
  signedBias: number;
  calibrationBias: CareerBlindCalibrationBias;
  predictiveCueMatched: boolean;
  calibrated: boolean;
  coachingFeedback: string;
}

export interface CareerBehavioralStarStudioStage {
  kind: 'behavioral_star_studio';
  title: string;
  instructions: string;
  prepSeconds: number;
  responseTargetSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerBehavioralTrackPacket>;
  redlineChallenge: CareerRedlineSurgeryChallenge;
}

export interface CareerColdCameraQuestionPacket {
  track: CareerTrackId;
  companyContextLabel: string;
  screenQuestion: string;
  answerFirstTargetCue: string;
  scratchpadStarterHints: [string, string, string];
  requiredSignals: string[];
  mustAvoidTraps: string[];
  modelAnswerFirstTranscript: string;
  speakerGender: 'female' | 'male';
}

export interface CareerAsyncColdCameraStudioStage {
  kind: 'async_cold_camera_studio';
  title: string;
  instructions: string;
  prepLimitSeconds: number;
  recordingHardCutoffSeconds: number;
  optimalMinSeconds: number;
  optimalMaxSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerColdCameraQuestionPacket>;
  blindCalibrationAnchors?: CareerBlindCommitteeAnchorScript[];
}

/* ============================================================================
 * Wave CAR-3 Stage 4 Studio: 3-Layer Slot-Gated Skeptical Panel Probing,
 * NHS STARR / ABCDE+SBAR Dual-Branch Router & 2-Up Peer Panel Co-Op
 * ========================================================================== */

export type CareerPanelProbingArchetype =
  | 'amazon_bar_raiser'
  | 'mckinsey_pei_single_story'
  | 'google_hypothetical_alignment'
  | 'nhs_starr_competency'
  | 'nhs_acute_abcde_sbar'
  | 'socratic_fellowship_steelman';

export type CareerEvidenceSlotId =
  | 'personal_i_ownership'
  | 'rejected_alternative_tradeoff'
  | 'quantified_baseline_delta'
  | 'stakeholder_friction_or_reflection';

export interface CareerEvidenceSlotSpec {
  slotId: CareerEvidenceSlotId;
  slotLabel: string;
  triggerKeywords: string[];
  skepticalProbeQuestion: string;
  deeperFollowUpProbe: string;
}

export interface CareerPanelExchangeBenchmark {
  turnNumber: number;
  probeFocusLabel: string;
  interviewerLine: string;
  targetSlotId: CareerEvidenceSlotId;
  modelStrongHireReply: string;
}

export interface CareerPanelTrackCard {
  track: CareerTrackId;
  panelArchetype: CareerPanelProbingArchetype;
  interviewerName: string;
  interviewerRoleTitle: string;
  interviewerGender: 'female' | 'male';
  openingQuestion: string;
  candidateContextHint: string;
  peerCoopInterviewerSecretBrief: string;
  evidenceSlots: [
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
  ];
  nhsExpectedBranch?: 'starr_past_competency' | 'abcde_sbar_acute_escalation';
  exchanges: [
    CareerPanelExchangeBenchmark,
    CareerPanelExchangeBenchmark,
    CareerPanelExchangeBenchmark,
  ];
}

export interface CareerProbingTurnDelta {
  turnIndex: number;
  candidateExcerpt: string;
  credibilityBefore: number;
  credibilityAfter: number;
  skepticismBefore: number;
  skepticismAfter: number;
  newlySatisfiedSlotIds: CareerEvidenceSlotId[];
  probedSlotId: CareerEvidenceSlotId | null;
  positiveSignals: string[];
  skepticismTriggers: string[];
}

export interface CareerProbingSessionState {
  credibility: number;
  skepticism: number;
  satisfiedSlotIds: CareerEvidenceSlotId[];
  activeTargetSlotId: CareerEvidenceSlotId | null;
  consecutiveEvasiveTurns: number;
  earlySaturated: boolean;
  terminatedBySkepticism: boolean;
  nhsBranchViolationDetected: boolean;
  trajectory: CareerProbingTurnDelta[];
}

export interface CareerLivePanelProbingStudioStage {
  kind: 'live_panel_probing_studio';
  title: string;
  instructions: string;
  prepTimeSeconds: number;
  loopTimeSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerPanelTrackCard>;
}

/* ============================================================================
 * Module C5 — Technical / Case Scope-Clarifier & Trade-Off Verbalizer Contracts
 * ========================================================================== */

export interface CareerScopeClarifierOption {
  id: string;
  questionText: string;
  isHighLeverage: boolean;
  unlockedConstraintReveal: string;
  rationale: string;
}

export interface CareerTechnicalTradeoffTrackPacket {
  track: CareerTrackId;
  roleScenarioTitle: string;
  ambiguousProblemBrief: string;
  clarifyingOptions: [
    CareerScopeClarifierOption,
    CareerScopeClarifierOption,
    CareerScopeClarifierOption,
    CareerScopeClarifierOption,
  ];
  candidateOptionLabels: [string, string];
  scaleOrFailureChallenge: string;
  requiredTradeoffKeywords: string[];
  buzzwordTrapTokens: string[];
  modelThinkingAloudTranscript: string;
  speakerGender: 'female' | 'male';
}

export interface CareerTechnicalTradeoffStudioStage {
  kind: 'technical_tradeoff_studio';
  title: string;
  instructions: string;
  targetSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerTechnicalTradeoffTrackPacket>;
}

export interface CareerTechnicalTradeoffEvaluationResult {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  dimensionScores: CareerBarsDimensionScores;
  dimensionNotes: Record<CareerBarsDimensionId, string>;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  passed: boolean;
  scopeClarifierScore: {
    highLeverageSelected: number;
    highLeverageTotal: number;
    lowSignalTrapsSelected: number;
    jumpedWithoutClarifying: boolean;
  };
  namedExplicitTradeoff: boolean;
  addressedFailureOrFlipTrigger: boolean;
  ungroundedBuzzwords: string[];
  signals: CareerTranscriptSignalAnalysis;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
  constraintShockEvaluation?: CareerConstraintShockEvaluation;
}

/* ============================================================================
 * Module C6 — First-90-Days Workplace Authority & Offer Negotiation Contracts
 * ========================================================================== */

export type CareerWorkplaceGenre =
  | 'bluf_daily_standup_75s'
  | 'minto_executive_update'
  | 'early_blocker_escalation'
  | 'scope_pushback_tradeoff'
  | 'critical_feedback_response'
  | 'cross_functional_disagreement'
  | 'salary_offer_negotiation';

export interface CareerWorkplaceTrackPacket {
  track: CareerTrackId;
  genre: CareerWorkplaceGenre;
  workplaceContextTitle: string;
  stakeholderPersonaName: string;
  stakeholderRoleLabel: string;
  stakeholderGender: 'female' | 'male';
  incomingStakeholderTrigger: string;
  stakeholderPushbackFollowUp: string;
  targetMaxSeconds: number;
  requiredAnchorOrBlufSignals: string[];
  foldingOrDiaryTrapPhrases: string[];
  modelExecutiveResponseTurn1: string;
  modelExecutiveResponseTurn2: string;
}

export interface CareerWorkplaceAuthorityStudioStage {
  kind: 'workplace_authority_studio';
  title: string;
  instructions: string;
  genre: CareerWorkplaceGenre;
  targetMaxSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerWorkplaceTrackPacket>;
}

export interface CareerWorkplaceAuthorityEvaluationResult {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  genre: CareerWorkplaceGenre;
  dimensionScores: CareerBarsDimensionScores;
  dimensionNotes: Record<CareerBarsDimensionId, string>;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  passed: boolean;
  landedBlufOrAnchorOpening: boolean;
  statedOptionsOrCounterProposal: boolean;
  heldBoundaryUnderPushback: boolean;
  overranStandupTimebox: boolean;
  foldingOrApologyMatches: string[];
  signals: CareerTranscriptSignalAnalysis;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
}

export type CareerStudioStage =
  | CareerCommitteeStudioStage
  | CareerBehavioralStarStudioStage
  | CareerAsyncColdCameraStudioStage
  | CareerLivePanelProbingStudioStage
  | CareerTechnicalTradeoffStudioStage
  | CareerWorkplaceAuthorityStudioStage;

export interface CareerPanelTurnSubmission {
  turnIndex: number;
  transcript: string;
  durationSec: number;
  inputMode?: 'voice' | 'typed';
}

export interface CareerPanelEvaluationResult {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  panelArchetype: CareerPanelProbingArchetype;
  dimensionScores: CareerBarsDimensionScores;
  dimensionNotes: Record<CareerBarsDimensionId, string>;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  passed: boolean;
  satisfiedSlotIds: CareerEvidenceSlotId[];
  missedSlotIds: CareerEvidenceSlotId[];
  earlySaturated: boolean;
  terminatedBySkepticism: boolean;
  nhsBranchViolationDetected: boolean;
  finalCredibility: number;
  replayedState: CareerProbingSessionState;
  aggregateSignals: CareerTranscriptSignalAnalysis;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
}

export interface CareerColdCameraTelemetry {
  answeredLeadWithin15Sec: boolean;
  fillerCount: number;
  fillersPerMin: number;
  hitHardCutoff: boolean;
  scratchpadBulletsCount: number;
}

export interface CareerBehavioralEvaluationResult {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  dimensionScores: CareerBarsDimensionScores;
  dimensionNotes: Record<CareerBarsDimensionId, string>;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  passed: boolean;
  signals: CareerTranscriptSignalAnalysis;
  coldCameraTelemetry?: CareerColdCameraTelemetry;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
}

export interface CareerGenomeRecallItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  errorGenomeId: CareerErrorGenomeId;
  explanation: string;
}

export interface CareerGenomeRecallStage {
  title: string;
  targetSeconds: number;
  passThresholdPct: number;
  items: CareerGenomeRecallItem[];
}

export interface CareerAuthoredLessonContent {
  hiringBriefing: CareerHiringBriefingStage;
  pragmaticContrast: CareerPragmaticContrastStage;
  signalTriage: CareerSignalTriageStage;
  committeeStudio: CareerStudioStage;
  genomeRecall: CareerGenomeRecallStage;
}

export interface CareerLessonCatalogItem {
  id: string;
  moduleId: CareerSkillModuleId;
  orderIndex: number;
  title: string;
  summary: string;
  stageFocus: Exclude<
    CareerStageFocus,
    'executive_phrasebook' | 'hiring_loop_arena'
  >;
  trackScope: CareerTrackScope;
  deliveryWave: CareerDeliveryWave;
  estimatedTotalMin: number;
  targetDimensions: string[];
  errorGenomeFocus: CareerErrorGenomeId[];
  coreSpiralBridges: CareerSpiralBridgeRef[];
  contentStatus: 'authored' | 'upcoming';
}

export interface CareerAuthoredLessonEntry {
  slot: CareerLessonCatalogItem;
  content: CareerAuthoredLessonContent;
}

export interface CareerExecutivePhrasePair {
  id: string;
  deferentialOrVagueHabit: string;
  executiveReframe: string;
  followUpAnchorLine: string;
  speakerGender: 'female' | 'male';
}

export interface CareerPhrasebookDossierSlot {
  id: string;
  moduleId: 'c7';
  orderIndex: number;
  dossierTitle: string;
  workplaceScope: string;
  linkedModules: CareerModuleCode[];
  previewPairs: CareerExecutivePhrasePair[];
  pairs?: CareerExecutivePhrasePair[];
  executiveTacticalRule?: string;
  quickQuizCheck?: {
    question: string;
    options: [string, string, string];
    correctAnswer: string;
    explanation: string;
  };
  contentStatus: 'preview_ready' | 'authored';
}

export type CareerRecallIntervalDays = 1 | 3 | 7 | 14;

export interface CareerRecallQueueItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  moduleCode: CareerModuleCode;
  itemKey: string;
  errorGenomeTag: CareerErrorGenomeId;
  intervalIndex: 0 | 1 | 2 | 3;
  intervalDays: CareerRecallIntervalDays;
  nextDueAt: string;
  lastReviewedAt: string | null;
  mastered: boolean;
  isDueNow: boolean;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  coreBridgeLessonId: string | null;
  coreBridgeLabel: string | null;
}

export interface CareerRecallVaultMetrics {
  totalQueued: number;
  dueNowCount: number;
  activeLearningCount: number;
  masteredCount: number;
  byFamilyCount: Record<CareerErrorGenomeId, number>;
  topWeakFamilyId: CareerErrorGenomeId | null;
}

export interface CareerDiagnosticBaselineDrill {
  itemKey: string;
  lessonId: string;
  moduleCode: CareerModuleCode;
  errorGenomeId: CareerErrorGenomeId;
  question: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  coreBridgeLessonId: string;
  coreBridgeLabel: string;
}

export type CareerLoopFormId = 'form_a' | 'form_b';

export interface CareerLoopStaminaTelemetry {
  loopForm: CareerLoopFormId;
  earlyRoundsMeanBars: number;
  lateRoundsMeanBars: number;
  dropOffBars: number;
  fatigueDropDetected: boolean;
  staminaVerdictHeadline: string;
  coachingRecommendation: string;
}

export interface CareerMockAttemptSummary {
  id: string;
  slotId: string;
  mode: CareerArenaLoopMode;
  careerTrack: CareerTrackId | 'shared';
  targetEmployerBar: CareerEmployerBarId;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  hirePassed: boolean;
  loopForm?: CareerLoopFormId;
  completedAt: string;
}

export interface CareerFullHiringLoopTrackPack {
  track: CareerTrackId;
  loopTitle: string;
  round1ColdCamera: CareerColdCameraQuestionPacket;
  round2PanelProbing: CareerPanelTrackCard;
  round3TechnicalTradeoff: CareerTechnicalTradeoffTrackPacket;
  round4WorkplaceAuthority: CareerWorkplaceTrackPacket;
}

export interface CareerFullHiringLoopFormBank {
  formId: CareerLoopFormId;
  formLabel: string;
  tracks: Record<CareerTrackId, CareerFullHiringLoopTrackPack>;
}

export interface CareerArenaSimulationLoopSet {
  slotId: string;
  mode: Exclude<CareerArenaLoopMode, 'spaced_recall_vault'>;
  headline: string;
  instructions: string;
  totalMinutes: number;
  defaultLoopForm?: CareerLoopFormId;
  loopForms?: Record<CareerLoopFormId, CareerFullHiringLoopFormBank>;
  coldCameraBlitzByTrack?: Record<
    CareerTrackId,
    [
      CareerColdCameraQuestionPacket,
      CareerColdCameraQuestionPacket,
      CareerColdCameraQuestionPacket,
    ]
  >;
  peiGrillByTrack?: Record<CareerTrackId, CareerPanelTrackCard>;
  workplaceGauntletByTrack?: Record<
    CareerTrackId,
    {
      roundAStandupOrEscalation: CareerWorkplaceTrackPacket;
      roundBPushbackOrOffer: CareerWorkplaceTrackPacket;
    }
  >;
}

export interface CareerSimulationBundle {
  slot: CareerArenaLoopSlot;
  activeTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  preferences: CareerStudentPreferences;
  storyVault: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
  loopSet: CareerArenaSimulationLoopSet | null;
  recallQueue: CareerRecallQueueItem[];
  recallMetrics: CareerRecallVaultMetrics;
  diagnosticBaselineDrills: readonly CareerDiagnosticBaselineDrill[];
  recentAttempts: CareerMockAttemptSummary[];
}

export type CareerArenaLoopMode =
  | 'spaced_recall_vault'
  | 'full_loop_form_a'
  | 'full_loop_form_b'
  | 'async_cold_camera_blitz'
  | 'pei_single_story_grill'
  | 'workplace_offer_gauntlet';

export interface CareerArenaLoopSlot {
  id: string;
  moduleId: 'c8';
  orderIndex: number;
  title: string;
  mode: CareerArenaLoopMode;
  durationMin: number;
  trackScopeLabel: string;
  summary: string;
  contentStatus: 'upcoming' | 'authored';
}

export interface CareerModuleCatalog {
  id: CareerModuleId;
  orderIndex: number;
  code: CareerModuleCode;
  stageNumber: number;
  title: string;
  subtitle: string;
  stageFocus: CareerStageFocus;
  trackScope: CareerTrackScope;
  deliveryWave: CareerDeliveryWave;
  lessons?: CareerLessonCatalogItem[];
  phrasebookDossiers?: CareerPhrasebookDossierSlot[];
  arenaSlots?: CareerArenaLoopSlot[];
}

export interface CareerStoryVaultCard {
  archetypeSlot: CareerStoryArchetypeSlot;
  storyTitle: string;
  situationStakes: string;
  personalIActions: string;
  quantifiedMetricResult: string;
  transferableReflection: string;
  updatedAt: string | null;
}

export interface CareerStudentPreferences {
  selectedTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  experienceTier: CareerExperienceTier;
  diagnosticCompletedAt: string | null;
  weakestDimensions: string[];
}

export interface CareerLessonProgressRecord {
  lessonId: string;
  moduleId: CareerSkillModuleId;
  careerTrack: CareerTrackId | 'shared';
  completedStages: number[];
  coreMicroCheckPassed: boolean;
  masteryPassed: boolean;
  masteryScorePct: number | null;
  estimatedBarsScore: number | null;
  masteryPayload: Record<string, unknown>;
  recallPassed: boolean;
  recallScorePct: number | null;
  milestoneAwarded: boolean;
  updatedAt: string | null;
}

export interface CareerHubCatalogData {
  tracks: readonly CareerTrackProfile[];
  errorGenomeFamilies: readonly CareerErrorGenomeFamily[];
  modules: readonly CareerModuleCatalog[];
  totalSkillLessons: number;
  authoredSkillLessons: number;
  spiralBridgeLookup: Record<string, CareerCoreSpiralBridgeTarget>;
}

/* ============================================================================
 * 10-Minute Cross-Skill Career & Workplace Diagnostic Intake Contracts
 * ========================================================================== */

export type CareerDiagnosticDomain =
  | 'hiring_bars_pitch'
  | 'behavioral_ownership'
  | 'async_cold_camera'
  | 'panel_probing'
  | 'technical_tradeoffs'
  | 'workplace_negotiation';

export interface CareerDiagnosticQuestion {
  id: string;
  orderIndex: number;
  domain: CareerDiagnosticDomain;
  domainLabel: string;
  dimensionCode: string;
  errorGenomeId: CareerErrorGenomeId;
  workplaceVignette: string;
  audioCueText?: string;
  speakerGender?: 'female' | 'male';
  questionStem: string;
  options: [string, string, string, string];
  correctAnswer: string;
  leanNoTrapNote: string;
  explanation: string;
  recommendedLessonId: string;
  recommendedModuleCode: CareerModuleCode;
}

export interface CareerDiagnosticPrescriptionItem {
  lessonId: string;
  lessonTitle: string;
  moduleCode: CareerModuleCode;
  reason: string;
  dimensionCode: string;
  errorGenomeId: CareerErrorGenomeId;
  priorityRank: number;
  contentStatus: 'authored' | 'upcoming';
}

export interface CareerDiagnosticEvaluation {
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  estimatedBaselineBars: number;
  estimatedReadinessLabel: string;
  domainScores: Record<
    CareerDiagnosticDomain,
    { correct: number; total: number; accuracyPct: number }
  >;
  weakestDimensions: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  prescribedLessons: CareerDiagnosticPrescriptionItem[];
}

/* ============================================================================
 * Wave DEPTH-3 — Mid-Design Constraint Shocks, Adaptive Workplace Pushback,
 * Async Executive Written Artifacts & Multi-Stakeholder Floor-Claiming Drills
 * ========================================================================== */

export interface CareerConstraintShockSpec {
  shockId: string;
  track: CareerTrackId;
  stakeholderTag: string;
  shockPrompt: string;
  expectedFlipDimensions: string[];
  targetDurationSec: number;
}

export interface CareerConstraintShockEvaluation {
  pivotBars: number;
  passed: boolean;
  acknowledgedNewConstraint: boolean;
  namedFlippedAssumption: boolean;
  statedUpdatedTradeoff: boolean;
  panicOrApologyCollapse: boolean;
  wordCount: number;
  feedbackSummary: string;
  upgradeTip: string;
}

export type CareerAdaptivePushbackCategory =
  | 'apologetic_fold'
  | 'blunt_imperative_friction'
  | 'buried_non_bluf'
  | 'executive_stress_test';

export interface CareerAdaptiveWorkplacePushback {
  triggerCategory: CareerAdaptivePushbackCategory;
  stakeholderLine: string;
  coachingCue: string;
}

export type CareerWrittenArtifactId =
  | 'bluf_slack_escalation_6line'
  | 'one_page_rfc_tradeoff_memo'
  | 'blameless_incident_postmortem'
  | 'salary_counter_offer_email';

export interface CareerWrittenArtifactTemplate {
  id: CareerWrittenArtifactId;
  title: string;
  badgeLabel: string;
  targetWordRange: [number, number];
  scenarioBrief: string;
  checklistRequirements: string[];
  fatalTrapWarning: string;
  modelSpecimen: string;
}

export interface CareerWrittenArtifactChecklistItem {
  id: string;
  label: string;
  passed: boolean;
}

export interface CareerWrittenArtifactEvaluation {
  artifactId: CareerWrittenArtifactId;
  overallBars: number;
  passed: boolean;
  wordCount: number;
  withinTargetWordRange: boolean;
  checklistItems: CareerWrittenArtifactChecklistItem[];
  detectedViolations: string[];
  upgradeTips: string[];
}

export type CareerFloorClaimingDrillId =
  | 'polite_floor_claiming'
  | 'mid_metric_interruption_recovery'
  | 'epistemic_honesty_no_bluff';

export interface CareerFloorClaimingDrillSpec {
  id: CareerFloorClaimingDrillId;
  title: string;
  badgeLabel: string;
  meetingAudioCue: string;
  speakerGender: 'female' | 'male';
  scenarioBrief: string;
  targetSeconds: number;
  modelResponse: string;
}

export interface CareerFloorClaimingEvaluation {
  drillId: CareerFloorClaimingDrillId;
  overallBars: number;
  passed: boolean;
  wordCount: number;
  checklistItems: CareerWrittenArtifactChecklistItem[];
  detectedViolations: string[];
  upgradeTips: string[];
}
