import {
  computeWhisperAcousticTelemetry,
  type WhisperSegment,
} from '../speaking/helpers.ts';
import { detectConsecutiveContentWordLifts } from './paper1-reading-evaluator.ts';
import type {
  OlevelBoardOralEvaluationResult,
  OlevelBoardOralStudioSpec,
  OlevelBoardOralSubmissionPayload,
  OlevelOralDiscourseMove,
  OlevelOralExaminerState,
  OlevelOralTurnDelta,
  OlevelScriptSignalFinding,
} from '../../types/olevel.ts';

/**
 * Deterministic Evaluator & Oral Endorsement State Machine for OB6:
 *  - Mode A: FBISE SLO 10-Item Cognitive Grammar & Poetry Stanza Reference-to-Context / Paraphrase
 *  - Mode B: Idiomatic Urdu-to-English Passage Translation (Tense Lock + 14 L1 Calque Traps)
 *  - Mode C: IGCSE 0510 Listening (Self-Correction U-Turns, Attitude & Strict Max-3-Word Gap-Fills)
 *  - Mode D: IGCSE 0510/0500 Oral Endorsement (/40 -> Grade 1 High..5) + 3-Move Adaptive Examiner Engine
 *
 * Pure, client-safe & server-safe (<2ms). Zero privileged keys or external APIs.
 */

const URDU_TRANSLATION_CALQUES: readonly {
  label: string;
  re: RegExp;
  fix: string;
}[] = [
  {
    label: 'give an exam',
    re: /\bgiv(?:e|ing|es|en)\s+(?:an?|the|their|our|his|her)\s+exam/i,
    fix: 'Use "take / sit an examination".',
  },
  {
    label: 'discussed about',
    re: /\bdiscuss(?:ed|ing|es)?\s+about\b/i,
    fix: 'Remove "about" after "discuss".',
  },
  {
    label: 'cope up with',
    re: /\bcope\s+up\s+with\b/i,
    fix: 'Use "cope with" or "manage".',
  },
  {
    label: 'return back / revert back',
    re: /\b(?:return|revert)(?:ed|ing|s)?\s+back\b/i,
    fix: 'Use "return" without "back".',
  },
  {
    label: 'according to me',
    re: /\baccording\s+to\s+me\b/i,
    fix: 'Use "in my view" or "I believe".',
  },
  {
    label: 'passed out from college/school',
    re: /\bpassed\s+out\s+from\s+(?:school|college|university)\b/i,
    fix: 'Use "graduated from" ("passed out" means fainted).',
  },
  {
    label: 'do struggle / did struggle',
    re: /\b(?:do|did|does|doing)\s+(?:hard\s+)?struggle\b/i,
    fix: 'Use "strive / work diligently / struggle".',
  },
  {
    label: 'do hard work',
    re: /\b(?:do|did|does|doing)\s+hard\s+work\b/i,
    fix: 'Use "work hard" or "toil diligently".',
  },
  {
    label: 'is/was raining since / from morning',
    re: /\b(?:is|was|are|were)\s+[a-z]+ing\s+since\b/i,
    fix: 'Use present/past perfect continuous ("has/had been ... since").',
  },
  {
    label: 'make noise (missing article "a")',
    re: /\bmak(?:e|es|ing|made)\s+noise\b/i,
    fix: 'Use "make a noise" or "create an uproar".',
  },
  {
    label: 'passing marks',
    re: /\bpassing\s+marks\b/i,
    fix: 'Use "pass marks" or "a passing grade".',
  },
  {
    label: 'real brother / cousin brother',
    re: /\b(?:real\s+brother|cousin\s+brother|cousin\s+sister)\b/i,
    fix: 'Use simply "brother" or "cousin".',
  },
  {
    label: 'entered into the room/hall',
    re: /\benter(?:ed|ing|s)?\s+into\s+(?:the\s+)?(?:room|hall|class|building|school)\b/i,
    fix: 'Remove "into" after physical "enter".',
  },
  {
    label: 'avail this opportunity (missing "of")',
    re: /\bavail\s+(?:this|the|that|every)\s+opportunity\b/i,
    fix: 'Use "make use of this opportunity" or "avail oneself of".',
  },
];

