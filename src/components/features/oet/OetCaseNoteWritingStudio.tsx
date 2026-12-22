'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Pause,
  PenLine,
  Play,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { submitOetWritingMasteryAction } from '@/lib/oet/actions';
import { OET_REGULATOR_PROFILES } from '@/lib/oet/score-math';
import {
  evaluateOetCaseNoteTriage,
  scanOetClinicalLetterDraft,
} from '@/lib/oet/writing-evaluator';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
} from '@/lib/speech/tts';
import type {
  OetActiveProfession,
  OetCaseNoteBullet,
  OetCaseNoteTriageDecision,
  OetCaseNoteTriageEvaluation,
  OetLetterGenre,
  OetProfessionWritingCasePacket,
  OetRegulatorId,
  OetWritingCaseNotesStudioStage,
  OetWritingCriterionId,
  OetWritingEvaluationResult,
} from '@/types/oet';

interface OetCaseNoteWritingStudioProps {
  lessonId: string;
  studio: OetWritingCaseNotesStudioStage;
  initialProfession: OetActiveProfession;
  targetRegulator: OetRegulatorId;
  initialPayload: Record<string, unknown>;
  onProfessionChange?: (profession: OetActiveProfession) => void;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

type StudioPhase = 'reading_triage' | 'writing_draft';
type MobilePaneTab = 'notes' | 'editor';

const GENRE_BADGE_LABELS: Record<OetLetterGenre, string> = {
  new_specialist_referral: 'New Specialist Referral',
  urgent_acute_transfer: 'Urgent Acute Transfer',
  discharge_continuity_handover: 'Discharge Continuity Handover',
  known_recipient_update: 'Known-Recipient Update (Omit Known Baseline)',
  lay_patient_carer_advice: 'Lay Patient / Carer Advice (Zero Jargon)',
};

const CRITERION_META: ReadonlyArray<{
  key: OetWritingCriterionId;
  label: string;
  maxScore: number;
}> = [
  { key: 'purpose', label: 'Purpose (Non-Compensatory Gate)', maxScore: 3 },
  { key: 'content', label: 'Content', maxScore: 7 },
  { key: 'conciseness_clarity', label: 'Conciseness & Clarity', maxScore: 7 },
  { key: 'genre_style', label: 'Genre & Style', maxScore: 7 },
  { key: 'organisation_layout', label: 'Organisation & Layout', maxScore: 7 },
  { key: 'language', label: 'Language & Safe Style', maxScore: 7 },
];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildFormalHeaderScaffold(
  packet: OetProfessionWritingCasePacket
): string {
  const recipientParts = packet.recipientNameAndTitle.split(',');
  const primaryName = (recipientParts[0] ?? packet.recipientNameAndTitle).trim();
  const titleLine = recipientParts.slice(1).join(',').trim();

  let salutation = 'Dear Doctor,';
  let signOff = 'Yours faithfully,';

  if (packet.recipientAudience === 'lay_patient_or_carer') {
    const cleanFamily = primaryName.replace(/\(.*?\)/g, '').trim();
    salutation = `Dear ${cleanFamily},`;
    signOff = 'Yours sincerely,';
  } else if (/^(?:Dr\.|Ms\.|Mrs\.|Mr\.)\s+/i.test(primaryName)) {
    const tokens = primaryName.split(/\s+/);
    const honorific = tokens[0] ?? 'Dr.';
    const surname = tokens[tokens.length - 1] ?? primaryName;
    salutation = `Dear ${honorific} ${surname},`;
    signOff = 'Yours sincerely,';
  } else if (/Charge Nurse/i.test(primaryName)) {
    salutation = 'Dear Charge Nurse,';
    signOff = 'Yours faithfully,';
  } else if (/Team Leader/i.test(primaryName)) {
    salutation = 'Dear Team Leader,';
    signOff = 'Yours faithfully,';
  }

  const headerLines = [
    primaryName,
    ...(titleLine ? [titleLine] : []),
    ...packet.recipientAddressLines,
    '',
    '22 December 2026',
    '',
    salutation,
  ];

  if (packet.recipientAudience !== 'lay_patient_or_carer') {
    headerLines.push('', `Re: ${packet.patientHeaderLine}`);
  }

  const senderRole =
    packet.profession === 'nursing' ? 'Registered Nurse' : 'Doctor';

  headerLines.push(
    '',
    '[Write Paragraph 1 stating your clinical purpose clearly here...]',
    '',
    signOff,
    '',
    senderRole
  );

  return headerLines.join('\n');
}

function parseSavedEvaluation(
  raw: unknown
): OetWritingEvaluationResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<OetWritingEvaluationResult>;
  if (
    typeof candidate.scaledScore === 'number' &&
    candidate.criteriaScores &&
    candidate.criteriaNotes &&
    candidate.scan
  ) {
    return candidate as OetWritingEvaluationResult;
  }
  return null;
}

