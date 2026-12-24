import type {
  CareerAcousticProsodyInput,
  CareerCrossRoundDuplicatePair,
  CareerCrossRoundDuplicateReport,
  CareerErrorGenomeId,
  CareerExperienceTier,
  CareerResumeBulletAuditItem,
  CareerResumeBulletsAnalysis,
  CareerReverseInterviewQaEvaluation,
  CareerReverseQaArchetype,
  CareerReverseQaTrap,
  CareerSpokenPitchEvaluation,
  CareerStoryVaultAlignmentEvaluation,
  CareerStoryVaultCard,
  CareerTrackId,
} from '../../types/career.ts';
import {
  analyzeCareerTranscriptSignals,
  resolveExperienceTierCalibration,
} from './rubric-math.ts';

/**
 * Pure, deterministic (<2ms), client-safe Wave DEPTH-2 practitioner engine:
 * - Mechanism A (Gap H2): CV Bullet-to-STAR Gap Analyzer with zero-fabrication draft export
 * - Mechanism B (Gap T2): Live 60–75s Spoken C1 Pitch Evaluator (Present -> Past -> Future)
 * - Mechanism C (Gap I3): Final-5-Minute Reverse Interviewing Q&A Evaluator
 * - Mechanism D (Gap I1): Cross-Round Story Recycling Forensics & 6-Story Vault Alignment
 */

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/* ============================================================================
 * Mechanism A — CV Bullet-to-STAR Gap Analyzer (Gap H2)
 * ========================================================================== */

const CV_DUTY_LISTING_RE =
  /^(?:[-•*]\s*)?(?:responsible\s+for|duties\s+included|worked\s+on|helped\s+(?:with|in)|assisted\s+(?:with|in)|involved\s+in|participated\s+in|tasked\s+with|handled|member\s+of)\b/i;

const CV_STRONG_ACTION_VERB_RE =
  /^(?:[-•*]\s*)?(?:architected|built|led|redesigned|cut|reduced|eliminated|automated|migrated|negotiated|launched|triaged|standardized|standardised|authored|spearheaded|optimized|optimised|resolved|delivered|scaled|audited|piloted)\b/i;

const CV_MECHANISM_OR_TRADEOFF_RE =
  /\b(?:by\s+[a-z]+ing|using\s+[a-z0-9]|via\s+[a-z0-9]|replacing|rather\s+than|instead\s+of|across\s+\d|cutting|reducing|eliminating|through\s+[a-z0-9]|while\s+[a-z]+ing)\b/i;

function stripBulletPrefix(line: string): string {
  return line
    .trim()
    .replace(/^(?:[-•*]|\d+[.)])\s+/, '')
    .trim();
}