const ARCHAIC_STANZA_INVERSIONS_RE =
  /\b(?:doth|thee|thou|thy|ere|behold|o\s+my|hath|unto|whilst\s+thou)\b/gi;

const STANZA_TECHNIQUE_ONLY_RE =
  /\b(?:metaphor|simile|personification|alliteration|imagery|rhyme|rhythm|symbol)\b/i;

const STANZA_ANALYTICAL_DEPTH_RE =
  /\b(?:suggests?|implies?|symboli[sz]es?|connot(?:es|ation)|highlights?|emphasises?|emphasizes?|contrasts?|evokes?|conveys?|represents?|reflects?|reminds?\s+the\s+reader|patience|resilien|persever|craft|endur|quiet|dignity|humility)\b/i;

const ORAL_OPENING_CLAIM_RE =
  /\b(?:i\s+(?:firmly\s+)?believe|in\s+my\s+view|my\s+core\s+argument|arguably|essentially|fundamentally|the\s+key\s+issue|from\s+my\s+perspective|clearly|undoubtedly|first(?:ly)?|to\s+begin\s+with|schools?\s+(?:should|must|need\s+to)|technology\s+(?:can|cannot|should))\b/i;

const ORAL_EXAMPLE_CAUSAL_RE =
  /\b(?:for\s+example|for\s+instance|such\s+as|specifically|in\s+pakistan|in\s+our\s+schools?|in\s+classrooms?|because|consequently|therefore|as\s+a\s+result|leads?\s+to|causes?|means\s+that|when\s+students?)\b/i;

const ORAL_CONCESSION_COUNTER_RE =
  /\b(?:however|although|admittedly|on\s+the\s+other\s+hand|while\s+some\s+(?:argue|claim|worry)|critics?\s+(?:point\s+out|warn|argue)|nevertheless|yet|despite|balanced|trade-off|drawback|limitation|even\s+though|granted)\b/i;

const ORAL_ROBOTIC_OPENERS_RE =
  /\b(?:respected\s+examiner|today\s+my\s+topic\s+is|since\s+time\s+immemorial|that\s+is\s+all\s+thank\s+you)\b/i;

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[“”"]/g, ' ')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenMatches(normText: string, token: string): boolean {
  const clean = normalizeText(token);
  if (!clean) return false;
  if (clean.includes(' ') || clean.length >= 4) {
    return normText.includes(clean);
  }
  return new RegExp(`\\b${escapeRegExp(clean)}\\b`, 'i').test(normText);
}

function matchesKeywordGroups(
  text: string,
  groups: readonly (readonly string[])[]
): boolean {
  const norm = normalizeText(text);
  if (!norm) return false;
  return groups.some(
    (grp) => grp.length > 0 && grp.every((tok) => tokenMatches(norm, tok))
  );
}

export function detectUrduTranslationCalques(text: string): Array<{
  label: string;
  fix: string;
}> {
  const hits: Array<{ label: string; fix: string }> = [];
  for (const item of URDU_TRANSLATION_CALQUES) {
    if (item.re.test(text)) {
      hits.push({ label: item.label, fix: item.fix });
    }
  }
  return hits;
}

function gradeLabelFromPct(pct: number): string {
  if (pct >= 85) return 'A* / A1 Band';
  if (pct >= 75) return 'Grade A Band';
  if (pct >= 65) return 'Grade B Band';
  if (pct >= 52) return 'Grade C Band';
  return 'Needs Repair (<75%)';
}

export function mapOralMarksToEndorsementGrade(marksOutOf40: number): string {
  const clamped = Math.max(0, Math.min(40, Math.round(marksOutOf40)));
  if (clamped >= 34) return 'Grade 1 (High)';
  if (clamped >= 28) return 'Grade 2';
  if (clamped >= 22) return 'Grade 3';
  if (clamped >= 15) return 'Grade 4';
  return 'Grade 5';
}

/* ============================================================================
 * 3-Move Oral Endorsement Adaptive State Machine (for API & Client Failover)
 * ========================================================================== */

