'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Award,
  BookCheck,
  BookOpen,
  Briefcase,
  Calendar,
  Download,
  Flame,
  GraduationCap,
  Lightbulb,
  Mic,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { buildTeacherCohortCsv } from '@/lib/teacher/analytics';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  ProficiencyStage,
  TeacherCohortStudentRow,
  TeacherDashboardViewModel,
} from '@/types/domain';

export type StageFilter = 'ALL' | ProficiencyStage;
export type ActivityFilter = 'all' | 'needs_attention';
export type SortOption =
  | 'speaking_7d'
  | 'speaking_total'
  | 'lessons_mastered'
  | 'avg_score'
  | 'streak'
  | 'name_asc';

const VALID_SORT_OPTIONS: readonly SortOption[] = [
  'speaking_7d',
  'speaking_total',
  'lessons_mastered',
  'avg_score',
  'streak',
  'name_asc',
];

const STAGE_FILTERS: readonly StageFilter[] = [
  'ALL',
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

function getStageBadgeClass(stage: ProficiencyStage): string {
  if (stage === 'Advanced') return 'badge-emerald';
  if (stage === 'Intermediate') return 'badge-teal';
  if (stage === 'Developing') return 'badge-amber';
  return 'badge-neutral';
}

function getScoreToneClass(score: number | null): string {
  if (score === null) return 'teacher-tone-muted';
  const hex = getProgressTone(score).textHex.toUpperCase();
  if (hex === '#14532D' || hex === '#065F46' || hex === '#047857') {
    return 'teacher-tone-emerald';
  }
  if (hex === '#15803D' || hex === '#0F766E') {
    return 'teacher-tone-teal';
  }
  if (hex === '#92400E' || hex === '#B45309') {
    return 'teacher-tone-amber';
  }
  return 'teacher-tone-crimson';
}

function getWidthStepClass(pct: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(pct / 5) * 5));
  return `teacher-bar-w-${clamped}`;
}

