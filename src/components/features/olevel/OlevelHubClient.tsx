'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type CSSProperties,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  ListTree,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  submitOlevelDiagnosticTriageAction,
  updateOlevelPreferencesAction,
} from '@/lib/olevel/actions';
import { evaluateOlevelDossierForgeAttempt } from '@/lib/olevel/corpus-dossiers-arena';
import {
  buildOlevelPrescriptionFromSavedAos,
  OLEVEL_DIAGNOSTIC_ITEMS,
  OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC,
} from '@/lib/olevel/diagnostic-triage';
import {
  computeOlevelLessonCompletionPct,
  evaluateOlevelGradeSimulator,
  OLEVEL_FIVE_STAGES,
  OLEVEL_TARGET_GRADE_OPTIONS,
  OLEVEL_TRACK_ORDER,
  OLEVEL_TRACK_PROFILES,
} from '@/lib/olevel/mark-scheme-math';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  OlevelAssessmentObjective,
  OlevelDiagnosticEvaluation,
  OlevelDossierForgeEvaluation,
  OlevelExamTrackId,
  OlevelGenreDossierItem,
  OlevelHubCatalogData,
  OlevelLessonProgressRecord,
  OlevelMockAttemptSummary,
  OlevelModuleId,
  OlevelStudentPreferences,
  OlevelTargetGradeId,
} from '@/types/olevel';

interface OlevelHubClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  catalog: OlevelHubCatalogData;
  initialPreferences: OlevelStudentPreferences;
  progressByLessonId: Record<string, OlevelLessonProgressRecord>;
  dueRecallCount: number;
  recentMockAttempts?: OlevelMockAttemptSummary[];
}

type OlevelHubViewMode = 'roadmap' | 'structured';
type OlevelStageGroupFilter = 'all' | 'reading' | 'writing' | 'capstone';

const OLEVEL_STAGE_GROUP_FILTERS: ReadonlyArray<{
  id: OlevelStageGroupFilter;
  label: string;
  moduleIds: readonly OlevelModuleId[];
}> = [
  {
    id: 'all',
    label: 'All Stages (OB1–OB8)',
    moduleIds: ['ob1', 'ob2', 'ob3', 'ob4', 'ob5', 'ob6', 'ob7', 'ob8'],
  },
  {
    id: 'reading',
    label: 'Reading & Summary (OB1–OB3)',
    moduleIds: ['ob1', 'ob2', 'ob3'],
  },
  {
    id: 'writing',
    label: 'Directed & Composition (OB4–OB5)',
    moduleIds: ['ob4', 'ob5'],
  },
  {
    id: 'capstone',
    label: 'Board SLOs, Lexis & Mocks (OB6–OB8)',
    moduleIds: ['ob6', 'ob7', 'ob8'],
  },
];

