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
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Dumbbell,
  Gauge,
  Headphones,
  Layers,
  Loader2,
  Mic,
  PenLine,
  RefreshCw,
  RotateCcw,
  Square,
  Trophy,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { AssignmentsRetriesCard } from '@/components/features/dashboard/AssignmentsRetriesCard';
import { CompetenciesCard } from '@/components/features/dashboard/CompetenciesCard';
import { StageProgressBar } from '@/components/features/dashboard/StageProgressBar';
import { FirstStepsQuestCard } from '@/components/features/onboarding/FirstStepsQuestCard';
import { PlacementInviteBanner } from '@/components/features/placement/PlacementInviteBanner';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  dispatchFluencyXpUpdate,
  subscribeFluencyXpUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { toggleVocabProgressAction } from '@/lib/progress/actions';
import { deriveSyllableStressChallenge } from '@/lib/speech/pronunciation-workout';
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
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  ProficiencyStage,
  TodayLessonSnap,
  TodayStudioViewModel,
  TodayUnitSnapshot,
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

const PARTNER_BATON_ROUNDS = [
  '1. Student 1 Opens',
  '2. Student 2 Asks',
  '3. Student 1 Example',
  '4. Student 2 Wrap-Up',
];

function getLessonTypeLabel(
  lessonType: TodayLessonSnap['lessonType']
): string {
  if (lessonType === 'checkpoint') return 'Unit Checkpoint';
  if (lessonType === 'roleplay') return 'Roleplay';
  return 'Standard';
}

