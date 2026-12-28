import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import {
  UnitOverviewClient,
  type UnitStripItem,
} from '@/components/features/learning-path/UnitOverviewClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import {
  deriveUnitStatuses,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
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

  const [
    allUnits,
    progressByLessonId,
    vocabProgress,
    student,
    entitlementPassport,
  ] = await Promise.all([
    getAllUnitsMetadata(),
    getStudentLessonProgressMap(),
    getStudentVocabProgress(),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  const unit = allUnits.find((item) => item.id === unitId);
  if (!unit) {
    notFound();
  }

  const unitStatuses = deriveUnitStatuses(
    allUnits,
    progressByLessonId,
    student.placedStage
  );
  const allUnitSummaries: UnitStripItem[] = [...allUnits]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((item) => ({
      id: item.id,
      orderIndex: item.orderIndex,
      title: item.title,
      stage: item.stage,
      status: unitStatuses[item.id] ?? 'unlocked',
    }));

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
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'core_fluency', kind: 'unit', unitId: unit.id }}
      contentTitle={unit.title}
      hubHref="/learning-path"
      sampleLessonHref="/units/u1"
    >
      <UnitOverviewClient
        unit={unit}
        allUnits={allUnitSummaries}
        progressByLessonId={progressByLessonId}
        unitProgressPct={unitProgressPct}
        unitVocabMasteredCount={unitVocabMasteredCount}
        initialUrduSupport={student.urduSupport}
      />
    </VerticalSoftUpgradeGate>
  );
}