export function analyzeResumeBulletsToStar(
  bulletsText: string,
  experienceTier: CareerExperienceTier = 'early_career'
): CareerResumeBulletsAnalysis {
  const rawLines = bulletsText
    .split(/\r?\n/)
    .map((line) => stripBulletPrefix(line))
    .filter((line) => line.length >= 4)
    .slice(0, 5);

  if (rawLines.length === 0) {
    return {
      bullets: [],
      readinessScorePct: 0,
      dutyListingCount: 0,
      unanchoredMetricCount: 0,
      strongActionCount: 0,
      suggestedStoryVaultDraft: {
        storyTitle: '',
        situationStakes: '',
        personalIActions: '',
        quantifiedMetricResult: '[VERIFY METRIC: before -> after delta across N users/requests]',
        transferableReflection: '',
      },
    };
  }

  const tierCal = resolveExperienceTierCalibration(experienceTier);
  const bullets: CareerResumeBulletAuditItem[] = [];
  let dutyListingCount = 0;
  let unanchoredMetricCount = 0;
  let strongActionCount = 0;
  const verifiedMetricsPool: string[] = [];

  for (const line of rawLines) {
    const sig = analyzeCareerTranscriptSignals(line);
    const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(line);
    const hasDutyListingTrap = CV_DUTY_LISTING_RE.test(line);
    const hasStrongActionVerb = CV_STRONG_ACTION_VERB_RE.test(line);
    const hasAnchoredMetric = sig.metricHasBaselineOrDenominator || hasVerifyTag;
    const hasMechanismOrTradeoff = CV_MECHANISM_OR_TRADEOFF_RE.test(line);

    if (hasDutyListingTrap) dutyListingCount += 1;
    if (hasStrongActionVerb) strongActionCount += 1;
    if (!hasAnchoredMetric) unanchoredMetricCount += 1;

    if (hasAnchoredMetric && sig.quantifiedMetricMatches.length > 0) {
      verifiedMetricsPool.push(...sig.quantifiedMetricMatches);
    }

    let score = 20;
    if (!hasDutyListingTrap) score += 20;
    else score -= 15;
    if (hasStrongActionVerb) score += 25;
    if (hasAnchoredMetric) score += 30;
    else if (sig.quantifiedMetricMatches.length > 0) score += 12;
    if (hasMechanismOrTradeoff) score += 15;

    const defectBadges: string[] = [];
    if (hasDutyListingTrap) defectBadges.push('Duty-Listed Passive');
    if (!hasStrongActionVerb) defectBadges.push('Weak Ownership Verb');
    if (!hasAnchoredMetric) {
      defectBadges.push(
        sig.unanchoredRelativeMetricOnly
          ? 'Unanchored % (Needs Baseline)'
          : 'Missing Baseline/Denominator'
      );
    }
    if (!hasMechanismOrTradeoff) defectBadges.push('Missing Mechanism / Trade-Off');
    if (
      tierCal.requiresSystemicLeverageForSeniorBar &&
      sig.systemicOrgLeverageSignals.length === 0
    ) {
      defectBadges.push('Senior Scope: Add Cross-Team Leverage');
      score = Math.min(score, 78);
    }

    const bulletScorePct = Math.round(clamp(score, 5, 100));

    let coachingTip: string;
    if (hasDutyListingTrap) {
      coachingTip =
        'Replace passive duty phrasing ("Responsible for / Helped with") with the exact verb you personally owned plus a baseline-to-outcome metric.';
    } else if (!hasAnchoredMetric) {
      coachingTip =
        'Anchor the scale with a real before -> after delta or volume (or insert [VERIFY METRIC] until verified — never invent numbers).';
    } else if (!hasMechanismOrTradeoff) {
      coachingTip =
        'Add HOW you achieved it ("by redesigning...", "rather than...") so interviewers see judgment under constraints.';
    } else {
      coachingTip =
        'High-signal CV bullet ready to expand into a 20/60/20 STAR story with one rejected alternative.';
    }

    bullets.push({
      rawBullet: line,
      hasDutyListingTrap,
      hasStrongActionVerb,
      hasAnchoredMetric,
      hasMechanismOrTradeoff,
      bulletScorePct,
      defectBadges,
      coachingTip,
    });
  }

  const readinessScorePct = Math.round(
    bullets.reduce((sum, b) => sum + b.bulletScorePct, 0) / bullets.length
  );

  // Build zero-fabrication draft for the 6-Story Personal Vault
  const bestBullet = [...bullets].sort(
    (a, b) => b.bulletScorePct - a.bulletScorePct
  )[0]!;
  const cleanedSubject = bestBullet.rawBullet
    .replace(CV_DUTY_LISTING_RE, '')
    .trim();
  const storyTitle = (cleanedSubject || bestBullet.rawBullet)
    .replace(/^[a-z]/, (c) => c.toUpperCase())
    .slice(0, 96);

  const actionLines = bullets.map((b) => {
    const core = b.rawBullet.replace(CV_DUTY_LISTING_RE, '').trim();
    return b.hasDutyListingTrap
      ? `I took direct ownership of ${core.charAt(0).toLowerCase()}${core.slice(1)} — choosing [specific mechanism] over [rejected alternative].`
      : `I ${b.rawBullet.charAt(0).toLowerCase()}${b.rawBullet.slice(1)}`;
  });

  const uniqueMetrics = Array.from(new Set(verifiedMetricsPool));
  const quantifiedMetricResult =
    uniqueMetrics.length > 0
      ? `Verified CV outcome anchors: ${uniqueMetrics.slice(0, 4).join(', ')} (confirm exact before -> after baseline & denominator before call day).`
      : '[VERIFY METRIC: state real before -> after delta, hours saved, or volume across N users/requests/patients — zero invented numbers]';

  const transferableReflection = tierCal.requiresSystemicLeverageForSeniorBar
    ? 'Looking back, I codified this fix into a cross-team runbook / guardrail so partner squads prevent regressions automatically.'
    : 'Looking back, I standardized a lightweight pre-release check so the same bottleneck does not recur.';

  return {
    bullets,
    readinessScorePct,
    dutyListingCount,
    unanchoredMetricCount,
    strongActionCount,
    suggestedStoryVaultDraft: {
      storyTitle,
      situationStakes: `Context & constraint behind "${storyTitle}" — keep Situation <= 20% (dated quarter, core bottleneck, and what was at risk).`,
      personalIActions: actionLines.join(' '),
      quantifiedMetricResult,
      transferableReflection,
    },
  };
}

