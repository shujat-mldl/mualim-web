'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, Map, RefreshCw, ShieldCheck } from 'lucide-react';

interface StudentErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function StudentRouteError({ error, reset }: StudentErrorProps) {
  useEffect(() => {
    console.error('[mualim-student-boundary] Unexpected student route error', {
      digest: error.digest ?? 'none',
    });
  }, [error.digest]);

  return (
    <section
      className="mualim-card"
      role="alert"
      style={{
        maxWidth: '580px',
        margin: '40px auto',
        padding: '32px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: 'var(--amber-50)',
          border: '1px solid var(--amber-200)',
          color: 'var(--amber-700)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px',
        }}
        aria-hidden="true"
      >
        <ShieldCheck size={22} />
      </div>

      <h1
        style={{
          fontSize: '20px',
          fontWeight: 800,
          color: 'var(--ink-900)',
          marginBottom: '8px',
        }}
      >
        Something interrupted this page &mdash; your saved progress is safe
      </h1>

      <p
        style={{
          fontSize: '14px',
          color: 'var(--ink-700)',
          lineHeight: 1.6,
          marginBottom: '22px',
        }}
      >
        You can reload this activity right away, or use the top navigation menu
        or links below to jump to another part of your course.
      </p>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => reset()}
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span>Try Again</span>
        </button>
        <Link href="/dashboard" className="btn btn-secondary">
          <Home size={16} aria-hidden="true" />
          <span>Back to Today</span>
        </Link>
        <Link href="/learning-path" className="btn btn-ghost">
          <Map size={16} aria-hidden="true" />
          <span>Learning Path</span>
        </Link>
      </div>
    </section>
  );
}
