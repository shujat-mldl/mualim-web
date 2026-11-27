import { MilestonePlaceholder } from '@/components/ui/MilestonePlaceholder';

export default async function SpeakingFeedbackPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <MilestonePlaceholder
      title={`Speaking Feedback (${sessionId})`}
      milestone="Next Milestone"
      description="The 6-dimension speaking rubric and accessible 4-step coaching cards with interactive retry recording will be built in the next milestone."
    />
  );
}
