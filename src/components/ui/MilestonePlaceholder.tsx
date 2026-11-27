import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface MilestonePlaceholderProps {
  title: string;
  milestone: string;
  description: string;
}

export function MilestonePlaceholder({
  title,
  milestone,
  description,
}: MilestonePlaceholderProps) {
  return (
    <section className="mualim-card" style={{ maxWidth: '720px' }}>
      <div className="card-header" style={{ marginBottom: '12px' }}>
        <h1 style={{ fontSize: '21px', fontWeight: 800 }}>{title}</h1>
        <span className="badge badge-teal">{milestone}</span>
      </div>
      <p style={{ color: 'var(--ink-700)', marginBottom: '18px' }}>
        {description}
      </p>
      <Link href="/dashboard" className="btn btn-secondary btn-sm">
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Back to Dashboard</span>
      </Link>
    </section>
  );
}