/* ============================================================================
 * Mechanism B — Live 60–75s Spoken C1 Pitch Evaluator (Gap T2)
 * ========================================================================== */

const CHRONOLOGICAL_BIO_BLOAT_RE =
  /\b(?:i\s+was\s+born\s+in|born\s+and\s+raised|passed\s+(?:my\s+)?(?:matric|fsc|o-?levels?|a-?levels?)|completed\s+(?:my\s+)?(?:matric|fsc|intermediate|high\s+school)|let\s+me\s+start\s+from\s+(?:my\s+)?(?:childhood|school|o-?levels?|matric)|my\s+name\s+is\s+[a-z]+[,.]?\s+(?:and\s+)?i\s+(?:was\s+born|completed\s+matric|passed\s+matric|graduated\s+from\s+high\s+school))\b/i;

const PRESENT_IDENTITY_HOOK_RE =
  /\b(?:currently|right\s+now|today\s+i|at\s+present|i\s+(?:am\s+(?:a|an|currently)|work\s+as|lead|own|manage|coordinate|engineer|practice|serve\s+as|speciali[sz]e\s+in)|over\s+the\s+past\s+\d+|for\s+the\s+past\s+\d+|in\s+my\s+current\s+role)\b/i;

const PITCH_PERSONAL_PROOF_VERB_RE =
  /\bI\s+(?:personally\s+)?(?:architected|led|built|designed|redesigned|isolated|audited|proposed|decided|negotiated|escalated|refactored|shipped|resolved|authored|aligned|coordinated|prioriti[sz]ed|implemented|created|rebuilt|launched|migrated|standardized|standardised|validated|reviewed|cut|reduced|saved|drove|owned|lifted|automated|scaled|delivered|co-designed|simplified|piloted|mentored|improved|eliminated|established)\b/i;

const FUTURE_ROLE_ALIGNMENT_RE =
  /\b(?:what\s+excites\s+me|what\s+draws\s+me|next\s+step|looking\s+(?:to|forward\s+to)\s+(?:bring|apply|join|contribute|scale|own)|eager\s+to\s+(?:bring|apply|contribute|join)|aiming\s+to\s+(?:bring|apply|contribute|scale)|why\s+(?:your|this)\s+(?:team|role|platform|trust|panel|program)|your\s+(?:team|role|platform|roadmap|trust|launch|expansion|mission|fellowship|programme|program)|bring(?:ing)?\s+that\s+(?:exact\s+)?(?:mix|experience|discipline|focus|rigor)\s+to|excited\s+(?:about|to\s+join)|equips\s+me\s+(?:directly\s+)?to)\b/i;

export interface EvaluateCareerSpokenPitchInput {
  transcript: string;
  durationSec?: number;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
  expectedTrack?: CareerTrackId;
}

