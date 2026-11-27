import { LearningPathClient } from '@/components/features/learning-path/LearningPathClient';
import {
  deriveStudentStage,
  deriveUnitStatuses,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsWithLessons } from '@/lib/curriculum/queries';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';
import type { ProficiencyStage } from '@/types/domain';

type StageFilter = 'All' | ProficiencyStage;

function parseStageParam(raw: string | string[] | undefined): StageFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === 'Foundation' ||
    value === 'Developing' ||
    value === 'Intermediate' ||
    value === 'Advanced'
  ) {
    return value;
  }
  return 'All';
}

export default async function LearningPathPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string | string[] }>;
}) {
  const [params, units, progressByLessonId] = await Promise.all([
    searchParams,
    getAllUnitsWithLessons(),
    getStudentLessonProgressMap(),
  ]);

  const unitStatuses = deriveUnitStatuses(units, progressByLessonId);
  const currentStage = deriveStudentStage(units, unitStatuses);
  const activeUnit =
    units.find((u) => unitStatuses[u.id] === 'active') ?? units[0];

  return (
    <LearningPathClient
      units={units}
      progressByLessonId={progressByLessonId}
      unitStatuses={unitStatuses}
      currentStage={currentStage}
      activeUnitId={activeUnit?.id ?? 'u4'}
      initialStageFilter={parseStageParam(params.stage)}
    />
  );
}
