'use client';

import { Volume2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { speakEnglishText } from '@/lib/speech/tts';
import type { LessonContent } from '@/types/domain';

interface ConceptExamplesProps {
  content: LessonContent;
  urduSupport: boolean;
}

export function ConceptExamples({
  content,
  urduSupport,
}: ConceptExamplesProps) {
  const { showToast } = useToast();

  function handleHearModel(sentence: string) {
    const spoken = speakEnglishText(sentence);
    if (!spoken) {
      showToast(
        'Audio playback is unavailable in this browser — read the model sentence aloud slowly.',
        'warn'
      );
    }
  }

  return (
    <>
      <div className="instruction-strip">
        <div className="instruction-strip-title">
          Step 2 · Key Concept &amp; Model Examples
        </div>
        <div className="instruction-strip-text">
          {content.conceptLead} Tap &ldquo;Hear Model&rdquo; on the examples
          below to practice stress and rhythm.
        </div>
      </div>

      <h2
        style={{
          fontSize: '20px',
          fontWeight: 800,
          marginBottom: '10px',
        }}
      >
        {content.conceptTitle}
      </h2>

      {urduSupport ? <UrduGloss text={content.urduConcept} /> : null}

      <div className="grid-12" style={{ margin: '16px 0 20px' }}>
        <div
          className="mualim-card col-6"
          style={{
            background: 'var(--crimson-50)',
            borderColor: 'var(--crimson-200)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--crimson-700)',
              marginBottom: '6px',
            }}
          >
            Needs Revision
          </div>
          <p style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
            {content.badExample}
          </p>
        </div>

        <div
          className="mualim-card col-6"
          style={{
            background: 'var(--emerald-50)',
            borderColor: 'var(--emerald-100)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--emerald-700)',
              marginBottom: '6px',
            }}
          >
            Recommended Phrasing
          </div>
          <p style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
            {content.goodExample}
          </p>
        </div>
      </div>

      <h3
        style={{
          fontSize: '15.5px',
          fontWeight: 700,
          marginBottom: '10px',
        }}
      >
        Model Examples (Listen &amp; Repeat)
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {content.examples.map((example, index) => (
          <div
            key={example.sentence}
            className="mualim-card"
            style={{
              background: 'var(--surface-muted)',
              padding: '14px 16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
                {example.sentence}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label={`Hear model example ${index + 1}`}
                onClick={() => handleHearModel(example.sentence)}
              >
                <Volume2 size={15} aria-hidden="true" />
                <span>Hear Model</span>
              </button>
            </div>
            <div
              style={{
                fontSize: '12.5px',
                color: 'var(--teal-700)',
                marginTop: '5px',
              }}
            >
              Tip: {example.tip}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
