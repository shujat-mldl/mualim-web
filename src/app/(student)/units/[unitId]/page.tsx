import { notFound } from 'next/navigation';
import { UnitOverviewClient } from '@/components/features/learning-path/UnitOverviewClient';
import { getUnitProgressPct } from '@/lib/curriculum/progress-logic';
import { getUnitById } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getStudentLessonProgressMap,
  getStudentVocabProgress,
} from '@/lib/progress/queries';

export default async function UnitOverviewPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;

  const [unit, progressByLessonId, vocabProgress, student] = await Promise.all([
    getUnitById(unitId),
    getStudentLessonProgressMap(),
    getStudentVocabProgress(),
    loadStudentShellProfile(),
  ]);

  if (!unit) {
    notFound();
  }

  const unitProgressPct = getUnitProgressPct(unit, progressByLessonId);
  const unitVocabMasteredCount = new Set(
    vocabProgress
      .filter(
        (item) =>
          item.unitId === unit.id &&
          (item.practiced || item.pronunciationVerified)
      )
      .map((item) => item.word.toLowerCase())
  ).size;

  return (
    <UnitOverviewClient
      unit={unit}
      progressByLessonId={progressByLessonId}
      unitProgressPct={unitProgressPct}
      unitVocabMasteredCount={unitVocabMasteredCount}
      initialUrduSupport={student.urduSupport}
    />
  );
}
