export type ProficiencyStage =
  | 'Foundation'
  | 'Developing'
  | 'Intermediate'
  | 'Advanced';

export type LessonStatus = 'completed' | 'active' | 'upcoming';

export type UnitUnlockStatus = 'completed' | 'active' | 'unlocked' | 'locked';

export type WordCountStatus = 'below' | 'in_range' | 'above';

export interface SchoolSummary {
  id: string;
  code: string;
  name: string;
  sharedLabTimeoutSec?: number;
}

export interface StudentShellProfile {
  id: string;
  role?: 'student' | 'teacher' | 'coordinator' | 'mualim_staff' | 'super_admin';
  fullName: string;
  firstName: string;
  initials: string;
  cohortLabel: string;
  schoolName: string;
  schoolCode: string;
  currentStage: ProficiencyStage;
  placedStage?: ProficiencyStage | null;
  placementCompleted?: boolean;
  fluencyXp: number;
  streakDays: number;
  speakingTodayMin: number;
  activeUnitId: string;
  sharedLabTimeoutSec: number;
  urduSupport: boolean;
  hasZeroProgress?: boolean;
}

export interface VocabItem {
  word: string;
  ipa: string;
  urdu: string;
  ex: string;
}

export interface LessonModelExample {
  sentence: string;
  tip: string;
}

export type GrammarQuestionCategory =
  | 'error_spot'
  | 'connector'
  | 'tense'
  | 'structure'
  | 'collocation'
  | 'register';

export interface GrammarQuestion {
  id: string;
  prompt: string;
  opts: string[];
  ans: string;
  explanation?: string;
  category?: GrammarQuestionCategory;
}

export interface LessonScenario {
  setting: string;
  role: string;
  goal: string;
}

export interface LessonSpotTheSlip {
  prompt: string;
  slipSentence: string;
  correctedSentence: string;
  why: string;
}

export interface LessonKeyRule {
  title: string;
  rule: string;
  example: string;
}

export interface LessonL1Trap {
  commonSlip: string;
  naturalEnglish: string;
  urduHint: string;
  explanation: string;
}

export interface LessonDialogueTurn {
  speaker: string;
  line: string;
  highlight?: string;
  urduGloss?: string;
}

export interface LessonPronunciationItem {
  word: string;
  stressGuide: string;
  ipa: string;
  tip: string;
}

export interface LessonSpiralReview {
  fromUnitId: string;
  prompt: string;
  answerHint: string;
}

export interface LessonConnectedSpeechItem {
  phrase: string;
  linkingGuide: string;
  ipa?: string;
  tip: string;
}

export interface LessonConversationalRepair {
  situation: string;
  phrases: string[];
  urduTip?: string;
}

export interface LessonContent {
  whatToDo: string;
  whyMatters: string;
  urduIntro: string;
  conceptTitle: string;
  conceptLead: string;
  urduConcept: string;
  badExample: string;
  goodExample: string;
  examples: LessonModelExample[];
  speakPrompt: string;
  speakStarter: string;
  grammarQs: GrammarQuestion[];
  writingPrompt: string;
  writingPlaceholder: string;
  writingSample: string;
  rubricKeywords: string[];
  // Milestone 6A optional rich lesson fields (100% backwards-compatible)
  scenario?: LessonScenario;
  spotTheSlip?: LessonSpotTheSlip;
  keyRules?: LessonKeyRule[];
  l1Traps?: LessonL1Trap[];
  modelDialogue?: LessonDialogueTurn[];
  pronunciationFocus?: LessonPronunciationItem[];
  shadowLines?: string[];
  speakingFrame?: string[];
  writingChecklist?: string[];
  // Curriculum v2 optional SLA lesson fields (100% backwards-compatible)
  spiralReview?: LessonSpiralReview;
  connectedSpeech?: LessonConnectedSpeechItem[];
  conversationalRepair?: LessonConversationalRepair;
}

export interface CurriculumLessonMetadata {
  id: string;
  unitId: string;
  orderIndex: number;
  title: string;
  lessonType: 'standard' | 'roleplay' | 'checkpoint';
  totalMin: number;
  speakingMin: number;
  grammarQuestionCount?: number;
}

export interface CurriculumLesson extends CurriculumLessonMetadata {
  content: LessonContent;
}

export interface CurriculumUnitMetadata {
  id: string;
  orderIndex: number;
  stage: ProficiencyStage;
  title: string;
  focusSkills: string;
  summary: string;
  whyItMatters: string;
  speakingTargetMin: number;
  objectives: string[];
  vocab: VocabItem[];
  requiresCheckpoint: boolean;
  lessons: CurriculumLessonMetadata[];
}