export function createInitialOlevelOralState(): OlevelOralExaminerState {
  return {
    unlockedMoves: [],
    turnCount: 0,
    unexpandedTurnCount: 0,
    monotoneRiskCount: 0,
    grade1HighReady: false,
    trajectory: [],
  };
}

export function advanceOlevelOralExaminerState(params: {
  prevState: OlevelOralExaminerState;
  candidateTranscript: string;
  durationSec?: number;
  segments?: readonly WhisperSegment[];
}): {
  nextState: OlevelOralExaminerState;
  delta: OlevelOralTurnDelta;
} {
  const { prevState, candidateTranscript, durationSec, segments } = params;
  const trimmed = candidateTranscript.trim();
  const wordCount = tokenizeWords(trimmed).length;
  const sentenceCount = trimmed
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0).length;

  const unlockedSet = new Set<OlevelOralDiscourseMove>(prevState.unlockedMoves);
  const newlyUnlocked: OlevelOralDiscourseMove[] = [];

  if (
    !unlockedSet.has('STRUCTURED_OPENING_CLAIM') &&
    wordCount >= 18 &&
    (ORAL_OPENING_CLAIM_RE.test(trimmed) || sentenceCount >= 2)
  ) {
    unlockedSet.add('STRUCTURED_OPENING_CLAIM');
    newlyUnlocked.push('STRUCTURED_OPENING_CLAIM');
  }

  if (
    !unlockedSet.has('CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM') &&
    wordCount >= 20 &&
    ORAL_EXAMPLE_CAUSAL_RE.test(trimmed)
  ) {
    unlockedSet.add('CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM');
    newlyUnlocked.push('CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM');
  }

  if (
    !unlockedSet.has('NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE') &&
    wordCount >= 22 &&
    ORAL_CONCESSION_COUNTER_RE.test(trimmed)
  ) {
    unlockedSet.add('NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE');
    newlyUnlocked.push('NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE');
  }

  const telemetry =
    typeof durationSec === 'number' && durationSec > 0
      ? computeWhisperAcousticTelemetry({
          segments,
          transcript: trimmed,
          verifiedDurationSec: durationSec,
          clientDurationSec: durationSec,
        })
      : null;

  const unexpandedRisk =
    wordCount < 24 ||
    (wordCount < 34 && sentenceCount < 2 && !/[;,]/.test(trimmed));
  const monotoneOrScriptRisk =
    ORAL_ROBOTIC_OPENERS_RE.test(trimmed) ||
    Boolean(telemetry?.teleprompterScriptRisk) ||
    Boolean(telemetry?.burstFreezeDetected);

  const turnIndex = prevState.turnCount + 1;
  const delta: OlevelOralTurnDelta = {
    turnIndex,
    candidateExcerpt: trimmed.slice(0, 220),
    newlyUnlockedMoves: newlyUnlocked,
    wordCount,
    unexpandedRisk,
    monotoneOrScriptRisk,
  };

  const unlockedMoves = Array.from(unlockedSet);
  const nextState: OlevelOralExaminerState = {
    unlockedMoves,
    turnCount: turnIndex,
    unexpandedTurnCount:
      prevState.unexpandedTurnCount + (unexpandedRisk ? 1 : 0),
    monotoneRiskCount:
      prevState.monotoneRiskCount + (monotoneOrScriptRisk ? 1 : 0),
    grade1HighReady:
      unlockedMoves.length === 3 &&
      !monotoneOrScriptRisk &&
      prevState.unexpandedTurnCount + (unexpandedRisk ? 1 : 0) <= 1,
    trajectory: [...prevState.trajectory, delta].slice(-10),
  };

  return { nextState, delta };
}

