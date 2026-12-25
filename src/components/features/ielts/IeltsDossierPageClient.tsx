'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Mic,
  PenTool,
  Scale,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type { IeltsAuthoredThemeDossierEntry } from '@/types/ielts';

interface DossierNavRef {
  id: string;
  title: string;
}

interface IeltsDossierPageClientProps {
  dossier: IeltsAuthoredThemeDossierEntry & { isAuthored: true };
  totalDossiers: number;
  prevDossier: DossierNavRef | null;
  nextDossier: DossierNavRef | null;
}

export function IeltsDossierPageClient({
  dossier,
  totalDossiers,
  prevDossier,
  nextDossier,
}: IeltsDossierPageClientProps) {
  const [activeTab, setActiveTab] = useState<
    'collocations' | 'debates' | 'speaking' | 'forge'
  >('collocations');
  const [search, setSearch] = useState('');
  const [forgeDebateIdx, setForgeDebateIdx] = useState(0);
  const [forgeDraft, setForgeDraft] = useState('');
  const [forgeChecked, setForgeChecked] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeechPlayback();
    };
  }, []);

  const filteredCollocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dossier.content.collocationClusters;
    return dossier.content.collocationClusters.filter(
      (c) =>
        c.phrase.toLowerCase().includes(q) ||
        c.avoidBand6Equivalent.toLowerCase().includes(q) ||
        c.band8ExampleSentence.toLowerCase().includes(q)
    );
  }, [dossier.content.collocationClusters, search]);

  const activeDebate =
    dossier.content.thesisDebatePairs[forgeDebateIdx] ??
    dossier.content.thesisDebatePairs[0];

  const forgeAudit = useMemo(() => {
    const words = forgeDraft.trim().split(/\s+/).filter(Boolean);
    const lower = forgeDraft.toLowerCase();
    const matchedCollocations = dossier.content.collocationClusters.filter(
      (c) => lower.includes(c.phrase.toLowerCase())
    );
    const hasConcession =
      /\b(although|while|whereas|admittedly|granted|despite|even though|however|nevertheless)\b/i.test(
        forgeDraft
      );
    return {
      wordCount: words.length,
      matchedCount: matchedCollocations.length,
      hasConcession,
      passed:
        words.length >= 25 && matchedCollocations.length >= 1 && hasConcession,
    };
  }, [forgeDraft, dossier.content.collocationClusters]);

  return (
    <div className="ielts-dossier-page-shell">
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/ielts" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Back to IELTS Studio</span>
          </Link>
        </div>
        <span className="badge badge-gold mono">
          Theme {dossier.orderIndex} of {totalDossiers} · Idea &amp; Collocation
          Vault
        </span>
      </div>

      <header className="ielts-dossier-page-hero">
        <div className="ielts-dossier-page-head-row">
          <SpeakUpCoachAvatar size={44} variant="natural" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="ielts-dossier-modal-badges" style={{ marginBottom: '4px' }}>
              <span className="badge badge-gold mono">
                Theme {dossier.orderIndex}
              </span>
              <span className="badge badge-emerald">
                Idea &amp; Collocation Dossier
              </span>
            </div>
            <h1 className="lesson-stage-heading">{dossier.title}</h1>
            <p className="ielts-dossier-modal-summary">
              {dossier.content.overviewSummary}
            </p>
          </div>
        </div>

        <div className="ielts-dossier-modal-urdu" dir="rtl" lang="ur">
          <span className="urdu-text">{dossier.content.urduOverview}</span>
        </div>

        <div
          className="ielts-dossier-page-tabs"
          role="tablist"
          aria-label="Theme dossier sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'collocations'}
            className={`btn ${activeTab === 'collocations' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('collocations')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>
              Collocations ({dossier.content.collocationClusters.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'debates'}
            className={`btn ${activeTab === 'debates' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('debates')}
          >
            <Scale size={14} aria-hidden="true" />
            <span>
              Thesis Debates ({dossier.content.thesisDebatePairs.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'speaking'}
            className={`btn ${activeTab === 'speaking' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('speaking')}
          >
            <Mic size={14} aria-hidden="true" />
            <span>
              Speaking Part 3 (
              {dossier.content.speakingPart3PracticePrompts.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'forge'}
            className={`btn ${activeTab === 'forge' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('forge')}
          >
            <PenTool size={14} aria-hidden="true" />
            <span>Active Synthesis Forge</span>
          </button>
        </div>
      </header>

      <section className="mualim-card" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {activeTab === 'collocations' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <h2 className="ielts-stage-title">
                Band 7.5+ Collocation Upgrades &amp; Spoken Examples
              </h2>
              <input
                type="search"
                className="form-input"
                style={{ maxWidth: '300px' }}
                aria-label="Filter collocations in this theme dossier"
                placeholder="Filter collocations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="ielts-collocation-grid">
              {filteredCollocations.map((cluster, idx) => (
                <article
                  key={`${dossier.id}-col-${idx}`}
                  className="ielts-collocation-card"
                >
                  <div className="ielts-collocation-card-head">
                    <div className="ielts-collocation-phrase">
                      {cluster.phrase}
                    </div>
                    <span className="badge badge-neutral mono">
                      {cluster.partOfSpeechOrPattern}
                    </span>
                  </div>

                  <div className="ielts-collocation-contrast">
                    <div className="ielts-collocation-box is-avoid">
                      <span className="ielts-collocation-tag">
                        Instead of Band 6.0
                      </span>
                      <p>{cluster.avoidBand6Equivalent}</p>
                    </div>
                    <div className="ielts-collocation-box is-upgrade">
                      <span className="ielts-collocation-tag">
                        Band 7.5+ Upgrade
                      </span>
                      <p>{cluster.phrase}</p>
                    </div>
                  </div>

                  <div className="ielts-collocation-example-row">
                    <p className="ielts-collocation-example">
                      {cluster.band8ExampleSentence}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm ielts-dossier-tts-btn"
                      onClick={() =>
                        speakEnglishText(cluster.band8ExampleSentence, 0.95)
                      }
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Listen to Example</span>
                    </button>
                  </div>

                  <div className="ielts-collocation-urdu" dir="rtl" lang="ur">
                    <span className="urdu-text">{cluster.urduGloss}</span>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : null}

        {activeTab === 'debates' ? (
          <div className="ielts-debate-list">
            <h2 className="ielts-stage-title">
              Balanced Thesis Debate Vault &amp; Band 8.0 Syntheses
            </h2>
            {dossier.content.thesisDebatePairs.map((pair, idx) => (
              <article
                key={`${dossier.id}-deb-${idx}`}
                className="ielts-debate-card"
              >
                <div className="ielts-debate-card-head">
                  <span className="badge badge-gold mono">
                    Debate {idx + 1}
                  </span>
                  <div className="ielts-debate-question">
                    {pair.debateQuestion}
                  </div>
                </div>

                <div className="ielts-debate-pair-grid">
                  <div className="ielts-debate-side is-prop">
                    <span className="ielts-debate-side-label">
                      Proposition Angle
                    </span>
                    <p className="ielts-debate-thesis">
                      {pair.propositionThesis}
                    </p>
                    <p className="ielts-debate-mechanism">
                      <strong>Mechanism:</strong> {pair.propositionMechanism}
                    </p>
                  </div>

                  <div className="ielts-debate-side is-counter">
                    <span className="ielts-debate-side-label">
                      Counter-Argument Angle
                    </span>
                    <p className="ielts-debate-thesis">{pair.counterThesis}</p>
                    <p className="ielts-debate-mechanism">
                      <strong>Mechanism:</strong> {pair.counterMechanism}
                    </p>
                  </div>
                </div>

                <div className="ielts-debate-synthesis">
                  <strong>Band 8.0 Qualified Synthesis:</strong>{' '}
                  {pair.balancedBand8Synthesis}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {activeTab === 'speaking' ? (
          <div className="ielts-dossier-speaking-list">
            <h2 className="ielts-stage-title">
              Speaking Part 3 Discussion Questions &amp; Audio Models
            </h2>
            {dossier.content.speakingPart3PracticePrompts.map((question, idx) => (
              <article
                key={`${dossier.id}-sp-${idx}`}
                className="ielts-dossier-speaking-card"
              >
                <div className="ielts-dossier-speaking-head">
                  <span className="badge badge-emerald mono">
                    Part 3 Question {idx + 1}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm ielts-dossier-tts-btn"
                    onClick={() => speakEnglishText(question, 0.95)}
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    <span>Listen to Question</span>
                  </button>
                </div>
                <p className="ielts-dossier-speaking-prompt">{question}</p>
              </article>
            ))}
          </div>
        ) : null}

        {activeTab === 'forge' && activeDebate ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 className="ielts-stage-title">
              Active Band 8.0 Synthesis Forge
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {dossier.content.thesisDebatePairs.map((pair, idx) => (
                <button
                  key={pair.debateQuestion}
                  type="button"
                  className={`btn ${forgeDebateIdx === idx ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  onClick={() => {
                    setForgeDebateIdx(idx);
                    setForgeChecked(false);
                  }}
                >
                  Debate {idx + 1}
                </button>
              ))}
            </div>
            <p style={{ fontWeight: 700, color: '#0F172A' }}>
              {activeDebate.debateQuestion}
            </p>
            <label htmlFor="ielts-dossier-forge-textarea" className="sr-only">
              Draft your balanced Band 8.0 synthesis paragraph
            </label>
            <textarea
              id="ielts-dossier-forge-textarea"
              className="form-input"
              style={{ minHeight: '120px', resize: 'vertical' }}
              placeholder="Write a 25+ word balanced synthesis sentence using a concession linker (Although / While / Whereas) and at least one theme collocation..."
              value={forgeDraft}
              onChange={(e) => {
                setForgeDraft(e.target.value);
                if (forgeChecked) setForgeChecked(false);
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <span className="badge badge-neutral mono">
                {forgeAudit.wordCount} words · {forgeAudit.matchedCount}{' '}
                collocations ·{' '}
                {forgeAudit.hasConcession
                  ? 'Concession ✓'
                  : 'Add concession linker'}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setForgeChecked(true)}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Verify Synthesis</span>
              </button>
            </div>
            {forgeChecked ? (
              <div className="ielts-debate-synthesis" role="status">
                <strong>
                  {forgeAudit.passed
                    ? 'Band 8.0 Synthesis Verified ✓'
                    : 'Strengthen Your Synthesis:'}
                </strong>{' '}
                {forgeAudit.passed
                  ? 'Clean concession framing paired with verified high-band collocation.'
                  : 'Include at least 25 words, one concession marker (although / while / whereas), and one collocation from the Collocations tab.'}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav
          className="ielts-dossier-page-nav"
          aria-label="Browse neighboring IELTS theme dossiers"
        >
          {prevDossier ? (
            <Link
              href={`/ielts/dossiers/${prevDossier.id}`}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Previous: {prevDossier.title}</span>
            </Link>
          ) : (
            <Link href="/ielts" className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>All IELTS Units</span>
            </Link>
          )}
          {nextDossier ? (
            <Link
              href={`/ielts/dossiers/${nextDossier.id}`}
              className="btn btn-primary btn-sm"
            >
              <span>Next: {nextDossier.title}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      </section>
    </div>
  );
}
