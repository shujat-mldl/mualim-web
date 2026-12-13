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
  role?: 'student' | 'teacher' | 'coordinator';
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
  dailySpeakingGoalMin: number;
  speakingTodayMin: number;
  writingTodayMin: number;
  listeningTodayMin: number;
  activeUnitId: string;
  sharedLabTimeoutSec: number;
  urduSupport: boolean;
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
  | 'structure';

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

export interface WeeklySpeakingPoint {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  minutes: number;
  isToday?: boolean;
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
  weeklySpeaking: WeeklySpeakingPoint[];
  showPlacementInvite?: boolean;
}

export type ConstellationBranchId =
  | 'hub'
  | 'speaking'
  | 'classroom'
  | 'vocabulary'
  | 'gym'
  | 'mastery';

export type ConstellationNodeVisualKind =
  | 'hub'
  | 'coach'
  | 'speed_calm'
  | 'speed_natural'
  | 'speed_fast'
  | 'partner_lab'
  | 'unit_hub'
  | 'lesson'
  | 'vocab_hub'
  | 'vocab_word'
  | 'gym_hub'
  | 'gym_grammar'
  | 'gym_writing'
  | 'world_map'
  | 'retries'
  | 'pulse';

export interface ConstellationUnitOption {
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

export interface ConstellationLessonSnap {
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

export interface ConstellationVocabSnap {
  word: string;
  ipa: string;
  urdu: string;
  ex: string;
  practiced: boolean;
  pronunciationVerified: boolean;
}

export interface ConstellationUnitSnapshot {
  unit: ConstellationUnitOption;
  lessons: ConstellationLessonSnap[];
  vocab: ConstellationVocabSnap[];
}

export interface ConstellationDashboardViewModel extends DashboardViewModel {
  selectedUnitId: string;
  unitSnapshots: ConstellationUnitSnapshot[];
  overallProgressPct: number;
}

export interface ProgressUnitSummary {
  id: string;
  orderIndex: number;
  stage: ProficiencyStage;
  title: string;
  progressPct: number;
  status: UnitUnlockStatus;
}

export interface ProgressViewModel {
  student: StudentShellProfile;
  overallProgressPct: number;
  weeklySpeakingTotalMin: number;
  completedUnitsCount: number;
  totalUnitsCount: number;
  checkpoint1Passed: boolean;
  practicedVocabCount: number;
  totalUnlockedVocabCount: number;
  competencies: CompetencyMetric[];
  weeklySpeaking: WeeklySpeakingPoint[];
  unitSummaries: ProgressUnitSummary[];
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
  isDevPreview: boolean;
}

export function getSpeakingRatioPct(
  speakingMin: number,
  writingMin: number,
  listeningMin: number
): number {
  const total = speakingMin + writingMin + listeningMin;
  if (total <= 0) return 0;
  return Math.round((speakingMin / total) * 100);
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