export interface CurriculumUnit
  extends Omit<CurriculumUnitMetadata, 'lessons'> {
  lessons: CurriculumLesson[];
}

export interface ExtraPracticeContent {
  grammarLead: string;
  grammarQs: GrammarQuestion[];
  writingPrompt: string;
  writingPlaceholder: string;
  writingSample: string;
  keywords: string[];
}

export interface LessonProgressRecord {
  lessonId: string;
  completedSteps: number[];
  warmupDone: boolean;
  guidedSpeakingDone: boolean;
  grammarAnswers: Record<string, string>;
  grammarChecked: boolean;
  grammarScore: number | null;
  writingDraft: string;
  writingEvaluated: boolean;
  writingFeedback: string | null;
  milestoneAwarded: boolean;
}

export interface VocabProgressItem {
  unitId: string;
  word: string;
  practiced: boolean;
  pronunciationVerified: boolean;
}

export interface ExtraWritingRecord {
  unitId: string;
  draftText: string;
  wordCount: number;
  feedbackText: string | null;
  evaluated: boolean;
  score?: number;
  passed?: boolean;
  tenseConsistency?: string;
  vocabularyUsed?: string[];
  revisionSteps?: string[];
}

export interface RecommendedLessonSummary {
  unitId: string;
  unitNumber: number;
  lessonId: string;
  title: string;
  summary: string;
  speakingMin: number;
  totalMin: number;
  stepsDone: number;
  totalSteps: number;
}

export interface StageStepItem {
  stage: ProficiencyStage;
  status: 'completed' | 'active' | 'unlocked' | 'locked';
  label: string;
  href: string;
}

export interface DashboardAssignment {
  id: string;
  title: string;
  meta: string;
  ctaLabel: string;
  href: string;
}

export interface CompetencyMetric {
  name:
    | 'Speaking & Communication'
    | 'Writing & Grammar'
    | 'Listening & Comprehension'
    | 'Vocabulary Development'
    | 'Reading & Understanding';
  score: number;
  tone?: 'teal' | 'amber';
}

export interface DashboardViewModel {
  student: StudentShellProfile;
  recommendedLesson: RecommendedLessonSummary;
  stages: StageStepItem[];
  assignments: DashboardAssignment[];
  retriesSummary: string;
  pendingRetriesCount: number;
  latestFeedbackSessionId: string;
  warmUpTopics: string[];
  competencies: CompetencyMetric[];
  showPlacementInvite?: boolean;
}

export interface TodayUnitOption {
  id: string;
  orderIndex: number;
  stage: ProficiencyStage;
  title: string;
  summary: string;
  focusSkills: string;
  speakingTargetMin: number;
  status: UnitUnlockStatus;
  progressPct: number;
  lessonsCompleted: number;
  totalLessons: number;
  practicedVocabCount: number;
  totalVocabCount: number;
}

export interface TodayLessonSnap {
  id: string;
  unitId: string;
  orderIndex: number;
  title: string;
  lessonType: 'standard' | 'roleplay' | 'checkpoint';
  totalMin: number;
  speakingMin: number;
  completedStepsCount: number;
  status: LessonStatus;
}

export interface TodayVocabSnap {
  word: string;
  ipa: string;
  urdu: string;
  ex: string;
  practiced: boolean;
  pronunciationVerified: boolean;
}

export interface TodayUnitSnapshot {
  unit: TodayUnitOption;
  lessons: TodayLessonSnap[];
  vocab: TodayVocabSnap[];
}

export interface TodayStudioViewModel extends DashboardViewModel {
  selectedUnitId: string;
  unitSnapshots: TodayUnitSnapshot[];
  overallProgressPct: number;
}

export interface ProgressUnitSummary {
  id: string;
  orderIndex: number;
  stage: ProficiencyStage;
  title: string;
  progressPct: number;
  status: UnitUnlockStatus;
  lessonsCompleted?: number;
  totalLessons?: number;
  practicedVocabCount?: number;
  totalVocabCount?: number;
}

