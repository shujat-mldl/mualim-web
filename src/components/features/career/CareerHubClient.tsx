'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FolderKanban,
  Loader2,
  Scale,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  submitCareerDiagnosticIntakeAction,
  updateCareerPreferencesAction,
  upsertCareerStoryVaultCardAction,
} from '@/lib/career/actions';
import {
  buildCareerPrescriptionFromSavedDimensions,
  CAREER_DIAGNOSTIC_QUESTIONS,
  CAREER_DIAGNOSTIC_TIME_LIMIT_SEC,
} from '@/lib/career/diagnostic-intake';
import {
  analyzeCareerTranscriptSignals,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
  CAREER_EMPLOYER_BAR_ORDER,
  CAREER_EMPLOYER_BAR_PROFILES,
  CAREER_STORY_ARCHETYPE_META,
  CAREER_STORY_ARCHETYPE_ORDER,
  computeCareerLessonCompletionPct,
  evaluateCareerHireReadiness,
} from '@/lib/career/rubric-math';
import { analyzeResumeBulletsToStar } from '@/lib/career/story-vault-pitch-evaluator';
import { subscribeUrduSupportUpdate } from '@/lib/events/student-events';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type {
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerDiagnosticDomain,
  CareerDiagnosticEvaluation,
  CareerEmployerBarId,
  CareerHubCatalogData,
  CareerLessonProgressRecord,
  CareerModuleId,
  CareerPhrasebookDossierSlot,
  CareerResumeBulletsAnalysis,
  CareerStoryArchetypeSlot,
  CareerStoryVaultCard,
  CareerStudentPreferences,
  CareerTrackId,
} from '@/types/career';

interface CareerHubClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  catalog: CareerHubCatalogData;
  initialPreferences: CareerStudentPreferences;
  progressByLessonId: Record<string, CareerLessonProgressRecord>;
  initialStoryVault: Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>;
}

