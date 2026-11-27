import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Mic } from 'lucide-react';
import { SpeakingFeedbackClient } from '@/components/features/speaking/SpeakingFeedbackClient';
import {
  findLatestCompletedFeedbackSessionId,
  loadSpeakingFeedbackSession,
} from '@/lib/speaking/loader';

export default async function SpeakingFeedbackPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  if (sessionId === 'latest') {
    const latestId = await findLatestCompletedFeedbackSessionId();
    if (latestId) {
      redirect(`/feedback/${latestId}`);
    }

    return (
      <section className="mualim-card" style={{ maxWidth: '640px' }}>
        <span className="badge badge-teal" style={{ marginBottom: '10px' }}>
          Speaking Feedback
        </span>
        <h1 style={{ fontSize: '21px', fontWeight: 800, marginBottom: '8px' }}>
          No Speaking Feedback Yet
        </h1>
        <p style={{ color: 'var(--ink-700)', marginBottom: '18px' }}>
          Complete a speaking session in the AI Speaking Studio and click{' '}
          <strong>View Feedback</strong> to see your 6-dimension rubric and
          personalized sentence retries here.
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link href="/speaking-studio" className="btn btn-primary btn-sm">
            <Mic size={15} aria-hidden="true" />
            <span>Open AI Speaking Studio</span>
          </Link>
          <Link href="/dashboard" className="btn btn-secondary btn-sm">
            Back to Dashboard
          </Link>
        </div>
      </section>
    );
  }

  const sessionData = await loadSpeakingFeedbackSession(sessionId);
  if (!sessionData) {
    notFound();
  }

  return <SpeakingFeedbackClient data={sessionData} />;
}