export function OetCaseNoteWritingStudio({
  lessonId,
  studio,
  initialProfession,
  targetRegulator,
  initialPayload,
  onProfessionChange,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: OetCaseNoteWritingStudioProps) {
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const savedTrack: OetActiveProfession =
    initialPayload.professionTrack === 'nursing' ||
    initialPayload.professionTrack === 'medicine'
      ? initialPayload.professionTrack
      : initialProfession;
  const savedDraft =
    typeof initialPayload.draftText === 'string'
      ? initialPayload.draftText
      : '';
  const savedEvaluation = parseSavedEvaluation(initialPayload.evaluation);
  const savedTriageDecisions =
    initialPayload.triageDecisions &&
    typeof initialPayload.triageDecisions === 'object' &&
    !Array.isArray(initialPayload.triageDecisions)
      ? (initialPayload.triageDecisions as Record<
          string,
          OetCaseNoteTriageDecision
        >)
      : {};

  const [activeProfession, setActiveProfession] =
    useState<OetActiveProfession>(initialProfession);
  const [phase, setPhase] = useState<StudioPhase>(
    savedDraft.trim().length > 0 ? 'writing_draft' : 'reading_triage'
  );
  const [mobileTab, setMobileTab] = useState<MobilePaneTab>('notes');

  // Dual-phase timer state (5m Reading & Triage -> 40m Drafting)
  const [clockRunning, setClockRunning] = useState(false);
  const [readingSecondsLeft, setReadingSecondsLeft] = useState(
    studio.readingTimeSeconds
  );
  const [writingSecondsLeft, setWritingSecondsLeft] = useState(
    studio.writingTimeSeconds
  );

  // Separate per-track memory so switching Medicine <-> Nursing never loses drafts or tags
  const [draftByTrack, setDraftByTrack] = useState<
    Record<OetActiveProfession, string>
  >({
    medicine: savedTrack === 'medicine' ? savedDraft : '',
    nursing: savedTrack === 'nursing' ? savedDraft : '',
  });
  const [triageByTrack, setTriageByTrack] = useState<
    Record<OetActiveProfession, Record<string, OetCaseNoteTriageDecision>>
  >({
    medicine: savedTrack === 'medicine' ? savedTriageDecisions : {},
    nursing: savedTrack === 'nursing' ? savedTriageDecisions : {},
  });
  const [triageCheckedByTrack, setTriageCheckedByTrack] = useState<
    Record<OetActiveProfession, OetCaseNoteTriageEvaluation | null>
  >({
    medicine: null,
    nursing: null,
  });
  const [evaluationByTrack, setEvaluationByTrack] = useState<
    Record<OetActiveProfession, OetWritingEvaluationResult | null>
  >({
    medicine: savedTrack === 'medicine' ? savedEvaluation : null,
    nursing: savedTrack === 'nursing' ? savedEvaluation : null,
  });
  const [showModelComparison, setShowModelComparison] = useState(false);
  const [isPlayingModelAudio, setIsPlayingModelAudio] = useState(false);

  const packet = studio.tracks[activeProfession];
  const activeDraft = draftByTrack[activeProfession];
  const activeTriage = triageByTrack[activeProfession];
  const activeTriageResult = triageCheckedByTrack[activeProfession];
  const activeEvaluation = evaluationByTrack[activeProfession];
  const regulatorProfile = OET_REGULATOR_PROFILES[targetRegulator];

  useEffect(() => {
    if (!clockRunning) return;
    const id = window.setInterval(() => {
      if (phase === 'reading_triage') {
        setReadingSecondsLeft((prev) => {
          if (prev <= 1) {
            setPhase('writing_draft');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setWritingSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, phase]);

  useEffect(() => {
    const unsub = subscribeTtsPlayback(() => {
      const snap = getTtsPlaybackSnapshot();
      if (snap.phase === 'idle') {
        setIsPlayingModelAudio(false);
      }
    });
    return () => {
      unsub();
      stopSpeechPlayback();
    };
  }, []);

  const groupedNotes = useMemo(() => {
    const groups: Array<{ heading: string; items: OetCaseNoteBullet[] }> = [];
    const byHeading = new Map<string, OetCaseNoteBullet[]>();
    for (const note of packet.caseNotes) {
      const existing = byHeading.get(note.sectionHeading);
      if (existing) {
        existing.push(note);
      } else {
        const list = [note];
        byHeading.set(note.sectionHeading, list);
        groups.push({ heading: note.sectionHeading, items: list });
      }
    }
    return groups;
  }, [packet.caseNotes]);

  const taggedCount = useMemo(() => {
    return packet.caseNotes.filter((b) => Boolean(activeTriage[b.id])).length;
  }, [packet.caseNotes, activeTriage]);

  const liveScan = useMemo(() => {
    return scanOetClinicalLetterDraft(packet, activeDraft);
  }, [packet, activeDraft]);

  function handleSwitchProfession(nextProf: OetActiveProfession) {
    if (nextProf === activeProfession) return;
    stopSpeechPlayback();
    setIsPlayingModelAudio(false);
    setActiveProfession(nextProf);
    onProfessionChange?.(nextProf);
  }

  function handleSelectTriage(
    bulletId: string,
    decision: OetCaseNoteTriageDecision
  ) {
    if (!clockRunning && phase === 'reading_triage') {
      setClockRunning(true);
    }
    setTriageByTrack((prev) => ({
      ...prev,
      [activeProfession]: {
        ...prev[activeProfession],
        [bulletId]: decision,
      },
    }));
  }

  function handleCheckTriage() {
    const result = evaluateOetCaseNoteTriage(packet, activeTriage);
    setTriageCheckedByTrack((prev) => ({
      ...prev,
      [activeProfession]: result,
    }));
    showToast(
      `Case-Note Triage: ${result.correctCount}/${result.totalBullets} (${result.accuracyPct}%)`,
      result.accuracyPct >= 75 ? 'success' : 'warn'
    );
  }

  function handleUnlockEditor(checkTriageFirst: boolean) {
    if (checkTriageFirst && taggedCount > 0) {
      const result = evaluateOetCaseNoteTriage(packet, activeTriage);
      setTriageCheckedByTrack((prev) => ({
        ...prev,
        [activeProfession]: result,
      }));
    }
    setPhase('writing_draft');
    setMobileTab('editor');
    setClockRunning(true);
  }

  function handleInsertHeaderScaffold() {
    if (phase === 'reading_triage') {
      setPhase('writing_draft');
    }
    const scaffold = buildFormalHeaderScaffold(packet);
    setDraftByTrack((prev) => ({
      ...prev,
      [activeProfession]:
        prev[activeProfession].trim().length > 0
          ? `${scaffold.replace(
              '[Write Paragraph 1 stating your clinical purpose clearly here...]',
              prev[activeProfession].trim()
            )}`
          : scaffold,
    }));
    showToast(
      'Inserted formal OET address, salutation, Re: header, and sign-off scaffold.',
      'success'
    );
  }

  function handleSubmitWritingEvaluation() {
    if (activeDraft.trim().length < 20) {
      showToast(
        'Write your clinical letter body before submitting for 6-criterion evaluation.',
        'warn'
      );
      return;
    }

    const elapsedSec =
      studio.readingTimeSeconds -
      readingSecondsLeft +
      (studio.writingTimeSeconds - writingSecondsLeft);

    startTransition(async () => {
      const res = await submitOetWritingMasteryAction({
        lessonId,
        professionTrack: activeProfession,
        triageDecisions: activeTriage,
        draftText: activeDraft,
        elapsedSec,
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Could not evaluate clinical letter right now.',
          'warn'
        );
        return;
      }

      setEvaluationByTrack((prev) => ({
        ...prev,
        [activeProfession]: res.evaluation,
      }));
      if (res.triage) {
        setTriageCheckedByTrack((prev) => ({
          ...prev,
          [activeProfession]: res.triage,
        }));
      }
      setClockRunning(false);
      onEvaluationSaved(res.completedStages, res.evaluation.passed);

      showToast(
        res.evaluation.passed
          ? `OET Writing Passed! ${res.evaluation.scaledScore} (Grade ${res.evaluation.grade}) · ${res.evaluation.rawTotalOutOf38}/38`
          : `Evaluated at ${res.evaluation.scaledScore} (Grade ${res.evaluation.grade}) — review ceiling diagnostics & refine to hit ${studio.passScaledScore}+.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  }

  function handleToggleModelAudio() {
    if (isPlayingModelAudio) {
      stopSpeechPlayback();
      setIsPlayingModelAudio(false);
      return;
    }
    setIsPlayingModelAudio(true);
    const started = speakEnglishText(packet.modelGradeALetter, 0.96, 'diana');
    if (!started) {
      setIsPlayingModelAudio(false);
    }
  }

  const bodyWords = liveScan.extraction.bodyWordCount;
  const wordCountToneClass =
    bodyWords >= studio.recommendedMinBodyWords &&
    bodyWords <= studio.recommendedMaxBodyWords
      ? 'is-optimal'
      : bodyWords >= 160 && bodyWords <= 220
        ? 'is-acceptable'
        : bodyWords === 0
          ? ''
          : 'is-alert';

  const currentTimerSeconds =
    phase === 'reading_triage' ? readingSecondsLeft : writingSecondsLeft;
  const timerUrgent = currentTimerSeconds > 0 && currentTimerSeconds <= 120;

  return (
    <section className="oet-stage-panel" data-tour="oet-stage-workspace">
      {/* Top Command Bar & Profession Track Switcher */}
      <div className="oet-writing-cmd-bar">
        <div className="oet-writing-cmd-top">
          <div>
            <h2 className="oet-stage-heading">
              Stage 4 · Case-Note Writing Studio — {studio.title}
            </h2>
            <p className="oet-module-subtitle">{studio.instructions}</p>
          </div>

          <div
            className="oet-profession-toggle"
            role="group"
            aria-label="Switch Medicine or Nursing case-note track"
          >
            {(
              [
                { id: 'medicine', label: 'Medicine (Doctors)' },
                { id: 'nursing', label: 'Nursing' },
              ] as const
            ).map((prof) => (
              <button
                key={prof.id}
                type="button"
                className={`oet-prof-btn${activeProfession === prof.id ? ' is-active' : ''}`}
                aria-pressed={activeProfession === prof.id}
                onClick={() => handleSwitchProfession(prof.id)}
              >
                <Stethoscope size={15} aria-hidden="true" />
                <span>{prof.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Dual-Phase OET Timer & Phase Controls */}
        <div className="oet-writing-timer-bar">
          <div className="oet-reading-cmd-pills">
            <span
              className={`oet-cutoff-chip${phase === 'reading_triage' ? ' is-gold' : ''}`}
            >
              {phase === 'reading_triage' ? (
                <Lock size={13} aria-hidden="true" />
              ) : (
                <Unlock size={13} aria-hidden="true" />
              )}
              <span>
                {phase === 'reading_triage'
                  ? 'Phase 1: 5m Reading & Triage'
                  : 'Phase 2: 40m Clinical Letter Drafting'}
              </span>
            </span>

            <span
              className={`oet-timer-pill mono${timerUrgent ? ' is-urgent' : ''}`}
            >
              <Clock size={14} aria-hidden="true" />
              <span>{formatClock(currentTimerSeconds)}</span>
            </span>

            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={() => setClockRunning((prev) => !prev)}
            >
              {clockRunning ? (
                <>
                  <Pause size={14} aria-hidden="true" />
                  <span>Pause Clock</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span>Start Clock</span>
                </>
              )}
            </button>

            <span className="oet-scope-pill mono">
              Target ({regulatorProfile.fullName.split(' ')[0]}): Writing{' '}
              {regulatorProfile.targetCutoffs.writing}+
            </span>
          </div>

          <div className="oet-reading-cmd-pills">
            {phase === 'reading_triage' ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={taggedCount < packet.caseNotes.length}
                  onClick={() => handleUnlockEditor(true)}
                >
                  <span>Complete Triage &amp; Unlock Editor →</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={() => handleUnlockEditor(false)}
                >
                  <Unlock size={14} aria-hidden="true" />
                  <span>Unlock Editor Immediately</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => setPhase('reading_triage')}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                <span>Return to 5m Triage View</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile 360px Pane Switcher Tabs (Hidden on >= 1080px Desktop Split) */}
      <div
        className="oet-writing-mobile-tabs"
        role="tablist"
        aria-label="Case notes and letter editor tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'notes'}
          className={`oet-text-tab-btn${mobileTab === 'notes' ? ' is-active' : ''}`}
          onClick={() => setMobileTab('notes')}
        >
          Case Notes &amp; Triage ({taggedCount}/{packet.caseNotes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'editor'}
          className={`oet-text-tab-btn${mobileTab === 'editor' ? ' is-active' : ''}`}
          onClick={() => setMobileTab('editor')}
        >
          Letter Editor ({bodyWords}w)
        </button>
      </div>

      {/* Main Split Workspace: Left Case-Note Triage | Right Clinical Letter Editor */}
      <div className="oet-writing-split">
        {/* LEFT COLUMN: Official Writing Task Box & Interactive Case-Note Triage */}
        <div
          className={`oet-writing-notes-pane${mobileTab !== 'notes' ? ' is-mobile-hidden' : ''}`}
        >
          {/* Prominent Writing Task Box */}
          <div className="oet-writing-task-box">
            <div className="oet-module-eyebrow">
              <span className="oet-gold-crest">
                READ WRITING TASK FIRST
              </span>
              <span className="oet-cutoff-chip">
                {GENRE_BADGE_LABELS[packet.letterGenre]}
              </span>
            </div>
            <div className="oet-doc-title">{packet.caseTitle}</div>
            <div className="oet-writing-recipient-meta">
              <div>
                <strong>Patient:</strong> {packet.patientHeaderLine}
              </div>
              <div>
                <strong>Recipient:</strong> {packet.recipientNameAndTitle}
              </div>
            </div>
            <p className="oet-writing-task-instruction">
              {packet.writingTaskInstruction}
            </p>
            {packet.recipientAudience === 'lay_patient_or_carer' ? (
              <div className="oet-table-alert-note">
                <strong>Lay Register Alert:</strong> Recipient is a patient or
                family carer — translate all clinical terms into warm, plain
                everyday English with zero Latin abbreviations.
              </div>
            ) : null}
          </div>

          {/* Interactive Case-Note Triage Highlighter */}
          <div className="oet-case-notes-card">
            <div className="oet-checker-head">
              <div>
                <div className="oet-doc-title">
                  Official Case Notes · Subtraction-First Triage
                </div>
                <p className="oet-module-subtitle">
                  Tag each clinical bullet Keep, Synthesize, or Omit ({taggedCount}
                  /{packet.caseNotes.length} tagged).
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                disabled={taggedCount === 0}
                onClick={handleCheckTriage}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                <span>Check Case-Note Triage</span>
              </button>
            </div>

            {activeTriageResult ? (
              <div
                className={`oet-verdict-banner${activeTriageResult.accuracyPct >= 75 ? '' : ' is-fail'}`}
                role="status"
              >
                <div className="oet-verdict-headline">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>
                    Triage Score: {activeTriageResult.correctCount}/
                    {activeTriageResult.totalBullets} (
                    {activeTriageResult.accuracyPct}%)
                  </span>
                </div>
                {activeTriageResult.missedEssentialIds.length > 0 ||
                activeTriageResult.dumpedDistractorIds.length > 0 ? (
                  <p className="oet-regulator-rule-text">
                    {activeTriageResult.missedEssentialIds.length > 0
                      ? `Missed ${activeTriageResult.missedEssentialIds.length} essential Keep note(s). `
                      : ''}
                    {activeTriageResult.dumpedDistractorIds.length > 0
                      ? `Marked ${activeTriageResult.dumpedDistractorIds.length} Omit distractor(s) as Keep.`
                      : ''}
                  </p>
                ) : (
                  <p className="oet-regulator-rule-text">
                    Clean Subtraction-First filter: zero missed essentials and
                    zero distractors kept.
                  </p>
                )}
              </div>
            ) : null}

            <div className="oet-case-note-groups">
              {groupedNotes.map((group) => (
                <div key={group.heading} className="oet-case-note-group">
                  <div className="oet-gap-section-heading">{group.heading}</div>
                  {group.items.map((bullet) => {
                    const selected = activeTriage[bullet.id];
                    const fb = activeTriageResult?.bulletFeedback.find(
                      (item) => item.bulletId === bullet.id
                    );
                    const stateClass = selected
                      ? ` is-tag-${selected}`
                      : '';

                    return (
                      <div
                        key={bullet.id}
                        className={`oet-case-bullet-row${stateClass}`}
                      >
                        <p
                          className={`oet-case-bullet-text${selected === 'omit' ? ' is-omitted' : ''}`}
                        >
                          {bullet.rawNoteText}
                        </p>

                        <div
                          className="oet-triage-pill-group"
                          role="group"
                          aria-label={`Triage decision for ${bullet.sectionHeading}`}
                        >
                          {(
                            [
                              { id: 'keep', label: 'Keep' },
                              { id: 'synthesize', label: 'Synthesize' },
                              { id: 'omit', label: 'Omit' },
                            ] as const
                          ).map((choice) => (
                            <button
                              key={choice.id}
                              type="button"
                              aria-pressed={selected === choice.id}
                              className={`oet-triage-pill is-${choice.id}${selected === choice.id ? ' is-selected' : ''}`}
                              onClick={() =>
                                handleSelectTriage(bullet.id, choice.id)
                              }
                            >
                              {choice.label}
                            </button>
                          ))}
                        </div>

                        {fb ? (
                          <div
                            className={`oet-triage-rationale${fb.isCorrect ? ' is-correct' : ' is-wrong'}`}
                          >
                            <strong>
                              {fb.isCorrect
                                ? `Correct (${fb.expectedDecision.toUpperCase()}): `
                                : `Expected ${fb.expectedDecision.toUpperCase()}: `}
                            </strong>
                            {fb.triageRationale}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clinical Letter Editor & Live Telemetry */}
        <div
          className={`oet-writing-editor-pane${mobileTab !== 'editor' ? ' is-mobile-hidden' : ''}`}
        >
          <div className="oet-writing-editor-card">
            <div className="oet-checker-head">
              <div>
                <div className="oet-doc-title">
                  <PenLine
                    size={16}
                    aria-hidden="true"
                    style={{ display: 'inline', marginRight: '6px' }}
                  />
                  Clinical Letter Editor ({activeProfession === 'medicine' ? 'Medicine' : 'Nursing'})
                </div>
                <p className="oet-module-subtitle">
                  Address, salutation, Re: line &amp; sign-off excluded per
                  official OET body-word rules.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={handleInsertHeaderScaffold}
              >
                <FileText size={14} aria-hidden="true" />
                <span>Insert Formal Address &amp; Re: Header</span>
              </button>
            </div>

            {phase === 'reading_triage' ? (
              <div className="oet-phase-lock-banner">
                <div>
                  <strong>Phase 1 (5-Minute Reading &amp; Triage) Active:</strong>{' '}
                  Tag the case notes first for best exam discipline, or unlock
                  drafting right away.
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleUnlockEditor(false)}
                >
                  <Unlock size={14} aria-hidden="true" />
                  <span>Unlock Editor Immediately</span>
                </button>
              </div>
            ) : null}

            {/* Live OET Body-Word & Pre-Flight Telemetry Strip */}
            <div className="oet-writing-telemetry-bar">
              <span className={`oet-word-badge mono ${wordCountToneClass}`}>
                Body Words: {bodyWords} / {studio.recommendedMinBodyWords}–
                {studio.recommendedMaxBodyWords}
              </span>

              {bodyWords > 0 ? (
                <span
                  className={`oet-cutoff-chip${liveScan.buriedOrMissingPurpose ? ' is-alert' : ''}`}
                >
                  {liveScan.buriedOrMissingPurpose
                    ? 'Purpose not yet detected in Paragraph 1'
                    : 'Paragraph 1 Purpose clear ✓'}
                </span>
              ) : null}

              {bodyWords > 0 ? (
                <span className="oet-scope-pill mono">
                  Paragraphs: {liveScan.extraction.bodyParagraphs.length}
                </span>
              ) : null}
            </div>

            <label
              htmlFor={`oet-letter-textarea-${activeProfession}`}
              className="sr-only"
            >
              Clinical letter draft
            </label>
            <textarea
              id={`oet-letter-textarea-${activeProfession}`}
              className="oet-letter-textarea"
              rows={18}
              disabled={phase === 'reading_triage'}
              placeholder={
                phase === 'reading_triage'
                  ? 'Finish your 5-minute case-note triage or click "Unlock Editor Immediately" above to start drafting...'
                  : 'Click "Insert Formal Address & Re: Header" above, then open Paragraph 1 directly with your referral, transfer, discharge, update, or patient advice purpose...'
              }
              value={activeDraft}
              onChange={(e) => {
                if (!clockRunning) setClockRunning(true);
                const val = e.target.value;
                setDraftByTrack((prev) => ({
                  ...prev,
                  [activeProfession]: val,
                }));
              }}
            />

            {/* Live Pre-Flight Clinical Linter Warnings */}
            {liveScan.liveWarnings.length > 0 ? (
              <div className="oet-preflight-alerts" role="status">
                <div className="oet-box-label" style={{ color: '#991B1B' }}>
                  Live Pre-Flight Clinical Checks ({liveScan.liveWarnings.length})
                </div>
                <ul className="oet-verdict-reasons">
                  {liveScan.liveWarnings.slice(0, 4).map((warn) => (
                    <li key={warn}>{warn}</li>
                  ))}
                </ul>
              </div>
            ) : bodyWords >= 160 ? (
              <div className="oet-shared-note">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  Pre-flight clinical linter passed: Purpose clear, zero
                  omitted distractors, zero unsafe abbreviations detected.
                </span>
              </div>
            ) : null}

            <div className="oet-writing-submit-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  isPending ||
                  phase === 'reading_triage' ||
                  activeDraft.trim().length < 20
                }
                onClick={handleSubmitWritingEvaluation}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>
                  {isPending
                    ? 'Grading Across 6 OET Criteria...'
                    : 'Evaluate Clinical Letter (6 OET Criteria)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Submit 6-Criterion Diagnostic Scorecard & Grade A Comparison */}
      {activeEvaluation ? (
        <div className="oet-writing-scorecard" role="status">
          <div className="oet-scorecard-hero">
            <div>
              <span className="oet-gold-crest">
                <Award size={14} aria-hidden="true" />
                <span>
                  OET WRITING DIAGNOSTIC ·{' '}
                  {activeEvaluation.evaluatedBy === 'groq_llm'
                    ? 'AI CLINICAL ASSESSOR'
                    : 'DETERMINISTIC CLINICAL RUBRIC'}
                </span>
              </span>
              <div className="oet-scorecard-headline mono">
                {activeEvaluation.scaledScore} / 500 · Grade{' '}
                {activeEvaluation.grade}{' '}
                <span className="oet-scorecard-raw">
                  ({activeEvaluation.rawTotalOutOf38}/38 Raw ·{' '}
                  {activeEvaluation.scan.extraction.bodyWordCount} Body Words)
                </span>
              </div>
            </div>

            <div className="oet-cutoff-pills">
              <span
                className={`oet-cutoff-chip${activeEvaluation.gmcAhpra350Ready ? '' : ' is-alert'}`}
              >
                {activeEvaluation.gmcAhpra350Ready ? '✓' : '✕'} UK GMC / AHPRA
                350+ (Grade B)
              </span>
              <span
                className={`oet-cutoff-chip${activeEvaluation.nmc300Ready ? '' : ' is-alert'}`}
              >
                {activeEvaluation.nmc300Ready ? '✓' : '✕'} UK NMC / US ECFMG
                300+ (Grade C+)
              </span>
            </div>
          </div>

          {/* Non-Compensatory Ceiling Alerts */}
          {activeEvaluation.ceilingAlerts.length > 0 ? (
            <div className="oet-verdict-banner is-fail">
              <div className="oet-verdict-headline">
                <AlertTriangle size={17} aria-hidden="true" />
                <span>Official OET Ceiling Diagnostics</span>
              </div>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.ceilingAlerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* 6 Official OET Writing Criterion Bars */}
          <div className="oet-criteria-bars-grid">
            {CRITERION_META.map((crit) => {
              const score = activeEvaluation.criteriaScores[crit.key];
              const pct = Math.round((score / crit.maxScore) * 100);
              const note = activeEvaluation.criteriaNotes[crit.key];
              const isWeak =
                (crit.key === 'purpose' && score < 2) ||
                (crit.key !== 'purpose' && score < 5);

              return (
                <div
                  key={crit.key}
                  className={`oet-criterion-card${isWeak ? ' is-weak' : ''}`}
                >
                  <div className="oet-criterion-card-head">
                    <span className="oet-criterion-card-title">
                      {crit.label}
                    </span>
                    <span className="oet-criterion-card-score mono">
                      {score} / {crit.maxScore}
                    </span>
                  </div>
                  <div className="oet-progress-track">
                    <div
                      className={`oet-progress-fill${isWeak ? ' is-weak' : ''}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="oet-criterion-card-note">{note}</p>
                </div>
              );
            })}
          </div>

          {/* Strengths & Upgrade Actions */}
          <div className="oet-contrast-grid">
            <div className="oet-shift-box">
              <span className="oet-box-label">Clinical Strengths</span>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="oet-microcheck-card">
              <span className="oet-box-label" style={{ color: '#78350F' }}>
                High-Leverage Upgrade Actions
              </span>
              <ul className="oet-verdict-reasons">
                {activeEvaluation.upgradeActions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Collapsible Grade A (450+) Model Letter Side-by-Side Comparison */}
          <div className="oet-model-drawer">
            <div className="oet-checker-head">
              <button
                type="button"
                className="btn btn-outline-teal"
                aria-expanded={showModelComparison}
                onClick={() => setShowModelComparison((prev) => !prev)}
              >
                {showModelComparison ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )}
                <span>
                  {showModelComparison
                    ? 'Hide Grade A (450+) Model Letter'
                    : `Compare With Grade A (450+) Model Letter (${packet.modelBodyWordCount} Body Words)`}
                </span>
              </button>

              {showModelComparison ? (
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={handleToggleModelAudio}
                >
                  {isPlayingModelAudio ? (
                    <>
                      <VolumeX size={14} aria-hidden="true" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Listen to Grade A Model</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>

            {showModelComparison ? (
              <div className="oet-model-compare-grid">
                <div className="oet-model-pane">
                  <div className="oet-gap-section-heading">
                    Your Submitted Draft ({activeEvaluation.scan.extraction.bodyWordCount}{' '}
                    Body Words)
                  </div>
                  <pre className="oet-letter-pre">{activeDraft}</pre>
                </div>
                <div className="oet-model-pane is-grade-a">
                  <div className="oet-gap-section-heading">
                    Grade A (450+) Benchmark Letter ({packet.modelBodyWordCount}{' '}
                    Body Words)
                  </div>
                  <pre className="oet-letter-pre">{packet.modelGradeALetter}</pre>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Stage 4 Footer Navigation */}
      <div className="oet-stage-footer">
        <button
          type="button"
          className="btn btn-outline-teal"
          onClick={onBackToTriage}
        >
          ← Back to Triage Sprint
        </button>

        {activeEvaluation?.passed ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onProceedToRecall}
          >
            <span>Proceed to Genome Recall →</span>
          </button>
        ) : (
          <span className="oet-module-subtitle">
            Score {studio.passScaledScore}+ (Grade B) on either Medicine or
            Nursing track to mark Stage 4 complete.
          </span>
        )}
      </div>
    </section>
  );
}
