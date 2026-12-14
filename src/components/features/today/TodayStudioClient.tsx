'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Dumbbell,
  Flame,
  Gauge,
  Layers,
  Loader2,
  Lock,
  Mic,
  PenLine,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { AssignmentsRetriesCard } from '@/components/features/dashboard/AssignmentsRetriesCard';
import { CompetenciesCard } from '@/components/features/dashboard/CompetenciesCard';
import { StageProgressBar } from '@/components/features/dashboard/StageProgressBar';
import { WeeklySpeakingChart } from '@/components/features/dashboard/WeeklySpeakingChart';
import { PlacementInviteBanner } from '@/components/features/placement/PlacementInviteBanner';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  subscribeFluencyXpUpdate,
  subscribeSpeakingMinutesUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import {
  getActiveOverlayCount,
  isTopmostOverlay,
  pushOverlay,
  removeOverlay,
} from '@/lib/ui/overlay-stack';
import {
  getSpeakingRatioPct,
  type ProficiencyStage,
  type TodayLessonSnap,
  type TodayStudioViewModel,
  type TodayUnitSnapshot,
} from '@/types/domain';

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

const subscribeHydration = () => () => {};

function getClientHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

const LESSON_READINESS_STEPS = [
  { index: 0, label: '1. Warm-Up' },
  { index: 1, label: '2. Concept' },
  { index: 2, label: '3. Rehearsal' },
  { index: 3, label: '4. Practice' },
  { index: 4, label: '5. Summary' },
];

function getLessonTypeLabel(
  lessonType: TodayLessonSnap['lessonType']
): string {
  if (lessonType === 'checkpoint') return 'Unit Checkpoint';
  if (lessonType === 'roleplay') return 'Roleplay';
  return 'Standard';
}

function pickFocusLesson(snapshot: TodayUnitSnapshot): TodayLessonSnap | null {
  return (
    snapshot.lessons.find((lesson) => lesson.status === 'active') ??
    snapshot.lessons.find((lesson) => lesson.status !== 'completed') ??
    snapshot.lessons[0] ??
    null
  );
}

interface TodayStudioClientProps {
  data: TodayStudioViewModel;
}

