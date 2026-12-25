'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type { CareerPhrasebookDossierSlot } from '@/types/career';

interface DossierNavRef {
  id: string;
  title: string;
}

interface CareerDossierPageClientProps {
  dossier: CareerPhrasebookDossierSlot;
  totalDossiers: number;
  prevDossier: DossierNavRef | null;
  nextDossier: DossierNavRef | null;
}

export function CareerDossierPageClient({
  dossier,
  totalDossiers,
  prevDossier,
  nextDossier,
}: CareerDossierPageClientProps) {
  const [activeTab, setActiveTab] = useState<'pairs' | 'quiz'>('pairs');
  const [search, setSearch] = useState('');
  const [quizPick, setQuizPick] = useState('');

  useEffect(() => {
    return () => {
      stopSpeechPlayback();
    };
  }, []);

  const allPairs = useMemo(
    () => dossier.pairs ?? dossier.previewPairs,
    [dossier]
  );

  const filteredPairs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return allPairs;
    return allPairs.filter(
      (p) =>
        p.deferentialOrVagueHabit.toLowerCase().includes(needle) ||
        p.executiveReframe.toLowerCase().includes(needle) ||
        p.followUpAnchorLine.toLowerCase().includes(needle)
    );
  }, [allPairs, search]);

  return (
    <div className="career-dossier-page-shell">
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/career" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Back to Career &amp; Interview Studio</span>
          </Link>
        </div>
        <span className="badge badge-gold mono">
          Dossier {dossier.orderIndex} of {totalDossiers} · {allPairs.length}{' '}
          Audio Pairs
        </span>
      </div>

      <header className="career-dossier-page-hero">
        <div className="career-dossier-page-head-row">
          <SpeakUpCoachAvatar size={44} variant="natural" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="career-eyebrow" style={{ marginBottom: '4px' }}>
              <span className="career-code-pill">
                Executive Role Phrasebook Dossier
              </span>
            </div>
            <h1 className="lesson-stage-heading">{dossier.dossierTitle}</h1>
            <p className="career-subtitle">{dossier.workplaceScope}</p>
          </div>
        </div>

        {dossier.executiveTacticalRule ? (
          <div className="career-shift-box">
            <span className="career-box-label">Executive Tactical Rule</span>
            <p className="career-rule-text">{dossier.executiveTacticalRule}</p>
          </div>
        ) : null}

        <div className="career-pills-row" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pairs'}
            className={`career-pill-btn${activeTab === 'pairs' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('pairs')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>All {allPairs.length} Audio Pairs</span>
          </button>
          {dossier.quickQuizCheck ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quiz'}
              className={`career-pill-btn${activeTab === 'quiz' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('quiz')}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Quick Self-Quiz</span>
            </button>
          ) : null}
        </div>
      </header>

      <section className="career-stage-panel" aria-label="Executive Phrasebook Workspace">
        {activeTab === 'pairs' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="career-gate-header">
              <h2 className="career-stage-heading">
                Deferential Habit vs. Executive Reframe Pairs
              </h2>
              <span className="career-scope-pill mono">
                Showing {filteredPairs.length} of {allPairs.length}
              </span>
            </div>

            <input
              type="search"
              className="career-input"
              aria-label="Filter dossier audio pairs"
              placeholder="Search habits, metrics, or executive reframes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {filteredPairs.length === 0 ? (
              <p className="career-subtitle">
                No matching pairs found. Clear the search bar to inspect all{' '}
                {allPairs.length} audio pairs.
              </p>
            ) : (
              filteredPairs.map((pair, idx) => (
                <article key={pair.id} className="career-pair-card">
                  <div className="career-eyebrow">
                    <span className="career-scope-pill mono">
                      Pair {idx + 1}
                    </span>
                    <span className="career-habit-badge">
                      Avoid: {pair.deferentialOrVagueHabit}
                    </span>
                  </div>
                  <p className="career-reframe-quote">{pair.executiveReframe}</p>
                  <p className="career-card-summary">
                    <strong>Follow-Up Anchor:</strong> {pair.followUpAnchorLine}
                  </p>
                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        speakEnglishText(
                          `${pair.executiveReframe} ${pair.followUpAnchorLine}`,
                          0.95,
                          pair.speakerGender === 'male' ? 'daniel' : 'diana'
                        )
                      }
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Hear Executive Delivery</span>
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        ) : dossier.quickQuizCheck ? (
          <div className="career-check-card">
            <h2 className="career-stage-heading">
              Dossier Application Self-Check
            </h2>
            <p className="career-quote-text">
              {dossier.quickQuizCheck.question}
            </p>
            <div className="career-options-stack">
              {dossier.quickQuizCheck.options.map((opt) => {
                const picked = quizPick === opt;
                const isRight = opt === dossier.quickQuizCheck!.correctAnswer;
                let cls = 'career-option-btn';
                if (quizPick) {
                  if (isRight) cls += ' is-correct';
                  else if (picked) cls += ' is-wrong';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    onClick={() => setQuizPick(opt)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {quizPick ? (
              <div
                className={`career-review-note ${quizPick === dossier.quickQuizCheck.correctAnswer ? 'is-pass' : 'is-miss'}`}
              >
                {dossier.quickQuizCheck.explanation}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav
          className="career-dossier-page-nav"
          aria-label="Browse neighboring phrasebook dossiers"
        >
          {prevDossier ? (
            <Link
              href={`/career/dossiers/${prevDossier.id}`}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Previous: {prevDossier.title}</span>
            </Link>
          ) : (
            <Link href="/career" className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>All Career Units</span>
            </Link>
          )}
          {nextDossier ? (
            <Link
              href={`/career/dossiers/${nextDossier.id}`}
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