export function buildDeterministicOlevelOralFollowUp(params: {
  state: OlevelOralExaminerState;
  lastDelta: OlevelOralTurnDelta;
  topicTitle: string;
}): {
  examinerLine: string;
  targetMove: OlevelOralDiscourseMove | 'WRAP_UP';
  shouldWrapUp: boolean;
} {
  const { state, lastDelta, topicTitle } = params;
  const hasClaim = state.unlockedMoves.includes('STRUCTURED_OPENING_CLAIM');
  const hasExample = state.unlockedMoves.includes(
    'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM'
  );
  const hasConcession = state.unlockedMoves.includes(
    'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE'
  );

  if (state.turnCount >= 3 || state.grade1HighReady) {
    return {
      examinerLine: `Thank you for exploring ${topicTitle} thoughtfully across multiple angles. That completes our examiner discussion — you can now submit your Oral Endorsement audit below.`,
      targetMove: 'WRAP_UP',
      shouldWrapUp: true,
    };
  }

  if (lastDelta.unexpandedRisk && !hasClaim) {
    return {
      examinerLine: `Could you expand on your main stance regarding ${topicTitle}? Try stating a clear position first and explaining why it matters to secondary students.`,
      targetMove: 'STRUCTURED_OPENING_CLAIM',
      shouldWrapUp: false,
    };
  }

  if (!hasExample) {
    return {
      examinerLine: `That is an interesting starting point. Could you give one concrete real-world example from school or community life showing how that mechanism plays out in practice?`,
      targetMove: 'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM',
      shouldWrapUp: false,
    };
  }

  if (!hasConcession) {
    return {
      examinerLine: `I see your reasoning clearly. However, how would you respond to critics who argue the exact opposite side — what practical limitation or trade-off would you concede?`,
      targetMove: 'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE',
      shouldWrapUp: false,
    };
  }

  return {
    examinerLine: `Looking five years ahead, what single practical policy would best balance those competing pressures on ${topicTitle}?`,
    targetMove: 'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE',
    shouldWrapUp: false,
  };
}

/* ============================================================================
 * Mode A: FBISE SLO 10-Item Grammar & Poetry Stanza Paraphrase
 * ========================================================================== */