function buildDefaultComponentScores(
  track: OlevelExamTrackId
): Record<string, number> {
  const profile = OLEVEL_TRACK_PROFILES[track];
  const out: Record<string, number> = {};
  for (const comp of profile.components) {
    out[comp.id] = Math.round(comp.rawMaxMarks * 0.78);
  }
  return out;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function OlevelHubClient({
  studentFirstName,
  initialUrduSupport,
  catalog,
  initialPreferences,
  progressByLessonId,
  dueRecallCount,
  recentMockAttempts = [],
}: OlevelHubClientProps) {
  void studentFirstName;
  void initialUrduSupport;

  const router = useRouter();
  const { showToast } = useToast();
  const [isSavingPref, startPrefTransition] = useTransition();
  const [isSubmittingTriage, startTriageTransition] = useTransition();

  const [selectedTrack, setSelectedTrack] = useState<OlevelExamTrackId>(
    initialPreferences.selectedTrack
  );
  const [targetGrade, setTargetGrade] = useState<OlevelTargetGradeId>(
    initialPreferences.targetGrade
  );
  const [viewMode, setViewMode] = useState<OlevelHubViewMode>('roadmap');
  const [stageGroupFilter, setStageGroupFilter] =
    useState<OlevelStageGroupFilter>('all');

  // Co-located Grade & Threshold Verifier state (default-collapsed)
  const [verifierOpen, setVerifierOpen] = useState(false);
  const [componentScores, setComponentScores] = useState<Record<string, number>>(
    () => buildDefaultComponentScores(initialPreferences.selectedTrack)
  );
  const [speakingRaw, setSpeakingRaw] = useState<number>(34);

  // 10-Min Diagnostic Triage & Guided Priority Path state
  const [triageCompletedAt, setTriageCompletedAt] = useState<string | null>(
    initialPreferences.triageCompletedAt
  );
  const [savedWeakestAos, setSavedWeakestAos] = useState<
    OlevelAssessmentObjective[]
  >(initialPreferences.weakestAos);
  const [liveTriageEval, setLiveTriageEval] =
    useState<OlevelDiagnosticEvaluation | null>(null);
  const [triageDrawerOpen, setTriageDrawerOpen] = useState(false);
  const [triageModalOpen, setTriageModalOpen] = useState(false);
  const [triageStepIdx, setTriageStepIdx] = useState(0);
  const [triageAnswers, setTriageAnswers] = useState<Record<string, string>>({});
  const [triageSecondsLeft, setTriageSecondsLeft] = useState(
    OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC
  );

  // OB7 Dossier modal
  const [activeDossier, setActiveDossier] =
    useState<OlevelGenreDossierItem | null>(null);
  const [dossierTab, setDossierTab] = useState<'pairs' | 'forge' | 'quiz'>(
    'pairs'
  );
  const [forgeDraft, setForgeDraft] = useState('');
  const [forgeEval, setForgeEval] =
    useState<OlevelDossierForgeEvaluation | null>(null);
  const [showForgeModel, setShowForgeModel] = useState(false);
  const [dossierQuizPick, setDossierQuizPick] = useState('');

  const latestAttemptBySlotId = useMemo(() => {
    const map: Record<string, OlevelMockAttemptSummary> = {};
    for (const att of recentMockAttempts) {
      if (!map[att.slotId]) map[att.slotId] = att;
    }
    return map;
  }, [recentMockAttempts]);

  const handleOpenDossier = (dossier: OlevelGenreDossierItem) => {
    setActiveDossier(dossier);
    setDossierTab('pairs');
    setForgeDraft('');
    setForgeEval(null);
    setShowForgeModel(false);
    setDossierQuizPick('');
  };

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
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    if (!triageModalOpen || liveTriageEval !== null || triageSecondsLeft <= 0) {
      return;
    }
    const id = window.setInterval(() => {
      setTriageSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [triageModalOpen, liveTriageEval, triageSecondsLeft]);

  const trackProfile = OLEVEL_TRACK_PROFILES[selectedTrack];

  const allSkillLessons = useMemo(
    () => catalog.modules.flatMap((m) => m.lessons ?? []),
    [catalog.modules]
  );

  const masteredLessonsCount = useMemo(
    () =>
      allSkillLessons.filter(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) >= 5
      ).length,
    [allSkillLessons, progressByLessonId]
  );

  const overallPct = useMemo(() => {
    const totalStages = allSkillLessons.length * 5;
    if (totalStages <= 0) return 0;
    const completed = allSkillLessons.reduce(
      (sum, l) => sum + (progressByLessonId[l.id]?.completedStages.length ?? 0),
      0
    );
    return Math.round((completed / totalStages) * 100);
  }, [allSkillLessons, progressByLessonId]);

  const firstIncompleteModuleId = useMemo<OlevelModuleId>(() => {
    for (const mod of catalog.modules) {
      if (!mod.lessons || mod.lessons.length === 0) continue;
      const hasIncomplete = mod.lessons.some(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      );
      if (hasIncomplete) return mod.id;
    }
    return 'ob1';
  }, [catalog.modules, progressByLessonId]);

  const [openModules, setOpenModules] = useState<
    Record<OlevelModuleId, boolean>
  >(() => ({
    ob1: firstIncompleteModuleId === 'ob1',
    ob2: firstIncompleteModuleId === 'ob2',
    ob3: firstIncompleteModuleId === 'ob3',
    ob4: firstIncompleteModuleId === 'ob4',
    ob5: firstIncompleteModuleId === 'ob5',
    ob6: firstIncompleteModuleId === 'ob6',
    ob7: false,
    ob8: false,
  }));

  const [expandedAllItems, setExpandedAllItems] = useState<
    Record<OlevelModuleId, boolean>
  >({
    ob1: false,
    ob2: false,
    ob3: false,
    ob4: false,
    ob5: false,
    ob6: false,
    ob7: false,
    ob8: false,
  });

  const nextLesson = useMemo(() => {
    return (
      allSkillLessons.find(
        (l) =>
          l.contentStatus === 'authored' &&
          (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      ) ?? allSkillLessons[0]
    );
  }, [allSkillLessons, progressByLessonId]);

  const nextLessonCode = nextLesson
    ? `${nextLesson.moduleCode}-L${nextLesson.orderIndex}`
    : 'OB1-L1';
  const nextLessonHref = `/olevel/lessons/${nextLesson?.id ?? 'ob1-l1'}?track=${selectedTrack}`;

  const prescribedRoadmap = useMemo(() => {
    if (liveTriageEval) return liveTriageEval.prescribedLessons;
    if (triageCompletedAt || savedWeakestAos.length > 0) {
      return buildOlevelPrescriptionFromSavedAos(savedWeakestAos);
    }
    return [];
  }, [liveTriageEval, triageCompletedAt, savedWeakestAos]);

  const prescribedByLessonId = useMemo(
    () => new Map(prescribedRoadmap.map((item) => [item.lessonId, item])),
    [prescribedRoadmap]
  );

  const gradeVerdict = useMemo(
    () =>
      evaluateOlevelGradeSimulator({
        track: selectedTrack,
        targetGrade,
        componentRawScores: componentScores,
        speakingEndorsementRaw: speakingRaw,
      }),
    [selectedTrack, targetGrade, componentScores, speakingRaw]
  );

  const visibleModules = useMemo(() => {
    if (stageGroupFilter === 'all') return catalog.modules;
    const grp = OLEVEL_STAGE_GROUP_FILTERS.find(
      (g) => g.id === stageGroupFilter
    );
    if (!grp) return catalog.modules;
    return catalog.modules.filter((m) => grp.moduleIds.includes(m.id));
  }, [catalog.modules, stageGroupFilter]);

  const allVisibleOpen = useMemo(
    () => visibleModules.every((m) => openModules[m.id]),
    [visibleModules, openModules]
  );

  const syncUrl = useCallback(
    (
      nextTrack: OlevelExamTrackId,
      nextGrade: OlevelTargetGradeId,
      nextView: OlevelHubViewMode
    ) => {
      const params = new URLSearchParams();
      params.set('track', nextTrack);
      params.set('grade', nextGrade);
      if (nextView === 'structured') {
        params.set('view', 'structured');
      }
      router.replace(`/olevel?${params.toString()}`, { scroll: false });
    },
    [router]
  );

  function handleSelectTrack(nextTrack: OlevelExamTrackId) {
    setSelectedTrack(nextTrack);
    setComponentScores(buildDefaultComponentScores(nextTrack));
    syncUrl(nextTrack, targetGrade, viewMode);
    startPrefTransition(async () => {
      const res = await updateOlevelPreferencesAction({
        selectedTrack: nextTrack,
        targetGrade,
      });
      if (!res.ok && res.error) {
        showToast(res.error, 'warn');
      }
    });
  }

  function handleSelectGrade(nextGrade: OlevelTargetGradeId) {
    setTargetGrade(nextGrade);
    syncUrl(selectedTrack, nextGrade, viewMode);
    startPrefTransition(async () => {
      const res = await updateOlevelPreferencesAction({
        selectedTrack,
        targetGrade: nextGrade,
      });
      if (!res.ok && res.error) {
        showToast(res.error, 'warn');
      }
    });
  }

  function handleViewModeChange(nextView: OlevelHubViewMode) {
    setViewMode(nextView);
    syncUrl(selectedTrack, targetGrade, nextView);
  }

  function handleToggleExpandAll() {
    const targetOpen = !allVisibleOpen;
    setOpenModules((prev) => {
      const next = { ...prev };
      for (const m of visibleModules) {
        next[m.id] = targetOpen;
      }
      return next;
    });
  }

  function handleOpenDiagnosticModal() {
    setLiveTriageEval(null);
    setTriageAnswers({});
    setTriageStepIdx(0);
    setTriageSecondsLeft(OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC);
    setTriageModalOpen(true);
  }

  function handleSubmitDiagnostic() {
    startTriageTransition(async () => {
      const res = await submitOlevelDiagnosticTriageAction({
        track: selectedTrack,
        answers: triageAnswers,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not score diagnostic.', 'warn');
        return;
      }
      setLiveTriageEval(res.evaluation);
      setTriageCompletedAt(new Date().toISOString());
      setSavedWeakestAos(res.evaluation.weakestAos);
      setTriageDrawerOpen(true);
      showToast(
        `Diagnostic complete (${res.evaluation.accuracyPct}% · ${res.evaluation.estimatedBaselineGrade}). Your Priority Path is now highlighted!`,
        'success'
      );
    });
  }

  function handleJumpToGradeVerifier() {
    setVerifierOpen(true);
    window.requestAnimationFrame(() => {
      const panel = document.getElementById('olevel-grade-verifier-panel');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  const overallTone = getProgressTone(overallPct);
  const heroRingR = 20;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const heroRingOffset = heroRingCirc * (1 - overallPct / 100);
  const stageRingR = 19;
  const stageRingCirc = 2 * Math.PI * stageRingR;
  const cardRingR = 18;
  const cardRingCirc = 2 * Math.PI * cardRingR;

  const activeTriageItem =
    OLEVEL_DIAGNOSTIC_ITEMS[triageStepIdx] ?? OLEVEL_DIAGNOSTIC_ITEMS[0]!;
  const triageAnsweredCount = OLEVEL_DIAGNOSTIC_ITEMS.filter((it) =>
    Boolean(triageAnswers[it.id])
  ).length;

  return (
    <div className="olevel-hub-shell">
      {/* Minimalist 2-Line Hero Command Bar (Unified with All Units & UI-HUB-DECLUTTER) */}
      <header className="olevel-hero-banner" data-tour="olevel-hub-hero">
        <div className="olevel-hero-command-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={48} variant="natural" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 className="olevel-hero-title">
                O-Level, IGCSE &amp; Board English Studio
              </h1>
              <div className="world-map-focus-row">
                <span className="world-map-focus-label">
                  Current Focus: <strong>{nextLessonCode}</strong>
                </span>
                <Link href={nextLessonHref} className="world-ielts-hero-pill">
                  <span>
                    {masteredLessonsCount === 0 && nextLessonCode === 'OB1-L1'
                      ? 'Start OB1-L1 →'
                      : `Continue ${nextLessonCode} →`}
                  </span>
                </Link>
                {!triageCompletedAt && !liveTriageEval ? (
                  <button
                    type="button"
                    className="hero-ghost-action-pill"
                    onClick={handleOpenDiagnosticModal}
                  >
                    <ClipboardCheck size={12} aria-hidden="true" />
                    <span>10-Min Baseline Check</span>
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
                    {overallPct}%
                  </text>
                </svg>

                <div className="world-map-overall-stat mono">
                  {masteredLessonsCount}/{catalog.totalSkillLessons} Mastered (
                  {overallPct}%)
                </div>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Overall O-Level and Board mastery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overallPct}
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
              aria-label="O-Level Hub Display Mode"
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
        <div className="world-map-filter-toolbar">
          <div
            className="world-map-stage-filters"
            role="group"
            aria-label="Filter O-Level curriculum stages"
          >
            {OLEVEL_STAGE_GROUP_FILTERS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                className={`world-stage-pill ${stageGroupFilter === grp.id ? 'active' : ''}`}
                aria-pressed={stageGroupFilter === grp.id}
                onClick={() => setStageGroupFilter(grp.id)}
              >
                {grp.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="accordion-expand-all-btn is-inline-hero"
            onClick={handleToggleExpandAll}
          >
            <span>{allVisibleOpen ? 'Collapse All' : 'Expand All'}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`accordion-chevron-icon ${allVisibleOpen ? 'is-rotated' : ''}`}
            />
          </button>
        </div>
      </header>

      {/* Cohesive Track & Grade Threshold Policy Bar */}
      <section
        className="olevel-controls-card"
        data-tour="olevel-track-controls"
        aria-label="Exam Track and Grade Threshold Settings"
      >
        <div className="olevel-compact-bar-row">
          <div
            className="olevel-track-pills"
            role="group"
            aria-label="Select Exam Track"
          >
            {OLEVEL_TRACK_ORDER.map((trackId) => {
              const prof = OLEVEL_TRACK_PROFILES[trackId];
              return (
                <button
                  key={trackId}
                  type="button"
                  disabled={isSavingPref}
                  aria-pressed={selectedTrack === trackId}
                  className={`olevel-track-btn${selectedTrack === trackId ? ' is-active' : ''}`}
                  onClick={() => handleSelectTrack(trackId)}
                >
                  {prof.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="olevel-grade-cluster">
            <label htmlFor="olevelTargetGradeSelect" className="sr-only">
              Target Exam Grade
            </label>
            <div className="olevel-select-wrap">
              <select
                id="olevelTargetGradeSelect"
                className="olevel-select"
                value={targetGrade}
                disabled={isSavingPref}
                onChange={(e) =>
                  handleSelectGrade(e.target.value as OlevelTargetGradeId)
                }
              >
                {OLEVEL_TARGET_GRADE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={15} strokeWidth={2.5} />
              </span>
            </div>

            <button
              type="button"
              data-tour="olevel-grade-verifier"
              className="btn btn-outline-teal btn-sm"
              aria-expanded={verifierOpen}
              onClick={() => setVerifierOpen((prev) => !prev)}
            >
              <Scale size={14} aria-hidden="true" />
              <span>
                {verifierOpen
                  ? 'Hide Grade Verifier'
                  : 'Verify Marks & Grade Thresholds'}
              </span>
              {verifierOpen ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="olevel-policy-ribbon">
          <span className="olevel-policy-chip is-gold mono">
            {trackProfile.syllabusWindow}
          </span>
          {trackProfile.quickPolicyRibbon.map((badge) => (
            <span key={badge} className="olevel-policy-chip">
              {badge}
            </span>
          ))}
        </div>

        {/* Default-Collapsed Live Weighted Mark & Grade Threshold Simulator */}
        {verifierOpen ? (
          <div
            id="olevel-grade-verifier-panel"
            className="olevel-inline-drawer"
          >
            <div className="olevel-guided-path-row">
              <div>
                <div className="olevel-card-title">
                  {trackProfile.fullName} — Live Mark &amp; Threshold Verifier
                </div>
                <p className="olevel-card-summary">
                  Enter mock or school test raw marks below to check exact
                  weighted totals ({trackProfile.totalWeightedMarks} weighted
                  marks) and target gap.
                </p>
              </div>
              <span className="olevel-policy-chip is-gold mono">
                Total: {gradeVerdict.achievedWeightedMarks}/
                {gradeVerdict.maxWeightedMarks} ({gradeVerdict.overallPct}%)
              </span>
            </div>

            <div className="olevel-sim-inputs-grid">
              {trackProfile.components.map((comp) => (
                <div key={comp.id} className="olevel-sim-field">
                  <label htmlFor={`olevel-comp-${comp.id}`}>{comp.label}</label>
                  <input
                    id={`olevel-comp-${comp.id}`}
                    type="number"
                    min={0}
                    max={comp.rawMaxMarks}
                    className="olevel-sim-input mono"
                    value={componentScores[comp.id] ?? 0}
                    onChange={(e) => {
                      const val = Math.max(
                        0,
                        Math.min(
                          comp.rawMaxMarks,
                          Number.parseInt(e.target.value || '0', 10) || 0
                        )
                      );
                      setComponentScores((prev) => ({
                        ...prev,
                        [comp.id]: val,
                      }));
                    }}
                  />
                  <span className="olevel-card-summary">{comp.summaryNote}</span>
                </div>
              ))}

              {selectedTrack === 'igcse_0510' ||
              selectedTrack === 'igcse_0500' ? (
                <div className="olevel-sim-field">
                  <label htmlFor="olevel-speaking-endorsement">
                    Separate Oral Endorsement (/40 · 0% Written Weight)
                  </label>
                  <input
                    id="olevel-speaking-endorsement"
                    type="number"
                    min={0}
                    max={40}
                    className="olevel-sim-input mono"
                    value={speakingRaw}
                    onChange={(e) =>
                      setSpeakingRaw(
                        Math.max(
                          0,
                          Math.min(
                            40,
                            Number.parseInt(e.target.value || '0', 10) || 0
                          )
                        )
                      )
                    }
                  />
                  <span className="olevel-card-summary">
                    {trackProfile.speakingEndorsementNote}
                  </span>
                </div>
              ) : null}
            </div>

            <div
              className={`olevel-verdict-banner${gradeVerdict.meetsTarget ? '' : ' is-gap'}`}
              role="status"
            >
              <div className="olevel-verdict-head">
                <span>
                  Predicted Grade: {gradeVerdict.predictedGrade} (
                  {gradeVerdict.achievedWeightedMarks}/
                  {gradeVerdict.maxWeightedMarks})
                  {gradeVerdict.speakingEndorsementGrade
                    ? ` · Oral Endorsement: ${gradeVerdict.speakingEndorsementGrade}`
                    : ''}
                </span>
                <span className="mono">
                  Target {gradeVerdict.targetGradeLabel} requires{' '}
                  {gradeVerdict.targetRequiredMarks}+
                </span>
              </div>
              <p className="olevel-card-summary" style={{ color: 'inherit' }}>
                {gradeVerdict.roiAdvice}
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {/* In-Workflow Guided Priority Path Bar (Directly Above OB1–OB8) */}
      <section
        id="olevel-guided-path-bar"
        className="olevel-guided-path-bar"
        data-tour="olevel-diagnostic-triage"
        aria-label="O-Level Recommended Priority Study Path"
      >
        {!triageCompletedAt && !liveTriageEval ? (
          <div className="olevel-guided-path-row">
            <div className="olevel-guided-path-copy">
              <Target size={16} aria-hidden="true" />
              <span>
                <strong>Pinpoint your fastest grade jump:</strong> Take the
                10-Min 12-Case Diagnostic Triage to highlight your top 3
                priority lessons across OB1–OB6.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleOpenDiagnosticModal}
            >
              <span>Start 10-Min Diagnostic →</span>
            </button>
          </div>
        ) : (
          <>
            <div className="olevel-guided-path-row">
              <div className="olevel-guided-chips-wrap">
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#065F46',
                  }}
                >
                  <Target size={14} aria-hidden="true" />
                  <span>Your Priority Path:</span>
                </span>
                {prescribedRoadmap.map((item) => (
                  <Link
                    key={item.lessonId}
                    href={`/olevel/lessons/${item.lessonId}?track=${selectedTrack}`}
                    className="olevel-priority-path-chip"
                  >
                    <span className="mono">
                      #{item.priorityRank} {item.lessonId.toUpperCase()}
                    </span>
                    <span>· {item.lessonTitle} →</span>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                aria-expanded={triageDrawerOpen}
                onClick={() => setTriageDrawerOpen((prev) => !prev)}
              >
                <span>
                  {triageDrawerOpen
                    ? 'Hide details'
                    : `Why these ${prescribedRoadmap.length}?`}
                </span>
                {triageDrawerOpen ? (
                  <ChevronUp size={14} aria-hidden="true" />
                ) : (
                  <ChevronDown size={14} aria-hidden="true" />
                )}
              </button>
            </div>

            {triageDrawerOpen ? (
              <div className="olevel-inline-drawer">
                <div className="olevel-guided-path-row">
                  <div>
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-policy-chip">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Diagnostic Complete ✓</span>
                      </span>
                      {liveTriageEval ? (
                        <span className="olevel-policy-chip is-gold mono">
                          {liveTriageEval.correctCount}/
                          {liveTriageEval.totalCount} (
                          {liveTriageEval.accuracyPct}%) ·{' '}
                          {liveTriageEval.estimatedBaselineGrade}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
                      Personalized OB1–OB6 High-ROI Study Prescription
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={handleOpenDiagnosticModal}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Retake 10-Min Triage</span>
                  </button>
                </div>

                <div className="olevel-prescription-grid">
                  {prescribedRoadmap.map((item) => (
                    <Link
                      key={item.lessonId}
                      href={`/olevel/lessons/${item.lessonId}?track=${selectedTrack}`}
                      className="olevel-prescription-card"
                    >
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-prescribed-badge">
                          ★ Priority #{item.priorityRank}
                        </span>
                        <span className="olevel-policy-chip mono">
                          {item.errorGenomeId}
                        </span>
                      </div>
                      <div className="olevel-card-title">{item.lessonTitle}</div>
                      <p className="olevel-card-summary">{item.reason}</p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Signature OB1–OB8 Stage Command Accordions */}
      <section className="olevel-modules-stack" data-tour="olevel-modules-list">
        {visibleModules.map((mod) => {
          const isOpen = openModules[mod.id];
          const isShowingAll = expandedAllItems[mod.id];
          const isCapstone = mod.id === 'ob8';
          const itemCount =
            mod.lessons?.length ??
            mod.dossiers?.length ??
            mod.mockSlots?.length ??
            0;
          const modMasteredCount = mod.lessons
            ? mod.lessons.filter(
                (l) =>
                  (progressByLessonId[l.id]?.completedStages.length ?? 0) >= 5
              ).length
            : mod.dossiers
              ? mod.dossiers.length
              : 0;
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
          const isCurrentStageMod = mod.id === firstIncompleteModuleId;
          const modPrescribedCount = mod.lessons
            ? mod.lessons.filter((l) => prescribedByLessonId.has(l.id)).length
            : 0;
          const modFirstLesson =
            mod.lessons?.find(
              (l) =>
                (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
            ) ?? mod.lessons?.[0];
          const modContinueHref = modFirstLesson
            ? `/olevel/lessons/${modFirstLesson.id}?track=${selectedTrack}`
            : `/olevel/lessons/ob1-l1?track=${selectedTrack}`;

          return (
            <article
              key={mod.id}
              className={`olevel-module-card${isCapstone ? ' is-capstone' : ''}`}
              style={
                {
                  '--olevel-stage-accent': mod.accentHex,
                  '--olevel-stage-tint': mod.tintHex,
                } as CSSProperties
              }
            >
              <div className="olevel-stage-banner-row">
                <button
                  type="button"
                  className="olevel-module-header-btn"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setOpenModules((prev) => ({
                      ...prev,
                      [mod.id]: !prev[mod.id],
                    }))
                  }
                >
                  <div className="olevel-module-header-left-wrap">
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

                    <div className="olevel-module-header-left">
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-code-pill mono">
                          STAGE {mod.stageNumber} · {mod.code}
                        </span>
                        {isCurrentStageMod ? (
                          <span className="badge badge-current-stage">
                            Current Stage
                          </span>
                        ) : null}
                        {modPrescribedCount > 0 ? (
                          <span className="olevel-prescribed-badge">
                            ★ {modPrescribedCount} Priority
                          </span>
                        ) : null}
                      </div>
                      <h2 className="olevel-module-title">{mod.title}</h2>
                      <p className="olevel-module-subtitle">{mod.subtitle}</p>
                    </div>
                  </div>

                  <div className="olevel-module-header-right">
                    <span className="badge badge-neutral mono stage-completed-pill">
                      {modMasteredCount}/{itemCount}{' '}
                      {mod.lessons
                        ? 'Completed'
                        : mod.dossiers
                          ? 'Dossiers'
                          : 'Arena Modes'}
                    </span>
                    <span
                      className={`olevel-chevron-medallion${isCapstone ? ' is-capstone' : ''}`}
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

                {isCurrentStageMod && !isOpen ? (
                  <div className="stage-banner-quick-action">
                    <Link
                      href={modContinueHref}
                      className="btn btn-secondary btn-sm stage-go-active-btn"
                    >
                      Continue {mod.code} →
                    </Link>
                  </div>
                ) : null}
              </div>

              {isOpen ? (
                <div className="olevel-module-body">
                  {/* Skill Lessons OB1–OB6 — Map & Syllabus Dual View */}
                  {mod.lessons ? (
                    <>
                      {viewMode === 'roadmap' ? (
                        <div className="olevel-lessons-grid">
                          {mod.lessons.map((lesson, idx) => {
                            const collapsedExtra = !isShowingAll && idx >= 2;
                            const progress = progressByLessonId[lesson.id];
                            const completedCount =
                              progress?.completedStages.length ?? 0;
                            const pct = progress
                              ? computeOlevelLessonCompletionPct(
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
                            const isAuthored =
                              lesson.contentStatus === 'authored';

                            return (
                              <div
                                key={lesson.id}
                                className={`olevel-quest-card${prescribedItem ? ' is-prescribed-priority' : ''}${collapsedExtra ? ' olevel-stage-collapsed-extra' : ''}`}
                              >
                                <div className="olevel-quest-card-top">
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
                                      strokeDashoffset={cardRingOffset.toFixed(1)}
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
                                    <div className="olevel-module-eyebrow">
                                      <span className="olevel-policy-chip mono">
                                        {mod.code}-L{lesson.orderIndex} ·{' '}
                                        {lesson.estimatedTotalMin}m
                                      </span>
                                      {pct >= 100 ? (
                                        <span className="badge badge-emerald">
                                          Mastered ✓
                                        </span>
                                      ) : lesson.id === nextLesson?.id ? (
                                        <span className="badge badge-current-quest">
                                          Current
                                        </span>
                                      ) : null}
                                      {prescribedItem ? (
                                        <span className="olevel-prescribed-badge">
                                          ★ Priority #{prescribedItem.priorityRank}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="olevel-card-title">
                                      {lesson.title}
                                    </div>
                                  </div>
                                </div>

                                {prescribedItem ? (
                                  <p className="olevel-prescribed-note">
                                    Diagnostic Focus: {prescribedItem.reason}
                                  </p>
                                ) : null}

                                <p className="olevel-card-summary">
                                  {lesson.summary}
                                </p>

                                <div className="olevel-stage-segments-block">
                                  <div className="olevel-stage-segments-meta">
                                    <span>5-Stage Exam Loop</span>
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
                                  <div className="olevel-stage-segments">
                                    {OLEVEL_FIVE_STAGES.map((st) => (
                                      <span
                                        key={st.key}
                                        className={`olevel-stage-segment${
                                          progress?.completedStages.includes(
                                            st.index
                                          )
                                            ? ' is-done'
                                            : ''
                                        }`}
                                        title={st.label}
                                      />
                                    ))}
                                  </div>
                                  <div className="olevel-card-footer">
                                    <span className="olevel-policy-chip mono">
                                      {lesson.errorGenomeFocus[0]}
                                    </span>
                                    {isAuthored ? (
                                      <Link
                                        href={`/olevel/lessons/${lesson.id}?track=${selectedTrack}`}
                                        className={`btn ${pct >= 100 ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                                      >
                                        <span>
                                          {pct >= 100
                                            ? 'Review Lesson'
                                            : pct > 0
                                              ? 'Continue →'
                                              : 'Start Lesson →'}
                                        </span>
                                      </Link>
                                    ) : (
                                      <Link
                                        href={`/olevel/lessons/${lesson.id}?track=${selectedTrack}`}
                                        className="btn btn-secondary btn-sm"
                                      >
                                        <span>
                                          Preview Wave OB-{lesson.deliveryWave}
                                        </span>
                                      </Link>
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
                                : stepsDone > 0 || lesson.id === nextLesson?.id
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
                                    {prescribedItem ? (
                                      <span className="olevel-prescribed-badge">
                                        ★ Priority #{prescribedItem.priorityRank}
                                      </span>
                                    ) : null}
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
                                  href={`/olevel/lessons/${lesson.id}?track=${selectedTrack}`}
                                  className={`btn ${rowTone === 'is-active' ? 'btn-primary' : 'btn-secondary'} btn-sm structured-lesson-cta`}
                                >
                                  {lesson.contentStatus === 'authored'
                                    ? stepsDone >= 5
                                      ? 'Review'
                                      : stepsDone > 0
                                        ? 'Continue →'
                                        : 'Start →'
                                    : `Wave OB-${lesson.deliveryWave}`}
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {viewMode === 'roadmap' && itemCount > 2 ? (
                        <button
                          type="button"
                          className="olevel-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? 'Show Focused 2-Lesson Preview ▴'
                            : `Show All ${itemCount} Lessons ▾`}
                        </button>
                      ) : null}

                      <div className="olevel-stage-mastery-footer">
                        <span>STAGE MASTERY · {mod.code}</span>
                        <span className="mono">
                          {modMasteredCount}/{itemCount} Lessons ({modPct}%)
                        </span>
                      </div>
                    </>
                  ) : null}

                  {/* OB7 12 Command-Word, Sensory & Writer's-Effect Dossiers */}
                  {mod.dossiers ? (
                    <>
                      <div className="olevel-lessons-grid">
                        {mod.dossiers.map((dossier, idx) => {
                          const collapsedExtra = !isShowingAll && idx >= 2;
                          return (
                            <div
                              key={dossier.id}
                              className={`olevel-quest-card${collapsedExtra ? ' olevel-stage-collapsed-extra' : ''}`}
                            >
                              <div className="olevel-quest-card-top">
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
                                  <div className="olevel-module-eyebrow">
                                    <span className="olevel-policy-chip is-gold">
                                      {dossier.categoryLabel}
                                    </span>
                                  </div>
                                  <div className="olevel-card-title">
                                    {dossier.title}
                                  </div>
                                </div>
                              </div>
                              <p className="olevel-card-summary">
                                {dossier.summary}
                              </p>
                              <div className="olevel-card-footer">
                                <span className="olevel-policy-chip">
                                  {dossier.fullPairs?.length ??
                                    dossier.previewPairs.length}{' '}
                                  Audio Pairs · Active Forge
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-outline-teal btn-sm"
                                  onClick={() => handleOpenDossier(dossier)}
                                >
                                  <BookOpen size={14} aria-hidden="true" />
                                  <span>Open Dossier Lab</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {itemCount > 2 ? (
                        <button
                          type="button"
                          className="olevel-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? 'Show Focused 2-Dossier Preview ▴'
                            : `Show All ${itemCount} Dossiers ▾`}
                        </button>
                      ) : null}
                    </>
                  ) : null}

                  {/* OB8 Timed Mock Arena & Mirrored Grade Threshold Shortcut */}
                  {mod.mockSlots ? (
                    <>
                      <div className="olevel-ob8-sim-strip">
                        <div>
                          <span className="olevel-policy-chip is-gold">
                            {trackProfile.shortLabel}
                          </span>{' '}
                          <span>
                            Simulate Paper 1, Paper 2, IGCSE 0510 150-mark
                            weights, or FBISE 100-mark totals against official
                            grade thresholds.
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={handleJumpToGradeVerifier}
                        >
                          <ShieldCheck size={14} aria-hidden="true" />
                          <span>Verify Mock Marks &amp; Thresholds</span>
                        </button>
                      </div>

                      <div className="olevel-lessons-grid">
                        {mod.mockSlots.map((slot, idx) => {
                          const collapsedExtra = !isShowingAll && idx >= 2;
                          const isVault = slot.mode === 'spaced_recall_vault';
                          const latest = latestAttemptBySlotId[slot.id];
                          return (
                            <div
                              key={slot.id}
                              className={`olevel-quest-card${collapsedExtra ? ' olevel-stage-collapsed-extra' : ''}`}
                            >
                              <div className="olevel-quest-card-top">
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
                                    stroke={latest ? '#A7F3D0' : '#FDE68A'}
                                    strokeWidth="5"
                                  />
                                  <text
                                    x="23"
                                    y="27"
                                    textAnchor="middle"
                                    fontFamily="var(--font-ibm-plex-mono), monospace"
                                    fontSize="12"
                                    fontWeight="800"
                                    fill="#0F766E"
                                  >
                                    M{slot.orderIndex}
                                  </text>
                                </svg>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="olevel-module-eyebrow">
                                    <span className="olevel-policy-chip mono">
                                      <Clock size={12} aria-hidden="true" />{' '}
                                      {slot.durationMin}m · {slot.totalMarksLabel}
                                    </span>
                                    {isVault && dueRecallCount > 0 ? (
                                      <span className="olevel-prescribed-badge">
                                        {dueRecallCount} Due Now
                                      </span>
                                    ) : latest ? (
                                      <span className="badge badge-emerald mono">
                                        {latest.predictedGrade} ({latest.achievedMarks}/
                                        {latest.maxMarks})
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="olevel-card-title">
                                    {slot.title}
                                  </div>
                                </div>
                              </div>
                              <p className="olevel-card-summary">
                                {slot.summary}
                              </p>
                              <div className="olevel-card-footer">
                                <span className="olevel-policy-chip is-gold">
                                  {isVault
                                    ? '1d–14d Vault · 15s Spoken Gate'
                                    : 'Form A & Form B Live'}
                                </span>
                                <Link
                                  href={`/olevel/simulations/${slot.id}?track=${selectedTrack}`}
                                  className="btn btn-primary btn-sm"
                                >
                                  <span>
                                    {isVault
                                      ? 'Open Recall Vault →'
                                      : 'Launch Timed Mock →'}
                                  </span>
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {itemCount > 2 ? (
                        <button
                          type="button"
                          className="olevel-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? 'Show Focused 2-Mock Preview ▴'
                            : `Show All ${itemCount} Arena Modes ▾`}
                        </button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </section>

      {/* Modal 1: 10-Minute 12-Item Cross-Track Diagnostic Triage */}
      <Modal
        size="lg"
        open={triageModalOpen}
        onClose={() => setTriageModalOpen(false)}
        title="10-Minute O-Level, IGCSE & Board Diagnostic Triage"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="olevel-guided-path-row">
            <span className="olevel-policy-chip is-gold mono">
              <Clock size={13} aria-hidden="true" />{' '}
              {formatClock(triageSecondsLeft)} left
            </span>
            <span className="olevel-policy-chip mono">
              Item {triageStepIdx + 1} of {OLEVEL_DIAGNOSTIC_ITEMS.length} ·{' '}
              {triageAnsweredCount} answered
            </span>
          </div>

          {liveTriageEval ? (
            <div className="olevel-inline-drawer">
              <div className="olevel-verdict-banner">
                <div className="olevel-verdict-head">
                  <span>
                    Baseline Score: {liveTriageEval.correctCount}/
                    {liveTriageEval.totalCount} ({liveTriageEval.accuracyPct}%)
                  </span>
                  <span>{liveTriageEval.estimatedBaselineGrade}</span>
                </div>
                <p className="olevel-card-summary" style={{ color: 'inherit' }}>
                  Your top 3 priority lessons are now pinned directly above
                  Stage 1 and stamped with ★ Priority badges across OB1–OB6.
                </p>
              </div>
              <div className="olevel-card-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTriageModalOpen(false)}
                >
                  <span>View Priority Path on Hub</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="olevel-stimulus-card">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-policy-chip">
                    {activeTriageItem.domainLabel}
                  </span>
                  <span className="olevel-policy-chip is-gold mono">
                    {activeTriageItem.errorGenomeId}
                  </span>
                </div>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {activeTriageItem.scenarioText}
                </p>
                <div className="olevel-card-title">
                  {activeTriageItem.questionText}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                {activeTriageItem.options.map((opt) => {
                  const selected = triageAnswers[activeTriageItem.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`olevel-option-btn${selected ? ' is-selected' : ''}`}
                      onClick={() =>
                        setTriageAnswers((prev) => ({
                          ...prev,
                          [activeTriageItem.id]: opt,
                        }))
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="olevel-card-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={triageStepIdx === 0}
                  onClick={() => setTriageStepIdx((i) => Math.max(0, i - 1))}
                >
                  <span>← Previous</span>
                </button>

                {triageStepIdx < OLEVEL_DIAGNOSTIC_ITEMS.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      setTriageStepIdx((i) =>
                        Math.min(OLEVEL_DIAGNOSTIC_ITEMS.length - 1, i + 1)
                      )
                    }
                  >
                    <span>Next Question</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={isSubmittingTriage || triageAnsweredCount < 1}
                    onClick={handleSubmitDiagnostic}
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    <span>
                      {isSubmittingTriage
                        ? 'Scoring Diagnostic...'
                        : 'Finish & Build Priority Path'}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Modal 2: OB7 Genre, Command-Word & Writer's-Effect Dossier Lab (12 Audio Pairs + Active Forge + Examiner Check) */}
      <Modal
        size="lg"
        open={activeDossier !== null}
        onClose={() => {
          stopSpeechPlayback();
          setActiveDossier(null);
        }}
        title={activeDossier ? activeDossier.title : 'OB7 Dossier Lab'}
      >
        {activeDossier ? (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <div className="olevel-guided-path-row">
              <div className="olevel-module-eyebrow">
                <span className="olevel-policy-chip is-gold">
                  {activeDossier.categoryLabel}
                </span>
                <span className="olevel-policy-chip mono">
                  OB7-D{activeDossier.orderIndex}
                </span>
              </div>
              <div className="olevel-dossier-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={dossierTab === 'pairs'}
                  className={`olevel-dossier-tab${dossierTab === 'pairs' ? ' is-active' : ''}`}
                  onClick={() => setDossierTab('pairs')}
                >
                  <span>
                    {activeDossier.fullPairs?.length ??
                      activeDossier.previewPairs.length}{' '}
                    Audio Pairs
                  </span>
                </button>
                {activeDossier.activeForge ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={dossierTab === 'forge'}
                    className={`olevel-dossier-tab${dossierTab === 'forge' ? ' is-active' : ''}`}
                    onClick={() => setDossierTab('forge')}
                  >
                    <span>Active Sentence Forge</span>
                  </button>
                ) : null}
                {activeDossier.quickQuizCheck ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={dossierTab === 'quiz'}
                    className={`olevel-dossier-tab${dossierTab === 'quiz' ? ' is-active' : ''}`}
                    onClick={() => setDossierTab('quiz')}
                  >
                    <span>Examiner Check</span>
                  </button>
                ) : null}
              </div>
            </div>

            <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
              <strong>Examiner Rule:</strong> {activeDossier.keyExaminerRule}
            </p>

            {dossierTab === 'pairs' ? (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                {(activeDossier.fullPairs ?? []).map((pair, idx) => (
                  <div key={pair.id} className="olevel-contrast-grid">
                    <div className="olevel-trap-box">
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-box-label">
                          Pair {idx + 1} · Weak C/D Line
                        </span>
                        <span className="olevel-policy-chip mono">
                          {pair.errorGenomeId}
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
                            speakEnglishText(pair.aStarUpgrade, 0.95)
                          }
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Hear A* Upgrade</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {dossierTab === 'forge' && activeDossier.activeForge ? (
              <div className="olevel-forge-box">
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  {activeDossier.activeForge.scenarioContext}
                </p>
                <div className="olevel-trap-box">
                  <span className="olevel-box-label">
                    Flawed Band C/D Draft to Rewrite
                  </span>
                  <p className="olevel-card-summary" style={{ color: '#7F1D1D' }}>
                    {activeDossier.activeForge.flawedDraftLine}
                  </p>
                </div>
                <label htmlFor="olevel-forge-input" className="olevel-box-label">
                  Your Upgraded A* / Band 5 Sentence
                </label>
                <textarea
                  id="olevel-forge-input"
                  className="olevel-script-textarea"
                  style={{ minHeight: '96px' }}
                  placeholder="Rewrite the flawed sentence cleanly using the examiner rule..."
                  value={forgeDraft}
                  onChange={(e) => {
                    setForgeDraft(e.target.value);
                    if (forgeEval) setForgeEval(null);
                  }}
                />
                <p className="olevel-card-summary">
                  <strong>Tip:</strong> {activeDossier.activeForge.coachingTip}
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
                        {activeDossier.activeForge.requiredConcepts.length}{' '}
                        concepts
                      </span>
                    </div>
                    <p
                      className="olevel-card-summary"
                      style={{ color: 'inherit' }}
                    >
                      {forgeEval.feedback}
                    </p>
                  </div>
                ) : null}

                {showForgeModel ? (
                  <div className="olevel-shift-box">
                    <div className="olevel-guided-path-row">
                      <span className="olevel-box-label">
                        A* Reference Upgrade
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          speakEnglishText(
                            activeDossier.activeForge!.modelUpgradeLine,
                            0.95
                          )
                        }
                      >
                        <Volume2 size={13} aria-hidden="true" />
                        <span>Hear Model</span>
                      </button>
                    </div>
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#064E3B' }}
                    >
                      {activeDossier.activeForge.modelUpgradeLine}
                    </p>
                  </div>
                ) : null}

                <div className="olevel-card-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowForgeModel((prev) => !prev)}
                  >
                    <span>
                      {showForgeModel ? 'Hide A* Model' : 'Reveal A* Model'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={forgeDraft.trim().length < 10}
                    onClick={() =>
                      setForgeEval(
                        evaluateOlevelDossierForgeAttempt(
                          activeDossier.activeForge!,
                          forgeDraft
                        )
                      )
                    }
                  >
                    <span>Audit My Rewrite</span>
                  </button>
                </div>
              </div>
            ) : null}

            {dossierTab === 'quiz' && activeDossier.quickQuizCheck ? (
              <div className="olevel-stimulus-card">
                <span className="olevel-box-label">
                  3-Option Examiner Tactical Check
                </span>
                <div className="olevel-card-title">
                  {activeDossier.quickQuizCheck.question}
                </div>
                {activeDossier.quickQuizCheck.options.map((opt) => {
                  const isPicked = dossierQuizPick === opt;
                  const isRight =
                    opt === activeDossier.quickQuizCheck!.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`olevel-option-btn${
                        isPicked ? (isRight ? ' is-correct' : ' is-wrong') : ''
                      }`}
                      onClick={() => setDossierQuizPick(opt)}
                    >
                      {opt}
                    </button>
                  );
                })}
                {dossierQuizPick ? (
                  <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                    {activeDossier.quickQuizCheck.explanation}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
