import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Mic, Sparkles, Users } from 'lucide-react';
import { SpeakingFeedbackClient } from '@/components/features/speaking/SpeakingFeedbackClient';
import { SpeakingSubNav } from '@/components/features/speaking/SpeakingSubNav';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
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
      <div className="feedback-empty-shell">
        <SpeakingSubNav activeSurface="feedback" />
        <section
          className="mualim-card feedback-empty-invitation-card"
          aria-label="Start your first speaking session"
        >
        <div className="feedback-empty-head">
          <SpeakUpCoachAvatar size={64} variant="natural" />
          <div className="feedback-empty-copy">
            <span className="badge badge-teal">
              <Sparkles size={13} aria-hidden="true" />
              <span>6-Skill Radar &amp; Voice-Duel Retries</span>
            </span>
            <h1 className="feedback-empty-title">
              Ready for Turn 1? Your 6-Axis Fluency Radar Unlocks Here
            </h1>
            <p className="feedback-empty-desc">
              Speak 2–3 relaxed turns with your AI Speaking Coach to generate
              your first 6-skill polygon, calm phrasing highlights, and +35 XP
              Voice-Duel retries.
            </p>
          </div>
        </div>

        <div className="feedback-empty-steps">
          <div className="feedback-empty-step">
            <strong className="mono">1. Pick a Prompt</strong>
            <span>Choose any familiar unit topic or keep today&apos;s starter mission.</span>
          </div>
          <div className="feedback-empty-step">
            <strong className="mono">2. Speak Turn 1</strong>
            <span>Tap the microphone (or press Space) and share 1–2 natural sentences.</span>
          </div>
          <div className="feedback-empty-step">
            <strong className="mono">3. View Feedback</strong>
            <span>Finish anytime to unlock your 6-Axis Radar and instant Voice-Duel retries.</span>
          </div>
        </div>

        <div className="feedback-empty-actions">
          <Link href="/speaking-studio" className="btn btn-primary">
            <Mic size={16} aria-hidden="true" />
            <span>Start Turn 1 with AI Coach →</span>
          </Link>
          <Link
            href="/speaking-studio?mode=partner"
            className="btn btn-secondary"
          >
            <Users size={16} aria-hidden="true" />
            <span>2-Up Classmate Partner</span>
          </Link>
          <Link href="/dashboard" className="btn btn-ghost">
            <span>Back to Today</span>
          </Link>
        </div>
      </section>
      </div>
    );
  }

  const sessionData = await loadSpeakingFeedbackSession(sessionId);
  if (!sessionData) {
    notFound();
  }

  return <SpeakingFeedbackClient data={sessionData} />;
}
