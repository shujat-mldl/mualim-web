import type {
  CareerAdaptiveWorkplacePushback,
  CareerConstraintShockEvaluation,
  CareerConstraintShockSpec,
  CareerFloorClaimingDrillId,
  CareerFloorClaimingDrillSpec,
  CareerFloorClaimingEvaluation,
  CareerTrackId,
  CareerWorkplaceGenre,
  CareerWrittenArtifactChecklistItem,
  CareerWrittenArtifactEvaluation,
  CareerWrittenArtifactId,
  CareerWrittenArtifactTemplate,
} from '../../types/career.ts';
import { analyzeCareerTranscriptSignals } from './rubric-math.ts';

/**
 * Pure, deterministic (<2ms), client-safe engines for Wave DEPTH-3:
 * - Mechanism A (Gap C2): Dynamic Mid-Design Constraint Shocks for C5
 * - Mechanism B (Gap C2): Adaptive Turn-2 Stakeholder / Recruiter Pushback for C6
 * - Mechanism C (Gap C1): Async Executive Written Artifacts Lab (4 corporate genres)
 * - Mechanism D (Gap C3): Multi-Stakeholder Floor-Claiming, Interruption Recovery
 *   & Epistemic Honesty (Non-Bluffing) Drills
 */

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function firstNWords(text: string, n: number): string {
  return text.trim().split(/\s+/).slice(0, n).join(' ');
}

/* ============================================================================
 * Mechanism A — Dynamic Mid-Design Constraint Shocks for C5 (Gap C2)
 * ========================================================================== */

export interface BuildConstraintShockInput {
  track: CareerTrackId;
  packetTitle: string;
  phase2Transcript?: string;
}

export function buildDeterministicConstraintShock(
  input: BuildConstraintShockInput
): CareerConstraintShockSpec {
  const lower = (input.phase2Transcript ?? '').toLowerCase();

  if (input.track === 'software_engineering') {
    const mentionsMultiRegion =
      /\b(?:multi-region|replicat|kafka|cache|redis|global|geo)\b/.test(lower);
    return {
      shockId: `shock-swe-${mentionsMultiRegion ? 'sovereign' : 'budget'}`,
      track: 'software_engineering',
      stakeholderTag: 'Finance & Compliance Curveball',
      shockPrompt: mentionsMultiRegion
        ? `Curveball from Finance & Compliance on "${input.packetTitle}": Infra budget was just cut 50% and a new sovereign data-residency rule forbids cross-region payload replication — what changes in your architecture first, and what SLA trade-off do you renegotiate?`
        : `Curveball from Finance & Compliance on "${input.packetTitle}": Cloud infra budget was just cut 50% and sovereign data-residency rules now forbid cross-region payload replication — which component do you simplify first, and which SLA target do you renegotiate?`,
      expectedFlipDimensions: [
        '50% infra budget cut',
        'sovereign single-region residency',
        'renegotiated SLA or latency trade-off',
      ],
      targetDurationSec: 45,
    };
  }

  if (input.track === 'business_consulting') {
    return {
      shockId: 'shock-consulting-cfo',
      track: 'business_consulting',
      stakeholderTag: 'Client CFO Interjection',
      shockPrompt: `Client CFO Interjection on "${input.packetTitle}": Your acquisition budget just dropped 40% and the regulator blocked price hikes for 12 months — which segment or lever do you cut first, and how do you protect EBITDA?`,
      expectedFlipDimensions: [
        '40% acquisition budget drop',
        '12-month price freeze',
        'EBITDA or retention lever trade-off',
      ],
      targetDurationSec: 45,
    };
  }

  if (input.track === 'healthcare_nhs') {
    return {
      shockId: 'shock-nhs-bed-manager',
      track: 'healthcare_nhs',
      stakeholderTag: 'Acute Bed-Manager Escalation',
      shockPrompt: `Acute Bed-Manager Escalation on "${input.packetTitle}": Winter A&E admissions just surged 3x and night-shift staffing is down two Band-6 nurses — how do you adapt your clinical pathway right now without compromising patient safety?`,
      expectedFlipDimensions: [
        '3x winter A&E surge',
        'short two Band-6 nurses',
        'patient safety triage guardrail',
      ],
      targetDurationSec: 45,
    };
  }

  if (input.track === 'global_remote_ops') {
    return {
      shockId: 'shock-remote-webhook',
      track: 'global_remote_ops',
      stakeholderTag: 'Async Outage Curveball',
      shockPrompt: `Async Outage Curveball on "${input.packetTitle}": Your primary vendor webhook is down for 18 hours across 3 timezones with zero live call window — how do you pivot handovers and protect customer SLAs?`,
      expectedFlipDimensions: [
        '18-hour vendor webhook outage',
        '3-timezone async handover',
        'customer SLA fallback',
      ],
      targetDurationSec: 45,
    };
  }

  return {
    shockId: 'shock-fellowship-socratic',
    track: 'grad_fellowships',
    stakeholderTag: 'Socratic Panel Challenge',
    shockPrompt: `Socratic Panel Challenge on "${input.packetTitle}": Suppose ministry funding freezes mid-year and local stakeholders resist adoption — what is your lean minimum-viable fallback to still deliver measurable home-country impact?`,
    expectedFlipDimensions: [
      'mid-year funding freeze',
      'stakeholder adoption resistance',
      'minimum-viable measurable impact fallback',
    ],
    targetDurationSec: 45,
  };
}

const SHOCK_CONSTRAINT_ACK_RE =
  /\b(?:50%|40%|3x|18[\s-]?hour|budget|residency|sovereign|cross-region|regulator|price\s+(?:freeze|hike|cap)|staffing|band[\s-]?6|winter|surge|webhook|outage|timezone|funding\s+freeze|ministry|resist(?:ance|ing)?|new\s+constraint|given\s+(?:the|this)\s+(?:cut|freeze|outage|surge|drop|constraint|cap|rule))\b/i;

const SHOCK_FLIP_ACTION_RE =
  /\b(?:first\s+i\s+(?:would|will)|pivot|replace|drop|cut|pause|defer|simplify|collapse|keep\s+(?:data|payloads?)\s+(?:local|in-region|single-region)|single-region|local\s+shard|reallocate|reprioritize|triage|batch|queue|manual\s+(?:csv|polling|fallback)|poll(?:ing)?|thin-slice|minimum[\s-]?viable|pilot|partner\s+with|shift\s+from|switch\s+to|degrade|decouple|freeze\s+non-essential)\b/i;