export function evaluateCareerSpokenPitch(
  input: EvaluateCareerSpokenPitchInput
): CareerSpokenPitchEvaluation {
  const trimmed = input.transcript.trim();
  const signals = analyzeCareerTranscriptSignals(
    trimmed,
    input.durationSec,
    input.acousticTelemetry
  );
  const tier = input.experienceTier ?? 'early_career';
  const tierCal = resolveExperienceTierCalibration(tier);

  const opening28 = trimmed.split(/\s+/).filter(Boolean).slice(0, 28).join(' ');
  const chronologicalBioBloatDetected =
    CHRONOLOGICAL_BIO_BLOAT_RE.test(trimmed);
  const presentHookDetected =
    !chronologicalBioBloatDetected && PRESENT_IDENTITY_HOOK_RE.test(opening28);

  const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(trimmed);
  const pastProofWithMetricDetected =
    PITCH_PERSONAL_PROOF_VERB_RE.test(trimmed) &&
    !signals.hasCollectiveWeMasking &&
    (signals.quantifiedMetricMatches.length > 0 || hasVerifyTag);

  const futureAlignmentDetected = FUTURE_ROLE_ALIGNMENT_RE.test(trimmed);

  const inWordWindow = signals.wordCount >= 45 && signals.wordCount <= 195;
  const executiveProsody =
    inWordWindow &&
    signals.politenessRegisterStatus === 'balanced_executive_parity' &&
    signals.passiveEvasionMatches.length === 0 &&
    !signals.acousticBurstFreezeDetected &&
    !signals.acousticTeleprompterRisk &&
    (signals.wpmStatus === 'optimal_125_155' || signals.wpmStatus === 'unknown');

  const genomeSet = new Set<CareerErrorGenomeId>(
    signals.triggeredErrorGenomeIds
  );
  const coachingFlags: string[] = [...signals.coachingFlags];

  let score = 2.15;
  let overallCap = 5.0;

  if (signals.wordCount < 35) {
    overallCap = Math.min(overallCap, 2.2);
    coachingFlags.push(
      'Pitch is under 35 words — aim for a crisp 60–75s Present -> Past Proof -> Future Role Alignment arc (70–160 words).'
    );
  }

  if (chronologicalBioBloatDetected) {
    score -= 0.75;
    overallCap = Math.min(overallCap, 2.9);
    genomeSet.add('eg_car_03_chronological_backstory_bloat');
    coachingFlags.push(
      'Chronological biography bloat detected ("born in / matric / high school") — open in the PRESENT with your highest-signal scope, then Past quantified proof, then Future fit.'
    );
  } else if (presentHookDetected) {
    score += 0.85;
  } else {
    coachingFlags.push(
      'Open inside the first 25 words with your PRESENT scope ("Currently I own..." / "Over the past two years I led...").'
    );
  }

  if (pastProofWithMetricDetected) {
    score += 0.85;
    if (signals.metricHasBaselineOrDenominator || hasVerifyTag) {
      score += 0.25;
    }
  } else {
    genomeSet.add('eg_car_02_result_metric_amputation');
    coachingFlags.push(
      'Anchor your Past beat with one personal "I" action verb plus a baseline-to-outcome metric (or [VERIFY METRIC]).'
    );
  }

  if (futureAlignmentDetected) {
    score += 0.7;
  } else {
    coachingFlags.push(
      'Close with a crisp Future bridge explaining why this exact team, role, or fellowship is your logical next step.'
    );
  }

  if (inWordWindow) {
    score += 0.2;
  } else if (signals.wordCount > 195) {
    score -= 0.35;
    genomeSet.add('eg_car_03_chronological_backstory_bloat');
    coachingFlags.push(
      `Pitch length (${signals.wordCount} words) risks running past 75 seconds — tighten to 90–160 words.`
    );
  }

  if (executiveProsody) {
    score += 0.25;
  }

  if (signals.hasCollectiveWeMasking) {
    overallCap = Math.min(overallCap, 3.2);
  }
  if (signals.politenessRegisterStatus === 'over_deferential_servile') {
    overallCap = Math.min(overallCap, 3.0);
  } else if (
    signals.politenessRegisterStatus === 'unmitigated_blunt_imperative'
  ) {
    overallCap = Math.min(overallCap, 3.1);
  }
  if (signals.acousticBurstFreezeDetected) {
    score -= 0.35;
  }
  if (signals.acousticTeleprompterRisk) {
    score -= 0.35;
  }

  let seniorityCalibrationNote: string | undefined;
  if (tier === 'fresh_grad') {
    if (!chronologicalBioBloatDetected && signals.wordCount >= 45) {
      score += 0.1;
    }
    seniorityCalibrationNote =
      'Fresh Grad pitch calibration: credits applied capstones, internships, and clinical rotations cleanly.';
  } else if (
    tier === 'senior_lead' &&
    signals.systemicOrgLeverageSignals.length === 0
  ) {
    seniorityCalibrationNote =
      'Senior/Lead tip: mention multi-team scope, architecture/governance ownership, or org-level SLA impact in your Present hook.';
  }

  const overallBars = round2(clamp(Math.min(score, overallCap), 1, 5));
  const pillarCount = [
    presentHookDetected,
    pastProofWithMetricDetected,
    futureAlignmentDetected,
  ].filter(Boolean).length;

  const minPassBars =
    tier === 'fresh_grad' ? Math.max(3.5, 3.65 + tierCal.targetBarsOffset) : 3.65;
  const passed =
    !chronologicalBioBloatDetected &&
    !signals.hasCollectiveWeMasking &&
    signals.politenessRegisterStatus === 'balanced_executive_parity' &&
    signals.wordCount >= 45 &&
    ((overallBars >= minPassBars && pillarCount === 3) ||
      (overallBars >= 3.8 && pillarCount >= 2));

  return {
    overallBars,
    passed,
    presentHookDetected,
    chronologicalBioBloatDetected,
    pastProofWithMetricDetected,
    futureAlignmentDetected,
    pillarChecklist: {
      presentHook: presentHookDetected,
      pastProof: pastProofWithMetricDetected,
      futureAlignment: futureAlignmentDetected,
      executiveProsody,
    },
    signals,
    coachingFlags: Array.from(new Set(coachingFlags)).slice(0, 4),
    triggeredErrorGenomeIds: Array.from(genomeSet),
    ...(seniorityCalibrationNote ? { seniorityCalibrationNote } : {}),
  };
}