function evaluateModeASloGrammarAndStanza(
  spec: OlevelBoardOralStudioSpec,
  submission: OlevelBoardOralSubmissionPayload
): OlevelBoardOralEvaluationResult {
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  // Branch A1: 10-Item FBISE SLO Cognitive Grammar Gauntlet (ob6-l1)
  if (spec.sloGrammarQuestions && spec.sloGrammarQuestions.length > 0) {
    const answers = submission.sloAnswers ?? {};
    let correctCount = 0;
    const sloBreakdown = spec.sloGrammarQuestions.map((q) => {
      const correct = (answers[q.id] ?? '').trim() === q.correctAnswer;
      if (correct) {
        correctCount += 1;
      } else {
        findings.push({
          genomeId: 'EG-OB-07',
          severity: 'medium',
          label: `SLO Q${q.orderIndex} (${q.cognitiveLevel} · ${q.skillTag})`,
          detail: q.explanation,
        });
      }
      return {
        id: q.id,
        cognitiveLevel: q.cognitiveLevel,
        skillTag: q.skillTag,
        correct,
        explanation: q.explanation,
      };
    });

    const maxMarks = spec.sloGrammarQuestions.length;
    const overallPct = Math.round((correctCount / Math.max(1, maxMarks)) * 100);
    if (overallPct < 80) {
      criticalBlockers.push(
        `Achieved ${correctCount}/${maxMarks} (${overallPct}%) — score >= 80% on unseen SLO cognitive grammar.`
      );
    }

    return {
      mode: 'fbise_slo_grammar_and_stanza',
      marksAwarded: correctCount,
      maxMarks,
      overallPct,
      estimatedGradeLabel: gradeLabelFromPct(overallPct),
      passed: overallPct >= 80,
      criticalBlockers,
      triggeredGenomeIds: Array.from(new Set(findings.map((f) => f.genomeId))),
      findings,
      sloBreakdown,
    };
  }

  // Branch A2: Poetry Stanza Reference-to-Context & Analytical Paraphrase (ob6-l2)
  const stanza = spec.stanzaSpec;
  if (!stanza) {
    return {
      mode: 'fbise_slo_grammar_and_stanza',
      marksAwarded: 0,
      maxMarks: 10,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing stanza mark-scheme specification.'],
      triggeredGenomeIds: ['EG-OB-03'],
      findings: [],
    };
  }

  const refText = (submission.referenceContextText ?? '').trim();
  const paraText = (submission.paraphraseAnalysisText ?? '').trim();
  const stanzaSource = stanza.stanzaLines.join(' ');

  let refHits = 0;
  for (const anchor of stanza.referenceAnchors) {
    if (matchesKeywordGroups(refText, anchor.keywordGroups)) {
      refHits += 1;
    }
  }
  let paraHits = 0;
  for (const anchor of stanza.paraphraseAnchors) {
    if (matchesKeywordGroups(paraText, anchor.keywordGroups)) {
      paraHits += 1;
    }
  }

  const liftedSpans = detectConsecutiveContentWordLifts(
    paraText,
    stanzaSource,
    4
  );
  if (liftedSpans.length > 0) {
    criticalBlockers.push(
      `Verbatim poetic line lifting detected (“${liftedSpans[0]}”). Convert verse cleanly into modern prose.`
    );
    findings.push({
      genomeId: 'EG-OB-01',
      severity: 'high',
      label: 'Verbatim Stanza Line Lifting',
      detail:
        'Paraphrase poetic imagery into natural modern prose instead of copying 4+ consecutive words from the verse.',
      matchedSnippet: liftedSpans[0],
    });
  }

  const archaicHits = Array.from(
    new Set(
      (paraText.match(ARCHAIC_STANZA_INVERSIONS_RE) ?? []).map((m) =>
        m.toLowerCase()
      )
    )
  );
  if (archaicHits.length > 0) {
    findings.push({
      genomeId: 'EG-OB-08',
      severity: 'medium',
      label: 'Archaic Poetic Inversion Retained in Prose Paraphrase',
      detail: `Replace archaic verse words (“${archaicHits.join(', ')}”) with clear contemporary English syntax.`,
    });
  }

  const techniqueOnlyFlagged =
    tokenizeWords(paraText).length >= 10 &&
    STANZA_TECHNIQUE_ONLY_RE.test(paraText) &&
    !STANZA_ANALYTICAL_DEPTH_RE.test(paraText);
  if (techniqueOnlyFlagged) {
    criticalBlockers.push(
      'Bare poetic device naming without explaining thematic meaning or imagery effect (EG-OB-03).'
    );
    findings.push({
      genomeId: 'EG-OB-03',
      severity: 'high',
      label: 'Technique-Spotting Without Thematic Meaning',
      detail:
        'Connect any poetic image or metaphor directly to the stanza’s human theme and emotional significance.',
    });
  }

  const maxRef = stanza.referenceAnchors.length;
  const maxPara = stanza.paraphraseAnchors.length;
  const referenceMarks = Math.min(maxRef, refHits);
  let paraphraseMarks = Math.min(maxPara, paraHits);
  if (liftedSpans.length > 0) {
    paraphraseMarks = Math.max(0, paraphraseMarks - liftedSpans.length);
  }
  if (techniqueOnlyFlagged) {
    paraphraseMarks = Math.min(paraphraseMarks, 1);
  }

  const maxMarks = maxRef + maxPara;
  const marksAwarded = referenceMarks + paraphraseMarks;
  const overallPct = Math.round((marksAwarded / Math.max(1, maxMarks)) * 100);

  return {
    mode: 'fbise_slo_grammar_and_stanza',
    marksAwarded,
    maxMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds: Array.from(new Set(findings.map((f) => f.genomeId))),
    findings,
    stanzaBreakdown: {
      referenceMarks,
      maxReferenceMarks: maxRef,
      paraphraseMarks,
      maxParaphraseMarks: maxPara,
      liftedSpans,
      archaicInversionHits: archaicHits,
      techniqueOnlyFlagged,
    },
  };
}

/* ============================================================================
 * Mode B: Idiomatic Urdu-to-English Passage Translation (ob6-l3)
 * ========================================================================== */