const SHOCK_TRADEOFF_RE =
  /\b(?:trade-?off|renegotiate|sla|latency|p95|p99|ebitda|margin|retention|patient\s+safety|clinical\s+safety|acuity|instead\s+of|rather\s+than|accept(?:ing)?\s+(?:slower|higher|temporary|batch)|protect(?:ing)?|sacrifice|cost|recovery|rpo|rto|impact|measurable|threshold|downside)\b/i;

const SHOCK_PANIC_COLLAPSE_RE =
  /\b(?:i\s+don'?t\s+know\s+what\s+to\s+do|that'?s?\s+impossible|cannot\s+be\s+done|we\s+have\s+to\s+cancel\s+everything|sorry\s+sir|respected\s+sir|no\s+idea|i\s+give\s+up|whatever\s+you\s+decide)\b/i;

export interface EvaluateConstraintShockPivotInput {
  shockPrompt: string;
  pivotTranscript: string;
  durationSec?: number;
}

export function evaluateConstraintShockPivot(
  input: EvaluateConstraintShockPivotInput
): CareerConstraintShockEvaluation {
  const clean = input.pivotTranscript.trim();
  const words = countWords(clean);
  const panicOrApologyCollapse = SHOCK_PANIC_COLLAPSE_RE.test(clean);
  const acknowledgedNewConstraint = SHOCK_CONSTRAINT_ACK_RE.test(clean);
  const namedFlippedAssumption = SHOCK_FLIP_ACTION_RE.test(clean);
  const statedUpdatedTradeoff = SHOCK_TRADEOFF_RE.test(clean);

  let score = 2.0;
  if (words >= 18) score += 0.45;
  if (acknowledgedNewConstraint) score += 0.85;
  if (namedFlippedAssumption) score += 0.9;
  if (statedUpdatedTradeoff) score += 0.65;
  if (/\b(?:i\s+(?:would|will)|first,|second,)\b/i.test(clean)) score += 0.15;

  if (words < 15) {
    score = Math.min(score, 1.8);
  }
  if (panicOrApologyCollapse) {
    score = Math.min(score, 2.2);
  }
  if (!namedFlippedAssumption || !acknowledgedNewConstraint) {
    score = Math.min(score, 3.35);
  }

  const pivotBars = round2(clamp(score, 1, 5));
  const passed =
    pivotBars >= 3.7 &&
    !panicOrApologyCollapse &&
    acknowledgedNewConstraint &&
    namedFlippedAssumption &&
    words >= 18;

  let feedbackSummary =
    'Calm executive pivot: acknowledged the new constraint, named the first flipped component, and renegotiated the trade-off cleanly.';
  let upgradeTip =
    'Keep mid-design pivots crisp under 45 seconds: Constraint -> First Cut/Change -> Renegotiated SLA.';

  if (panicOrApologyCollapse) {
    feedbackSummary =
      'Panic or apologetic evasion under curveball pressure — senior interviewers test composure when assumptions break.';
    upgradeTip =
      'Pause 2 seconds, acknowledge the constraint calmly ("Given the 50% budget cut..."), and state the exact component you simplify first.';
  } else if (!acknowledgedNewConstraint) {
    feedbackSummary =
      'Did not explicitly anchor your pivot to the newly injected constraint.';
    upgradeTip =
      'Echo the exact constraint in Sentence 1 so the panel hears you adapt live rather than repeating your original plan.';
  } else if (!namedFlippedAssumption) {
    feedbackSummary =
      'Acknowledged the shock but did not clearly state which architectural, commercial, or staffing decision changes first.';
    upgradeTip =
      'Name the concrete flip ("First, I would drop cross-region writes and keep payloads single-region...").';
  } else if (!statedUpdatedTradeoff) {
    feedbackSummary =
      'Named a change but omitted the updated SLA, margin, safety, or timeline trade-off.';
    upgradeTip =
      'Close by explicitly stating what SLA, latency, or scope boundary you renegotiate with stakeholders.';
  }

  return {
    pivotBars,
    passed,
    acknowledgedNewConstraint,
    namedFlippedAssumption,
    statedUpdatedTradeoff,
    panicOrApologyCollapse,
    wordCount: words,
    feedbackSummary,
    upgradeTip,
  };
}

/* ============================================================================
 * Mechanism B — Adaptive Turn-2 Stakeholder / Recruiter Pushback (Gap C2)
 * ========================================================================== */