/* ============================================================================
 * Mechanism C — Final-5-Minute Reverse Interviewing Q&A Evaluator (Gap I3)
 * ========================================================================== */

const REVERSE_QA_DEFERENTIAL_VALIDATION_RE =
  /\b(?:how\s+did\s+i\s+(?:do|perform)|did\s+i\s+pass|am\s+i\s+selected|will\s+i\s+get\s+(?:the\s+job|selected|hired)|respected\s+(?:sir|madam|panel)|please\s+give\s+me\s+a\s+chance|any\s+feedback\s+on\s+whether\s+i\s+passed)\b/i;

const REVERSE_QA_PREMATURE_PERKS_BASIC_RE =
  /\b(?:what\s+does\s+your\s+company\s+do|who\s+is\s+your\s+ceo|how\s+many\s+paid\s+leaves?|when\s+do\s+i\s+get\s+promoted|work\s+from\s+home\s+days\s+off|how\s+much\s+vacation\s+do\s+i\s+get|do\s+you\s+offer\s+free\s+lunch)\b/i;

const REVERSE_QA_FIRST_90_DAYS_RE =
  /\b(?:90\s+days|first\s+(?:three|six|3|6)\s+months|distinguish(?:es)?\s+a\s+good|separates?\s+(?:someone\s+who|a\s+good)|strong\s+hire|measure\s+success|onboarding\s+milestone|truly\s+excels?|top\s+performer)\b/i;

const REVERSE_QA_BOTTLENECK_TRADEOFF_RE =
  /\b(?:biggest\s+(?:bottleneck|challenge|risk|priority)|toughest\s+trade-?off|trade-?offs?|technical\s+debt|priorit(?:y|ies)|challenges?|roadmap|clinical\s+governance|audit|reliability\s+risk|scaling\s+constraint|bottlenecks?)\b/i;

const REVERSE_QA_TEAM_CULTURE_RE =
  /\b(?:disagree|escalat(?:e|ion|ing)|cross-?functional|post-?mortems?|feedback|collaboration|how\s+does\s+the\s+team\s+decide|decision-?making|psychological\s+safety|peer\s+review|mentor(?:ing|ship))\b/i;

