'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  PenTool,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  dispatchUrduSupportUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { submitOlevelDossierForgeAction } from '@/lib/olevel/actions';
import { evaluateOlevelDossierForgeAttempt } from '@/lib/olevel/dossier-evaluator';
import { OLEVEL_ERROR_GENOME_FAMILIES } from '@/lib/olevel/mark-scheme-math';
import { permuteOlevelMcqOptions } from '@/lib/olevel/recall-scheduler';
import { updateUrduSupportAction } from '@/lib/progress/actions';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type {
  OlevelDossierForgeEvaluation,
  OlevelErrorGenomeId,
  OlevelGenreDossierItem,
} from '@/types/olevel';

interface DossierNavRef {
  id: string;
  title: string;
}

interface OlevelDossierPageClientProps {
  dossier: OlevelGenreDossierItem;
  totalDossiers: number;
  prevDossier: DossierNavRef | null;
  nextDossier: DossierNavRef | null;
  initialUrduSupport?: boolean;
  initialForgeMastered?: boolean;
}

const HABIT_LABEL_BY_ID: Record<OlevelErrorGenomeId, string> =
  Object.fromEntries(
    OLEVEL_ERROR_GENOME_FAMILIES.map((f) => [
      f.id,
      f.title.replace(/\s*\([^)]*\)/g, '').trim(),
    ])
  ) as Record<OlevelErrorGenomeId, string>;

