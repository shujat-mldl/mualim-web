import { LearningPathClient } from '@/components/features/learning-path/LearningPathClient';
import {
  deriveStudentStage,
  deriveUnitStatuses,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';
import type { ProficiencyStage } from '@/types/domain';

type StageFilter = 'All' | ProficiencyStage;
type ViewMode = 'roadmap' | 'structured';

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

function parseViewParam(raw: string | string[] | undefined): ViewMode {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'structured' ? 'structured' : 'roadmap';
}

export default async function LearningPathPage({
  searchParams,
}: {
  searchParams: Promise<{
    stage?: string | string[];
    view?: string | string[];
  }>;
}) {
  const [params, units, progressByLessonId, student] = await Promise.all([
    searchParams,
    getAllUnitsMetadata(),
    getStudentLessonProgressMap(),
    loadStudentShellProfile(),
  ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );
  const currentStage = deriveStudentStage(units, unitStatuses);
  const activeUnit =
    units.find((u) => unitStatuses[u.id] === 'active') ?? units[0];

  return (
    <LearningPathClient
      units={units}
      progressByLessonId={progressByLessonId}
      unitStatuses={unitStatuses}
      currentStage={currentStage}
      activeUnitId={activeUnit?.id ?? 'u1'}
      initialStageFilter={parseStageParam(params.stage)}
      initialViewMode={parseViewParam(params.view)}
      placementCompleted={Boolean(student.placementCompleted)}
      isStaff={
        student.role === 'teacher' ||
        student.role === 'coordinator' ||
        student.role === 'mualim_staff' ||
        student.role === 'super_admin'
      }
    />
  );
}