export function evaluateReverseInterviewQuestions(
  questionText: string
): CareerReverseInterviewQaEvaluation {
  const clean = questionText.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const questionMarks = (clean.match(/\?/g) ?? []).length;
  const questionCount = clean.length === 0 ? 0 : Math.max(1, questionMarks);

  const detectedArchetypes: CareerReverseQaArchetype[] = [];
  if (REVERSE_QA_FIRST_90_DAYS_RE.test(clean)) {
    detectedArchetypes.push('first_90_days_success_metrics');
  }
  if (REVERSE_QA_BOTTLENECK_TRADEOFF_RE.test(clean)) {
    detectedArchetypes.push('bottleneck_or_strategic_tradeoff');
  }
  if (REVERSE_QA_TEAM_CULTURE_RE.test(clean)) {
    detectedArchetypes.push('team_decision_culture');
  }

  const detectedTraps: CareerReverseQaTrap[] = [];
  if (REVERSE_QA_DEFERENTIAL_VALIDATION_RE.test(clean)) {
    detectedTraps.push('deferential_validation_trap');
  }
  if (REVERSE_QA_PREMATURE_PERKS_BASIC_RE.test(clean)) {
    detectedTraps.push('premature_perks_or_basic_google_trap');
  }
  if (
    wordCount < 7 ||
    (wordCount < 10 &&
      /^(?:is|are|do|does|did|can|will|have)\b/i.test(clean) &&
      detectedArchetypes.length === 0)
  ) {
    detectedTraps.push('closed_yes_no_low_signal');
  }

  let score = wordCount < 3 ? 1.2 : 2.75;
  if (detectedArchetypes.length >= 1) score += 1.25;
  if (detectedArchetypes.length >= 2) score += 0.55;
  if (
    wordCount >= 10 &&
    /\b(?:what|how|which|where|could\s+you\s+share)\b/i.test(clean)
  ) {
    score += 0.25;
  }

  let cap = 5.0;
  if (detectedTraps.length > 0) {
    score -= detectedTraps.length * 1.25;
    cap = Math.min(cap, 2.4);
  }

  const reverseQaBars = round2(clamp(Math.min(score, cap), 1, 5));
  const passed = reverseQaBars >= 3.7 && detectedTraps.length === 0;

  const coachingFeedback: string[] = [];
  const upgradeSuggestions: string[] = [];

  if (detectedTraps.includes('deferential_validation_trap')) {
    coachingFeedback.push(
      'Validation-seeking trap detected ("how did I do / did I pass / Respected Sir") — asking panelists to grade you live lowers peer authority.'
    );
    upgradeSuggestions.push(
      'Ask forward-looking role questions instead: "What separates someone who meets expectations from someone who excels in the first 90 days?"'
    );
  }
  if (detectedTraps.includes('premature_perks_or_basic_google_trap')) {
    coachingFeedback.push(
      'Premature perks or basic-search trap detected — save leave/benefits logistics for recruiter/offer stages and research public company basics beforehand.'
    );
    upgradeSuggestions.push(
      'Ask about real team bottlenecks or strategic trade-offs on the upcoming roadmap.'
    );
  }
  if (detectedTraps.includes('closed_yes_no_low_signal')) {
    coachingFeedback.push(
      'Ultra-short or closed yes/no question misses the chance to signal senior curiosity in the final 5 minutes.'
    );
    upgradeSuggestions.push(
      'Expand to an open "What / How" inquiry anchored in 90-day success metrics, key bottlenecks, or team decision culture.'
    );
  }

  if (detectedArchetypes.length > 0 && detectedTraps.length === 0) {
    coachingFeedback.push(
      `High-signal executive inquiry (${detectedArchetypes.map((a) => a.replace(/_/g, ' ')).join(' + ')}) — demonstrates peer-level curiosity and role ownership.`
    );
  }
  if (upgradeSuggestions.length === 0) {
    upgradeSuggestions.push(
      'Strong closing question — keep a backup question ready in case the panelist already covered this topic earlier.'
    );
  }

  return {
    reverseQaBars,
    passed,
    detectedArchetypes,
    detectedTraps,
    questionCount,
    coachingFeedback,
    upgradeSuggestions,
  };
}

/* ============================================================================
 * Mechanism D — Cross-Round Story Recycling Forensics & Vault Alignment (Gap I1)
 * ========================================================================== */

