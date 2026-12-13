import type { Metadata } from 'next';
import { PlacementDiagnosticClient } from '@/components/features/placement/PlacementDiagnosticClient';
import { getUnitById } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';

export const metadata: Metadata = {
  title: '3-Minute Spoken Placement Check',
};

export default async function PlacementPage() {
  const student = await loadStudentShellProfile();
  const activeUnit = await getUnitById(student.activeUnitId);
  const activeUnitTitle = activeUnit
    ? `Unit ${activeUnit.orderIndex} · ${activeUnit.title}`
    : 'Unit 1';

  return (
    <PlacementDiagnosticClient
      studentStage={student.currentStage}
      placedStage={student.placedStage ?? null}
      placementCompleted={Boolean(student.placementCompleted)}
      activeUnitId={student.activeUnitId}
      activeUnitTitle={activeUnitTitle}
    />
  );
}
