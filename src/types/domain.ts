export type ProficiencyStage =
  | 'Foundation'
  | 'Developing'
  | 'Intermediate'
  | 'Advanced';

export type LessonStatus = 'completed' | 'active' | 'upcoming';

export interface SchoolSummary {
  id: string;
  code: string;
  name: string;
  sharedLabTimeoutSec?: number;
}

export interface StudentShellProfile {
  id: string;
  fullName: string;
  firstName: string;
  initials: string;
  cohortLabel: string;
  schoolName: string;
  schoolCode: string;
  currentStage: ProficiencyStage;
  fluencyXp: number;
  streakDays: number;
  dailySpeakingGoalMin: number;
  speakingTodayMin: number;
  writingTodayMin: number;
  listeningTodayMin: number;
  activeUnitId: string;
  sharedLabTimeoutSec: number;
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
  status: 'completed' | 'active' | 'locked';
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
  latestFeedbackSessionId: string;
  warmUpTopics: string[];
  competencies: CompetencyMetric[];
  weeklySpeaking: WeeklySpeakingPoint[];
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
