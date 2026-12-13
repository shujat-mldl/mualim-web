'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Dumbbell,
  Flame,
  Layers,
  List,
  Lock,
  Mic,
  Minus,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { AssignmentsRetriesCard } from '@/components/features/dashboard/AssignmentsRetriesCard';
import { CompetenciesCard } from '@/components/features/dashboard/CompetenciesCard';
import { HeroLessonCard } from '@/components/features/dashboard/HeroLessonCard';
import { SpeakingGoalRing } from '@/components/features/dashboard/SpeakingGoalRing';
import { StageProgressBar } from '@/components/features/dashboard/StageProgressBar';
import { WeeklySpeakingChart } from '@/components/features/dashboard/WeeklySpeakingChart';
import { PlacementInviteBanner } from '@/components/features/placement/PlacementInviteBanner';
import {
  SpeakUpCoachAvatar,
  type SpeakUpCoachVariant,
} from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  subscribeFluencyXpUpdate,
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
  getSpeakingRatioPct,
  type ConstellationBranchId,
  type ConstellationDashboardViewModel,
  type ConstellationNodeVisualKind,
} from '@/types/domain';
import {
  buildConstellationGraph,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type ConstellationNode,
} from './constellation-builder';

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

const MIN_SCALE = 0.52;
const MAX_SCALE = 1.45;

function getCoachVariant(
  kind: ConstellationNodeVisualKind
): SpeakUpCoachVariant | null {
  switch (kind) {
    case 'hub':
    case 'coach':
    case 'speed_natural':
      return 'natural';
    case 'speed_calm':
      return 'calm';
    case 'speed_fast':
      return 'fast';
    case 'gym_hub':
      return 'gym';
    default:
      return null;
  }
}

function getDefaultScaleForWidth(width: number): number {
  if (width >= 1220) return 0.72;
  if (width >= 900) return 0.65;
  return 0.56;
}

function renderNodeArtwork(
  node: ConstellationNode,
  size: number,
  isNodeSpeaking: boolean
) {
  const coachVariant = getCoachVariant(node.visualKind);
  if (coachVariant) {
    return (
      <SpeakUpCoachAvatar
        variant={
          node.statusTone === 'completed' && node.visualKind === 'hub'
            ? 'celebrating'
            : coachVariant
        }
        isSpeaking={isNodeSpeaking}
        size={size}
      />
    );
  }

  const iconSize = Math.round(size * 0.46);
  const locked = node.statusTone === 'locked';

  if (locked) {
    return (
      <span className="c-node-emblem is-locked" aria-hidden="true">
        <Lock size={iconSize} />
      </span>
    );
  }

  switch (node.visualKind) {
    case 'partner_lab':
      return (
        <span className="c-node-emblem tone-speaking" aria-hidden="true">
          <Mic size={iconSize} />
        </span>
      );
    case 'unit_hub':
      return (
        <span className="c-node-emblem tone-classroom" aria-hidden="true">
          <BookOpen size={iconSize} />
        </span>
      );
    case 'lesson':
      return (
        <span
          className={`c-node-emblem tone-classroom ${
            node.statusTone === 'completed' ? 'is-done' : ''
          }`}
          aria-hidden="true"
        >
          {node.statusTone === 'completed' ? (
            <CheckCircle2 size={iconSize} />
          ) : node.statusTone === 'active' ? (
            <Play size={iconSize} />
          ) : (
            <BookOpenCheck size={iconSize} />
          )}
        </span>
      );
    case 'vocab_hub':
      return (
        <span className="c-node-emblem tone-vocabulary" aria-hidden="true">
          <Layers size={iconSize} />
        </span>
      );
    case 'vocab_word':
      return (
        <span className="c-node-emblem tone-vocabulary" aria-hidden="true">
          <Volume2 size={iconSize} />
        </span>
      );
    case 'gym_grammar':
      return (
        <span className="c-node-emblem tone-gym" aria-hidden="true">
          <Dumbbell size={iconSize} />
        </span>
      );
    case 'gym_writing':
      return (
        <span className="c-node-emblem tone-gym" aria-hidden="true">
          <PenLine size={iconSize} />
        </span>
      );
    case 'world_map':
      return (
        <span className="c-node-emblem tone-mastery" aria-hidden="true">
          <Compass size={iconSize} />
        </span>
      );
    case 'retries':
      return (
        <span className="c-node-emblem tone-mastery" aria-hidden="true">
          <RotateCcw size={iconSize} />
        </span>
      );
    case 'pulse':
      return (
        <span className="c-node-emblem tone-mastery" aria-hidden="true">
          <Activity size={iconSize} />
        </span>
      );
    default:
      return (
        <span className="c-node-emblem tone-classroom" aria-hidden="true">
          <Target size={iconSize} />
        </span>
      );
  }
}