function evaluateModeBUrduTranslation(
  spec: OlevelBoardOralStudioSpec,
  submission: OlevelBoardOralSubmissionPayload
): OlevelBoardOralEvaluationResult {
  const trSpec = spec.translationSpec;
  if (!trSpec) {
    return {
      mode: 'urdu_to_english_translation',
      marksAwarded: 0,
      maxMarks: 15,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing Urdu translation rubric.'],
      triggeredGenomeIds: ['EG-OB-08'],
      findings: [],
    };
  }

  const draft = (submission.englishTranslationText ?? '').trim();
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  const matchedClauseLabels: string[] = [];
  const missedClauseLabels: string[] = [];
  for (const anchor of trSpec.clauseAnchors) {
    if (matchesKeywordGroups(draft, anchor.keywordGroups)) {
      matchedClauseLabels.push(anchor.label);
    } else {
      missedClauseLabels.push(anchor.label);
    }
  }

  const calqueHits = detectUrduTranslationCalques(draft);
  if (calqueHits.length > 0) {
    criticalBlockers.push(
      `Literal Urdu-to-English calque detected (“${calqueHits[0]!.label}”).`
    );
    for (const hit of calqueHits) {
      findings.push({
        genomeId: 'EG-OB-08',
        severity: 'high',
        label: `Urdu-to-English L1 Calque: “${hit.label}”`,
        detail: hit.fix,
      });
    }
  }

  // Narrative / Past-Habitual Tense Lock (EG-OB-10)
  const pastSignals = (
    draft.match(
      /\b(?:used\s+to|would\s+[a-z]+|walked|gathered|studied|borrowed|worked|graduated|sat|took|discussed|returned|taught|saved|lived|kept|listened|shared)\b/gi
    ) ?? []
  ).length;
  const presentDriftSignals = (
    draft.match(
      /\b(?:walks|gathers|studies|borrows|works|graduates|sits|takes|discusses|returns|teaches|saves|lives|keeps|listens|shares|go\s+every\s+evening|study\s+together\s+every)\b/gi
    ) ?? []
  ).length;

  const tenseLockPassed =
    trSpec.requiredAnchorTense === 'past'
      ? pastSignals >= 2 && presentDriftSignals <= 1
      : presentDriftSignals >= 1;

  if (!tenseLockPassed && tokenizeWords(draft).length >= 15) {
    criticalBlockers.push(
      `Tense lock breached (${trSpec.tenseGuidance}).`
    );
    findings.push({
      genomeId: 'EG-OB-10',
      severity: 'high',
      label: 'Urdu Past-Habitual / Historical Tense Mismatch',
      detail: trSpec.tenseGuidance,
    });
  }

  const maxClauseMarks = trSpec.clauseAnchors.length * 2; // 10 marks for 5 clauses
  const clauseMarks = matchedClauseLabels.length * 2;
  let idiomMarks = 5;
  if (!tenseLockPassed) idiomMarks -= 2;
  idiomMarks -= Math.min(4, calqueHits.length * 2);
  idiomMarks = Math.max(0, idiomMarks);

  const maxMarks = maxClauseMarks + 5; // 15 marks
  const marksAwarded = Math.min(maxMarks, clauseMarks + idiomMarks);
  const overallPct = Math.round((marksAwarded / Math.max(1, maxMarks)) * 100);

  return {
    mode: 'urdu_to_english_translation',
    marksAwarded,
    maxMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds: Array.from(new Set(findings.map((f) => f.genomeId))),
    findings,
    translationBreakdown: {
      matchedClauseLabels,
      missedClauseLabels,
      calqueHits: calqueHits.map((c) => c.label),
      tenseLockPassed,
    },
  };
}

/* ============================================================================
 * Mode C: IGCSE 0510 Paper 2 Listening (U-Turn Traps & Max-3-Word Gap-Fills)
 * ========================================================================== */

