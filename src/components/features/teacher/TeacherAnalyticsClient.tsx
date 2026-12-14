'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Award,
  BookCheck,
  Calendar,
  Download,
  Flame,
  GraduationCap,
  Lightbulb,
  Mic,
  RotateCcw,
  Search,
  ShieldCheck,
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

function getScoreColor(score: number | null): string {
  if (score === null) return 'var(--ink-400)';
  return getProgressTone(score).textHex;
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
    const csvContent = buildTeacherCohortCsv(data, filteredStudents);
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
      <section
        className="mualim-card"
        style={{
          marginBottom: '20px',
          background:
            'linear-gradient(to right, var(--teal-50), var(--surface) 62%)',
          borderColor: 'var(--teal-100)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              marginBottom: '6px',
            }}
          >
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

          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#064E3B' }}>
            {data.schoolName} — Cohort &amp; Lab Analytics
          </h1>
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-700)',
              marginTop: '4px',
            }}
          >
            Read-only speaking fluency overview for{' '}
            <strong>{data.viewerName}</strong>. Student studio transcripts
            remain private while cohort progress and coaching themes guide class
            warm-ups.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
      <div className="grid-12" style={{ marginBottom: '20px' }}>
        <div className="mualim-card col-3">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span className="kpi-eyebrow">Active Learners (7d PKT)</span>
            <Users
              size={16}
              style={{ color: 'var(--teal-700)' }}
              aria-hidden="true"
            />
          </div>
          <div
            className="mono"
            style={{ fontSize: '26px', fontWeight: 800, color: 'var(--ink-900)' }}
          >
            {data.kpis.activeStudents7d} / {data.kpis.totalStudents}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              marginTop: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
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
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span className="kpi-eyebrow">Verified Lab Speaking</span>
            <Mic
              size={16}
              style={{ color: 'var(--teal-700)' }}
              aria-hidden="true"
            />
          </div>
          <div
            className="mono"
            style={{ fontSize: '26px', fontWeight: 800, color: 'var(--ink-900)' }}
          >
            {data.kpis.totalVerifiedSpeakingMin} min
          </div>
          <div
            style={{ fontSize: '12px', color: 'var(--ink-500)', marginTop: '8px' }}
          >
            Avg{' '}
            <strong className="mono" style={{ color: 'var(--teal-700)' }}>
              {data.kpis.avgSpeakingMinPerStudent} min
            </strong>{' '}
            / student
          </div>
        </div>

        <div className="mualim-card col-3">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span className="kpi-eyebrow">Lessons Mastered</span>
            <BookCheck
              size={16}
              style={{ color: 'var(--emerald-700)' }}
              aria-hidden="true"
            />
          </div>
          <div
            className="mono"
            style={{ fontSize: '26px', fontWeight: 800, color: 'var(--ink-900)' }}
          >
            {data.kpis.totalLessonsMastered}
          </div>
          <div
            style={{ fontSize: '12px', color: 'var(--ink-500)', marginTop: '8px' }}
          >
            Completed 5-step lessons across cohort
          </div>
        </div>

        <div className="mualim-card col-3">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span className="kpi-eyebrow">Avg Speaking Rubric</span>
            <Award
              size={16}
              style={{ color: 'var(--teal-700)' }}
              aria-hidden="true"
            />
          </div>
          <div
            className="mono"
            style={{
              fontSize: '26px',
              fontWeight: 800,
              color: getScoreColor(data.kpis.avgRubricScore),
            }}
          >
            {data.kpis.avgRubricScore !== null
              ? `${data.kpis.avgRubricScore}%`
              : '—'}
          </div>
          <div
            style={{ fontSize: '12px', color: 'var(--ink-500)', marginTop: '8px' }}
          >
            Mean across completed Studio evaluations
          </div>
        </div>
      </div>

      {/* Interactive Filter & Search Bar */}
      <section className="mualim-card" style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              alignItems: 'center',
              flex: '1 1 420px',
            }}
          >
            <div
              style={{
                position: 'relative',
                minWidth: '210px',
                flex: '1 1 220px',
                maxWidth: '300px',
              }}
            >
              <Search
                size={15}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--ink-400)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                className="form-input"
                aria-label="Search students by name"
                placeholder="Search student name..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                style={{ paddingLeft: '34px', height: '38px', fontSize: '13px' }}
              />
            </div>

            <select
              aria-label="Filter by cohort"
              className="form-select"
              value={selectedCohort}
              onChange={(event) => handleCohortChange(event.target.value)}
              style={{
                width: 'auto',
                minWidth: '148px',
                height: '38px',
                fontSize: '13px',
              }}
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
              className="form-select"
              value={sortBy}
              onChange={(event) =>
                handleSortChange(event.target.value as SortOption)
              }
              style={{
                width: 'auto',
                minWidth: '172px',
                height: '38px',
                fontSize: '13px',
              }}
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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div
            role="group"
            aria-label="Filter by proficiency stage"
            style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}>
              Showing{' '}
              <strong className="mono" style={{ color: 'var(--ink-900)' }}>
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
        <section className="mualim-card col-8" style={{ padding: '20px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '14px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2
                style={{ fontSize: '20px', fontWeight: 800, color: '#064E3B' }}
              >
                School Cohort Roster
              </h2>
              <p style={{ fontSize: '14px', color: '#334155' }}>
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
            <div
              style={{
                padding: '32px 18px',
                textAlign: 'center',
                borderRadius: '12px',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <p
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--ink-900)',
                  marginBottom: '6px',
                }}
              >
                No learners match the current filters
              </p>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--ink-500)',
                  marginBottom: '14px',
                }}
              >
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
            <div
              style={{
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <table
                aria-label="School cohort learner progress"
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: '640px',
                  fontSize: '13px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      textAlign: 'left',
                      color: 'var(--ink-500)',
                      fontSize: '11.5px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <th style={{ padding: '8px 10px' }}>Student &amp; Cohort</th>
                    <th style={{ padding: '8px 10px' }}>Stage</th>
                    <th style={{ padding: '8px 10px' }}>Speaking (7d / Total)</th>
                    <th style={{ padding: '8px 10px' }}>Lessons Mastered</th>
                    <th style={{ padding: '8px 10px' }}>Avg Rubric</th>
                    <th style={{ padding: '8px 10px' }}>PKT Streak</th>
                    <th style={{ padding: '8px 10px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      style={{
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <td style={{ padding: '11px 10px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div
                            aria-hidden="true"
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '999px',
                              background: 'var(--teal-50)',
                              border: '1px solid var(--teal-100)',
                              color: 'var(--teal-700)',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {student.initials}
                          </div>
                          <div>
                            <div
                              style={{
                                fontWeight: 700,
                                color: 'var(--ink-900)',
                              }}
                            >
                              {student.fullName}
                            </div>
                            <div
                              style={{
                                fontSize: '11.5px',
                                color: 'var(--ink-500)',
                              }}
                            >
                              {student.cohortLabel} ·{' '}
                              <span className="mono">
                                {student.fluencyXp} XP
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '11px 10px' }}>
                        <span
                          className={`badge ${getStageBadgeClass(student.currentStage)}`}
                        >
                          {student.currentStage}
                        </span>
                      </td>

                      <td style={{ padding: '11px 10px' }}>
                        <div
                          className="mono"
                          style={{ fontWeight: 700, color: 'var(--ink-900)' }}
                        >
                          {student.verifiedSpeakingMin7d} min
                        </div>
                        <div
                          className="mono"
                          style={{ fontSize: '11.5px', color: 'var(--ink-500)' }}
                        >
                          {student.verifiedSpeakingMinTotal} min total
                        </div>
                      </td>

                      <td style={{ padding: '11px 10px' }}>
                        <div
                          className="mono"
                          style={{ fontWeight: 700, color: 'var(--ink-900)' }}
                        >
                          {student.lessonsMasteredCount} mastered
                        </div>
                        <div
                          className="mono"
                          style={{ fontSize: '11.5px', color: 'var(--ink-500)' }}
                        >
                          {student.lessonsInProgressCount} in progress
                        </div>
                      </td>

                      <td style={{ padding: '11px 10px' }}>
                        {student.avgSpeakingScore !== null ? (
                          (() => {
                            const scoreTone = getProgressTone(
                              student.avgSpeakingScore
                            );
                            return (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '5px',
                                  minWidth: '84px',
                                }}
                              >
                                <span
                                  className="mono"
                                  style={{
                                    fontWeight: 800,
                                    color: scoreTone.textHex,
                                  }}
                                >
                                  {student.avgSpeakingScore}%
                                </span>
                                <div
                                  className="progress-track"
                                  role="progressbar"
                                  aria-label={`${student.fullName} average speaking rubric`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={scoreTone.clampedPct}
                                  style={{ height: '7px' }}
                                >
                                  <div
                                    className={scoreTone.fillClass}
                                    style={{ width: scoreTone.barWidthCss }}
                                  />
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <span
                            className="mono"
                            style={{
                              fontWeight: 700,
                              color: 'var(--ink-400)',
                            }}
                          >
                            —
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '11px 10px' }}>
                        <span
                          className="mono"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 600,
                            color:
                              student.streakDays > 0
                                ? 'var(--amber-700)'
                                : 'var(--ink-400)',
                          }}
                        >
                          <Flame size={13} aria-hidden="true" />
                          <span>{student.streakDays}d</span>
                        </span>
                      </td>

                      <td style={{ padding: '11px 10px' }}>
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
        <div
          className="col-4"
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          {/* Card 1: Top Coaching Focus Areas */}
          <section className="mualim-card" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '6px',
              }}
            >
              <Lightbulb
                size={16}
                style={{ color: 'var(--teal-700)' }}
                aria-hidden="true"
              />
              <h2
                style={{ fontSize: '19px', fontWeight: 800, color: '#064E3B' }}
              >
                Top Coaching Focus Areas
              </h2>
            </div>
            <p
              style={{
                fontSize: '12.5px',
                color: 'var(--ink-500)',
                marginBottom: '14px',
              }}
            >
              Recurring patterns from Speaking Studio coaching cards — ideal for
              a 3-minute class board warm-up.
            </p>

            {data.topFocusAreas.length === 0 ? (
              <div
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  background: 'var(--surface-muted)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '13px',
                  color: 'var(--ink-500)',
                }}
              >
                Coaching focus insights will appear once students complete their
                first Speaking Studio evaluations.
              </div>
            ) : (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                {data.topFocusAreas.map((focus) => {
                  const focusTone = getProgressTone(focus.retryRatePct);
                  return (
                    <div
                      key={focus.focusArea}
                      style={{
                        padding: '12px',
                        borderRadius: '11px',
                        background: 'var(--surface-muted)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '8px',
                          marginBottom: '6px',
                        }}
                      >
                        <strong
                          style={{ fontSize: '14.5px', color: '#09111E' }}
                        >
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

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '13px',
                          color: '#334155',
                          marginBottom: '5px',
                        }}
                      >
                        <span>Spoken Retry Mastery</span>
                        <span
                          className="mono"
                          style={{ fontWeight: 800, color: focusTone.textHex }}
                        >
                          {focus.retryRatePct}% ({focus.retriedCount}/
                          {focus.totalOccurrences})
                        </span>
                      </div>
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-label={`${focus.focusArea} spoken retry mastery`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={focusTone.clampedPct}
                        style={{ marginBottom: '8px' }}
                      >
                        <div
                          className={focusTone.fillClass}
                          style={{
                            width: focusTone.barWidthCss,
                          }}
                        />
                      </div>

                      {focus.sampleMistakeSummary ? (
                        <div
                          style={{
                            fontSize: '13px',
                            color: '#1E293B',
                            marginBottom: '5px',
                          }}
                        >
                          <strong style={{ color: 'var(--amber-700)' }}>
                            Slip:
                          </strong>{' '}
                          {focus.sampleMistakeSummary}
                        </div>
                      ) : null}

                      {focus.sampleImprovedText ? (
                        <div
                          style={{
                            fontSize: '13px',
                            color: 'var(--emerald-700)',
                            background: 'var(--emerald-50)',
                            border: '1px solid var(--emerald-100)',
                            borderRadius: '8px',
                            padding: '7px 10px',
                            marginTop: '4px',
                          }}
                        >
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
          <section className="mualim-card" style={{ padding: '20px' }}>
            <h2
              style={{
                fontSize: '19px',
                fontWeight: 800,
                color: '#064E3B',
                marginBottom: '6px',
              }}
            >
              Proficiency Stage Distribution
            </h2>
            <p
              style={{
                fontSize: '13.5px',
                color: '#334155',
                marginBottom: '14px',
              }}
            >
              Unified school progression across Foundation, Developing,
              Intermediate, and Advanced stages.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {data.stageDistribution.map((item) => {
                const stageTone = getProgressTone(item.pct);
                return (
                  <div
                    key={item.stage}
                    className="skill-row"
                    style={{ marginBottom: 0 }}
                  >
                    <div className="skill-row-top">
                      <span style={{ fontWeight: 700, color: '#09111E' }}>
                        {item.stage}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: '13px',
                          fontWeight: 800,
                          color: stageTone.textHex,
                        }}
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
                        className={stageTone.fillClass}
                        style={{ width: stageTone.barWidthCss }}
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
