'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  Clock,
  Compass,
  GraduationCap,
  Headphones,
  Layers,
  ListTree,
  Mic,
  PenLine,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  subscribeLabSignOut,
  subscribeOpenContextualGuide,
} from '@/lib/events/student-events';
import {
  submitIeltsDiagnosticTriageAction,
  updateIeltsTrackPreferenceAction,
} from '@/lib/ielts/actions';
import {
  computeIeltsLessonCompletionPct,
  filterIeltsLessonForTrack,
  IELTS_FIVE_STAGES,
  IELTS_TARGET_BAND_OPTIONS,
  normalizeIeltsCompletedStages,
} from '@/lib/ielts/band-math';
import {
  IELTS_DIAGNOSTIC_TIME_LIMIT_SEC,
  IELTS_DIAGNOSTIC_TRIAGE_ITEMS,
} from '@/lib/ielts/diagnostic-triage';
import { scanIeltsWritingDraft } from '@/lib/ielts/writing-evaluator';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  getActiveOverlayCount,
  isTopmostOverlay,
  pushOverlay,
  removeOverlay,
} from '@/lib/ui/overlay-stack';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  IeltsActiveTrack,
  IeltsAuthoredThemeDossierEntry,
  IeltsBandCriterion,
  IeltsDiagnosticTriageEvaluation,
  IeltsHubCatalogData,
  IeltsLessonProgressRecord,
  IeltsM8HubSummary,
  IeltsModuleId,
  IeltsPaper,
  IeltsStudentPreferences,
} from '@/types/ielts';

interface IeltsHubClientProps {
  studentFirstName: string;
  activeCoreUnitId: string;
  initialUrduSupport: boolean;
  completedCoreUnits: number;
  totalCoreUnits: number;
  catalog: IeltsHubCatalogData;
  initialPreferences: IeltsStudentPreferences;
  initialTrackViewScope?: 'my_track' | 'all';
  progressByLessonId: Record<string, IeltsLessonProgressRecord>;
  m8Summary: IeltsM8HubSummary;
}

type IeltsHubViewMode = 'roadmap' | 'structured';
type IeltsStageGroupFilter = 'all' | 'receptive' | 'productive' | 'capstone';

const IELTS_STAGE_GROUP_FILTERS: ReadonlyArray<{
  id: IeltsStageGroupFilter;
  label: string;
  moduleIds: readonly IeltsModuleId[];
}> = [
  {
    id: 'all',
    label: 'All Stages (M1–M8)',
    moduleIds: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'],
  },
  {
    id: 'receptive',
    label: 'Orientation & Receptive (M1, M2, M5)',
    moduleIds: ['m1', 'm2', 'm5'],
  },
  {
    id: 'productive',
    label: 'Writing & Speaking (M3, M4, M6)',
    moduleIds: ['m3', 'm4', 'm6'],
  },
  {
    id: 'capstone',
    label: 'Lexis & Mock Arena (M7–M8)',
    moduleIds: ['m7', 'm8'],
  },
];

const DOSSIER_FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PAPER_LABELS: Record<IeltsPaper, string> = {
  orientation: 'Exam Orientation',
  reading: 'Reading Paper',
  writing_task1: 'Writing Task 1',
  writing_task2: 'Writing Task 2',
  listening: 'Listening Paper',
  speaking: 'Speaking Interview',
  idea_bank: 'Idea & Lexis Vault',
  recall_mock: 'Recall & Mocks',
};

const MODULE_STAGE_THEME_META: Record<
  IeltsModuleId,
  {
    stageLabel: string;
    subtitle: string;
    themeClass: string;
    headingColor: string;
  }
> = {
  m1: {
    stageLabel: 'Stage 1 · Exam Architecture',
    subtitle:
      'Master official 9-band rounding, Task-2 double weighting, pacing clocks, and personal readiness triage.',
    themeClass: 'ielts-module-theme-m1',
    headingColor: '#065F46',
  },
  m2: {
    stageLabel: 'Stage 2 · Proof-Span Reading',
    subtitle:
      'Conquer all 12 Academic & General Training question archetypes through verbatim passage proof-span pinning.',
    themeClass: 'ielts-module-theme-m2',
    headingColor: '#115E59',
  },
  m3: {
    stageLabel: 'Stage 3 · Visual & Letter Craft',
    subtitle:
      'Synthesize Academic line, bar, pie, table, process & map visuals and write calibrated GT formal/semi-formal letters.',
    themeClass: 'ielts-module-theme-m3',
    headingColor: '#9A3412',
  },
  m4: {
    stageLabel: 'Stage 4 · Double-Weighted Essay',
    subtitle:
      'Build qualified theses, causal PEEL paragraphs, lexical chains, and error-free complex clauses across all 5 essay genres.',
    themeClass: 'ielts-module-theme-m4',
    headingColor: '#831843',
  },
  m5: {
    stageLabel: 'Stage 5 · Single-Play Audio Lab',
    subtitle:
      'Train ear precision under strict single-play rules: self-correction pivots, North-Up floor plans, seminars & lectures.',
    themeClass: 'ielts-module-theme-m5',
    headingColor: '#581C87',
  },
  m6: {
    stageLabel: 'Stage 6 · Live 3-Part Interview',
    subtitle:
      'Deliver natural 3-sentence Part 1 answers, 120-second Cue Card narratives, and calm Part 3 examiner pushback replies.',
    themeClass: 'ielts-module-theme-m6',
    headingColor: '#881337',
  },
  m7: {
    stageLabel: 'Stage 7 · Global Lexis Treasury',
    subtitle:
      'Unlock 72 Band-7.5+ academic collocations, 48 balanced debate pairs, Nastaliq Urdu glosses, and audio modeling.',
    themeClass: 'ielts-module-theme-m7',
    headingColor: '#78350F',
  },
  m8: {
    stageLabel: 'Stage 8 · Grand Capstone Championship Arena',
    subtitle:
      'Prove exam endurance across our 1d→3d→7d→14d Spaced Recall Vault, Full 165m 4-Paper Mocks, and 4 Official One-Skill Retakes.',
    themeClass: 'ielts-module-theme-m8-capstone',
    headingColor: '#FFFFFF',
  },
};

function getPaperIcon(paper: IeltsPaper) {
  switch (paper) {
    case 'reading':
      return BookOpen;
    case 'writing_task1':
    case 'writing_task2':
      return PenLine;
    case 'listening':
      return Headphones;
    case 'speaking':
      return Mic;
    case 'idea_bank':
      return Layers;
    case 'recall_mock':
      return Award;
    default:
      return Compass;
  }
}

function formatLinkedLessonChip(lessonId: string): string {
  const match = /^ielts-(m\d+)-(l\d+)$/i.exec(lessonId);
  if (!match || !match[1] || !match[2]) return lessonId.toUpperCase();
  return `${match[1].toUpperCase()}·${match[2].toUpperCase()}`;
}

function computeVisibleLessonIdSet(
  modules: IeltsHubCatalogData['modules'],
  track: IeltsActiveTrack,
  scope: 'my_track' | 'all'
): Set<string> {
  const ids = new Set<string>();
  for (const mod of modules) {
    for (const lesson of mod.lessons ?? []) {
      if (scope === 'all' || filterIeltsLessonForTrack(lesson.track, track)) {
        ids.add(lesson.id);
      }
    }
  }
  return ids;
}