export function TodayStudioClient({ data }: TodayStudioClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { student } = data;

  const [selectedUnitOverride, setSelectedUnitOverride] = useState<{
    baseUnitId: string;
    value: string;
  } | null>(null);
  const selectedUnitId =
    selectedUnitOverride && selectedUnitOverride.baseUnitId === data.selectedUnitId
      ? selectedUnitOverride.value
      : data.selectedUnitId;
  const [warmUpIdx, setWarmUpIdx] = useState(0);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [urduSupport, setUrduSupport] = useState(student.urduSupport);
  const [xpOverride, setXpOverride] = useState<{
    baseXp: number;
    value: number;
  } | null>(null);
  const [speakingOverride, setSpeakingOverride] = useState<{
    baseMin: number;
    addedSec: number;
    explicitMin: number | null;
  } | null>(null);

  const analyticsDialogRef = useRef<HTMLElement | null>(null);
  const analyticsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const openAnalyticsSheet = useCallback(() => {
    analyticsTriggerRef.current =
      document.activeElement instanceof HTMLButtonElement
        ? document.activeElement
        : null;
    setAnalyticsOpen(true);
  }, []);

  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const displayedFluencyXp =
    xpOverride && xpOverride.baseXp === student.fluencyXp
      ? xpOverride.value
      : student.fluencyXp;

  const displayedSpeakingTodayMin =
    speakingOverride && speakingOverride.baseMin === student.speakingTodayMin
      ? speakingOverride.explicitMin !== null
        ? speakingOverride.explicitMin
        : student.speakingTodayMin + Math.floor(speakingOverride.addedSec / 60)
      : student.speakingTodayMin;

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  // Sync live Urdu support toggle from Topbar & inner screens
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Sync live Fluency XP updates
  useEffect(() => {
    return subscribeFluencyXpUpdate((detail) => {
      setXpOverride((prev) => {
        const current =
          prev && prev.baseXp === student.fluencyXp
            ? prev.value
            : student.fluencyXp;
        const nextValue =
          typeof detail.newTotalXp === 'number'
            ? Math.max(0, detail.newTotalXp)
            : typeof detail.delta === 'number'
              ? Math.max(0, current + detail.delta)
              : current;
        return { baseXp: student.fluencyXp, value: nextValue };
      });
    });
  }, [student.fluencyXp]);

  // Sync live verified speaking minutes into Today's Speaking Goal ring
  useEffect(() => {
    return subscribeSpeakingMinutesUpdate((detail) => {
      setSpeakingOverride((prev) => {
        const prevAdded =
          prev && prev.baseMin === student.speakingTodayMin ? prev.addedSec : 0;
        if (typeof detail.newTodayMin === 'number') {
          return {
            baseMin: student.speakingTodayMin,
            addedSec: 0,
            explicitMin: Math.max(0, Math.round(detail.newTodayMin)),
          };
        }
        const added =
          typeof detail.addedSeconds === 'number' && detail.addedSeconds > 0
            ? detail.addedSeconds
            : 0;
        if (added <= 0) return prev;
        return {
          baseMin: student.speakingTodayMin,
          addedSec: prevAdded + added,
          explicitMin: null,
        };
      });
    });
  }, [student.speakingTodayMin]);

  // Stack-coordinated focus trap, scroll lock & Escape dismissal for the 7-Day Pulse & Analytics sheet
  useEffect(() => {
    if (!analyticsOpen) return;

    const overlayId = 'today-analytics-sheet';
    pushOverlay(overlayId);
    document.body.style.overflow = 'hidden';

    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const dialogEl = analyticsDialogRef.current;
    if (dialogEl) {
      const closeButton = dialogEl.querySelector<HTMLElement>(
        'button[aria-label="Close analytics panel"]'
      );
      if (closeButton) {
        closeButton.focus();
      } else {
        dialogEl.focus();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (!isTopmostOverlay(overlayId)) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setAnalyticsOpen(false);
        return;
      }

      if (event.key === 'Tab' && analyticsDialogRef.current) {
        const focusable = Array.from(
          analyticsDialogRef.current.querySelectorAll<HTMLElement>(
            focusableSelector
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
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      removeOverlay(overlayId);
      document.body.style.overflow =
        getActiveOverlayCount() === 0 ? '' : 'hidden';
      analyticsTriggerRef.current?.focus();
    };
  }, [analyticsOpen]);

  const selectedSnapshot = useMemo(() => {
    return (
      data.unitSnapshots.find((snap) => snap.unit.id === selectedUnitId) ??
      data.unitSnapshots[0]
    );
  }, [data.unitSnapshots, selectedUnitId]);

  const activeUnitSnapshot = useMemo(() => {
    return (
      data.unitSnapshots.find((snap) => snap.unit.id === student.activeUnitId) ??
      data.unitSnapshots.find((snap) => snap.unit.status === 'active') ??
      data.unitSnapshots[0]
    );
  }, [data.unitSnapshots, student.activeUnitId]);

  const snapshotsByStage = useMemo(() => {
    return CANONICAL_STAGES.map((stage) => ({
      stage,
      items: data.unitSnapshots.filter((snap) => snap.unit.stage === stage),
    })).filter((group) => group.items.length > 0);
  }, [data.unitSnapshots]);

  const handleSelectUnit = useCallback(
    (nextUnitId: string) => {
      setSelectedUnitOverride({
        baseUnitId: data.selectedUnitId,
        value: nextUnitId,
      });
      router.replace(`/dashboard?unit=${encodeURIComponent(nextUnitId)}`, {
        scroll: false,
      });
    },
    [data.selectedUnitId, router]
  );

  const handlePlayAudio = useCallback(
    (text: string, fallbackNotice?: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
        stopSpeechPlayback();
        return;
      }
      const ok = speakEnglishText(trimmed, 1.0);
      if (!ok) {
        showToast(
          fallbackNotice ??
            'Audio playback is unavailable in this browser — practice reading the prompt aloud.',
          'warn'
        );
      }
    },
    [showToast, ttsSnapshot.activeText, ttsSnapshot.phase]
  );

  if (!selectedSnapshot) {
    return (
      <section className="mualim-card">
        <p style={{ color: 'var(--ink-700)' }}>
          Your study plan is loading. Visit your Learning Path to begin.
        </p>
      </section>
    );
  }

  const isUnitLocked = selectedSnapshot.unit.status === 'locked';
  const focusLesson = pickFocusLesson(selectedSnapshot);
  const completedStepsCount = focusLesson
    ? Math.min(5, Math.max(0, focusLesson.completedStepsCount))
    : 0;
  const isRecommendedMatch =
    focusLesson !== null && focusLesson.id === data.recommendedLesson.lessonId;
  const missionSummary = isRecommendedMatch
    ? data.recommendedLesson.summary
    : selectedSnapshot.unit.summary;

  const missionBriefingText = focusLesson
    ? `Assalam-o-Alaikum ${student.firstName}. Today in Unit ${selectedSnapshot.unit.orderIndex}, ${focusLesson.title}, focus on speaking clearly for ${focusLesson.speakingMin} minutes. ${missionSummary}`
    : `Assalam-o-Alaikum ${student.firstName}. Let us continue building your spoken English confidence in Unit ${selectedSnapshot.unit.orderIndex}.`;

  const isMissionAudioLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === missionBriefingText.trim();
  const isMissionAudioPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === missionBriefingText.trim();
  const isMissionAudioActive = isMissionAudioLoading || isMissionAudioPlaying;

  const urduCoachMessage = isUnitLocked
    ? `یہ یونٹ ابھی لاک ہے۔ اپنا موجودہ یونٹ مکمل کریں تاکہ یونٹ ${selectedSnapshot.unit.orderIndex} کھل جائے۔`
    : `آج کے سبق میں پراعتماد انداز میں انگریزی بولنے کی مشق کریں۔ ہر قدم پر اپنی آواز میں جملے دہرانا سب سے زیادہ مددگار ہوتا ہے۔`;

  // Daily speaking goal ring geometry
  const ratioPct = getSpeakingRatioPct(
    displayedSpeakingTodayMin,
    student.writingTodayMin,
    student.listeningTodayMin
  );
  const goalPct =
    student.dailySpeakingGoalMin > 0
      ? Math.round(
          (displayedSpeakingTodayMin / student.dailySpeakingGoalMin) * 100
        )
      : 0;
  const clampedGoalPct = Math.min(100, Math.max(0, goalPct));
  const ringRadius = 40;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (clampedGoalPct / 100) * ringCirc;

  // Instant 2-min warm-up topic & Speaking Studio links
  const warmUpList =
    data.warmUpTopics.length > 0
      ? data.warmUpTopics
      : ['Describing Your Favorite Place in Lahore'];
  const currentWarmUp =
    warmUpList[warmUpIdx % warmUpList.length] ??
    warmUpList[0] ??
    'Describing Your Favorite Place in Lahore';
  const encodedWarmUp = encodeURIComponent(currentWarmUp);

  // Featured 3 vocabulary words (unpracticed first)
  const featuredVocab = [...selectedSnapshot.vocab]
    .sort((a, b) => Number(a.practiced) - Number(b.practiced))
    .slice(0, 3);

  const practiceTargetUnitId = isUnitLocked
    ? (activeUnitSnapshot?.unit.id ?? student.activeUnitId)
    : selectedSnapshot.unit.id;

  const retriesHref =
    data.pendingRetriesCount > 0 && data.latestFeedbackSessionId
      ? `/feedback/${data.latestFeedbackSessionId}`
      : '/speaking-studio';

  const maxWeeklyMinutes = Math.max(
    student.dailySpeakingGoalMin,
    ...data.weeklySpeaking.map((pt) => pt.minutes),
    15
  );

  return (
    <div className="today-studio-shell">
      {/* Top Welcome & Context Bar */}
      <header className="today-welcome-bar">
        <div className="today-welcome-identity">
          <div className="today-welcome-eyebrow">
            <span>{student.currentStage} Stage</span>
            <span aria-hidden="true">·</span>
            <span>{student.cohortLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{student.schoolName}</span>
          </div>
          <h1 className="today-welcome-title">
            Assalam-o-Alaikum, {student.firstName}
          </h1>
        </div>

        <div className="today-welcome-controls">
          <span className="badge badge-amber today-stat-pill">
            <Flame size={14} aria-hidden="true" />
            <span className="mono">{student.streakDays}-Day Streak</span>
          </span>

          <span className="badge badge-teal today-stat-pill">
            <Sparkles size={14} aria-hidden="true" />
            <span className="mono">{data.overallProgressPct}% Path Mastery</span>
          </span>

          <label className="today-unit-selector-wrap">
            <span className="sr-only">Select study unit</span>
            <select
              aria-label="Select study unit"
              className="today-unit-select"
              disabled={!isHydrated}
              value={selectedSnapshot.unit.id}
              onChange={(event) => handleSelectUnit(event.target.value)}
            >
              {snapshotsByStage.map((group) => (
                <optgroup key={group.stage} label={`${group.stage} Stage`}>
                  {group.items.map((snap) => {
                    const suffix =
                      snap.unit.status === 'locked'
                        ? ' (Locked)'
                        : snap.unit.status === 'completed'
                          ? ' ✓'
                          : snap.unit.id === student.activeUnitId
                            ? ' · Current'
                            : '';
                    return (
                      <option key={snap.unit.id} value={snap.unit.id}>
                        Unit {snap.unit.orderIndex}: {snap.unit.title}
                        {suffix}
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* Optional 3-Minute Spoken Placement Invite Banner */}
      <PlacementInviteBanner
        initialVisible={Boolean(data.showPlacementInvite)}
      />

      {/* BAND 1 — Spotlight Guided Mission (8 cols) + Today's Speaking Goal Bento (4 cols) */}
      <div className="today-band-1">
        {/* Left (8 cols): Today's Guided Mission Spotlight Card */}
        <section
          className="today-mission-hero"
          aria-label="Today’s Guided Mission"
        >
          <div className="today-mission-top">
            <div className="today-mission-copy">
              <div className="today-mission-eyebrows">
                {isUnitLocked ? (
                  <span className="today-hero-pill is-locked">
                    <Lock size={12} aria-hidden="true" />
                    <span>
                      LOCKED STAGE PREVIEW · UNIT {selectedSnapshot.unit.orderIndex}
                    </span>
                  </span>
                ) : focusLesson ? (
                  <span className="today-hero-pill">
                    <span>
                      UP NEXT · UNIT {selectedSnapshot.unit.orderIndex} · LESSON{' '}
                      {focusLesson.orderIndex} OF {selectedSnapshot.lessons.length}
                    </span>
                  </span>
                ) : null}

                {focusLesson ? (
                  <span className="today-hero-pill is-mint mono">
                    <Mic size={12} aria-hidden="true" />
                    <span>{focusLesson.speakingMin} min speaking</span>
                  </span>
                ) : null}
              </div>

              <h2 className="today-mission-title">
                {focusLesson ? focusLesson.title : selectedSnapshot.unit.title}
              </h2>

              <p className="today-mission-summary">{missionSummary}</p>

              {urduSupport ? (
                <div className="today-mission-urdu-wrap">
                  <UrduGloss text={urduCoachMessage} />
                </div>
              ) : null}
            </div>

            <div className="today-mission-coach">
              <SpeakUpCoachAvatar
                size={86}
                variant={
                  selectedSnapshot.unit.progressPct >= 100
                    ? 'celebrating'
                    : 'natural'
                }
                isSpeaking={isMissionAudioPlaying}
              />
              <span className="today-coach-caption">
                {isMissionAudioPlaying ? 'Coach speaking…' : 'SpeakUp Coach'}
              </span>
            </div>
          </div>

          {isUnitLocked ? (
            <div className="today-locked-callout" role="status">
              <div className="today-locked-callout-copy">
                <strong>
                  Unit {selectedSnapshot.unit.orderIndex} ({selectedSnapshot.unit.stage}{' '}
                  Stage) is locked for now.
                </strong>
                <span>
                  Complete preceding units in order to unlock these 5 lessons and
                  vocabulary decks.
                </span>
              </div>
              <div className="today-mission-actions">
                {activeUnitSnapshot ? (
                  <button
                    type="button"
                    className="btn btn-white"
                    onClick={() => handleSelectUnit(activeUnitSnapshot.unit.id)}
                  >
                    <span>
                      Return to Current Unit (Unit{' '}
                      {activeUnitSnapshot.unit.orderIndex})
                    </span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ) : null}
                <Link href="/learning-path" className="btn btn-outline-white">
                  <span>View 20-Unit Learning Path</span>
                </Link>
              </div>
            </div>
          ) : focusLesson ? (
            <>
              {/* 5-Step Lesson Readiness Track */}
              <div className="today-readiness-box">
                <div className="today-readiness-header">
                  <span className="today-readiness-label">
                    5-Step Lesson Readiness
                  </span>
                  <span className="today-readiness-count mono">
                    {completedStepsCount} of 5 steps done
                  </span>
                </div>

                <div
                  className="today-readiness-bar"
                  role="progressbar"
                  aria-label={`${focusLesson.title} readiness`}
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-valuenow={completedStepsCount}
                >
                  <div
                    className="today-readiness-bar-fill"
                    style={{ width: `${(completedStepsCount / 5) * 100}%` }}
                  />
                </div>

                <div className="today-readiness-pills">
                  {LESSON_READINESS_STEPS.map((step) => {
                    const isDone = step.index < completedStepsCount;
                    const isCurrent = step.index === completedStepsCount;
                    return (
                      <span
                        key={step.index}
                        className={`today-readiness-pill ${
                          isDone ? 'is-done' : isCurrent ? 'is-current' : ''
                        }`}
                      >
                        {isDone ? <Check size={12} aria-hidden="true" /> : null}
                        <span>{step.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Action Row */}
              <div className="today-mission-actions">
                <Link
                  href={`/lessons/${focusLesson.id}`}
                  className="btn btn-white"
                >
                  <span>
                    {completedStepsCount > 0
                      ? 'Continue Lesson →'
                      : 'Start Lesson →'}
                  </span>
                </Link>

                <button
                  type="button"
                  className="btn btn-outline-white"
                  aria-pressed={isMissionAudioActive}
                  onClick={() =>
                    handlePlayAudio(
                      missionBriefingText,
                      'Coach briefing audio is unavailable in this browser — jump straight into your lesson!'
                    )
                  }
                >
                  {isMissionAudioLoading ? (
                    <>
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Loading Audio…</span>
                    </>
                  ) : isMissionAudioPlaying ? (
                    <>
                      <Square size={14} aria-hidden="true" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 size={15} aria-hidden="true" />
                      <span>Hear Coach Briefing</span>
                    </>
                  )}
                </button>

                <Link
                  href={`/units/${selectedSnapshot.unit.id}`}
                  className="btn btn-outline-white"
                >
                  <BookOpen size={15} aria-hidden="true" />
                  <span>Unit Overview</span>
                </Link>
              </div>
            </>
          ) : null}
        </section>

        {/* Right (4 cols): Today's Speaking Goal & Quick-Speak Launchpad Card */}
        <section className="mualim-card today-speaking-card">
          <div className="today-card-head">
            <div>
              <span className="kpi-eyebrow">Daily Speaking Pulse</span>
              <h2 className="card-title" style={{ marginTop: '2px' }}>
                Today’s Speaking Goal
              </h2>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--teal-700)' }}
              onClick={openAnalyticsSheet}
            >
              <BarChart3 size={14} aria-hidden="true" />
              <span>7-Day Pulse</span>
            </button>
          </div>

          <div className="today-goal-metrics">
            <svg
              width="98"
              height="98"
              viewBox="0 0 98 98"
              role="img"
              aria-label={`${clampedGoalPct}% of daily speaking goal (${displayedSpeakingTodayMin} of ${student.dailySpeakingGoalMin} minutes)`}
              style={{ flexShrink: 0 }}
            >
              <circle
                cx="49"
                cy="49"
                r={ringRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="8.5"
              />
              <circle
                cx="49"
                cy="49"
                r={ringRadius}
                fill="none"
                stroke="#0F766E"
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc.toFixed(1)}
                strokeDashoffset={ringOffset.toFixed(1)}
                transform="rotate(-90 49 49)"
              />
              <text
                x="49"
                y="46"
                textAnchor="middle"
                fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                fontSize="20"
                fontWeight="800"
                fill="#0F172A"
              >
                {displayedSpeakingTodayMin}m
              </text>
              <text
                x="49"
                y="62"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="10.5"
                fontWeight="600"
                fill="#64748B"
              >
                / {student.dailySpeakingGoalMin}m
              </text>
            </svg>

            <div className="today-goal-right">
              <div className="today-ratio-row">
                <span className="today-ratio-value mono">{ratioPct}%</span>
                <span className="today-ratio-label">active speaking ratio</span>
              </div>

              {/* Compact 7-day mini bars (Mon..Sun) */}
              <div
                className="today-mini-bars"
                aria-label="7-day active speaking summary"
              >
                {data.weeklySpeaking.map((point) => {
                  const pct = Math.min(
                    100,
                    Math.round((point.minutes / maxWeeklyMinutes) * 100)
                  );
                  return (
                    <div
                      key={point.day}
                      className={`today-mini-bar-col ${point.isToday ? 'is-today' : ''}`}
                      title={`${point.day}: ${point.minutes} min speaking`}
                    >
                      <div className="today-mini-bar-track">
                        <div
                          className={`today-mini-bar-fill ${
                            point.minutes >= student.dailySpeakingGoalMin
                              ? 'is-goal'
                              : ''
                          }`}
                          style={{ height: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                      <span className="today-mini-bar-day">
                        {point.day.slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Instant 2-Min Voice Warm-Up Box */}
          <div className="today-warmup-box">
            <div className="today-warmup-head">
              <span className="kpi-eyebrow" style={{ color: 'var(--teal-700)' }}>
                Instant 2-Min Voice Warm-Up
              </span>
              <button
                type="button"
                className="today-shuffle-btn"
                onClick={() =>
                  setWarmUpIdx((prev) => (prev + 1) % warmUpList.length)
                }
              >
                <RefreshCw size={12} aria-hidden="true" />
                <span>Next Prompt</span>
              </button>
            </div>

            <p className="today-warmup-topic">{currentWarmUp}</p>

            <div className="today-warmup-pills">
              <Link
                href={`/speaking-studio?topic=${encodedWarmUp}`}
                className="btn btn-primary btn-sm"
                style={{ width: '100%' }}
              >
                <Mic size={14} aria-hidden="true" />
                <span>Speak with AI Coach →</span>
              </Link>

              <div className="today-warmup-subpills">
                <Link
                  href={`/speaking-studio?topic=${encodedWarmUp}&speed=0.85`}
                  className="btn btn-secondary btn-sm"
                >
                  <Gauge size={13} aria-hidden="true" />
                  <span>0.85x Calm Pace</span>
                </Link>
                <Link
                  href={`/speaking-studio?topic=${encodedWarmUp}&mode=partner`}
                  className="btn btn-secondary btn-sm"
                >
                  <Users size={13} aria-hidden="true" />
                  <span>2-Up Classmate Partner</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* BAND 2 — Guided 5-Lesson Unit Spine (7 cols) + Practice & Coaching Stack (5 cols) */}
      <div className="today-band-2">
        {/* Left (7 cols): Guided 5-Lesson Unit Spine */}
        <section className="mualim-card today-lesson-spine-card">
          <div className="today-card-head" style={{ marginBottom: '16px' }}>
            <div style={{ minWidth: 0 }}>
              <div className="today-spine-eyebrow-row">
                <span className="badge badge-teal">
                  {selectedSnapshot.unit.stage} Stage
                </span>
                <span className="badge badge-neutral mono">
                  {selectedSnapshot.unit.lessonsCompleted}/
                  {selectedSnapshot.unit.totalLessons} Lessons Mastered
                </span>
              </div>
              <h2 className="card-title" style={{ marginTop: '6px' }}>
                Unit {selectedSnapshot.unit.orderIndex}:{' '}
                {selectedSnapshot.unit.title}
              </h2>
            </div>

            <Link
              href="/learning-path"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--teal-700)', flexShrink: 0 }}
            >
              All 20 Units →
            </Link>
          </div>

          <div className="today-spine-list">
            {selectedSnapshot.lessons.map((lesson) => {
              const isCompleted = !isUnitLocked && lesson.status === 'completed';
              const isNext =
                !isUnitLocked &&
                focusLesson !== null &&
                lesson.id === focusLesson.id &&
                !isCompleted;
              const rowState = isUnitLocked
                ? 'is-locked'
                : isCompleted
                  ? 'is-completed'
                  : isNext
                    ? 'is-next'
                    : 'is-upcoming';

              const stepsDone = Math.min(
                5,
                Math.max(0, lesson.completedStepsCount)
              );

              return (
                <article
                  key={lesson.id}
                  className={`today-spine-row ${rowState}`}
                >
                  <div className="today-spine-rail" aria-hidden="true">
                    <span className={`today-spine-orb ${rowState}`}>
                      {isUnitLocked ? (
                        <Lock size={13} />
                      ) : isCompleted ? (
                        <Check size={14} />
                      ) : (
                        `L${lesson.orderIndex}`
                      )}
                    </span>
                  </div>

                  <div className="today-spine-body">
                    <div className="today-spine-meta-top">
                      <span
                        className={`badge ${
                          lesson.lessonType === 'checkpoint'
                            ? 'badge-amber'
                            : lesson.lessonType === 'roleplay'
                              ? 'badge-teal'
                              : 'badge-neutral'
                        }`}
                      >
                        {getLessonTypeLabel(lesson.lessonType)}
                      </span>
                      <span className="today-spine-time">
                        {lesson.speakingMin}m speaking · {lesson.totalMin}m total
                      </span>
                    </div>

                    <div className="today-spine-title">{lesson.title}</div>

                    <div className="today-spine-dots-row">
                      <div
                        className="today-step-dots"
                        aria-label={`${stepsDone} of 5 lesson steps completed`}
                      >
                        {[0, 1, 2, 3, 4].map((dotIdx) => (
                          <span
                            key={dotIdx}
                            className={`today-step-dot ${
                              !isUnitLocked && dotIdx < stepsDone
                                ? 'is-filled'
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="today-step-count mono">
                        {isUnitLocked ? 'Locked' : `${stepsDone}/5 steps`}
                      </span>
                    </div>
                  </div>

                  <div className="today-spine-action">
                    {isUnitLocked ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled
                      >
                        <Lock size={13} aria-hidden="true" />
                        <span>Locked</span>
                      </button>
                    ) : (
                      <Link
                        href={`/lessons/${lesson.id}`}
                        className={`btn ${
                          isNext ? 'btn-primary' : 'btn-secondary'
                        } btn-sm`}
                      >
                        {isCompleted
                          ? 'Review'
                          : isNext && stepsDone > 0
                            ? 'Continue →'
                            : 'Start →'}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Right (5 cols): Practice & Coaching Bento Stack (3 Crisp Cards) */}
        <div className="today-practice-stack">
          {/* Card 1: Vocabulary Flashcard Preview */}
          <section className="mualim-card today-vocab-card">
            <div className="today-card-head" style={{ marginBottom: '12px' }}>
              <div>
                <div className="today-spine-eyebrow-row">
                  <span className="badge badge-teal mono">
                    {selectedSnapshot.unit.practicedVocabCount}/
                    {selectedSnapshot.unit.totalVocabCount} practiced
                  </span>
                </div>
                <h2 className="card-title" style={{ marginTop: '5px' }}>
                  Unit {selectedSnapshot.unit.orderIndex} Vocabulary
                </h2>
              </div>

              <Link
                href={`/practice/vocabulary?unit=${encodeURIComponent(practiceTargetUnitId)}`}
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--teal-700)', flexShrink: 0 }}
              >
                <Layers size={14} aria-hidden="true" />
                <span>Flashcard Deck →</span>
              </Link>
            </div>

            {featuredVocab.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
                Unit vocabulary flashcards unlock alongside this unit’s lessons.
              </p>
            ) : (
              <div className="today-vocab-mini-list">
                {featuredVocab.map((item) => {
                  const isWordLoading =
                    ttsSnapshot.phase === 'loading' &&
                    ttsSnapshot.activeText === item.word;
                  const isWordPlaying =
                    ttsSnapshot.phase === 'playing' &&
                    ttsSnapshot.activeText === item.word;
                  const isWordActive = isWordLoading || isWordPlaying;

                  return (
                    <div key={item.word} className="today-vocab-mini-card">
                      <button
                        type="button"
                        className={`today-vocab-audio-btn ${isWordActive ? 'is-playing' : ''}`}
                        aria-label={
                          isWordPlaying
                            ? `Stop playing ${item.word}`
                            : `Listen to ${item.word}`
                        }
                        aria-pressed={isWordActive}
                        onClick={() =>
                          handlePlayAudio(
                            item.word,
                            `Practice saying "${item.word}" aloud.`
                          )
                        }
                      >
                        {isWordLoading ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : isWordPlaying ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <Volume2 size={15} aria-hidden="true" />
                        )}
                      </button>

                      <div className="today-vocab-mini-body">
                        <div className="today-vocab-word-row">
                          <strong className="today-vocab-word">
                            {item.word}
                          </strong>
                          <span className="today-vocab-ipa mono">
                            {item.ipa}
                          </span>
                        </div>
                        {urduSupport && item.urdu ? (
                          <div className="today-vocab-urdu" lang="ur" dir="rtl">
                            <bdi className="urdu-gloss-text">{item.urdu}</bdi>
                          </div>
                        ) : null}
                      </div>

                      {!isUnitLocked ? (
                        <Link
                          href={`/practice/vocabulary?unit=${encodeURIComponent(selectedSnapshot.unit.id)}&q=${encodeURIComponent(item.word)}`}
                          className="today-vocab-open-link"
                          aria-label={`Practice ${item.word} in Flashcard Deck`}
                        >
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      ) : (
                        <span
                          className="today-vocab-lock-tag"
                          aria-label="Locked until unit unlocks"
                        >
                          <Lock size={12} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Card 2: SpeakUp Skill Gym */}
          <section className="mualim-card today-gym-card">
            <div className="today-gym-head">
              <SpeakUpCoachAvatar variant="gym" size={48} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <span className="kpi-eyebrow" style={{ color: 'var(--teal-700)' }}>
                  Extra Practice
                </span>
                <h2 className="card-title" style={{ marginTop: '2px' }}>
                  Skill Gym · Zero-Penalty Drills
                </h2>
                <p className="today-gym-sub">
                  Build sentence speed with grammar puzzle cards and guided
                  writing feedback.
                </p>
              </div>
            </div>

            <div className="today-gym-actions">
              <Link
                href={`/practice/writing-grammar?unit=${encodeURIComponent(practiceTargetUnitId)}`}
                className="btn btn-secondary btn-sm"
              >
                <Dumbbell size={14} aria-hidden="true" />
                <span>Grammar Puzzle Deck</span>
              </Link>
              <Link
                href={`/practice/writing-grammar?unit=${encodeURIComponent(practiceTargetUnitId)}#writing`}
                className="btn btn-secondary btn-sm"
              >
                <PenLine size={14} aria-hidden="true" />
                <span>Guided Writing Pad</span>
              </Link>
            </div>
          </section>

          {/* Card 3: Coaching Retries & 5-Skill Mastery */}
          <section className="mualim-card today-pulse-card">
            <div className="today-card-head" style={{ marginBottom: '10px' }}>
              <div>
                <span className="kpi-eyebrow">Feedback &amp; Readiness</span>
                <h2 className="card-title" style={{ marginTop: '2px' }}>
                  Coaching &amp; Skill Pulse
                </h2>
              </div>
              <span className="badge badge-emerald mono">
                {displayedFluencyXp.toLocaleString()} XP
              </span>
            </div>

            <p className="today-pulse-summary">{data.retriesSummary}</p>

            <div className="today-pulse-actions">
              <Link
                href={retriesHref}
                className={`btn ${
                  data.pendingRetriesCount > 0 ? 'btn-primary' : 'btn-secondary'
                } btn-sm`}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Practice Retries ({data.pendingRetriesCount})</span>
              </Link>

              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={openAnalyticsSheet}
              >
                <Activity size={14} aria-hidden="true" />
                <span>5-Skill Breakdown</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Accessible 7-Day Pulse & 5-Skill Mastery Slide-Over Sheet */}
      {analyticsOpen ? (
        <div
          className="today-analytics-backdrop"
          role="presentation"
          onClick={() => setAnalyticsOpen(false)}
        >
          <aside
            ref={analyticsDialogRef}
            className="today-analytics-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="today-analytics-title"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="today-analytics-header">
              <div>
                <span className="kpi-eyebrow">Live Progress Snapshot</span>
                <h2 id="today-analytics-title" className="card-title">
                  7-Day Pulse &amp; 5-Skill Mastery
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link
                  href="/progress"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAnalyticsOpen(false)}
                >
                  Full Progress →
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label="Close analytics panel"
                  onClick={() => setAnalyticsOpen(false)}
                  style={{ minWidth: '36px', minHeight: '36px', padding: '6px' }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="today-analytics-body">
              <div className="pulse-drawer-stack">
                <StageProgressBar stages={data.stages} />
                <CompetenciesCard competencies={data.competencies} />
                <WeeklySpeakingChart
                  data={data.weeklySpeaking}
                  goalMinutes={student.dailySpeakingGoalMin}
                />
                <AssignmentsRetriesCard
                  assignments={data.assignments}
                  retriesSummary={data.retriesSummary}
                  pendingRetriesCount={data.pendingRetriesCount}
                  latestFeedbackSessionId={data.latestFeedbackSessionId}
                />
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
