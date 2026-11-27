import { notFound } from 'next/navigation';
import { UnitOverviewClient } from '@/components/features/learning-path/UnitOverviewClient';
import { getUnitProgressPct } from '@/lib/curriculum/progress-logic';
import { getUnitById } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';

export default async function UnitOverviewPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;

  const [unit, progressByLessonId, student] = await Promise.all([
    getUnitById(unitId),
    getStudentLessonProgressMap(),
    loadStudentShellProfile(),
  ]);

  if (!unit) {
    notFound();
  }

  const unitProgressPct = getUnitProgressPct(unit, progressByLessonId);

  return (
    <UnitOverviewClient
      unit={unit}
      progressByLessonId={progressByLessonId}
      unitProgressPct={unitProgressPct}
      initialUrduSupport={student.urduSupport}
    />
  );
}