const DOMAIN_DISPLAY_LABELS: Record<CareerDiagnosticDomain, string> = {
  hiring_bars_pitch: 'Hiring Bars & Pitch',
  behavioral_ownership: 'Behavioral Ownership',
  async_cold_camera: 'Cold-Camera & Prosody',
  panel_probing: 'Live Panel Probing',
  technical_tradeoffs: 'Technical Trade-Offs',
  workplace_negotiation: 'BLUF & Negotiation',
};

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function CareerHubClient({
  studentFirstName,
  initialUrduSupport,
  catalog,
  initialPreferences,
  progressByLessonId,
  initialStoryVault,
}: CareerHubClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [isSavingPref, startPrefTransition] = useTransition();
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);

  const [selectedTrack, setSelectedTrack] = useState<CareerTrackId>(
    initialPreferences.selectedTrack
  );
  const [targetEmployerBar, setTargetEmployerBar] =
    useState<CareerEmployerBarId>(initialPreferences.targetEmployerBar);

  // Diagnostic intake state
  const [diagnosticCompletedAt, setDiagnosticCompletedAt] = useState<
    string | null
  >(initialPreferences.diagnosticCompletedAt);
  const [savedWeakestDimensions, setSavedWeakestDimensions] = useState<
    string[]
  >(initialPreferences.weakestDimensions);
  const [diagnosticEvaluation, setDiagnosticEvaluation] =
    useState<CareerDiagnosticEvaluation | null>(null);
  const [diagnosticModalOpen, setDiagnosticModalOpen] = useState(false);
  const [diagnosticIndex, setDiagnosticIndex] = useState(0);
  const [diagnosticAnswers, setDiagnosticAnswers] = useState<
    Record<string, string>
  >({});
  const [diagnosticSecondsLeft, setDiagnosticSecondsLeft] = useState(
    CAREER_DIAGNOSTIC_TIME_LIMIT_SEC
  );
  const [isSubmittingDiagnostic, setIsSubmittingDiagnostic] = useState(false);

  // Interactive BARS Simulator & 6-Story Evidence Vault state
  const [workbenchTab, setWorkbenchTab] = useState<'simulator' | 'vault'>(
    'simulator'
  );
  const [simDimensions, setSimDimensions] = useState<CareerBarsDimensionScores>(
    {
      ownership_agency: 4.1,
      structure_concision: 3.9,
      tradeoff_rigor: 3.8,
      impact_quantification: 3.8,
      executive_pragmatics: 4.0,
    }
  );
  const [simPrepMode, setSimPrepMode] = useState<'standard' | 'cold_camera_30s'>(
    'standard'
  );
  const [simUsedTeleprompter, setSimUsedTeleprompter] = useState(false);

  const [storyVault, setStoryVault] =
    useState<Record<CareerStoryArchetypeSlot, CareerStoryVaultCard>>(
      initialStoryVault
    );
  const [activeStorySlot, setActiveStorySlot] =
    useState<CareerStoryArchetypeSlot>('ownership_delivery');
  const [isSavingStory, setIsSavingStory] = useState(false);

  // CV Bullet-to-STAR Gap Analyzer state (Gap H2)
  const [cvAnalyzerOpen, setCvAnalyzerOpen] = useState(false);
  const [cvBulletsInput, setCvBulletsInput] = useState('');
  const [cvAnalysis, setCvAnalysis] =
    useState<CareerResumeBulletsAnalysis | null>(null);

  // Accordion & preview states
  const [expandedModules, setExpandedModules] = useState<
    Record<CareerModuleId, boolean>
  >({
    c1: true,
    c2: false,
    c3: false,
    c4: false,
    c5: false,
    c6: false,
    c7: false,
    c8: false,
  });
  const [expandedFullStageItems, setExpandedFullStageItems] = useState<
    Record<CareerModuleId, boolean>
  >({
    c1: true,
    c2: false,
    c3: false,
    c4: false,
    c5: false,
    c6: false,
    c7: false,
    c8: false,
  });

  // C7 Phrasebook Dossier Spotlight modal
  const [activeDossier, setActiveDossier] =
    useState<CareerPhrasebookDossierSlot | null>(null);
  const [dossierTab, setDossierTab] = useState<'pairs' | 'quiz'>('pairs');
  const [dossierSearch, setDossierSearch] = useState('');
  const [dossierQuizPick, setDossierQuizPick] = useState<string>('');

  useEffect(() => {
    const unsubscribe = subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
    return () => {
      unsubscribe();
      stopSpeechPlayback();
    };
  }, []);

  // Countdown timer inside 10-minute diagnostic modal
  useEffect(() => {
    if (!diagnosticModalOpen || diagnosticEvaluation) return;
    const interval = window.setInterval(() => {
      setDiagnosticSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [diagnosticModalOpen, diagnosticEvaluation]);

  const activeTrackProfile = useMemo(
    () =>
      catalog.tracks.find((t) => t.id === selectedTrack) ?? catalog.tracks[0]!,
    [catalog.tracks, selectedTrack]
  );

  const activeBarProfile = CAREER_EMPLOYER_BAR_PROFILES[targetEmployerBar];

  const masteredLessonCount = useMemo(() => {
    return Object.values(progressByLessonId).filter(
      (rec) => rec.completedStages.length >= 5
    ).length;
  }, [progressByLessonId]);

  const savedStoryCount = useMemo(() => {
    return CAREER_STORY_ARCHETYPE_ORDER.filter((slot) => {
      const card = storyVault[slot];
      return Boolean(
        card &&
          card.storyTitle.trim().length > 0 &&
          card.personalIActions.trim().length > 0
      );
    }).length;
  }, [storyVault]);

  const prescribedLessons = useMemo(() => {
    if (diagnosticEvaluation) {
      return diagnosticEvaluation.prescribedLessons;
    }
    if (diagnosticCompletedAt || savedWeakestDimensions.length > 0) {
      return buildCareerPrescriptionFromSavedDimensions(savedWeakestDimensions);
    }
    return [];
  }, [diagnosticEvaluation, diagnosticCompletedAt, savedWeakestDimensions]);

  const hireReadinessVerdict = useMemo(
    () =>
      evaluateCareerHireReadiness({
        employerBar: targetEmployerBar,
        dimensions: simDimensions,
        prepMode: simPrepMode,
        usedTeleprompterNotes: simUsedTeleprompter,
      }),
    [targetEmployerBar, simDimensions, simPrepMode, simUsedTeleprompter]
  );

  const activeStoryCard = storyVault[activeStorySlot];

  const storySignalAudit = useMemo(() => {
    const combined = [
      activeStoryCard.situationStakes,
      activeStoryCard.personalIActions,
      activeStoryCard.quantifiedMetricResult,
    ]
      .filter(Boolean)
      .join(' ');
    if (!combined.trim()) return null;
    return analyzeCareerTranscriptSignals(combined);
  }, [activeStoryCard]);

  const persistPreferences = useCallback(
    (nextTrack: CareerTrackId, nextBar: CareerEmployerBarId) => {
      setSelectedTrack(nextTrack);
      setTargetEmployerBar(nextBar);
      router.replace(`/career?track=${nextTrack}&bar=${nextBar}`, {
        scroll: false,
      });
      startPrefTransition(async () => {
        const res = await updateCareerPreferencesAction({
          selectedTrack: nextTrack,
          targetEmployerBar: nextBar,
        });
        if (!res.ok && res.error) {
          showToast(res.error, 'warn');
        }
      });
    },
    [router, showToast]
  );

  const handleOpenDiagnosticModal = () => {
    stopSpeechPlayback();
    setDiagnosticEvaluation(null);
    setDiagnosticAnswers({});
    setDiagnosticIndex(0);
    setDiagnosticSecondsLeft(CAREER_DIAGNOSTIC_TIME_LIMIT_SEC);
    setDiagnosticModalOpen(true);
  };

  const handleSubmitDiagnostic = async () => {
    stopSpeechPlayback();
    setIsSubmittingDiagnostic(true);
    try {
      const elapsedSec = Math.max(
        0,
        CAREER_DIAGNOSTIC_TIME_LIMIT_SEC - diagnosticSecondsLeft
      );
      const res = await submitCareerDiagnosticIntakeAction({
        answers: diagnosticAnswers,
        elapsedSec,
      });
      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not save your Career Diagnostic right now.',
          'warn'
        );
        return;
      }
      setDiagnosticCompletedAt(res.diagnosticCompletedAt);
      setSavedWeakestDimensions(res.evaluation.weakestDimensions);
      setDiagnosticEvaluation(res.evaluation);
      showToast(
        `Diagnostic saved: ${res.evaluation.correctCount}/${res.evaluation.totalCount} (${res.evaluation.estimatedBaselineBars.toFixed(2)} BARS).`,
        'success'
      );
    } finally {
      setIsSubmittingDiagnostic(false);
    }
  };

  const handleUpdateStoryField = (
    field: keyof Omit<CareerStoryVaultCard, 'archetypeSlot' | 'updatedAt'>,
    value: string
  ) => {
    setStoryVault((prev) => ({
      ...prev,
      [activeStorySlot]: {
        ...prev[activeStorySlot],
        [field]: value,
      },
    }));
  };

  const handleSaveStoryCard = async () => {
    setIsSavingStory(true);
    try {
      const current = storyVault[activeStorySlot];
      const res = await upsertCareerStoryVaultCardAction({
        archetypeSlot: current.archetypeSlot,
        storyTitle: current.storyTitle,
        situationStakes: current.situationStakes,
        personalIActions: current.personalIActions,
        quantifiedMetricResult: current.quantifiedMetricResult,
        transferableReflection: current.transferableReflection,
      });
      if (!res.ok || !res.card) {
        showToast(res.error ?? 'Unable to save this story card.', 'warn');
        return;
      }
      setStoryVault((prev) => ({
        ...prev,
        [activeStorySlot]: res.card!,
      }));
      showToast('Saved to your Personal 6-Story Evidence Vault.', 'success');
    } finally {
      setIsSavingStory(false);
    }
  };

  const handleAnalyzeCvBullets = () => {
    if (!cvBulletsInput.trim()) {
      showToast('Paste 1 to 5 CV bullet lines to analyze.', 'warn');
      return;
    }
    const analysis = analyzeResumeBulletsToStar(
      cvBulletsInput,
      initialPreferences.experienceTier
    );
    setCvAnalysis(analysis);
  };

  const handleLoadCvDraftIntoSlot = () => {
    if (!cvAnalysis) return;
    setStoryVault((prev) => ({
      ...prev,
      [activeStorySlot]: {
        ...prev[activeStorySlot],
        ...cvAnalysis.suggestedStoryVaultDraft,
      },
    }));
    showToast(
      `Loaded STAR draft into "${CAREER_STORY_ARCHETYPE_META[activeStorySlot].shortTag}". Replace [VERIFY METRIC] with real numbers and click Save Story Card.`,
      'success'
    );
  };

  const allModulesExpanded = useMemo(
    () => catalog.modules.every((m) => expandedModules[m.id]),
    [catalog.modules, expandedModules]
  );

  const toggleAllModules = () => {
    const nextVal = !allModulesExpanded;
    setExpandedModules({
      c1: nextVal,
      c2: nextVal,
      c3: nextVal,
      c4: nextVal,
      c5: nextVal,
      c6: nextVal,
      c7: nextVal,
      c8: nextVal,
    });
  };

  const currentDiagQuestion = CAREER_DIAGNOSTIC_QUESTIONS[diagnosticIndex]!;
  const answeredDiagCount = Object.keys(diagnosticAnswers).length;

  return (
    <div className="career-hub-shell">
      {/* ── Command Hero ── */}
      <section
        className="career-hero-banner"
        data-tour="career-hub-hero"
        aria-label="Career and Interviews Studio Overview"
      >
        <div className="career-hero-top">
          <div className="career-hero-identity">
            <span className="career-gold-crest">
              <Briefcase size={14} aria-hidden="true" />
              Global Career &amp; Interview Mastery · C1–C8
            </span>
            <h1 className="career-hero-title">
              Executive Interview &amp; Workplace Studio, {studentFirstName}
            </h1>
            <p className="career-hero-subtitle">
              Calibrate spoken behavioral ownership, cold-camera HireVue
              delivery, skeptical Bar-Raiser &amp; McKinsey PEI probing, UK NHS
              0–3 values panels, and BLUF remote communication — built on
              structured I-O hiring bars.
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              alignItems: 'flex-end',
            }}
          >
            <Link
              href={`/career/lessons/c1-l1?track=${selectedTrack}`}
              className="btn btn-primary"
              style={{
                background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                color: '#78350F',
                border: '1.5px solid #F59E0B',
                fontWeight: 800,
              }}
            >
              Start Stage 1 Briefing
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <span
              style={{
                fontSize: '12.5px',
                color: 'rgba(236, 253, 245, 0.90)',
                fontWeight: 600,
              }}
            >
              {catalog.authoredSkillLessons} live lessons ·{' '}
              {catalog.totalSkillLessons}-lesson C1–C6 spine + C7/C8
            </span>
          </div>
        </div>

        <div className="career-hero-kpi-row">
          <div className="career-hero-kpi-tile">
            <span className="career-hero-kpi-label">Lessons Mastered</span>
            <span className="career-hero-kpi-value">
              {masteredLessonCount} / {catalog.totalSkillLessons}
            </span>
            <span className="career-hero-kpi-sub">
              {catalog.authoredSkillLessons} / {catalog.totalSkillLessons} live
              lessons across C1–C6 · C7 &amp; C8 100% live
            </span>
          </div>
          <div className="career-hero-kpi-tile">
            <span className="career-hero-kpi-label">Target Employer Bar</span>
            <span className="career-hero-kpi-value">
              {activeBarProfile.usesNhsZeroToThreeScale
                ? `NHS >= ${activeBarProfile.nhsMinPassScore?.toFixed(1)} / 3.0`
                : `BARS >= ${activeBarProfile.targetOverallBars.toFixed(2)} / 5.0`}
            </span>
            <span className="career-hero-kpi-sub">
              {activeBarProfile.shortLabel}
            </span>
          </div>
          <div className="career-hero-kpi-tile">
            <span className="career-hero-kpi-label">
              Active Track &amp; Story Vault
            </span>
            <span className="career-hero-kpi-value">
              {activeTrackProfile.shortLabel}
            </span>
            <span className="career-hero-kpi-sub">
              {savedStoryCount} / 6 Personal Evidence Matrix stories drafted
            </span>
          </div>
        </div>
      </section>

      {/* ── 5-Track & 5 Employer Hiring-Bar Controls ── */}
      <section
        className="career-controls-card"
        data-tour="career-track-controls"
        aria-label="Career Track and Target Employer Bar Controls"
      >
        <div className="career-controls-grid">
          <div className="career-control-block">
            <span className="career-control-label">
              1. Select Your Target Career Track (5 Active Tracks)
            </span>
            <div
              className="career-track-toggle"
              role="group"
              aria-label="Career Track Switcher"
            >
              {catalog.tracks.map((track) => {
                const isActive = track.id === selectedTrack;
                return (
                  <button
                    key={track.id}
                    type="button"
                    className={`career-track-btn${isActive ? ' is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() =>
                      persistPreferences(track.id, targetEmployerBar)
                    }
                  >
                    {track.shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="career-shared-note">
              <Compass size={15} aria-hidden="true" />
              <span>
                <strong>{activeTrackProfile.fullLabel}:</strong>{' '}
                {activeTrackProfile.targetRolesSummary}
              </span>
            </div>
          </div>

          <div className="career-control-block">
            <label
              htmlFor="career-employer-bar-select"
              className="career-control-label"
            >
              2. Target 2026 Employer Hiring Framework
            </label>
            <div className="career-select-wrap">
              <select
                id="career-employer-bar-select"
                className="career-select"
                value={targetEmployerBar}
                onChange={(event) =>
                  persistPreferences(
                    selectedTrack,
                    event.target.value as CareerEmployerBarId
                  )
                }
              >
                {CAREER_EMPLOYER_BAR_ORDER.map((barId) => {
                  const bar = CAREER_EMPLOYER_BAR_PROFILES[barId];
                  return (
                    <option key={barId} value={barId}>
                      {bar.fullName}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="career-pills-row">
              <span className="career-scope-pill">Recommended for track:</span>
              {activeTrackProfile.recommendedEmployerBars.map((recBarId) => {
                const recBar = CAREER_EMPLOYER_BAR_PROFILES[recBarId];
                const isCurrent = recBarId === targetEmployerBar;
                return (
                  <button
                    key={recBarId}
                    type="button"
                    className={`career-chip${isCurrent ? ' is-gold' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => persistPreferences(selectedTrack, recBarId)}
                  >
                    {recBar.shortLabel}
                  </button>
                );
              })}
              {isSavingPref && (
                <span className="career-scope-pill">
                  <Loader2 size={12} className="career-spin" aria-hidden="true" />{' '}
                  Syncing
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="career-bar-summary-strip">
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              <Award size={14} aria-hidden="true" />
              {activeBarProfile.fullName}
            </span>
            <span className="career-chip">
              <Clock size={14} aria-hidden="true" />
              {activeBarProfile.idealTimeWindowLabel}
            </span>
            <span className="career-scope-pill">
              {activeBarProfile.organizationFocus}
            </span>
          </div>
          <p className="career-rule-text">{activeBarProfile.summaryRule}</p>
          <p className="career-subtitle">{activeBarProfile.prepFormatRule}</p>
          {urduSupport && (
            <UrduGloss text="اوپر سے اپنا کیریئر ٹریک اور 2026 ایمپلائر بار منتخب کریں؛ ذیل میں 10 منٹ کے تشخیصی ٹیسٹ سے اپنا ذاتی C1–C8 اسٹڈی پلان حاصل کریں۔" />
          )}
        </div>
      </section>

      {/* ── 10-Minute Cross-Skill Career Diagnostic Intake & Personalized Prescription ── */}
      <section
        className="career-diagnostic-card"
        data-tour="career-diagnostic-intake"
        aria-label="10-Minute Cross-Skill Career Diagnostic Intake"
      >
        <div className="career-checker-head">
          <div>
            <div className="career-eyebrow" style={{ marginBottom: '6px' }}>
              <span className="career-chip is-gold">
                <Sparkles size={13} aria-hidden="true" />
                10-Minute 12-Case Baseline · All 12 Error-Genome Families
              </span>
              {diagnosticCompletedAt && (
                <span className="career-chip">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Diagnostic Completed
                </span>
              )}
            </div>
            <h2 className="career-section-title">
              10-Minute Cross-Skill Career Diagnostic &amp; High-ROI Study Plan
            </h2>
            <p className="career-subtitle">
              Pinpoint your exact interview and workplace blind spots across
              ownership agency, 20/60/20 STAR pacing, HireVue cold-camera
              answers, NHS reflection, trade-off probing, and offer negotiation.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenDiagnosticModal}
          >
            <Target size={16} aria-hidden="true" />
            {diagnosticCompletedAt
              ? 'Retake 10-Min Diagnostic'
              : 'Start 10-Min Career Diagnostic'}
          </button>
        </div>

        {prescribedLessons.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {diagnosticEvaluation && (
              <div className="career-pills-row">
                <span className="career-chip is-gold">
                  Score: {diagnosticEvaluation.correctCount}/
                  {diagnosticEvaluation.totalCount} (
                  {diagnosticEvaluation.accuracyPct}%)
                </span>
                <span className="career-chip">
                  {diagnosticEvaluation.estimatedReadinessLabel}
                </span>
              </div>
            )}

            {savedWeakestDimensions.length > 0 && (
              <div className="career-pills-row">
                <span className="career-scope-pill">Priority repair gaps:</span>
                {savedWeakestDimensions.slice(0, 4).map((dim) => (
                  <span key={dim} className="career-chip is-alert">
                    {dim}
                  </span>
                ))}
              </div>
            )}

            <div className="career-prescription-grid">
              {prescribedLessons.map((item) =>
                item.contentStatus === 'authored' ? (
                  <Link
                    key={item.lessonId}
                    href={`/career/lessons/${item.lessonId}?track=${selectedTrack}`}
                    className="career-prescription-card"
                  >
                    <div>
                      <div className="career-eyebrow">
                        <span className="career-code-pill">
                          Priority #{item.priorityRank} · {item.moduleCode}
                        </span>
                        <span className="career-scope-pill">Live Lesson</span>
                      </div>
                      <div className="career-card-title">
                        {item.lessonTitle}
                      </div>
                      <p className="career-card-summary">{item.reason}</p>
                    </div>
                    <span className="career-prescription-cta">
                      Open Prescribed Lesson
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                ) : (
                  <div
                    key={item.lessonId}
                    className="career-prescription-card"
                    style={{ opacity: 0.92 }}
                  >
                    <div>
                      <div className="career-eyebrow">
                        <span className="career-code-pill">
                          Priority #{item.priorityRank} · {item.moduleCode}
                        </span>
                        <span className="career-scope-pill">Upcoming Wave</span>
                      </div>
                      <div className="career-card-title">
                        {item.lessonTitle}
                      </div>
                      <p className="career-card-summary">{item.reason}</p>
                    </div>
                    <span className="career-scope-pill">
                      Queued on your roadmap
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </section>

      {/* ── Interactive BARS/NHS Simulator & Personal 6-Story Evidence Vault ── */}
      <section
        className="career-checker-card"
        data-tour="career-bar-simulator"
        aria-label="Hiring Committee Readiness Simulator and Personal 6-Story Evidence Matrix"
      >
        <div className="career-checker-head">
          <div>
            <h2 className="career-section-title">
              Hiring-Bar Readiness Simulator &amp; 6-Story Evidence Vault
            </h2>
            <p className="career-subtitle">
              Test live BARS 1.0–5.0 or NHS 0–3 scores against non-compensatory
              Bar-Raiser vetoes, or draft your 6 reusable personal STAR stories
              with live &quot;I&quot;-to-&quot;We&quot; Agency Ratio checks.
            </p>
          </div>
          <div className="career-track-toggle" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={workbenchTab === 'simulator'}
              className={`career-track-btn${workbenchTab === 'simulator' ? ' is-active' : ''}`}
              onClick={() => setWorkbenchTab('simulator')}
            >
              <Scale size={15} aria-hidden="true" />
              BARS &amp; NHS Simulator
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workbenchTab === 'vault'}
              className={`career-track-btn${workbenchTab === 'vault' ? ' is-active' : ''}`}
              onClick={() => setWorkbenchTab('vault')}
            >
              <FolderKanban size={15} aria-hidden="true" />
              6-Story Evidence Vault ({savedStoryCount}/6)
            </button>
          </div>
        </div>

        {workbenchTab === 'simulator' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="career-sliders-grid">
              {CAREER_BARS_DIMENSION_KEYS.map((dimKey: CareerBarsDimensionId) => {
                const val = simDimensions[dimKey];
                const floor = activeBarProfile.mandatoryFloors[dimKey];
                return (
                  <div key={dimKey} className="career-slider-box">
                    <label htmlFor={`career-sim-${dimKey}`}>
                      {CAREER_BARS_DIMENSION_LABELS[dimKey]}
                    </label>
                    <input
                      id={`career-sim-${dimKey}`}
                      type="range"
                      min={1}
                      max={5}
                      step={0.1}
                      value={val}
                      className="career-range-input"
                      onChange={(event) => {
                        const parsed = Number.parseFloat(event.target.value);
                        setSimDimensions((prev) => ({
                          ...prev,
                          [dimKey]: Number.isFinite(parsed) ? parsed : 3.5,
                        }));
                      }}
                    />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        color:
                          floor !== undefined && val < floor
                            ? '#991B1B'
                            : '#065F46',
                      }}
                    >
                      <span>{val.toFixed(1)} / 5.0</span>
                      {floor !== undefined && (
                        <span>Floor {floor.toFixed(1)}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="career-pills-row">
              <button
                type="button"
                className={`career-track-btn${simPrepMode === 'standard' ? ' is-active' : ''}`}
                onClick={() => setSimPrepMode('standard')}
              >
                Live Panel Mode
              </button>
              <button
                type="button"
                className={`career-track-btn${simPrepMode === 'cold_camera_30s' ? ' is-active' : ''}`}
                onClick={() => setSimPrepMode('cold_camera_30s')}
              >
                HireVue 30s Cold-Camera Mode
              </button>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#1E293B',
                  cursor: 'pointer',
                  padding: '6px 10px',
                }}
              >
                <input
                  type="checkbox"
                  checked={simUsedTeleprompter}
                  onChange={(event) =>
                    setSimUsedTeleprompter(event.target.checked)
                  }
                />
                Read verbatim from screen notes / teleprompter (-0.35 BARS risk)
              </label>
            </div>

            <div
              className={`career-verdict-banner${hireReadinessVerdict.passed ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                {hireReadinessVerdict.passed ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <ShieldAlert size={18} aria-hidden="true" />
                )}
                <span>{hireReadinessVerdict.headline}</span>
                <span className="career-chip is-gold">
                  Weighted BARS: {hireReadinessVerdict.overallBars.toFixed(2)} /
                  5.00
                </span>
                {hireReadinessVerdict.nhsEquivalentOutOf3 !== null && (
                  <span className="career-chip">
                    NHS Equivalent:{' '}
                    {hireReadinessVerdict.nhsEquivalentOutOf3.toFixed(2)} / 3.00
                  </span>
                )}
              </div>
              {hireReadinessVerdict.reasons.length > 0 && (
                <ul className="career-verdict-reasons">
                  {hireReadinessVerdict.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
              <div
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  marginTop: '2px',
                }}
              >
                Next High-ROI Move: {hireReadinessVerdict.upgradeActions[0]}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              className="career-story-tabs"
              role="tablist"
              aria-label="Six Core Story Archetypes"
            >
              {CAREER_STORY_ARCHETYPE_ORDER.map((slot) => {
                const meta = CAREER_STORY_ARCHETYPE_META[slot];
                const isSelected = slot === activeStorySlot;
                const hasContent =
                  storyVault[slot].storyTitle.trim().length > 0;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`career-track-btn${isSelected ? ' is-active' : ''}`}
                    onClick={() => setActiveStorySlot(slot)}
                  >
                    {meta.shortTag}
                    {hasContent && <CheckCircle2 size={13} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="career-shared-note">
              <BookOpen size={15} aria-hidden="true" />
              <span>
                <strong>
                  {CAREER_STORY_ARCHETYPE_META[activeStorySlot].label}:
                </strong>{' '}
                Maps directly to{' '}
                {CAREER_STORY_ARCHETYPE_META[activeStorySlot].interviewAngles}.
              </span>
            </div>

            {/* ── CV Bullet-to-STAR Gap Analyzer Drawer (Gap H2) ── */}
            <div className="career-cv-analyzer-card">
              <div className="career-checker-head">
                <div>
                  <div className="career-eyebrow">
                    <span className="career-chip is-gold">
                      <Sparkles size={12} aria-hidden="true" />
                      CV Bullet-to-STAR Gap Analyzer
                    </span>
                    {cvAnalysis && (
                      <span
                        className={`career-chip${cvAnalysis.readinessScorePct >= 75 ? '' : ' is-alert'}`}
                      >
                        STAR Readiness: {cvAnalysis.readinessScorePct}%
                      </span>
                    )}
                  </div>
                  <p className="career-subtitle">
                    Paste 1–5 raw resume lines to catch passive duty-listing and
                    missing baseline/denominator metrics, then load a
                    zero-fabrication STAR draft straight into your active slot.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={cvAnalyzerOpen}
                  onClick={() => setCvAnalyzerOpen((open) => !open)}
                >
                  {cvAnalyzerOpen ? 'Hide CV Analyzer' : 'Open CV Analyzer'}
                </button>
              </div>

              {cvAnalyzerOpen && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div className="career-field-stack">
                    <label htmlFor="career-cv-bullets-input">
                      Paste 1–5 CV / Resume Bullets (One Per Line · Zero PII
                      Needed)
                    </label>
                    <textarea
                      id="career-cv-bullets-input"
                      className="career-textarea"
                      autoComplete="off"
                      rows={4}
                      placeholder={
                        '- Responsible for backend APIs\n- Redesigned checkout worker pool, cutting p99 latency from 840ms to 190ms across 1.2M daily requests'
                      }
                      value={cvBulletsInput}
                      onChange={(event) => setCvBulletsInput(event.target.value)}
                    />
                  </div>
                  <div className="career-pills-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleAnalyzeCvBullets}
                    >
                      Analyze CV Bullets
                    </button>
                    {cvAnalysis && cvAnalysis.bullets.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleLoadCvDraftIntoSlot}
                      >
                        Load Draft Into Selected Story Slot (
                        {CAREER_STORY_ARCHETYPE_META[activeStorySlot].shortTag})
                      </button>
                    )}
                  </div>

                  {cvAnalysis && cvAnalysis.bullets.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {cvAnalysis.bullets.map((item, idx) => (
                        <div
                          key={`${idx}-${item.rawBullet.slice(0, 24)}`}
                          className="career-cv-bullet-row"
                        >
                          <div className="career-pills-row">
                            <span className="career-code-pill">
                              Bullet {idx + 1} · {item.bulletScorePct}%
                            </span>
                            {item.hasStrongActionVerb && (
                              <span className="career-chip">
                                Strong Action Verb
                              </span>
                            )}
                            {item.hasAnchoredMetric && (
                              <span className="career-chip">
                                Anchored Metric
                              </span>
                            )}
                            {item.defectBadges.map((badge) => (
                              <span key={badge} className="career-chip is-alert">
                                {badge}
                              </span>
                            ))}
                          </div>
                          <p className="career-rule-text">{item.rawBullet}</p>
                          <p className="career-card-summary">
                            {item.coachingTip}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="career-story-form-grid">
              <div className="career-field-stack is-full">
                <label htmlFor="career-story-title">
                  Story Headline (Short Memory Cue)
                </label>
                <input
                  id="career-story-title"
                  type="text"
                  className="career-input"
                  placeholder="e.g., Cut checkout API timeout spikes by 38% before Eid peak traffic"
                  value={activeStoryCard.storyTitle}
                  onChange={(event) =>
                    handleUpdateStoryField('storyTitle', event.target.value)
                  }
                />
              </div>

              <div className="career-field-stack">
                <label htmlFor="career-story-situation">
                  Situation &amp; Stakes (Keep &lt;= 20% / 2 Sentences)
                </label>
                <textarea
                  id="career-story-situation"
                  className="career-textarea"
                  placeholder="When, what was at stake, and what constraint made it hard?"
                  value={activeStoryCard.situationStakes}
                  onChange={(event) =>
                    handleUpdateStoryField(
                      'situationStakes',
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="career-field-stack">
                <label htmlFor="career-story-actions">
                  Personal &quot;I&quot; Actions &amp; Trade-Offs (60% Core)
                </label>
                <textarea
                  id="career-story-actions"
                  className="career-textarea"
                  placeholder="Use crisp 'I' verbs: I audited..., I rejected Option B because..., I implemented..."
                  value={activeStoryCard.personalIActions}
                  onChange={(event) =>
                    handleUpdateStoryField(
                      'personalIActions',
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="career-field-stack">
                <label htmlFor="career-story-result">
                  Quantified Metric Result (Baseline -&gt; After)
                </label>
                <textarea
                  id="career-story-result"
                  className="career-textarea"
                  placeholder="e.g., Reduced p99 latency from 4.2s to 0.9s across 40,000 daily orders."
                  value={activeStoryCard.quantifiedMetricResult}
                  onChange={(event) =>
                    handleUpdateStoryField(
                      'quantifiedMetricResult',
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="career-field-stack">
                <label htmlFor="career-story-reflection">
                  Transferable Reflection (STARR / Growth)
                </label>
                <textarea
                  id="career-story-reflection"
                  className="career-textarea"
                  placeholder="What durable habit or safeguard did you change afterward?"
                  value={activeStoryCard.transferableReflection}
                  onChange={(event) =>
                    handleUpdateStoryField(
                      'transferableReflection',
                      event.target.value
                    )
                  }
                />
              </div>
            </div>

            {storySignalAudit && (
              <div className="career-bar-summary-strip">
                <div className="career-pills-row">
                  <span
                    className={`career-chip${storySignalAudit.hasCollectiveWeMasking ? ' is-alert' : ''}`}
                  >
                    &quot;I&quot; vs &quot;We&quot; Agency Ratio:{' '}
                    {storySignalAudit.agencyRatio.toFixed(2)} (
                    {storySignalAudit.firstPersonSingularCount} I /{' '}
                    {storySignalAudit.collectiveWeCount} We)
                  </span>
                  <span
                    className={`career-chip${storySignalAudit.missingQuantifiedResult ? ' is-alert' : ''}`}
                  >
                    Quantified Metrics:{' '}
                    {storySignalAudit.quantifiedMetricMatches.length > 0
                      ? storySignalAudit.quantifiedMetricMatches
                          .slice(0, 3)
                          .join(', ')
                      : 'None detected yet'}
                  </span>
                  <span className="career-scope-pill">
                    {storySignalAudit.wordCount} words
                  </span>
                </div>
                {storySignalAudit.coachingFlags.length > 0 ? (
                  <ul className="career-verdict-reasons">
                    {storySignalAudit.coachingFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="career-rule-text">
                    Clean executive signal — crisp personal ownership and
                    verifiable impact with zero deferential or passive flags.
                  </p>
                )}
              </div>
            )}

            <div className="career-footer-nav">
              <span className="career-scope-pill">
                {activeStoryCard.updatedAt
                  ? `Last saved: ${new Date(activeStoryCard.updatedAt).toLocaleDateString()}`
                  : 'Not saved yet'}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isSavingStory}
                onClick={handleSaveStoryCard}
              >
                {isSavingStory ? (
                  <>
                    <Loader2 size={15} className="career-spin" aria-hidden="true" />
                    Saving Story Card...
                  </>
                ) : (
                  'Save Story Card'
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ── C1–C8 Full Career Curriculum Accordion ── */}
      <section
        className="career-modules-stack"
        data-tour="career-modules-list"
        aria-label="C1 to C8 Career and Interviews Curriculum"
      >
        <div className="career-modules-toolbar">
          <div>
            <h2 className="career-section-title">
              C1–C8 Global Career &amp; Interview Curriculum
            </h2>
            <p className="career-subtitle">
              40 structured skill lessons across 6 stages, 12 C7 Executive Role
              Phrasebook Dossiers, and 6 C8 Hiring Loop Arena simulations.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleAllModules}
          >
            {allModulesExpanded ? 'Collapse All Stages' : 'Expand All Stages'}
          </button>
        </div>

        {catalog.modules.map((mod) => {
          const isOpen = expandedModules[mod.id];
          const showAllItems = expandedFullStageItems[mod.id];
          const itemCount =
            mod.lessons?.length ??
            mod.phrasebookDossiers?.length ??
            mod.arenaSlots?.length ??
            0;
          const authoredCount = mod.lessons
            ? mod.lessons.filter((l) => l.contentStatus === 'authored').length
            : mod.phrasebookDossiers
              ? mod.phrasebookDossiers.length
              : 0;

          return (
            <div
              key={mod.id}
              className={`career-module-card career-theme-${mod.id}`}
            >
              <button
                type="button"
                className="career-module-header-btn"
                aria-expanded={isOpen}
                onClick={() =>
                  setExpandedModules((prev) => ({
                    ...prev,
                    [mod.id]: !prev[mod.id],
                  }))
                }
              >
                <div className="career-module-header-left">
                  <div className="career-eyebrow">
                    <span className="career-code-pill">
                      Stage {mod.stageNumber} · {mod.code}
                    </span>
                    <span className="career-scope-pill">
                      {itemCount}{' '}
                      {mod.lessons
                        ? 'Lessons'
                        : mod.phrasebookDossiers
                          ? 'Dossiers'
                          : 'Arena Modes'}
                    </span>
                    {mod.lessons && authoredCount > 0 && (
                      <span className="career-chip">
                        {authoredCount}/{itemCount} Live Now
                      </span>
                    )}
                    {mod.id === 'c7' && (
                      <span className="career-chip is-gold">
                        144 Executive Audio Pairs Live
                      </span>
                    )}
                    {mod.id === 'c8' && (
                      <span className="career-chip is-gold">
                        6/6 Arena Modes Live
                      </span>
                    )}
                    {authoredCount === 0 && mod.id !== 'c7' && mod.id !== 'c8' && (
                      <span className="career-scope-pill">
                        Planned Wave CAR-{mod.deliveryWave}
                      </span>
                    )}
                  </div>
                  <div className="career-module-title">{mod.title}</div>
                  <p className="career-subtitle">{mod.subtitle}</p>
                </div>
                {isOpen ? (
                  <ChevronUp size={20} aria-hidden="true" />
                ) : (
                  <ChevronDown size={20} aria-hidden="true" />
                )}
              </button>

              {isOpen && (
                <div className="career-module-body">
                  {mod.lessons && (
                    <>
                      <div className="career-lessons-grid">
                        {mod.lessons.map((lesson, idx) => {
                          const hidden = !showAllItems && idx >= 2;
                          const progress = progressByLessonId[lesson.id];
                          const pct = progress
                            ? computeCareerLessonCompletionPct(
                                progress.completedStages
                              )
                            : 0;

                          return (
                            <div
                              key={lesson.id}
                              className={`career-lesson-card${lesson.contentStatus === 'authored' ? ' is-authored' : ''}${hidden ? ' career-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="career-eyebrow">
                                  <span className="career-scope-pill">
                                    {mod.code}-L{lesson.orderIndex} ·{' '}
                                    {lesson.estimatedTotalMin}m
                                  </span>
                                  {lesson.contentStatus === 'authored' ? (
                                    <span className="career-chip">
                                      {pct === 100
                                        ? 'Mastered 100%'
                                        : pct > 0
                                          ? `${pct}% Done`
                                          : 'Live Lesson'}
                                    </span>
                                  ) : (
                                    <span className="career-scope-pill">
                                      Wave CAR-{lesson.deliveryWave}
                                    </span>
                                  )}
                                </div>
                                <div className="career-card-title">
                                  {lesson.title}
                                </div>
                                <p className="career-card-summary">
                                  {lesson.summary}
                                </p>
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '8px',
                                }}
                              >
                                {lesson.contentStatus === 'authored' && (
                                  <div
                                    className="career-progress-track"
                                    aria-label={`Lesson progress ${pct}%`}
                                  >
                                    <div
                                      className="career-progress-fill"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                )}
                                <div className="career-footer-nav">
                                  <span className="career-scope-pill">
                                    {lesson.targetDimensions[0]}
                                  </span>
                                  {lesson.contentStatus === 'authored' ? (
                                    <Link
                                      href={`/career/lessons/${lesson.id}?track=${selectedTrack}`}
                                      className="btn btn-primary btn-sm"
                                    >
                                      Open Lesson
                                      <ArrowRight size={14} aria-hidden="true" />
                                    </Link>
                                  ) : (
                                    <span className="career-scope-pill">
                                      Preview Locked Until Wave{' '}
                                      {lesson.deliveryWave}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {mod.lessons.length > 2 && (
                        <button
                          type="button"
                          className="career-stage-expand-btn"
                          onClick={() =>
                            setExpandedFullStageItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {showAllItems
                            ? `Show Top 2 ${mod.code} Lessons ▴`
                            : `Show All ${mod.lessons.length} Items ▾`}
                        </button>
                      )}
                    </>
                  )}

                  {mod.phrasebookDossiers && (
                    <>
                      <div className="career-lessons-grid">
                        {mod.phrasebookDossiers.map((dossier, idx) => {
                          const hidden = !showAllItems && idx >= 2;
                          const pairTotal =
                            dossier.pairs?.length ?? dossier.previewPairs.length;
                          return (
                            <div
                              key={dossier.id}
                              className={`career-lesson-card is-authored${hidden ? ' career-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="career-eyebrow">
                                  <span className="career-scope-pill">
                                    C7-D{dossier.orderIndex} · {pairTotal} Audio
                                    Pairs
                                  </span>
                                  <span className="career-chip is-gold">
                                    Full Dossier Live
                                  </span>
                                </div>
                                <div className="career-card-title">
                                  {dossier.dossierTitle}
                                </div>
                                <p className="career-card-summary">
                                  {dossier.workplaceScope}
                                </p>
                              </div>
                              <div className="career-footer-nav">
                                <span className="career-scope-pill">
                                  Links: {dossier.linkedModules.join(' · ')}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setActiveDossier(dossier);
                                    setDossierTab('pairs');
                                    setDossierSearch('');
                                    setDossierQuizPick('');
                                  }}
                                >
                                  <Volume2 size={14} aria-hidden="true" />
                                  Open Dossier ({pairTotal})
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {mod.phrasebookDossiers.length > 2 && (
                        <button
                          type="button"
                          className="career-stage-expand-btn"
                          onClick={() =>
                            setExpandedFullStageItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {showAllItems
                            ? 'Show Top 2 Dossiers ▴'
                            : `Show All ${mod.phrasebookDossiers.length} Items ▾`}
                        </button>
                      )}
                    </>
                  )}

                  {mod.arenaSlots && (
                    <>
                      <div className="career-lessons-grid">
                        {mod.arenaSlots.map((slot, idx) => {
                          const hidden = !showAllItems && idx >= 2;
                          return (
                            <div
                              key={slot.id}
                              className={`career-lesson-card is-authored${hidden ? ' career-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="career-eyebrow">
                                  <span className="career-scope-pill">
                                    {slot.id.toUpperCase()} · {slot.durationMin}
                                    m
                                  </span>
                                  <span className="career-chip is-gold">
                                    Live Arena
                                  </span>
                                </div>
                                <div className="career-card-title">
                                  {slot.title}
                                </div>
                                <p className="career-card-summary">
                                  {slot.summary}
                                </p>
                              </div>
                              <div className="career-footer-nav">
                                <span className="career-scope-pill">
                                  {slot.trackScopeLabel}
                                </span>
                                <Link
                                  href={`/career/simulations/${slot.id}?track=${selectedTrack}`}
                                  className="btn btn-primary btn-sm"
                                >
                                  Launch Simulation
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {mod.arenaSlots.length > 2 && (
                        <button
                          type="button"
                          className="career-stage-expand-btn"
                          onClick={() =>
                            setExpandedFullStageItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {showAllItems
                            ? 'Show Top 2 Arena Modes ▴'
                            : `Show All ${mod.arenaSlots.length} Items ▾`}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* ── 10-Minute Cross-Skill Career Diagnostic Modal ── */}
      <Modal
        size="lg"
        open={diagnosticModalOpen}
        title="10-Minute Cross-Skill Career Diagnostic Intake"
        onClose={() => {
          stopSpeechPlayback();
          setDiagnosticModalOpen(false);
        }}
        footer={
          diagnosticEvaluation ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setDiagnosticModalOpen(false)}
            >
              View Personalized Study Plan
            </button>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={diagnosticIndex === 0}
                onClick={() =>
                  setDiagnosticIndex((prev) => Math.max(0, prev - 1))
                }
              >
                Previous Case
              </button>
              <div style={{ display: 'flex', gap: '8px' }}>
                {diagnosticIndex < CAREER_DIAGNOSTIC_QUESTIONS.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setDiagnosticIndex((prev) =>
                        Math.min(
                          CAREER_DIAGNOSTIC_QUESTIONS.length - 1,
                          prev + 1
                        )
                      )
                    }
                  >
                    Next Case
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={answeredDiagCount === 0 || isSubmittingDiagnostic}
                  onClick={handleSubmitDiagnostic}
                >
                  {isSubmittingDiagnostic
                    ? 'Scoring Baseline...'
                    : `Finish & Score (${answeredDiagCount}/12)`}
                </button>
              </div>
            </div>
          )
        }
      >
        {diagnosticEvaluation ? (
          <div className="career-modal-body">
            <div className="career-verdict-banner">
              <div className="career-verdict-headline">
                <Award size={18} aria-hidden="true" />
                <span>
                  Baseline: {diagnosticEvaluation.correctCount}/
                  {diagnosticEvaluation.totalCount} (
                  {diagnosticEvaluation.accuracyPct}%) ·{' '}
                  {diagnosticEvaluation.estimatedBaselineBars.toFixed(2)} BARS
                </span>
              </div>
              <p className="career-rule-text">
                {diagnosticEvaluation.estimatedReadinessLabel}
              </p>
            </div>

            <div className="career-domain-grid">
              {(
                Object.keys(
                  diagnosticEvaluation.domainScores
                ) as CareerDiagnosticDomain[]
              ).map((domKey) => {
                const score = diagnosticEvaluation.domainScores[domKey];
                return (
                  <div key={domKey} className="career-domain-chip">
                    <strong style={{ color: '#065F46', fontSize: '12.5px' }}>
                      {DOMAIN_DISPLAY_LABELS[domKey]}
                    </strong>
                    <span>
                      {score.correct}/{score.total} ({score.accuracyPct}%)
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="career-shared-note">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>
                Your {diagnosticEvaluation.prescribedLessons.length}{' '}
                highest-ROI lessons are pinned on the hub and any missed
                Error-Genome habits have been queued for spaced recall.
              </span>
            </div>
          </div>
        ) : (
          <div className="career-modal-body">
            <div className="career-pills-row">
              <span className="career-chip is-gold">
                Case {diagnosticIndex + 1} of{' '}
                {CAREER_DIAGNOSTIC_QUESTIONS.length}
              </span>
              <span className="career-chip">
                {currentDiagQuestion.domainLabel}
              </span>
              <span className="career-scope-pill">
                <Clock size={12} aria-hidden="true" />{' '}
                {formatCountdown(diagnosticSecondsLeft)}
              </span>
            </div>

            <div className="career-nav-dots" aria-label="Diagnostic case jump">
              {CAREER_DIAGNOSTIC_QUESTIONS.map((q, idx) => {
                const isAnswered = Boolean(diagnosticAnswers[q.id]);
                const isCurrent = idx === diagnosticIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`career-dot-btn${isCurrent ? ' is-current' : isAnswered ? ' is-answered' : ''}`}
                    onClick={() => setDiagnosticIndex(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="career-check-card">
              <div className="career-box-label" style={{ color: '#065F46' }}>
                {currentDiagQuestion.dimensionCode}
              </div>
              <p className="career-rule-text">
                {currentDiagQuestion.workplaceVignette}
              </p>

              {currentDiagQuestion.audioCueText && (
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      speakEnglishText(
                        currentDiagQuestion.audioCueText!,
                        0.96,
                        currentDiagQuestion.speakerGender === 'male'
                          ? 'daniel'
                          : 'diana'
                      )
                    }
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    Listen Workplace Audio Cue
                  </button>
                </div>
              )}

              <p className="career-quote-text">
                {currentDiagQuestion.questionStem}
              </p>

              <div className="career-options-stack">
                {currentDiagQuestion.options.map((option) => {
                  const isSelected =
                    diagnosticAnswers[currentDiagQuestion.id] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`career-option-btn${isSelected ? ' is-selected' : ''}`}
                      onClick={() =>
                        setDiagnosticAnswers((prev) => ({
                          ...prev,
                          [currentDiagQuestion.id]: option,
                        }))
                      }
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── C7 Executive Role Phrasebook Full Dossier Modal (12 Pairs + Rule + Quiz) ── */}
      <Modal
        size="lg"
        open={Boolean(activeDossier)}
        title={
          activeDossier
            ? `C7-D${activeDossier.orderIndex}: ${activeDossier.dossierTitle}`
            : 'Executive Role Phrasebook'
        }
        onClose={() => {
          stopSpeechPlayback();
          setActiveDossier(null);
        }}
      >
        {activeDossier && (() => {
          const allPairs = activeDossier.pairs ?? activeDossier.previewPairs;
          const needle = dossierSearch.trim().toLowerCase();
          const filteredPairs = needle
            ? allPairs.filter(
                (p) =>
                  p.deferentialOrVagueHabit.toLowerCase().includes(needle) ||
                  p.executiveReframe.toLowerCase().includes(needle) ||
                  p.followUpAnchorLine.toLowerCase().includes(needle)
              )
            : allPairs;

          return (
            <div className="career-modal-body">
              <p className="career-subtitle">{activeDossier.workplaceScope}</p>

              {activeDossier.executiveTacticalRule && (
                <div className="career-shift-box">
                  <span className="career-box-label">
                    Executive Tactical Rule
                  </span>
                  <p className="career-rule-text">
                    {activeDossier.executiveTacticalRule}
                  </p>
                </div>
              )}

              <div className="career-pills-row">
                <button
                  type="button"
                  className={`career-pill-btn${dossierTab === 'pairs' ? ' is-active' : ''}`}
                  onClick={() => setDossierTab('pairs')}
                >
                  All {allPairs.length} Audio Pairs
                </button>
                {activeDossier.quickQuizCheck && (
                  <button
                    type="button"
                    className={`career-pill-btn${dossierTab === 'quiz' ? ' is-active' : ''}`}
                    onClick={() => setDossierTab('quiz')}
                  >
                    Quick Self-Quiz
                  </button>
                )}
              </div>

              {dossierTab === 'pairs' ? (
                <>
                  <input
                    type="search"
                    className="career-input"
                    aria-label="Filter dossier audio pairs"
                    placeholder="Search habits, metrics, or reframes..."
                    value={dossierSearch}
                    onChange={(e) => setDossierSearch(e.target.value)}
                  />
                  {filteredPairs.map((pair) => (
                    <div key={pair.id} className="career-pair-card">
                      <span className="career-habit-badge">
                        Avoid: {pair.deferentialOrVagueHabit}
                      </span>
                      <p className="career-reframe-quote">
                        {pair.executiveReframe}
                      </p>
                      <p className="career-card-summary">
                        <strong>Follow-Up Anchor:</strong>{' '}
                        {pair.followUpAnchorLine}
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
                          Hear Executive Delivery (1.0x)
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              ) : activeDossier.quickQuizCheck ? (
                <div className="career-check-card">
                  <span className="career-box-label" style={{ color: '#065F46' }}>
                    Dossier Application Self-Check
                  </span>
                  <p className="career-quote-text">
                    {activeDossier.quickQuizCheck.question}
                  </p>
                  <div className="career-options-stack">
                    {activeDossier.quickQuizCheck.options.map((opt) => {
                      const picked = dossierQuizPick === opt;
                      const isRight =
                        opt === activeDossier.quickQuizCheck!.correctAnswer;
                      let cls = 'career-option-btn';
                      if (dossierQuizPick) {
                        if (isRight) cls += ' is-correct';
                        else if (picked) cls += ' is-wrong';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          onClick={() => setDossierQuizPick(opt)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {dossierQuizPick && (
                    <div
                      className={`career-review-note ${dossierQuizPick === activeDossier.quickQuizCheck.correctAnswer ? 'is-pass' : 'is-miss'}`}
                    >
                      {activeDossier.quickQuizCheck.explanation}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
