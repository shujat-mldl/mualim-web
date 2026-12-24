'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Headphones,
  ListTree,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { getProgressTone } from '@/lib/ui/progress-tone';
import {
  submitOetDiagnosticTriageAction,
  updateOetPreferencesAction,
} from '@/lib/oet/actions';
import {
  buildColloquialIdiomDrillBatch,
  OET_COLLOQUIAL_PATIENT_IDIOMS,
  OET_COMMONWEALTH_REGION_LABELS,
  OET_IDIOM_SYSTEM_LABELS,
} from '@/lib/oet/colloquial-idioms';
import {
  buildPrescriptionFromSavedCriteria,
  OET_DIAGNOSTIC_TRIAGE_QUESTIONS,
  OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC,
} from '@/lib/oet/diagnostic-triage';
import {
  computeOetLessonCompletionPct,
  evaluateOetRegulatorPass,
  mapOetScoreToGrade,
  OET_REGULATOR_ORDER,
  OET_REGULATOR_PROFILES,
} from '@/lib/oet/score-math';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type {
  OetActiveProfession,
  OetCommonwealthRegion,
  OetDeliveryMode,
  OetDiagnosticTriageEvaluation,
  OetHubCatalogData,
  OetIdiomSystemCategory,
  OetLessonProgressRecord,
  OetModuleId,
  OetRegulatorId,
  OetSittingScores,
  OetSpecialtyDossierSlot,
  OetStudentPreferences,
} from '@/types/oet';

interface OetHubClientProps {
  studentFirstName: string;
  initialUrduSupport: boolean;
  catalog: OetHubCatalogData;
  initialPreferences: OetStudentPreferences;
  progressByLessonId: Record<string, OetLessonProgressRecord>;
}

type OetHubViewMode = 'roadmap' | 'structured';
type OetStageGroupFilter = 'all' | 'receptive' | 'productive' | 'capstone';

const OET_STAGE_GROUP_FILTERS: ReadonlyArray<{
  id: OetStageGroupFilter;
  label: string;
  moduleIds: readonly OetModuleId[];
}> = [
  {
    id: 'all',
    label: 'All Stages (O1–O8)',
    moduleIds: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8'],
  },
  {
    id: 'receptive',
    label: 'Orientation & Reading (O1–O3)',
    moduleIds: ['o1', 'o2', 'o3'],
  },
  {
    id: 'productive',
    label: 'Listening, Writing & OSCE (O4–O6)',
    moduleIds: ['o4', 'o5', 'o6'],
  },
  {
    id: 'capstone',
    label: 'Lay Dossiers & Arena (O7–O8)',
    moduleIds: ['o7', 'o8'],
  },
];

const OET_FIVE_STAGE_LABELS = [
  'Ward Briefing',
  'Pragmatic Shift',
  'Triage Sprint',
  'Clinical Studio',
  'Genome Recall',
] as const;

const MODULE_THEME_CLASS: Record<OetModuleId, string> = {
  o1: 'oet-module-theme-o1',
  o2: 'oet-module-theme-o2',
  o3: 'oet-module-theme-o3',
  o4: 'oet-module-theme-o4',
  o5: 'oet-module-theme-o5',
  o6: 'oet-module-theme-o6',
  o7: 'oet-module-theme-o7',
  o8: 'oet-module-theme-o8-capstone',
};

const ALL_ACTIVE_PROFESSIONS: readonly OetActiveProfession[] = [
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
] as const;

const PROFESSION_LABELS: Record<OetActiveProfession, string> = {
  medicine: 'Medicine',
  nursing: 'Nursing',
  pharmacy: 'Pharmacy',
  dentistry: 'Dentistry',
  physiotherapy: 'Physiotherapy',
};

const PROFESSION_FULL_LABELS: Record<OetActiveProfession, string> = {
  medicine: 'Medicine (Doctors)',
  nursing: 'Nursing',
  pharmacy: 'Pharmacy (Pharmacists)',
  dentistry: 'Dentistry (Dentists)',
  physiotherapy: 'Physiotherapy (Physios)',
};

const RECOMMENDED_REGULATORS_BY_PROFESSION: Record<
  OetActiveProfession,
  readonly OetRegulatorId[]
> = {
  medicine: ['uk_gmc', 'australia_ahpra', 'us_ecfmg', 'ireland_imc', 'nz_mcnz'],
  nursing: ['uk_nmc', 'australia_ahpra', 'ireland_nmbi'],
  pharmacy: ['uk_gphc', 'australia_ahpra'],
  dentistry: ['uk_gdc', 'australia_ahpra'],
  physiotherapy: ['uk_hcpc', 'australia_ahpra'],
};