function getBranchLabel(branch: ConstellationBranchId): string {
  switch (branch) {
    case 'speaking':
      return 'Live AI Speaking Studio & Coach Speeds';
    case 'classroom':
      return 'Selected Unit Classroom & 5-Step Lessons';
    case 'vocabulary':
      return 'Unit Vocabulary & Pronunciation Constellation';
    case 'gym':
      return 'SpeakUp Skill Gym (Grammar & Guided Writing)';
    case 'mastery':
      return '20-Unit World Map, Retries & Live Pulse';
    default:
      return 'Campus Hub';
  }
}

interface ConstellationExplorerClientProps {
  data: ConstellationDashboardViewModel;
  initialViewMode?: 'map' | 'list';
}

export function ConstellationExplorerClient({
  data,
  initialViewMode = 'map',
}: ConstellationExplorerClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [selectedUnitId, setSelectedUnitId] = useState(data.selectedUnitId);
  const [viewMode, setViewMode] = useState<'map' | 'list'>(initialViewMode);
  const [activeNodeId, setActiveNodeId] = useState<string>('root-campus');
  const [pulseDrawerOpen, setPulseDrawerOpen] = useState(false);
  const [urduSupport, setUrduSupport] = useState(data.student.urduSupport);
  const [fluencyXp, setFluencyXp] = useState(data.student.fluencyXp);
  const [lockedShakeId, setLockedShakeId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pulseCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const [camera, setCamera] = useState({
    panX: -140,
    panY: -220,
    scale: 0.78,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [hasMeasuredStage, setHasMeasuredStage] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    () => SERVER_TTS_SNAPSHOT
  );

  // Clean up speech synthesis / Orpheus playback on unmount
  useEffect(() => {
    return () => {
      stopSpeechPlayback();
    };
  }, []);

  // Live Urdu support event bus sync from Floating HUD
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Live Fluency XP sync
  useEffect(() => {
    return subscribeFluencyXpUpdate((detail) => {
      setFluencyXp((current) => {
        if (typeof detail.newTotalXp === 'number') {
          return Math.max(0, detail.newTotalXp);
        }
        if (typeof detail.delta === 'number') {
          return Math.max(0, current + detail.delta);
        }
        return current;
      });
    });
  }, []);

  const selectedSnapshot = useMemo(() => {
    return (
      data.unitSnapshots.find((snap) => snap.unit.id === selectedUnitId) ??
      data.unitSnapshots[0]!
    );
  }, [data.unitSnapshots, selectedUnitId]);

  const liveStudent = useMemo(
    () => ({
      ...data.student,
      fluencyXp,
      urduSupport,
    }),
    [data.student, fluencyXp, urduSupport]
  );

  const graph = useMemo(
    () =>
      buildConstellationGraph({
        student: liveStudent,
        snapshot: selectedSnapshot,
        recommendedLesson: data.recommendedLesson,
        pendingRetriesCount: data.pendingRetriesCount,
        retriesSummary: data.retriesSummary,
        latestFeedbackSessionId: data.latestFeedbackSessionId,
        warmUpTopics: data.warmUpTopics,
        overallProgressPct: data.overallProgressPct,
      }),
    [
      liveStudent,
      selectedSnapshot,
      data.recommendedLesson,
      data.pendingRetriesCount,
      data.retriesSummary,
      data.latestFeedbackSessionId,
      data.warmUpTopics,
      data.overallProgressPct,
    ]
  );

  const nodeMap = useMemo(() => {
    const map = new Map<string, ConstellationNode>();
    for (const node of graph.nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [graph.nodes]);

  const activeNode =
    nodeMap.get(activeNodeId) ?? nodeMap.get('root-campus') ?? graph.nodes[0]!;

  const syncUrlParams = useCallback(
    (nextUnitId: string, nextView: 'map' | 'list') => {
      const params = new URLSearchParams();
      if (nextUnitId !== data.student.activeUnitId) {
        params.set('unit', nextUnitId);
      }
      if (nextView === 'list') {
        params.set('view', 'list');
      }
      const query = params.toString();
      router.replace(query ? `/dashboard?${query}` : '/dashboard', {
        scroll: false,
      });
    },
    [data.student.activeUnitId, router]
  );

  const centerOnNode = useCallback(
    (node: ConstellationNode, nextScale?: number) => {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      setCamera((prev) => {
        const scale =
          typeof nextScale === 'number'
            ? Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale))
            : prev.scale;
        const targetX = rect.width * 0.5 - node.x * scale;
        const targetY = rect.height * 0.44 - node.y * scale;
        return {
          panX: targetX,
          panY: targetY,
          scale,
        };
      });
    },
    []
  );

  // Measure viewport & smoothly center initial node once mounted or switching back to map mode
  useEffect(() => {
    if (viewMode !== 'map') return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const frame = window.requestAnimationFrame(() => {
      const rect = stageEl.getBoundingClientRect();
      const initialScale = getDefaultScaleForWidth(rect.width);
      centerOnNode(activeNode, hasMeasuredStage ? undefined : initialScale);
      setHasMeasuredStage(true);
    });

    return () => window.cancelAnimationFrame(frame);
    // Intentionally center when viewMode enters 'map' or activeNode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, activeNode.id, selectedUnitId]);

  // Re-center gently on window resize
  useEffect(() => {
    if (viewMode !== 'map') return;
    function handleResize() {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      centerOnNode(activeNode, getDefaultScaleForWidth(rect.width));
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeNode, centerOnNode, viewMode]);

  // Smooth wheel zoom centered around the pointer cursor
  useEffect(() => {
    if (viewMode !== 'map') return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    function handleWheel(event: WheelEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          '.constellation-dock, .constellation-toolbar, .constellation-placement-slot, .constellation-pulse-sheet'
        )
      ) {
        return;
      }
      event.preventDefault();
      const rect = stageEl!.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const zoomFactor = event.deltaY < 0 ? 1.09 : 0.91;

      setCamera((prev) => {
        const nextScale = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, prev.scale * zoomFactor)
        );
        if (Math.abs(nextScale - prev.scale) < 0.001) return prev;
        const worldX = (pointerX - prev.panX) / prev.scale;
        const worldY = (pointerY - prev.panY) / prev.scale;
        return {
          scale: nextScale,
          panX: pointerX - worldX * nextScale,
          panY: pointerY - worldY * nextScale,
        };
      });
    }

    stageEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => stageEl.removeEventListener('wheel', handleWheel);
  }, [viewMode]);

  // Live Pulse Drawer accessibility: Escape close + focus management
  useEffect(() => {
    if (!pulseDrawerOpen) return;
    pulseCloseBtnRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPulseDrawerOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [pulseDrawerOpen]);

  const handleUnitChange = useCallback(
    (nextUnitId: string) => {
      setSelectedUnitId(nextUnitId);
      setActiveNodeId('unit-hub');
      syncUrlParams(nextUnitId, viewMode);
    },
    [syncUrlParams, viewMode]
  );

  const handleViewModeChange = useCallback(
    (nextView: 'map' | 'list') => {
      setViewMode(nextView);
      syncUrlParams(selectedUnitId, nextView);
    },
    [selectedUnitId, syncUrlParams]
  );

  const handleResetView = useCallback(() => {
    const rootNode = nodeMap.get('root-campus') ?? graph.nodes[0];
    if (!rootNode) return;
    setActiveNodeId(rootNode.id);
    const width = stageRef.current?.getBoundingClientRect().width ?? 1280;
    centerOnNode(rootNode, getDefaultScaleForWidth(width));
  }, [centerOnNode, graph.nodes, nodeMap]);

  const handleZoomBy = useCallback((delta: number) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.42;

    setCamera((prev) => {
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, Number((prev.scale + delta).toFixed(2)))
      );
      const worldX = (cx - prev.panX) / prev.scale;
      const worldY = (cy - prev.panY) / prev.scale;
      return {
        scale: nextScale,
        panX: cx - worldX * nextScale,
        panY: cy - worldY * nextScale,
      };
    });
  }, []);

  const triggerLockedNotice = useCallback(
    (node: ConstellationNode) => {
      setLockedShakeId(node.id);
      window.setTimeout(() => {
        setLockedShakeId((curr) => (curr === node.id ? null : curr));
      }, 420);
      showToast(
        `Unit ${selectedSnapshot.unit.orderIndex} unlocks automatically once you finish earlier units in sequence.`,
        'warn'
      );
    },
    [selectedSnapshot.unit.orderIndex, showToast]
  );

  const activateNode = useCallback(
    (node: ConstellationNode) => {
      if (node.actionKind === 'locked') {
        triggerLockedNotice(node);
        return;
      }
      if (node.actionKind === 'open_pulse_drawer') {
        setPulseDrawerOpen(true);
        return;
      }
      if (node.href) {
        router.push(node.href);
      }
    },
    [router, triggerLockedNotice]
  );

  const handleNodeClick = useCallback(
    (node: ConstellationNode) => {
      if (dragRef.current.moved) return;
      if (activeNode.id === node.id) {
        activateNode(node);
      } else {
        setActiveNodeId(node.id);
      }
    },
    [activateNode, activeNode.id]
  );

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          '.constellation-dock, .constellation-toolbar, .constellation-zoom-controls, .constellation-placement-slot, .constellation-pulse-sheet, select, a'
        )
      ) {
        return;
      }

      dragRef.current = {
        active: true,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startPanX: camera.panX,
        startPanY: camera.panY,
        moved: false,
      };
    },
    [camera.panX, camera.panY]
  );

  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        setIsDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events.
        }
      }

      if (drag.moved) {
        setCamera((prev) => ({
          ...prev,
          panX: drag.startPanX + dx,
          panY: drag.startPanY + dy,
        }));
      }
    },
    []
  );

  const handleStagePointerEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) return;

      const didMove = drag.moved;
      drag.active = false;
      setIsDragging(false);

      if (didMove) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Ignore release errors.
        }
        // Reset moved flag after click dispatch cycle
        window.setTimeout(() => {
          dragRef.current.moved = false;
        }, 0);
      }
    },
    []
  );

  const handleToggleTtsPreview = useCallback(
    (text: string, rate = 1.0) => {
      if (
        ttsSnapshot.phase !== 'idle' &&
        ttsSnapshot.activeText === text.trim()
      ) {
        stopSpeechPlayback();
        return;
      }
      const started = speakEnglishText(text, rate);
      if (!started) {
        showToast(
          'Audio preview is unavailable on this browser right now.',
          'warn'
        );
      }
    },
    [showToast, ttsSnapshot.activeText, ttsSnapshot.phase]
  );

  const activeNodeIsSpeaking = Boolean(
    activeNode.ttsPreviewText &&
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === activeNode.ttsPreviewText.trim()
  );

  const ratioPct = getSpeakingRatioPct(
    liveStudent.speakingTodayMin,
    liveStudent.writingTodayMin,
    liveStudent.listeningTodayMin
  );

  const connectedNodes = useMemo(() => {
    return activeNode.connectedIds
      .map((id) => nodeMap.get(id))
      .filter((n): n is ConstellationNode => Boolean(n));
  }, [activeNode.connectedIds, nodeMap]);

  const branchGroupsForList = useMemo(() => {
    const order: ConstellationBranchId[] = [
      'speaking',
      'classroom',
      'vocabulary',
      'gym',
      'mastery',
    ];
    return order.map((branch) => ({
      branch,
      heading: getBranchLabel(branch),
      nodes: graph.nodes.filter((n) => n.branch === branch),
    }));
  }, [graph.nodes]);

  const unitGroupsByStage = useMemo(() => {
    const stageOrder = [
      'Foundation',
      'Developing',
      'Intermediate',
      'Advanced',
    ] as const;
    return stageOrder
      .map((stage) => ({
        stage,
        items: data.unitSnapshots.filter((snap) => snap.unit.stage === stage),
      }))
      .filter((group) => group.items.length > 0);
  }, [data.unitSnapshots]);

  const unitToolbar = (
    <div
      className={`constellation-toolbar ${viewMode === 'list' ? 'is-list-mode' : ''}`}
    >
      <div className="constellation-status-strip">
        <h2 className="sr-only">Today’s Speaking Goal</h2>
        <span className="constellation-stage-pill">
          <Sparkles size={13} aria-hidden="true" />
          <span>{liveStudent.currentStage} Stage</span>
        </span>
        <span className="constellation-streak-pill mono">
          <Flame size={13} aria-hidden="true" />
          <span>{liveStudent.streakDays}d</span>
        </span>
        <button
          type="button"
          className="constellation-goal-pill"
          onClick={() => setPulseDrawerOpen(true)}
          title="Open Today’s Speaking Goal, Competencies & Weekly Chart"
        >
          <Activity size={13} aria-hidden="true" />
          <span className="mono">
            {liveStudent.speakingTodayMin}/{liveStudent.dailySpeakingGoalMin}m
          </span>
          <span className="constellation-goal-label">Pulse</span>
        </button>
      </div>

      <div className="constellation-toolbar-controls">
        <label className="constellation-unit-picker">
          <span className="sr-only">Explore unit constellation</span>
          <select
            aria-label="Explore unit constellation"
            value={selectedUnitId}
            onChange={(event) => handleUnitChange(event.target.value)}
            className="constellation-unit-select"
          >
            {unitGroupsByStage.map((group) => (
              <optgroup key={group.stage} label={`${group.stage} Stage`}>
                {group.items.map((snap) => {
                  const lockPrefix =
                    snap.unit.status === 'locked'
                      ? '🔒 '
                      : snap.unit.status === 'completed'
                        ? '✓ '
                        : snap.unit.status === 'active'
                          ? '● '
                          : '';
                  return (
                    <option key={snap.unit.id} value={snap.unit.id}>
                      {`${lockPrefix}Unit ${snap.unit.orderIndex}: ${snap.unit.title}`}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
        </label>

        <div
          className="constellation-view-toggle"
          role="group"
          aria-label="Campus view mode"
        >
          <button
            type="button"
            className={`constellation-view-btn ${viewMode === 'map' ? 'active' : ''}`}
            aria-pressed={viewMode === 'map'}
            onClick={() => handleViewModeChange('map')}
          >
            <Compass size={14} aria-hidden="true" />
            <span>Constellation Map</span>
          </button>
          <button
            type="button"
            className={`constellation-view-btn ${viewMode === 'list' ? 'active' : ''}`}
            aria-pressed={viewMode === 'list'}
            onClick={() => handleViewModeChange('list')}
          >
            <List size={14} aria-hidden="true" />
            <span>Focus List</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {viewMode === 'map' ? (
        <div
          ref={stageRef}
          className={`constellation-stage ${isDragging ? 'is-dragging' : ''}`}
          data-branch={activeNode.branch}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerEnd}
          onPointerCancel={handleStagePointerEnd}
        >
          <h1 className="sr-only">
            {liveStudent.firstName}&apos;s SpeakUp Campus — Interactive
            Constellation
          </h1>

          {/* Top Floating Controls: Stage Status + Unit 1..20 Switcher + Map/List Toggle */}
          {unitToolbar}

          {/* Optional First-Login 3-Minute Spoken Placement Invite */}
          {data.showPlacementInvite ? (
            <div className="constellation-placement-slot">
              <PlacementInviteBanner initialVisible={true} />
            </div>
          ) : null}

          {/* Interactive 2000×1500 Spider-Web World */}
          <div
            className={`constellation-world ${isDragging ? 'no-transition' : ''}`}
            style={{
              width: `${WORLD_WIDTH}px`,
              height: `${WORLD_HEIGHT}px`,
              transform: `translate3d(${camera.panX.toFixed(1)}px, ${camera.panY.toFixed(1)}px, 0) scale(${camera.scale.toFixed(3)})`,
            }}
          >
            <svg
              className="web-svg"
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              aria-hidden="true"
            >
              {/* Decorative outer spider-web filaments */}
              {graph.filaments.map((fil) => (
                <line
                  key={fil.id}
                  x1={fil.x1}
                  y1={fil.y1}
                  x2={fil.x2}
                  y2={fil.y2}
                  className="web-filament"
                />
              ))}

              {/* Connecting spider-web edges */}
              {graph.edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;
                const isEdgeActive =
                  edge.from === activeNode.id || edge.to === activeNode.id;

                return (
                  <line
                    key={edge.id}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    className={`web-edge branch-${edge.branch} ${
                      isEdgeActive ? 'web-edge-active' : ''
                    }`}
                  />
                );
              })}
            </svg>

            {/* Interactive Semantic Node Buttons */}
            {graph.nodes.map((node) => {
              const isActive = node.id === activeNode.id;
              const isConnected = activeNode.connectedIds.includes(node.id);
              const isLocked = node.statusTone === 'locked';
              const isSpeakingHere = Boolean(
                node.ttsPreviewText &&
                  ttsSnapshot.phase !== 'idle' &&
                  ttsSnapshot.activeText === node.ttsPreviewText.trim()
              );

              const artworkSize =
                node.tier === 'root' ? 68 : node.tier === 'branch' ? 50 : 42;

              return (
                <button
                  key={node.id}
                  type="button"
                  data-node-id={node.id}
                  data-branch={node.branch}
                  aria-pressed={isActive}
                  aria-label={`${node.badge}: ${node.title}`}
                  onClick={() => handleNodeClick(node)}
                  className={[
                    'c-node',
                    `c-node-${node.tier}`,
                    `c-branch-${node.branch}`,
                    `c-status-${node.statusTone}`,
                    isActive ? 'c-node-active' : '',
                    isConnected ? 'c-node-connected' : '',
                    isLocked ? 'c-node-locked' : '',
                    lockedShakeId === node.id ? 'c-node-shake' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                  }}
                >
                  <div className="c-node-visual">
                    {renderNodeArtwork(node, artworkSize, isSpeakingHere)}
                    <span
                      className={`c-node-status-dot tone-${node.statusTone}`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="c-node-copy">
                    <span className="c-node-badge">{node.badge}</span>
                    <span className="c-node-title">{node.title}</span>
                    {node.ipa ? (
                      <span className="c-node-ipa mono">{node.ipa}</span>
                    ) : null}
                    {urduSupport && node.urduSubtitle && node.tier !== 'leaf' ? (
                      <span
                        className="c-node-urdu"
                        lang="ur"
                        dir="rtl"
                      >
                        <bdi>{node.urduSubtitle}</bdi>
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Floating Zoom & Live Pulse Controls (Bottom-Right) */}
          <div
            className="constellation-zoom-controls"
            role="group"
            aria-label="Canvas zoom and pulse controls"
          >
            <button
              type="button"
              className="constellation-ctrl-btn"
              onClick={() => handleZoomBy(0.14)}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="constellation-ctrl-btn"
              onClick={() => handleZoomBy(-0.14)}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="constellation-ctrl-btn"
              onClick={handleResetView}
              aria-label="Reset campus view"
              title="Reset campus view"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="constellation-ctrl-btn is-pulse"
              onClick={() => setPulseDrawerOpen(true)}
              aria-label="Open Today’s Pulse analytics"
              title="Today’s Pulse analytics"
            >
              <BarChart3 size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Frosted Bottom Preview Dock */}
          <section
            className="constellation-dock"
            role="region"
            aria-label="Selected node preview"
          >
            <div className="constellation-dock-main">
              <div className="constellation-dock-art">
                {renderNodeArtwork(activeNode, 60, activeNodeIsSpeaking)}
              </div>

              <div className="constellation-dock-body">
                <div className="constellation-dock-badges">
                  <span
                    className={`c-dock-pill branch-${activeNode.branch}`}
                  >
                    {activeNode.badge}
                  </span>
                  {activeNode.ipa ? (
                    <span className="c-dock-pill mono">{activeNode.ipa}</span>
                  ) : null}
                  {activeNode.metaPills.map((pill) => (
                    <span key={pill} className="c-dock-meta-pill">
                      {pill}
                    </span>
                  ))}
                </div>

                <div className="constellation-dock-title-row">
                  <h2 className="constellation-dock-title">
                    {activeNode.title}
                  </h2>
                </div>

                <p className="constellation-dock-summary">
                  {activeNode.summary}
                </p>

                {urduSupport && activeNode.urduSubtitle ? (
                  <UrduGloss
                    text={activeNode.urduSubtitle}
                    className="constellation-dock-urdu"
                  />
                ) : null}

                {connectedNodes.length > 0 ? (
                  <div className="constellation-dock-connected">
                    <span className="constellation-connected-label">
                      Connected:
                    </span>
                    <div className="constellation-connected-pills">
                      {connectedNodes.map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          className="constellation-jump-pill"
                          onClick={() => setActiveNodeId(conn.id)}
                        >
                          {conn.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="constellation-dock-actions">
                {activeNode.ttsPreviewText ? (
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      activeNodeIsSpeaking
                        ? 'btn-outline-teal'
                        : 'btn-secondary'
                    }`}
                    onClick={() =>
                      handleToggleTtsPreview(
                        activeNode.ttsPreviewText!,
                        activeNode.ttsRate ?? 1.0
                      )
                    }
                  >
                    {activeNodeIsSpeaking ? (
                      <>
                        <Square size={14} aria-hidden="true" />
                        <span>Stop Audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 size={14} aria-hidden="true" />
                        <span>Hear Sample</span>
                      </>
                    )}
                  </button>
                ) : null}

                {activeNode.actionKind === 'locked' ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled
                  >
                    <Lock size={14} aria-hidden="true" />
                    <span>{activeNode.ctaLabel}</span>
                  </button>
                ) : activeNode.actionKind === 'open_pulse_drawer' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setPulseDrawerOpen(true)}
                  >
                    <BarChart3 size={16} aria-hidden="true" />
                    <span>{activeNode.ctaLabel}</span>
                  </button>
                ) : activeNode.href ? (
                  <Link href={activeNode.href} className="btn btn-primary">
                    <span>{activeNode.ctaLabel}</span>
                  </Link>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Accessible Focus List Mode (?view=list) */
        <div className="constellation-list-shell">
          <div className="constellation-list-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '4px' }}>
                {liveStudent.currentStage} Stage · {liveStudent.cohortLabel} ·{' '}
                {liveStudent.schoolName}
              </div>
              <h1 style={{ fontSize: '24px', fontWeight: 800 }}>
                Assalam-o-Alaikum, {liveStudent.firstName}
              </h1>
            </div>
          </div>

          {unitToolbar}

          {data.showPlacementInvite ? (
            <PlacementInviteBanner initialVisible={true} />
          ) : null}

          <div className="grid-12" style={{ marginBottom: '22px' }}>
            <HeroLessonCard lesson={data.recommendedLesson} />
            <SpeakingGoalRing
              speakingTodayMin={liveStudent.speakingTodayMin}
              speakingTargetMin={liveStudent.dailySpeakingGoalMin}
              activeSpeakingRatioPct={ratioPct}
            />
          </div>

          <StageProgressBar stages={data.stages} />

          <div className="constellation-list-branches">
            {branchGroupsForList.map((group) => (
              <section key={group.branch} className="mualim-card">
                <div className="card-header">
                  <div>
                    <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                      Unit {selectedSnapshot.unit.orderIndex} ·{' '}
                      {selectedSnapshot.unit.stage}
                    </div>
                    <h2 className="card-title">{group.heading}</h2>
                  </div>
                </div>

                <div className="constellation-list-node-grid">
                  {group.nodes.map((node) => {
                    const isSpeakingHere = Boolean(
                      node.ttsPreviewText &&
                        ttsSnapshot.phase !== 'idle' &&
                        ttsSnapshot.activeText === node.ttsPreviewText.trim()
                    );
                    return (
                      <article
                        key={node.id}
                        className={`constellation-list-item ${
                          node.statusTone === 'locked' ? 'is-locked' : ''
                        }`}
                      >
                        <div className="constellation-list-item-top">
                          <div className="constellation-list-item-art">
                            {renderNodeArtwork(node, 44, isSpeakingHere)}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <span className="badge badge-teal">
                              {node.badge}
                            </span>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: '15px',
                                marginTop: '4px',
                                color: 'var(--ink-900)',
                              }}
                            >
                              {node.title}
                              {node.ipa ? (
                                <span
                                  className="mono"
                                  style={{
                                    marginLeft: '8px',
                                    fontSize: '12px',
                                    color: 'var(--ink-500)',
                                    fontWeight: 500,
                                  }}
                                >
                                  {node.ipa}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <p
                          style={{
                            fontSize: '13.5px',
                            color: 'var(--ink-700)',
                            lineHeight: 1.5,
                          }}
                        >
                          {node.summary}
                        </p>

                        {urduSupport && node.urduSubtitle ? (
                          <UrduGloss text={node.urduSubtitle} />
                        ) : null}

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap',
                            marginTop: 'auto',
                            paddingTop: '6px',
                          }}
                        >
                          {node.ttsPreviewText ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                handleToggleTtsPreview(
                                  node.ttsPreviewText!,
                                  node.ttsRate ?? 1.0
                                )
                              }
                            >
                              {isSpeakingHere ? (
                                <>
                                  <Square size={13} aria-hidden="true" />
                                  <span>Stop Audio</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 size={13} aria-hidden="true" />
                                  <span>Hear Sample</span>
                                </>
                              )}
                            </button>
                          ) : null}

                          {node.actionKind === 'locked' ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled
                            >
                              <Lock size={13} aria-hidden="true" />
                              <span>{node.ctaLabel}</span>
                            </button>
                          ) : node.actionKind === 'open_pulse_drawer' ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setPulseDrawerOpen(true)}
                            >
                              <span>{node.ctaLabel}</span>
                            </button>
                          ) : node.href ? (
                            <Link
                              href={node.href}
                              className="btn btn-primary btn-sm"
                            >
                              <span>{node.ctaLabel}</span>
                            </Link>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="grid-12" style={{ marginTop: '22px' }}>
            <CompetenciesCard competencies={data.competencies} />
            <WeeklySpeakingChart
              data={data.weeklySpeaking}
              goalMinutes={liveStudent.dailySpeakingGoalMin}
            />
          </div>

          <div className="grid-12" style={{ marginTop: '22px' }}>
            <AssignmentsRetriesCard
              assignments={data.assignments}
              retriesSummary={data.retriesSummary}
              pendingRetriesCount={data.pendingRetriesCount}
              latestFeedbackSessionId={data.latestFeedbackSessionId}
            />
          </div>
        </div>
      )}

      {/* Live Pulse Analytics Slide-Over Drawer */}
      {pulseDrawerOpen ? (
        <div
          className="constellation-pulse-backdrop"
          onClick={() => setPulseDrawerOpen(false)}
          role="presentation"
        >
          <aside
            className="constellation-pulse-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pulse-drawer-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="constellation-pulse-header">
              <div>
                <div className="kpi-eyebrow">Live Campus Analytics</div>
                <h2
                  id="pulse-drawer-title"
                  style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}
                >
                  {liveStudent.firstName}&apos;s Speaking Pulse &amp; Mastery
                </h2>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Link
                  href="/progress"
                  className="btn btn-outline-teal btn-sm"
                  onClick={() => setPulseDrawerOpen(false)}
                >
                  <span>Full Progress</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <button
                  ref={pulseCloseBtnRef}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPulseDrawerOpen(false)}
                  aria-label="Close Live Pulse drawer"
                  style={{ padding: '6px', minWidth: '36px', minHeight: '36px' }}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="constellation-pulse-body">
              <div className="pulse-drawer-stack">
                <SpeakingGoalRing
                  speakingTodayMin={liveStudent.speakingTodayMin}
                  speakingTargetMin={liveStudent.dailySpeakingGoalMin}
                  activeSpeakingRatioPct={ratioPct}
                />
                <StageProgressBar stages={data.stages} />
                <CompetenciesCard competencies={data.competencies} />
                <WeeklySpeakingChart
                  data={data.weeklySpeaking}
                  goalMinutes={liveStudent.dailySpeakingGoalMin}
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
    </>
  );
}
