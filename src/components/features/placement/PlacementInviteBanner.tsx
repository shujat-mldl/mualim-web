'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, Mic, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface PlacementInviteBannerProps {
  initialVisible: boolean;
  compact?: boolean;
}

export function PlacementInviteBanner({
  initialVisible,
  compact = false,
}: PlacementInviteBannerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [visible, setVisible] = useState(initialVisible);
  const [skipping, setSkipping] = useState(false);

  if (!visible) {
    return null;
  }

  async function handleSkipToFoundation() {
    if (skipping) return;
    setSkipping(true);
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12_000);
      let response: Response;
      try {
        response = await fetch('/api/placement/skip', {
          method: 'POST',
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast(
          data.error ?? 'Could not update starting stage right now.',
          'warn'
        );
        return;
      }

      setVisible(false);
      router.refresh();
      showToast('Starting at Foundation Stage — Unit 1 ready!', 'success');
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      showToast(
        isAbort
          ? 'School network took too long to respond. Please check Wi-Fi and try again.'
          : 'Network issue — please try again in a moment.',
        'warn'
      );
    } finally {
      setSkipping(false);
    }
  }

  return (
    <section
      className="mualim-card"
      aria-label="Optional 3-Minute Spoken Placement Check"
      style={{
        marginBottom: compact ? '12px' : '20px',
        padding: compact ? '12px 16px' : undefined,
        background:
          'linear-gradient(to right, var(--teal-50), var(--surface) 64%)',
        borderColor: 'var(--teal-100)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: compact ? '12px' : '16px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '1 1 380px', minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: compact ? '4px' : '6px',
          }}
        >
          <span className="badge badge-teal">
            <Mic size={12} aria-hidden="true" />
            <span>Optional · 3-Min Spoken Check</span>
          </span>
          <span className="badge badge-emerald">
            <Sparkles size={12} aria-hidden="true" />
            <span>+30 Fluency XP</span>
          </span>
        </div>

        <h2
          style={{
            fontSize: compact ? '15.5px' : '17px',
            fontWeight: 800,
            color: 'var(--ink-900)',
          }}
        >
          Find your ideal starting stage in 3 minutes
        </h2>
        {!compact ? (
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-700)',
              marginTop: '4px',
              lineHeight: 1.5,
            }}
          >
            New to SpeakUp by Mualim? Take an optional 3-minute spoken check (3
            short voice questions) to start at <strong>Foundation</strong>,{' '}
            <strong>Developing</strong>, or <strong>Intermediate</strong> — or
            jump straight into Unit 1.
          </p>
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <Link href="/placement" className="btn btn-primary btn-sm">
          <span>Take 3-Min Spoken Check (+30 XP)</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={skipping}
          onClick={() => void handleSkipToFoundation()}
        >
          {skipping ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              <span>Saving…</span>
            </>
          ) : (
            <span>Start at Foundation Unit 1</span>
          )}
        </button>
      </div>
    </section>
  );
}