export function OetHubClient({
  studentFirstName,
  initialUrduSupport,
  catalog,
  initialPreferences,
  progressByLessonId,
}: OetHubClientProps) {
  void studentFirstName;
  void initialUrduSupport;
  const router = useRouter();
  const { showToast } = useToast();
  const [isSavingPref, startPrefTransition] = useTransition();

  const initialActiveProf: OetActiveProfession =
    ALL_ACTIVE_PROFESSIONS.includes(initialPreferences.selectedProfession)
      ? initialPreferences.selectedProfession
      : 'medicine';

  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialActiveProf);
  const [targetRegulator, setTargetRegulator] = useState<OetRegulatorId>(
    initialPreferences.targetRegulator
  );

  // 12-Minute 4-Skill Clinical Diagnostic Triage Intake state
  const [triageCompletedAt, setTriageCompletedAt] = useState<string | null>(
    initialPreferences.triageCompletedAt
  );
  const [savedWeakestCriteria, setSavedWeakestCriteria] = useState<string[]>(
    initialPreferences.weakestCriteria
  );
  const [liveTriageEval, setLiveTriageEval] =
    useState<OetDiagnosticTriageEvaluation | null>(null);
  const [triageModalOpen, setTriageModalOpen] = useState(false);
  const [triageStepIndex, setTriageStepIndex] = useState(0);
  const [triageAnswers, setTriageAnswers] = useState<Record<string, string>>(
    {}
  );
  const [triageSecondsLeft, setTriageSecondsLeft] = useState(
    OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC
  );
  const [triageTimerRunning, setTriageTimerRunning] = useState(false);
  const [triageDrawerOpen, setTriageDrawerOpen] = useState(false);
  const [isSubmittingTriage, startTriageTransition] = useTransition();

  // Wave UI-UNITS-A: Dual Map | Syllabus view & stage-group filters
  const [viewMode, setViewMode] = useState<OetHubViewMode>('roadmap');
  const [stageGroupFilter, setStageGroupFilter] =
    useState<OetStageGroupFilter>('all');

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

  useEffect(() => {
    if (
      !triageModalOpen ||
      !triageTimerRunning ||
      liveTriageEval !== null ||
      triageSecondsLeft <= 0
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTriageSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [triageModalOpen, triageTimerRunning, liveTriageEval, triageSecondsLeft]);

  const prescribedRoadmap = useMemo(() => {
    if (liveTriageEval) return liveTriageEval.prescribedLessons;
    if (triageCompletedAt || savedWeakestCriteria.length > 0) {
      return buildPrescriptionFromSavedCriteria(savedWeakestCriteria);
    }
    return [];
  }, [liveTriageEval, triageCompletedAt, savedWeakestCriteria]);

  const prescribedByLessonId = useMemo(
    () => new Map(prescribedRoadmap.map((item) => [item.lessonId, item])),
    [prescribedRoadmap]
  );

  function handleOpenScoreCheckerFromArena() {
    setCheckerOpen(true);
    window.requestAnimationFrame(() => {
      const panel = document.getElementById('oet-score-checker-panel');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const firstInput = document.getElementById('oet-s1-listening');
      if (firstInput instanceof HTMLInputElement) {
        firstInput.focus({ preventScroll: true });
      }
    });
  }

  const activeTriageQuestion =
    OET_DIAGNOSTIC_TRIAGE_QUESTIONS[triageStepIndex] ??
    OET_DIAGNOSTIC_TRIAGE_QUESTIONS[0]!;

  const triageAnsweredCount = useMemo(
    () =>
      OET_DIAGNOSTIC_TRIAGE_QUESTIONS.filter((q) =>
        Boolean((triageAnswers[q.id] ?? '').trim())
      ).length,
    [triageAnswers]
  );

  function formatTriageClock(sec: number): string {
    const safe = Math.max(0, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function openDiagnosticTriageModal(resetForRetake = false) {
    stopSpeechPlayback();
    if (resetForRetake || liveTriageEval !== null) {
      setLiveTriageEval(null);
      setTriageAnswers({});
      setTriageStepIndex(0);
      setTriageSecondsLeft(OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC);
    }
    setTriageModalOpen(true);
    setTriageTimerRunning(true);
  }

  function closeDiagnosticTriageModal() {
    stopSpeechPlayback();
    setTriageTimerRunning(false);
    setTriageModalOpen(false);
  }

  function handleSubmitDiagnosticTriage() {
    stopSpeechPlayback();
    setTriageTimerRunning(false);
    const elapsedSec = Math.max(
      1,
      OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC - triageSecondsLeft
    );

    startTriageTransition(async () => {
      const res = await submitOetDiagnosticTriageAction({
        answers: triageAnswers,
        elapsedSec,
      });
      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not save diagnostic triage results.',
          'warn'
        );
        return;
      }
      setLiveTriageEval(res.evaluation);
      setTriageCompletedAt(res.triageCompletedAt);
      setSavedWeakestCriteria(res.evaluation.weakestCriteria);
      setTriageDrawerOpen(true);
      showToast(
        `Diagnostic Triage saved (${res.evaluation.correctCount}/${res.evaluation.totalCount}) — Personalized O1–O8 Study Plan ready!`,
        'success'
      );
    });
  }

  // Smart single-stage default expansion matching All Units: expand first incomplete O1–O6 module
  const firstIncompleteOetModuleId = useMemo<OetModuleId>(() => {
    for (const mod of catalog.modules) {
      if (!mod.lessons || mod.lessons.length === 0) continue;
      const hasIncomplete = mod.lessons.some(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      );
      if (hasIncomplete) return mod.id;
    }
    return 'o1';
  }, [catalog.modules, progressByLessonId]);

  const [openModules, setOpenModules] = useState<Record<OetModuleId, boolean>>(
    () => ({
      o1: firstIncompleteOetModuleId === 'o1',
      o2: firstIncompleteOetModuleId === 'o2',
      o3: firstIncompleteOetModuleId === 'o3',
      o4: firstIncompleteOetModuleId === 'o4',
      o5: firstIncompleteOetModuleId === 'o5',
      o6: firstIncompleteOetModuleId === 'o6',
      o7: false,
      o8: false,
    })
  );

  // Wave-8-style focused 2-item stage preview toggle per module
  const [expandedAllItems, setExpandedAllItems] = useState<
    Record<OetModuleId, boolean>
  >({
    o1: false,
    o2: false,
    o3: false,
    o4: false,
    o5: false,
    o6: false,
    o7: false,
    o8: false,
  });

  // O7 Clinical Lay-Register Dossier Modal state (search filter + interactive self-quiz)
  const [activeDossier, setActiveDossier] =
    useState<OetSpecialtyDossierSlot | null>(null);
  const [dossierTab, setDossierTab] = useState<'pairs' | 'quiz'>('pairs');
  const [dossierSearch, setDossierSearch] = useState('');
  const [dossierQuickAnswer, setDossierQuickAnswer] = useState<string | null>(
    null
  );
  const [dossierPairQuizAnswers, setDossierPairQuizAnswers] = useState<
    Record<string, string>
  >({});

  // 80-Idiom Commonwealth Patient Ear & Lay Decoder Modal state
  const [idiomGymOpen, setIdiomGymOpen] = useState(false);
  const [idiomGymTab, setIdiomGymTab] = useState<'browse' | 'quiz'>('browse');
  const [idiomSystemFilter, setIdiomSystemFilter] = useState<
    OetIdiomSystemCategory | 'all'
  >('all');
  const [idiomRegionFilter, setIdiomRegionFilter] = useState<
    OetCommonwealthRegion | 'all'
  >('all');
  const [idiomSearch, setIdiomSearch] = useState('');
  const [idiomQuizMode, setIdiomQuizMode] = useState<
    'ear_to_clinical' | 'clinical_to_lay'
  >('ear_to_clinical');
  const [idiomQuizRound, setIdiomQuizRound] = useState(1);
  const [idiomQuizAnswers, setIdiomQuizAnswers] = useState<
    Record<string, string>
  >({});

  function openIdiomGym(initialTab: 'browse' | 'quiz' = 'browse') {
    setIdiomGymOpen(true);
    setIdiomGymTab(initialTab);
  }

  function closeIdiomGym() {
    stopSpeechPlayback();
    setIdiomGymOpen(false);
  }

  const filteredColloquialIdioms = useMemo(() => {
    const q = idiomSearch.trim().toLowerCase();
    return OET_COLLOQUIAL_PATIENT_IDIOMS.filter((item) => {
      if (idiomSystemFilter !== 'all' && item.systemCategory !== idiomSystemFilter) {
        return false;
      }
      if (idiomRegionFilter !== 'all' && item.regionTag !== idiomRegionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.patientColloquialPhrase.toLowerCase().includes(q) ||
        item.clinicalDocumentationTerm.toLowerCase().includes(q) ||
        item.examplePatientSentence.toLowerCase().includes(q) ||
        item.listeningPartAGapTarget.toLowerCase().includes(q)
      );
    });
  }, [idiomSystemFilter, idiomRegionFilter, idiomSearch]);

  const idiomQuizCards = useMemo(
    () =>
      buildColloquialIdiomDrillBatch({
        mode: idiomQuizMode,
        category: idiomSystemFilter,
        seed: `oet-hub-idiom-quiz-${idiomQuizMode}-${idiomSystemFilter}-${idiomQuizRound}`,
        count: 10,
      }),
    [idiomQuizMode, idiomSystemFilter, idiomQuizRound]
  );

  const idiomQuizAnsweredCount = useMemo(
    () =>
      idiomQuizCards.filter((card) => Boolean(idiomQuizAnswers[card.id]))
        .length,
    [idiomQuizCards, idiomQuizAnswers]
  );

  const idiomQuizCorrectCount = useMemo(
    () =>
      idiomQuizCards.filter(
        (card) => idiomQuizAnswers[card.id] === card.correctAnswer
      ).length,
    [idiomQuizCards, idiomQuizAnswers]
  );

  function openSpecialtyDossier(dossier: OetSpecialtyDossierSlot) {
    setActiveDossier(dossier);
    setDossierTab('pairs');
    setDossierSearch('');
    setDossierQuickAnswer(null);
    setDossierPairQuizAnswers({});
  }

  function closeSpecialtyDossier() {
    stopSpeechPlayback();
    setActiveDossier(null);
    setDossierSearch('');
    setDossierQuickAnswer(null);
    setDossierPairQuizAnswers({});
  }

  const filteredDossierPairs = useMemo(() => {
    if (!activeDossier) return [];
    const allPairs =
      activeDossier.pairs && activeDossier.pairs.length > 0
        ? activeDossier.pairs
        : activeDossier.previewPairs;
    const q = dossierSearch.trim().toLowerCase();
    if (!q) return allPairs;
    return allPairs.filter(
      (pair) =>
        pair.biomedicalTerm.toLowerCase().includes(q) ||
        pair.patientLayPhrase.toLowerCase().includes(q) ||
        pair.gradedModalFrame.toLowerCase().includes(q)
    );
  }, [activeDossier, dossierSearch]);

  const generatedPairQuizzes = useMemo(() => {
    if (!activeDossier) return [];
    const allPairs =
      activeDossier.pairs && activeDossier.pairs.length >= 4
        ? activeDossier.pairs
        : activeDossier.previewPairs;
    return allPairs.slice(0, 4).map((pair, idx) => {
      const distractor1 = allPairs[(idx + 3) % allPairs.length]!;
      const distractor2 = allPairs[(idx + 6) % allPairs.length]!;
      const rawOpts = [
        pair.patientLayPhrase,
        distractor1.patientLayPhrase,
        distractor2.patientLayPhrase,
      ];
      // Deterministic rotation so correct option isn't always first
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
  }, [activeDossier]);

  // Interactive Quick Score & Clubbing Checker state
  const [checkerOpen, setCheckerOpen] = useState(false);
  const [sitting1, setSitting1] = useState<OetSittingScores>({
    listening: 360,
    reading: 360,
    writing: 350,
    speaking: 360,
  });
  const [useSecondSitting, setUseSecondSitting] = useState(false);
  const [sitting2, setSitting2] = useState<OetSittingScores>({
    listening: 350,
    reading: 360,
    writing: 350,
    speaking: 360,
  });
  const [deliveryMode, setDeliveryMode] = useState<OetDeliveryMode>(
    'venue_paper_or_computer'
  );

  const regulatorProfile = OET_REGULATOR_PROFILES[targetRegulator];

  const liveVerdict = useMemo(() => {
    return evaluateOetRegulatorPass({
      regulator: targetRegulator,
      sitting1,
      sitting2: useSecondSitting ? sitting2 : null,
      deliveryMode,
    });
  }, [targetRegulator, sitting1, sitting2, useSecondSitting, deliveryMode]);

  const masteredLessonsCount = useMemo(() => {
    return Object.values(progressByLessonId).filter(
      (rec) => rec.completedStages.length >= 5
    ).length;
  }, [progressByLessonId]);

  const overallOetPct = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    if (allSkillLessons.length === 0) return 0;
    const totalStages = allSkillLessons.length * 5;
    const doneStages = allSkillLessons.reduce(
      (sum, l) => sum + (progressByLessonId[l.id]?.completedStages.length ?? 0),
      0
    );
    return Math.round((doneStages / totalStages) * 100);
  }, [catalog.modules, progressByLessonId]);

  const nextOetLesson = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    return (
      allSkillLessons.find(
        (l) => (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
      ) ?? allSkillLessons[0]
    );
  }, [catalog.modules, progressByLessonId]);

  const visibleModules = useMemo(() => {
    if (stageGroupFilter === 'all') return catalog.modules;
    const group = OET_STAGE_GROUP_FILTERS.find(
      (g) => g.id === stageGroupFilter
    );
    const allowed = new Set(group?.moduleIds ?? []);
    return catalog.modules.filter((m) => allowed.has(m.id));
  }, [catalog.modules, stageGroupFilter]);

  const allModulesOpen = useMemo(
    () =>
      visibleModules.length > 0 &&
      visibleModules.every((mod) => openModules[mod.id]),
    [visibleModules, openModules]
  );

  function persistPreferences(
    nextProfession: OetActiveProfession,
    nextRegulator: OetRegulatorId,
    nextView: OetHubViewMode = viewMode
  ) {
    const profile = OET_REGULATOR_PROFILES[nextRegulator];
    const nextTargetScore = Math.max(
      profile.targetCutoffs.listening,
      profile.targetCutoffs.reading,
      profile.targetCutoffs.writing,
      profile.targetCutoffs.speaking
    );
    const params = new URLSearchParams();
    params.set('profession', nextProfession);
    params.set('regulator', nextRegulator);
    if (nextView === 'structured') {
      params.set('view', 'structured');
    }
    router.replace(`/oet?${params.toString()}`, { scroll: false });
    startPrefTransition(async () => {
      const res = await updateOetPreferencesAction({
        selectedProfession: nextProfession,
        targetRegulator: nextRegulator,
        targetScore: nextTargetScore,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save OET settings.', 'warn');
      }
    });
  }

  function handleViewModeChange(nextView: OetHubViewMode) {
    setViewMode(nextView);
    const params = new URLSearchParams();
    params.set('profession', activeProfession);
    params.set('regulator', targetRegulator);
    if (nextView === 'structured') {
      params.set('view', 'structured');
    }
    router.replace(`/oet?${params.toString()}`, { scroll: false });
  }

  function handleStageGroupChange(nextGroup: OetStageGroupFilter) {
    setStageGroupFilter(nextGroup);
    if (nextGroup !== 'all') {
      const group = OET_STAGE_GROUP_FILTERS.find((g) => g.id === nextGroup);
      if (group && group.moduleIds[0]) {
        setOpenModules((prev) => ({ ...prev, [group.moduleIds[0]!]: true }));
      }
    }
  }

  function handleSelectProfession(nextProf: OetActiveProfession) {
    setActiveProfession(nextProf);
    persistPreferences(nextProf, targetRegulator);
  }

  function handleSelectRegulator(nextReg: OetRegulatorId) {
    setTargetRegulator(nextReg);
    persistPreferences(activeProfession, nextReg);
  }

  function handleToggleModule(modId: OetModuleId) {
    setOpenModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  }

  function handleToggleExpandAllStages() {
    const nextOpen = !allModulesOpen;
    setOpenModules({
      o1: nextOpen,
      o2: nextOpen,
      o3: nextOpen,
      o4: nextOpen,
      o5: nextOpen,
      o6: nextOpen,
      o7: nextOpen,
      o8: nextOpen,
    });
    if (nextOpen) {
      setExpandedAllItems({
        o1: true,
        o2: true,
        o3: true,
        o4: true,
        o5: true,
        o6: true,
        o7: true,
        o8: true,
      });
    }
  }

  function updateScoreField(
    setter: React.Dispatch<React.SetStateAction<OetSittingScores>>,
    key: keyof OetSittingScores,
    raw: string
  ) {
    const parsed = Number.parseInt(raw, 10);
    setter((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) ? Math.min(500, Math.max(0, parsed)) : 0,
    }));
  }

  const overallTone = getProgressTone(overallOetPct);
  const heroRingR = 21;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const heroRingOffset =
    heroRingCirc - (overallTone.ringEffectivePct / 100) * heroRingCirc;
  const stageRingR = 19;
  const stageRingCirc = 2 * Math.PI * stageRingR;
  const cardRingR = 18;
  const cardRingCirc = 2 * Math.PI * cardRingR;

  const nextOetLessonCode = nextOetLesson
    ? `${nextOetLesson.moduleId.toUpperCase()}-L${nextOetLesson.orderIndex}`
    : 'O1-L1';
  const nextOetLessonHref = nextOetLesson
    ? nextOetLesson.trackScope === 'profession_switched'
      ? `/oet/lessons/${nextOetLesson.id}?profession=${encodeURIComponent(activeProfession)}`
      : `/oet/lessons/${nextOetLesson.id}`
    : '/oet/lessons/o1-l1';

  return (
    <div className="oet-hub-shell">
      {/* Compact 2-Column Hero Command Bar (Unified with All Units) */}
      <header className="oet-hero-banner" data-tour="oet-hub-hero">
        <div className="oet-hero-command-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={48} variant="natural" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 className="oet-hero-title">OET Healthcare Studio</h1>
              <div className="world-map-focus-row">
                <span className="world-map-focus-label">
                  Current Focus: <strong>{nextOetLessonCode}</strong>
                </span>
                <Link href={nextOetLessonHref} className="world-ielts-hero-pill">
                  <span>
                    {masteredLessonsCount === 0 && nextOetLessonCode === 'O1-L1'
                      ? 'Start O1-L1 →'
                      : `Continue ${nextOetLessonCode} →`}
                  </span>
                </Link>
                {!triageCompletedAt && !liveTriageEval ? (
                  <button
                    type="button"
                    className="hero-ghost-action-pill"
                    onClick={() => openDiagnosticTriageModal(true)}
                  >
                    <ClipboardCheck size={12} aria-hidden="true" />
                    <span>12-Min Baseline Check</span>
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
                    {overallOetPct}%
                  </text>
                </svg>

                <div className="world-map-overall-stat mono">
                  {masteredLessonsCount}/{catalog.totalSkillLessons} Mastered (
                  {overallOetPct}%)
                </div>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Overall OET clinical mastery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overallOetPct}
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
              aria-label="OET Hub Display Mode"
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
        <div className="oet-hero-filter-toolbar world-map-filter-toolbar">
          <div
            className="world-map-stage-filters"
            role="group"
            aria-label="Filter OET clinical stages"
          >
            {OET_STAGE_GROUP_FILTERS.map((grp) => (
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
            onClick={handleToggleExpandAllStages}
          >
            <span>{allModulesOpen ? 'Collapse All' : 'Expand All'}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`accordion-chevron-icon ${allModulesOpen ? 'is-rotated' : ''}`}
            />
          </button>
        </div>
      </header>

      {/* Compact Single-Row Profession, Regulator & Inline Tool Strip */}
      <section className="oet-controls-card is-compact" data-tour="oet-track-controls">
        <div className="oet-compact-bar-row">
          <div
            className="oet-profession-toggle oet-profession-toggle-five"
            role="group"
            aria-label="Select OET Profession Track"
          >
            {ALL_ACTIVE_PROFESSIONS.map((prof) => (
              <button
                key={prof}
                type="button"
                className={`oet-prof-btn is-compact${activeProfession === prof ? ' is-active' : ''}`}
                aria-pressed={activeProfession === prof}
                disabled={isSavingPref}
                onClick={() => handleSelectProfession(prof)}
              >
                <Stethoscope size={13} aria-hidden="true" />
                <span>{PROFESSION_LABELS[prof]}</span>
              </button>
            ))}
          </div>

          <div className="oet-compact-reg-group">
            <label htmlFor="oetRegulatorSelect" className="sr-only">
              Target 2026 Healthcare Regulator
            </label>
            <div className="oet-select-wrap is-compact">
              <select
                id="oetRegulatorSelect"
                className="oet-select is-compact"
                value={targetRegulator}
                disabled={isSavingPref}
                onChange={(e) =>
                  handleSelectRegulator(e.target.value as OetRegulatorId)
                }
              >
                {OET_REGULATOR_ORDER.map((regId) => {
                  const prof = OET_REGULATOR_PROFILES[regId];
                  return (
                    <option key={regId} value={regId}>
                      {prof.shortLabel}
                    </option>
                  );
                })}
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={16} strokeWidth={2.5} />
              </span>
            </div>

            <button
              type="button"
              data-tour="oet-regulator-checker"
              className="btn btn-outline-teal btn-sm oet-reg-verify-btn"
              aria-expanded={checkerOpen}
              onClick={() => setCheckerOpen((prev) => !prev)}
            >
              <span>
                {checkerOpen ? 'Hide Score Checker' : 'Verify Scores & Clubbing'}
              </span>
              {checkerOpen ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="oet-regulator-live-strip">
          <div className="oet-cutoff-pills">
            <span className="oet-reg-suggest-label">Required:</span>
            <span className="oet-cutoff-chip mono">
              L {regulatorProfile.targetCutoffs.listening} (
              {mapOetScoreToGrade(regulatorProfile.targetCutoffs.listening)})
            </span>
            <span className="oet-cutoff-chip mono">
              R {regulatorProfile.targetCutoffs.reading} (
              {mapOetScoreToGrade(regulatorProfile.targetCutoffs.reading)})
            </span>
            <span className="oet-cutoff-chip mono">
              W {regulatorProfile.targetCutoffs.writing} (
              {mapOetScoreToGrade(regulatorProfile.targetCutoffs.writing)})
            </span>
            <span className="oet-cutoff-chip mono">
              S {regulatorProfile.targetCutoffs.speaking} (
              {mapOetScoreToGrade(regulatorProfile.targetCutoffs.speaking)})
            </span>
            {typeof regulatorProfile.minAggregateScoreAcrossFour === 'number' ? (
              <span className="oet-cutoff-chip is-gold mono">
                Min Aggregate:{' '}
                {regulatorProfile.minAggregateScoreAcrossFour.toLocaleString()}
              </span>
            ) : null}
            <span className="oet-cutoff-chip is-gold">
              {regulatorProfile.allowTwoSittings
                ? `2 Sittings (${regulatorProfile.sittingWindowMonths}m)`
                : 'Single Sitting Only'}
            </span>
            {!regulatorProfile.acceptsOetAtHome ? (
              <span className="oet-cutoff-chip is-alert">
                <AlertTriangle size={13} aria-hidden="true" />
                <span>Venue Only</span>
              </span>
            ) : (
              <span className="oet-cutoff-chip">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>Venue &amp; OET@Home</span>
              </span>
            )}
          </div>
        </div>

        {/* Default-Collapsed Quick Score & Clubbing Checker Drawer */}
        {checkerOpen ? (
          <div
            id="oet-score-checker-panel"
            className="oet-inline-drawer-panel"
          >
            <div className="oet-reg-suggest-row">
              <span className="oet-reg-suggest-label">
                Recommended for {PROFESSION_LABELS[activeProfession]}:
              </span>
              {RECOMMENDED_REGULATORS_BY_PROFESSION[activeProfession].map(
                (regId) => {
                  const recProf = OET_REGULATOR_PROFILES[regId];
                  const isCurrent = targetRegulator === regId;
                  return (
                    <button
                      key={regId}
                      type="button"
                      disabled={isSavingPref}
                      className={`oet-reg-suggest-chip${isCurrent ? ' is-active' : ''}`}
                      onClick={() => handleSelectRegulator(regId)}
                    >
                      {recProf.id === 'uk_hcpc'
                        ? 'UK HCPC · 1,400 Total'
                        : recProf.fullName}
                    </button>
                  );
                }
              )}
            </div>
            <p className="oet-regulator-rule-text">
              {regulatorProfile.summaryRule}
            </p>
            <div className="oet-checker-inputs-grid">
              {(['listening', 'reading', 'writing', 'speaking'] as const).map(
                (paper) => (
                  <div key={`s1-${paper}`} className="oet-score-field">
                    <label htmlFor={`oet-s1-${paper}`}>
                      Sitting 1 · {paper[0]!.toUpperCase() + paper.slice(1)}
                    </label>
                    <input
                      id={`oet-s1-${paper}`}
                      type="number"
                      min={0}
                      max={500}
                      step={10}
                      className="oet-score-input"
                      value={sitting1[paper]}
                      onChange={(e) =>
                        updateScoreField(setSitting1, paper, e.target.value)
                      }
                    />
                  </div>
                )
              )}
            </div>

            <div className="oet-checker-options-row">
              <label className="oet-checkbox-label">
                <input
                  type="checkbox"
                  checked={useSecondSitting}
                  onChange={(e) => setUseSecondSitting(e.target.checked)}
                />
                <span>Include Sitting 2 (within 12 months)</span>
              </label>

              <label className="oet-checkbox-label">
                <span>Delivery Mode:</span>
                <select
                  aria-label="Test delivery mode"
                  className="oet-score-input"
                  value={deliveryMode}
                  onChange={(e) =>
                    setDeliveryMode(e.target.value as OetDeliveryMode)
                  }
                >
                  <option value="venue_paper_or_computer">
                    Official Venue (Paper / Computer)
                  </option>
                  <option value="oet_at_home">OET@Home</option>
                </select>
              </label>
            </div>

            {useSecondSitting ? (
              <div className="oet-checker-inputs-grid">
                {(['listening', 'reading', 'writing', 'speaking'] as const).map(
                  (paper) => (
                    <div key={`s2-${paper}`} className="oet-score-field">
                      <label htmlFor={`oet-s2-${paper}`}>
                        Sitting 2 · {paper[0]!.toUpperCase() + paper.slice(1)}
                      </label>
                      <input
                        id={`oet-s2-${paper}`}
                        type="number"
                        min={0}
                        max={500}
                        step={10}
                        className="oet-score-input"
                        value={sitting2[paper]}
                        onChange={(e) =>
                          updateScoreField(setSitting2, paper, e.target.value)
                        }
                      />
                    </div>
                  )
                )}
              </div>
            ) : null}

            <div
              className={`oet-verdict-banner${liveVerdict.passed ? '' : ' is-fail'}`}
              role="status"
            >
              <div className="oet-verdict-headline">
                {liveVerdict.passed ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={18} aria-hidden="true" />
                )}
                <span>{liveVerdict.headline}</span>
                {typeof liveVerdict.requiredAggregateScore === 'number' &&
                typeof liveVerdict.achievedAggregateScore === 'number' ? (
                  <span
                    className={`oet-hcpc-aggregate-pill mono${
                      liveVerdict.achievedAggregateScore >=
                      liveVerdict.requiredAggregateScore
                        ? ' is-pass'
                        : ' is-fail'
                    }`}
                  >
                    4-Paper Total:{' '}
                    {liveVerdict.achievedAggregateScore.toLocaleString()} /{' '}
                    {liveVerdict.requiredAggregateScore.toLocaleString()}
                  </span>
                ) : null}
              </div>
              {liveVerdict.reasons.length > 0 ? (
                <ul className="oet-verdict-reasons">
                  {liveVerdict.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {/* Contextual Guided Study Path Bar (Above O1–O8 Curriculum) */}
      <section
        id="oet-guided-path-bar"
        className="oet-guided-path-bar"
        data-tour="oet-diagnostic-triage"
        aria-label="OET Recommended Study Path"
      >
        {!triageCompletedAt && !liveTriageEval ? (
          <div className="oet-guided-path-row">
            <div className="oet-guided-path-copy">
              <Target size={16} aria-hidden="true" />
              <span>
                <strong>New to OET?</strong> Take the 12-Min 4-Skill Clinical
                Diagnostic to highlight your top 3 priority lessons across
                O1–O6.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openDiagnosticTriageModal(true)}
            >
              <span>Start 12-Min Diagnostic →</span>
            </button>
          </div>
        ) : (
          <>
            <div className="oet-guided-path-row">
              <div className="oet-guided-path-chips-wrap">
                <span className="oet-guided-path-label">
                  <Target size={14} aria-hidden="true" />
                  <span>Your Priority Path:</span>
                </span>
                {prescribedRoadmap.map((item) => (
                  <Link
                    key={item.lessonId}
                    href={`/oet/lessons/${item.lessonId}?profession=${encodeURIComponent(activeProfession)}`}
                    className="oet-priority-path-chip"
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
              <div className="oet-triage-prescription-wrap oet-inline-drawer-panel">
                <div className="oet-checker-head">
                  <div>
                    <div className="oet-module-eyebrow">
                      <span className="oet-cutoff-chip">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Diagnostic Baseline Complete ✓</span>
                      </span>
                      {liveTriageEval ? (
                        <span className="oet-cutoff-chip is-gold mono">
                          {liveTriageEval.correctCount}/
                          {liveTriageEval.totalCount} (
                          {liveTriageEval.accuracyPct}%) ·{' '}
                          {liveTriageEval.estimatedBaselineBandLabel}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="oet-checker-title">
                      Your Personalized O1–O8 High-ROI Study Prescription
                    </h2>
                    <p className="oet-module-subtitle">
                      Prioritized directly from your clinical triage gaps and
                      aligned to {PROFESSION_LABELS[activeProfession]} ·{' '}
                      {regulatorProfile.fullName}.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => openDiagnosticTriageModal(true)}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Retake 12-Min Triage</span>
                  </button>
                </div>

                {savedWeakestCriteria.length > 0 ? (
                  <div className="oet-cutoff-pills">
                    <span className="oet-reg-suggest-label">
                      Priority Focus Criteria:
                    </span>
                    {savedWeakestCriteria.map((criterion) => (
                      <span key={criterion} className="oet-criterion-chip">
                        {criterion}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="oet-triage-prescription-grid">
                  {prescribedRoadmap.map((item) => (
                    <Link
                      key={item.lessonId}
                      href={`/oet/lessons/${item.lessonId}?profession=${encodeURIComponent(activeProfession)}`}
                      className="oet-prescription-card"
                    >
                      <div className="oet-module-eyebrow">
                        <span className="oet-module-code-pill mono">
                          #{item.priorityRank} · {item.moduleCode}
                        </span>
                        <span className="oet-scope-pill">
                          {item.criterionCode}
                        </span>
                      </div>
                      <div className="oet-lesson-card-title">
                        {item.lessonTitle}
                      </div>
                      <p className="oet-lesson-card-summary">{item.reason}</p>
                      <span className="oet-prescription-cta">
                        <span>Open Prescribed Lesson</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* O1–O8 Signature Stage Command Accordions */}
      <section className="oet-modules-stack" data-tour="oet-modules-list">
        {visibleModules.map((mod) => {
          const isOpen = openModules[mod.id];
          const isShowingAll = expandedAllItems[mod.id];
          const themeClass = MODULE_THEME_CLASS[mod.id];
          const scopeLabel =
            mod.trackScope === 'profession_switched'
              ? `5-Profession Track (${PROFESSION_FULL_LABELS[activeProfession]})`
              : 'All 12 OET Professions';

          const itemCount =
            mod.lessons?.length ??
            mod.specialtyDossiers?.length ??
            mod.mockSlots?.length ??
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
          const isCurrentStageMod = mod.id === firstIncompleteOetModuleId;
          const modFirstLesson =
            mod.lessons?.find(
              (l) =>
                (progressByLessonId[l.id]?.completedStages.length ?? 0) < 5
            ) ?? mod.lessons?.[0];
          const modContinueHref = modFirstLesson
            ? modFirstLesson.trackScope === 'profession_switched'
              ? `/oet/lessons/${modFirstLesson.id}?profession=${encodeURIComponent(activeProfession)}`
              : `/oet/lessons/${modFirstLesson.id}`
            : mod.mockSlots?.[0]
              ? `/oet/simulations/${mod.mockSlots[0].id}`
              : '/oet/lessons/o1-l1';
          const isCapstone = mod.id === 'o8';
          const modPrescribedCount = mod.lessons
            ? mod.lessons.filter((l) => prescribedByLessonId.has(l.id)).length
            : 0;

          return (
            <article
              key={mod.id}
              className={`oet-module-card ${themeClass} ${isOpen ? 'is-expanded' : 'is-collapsed'}`}
            >
              <div className="oet-stage-banner-row">
                <button
                  type="button"
                  className="oet-module-header-btn"
                  aria-expanded={isOpen}
                  onClick={() => handleToggleModule(mod.id)}
                >
                  <div className="oet-module-header-left-wrap">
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

                    <div className="oet-module-header-left">
                      <div className="oet-module-eyebrow">
                        <span className="oet-module-code-pill mono">
                          STAGE {mod.stageNumber} · {mod.code}
                        </span>
                        <span className="oet-scope-pill">{scopeLabel}</span>
                        {isCurrentStageMod ? (
                          <span className="badge badge-current-stage">
                            Current Stage
                          </span>
                        ) : null}
                        {modPrescribedCount > 0 ? (
                          <span className="oet-prescribed-badge">
                            ★ {modPrescribedCount} Prescribed
                          </span>
                        ) : null}
                      </div>
                      <h2 className="oet-module-title">{mod.title}</h2>
                      <p className="oet-module-subtitle">{mod.subtitle}</p>
                    </div>
                  </div>

                  <div className="oet-module-header-right">
                    <span className="badge badge-neutral mono stage-completed-pill">
                      {modMasteredCount}/{itemCount}{' '}
                      {mod.lessons ? 'Completed' : 'Live'}
                    </span>
                    <span
                      className={`oet-chevron-medallion${isCapstone ? ' is-capstone' : ''}`}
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
                <div className="oet-module-body">
                  {/* 80-Idiom Commonwealth Patient Ear & Lay Decoder Launcher inside O4 & O7 */}
                  {mod.id === 'o4' || mod.id === 'o7' ? (
                    <div className="oet-idiom-banner">
                      <div className="oet-idiom-banner-copy">
                        <div className="oet-module-eyebrow">
                          <span className="oet-module-code-pill">
                            80 COMMONWEALTH PATIENT IDIOMS
                          </span>
                          <span className="oet-scope-pill">
                            UK · Australia/NZ · Ireland · North America
                          </span>
                        </div>
                        <div className="oet-lesson-card-title">
                          Commonwealth Patient Ear &amp; Lay Decoder Gym
                        </div>
                        <p className="oet-module-subtitle">
                          Train both directions: decode colloquial patient
                          phrases heard in Listening Part A (“waterworks
                          stinging”, “funny turn”, “bunged up”) and rehearse
                          warm empathetic mirror lines for Speaking OSCEs.
                        </p>
                      </div>
                      <div className="oet-idiom-banner-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openIdiomGym('browse')}
                        >
                          <Headphones size={14} aria-hidden="true" />
                          <span>
                            Launch 80-Idiom Commonwealth Patient Ear &amp; Lay
                            Decoder
                          </span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() => openIdiomGym('quiz')}
                        >
                          <Sparkles size={14} aria-hidden="true" />
                          <span>10-Card Ear &amp; Register Quiz</span>
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Wave OET-D2 Clinical Writing Rigor Banner inside O5 */}
                  {mod.id === 'o5' ? (
                    <div className="oet-idiom-banner oet-writing-rigor-banner">
                      <div className="oet-idiom-banner-copy">
                        <div className="oet-module-eyebrow">
                          <span className="oet-gold-crest">
                            NEW: 35+ ENTRY HOSPITAL CHARTS · REDLINE SURGERY ·
                            BLIND ASSESSOR LAB
                          </span>
                          <span className="oet-scope-pill">
                            Exam-Strict 5m No-Pen Lock · CBLA Trap Linters
                          </span>
                        </div>
                        <div className="oet-lesson-card-title">
                          3-Mode Clinical Writing Workbench Inside Every O5
                          Studio
                        </div>
                        <p className="oet-module-subtitle">
                          Practice authentic telegraphic ward shorthand &amp;
                          serial vitals matrices (33 raw entries on O5-L2,
                          O5-L9, O5-L10), excise 310 C+ defects in Redline
                          Surgery, and calibrate your grading eye across 6
                          anonymized OET assessor scripts.
                        </p>
                      </div>
                      <div className="oet-idiom-banner-actions">
                        <Link
                          href={`/oet/lessons/o5-l9?profession=${encodeURIComponent(activeProfession)}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Launch 33-Entry Capstone Studio (O5-L9) →</span>
                        </Link>
                        <Link
                          href={`/oet/lessons/o5-l1?profession=${encodeURIComponent(activeProfession)}`}
                          className="btn btn-outline-teal btn-sm"
                        >
                          <span>Open Redline &amp; Assessor Lab (O5-L1)</span>
                        </Link>
                      </div>
                    </div>
                  ) : null}

                  {/* Wave OET-D3 Trust-Gated Adaptive Virtual Patients Banner inside O6 */}
                  {mod.id === 'o6' ? (
                    <div className="oet-idiom-banner oet-vsp-hub-banner">
                      <div className="oet-idiom-banner-copy">
                        <div className="oet-module-eyebrow">
                          <span className="oet-gold-crest">
                            TRUST-GATED ADAPTIVE VIRTUAL PATIENTS + 2-UP OSCE
                            CO-OP
                          </span>
                          <span className="oet-scope-pill">
                            52 Gated ICE Cues · Prosody &amp; Interruption
                            Biometrics
                          </span>
                        </div>
                        <div className="oet-lesson-card-title">
                          Closed-Loop Virtual Standardized Patients Inside Every
                          O6 OSCE
                        </div>
                        <p className="oet-module-subtitle">
                          Practice 5–7 turn unscripted consultations where
                          hidden patient fears stay physically locked until you
                          earn real trust (τ ≥ θ), then inspect your Causal
                          Trust-Trajectory SVG debrief and talk-time share.
                        </p>
                      </div>
                      <div className="oet-idiom-banner-actions">
                        <Link
                          href={`/oet/lessons/o6-l1?profession=${encodeURIComponent(activeProfession)}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Launch Adaptive Virtual Patient (O6-L1) →</span>
                        </Link>
                        <Link
                          href={`/oet/lessons/o6-l10?profession=${encodeURIComponent(activeProfession)}`}
                          className="btn btn-outline-teal btn-sm"
                        >
                          <span>Full Capstone OSCE (O6-L10)</span>
                        </Link>
                      </div>
                    </div>
                  ) : null}

                  {/* Skill Lessons (O1–O6) — Map & Syllabus Dual View */}
                  {mod.lessons ? (
                    <>
                      {viewMode === 'roadmap' ? (
                        <div className="oet-lessons-grid">
                          {mod.lessons.map((lesson, idx) => {
                            const collapsedExtra = !isShowingAll && idx >= 2;
                            const progress = progressByLessonId[lesson.id];
                            const completedCount =
                              progress?.completedStages.length ?? 0;
                            const pct = progress
                              ? computeOetLessonCompletionPct(
                                  progress.completedStages
                                )
                              : 0;
                            const cardTone = getProgressTone(pct);
                            const cardRingOffset =
                              cardRingCirc -
                              (cardTone.ringEffectivePct / 100) * cardRingCirc;
                            const isAuthored =
                              lesson.contentStatus === 'authored';
                            const lessonHref =
                              lesson.trackScope === 'profession_switched'
                                ? `/oet/lessons/${lesson.id}?profession=${encodeURIComponent(activeProfession)}`
                                : `/oet/lessons/${lesson.id}`;
                            const prescribedItem = prescribedByLessonId.get(
                              lesson.id
                            );

                            return (
                              <div
                                key={lesson.id}
                                className={`oet-lesson-card oet-quest-card${isAuthored ? ' is-authored' : ''}${prescribedItem ? ' is-prescribed-priority' : ''}${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                              >
                                <div className="oet-quest-card-top">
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
                                    <div className="oet-module-eyebrow">
                                      <span className="oet-scope-pill mono">
                                        {mod.code}-L{lesson.orderIndex}
                                      </span>
                                      <span className="oet-scope-pill mono">
                                        <Clock size={12} aria-hidden="true" />{' '}
                                        {lesson.estimatedTotalMin}m
                                      </span>
                                      {pct >= 100 ? (
                                        <span className="badge badge-emerald">
                                          Mastered ✓
                                        </span>
                                      ) : lesson.id === nextOetLesson?.id ? (
                                        <span className="badge badge-current-quest">
                                          Current
                                        </span>
                                      ) : null}
                                      {prescribedItem ? (
                                        <span className="oet-prescribed-badge">
                                          ★ Priority #{prescribedItem.priorityRank}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="oet-lesson-card-title">
                                      {lesson.title}
                                    </div>
                                  </div>
                                </div>

                                {prescribedItem ? (
                                  <p className="oet-prescribed-note">
                                    Diagnostic Focus: {prescribedItem.reason}
                                  </p>
                                ) : null}

                                <p className="oet-lesson-card-summary">
                                  {lesson.summary}
                                </p>

                                <div className="oet-criteria-row">
                                  {lesson.targetCriteria
                                    .slice(0, 3)
                                    .map((crit) => (
                                      <span
                                        key={crit}
                                        className="oet-criterion-chip"
                                      >
                                        {crit}
                                      </span>
                                    ))}
                                </div>

                                {isAuthored ? (
                                  <div className="oet-stage-segments-block">
                                    <div className="oet-stage-segments-meta">
                                      <span>5-Stage Clinical Loop</span>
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
                                    <div className="oet-stage-segments">
                                      {OET_FIVE_STAGE_LABELS.map(
                                        (stageLabel, sIdx) => (
                                          <span
                                            key={stageLabel}
                                            className={`oet-stage-segment${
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
                                    <div className="oet-quest-card-footer">
                                      <Link
                                        href={lessonHref}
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
                                    </div>
                                  </div>
                                ) : null}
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
                                    lesson.id === nextOetLesson?.id
                                  ? 'is-active'
                                  : 'is-upcoming';
                            const lessonHref =
                              lesson.trackScope === 'profession_switched'
                                ? `/oet/lessons/${lesson.id}?profession=${encodeURIComponent(activeProfession)}`
                                : `/oet/lessons/${lesson.id}`;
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
                                      <span className="oet-prescribed-badge">
                                        ★ Priority #{prescribedItem.priorityRank}
                                      </span>
                                    ) : null}
                                    <span className="structured-lesson-time">
                                      {lesson.targetCriteria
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
                                  href={lessonHref}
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

                      {viewMode === 'roadmap' && itemCount > 2 ? (
                        <button
                          type="button"
                          className="oet-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? `Show Focused 2-Lesson Preview in Stage ${mod.stageNumber} ▴`
                            : `Show All ${itemCount} Lessons in Stage ${mod.stageNumber} ▾`}
                        </button>
                      ) : null}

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
                  ) : null}

                  {/* O7 Specialty Lay-Register Dossiers — Map & Syllabus Dual View */}
                  {mod.specialtyDossiers ? (
                    <>
                      {viewMode === 'roadmap' ? (
                        <div className="oet-lessons-grid">
                          {mod.specialtyDossiers.map((dossier, idx) => {
                            const collapsedExtra = !isShowingAll && idx >= 2;
                            const pairCount =
                              dossier.pairs?.length ||
                              dossier.previewPairs.length;
                            return (
                              <div
                                key={dossier.id}
                                className={`oet-lesson-card oet-quest-card is-authored${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                              >
                                <div className="oet-quest-card-top">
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
                                    <div className="oet-module-eyebrow">
                                      <span className="oet-scope-pill mono">
                                        O7-D{dossier.orderIndex}
                                      </span>
                                      <span className="oet-scope-pill">
                                        {pairCount} Lay Pairs + Quiz
                                      </span>
                                    </div>
                                    <div className="oet-lesson-card-title">
                                      {dossier.specialtyTitle}
                                    </div>
                                  </div>
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {dossier.clinicalScope}
                                </p>
                                <button
                                  type="button"
                                  className="btn btn-outline-teal btn-sm"
                                  onClick={() => openSpecialtyDossier(dossier)}
                                >
                                  <BookOpen size={14} aria-hidden="true" />
                                  <span>
                                    Open Lay-Register Dossier &amp; Quiz
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="structured-lessons-list">
                          {mod.specialtyDossiers.map((dossier) => {
                            const pairCount =
                              dossier.pairs?.length ||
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
                                      {pairCount} Lay Pairs
                                    </span>
                                    <span className="structured-lesson-time">
                                      {dossier.clinicalScope}
                                    </span>
                                  </div>
                                  <div className="structured-lesson-title">
                                    {dossier.specialtyTitle}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm structured-lesson-cta"
                                  onClick={() => openSpecialtyDossier(dossier)}
                                >
                                  Open Dossier
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {viewMode === 'roadmap' && itemCount > 2 ? (
                        <button
                          type="button"
                          className="oet-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? 'Show Focused 2-Dossier Preview ▴'
                            : `Show All ${itemCount} Specialty Dossiers ▾`}
                        </button>
                      ) : null}
                    </>
                  ) : null}

                  {/* O8 Capstone Recall & 185-Minute Mock Modes — Map & Syllabus Dual View */}
                  {mod.mockSlots ? (
                    <>
                      <div className="oet-o8-clubbing-strip">
                        <div className="oet-o8-clubbing-copy">
                          <span className="oet-cutoff-chip is-gold">
                            {regulatorProfile.shortLabel}
                          </span>
                          <span>
                            Finished an O8 mock? Verify single-sitting or
                            12-month 2-sitting clubbing floors against{' '}
                            <strong>{regulatorProfile.fullName}</strong>.
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={handleOpenScoreCheckerFromArena}
                        >
                          <ShieldCheck size={14} aria-hidden="true" />
                          <span>Test Mock / 2-Sitting Clubbing Scores</span>
                        </button>
                      </div>
                      {viewMode === 'roadmap' ? (
                        <div className="oet-lessons-grid">
                          {mod.mockSlots.map((slot, idx) => {
                            const collapsedExtra = !isShowingAll && idx >= 2;
                            const isSwitchable =
                              slot.mode === 'case_note_triage_gauntlet' ||
                              slot.mode === 'dual_card_osce';
                            const arenaHref = isSwitchable
                              ? `/oet/simulations/${slot.id}?profession=${encodeURIComponent(activeProfession)}`
                              : `/oet/simulations/${slot.id}`;
                            return (
                              <div
                                key={slot.id}
                                className={`oet-lesson-card oet-quest-card is-authored${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                              >
                                <div className="oet-quest-card-top">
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
                                    <div className="oet-module-eyebrow">
                                      <span className="oet-scope-pill mono">
                                        {slot.durationMin}m
                                      </span>
                                      <span className="oet-scope-pill">
                                        {slot.professionScope}
                                      </span>
                                    </div>
                                    <div className="oet-lesson-card-title">
                                      {slot.title}
                                    </div>
                                  </div>
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {slot.summary}
                                </p>
                                <Link
                                  href={arenaHref}
                                  className="btn btn-primary btn-sm"
                                >
                                  <span>Launch Arena</span>
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="structured-lessons-list">
                          {mod.mockSlots.map((slot, idx) => {
                            const isSwitchable =
                              slot.mode === 'case_note_triage_gauntlet' ||
                              slot.mode === 'dual_card_osce';
                            const arenaHref = isSwitchable
                              ? `/oet/simulations/${slot.id}?profession=${encodeURIComponent(activeProfession)}`
                              : `/oet/simulations/${slot.id}`;
                            return (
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
                                      {slot.professionScope}
                                    </span>
                                  </div>
                                  <div className="structured-lesson-title">
                                    {slot.title}
                                  </div>
                                </div>
                                <Link
                                  href={arenaHref}
                                  className="btn btn-primary btn-sm structured-lesson-cta"
                                >
                                  Launch Arena
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {viewMode === 'roadmap' && itemCount > 2 ? (
                        <button
                          type="button"
                          className="oet-stage-expand-btn"
                          onClick={() =>
                            setExpandedAllItems((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                        >
                          {isShowingAll
                            ? 'Show Focused 2-Mode Preview ▴'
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

      {/* Accessible Overlay-Stack-Coordinated Clinical Lay-Register Dossier Modal */}
      <Modal
        size="lg"
        open={activeDossier !== null}
        title={
          activeDossier
            ? `${activeDossier.specialtyTitle} — Biomedical-to-Lay Dossier`
            : 'Clinical Lay-Register Dossier'
        }
        onClose={closeSpecialtyDossier}
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={closeSpecialtyDossier}
          >
            Close Dossier
          </button>
        }
      >
        {activeDossier ? (
          <div className="oet-dossier-pair-list">
            <p className="oet-module-subtitle">{activeDossier.clinicalScope}</p>

            {/* Specialty Pharmacology & SI Safety Rule Banner */}
            <div className="oet-pharma-safety-banner">
              <div className="oet-module-eyebrow">
                <ShieldCheck size={15} aria-hidden="true" />
                <strong>Specialty Pharmacology &amp; SI Safety Rule</strong>
              </div>
              <p>{activeDossier.pharmacologySafetyRule}</p>
            </div>

            {/* Modal View Tabs: 12 Pairs vs Practice Quiz */}
            <div
              className="oet-dossier-modal-tabs"
              role="tablist"
              aria-label="Dossier view mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={dossierTab === 'pairs'}
                className={`oet-sim-tab-btn${dossierTab === 'pairs' ? ' is-active' : ''}`}
                onClick={() => setDossierTab('pairs')}
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>
                  All {activeDossier.pairs?.length || activeDossier.previewPairs.length}{' '}
                  Lay-Register Pairs
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dossierTab === 'quiz'}
                className={`oet-sim-tab-btn${dossierTab === 'quiz' ? ' is-active' : ''}`}
                onClick={() => setDossierTab('quiz')}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Practice Lay-Translation Quiz</span>
              </button>
            </div>

            {dossierTab === 'pairs' ? (
              <>
                <div className="oet-dossier-search-wrap">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    className="oet-dossier-search-input"
                    aria-label="Filter clinical terms in this dossier"
                    placeholder="Filter terms (e.g., hypertension, spacer, insulin)..."
                    value={dossierSearch}
                    onChange={(e) => setDossierSearch(e.target.value)}
                  />
                </div>

                {filteredDossierPairs.length === 0 ? (
                  <p className="oet-module-subtitle">
                    No matching clinical terms found. Clear the filter to inspect
                    all 12 pairs.
                  </p>
                ) : (
                  filteredDossierPairs.map((pair) => (
                    <div key={pair.id} className="oet-dossier-pair-card">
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
                              pair.speakerGender === 'female'
                                ? 'diana'
                                : 'daniel'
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
                    </div>
                  ))
                )}
              </>
            ) : (
              <div className="oet-dossier-quiz-stack">
                {/* Authoritative Specialty Scenario Check */}
                <div className="oet-dossier-pair-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      SCENARIO CHECK
                    </span>
                  </div>
                  <p className="oet-vault-question-text">
                    {activeDossier.quickQuizCheck.question}
                  </p>
                  <div className="oet-vault-options-grid">
                    {activeDossier.quickQuizCheck.options.map((opt) => {
                      const picked = dossierQuickAnswer === opt;
                      const isRight =
                        dossierQuickAnswer !== null &&
                        opt === activeDossier.quickQuizCheck.correctAnswer;
                      const isWrong =
                        picked &&
                        opt !== activeDossier.quickQuizCheck.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`oet-vault-option-btn${picked ? ' is-selected' : ''}${isRight ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
                          onClick={() => setDossierQuickAnswer(opt)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {dossierQuickAnswer ? (
                    <div
                      className={`oet-item-review-note${dossierQuickAnswer === activeDossier.quickQuizCheck.correctAnswer ? ' is-pass' : ' is-miss'}`}
                    >
                      <strong>
                        {dossierQuickAnswer ===
                        activeDossier.quickQuizCheck.correctAnswer
                          ? 'Grade B+ Clinical Match ✓'
                          : 'Review Recommended:'}
                      </strong>{' '}
                      {activeDossier.quickQuizCheck.explanation}
                    </div>
                  ) : null}
                </div>

                {/* Dynamic Biomedical-to-Lay Self-Quiz Cards */}
                {generatedPairQuizzes.map((q, qIdx) => {
                  const chosen = dossierPairQuizAnswers[q.id] ?? null;
                  return (
                    <div key={q.id} className="oet-dossier-pair-card">
                      <div className="oet-module-eyebrow">
                        <span className="oet-scope-pill mono">
                          LAY MATCH {qIdx + 1}/4
                        </span>
                        <span className="oet-biomed-badge">
                          {q.biomedicalTerm}
                        </span>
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
                                setDossierPairQuizAnswers((prev) => ({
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
          </div>
        ) : null}
      </Modal>
      {/* 80-Idiom Bidirectional Commonwealth Patient Ear & Lay Decoder Modal */}
      <Modal
        size="lg"
        open={idiomGymOpen}
        title="80-Idiom Commonwealth Patient Ear & Lay Decoder"
        onClose={closeIdiomGym}
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={closeIdiomGym}
          >
            Close Decoder Gym
          </button>
        }
      >
        <div className="oet-idiom-modal-body">
          <div
            className="oet-dossier-modal-tabs"
            role="tablist"
            aria-label="Patient Ear Decoder mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={idiomGymTab === 'browse'}
              className={`oet-sim-tab-btn${idiomGymTab === 'browse' ? ' is-active' : ''}`}
              onClick={() => setIdiomGymTab('browse')}
            >
              <Headphones size={14} aria-hidden="true" />
              <span>Browse &amp; Listen (80 Idioms)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={idiomGymTab === 'quiz'}
              className={`oet-sim-tab-btn${idiomGymTab === 'quiz' ? ' is-active' : ''}`}
              onClick={() => setIdiomGymTab('quiz')}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>10-Card Ear &amp; Register Quiz</span>
            </button>
          </div>

          {/* 8-Body-System Filter Pills */}
          <div className="oet-idiom-filters-bar">
            <button
              type="button"
              className={`oet-genome-pill${idiomSystemFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => {
                setIdiomSystemFilter('all');
                setIdiomQuizAnswers({});
              }}
            >
              All 80 Systems
            </button>
            {(
              Object.keys(OET_IDIOM_SYSTEM_LABELS) as OetIdiomSystemCategory[]
            ).map((sysKey) => (
              <button
                key={sysKey}
                type="button"
                className={`oet-genome-pill${idiomSystemFilter === sysKey ? ' is-active' : ''}`}
                onClick={() => {
                  setIdiomSystemFilter(sysKey);
                  setIdiomQuizAnswers({});
                }}
              >
                {OET_IDIOM_SYSTEM_LABELS[sysKey]}
              </button>
            ))}
          </div>

          {idiomGymTab === 'browse' ? (
            <>
              <div className="oet-idiom-region-search-row">
                <div
                  className="oet-idiom-filters-bar"
                  role="group"
                  aria-label="Filter idioms by Commonwealth region"
                >
                  <button
                    type="button"
                    className={`oet-genome-pill${idiomRegionFilter === 'all' ? ' is-active' : ''}`}
                    onClick={() => setIdiomRegionFilter('all')}
                  >
                    All Regions
                  </button>
                  {(
                    Object.keys(
                      OET_COMMONWEALTH_REGION_LABELS
                    ) as OetCommonwealthRegion[]
                  ).map((regKey) => (
                    <button
                      key={regKey}
                      type="button"
                      className={`oet-genome-pill${idiomRegionFilter === regKey ? ' is-active' : ''}`}
                      onClick={() => setIdiomRegionFilter(regKey)}
                    >
                      {OET_COMMONWEALTH_REGION_LABELS[regKey]}
                    </button>
                  ))}
                </div>

                <div className="oet-dossier-search-wrap">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    className="oet-dossier-search-input"
                    aria-label="Search 80 patient idioms or clinical meanings"
                    placeholder="Search idioms (e.g., waterworks, funny turn, bunged up, vertigo)..."
                    value={idiomSearch}
                    onChange={(e) => setIdiomSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="oet-module-eyebrow">
                <span className="oet-cutoff-chip mono">
                  Showing {filteredColloquialIdioms.length} of{' '}
                  {OET_COLLOQUIAL_PATIENT_IDIOMS.length} Idioms
                </span>
              </div>

              <div className="oet-idiom-cards-list">
                {filteredColloquialIdioms.length === 0 ? (
                  <p className="oet-module-subtitle">
                    No idioms match this filter combination. Reset filters to
                    view all 80 Commonwealth patient expressions.
                  </p>
                ) : (
                  filteredColloquialIdioms.map((idiom) => (
                    <div key={idiom.id} className="oet-idiom-card">
                      <div className="oet-dossier-term-row">
                        <div className="oet-module-eyebrow">
                          <span className="oet-module-code-pill">
                            “{idiom.patientColloquialPhrase}”
                          </span>
                          <span className="oet-scope-pill">
                            {OET_IDIOM_SYSTEM_LABELS[idiom.systemCategory]}
                          </span>
                          <span className="oet-scope-pill">
                            {OET_COMMONWEALTH_REGION_LABELS[idiom.regionTag]}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() =>
                            speakEnglishText(
                              idiom.examplePatientSentence,
                              0.95,
                              idiom.speakerGender === 'female'
                                ? 'diana'
                                : 'daniel'
                            )
                          }
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Hear Patient</span>
                        </button>
                      </div>

                      <blockquote className="oet-modal-frame-quote">
                        “{idiom.examplePatientSentence}”
                      </blockquote>

                      <div className="oet-idiom-meta-grid">
                        <div className="oet-idiom-meta-cell">
                          <span className="oet-idiom-meta-label">
                            Part A Gap Target
                          </span>
                          <strong className="mono">
                            {idiom.listeningPartAGapTarget}
                          </strong>
                        </div>
                        <div className="oet-idiom-meta-cell">
                          <span className="oet-idiom-meta-label">
                            Clinical Meaning
                          </span>
                          <strong>{idiom.clinicalDocumentationTerm}</strong>
                        </div>
                      </div>

                      <div className="oet-lay-translation">
                        Warm O6 Speaking Mirror:{' '}
                        <span>“{idiom.clinicianEmpatheticMirrorLine}”</span>
                      </div>

                      <div className="oet-idiom-trap-note">
                        <strong>Avoid Misread Trap:</strong>{' '}
                        {idiom.distractorClinicalMisread}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="oet-dossier-quiz-stack">
              <div className="oet-idiom-quiz-toolbar">
                <div
                  className="oet-dossier-modal-tabs"
                  role="group"
                  aria-label="Quiz direction"
                >
                  <button
                    type="button"
                    className={`oet-genome-pill${idiomQuizMode === 'ear_to_clinical' ? ' is-active' : ''}`}
                    onClick={() => {
                      setIdiomQuizMode('ear_to_clinical');
                      setIdiomQuizAnswers({});
                    }}
                  >
                    Ear → Clinical Meaning (Part A)
                  </button>
                  <button
                    type="button"
                    className={`oet-genome-pill${idiomQuizMode === 'clinical_to_lay' ? ' is-active' : ''}`}
                    onClick={() => {
                      setIdiomQuizMode('clinical_to_lay');
                      setIdiomQuizAnswers({});
                    }}
                  >
                    Pathology → Natural Patient Lay Line (O6)
                  </button>
                </div>

                <div className="oet-cutoff-pills">
                  <span className="oet-cutoff-chip mono">
                    Score: {idiomQuizCorrectCount} / {idiomQuizAnsweredCount}{' '}
                    answered ({idiomQuizCards.length} cards)
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => {
                      setIdiomQuizRound((r) => r + 1);
                      setIdiomQuizAnswers({});
                    }}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Fresh 10-Card Batch</span>
                  </button>
                </div>
              </div>

              {idiomQuizCards.map((card, cIdx) => {
                const chosen = idiomQuizAnswers[card.id] ?? null;
                return (
                  <div key={card.id} className="oet-idiom-card">
                    <div className="oet-dossier-term-row">
                      <div className="oet-module-eyebrow">
                        <span className="oet-scope-pill mono">
                          CARD {cIdx + 1}/{idiomQuizCards.length}
                        </span>
                        <span className="oet-scope-pill">
                          {OET_IDIOM_SYSTEM_LABELS[card.systemCategory]}
                        </span>
                        <span className="oet-scope-pill">
                          {OET_COMMONWEALTH_REGION_LABELS[card.regionTag]}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          speakEnglishText(
                            card.audioText,
                            0.95,
                            card.speakerGender === 'female'
                              ? 'diana'
                              : 'daniel'
                          )
                        }
                      >
                        <Volume2 size={14} aria-hidden="true" />
                        <span>Play Patient Audio</span>
                      </button>
                    </div>

                    <p className="oet-vault-question-text">
                      {card.questionStem}
                    </p>

                    <div className="oet-vault-options-grid">
                      {card.options.map((opt) => {
                        const picked = chosen === opt;
                        const isRight =
                          chosen !== null && opt === card.correctAnswer;
                        const isWrong = picked && opt !== card.correctAnswer;
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`oet-vault-option-btn${picked ? ' is-selected' : ''}${isRight ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
                            onClick={() =>
                              setIdiomQuizAnswers((prev) => ({
                                ...prev,
                                [card.id]: opt,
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
                        className={`oet-item-review-note${chosen === card.correctAnswer ? ' is-pass' : ' is-miss'}`}
                      >
                        <strong>
                          {chosen === card.correctAnswer
                            ? 'Accurate Clinical Match ✓'
                            : 'Review Recommended:'}
                        </strong>{' '}
                        {card.explanation}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* 12-Minute 4-Skill Clinical Diagnostic Triage Modal */}
      <Modal
        size="lg"
        open={triageModalOpen}
        title="12-Minute 4-Skill Clinical Diagnostic Triage Intake"
        onClose={closeDiagnosticTriageModal}
        footer={
          liveTriageEval ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={closeDiagnosticTriageModal}
            >
              View Personalized Study Plan on Hub
            </button>
          ) : (
            <div className="oet-sim-clock-actions">
              <button
                type="button"
                className="btn btn-outline-teal"
                onClick={closeDiagnosticTriageModal}
              >
                Save &amp; Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isSubmittingTriage || triageAnsweredCount === 0}
                onClick={handleSubmitDiagnosticTriage}
              >
                {isSubmittingTriage ? (
                  <Loader2 size={15} className="oet-spin" aria-hidden="true" />
                ) : (
                  <ClipboardCheck size={15} aria-hidden="true" />
                )}
                <span>
                  {isSubmittingTriage
                    ? 'Scoring Triage...'
                    : `Submit Diagnostic (${triageAnsweredCount}/12)`}
                </span>
              </button>
            </div>
          )
        }
      >
        <div className="oet-triage-modal-body">
          {!liveTriageEval ? (
            <>
              <div className="oet-checker-head">
                <div className="oet-module-eyebrow">
                  <span className="oet-module-code-pill mono">
                    CASE {triageStepIndex + 1} OF{' '}
                    {OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length}
                  </span>
                  <span className="oet-scope-pill">
                    {activeTriageQuestion.domainLabel}
                  </span>
                  <span className="oet-criterion-chip">
                    {activeTriageQuestion.criterionCode}
                  </span>
                </div>
                <span
                  className={`oet-cutoff-chip mono${triageSecondsLeft <= 90 ? ' is-alert' : ' is-gold'}`}
                >
                  <Clock size={14} aria-hidden="true" />
                  <span>{formatTriageClock(triageSecondsLeft)}</span>
                </span>
              </div>

              <div className="oet-progress-track" aria-hidden="true">
                <div
                  className="oet-progress-fill"
                  style={{
                    width: `${Math.round(((triageStepIndex + 1) / OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length) * 100)}%`,
                  }}
                />
              </div>

              <div className="oet-triage-nav-dots" role="group" aria-label="Jump to diagnostic case">
                {OET_DIAGNOSTIC_TRIAGE_QUESTIONS.map((q, idx) => {
                  const answered = Boolean((triageAnswers[q.id] ?? '').trim());
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`oet-triage-dot mono${idx === triageStepIndex ? ' is-current' : ''}${answered ? ' is-answered' : ''}`}
                      onClick={() => {
                        stopSpeechPlayback();
                        setTriageStepIndex(idx);
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="oet-dossier-pair-card">
                <p className="oet-text-para">
                  {activeTriageQuestion.clinicalVignette}
                </p>

                {activeTriageQuestion.audioCueText ? (
                  <div className="oet-triage-audio-bar">
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() =>
                        speakEnglishText(
                          activeTriageQuestion.audioCueText!,
                          0.95,
                          activeTriageQuestion.speakerGender === 'female'
                            ? 'diana'
                            : 'daniel'
                        )
                      }
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Listen Clinical Audio Cue</span>
                    </button>
                    <span className="oet-scope-pill">
                      Quiet-Lab Script: “{activeTriageQuestion.audioCueText}”
                    </span>
                  </div>
                ) : null}

                <p className="oet-vault-question-text">
                  {activeTriageQuestion.questionStem}
                </p>

                <div className="oet-vault-options-grid">
                  {activeTriageQuestion.options.map((opt) => {
                    const selected =
                      triageAnswers[activeTriageQuestion.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`oet-vault-option-btn${selected ? ' is-selected' : ''}`}
                        onClick={() =>
                          setTriageAnswers((prev) => ({
                            ...prev,
                            [activeTriageQuestion.id]: opt,
                          }))
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="oet-checker-head">
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  disabled={triageStepIndex === 0}
                  onClick={() => {
                    stopSpeechPlayback();
                    setTriageStepIndex((i) => Math.max(0, i - 1));
                  }}
                >
                  ← Previous Case
                </button>
                <span className="oet-scope-pill mono">
                  {triageAnsweredCount} /{' '}
                  {OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length} Answered
                </span>
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  disabled={
                    triageStepIndex >=
                    OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length - 1
                  }
                  onClick={() => {
                    stopSpeechPlayback();
                    setTriageStepIndex((i) =>
                      Math.min(
                        OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length - 1,
                        i + 1
                      )
                    );
                  }}
                >
                  Next Case →
                </button>
              </div>
            </>
          ) : (
            <div className="oet-dossier-quiz-stack">
              <div className="oet-verdict-banner" role="status">
                <div className="oet-verdict-headline">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>
                    Baseline Score: {liveTriageEval.correctCount}/
                    {liveTriageEval.totalCount} ({liveTriageEval.accuracyPct}%)
                    — {liveTriageEval.estimatedBaselineBandLabel}
                  </span>
                </div>
                <p className="oet-regulator-rule-text">
                  {liveTriageEval.triggeredErrorGenomeIds.length > 0
                    ? `${liveTriageEval.triggeredErrorGenomeIds.length} missed clinical habit(s) queued automatically into your 1d → 14d Spaced Error-Genome Vault.`
                    : 'Zero missed triage items — top stretch capstones prescribed below for AHPRA 360+ and Grade A polishing.'}
                </p>
              </div>

              <div className="oet-triage-domain-grid">
                {(
                  Object.entries(liveTriageEval.domainScores) as Array<
                    [
                      keyof typeof liveTriageEval.domainScores,
                      { correct: number; total: number; accuracyPct: number },
                    ]
                  >
                ).map(([domainKey, score]) => (
                  <div key={domainKey} className="oet-triage-domain-chip">
                    <span className="oet-control-label">
                      {domainKey.replace(/_/g, ' ')}
                    </span>
                    <strong className="mono">
                      {score.correct}/{score.total} ({score.accuracyPct}%)
                    </strong>
                  </div>
                ))}
              </div>

              <div className="oet-triage-prescription-grid">
                {liveTriageEval.prescribedLessons.map((item) => (
                  <Link
                    key={item.lessonId}
                    href={`/oet/lessons/${item.lessonId}?profession=${encodeURIComponent(activeProfession)}`}
                    className="oet-prescription-card"
                    onClick={closeDiagnosticTriageModal}
                  >
                    <div className="oet-module-eyebrow">
                      <span className="oet-module-code-pill mono">
                        #{item.priorityRank} · {item.moduleCode}
                      </span>
                      <span className="oet-scope-pill">
                        {item.criterionCode}
                      </span>
                    </div>
                    <div className="oet-lesson-card-title">
                      {item.lessonTitle}
                    </div>
                    <p className="oet-lesson-card-summary">{item.reason}</p>
                  </Link>
                ))}
              </div>

              {OET_DIAGNOSTIC_TRIAGE_QUESTIONS.map((q) => {
                const chosen = (triageAnswers[q.id] ?? '').trim();
                const isCorrect = chosen === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className={`oet-item-review-note${isCorrect ? ' is-pass' : ' is-miss'}`}
                  >
                    <strong>
                      Case {q.orderIndex} ({q.criterionCode}):{' '}
                      {isCorrect ? 'Correct ✓' : 'Missed — Repair Queued'}
                    </strong>{' '}
                    — {q.explanation}
                    {!isCorrect ? ` (Trap: ${q.cPlusTrapNote})` : ''}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
