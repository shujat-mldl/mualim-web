import Link from 'next/link';
import { Compass, Home, Map } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function NotFound() {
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
            background: 'var(--teal-50)',
            border: '1px solid var(--teal-100)',
            color: 'var(--teal-700)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
          }}
          aria-hidden="true"
        >
          <Compass size={24} />
        </div>

        <h1
          style={{
            fontSize: '22px',
            fontWeight: 800,
            color: 'var(--ink-900)',
            marginBottom: '8px',
          }}
        >
          We couldn&apos;t find that page
        </h1>

        <p
          style={{
            fontSize: '14px',
            color: 'var(--ink-700)',
            lineHeight: 1.6,
            marginBottom: '22px',
          }}
        >
          This link may have moved or is no longer available. Your saved
          lessons, speaking sessions, and Fluency XP are completely safe.
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <Link href="/dashboard" className="btn btn-primary">
            <Home size={16} aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
          <Link href="/learning-path" className="btn btn-secondary">
            <Map size={16} aria-hidden="true" />
            <span>Open Learning Path</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