const STORY_COMPARE_STOP_WORDS = new Set([
  'that',
  'this',
  'with',
  'from',
  'into',
  'they',
  'them',
  'their',
  'were',
  'have',
  'been',
  'what',
  'when',
  'where',
  'which',
  'while',
  'about',
  'after',
  'before',
  'would',
  'could',
  'should',
  'there',
  'first',
  'second',
  'third',
  'finally',
  'result',
  'because',
  'instead',
  'rather',
  'than',
  'over',
  'under',
  'across',
  'within',
  'during',
  'last',
  'team',
  'work',
  'worked',
  'project',
  'story',
  'role',
  'time',
  'made',
  'make',
  'more',
  'most',
  'very',
  'also',
  'just',
  'some',
  'many',
  'only',
  'both',
  'each',
  'then',
  'back',
  'looking',
  'specifically',
]);

function extractContentTokenSet(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STORY_COMPARE_STOP_WORDS.has(w));
  return new Set(words);
}

function extractMultiDigitMetricTokens(text: string): Set<string> {
  const normalized = text.replace(/(\d),(\d)/g, '$1$2');
  const matches = normalized.match(/\d{2,}(?:\.\d+)?/g) ?? [];
  const out = new Set<string>();
  for (const m of matches) {
    // Ignore bare calendar years 2018–2029 so sharing "2025" alone isn't treated as a recycled metric
    const num = Number(m);
    if (Number.isInteger(num) && num >= 2018 && num <= 2029) continue;
    out.add(m);
  }
  return out;
}

export function detectCrossRoundDuplicateStory(
  rounds: readonly { roundLabel: string; transcript: string }[]
): CareerCrossRoundDuplicateReport {
  const substantiveRounds = rounds
    .map((r) => ({
      roundLabel: r.roundLabel,
      transcript: r.transcript.trim(),
      words: r.transcript.trim().split(/\s+/).filter(Boolean).length,
    }))
    .filter((r) => r.words >= 15);

  const duplicatePairs: CareerCrossRoundDuplicatePair[] = [];

  for (let i = 0; i < substantiveRounds.length; i += 1) {
    const a = substantiveRounds[i]!;
    const setA = extractContentTokenSet(a.transcript);
    const metricsA = extractMultiDigitMetricTokens(a.transcript);

    for (let j = i + 1; j < substantiveRounds.length; j += 1) {
      const b = substantiveRounds[j]!;
      const setB = extractContentTokenSet(b.transcript);
      const metricsB = extractMultiDigitMetricTokens(b.transcript);

      let intersectionCount = 0;
      for (const tok of setA) {
        if (setB.has(tok)) intersectionCount += 1;
      }
      const unionCount = new Set([...setA, ...setB]).size;
      const tokenJaccard = round2(
        unionCount > 0 ? intersectionCount / unionCount : 0
      );

      const sharedMultiDigitMetrics: string[] = [];
      for (const metric of metricsA) {
        if (metricsB.has(metric)) {
          sharedMultiDigitMetrics.push(metric);
        }
      }

      if (
        tokenJaccard >= 0.42 ||
        (tokenJaccard >= 0.3 && sharedMultiDigitMetrics.length >= 2)
      ) {
        duplicatePairs.push({
          roundALabel: a.roundLabel,
          roundBLabel: b.roundLabel,
          tokenJaccard,
          sharedMultiDigitMetrics,
        });
      }
    }
  }

  const duplicateStoryDetected = duplicatePairs.length > 0;
  const penaltyBars = duplicateStoryDetected ? 0.3 : 0;
  const committeeWarning = duplicateStoryDetected
    ? `Cross-Round Story Recycling Detected (${duplicatePairs[0]!.roundALabel} vs. ${duplicatePairs[0]!.roundBLabel}, overlap ${Math.round(duplicatePairs[0]!.tokenJaccard * 100)}%): Hiring committees compare notes across rounds — repeating the same episode shrinks your evidence surface. Pull a fresh archetype from your 6-Story Personal Vault.`
    : null;

  return {
    duplicateStoryDetected,
    penaltyBars,
    duplicatePairs,
    committeeWarning,
  };
}