export function OlevelDossierPageClient({
  dossier,
  totalDossiers,
  prevDossier,
  nextDossier,
  initialUrduSupport = false,
  initialForgeMastered = false,
}: OlevelDossierPageClientProps) {
  const [activeTab, setActiveTab] = useState<'pairs' | 'forge' | 'quiz'>(
    'pairs'
  );
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [forgeMastered, setForgeMastered] = useState(initialForgeMastered);
  const [forgeSaving, setForgeSaving] = useState(false);
  const [forgeVaultNotice, setForgeVaultNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [forgeDraft, setForgeDraft] = useState('');
  const [forgeEval, setForgeEval] =
    useState<OlevelDossierForgeEvaluation | null>(null);
  const [showForgeModel, setShowForgeModel] = useState(false);
  const [quizPick, setQuizPick] = useState('');

  useEffect(() => {
    const unsubUrdu = subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
    return () => {
      unsubUrdu();
      stopSpeechPlayback();
    };
  }, []);

  function handleToggleUrduSupport() {
    const next = !urduSupport;
    setUrduSupport(next);
    dispatchUrduSupportUpdate(next);
    void updateUrduSupportAction({ enabled: next });
  }

  async function handleAuditForge() {
    if (!dossier.activeForge || forgeDraft.trim().length < 10) return;
    const localEval = evaluateOlevelDossierForgeAttempt(
      dossier.activeForge,
      forgeDraft
    );
    setForgeEval(localEval);
    setForgeVaultNotice(null);
    setForgeSaving(true);
    try {
      const res = await submitOlevelDossierForgeAction({
        dossierId: dossier.id,
        forgeDraft,
      });
      if (res.evaluation) {
        setForgeEval(res.evaluation);
      }
      if (res.ok && res.forgeMastered) {
        setForgeMastered(true);
        setForgeVaultNotice(null);
      } else if (res.ok && res.queuedToRecallVault) {
        setForgeVaultNotice(
          'Added to your 1d Error-Genome Recall Vault for spaced practice'
        );
      }
    } finally {
      setForgeSaving(false);
    }
  }

  const allPairs = useMemo(() => dossier.fullPairs ?? [], [dossier]);
  const permutedQuizOptions = useMemo(
    () =>
      dossier.quickQuizCheck
        ? permuteOlevelMcqOptions(
            dossier.quickQuizCheck.options,
            `${dossier.id}:quiz`
          )
        : [],
    [dossier]
  );

  const filteredPairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allPairs;
    return allPairs.filter(
      (p) =>
        p.weakLine.toLowerCase().includes(q) ||
        p.aStarUpgrade.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q)
    );
  }, [allPairs, search]);

  return (
    <div className="olevel-dossier-page-shell">
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/olevel" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Back to O-Level &amp; Board Studio</span>
          </Link>
        </div>
        <div className="olevel-module-eyebrow">
          <button
            type="button"
            className={`olevel-urdu-toggle-btn${urduSupport ? ' is-on' : ''}`}
            aria-pressed={urduSupport}
            onClick={handleToggleUrduSupport}
          >
            <span>Urdu Glosses: {urduSupport ? 'ON' : 'OFF'}</span>
          </button>
          <span className="badge badge-gold mono">
            Dossier {dossier.orderIndex} of {totalDossiers} · {allPairs.length}{' '}
            Audio Pairs
          </span>
        </div>
      </div>

      <header className="olevel-dossier-page-hero">
        <div className="olevel-dossier-page-head-row">
          <SpeakUpCoachAvatar size={44} variant="natural" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="olevel-module-eyebrow" style={{ marginBottom: '4px' }}>
              <span className="olevel-policy-chip is-gold">
                {dossier.categoryLabel}
              </span>
              {forgeMastered ? (
                <span className="olevel-forge-mastered-pill">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>Forge Mastered ✓</span>
                </span>
              ) : null}
            </div>
            <h1 className="lesson-stage-heading">{dossier.title}</h1>
            <p className="olevel-card-summary" style={{ color: '#334155' }}>
              {dossier.summary}
            </p>
          </div>
        </div>

        <div className="olevel-shift-box">
          <span className="olevel-box-label">Examiner Mark-Scheme Rule</span>
          <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
            {dossier.keyExaminerRule}
          </p>
        </div>

        {urduSupport && dossier.urduConceptGloss ? (
          <UrduGloss text={dossier.urduConceptGloss} />
        ) : null}

        <div className="olevel-dossier-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pairs'}
            className={`olevel-dossier-tab${activeTab === 'pairs' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('pairs')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>{allPairs.length} Audio Pairs</span>
          </button>
          {dossier.activeForge ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'forge'}
              className={`olevel-dossier-tab${activeTab === 'forge' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('forge')}
            >
              <PenTool size={14} aria-hidden="true" />
              <span>Active Sentence Forge</span>
            </button>
          ) : null}
          {dossier.quickQuizCheck ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quiz'}
              className={`olevel-dossier-tab${activeTab === 'quiz' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('quiz')}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Examiner Check</span>
            </button>
          ) : null}
        </div>
      </header>

      <section className="olevel-stage-panel" aria-label="Genre Dossier Workspace">
        {activeTab === 'pairs' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="olevel-guided-path-row">
              <h2 className="olevel-stage-heading">
                Weak C/D Candidate Habit vs. A* / A1 Upgrade Pairs
              </h2>
              <span className="olevel-policy-chip mono">
                Showing {filteredPairs.length} of {allPairs.length}
              </span>
            </div>

            <input
              type="search"
              className="olevel-sim-input"
              aria-label="Filter weak-to-A* pairs in this dossier"
              placeholder="Search words, techniques, or upgrades..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {filteredPairs.length === 0 ? (
              <p className="olevel-card-summary">
                No matching pairs found. Clear the filter to inspect all{' '}
                {allPairs.length} audio pairs.
              </p>
            ) : (
              filteredPairs.map((pair, idx) => (
                <article key={pair.id} className="olevel-contrast-grid">
                  <div className="olevel-trap-box">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-box-label">
                        Pair {idx + 1} · Weak C/D Line
                      </span>
                      <span className="olevel-policy-chip">
                        {HABIT_LABEL_BY_ID[pair.errorGenomeId] ?? 'Exam Focus'}
                      </span>
                    </div>
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#7F1D1D' }}
                    >
                      {pair.weakLine}
                    </p>
                  </div>
                  <div className="olevel-shift-box">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-box-label">A* / A1 Upgrade</span>
                      <span className="olevel-policy-chip">
                        {pair.voiceGender === 'female'
                          ? 'Female Voice'
                          : 'Male Voice'}
                      </span>
                    </div>
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#064E3B' }}
                    >
                      {pair.aStarUpgrade}
                    </p>
                    <p className="olevel-card-summary">
                      {pair.note} · <em>{pair.followUpAnchorLine}</em>
                    </p>
                    <div>
                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          speakEnglishText(
                            pair.aStarUpgrade,
                            0.95,
                            pair.voiceGender === 'female' ? 'diana' : 'daniel'
                          )
                        }
                      >
                        <Volume2 size={14} aria-hidden="true" />
                        <span>Hear A* Upgrade</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        ) : null}

        {activeTab === 'forge' && dossier.activeForge ? (
          <div className="olevel-forge-box">
            <div className="olevel-guided-path-row">
              <h2 className="olevel-stage-heading">Active Sentence Forge</h2>
              {forgeMastered ? (
                <span className="olevel-forge-mastered-pill">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>Forge Mastered ✓</span>
                </span>
              ) : null}
            </div>
            <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
              {dossier.activeForge.scenarioContext}
            </p>
            <div className="olevel-trap-box">
              <span className="olevel-box-label">
                Flawed Band C/D Draft to Rewrite
              </span>
              <p className="olevel-card-summary" style={{ color: '#7F1D1D' }}>
                {dossier.activeForge.flawedDraftLine}
              </p>
            </div>
            <label
              htmlFor="olevel-dossier-forge-input"
              className="olevel-box-label"
            >
              Your Upgraded A* / Band 5 Sentence
            </label>
            <textarea
              id="olevel-dossier-forge-input"
              className="olevel-script-textarea"
              style={{ minHeight: '110px' }}
              placeholder="Rewrite the flawed sentence cleanly using the examiner rule..."
              value={forgeDraft}
              onChange={(e) => {
                setForgeDraft(e.target.value);
                if (forgeEval) setForgeEval(null);
              }}
            />
            <p className="olevel-card-summary">
              <strong>Tip:</strong> {dossier.activeForge.coachingTip}
            </p>

            {forgeEval ? (
              <div
                className={`olevel-verdict-banner${forgeEval.passed ? '' : ' is-gap'}`}
                role="status"
              >
                <div className="olevel-verdict-head">
                  <span>
                    {forgeEval.passed
                      ? 'Active Forge Passed ✓'
                      : 'Needs Refinement'}
                  </span>
                  <span className="mono">
                    {forgeEval.matchedConcepts.length}/
                    {dossier.activeForge.requiredConcepts.length} concepts
                  </span>
                </div>
                <p
                  className="olevel-card-summary"
                  style={{ color: 'inherit' }}
                >
                  {forgeEval.feedback}
                </p>
                {forgeVaultNotice ? (
                  <p className="olevel-examiner-coaching-note">
                    {forgeVaultNotice}
                  </p>
                ) : null}
              </div>
            ) : null}

            {showForgeModel && forgeEval ? (
              <div className="olevel-shift-box">
                <div className="olevel-guided-path-row">
                  <span className="olevel-box-label">A* Reference Upgrade</span>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() =>
                      speakEnglishText(
                        dossier.activeForge!.modelUpgradeLine,
                        0.95
                      )
                    }
                  >
                    <Volume2 size={13} aria-hidden="true" />
                    <span>Hear Model</span>
                  </button>
                </div>
                <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                  {dossier.activeForge.modelUpgradeLine}
                </p>
              </div>
            ) : null}

            <div className="olevel-card-footer">
              <div className="olevel-module-eyebrow">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!forgeEval}
                  onClick={() => setShowForgeModel((prev) => !prev)}
                >
                  <span>
                    {showForgeModel && forgeEval
                      ? 'Hide A* Model'
                      : 'Reveal A* Model'}
                  </span>
                </button>
                {!forgeEval ? (
                  <span className="olevel-model-lock-note">
                    Audit your own rewrite first to unlock the A* model
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={forgeDraft.trim().length < 10 || forgeSaving}
                onClick={() => void handleAuditForge()}
              >
                <span>{forgeSaving ? 'Saving Audit...' : 'Audit My Rewrite'}</span>
              </button>
            </div>
          </div>
        ) : null}

        {activeTab === 'quiz' && dossier.quickQuizCheck ? (
          <div className="olevel-stimulus-card">
            <h2 className="olevel-stage-heading">
              3-Option Examiner Tactical Check
            </h2>
            <div className="olevel-card-title">
              {dossier.quickQuizCheck.question}
            </div>
            {permutedQuizOptions.map((opt) => {
              const isPicked = quizPick === opt;
              const isRight = opt === dossier.quickQuizCheck!.correctAnswer;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`olevel-option-btn${
                    isPicked ? (isRight ? ' is-correct' : ' is-wrong') : ''
                  }`}
                  onClick={() => setQuizPick(opt)}
                >
                  {opt}
                </button>
              );
            })}
            {quizPick ? (
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {dossier.quickQuizCheck.explanation}
              </p>
            ) : null}
          </div>
        ) : null}

        <nav
          className="olevel-dossier-page-nav"
          aria-label="Browse neighboring exam dossiers"
        >
          {prevDossier ? (
            <Link
              href={`/olevel/dossiers/${prevDossier.id}`}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Previous: {prevDossier.title}</span>
            </Link>
          ) : (
            <Link href="/olevel" className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>All O-Level &amp; Board Units</span>
            </Link>
          )}
          {nextDossier ? (
            <Link
              href={`/olevel/dossiers/${nextDossier.id}`}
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
