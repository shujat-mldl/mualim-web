import { MilestonePlaceholder } from '@/components/ui/MilestonePlaceholder';

export default async function UnitOverviewPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;

  return (
    <MilestonePlaceholder
      title={`Current Unit (${unitId.toUpperCase()})`}
      milestone="Next Milestone"
      description="Unit overview with dynamic lesson statuses, Speaking Checkpoint banner, learning objectives, and key words preview will be implemented right after Milestone 1 review."
    />
  );
}