export function evaluatePersonalStoryVaultAlignment(
  transcript: string,
  card: CareerStoryVaultCard
): CareerStoryVaultAlignmentEvaluation {
  const trimmed = transcript.trim();
  const signals = analyzeCareerTranscriptSignals(trimmed);
  const transcriptTokens = extractContentTokenSet(trimmed);
  const transcriptWords = trimmed
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  const matchTokensFromSource = (sourceText: string): { matched: string[]; total: number } => {
    const srcTokens = Array.from(extractContentTokenSet(sourceText));
    if (srcTokens.length === 0) return { matched: [], total: 0 };
    const matched: string[] = [];
    for (const tok of srcTokens) {
      const root = tok.length >= 5 ? tok.slice(0, 5) : tok;
      if (
        transcriptTokens.has(tok) ||
        transcriptWords.some((w) => w.startsWith(root))
      ) {
        matched.push(tok);
      }
    }
    return { matched, total: srcTokens.length };
  };

  const actionCheck = matchTokensFromSource(card.personalIActions);
  const metricTextCheck = matchTokensFromSource(card.quantifiedMetricResult);
  const reflectionCheck = matchTokensFromSource(card.transferableReflection);

  const cardNumbers = extractMultiDigitMetricTokens(card.quantifiedMetricResult);
  const transcriptNumbers = extractMultiDigitMetricTokens(trimmed);
  let sharedNumberCount = 0;
  for (const n of cardNumbers) {
    if (transcriptNumbers.has(n)) sharedNumberCount += 1;
  }

  const driftedIntoCollectiveWe = signals.hasCollectiveWeMasking;
  const preservedPersonalActions =
    !driftedIntoCollectiveWe &&
    (actionCheck.total === 0
      ? signals.firstPersonSingularCount >= 2
      : actionCheck.matched.length >= 2 ||
        actionCheck.matched.length / actionCheck.total >= 0.25);

  const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(trimmed);
  const preservedMetricAnchor =
    cardNumbers.size > 0
      ? sharedNumberCount >= 1 || hasVerifyTag
      : signals.quantifiedMetricMatches.length > 0 ||
        hasVerifyTag ||
        (metricTextCheck.total > 0 && metricTextCheck.matched.length >= 1);

  const preservedReflection =
    reflectionCheck.total === 0
      ? true
      : reflectionCheck.matched.length >= 1 ||
        /\b(?:learned|reflect|safeguard|runbook|checklist|prevent|next\s+time|going\s+forward)\b/i.test(
          trimmed
        );

  let rawFidelity = 10;
  if (preservedPersonalActions) rawFidelity += 45;
  else if (actionCheck.matched.length >= 1) rawFidelity += 20;
  if (preservedMetricAnchor) rawFidelity += 30;
  if (preservedReflection) rawFidelity += 15;
  if (driftedIntoCollectiveWe) rawFidelity -= 25;

  const fidelityPct = Math.round(clamp(rawFidelity, 0, 100));
  const matchedKeywords = Array.from(
    new Set([
      ...actionCheck.matched,
      ...metricTextCheck.matched,
      ...reflectionCheck.matched,
    ])
  ).slice(0, 8);

  let coachingNote: string;
  if (driftedIntoCollectiveWe) {
    coachingNote =
      'Story Vault Drift Alert: You shifted from your saved personal "I" bullets back into collective "we" phrasing — reclaim your exact individual decisions.';
  } else if (fidelityPct >= 80) {
    coachingNote = `Strong Story Vault fidelity (${fidelityPct}%) — you delivered your saved "${card.storyTitle || card.archetypeSlot}" actions, metrics, and reflection naturally.`;
  } else if (!preservedMetricAnchor) {
    coachingNote =
      'You covered the story arc, but dropped your saved baseline-to-result metric — weave your exact vault figure into the final 20%.';
  } else {
    coachingNote =
      'Pull 1–2 more of your saved personal "I" verbs and reflection cues from your Story Vault card so the hiring packet captures full signal.';
  }

  return {
    archetypeSlot: card.archetypeSlot,
    storyTitle: card.storyTitle || card.archetypeSlot,
    fidelityPct,
    preservedPersonalActions,
    preservedMetricAnchor,
    preservedReflection,
    driftedIntoCollectiveWe,
    matchedKeywords,
    coachingNote,
  };
}
