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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FolderKanban,
  ListTree,
  Loader2,
  Scale,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { getProgressTone } from '@/lib/ui/progress-tone';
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

type CareerHubViewMode = 'roadmap' | 'structured';
type CareerStageGroupFilter = 'all' | 'core' | 'panels' | 'capstone';

const CAREER_STAGE_GROUP_FILTERS: ReadonlyArray<{
  id: CareerStageGroupFilter;
  label: string;
  moduleIds: readonly CareerModuleId[];
}> = [
  {
    id: 'all',
    label: 'All Stages (C1–C8)',
    moduleIds: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'],
  },
  {
    id: 'core',
    label: 'Pitch, STAR & Async (C1–C3)',
    moduleIds: ['c1', 'c2', 'c3'],
  },
  {
    id: 'panels',
    label: 'Panels, Case & Authority (C4–C6)',
    moduleIds: ['c4', 'c5', 'c6'],
  },
  {
    id: 'capstone',
    label: 'Phrasebooks & Loops (C7–C8)',
    moduleIds: ['c7', 'c8'],
  },
];

const CAREER_FIVE_STAGE_LABELS = [
  'Committee Briefing',
  'Executive Shift',
  'Signal Triage',
  'Interview Studio',
  'Genome Recall',
] as const;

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
  void studentFirstName;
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

  // Interactive BARS Simulator & 6-Story Evidence Vault state (default collapsed for above-the-fold C1–C8)
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [diagnosticDrawerOpen, setDiagnosticDrawerOpen] = useState(false);
  const [workbenchTab, setWorkbenchTab] = useState<'simulator' | 'vault'>(
    'simulator'
  );
  const [viewMode, setViewMode] = useState<CareerHubViewMode>('roadmap');
  const [stageGroupFilter, setStageGroupFilter] =
    useState<CareerStageGroupFilter>('all');

  useEffect(() => {
    const syncView = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode(
        params.get('view') === 'structured' ? 'structured' : 'roadmap'
      );
    };
    const rafId = window.requestAnimationFrame(syncView);
    window.addEventListener('popstate', syncView);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('popstate', syncView);
    };
  }, []);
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

  // Smart single-stage default expansion matching All Units: expand first incomplete C1–C6 module
  const firstIncompleteCareerModuleId = useMemo<CareerModuleId>(() => {
    for (const mod of catalog.modules) {
      if (!mod.lessons || mod.lessons.length === 0) continue;
      const hasIncomplete = mod.lessons.some(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      );
      if (hasIncomplete) return mod.id;
    }
    return 'c1';
  }, [catalog.modules, progressByLessonId]);

  const [expandedModules, setExpandedModules] = useState<
    Record<CareerModuleId, boolean>
  >(() => ({
    c1: firstIncompleteCareerModuleId === 'c1',
    c2: firstIncompleteCareerModuleId === 'c2',
    c3: firstIncompleteCareerModuleId === 'c3',
    c4: firstIncompleteCareerModuleId === 'c4',
    c5: firstIncompleteCareerModuleId === 'c5',
    c6: firstIncompleteCareerModuleId === 'c6',
    c7: false,
    c8: false,
  }));
  const [expandedFullStageItems, setExpandedFullStageItems] = useState<
    Record<CareerModuleId, boolean>
  >({
    c1: false,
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

  const overallCareerPct = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    if (allSkillLessons.length === 0) return 0;
    const totalStages = allSkillLessons.length * 5;
    const doneStages = allSkillLessons.reduce(
      (sum, l) => sum + (progressByLessonId[l.id]?.completedStages.length ?? 0),
      0
    );
    return Math.round((doneStages / totalStages) * 100);
  }, [catalog.modules, progressByLessonId]);

  const nextCareerLesson = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    return (
      allSkillLessons.find(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      ) ?? allSkillLessons[0]
    );
  }, [catalog.modules, progressByLessonId]);

  const visibleModules = useMemo(() => {
    if (stageGroupFilter === 'all') return catalog.modules;
    const group = CAREER_STAGE_GROUP_FILTERS.find(
      (g) => g.id === stageGroupFilter
    );
    const allowed = new Set(group?.moduleIds ?? []);
    return catalog.modules.filter((m) => allowed.has(m.id));
  }, [catalog.modules, stageGroupFilter]);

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

  const prescribedByLessonId = useMemo(
    () => new Map(prescribedLessons.map((item) => [item.lessonId, item])),
    [prescribedLessons]
  );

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
    (
      nextTrack: CareerTrackId,
      nextBar: CareerEmployerBarId,
      nextView: CareerHubViewMode = viewMode
    ) => {
      setSelectedTrack(nextTrack);
      setTargetEmployerBar(nextBar);
      const params = new URLSearchParams();
      params.set('track', nextTrack);
      params.set('bar', nextBar);
      if (nextView === 'structured') {
        params.set('view', 'structured');
      }
      router.replace(`/career?${params.toString()}`, {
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
    [router, showToast, viewMode]
  );

  const handleViewModeChange = (nextView: CareerHubViewMode) => {
    setViewMode(nextView);
    const params = new URLSearchParams();
    params.set('track', selectedTrack);
    params.set('bar', targetEmployerBar);
    if (nextView === 'structured') {
      params.set('view', 'structured');
    }
    router.replace(`/career?${params.toString()}`, { scroll: false });
  };

  const handleStageGroupChange = (nextGroup: CareerStageGroupFilter) => {
    setStageGroupFilter(nextGroup);
    if (nextGroup !== 'all') {
      const group = CAREER_STAGE_GROUP_FILTERS.find((g) => g.id === nextGroup);
      if (group && group.moduleIds[0]) {
        setExpandedModules((prev) => ({
          ...prev,
          [group.moduleIds[0]!]: true,
        }));
      }
    }
  };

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
      setDiagnosticDrawerOpen(true);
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
    () =>
      visibleModules.length > 0 &&
      visibleModules.every((m) => expandedModules[m.id]),
    [visibleModules, expandedModules]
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
    if (nextVal) {
      setExpandedFullStageItems({
        c1: true,
        c2: true,
        c3: true,
        c4: true,
        c5: true,
        c6: true,
        c7: true,
        c8: true,
      });
    }
  };

  const currentDiagQuestion = CAREER_DIAGNOSTIC_QUESTIONS[diagnosticIndex]!;
  const answeredDiagCount = Object.keys(diagnosticAnswers).length;

  const overallTone = getProgressTone(overallCareerPct);
  const heroRingR = 21;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const heroRingOffset =
    heroRingCirc - (overallTone.ringEffectivePct / 100) * heroRingCirc;
  const stageRingR = 19;
  const stageRingCirc = 2 * Math.PI * stageRingR;
  const cardRingR = 18;
  const cardRingCirc = 2 * Math.PI * cardRingR;

  const nextCareerLessonCode = nextCareerLesson
    ? `${nextCareerLesson.moduleId.toUpperCase()}-L${nextCareerLesson.orderIndex}`
    : 'C1-L1';
  const nextCareerLessonHref = `/career/lessons/${nextCareerLesson?.id ?? 'c1-l1'}?track=${selectedTrack}`;

  return (
    <div className="career-hub-shell">
      {/* ── Compact 2-Column Hero Command Bar (Unified with All Units) ── */}
      <section
        className="career-hero-banner"
        data-tour="career-hub-hero"
        aria-label="Career and Interviews Studio Overview"
      >
        <div className="career-hero-command-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={48} variant="natural" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 className="career-hero-title">
                Career &amp; Interview Studio
              </h1>
              <div className="world-map-focus-row">
                <span className="world-map-focus-label">
                  Current Focus: <strong>{nextCareerLessonCode}</strong>
                </span>
                <Link
                  href={nextCareerLessonHref}
                  className="world-ielts-hero-pill"
                >
                  <span>
                    {masteredLessonCount === 0 &&
                    nextCareerLessonCode === 'C1-L1'
                      ? 'Start C1-L1 →'
                      : `Continue ${nextCareerLessonCode} →`}
                  </span>
                </Link>
                {!diagnosticCompletedAt && !diagnosticEvaluation ? (
                  <button
                    type="button"
                    className="hero-ghost-action-pill"
                    onClick={handleOpenDiagnosticModal}
                  >
                    <Target size={12} aria-hidden="true" />
                    <span>10-Min Baseline</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="world-map-command-right">
            <div className="world-map-overall-box">
              <div className="world-map-overall-top">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 52 52"
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                >
                  <circle
                    cx="26"
                    cy="26"
                    r={heroRingR}
                    fill="none"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={heroRingR}
                    fill="none"
                    stroke={overallTone.ringStrokeHex}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={heroRingCirc}
                    strokeDashoffset={heroRingOffset}
                    transform="rotate(-90 26 26)"
                  />
                  <text
                    x="26"
                    y="30"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="800"
                    fill="#FFFFFF"
                    className="mono"
                  >
                    {overallCareerPct}%
                  </text>
                </svg>

                <div className="world-map-overall-stat mono">
                  {masteredLessonCount}/{catalog.totalSkillLessons} Mastered (
                  {overallCareerPct}%)
                </div>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Overall Career Studio mastery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overallCareerPct}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                }}
              >
                <div
                  className={overallTone.fillClass}
                  style={{ width: overallTone.barWidthCss }}
                />
              </div>
            </div>

            <div
              className="segmented"
              role="group"
              aria-label="Career Hub Display Mode"
            >
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'roadmap' ? 'active' : ''}`}
                aria-pressed={viewMode === 'roadmap'}
                onClick={() => handleViewModeChange('roadmap')}
              >
                <span>Map</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'structured' ? 'active' : ''}`}
                aria-pressed={viewMode === 'structured'}
                onClick={() => handleViewModeChange('structured')}
              >
                <ListTree size={13} aria-hidden="true" />
                <span>Syllabus</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Stage-Group Filter Pills + Inline Expand/Collapse All */}
        <div className="career-hero-filter-toolbar world-map-filter-toolbar">
          <div
            className="world-map-stage-filters"
            role="group"
            aria-label="Filter Career curriculum stages"
          >
            {CAREER_STAGE_GROUP_FILTERS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                className={`world-stage-pill ${stageGroupFilter === grp.id ? 'active' : ''}`}
                aria-pressed={stageGroupFilter === grp.id}
                onClick={() => handleStageGroupChange(grp.id)}
              >
                {grp.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="accordion-expand-all-btn is-inline-hero"
            onClick={toggleAllModules}
          >
            <span>{allModulesExpanded ? 'Collapse All' : 'Expand All'}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`accordion-chevron-icon ${allModulesExpanded ? 'is-rotated' : ''}`}
            />
          </button>
        </div>
      </section>

      {/* ── Compact Single-Row Track, Hiring-Bar & Inline Tool Drawers ── */}
      <section
        className="career-controls-card is-compact"
        data-tour="career-track-controls"
        aria-label="Career Track and Target Employer Bar Controls"
      >
        <div className="career-compact-bar-row">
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
                  className={`career-track-btn is-compact${isActive ? ' is-active' : ''}`}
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

          <div className="career-compact-bar-select">
            <label htmlFor="career-employer-bar-select" className="sr-only">
              Target 2026 Employer Hiring Framework
            </label>
            <div className="career-select-wrap">
              <select
                id="career-employer-bar-select"
                className="career-select is-compact"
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
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={16} strokeWidth={2.5} />
              </span>
            </div>
          </div>
        </div>

        <div className="career-compact-meta-row">
          <div className="career-pills-row">
            <span className="career-chip is-gold">
              <Award size={13} aria-hidden="true" />
              {activeBarProfile.usesNhsZeroToThreeScale
                ? `NHS >= ${activeBarProfile.nhsMinPassScore?.toFixed(1)} / 3.0`
                : `BARS >= ${activeBarProfile.targetOverallBars.toFixed(2)} / 5.0`}
            </span>
            <span className="career-chip">
              <Clock size={13} aria-hidden="true" />
              {activeBarProfile.idealTimeWindowLabel}
            </span>
            <span className="career-scope-pill">
              <Compass size={12} aria-hidden="true" />{' '}
              {activeTrackProfile.shortLabel}
            </span>
            {isSavingPref && (
              <span className="career-scope-pill">
                <Loader2 size={12} className="career-spin" aria-hidden="true" />{' '}
                Syncing
              </span>
            )}
          </div>

          <div className="career-compact-tool-toggles">
            <button
              type="button"
              data-tour="career-diagnostic-intake"
              className="btn btn-secondary btn-sm"
              aria-expanded={diagnosticDrawerOpen}
              onClick={() => {
                if (prescribedLessons.length > 0) {
                  setDiagnosticDrawerOpen((prev) => !prev);
                } else {
                  handleOpenDiagnosticModal();
                }
              }}
            >
              <Target size={14} aria-hidden="true" />
              <span>
                {prescribedLessons.length > 0
                  ? diagnosticDrawerOpen
                    ? 'Hide Study Plan'
                    : `Study Plan (${prescribedLessons.length})`
                  : '10-Min Diagnostic'}
              </span>
            </button>

            <button
              type="button"
              data-tour="career-bar-simulator"
              className="btn btn-secondary btn-sm"
              aria-expanded={workbenchOpen}
              onClick={() => setWorkbenchOpen((prev) => !prev)}
            >
              <Scale size={14} aria-hidden="true" />
              <span>
                {workbenchOpen
                  ? 'Hide Vault & Simulator'
                  : `6-Story Vault & Simulator (${savedStoryCount}/6)`}
              </span>
              {workbenchOpen ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {urduSupport && (
          <UrduGloss text="اوپر سے اپنا کیریئر ٹریک اور 2026 ایمپلائر بار منتخب کریں؛ ذیل میں 10 منٹ کے تشخیصی ٹیسٹ سے اپنا ذاتی C1–C8 اسٹڈی پلان حاصل کریں۔" />
        )}

        {/* Collapsible Diagnostic Study Plan Drawer */}
        {diagnosticDrawerOpen && prescribedLessons.length > 0 && (
          <div className="career-inline-drawer-panel">
            <div className="career-checker-head">
              <div>
                <div className="career-eyebrow" style={{ marginBottom: '4px' }}>
                  <span className="career-chip is-gold">
                    <Sparkles size={13} aria-hidden="true" />
                    10-Minute Cross-Skill Study Plan
                  </span>
                  {diagnosticCompletedAt && (
                    <span className="career-chip">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      Diagnostic Completed
                    </span>
                  )}
                </div>
                <h2 className="career-section-title">
                  Your Prioritized C1–C8 Study Prescription
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleOpenDiagnosticModal}
              >
                Retake 10-Min Diagnostic
              </button>
            </div>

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

        {/* Default-Collapsed BARS/NHS Simulator & 6-Story Evidence Vault Drawer */}
        {workbenchOpen && (
          <div className="career-inline-drawer-panel">
            <div className="career-checker-head">
              <div>
                <h2 className="career-section-title">
                  Hiring-Bar Readiness Simulator &amp; 6-Story Evidence Vault
                </h2>
                <p className="career-subtitle">
                  {activeBarProfile.summaryRule}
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
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div className="career-sliders-grid">
                  {CAREER_BARS_DIMENSION_KEYS.map(
                    (dimKey: CareerBarsDimensionId) => {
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
                              const parsed = Number.parseFloat(
                                event.target.value
                              );
                              setSimDimensions((prev) => ({
                                ...prev,
                                [dimKey]: Number.isFinite(parsed)
                                  ? parsed
                                  : 3.5,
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
                    }
                  )}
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
                    Read verbatim from screen notes / teleprompter (-0.35 BARS
                    risk)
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
                      Weighted BARS:{' '}
                      {hireReadinessVerdict.overallBars.toFixed(2)} / 5.00
                    </span>
                    {hireReadinessVerdict.nhsEquivalentOutOf3 !== null && (
                      <span className="career-chip">
                        NHS Equivalent:{' '}
                        {hireReadinessVerdict.nhsEquivalentOutOf3.toFixed(2)} /
                        3.00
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
                    Next High-ROI Move:{' '}
                    {hireReadinessVerdict.upgradeActions[0]}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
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
                        {hasContent && (
                          <CheckCircle2 size={13} aria-hidden="true" />
                        )}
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
                    {
                      CAREER_STORY_ARCHETYPE_META[activeStorySlot]
                        .interviewAngles
                    }
                    .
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
                        Paste 1–5 raw resume lines to catch passive duty-listing
                        and missing baseline/denominator metrics, then load a
                        zero-fabrication STAR draft straight into your active
                        slot.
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
                          onChange={(event) =>
                            setCvBulletsInput(event.target.value)
                          }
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
                            {
                              CAREER_STORY_ARCHETYPE_META[activeStorySlot]
                                .shortTag
                            }
                            )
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
                                  <span
                                    key={badge}
                                    className="career-chip is-alert"
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                              <p className="career-rule-text">
                                {item.rawBullet}
                              </p>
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
                        verifiable impact with zero deferential or passive
                        flags.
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
                        <Loader2
                          size={15}
                          className="career-spin"
                          aria-hidden="true"
                        />
                        Saving Story Card...
                      </>
                    ) : (
                      'Save Story Card'
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── C1–C8 Signature Stage Command Accordions ── */}
      <section
        className="career-modules-stack"
        data-tour="career-modules-list"
        aria-label="C1 to C8 Career and Interviews Curriculum"
      >
        {visibleModules.map((mod) => {
          const isOpen = expandedModules[mod.id];
          const showAllItems = expandedFullStageItems[mod.id];
          const itemCount =
            mod.lessons?.length ??
            mod.phrasebookDossiers?.length ??
            mod.arenaSlots?.length ??
            0;
          const modMasteredCount = mod.lessons
            ? mod.lessons.filter(
                (l) =>
                  (progressByLessonId[l.id]?.completedStages.length ?? 0) >= 5
              ).length
            : itemCount;
          const modPct = mod.lessons
            ? mod.lessons.length > 0
              ? Math.round(
                  (mod.lessons.reduce(
                    (sum, l) =>
                      sum +
                      (progressByLessonId[l.id]?.completedStages.length ?? 0),
                    0
                  ) /
                    (mod.lessons.length * 5)) *
                    100
                )
              : 0
            : 100;
          const modTone = getProgressTone(modPct);
          const modRingOffset =
            stageRingCirc - (modTone.ringEffectivePct / 100) * stageRingCirc;
          const isCurrentStageMod = mod.id === firstIncompleteCareerModuleId;
          const modFirstLesson =
            mod.lessons?.find(
              (l) =>
                (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
            ) ?? mod.lessons?.[0];
          const modContinueHref = modFirstLesson
            ? `/career/lessons/${modFirstLesson.id}?track=${selectedTrack}`
            : mod.arenaSlots?.[0]
              ? `/career/simulations/${mod.arenaSlots[0].id}?track=${selectedTrack}`
              : `/career/lessons/c1-l1?track=${selectedTrack}`;
          const isCapstone = mod.id === 'c8';
          const modPrescribedCount = mod.lessons
            ? mod.lessons.filter((l) => prescribedByLessonId.has(l.id)).length
            : 0;

          return (
            <div
              key={mod.id}
              className={`career-module-card career-theme-${mod.id} ${isOpen ? 'is-expanded' : 'is-collapsed'}`}
            >
              <div className="career-stage-banner-row">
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
                  <div className="career-module-header-left-wrap">
                    <svg
                      width="52"
                      height="52"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="stage-mastery-ring-svg"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r={stageRingR}
                        fill="none"
                        stroke={
                          isCapstone
                            ? 'rgba(255,255,255,0.22)'
                            : modTone.ringTrackHex
                        }
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={stageRingR}
                        fill="none"
                        stroke={isCapstone ? '#F5C469' : modTone.ringStrokeHex}
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={stageRingCirc.toFixed(1)}
                        strokeDashoffset={modRingOffset.toFixed(1)}
                        transform="rotate(-90 24 24)"
                      />
                      <text
                        x="24"
                        y="28"
                        textAnchor="middle"
                        fontFamily="var(--font-ibm-plex-mono), monospace"
                        fontSize="12"
                        fontWeight="800"
                        fill={isCapstone ? '#FDE68A' : modTone.textHex}
                      >
                        {mod.lessons ? `${modPct}%` : itemCount}
                      </text>
                    </svg>

                    <div className="career-module-header-left">
                      <div className="career-eyebrow">
                        <span className="career-code-pill mono">
                          STAGE {mod.stageNumber} · {mod.code}
                        </span>
                        <span className="career-scope-pill">
                          {itemCount}{' '}
                          {mod.lessons
                            ? 'Lessons'
                            : mod.phrasebookDossiers
                              ? 'Dossiers'
                              : 'Arena Modes'}
                        </span>
                        {isCurrentStageMod && (
                          <span className="badge badge-current-stage">
                            Current Stage
                          </span>
                        )}
                        {modPrescribedCount > 0 && (
                          <span className="career-prescribed-badge">
                            ★ {modPrescribedCount} Priority
                          </span>
                        )}
                      </div>
                      <h2 className="career-module-title">{mod.title}</h2>
                      <p className="career-subtitle">{mod.subtitle}</p>
                    </div>
                  </div>

                  <div className="career-module-header-right">
                    <span className="badge badge-neutral mono stage-completed-pill">
                      {modMasteredCount}/{itemCount}{' '}
                      {mod.lessons ? 'Completed' : 'Live'}
                    </span>
                    <span
                      className={`career-chevron-medallion${isCapstone ? ' is-capstone' : ''}`}
                    >
                      <span>{isOpen ? 'Hide' : 'Explore'}</span>
                      <ChevronDown
                        size={17}
                        aria-hidden="true"
                        className={`accordion-chevron-icon ${isOpen ? 'is-rotated' : ''}`}
                      />
                    </span>
                  </div>
                </button>

                {isCurrentStageMod && !isOpen && (
                  <div className="stage-banner-quick-action">
                    <Link
                      href={modContinueHref}
                      className="btn btn-secondary btn-sm stage-go-active-btn"
                    >
                      Continue {mod.code} →
                    </Link>
                  </div>
                )}
              </div>

              {isOpen && (
                <div className="career-module-body">
                  {mod.lessons && (
                    <>
                      {viewMode === 'roadmap' ? (
                        <div className="career-lessons-grid">
                          {mod.lessons.map((lesson, idx) => {
                            const hidden = !showAllItems && idx >= 2;
                            const progress = progressByLessonId[lesson.id];
                            const completedCount =
                              progress?.completedStages.length ?? 0;
                            const pct = progress
                              ? computeCareerLessonCompletionPct(
                                  progress.completedStages
                                )
                              : 0;
                            const cardTone = getProgressTone(pct);
                            const cardRingOffset =
                              cardRingCirc -
                              (cardTone.ringEffectivePct / 100) * cardRingCirc;
                            const prescribedItem = prescribedByLessonId.get(
                              lesson.id
                            );

                            return (
                              <div
                                key={lesson.id}
                                className={`career-lesson-card career-quest-card${lesson.contentStatus === 'authored' ? ' is-authored' : ''}${prescribedItem ? ' is-prescribed-priority' : ''}${hidden ? ' career-stage-collapsed-extra' : ''}`}
                              >
                                <div className="career-quest-card-top">
                                  <svg
                                    width="46"
                                    height="46"
                                    viewBox="0 0 46 46"
                                    aria-hidden="true"
                                    style={{ flexShrink: 0 }}
                                  >
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke={cardTone.ringTrackHex}
                                      strokeWidth="5"
                                    />
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke={cardTone.ringStrokeHex}
                                      strokeWidth="5"
                                      strokeLinecap="round"
                                      strokeDasharray={cardRingCirc.toFixed(1)}
                                      strokeDashoffset={cardRingOffset.toFixed(
                                        1
                                      )}
                                      transform="rotate(-90 23 23)"
                                    />
                                    <text
                                      x="23"
                                      y="27"
                                      textAnchor="middle"
                                      fontFamily="var(--font-ibm-plex-mono), monospace"
                                      fontSize="12"
                                      fontWeight="800"
                                      fill={cardTone.textHex}
                                    >
                                      {pct >= 100
                                        ? '✓'
                                        : `L${lesson.orderIndex}`}
                                    </text>
                                  </svg>

                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="career-eyebrow">
                                      <span className="career-scope-pill mono">
                                        {mod.code}-L{lesson.orderIndex} ·{' '}
                                        {lesson.estimatedTotalMin}m
                                      </span>
                                      {pct >= 100 ? (
                                        <span className="badge badge-emerald">
                                          Mastered ✓
                                        </span>
                                      ) : lesson.id === nextCareerLesson?.id ? (
                                        <span className="badge badge-current-quest">
                                          Current
                                        </span>
                                      ) : null}
                                      {prescribedItem && (
                                        <span className="career-prescribed-badge">
                                          ★ Priority #{prescribedItem.priorityRank}
                                        </span>
                                      )}
                                    </div>
                                    <div className="career-card-title">
                                      {lesson.title}
                                    </div>
                                  </div>
                                </div>

                                <p className="career-card-summary">
                                  {lesson.summary}
                                </p>

                                <div className="career-stage-segments-block">
                                  <div className="career-stage-segments-meta">
                                    <span>{lesson.targetDimensions[0]}</span>
                                    <span
                                      className="mono"
                                      style={{
                                        color: cardTone.textHex,
                                        fontWeight: 800,
                                      }}
                                    >
                                      {completedCount}/5 stages
                                    </span>
                                  </div>
                                  <div className="career-stage-segments">
                                    {CAREER_FIVE_STAGE_LABELS.map(
                                      (stageLabel, sIdx) => (
                                        <span
                                          key={stageLabel}
                                          className={`career-stage-segment${
                                            progress?.completedStages.includes(
                                              sIdx
                                            )
                                              ? ' is-done'
                                              : ''
                                          }`}
                                          title={stageLabel}
                                        />
                                      )
                                    )}
                                  </div>
                                  <div className="career-footer-nav">
                                    <span className="career-scope-pill">
                                      5-Stage Executive Loop
                                    </span>
                                    {lesson.contentStatus === 'authored' ? (
                                      <Link
                                        href={`/career/lessons/${lesson.id}?track=${selectedTrack}`}
                                        className={`btn ${pct >= 100 ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                                      >
                                        {pct >= 100
                                          ? 'Review Lesson'
                                          : pct > 0
                                            ? 'Continue →'
                                            : 'Start Lesson →'}
                                      </Link>
                                    ) : (
                                      <span className="career-scope-pill">
                                        Wave {lesson.deliveryWave}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="structured-lessons-list">
                          {mod.lessons.map((lesson) => {
                            const progress = progressByLessonId[lesson.id];
                            const stepsDone =
                              progress?.completedStages.length ?? 0;
                            const rowTone =
                              stepsDone >= 5
                                ? 'is-completed'
                                : stepsDone > 0 ||
                                    lesson.id === nextCareerLesson?.id
                                  ? 'is-active'
                                  : 'is-upcoming';
                            const prescribedItem = prescribedByLessonId.get(
                              lesson.id
                            );
                            return (
                              <div
                                key={lesson.id}
                                className={`structured-lesson-row ${rowTone}${prescribedItem ? ' is-prescribed-priority' : ''}`}
                              >
                                <span
                                  className={`structured-lesson-orb mono ${rowTone}`}
                                  aria-hidden="true"
                                >
                                  {stepsDone >= 5 ? (
                                    <Check size={16} />
                                  ) : (
                                    `L${lesson.orderIndex}`
                                  )}
                                </span>
                                <div className="structured-lesson-body">
                                  <div className="structured-lesson-meta-top">
                                    <span className="badge badge-neutral mono">
                                      {lesson.estimatedTotalMin}m
                                    </span>
                                    {prescribedItem && (
                                      <span className="career-prescribed-badge">
                                        ★ Priority #{prescribedItem.priorityRank}
                                      </span>
                                    )}
                                    <span className="structured-lesson-time">
                                      {lesson.targetDimensions
                                        .slice(0, 2)
                                        .join(' · ')}
                                    </span>
                                    <span className="structured-lesson-steps-inline">
                                      <span
                                        className="today-step-dots"
                                        aria-label={`${stepsDone} of 5 stages completed`}
                                      >
                                        {[0, 1, 2, 3, 4].map((dotIdx) => (
                                          <span
                                            key={dotIdx}
                                            className={`today-step-dot ${dotIdx < stepsDone ? 'is-filled' : ''}`}
                                            aria-hidden="true"
                                          />
                                        ))}
                                      </span>
                                      <span className="today-step-count mono">
                                        {stepsDone}/5
                                      </span>
                                    </span>
                                  </div>
                                  <div className="structured-lesson-title">
                                    {lesson.title}
                                  </div>
                                </div>
                                <Link
                                  href={`/career/lessons/${lesson.id}?track=${selectedTrack}`}
                                  className={`btn ${rowTone === 'is-active' ? 'btn-primary' : 'btn-secondary'} btn-sm structured-lesson-cta`}
                                >
                                  {stepsDone >= 5
                                    ? 'Review'
                                    : stepsDone > 0
                                      ? 'Continue →'
                                      : 'Start →'}
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {viewMode === 'roadmap' && mod.lessons.length > 2 && (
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

                      <div className="stage-mastery-footer">
                        <div className="stage-mastery-footer-main">
                          <div className="stage-mastery-footer-head">
                            <span className="stage-mastery-footer-label">
                              STAGE MASTERY
                            </span>
                            <span
                              className="stage-mastery-footer-pct mono"
                              style={{
                                color:
                                  modPct < 20 ? '#065F46' : modTone.textHex,
                              }}
                            >
                              {modPct}%
                            </span>
                          </div>
                          <div
                            className="progress-track stage-mastery-footer-track"
                            role="progressbar"
                            aria-label={`${mod.code} Stage mastery`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={modTone.clampedPct}
                          >
                            <div
                              className={
                                modPct < 20
                                  ? 'progress-fill-emerald'
                                  : modTone.fillClass
                              }
                              style={{ width: modTone.barWidthCss }}
                            />
                          </div>
                        </div>
                        <Link
                          href={modContinueHref}
                          className="btn btn-ghost btn-sm stage-mastery-footer-link"
                        >
                          Continue {mod.code} →
                        </Link>
                      </div>
                    </>
                  )}

                  {mod.phrasebookDossiers && (
                    <>
                      {viewMode === 'roadmap' ? (
                        <div className="career-lessons-grid">
                          {mod.phrasebookDossiers.map((dossier, idx) => {
                            const hidden = !showAllItems && idx >= 2;
                            const pairTotal =
                              dossier.pairs?.length ??
                              dossier.previewPairs.length;
                            return (
                              <div
                                key={dossier.id}
                                className={`career-lesson-card career-quest-card is-authored${hidden ? ' career-stage-collapsed-extra' : ''}`}
                              >
                                <div className="career-quest-card-top">
                                  <svg
                                    width="46"
                                    height="46"
                                    viewBox="0 0 46 46"
                                    aria-hidden="true"
                                    style={{ flexShrink: 0 }}
                                  >
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke="#FDE68A"
                                      strokeWidth="5"
                                    />
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke="#D97706"
                                      strokeWidth="5"
                                      strokeLinecap="round"
                                      strokeDasharray={cardRingCirc.toFixed(1)}
                                      strokeDashoffset="0"
                                      transform="rotate(-90 23 23)"
                                    />
                                    <text
                                      x="23"
                                      y="27"
                                      textAnchor="middle"
                                      fontFamily="var(--font-ibm-plex-mono), monospace"
                                      fontSize="12"
                                      fontWeight="800"
                                      fill="#78350F"
                                    >
                                      D{dossier.orderIndex}
                                    </text>
                                  </svg>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="career-eyebrow">
                                      <span className="career-scope-pill mono">
                                        C7-D{dossier.orderIndex} · {pairTotal}{' '}
                                        Audio Pairs
                                      </span>
                                    </div>
                                    <div className="career-card-title">
                                      {dossier.dossierTitle}
                                    </div>
                                  </div>
                                </div>
                                <p className="career-card-summary">
                                  {dossier.workplaceScope}
                                </p>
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
                      ) : (
                        <div className="structured-lessons-list">
                          {mod.phrasebookDossiers.map((dossier) => {
                            const pairTotal =
                              dossier.pairs?.length ??
                              dossier.previewPairs.length;
                            return (
                              <div
                                key={dossier.id}
                                className="structured-lesson-row is-active"
                              >
                                <span
                                  className="structured-lesson-orb mono is-active"
                                  aria-hidden="true"
                                >
                                  D{dossier.orderIndex}
                                </span>
                                <div className="structured-lesson-body">
                                  <div className="structured-lesson-meta-top">
                                    <span className="badge badge-gold mono">
                                      {pairTotal} Audio Pairs
                                    </span>
                                    <span className="structured-lesson-time">
                                      {dossier.workplaceScope}
                                    </span>
                                  </div>
                                  <div className="structured-lesson-title">
                                    {dossier.dossierTitle}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm structured-lesson-cta"
                                  onClick={() => {
                                    setActiveDossier(dossier);
                                    setDossierTab('pairs');
                                    setDossierSearch('');
                                    setDossierQuizPick('');
                                  }}
                                >
                                  Open Dossier
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {viewMode === 'roadmap' &&
                        mod.phrasebookDossiers.length > 2 && (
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
                      {viewMode === 'roadmap' ? (
                        <div className="career-lessons-grid">
                          {mod.arenaSlots.map((slot, idx) => {
                            const hidden = !showAllItems && idx >= 2;
                            return (
                              <div
                                key={slot.id}
                                className={`career-lesson-card career-quest-card is-authored${hidden ? ' career-stage-collapsed-extra' : ''}`}
                              >
                                <div className="career-quest-card-top">
                                  <svg
                                    width="46"
                                    height="46"
                                    viewBox="0 0 46 46"
                                    aria-hidden="true"
                                    style={{ flexShrink: 0 }}
                                  >
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke="rgba(245,196,105,0.3)"
                                      strokeWidth="5"
                                    />
                                    <circle
                                      cx="23"
                                      cy="23"
                                      r={cardRingR}
                                      fill="none"
                                      stroke="#F5C469"
                                      strokeWidth="5"
                                      strokeLinecap="round"
                                      strokeDasharray={cardRingCirc.toFixed(1)}
                                      strokeDashoffset="0"
                                      transform="rotate(-90 23 23)"
                                    />
                                    <text
                                      x="23"
                                      y="27"
                                      textAnchor="middle"
                                      fontFamily="var(--font-ibm-plex-mono), monospace"
                                      fontSize="12"
                                      fontWeight="800"
                                      fill="#FDE68A"
                                    >
                                      M{idx + 1}
                                    </text>
                                  </svg>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="career-eyebrow">
                                      <span className="career-scope-pill mono">
                                        {slot.id.toUpperCase()} ·{' '}
                                        {slot.durationMin}m
                                      </span>
                                    </div>
                                    <div className="career-card-title">
                                      {slot.title}
                                    </div>
                                  </div>
                                </div>
                                <p className="career-card-summary">
                                  {slot.summary}
                                </p>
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
                      ) : (
                        <div className="structured-lessons-list">
                          {mod.arenaSlots.map((slot, idx) => (
                            <div
                              key={slot.id}
                              className="structured-lesson-row is-active"
                            >
                              <span
                                className="structured-lesson-orb mono is-active"
                                aria-hidden="true"
                              >
                                M{idx + 1}
                              </span>
                              <div className="structured-lesson-body">
                                <div className="structured-lesson-meta-top">
                                  <span className="badge badge-gold mono">
                                    {slot.durationMin}m
                                  </span>
                                  <span className="structured-lesson-time">
                                    {slot.trackScopeLabel}
                                  </span>
                                </div>
                                <div className="structured-lesson-title">
                                  {slot.title}
                                </div>
                              </div>
                              <Link
                                href={`/career/simulations/${slot.id}?track=${selectedTrack}`}
                                className="btn btn-primary btn-sm structured-lesson-cta"
                              >
                                Launch Simulation
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}

                      {viewMode === 'roadmap' && mod.arenaSlots.length > 2 && (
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