function evaluateModeCListening0510(
  spec: OlevelBoardOralStudioSpec,
  submission: OlevelBoardOralSubmissionPayload
): OlevelBoardOralEvaluationResult {
  const listSpec = spec.listeningSpec;
  if (!listSpec) {
    return {
      mode: 'igcse_0510_listening',
      marksAwarded: 0,
      maxMarks: 8,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing IGCSE 0510 Listening specification.'],
      triggeredGenomeIds: ['EG-OB-09'],
      findings: [],
    };
  }

  const answers = submission.listeningAnswers ?? {};
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];
  let correctCount = 0;

  const listeningBreakdown = listSpec.questions.map((q) => {
    const raw = (answers[q.id] ?? '').trim();
    const norm = normalizeText(raw);
    const wc = tokenizeWords(raw).length;

    let exceededWordLimit = false;
    let hitDistractorTrap = false;
    let correct = false;

    if (q.questionType === 'gap_fill') {
      const limit = q.maxWords ?? 3;
      if (wc > limit) {
        exceededWordLimit = true;
        correct = false;
        criticalBlockers.push(
          `Q${q.orderIndex} exceeded the strict max-${limit}-word 0510 gap-fill ceiling (${wc} words -> 0 marks).`
        );
        findings.push({
          genomeId: 'EG-OB-09',
          severity: 'high',
          label: `Q${q.orderIndex} Exceeded Max-${limit}-Word Gap-Fill Limit`,
          detail: `IGCSE 0510 awards 0 marks whenever a gap-fill response exceeds ${limit} words.`,
        });
      } else {
        const patterns = q.acceptedGapPatterns ?? [q.correctAnswer];
        correct = patterns.some((p) => norm === normalizeText(p) || norm.includes(normalizeText(p)));
        if (!correct) {
          hitDistractorTrap = (q.distractorTrapWords ?? []).some((d) =>
            norm.includes(normalizeText(d))
          );
          findings.push({
            genomeId: 'EG-OB-09',
            severity: 'medium',
            label: hitDistractorTrap
              ? `Q${q.orderIndex} Caught by Speaker Self-Correction Trap`
              : `Q${q.orderIndex} Missed Listening Detail`,
            detail: q.explanation,
          });
        }
      }
    } else {
      correct = raw === q.correctAnswer;
      if (!correct) {
        findings.push({
          genomeId: 'EG-OB-09',
          severity: 'medium',
          label: `Q${q.orderIndex} (${q.trapBadge}) Missed`,
          detail: q.explanation,
        });
      }
    }

    if (correct) correctCount += 1;

    return {
      id: q.id,
      orderIndex: q.orderIndex,
      correct,
      exceededWordLimit,
      hitDistractorTrap,
      explanation: q.explanation,
    };
  });

  const maxMarks = listSpec.questions.length;
  const overallPct = Math.round((correctCount / Math.max(1, maxMarks)) * 100);

  return {
    mode: 'igcse_0510_listening',
    marksAwarded: correctCount,
    maxMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds: Array.from(new Set(findings.map((f) => f.genomeId))),
    findings,
    listeningBreakdown,
  };
}

/* ============================================================================
 * Mode D: IGCSE 0510/0500 Oral Endorsement (/40 -> Grade 1 High..5) & 2-Up Viva
 * ========================================================================== */