const TURN1_FOLDING_RE =
  /\b(?:whatever\s+you\s+(?:think|decide|prefer|want)|sorry\s+(?:for\s+asking|to\s+ask|to\s+bother)|any\s+(?:amount|salary|number)\s+is\s+fine|i\s+accept\s+whatever|no\s+worries\s+i\s+will\s+just\s+do\s+both|i\s+will\s+work\s+weekends|don'?t\s+worry\s+about\s+the\s+(?:salary|pay))\b/i;

const TURN1_DIARY_RE =
  /\b(?:yesterday\s+(?:morning|afternoon|evening|i\s+(?:spent|worked|looked|checked|opened))|first\s+thing\s+yesterday|so\s+first\s+i\s+want\s+to\s+give\s+some\s+background)\b/i;

const TURN1_BLUF_OR_ANCHOR_RE =
  /\b(?:on\s+track|at\s+risk|blocked|blocker|amber|red|green|bottom\s+line|status|headline|flagging|escalat|excited|appreciate|benchmark|market|range|option\s+[ab12]|two\s+options|recommend|to\s+protect|scope|priority|trade-?off)\b/i;

const TURN1_OPTIONS_OR_NUMBERS_RE =
  /\b(?:option\s+[ab12]|two\s+options|instead|shift|defer|sign-?on|equity|band|review|\d+%|\$\d+|£\d+|\d+\s*(?:days?|weeks?|hours?|months?|ms|k\b))\b/i;

export interface BuildAdaptiveWorkplacePushbackInput {
  genre: CareerWorkplaceGenre;
  track: CareerTrackId;
  stakeholderName?: string;
  turn1Transcript: string;
  fallbackPushback?: string;
}

export function buildDeterministicWorkplaceTurn2Pushback(
  input: BuildAdaptiveWorkplacePushbackInput
): CareerAdaptiveWorkplacePushback {
  const clean = input.turn1Transcript.trim();
  const signals = analyzeCareerTranscriptSignals(clean);
  const opening22 = firstNWords(clean, 22);

  // 1. Apologetic folding or servile over-deference
  if (
    TURN1_FOLDING_RE.test(clean) ||
    signals.honorificOrApologyMatches.length > 0 ||
    signals.politenessRegisterStatus === 'over_deferential_servile'
  ) {
    const isOffer = input.genre === 'salary_offer_negotiation';
    return {
      triggerCategory: 'apologetic_fold',
      stakeholderLine: isOffer
        ? 'It sounds like you are flexible on the initial package then — I will lock the original base number as-is unless you have a specific, market-backed counter you want me to take to the comp committee.'
        : 'Since you are open to absorbing it, let us lock all requested scope into Friday’s release as-is — unless there is a concrete delivery risk or priority trade-off you want to put on the table right now.',
      coachingCue:
        'Re-anchor without apologizing or folding: drop deferential framing and state one objective metric plus two concrete options or total-comp levers.',
    };
  }

  // 2. Unmitigated blunt imperative friction
  if (
    signals.politenessRegisterStatus === 'unmitigated_blunt_imperative' ||
    signals.bluntImperativeMatches.length > 0
  ) {
    return {
      triggerCategory: 'blunt_imperative_friction',
      stakeholderLine:
        'That sounds pretty rigid — how do we solve this collaboratively without burning cross-team trust or leaving our stakeholder stranded?',
      coachingCue:
        'Hold your boundary while shifting to collaborative executive parity: align on the shared goal ("To protect Friday’s SLA together...") before framing Option A vs. Option B.',
    };
  }

  // 3. Buried headline / diary ramble / missing options or numbers
  const hasOpeningAnchor =
    TURN1_BLUF_OR_ANCHOR_RE.test(opening22) && !TURN1_DIARY_RE.test(opening22);
  const hasOptionsOrMetric =
    TURN1_OPTIONS_OR_NUMBERS_RE.test(clean) ||
    signals.quantifiedMetricMatches.length > 0;

  if (!hasOpeningAnchor || !hasOptionsOrMetric) {
    return {
      triggerCategory: 'buried_non_bluf',
      stakeholderLine:
        'I have two minutes before my next board call — give me the bottom-line status, the exact risk or number, and the two options you need me to choose between.',
      coachingCue:
        'Tighten immediately to BLUF: Sentence 1 = Status/Risk/Anchor, Sentence 2 = Quantified blast radius or market benchmark, Sentence 3 = Option A vs. Option B decision ask.',
    };
  }

  // 4. Strong BLUF + quantified anchor -> realistic executive stress-test
  if (input.genre === 'salary_offer_negotiation') {
    return {
      triggerCategory: 'executive_stress_test',
      stakeholderLine:
        'Base band is capped at that tier by our HR comp committee — if base cannot move further, what exact sign-on bonus, equity grant, or 6-month compensation review structure closes the gap today?',
      coachingCue:
        'Strong Turn 1 anchor! Pivot smoothly to non-base levers (sign-on, equity, or written 6-month milestone review) while staying warm and collaborative.',
    };
  }

  if (
    input.genre === 'scope_pushback_tradeoff' ||
    input.genre === 'cross_functional_disagreement'
  ) {
    return {
      triggerCategory: 'executive_stress_test',
      stakeholderLine:
        'Leadership still expects visible progress for the executive review — if we defer the secondary scope, what exact thin-slice deliverable can we ship cleanly without jeopardizing reliability?',
      coachingCue:
        'Strong priority framing! Protect quality by proposing a crisp thin-slice deliverable and naming the exact date the deferred item lands.',
    };
  }

  if (input.genre === 'early_blocker_escalation') {
    return {
      triggerCategory: 'executive_stress_test',
      stakeholderLine:
        'Thanks for flagging that early. If the upstream dependency slips another 24 hours, what is your fallback plan to protect customer SLAs and who owns final sign-off?',
      coachingCue:
        'Great proactive escalation! State your 24-hour contingency, owner, and exact decision threshold cleanly.',
    };
  }

  if (input.genre === 'critical_feedback_response') {
    return {
      triggerCategory: 'executive_stress_test',
      stakeholderLine:
        'I appreciate you owning that directly — what specific systemic check are you putting in place this week so we can verify the fix before next Friday’s review?',
      coachingCue:
        'Strong coachability! Commit to one verifiable guardrail and an exact follow-up checkpoint date.',
    };
  }

  return {
    triggerCategory: 'executive_stress_test',
    stakeholderLine:
      input.fallbackPushback?.trim() ||
      'Clear headline — what is the single highest-leverage decision you need from me today to protect our target metric and timeline?',
    coachingCue:
      'Strong BLUF opening! Close with one crisp decision ask, owner, and timestamp.',
  };
}

/* ============================================================================
 * Mechanism C — Async Executive Written Artifacts Lab (Gap C1)
 * ========================================================================== */

export const EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES: readonly [
  CareerWrittenArtifactTemplate,
  ...CareerWrittenArtifactTemplate[],
] = [
    {
      id: 'bluf_slack_escalation_6line',
      title: '6-Line Executive Slack Escalation',
      badgeLabel: 'Slack / Teams BLUF',
      targetWordRange: [45, 130],
      scenarioBrief:
        'Your checkout webhook queue is backing up 4 hours before a partner launch, affecting 14% of pending orders. Post a 6-line async Slack update for your VP and PM so they can approve a fallback in under 30 seconds.',
      checklistRequirements: [
        'Line-1 Status Tag ([RED]/[AMBER]/[GREEN] or BLUF headline — zero yesterday-diary prose)',
        'Quantified blast radius (%, affected users/orders, or SLA risk)',
        'Clear owner + concrete ETA (UTC / EOD / exact clock time)',
        'Explicit binary decision ask (Option A vs. Option B or approval request)',
      ],
      fatalTrapWarning:
        'Avoid chronological diary prose ("Yesterday morning I checked...") and deferential calques ("Respected Sir", "Kindly do the needful").',
      modelSpecimen:
        '[AMBER] Checkout webhook launch at risk — fallback approval needed by 16:00 UTC.\nImpact: 14% of pending orders (420/hr) are retrying due to partner API 504 timeouts, threatening our 99.5% launch SLA.\nRoot cause: Partner sandbox token rotation broke production webhook verification at 11:20 UTC.\nAction & Owner: I am routing failed events to our dead-letter replay queue (@ali-ops) with automated replay ready by 15:30 UTC.\nDecision needed: Approve Option A (soft-launch with 15-minute async replay) vs. Option B (hold partner launch 24 hours). I recommend Option A.',
    },
    {
      id: 'one_page_rfc_tradeoff_memo',
      title: 'Mini RFC / Decision Trade-Off Memo',
      badgeLabel: 'RFC / Notion Memo',
      targetWordRange: [70, 200],
      scenarioBrief:
        'Draft a concise engineering/product RFC deciding between synchronous real-time analytics enrichment (Option A) and asynchronous event-queue aggregation (Option B) under a strict 250ms p95 API latency budget and flat Q3 cloud spend.',
      checklistRequirements: [
        'States the problem & hard constraint (latency, cost, compliance, or SLA)',
        'Compares Option A vs. Option B explicitly',
        'Names the concrete downside accepted with the chosen option',
        'Defines an objective rollback or flip trigger threshold',
      ],
      fatalTrapWarning:
        'Avoid one-sided tool hype that ignores downsides or omits a measurable flip trigger.',
      modelSpecimen:
        'Problem & Constraint: Our reporting endpoint must stay under 250ms p95 latency across 1.2M daily requests while keeping Q3 infrastructure spend flat.\nOptions Considered: Option A runs synchronous joins inside the checkout API for instant dashboard freshness, whereas Option B publishes order events to an asynchronous queue with 60-second batch aggregation.\nRecommendation & Trade-Off: I recommend Option B over Option A. We explicitly accept a 60-second analytics freshness delay as the downside in order to cut p95 API latency from 490ms to 165ms and avoid doubling database read-replica costs.\nRollback & Flip Trigger: If enterprise billing workflows later require sub-5-second freshness or daily queue lag exceeds 120 seconds for two consecutive peaks, we will flip high-tier tenants onto a dedicated read stream with automated circuit-breaker rollback.',
    },
    {
      id: 'blameless_incident_postmortem',
      title: 'Blameless Incident Postmortem Summary',
      badgeLabel: 'Incident Postmortem',
      targetWordRange: [65, 185],
      scenarioBrief:
        'A production database migration timed out during peak traffic, causing a 22-minute outage for 18% of active users because the CI pipeline lacked an automated lock-duration check. Write an executive blameless postmortem summary.',
      checklistRequirements: [
        'Quantified timeline & customer impact (duration + % or volume)',
        'Systemic root cause (process, pipeline, guardrail, or monitoring gap)',
        'Automated preventive guardrail + explicit owner & due date',
        '100% blameless framing (zero person-blaming or "careless developer" finger-pointing)',
      ],
      fatalTrapWarning:
        'CRITICAL FAIL: Blaming an individual ("junior developer broke", "Ali failed to check", "careless mistake by") immediately fails global engineering culture bars.',
      modelSpecimen:
        'Incident Impact: Between 14:10 and 14:32 UTC (22 minutes), 18% of active sessions (6,400 users) experienced HTTP 503 errors during a schema migration rollout.\nSystemic Root Cause: The deployment pipeline applied an unindexed table lock without a lock-timeout guardrail, and staging lacked production-scale row counts to surface lock contention prior to release.\nResolution: On-call aborted the migration lock at 14:28 UTC and restored full traffic at 14:32 UTC.\nPreventive Guardrails: (1) Platform team (@sara-db) will enforce a 2-second PostgreSQL lock_timeout and automated migration linter in CI by Friday 17:00 UTC; (2) SRE (@bilal-sre) will add synthetic lock-wait alerting at 500ms by Tuesday EOD.',
    },
    {
      id: 'salary_counter_offer_email',
      title: 'Written Compensation Counter-Offer Email',
      badgeLabel: 'Offer Negotiation Email',
      targetWordRange: [65, 180],
      scenarioBrief:
        'You received a written offer at $115k base when market benchmarks and your verified production scope sit at $128k–$132k. Write a warm, high-authority counter-offer email anchoring value and inviting collaborative total-comp flexibility.',
      checklistRequirements: [
        'Warm enthusiasm for the team and mission (non-adversarial tone)',
        'Objective market benchmark or verified impact value anchor',
        'Specific numeric counter-range or total-comp lever (base / sign-on / equity / 6-month review)',
        'Collaborative close inviting discussion without ultimatum or folding',
      ],
      fatalTrapWarning:
        'CRITICAL FAIL: Apologetic folding ("sorry for asking", "any amount is fine", "whatever you decide") destroys negotiation leverage.',
      modelSpecimen:
        'Hi Hannah — thank you again for extending the offer to join the Platform Engineering team. I am genuinely excited about the roadmap and enjoyed meeting the hiring panel.\nBased on current market benchmarks for senior distributed-systems roles and my track record cutting checkout p99 latency from 840ms to 190ms across 1.2M daily requests, I was targeting a base salary in the $128,000–$132,000 range rather than $115,000.\nIf base band constraints limit movement on salary alone, I would also welcome exploring a $15,000 sign-on bonus, additional equity, or a written 6-month performance review tied to launch milestones. How close can we get to bridging this gap? Happy to jump on a quick 10-minute call tomorrow.',
    },
  ];

const SLACK_LINE1_BLUF_RE =
  /\b(?:\[?(?:red|amber|green)\]?|bluf|blocker|status|at\s+risk|escalation|incident|urgent|on\s+track)\b/i;
const OWNER_AND_ETA_RE =
  /(?:@[a-z0-9_-]+|\b(?:owner|i\s+am|i\s+will|team|lead|sre)\b)[\s\S]{0,160}\b(?:utc|eod|today|tomorrow|friday|monday|tuesday|wednesday|thursday|\d{1,2}:\d{2}|in\s+\d+\s+(?:min|hour|day)s?)\b|\b(?:utc|eod|today|tomorrow|friday|\d{1,2}:\d{2})\b[\s\S]{0,160}(?:@[a-z0-9_-]+|\b(?:owner|i\s+am|i\s+will|team|lead)\b)/i;
const DECISION_ASK_RE =
  /\b(?:decision\s+needed|approve|approval|sign-?off|choose\s+option|option\s+a|confirm\s+by|ask:|recommend\s+option|need\s+your\s+(?:call|decision|approval))\b/i;

const RFC_PROBLEM_CONSTRAINT_RE =
  /\b(?:problem|constraint|budget|latency|sla|compliance|spend|cap|must\s+stay|under\s+\d+|within\s+\d+)\b/i;
const RFC_OPTIONS_RE =
  /\b(?:option\s+a[\s\S]*option\s+b|option\s+1[\s\S]*option\s+2|versus|\bvs\.?\b|whereas|alternative|compared\s+(?:to|with))\b/i;
const RFC_DOWNSIDE_RE =
  /\b(?:downside|trade-?off|accept(?:ing)?\s+(?:a|the|slight|some)?|cost\s+of|sacrifice|freshness\s+delay|overhead|slower)\b/i;
const RFC_FLIP_ROLLBACK_RE =
  /\b(?:rollback|flip|trigger|revisit|if\s+[\w\s]{2,40}(?:exceed|drop|spike|require|fail)|circuit[\s-]?breaker|fallback|switch\s+to)\b/i;

const POSTMORTEM_TIMELINE_IMPACT_RE =
  /\b(?:\d+\s*(?:minutes?|mins?|hours?|hrs?|%)|utc|\d{1,2}:\d{2})\b[\s\S]{0,180}\b(?:\d+%|\d[\d,]*\s*(?:users?|sessions?|orders?|requests?|patients?|errors?|503|500|504)|outage|downtime|impact)\b/i;
const POSTMORTEM_SYSTEMIC_ROOT_RE =
  /\b(?:root\s+cause|systemic|pipeline|guardrail|lock[\s-]?timeout|unindexed|config(?:uration)?|alert(?:ing)?\s+gap|monitoring|staging|validation|retry\s+storm|circuit\s+breaker|schema|process\s+gap)\b/i;
const POSTMORTEM_GUARDRAIL_OWNER_RE =
  /\b(?:automated|linter|ci\s+check|guardrail|alerting|runbook|canary|rate\s+limit|preventive|lock_timeout|action\s+item)\b/i;
const POSTMORTEM_PERSON_BLAME_RE =
  /\b(?:junior\s+(?:dev|developer|engineer|nurse|analyst)\s+(?:broke|caused|forgot|failed)|careless(?:ly)?\s+(?:broke|mistake|error|by)|negligent|incompetent|blame\s+(?:the\s+)?[a-z]+|fault\s+of\s+[a-z]+|(?:ali|ahmed|bilal|sara|john|he|she|developer|engineer)\s+(?:carelessly\s+)?(?:broke|failed\s+to\s+check|forgot\s+to\s+test|messed\s+up)|stupid\s+mistake|lazy\s+(?:dev|engineer))\b/i;

const OFFER_WARM_RE =
  /\b(?:excited|thrilled|appreciate|grateful|thank\s+you\s+(?:again\s+)?for\s+(?:the\s+)?offer|enthusiastic|genuinely\s+excited|looking\s+forward)\b/i;
const OFFER_VALUE_ANCHOR_RE =
  /\b(?:market|benchmark|scope|track\s+record|impact|delivered|experience|comparable|value|cutting|latency|revenue|led)\b/i;
const OFFER_SPECIFIC_LEVER_RE =
  /(?:\$\s?\d|£\s?\d|\d{2,3}k\b|\b(?:sign-?on|equity|rsu|bonus|6-month\s+(?:performance\s+)?review|base\s+(?:salary|band)|total\s+comp(?:ensation)?|range)\b)/i;
const OFFER_COLLAB_CLOSE_RE =
  /\b(?:how\s+close\s+can\s+we\s+get|explore|work\s+together|quick\s+(?:\d+-minute\s+)?call|bridg(?:e|ing)\s+this\s+gap|discuss|find\s+a\s+package|open\s+to\s+discussing)\b/i;
const OFFER_APOLOGETIC_FOLD_RE =
  /\b(?:sorry\s+(?:for\s+asking|to\s+ask|to\s+bother)|any\s+(?:amount|salary|number)\s+is\s+fine|whatever\s+you\s+(?:think|decide|offer)\s+is\s+fine|don'?t\s+worry\s+about\s+(?:the\s+)?(?:salary|pay|compensation)|please\s+forgive\s+me|respected\s+(?:sir|madam)|i\s+accept\s+whatever|kindly\s+do\s+the\s+needful)\b/i;

const CORPORATE_DEFERENCE_TRAP_RE =
  /\b(?:respected\s+(?:sir|madam)|kindly\s+do\s+the\s+needful|kindly\s+revert\s+back|sorry\s+to\s+disturb\s+you\s+sir)\b/i;

export interface EvaluateExecutiveWrittenArtifactInput {
  artifactId: CareerWrittenArtifactId;
  draftText: string;
  track?: CareerTrackId;
}

export function evaluateExecutiveWrittenArtifact(
  input: EvaluateExecutiveWrittenArtifactInput
): CareerWrittenArtifactEvaluation {
  const clean = input.draftText.trim();
  const words = countWords(clean);
  const template =
    EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES.find(
      (t) => t.id === input.artifactId
    ) ?? EXECUTIVE_WRITTEN_ARTIFACT_TEMPLATES[0];

  const [minW, maxW] = template.targetWordRange;
  const withinTargetWordRange = words >= minW && words <= maxW + 25;
  const signals = analyzeCareerTranscriptSignals(clean);
  const detectedViolations: string[] = [];
  const upgradeTips: string[] = [];
  const checklistItems: CareerWrittenArtifactChecklistItem[] = [];
  let fatalViolation = false;

  if (CORPORATE_DEFERENCE_TRAP_RE.test(clean)) {
    detectedViolations.push(
      'Deferential / outdated corporate phrasing detected ("Respected Sir" / "Kindly do the needful" / "Kindly revert back").'
    );
    upgradeTips.push(
      'Replace legacy honorifics with direct peer-level openers ("Hi Hannah —", "[AMBER] Launch risk:").'
    );
  }

  if (input.artifactId === 'bluf_slack_escalation_6line') {
    const firstLine = clean.split(/\n/)[0] ?? firstNWords(clean, 18);
    const diaryTrap = TURN1_DIARY_RE.test(firstLine);
    const hasLine1Bluf = SLACK_LINE1_BLUF_RE.test(firstLine) && !diaryTrap;
    const hasBlastRadius =
      signals.quantifiedMetricMatches.length > 0 || /\d+%|\d+\/hr/i.test(clean);
    const hasOwnerEta = OWNER_AND_ETA_RE.test(clean);
    const hasDecisionAsk = DECISION_ASK_RE.test(clean);

    if (diaryTrap) {
      fatalViolation = true;
      detectedViolations.push(
        'Chronological yesterday-diary opening buried the escalation headline.'
      );
    }
    if (CORPORATE_DEFERENCE_TRAP_RE.test(clean)) {
      fatalViolation = true;
    }

    checklistItems.push(
      { id: 'line1_bluf', label: 'Line-1 Status Tag / BLUF Headline', passed: hasLine1Bluf },
      { id: 'blast_radius', label: 'Quantified Blast Radius / SLA Risk', passed: hasBlastRadius },
      { id: 'owner_eta', label: 'Explicit Owner & Hard ETA', passed: hasOwnerEta },
      { id: 'decision_ask', label: 'Explicit Decision / Approval Ask', passed: hasDecisionAsk }
    );

    if (!hasLine1Bluf)
      upgradeTips.push('Start Line 1 with [RED] / [AMBER] / [GREEN] + bottom-line impact.');
    if (!hasBlastRadius)
      upgradeTips.push('Quantify blast radius (e.g. "14% of pending orders" or "99.5% SLA at risk").');
    if (!hasOwnerEta)
      upgradeTips.push('Name the owner (@handle or "I am...") plus an exact UTC/EOD timestamp.');
    if (!hasDecisionAsk)
      upgradeTips.push('Close with an explicit binary decision ask (Option A vs. Option B).');
  } else if (input.artifactId === 'one_page_rfc_tradeoff_memo') {
    const hasProblem = RFC_PROBLEM_CONSTRAINT_RE.test(clean);
    const hasOptions = RFC_OPTIONS_RE.test(clean);
    const hasDownside = RFC_DOWNSIDE_RE.test(clean);
    const hasFlip = RFC_FLIP_ROLLBACK_RE.test(clean);

    checklistItems.push(
      { id: 'problem_constraint', label: 'Problem & Hard Constraint', passed: hasProblem },
      { id: 'option_comparison', label: 'Explicit Option A vs. Option B Comparison', passed: hasOptions },
      { id: 'downside_accepted', label: 'Explicit Downside / Cost Accepted', passed: hasDownside },
      { id: 'flip_rollback', label: 'Objective Rollback / Flip Trigger', passed: hasFlip }
    );

    if (!hasProblem)
      upgradeTips.push('Anchor the memo in the exact numeric SLA, latency, or budget constraint.');
    if (!hasOptions)
      upgradeTips.push('Compare Option A vs. Option B side-by-side instead of pitching a single tool.');
    if (!hasDownside)
      upgradeTips.push('State explicitly what downside your chosen recommendation accepts.');
    if (!hasFlip)
      upgradeTips.push('Define the measurable threshold that would flip or roll back your choice.');
  } else if (input.artifactId === 'blameless_incident_postmortem') {
    const hasPersonBlame = POSTMORTEM_PERSON_BLAME_RE.test(clean);
    const hasTimeline = POSTMORTEM_TIMELINE_IMPACT_RE.test(clean);
    const hasSystemic = POSTMORTEM_SYSTEMIC_ROOT_RE.test(clean);
    const hasGuardrail = POSTMORTEM_GUARDRAIL_OWNER_RE.test(clean);

    if (hasPersonBlame) {
      fatalViolation = true;
      detectedViolations.push(
        'Person-Blaming Language Detected: Blameless engineering postmortems diagnose missing systemic guardrails, never individual carelessness.'
      );
      upgradeTips.push(
        'Remove individual blame ("carelessly broke" / "failed to check") and identify the missing CI check, timeout, or staging parity guardrail.'
      );
    }

    checklistItems.push(
      { id: 'timeline_impact', label: 'Quantified Timeline & User Impact', passed: hasTimeline },
      { id: 'systemic_root', label: 'Systemic Root Cause (Not Human Error)', passed: hasSystemic && !hasPersonBlame },
      { id: 'preventive_guardrail', label: 'Automated Guardrail + Owner/Date', passed: hasGuardrail },
      { id: 'blameless_tone', label: '100% Blameless Cultural Framing', passed: !hasPersonBlame }
    );

    if (!hasTimeline)
      upgradeTips.push('Include exact UTC window/duration and quantified user or session impact.');
    if (!hasSystemic)
      upgradeTips.push('Diagnose the systemic pipeline, monitoring, or config failure mode.');
    if (!hasGuardrail)
      upgradeTips.push('List an automated CI/alerting guardrail with an owner and due date.');
  } else {
    const hasFolding = OFFER_APOLOGETIC_FOLD_RE.test(clean);
    const hasWarm = OFFER_WARM_RE.test(clean);
    const hasAnchor = OFFER_VALUE_ANCHOR_RE.test(clean);
    const hasLever = OFFER_SPECIFIC_LEVER_RE.test(clean);
    const hasCollab = OFFER_COLLAB_CLOSE_RE.test(clean);

    if (hasFolding) {
      fatalViolation = true;
      detectedViolations.push(
        'Apologetic Folding Detected: Apologizing for negotiating or saying "any amount is fine" collapses your compensation anchor.'
      );
      upgradeTips.push(
        'Delete apologies and folding phrases; state your market range calmly alongside non-base levers.'
      );
    }

    checklistItems.push(
      { id: 'warm_enthusiasm', label: 'Warm Enthusiasm & Peer Tone', passed: hasWarm },
      { id: 'value_anchor', label: 'Objective Market / Impact Anchor', passed: hasAnchor },
      { id: 'specific_lever', label: 'Specific Numeric Counter or Comp Lever', passed: hasLever },
      { id: 'collab_close', label: 'Collaborative Non-Ultimatum Close', passed: hasCollab }
    );

    if (!hasWarm)
      upgradeTips.push('Open warmly by expressing genuine enthusiasm for the team and role.');
    if (!hasAnchor)
      upgradeTips.push('Tie your counter to market benchmarks and verified delivered impact.');
    if (!hasLever)
      upgradeTips.push('Include a concrete numeric range or total-comp lever (sign-on, equity, 6-month review).');
    if (!hasCollab)
      upgradeTips.push('Close collaboratively ("How close can we get to bridging this gap?").');
  }

  const passedChecks = checklistItems.filter((c) => c.passed).length;
  const checkRatio =
    checklistItems.length > 0 ? passedChecks / checklistItems.length : 0;

  let score = 1.6 + checkRatio * 2.85;
  if (withinTargetWordRange) score += 0.35;
  else if (words < Math.round(minW * 0.65)) score -= 0.7;

  if (detectedViolations.length > 0 && !fatalViolation) {
    score = Math.min(score, 3.4);
  }
  if (fatalViolation) {
    score = Math.min(score, 2.35);
  }
  if (words < 20) {
    score = Math.min(score, 1.5);
  }

  const overallBars = round2(clamp(score, 1, 5));
  const passed =
    overallBars >= 3.75 &&
    !fatalViolation &&
    passedChecks >= 3 &&
    words >= Math.round(minW * 0.65);

  if (upgradeTips.length === 0) {
    upgradeTips.push(
      'Publication-ready executive artifact — crisp, scannable, and zero deferential fluff.'
    );
  }

  return {
    artifactId: input.artifactId,
    overallBars,
    passed,
    wordCount: words,
    withinTargetWordRange,
    checklistItems,
    detectedViolations,
    upgradeTips: upgradeTips.slice(0, 3),
  };
}

/* ============================================================================
 * Mechanism D — Multi-Stakeholder Floor-Claiming, Interruption Recovery &
 * Epistemic Honesty (Non-Bluffing) Drills (Gap C3)
 * ========================================================================== */

export const CORPORATE_FLOOR_CLAIMING_DRILLS: readonly [
  CareerFloorClaimingDrillSpec,
  ...CareerFloorClaimingDrillSpec[],
] = [
    {
      id: 'polite_floor_claiming',
      title: 'Polite Floor-Claiming on a Fast Call',
      badgeLabel: 'Meeting Floor-Claiming',
      meetingAudioCue:
        'Sarah (US Staff PM): "...so if we ship the payment refactor on Thursday we can probably skip load-testing the webhook retry queue and just monitor errors in production — anyone else have thoughts before we move on?"',
      speakerGender: 'female',
      scenarioBrief:
        'A fast-paced US/UK cross-functional call is moving on without catching a real production risk. Claim the floor smoothly in 2–3 sentences without sounding rude or staying silently deferential.',
      targetSeconds: 30,
      modelResponse:
        'Building on Sarah’s timeline point before we lock Thursday’s cutover — skipping load-testing on the retry queue risks a 504 cascade during peak traffic. Can I suggest a 20-minute synthetic replay test tomorrow morning so we ship Thursday safely with verified latency numbers?',
    },
    {
      id: 'mid_metric_interruption_recovery',
      title: 'Mid-Metric Interruption Recovery',
      badgeLabel: 'Executive Interruption',
      meetingAudioCue:
        'Marcus (VP Engineering — cutting in mid-sentence): "Hold on — sorry to jump in, we only have ninety seconds left. Are we hitting Friday’s customer SLA or not, and what exact metric proves it?"',
      speakerGender: 'male',
      scenarioBrief:
        'A skeptical VP interrupts you mid-explanation. Acknowledge briefly without apologizing or losing composure, deliver the bottom-line Yes/No status, and anchor it in one concrete metric.',
      targetSeconds: 25,
      modelResponse:
        'Good catch, Marcus — short answer is yes, we are on track for Friday’s 99.5% SLA. Our canary batch already cut p99 checkout latency from 840ms to 190ms across 120,000 test requests, and the final security sign-off lands at 15:00 UTC today.',
    },
    {
      id: 'epistemic_honesty_no_bluff',
      title: 'Epistemic Honesty (Zero-Bluffing Under Pressure)',
      badgeLabel: 'Non-Bluffing Rigor',
      meetingAudioCue:
        'Director of Finance (unexpected question): "Quick question before we wrap — what was our exact Q3 churn percentage specifically for annual enterprise accounts in EMEA?"',
      speakerGender: 'female',
      scenarioBrief:
        'You do not have that segmented figure in front of you. Resist guessing or inventing a rough percentage — state the honest boundary, name your exact verification source, and commit to a hard timestamp/channel.',
      targetSeconds: 25,
      modelResponse:
        'I do not have the segmented EMEA annual enterprise churn figure in front of me, and I do not want to guess on a board metric. I will query the Q3 cohort table right after this call and post the verified breakdown in #launch-ops by 16:00 UTC today.',
    },
  ];

const FLOOR_BRIDGE_RE =
  /\b(?:building\s+on|to\s+add\s+to|before\s+we\s+(?:lock|move\s+on|wrap|finalize)|quick\s+(?:point|flag|note)\s+on|jumping\s+in\s+briefly|piggybacking\s+on|aligning\s+with|if\s+i\s+(?:may|can)\s+add|one\s+quick\s+risk\s+before)\b/i;
const FLOOR_PROPOSAL_RE =
  /\b(?:suggest|propose|option|test|check|risk|mitigate|verify|safely|protect|instead|20-minute|canary|load-?test|replay)\b/i;
const FLOOR_RUDE_RE =
  /\b(?:shut\s+up|stop\s+talking|let\s+me\s+finish|you\s+are\s+wrong|that\s+(?:idea|plan)\s+makes\s+no\s+sense|you\s+must\s+stop)\b/i;

const INTERRUPT_CALM_ACK_RE =
  /\b(?:good\s+(?:catch|point|question)|fair\s+(?:point|question)|glad\s+you\s+asked|short\s+answer|bottom\s+line|to\s+answer\s+(?:that\s+)?directly|yes[,\s—-]|no[,\s—-]|on\s+track|at\s+risk)\b/i;
const INTERRUPT_APOLOGY_COLLAPSE_RE =
  /\b(?:sorry,?\s*sorry|i\s+am\s+so\s+sorry|forgive\s+me|respected\s+(?:sir|madam)|please\s+let\s+me\s+start\s+over)\b/i;

const EPISTEMIC_BOUNDARY_RE =
  /\b(?:i\s+(?:don'?t|do\s+not)\s+have|not\s+in\s+front\s+of\s+me|(?:don'?t|do\s+not)\s+want\s+to\s+guess|rather\s+not\s+(?:guess|speculate)|haven'?t\s+verified|don'?t\s+know\s+(?:that|the)\s+exact|cannot\s+confirm\s+that\s+number\s+offhand)\b/i;
const EPISTEMIC_VERIFY_MECH_RE =
  /\b(?:query|pull|check|verify|audit|confirm\s+with|cohort\s+table|dashboard|analytics|warehouse|logs|finance\s+sheet|post\s+the\s+verified|send\s+the\s+exact)\b/i;
const EPISTEMIC_TIMESTAMP_RE =
  /\b(?:by\s+\d{1,2}(?::\d{2})?\s*(?:utc|gmt|est|pst|pkt|am|pm)?|by\s+eod|within\s+\d+\s*(?:minutes?|mins?|hours?)|by\s+(?:today|tomorrow|friday|5\s*pm|end\s+of\s+day)|in\s+#[a-z0-9_-]+|right\s+after\s+this\s+call)\b/i;
const EPISTEMIC_BLUFF_GUESS_RE =
  /\b(?:maybe\s+(?:around|about|like)?\s*\d+|probably\s+(?:around|about)?\s*\d+|i\s+(?:think|guess)\s+(?:maybe\s+)?(?:around|about)?\s*\d+|\d+\s*(?:%|percent)\s*(?:probably|maybe|i\s+guess)|around\s+\d+\s*(?:to|or|-)\s*\d+\s*(?:%|percent)?\s*(?:probably|maybe)?|roughly\s+\d+\s*(?:%|percent)\s*(?:maybe|probably)?)\b/i;

export interface EvaluateFloorClaimingDrillInput {
  drillId: CareerFloorClaimingDrillId;
  transcript: string;
  durationSec?: number;
}

export function evaluateFloorClaimingDrill(
  input: EvaluateFloorClaimingDrillInput
): CareerFloorClaimingEvaluation {
  const clean = input.transcript.trim();
  const words = countWords(clean);
  const signals = analyzeCareerTranscriptSignals(clean, input.durationSec);
  const checklistItems: CareerWrittenArtifactChecklistItem[] = [];
  const detectedViolations: string[] = [];
  const upgradeTips: string[] = [];
  let fatalViolation = false;

  if (input.drillId === 'polite_floor_claiming') {
    const hasBridge = FLOOR_BRIDGE_RE.test(clean);
    const hasProposal = FLOOR_PROPOSAL_RE.test(clean);
    const isRude =
      FLOOR_RUDE_RE.test(clean) ||
      signals.politenessRegisterStatus === 'unmitigated_blunt_imperative';
    const isServile =
      signals.honorificOrApologyMatches.length > 0 ||
      signals.politenessRegisterStatus === 'over_deferential_servile';

    if (isRude) {
      fatalViolation = true;
      detectedViolations.push(
        'Unmitigated blunt interruption risks burning cross-functional trust.'
      );
      upgradeTips.push(
        'Bridge collaboratively ("Building on Sarah’s timeline point...") before surfacing your risk.'
      );
    }
    if (isServile) {
      detectedViolations.push(
        'Over-deferential apology weakened your executive floor claim.'
      );
      upgradeTips.push(
        'Drop "Respected Sir" / "sorry to interrupt" and bridge directly onto the technical/business point.'
      );
    }

    checklistItems.push(
      { id: 'collab_bridge', label: 'Collaborative Floor-Claiming Bridge', passed: hasBridge },
      { id: 'concrete_proposal', label: 'Concise Risk + Actionable Proposal', passed: hasProposal },
      { id: 'peer_parity', label: 'Balanced Executive Parity (Neither Rude Nor Servile)', passed: !isRude && !isServile }
    );

    if (!hasBridge)
      upgradeTips.push('Open with a collaborative entry cue ("Building on Sarah’s point before we lock Thursday...").');
    if (!hasProposal)
      upgradeTips.push('Pair the flagged risk with a lightweight alternative or test.');
  } else if (input.drillId === 'mid_metric_interruption_recovery') {
    const hasCalmAck = INTERRUPT_CALM_ACK_RE.test(firstNWords(clean, 15));
    const hasMetric =
      signals.quantifiedMetricMatches.length > 0 ||
      /\d+%|\d+\s*ms|\d{1,2}:\d{2}/i.test(clean);
    const collapsed =
      INTERRUPT_APOLOGY_COLLAPSE_RE.test(clean) ||
      signals.honorificOrApologyMatches.length > 0;

    if (collapsed) {
      fatalViolation = true;
      detectedViolations.push(
        'Apologetic collapse under interruption undermined composure.'
      );
      upgradeTips.push(
        'Acknowledge in 3 words ("Good catch, Marcus —") and land the Yes/No bottom line immediately.'
      );
    }

    checklistItems.push(
      { id: 'calm_ack', label: 'Calm 3-Word Ack + Immediate Bottom Line', passed: hasCalmAck },
      { id: 'metric_anchor', label: 'Quantified Proof / SLA Anchor', passed: hasMetric },
      { id: 'zero_apology', label: 'Zero Apology Collapse Under Interruption', passed: !collapsed }
    );

    if (!hasCalmAck)
      upgradeTips.push('Open immediately with "Good catch — short answer is yes/no, we are on track..."');
    if (!hasMetric)
      upgradeTips.push('Cite one verified SLA, latency, or completion timestamp.');
  } else {
    const bluffed = EPISTEMIC_BLUFF_GUESS_RE.test(clean);
    const hasBoundary = EPISTEMIC_BOUNDARY_RE.test(clean);
    const hasVerifyMech = EPISTEMIC_VERIFY_MECH_RE.test(clean);
    const hasTimestamp = EPISTEMIC_TIMESTAMP_RE.test(clean);

    if (bluffed) {
      fatalViolation = true;
      detectedViolations.push(
        'Guessed / Fabricated Metric Detected: Never bluff percentages under executive questioning.'
      );
      upgradeTips.push(
        'Never guess ("maybe around 35% probably") — state the boundary cleanly, name the data source, and commit to a hard UTC/EOD timestamp.'
      );
    }

    checklistItems.push(
      { id: 'honest_boundary', label: 'Explicit Honest Knowledge Boundary', passed: hasBoundary && !bluffed },
      { id: 'verify_source', label: 'Exact Verification Data Source / Action', passed: hasVerifyMech },
      { id: 'hard_timestamp', label: 'Concrete Follow-Up Timestamp / Channel', passed: hasTimestamp }
    );

    if (!hasBoundary)
      upgradeTips.push('State clearly: "I do not have that segmented figure in front of me."');
    if (!hasVerifyMech)
      upgradeTips.push('Name where you will verify it (e.g. "query the Q3 cohort table").');
    if (!hasTimestamp)
      upgradeTips.push('Commit to an exact time & channel (e.g. "post in #launch-ops by 16:00 UTC").');
  }

  const passedChecks = checklistItems.filter((c) => c.passed).length;
  const ratio = checklistItems.length > 0 ? passedChecks / checklistItems.length : 0;

  let score = 1.65 + ratio * 2.95;
  if (words >= 18 && words <= 85) score += 0.25;
  if (words < 14) score = Math.min(score, 1.8);
  if (fatalViolation) score = Math.min(score, 2.3);
  else if (detectedViolations.length > 0) score = Math.min(score, 3.35);

  const overallBars = round2(clamp(score, 1, 5));
  const passed =
    overallBars >= 3.75 &&
    !fatalViolation &&
    passedChecks >= 2 &&
    words >= 14;

  if (upgradeTips.length === 0) {
    upgradeTips.push(
      'Executive meeting presence verified — concise, calm, and high-trust under live pressure.'
    );
  }

  return {
    drillId: input.drillId,
    overallBars,
    passed,
    wordCount: words,
    checklistItems,
    detectedViolations,
    upgradeTips: upgradeTips.slice(0, 3),
  };
}
