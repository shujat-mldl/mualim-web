import Link from 'next/link';
import type { DashboardAssignment } from '@/types/domain';

interface AssignmentsRetriesCardProps {
  assignments: DashboardAssignment[];
  retriesSummary: string;
  pendingRetriesCount: number;
  latestFeedbackSessionId: string;
}

export function AssignmentsRetriesCard({
  assignments,
  retriesSummary,
  pendingRetriesCount,
  latestFeedbackSessionId,
}: AssignmentsRetriesCardProps) {
  const hasPendingRetries = pendingRetriesCount > 0;
  const hasCompletedFeedback = latestFeedbackSessionId !== 'latest';

  return (
    <section className="mualim-card card-equal col-6">
      <div>
        <div className="card-header">
          <h3 className="card-title">Assignments &amp; Retries</h3>
          <span className="badge badge-neutral">
            {assignments.length} Up Next
          </span>
        </div>

        {assignments.map((item) => (
          <div key={item.id} className="list-item-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                {item.meta}
              </div>
            </div>
            <Link href={item.href} className="btn btn-secondary btn-sm">
              {item.ctaLabel}
            </Link>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '12.5px', color: 'var(--ink-700)' }}>
          <strong>
            {hasPendingRetries ? `Retries (${pendingRetriesCount}):` : 'Retries:'}
          </strong>{' '}
          {retriesSummary}
        </span>

        {hasPendingRetries ? (
          <Link
            href={`/feedback/${latestFeedbackSessionId}`}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Practice Retries →
          </Link>
        ) : hasCompletedFeedback ? (
          <Link
            href={`/feedback/${latestFeedbackSessionId}`}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Review Feedback →
          </Link>
        ) : (
          <Link
            href="/speaking-studio"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Start Speaking →
          </Link>
        )}
      </div>
    </section>
  );
}