function evaluateModeDOralEndorsement(
  spec: OlevelBoardOralStudioSpec,
  submission: OlevelBoardOralSubmissionPayload
): OlevelBoardOralEvaluationResult {
  const turns = (submission.oralTranscriptTurns ?? []).filter(
    (t) => t.text.trim().length > 0
  );
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  // Re-run deterministic state machine across submitted turns (tamper-proof server grading!)
  let state = createInitialOlevelOralState();
  let totalWords = 0;
  for (const t of turns) {
    totalWords += tokenizeWords(t.text).length;
    const res = advanceOlevelOralExaminerState({
      prevState: state,
      candidateTranscript: t.text,
      durationSec: t.durationSec,
    });
    state = res.nextState;
  }

  const combinedText = turns.map((t) => t.text).join(' ');
  const calques = detectUrduTranslationCalques(combinedText);
  const monotoneOrUnexpandedFlagged =
    totalWords < 55 ||
    state.monotoneRiskCount > 0 ||
    (turns.length > 0 && state.unexpandedTurnCount >= Math.ceil(turns.length * 0.6));

  if (monotoneOrUnexpandedFlagged) {
    criticalBlockers.push(
      'Under-expanded or robotic/scripted delivery detected (EG-OB-12): develop every answer across Claim -> Example -> Concession.'
    );
    findings.push({
      genomeId: 'EG-OB-12',
      severity: 'high',
      label: 'Monotone Recitation or Under-Expanded Oral Response',
      detail:
        'Avoid robotic memorized openers or single-clause replies; sustain natural multi-clause development across 3 turns.',
    });
  }

  if (calques.length > 0) {
    findings.push({
      genomeId: 'EG-OB-08',
      severity: 'medium',
      label: `Spoken L1 Calque Detected (“${calques[0]!.label}”)`,
      detail: calques[0]!.fix,
    });
  }

  if (!state.unlockedMoves.includes('NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE')) {
    findings.push({
      genomeId: 'EG-OB-05',
      severity: 'medium',
      label: 'Missing Balanced Counter-Argument / Concession in Probing',
      detail:
        'Address the examiner’s counter-angle explicitly ("Although critics worry..., however...") for Grade 1 High.',
    });
  }

  // Score across 4 Cambridge IGCSE Oral Endorsement criteria (/10 each = /40)
  const structureDevelopmentMarks = Math.min(
    10,
    Math.max(
      2,
      (state.unlockedMoves.includes('STRUCTURED_OPENING_CLAIM') ? 4 : 1) +
        (state.unlockedMoves.includes('CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM')
          ? 3
          : 1) +
        (totalWords >= 110 ? 3 : totalWords >= 70 ? 2 : 0)
    )
  );

  const uniqueContentWords = new Set(
    normalizeText(combinedText)
      .split(/\s+/)
      .filter((w) => w.length >= 5)
  ).size;
  const vocabRegisterMarks = Math.min(
    10,
    Math.max(
      2,
      (uniqueContentWords >= 32 ? 9 : uniqueContentWords >= 20 ? 7 : 4) +
        (calques.length === 0 ? 1 : -2)
    )
  );

  const peerBonus =
    spec.oralSpec?.supportsCoopLab &&
    (submission.peerChecklistCompletedIds?.length ?? 0) >= 3
      ? 1
      : 0;
  const interactiveResponsivenessMarks = Math.min(
    10,
    Math.max(
      2,
      (turns.length >= 2 ? 4 : 2) +
        (state.unlockedMoves.includes('NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE')
          ? 4
          : 1) +
        (turns.length >= 3 ? 1 : 0) +
        peerBonus
    )
  );

  const prosodyFlowMarks = Math.min(
    10,
    Math.max(
      2,
      (monotoneOrUnexpandedFlagged ? 4 : 8) +
        (state.monotoneRiskCount === 0 && totalWords >= 80 ? 2 : 0)
    )
  );

  const totalOutOf40 =
    structureDevelopmentMarks +
    vocabRegisterMarks +
    interactiveResponsivenessMarks +
    prosodyFlowMarks;
  const endorsementGradeLabel = mapOralMarksToEndorsementGrade(totalOutOf40);
  const overallPct = Math.round((totalOutOf40 / 40) * 100);

  return {
    mode: 'oral_endorsement_and_coop_viva',
    marksAwarded: totalOutOf40,
    maxMarks: 40,
    overallPct,
    estimatedGradeLabel: endorsementGradeLabel,
    passed:
      totalOutOf40 >= 30 &&
      state.unlockedMoves.length >= 2 &&
      criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds: Array.from(new Set(findings.map((f) => f.genomeId))),
    findings,
    oralBreakdown: {
      structureDevelopmentMarks,
      vocabRegisterMarks,
      interactiveResponsivenessMarks,
      prosodyFlowMarks,
      totalOutOf40,
      endorsementGradeLabel,
      unlockedMoves: state.unlockedMoves,
      monotoneOrUnexpandedFlagged,
    },
  };
}

export function evaluateOlevelBoardOralSubmission(
  spec: OlevelBoardOralStudioSpec,
  submission: OlevelBoardOralSubmissionPayload
): OlevelBoardOralEvaluationResult {
  if (spec.mode === 'fbise_slo_grammar_and_stanza') {
    return evaluateModeASloGrammarAndStanza(spec, submission);
  }
  if (spec.mode === 'urdu_to_english_translation') {
    return evaluateModeBUrduTranslation(spec, submission);
  }
  if (spec.mode === 'igcse_0510_listening') {
    return evaluateModeCListening0510(spec, submission);
  }
  return evaluateModeDOralEndorsement(spec, submission);
}