function sortStudentRows(
  rows: readonly TeacherCohortStudentRow[],
  sortBy: SortOption
): TeacherCohortStudentRow[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'speaking_7d':
        return (
          b.verifiedSpeakingMin7d - a.verifiedSpeakingMin7d ||
          b.verifiedSpeakingMinTotal - a.verifiedSpeakingMinTotal ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'speaking_total':
        return (
          b.verifiedSpeakingMinTotal - a.verifiedSpeakingMinTotal ||
          b.verifiedSpeakingMin7d - a.verifiedSpeakingMin7d ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'lessons_mastered':
        return (
          b.lessonsMasteredCount - a.lessonsMasteredCount ||
          b.lessonsInProgressCount - a.lessonsInProgressCount ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'avg_score':
        return (
          (b.avgSpeakingScore ?? -1) - (a.avgSpeakingScore ?? -1) ||
          b.completedSessionsCount - a.completedSessionsCount ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'streak':
        return (
          b.streakDays - a.streakDays ||
          b.verifiedSpeakingMin7d - a.verifiedSpeakingMin7d ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'name_asc':
        return a.fullName.localeCompare(b.fullName);
    }
  });
  return copy;
}

interface TeacherAnalyticsClientProps {
  data: TeacherDashboardViewModel;
  initialCohort?: string;
  initialStage?: StageFilter;
  initialActivityFilter?: ActivityFilter;
  initialSortBy?: SortOption;
}

export function TeacherAnalyticsClient({
  data,
  initialCohort = 'ALL',
  initialStage = 'ALL',
  initialActivityFilter = 'all',
  initialSortBy = 'speaking_7d',
}: TeacherAnalyticsClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCohort, setSelectedCohort] = useState<string>(initialCohort);
  const [selectedStage, setSelectedStage] = useState<StageFilter>(initialStage);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>(
    initialActivityFilter
  );
  const [sortBy, setSortBy] = useState<SortOption>(initialSortBy);

  // Sync cohort, stage, activity status, and sort on Browser Back/Forward
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const rawCohort = params.get('cohort');
      const nextCohort =
        rawCohort && data.cohorts.includes(rawCohort) ? rawCohort : 'ALL';
      const rawStage = params.get('stage');
      const nextStage: StageFilter = STAGE_FILTERS.includes(
        rawStage as StageFilter
      )
        ? (rawStage as StageFilter)
        : 'ALL';
      const nextStatus: ActivityFilter =
        params.get('status') === 'needs_attention' ? 'needs_attention' : 'all';
      const rawSort = params.get('sort');
      const nextSort: SortOption = VALID_SORT_OPTIONS.includes(
        rawSort as SortOption
      )
        ? (rawSort as SortOption)
        : 'speaking_7d';

      setSelectedCohort(nextCohort);
      setSelectedStage(nextStage);
      setActivityFilter(nextStatus);
      setSortBy(nextSort);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [data.cohorts]);

  function syncTeacherUrl(next: {
    cohort: string;
    stage: StageFilter;
    status: ActivityFilter;
    sort: SortOption;
  }) {
    const params = new URLSearchParams();
    if (next.cohort !== 'ALL') params.set('cohort', next.cohort);
    if (next.stage !== 'ALL') params.set('stage', next.stage);
    if (next.status !== 'all') params.set('status', next.status);
    if (next.sort !== 'speaking_7d') params.set('sort', next.sort);
    const query = params.toString();
    router.replace(query ? `/teacher?${query}` : '/teacher', {
      scroll: false,
    });
  }

  function handleCohortChange(nextCohort: string) {
    setSelectedCohort(nextCohort);
    syncTeacherUrl({
      cohort: nextCohort,
      stage: selectedStage,
      status: activityFilter,
      sort: sortBy,
    });
  }

  function handleStageChange(nextStage: StageFilter) {
    setSelectedStage(nextStage);
    syncTeacherUrl({
      cohort: selectedCohort,
      stage: nextStage,
      status: activityFilter,
      sort: sortBy,
    });
  }

  function handleActivityChange(nextStatus: ActivityFilter) {
    setActivityFilter(nextStatus);
    syncTeacherUrl({
      cohort: selectedCohort,
      stage: selectedStage,
      status: nextStatus,
      sort: sortBy,
    });
  }

  function handleSortChange(nextSort: SortOption) {
    setSortBy(nextSort);
    syncTeacherUrl({
      cohort: selectedCohort,
      stage: selectedStage,
      status: activityFilter,
      sort: nextSort,
    });
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCohort !== 'ALL' ||
    selectedStage !== 'ALL' ||
    activityFilter !== 'all';

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = data.students.filter((student) => {
      if (q && !student.fullName.toLowerCase().includes(q)) {
        return false;
      }
      if (selectedCohort !== 'ALL' && student.cohortLabel !== selectedCohort) {
        return false;
      }
      if (selectedStage !== 'ALL' && student.currentStage !== selectedStage) {
        return false;
      }
      if (activityFilter === 'needs_attention' && !student.isAtRiskInactive) {
        return false;
      }
      return true;
    });
    return sortStudentRows(matches, sortBy);
  }, [
    activityFilter,
    data.students,
    searchQuery,
    selectedCohort,
    selectedStage,
    sortBy,
  ]);

  function handleResetFilters() {
    setSearchQuery('');
    setSelectedCohort('ALL');
    setSelectedStage('ALL');
    setActivityFilter('all');
    setSortBy('speaking_7d');
    router.replace('/teacher', { scroll: false });
  }

  function handleExportCsv() {
    const csvContent = buildTeacherCohortCsv(data, filteredStudents, {
      includeCrossVerticalColumns: Boolean(data.crossVerticalCohortSummary),
    });
    const safeSchoolSlug =
      data.schoolCode.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
      'school';
    const fileName = `speakup-${safeSchoolSlug}-cohort-${data.generatedDatePkt}.csv`;

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);

    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(url);
    }

    showToast(
      `Exported ${filteredStudents.length} ${filteredStudents.length === 1 ? 'learner' : 'learners'} to ${fileName}`,
      'success'
    );
  }

  return (
    <>
      {/* Header Banner */}
      <section className="mualim-card teacher-header-banner">
        <div>
          <div className="teacher-header-badges">
            <span className="badge badge-teal">
              <GraduationCap size={13} aria-hidden="true" />
              <span>{data.viewerRoleLabel}</span>
            </span>
            {data.schoolCode ? (
              <span className="badge badge-neutral mono">
                {data.schoolCode}
              </span>
            ) : null}
            <span className="badge badge-neutral mono">
              <Calendar size={12} aria-hidden="true" />
              <span>PKT {data.generatedDatePkt}</span>
            </span>
            {data.isDevPreview ? (
              <span className="badge badge-amber">Local Lab Preview</span>
            ) : null}
          </div>

          <h1 className="teacher-header-title">
            {data.schoolName} — Cohort &amp; Lab Analytics
          </h1>
          <p className="teacher-header-subtitle">
            Read-only speaking fluency overview for{' '}
            <strong>{data.viewerName}</strong>. Student studio transcripts
            remain private while cohort progress and coaching themes guide class
            warm-ups.
          </p>
        </div>

        <div className="teacher-header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportCsv}
          >
            <Download size={16} aria-hidden="true" />
            <span>Export Cohort CSV</span>
          </button>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <div className="grid-12 teacher-kpi-grid">
        <div className="mualim-card col-3">
          <div className="teacher-kpi-head">
            <span className="kpi-eyebrow">Active Learners (7d PKT)</span>
            <Users
              size={16}
              className="teacher-icon-teal"
              aria-hidden="true"
            />
          </div>
          <div className="mono teacher-kpi-value">
            {data.kpis.activeStudents7d} / {data.kpis.totalStudents}
          </div>
          <div className="teacher-kpi-foot-split">
            <span className="teacher-kpi-note">
              {data.kpis.activeStudents7dPct}% active
            </span>
            {data.kpis.atRiskStudentsCount > 0 ? (
              <span className="badge badge-crimson">
                {data.kpis.atRiskStudentsCount} need attention
              </span>
            ) : (
              <span className="badge badge-emerald">All active</span>
            )}
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="teacher-kpi-head">
            <span className="kpi-eyebrow">Verified Lab Speaking</span>
            <Mic
              size={16}
              className="teacher-icon-teal"
              aria-hidden="true"
            />
          </div>
          <div className="mono teacher-kpi-value">
            {data.kpis.totalVerifiedSpeakingMin} min
          </div>
          <div className="teacher-kpi-note teacher-kpi-note-spaced">
            Avg{' '}
            <strong className="mono teacher-icon-teal">
              {data.kpis.avgSpeakingMinPerStudent} min
            </strong>{' '}
            / student
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="teacher-kpi-head">
            <span className="kpi-eyebrow">Lessons Mastered</span>
            <BookCheck
              size={16}
              className="teacher-icon-emerald"
              aria-hidden="true"
            />
          </div>
          <div className="mono teacher-kpi-value">
            {data.kpis.totalLessonsMastered}
          </div>
          <div className="teacher-kpi-note teacher-kpi-note-spaced">
            Completed 5-step lessons across cohort
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="teacher-kpi-head">
            <span className="kpi-eyebrow">Avg Speaking Rubric</span>
            <Award
              size={16}
              className="teacher-icon-teal"
              aria-hidden="true"
            />
          </div>
          <div
            className={`mono teacher-kpi-value ${getScoreToneClass(data.kpis.avgRubricScore)}`}
          >
            {data.kpis.avgRubricScore !== null
              ? `${data.kpis.avgRubricScore}%`
              : '—'}
          </div>
          <div className="teacher-kpi-note teacher-kpi-note-spaced">
            Mean across completed Studio evaluations
          </div>
        </div>
      </div>

      {/* Cross-Vertical Exam & Career Readiness Strip (Wave DEPTH-4, Gap T3) */}
      {data.crossVerticalCohortSummary ? (
        <section
          className="mualim-card cross-vertical-dossier-section"
          aria-label="Cross-Vertical Exam and Career Readiness"
        >
          <div className="teacher-roster-head">
            <div>
              <h2 className="teacher-roster-title">
                Cross-Vertical Exam &amp; Career Readiness
              </h2>
              <p className="teacher-roster-subtitle">
                Same-school read-only telemetry across IELTS, OET Healthcare,
                Career &amp; Interviews, and O-Level &amp; Board. Personal
                student story vaults remain strictly private.
              </p>
            </div>
            <span className="badge badge-neutral">
              <ShieldCheck size={12} aria-hidden="true" />
              <span>Story Vaults Private</span>
            </span>
          </div>

          <div className="cross-vertical-dossier-grid">
            <div className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <GraduationCap size={16} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    IELTS Cohort Avg Band
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVerticalCohortSummary.ieltsActiveStudents} active
                    learners
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-val mono">
                {data.crossVerticalCohortSummary.ieltsAvgBand !== null
                  ? `Band ${data.crossVerticalCohortSummary.ieltsAvgBand.toFixed(1)}`
                  : 'No Mocks Yet'}
              </div>
            </div>

            <div className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <Stethoscope size={16} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    OET Grade B+ Ready Learners
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVerticalCohortSummary.oetActiveStudents} active
                    learners
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-val mono">
                {data.crossVerticalCohortSummary.oetGradeBReadyCount} ready
              </div>
            </div>

            <div className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <Briefcase size={16} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    Career Hire-Bar Ready Learners
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVerticalCohortSummary.careerActiveStudents}{' '}
                    active learners
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-val mono">
                {data.crossVerticalCohortSummary.careerHireReadyCount} ready
              </div>
            </div>

            <div className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <BookOpen size={16} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    O-Level A* / Target Ready
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVerticalCohortSummary.olevelActiveStudents}{' '}
                    active learners
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-val mono">
                {data.crossVerticalCohortSummary.olevelAStarOrTargetReadyCount}{' '}
                ready
              </div>
            </div>
          </div>

          {data.crossVerticalCohortSummary.topErrorGenomeBottlenecks.length >
          0 ? (
            <div className="cross-vertical-bottlenecks-row">
              <span className="cross-vertical-dossier-kpi-label">
                Top Cohort Error-Genome Bottlenecks:
              </span>
              {data.crossVerticalCohortSummary.topErrorGenomeBottlenecks.map(
                (item) => (
                  <span
                    key={`${item.vertical}-${item.tag}`}
                    className="badge badge-amber mono"
                  >
                    {item.vertical} · {item.tag.replace(/^eg_(?:oet|car)_/i, '').replace(/_/g, ' ')} ({item.count})
                  </span>
                )
              )}
            </div>
          ) : null}

          {(data.crossVerticalCohortSummary.olevelGenomeBreakdown?.length ??
            0) > 0 ? (
            <div className="cross-vertical-bottlenecks-row">
              <span className="cross-vertical-dossier-kpi-label">
                O-Level 1123 &amp; Board Error-Genome Cohort Breakdown:
              </span>
              {data.crossVerticalCohortSummary.olevelGenomeBreakdown!.map(
                (item) => (
                  <span
                    key={item.genomeId}
                    className="badge badge-teal"
                  >
                    <span className="mono">{item.genomeId}</span>
                    <span>
                      · {item.title} ({item.affectedStudentsCount}{' '}
                      {item.affectedStudentsCount === 1
                        ? 'learner'
                        : 'learners'}
                      , {item.activeCount} active)
                    </span>
                    <span className="mono">
                      · {item.recommendedDossierId.toUpperCase()}
                    </span>
                  </span>
                )
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Interactive Filter & Search Bar */}
      <section className="mualim-card teacher-filter-card">
        <div className="teacher-filter-top-row">
          <div className="teacher-filter-inputs">
            <div className="teacher-search-wrap">
              <Search
                size={15}
                aria-hidden="true"
                className="teacher-search-icon"
              />
              <input
                type="search"
                className="form-input teacher-search-input"
                aria-label="Search students by name"
                placeholder="Search student name..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>

            <select
              aria-label="Filter by cohort"
              className="form-select teacher-cohort-select"
              value={selectedCohort}
              onChange={(event) => handleCohortChange(event.target.value)}
            >
              <option value="ALL">All Cohorts</option>
              {data.cohorts.map((cohort) => (
                <option key={cohort} value={cohort}>
                  {cohort}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort students"
              className="form-select teacher-sort-select"
              value={sortBy}
              onChange={(event) =>
                handleSortChange(event.target.value as SortOption)
              }
            >
              <option value="speaking_7d">Sort: 7d Speaking Time</option>
              <option value="speaking_total">Sort: Total Speaking Time</option>
              <option value="lessons_mastered">Sort: Lessons Mastered</option>
              <option value="avg_score">Sort: Avg Rubric Score</option>
              <option value="streak">Sort: Daily Streak</option>
              <option value="name_asc">Sort: Name A–Z</option>
            </select>
          </div>

          <div
            className="segmented"
            role="group"
            aria-label="Activity status filter"
          >
            <button
              type="button"
              className={`segmented-btn ${activityFilter === 'all' ? 'active' : ''}`}
              aria-pressed={activityFilter === 'all'}
              onClick={() => handleActivityChange('all')}
            >
              All Learners ({data.students.length})
            </button>
            <button
              type="button"
              className={`segmented-btn ${activityFilter === 'needs_attention' ? 'active' : ''}`}
              aria-pressed={activityFilter === 'needs_attention'}
              onClick={() => handleActivityChange('needs_attention')}
            >
              Needs Attention ({data.kpis.atRiskStudentsCount})
            </button>
          </div>
        </div>

        {/* Stage Pills + Reset */}
        <div className="teacher-filter-bottom-row">
          <div
            role="group"
            aria-label="Filter by proficiency stage"
            className="teacher-stage-pills"
          >
            {STAGE_FILTERS.map((stage) => {
              const active = selectedStage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={active}
                  onClick={() => handleStageChange(stage)}
                >
                  {stage === 'ALL' ? 'All Stages' : stage}
                </button>
              );
            })}
          </div>

          <div className="teacher-filter-count-group">
            <span className="teacher-filter-count">
              Showing{' '}
              <strong className="mono teacher-text-strong">
                {filteredStudents.length}
              </strong>{' '}
              of {data.students.length} learners
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetFilters}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Main Analytics Grid */}
      <div className="grid-12">
        {/* Left: Cohort Roster Table */}
        <section className="mualim-card col-8 teacher-section-card">
          <div className="teacher-roster-head">
            <div>
              <h2 className="teacher-roster-title">School Cohort Roster</h2>
              <p className="teacher-roster-subtitle">
                Verified speaking time reflects real Whisper-transcribed lab
                speech only.
              </p>
            </div>
            <span className="badge badge-neutral">
              <ShieldCheck size={12} aria-hidden="true" />
              <span>Transcripts Private</span>
            </span>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="teacher-empty-state">
              <p className="teacher-empty-title">
                No learners match the current filters
              </p>
              <p className="teacher-empty-desc">
                Try clearing the search box or switching cohort, stage, or
                activity filters.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <div className="teacher-table-scroll">
              <table
                aria-label="School cohort learner progress"
                className="teacher-roster-table"
              >
                <thead>
                  <tr className="teacher-table-head-row">
                    <th>Student &amp; Cohort</th>
                    <th>Stage</th>
                    <th>Speaking (7d / Total)</th>
                    <th>Lessons Mastered</th>
                    <th>Avg Rubric</th>
                    <th>PKT Streak</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="teacher-table-row">
                      <td>
                        <div className="teacher-student-cell">
                          <div
                            aria-hidden="true"
                            className="teacher-student-initials"
                          >
                            {student.initials}
                          </div>
                          <div>
                            <div className="teacher-student-name">
                              {student.fullName}
                            </div>
                            <div className="teacher-student-sub">
                              {student.cohortLabel} ·{' '}
                              <span className="mono">
                                {student.fluencyXp} XP
                              </span>
                            </div>
                            {(student.ieltsLatestBand !== null &&
                              student.ieltsLatestBand !== undefined) ||
                            (student.oetLatestMinScore !== null &&
                              student.oetLatestMinScore !== undefined) ||
                            (student.careerLatestBars !== null &&
                              student.careerLatestBars !== undefined) ? (
                              <div className="cross-vertical-roster-pills">
                                {typeof student.ieltsLatestBand === 'number' ? (
                                  <span className="cross-vertical-roster-pill mono">
                                    IELTS {student.ieltsLatestBand.toFixed(1)}
                                  </span>
                                ) : null}
                                {typeof student.oetLatestMinScore ===
                                'number' ? (
                                  <span className="cross-vertical-roster-pill mono">
                                    OET {student.oetLatestMinScore}
                                  </span>
                                ) : null}
                                {typeof student.careerLatestBars === 'number' ? (
                                  <span className="cross-vertical-roster-pill mono">
                                    Career {student.careerLatestBars.toFixed(2)}
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`badge ${getStageBadgeClass(student.currentStage)}`}
                        >
                          {student.currentStage}
                        </span>
                      </td>

                      <td>
                        <div className="mono teacher-metric-primary">
                          {student.verifiedSpeakingMin7d} min
                        </div>
                        <div className="mono teacher-metric-secondary">
                          {student.verifiedSpeakingMinTotal} min total
                        </div>
                      </td>

                      <td>
                        <div className="mono teacher-metric-primary">
                          {student.lessonsMasteredCount} mastered
                        </div>
                        <div className="mono teacher-metric-secondary">
                          {student.lessonsInProgressCount} in progress
                        </div>
                      </td>

                      <td>
                        {student.avgSpeakingScore !== null ? (
                          (() => {
                            const scoreTone = getProgressTone(
                              student.avgSpeakingScore
                            );
                            return (
                              <div className="teacher-score-cell">
                                <span
                                  className={`mono teacher-score-label ${getScoreToneClass(student.avgSpeakingScore)}`}
                                >
                                  {student.avgSpeakingScore}%
                                </span>
                                <div
                                  className="progress-track teacher-score-track"
                                  role="progressbar"
                                  aria-label={`${student.fullName} average speaking rubric`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={scoreTone.clampedPct}
                                >
                                  <div
                                    className={`${scoreTone.fillClass} ${getWidthStepClass(scoreTone.clampedPct)}`}
                                  />
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <span className="mono teacher-tone-muted teacher-score-label">
                            —
                          </span>
                        )}
                      </td>

                      <td>
                        <span
                          className={`mono teacher-streak-pill ${
                            student.streakDays > 0
                              ? 'is-active'
                              : 'teacher-tone-muted'
                          }`}
                        >
                          <Flame size={13} aria-hidden="true" />
                          <span>{student.streakDays}d</span>
                        </span>
                      </td>

                      <td>
                        {student.isAtRiskInactive ? (
                          <span className="badge badge-crimson">
                            <AlertCircle size={12} aria-hidden="true" />
                            <span>Needs Attention</span>
                          </span>
                        ) : (
                          <span className="badge badge-emerald">Active</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Two Stacked Insight Cards */}
        <div className="col-4 teacher-insights-col">
          {/* Card 1: Top Coaching Focus Areas */}
          <section className="mualim-card teacher-section-card">
            <div className="teacher-insight-head">
              <Lightbulb
                size={16}
                className="teacher-icon-teal"
                aria-hidden="true"
              />
              <h2 className="teacher-insight-title">
                Top Coaching Focus Areas
              </h2>
            </div>
            <p className="teacher-insight-desc">
              Recurring patterns from Speaking Studio coaching cards — ideal for
              a 3-minute class board warm-up.
            </p>

            {data.topFocusAreas.length === 0 ? (
              <div className="teacher-focus-empty">
                Coaching focus insights will appear once students complete their
                first Speaking Studio evaluations.
              </div>
            ) : (
              <div className="teacher-focus-list">
                {data.topFocusAreas.map((focus) => {
                  const focusTone = getProgressTone(focus.retryRatePct);
                  return (
                    <div key={focus.focusArea} className="teacher-focus-card">
                      <div className="teacher-focus-top">
                        <strong className="teacher-focus-name">
                          {focus.focusArea}
                        </strong>
                        <span className="badge badge-teal mono">
                          {focus.totalOccurrences}× ·{' '}
                          {focus.affectedStudentsCount}{' '}
                          {focus.affectedStudentsCount === 1
                            ? 'student'
                            : 'students'}
                        </span>
                      </div>

                      <div className="teacher-focus-rate-row">
                        <span>Spoken Retry Mastery</span>
                        <span
                          className={`mono teacher-score-label ${getScoreToneClass(focus.retryRatePct)}`}
                        >
                          {focus.retryRatePct}% ({focus.retriedCount}/
                          {focus.totalOccurrences})
                        </span>
                      </div>
                      <div
                        className="progress-track teacher-focus-track"
                        role="progressbar"
                        aria-label={`${focus.focusArea} spoken retry mastery`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={focusTone.clampedPct}
                      >
                        <div
                          className={`${focusTone.fillClass} ${getWidthStepClass(focusTone.clampedPct)}`}
                        />
                      </div>

                      {focus.sampleMistakeSummary ? (
                        <div className="teacher-focus-slip">
                          <strong className="teacher-tone-amber">Slip:</strong>{' '}
                          {focus.sampleMistakeSummary}
                        </div>
                      ) : null}

                      {focus.sampleImprovedText ? (
                        <div className="teacher-focus-target">
                          <strong>Target:</strong> &ldquo;
                          {focus.sampleImprovedText}&rdquo;
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Card 2: Proficiency Stage Distribution */}
          <section className="mualim-card teacher-section-card">
            <h2 className="teacher-insight-title teacher-stage-dist-title">
              Proficiency Stage Distribution
            </h2>
            <p className="teacher-stage-dist-desc">
              Unified school progression across Foundation, Developing,
              Intermediate, and Advanced stages.
            </p>

            <div className="teacher-focus-list">
              {data.stageDistribution.map((item) => {
                const stageTone = getProgressTone(item.pct);
                return (
                  <div
                    key={item.stage}
                    className="skill-row teacher-stage-dist-row"
                  >
                    <div className="skill-row-top">
                      <span className="teacher-stage-name">{item.stage}</span>
                      <span
                        className={`mono teacher-stage-share ${getScoreToneClass(item.pct)}`}
                      >
                        {item.count}{' '}
                        {item.count === 1 ? 'student' : 'students'} ({item.pct}
                        %)
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`${item.stage} stage learner share`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={stageTone.clampedPct}
                    >
                      <div
                        className={`${stageTone.fillClass} ${getWidthStepClass(stageTone.clampedPct)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