export interface CrossVerticalPassportSummary {
  ielts: {
    lessonsMastered: number;
    totalLessons: number;
    latestOverallBand: number | null;
    mocksCompleted: number;
    dueRecallCount: number;
  };
  oet: {
    lessonsMastered: number;
    totalLessons: number;
    latestOverallSubtestMin: number | null;
    regulatorPassesCount: number;
    mocksCompleted: number;
    dueRecallCount: number;
  };
  career: {
    lessonsMastered: number;
    totalLessons: number;
    latestOverallBars: number | null;
    hirePassesCount: number;
    mocksCompleted: number;
    dueRecallCount: number;
  };
  olevel: {
    lessonsMastered: number;
    totalLessons: number;
    latestPredictedGrade: string | null;
    targetPassesCount: number;
    mocksCompleted: number;
    dueRecallCount: number;
  };
  totalDueErrorGenomes: number;
}

export interface ProgressViewModel {
  student: StudentShellProfile;
  overallProgressPct: number;
  completedUnitsCount: number;
  totalUnitsCount: number;
  checkpoint1Passed: boolean;
  practicedVocabCount: number;
  totalUnlockedVocabCount: number;
  competencies: CompetencyMetric[];
  unitSummaries: ProgressUnitSummary[];
  crossVertical?: CrossVerticalPassportSummary;
}

export interface TeacherCohortStudentRow {
  id: string;
  fullName: string;
  initials: string;
  cohortLabel: string;
  currentStage: ProficiencyStage;
  fluencyXp: number;
  streakDays: number;
  lastActiveDatePkt: string | null;
  verifiedSpeakingMinTotal: number;
  verifiedSpeakingMin7d: number;
  completedSessionsCount: number;
  avgSpeakingScore: number | null;
  lessonsMasteredCount: number;
  lessonsInProgressCount: number;
  vocabVerifiedCount: number;
  writingEvaluatedCount: number;
  pendingRetriesCount: number;
  isAtRiskInactive: boolean;
  ieltsLessonsMastered?: number;
  ieltsLatestBand?: number | null;
  oetLessonsMastered?: number;
  oetLatestMinScore?: number | null;
  careerLessonsMastered?: number;
  careerLatestBars?: number | null;
  olevelLessonsMastered?: number;
  olevelLatestGrade?: string | null;
  dueErrorGenomeCount?: number;
}

export interface TeacherCrossVerticalBottleneck {
  tag: string;
  vertical: 'IELTS' | 'OET' | 'Career' | 'O-Level';
  count: number;
}

export interface TeacherOlevelGenomeBreakdownItem {
  genomeId: string;
  title: string;
  activeCount: number;
  affectedStudentsCount: number;
  recommendedDossierId: string;
}

export interface TeacherCrossVerticalCohortSummary {
  ieltsActiveStudents: number;
  ieltsAvgBand: number | null;
  oetActiveStudents: number;
  oetGradeBReadyCount: number;
  careerActiveStudents: number;
  careerHireReadyCount: number;
  olevelActiveStudents: number;
  olevelAStarOrTargetReadyCount: number;
  topErrorGenomeBottlenecks: TeacherCrossVerticalBottleneck[];
  olevelGenomeBreakdown?: TeacherOlevelGenomeBreakdownItem[];
}

export interface TeacherFocusAreaInsight {
  focusArea: string;
  totalOccurrences: number;
  affectedStudentsCount: number;
  retriedCount: number;
  retryRatePct: number;
  sampleMistakeSummary: string;
  sampleImprovedText: string;
}

export interface TeacherStageCount {
  stage: ProficiencyStage;
  count: number;
  pct: number;
}

export interface TeacherCohortKpis {
  totalStudents: number;
  activeStudents7d: number;
  activeStudents7dPct: number;
  atRiskStudentsCount: number;
  totalVerifiedSpeakingMin: number;
  avgSpeakingMinPerStudent: number;
  totalLessonsMastered: number;
  avgRubricScore: number | null;
}

export interface TeacherDashboardViewModel {
  schoolName: string;
  schoolCode: string;
  viewerName: string;
  viewerRoleLabel: 'Teacher' | 'Lab Coordinator' | 'Preview Coordinator';
  generatedDatePkt: string;
  cohorts: string[];
  kpis: TeacherCohortKpis;
  stageDistribution: TeacherStageCount[];
  topFocusAreas: TeacherFocusAreaInsight[];
  students: TeacherCohortStudentRow[];
  crossVerticalCohortSummary?: TeacherCrossVerticalCohortSummary;
  isDevPreview: boolean;
}

export function toDisplayStage(stage: string): ProficiencyStage {
  const normalized = stage.toLowerCase();
  if (normalized === 'foundation') return 'Foundation';
  if (normalized === 'developing') return 'Developing';
  if (normalized === 'advanced') return 'Advanced';
  return 'Intermediate';
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? 'S';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}
