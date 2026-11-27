'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, RefreshCw, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  useEffect(() => {
    console.error('[mualim-root-boundary] Unexpected page error', {
      digest: error.digest ?? 'none',
    });
  }, [error.digest]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--canvas)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <section
        className="mualim-card"
        role="alert"
        style={{
          maxWidth: '520px',
          width: '100%',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '20px',
          }}
        >
          <BrandLogo size={32} />
          <div style={{ textAlign: 'left' }}>
            <span className="brand-name">Mualim</span>
            <span className="brand-sub">Speaking-First English</span>
          </div>
        </div>

        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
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
          <ShieldCheck size={24} />
        </div>

        <h1
          style={{
            fontSize: '21px',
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
          School lab connections can hiccup occasionally. Click{' '}
          <strong>Try Again</strong> to reload this screen, or head back to your
          Dashboard to continue learning.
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
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
