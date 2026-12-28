import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { LessonWorkspaceClient } from '@/components/features/lesson/LessonWorkspaceClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { getLessonById } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentLessonProgress } from '@/lib/progress/queries';

interface LessonSearchParams {
  step?: string | string[];
}

function parseInitialStepIndex(
  raw: string | string[] | undefined
): number | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
    return parsed - 1;
  }
  return undefined;
}

export default async function LessonWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<LessonSearchParams>;
}) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve<LessonSearchParams>({}),
  ]);
  const initialStepIndex = parseInitialStepIndex(resolvedSearchParams.step);

  const [bundle, progress, student, entitlementPassport] = await Promise.all([
    getLessonById(lessonId),
    getStudentLessonProgress(lessonId),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{
        pillar: 'core_fluency',
        kind: 'lesson',
        unitId: bundle.unit.id,
        lessonId,
      }}
      contentTitle={bundle.lesson.title}
      hubHref="/learning-path"
      sampleLessonHref="/lessons/u1-l1"
    >
      <LessonWorkspaceClient
        studentId={student.id}
        hasZeroProgress={Boolean(student.hasZeroProgress)}
        unit={bundle.unit}
        lesson={bundle.lesson}
        initialProgress={progress}
        initialUrduSupport={student.urduSupport}
        initialFluencyXp={student.fluencyXp}
        speakingTodayMin={student.speakingTodayMin}
        initialStepIndex={initialStepIndex}
      />
    </VerticalSoftUpgradeGate>
  );
}