export function IeltsHubClient({
  activeCoreUnitId,
  completedCoreUnits,
  totalCoreUnits,
  catalog,
  initialPreferences,
  initialTrackViewScope = 'my_track',
  progressByLessonId,
  m8Summary,
}: IeltsHubClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [selectedTrack, setSelectedTrack] = useState<IeltsActiveTrack>(
    initialPreferences.selectedTrack
  );
  const [targetBand, setTargetBand] = useState<number>(
    initialPreferences.targetBand
  );
  const [trackViewScope, setTrackViewScope] = useState<'my_track' | 'all'>(
    initialTrackViewScope
  );
  const firstIncompleteSkillModuleId: IeltsModuleId = useMemo(() => {
    const skillModIds: IeltsModuleId[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
    for (const modId of skillModIds) {
      const mod = catalog.modules.find((m) => m.id === modId);
      const lessons = mod?.lessons ?? [];
      const hasIncomplete = lessons.some(
        (lesson) =>
          normalizeIeltsCompletedStages(
            progressByLessonId[lesson.id]?.completedStages ?? []
          ).length < 5
      );
      if (hasIncomplete) return modId;
    }
    return 'm1';
  }, [catalog.modules, progressByLessonId]);
  const [expandedModules, setExpandedModules] = useState<
    Record<IeltsModuleId, boolean>
  >(() => ({
    m1: firstIncompleteSkillModuleId === 'm1',
    m2: firstIncompleteSkillModuleId === 'm2',
    m3: firstIncompleteSkillModuleId === 'm3',
    m4: firstIncompleteSkillModuleId === 'm4',
    m5: firstIncompleteSkillModuleId === 'm5',
    m6: firstIncompleteSkillModuleId === 'm6',
    m7: false,
    m8: m8Summary.dueRecallCount > 0,
  }));
  const [activeDossierId, setActiveDossierId] = useState<string | null>(null);
  const [dossierTab, setDossierTab] = useState<
    'collocations' | 'debates' | 'speaking' | 'forge'
  >('collocations');
  const [forgeDebateIndex, setForgeDebateIndex] = useState<number>(0);
  const [forgeDraft, setForgeDraft] = useState<string>('');
  const [forgeVerified, setForgeVerified] = useState<boolean>(false);

  // Wave DEPTH-5: 10-Minute 12-Item IELTS Diagnostic Triage & Study Prescription
  const [isTriageOpen, setIsTriageOpen] = useState<boolean>(false);
  const [triageAnswers, setTriageAnswers] = useState<Record<string, string>>(
    {}
  );
  const [triageSecondsLeft, setTriageSecondsLeft] = useState<number>(
    IELTS_DIAGNOSTIC_TIME_LIMIT_SEC
  );
  const [triageEvaluation, setTriageEvaluation] =
    useState<IeltsDiagnosticTriageEvaluation | null>(null);
  const [triageCompletedAt, setTriageCompletedAt] = useState<string | null>(
    initialPreferences.triageCompletedAt
  );
  const [triageWeakestCriteria, setTriageWeakestCriteria] = useState<
    IeltsBandCriterion[]
  >(initialPreferences.weakestCriteria);
  const [triageSeededCount, setTriageSeededCount] = useState<number>(0);
  const [triageExpanded, setTriageExpanded] = useState<boolean>(false);
  const [isSubmittingTriage, startSubmittingTriage] = useTransition();

  // Wave UI-UNITS-A: Dual Map | Syllabus view, stage-group filters & focused preview toggles
  const [viewMode, setViewMode] = useState<IeltsHubViewMode>('roadmap');
  const [stageGroupFilter, setStageGroupFilter] =
    useState<IeltsStageGroupFilter>('all');
  const [showAllByModule, setShowAllByModule] = useState<
    Record<IeltsModuleId, boolean>
  >({
    m1: true,
    m2: false,
    m3: false,
    m4: false,
    m5: false,
    m6: false,
    m7: false,
    m8: true,
  });

  useEffect(() => {
    const syncViewFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode(
        params.get('view') === 'structured' ? 'structured' : 'roadmap'
      );
    };
    const rafId = window.requestAnimationFrame(syncViewFromUrl);
    window.addEventListener('popstate', syncViewFromUrl);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('popstate', syncViewFromUrl);
    };
  }, []);

  useEffect(() => {
    if (!isTriageOpen) return;
    const timerId = window.setInterval(() => {
      setTriageSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isTriageOpen]);

  useEffect(() => {
    if (!isTriageOpen) return;
    const overlayId = 'ielts-diagnostic-triage-modal';
    pushOverlay(overlayId);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isTopmostOverlay(overlayId)) {
        event.preventDefault();
        setIsTriageOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      removeOverlay(overlayId);
    };
  }, [isTriageOpen]);

  useEffect(() => {
    return subscribeLabSignOut(() => {
      setIsTriageOpen(false);
      setTriageAnswers({});
      setTriageEvaluation(null);
      setTriageSecondsLeft(IELTS_DIAGNOSTIC_TIME_LIMIT_SEC);
      setTriageSeededCount(0);
    });
  }, []);

  const triageAnsweredCount = useMemo(
    () =>
      IELTS_DIAGNOSTIC_TRIAGE_ITEMS.filter((item) =>
        Boolean(triageAnswers[item.id])
      ).length,
    [triageAnswers]
  );

  const handleOpenTriageModal = () => {
    setTriageSecondsLeft(IELTS_DIAGNOSTIC_TIME_LIMIT_SEC);
    setIsTriageOpen(true);
  };

  const handleSubmitTriage = () => {
    if (triageAnsweredCount < IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length) {
      showToast(
        `Please answer all ${IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length} diagnostic items (${triageAnsweredCount}/${IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length} done).`,
        'warn'
      );
      return;
    }

    startSubmittingTriage(async () => {
      const res = await submitIeltsDiagnosticTriageAction({
        answers: triageAnswers,
        track: selectedTrack,
        targetBand,
      });
      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not save your IELTS Diagnostic Triage.',
          'warn'
        );
        return;
      }
      setTriageEvaluation(res.evaluation);
      setTriageCompletedAt(res.completedAt);
      setTriageWeakestCriteria(res.evaluation.weakestCriteria);
      setTriageSeededCount(res.seededRecallCount);
      setTriageExpanded(true);
      setIsTriageOpen(false);
      showToast(
        `Diagnostic Complete — Estimated Baseline Band ${res.evaluation.estimatedBaselineBand.toFixed(1)} (${res.evaluation.correctCount}/${res.evaluation.totalCount})${res.seededRecallCount > 0 ? ` · ${res.seededRecallCount} error drills queued` : ''}.`,
        'success'
      );
    });
  };

  const formatTriageClock = (sec: number): string => {
    const safe = Math.max(0, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };
  const [isSavingPref, startSavingPref] = useTransition();
  const [filterDiff, setFilterDiff] = useState<{
    addedIds: string[];
    droppedIds: string[];
    changedControl: 'track' | 'scope';
    stamp: number;
  } | null>(null);
  const filterDiffTimerRef = useRef<number | null>(null);
  const dossierDialogRef = useRef<HTMLDivElement | null>(null);
  const dossierPreviousFocusRef = useRef<HTMLElement | null>(null);

  const triggerFilterDiff = (
    prevTrack: IeltsActiveTrack,
    prevScope: 'my_track' | 'all',
    nextTrack: IeltsActiveTrack,
    nextScope: 'my_track' | 'all',
    changedControl: 'track' | 'scope'
  ) => {
    const prevSet = computeVisibleLessonIdSet(
      catalog.modules,
      prevTrack,
      prevScope
    );
    const nextSet = computeVisibleLessonIdSet(
      catalog.modules,
      nextTrack,
      nextScope
    );
    const addedIds = Array.from(nextSet).filter((id) => !prevSet.has(id));
    const droppedIds = Array.from(prevSet).filter((id) => !nextSet.has(id));

    if (filterDiffTimerRef.current !== null) {
      window.clearTimeout(filterDiffTimerRef.current);
      filterDiffTimerRef.current = null;
    }

    if (addedIds.length === 0 && droppedIds.length === 0) {
      setFilterDiff(null);
      return;
    }

    setFilterDiff({
      addedIds,
      droppedIds,
      changedControl,
      stamp: Date.now(),
    });

    filterDiffTimerRef.current = window.setTimeout(() => {
      setFilterDiff(null);
      filterDiffTimerRef.current = null;
    }, 3800);
  };

  const addedLessonSet = useMemo(
    () => new Set(filterDiff?.addedIds ?? []),
    [filterDiff]
  );
  const droppedLessonSet = useMemo(
    () => new Set(filterDiff?.droppedIds ?? []),
    [filterDiff]
  );

  useEffect(() => {
    const unsubLabSignOut = subscribeLabSignOut(() => {
      stopSpeechPlayback();
      setActiveDossierId(null);
      setDossierTab('collocations');
      setForgeDebateIndex(0);
      setForgeDraft('');
      setForgeVerified(false);
      if (filterDiffTimerRef.current !== null) {
        window.clearTimeout(filterDiffTimerRef.current);
        filterDiffTimerRef.current = null;
      }
      setFilterDiff(null);
    });

    const expandM1ForTour = () => {
      setExpandedModules((prev) => (prev.m1 ? prev : { ...prev, m1: true }));
    };

    let rafId: number | null = null;
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('onboarding') === '1'
    ) {
      rafId = window.requestAnimationFrame(expandM1ForTour);
    }

    const unsubGuide = subscribeOpenContextualGuide((detail) => {
      if (!detail.routeKey || detail.routeKey === 'ielts-hub') {
        expandM1ForTour();
      }
    });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (filterDiffTimerRef.current !== null) {
        window.clearTimeout(filterDiffTimerRef.current);
        filterDiffTimerRef.current = null;
      }
      unsubLabSignOut();
      unsubGuide();
      stopSpeechPlayback();
    };
  }, []);

  const lessonTitleById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const mod of catalog.modules) {
      for (const lesson of mod.lessons ?? []) {
        map[lesson.id] = lesson.title;
      }
    }
    return map;
  }, [catalog.modules]);

  const activeDossier = useMemo<
    (IeltsAuthoredThemeDossierEntry & { isAuthored: true }) | null
  >(() => {
    if (!activeDossierId) return null;
    for (const mod of catalog.modules) {
      if (!mod.themeDossiers) continue;
      for (const dossier of mod.themeDossiers) {
        if (dossier.id === activeDossierId && dossier.isAuthored) {
          return dossier;
        }
      }
    }
    return null;
  }, [activeDossierId, catalog.modules]);

  const openDossierModal = (dossierId: string) => {
    stopSpeechPlayback();
    setDossierTab('collocations');
    setForgeDebateIndex(0);
    setForgeDraft('');
    setForgeVerified(false);
    setActiveDossierId(dossierId);
  };

  const closeDossierModal = useCallback(() => {
    stopSpeechPlayback();
    setActiveDossierId(null);
    setForgeDebateIndex(0);
    setForgeDraft('');
    setForgeVerified(false);
  }, []);

  const isDossierOpen = Boolean(activeDossier);

  useEffect(() => {
    if (!isDossierOpen) return;

    const overlayId = 'ielts-dossier-modal';
    pushOverlay(overlayId);
    document.body.style.overflow = 'hidden';

    dossierPreviousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const dialog = dossierDialogRef.current;
    if (dialog) {
      const closeBtn = dialog.querySelector<HTMLElement>(
        '.ielts-dossier-close-btn'
      );
      const firstFocusable =
        closeBtn ??
        dialog.querySelector<HTMLElement>(DOSSIER_FOCUSABLE_SELECTOR);
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        dialog.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopmostOverlay(overlayId)) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeDossierModal();
        return;
      }

      if (event.key === 'Tab' && dossierDialogRef.current) {
        const focusable = Array.from(
          dossierDialogRef.current.querySelectorAll<HTMLElement>(
            DOSSIER_FOCUSABLE_SELECTOR
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      removeOverlay(overlayId);
      document.body.style.overflow =
        getActiveOverlayCount() === 0 ? '' : 'hidden';
      if (dossierPreviousFocusRef.current) {
        dossierPreviousFocusRef.current.focus();
        dossierPreviousFocusRef.current = null;
      }
    };
  }, [closeDossierModal, isDossierOpen]);

  const forgeEvaluation = useMemo(() => {
    if (!activeDossier) return null;
    const activePair =
      activeDossier.content.thesisDebatePairs[forgeDebateIndex] ??
      activeDossier.content.thesisDebatePairs[0];
    if (!activePair) return null;

    const scan = scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: 'discussion_both_views',
      promptText: activePair.debateQuestion,
      draftText: forgeDraft,
      minWords: 250,
    });

    const lowerDraft = forgeDraft.toLowerCase();
    const matchedCollocations = activeDossier.content.collocationClusters
      .filter((cluster) => lowerDraft.includes(cluster.phrase.toLowerCase()))
      .map((cluster) => cluster.phrase);

    const hasConcessiveSubordinator =
      /\b(although|even though|though|while|whereas|despite|granted that)\b/i.test(
        forgeDraft
      );

    const checks = [
      {
        id: 'word_count',
        label: 'Length: 60–110+ words',
        passed: scan.rawWordCount >= 60,
        detail: `${scan.rawWordCount} words drafted (target 60–110 words).`,
      },
      {
        id: 'collocations',
        label: 'Dossier Collocations (>= 2)',
        passed: matchedCollocations.length >= 2,
        detail:
          matchedCollocations.length >= 2
            ? `Deployed ${matchedCollocations.length} glowing collocations.`
            : `Detected ${matchedCollocations.length}/2 required dossier collocations.`,
      },
      {
        id: 'concession',
        label: 'Concessive Subordinator (>= 1)',
        passed: hasConcessiveSubordinator,
        detail: hasConcessiveSubordinator
          ? 'Concessive framing clause detected ("although / while / whereas / despite").'
          : 'Add a concessive subordinator (e.g., "Although...", "While...", "Whereas...") to concede then refute.',
      },
      {
        id: 'mechanical_linkers',
        label: 'Zero Mechanical Linkers',
        passed: scan.detectedMechanicalLinkers.length === 0,
        detail:
          scan.detectedMechanicalLinkers.length === 0
            ? 'No formulaic sentence starters detected.'
            : `Remove mechanical linker(s): ${scan.detectedMechanicalLinkers.join(', ')}.`,
      },
      {
        id: 'contrastive_slips',
        label: 'Zero Contrastive Grammar Calques',
        passed: scan.contrastiveSlips.length === 0,
        detail:
          scan.contrastiveSlips.length === 0
            ? 'Clean clause subordinators and verb-preposition valency.'
            : scan.contrastiveSlips
                .slice(0, 2)
                .map((s) => `"${s.matchedText}" -> ${s.fixHint}`)
                .join(' '),
      },
    ];

    return {
      activePair,
      scan,
      matchedCollocations,
      checks,
      allPassed: checks.every((c) => c.passed),
    };
  }, [activeDossier, forgeDebateIndex, forgeDraft]);

  const overallStats = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    const totalStages = allSkillLessons.length * 5;
    let completedStagesTotal = 0;
    let masteredLessons = 0;

    for (const lesson of allSkillLessons) {
      const stages = normalizeIeltsCompletedStages(
        progressByLessonId[lesson.id]?.completedStages ?? []
      );
      completedStagesTotal += stages.length;
      if (stages.length === 5) {
        masteredLessons += 1;
      }
    }

    const overallPct =
      totalStages > 0
        ? Math.round((completedStagesTotal / totalStages) * 100)
        : 0;
    return {
      totalSkillLessons: allSkillLessons.length,
      masteredLessons,
      overallPct,
    };
  }, [catalog.modules, progressByLessonId]);

  const nextIeltsLesson = useMemo(() => {
    const allSkillLessons = catalog.modules.flatMap((m) => m.lessons ?? []);
    const firstIncomplete = allSkillLessons.find(
      (lesson) =>
        lesson.isAuthored &&
        normalizeIeltsCompletedStages(
          progressByLessonId[lesson.id]?.completedStages ?? []
        ).length < 5
    );
    return firstIncomplete ?? catalog.modules[0]?.lessons?.[0] ?? null;
  }, [catalog.modules, progressByLessonId]);

  const overallTone = getProgressTone(overallStats.overallPct);

  const syncIeltsUrl = (
    nextTrack: IeltsActiveTrack,
    nextBand: number,
    nextScope: 'my_track' | 'all',
    nextView: IeltsHubViewMode = viewMode
  ) => {
    const params = new URLSearchParams();
    params.set('track', nextTrack);
    params.set('band', nextBand.toFixed(1));
    params.set('scope', nextScope);
    if (nextView === 'structured') {
      params.set('view', 'structured');
    }
    router.replace(`/ielts?${params.toString()}`, { scroll: false });
  };

  const handleViewModeChange = (nextView: IeltsHubViewMode) => {
    setViewMode(nextView);
    syncIeltsUrl(selectedTrack, targetBand, trackViewScope, nextView);
  };

  const visibleModules = useMemo(() => {
    if (stageGroupFilter === 'all') return catalog.modules;
    const group = IELTS_STAGE_GROUP_FILTERS.find(
      (g) => g.id === stageGroupFilter
    );
    const allowed = new Set(group?.moduleIds ?? []);
    return catalog.modules.filter((m) => allowed.has(m.id));
  }, [catalog.modules, stageGroupFilter]);

  const handleStageGroupChange = (nextGroup: IeltsStageGroupFilter) => {
    setStageGroupFilter(nextGroup);
    if (nextGroup !== 'all') {
      const group = IELTS_STAGE_GROUP_FILTERS.find((g) => g.id === nextGroup);
      if (group && group.moduleIds[0]) {
        setExpandedModules((prev) => ({
          ...prev,
          [group.moduleIds[0]!]: true,
        }));
      }
    }
  };

  const handleTrackSwitch = (nextTrack: IeltsActiveTrack) => {
    if (nextTrack === selectedTrack) return;
    triggerFilterDiff(
      selectedTrack,
      trackViewScope,
      nextTrack,
      trackViewScope,
      'track'
    );
    setSelectedTrack(nextTrack);
    syncIeltsUrl(nextTrack, targetBand, trackViewScope);
    startSavingPref(async () => {
      const res = await updateIeltsTrackPreferenceAction({
        track: nextTrack,
        targetBand,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save track preference.', 'warn');
        return;
      }
      showToast(
        nextTrack === 'academic'
          ? 'Switched to IELTS Academic Track.'
          : 'Switched to IELTS General Training Track.',
        'success'
      );
    });
  };

  const handleLessonFilterChange = (nextScope: 'my_track' | 'all') => {
    if (nextScope === trackViewScope) return;
    triggerFilterDiff(
      selectedTrack,
      trackViewScope,
      selectedTrack,
      nextScope,
      'scope'
    );
    setTrackViewScope(nextScope);
    syncIeltsUrl(selectedTrack, targetBand, nextScope);
  };

  const handleTargetBandChange = (nextBand: number) => {
    setTargetBand(nextBand);
    syncIeltsUrl(selectedTrack, nextBand, trackViewScope);
    startSavingPref(async () => {
      const res = await updateIeltsTrackPreferenceAction({
        track: selectedTrack,
        targetBand: nextBand,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not update target band.', 'warn');
        return;
      }
      showToast(`Target band set to Band ${nextBand.toFixed(1)}+.`, 'success');
    });
  };

  const toggleModule = (modId: IeltsModuleId) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  const jumpToIeltsSection = (
    modId: IeltsModuleId,
    targetDomId?: string
  ) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: true }));
    window.requestAnimationFrame(() => {
      const targetEl =
        (targetDomId ? document.getElementById(targetDomId) : null) ??
        document.getElementById(`ielts-mod-${modId}`);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const allModulesExpanded =
    visibleModules.length > 0 &&
    visibleModules.every((mod) => expandedModules[mod.id]);

  const handleToggleAllModules = () => {
    const targetOpen = !allModulesExpanded;
    setExpandedModules({
      m1: targetOpen,
      m2: targetOpen,
      m3: targetOpen,
      m4: targetOpen,
      m5: targetOpen,
      m6: targetOpen,
      m7: targetOpen,
      m8: targetOpen,
    });
    if (targetOpen) {
      setShowAllByModule({
        m1: true,
        m2: true,
        m3: true,
        m4: true,
        m5: true,
        m6: true,
        m7: true,
        m8: true,
      });
    }
  };

  const heroRingR = 21;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const heroRingOffset =
    heroRingCirc - (overallTone.ringEffectivePct / 100) * heroRingCirc;
  const stageRingR = 19;
  const stageRingCirc = 2 * Math.PI * stageRingR;
  const cardRingR = 18;
  const cardRingCirc = 2 * Math.PI * cardRingR;

  const firstBridgeMarkerAssigned = { done: false };

  return (
    <div className="ielts-shell">
      {/* I1: Compact 2-Column Hero Command Bar (Unified with All Units) */}
      <section className="ielts-hero">
        <div className="ielts-hero-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={48} variant="natural" />
            <div className="ielts-hero-copy" style={{ minWidth: 0, flex: 1 }}>
              <div className="ielts-hero-badges">
                <span className="badge badge-gold">
                  <GraduationCap size={13} aria-hidden="true" />
                  <span>Band 6.0 → 7.5+</span>
                </span>
                <span
                  className="hero-eyebrow-pill"
                  data-tour="ielts-advisory-banner"
                >
                  100% Open Access — Nothing Is Locked · {completedCoreUnits}/
                  {totalCoreUnits} Core Units
                </span>
              </div>

              <h1 className="ielts-hero-title">
                IELTS Academic &amp; General Training Studio
              </h1>

              <div className="ielts-hero-launch-row">
                <span className="world-map-focus-label">
                  Current Focus:{' '}
                  <strong>
                    {nextIeltsLesson
                      ? `${nextIeltsLesson.moduleId.toUpperCase()} Lesson ${nextIeltsLesson.orderIndex}`
                      : 'M1 Lesson 1'}
                  </strong>
                </span>
                <Link
                  href={`/ielts/lessons/${nextIeltsLesson?.id ?? 'ielts-m1-l1'}`}
                  className="world-ielts-hero-pill"
                >
                  <span>
                    {overallStats.masteredLessons > 0 ||
                    (nextIeltsLesson && nextIeltsLesson.id !== 'ielts-m1-l1')
                      ? `Continue ${nextIeltsLesson ? `${nextIeltsLesson.moduleId.toUpperCase()} Lesson ${nextIeltsLesson.orderIndex}` : 'M1 Lesson 1'} →`
                      : 'Start M1 Lesson 1 →'}
                  </span>
                </Link>
                <button
                  type="button"
                  className="world-ielts-hero-pill"
                  onClick={handleOpenTriageModal}
                >
                  <Clock size={12} aria-hidden="true" />
                  <span>
                    {triageEvaluation || triageCompletedAt
                      ? 'Retake 10-Min Diagnostic'
                      : '10-Min Diagnostic'}
                  </span>
                </button>
                {completedCoreUnits < totalCoreUnits ? (
                  <Link
                    href={`/units/${activeCoreUnitId}`}
                    className="world-ielts-hero-pill"
                  >
                    <span>Core Unit →</span>
                  </Link>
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
                    {overallStats.overallPct}%
                  </text>
                </svg>

                <div className="ielts-hero-overall-stack">
                  <div className="world-map-overall-stat mono">
                    {overallStats.masteredLessons}/
                    {overallStats.totalSkillLessons} Mastered (
                    {overallStats.overallPct}%)
                  </div>
                  <div className="ielts-hero-progress-meta">
                    <span>
                      {catalog.authoredSkillLessons} live 5-stage{' '}
                      {catalog.authoredSkillLessons === 1
                        ? 'lesson'
                        : 'lessons'}{' '}
                      · Band {targetBand.toFixed(1)}+
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label="Overall IELTS Studio mastery progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overallStats.overallPct}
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
              aria-label="IELTS Hub Display Mode"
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
            aria-label="Filter IELTS stages"
          >
            {IELTS_STAGE_GROUP_FILTERS.map((grp) => (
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
            onClick={handleToggleAllModules}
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

      {/* I2: Unified Compact Track Control & Quick-Jump Card */}
      <section
        className="mualim-card ielts-controls-card"
        data-tour="ielts-track-switcher"
        aria-label="IELTS Track and Target Band Settings"
      >
        <div className="ielts-controls-dropdown-grid">
          <div className="ielts-control-group">
            <label htmlFor="ielts-track-select" className="sr-only">
              Active IELTS Track
            </label>
            <div
              className={`ielts-select-wrap ${filterDiff?.changedControl === 'track' ? 'is-diff-pulsing' : ''}`}
            >
              <span className="ielts-select-tag" aria-hidden="true">
                TRACK
              </span>
              <select
                id="ielts-track-select"
                aria-label="Select IELTS Track"
                className="ielts-control-select"
                value={selectedTrack}
                disabled={isSavingPref}
                onChange={(e) =>
                  handleTrackSwitch(e.target.value as IeltsActiveTrack)
                }
              >
                <option value="academic">Academic Track</option>
                <option value="general_training">General Training Track</option>
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={18} strokeWidth={2.5} />
              </span>
            </div>
          </div>

          <div className="ielts-control-group">
            <label htmlFor="ielts-band-select" className="sr-only">
              Target Band Goal
            </label>
            <div className="ielts-select-wrap is-gold">
              <span className="ielts-select-tag is-gold" aria-hidden="true">
                GOAL
              </span>
              <select
                id="ielts-band-select"
                aria-label="Select Target IELTS Band"
                className="ielts-control-select mono"
                value={targetBand.toFixed(1)}
                disabled={isSavingPref}
                onChange={(e) => handleTargetBandChange(Number(e.target.value))}
              >
                {IELTS_TARGET_BAND_OPTIONS.map((band) => (
                  <option key={band} value={band.toFixed(1)}>
                    {band === 8.0
                      ? 'Band 8.0+ Target'
                      : `Band ${band.toFixed(1)} Target`}
                  </option>
                ))}
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={18} strokeWidth={2.5} />
              </span>
            </div>
          </div>

          <div className="ielts-control-group">
            <label htmlFor="ielts-scope-select" className="sr-only">
              Lesson Filter
            </label>
            <div
              className={`ielts-select-wrap ${filterDiff?.changedControl === 'scope' ? 'is-diff-pulsing' : ''}`}
            >
              <span className="ielts-select-tag" aria-hidden="true">
                FILTER
              </span>
              <select
                id="ielts-scope-select"
                aria-label="Filter lessons by track"
                className="ielts-control-select"
                value={trackViewScope}
                onChange={(e) =>
                  handleLessonFilterChange(e.target.value as 'my_track' | 'all')
                }
              >
                <option value="my_track">
                  {`My Track (${selectedTrack === 'academic' ? 'Academic' : 'General Training'})`}
                </option>
                <option value="all">All Tracks (Academic &amp; GT)</option>
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={18} strokeWidth={2.5} />
              </span>
            </div>
          </div>
        </div>

        {filterDiff !== null ? (
          <div
            key={filterDiff.stamp}
            className="ielts-filter-diff-banner"
            role="status"
            aria-live="polite"
          >
            {filterDiff.addedIds.length > 0 ? (
              <span className="ielts-diff-pill is-added">
                +{filterDiff.addedIds.length}{' '}
                {filterDiff.addedIds.length === 1 ? 'Lesson' : 'Lessons'} Added (
                {filterDiff.addedIds.map(formatLinkedLessonChip).join(', ')})
              </span>
            ) : null}
            {filterDiff.droppedIds.length > 0 ? (
              <span className="ielts-diff-pill is-dropped">
                −{filterDiff.droppedIds.length}{' '}
                {filterDiff.droppedIds.length === 1 ? 'Lesson' : 'Lessons'}{' '}
                Filtered Out (
                {filterDiff.droppedIds.map(formatLinkedLessonChip).join(', ')})
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="ielts-quick-jump-toolbar">
          <nav
            className="ielts-quick-jump-bar"
            aria-label="Quick jump to IELTS studios"
          >
            <button
              type="button"
              className="ielts-quick-jump-pill"
              onClick={() => jumpToIeltsSection(firstIncompleteSkillModuleId)}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>Skill Modules (M1–M6)</span>
            </button>
            <button
              type="button"
              className="ielts-quick-jump-pill"
              onClick={() => jumpToIeltsSection('m7', 'ielts-mod-m7')}
            >
              <Layers size={15} aria-hidden="true" />
              <span>M7 Lexis Dossiers (12)</span>
            </button>
            <button
              type="button"
              className={`ielts-quick-jump-pill${m8Summary.dueRecallCount > 0 ? ' is-due' : ''}`}
              onClick={() => jumpToIeltsSection('m8', 'ielts-m8-recall-vault')}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>M8 Spaced Recall ({m8Summary.dueRecallCount} Due)</span>
            </button>
            <button
              type="button"
              className="ielts-quick-jump-pill"
              onClick={() => jumpToIeltsSection('m8', 'ielts-m8-full-mocks')}
            >
              <Trophy size={15} aria-hidden="true" />
              <span>M8 Full Mocks &amp; Retakes (6)</span>
            </button>
          </nav>

          <div className="ielts-triage-inline-actions">
            {triageEvaluation || triageCompletedAt ? (
              <button
                type="button"
                className="accordion-expand-all-btn is-inline-toolbar"
                aria-expanded={triageExpanded}
                onClick={() => setTriageExpanded((prev) => !prev)}
              >
                <Target size={14} aria-hidden="true" />
                <span>
                  {triageExpanded ? 'Hide Prescription' : 'Show Prescription'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="accordion-expand-all-btn is-inline-toolbar"
                onClick={handleOpenTriageModal}
              >
                <Target size={14} aria-hidden="true" />
                <span>Start 10-Min Diagnostic Triage</span>
              </button>
            )}
          </div>
        </div>

        {/* Wave DEPTH-5: 10-Minute 12-Item IELTS Diagnostic Triage & Study Prescription */}
        {triageExpanded ? (
          <div
            className="ielts-triage-drawer"
            aria-label="10-Minute IELTS Diagnostic Triage and Study Prescription"
          >
            {triageEvaluation ? (
              <div className="ielts-triage-results" role="status">
                <div className="ielts-triage-summary-strip">
                  <div className="ielts-triage-band-box">
                    <span className="ielts-triage-band-label">
                      Estimated Baseline
                    </span>
                    <strong className="mono ielts-triage-band-val">
                      Band {triageEvaluation.estimatedBaselineBand.toFixed(1)}
                    </strong>
                    <span className="ielts-triage-band-sub">
                      {triageEvaluation.correctCount}/
                      {triageEvaluation.totalCount} exact (
                      {triageEvaluation.accuracyPct}%) · Target{' '}
                      {targetBand.toFixed(1)}
                    </span>
                  </div>

                  <div className="ielts-triage-papers-grid">
                    {(
                      [
                        ['reading', 'Reading'],
                        ['writing', 'Writing'],
                        ['listening', 'Listening'],
                        ['speaking', 'Speaking'],
                      ] as const
                    ).map(([paperKey, label]) => {
                      const stat = triageEvaluation.paperBreakdown[paperKey];
                      return (
                        <div key={paperKey} className="ielts-triage-paper-pill">
                          <span className="ielts-triage-paper-name">
                            {label}
                          </span>
                          <strong className="mono">
                            {stat.correct}/{stat.total} ({stat.accuracyPct}%)
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="ielts-triage-headline">
                  {triageEvaluation.readinessHeadline}
                  {triageSeededCount > 0
                    ? ` ${triageSeededCount} targeted drill${triageSeededCount === 1 ? '' : 's'} queued in your M8 Spaced Recall Vault.`
                    : ''}
                </p>

                {triageEvaluation.weakestErrorGenomes.length > 0 ? (
                  <div className="ielts-triage-genomes-row">
                    <span className="ielts-kpi-label">
                      Priority Error-Genomes Flagged:
                    </span>
                    <div className="ielts-criteria-row">
                      {triageEvaluation.weakestErrorGenomes.map((tag) => (
                        <span key={tag} className="badge badge-amber mono">
                          {tag.replace(/^eg_/, '').replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="ielts-triage-prescription-grid">
                  {triageEvaluation.studyPrescription.map((item) => (
                    <Link
                      key={item.lessonId}
                      href={item.href}
                      className="ielts-triage-rx-card"
                    >
                      <div className="ielts-triage-rx-top">
                        <span className="badge badge-teal mono">
                          #{item.priorityRank} · {item.moduleCode}
                        </span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </div>
                      <div className="ielts-triage-rx-title">{item.title}</div>
                      <p className="ielts-triage-rx-reason">{item.reason}</p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : triageCompletedAt ? (
              <div className="ielts-triage-persisted-strip" role="status">
                <div className="ielts-triage-persisted-copy">
                  <strong>Saved Diagnostic Profile Active</strong>
                  <span>
                    Priority focus criteria:{' '}
                    {triageWeakestCriteria.length > 0
                      ? triageWeakestCriteria.join(' · ')
                      : 'All 4 papers balanced — ready for M8 full mocks'}
                  </span>
                </div>
                <div className="ielts-triage-persisted-links">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleOpenTriageModal}
                  >
                    <span>Retake 10-Min Diagnostic</span>
                  </button>
                  <Link
                    href="/ielts/simulations/ielts-m8-s1"
                    className="btn btn-secondary btn-sm"
                  >
                    <span>Open M8 Recall Vault</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link
                    href={
                      selectedTrack === 'general_training'
                        ? '/ielts/simulations/ielts-m8-s3'
                        : '/ielts/simulations/ielts-m8-s2'
                    }
                    className="btn btn-secondary btn-sm"
                  >
                    <span>Launch Full Mock</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* M1–M8 Module & Lesson Explorer */}
      <section
        className="ielts-modules-stack"
        data-tour="ielts-module-grid"
        aria-label="IELTS M1 to M8 Curriculum Modules"
      >
        {visibleModules.map((mod) => {
          const stageNum = catalog.modules.findIndex((m) => m.id === mod.id) + 1;
          const PaperIcon = getPaperIcon(mod.paperFocus);
          const stageTheme = MODULE_STAGE_THEME_META[mod.id];
          const isExpanded = Boolean(expandedModules[mod.id]);
          const isShowingAll = Boolean(showAllByModule[mod.id]);

          if (mod.lessons) {
            const visibleLessons =
              trackViewScope === 'all'
                ? mod.lessons
                : mod.lessons.filter((lesson) =>
                    filterIeltsLessonForTrack(lesson.track, selectedTrack)
                  );
            const visibleLessonIdSet = new Set(visibleLessons.map((l) => l.id));
            const modAddedCount = mod.lessons.filter((l) =>
              addedLessonSet.has(l.id)
            ).length;
            const modDroppedCount = mod.lessons.filter((l) =>
              droppedLessonSet.has(l.id)
            ).length;
            const displayLessonsWithDiff = mod.lessons.filter(
              (l) => visibleLessonIdSet.has(l.id) || droppedLessonSet.has(l.id)
            );

            const modCompletedStages = mod.lessons.reduce((sum, l) => {
              return (
                sum +
                normalizeIeltsCompletedStages(
                  progressByLessonId[l.id]?.completedStages ?? []
                ).length
              );
            }, 0);
            const modMasteredCount = mod.lessons.filter(
              (l) =>
                normalizeIeltsCompletedStages(
                  progressByLessonId[l.id]?.completedStages ?? []
                ).length >= 5
            ).length;
            const modPct =
              mod.lessons.length > 0
                ? Math.round(
                    (modCompletedStages / (mod.lessons.length * 5)) * 100
                  )
                : 0;
            const modTone = getProgressTone(modPct);
            const modRingOffset =
              stageRingCirc -
              (modTone.ringEffectivePct / 100) * stageRingCirc;
            const modNextLesson =
              visibleLessons.find(
                (l) =>
                  normalizeIeltsCompletedStages(
                    progressByLessonId[l.id]?.completedStages ?? []
                  ).length < 5
              ) ?? visibleLessons[0];
            const isCurrentStageMod = mod.id === firstIncompleteSkillModuleId;

            return (
              <article
                key={mod.id}
                id={`ielts-mod-${mod.id}`}
                className={`mualim-card ielts-module-card ${stageTheme.themeClass} ${isExpanded ? 'is-expanded' : 'is-collapsed'} ${modAddedCount > 0 ? 'has-filter-added' : ''} ${modDroppedCount > 0 ? 'has-filter-dropped' : ''}`}
              >
                <header className="ielts-module-header">
                  <h2 className="ielts-module-accordion-heading">
                    <button
                      type="button"
                      className="ielts-module-accordion-trigger"
                      aria-expanded={isExpanded}
                      aria-controls={`ielts-mod-panel-${mod.id}`}
                      onClick={() => toggleModule(mod.id)}
                    >
                      <span className="ielts-module-trigger-left">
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
                            stroke={modTone.ringTrackHex}
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r={stageRingR}
                            fill="none"
                            stroke={modTone.ringStrokeHex}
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
                            fill={modTone.textHex}
                          >
                            {modPct}%
                          </text>
                        </svg>
                        <span className="ielts-module-title-block">
                          <span className="ielts-module-badges">
                            <span className="stage-command-eyebrow mono">
                              STAGE {stageNum} · {mod.code}
                            </span>
                            <span className="badge badge-neutral">
                              <PaperIcon size={13} aria-hidden="true" />
                              <span>{PAPER_LABELS[mod.paperFocus]}</span>
                            </span>
                            {isCurrentStageMod ? (
                              <span className="badge badge-current-stage">
                                Current Stage
                              </span>
                            ) : null}
                            {modAddedCount > 0 ? (
                              <span
                                key={`add-${filterDiff?.stamp}`}
                                className="ielts-diff-pill is-added mono"
                              >
                                +{modAddedCount} Added
                              </span>
                            ) : null}
                            {modDroppedCount > 0 ? (
                              <span
                                key={`drop-${filterDiff?.stamp}`}
                                className="ielts-diff-pill is-dropped mono"
                              >
                                −{modDroppedCount} Filtered Out
                              </span>
                            ) : null}
                          </span>
                          <span
                            className="ielts-module-title"
                            style={{ color: stageTheme.headingColor }}
                          >
                            {mod.title}
                          </span>
                          <span className="ielts-module-subtitle">
                            {stageTheme.subtitle}
                          </span>
                          {modAddedCount > 0 || modDroppedCount > 0 ? (
                            <span className="ielts-module-preview-strip">
                              {displayLessonsWithDiff.map((lesson) => {
                                const padNum = String(
                                  lesson.orderIndex
                                ).padStart(2, '0');
                                const isJustAdded = addedLessonSet.has(
                                  lesson.id
                                );
                                const isJustDropped =
                                  !visibleLessonIdSet.has(lesson.id) &&
                                  droppedLessonSet.has(lesson.id);

                                if (isJustDropped) {
                                  return (
                                    <span
                                      key={`${lesson.id}-drop-${filterDiff?.stamp}`}
                                      className="ielts-preview-lesson-chip mono is-just-dropped"
                                      title={`Filtered out: ${lesson.title}`}
                                    >
                                      {`−L${padNum}`}
                                    </span>
                                  );
                                }

                                if (isJustAdded) {
                                  return (
                                    <span
                                      key={`${lesson.id}-add-${filterDiff?.stamp}`}
                                      className="ielts-preview-lesson-chip mono is-just-added"
                                      title={`Newly added: ${lesson.title}`}
                                    >
                                      {`+L${padNum}`}
                                    </span>
                                  );
                                }

                                return null;
                              })}
                            </span>
                          ) : null}
                        </span>
                      </span>

                      <span className="ielts-module-trigger-right">
                        <span className="badge badge-neutral mono stage-completed-pill">
                          {modMasteredCount}/{visibleLessons.length} Completed
                        </span>
                        <span className="ielts-chevron-medallion">
                          <span>{isExpanded ? 'Hide' : 'Explore'}</span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`accordion-chevron-icon ${isExpanded ? 'is-rotated' : ''}`}
                          />
                        </span>
                      </span>
                    </button>
                  </h2>

                  {isCurrentStageMod && !isExpanded && modNextLesson ? (
                    <div className="stage-banner-quick-action">
                      <Link
                        href={`/ielts/lessons/${modNextLesson.id}`}
                        className="btn btn-secondary btn-sm stage-go-active-btn"
                      >
                        Continue {mod.code} →
                      </Link>
                    </div>
                  ) : null}
                </header>

                {isExpanded ? (
                  <div
                    id={`ielts-mod-panel-${mod.id}`}
                    className="ielts-module-accordion-panel"
                  >
                    {viewMode === 'roadmap' ? (
                      <div className="ielts-lessons-grid">
                        {displayLessonsWithDiff.map((lesson, lIdx) => {
                          const progress = progressByLessonId[lesson.id];
                          const completedStages = normalizeIeltsCompletedStages(
                            progress?.completedStages ?? []
                          );
                          const lessonPct =
                            computeIeltsLessonCompletionPct(completedStages);
                          const lessonTone = getProgressTone(lessonPct);
                          const lessonRingOffset =
                            cardRingCirc -
                            (lessonTone.ringEffectivePct / 100) * cardRingCirc;
                          const matchesTrack = filterIeltsLessonForTrack(
                            lesson.track,
                            selectedTrack
                          );
                          const isJustAdded = addedLessonSet.has(lesson.id);
                          const isJustDropped =
                            !visibleLessonIdSet.has(lesson.id) &&
                            droppedLessonSet.has(lesson.id);
                          const paddedLessonNum = String(
                            lesson.orderIndex
                          ).padStart(2, '0');
                          const isCollapsedExtra =
                            !isShowingAll &&
                            lIdx >= 4 &&
                            !isJustAdded &&
                            !isJustDropped;

                          if (isJustDropped) {
                            return (
                              <div
                                key={`${lesson.id}-dropped-${filterDiff?.stamp}`}
                                className="ielts-lesson-dropped-slot"
                                aria-label={`${mod.code} Lesson ${paddedLessonNum} filtered out`}
                              >
                                <div className="ielts-lesson-dropped-top">
                                  <span className="mono ielts-lesson-code">
                                    {mod.code} · LESSON {paddedLessonNum}
                                  </span>
                                  <span className="ielts-diff-pill is-dropped">
                                    Filtered Out
                                  </span>
                                </div>
                                <div className="ielts-lesson-dropped-title">
                                  {lesson.title}
                                </div>
                                <p className="ielts-lesson-dropped-note">
                                  {`Hidden under ${selectedTrack === 'academic' ? 'Academic Track' : 'General Training Track'} filter — select All Tracks anytime to view.`}
                                </p>
                              </div>
                            );
                          }

                          const isFirstBridgeContainer =
                            !firstBridgeMarkerAssigned.done &&
                            lesson.spiralBridges.length > 0;
                          if (isFirstBridgeContainer) {
                            firstBridgeMarkerAssigned.done = true;
                          }

                          return (
                            <div
                              key={
                                isJustAdded
                                  ? `${lesson.id}-added-${filterDiff?.stamp}`
                                  : lesson.id
                              }
                              className={`ielts-lesson-card ielts-quest-card ${lesson.isAuthored ? 'is-authored' : 'is-skeleton'} ${matchesTrack ? '' : 'is-other-track'} ${isJustAdded ? 'is-just-added' : ''} ${isCollapsedExtra ? 'ielts-stage-collapsed-extra' : ''}`}
                            >
                              <div className="ielts-quest-card-top">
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
                                    stroke={lessonTone.ringTrackHex}
                                    strokeWidth="5"
                                  />
                                  <circle
                                    cx="23"
                                    cy="23"
                                    r={cardRingR}
                                    fill="none"
                                    stroke={lessonTone.ringStrokeHex}
                                    strokeWidth="5"
                                    strokeLinecap="round"
                                    strokeDasharray={cardRingCirc.toFixed(1)}
                                    strokeDashoffset={lessonRingOffset.toFixed(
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
                                    fill={lessonTone.textHex}
                                  >
                                    {lessonPct === 100
                                      ? '✓'
                                      : `L${lesson.orderIndex}`}
                                  </text>
                                </svg>

                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="ielts-lesson-card-top">
                                    <span className="mono ielts-lesson-code">
                                      {mod.code} · LESSON {paddedLessonNum}
                                    </span>
                                    <div className="ielts-lesson-meta-pills">
                                      {lessonPct === 100 ? (
                                        <span className="badge badge-emerald">
                                          Mastered ✓
                                        </span>
                                      ) : lesson.id === nextIeltsLesson?.id ? (
                                        <span className="badge badge-current-quest">
                                          Current
                                        </span>
                                      ) : null}
                                      {isJustAdded ? (
                                        <span className="ielts-diff-pill is-added">
                                          Newly Added
                                        </span>
                                      ) : null}
                                      {lesson.track !== 'both' ? (
                                        <span
                                          className={`badge ${
                                            lesson.track === 'academic'
                                              ? 'badge-teal'
                                              : 'badge-amber'
                                          }`}
                                        >
                                          {lesson.track === 'academic'
                                            ? 'Academic'
                                            : 'General Training'}
                                        </span>
                                      ) : null}
                                      <span className="ielts-time-chip mono">
                                        <Clock size={12} aria-hidden="true" />
                                        <span>{lesson.estimatedTotalMin}m</span>
                                      </span>
                                    </div>
                                  </div>
                                  <div className="ielts-lesson-title">
                                    {lesson.title}
                                  </div>
                                </div>
                              </div>

                              <div className="ielts-criteria-row">
                                {lesson.targetCriteria.map((crit) => (
                                  <span
                                    key={crit}
                                    className="ielts-criterion-chip mono"
                                  >
                                    {crit.replace(/_/g, ' ')}
                                  </span>
                                ))}
                              </div>

                              {/* Unified 5-Segment Stage Progress Bar */}
                              <div className="ielts-stage-progress-block">
                                <div className="ielts-stage-progress-meta">
                                  <span>5-Stage Loop</span>
                                  <span
                                    className="mono"
                                    style={{
                                      color: lessonTone.textHex,
                                      fontWeight: 800,
                                    }}
                                  >
                                    {completedStages.length}/5 stages
                                  </span>
                                </div>
                                <div className="ielts-stage-segments">
                                  {IELTS_FIVE_STAGES.map((stage) => {
                                    const done = completedStages.includes(
                                      stage.index
                                    );
                                    return (
                                      <span
                                        key={stage.key}
                                        className={`ielts-stage-segment ${done ? 'is-done' : ''}`}
                                        title={`${stage.index + 1}. ${stage.label}${done ? ' (Completed)' : ''}`}
                                      />
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Compact 1-Click Spiral Foundation Bridges back to u1–u24 */}
                              <div
                                className="ielts-spiral-bridges-wrap"
                                data-tour={
                                  isFirstBridgeContainer
                                    ? 'ielts-spiral-bridges'
                                    : undefined
                                }
                              >
                                <span className="ielts-spiral-label">
                                  <Compass size={12} aria-hidden="true" />
                                  <span>Core Refresh:</span>
                                </span>
                                <div className="ielts-spiral-chips">
                                  {lesson.spiralBridges.map((bridge) => {
                                    const resolved =
                                      catalog.spiralBridgeLookup[
                                        bridge.coreLessonId
                                      ];
                                    const unitLabel =
                                      resolved?.coreUnitNumber ??
                                      bridge.coreUnitId.replace(/^u/i, '');
                                    return (
                                      <Link
                                        key={bridge.coreLessonId}
                                        href={`/lessons/${bridge.coreLessonId}`}
                                        className="ielts-spiral-chip mono"
                                        title={`Unit ${unitLabel}: ${resolved?.coreLessonTitle ?? bridge.coreLessonId} (${bridge.prerequisiteSkillLabel})`}
                                      >
                                        <span>{`U${unitLabel} →`}</span>
                                      </Link>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="ielts-lesson-card-footer">
                                {lesson.isAuthored ? (
                                  <Link
                                    href={`/ielts/lessons/${lesson.id}`}
                                    className={`btn ${lessonPct === 100 ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                                  >
                                    {lessonPct === 100 ? (
                                      <>
                                        <CheckCircle2
                                          size={15}
                                          aria-hidden="true"
                                        />
                                        <span>Review ✓</span>
                                      </>
                                    ) : completedStages.length > 0 ? (
                                      <span>
                                        Continue ({completedStages.length}/5) →
                                      </span>
                                    ) : (
                                      <span>Start Lesson →</span>
                                    )}
                                  </Link>
                                ) : (
                                  <Link
                                    href={`/ielts/lessons/${lesson.id}`}
                                    className="btn btn-secondary btn-sm"
                                  >
                                    <span>
                                      Preview Wave {mod.deliveryWave} Blueprint
                                      →
                                    </span>
                                  </Link>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="structured-lessons-list">
                        {visibleLessons.map((lesson) => {
                          const progress = progressByLessonId[lesson.id];
                          const completedStages = normalizeIeltsCompletedStages(
                            progress?.completedStages ?? []
                          );
                          const stepsDone = completedStages.length;
                          const rowTone =
                            stepsDone >= 5
                              ? 'is-completed'
                              : stepsDone > 0 ||
                                  lesson.id === nextIeltsLesson?.id
                                ? 'is-active'
                                : 'is-upcoming';

                          return (
                            <div
                              key={lesson.id}
                              className={`structured-lesson-row ${rowTone}`}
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
                                  {lesson.track !== 'both' ? (
                                    <span
                                      className={`badge ${lesson.track === 'academic' ? 'badge-teal' : 'badge-amber'}`}
                                    >
                                      {lesson.track === 'academic'
                                        ? 'Academic'
                                        : 'General Training'}
                                    </span>
                                  ) : (
                                    <span className="badge badge-neutral">
                                      Both Tracks
                                    </span>
                                  )}
                                  <span className="structured-lesson-time">
                                    {lesson.estimatedTotalMin}m ·{' '}
                                    {lesson.targetCriteria.slice(0, 2).join(' · ')}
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
                                href={`/ielts/lessons/${lesson.id}`}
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

                    {viewMode === 'roadmap' && displayLessonsWithDiff.length > 4 ? (
                      <button
                        type="button"
                        className="stage-units-expand-btn"
                        aria-expanded={isShowingAll}
                        onClick={() =>
                          setShowAllByModule((prev) => ({
                            ...prev,
                            [mod.id]: !prev[mod.id],
                          }))
                        }
                      >
                        {isShowingAll
                          ? `Show Focused 4-Lesson View ▲`
                          : `Show All ${displayLessonsWithDiff.length} Lessons in ${mod.code} ▾`}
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
                      {modNextLesson ? (
                        <Link
                          href={`/ielts/lessons/${modNextLesson.id}`}
                          className="btn btn-ghost btn-sm stage-mastery-footer-link"
                        >
                          Continue {mod.code} →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          }

          if (mod.themeDossiers) {
            const dossierTone = getProgressTone(100);
            return (
              <article
                key={mod.id}
                id={`ielts-mod-${mod.id}`}
                className={`mualim-card ielts-module-card ${stageTheme.themeClass} ${isExpanded ? 'is-expanded' : 'is-collapsed'}`}
              >
                <header className="ielts-module-header">
                  <h2 className="ielts-module-accordion-heading">
                    <button
                      type="button"
                      className="ielts-module-accordion-trigger"
                      aria-expanded={isExpanded}
                      aria-controls={`ielts-mod-panel-${mod.id}`}
                      onClick={() => toggleModule(mod.id)}
                    >
                      <span className="ielts-module-trigger-left">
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
                            stroke="#FDE68A"
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r={stageRingR}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={stageRingCirc.toFixed(1)}
                            strokeDashoffset="0"
                            transform="rotate(-90 24 24)"
                          />
                          <text
                            x="24"
                            y="28"
                            textAnchor="middle"
                            fontFamily="var(--font-ibm-plex-mono), monospace"
                            fontSize="12"
                            fontWeight="800"
                            fill="#78350F"
                          >
                            12
                          </text>
                        </svg>
                        <span className="ielts-module-title-block">
                          <span className="ielts-module-badges">
                            <span className="stage-command-eyebrow mono">
                              STAGE {stageNum} · {mod.code}
                            </span>
                            <span className="badge badge-neutral">
                              <Layers size={13} aria-hidden="true" />
                              <span>12 Theme Dossiers</span>
                            </span>
                          </span>
                          <span
                            className="ielts-module-title"
                            style={{ color: stageTheme.headingColor }}
                          >
                            {mod.title}
                          </span>
                          <span className="ielts-module-subtitle">
                            {stageTheme.subtitle}
                          </span>
                        </span>
                      </span>

                      <span className="ielts-module-trigger-right">
                        <span className="badge badge-neutral mono stage-completed-pill">
                          {mod.themeDossiers.length}/{mod.themeDossiers.length}{' '}
                          Live
                        </span>
                        <span className="ielts-chevron-medallion">
                          <span>{isExpanded ? 'Hide' : 'Explore'}</span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`accordion-chevron-icon ${isExpanded ? 'is-rotated' : ''}`}
                          />
                        </span>
                      </span>
                    </button>
                  </h2>
                </header>

                {isExpanded ? (
                  <div
                    id={`ielts-mod-panel-${mod.id}`}
                    className="ielts-module-accordion-panel"
                  >
                    {viewMode === 'roadmap' ? (
                      <div className="ielts-dossiers-grid">
                        {mod.themeDossiers.map((dossier) => {
                          const themeMeta = catalog.macroThemes.find(
                            (t) => t.id === dossier.macroThemeId
                          );
                          return (
                            <div
                              key={dossier.id}
                              className={`ielts-dossier-card ielts-quest-card ${dossier.isAuthored ? 'is-authored' : ''}`}
                            >
                              <div className="ielts-quest-card-top">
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
                                    stroke={dossierTone.ringStrokeHex}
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
                                  <div className="ielts-dossier-top">
                                    <span className="mono ielts-lesson-code">
                                      Theme {dossier.orderIndex}
                                    </span>
                                    <span className="badge badge-neutral mono">
                                      {dossier.plannedCollocationClusterCount}{' '}
                                      collocations ·{' '}
                                      {dossier.plannedThesisDebatePairCount}{' '}
                                      debates
                                    </span>
                                  </div>
                                  <div className="ielts-dossier-title">
                                    {dossier.title}
                                  </div>
                                </div>
                              </div>
                              {themeMeta ? (
                                <p className="ielts-dossier-focus">
                                  {themeMeta.domainFocus}
                                </p>
                              ) : null}

                              <div className="ielts-dossier-linked-pills">
                                {dossier.linkedLessonIds.map((lid) => (
                                  <Link
                                    key={lid}
                                    href={`/ielts/lessons/${lid}`}
                                    className="ielts-dossier-lesson-pill mono"
                                    title={lessonTitleById[lid] ?? lid}
                                  >
                                    <span>{formatLinkedLessonChip(lid)}</span>
                                    <ArrowRight size={11} aria-hidden="true" />
                                  </Link>
                                ))}
                              </div>

                              {dossier.isAuthored ? (
                                <div className="ielts-dossier-card-footer">
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openDossierModal(dossier.id)}
                                  >
                                    <span>
                                      Open Idea &amp; Collocation Dossier →
                                    </span>
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="structured-lessons-list">
                        {mod.themeDossiers.map((dossier) => (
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
                                <span className="badge badge-gold">
                                  Theme {dossier.orderIndex}
                                </span>
                                <span className="structured-lesson-time">
                                  {dossier.plannedCollocationClusterCount}{' '}
                                  collocations ·{' '}
                                  {dossier.plannedThesisDebatePairCount} debates
                                </span>
                              </div>
                              <div className="structured-lesson-title">
                                {dossier.title}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm structured-lesson-cta"
                              onClick={() => openDossierModal(dossier.id)}
                            >
                              Open Idea &amp; Collocation Dossier →
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </article>
            );
          }

          if (mod.mockSimulations) {
            const vaultSlot = mod.mockSimulations.find(
              (s) => s.mode === 'spaced_recall_vault'
            );
            const fullMockSlots = mod.mockSimulations.filter(
              (s) =>
                s.mode === 'full_mock_academic' ||
                s.mode === 'full_mock_general_training'
            );
            const retakeSlots = mod.mockSimulations.filter(
              (s) => s.mode === 'one_skill_retake'
            );
            const completedMockCount = Object.keys(
              m8Summary.latestAttemptBySlotId
            ).length;
            const m8Pct = Math.round((completedMockCount / 6) * 100);
            const m8Tone = getProgressTone(m8Pct);
            const m8RingOffset =
              stageRingCirc -
              (m8Tone.ringEffectivePct / 100) * stageRingCirc;

            return (
              <article
                key={mod.id}
                id={`ielts-mod-${mod.id}`}
                className={`mualim-card ielts-module-card ${stageTheme.themeClass} ${isExpanded ? 'is-expanded' : 'is-collapsed'}`}
              >
                {/* M8 Dark-Forest & Royal-Gold Championship Header Banner */}
                <header
                  className={`ielts-m8-capstone-header ${isExpanded ? 'is-expanded' : 'is-collapsed'}`}
                >
                  <h2 className="ielts-module-accordion-heading">
                    <button
                      type="button"
                      className="ielts-module-accordion-trigger ielts-m8-accordion-trigger"
                      aria-expanded={isExpanded}
                      aria-controls={`ielts-mod-panel-${mod.id}`}
                      onClick={() => toggleModule(mod.id)}
                    >
                      <span className="ielts-m8-capstone-head-left">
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
                            stroke="rgba(255,255,255,0.2)"
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r={stageRingR}
                            fill="none"
                            stroke="#F5C469"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={stageRingCirc.toFixed(1)}
                            strokeDashoffset={m8RingOffset.toFixed(1)}
                            transform="rotate(-90 24 24)"
                          />
                          <text
                            x="24"
                            y="28"
                            textAnchor="middle"
                            fontFamily="var(--font-ibm-plex-mono), monospace"
                            fontSize="12"
                            fontWeight="800"
                            fill="#FDE68A"
                          >
                            {m8Pct}%
                          </text>
                        </svg>
                        <span className="ielts-module-title-block">
                          <span className="ielts-module-badges">
                            <span className="ielts-m8-gold-code mono">
                              STAGE {stageNum} · {mod.code} · CAPSTONE ARENA
                            </span>
                          </span>
                          <span className="ielts-m8-capstone-title">
                            {mod.title}
                          </span>
                          <span className="ielts-m8-capstone-subtitle">
                            {stageTheme.subtitle}
                          </span>
                        </span>
                      </span>

                      <span className="ielts-m8-capstone-right">
                        <span className="ielts-m8-capstone-stats">
                          <span className="ielts-m8-stat-chip mono">
                            Vault: {m8Summary.dueRecallCount} Due
                          </span>
                          <span className="ielts-m8-stat-chip mono">
                            {completedMockCount}/6 Scored
                          </span>
                        </span>
                        <span className="ielts-chevron-medallion is-capstone">
                          <span>{isExpanded ? 'Hide' : 'Explore'}</span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`accordion-chevron-icon ${isExpanded ? 'is-rotated' : ''}`}
                          />
                        </span>
                      </span>
                    </button>
                  </h2>
                </header>

                {isExpanded ? (
                  <div
                    id={`ielts-mod-panel-${mod.id}`}
                    className="ielts-module-accordion-panel"
                  >
                    <div className="ielts-m8-tiers-stack">
                      {/* Tier 1: Featured Full-Width Spaced Recall Vault Hero Card */}
                      {vaultSlot ? (
                        <div className="ielts-m8-tier-block">
                          <div className="ielts-m8-tier-label">
                            <Sparkles size={14} aria-hidden="true" />
                            <span>
                              Tier 1 · Daily Closed-Book Memory Retention Engine
                            </span>
                          </div>
                          <div
                            id="ielts-m8-recall-vault"
                            className="ielts-mock-card is-live-m8 ielts-m8-vault-hero"
                          >
                            <div className="ielts-m8-vault-hero-copy">
                              <div className="ielts-lesson-card-top">
                                <span className="ielts-m8-vault-kicker mono">
                                  SPACED RECALL VAULT · 1d → 3d → 7d → 14d →
                                  MASTERED
                                </span>
                                <span className="ielts-time-chip mono">
                                  <Clock size={12} aria-hidden="true" />
                                  <span>{vaultSlot.durationMin}m</span>
                                </span>
                              </div>
                              <div className="ielts-m8-hero-card-title">
                                {vaultSlot.title}
                              </div>
                              <div className="ielts-criteria-row">
                                {vaultSlot.coveredPapers.map((p) => (
                                  <span
                                    key={p}
                                    className="ielts-criterion-chip mono"
                                  >
                                    {p.replace(/_/g, ' ')}
                                  </span>
                                ))}
                                <span
                                  className={`badge mono ${
                                    m8Summary.dueRecallCount > 0
                                      ? 'badge-amber'
                                      : 'badge-emerald'
                                  }`}
                                >
                                  {m8Summary.dueRecallCount} Due ·{' '}
                                  {m8Summary.masteredRecallCount} Mastered
                                </span>
                              </div>
                            </div>

                            <div className="ielts-m8-vault-hero-cta">
                              <Link
                                href={`/ielts/simulations/${vaultSlot.id}`}
                                className="btn btn-primary"
                              >
                                <span>Open Spaced Recall Vault →</span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {viewMode === 'structured' ? (
                        <div className="structured-lessons-list">
                          {[...fullMockSlots, ...retakeSlots].map(
                            (sim, sIdx) => {
                              const latestAttempt =
                                m8Summary.latestAttemptBySlotId[sim.id] ?? null;
                              const rowTone = latestAttempt
                                ? 'is-completed'
                                : 'is-active';
                              return (
                                <div
                                  key={sim.id}
                                  className={`structured-lesson-row ${rowTone}`}
                                >
                                  <span
                                    className={`structured-lesson-orb mono ${rowTone}`}
                                    aria-hidden="true"
                                  >
                                    S{sIdx + 2}
                                  </span>
                                  <div className="structured-lesson-body">
                                    <div className="structured-lesson-meta-top">
                                      <span className="badge badge-gold mono">
                                        {sim.durationMin}m
                                      </span>
                                      <span className="structured-lesson-time">
                                        40 Listening Qs · 40 Reading Qs · Form
                                        A/B
                                      </span>
                                      {latestAttempt ? (
                                        <span className="badge badge-emerald mono">
                                          Band{' '}
                                          {latestAttempt.overallBand.toFixed(1)}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="structured-lesson-title">
                                      {sim.title}
                                    </div>
                                  </div>
                                  <Link
                                    href={`/ielts/simulations/${sim.id}`}
                                    className="btn btn-primary btn-sm structured-lesson-cta"
                                  >
                                    Launch →
                                  </Link>
                                </div>
                              );
                            }
                          )}
                        </div>
                      ) : (
                        <>
                          {/* Tier 2: 2-Column Championship Full 165m Mock Exams */}
                          {fullMockSlots.length > 0 ? (
                            <div
                              id="ielts-m8-full-mocks"
                              className="ielts-m8-tier-block"
                            >
                              <div className="ielts-m8-tier-label">
                                <Trophy size={14} aria-hidden="true" />
                                <span>
                                  Tier 2 · Official 4-Paper Full-Length Mock
                                  Championships (165 Minutes)
                                </span>
                              </div>
                              <div className="ielts-m8-full-mocks-grid">
                                {fullMockSlots.map((sim) => {
                                  const latestAttempt =
                                    m8Summary.latestAttemptBySlotId[sim.id] ??
                                    null;
                                  const isAcademicMock =
                                    sim.mode === 'full_mock_academic';

                                  return (
                                    <div
                                      key={sim.id}
                                      className="ielts-mock-card is-live-m8 ielts-m8-full-mock-card"
                                    >
                                      <div className="ielts-lesson-card-top">
                                        <span className="ielts-m8-championship-ribbon mono">
                                          <Trophy
                                            size={12}
                                            aria-hidden="true"
                                          />
                                          <span>
                                            FULL 4-PAPER EXAM ·{' '}
                                            {sim.durationMin} MIN
                                          </span>
                                        </span>
                                        <span
                                          className={`badge ${isAcademicMock ? 'badge-teal' : 'badge-amber'}`}
                                        >
                                          {isAcademicMock
                                            ? 'Academic'
                                            : 'General Training'}
                                        </span>
                                      </div>
                                      <div className="ielts-m8-hero-card-title">
                                        {sim.title}
                                      </div>
                                      <div className="ielts-criteria-row">
                                        {sim.coveredPapers.map((p) => (
                                          <span
                                            key={p}
                                            className="ielts-criterion-chip mono"
                                          >
                                            {p.replace(/_/g, ' ')}
                                          </span>
                                        ))}
                                        <span className="badge badge-gold mono">
                                          40 Listening Qs · 40 Reading Qs ·
                                          90s/Item Pace
                                        </span>
                                      </div>

                                      {latestAttempt ? (
                                        <div className="ielts-mock-card-status-row">
                                          <span className="badge badge-gold mono">
                                            Best / Latest: Band{' '}
                                            {latestAttempt.overallBand.toFixed(
                                              1
                                            )}
                                          </span>
                                        </div>
                                      ) : null}

                                      <div className="ielts-dossier-card-footer">
                                        <Link
                                          href={`/ielts/simulations/${sim.id}`}
                                          className="btn btn-primary"
                                        >
                                          <span>Start Full Mock Exam →</span>
                                        </Link>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}

                          {/* Tier 3: 4-Card Official Single-Paper One-Skill Retake Grid */}
                          {retakeSlots.length > 0 ? (
                            <div className="ielts-m8-tier-block">
                              <div className="ielts-m8-tier-label">
                                <Target size={14} aria-hidden="true" />
                                <span>
                                  Tier 3 · Official Single-Paper One-Skill
                                  Retake Simulators
                                </span>
                              </div>
                              <div className="ielts-m8-retakes-grid">
                                {retakeSlots.map((sim) => {
                                  const latestAttempt =
                                    m8Summary.latestAttemptBySlotId[sim.id] ??
                                    null;
                                  const primaryPaper =
                                    sim.coveredPapers[0] ?? 'reading';
                                  const RetakeIcon = getPaperIcon(primaryPaper);

                                  return (
                                    <div
                                      key={sim.id}
                                      className="ielts-mock-card is-live-m8 ielts-m8-retake-card"
                                    >
                                      <div className="ielts-lesson-card-top">
                                        <span className="ielts-m8-retake-icon-badge">
                                          <RetakeIcon
                                            size={14}
                                            aria-hidden="true"
                                          />
                                          <span className="mono">
                                            One-Skill Retake
                                          </span>
                                        </span>
                                        <span className="ielts-time-chip mono">
                                          <Clock size={12} aria-hidden="true" />
                                          <span>{sim.durationMin}m</span>
                                        </span>
                                      </div>
                                      <div className="ielts-dossier-title">
                                        {sim.title}
                                      </div>
                                      <div className="ielts-criteria-row">
                                        {sim.coveredPapers.map((p) => (
                                          <span
                                            key={p}
                                            className="ielts-criterion-chip mono"
                                          >
                                            {p.replace(/_/g, ' ')}
                                          </span>
                                        ))}
                                        {sim.id === 'ielts-m8-s4' ||
                                        sim.id === 'ielts-m8-s5' ? (
                                          <span className="badge badge-gold mono">
                                            40 Qs · Official Endurance
                                          </span>
                                        ) : null}
                                      </div>

                                      {latestAttempt ? (
                                        <div className="ielts-mock-card-status-row">
                                          <span className="badge badge-gold mono">
                                            Best / Latest: Band{' '}
                                            {latestAttempt.overallBand.toFixed(
                                              1
                                            )}
                                          </span>
                                        </div>
                                      ) : null}

                                      <div className="ielts-dossier-card-footer">
                                        <Link
                                          href={`/ielts/simulations/${sim.id}`}
                                          className="btn btn-secondary btn-sm"
                                        >
                                          <span>
                                            Launch One-Skill Retake →
                                          </span>
                                        </Link>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          }

          return null;
        })}
      </section>

      {/* Interactive M7 Global Macro-Theme Dossier Reader Modal */}
      {activeDossier ? (
        <div
          className="ielts-dossier-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeDossierModal();
            }
          }}
        >
          <div
            ref={dossierDialogRef}
            className="ielts-dossier-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ielts-dossier-modal-title"
            tabIndex={-1}
          >
            <header className="ielts-dossier-modal-header">
              <div className="ielts-dossier-modal-topbar">
                <div className="ielts-dossier-modal-badges">
                  <span className="badge badge-gold mono">
                    Theme {activeDossier.orderIndex}
                  </span>
                  <span className="badge badge-emerald">
                    M7 Idea &amp; Collocation Vault
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm ielts-dossier-close-btn"
                  aria-label="Close theme dossier reader"
                  onClick={closeDossierModal}
                >
                  <X size={15} aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>

              <h2
                id="ielts-dossier-modal-title"
                className="ielts-dossier-modal-title"
              >
                {activeDossier.title}
              </h2>

              <p className="ielts-dossier-modal-summary">
                {activeDossier.content.overviewSummary}
              </p>

              <div className="ielts-dossier-modal-urdu" dir="rtl" lang="ur">
                <p className="urdu-text">
                  {activeDossier.content.urduOverview}
                </p>
              </div>

              <div className="ielts-dossier-modal-jump-row">
                <span className="ielts-spiral-label">Linked IELTS Lessons:</span>
                <div className="ielts-dossier-linked-pills">
                  {activeDossier.linkedLessonIds.map((lid) => (
                    <Link
                      key={lid}
                      href={`/ielts/lessons/${lid}`}
                      className="ielts-dossier-lesson-pill mono"
                      title={lessonTitleById[lid] ?? lid}
                      aria-label={`${formatLinkedLessonChip(lid)}: ${lessonTitleById[lid] ?? lid}`}
                      onClick={closeDossierModal}
                    >
                      <span>
                        {formatLinkedLessonChip(lid)}
                        {lessonTitleById[lid] ? ` · ${lessonTitleById[lid]}` : ''}
                      </span>
                      <ArrowRight size={11} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </header>

            <div
              className="ielts-dossier-tabs"
              role="tablist"
              aria-label="M7 theme dossier sections"
              onKeyDown={(event) => {
                const DOSSIER_TAB_ORDER = [
                  'collocations',
                  'debates',
                  'speaking',
                  'forge',
                ] as const;
                const currentIdx = DOSSIER_TAB_ORDER.indexOf(dossierTab);
                let nextIdx = -1;
                if (event.key === 'ArrowRight') {
                  nextIdx = (currentIdx + 1) % DOSSIER_TAB_ORDER.length;
                } else if (event.key === 'ArrowLeft') {
                  nextIdx =
                    (currentIdx - 1 + DOSSIER_TAB_ORDER.length) %
                    DOSSIER_TAB_ORDER.length;
                } else if (event.key === 'Home') {
                  nextIdx = 0;
                } else if (event.key === 'End') {
                  nextIdx = DOSSIER_TAB_ORDER.length - 1;
                }
                if (nextIdx >= 0) {
                  const nextTab = DOSSIER_TAB_ORDER[nextIdx];
                  if (!nextTab) return;
                  event.preventDefault();
                  stopSpeechPlayback();
                  setDossierTab(nextTab);
                  window.requestAnimationFrame(() => {
                    document
                      .getElementById(`ielts-dossier-tab-${nextTab}`)
                      ?.focus();
                  });
                }
              }}
            >
              <button
                type="button"
                id="ielts-dossier-tab-collocations"
                role="tab"
                aria-selected={dossierTab === 'collocations'}
                aria-controls="ielts-dossier-panel-collocations"
                tabIndex={dossierTab === 'collocations' ? 0 : -1}
                className={`ielts-dossier-tab-btn ${dossierTab === 'collocations' ? 'active' : ''}`}
                onClick={() => {
                  stopSpeechPlayback();
                  setDossierTab('collocations');
                }}
              >
                Band 7.5+ Collocations (
                {activeDossier.content.collocationClusters.length})
              </button>
              <button
                type="button"
                id="ielts-dossier-tab-debates"
                role="tab"
                aria-selected={dossierTab === 'debates'}
                aria-controls="ielts-dossier-panel-debates"
                tabIndex={dossierTab === 'debates' ? 0 : -1}
                className={`ielts-dossier-tab-btn ${dossierTab === 'debates' ? 'active' : ''}`}
                onClick={() => {
                  stopSpeechPlayback();
                  setDossierTab('debates');
                }}
              >
                Thesis Debate Vault (
                {activeDossier.content.thesisDebatePairs.length})
              </button>
              <button
                type="button"
                id="ielts-dossier-tab-speaking"
                role="tab"
                aria-selected={dossierTab === 'speaking'}
                aria-controls="ielts-dossier-panel-speaking"
                tabIndex={dossierTab === 'speaking' ? 0 : -1}
                className={`ielts-dossier-tab-btn ${dossierTab === 'speaking' ? 'active' : ''}`}
                onClick={() => {
                  stopSpeechPlayback();
                  setDossierTab('speaking');
                }}
              >
                Speaking Part 3 Questions (
                {activeDossier.content.speakingPart3PracticePrompts.length})
              </button>
              <button
                type="button"
                id="ielts-dossier-tab-forge"
                role="tab"
                aria-selected={dossierTab === 'forge'}
                aria-controls="ielts-dossier-panel-forge"
                tabIndex={dossierTab === 'forge' ? 0 : -1}
                className={`ielts-dossier-tab-btn ${dossierTab === 'forge' ? 'active' : ''}`}
                onClick={() => {
                  stopSpeechPlayback();
                  setDossierTab('forge');
                }}
              >
                Active Synthesis Forge
              </button>
            </div>

            <div
              className="ielts-dossier-modal-body"
              role="tabpanel"
              id={`ielts-dossier-panel-${dossierTab}`}
              aria-labelledby={`ielts-dossier-tab-${dossierTab}`}
            >
              {dossierTab === 'collocations' ? (
                <div className="ielts-collocation-grid">
                  {activeDossier.content.collocationClusters.map(
                    (cluster, idx) => (
                      <article
                        key={`${activeDossier.id}-col-${idx}`}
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
                              speakEnglishText(
                                cluster.band8ExampleSentence,
                                0.95
                              )
                            }
                          >
                            <Volume2 size={14} aria-hidden="true" />
                            <span>Listen to Example</span>
                          </button>
                        </div>

                        <div
                          className="ielts-collocation-urdu"
                          dir="rtl"
                          lang="ur"
                        >
                          <span className="urdu-text">{cluster.urduGloss}</span>
                        </div>
                      </article>
                    )
                  )}
                </div>
              ) : null}

              {dossierTab === 'debates' ? (
                <div className="ielts-debate-list">
                  {activeDossier.content.thesisDebatePairs.map((pair, idx) => (
                    <article
                      key={`${activeDossier.id}-deb-${idx}`}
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
                            <strong>Mechanism:</strong>{' '}
                            {pair.propositionMechanism}
                          </p>
                        </div>

                        <div className="ielts-debate-side is-counter">
                          <span className="ielts-debate-side-label">
                            Counter-Argument Angle
                          </span>
                          <p className="ielts-debate-thesis">
                            {pair.counterThesis}
                          </p>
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

              {dossierTab === 'speaking' ? (
                <div className="ielts-dossier-speaking-list">
                  {activeDossier.content.speakingPart3PracticePrompts.map(
                    (prompt, idx) => {
                      const practiceLessonId =
                        activeDossier.linkedLessonIds.find((id) =>
                          id.startsWith('ielts-m6-')
                        ) ??
                        activeDossier.linkedLessonIds.find((id) =>
                          id.startsWith('ielts-m4-')
                        ) ??
                        activeDossier.linkedLessonIds[0];

                      return (
                        <article
                          key={`${activeDossier.id}-sp-${idx}`}
                          className="ielts-dossier-speaking-card"
                        >
                          <div className="ielts-dossier-speaking-head">
                            <span className="badge badge-emerald mono">
                              Part 3 Question {idx + 1}
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm ielts-dossier-tts-btn"
                              onClick={() => speakEnglishText(prompt, 0.95)}
                            >
                              <Volume2 size={14} aria-hidden="true" />
                              <span>Listen to Question</span>
                            </button>
                          </div>

                          <p className="ielts-dossier-speaking-prompt">
                            {prompt}
                          </p>

                          {practiceLessonId ? (
                            <div className="ielts-dossier-speaking-footer">
                              <Link
                                href={`/ielts/lessons/${practiceLessonId}`}
                                className="btn btn-primary btn-sm"
                                onClick={closeDossierModal}
                              >
                                <span>
                                  Practice Live in{' '}
                                  {formatLinkedLessonChip(practiceLessonId)} →
                                </span>
                              </Link>
                            </div>
                          ) : null}
                        </article>
                      );
                    }
                  )}
                </div>
              ) : null}

              {dossierTab === 'forge' && forgeEvaluation ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                      }}
                    >
                      {activeDossier.content.thesisDebatePairs.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`btn btn-sm ${forgeDebateIndex === idx ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => {
                            setForgeDebateIndex(idx);
                            setForgeVerified(false);
                          }}
                        >
                          Debate {idx + 1}
                        </button>
                      ))}
                    </div>
                    <span className="badge badge-gold mono">
                      {forgeEvaluation.scan.rawWordCount} words ·{' '}
                      {forgeEvaluation.matchedCollocations.length}/2+ collocations
                    </span>
                  </div>

                  <div className="ielts-debate-card">
                    <div className="ielts-debate-card-head">
                      <span className="badge badge-emerald">
                        Concession–Refutation Question
                      </span>
                      <div className="ielts-debate-question">
                        {forgeEvaluation.activePair.debateQuestion}
                      </div>
                    </div>
                    <div className="ielts-debate-pair-grid">
                      <div className="ielts-debate-side is-prop">
                        <span className="ielts-debate-side-label">
                          Thesis to Concede / Qualify
                        </span>
                        <p className="ielts-debate-thesis">
                          {forgeEvaluation.activePair.propositionThesis}
                        </p>
                      </div>
                      <div className="ielts-debate-side is-counter">
                        <span className="ielts-debate-side-label">
                          Counter-Angle to Refute / Balance
                        </span>
                        <p className="ielts-debate-thesis">
                          {forgeEvaluation.activePair.counterThesis}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span
                      className="ielts-spiral-label"
                      style={{ marginBottom: '6px', display: 'block' }}
                    >
                      Tap to insert or type at least 2 Band 7.5+ dossier
                      collocations (glows emerald when detected):
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                      }}
                    >
                      {activeDossier.content.collocationClusters.map(
                        (cluster, cIdx) => {
                          const isUsed =
                            forgeEvaluation.matchedCollocations.includes(
                              cluster.phrase
                            );
                          return (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => {
                                setForgeDraft((prev) => {
                                  const sep =
                                    prev.trim().length > 0 &&
                                    !prev.endsWith(' ')
                                      ? ' '
                                      : '';
                                  return `${prev}${sep}${cluster.phrase} `;
                                });
                                setForgeVerified(false);
                              }}
                              className={`badge ${isUsed ? 'badge-emerald' : 'badge-neutral'}`}
                              style={{
                                cursor: 'pointer',
                                padding: '5px 10px',
                                border: isUsed
                                  ? '1px solid #0D6930'
                                  : '1px solid rgba(15, 36, 25, 0.2)',
                              }}
                            >
                              {isUsed ? '✓ ' : '+ '}
                              {cluster.phrase}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div>
                    <textarea
                      value={forgeDraft}
                      onChange={(e) => {
                        setForgeDraft(e.target.value);
                        setForgeVerified(false);
                      }}
                      rows={5}
                      aria-label="Concession-refutation synthesis draft"
                      placeholder="Draft a 60–110 word concession–refutation synthesis starting with 'Although...' or 'While...', weaving in at least 2 glowing dossier collocations without mechanical linkers or double conjunctions..."
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: '1px solid rgba(15, 36, 25, 0.22)',
                        fontSize: '0.94rem',
                        lineHeight: 1.6,
                        background: '#FFFFFF',
                        color: '#0F2419',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setForgeVerified(true)}
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>Verify Band 8.0 Synthesis</span>
                    </button>
                    {forgeDraft.trim().length > 0 ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setForgeDraft('');
                          setForgeVerified(false);
                        }}
                      >
                        <span>Clear Draft</span>
                      </button>
                    ) : null}
                  </div>

                  {forgeVerified ? (
                    <div
                      role="status"
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        border: forgeEvaluation.allPassed
                          ? '1.5px solid #0D6930'
                          : '1.5px solid #D97706',
                        background: forgeEvaluation.allPassed
                          ? 'rgba(13, 105, 48, 0.06)'
                          : '#FFFBEB',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <strong>
                        {forgeEvaluation.allPassed
                          ? 'Band 8.0 Concession–Refutation Synthesis Verified!'
                          : 'Synthesis Rubric Check — Refine Flagged Criteria Below:'}
                      </strong>
                      <ul
                        style={{
                          margin: 0,
                          paddingLeft: '18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                          fontSize: '0.88rem',
                        }}
                      >
                        {forgeEvaluation.checks.map((chk) => (
                          <li key={chk.id}>
                            <strong>
                              {chk.passed ? '✓ ' : '⚠ '}
                              {chk.label}:
                            </strong>{' '}
                            {chk.detail}
                          </li>
                        ))}
                      </ul>

                      <div className="ielts-debate-synthesis">
                        <strong>
                          Band 8.0 Model Comparison Synthesis:
                        </strong>{' '}
                        {forgeEvaluation.activePair.balancedBand8Synthesis}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Wave DEPTH-5: 10-Minute 12-Item IELTS Diagnostic Triage Modal */}
      {isTriageOpen ? (
        <div
          className="ielts-triage-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ielts-triage-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsTriageOpen(false);
            }
          }}
        >
          <div className="ielts-triage-modal">
            <div className="ielts-triage-modal-head">
              <div>
                <div className="ielts-triage-badges">
                  <span className="badge badge-gold mono">
                    <Clock size={13} aria-hidden="true" />
                    <span>{formatTriageClock(triageSecondsLeft)}</span>
                  </span>
                  <span className="badge badge-teal mono">
                    {triageAnsweredCount} / {IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length}{' '}
                    Answered
                  </span>
                </div>
                <h2
                  id="ielts-triage-modal-title"
                  className="ielts-triage-modal-title"
                >
                  10-Minute 4-Skill IELTS Diagnostic Triage
                </h2>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close IELTS diagnostic triage"
                onClick={() => setIsTriageOpen(false)}
              >
                <X size={16} aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            <div className="ielts-triage-modal-body">
              {IELTS_DIAGNOSTIC_TRIAGE_ITEMS.map((item) => {
                const picked = triageAnswers[item.id] ?? '';
                return (
                  <div key={item.id} className="ielts-triage-item-card">
                    <div className="ielts-triage-item-head">
                      <span className="badge badge-emerald mono">
                        Q{item.orderIndex} · {item.paperLabel}
                      </span>
                      <span className="badge badge-neutral mono">
                        {item.criterionCode}
                      </span>
                    </div>
                    <p className="ielts-triage-item-vignette">{item.vignette}</p>
                    <p className="ielts-triage-item-stem">{item.questionStem}</p>
                    <div className="ielts-triage-options-list">
                      {item.options.map((opt) => {
                        const selected = picked === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={selected}
                            className={`ielts-triage-option-btn ${selected ? 'is-selected' : ''}`}
                            onClick={() =>
                              setTriageAnswers((prev) => ({
                                ...prev,
                                [item.id]: opt,
                              }))
                            }
                          >
                            <span
                              className="ielts-triage-option-dot"
                              aria-hidden="true"
                            />
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ielts-triage-modal-foot">
              <span className="ielts-triage-modal-foot-note">
                Track:{' '}
                <strong>
                  {selectedTrack === 'academic'
                    ? 'Academic'
                    : 'General Training'}
                </strong>{' '}
                · Goal: <strong>Band {targetBand.toFixed(1)}+</strong>
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  isSubmittingTriage ||
                  triageAnsweredCount < IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length
                }
                onClick={handleSubmitTriage}
              >
                <Award size={16} aria-hidden="true" />
                <span>
                  {isSubmittingTriage
                    ? 'Generating Study Prescription…'
                    : `Score Diagnostic (${triageAnsweredCount}/${IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
