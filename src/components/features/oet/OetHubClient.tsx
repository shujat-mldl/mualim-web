'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Headphones,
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
import { useToast } from '@/components/ui/Toast';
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
  const [isSubmittingTriage, startTriageTransition] = useTransition();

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
      showToast(
        `Diagnostic Triage saved (${res.evaluation.correctCount}/${res.evaluation.totalCount}) — Personalized O1–O8 Study Plan ready!`,
        'success'
      );
    });
  }

  // Module accordion state: O1 open by default, others collapsed for focused scanning
  const [openModules, setOpenModules] = useState<Record<OetModuleId, boolean>>({
    o1: true,
    o2: false,
    o3: false,
    o4: false,
    o5: false,
    o6: false,
    o7: false,
    o8: false,
  });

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

  const allModulesOpen = useMemo(
    () => Object.values(openModules).every(Boolean),
    [openModules]
  );

  function persistPreferences(
    nextProfession: OetActiveProfession,
    nextRegulator: OetRegulatorId
  ) {
    const profile = OET_REGULATOR_PROFILES[nextRegulator];
    const nextTargetScore = Math.max(
      profile.targetCutoffs.listening,
      profile.targetCutoffs.reading,
      profile.targetCutoffs.writing,
      profile.targetCutoffs.speaking
    );
    router.replace(
      `/oet?profession=${encodeURIComponent(nextProfession)}&regulator=${encodeURIComponent(nextRegulator)}`,
      { scroll: false }
    );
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

  return (
    <div className="oet-hub-shell">
      {/* Forest-Emerald & Warm-Gold Command Banner */}
      <header className="oet-hero-banner" data-tour="oet-hub-hero">
        <div className="oet-hero-top">
          <div className="oet-hero-identity">
            <span className="oet-gold-crest">
              <Stethoscope size={14} aria-hidden="true" />
              <span>OET HEALTHCARE · CLINICAL COMMUNICATION STUDIO</span>
            </span>
            <h1 className="oet-hero-title">OET 2.0 Clinical Mastery Studio</h1>
            <p className="oet-hero-subtitle">
              Assalam-o-Alaikum, {studentFirstName}. Train under the Clinical
              Apprenticeship &amp; Communication Pedagogy: Calgary-Cambridge
              Speaking · Subtraction-First Case-Note Triage · 15m Part A Lookup.
            </p>
          </div>
          <Link
            href="/oet/lessons/o1-l1"
            className="btn btn-primary"
            style={{ flexShrink: 0 }}
          >
            <span>Start Stage 1 Briefing →</span>
          </Link>
        </div>

        <div className="oet-hero-kpi-row">
          <div className="oet-hero-kpi-tile">
            <span className="oet-hero-kpi-label">Lessons Mastered</span>
            <span className="oet-hero-kpi-value mono">
              {masteredLessonsCount} / {catalog.totalSkillLessons} Lessons
            </span>
            <span className="oet-hero-kpi-sub">
              {catalog.authoredSkillLessons} interactive O1–O6 lessons live now
            </span>
          </div>

          <div className="oet-hero-kpi-tile">
            <span className="oet-hero-kpi-label">Target Regulator</span>
            <span className="oet-hero-kpi-value">
              {regulatorProfile.fullName}
            </span>
            <span className="oet-hero-kpi-sub mono">
              L {regulatorProfile.targetCutoffs.listening} · R{' '}
              {regulatorProfile.targetCutoffs.reading} · W{' '}
              {regulatorProfile.targetCutoffs.writing} · S{' '}
              {regulatorProfile.targetCutoffs.speaking}
            </span>
          </div>

          <div className="oet-hero-kpi-tile">
            <span className="oet-hero-kpi-label">Active Profession Track</span>
            <span className="oet-hero-kpi-value">
              {PROFESSION_FULL_LABELS[activeProfession]}
            </span>
            <span className="oet-hero-kpi-sub">
              Switches Writing (O5), Speaking (O6) &amp; Arena (O8) cases
            </span>
          </div>
        </div>
      </header>

      {/* Profession & 2026 Regulator Control Bar */}
      <section className="oet-controls-card" data-tour="oet-track-controls">
        <div className="oet-controls-grid">
          <div className="oet-control-block">
            <span className="oet-control-label">1. Profession Track</span>
            <div
              className="oet-profession-toggle oet-profession-toggle-five"
              role="group"
              aria-label="Select OET Profession Track"
            >
              {ALL_ACTIVE_PROFESSIONS.map((prof) => (
                <button
                  key={prof}
                  type="button"
                  className={`oet-prof-btn${activeProfession === prof ? ' is-active' : ''}`}
                  aria-pressed={activeProfession === prof}
                  disabled={isSavingPref}
                  onClick={() => handleSelectProfession(prof)}
                >
                  <Stethoscope size={14} aria-hidden="true" />
                  <span>{PROFESSION_LABELS[prof]}</span>
                </button>
              ))}
            </div>
            <span className="oet-shared-note">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>
                5 active clinical tracks live (Medicine, Nursing, Pharmacy,
                Dentistry, Physiotherapy) · Listening &amp; Reading shared
                across all 12 OET professions
              </span>
            </span>
          </div>

          <div className="oet-control-block">
            <label htmlFor="oetRegulatorSelect" className="oet-control-label">
              2. Target 2026 Healthcare Regulator
            </label>
            <div className="oet-select-wrap">
              <select
                id="oetRegulatorSelect"
                className="oet-select"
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
                <ChevronDown size={18} strokeWidth={2.5} />
              </span>
            </div>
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
                        : recProf.fullName.replace(/^UK /, 'UK ')}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        <div className="oet-regulator-summary-strip">
          <div className="oet-cutoff-pills">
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
                {regulatorProfile.minAggregateScoreAcrossFour.toLocaleString()}{' '}
                Across 4 Papers
              </span>
            ) : null}
            <span className="oet-cutoff-chip is-gold">
              {regulatorProfile.allowTwoSittings
                ? `2 Sittings Allowed (${regulatorProfile.sittingWindowMonths}m Window)`
                : 'Strict Single Sitting Only'}
            </span>
            {!regulatorProfile.acceptsOetAtHome ? (
              <span className="oet-cutoff-chip is-alert">
                <AlertTriangle size={13} aria-hidden="true" />
                <span>Venue Only — OET@Home Rejected</span>
              </span>
            ) : (
              <span className="oet-cutoff-chip">
                Venue &amp; OET@Home Accepted
              </span>
            )}
          </div>
          <p className="oet-regulator-rule-text">
            {regulatorProfile.summaryRule}
          </p>
        </div>
      </section>

      {/* 12-Minute 4-Skill Clinical Diagnostic Triage & Personalized O1–O8 Study Prescription */}
      <section
        className="oet-diagnostic-triage-card"
        data-tour="oet-diagnostic-triage"
      >
        {!triageCompletedAt && !liveTriageEval ? (
          <div className="oet-checker-head">
            <div className="oet-triage-intro-copy">
              <div className="oet-module-eyebrow">
                <span className="oet-gold-crest">
                  <Target size={13} aria-hidden="true" />
                  <span>12-MINUTE 4-SKILL CLINICAL DIAGNOSTIC TRIAGE</span>
                </span>
                <span className="oet-scope-pill mono">
                  12 Cases · All 12 Error-Genome Families
                </span>
              </div>
              <h2 className="oet-checker-title">
                Pinpoint Your Fastest Path to Grade B+ Before Day 1 of Prep
              </h2>
              <p className="oet-module-subtitle">
                Complete 12 high-discrimination clinical cases across Reading
                Part A (45s/item + verbatim), Part C Stance, Listening Pivots
                &amp; Commonwealth Idioms, Case-Note Triage, Calgary-Cambridge
                Speaking, and 2026 Regulator Cutoffs to generate your
                personalized O1–O8 High-ROI Study Prescription.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openDiagnosticTriageModal(true)}
            >
              <ClipboardCheck size={16} aria-hidden="true" />
              <span>Start 12-Min Clinical Diagnostic Triage</span>
            </button>
          </div>
        ) : (
          <div className="oet-triage-prescription-wrap">
            <div className="oet-checker-head">
              <div>
                <div className="oet-module-eyebrow">
                  <span className="oet-cutoff-chip">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Diagnostic Baseline Complete ✓</span>
                  </span>
                  {liveTriageEval ? (
                    <span className="oet-cutoff-chip is-gold mono">
                      {liveTriageEval.correctCount}/{liveTriageEval.totalCount}{' '}
                      ({liveTriageEval.accuracyPct}%) ·{' '}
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
                    <span className="oet-scope-pill">{item.criterionCode}</span>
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
        )}
      </section>

      {/* Interactive Quick Score & Clubbing Checker */}
      <section
        className="oet-checker-card"
        data-tour="oet-regulator-checker"
      >
        <div className="oet-checker-head">
          <div>
            <h2 className="oet-checker-title">
              2026 Quick Score &amp; Clubbing Checker
            </h2>
            <p className="oet-module-subtitle">
              Test Sitting 1 (and optional Sitting 2 + delivery mode) live
              against {regulatorProfile.fullName} rules.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-teal"
            onClick={() => setCheckerOpen((prev) => !prev)}
            aria-expanded={checkerOpen}
          >
            <span>
              {checkerOpen ? 'Hide Score Checker' : 'Test My OET Scores'}
            </span>
            {checkerOpen ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>
        </div>

        {checkerOpen ? (
          <>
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
          </>
        ) : null}
      </section>

      {/* O1–O8 Modules Toolbar & Accordion */}
      <div className="oet-modules-toolbar">
        <div>
          <h2 className="oet-checker-title">
            O1–O8 Clinical Curriculum Roadmap ({catalog.totalSkillLessons}{' '}
            Lessons · 12 Dossiers · 6 Arena Modes)
          </h2>
          <p className="oet-module-subtitle">
            All 8 stages O1–O8 are live now: {catalog.authoredSkillLessons}/
            {catalog.totalSkillLessons} interactive clinical lessons, 12 O7
            Lay-Register Dossiers (144 pairs + self-quiz), and all 6 O8 Capstone
            Vault &amp; Mock Arena simulations.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline-teal"
          onClick={handleToggleExpandAllStages}
        >
          <span>
            {allModulesOpen ? 'Collapse All Stages' : 'Expand All Stages'}
          </span>
        </button>
      </div>

      <section className="oet-modules-stack" data-tour="oet-modules-list">
        {catalog.modules.map((mod) => {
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

          return (
            <article
              key={mod.id}
              className={`oet-module-card ${themeClass}`}
            >
              <button
                type="button"
                className="oet-module-header-btn"
                aria-expanded={isOpen}
                onClick={() => handleToggleModule(mod.id)}
              >
                <div className="oet-module-header-left">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill">
                      STAGE {mod.stageNumber} · {mod.code}
                    </span>
                    <span className="oet-scope-pill">{scopeLabel}</span>
                    <span className="oet-scope-pill mono">
                      {mod.lessons
                        ? `${mod.lessons.length} Lessons`
                        : mod.specialtyDossiers
                          ? `${mod.specialtyDossiers.length} Specialty Dossiers`
                          : `${mod.mockSlots?.length ?? 0} Arena Modes`}
                    </span>
                    {mod.lessons &&
                    mod.lessons.every(
                      (lesson) => lesson.contentStatus === 'authored'
                    ) ? (
                      <span className="oet-cutoff-chip">Live Studio ✓</span>
                    ) : null}
                    {mod.specialtyDossiers &&
                    mod.specialtyDossiers.every(
                      (d) => d.contentStatus === 'authored'
                    ) ? (
                      <span className="oet-cutoff-chip">Live Dossier ✓</span>
                    ) : null}
                    {mod.mockSlots &&
                    mod.mockSlots.every(
                      (slot) => slot.contentStatus === 'authored'
                    ) ? (
                      <span className="oet-cutoff-chip">Live Arena ✓</span>
                    ) : null}
                  </div>
                  <h2 className="oet-module-title">{mod.title}</h2>
                  <p className="oet-module-subtitle">{mod.subtitle}</p>
                </div>
                {isOpen ? (
                  <ChevronUp size={22} aria-hidden="true" />
                ) : (
                  <ChevronDown size={22} aria-hidden="true" />
                )}
              </button>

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

                  {/* Skill Lessons (O1–O6) */}
                  {mod.lessons ? (
                    <>
                      <div className="oet-lessons-grid">
                        {mod.lessons.map((lesson, idx) => {
                          const collapsedExtra = !isShowingAll && idx >= 2;
                          const progress = progressByLessonId[lesson.id];
                          const pct = progress
                            ? computeOetLessonCompletionPct(
                                progress.completedStages
                              )
                            : 0;
                          const isAuthored = lesson.contentStatus === 'authored';

                          return (
                            <div
                              key={lesson.id}
                              className={`oet-lesson-card${isAuthored ? ' is-authored' : ''}${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="oet-module-eyebrow">
                                  <span className="oet-scope-pill mono">
                                    {mod.code}-L{lesson.orderIndex}
                                  </span>
                                  <span className="oet-scope-pill mono">
                                    <Clock size={12} aria-hidden="true" />{' '}
                                    {lesson.estimatedTotalMin}m
                                  </span>
                                  <span className="oet-scope-pill">
                                    {isAuthored
                                      ? 'Live Interactive Studio'
                                      : `Wave OET-${lesson.deliveryWave} Studio`}
                                  </span>
                                </div>
                                <div className="oet-lesson-card-title">
                                  {lesson.title}
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {lesson.summary}
                                </p>
                              </div>

                              <div className="oet-criteria-row">
                                {lesson.targetCriteria.slice(0, 3).map((crit) => (
                                  <span
                                    key={crit}
                                    className="oet-criterion-chip"
                                  >
                                    {crit}
                                  </span>
                                ))}
                              </div>

                              {isAuthored ? (
                                <div
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '8px',
                                  }}
                                >
                                  <div className="oet-progress-track">
                                    <div
                                      className="oet-progress-fill"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: '8px',
                                    }}
                                  >
                                    <span
                                      className="mono"
                                      style={{
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        color: '#065F46',
                                      }}
                                    >
                                      {progress?.completedStages.length ?? 0}/5
                                      stages ({pct}%)
                                    </span>
                                    <Link
                                      href={
                                        lesson.trackScope ===
                                        'profession_switched'
                                          ? `/oet/lessons/${lesson.id}?profession=${encodeURIComponent(activeProfession)}`
                                          : `/oet/lessons/${lesson.id}`
                                      }
                                      className="btn btn-primary btn-sm"
                                    >
                                      <span>
                                        {pct > 0 ? 'Continue' : 'Open Lesson'}
                                      </span>
                                      <ArrowRight size={14} aria-hidden="true" />
                                    </Link>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>

                      {itemCount > 2 ? (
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
                    </>
                  ) : null}

                  {/* O7 Specialty Lay-Register Dossiers */}
                  {mod.specialtyDossiers ? (
                    <>
                      <div className="oet-lessons-grid">
                        {mod.specialtyDossiers.map((dossier, idx) => {
                          const collapsedExtra = !isShowingAll && idx >= 2;
                          const pairCount =
                            dossier.pairs?.length || dossier.previewPairs.length;
                          return (
                            <div
                              key={dossier.id}
                              className={`oet-lesson-card is-authored${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="oet-module-eyebrow">
                                  <span className="oet-scope-pill mono">
                                    O7-D{dossier.orderIndex}
                                  </span>
                                  <span className="oet-cutoff-chip">
                                    Live Dossier ✓
                                  </span>
                                  <span className="oet-scope-pill">
                                    {pairCount} Lay Pairs + Quiz Ready
                                  </span>
                                </div>
                                <div className="oet-lesson-card-title">
                                  {dossier.specialtyTitle}
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {dossier.clinicalScope}
                                </p>
                              </div>
                              <button
                                type="button"
                                className="btn btn-outline-teal btn-sm"
                                onClick={() => openSpecialtyDossier(dossier)}
                              >
                                <BookOpen size={14} aria-hidden="true" />
                                <span>Open Lay-Register Dossier &amp; Quiz</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {itemCount > 2 ? (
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

                  {/* O8 Capstone Recall & 185-Minute Mock Modes */}
                  {mod.mockSlots ? (
                    <>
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
                              className={`oet-lesson-card is-authored${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="oet-module-eyebrow">
                                  <span className="oet-scope-pill mono">
                                    {slot.durationMin}m
                                  </span>
                                  <span className="oet-scope-pill">
                                    {slot.professionScope}
                                  </span>
                                  <span className="oet-cutoff-chip">
                                    Live Arena ✓
                                  </span>
                                </div>
                                <div className="oet-lesson-card-title">
                                  {slot.title}
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {slot.summary}
                                </p>
                              </div>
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

                      {itemCount > 2 ? (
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
