'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type { OetSpecialtyDossierSlot } from '@/types/oet';

interface DossierNavRef {
  id: string;
  title: string;
}

interface OetDossierPageClientProps {
  dossier: OetSpecialtyDossierSlot;
  totalDossiers: number;
  prevDossier: DossierNavRef | null;
  nextDossier: DossierNavRef | null;
}

export function OetDossierPageClient({
  dossier,
  totalDossiers,
  prevDossier,
  nextDossier,
}: OetDossierPageClientProps) {
  const [activeTab, setActiveTab] = useState<'pairs' | 'quiz'>('pairs');
  const [search, setSearch] = useState('');
  const [quickAnswer, setQuickAnswer] = useState<string | null>(null);
  const [pairQuizAnswers, setPairQuizAnswers] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    return () => {
      stopSpeechPlayback();
    };
  }, []);

  const allPairs = useMemo(
    () =>
      dossier.pairs && dossier.pairs.length > 0
        ? dossier.pairs
        : dossier.previewPairs,
    [dossier]
  );

  const filteredPairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allPairs;
    return allPairs.filter(
      (pair) =>
        pair.biomedicalTerm.toLowerCase().includes(q) ||
        pair.patientLayPhrase.toLowerCase().includes(q) ||
        pair.gradedModalFrame.toLowerCase().includes(q)
    );
  }, [allPairs, search]);

  const generatedPairQuizzes = useMemo(() => {
    return allPairs.slice(0, 4).map((pair, idx) => {
      const distractor1 = allPairs[(idx + 3) % allPairs.length]!;
      const distractor2 = allPairs[(idx + 6) % allPairs.length]!;
      const rawOpts = [
        pair.patientLayPhrase,
        distractor1.patientLayPhrase,
        distractor2.patientLayPhrase,
      ];
      const rot = idx % 3;
      const options = [
        rawOpts[rot % 3]!,
        rawOpts[(rot + 1) % 3]!,
        rawOpts[(rot + 2) % 3]!,
      ];
      return {
        id: `quiz-${pair.id}`,
        biomedicalTerm: pair.biomedicalTerm,
        correctAnswer: pair.patientLayPhrase,
        options,
        gradedModalFrame: pair.gradedModalFrame,
      };
    });
  }, [allPairs]);

  return (
    <div className="oet-dossier-page-shell">
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/oet" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Back to OET Healthcare Studio</span>
          </Link>
        </div>
        <span className="badge badge-gold mono">
          Dossier {dossier.orderIndex} of {totalDossiers} · {allPairs.length}{' '}
          Lay Pairs
        </span>
      </div>

      <header className="oet-dossier-page-hero">
        <div className="oet-dossier-page-head-row">
          <SpeakUpCoachAvatar size={44} variant="natural" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="oet-module-eyebrow" style={{ marginBottom: '4px' }}>
              <span className="oet-module-code-pill">
                Clinical Biomedical-to-Lay Dossier
              </span>
            </div>
            <h1 className="lesson-stage-heading">{dossier.specialtyTitle}</h1>
            <p className="oet-module-subtitle">{dossier.clinicalScope}</p>
          </div>
        </div>

        <div className="oet-pharma-safety-banner">
          <div className="oet-module-eyebrow">
            <ShieldCheck size={15} aria-hidden="true" />
            <strong>Specialty Pharmacology &amp; SI Safety Rule</strong>
          </div>
          <p>{dossier.pharmacologySafetyRule}</p>
        </div>

        <div
          className="oet-dossier-modal-tabs"
          role="tablist"
          aria-label="Clinical dossier view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pairs'}
            className={`oet-sim-tab-btn${activeTab === 'pairs' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('pairs')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>All {allPairs.length} Lay-Register Pairs</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            className={`oet-sim-tab-btn${activeTab === 'quiz' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('quiz')}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Practice Lay-Translation Quiz</span>
          </button>
        </div>
      </header>

      <section className="oet-stage-panel" aria-label="Specialty Dossier Content">
        {activeTab === 'pairs' ? (
          <div className="oet-dossier-pair-list">
            <div className="oet-checker-head">
              <h2 className="oet-checker-title">
                Patient-Friendly Lay Translations &amp; Collaborative Frames
              </h2>
              <span className="oet-scope-pill mono">
                Showing {filteredPairs.length} of {allPairs.length}
              </span>
            </div>

            <div className="oet-dossier-search-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="oet-dossier-search-input"
                aria-label="Filter clinical terms in this dossier"
                placeholder="Filter terms (e.g., hypertension, spacer, insulin)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {filteredPairs.length === 0 ? (
              <p className="oet-module-subtitle">
                No matching clinical terms found. Clear the search box to inspect
                all {allPairs.length} pairs.
              </p>
            ) : (
              filteredPairs.map((pair) => (
                <article key={pair.id} className="oet-dossier-pair-card">
                  <div className="oet-dossier-term-row">
                    <span className="oet-biomed-badge">
                      Avoid Jargon: {pair.biomedicalTerm}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() =>
                        speakEnglishText(
                          `${pair.patientLayPhrase}. ${pair.gradedModalFrame}`,
                          0.95,
                          pair.speakerGender === 'female' ? 'diana' : 'daniel'
                        )
                      }
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Listen</span>
                    </button>
                  </div>
                  <div className="oet-lay-translation">
                    Patient Lay English: {pair.patientLayPhrase}
                  </div>
                  <blockquote className="oet-modal-frame-quote">
                    {pair.gradedModalFrame}
                  </blockquote>
                </article>
              ))
            )}
          </div>
        ) : (
          <div className="oet-dossier-quiz-stack">
            <h2 className="oet-checker-title">
              Specialty Clinical Scenario &amp; Lay-Match Checks
            </h2>

            <div className="oet-dossier-pair-card">
              <div className="oet-module-eyebrow">
                <span className="oet-module-code-pill">SCENARIO CHECK</span>
              </div>
              <p className="oet-vault-question-text">
                {dossier.quickQuizCheck.question}
              </p>
              <div className="oet-vault-options-grid">
                {dossier.quickQuizCheck.options.map((opt) => {
                  const picked = quickAnswer === opt;
                  const isRight =
                    quickAnswer !== null &&
                    opt === dossier.quickQuizCheck.correctAnswer;
                  const isWrong =
                    picked && opt !== dossier.quickQuizCheck.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`oet-vault-option-btn${picked ? ' is-selected' : ''}${isRight ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
                      onClick={() => setQuickAnswer(opt)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quickAnswer ? (
                <div
                  className={`oet-item-review-note${quickAnswer === dossier.quickQuizCheck.correctAnswer ? ' is-pass' : ' is-miss'}`}
                >
                  <strong>
                    {quickAnswer === dossier.quickQuizCheck.correctAnswer
                      ? 'Grade B+ Clinical Match ✓'
                      : 'Review Recommended:'}
                  </strong>{' '}
                  {dossier.quickQuizCheck.explanation}
                </div>
              ) : null}
            </div>

            {generatedPairQuizzes.map((q, qIdx) => {
              const chosen = pairQuizAnswers[q.id] ?? null;
              return (
                <div key={q.id} className="oet-dossier-pair-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-scope-pill mono">
                      LAY MATCH {qIdx + 1}/4
                    </span>
                    <span className="oet-biomed-badge">{q.biomedicalTerm}</span>
                  </div>
                  <p className="oet-vault-question-text">
                    Choose the clearest patient-friendly translation for{' '}
                    <strong>{q.biomedicalTerm}</strong>:
                  </p>
                  <div className="oet-vault-options-grid">
                    {q.options.map((opt) => {
                      const picked = chosen === opt;
                      const isRight =
                        chosen !== null && opt === q.correctAnswer;
                      const isWrong = picked && opt !== q.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`oet-vault-option-btn${picked ? ' is-selected' : ''}${isRight ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
                          onClick={() =>
                            setPairQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt,
                            }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {chosen ? (
                    <div
                      className={`oet-item-review-note${chosen === q.correctAnswer ? ' is-pass' : ' is-miss'}`}
                    >
                      <strong>
                        {chosen === q.correctAnswer
                          ? 'Correct ✓'
                          : `Model Lay Phrase: ${q.correctAnswer}`}
                      </strong>{' '}
                      — Collaborative frame: “{q.gradedModalFrame}”
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        <nav
          className="oet-dossier-page-nav"
          aria-label="Browse neighboring specialty dossiers"
        >
          {prevDossier ? (
            <Link
              href={`/oet/dossiers/${prevDossier.id}`}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Previous: {prevDossier.title}</span>
            </Link>
          ) : (
            <Link href="/oet" className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>All OET Clinical Units</span>
            </Link>
          )}
          {nextDossier ? (
            <Link
              href={`/oet/dossiers/${nextDossier.id}`}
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
