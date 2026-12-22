'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { updateOetPreferencesAction } from '@/lib/oet/actions';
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
  OetDeliveryMode,
  OetHubCatalogData,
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

const PROFESSION_LABELS: Record<OetActiveProfession, string> = {
  medicine: 'Medicine (Doctors)',
  nursing: 'Nursing',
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
    initialPreferences.selectedProfession === 'nursing'
      ? 'nursing'
      : 'medicine';

  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialActiveProf);
  const [targetRegulator, setTargetRegulator] = useState<OetRegulatorId>(
    initialPreferences.targetRegulator
  );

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

  // O7 Clinical Lay-Register Dossier Modal state
  const [activeDossier, setActiveDossier] =
    useState<OetSpecialtyDossierSlot | null>(null);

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
              {catalog.authoredSkillLessons} interactive O1–O5 lessons live now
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
              {PROFESSION_LABELS[activeProfession]}
            </span>
            <span className="oet-hero-kpi-sub">
              Switches Writing (O5) &amp; Speaking (O6) cases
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
              className="oet-profession-toggle"
              role="group"
              aria-label="Select OET Profession Track"
            >
              {(['medicine', 'nursing'] as const).map((prof) => (
                <button
                  key={prof}
                  type="button"
                  className={`oet-prof-btn${activeProfession === prof ? ' is-active' : ''}`}
                  aria-pressed={activeProfession === prof}
                  disabled={isSavingPref}
                  onClick={() => handleSelectProfession(prof)}
                >
                  <Stethoscope size={15} aria-hidden="true" />
                  <span>{PROFESSION_LABELS[prof]}</span>
                </button>
              ))}
            </div>
            <span className="oet-shared-note">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>
                Listening &amp; Reading shared across all 12 OET professions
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
            O1 Orientation, O2 Reading Part A, O3 Reading Parts B &amp; C, O4
            Listening Parts A–C, and O5 Case-Note Writing Studio (
            {catalog.authoredSkillLessons} lessons) are live now; O6–O8 preview
            upcoming Speaking, O7 Lay-Register Dossiers, and Mock Arena modes.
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
              ? `Medicine & Nursing Switched (${PROFESSION_LABELS[activeProfession]})`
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
                                  <span className="oet-scope-pill">
                                    {dossier.previewPairs.length} Lay Pairs
                                    Ready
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
                                onClick={() => setActiveDossier(dossier)}
                              >
                                <BookOpen size={14} aria-hidden="true" />
                                <span>Preview Lay-Register Dossier</span>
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
                          return (
                            <div
                              key={slot.id}
                              className={`oet-lesson-card${collapsedExtra ? ' oet-stage-collapsed-extra' : ''}`}
                            >
                              <div>
                                <div className="oet-module-eyebrow">
                                  <span className="oet-scope-pill mono">
                                    {slot.durationMin}m
                                  </span>
                                  <span className="oet-scope-pill">
                                    {slot.professionScope}
                                  </span>
                                  <span className="oet-scope-pill">
                                    Wave OET-5 Arena
                                  </span>
                                </div>
                                <div className="oet-lesson-card-title">
                                  {slot.title}
                                </div>
                                <p className="oet-lesson-card-summary">
                                  {slot.summary}
                                </p>
                              </div>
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
        open={activeDossier !== null}
        title={
          activeDossier
            ? `${activeDossier.specialtyTitle} — Biomedical-to-Lay Dossier`
            : 'Clinical Lay-Register Dossier'
        }
        onClose={() => {
          stopSpeechPlayback();
          setActiveDossier(null);
        }}
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              stopSpeechPlayback();
              setActiveDossier(null);
            }}
          >
            Close Dossier
          </button>
        }
      >
        {activeDossier ? (
          <div className="oet-dossier-pair-list">
            <p className="oet-module-subtitle">{activeDossier.clinicalScope}</p>
            {activeDossier.previewPairs.map((pair) => (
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
                        pair.speakerGender === 'female' ? 'diana' : 'daniel'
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
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