function getShortCompetencyMeta(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('speak') || lower.includes('pronunc')) {
    return { shortLabel: 'Speaking', Icon: Mic };
  }
  if (lower.includes('writ') || lower.includes('gram')) {
    return { shortLabel: 'Grammar', Icon: PenLine };
  }
  if (lower.includes('listen') || lower.includes('comp')) {
    return { shortLabel: 'Listening', Icon: Headphones };
  }
  if (lower.includes('vocab')) {
    return { shortLabel: 'Vocab', Icon: Layers };
  }
  return { shortLabel: 'Reading', Icon: BookOpen };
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
    selectedUnitOverride &&
    selectedUnitOverride.baseUnitId === data.selectedUnitId
      ? selectedUnitOverride.value
      : data.selectedUnitId;
  const [warmUpIdx, setWarmUpIdx] = useState(0);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [urduSupport, setUrduSupport] = useState(student.urduSupport);
  const [xpOverride, setXpOverride] = useState<{
    baseXp: number;
    value: number;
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

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  // Sync live Urdu support toggle from Topbar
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

  // Stack-coordinated focus trap, scroll lock & Escape dismissal for the 5-Skill Mastery sheet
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

  const focusLesson = pickFocusLesson(selectedSnapshot);
  const completedStepsCount = focusLesson
    ? Math.min(5, Math.max(0, focusLesson.completedStepsCount))
    : 0;
  const readinessTone = getProgressTone((completedStepsCount / 5) * 100);
  const overallMasteryTone = getProgressTone(data.overallProgressPct);
  const unitMasteryTone = getProgressTone(selectedSnapshot.unit.progressPct);
  const isRecommendedMatch =
    focusLesson !== null && focusLesson.id === data.recommendedLesson.lessonId;
  const missionSummary = isRecommendedMatch
    ? data.recommendedLesson.summary
    : selectedSnapshot.unit.summary;

  const isAnyTodayAudioPlaying = ttsSnapshot.phase === 'playing';

  const urduCoachMessage =
    'آج کے سبق میں پراعتماد انداز میں انگریزی بولنے کی مشق کریں۔ ہر قدم پر اپنی آواز میں جملے دہرانا سب سے زیادہ مددگار ہوتا ہے۔';
  const heroPreviewWords = selectedSnapshot.vocab
    .slice(0, 3)
    .map((item) => item.word);

  // Co-Op Partner Challenge & Quick-Speak Topic
  const warmUpList =
    data.warmUpTopics.length > 0
      ? data.warmUpTopics
      : ['Describing Your Favorite Place in Your City'];
  const currentWarmUp =
    warmUpList[warmUpIdx % warmUpList.length] ??
    warmUpList[0] ??
    'Describing Your Favorite Place in Your City';
  const encodedWarmUp = encodeURIComponent(currentWarmUp);

  // Featured 4 vocabulary words (unpracticed first)
  const featuredVocab = [...selectedSnapshot.vocab]
    .sort((a, b) => Number(a.practiced) - Number(b.practiced))
    .slice(0, 4);

  const vocabPct =
    selectedSnapshot.unit.totalVocabCount > 0
      ? Math.round(
          (selectedSnapshot.unit.practicedVocabCount /
            selectedSnapshot.unit.totalVocabCount) *
            100
        )
      : 0;
  const vocabTone = getProgressTone(vocabPct);

  const practiceTargetUnitId = selectedSnapshot.unit.id;

  const retriesHref =
    data.pendingRetriesCount > 0 && data.latestFeedbackSessionId
      ? `/feedback/${data.latestFeedbackSessionId}`
      : '/speaking-studio';

  return (
    <div className="today-studio-shell">
      {/* Top Welcome & Prominent Stage/Unit Quest Switcher Bar */}
      <header className="today-welcome-bar">
        <div className="today-welcome-identity">
          <div className="today-welcome-eyebrow">
            <Link
              href={`/learning-path?stage=${encodeURIComponent(selectedSnapshot.unit.stage)}`}
              className="badge badge-teal today-stage-badge-link"
              title={`Explore ${selectedSnapshot.unit.stage} Stage on Learning Path`}
            >
              {selectedSnapshot.unit.stage} Stage
            </Link>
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
          <span
            className="badge today-stat-pill"
            style={{
              background: overallMasteryTone.pillBgHex,
              borderColor: overallMasteryTone.pillBorderHex,
              color: overallMasteryTone.textHex,
            }}
          >
            <Trophy size={16} aria-hidden="true" />
            <span className="mono">{data.overallProgressPct}% Mastery</span>
          </span>

          <label
            className="today-unit-selector-wrap"
            data-tour="today-unit-selector"
          >
            <span className="today-unit-selector-tag" aria-hidden="true">
              <Compass size={16} />
              <span>UNIT</span>
            </span>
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
                      snap.unit.status === 'completed'
                        ? ' ✓'
                        : snap.unit.id === student.activeUnitId
                          ? ' ★ Current'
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
            <span className="select-chevron-badge" aria-hidden="true">
              <ChevronDown size={19} strokeWidth={2.6} />
            </span>
          </label>
        </div>
      </header>

      {/* Zero-Progress "Your First 3 Wins" Guided Starter Quest */}
      <FirstStepsQuestCard
        student={student}
        firstLessonId={focusLesson?.id ?? data.recommendedLesson.lessonId}
        showPlacementInvite={Boolean(data.showPlacementInvite)}
        urduSupport={urduSupport}
        liveFluencyXp={displayedFluencyXp}
      />

      {/* Optional 3-Minute Spoken Placement Invite Banner */}
      <PlacementInviteBanner
        initialVisible={Boolean(data.showPlacementInvite)}
      />

      {/* BAND 1 — Unified Today Command Studio Card (Guided Lesson Quest + 2-Up Classmate Partner Co-Op) */}
      <div className="today-band-1">
        <div className="today-unified-command-card">
          {/* Left Pane: Today's Guided Lesson Quest */}
          <section
            className="today-mission-hero"
            data-tour="today-mission-hero"
            aria-label="Today’s Guided Mission"
          >
            <div className="today-mission-identity-row">
              <div className="today-mission-coach">
                <SpeakUpCoachAvatar
                  size={76}
                  variant={
                    selectedSnapshot.unit.progressPct >= 100
                      ? 'celebrating'
                      : 'natural'
                  }
                  isSpeaking={isAnyTodayAudioPlaying}
                />
                <span className="today-coach-caption">
                  {isAnyTodayAudioPlaying ? 'Coach speaking…' : 'SpeakUp Coach'}
                </span>
              </div>

              <div className="today-mission-copy">
                <div className="today-mission-eyebrows">
                  {focusLesson ? (
                    <span className="today-hero-pill">
                      <span>
                        UP NEXT · UNIT {selectedSnapshot.unit.orderIndex} ·
                        LESSON {focusLesson.orderIndex} OF{' '}
                        {selectedSnapshot.lessons.length}
                      </span>
                    </span>
                  ) : null}

                  {focusLesson ? (
                    <span className="today-hero-pill is-mint mono">
                      <Mic size={13} aria-hidden="true" />
                      <span>{focusLesson.speakingMin} min speaking</span>
                    </span>
                  ) : null}
                </div>

                <h2 className="today-mission-title">
                  {focusLesson ? focusLesson.title : selectedSnapshot.unit.title}
                </h2>

                <p className="today-mission-summary">{missionSummary}</p>
              </div>
            </div>

            {urduSupport ? (
              <div className="today-mission-urdu-wrap">
                <UrduGloss text={urduCoachMessage} />
              </div>
            ) : (
              <div className="today-mission-focus-card">
                <div className="today-mission-focus-pills">
                  <span className="today-focus-chip">
                    SKILL FOCUS · {selectedSnapshot.unit.focusSkills}
                  </span>
                  {heroPreviewWords.length > 0 ? (
                    <span className="today-focus-chip is-soft">
                      KEY WORDS · {heroPreviewWords.join(' · ')}
                    </span>
                  ) : null}
                </div>
                <p className="today-mission-focus-tip">
                  Coach Tip: Listen to the model voice once, then paraphrase the
                  main point aloud in your own words — active speaking practice
                  builds real fluency fastest.
                </p>
              </div>
            )}

            {focusLesson ? (
              <>
                {/* 5-Step Lesson Readiness Track */}
                <div className="today-readiness-box">
                  <div className="today-readiness-header">
                    <span className="today-readiness-label">
                      5-Step Lesson Quest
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
                      className={`${readinessTone.fillClass} today-readiness-bar-fill`}
                      style={{ width: readinessTone.barWidthCss }}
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
                          {isDone ? (
                            <Check size={13} aria-hidden="true" />
                          ) : null}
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
                    className="btn btn-white today-hero-start-btn"
                  >
                    <span>
                      {completedStepsCount > 0
                        ? 'Continue Lesson →'
                        : 'Start Lesson →'}
                    </span>
                  </Link>

                  <Link
                    href={`/units/${selectedSnapshot.unit.id}`}
                    className="btn btn-outline-white"
                  >
                    <BookOpen size={16} aria-hidden="true" />
                    <span>Unit Overview</span>
                  </Link>
                </div>
              </>
            ) : null}
          </section>

          {/* Right Pane: Integrated 2-Up Classmate Partner Co-Op Arena */}
          <section
            className="today-partner-arena-card"
            data-tour="today-partner-arena"
            aria-label="2-Up Classmate Partner Co-Op Speaking Arena"
          >
            <div className="today-partner-compact-head">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/partner-duo.webp"
                alt="Two classmates practicing spoken English together at one school lab computer"
                width={88}
                height={64}
                decoding="async"
                className="today-partner-thumb"
              />
              <div className="today-partner-head-copy">
                <span className="today-partner-badge-inline">
                  <Users size={12} aria-hidden="true" />
                  <span>CO-OP LAB MODE · 2 STUDENTS · 1 PC</span>
                </span>
                <h2 className="today-partner-title">2-Up Classmate Partner</h2>
                <p className="today-partner-subtitle">
                  Sit side-by-side at one PC and pass the mic across 4 guided
                  rounds.
                </p>
              </div>
            </div>

            <div className="today-partner-body">
              {/* Interactive Challenge Topic Box */}
              <div className="today-partner-topic-box">
                <div className="today-warmup-head">
                  <span
                    className="kpi-eyebrow"
                    style={{ color: 'var(--teal-700)' }}
                  >
                    Co-Op Challenge Topic
                  </span>
                  <button
                    type="button"
                    className="today-shuffle-btn"
                    onClick={() =>
                      setWarmUpIdx((prev) => (prev + 1) % warmUpList.length)
                    }
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    <span>Next Topic</span>
                  </button>
                </div>

                <p className="today-partner-topic-text">{currentWarmUp}</p>

                <div
                  className="today-partner-rounds"
                  aria-label="4-round speaking baton sequence"
                >
                  {PARTNER_BATON_ROUNDS.map((label) => (
                    <span key={label} className="today-partner-round-chip">
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Prominent Game CTA Row */}
              <div className="today-partner-actions">
                <Link
                  href={`/speaking-studio?topic=${encodedWarmUp}&mode=partner`}
                  className="btn today-partner-cta"
                >
                  <Users size={18} aria-hidden="true" />
                  <span>Play 2-Up Classmate Partner →</span>
                </Link>

                <div className="today-warmup-subpills">
                  <Link
                    href={`/speaking-studio?topic=${encodedWarmUp}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <Mic size={15} aria-hidden="true" />
                    <span>1-on-1 AI Coach</span>
                  </Link>
                  <Link
                    href={`/speaking-studio?topic=${encodedWarmUp}&speed=0.85`}
                    className="btn btn-secondary btn-sm"
                  >
                    <Gauge size={15} aria-hidden="true" />
                    <span>0.85x Calm Coach</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* BAND 2 — Equal-Height Guided Lesson Unit Spine (7 cols) + Unit Vocabulary (5 cols) */}
      <div className="today-band-2">
        {/* Left (7 cols): Guided Lesson Unit Spine (100% Open Access) */}
        <section
          className="mualim-card today-lesson-spine-card"
          data-tour="today-lesson-spine"
        >
          <div className="today-card-head" style={{ marginBottom: '18px' }}>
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
          </div>

          <div className="today-spine-list">
            {selectedSnapshot.lessons.map((lesson) => {
              const isCompleted = lesson.status === 'completed';
              const isNext =
                focusLesson !== null &&
                lesson.id === focusLesson.id &&
                !isCompleted;
              const rowState = isCompleted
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
                      {isCompleted ? (
                        <Check size={16} />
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
                              dotIdx < stepsDone ? 'is-filled' : ''
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="today-step-count mono">
                        {stepsDone}/5 steps
                      </span>
                    </div>
                  </div>

                  <div className="today-spine-action">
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
                  </div>
                </article>
              );
            })}
          </div>

          {/* Bottom Unit Mastery Summary Footer */}
          <div className="today-spine-footer">
            <div className="today-spine-mastery-wrap">
              <div className="today-spine-mastery-head">
                <span className="today-spine-mastery-label">Unit Mastery</span>
                <span
                  className="today-spine-mastery-pct mono"
                  style={{ color: unitMasteryTone.textHex }}
                >
                  {selectedSnapshot.unit.progressPct}%
                </span>
              </div>
              <div
                className="progress-track today-spine-mastery-track"
                role="progressbar"
                aria-label={`Unit ${selectedSnapshot.unit.orderIndex} mastery`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={unitMasteryTone.clampedPct}
              >
                <div
                  className={unitMasteryTone.fillClass}
                  style={{ width: unitMasteryTone.barWidthCss }}
                />
              </div>
            </div>

            <Link
              href={`/units/${selectedSnapshot.unit.id}`}
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--teal-700)', flexShrink: 0 }}
            >
              Unit Classroom →
            </Link>
          </div>
        </section>

        {/* Right (5 cols): Vocabulary Flashcard Preview */}
        <section
          className="mualim-card today-vocab-card"
          data-tour="today-vocab-preview"
        >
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
          </div>

          {featuredVocab.length === 0 ? (
            <p style={{ fontSize: '15px', color: 'var(--ink-500)' }}>
              Unit vocabulary flashcards appear alongside this unit’s lessons.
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
                const stress = deriveSyllableStressChallenge({
                  ...item,
                  unitId: selectedSnapshot.unit.id,
                  unitNumber: selectedSnapshot.unit.orderIndex,
                  unitTitle: selectedSnapshot.unit.title,
                  stage: selectedSnapshot.unit.stage,
                });

                return (
                  <div
                    key={item.word}
                    className="today-vocab-mini-card"
                    style={{ alignItems: 'flex-start' }}
                  >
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
                          size={16}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isWordPlaying ? (
                        <Square size={14} aria-hidden="true" />
                      ) : (
                        <Volume2 size={16} aria-hidden="true" />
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
                        {stress ? (
                          <span
                            className="badge badge-teal mono"
                            style={{ fontSize: '11.5px' }}
                          >
                            {stress.stressPatternLabel}
                          </span>
                        ) : null}
                      </div>
                      {urduSupport && item.urdu ? (
                        <div className="today-vocab-urdu" lang="ur" dir="rtl">
                          <bdi className="urdu-gloss-text">{item.urdu}</bdi>
                        </div>
                      ) : null}
                      <p
                        style={{
                          fontSize: '13.5px',
                          color: '#1E293B',
                          lineHeight: 1.48,
                          margin: '4px 0 0',
                        }}
                      >
                        &ldquo;{item.ex}&rdquo;
                      </p>
                      <div style={{ marginTop: '6px' }}>
                        <InlineListenRepeatRow
                          key={`today-vocab-${selectedSnapshot.unit.id}-${item.word}`}
                          targetText={item.ex}
                          mode="sentence"
                          requiredPhrase={item.word}
                          compact
                          showSlowButton={false}
                          contextLabel={`Vocabulary Sentence · ${item.word}`}
                          pronunciationHints={[
                            {
                              word: item.word,
                              ipa: item.ipa,
                              ...(stress
                                ? { stress: stress.stressPatternLabel }
                                : {}),
                            },
                          ]}
                          listenLabel="Hear Sentence"
                          repeatLabel="Repeat Sentence"
                          xpBadgeText="+5 XP"
                          isVerifiedExternal={item.pronunciationVerified}
                          onVerified={async () => {
                            const res = await toggleVocabProgressAction({
                              unitId: selectedSnapshot.unit.id,
                              word: item.word,
                              practiced: true,
                              pronunciationVerified: true,
                            });
                            if (res.ok && res.xpAwarded > 0) {
                              dispatchFluencyXpUpdate({
                                delta: res.xpAwarded,
                                ...(res.newTotalXp !== undefined
                                  ? { newTotalXp: res.newTotalXp }
                                  : {}),
                              });
                            }
                          }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/practice/vocabulary?unit=${encodeURIComponent(selectedSnapshot.unit.id)}&q=${encodeURIComponent(item.word)}`}
                      className="today-vocab-open-link"
                      aria-label={`Practice ${item.word} in Flashcard Deck`}
                    >
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Unit Vocabulary Progress Footer */}
          <div className="today-vocab-footer">
            <div className="today-spine-mastery-wrap">
              <div className="today-spine-mastery-head">
                <span className="today-spine-mastery-label">
                  {selectedSnapshot.unit.practicedVocabCount}/
                  {selectedSnapshot.unit.totalVocabCount} words active
                </span>
                <span
                  className="today-spine-mastery-pct mono"
                  style={{ color: vocabTone.textHex }}
                >
                  {vocabPct}%
                </span>
              </div>
              <div
                className="progress-track today-spine-mastery-track"
                role="progressbar"
                aria-label={`Unit ${selectedSnapshot.unit.orderIndex} vocabulary progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={vocabTone.clampedPct}
              >
                <div
                  className={vocabTone.fillClass}
                  style={{ width: vocabTone.barWidthCss }}
                />
              </div>
            </div>

            <Link
              href={`/practice/vocabulary?unit=${encodeURIComponent(practiceTargetUnitId)}`}
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--teal-700)', flexShrink: 0 }}
            >
              All {selectedSnapshot.unit.totalVocabCount} Words →
            </Link>
          </div>
        </section>
      </div>

      {/* BAND 3 — Full-Width 2-Column Skill Gym (6 cols) + Coaching & 5-Skill Mastery (6 cols) */}
      <div className="today-band-3" data-tour="today-practice-retries">
        {/* Left Card: SpeakUp Skill Gym */}
        <section className="mualim-card today-gym-card">
          <div className="today-gym-head">
            <SpeakUpCoachAvatar variant="gym" size={60} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                className="kpi-eyebrow"
                style={{ color: 'var(--teal-700)' }}
              >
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
              <Dumbbell size={15} aria-hidden="true" />
              <span>Grammar Puzzle Deck</span>
            </Link>
            <Link
              href={`/practice/writing-grammar?unit=${encodeURIComponent(practiceTargetUnitId)}#writing`}
              className="btn btn-secondary btn-sm"
            >
              <PenLine size={15} aria-hidden="true" />
              <span>Guided Writing Pad</span>
            </Link>
            <Link
              href={`/practice/listening?unit=${encodeURIComponent(practiceTargetUnitId)}`}
              className="btn btn-secondary btn-sm"
            >
              <Headphones size={15} aria-hidden="true" />
              <span>Ear-First Listening Quests</span>
            </Link>
          </div>
        </section>

        {/* Right Card: Coaching Retries & 5-Skill Mastery */}
        <section className="mualim-card today-pulse-card">
          <div className="today-pulse-head">
            <SpeakUpCoachAvatar variant="celebrating" size={60} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="today-pulse-eyebrow-row">
                <span
                  className="kpi-eyebrow"
                  style={{ color: 'var(--teal-700)' }}
                >
                  Feedback &amp; Readiness
                </span>
                <span className="badge badge-amber mono">
                  {displayedFluencyXp.toLocaleString()} XP
                </span>
              </div>
              <h2 className="card-title" style={{ marginTop: '2px' }}>
                Coaching &amp; 5-Skill Mastery
              </h2>
              <p className="today-gym-sub">{data.retriesSummary}</p>
            </div>
          </div>

          <div
            className="today-pulse-skill-grid"
            aria-label="Five English competency scores"
          >
            {data.competencies.map((item) => {
              const clampedScore = Math.min(100, Math.max(0, item.score));
              const tone = getProgressTone(clampedScore);
              const { shortLabel, Icon } = getShortCompetencyMeta(item.name);
              return (
                <div key={item.name} className="today-pulse-skill-tile">
                  <div className="today-pulse-skill-top">
                    <span className="today-pulse-skill-label">
                      <Icon size={12} aria-hidden="true" />
                      <span>{shortLabel}</span>
                    </span>
                    <strong
                      className="mono today-pulse-skill-pct"
                      style={{ color: tone.textHex }}
                    >
                      {clampedScore}%
                    </strong>
                  </div>
                  <div
                    className="progress-track today-pulse-micro-track"
                    role="progressbar"
                    aria-label={`${item.name} mastery`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={clampedScore}
                  >
                    <div
                      className={tone.fillClass}
                      style={{ width: tone.barWidthCss }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="today-pulse-actions">
            <Link
              href={retriesHref}
              className={`btn ${
                data.pendingRetriesCount > 0 ? 'btn-primary' : 'btn-secondary'
              } btn-sm`}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Practice Retries ({data.pendingRetriesCount})</span>
            </Link>

            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={openAnalyticsSheet}
            >
              <Activity size={15} aria-hidden="true" />
              <span>5-Skill Breakdown</span>
            </button>
          </div>
        </section>
      </div>

      {/* Accessible 5-Skill Mastery & Stage Readiness Slide-Over Sheet */}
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
                  5-Skill Mastery &amp; Stage Map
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
                  style={{ minWidth: '38px', minHeight: '38px', padding: '6px' }}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="today-analytics-body">
              <div className="pulse-drawer-stack">
                <StageProgressBar stages={data.stages} />
                <CompetenciesCard competencies={data.competencies} />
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
