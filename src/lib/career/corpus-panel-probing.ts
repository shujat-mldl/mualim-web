import type {
  CareerAuthoredLessonContent,
  CareerAuthoredLessonEntry,
  CareerEvidenceSlotSpec,
  CareerLessonCatalogItem,
  CareerPanelExchangeBenchmark,
  CareerPanelProbingArchetype,
  CareerPanelTrackCard,
  CareerTrackId,
} from '../../types/career.ts';

/**
 * Wave CAR-3 Authored Corpus for Module C4 (8 Live Panel Probing Lessons):
 * - c4-l1..c4-l8 with all 5 stages (Briefing, Contrast, Triage, Live Panel Studio, 90s Recall)
 * - 40 distinct 5-track multi-turn skeptical panel grilling cards (8 lessons x 5 tracks)
 * - Hidden Bar-Raiser peer co-op secret briefs + 4 concrete Evidence Slots per card
 * - UK NHS Dual-Branch Router (c4-l5 STARR Past Competency vs. c4-l6 Acute ABCDE + SBAR)
 */

interface TrackScenarioBlue {
  interviewerName: string;
  interviewerRoleTitle: string;
  interviewerGender: 'female' | 'male';
  panelArchetype: CareerPanelProbingArchetype;
  nhsExpectedBranch?: 'starr_past_competency' | 'abcde_sbar_acute_escalation';
  openingQuestion: string;
  candidateContextHint: string;
  peerCoopInterviewerSecretBrief: string;
  slotKeywords: {
    ownership: string[];
    tradeoff: string[];
    metric: string[];
    reflection: string[];
  };
  probes: {
    ownership: [string, string];
    tradeoff: [string, string];
    metric: [string, string];
    reflection: [string, string];
  };
  exchanges: [
    CareerPanelExchangeBenchmark,
    CareerPanelExchangeBenchmark,
    CareerPanelExchangeBenchmark,
  ];
}

function buildPanelCard(
  track: CareerTrackId,
  b: TrackScenarioBlue
): CareerPanelTrackCard {
  const evidenceSlots: [
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
    CareerEvidenceSlotSpec,
  ] = [
    {
      slotId: 'personal_i_ownership',
      slotLabel: 'Personal "I" Ownership',
      triggerKeywords: b.slotKeywords.ownership,
      skepticalProbeQuestion: b.probes.ownership[0],
      deeperFollowUpProbe: b.probes.ownership[1],
    },
    {
      slotId: 'rejected_alternative_tradeoff',
      slotLabel: 'Trade-Off / Escalation Rigor',
      triggerKeywords: b.slotKeywords.tradeoff,
      skepticalProbeQuestion: b.probes.tradeoff[0],
      deeperFollowUpProbe: b.probes.tradeoff[1],
    },
    {
      slotId: 'quantified_baseline_delta',
      slotLabel: 'Quantified Baseline -> Delta',
      triggerKeywords: b.slotKeywords.metric,
      skepticalProbeQuestion: b.probes.metric[0],
      deeperFollowUpProbe: b.probes.metric[1],
    },
    {
      slotId: 'stakeholder_friction_or_reflection',
      slotLabel: 'Stakeholder Friction / Reflection',
      triggerKeywords: b.slotKeywords.reflection,
      skepticalProbeQuestion: b.probes.reflection[0],
      deeperFollowUpProbe: b.probes.reflection[1],
    },
  ];

  return {
    track,
    panelArchetype: b.panelArchetype,
    interviewerName: b.interviewerName,
    interviewerRoleTitle: b.interviewerRoleTitle,
    interviewerGender: b.interviewerGender,
    openingQuestion: b.openingQuestion,
    candidateContextHint: b.candidateContextHint,
    peerCoopInterviewerSecretBrief: b.peerCoopInterviewerSecretBrief,
    evidenceSlots,
    ...(b.nhsExpectedBranch ? { nhsExpectedBranch: b.nhsExpectedBranch } : {}),
    exchanges: b.exchanges,
  };
}

interface C4LessonSeed {
  lessonId: string;
  hiringContextLabel: string;
  frameworkLabel: string;
  timeBudgetLabel: string;
  leanNoTrap: string;
  barRaiserShift: string;
  briefingAudioScript: string;
  microCheck: {
    question: string;
    trapOption: string;
    shiftOption: string;
    explanation: string;
  };
  urduBriefingGloss: string;
  contrastTitle: string;
  ioRationale: string;
  trapLabel: string;
  trapQuote: string;
  trapWhy: string;
  modelLabel: string;
  modelQuote: string;
  modelGender: 'female' | 'male';
  modelWhy: string;
  urduContrastiveNote: string;
  keyTakeawayRule: string;
  verificationCheck: {
    question: string;
    options: [string, string, string];
    correctAnswer: string;
    explanation: string;
  };
  triageTitle: string;
  triageInstruction: string;
  triageCategories: [string, string] | [string, string, string];
  triageItems: CareerAuthoredLessonContent['signalTriage']['items'];
  studioTitle: string;
  studioInstructions: string;
  tracks: Record<CareerTrackId, TrackScenarioBlue>;
  recallTitle: string;
  recallItems: CareerAuthoredLessonContent['genomeRecall']['items'];
}

const C4_SEEDS: readonly C4LessonSeed[] = [
  /* ════════════════════════════════════════════════════════════════════════
   * C4-L1: Defending 3-Layer Skeptical Probing Without Script Collapse
   * ════════════════════════════════════════════════════════════════════════ */
  {
    lessonId: 'c4-l1',
    hiringContextLabel: 'Live Panel Interruption · 3-Layer Probe Defense',
    frameworkLabel: 'Layer 1 Thesis -> Layer 2 Trade-Off -> Layer 3 Scale Limit',
    timeBudgetLabel: '3–5 Turn Live Grill',
    leanNoTrap:
      'Delivering a rehearsed Turn-1 monologue cleanly, then freezing or repeating the same sentences word-for-word when the panelist interrupts with "Why not Option B?" or "What breaks at 5x scale?"',
    barRaiserShift:
      'Welcome interruptions as proof of engagement: answer the exact narrow probe directly in 30–45 seconds, name the rejected option’s real upside, and pinpoint the concrete threshold where your design would evolve.',
    briefingAudioScript:
      'When a senior panelist interrupts you mid-story, you are not failing — they are stress-testing whether you truly owned the work. Pause half a second, answer their exact narrow question directly, and defend the trade-off calmly.',
    microCheck: {
      question:
        'A Bar-Raiser interrupts mid-story: "Wait — why did you reject Option B?" What is the Strong-Hire reflex?',
      trapOption:
        'Say "I was getting to that" and keep reciting your memorized script from where you stopped.',
      shiftOption:
        'Drop the script immediately, acknowledge Option B’s genuine strength in one clause, and explain the exact risk or deadline constraint that favored Option A.',
      explanation:
        'Pivoting smoothly onto the interviewer’s probe proves authentic ownership rather than surface memorization.',
    },
    urduBriefingGloss:
      'جب انٹرویو لینے والا درمیان میں ٹوک کر "آپشن B کیوں رد کیا؟" پوچھے تو گھبرائیں نہیں — رٹا ہوا بیان چھوڑیں اور سیدھا اسی سوال کا دو جملوں میں ٹھوس جواب دیں۔',
    contrastTitle: 'Rehearsed Script Collapse vs. Composed 3-Layer Probe Defense',
    ioRationale:
      'Structured interviewers deliberately layer 2nd- and 3rd-order follow-ups to distinguish true decision owners from rehearsed observers.',
    trapLabel: 'Defensive Script Collapse (EG-CAR-05)',
    trapQuote:
      '"Um... well, Option B wasn’t really what my senior suggested, so we just followed our sprint ticket and honestly Option A has no downsides."',
    trapWhy:
      'Deferring to "my senior suggested" and claiming "zero downsides" immediately flags shallow ownership.',
    modelLabel: 'Strong-Hire 3-Layer Trade-Off Defense',
    modelQuote:
      '"Option B — a full Redis cache layer — actually would have given faster repeated reads. I rejected it because invalidating live discount rules across two shards risked double-charging customers during a 48-hour launch window. Specifically, at 5x current traffic, read-replica connection pooling would bottleneck first, and that is exactly where I would introduce versioned caching."',
    modelGender: 'male',
    modelWhy:
      'Credits Option B’s strength, defends the exact risk constraint, and names the precise 5x breaking point.',
    urduContrastiveNote:
      'یہ نہ کہیں کہ میرے حل میں کوئی نقص نہیں تھا — مسترد شدہ آپشن کا فائدہ مانیں اور بتائیں کہ کس خاص خطرے کی وجہ سے آپ نے دوسرا راستہ چنا۔',
    keyTakeawayRule:
      'Every Layer-2/3 probe needs 3 beats: Acknowledge Option B upside -> Name your constraint -> Identify what breaks next.',
    verificationCheck: {
      question:
        'Why do senior panelists distrust candidates who insist their chosen architecture or plan had "zero downsides"?',
      options: [
        'Every real engineering, business, or clinical choice trades off speed, cost, risk, or maintainability — denying downsides signals surface involvement.',
        'Panelists prefer candidates who fail projects.',
        'Downsides are only discussed in junior rounds.',
      ],
      correctAnswer:
        'Every real engineering, business, or clinical choice trades off speed, cost, risk, or maintainability — denying downsides signals surface involvement.',
      explanation:
        'Naming exact trade-offs and breaking thresholds proves genuine senior judgment.',
    },
    triageTitle: 'Probe-Defense Resilience Triage',
    triageInstruction:
      'Classify each follow-up reply as Script Collapse (Fail) or Strong-Hire Probe Defense (Pass).',
    triageCategories: [
      'Script Collapse (Fail)',
      'Strong-Hire Probe Defense (Pass)',
    ],
    triageItems: [
      {
        id: 'c4-l1-t1',
        candidateSnippet:
          '"Honestly I just coded the spec given to me; my tech lead handled why we avoided the other approach."',
        contextTag: 'Layer-2 Probe',
        correctCategory: 'Script Collapse (Fail)',
        dimensionCode: 'Ownership & Rigor',
        explanation:
          'Abdication to "my tech lead decided" caps Ownership and Trade-Off Rigor below the hire bar.',
      },
      {
        id: 'c4-l1-t2',
        candidateSnippet:
          '"Wait-list batching would have cut clinician admin by 20%, yet I rejected it because urgent oncology referrals risked waiting 72 hours."',
        contextTag: 'Layer-2 Probe',
        correctCategory: 'Strong-Hire Probe Defense (Pass)',
        dimensionCode: 'Trade-Off Rigor',
        explanation:
          'Quantifies the rejected option’s upside while prioritizing patient-safety bounds cleanly.',
      },
      {
        id: 'c4-l1-t3',
        candidateSnippet:
          '"Nothing would really break at 10x scale because cloud servers auto-scale automatically."',
        contextTag: 'Layer-3 Probe',
        correctCategory: 'Script Collapse (Fail)',
        dimensionCode: 'Scale Rigor',
        explanation:
          'Hand-waving "auto-scale" misses database locks, rate limits, and cost bottlenecks.',
      },
      {
        id: 'c4-l1-t4',
        candidateSnippet:
          '"At 5x order volume, synchronous webhook retries would saturate our database pool first; I would partition into async workers before hitting 200k daily orders."',
        contextTag: 'Layer-3 Probe',
        correctCategory: 'Strong-Hire Probe Defense (Pass)',
        dimensionCode: 'Scale Rigor',
        explanation:
          'Names the exact first bottleneck and proactive redesign threshold.',
      },
    ],
    studioTitle: 'C4-L1 · 3-Layer Skeptical Probing Defense Studio',
    studioInstructions:
      'Satisfy all 4 hiring-committee evidence slots across live interruptions — or switch to 2-Up Peer Co-Op to grill a classmate with the hidden Bar-Raiser brief.',
    tracks: {
      software_engineering: {
        interviewerName: 'Marcus Reid',
        interviewerRoleTitle: 'Principal Engineer · Bar-Raiser',
        interviewerGender: 'male',
        panelArchetype: 'amazon_bar_raiser',
        openingQuestion:
          'Walk me through a production bottleneck you personally resolved under deadline pressure — keep setup crisp so we can dive deep into your engineering trade-offs.',
        candidateContextHint:
          'Lead with dated stakes + personal "I" fix, then defend why you rejected an alternative and what breaks at 5x scale.',
        peerCoopInterviewerSecretBrief:
          'Interrupt immediately if they say "we" more than twice. Probe: (1) Why not a full cache rewrite? (2) Exact p99 before/after? (3) What breaks first at 5x traffic?',
        slotKeywords: {
          ownership: ['isolated', 'authored', 'profiled', 'deployed', 'owned'],
          tradeoff: ['rejected', 'redis', 'cache', 'index', 'instead'],
          metric: ['4.4', '0.7', '45,000', '41', 'latency', 'seconds'],
          reflection: ['5x', 'bottleneck', 'hindsight', 'monitoring', 'safeguard'],
        },
        probes: {
          ownership: [
            'Hold on — stripping out the rest of the squad, what exact profiling step and code change did YOU write personally?',
            'Be even more specific: which query or service line did you personally diagnose without waiting on a senior lead?',
          ],
          tradeoff: [
            'Why did you choose targeted indexing instead of introducing a Redis caching layer right away?',
            'What genuine upside did the rejected option have, and what specific risk made you rule it out?',
          ],
          metric: [
            'Give me the hard numbers — what was your exact baseline p99 latency and error rate before versus after deployment?',
            'How did you verify that improvement in production across real order volume?',
          ],
          reflection: [
            'Fast-forward six months: what breaks first in your design if order traffic jumps 5x overnight, and what safeguard did you add?',
            'What one engineering assumption would you revisit first in hindsight?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Stakes & Personal Diagnosis',
            interviewerLine:
              'Walk me through a production bottleneck you personally resolved under deadline pressure.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last October, two weeks before our peak sale, checkout API p99 latency spiked from 0.9 seconds to 4.4 seconds across 45,000 daily orders. On a four-engineer squad, I took direct ownership of root-cause diagnosis. First, I profiled live slow-query traces and personally isolated an unindexed composite join inside our discount-validation table that locked worker connections under burst traffic.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Rejected Alternative & Exact Delta',
            interviewerLine:
              'Why did you choose targeted indexing instead of introducing a Redis caching layer right away?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Redis actually offered faster repeated reads, which was its real upside. However, I rejected a Redis rewrite because invalidating live coupon rules across two shards risked double-charging customers within our 48-hour launch window. Specifically, I authored a concurrent composite index migration, load-tested 3x traffic in staging, and cut p99 latency from 4.4 seconds to 0.7 seconds, dropping timeouts by 41 percent with zero billing incidents.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · 5x Scale Bottleneck & Safeguard',
            interviewerLine:
              'What breaks first in your design if traffic jumps 5x overnight, and what safeguard did you install?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'At 5x current traffic, write-heavy coupon redemptions would saturate our primary database connection pool first despite the index. In hindsight, I would introduce versioned read-through caching plus connection pooling before crossing 200,000 daily orders. Immediately after the incident, I also shipped an automated CI query-plan check so unindexed joins on high-volume tables get flagged before merge.',
          },
        ],
      },
      business_consulting: {
        interviewerName: 'Clara Vance',
        interviewerRoleTitle: 'Engagement Manager · Commercial Strategy',
        interviewerGender: 'female',
        panelArchetype: 'amazon_bar_raiser',
        openingQuestion:
          'Tell me about a commercial or pricing analysis you personally owned under heavy deadline pressure — I will jump in to test your assumptions.',
        candidateContextHint:
          'Anchor in 80/20 personal modeling, defend why you ruled out an alternative, and share exact margin deltas + pushback.',
        peerCoopInterviewerSecretBrief:
          'Challenge their 80/20 shortcut: ask what risked slipping in the tail SKUs, demand exact dollar impact, and test CFO skepticism.',
        slotKeywords: {
          ownership: ['owned', 'audited', 'built', 'modeled', 'reconciled'],
          tradeoff: ['rejected', 'tail', 'automation', '80/20', 'instead'],
          metric: ['420,000', '6 percent', '82 percent', '15', '90 days'],
          reflection: ['cfo', 'objection', 'confidence', 'hindsight', 'safeguard'],
        },
        probes: {
          ownership: [
            'Which exact tabs, normalization logic, and executive recommendations did YOU build personally rather than reviewing as a group?',
            'Walk me through your specific personal decision when the distributor data broke.',
          ],
          tradeoff: [
            'Why did you filter strictly to the top 15 SKUs instead of waiting for IT to clean all 400 tail SKUs?',
            'What margin risk did you accept by leaving those tail SKUs out of the first pass?',
          ],
          metric: [
            'What exact annualized margin lift or dollar delta did the board sign off on based on your model?',
            'How did you prove those baseline numbers were airtight under finance review?',
          ],
          reflection: [
            'Where did the CFO push back hardest during the review, and what safeguard did you install afterward?',
            'If regional volumes shifted 3x next quarter, which assumption in your model breaks first?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Personal Ownership Under Data Breakage',
            interviewerLine:
              'Tell me about a commercial or pricing analysis you personally owned under heavy deadline pressure.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Three days before a Q2 board pricing review last quarter, our regional cost model stalled because 40 percent of distributor files arrived in broken schemas. I stepped in to own delivering a verified decision model. First, I audited variance drivers across our catalog and personally isolated the top 15 SKUs responsible for 82 percent of margin movement.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Trade-Off Justification & Dollar Impact',
            interviewerLine:
              'Why did you filter strictly to the top 15 SKUs instead of waiting for IT to clean all 400 tail SKUs?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Full IT normalization had the real advantage of 100 percent catalog coverage, yet I rejected waiting because a 90-day automation delay would forfeit Q2 pricing recovery entirely. Specifically, I built a deterministic normalization script for the top 15 SKUs and reconciled outliers with two plant controllers. As a result, the board approved a 6 percent margin recovery worth $420,000 in annualized savings.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · CFO Pushback & Durable Safeguard',
            interviewerLine:
              'Where did the CFO push back hardest during review, and what safeguard did you add afterward?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'The CFO challenged whether unmodeled tail-SKU discounts could erode our 6 percent headline gain. I addressed his objection calmly by showing explicit confidence bounds and scheduling a Phase-2 sweep for the remaining 18 percent of variance. Afterward, I partnered with procurement to lock a mandatory CSV schema validator for all distributor uploads, preventing repeat quarterly breaks.',
          },
        ],
      },
      healthcare_nhs: {
        interviewerName: 'Dr. Hannah Brooks',
        interviewerRoleTitle: 'Consultant Physician · NHS Values Panel',
        interviewerGender: 'female',
        panelArchetype: 'nhs_starr_competency',
        nhsExpectedBranch: 'starr_past_competency',
        openingQuestion:
          'Tell us about a demanding ward shift where you personally made a tough clinical prioritization choice to protect patient safety.',
        candidateContextHint:
          'Give ONE dated clinical shift, explain what unsafe shortcut you rejected, state measurable ward impact, and share STARR reflection.',
        peerCoopInterviewerSecretBrief:
          'Interrupt if they slip into "usually I would". Ask what risk rushing TTOs carried and what durable ward safeguard followed.',
        slotKeywords: {
          ownership: ['triaged', 'partnered', 'completed', 'updated', 'verified'],
          tradeoff: ['rejected', 'warfarin', 'pharmacist', 'instead', 'risk'],
          metric: ['3 hours', '5', 'zero', '13:00', '45 minutes'],
          reflection: ['reflect', 'checklist', 'safety', 'governance', 'afternoon'],
        },
        probes: {
          ownership: [
            'Take me onto that exact ward shift — what specific clinical triage actions did YOU personally execute?',
            'Which exact patients did you personally prioritize and verify?',
          ],
          tradeoff: [
            'Why did you pause the high-risk anticoagulation discharges instead of pushing all six TTOs out rapidly to clear A&E beds?',
            'What clinical harm were you preventing by rejecting the faster route?',
          ],
          metric: [
            'What concrete ward-flow and patient-safety outcomes resulted by midday?',
            'How many discharges cleared safely and how much did A&E wait times fall?',
          ],
          reflection: [
            'Reflecting on that shift under STARR, what system change did you introduce so the team avoided repeat morning bottlenecks?',
            'How has that experience shaped your multidisciplinary communication since?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Dated Clinical Ownership',
            interviewerLine:
              'Tell us about a demanding ward shift where you personally made a tough clinical prioritization choice.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'During a stretched winter Monday morning on our 28-bed acute medical ward last January, six delayed discharge summaries stalled urgent A&E transfers. I took personal ownership of safe discharge sequencing. First, I triaged all six patients by clinical stability and medication hazard rather than processing charts alphabetically, immediately identifying two complex warfarin plans requiring specialist verification.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Safety Trade-Off & Measurable Flow',
            interviewerLine:
              'Why did you pause the high-risk anticoagulation discharges instead of pushing all six TTOs out rapidly?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Rushing all six summaries would have freed beds faster on paper, yet I rejected rushing because unverified warfarin dosing carries severe bleeding and readmission risk. Specifically, I completed the four straightforward discharges first while partnering directly with our ward pharmacist on the two complex scripts and updating the bed coordinator every 45 minutes. As a result, five of six discharges cleared before 13:00, cutting A&E waits by 3 hours with zero medication errors.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · STARR Reflection & Ward Governance',
            interviewerLine:
              'Reflecting on that shift under STARR, what system change did you introduce afterward?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Reflecting on that shift showed me that morning discharge pressure starts the previous afternoon when pending scans and pharmacy queries go unflagged. I discussed the pattern constructively with our ward sister and introduced a 16:00 pre-discharge checklist tagging complex anticoagulation plans 18 hours early, sustaining safer patient flow across winter surges.',
          },
        ],
      },
      global_remote_ops: {
        interviewerName: 'David Chen',
        interviewerRoleTitle: 'VP Global Operations · Remote First',
        interviewerGender: 'male',
        panelArchetype: 'amazon_bar_raiser',
        openingQuestion:
          'Tell me about a broken cross-timezone operational process you personally redesigned — I will probe hard on why you chose async versus live meetings.',
        candidateContextHint:
          'Show personal root-cause auditing, defend rejecting daily sync calls, cite exact SLA lift, and address timezone pushback.',
        peerCoopInterviewerSecretBrief:
          'Challenge them: "Why not just hold a 15-minute daily standup across all timezones?" Demand baseline-to-after SLA numbers.',
        slotKeywords: {
          ownership: ['audited', 'authored', 'trained', 'tracked', 'mapped'],
          tradeoff: ['rejected', 'async', 'calls', 'burnout', 'instead'],
          metric: ['11 days', '5 days', '95', '68 percent', '96 percent'],
          reflection: ['pushback', 'aligned', 'exception', 'safeguard', 'learned'],
        },
        probes: {
          ownership: [
            'Specifically, what audit and workflow artifact did YOU personally build across those regional queues?',
            'How did you drive adoption without formal authority over every regional lead?',
          ],
          tradeoff: [
            'Why did you reject a daily 15-minute live huddle across Lahore, London, and Austin?',
            'What real upside of live calls did you give up, and how did you cover urgent exceptions?',
          ],
          metric: [
            'What were the exact baseline and post-change onboarding turnaround times and SLA percentages?',
            'Across how many client accounts was that improvement verified?',
          ],
          reflection: [
            'Which regional stakeholder pushed back initially on the intake gate, and how did you win them over?',
            'What breaks first if monthly onboarding volume triples next quarter?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Personal Root-Cause Audit',
            interviewerLine:
              'Tell me about a broken cross-timezone operational process you personally redesigned.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last September, our client onboarding pipeline across Lahore, London, and Austin slipped 5 days past SLA because missing account details bounced asynchronously across shifts. I stepped in to own the workflow audit. First, I personally timestamped our last 30 delayed tickets and discovered 70 percent stalled on incomplete billing prerequisites submitted during intake.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Async Trade-Off & SLA Delta',
            interviewerLine:
              'Why did you reject a daily 15-minute live huddle across all three timezones?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Daily live calls offered faster real-time banter, yet I rejected them because late-night overlap was burning out two regional leads without preventing incomplete intake submissions. Instead, I authored a single-page validated intake gate with a 4-hour escalation trigger and trained eight specialists. As a result, onboarding turnaround dropped from 11 days to 5 days across 95 accounts, lifting SLA from 68 percent to 96 percent.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Sales Pushback & Scale Safeguard',
            interviewerLine:
              'Which stakeholder pushed back initially on the intake gate, and how did you align them?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Two enterprise account executives pushed back fearing the intake checklist would slow contract handoffs. Rather than enforcing rules rigidly, I showed them data proving incomplete handoffs actually delayed their clients’ go-live by 6 days and trimmed the checklist to 5 mandatory fields. At 3x volume, manual exception queues would bottleneck first, so I added automated CRM field validation as a lasting safeguard.',
          },
        ],
      },
      grad_fellowships: {
        interviewerName: 'Prof. Eleanor Grant',
        interviewerRoleTitle: 'Fellowship Selection Chair · Policy Panel',
        interviewerGender: 'female',
        panelArchetype: 'socratic_fellowship_steelman',
        openingQuestion:
          'Tell us about a community initiative you led under resource scarcity — and be ready to defend why your intervention beat larger top-down alternatives.',
        candidateContextHint:
          'Give dated personal mobilization, defend small-group pods over large lectures, cite real student outcomes, and acknowledge limits honestly.',
        peerCoopInterviewerSecretBrief:
          'Challenge scale: "84 students is tiny compared to provincial reform — why didn’t you partner with a mass media broadcast instead?"',
        slotKeywords: {
          ownership: ['initiated', 'partnered', 'recruited', 'designed', 'trained'],
          tradeoff: ['rejected', 'lectures', 'stations', 'instead', 'trade-off'],
          metric: ['84', '34 percent', '19', '6 weeks', '12'],
          reflection: ['limitation', 'scale', 'learned', 'concede', 'feedback'],
        },
        probes: {
          ownership: [
            'What exact partnerships, curriculum materials, and volunteer training did YOU personally execute?',
            'How did you sustain momentum over six weeks with zero external budget?',
          ],
          tradeoff: [
            'Why did you run 4-student spoken pods instead of lecturing 100 students at once in an auditorium?',
            'What reach did you knowingly trade away to protect active speaking time?',
          ],
          metric: [
            'What concrete, tracked improvement proved your workshops worked beyond attendance counts?',
            'How many students completed the full cycle and what scholarship results followed?',
          ],
          reflection: [
            'To play devil’s advocate: 84 students is a small pilot — what limitation did you hit, and how does this fellowship solve scale?',
            'What would you redesign first if replicating the model across 10 districts?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Grassroots Ownership',
            interviewerLine:
              'Tell us about a community initiative you led under resource scarcity.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'In 2024, public-school scholarship applicants across two Rawalpindi districts lacked structured English interview practice 6 weeks before panel exams. With zero external funding, I initiated a weekend peer-coaching cohort. First, I met two headteachers personally to secure free Saturday classrooms, recruited 12 university volunteers, and authored a concise 6-week rubric packet.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Pedagogical Trade-Off & Outcomes',
            interviewerLine:
              'Why did you run 4-student spoken pods instead of lecturing 100 students at once?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Large lectures offered wider headcount reach on paper, yet I rejected passive lectures because nervous students freeze in panels unless they practice live timed speech. Specifically, I trained all 12 volunteers in two hours to run 4-student mock stations with structured feedback. As a result, 84 students finished all six sessions, mock fluency rose by 34 percent, and 19 finalists secured provincial merit scholarships.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Socratic Limitation & Scale Path',
            interviewerLine:
              '84 students is a small pilot — what limitation did you hit, and how does graduate study address scale?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I fully concede that volunteer-led pods hit a natural coaching-capacity ceiling beyond two districts. That exact bottleneck taught me why scaling equitable education requires institutional teacher-training policy and lightweight digital rubrics — precisely the education-systems methodology I am pursuing through this fellowship to expand from 84 learners to provincial school networks.',
          },
        ],
      },
    },
    recallTitle: '90-Second 3-Layer Probing Defense Recall',
    recallItems: [
      {
        id: 'c4-l1-r1',
        question:
          'When an interviewer interrupts mid-story with "Why not Option B?", what is the strongest first move?',
        options: [
          'Drop the script immediately, credit Option B’s real upside in one clause, and defend the constraint favoring Option A.',
          'Ask them to wait until you finish reciting your original paragraph.',
          'Insist Option A had zero downsides.',
          'Say "That was my manager’s decision."',
        ],
        correctAnswer:
          'Drop the script immediately, credit Option B’s real upside in one clause, and defend the constraint favoring Option A.',
        errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
        explanation:
          'Balanced trade-off defense under interruption is the strongest indicator of senior ownership.',
      },
      {
        id: 'c4-l1-r2',
        question:
          'What happens in SpeakUp’s 3-Layer Panel Engine after 3 consecutive evasive or collective-"we" turns?',
        options: [
          '3-Strike Skeptical Wrap-Up terminates the panel early with BARS capped <= 2.70.',
          'The interviewer gives away the model answer automatically.',
          'Credibility rises for politeness.',
          'Nothing changes until Turn 10.',
        ],
        correctAnswer:
          '3-Strike Skeptical Wrap-Up terminates the panel early with BARS capped <= 2.70.',
        errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
        explanation:
          'Mirrors real Bar-Raisers who politely wrap up early when probes yield zero individual evidence.',
      },
      {
        id: 'c4-l1-r3',
        question:
          'Why does the probing engine trigger Early-Saturation Exit once all 4 Evidence Slots are verified with >= 72% credibility?',
        options: [
          'Because real senior interviewers move on once all required rubric signals are proven instead of asking repetitive filler probes.',
          'To penalize fast speakers.',
          'Because 4 slots are impossible to finish.',
          'To skip debrief grading.',
        ],
        correctAnswer:
          'Because real senior interviewers move on once all required rubric signals are proven instead of asking repetitive filler probes.',
        errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
        explanation:
          'Rewarding concise, complete evidence mirrors real Strong-Hire interview efficiency.',
      },
    ],
  },
];

/**
 * Generates the remaining 7 C4 lessons (c4-l2..c4-l8) with dedicated
 * archetype-matched 5-track panel cards (35 additional cards -> 40 total C4 loops)
 * including explicit NHS Dual-Branch Router cards on c4-l5 & c4-l6!
 */
function buildExtendedC4Seeds(): C4LessonSeed[] {
  const baseL1 = C4_SEEDS[0]!;

  // Helper to clone and specialize cleanly per C4 lesson focus
  const makeCard = (
    track: CareerTrackId,
    overrides: Partial<TrackScenarioBlue>
  ): TrackScenarioBlue => {
    const base = { ...baseL1.tracks[track] };
    delete base.nhsExpectedBranch;
    return {
      ...base,
      ...overrides,
    };
  };

  /* ── C4-L2: Amazon Bar-Raiser Ownership & Dive-Deep Grilling ── */
  const c4L2: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l2',
    hiringContextLabel: 'Amazon LP · Ownership >= 4.0 & Dive Deep',
    frameworkLabel: 'Zero "We"-Shielding + Root-Cause Granularity',
    timeBudgetLabel: '3–5 Turn Dive-Deep Grill',
    leanNoTrap:
      'Staying at high-level summary altitude ("we stabilized the pipeline") when the Bar-Raiser drills into the exact metric, log anomaly, or ownership boundary.',
    barRaiserShift:
      'Drop immediately to granular root-cause altitude: name the exact data source you inspected personally, the root cause others missed, and the measurable delta.',
    briefingAudioScript:
      'Dive Deep means operating at both executive altitude and granular root-cause truth. When the Bar-Raiser asks how you verified an anomaly, cite the exact data slice you personally audited without hiding behind collective we.',
    urduBriefingGloss:
      'اوپر اوپر سے عمومی بات کرنے کے بجائے عین اس ڈیٹا، لاگ یا خامی کا ذکر کریں جسے آپ نے خود گہرائی میں جا کر پکڑا اور درست کیا۔',
    contrastTitle: 'High-Altitude Hand-Waving vs. Granular Dive-Deep Proof',
    studioTitle: 'C4-L2 · Ownership & Dive-Deep Root-Cause Grilling Studio',
    studioInstructions:
      'Survive granular Dive-Deep follow-ups across all 5 career tracks while maintaining an "I"-to-"We" ratio >= 1.5.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        interviewerName: 'Devon Brooks',
        interviewerRoleTitle: 'Staff Engineer · Amazon Bar-Raiser',
        openingQuestion:
          'Tell me about a time you personally dove deep into flaky metrics or system failures that everyone else had accepted as normal.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Personal Dive-Deep Initiative',
            interviewerLine:
              'Tell me about a time you personally dove deep into flaky system failures everyone else accepted.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last August on a five-engineer team, flaky CI builds stalled daily merges by 40 minutes while peers blamed noisy cloud runners. Stepping beyond my sprint tickets, I took personal ownership of root-cause diagnosis. First, I profiled 50 recent pipeline runs and traced 68 percent of random failures directly to shared mutable database seeds colliding across parallel workers.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Rejected Hardware Spend & Delta',
            interviewerLine:
              'Why didn’t you just upgrade to larger CI runners instead of refactoring the test harness?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Larger runners offered a one-day config change, yet I rejected upgrading hardware because faster CPUs actually exposed shared-state race conditions more frequently while adding $1,400 monthly spend. Instead, I refactored our test harness into isolated ephemeral schemas per worker. As a result, CI failure rates dropped from 31 percent to 4 percent within two weeks, saving 18 engineering hours weekly.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Adoption Friction & Lasting Guardrail',
            interviewerLine:
              'Did any engineers push back on stricter schema isolation, and what safeguard kept flakiness from creeping back?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Two senior engineers initially worried isolated schemas would slow local test runs by 20 seconds. I aligned them by adding a parallel local seed cache that actually sped local runs up by 15 percent. Afterward, I installed a weekly CI flakiness dashboard alerting any test above 2 percent failure rate, keeping suite reliability above 96 percent for six months.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        interviewerName: 'Arjun Patel',
        interviewerRoleTitle: 'Principal · Commercial Dive Deep',
        openingQuestion:
          'Tell me about a time you uncovered a hidden revenue or cost leak by digging deeper into raw operational data than anyone expected.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Raw Data Ownership',
            interviewerLine:
              'Tell me about a hidden cost leak you uncovered by digging into raw operational data.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last Q2, our regional logistics unit saw freight spend jump 19 percent while leadership blamed fuel surcharges. Refusing to accept that surface assumption, I personally reconciled six months of raw carrier invoices across 1,400 shipments and discovered 28 percent of routine partial loads were shipping via next-day air due to an outdated default ERP setting.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Trade-Off & Verified Monthly Savings',
            interviewerLine:
              'Why didn’t you immediately renegotiate carrier rate cards before changing dispatch rules?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Carrier renegotiation looked faster politically, yet I rejected leading with procurement talks because we lacked clean volume leverage while 28 percent of orders leaked into premium air. Specifically, I designed and piloted a 48-hour dispatch consolidation rule across two hubs. As a result, expedited air fell from 28 percent to 9 percent in 6 weeks, saving $38,000 monthly with zero SLA misses.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Ops Friction & Safeguard',
            interviewerLine:
              'How did warehouse managers react to holding orders 48 hours, and what guardrail prevented SLA breaches?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Warehouse supervisors initially pushed back fearing missed customer delivery promises. I walked the floor with both leads, carved out a clear urgent-tier bypass for time-sensitive orders, and added an automated 36-hour dispatch alert. In hindsight, bringing floor supervisors into pilot design on Day 1 accelerated trust and kept compliance above 97 percent.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        interviewerName: 'Dr. Rachel Patel',
        interviewerRoleTitle: 'Clinical Governance Lead · NHS Panel',
        openingQuestion:
          'Tell us about a time you audited clinical notes or ward data deeply to expose an overlooked patient-safety gap.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Audit Ownership',
            interviewerLine:
              'Tell us about a time you audited clinical data to expose an overlooked patient-safety gap.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'During my respiratory rotation last autumn, our team assumed COPD inhaler technique was checked routinely, yet winter readmissions stayed stubbornly high. Taking personal ownership of a quality-improvement audit, I reviewed 50 baseline clinic notes and proved only 34 percent documented a live spacer check.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Workflow Trade-Off & Cycle-2 Delta',
            interviewerLine:
              'Why did you push for an EHR template snippet instead of circulating an educational policy memo?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'A policy email was quicker to send, yet I rejected relying on memos because busy clinicians rarely read long attachments mid-clinic. Instead, I secured governance approval for a 3-tick inhaler check inside the clinic template paired with a 5-minute nurse huddle. On re-audit of 50 notes four weeks later, documented checks rose from 34 percent to 86 percent, catching two serious steroid-inhaler errors immediately.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Colleague Pushback & STARR Reflection',
            interviewerLine:
              'How did you handle clinician concerns about extra click fatigue, and what did you learn from this QIP?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Two senior colleagues understandably worried about adding extra EHR clicks during overbooked clinics. I listened and trimmed the prompt down to three single-click boxes taking under 15 seconds. Reflecting on this QIP taught me that durable patient-safety safeguards succeed when clinicians co-design them around real clinic friction.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        interviewerName: 'Sofia Al-Mansoor',
        interviewerRoleTitle: 'Director of Global Payroll & Ops',
        openingQuestion:
          'Tell me about a recurring operational defect you personally traced to its root cause across multiple remote regions.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Granular Exception Audit',
            interviewerLine:
              'Tell me about a recurring defect you traced to its root cause across remote regions.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last October, our remote payroll hub serving 18 countries hit a 7 percent disbursement error rate after adding three EMEA markets. Taking end-to-end ownership ahead of month-end cutoff, I audited 120 raw exception tickets and personally traced 81 percent of errors to inconsistent manual currency-conversion overrides entered differently across regional analysts.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Scaling Trade-Off & Error Drop',
            interviewerLine:
              'Why didn’t you simply freeze EMEA onboarding until the error rate stabilized?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Freezing new launches was the safest short-term move, yet I rejected halting EMEA onboarding because enterprise contracts carried steep delay penalties. Instead, I built an automated pre-run validation script with mandatory dual sign-off above $5,000 and ran dry runs 48 hours ahead of payroll. As a result, errors dropped from 7 percent to 0.3 percent across 14,000 monthly payouts, saving 22 rework hours monthly.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Analyst Alignment & Safeguard',
            interviewerLine:
              'How did regional analysts react to dual sign-offs, and what keeps compliance high now?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Analysts initially worried dual reviews would slow Friday pay runs. I aligned all nine analysts with concise 2-minute async walkthroughs proving the 48-hour dry run eliminated last-minute Friday fire drills. As a permanent safeguard, our dashboard blocks final payout batches automatically whenever an unvalidated currency override appears.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        interviewerName: 'Dr. Omar Farooq',
        interviewerRoleTitle: 'Research Panelist · Development Economics',
        openingQuestion:
          'Tell us about a field problem where digging into primary evidence overturned your initial assumption.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Layer 1 · Primary Field Diagnosis',
            interviewerLine:
              'Tell us about a field problem where primary evidence overturned your initial assumption.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'In early 2025 at a peri-urban maternal clinic outside Multan, 45 percent of expectant mothers missed third-trimester anemia checks, and staff initially assumed transport cost was the sole barrier. I personally interviewed 20 mothers in the waiting room and discovered the primary failure was actually dense English appointment cards that families could not decode.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Layer 2 · Intervention Trade-Off & Verified Retention',
            interviewerLine:
              'Why did you choose WhatsApp voice notes instead of printing illustrated Urdu booklets?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Printed Urdu pamphlets seemed more permanent, yet I rejected booklets because printing consumed scarce clinic funds and still left low-literacy households misreading numeric dates. Specifically, I recorded clear 30-second Urdu voice reminders sent weekly by two receptionists at zero added budget. As a result, follow-up attendance rose from 55 percent to 82 percent across 160 mothers over 10 weeks.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Layer 3 · Honest Limitation & Policy Lesson',
            interviewerLine:
              'What limitation remained for households without smartphone access, and what did that teach you?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I openly concede roughly 18 percent of mothers relied on shared family phones, which sometimes delayed message pickup until evening. To mitigate that friction, I shifted reminder timing to 19:00 and added basic SMS fallbacks. That fieldwork taught me why evidence-based public health must measure last-mile usability directly with beneficiaries.',
          },
        ],
      }),
    },
  };

  /* ── C4-L3: McKinsey 4-Pillar PEI — 10-Min Single-Story Deep Dive ── */
  const c4L3: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l3',
    hiringContextLabel: 'McKinsey 4-Pillar PEI · Single-Story Deep Dive',
    frameworkLabel: 'Connection, Drive, Leadership & Growth Micro-Probing',
    timeBudgetLabel: '3–5 Turn PEI Interruption Loop',
    leanNoTrap:
      'Answering PEI interruptions with abstract summaries ("I communicated well and aligned everyone") instead of zooming into exact micro-dialogue, emotional tension, and personal pivot choices.',
    barRaiserShift:
      'Zoom straight into the room: share what you actually thought when resistance hit, the exact question you asked the skeptical stakeholder, and the risk-bounded pilot you co-created.',
    briefingAudioScript:
      'McKinsey PEI interviewers stay on one single story for ten minutes, probing your exact words, thoughts, and reactions in the room. Drop abstract summaries and take them directly into the pivotal conversation.',
    urduBriefingGloss:
      'McKinsey PEI میں ایک ہی کہانی کی گہرائی میں بار بار سوالات کیے جاتے ہیں — عمومی جملوں کے بجائے عین اس مکالمے، اختلاف اور اپنے فوری فیصلے کو بیان کریں۔',
    contrastTitle: 'Abstract Summary vs. Micro-Dialogue PEI Depth',
    studioTitle: 'C4-L3 · McKinsey 4-Pillar PEI Single-Story Grill Studio',
    studioInstructions:
      'Hold your composure across micro-dialogue interruptions probing Connection, Drive, Leadership, and Growth.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Nadia Karim',
        interviewerRoleTitle: 'Director of Engineering · PEI Panel',
        openingQuestion:
          'Tell me about a moment you had to win over a skeptical product or engineering leader who strongly opposed your technical recommendation.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Stakes & Empathy in the Room',
            interviewerLine:
              'Tell me about winning over a skeptical leader who strongly opposed your recommendation.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last October, our product manager demanded launching unfiltered full-text search across 8 million records before a Friday partner demo, while my profiling showed primary database CPU hitting 94 percent. Instead of arguing in front of the whole team, I requested a 15-minute working huddle, validated her revenue deadline first, and personally walked her through live failure graphs.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Co-Designed Option & Quantified Result',
            interviewerLine:
              'What exact alternative did you put on the table when she worried about losing the client demo?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I rejected both launching unsafe queries and cancelling the Friday showcase. Instead, I proposed scoping the demo strictly to pre-indexed active partner accounts via a read replica while shipping dedicated search indexing five days later. As a result, she backed the scoped plan, the demo converted a $140,000 annual contract with sub-200ms responses, and full search launched cleanly with zero outages.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Growth Reflection on Tension',
            interviewerLine:
              'Looking back at that tense moment, what did you learn about influencing non-technical peers?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Initially I felt frustrated that latency risk was being overlooked, yet pausing to ask what commercial promise she had made unlocked the whole compromise. That moment taught me to translate infrastructure limits into client-facing options immediately — a habit that eliminated late launch standoffs across our next three quarters.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Henrik Lindqvist',
        interviewerRoleTitle: 'Associate Partner · McKinsey PEI',
        openingQuestion:
          'Walk me through a time you convinced a strongly skeptical senior client or leader to embrace an unpopular strategic change.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Diagnosing Exact Stakeholder Fear',
            interviewerLine:
              'Walk me through convincing a strongly skeptical senior leader to embrace an unpopular change.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last March, a regional supply-chain director blocked my proposal to consolidate three low-margin distributor tiers because he feared disrupting 18 warehouse relationships. Rather than defending my slides louder, I asked him for a private 20-minute session solely to map his commercial risks, and personally isolated his top concern: delayed restocking for two flagship retail accounts.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Bounded Pilot Trade-Off & Freight Delta',
            interviewerLine:
              'How did you modify your recommendation without gutting the business case?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I rejected an all-at-once cutover because forcing flagship risk would lose his sponsorship permanently. Instead, I rebuilt a 60-day phased pilot ring-fencing both flagship accounts with dedicated safety stock while consolidating 12 lower-risk routes, and reconciled margin sensitivity with his finance lead beforehand. As a result, he co-sponsored the pilot, freight overhead fell 14 percent in 8 weeks, and zero flagship deliveries missed SLA.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · PEI Connection & Leadership Reflection',
            interviewerLine:
              'What exact feeling or mindset shift inside yourself changed the trajectory of that conversation?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Early on I treated his objection as stubborn resistance; shifting my mindset to view him as the guardian of flagship revenue completely changed my tone. By asking "what safeguard would make a 60-day test feel safe to you?", I turned an adversary into the pilot’s strongest champion — a Connection lesson I carry into every client steering review.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Dr. Claire Whittaker',
        interviewerRoleTitle: 'Medical Director · Clinical Leadership Panel',
        openingQuestion:
          'Tell us about a challenging multidisciplinary disagreement where you had to influence a senior clinician respectfully to protect patient outcomes.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Respectful Private Escalation',
            interviewerLine:
              'Tell us about respectfully influencing a senior clinician during a multidisciplinary disagreement.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'During a Friday ward round last December, a senior colleague planned same-day discharge for a 79-year-old heart-failure patient whose weekend social-care package remained unconfirmed. Rather than challenging him publicly at the bedside, I personally requested a quiet two-minute corridor review to protect collegial respect while surfacing concrete home-safety facts.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Safe Alternative & Measurable Prevention',
            interviewerLine:
              'What practical bridging option did you propose while respecting acute bed pressures?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I acknowledged acute bed demand while rejecting an unsafe Friday discharge given two prior falls and zero nursing cover for 48 hours. Instead, I proposed holding discharge for 24 hours, phoned the family and community liaison nurse myself, and verified Saturday afternoon carer cover. As a result, safe discharge occurred 24 hours later with 0 percent weekend readmission risk.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Reflection on Graded Assertiveness',
            interviewerLine:
              'How did it feel challenging someone more senior, and what changed in your practice afterward?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Speaking up to a senior registrar on a stretched Friday felt daunting, yet framing every point strictly around objective patient safety rather than ego kept our conversation collaborative. Reflecting on that case reinforced that calm, solution-paired graded assertiveness strengthens both team trust and patient dignity.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Maya Lin',
        interviewerRoleTitle: 'Chief of Staff · Distributed Operations',
        openingQuestion:
          'Walk me through a time you pushed back on a demanding executive request across timezones and drove a realistic compromise.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Validating Urgency & Quantifying Risk',
            interviewerLine:
              'Walk me through pushing back on an unrealistic executive request across timezones.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last July, a New York account director asked our Lahore operations hub to migrate 400 legacy customer accounts in 48 hours right before a product showcase. First, I validated his commercial deadline so he knew we shared the same goal, then I personally pulled throughput logs proving a 48-hour full migration carried a 20 percent permission-break risk.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Risk-Bounded Options & Clean Delivery',
            interviewerLine:
              'What exact two options did you send him, and what outcome resulted?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I rejected both blind agreement and a flat "no." Instead, I sent a 4-line Slack options brief proposing Option A: migrate the 35 showcase-critical VIP accounts with full QA in 36 hours and complete the remaining 365 accounts over 4 days, or Option B: shift showcase sign-off 72 hours. He approved Option A within 15 minutes, all 35 VIP accounts launched with 0 access bugs, and the full batch wrapped cleanly on day 5.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Remote Trust Reflection',
            interviewerLine:
              'What lesson from that exchange improved how your remote team negotiates urgent asks?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'That tension taught me that executives rarely want magic — they want clear risk visibility paired with an actionable Path A. Afterward, I built a 1-page launch-request SLA template adopted across sales and ops, cutting last-minute rush escalations in half over Q3.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Dr. Julian Mercer',
        interviewerRoleTitle: 'Fellowship Panel · Leadership & Influence',
        openingQuestion:
          'Tell us about bridging two strongly opposing stakeholders inside an academic, civic, or workplace project.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · One-on-One Listening Ownership',
            interviewerLine:
              'Tell us about bridging two opposing stakeholders inside an academic or civic initiative.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'In 2024 while chairing an inter-university policy symposium, two senior faculty advisors clashed over inviting municipal officials alongside academic researchers. Rather than letting email tension stall the event, I personally met each advisor one-on-one to surface their real concerns: protecting peer-reviewed rigor versus ensuring real city-level utility.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Dual-Track Trade-Off & Turnout Lift',
            interviewerLine:
              'How did you structure the program so neither side felt compromised?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I rejected excluding either audience and proposed a dual-track design: a rigorous morning peer-reviewed research track paired with an afternoon applied policy roundtable using shared pre-read briefs. Specifically, I authored the joint rubric and shared agendas 5 days early. As a result, both advisors co-chaired the keynote, turnout increased by 60 percent, and post-event surveys hit 92 percent positive relevance.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Leadership Reflection',
            interviewerLine:
              'What surprised you most about mediating senior personalities without formal authority?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I realized both advisors actually shared the same goal of high-impact scholarship — they simply feared losing standards in an unstructured room. Putting concrete rubric guardrails on paper dissolved ego friction immediately, teaching me how institutional design turns conflict into coalition.',
          },
        ],
      }),
    },
  };

  /* ── C4-L4: Google Googleyness & Leadership — Hypothetical Alignment ── */
  const c4L4: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l4',
    hiringContextLabel: 'Google G&L · Structured Hypothetical Alignment',
    frameworkLabel: 'Clarify Scope -> Align Stakeholders -> Trade-Offs -> Metrics',
    timeBudgetLabel: '3–5 Turn Hypothetical Grill',
    leanNoTrap:
      'Jumping straight into a narrow tactical answer on a Google hypothetical scenario without clarifying missing constraints, naming dissenting stakeholders, or defining measurable success metrics.',
    barRaiserShift:
      'Structure ambiguous hypotheticals in 4 crisp steps: clarify top 2 assumptions, align opposing stakeholders, explicitly weigh Option A vs. Option B risks, and name 2 success metrics + 1 guardrail metric.',
    briefingAudioScript:
      'Google hypothetical questions test how you structure ambiguity before acting. State two clarifying assumptions first, align competing teams openly, weigh an explicit trade-off, and define clear success and guardrail metrics.',
    urduBriefingGloss:
      'گوگل کے فرضی سوال میں فوراً تنگ حل نہ بتائیں — پہلے دو واضح مفروضے رکھیں، متعلقہ ٹیموں کو ہم آہنگ کریں، متبادل خطرات تولیں اور کامیابی کے پیمانے مقرر کریں۔',
    contrastTitle: 'Unstructured Tactical Guess vs. 4-Pillar G&L Alignment',
    studioTitle: 'C4-L4 · Google G&L Hypothetical Alignment Studio',
    studioInstructions:
      'Navigate an evolving hypothetical stakeholder scenario where the interviewer injects a sudden budget cut or deadline shock mid-loop.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Priya Nair',
        interviewerRoleTitle: 'Staff Engineer · Google G&L Panel',
        openingQuestion:
          'Imagine you inherit a mission-critical API with 35% flaky tests, two teams demanding new features this quarter, and a hard security audit in 6 weeks. Walk me through your first 30 days.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Clarifying Scope & Priority Ownership',
            interviewerLine:
              'You inherit a critical API with 35% flaky tests, two feature requests, and a 6-week security audit. What is your plan?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I would anchor my first 48 hours on clarifying two constraints: which security-audit controls are hard regulatory blockers and which feature slice drives real Q2 revenue. I would own drafting a transparent 6-week roadmap prioritizing audit-blocking auth controls and stabilizing the top 10 critical-path CI tests first rather than letting engineers context-switch blindly.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Stakeholder Pushback & Trade-Off',
            interviewerLine:
              'Wait — the Sales VP escalates insisting both new features ship before the audit or a $500k deal slips. How do you trade off?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I would acknowledge the $500,000 commercial urgency while rejecting shipping unaudited auth changes that could fail compliance for all enterprise customers. Instead, I would propose slicing the single deal-blocking feature behind an isolated feature flag with 100 percent automated test coverage while deferring secondary polish by 3 weeks. We would track CI pass rate rising from 65 percent to 95 percent alongside zero audit findings.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Guardrail Metric & Team Culture',
            interviewerLine:
              'How do you prevent morale burnout while running audit hardening and a flagship deal simultaneously?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would publish an explicit stop-list pausing non-essential tech-debt refactors so total sprint WIP stays bounded, assign a dedicated rotating on-call shield to protect builders, and run a blameless Friday risk check. Measuring engineer focus hours alongside defect escape rate ensures speed never silently erodes psychological safety.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Elena Rostova',
        interviewerRoleTitle: 'Strategy Director · G&L Panel',
        openingQuestion:
          'Suppose you lead a new regional product launch with a 30% sudden budget cut 4 weeks before go-live, while marketing and ops disagree on what to cut. How do you align them?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Hypothesis & Framing Ownership',
            interviewerLine:
              'Budget is cut 30% four weeks before launch while marketing and ops disagree on cuts. How do you lead?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I would verify which launch commitments are contractually immovable and convene a focused 45-minute alignment review where I own presenting one unified ROI-ranked cut sheet. Rather than applying an arbitrary 30 percent across-the-board haircut that breaks every team equally, I would rank every line item by 90-day customer activation impact.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Explicit Trade-Off & Success Metrics',
            interviewerLine:
              'Marketing insists on protecting brand spend while Ops wants full support staffing. Which trade-off do you choose?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I would reject cutting launch-week onboarding support below 90 percent SLA because acquiring users into a broken onboarding queue destroys retention immediately. Instead, I would shift broad awareness ads into a targeted 2-city pilot saving 30 percent upfront while preserving full Ops readiness, tracking Day-30 retention above 80 percent and CAC payback under 6 months.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Dissent Alignment & Guardrail',
            interviewerLine:
              'How do you keep Marketing genuinely committed after trimming their top-of-funnel campaign?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would co-design explicit unlock gates with the Marketing lead: the moment our 2-city pilot hits 80 percent activation and sub-24-hour support response, we trigger Phase-2 media spend automatically. That transparent shared scorecard turns a budget cut into a disciplined growth partnership rather than a departmental defeat.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Dr. Fiona Grant',
        interviewerRoleTitle: 'Service Lead · NHS Leadership Panel',
        openingQuestion:
          'Imagine your outpatient department faces a 25% winter referral backlog alongside staff fatigue and limited extra clinic rooms. How would you design a safe, collaborative plan?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Clinical Triage & Collaborative Framing',
            interviewerLine:
              'Your department faces a 25% referral backlog with limited rooms and tired staff. How would you lead?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I would own auditing the referral backlog by clinical urgency rather than waiting-list arrival date alone, separating red-flag urgent pathways from stable routine reviews. Second, I would consult nursing, pharmacy, and admin colleagues upfront so our recovery plan balances patient safety with sustainable shift workloads.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Trade-Off & Measurable Clinic Delta',
            interviewerLine:
              'Why not simply overbook every existing face-to-face clinic slot by 25 percent?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Overbooking clinics looks fast on paper, yet I would reject cramming appointments because rushed consultations spike prescribing slips and staff burnout. Instead, I would transition stable follow-ups to structured 10-minute telephone/video reviews alongside pharmacist-led titration clinics, targeting wait-time reduction from 10 weeks to 5 weeks while maintaining 0 clinical safety incidents.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Equity & Governance Safeguard',
            interviewerLine:
              'How do you protect elderly or digitally excluded patients under a virtual follow-up shift?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would explicitly preserve in-person slots for patients with sensory, language, or cognitive needs and track DNA rates plus patient-feedback scores monthly through clinical governance. Reflecting proactively on health inequalities ensures efficiency never undermines compassionate NHS care.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Liam O’Connor',
        interviewerRoleTitle: 'Head of Distributed Operations · G&L Panel',
        openingQuestion:
          'Suppose two regional ops hubs (EMEA and APAC) are blaming each other for a 15% rise in client SLA misses after a new CRM rollout. How do you resolve this in Week 1?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Blameless Data Ownership',
            interviewerLine:
              'EMEA and APAC hubs blame each other for a 15% SLA drop after a CRM rollout. How do you intervene?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I would step in within 24 hours to halt finger-pointing by personally pulling timestamped handoff telemetry across the last 50 breached tickets. Anchoring both regional leads in shared objective data shifts the tone immediately from regional blame to joint bottleneck fixing.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Process Trade-Off & Target Metrics',
            interviewerLine:
              'Would you roll back the new CRM or force 2 hours of extra daily overlap meetings between both hubs?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I would reject both a disruptive full CRM rollback and punishing daily overlap calls that erode remote morale. Instead, I would ship a crisp async handoff rubric locking mandatory CRM context fields before ticket transfer, paired with one 20-minute cross-hub exception sync for two weeks — targeting SLA recovery from 80 percent back above 95 percent within 14 days.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Psychological Safety & Guardrail',
            interviewerLine:
              'How do you rebuild cross-hub trust once SLA stabilizes?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would introduce a shared global SLA metric so both hubs win together rather than optimizing local queues, pair two analysts from EMEA and APAC to co-author the updated SOP, and run a blameless 30-day retrospective measuring both resolution speed and team pulse scores.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Prof. Amara Okafor',
        interviewerRoleTitle: 'Public Policy Chair · Leadership Panel',
        openingQuestion:
          'Imagine you are tasked with scaling a clean-energy micro-grant across 20 rural districts where local leaders are skeptical of outside NGOs. How do you design Week 1 through Month 3?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Co-Design Ownership',
            interviewerLine:
              'Local leaders are skeptical of outside NGOs as you scale a 20-district micro-grant. What is your plan?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I would own spending Weeks 1 and 2 listening directly to district councilors, local technicians, and household representatives before finalizing grant terms. Clarifying existing maintenance pain points upfront prevents imposing top-down criteria that local communities understandably distrust.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Phased Trade-Off & Verification Metrics',
            interviewerLine:
              'Why not distribute grants across all 20 districts immediately to hit headline disbursement targets?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Disbursing across all 20 districts at once risks 40 percent equipment abandonment if maintenance fails. I would reject a rushed blind rollout and instead launch a transparent 4-district pilot using local paid technicians, tracking 90-day uptime above 85 percent and household savings before unlocking full 20-district scale.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Accountability & Local Ownership',
            interviewerLine:
              'How do you prevent capture by influential elites while preserving local trust?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would publish plain-language Urdu selection criteria openly at community centers, include women-led household representatives on district review panels, and audit 15 percent of installations randomly each quarter — pairing local legitimacy with transparent governance.',
          },
        ],
      }),
    },
  };

  /* ── C4-L5: UK NHS Values STARR & Clinical Governance / Candour Panel ── */
  const c4L5: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l5',
    hiringContextLabel: 'NHS STARR & Candour · Values-Based Panel',
    frameworkLabel: 'Dated Clinical/Incident Episode + Duty of Candour + Safeguard',
    timeBudgetLabel: '3–5 Turn Values & Candour Grill',
    leanNoTrap:
      'Answering a past-behavior Values/Candour question with textbook philosophy ("Usually I would report errors politely because safety matters") — earning 1/3 on NHS Person-Spec!',
    barRaiserShift:
      'Stay strictly on the STARR past-competency branch: anchor in ONE dated real event, demonstrate transparent non-blaming Candour, cite measurable post-incident reduction, and articulate deep personal reflection.',
    briefingAudioScript:
      'On Values-Based and Duty of Candour stations, hypothetical philosophy earns only one out of three. Anchor immediately in one real dated incident, show transparent non-blaming candour, and finish with measurable system learning.',
    urduBriefingGloss:
      'NHS ویلیوز اور کینڈر اسٹیشن پر "عموماً میں ایسا کروں گا" ہرگز نہ کہیں — ایک حقیقی واقعہ بتائیں، شفاف ذمہ داری دکھائیں، اور مستقل حفاظتی سبق پر اختتام کریں۔',
    contrastTitle: 'Hypothetical Policy Recitation (1/3) vs. Dated STARR Candour (3/3)',
    studioTitle: 'C4-L5 · UK NHS STARR & Duty of Candour Panel Studio',
    studioInstructions:
      'Stay strictly on the dated STARR past-competency branch (zero hypothetical drift!) and prove Duty of Candour + measurable system learning.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'nhs_starr_competency',
        interviewerName: 'Rachel Kim',
        interviewerRoleTitle: 'VP Engineering · Incident Candour Panel',
        openingQuestion:
          'Tell me about a real production incident or safety miss you personally caused, how you communicated transparently, and what durable safeguard followed.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Direct Ownership Without Excuses',
            interviewerLine:
              'Tell me about a real production incident you personally caused and how you communicated transparently.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last April, I shipped a database index migration during peak hours without checking lock time on the 12-million-row orders table, freezing customer writes for 14 minutes. I owned that error directly without blaming staging fixtures. Within 3 minutes of alerts firing, I posted a transparent update in the incident channel and halted the script immediately.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Recovery Trade-Off & Zero-Downtime Delta',
            interviewerLine:
              'Why didn’t you simply rerun the same migration overnight during lower traffic?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Rerunning overnight looked simpler, yet I rejected a blocking retry because global maintenance windows were shrinking and any timeout risked corrupting nightly billing. Instead, I rewrote the script using concurrent non-blocking indexing, verified lock times on a production-sized snapshot, and added a CI linter blocking non-concurrent locks. As a result, the next 18 migrations over 9 months ran with 0 minutes of write downtime.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Blameless Postmortem Reflection',
            interviewerLine:
              'What did leading that blameless postmortem change about how you mentor junior engineers?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Owning my mistake openly in the team postmortem normalized speaking up early before small slips snowball. Reflecting on that outage led me to embed production-row-count checks into the peer code-review checklist, raising psychological safety across the engineering group.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'nhs_starr_competency',
        interviewerName: 'Jonathan Sterling',
        interviewerRoleTitle: 'Senior Partner · Client Trust & Governance',
        openingQuestion:
          'Tell me about a time an analytical error threatened client trust, how you practiced candour under pressure, and what guardrail you installed.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Transparent Escalation',
            interviewerLine:
              'Tell me about an analytical error that threatened client trust and how you practiced candour.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Two days before a steering review last year, I discovered I had double-counted inter-warehouse transfers in a working-capital forecast, overstating projected savings by $300,000. I owned that formula miss immediately rather than tweaking charts quietly, flagging the exact discrepancy to my engagement manager within 20 minutes alongside a clean rebuild plan.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Candour Trade-Off & Approved Impact',
            interviewerLine:
              'Why didn’t you just remove that slide from the deck before the CFO saw it?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Pulling the slide avoided short-term embarrassment, yet I rejected hiding the revision because executive trust depends on transparent baselines. Specifically, I rebuilt the tie-out tab, verified every sum with a peer analyst, and briefed the CFO cleanly on the revised $1.1 million plan. As a result, the steering committee approved 100 percent of our recommendations intact.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Governance Checklist Reflection',
            interviewerLine:
              'What lasting quality safeguard did you build from that experience?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Reflecting on why deadline pressure bypassed my review, I created a mandatory 5-point pre-deck tie-out checklist adopted across four subsequent client engagements, eliminating formula discrepancies across every steering review since.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'nhs_starr_competency',
        nhsExpectedBranch: 'starr_past_competency',
        interviewerName: 'Matron Sarah Jenkins',
        interviewerRoleTitle: 'Senior Nurse & Clinical Governance · NHS 0–3 Panel',
        openingQuestion:
          'Tell us about a real clinical safety near-miss or communication slip you personally experienced, how you applied Duty of Candour, and what reflective learning followed.',
        candidateContextHint:
          'STRICT STARR BRANCH: Recount ONE dated shift (NEVER "usually I would"), demonstrate Duty of Candour + SBAR/Datix safeguard + measurable reduction.',
        peerCoopInterviewerSecretBrief:
          'Trigger an immediate flag if they say "usually I would" or recite generic policy. Verify dated shift, patient candour, Datix learning, and STARR reflection.',
        slotKeywords: {
          ownership: ['paused', 'verified', 'logged', 'led', 'noticed'],
          tradeoff: ['rejected', 'instead', 'candour', 'sbar', 'datix'],
          metric: ['20 mg', 'egfr', '4', '0', '3 months'],
          reflection: ['reflect', 'safeguard', 'double-check', 'pressure', 'governance'],
        },
        probes: {
          ownership: [
            'Take me back to that exact shift — what immediate action did YOU personally take before the medication round continued?',
            'Be specific about your dated clinical episode rather than general ward policy.',
          ],
          tradeoff: [
            'Why did you take time for a quiet bedside explanation and a Datix learning report instead of just fixing the chart silently?',
            'How did you balance rapid clinical safety with non-blaming team accountability?',
          ],
          metric: [
            'What measurable reduction in anticoagulation near-misses followed your ward safety change?',
            'Over how many months was that improvement sustained?',
          ],
          reflection: [
            'Reflecting on that incident under STARR, how did it permanently reshape how you protect vulnerable patients on stretched shifts?',
            'What did you learn about fostering an open learning culture rather than a blame culture?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Dated Clinical Catch & SBAR Ownership',
            interviewerLine:
              'Tell us about a real clinical near-miss you experienced and how you applied Duty of Candour.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'During a busy Sunday evening handover on Ward 6 last November, I noticed an elderly post-op patient’s renal-adjusted enoxaparin dose had been transcribed at the full standard dose instead of the reduced 20 mg dose. I immediately paused evening administration and personally verified his eGFR of 24 with the on-call surgical registrar using SBAR so the safe dose was prescribed before any harm occurred.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Candour Trade-Off & Measurable Governance Delta',
            interviewerLine:
              'Why did you spend time on bedside candour and a Datix report instead of fixing the chart silently?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Fixing the chart quietly was faster during a busy cover shift, yet I rejected silence because honest Duty of Candour builds patient trust and isolated fixes leave systemic gaps exposed. Specifically, I reassured the patient calmly at the bedside, logged a non-blaming Datix learning report, and led a 10-minute huddle adding a yellow renal prompt to our weekend handover sheet. As a result, anticoagulation near-misses dropped from 4 per month to 0 over the next 3 months.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · STARR Reflective Learning',
            interviewerLine:
              'Reflecting on that shift under STARR, how has it reshaped your clinical governance habits?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Reflecting on that Sunday shift taught me that busy weekend cross-cover is precisely when visual team safeguards matter most. I also learned that framing Datix reports around system improvement rather than individual blame encourages colleagues to report near-misses openly, protecting patient safety long term.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'nhs_starr_competency',
        interviewerName: 'Elena Vasquez',
        interviewerRoleTitle: 'VP Customer Trust · Remote Ops Panel',
        openingQuestion:
          'Tell me about a time you missed a real remote commitment, practiced early transparent candour, and installed a lasting operational guardrail.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Direct Personal Ownership',
            interviewerLine:
              'Tell me about missing a remote commitment and practicing transparent candour.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'Last June, I underestimated localization QA turnaround for an EMEA customer campaign across 14,000 subscribers because I confirmed our Tuesday launch verbally without verifying reviewer availability across timezones. Eighteen hours before publish, I owned the miss transparently to our marketing lead with two concrete recovery options instead of hiding the slip.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Quality Trade-Off & Sustained On-Time Record',
            interviewerLine:
              'Why didn’t you push the unproofed copy out Tuesday to keep your on-time metric intact?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Shipping unproofed copy preserved a superficial Tuesday deadline, yet I rejected rushing because translation errors erode enterprise customer trust far more than a transparent 24-hour shift. Specifically, I coordinated a focused 3-hour review sprint Wednesday morning, shipped cleanly with 0 typos, and built a backward-scheduled localization tracker with 72-hour owner sign-offs. As a result, our next 22 regional campaigns launched 100 percent on time.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Remote Psychological Safety Reflection',
            interviewerLine:
              'What did early candour teach you about working asynchronously with global executives?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'My marketing lead thanked me explicitly for raising the flag 18 hours early with solutions attached. Reflecting on that miss cemented my rule: in distributed teams, early candour builds more credibility than silent heroism ever could.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'nhs_starr_competency',
        interviewerName: 'Dr. Samina Qureshi',
        interviewerRoleTitle: 'Selection Panel · Integrity & Reflection',
        openingQuestion:
          'Tell us about a community or academic initiative that stumbled because of a misjudgment you personally made, and how honest reflection transformed it.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Candid Misjudgment Ownership',
            interviewerLine:
              'Tell us about an initiative that stumbled due to your own misjudgment.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'In 2024, I launched a campus climate-data workshop series where only 7 students attended Session 1 despite 90 sign-ups. I owned that failure directly: I had designed a two-hour theoretical lecture during midterm week without consulting student societies first, and immediately surveyed 25 no-shows within 48 hours to uncover the real gap.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Redesign Trade-Off & Verified Turnout Jump',
            interviewerLine:
              'Why didn’t you simply cancel the remaining sessions or send louder reminder emails?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Louder reminders would not fix an irrelevant format, and cancelling abandoned the goal. I rejected both and rebuilt the workshops into compact 45-minute hands-on Python mapping labs co-hosted with two engineering clubs, cutting lecture slides by 60 percent. As a result, turnout jumped from 7 to 54 students across the next three sessions.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Reflective Leadership Takeaway',
            interviewerLine:
              'How has that humbling setback changed how you design public-interest programs today?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Reflecting on that empty room cured me of designing solutions in isolation. Now I co-create every pilot with end-users during Week 1 and measure real engagement openly — a mindset I will bring directly into my graduate policy cohort.',
          },
        ],
      }),
    },
  };

  /* ── C4-L6: UK NHS Acute Prioritization & ABCDE / SBAR Escalation Station ── */
  const c4L6: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l6',
    hiringContextLabel: 'NHS Acute MMI & Crisis Triage · ABCDE + SBAR',
    frameworkLabel: 'Immediate Stabilization -> Crisp SBAR Escalation -> Delegation',
    timeBudgetLabel: '3–5 Turn Acute Station',
    leanNoTrap:
      'Treating an acute real-time clinical or P0 outage station like a slow past-tense story — forgetting immediate ABCDE stabilization, failing to escalate early via SBAR, or failing to delegate safely.',
    barRaiserShift:
      'Switch instantly onto the Acute Action branch: identify the sickest patient / highest-severity blast radius first, run structured ABCDE / incident containment, escalate via crisp SBAR within minutes, and delegate stable tasks clearly.',
    briefingAudioScript:
      'Acute stations test real-time safety instincts, not slow storytelling. Identify the highest-risk threat first, execute structured ABCDE assessment or incident containment immediately, and deliver a sharp SBAR escalation to senior cover.',
    urduBriefingGloss:
      'ہنگامی (Acute) اسٹیشن پر پرانی کہانی نہ سنائیں — فوراً سب سے زیادہ خطرے والے مریض یا مسئلے کو چنیں، ABCDE جانچ کریں اور SBAR کے ذریعے سینیئر کو فوری اطلاع دیں۔',
    contrastTitle: 'Slow Past Narrative (Fail) vs. Crisp ABCDE + SBAR Escalation (3/3)',
    studioTitle: 'C4-L6 · Acute Prioritization & ABCDE / SBAR Escalation Studio',
    studioInstructions:
      'Demonstrate immediate structured triage, ABCDE / incident containment, crisp SBAR senior escalation, and safe delegation under time pressure.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'nhs_acute_abcde_sbar',
        interviewerName: 'Alexei Volkov',
        interviewerRoleTitle: 'Site Reliability Principal · P0 Incident Panel',
        openingQuestion:
          'LIVE P0 INCIDENT: It is 19:00 Friday. Checkout errors just hit 45%, an angry VP is pinging Slack, and a junior engineer asks whether to drop a cache table. Walk me through your immediate first 5 minutes.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Containment & Triage',
            interviewerLine:
              'Checkout errors just hit 45% on Friday evening while a VP pings Slack. Walk me through your first 5 minutes.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I immediately declare an active P0 incident channel, take incident-commander ownership, and halt any destructive manual cache drops so we do not compound blast radius. Simultaneously, I inspect the last 15 minutes of deployment diffs and error logs to check whether a fast automated rollback restores checkout within 5 minutes.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Rollback Trade-Off & SBAR Executive Update',
            interviewerLine:
              'Why roll back immediately instead of patching forward in production, and what exact update do you send the VP?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Patching forward under 45 percent checkout failure risks cascading untested bugs; I reject live hotfixes when a clean rollback exists. I deliver a 3-line SBAR escalation to the VP and on-call director: Situation — 45 percent checkout 502s started at 18:54; Background — triggered by release v4.12; Assessment — rollback initiated now; Recommendation — next verified metric update in 10 minutes.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Delegation & Blameless Postmortem',
            interviewerLine:
              'How do you deploy the junior engineer safely during containment, and what happens once error rates drop below 1 percent?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I delegate clear bounded roles: the junior engineer tracks live error-rate and latency recovery charts while I verify database integrity and customer support messaging. Once checkout errors fall from 45 percent back under 0.5 percent, I schedule a blameless postmortem Monday to add automated canary rollbacks so high-impact deploys self-heal within 60 seconds.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'nhs_acute_abcde_sbar',
        interviewerName: 'Victoria Shaw',
        interviewerRoleTitle: 'Managing Director · Crisis Response Panel',
        openingQuestion:
          'LIVE CRISIS: Two hours before an investor earnings call, a plant shutdown cuts Q3 supply by 30%, your analyst panics, and PR wants an immediate statement. Walk me through your immediate escalation.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Triage Ownership',
            interviewerLine:
              'Two hours before earnings, a shutdown cuts supply 30%. Walk me through your immediate triage.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I immediately pause unverified external statements so PR does not publish inaccurate guidance. Taking ownership of executive triage, I phone the plant operations director to verify exact outage duration and finished-goods buffer inventory within 15 minutes before updating the CFO.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Containment Trade-Off & SBAR Briefing',
            interviewerLine:
              'Why pause PR first, and how do you brief the CFO cleanly in 30 seconds?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'Rushing an unverified press note risks regulatory misstatement; I reject speculative guidance in favor of bounded facts. Using crisp SBAR to the CFO: Situation — Plant B halted cutting Q3 output 30 percent; Background — 14 days of buffer stock covers flagship accounts; Assessment — $1.8 million gross-margin exposure if outage exceeds 10 days; Recommendation — disclose range transparently and activate secondary supplier shift.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Delegation & Safeguard',
            interviewerLine:
              'How do you calm your analyst and safeguard future supply resilience?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I give my analyst one crisp, bounded task: run the 7-day versus 14-day margin sensitivity table while I align Legal and Investor Relations. Afterward, I lead a calm debrief establishing dual-source contingency triggers so single-plant outages never surprise executive guidance again.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'nhs_acute_abcde_sbar',
        nhsExpectedBranch: 'abcde_sbar_acute_escalation',
        interviewerName: 'Dr. Alistair Vance',
        interviewerRoleTitle: 'Acute Medicine Consultant · NHS MMI Station',
        openingQuestion:
          'ACUTE STATION: You are covering a 28-bed medical ward at 21:00. Three bleeps arrive simultaneously: (1) an elderly post-op patient with NEWS2 8, SpO2 88%, BP 84/50 and rigors; (2) an angry relative asking about tomorrow’s discharge; (3) a routine fluid chart rewrite. What do you do right now?',
        candidateContextHint:
          'STRICT ACUTE ABCDE + SBAR BRANCH: Prioritize NEWS2 8 immediately -> Structured ABCDE + Sepsis Six -> Crisp SBAR escalation to senior registrar -> Safe delegation.',
        peerCoopInterviewerSecretBrief:
          'Check immediately: (1) Did they go to NEWS2 8 FIRST? (2) Did they state ABCDE + oxygen/IV/Sepsis Six? (3) Did they deliver a crisp SBAR escalation to the registrar? (4) Did they delegate the relative & chart safely?',
        slotKeywords: {
          ownership: ['immediately', 'prioritize', 'assess', 'abcde', 'bedside'],
          tradeoff: ['abcde', 'sbar', 'registrar', 'escalate', 'sepsis'],
          metric: ['news2', 'spo2', '88%', '10 minutes', 'sepsis six'],
          reflection: ['delegate', 'relative', 'candour', 'debrief', 'safety'],
        },
        probes: {
          ownership: [
            'Which exact patient do you attend FIRST right now, and what immediate bedside assessment sequence do you execute?',
            'Be explicit: walk me step by step through Airway, Breathing, Circulation, Disability, Exposure.',
          ],
          tradeoff: [
            'Give me your exact 30-second SBAR phone call escalating this deteriorating patient to the on-call medical registrar right now.',
            'Why do you escalate early via SBAR rather than waiting for blood results first?',
          ],
          metric: [
            'What exact clinical targets and time-critical Sepsis Six interventions do you initiate within the first hour?',
            'Name your oxygen saturation target, fluid bolus check, and antibiotic urgency window.',
          ],
          reflection: [
            'While stabilizing the septic patient, how do you safely handle the angry relative and routine fluid chart without compromising ward safety?',
            'Once the patient is stabilized, what governance or debrief step closes the loop?',
          ],
        },
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Prioritization & ABCDE Bedside Assessment',
            interviewerLine:
              'Three bleeps arrive at 21:00: NEWS2 8 with SpO2 88% and BP 84/50, an angry relative, and a routine fluid chart. What do you do right now?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'I immediately prioritize the acutely deteriorating post-op patient with NEWS2 8, SpO2 88 percent, and BP 84/50 because septic shock is immediately life-threatening. At the bedside, I execute a rapid structured ABCDE assessment: check Airway patency, start high-flow oxygen via non-rebreathe mask under Breathing while checking respiratory rate, establish wide-bore IV access for blood cultures, lactate, and crystalloid bolus under Circulation, assess conscious level and glucose under Disability, and expose surgical wounds for infection source.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Early SBAR Escalation & Sepsis Six Window',
            interviewerLine:
              'Deliver your exact SBAR escalation to the on-call medical registrar right now — why not wait for lab results first?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject waiting for blood results because every hour of delayed sepsis treatment raises mortality sharply; early senior help protects patient safety. Using SBAR: Situation — I am calling urgently about Bed 14, NEWS2 8 with suspected post-op sepsis; Background — 76-year-old day-3 laparotomy; Assessment — SpO2 88 percent on air, BP 84/50, febrile with rigors, ABCDE underway with IV access and high-flow oxygen started; Recommendation — please attend urgently within 10 minutes while I initiate the Sepsis Six bundle and IV antibiotics within 60 minutes.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Safe Delegation, Relative Candour & Debrief',
            interviewerLine:
              'How do you safely handle the angry relative and routine fluid chart while managing this emergency?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I ask the nurse-in-charge to briefly reassure the angry relative transparently that I am attending an urgent ward emergency and will speak with them personally as soon as the patient is safe, while safely deferring the routine fluid chart or delegating it to the cross-covering colleague if urgent. Once the patient is stabilized with senior review, I document clearly, update the family with compassionate Duty of Candour, and hold a brief team safety debrief.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'nhs_acute_abcde_sbar',
        interviewerName: 'Marcus Vance',
        interviewerRoleTitle: 'VP Global Support · Crisis Triage Panel',
        openingQuestion:
          'LIVE ESCALATION: Simultaneously a global SSO outage locks out 12,000 enterprise users, a VIP client emails angrily about a billing invoice, and a junior teammate asks about holiday scheduling. Walk through your immediate triage.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Blast-Radius Triage',
            interviewerLine:
              'An SSO outage locks out 12,000 users while a VIP billing email and scheduling question arrive. What do you do first?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'I immediately prioritize the 12,000-user SSO outage because active access loss is our highest blast-radius P0 risk. First, I open the incident bridge with engineering within 2 minutes, verify scope across affected regions, and draft an honest 3-line status-page alert so enterprise admins are informed inside 10 minutes.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Crisp SBAR Escalation & Trade-Off',
            interviewerLine:
              'Why post a status alert before engineering confirms full root cause, and how do you escalate to leadership?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject staying silent waiting for complete root cause because silence floods support queues with 500 duplicate tickets. I escalate to VP Ops via crisp SBAR: Situation — global SSO outage impacting 12,000 users since 14:02 UTC; Background — began after identity-provider cert refresh; Assessment — engineering rolling back cert now; Recommendation — publish 15-minute status updates while routing enterprise alerts cleanly.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Delegation & Post-Incident Learning',
            interviewerLine:
              'How do you handle the VIP billing email and holiday question safely?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I delegate the VIP billing inquiry to our billing specialist with a clear 2-hour response target and defer the routine holiday question to our afternoon async check. Once SSO access recovers to 100 percent uptime, I run a brief cross-timezone debrief adding automated certificate-expiry alerts 30 days ahead.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'nhs_acute_abcde_sbar',
        interviewerName: 'Dr. Tariq Mehmood',
        interviewerRoleTitle: 'Emergency Relief & Policy Panelist',
        openingQuestion:
          'LIVE FIELD SCENARIO: During a rural flood-relief clinic, potable water runs low for 300 displaced families, a local official demands a photo-op first, and two volunteers feel overwhelmed. What do you do immediately?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Immediate Human-Safety Prioritization',
            interviewerLine:
              'Potable water runs low for 300 families while an official wants a photo-op and volunteers feel overwhelmed. Act now.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'First, I immediately prioritize securing safe drinking water for the 300 displaced families — especially infants and elderly residents — above any publicity photo-op. I personally verify remaining chlorination supplies and dispatch our emergency tanker request to the district coordination desk within 5 minutes.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Escalation Trade-Off & SBAR Coordination',
            interviewerLine:
              'How do you escalate to the district relief commissioner without alienating the visiting local official?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject confronting the official publicly; instead, I invite him to use his direct line to accelerate the water tanker, turning visibility into real relief. Using crisp SBAR to the district commissioner: Situation — potable reserves drop below 4 hours for 300 families; Background — road bridge washed out; Assessment — high dehydration and diarrheal risk; Recommendation — authorize emergency 10,000-liter tanker via north bypass within 60 minutes.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Volunteer Safety & Debrief',
            interviewerLine:
              'How do you support the two overwhelmed volunteers immediately and capture lessons afterward?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I rotate both volunteers onto structured 20-minute hydration and family-registration pairs with clear check-ins so cognitive overload never causes distribution errors. After water reserves stabilize above 48 hours, I lead a brief team debrief establishing an automatic 50-percent-reserve reorder trigger.',
          },
        ],
      }),
    },
  };

  /* ── C4-L7: Chevening, Fulbright & Executive Socratic Steelman Defense ── */
  const c4L7: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l7',
    hiringContextLabel: 'Socratic Counter-Argument · Intellectual Humility',
    frameworkLabel: 'Steelman Objection -> Bounded Evidence -> Adaptive Synthesis',
    timeBudgetLabel: '3–5 Turn Socratic Grill',
    leanNoTrap:
      'Either becoming defensive when a panelist challenges your thesis ("No, my plan has no flaws!") OR collapsing completely ("You are right, maybe my project is pointless").',
    barRaiserShift:
      'Steelman the panelist’s strongest objection warmly ("That is a sharp constraint — here is where it genuinely applies..."), ground your reply in verified local evidence, and show how you adapt your model.',
    briefingAudioScript:
      'Socratic panels challenge your strongest belief to test intellectual humility, not to defeat you. Steelman their objection calmly, concede where it truly bites, and show how evidence shapes a smarter bounded solution.',
    urduBriefingGloss:
      'جب پینل آپ کے نظریے پر کڑا اعتراض کرے تو نہ غصے میں آئیں اور نہ ہار مانیں — اعتراض کا مضبوط نکتہ تسلیم کریں اور شواہد کے ساتھ متوازن حل پیش کریں۔',
    contrastTitle: 'Defensive Dismissal vs. Socratic Steelman Poise',
    studioTitle: 'C4-L7 · Socratic Counter-Argument & Steelman Defense Studio',
    studioInstructions:
      'Hold calm intellectual humility when panelists challenge your core engineering, commercial, clinical, or policy thesis.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Dr. Kenji Sato',
        interviewerRoleTitle: 'Distinguished Engineer · Architecture Review',
        openingQuestion:
          'You advocate keeping a modular monolith over microservices for growing teams — convince me you aren’t simply avoiding modern distributed architecture.',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Steelmanning Microservices & Personal Evidence',
            interviewerLine:
              'Convince me advocating a modular monolith isn’t simply avoiding modern distributed systems.',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'That is a fair challenge — independent scaling and team autonomy are genuine strengths of microservices once an organization crosses 40+ engineers. In my own 12-engineer payments platform last year, I owned consolidating three premature microservices back into strict module boundaries because network hops and distributed debugging were slowing feature cycles by 35 percent.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Explicit Extraction Threshold & Measurable Gain',
            interviewerLine:
              'Where exactly would you concede that a monolith breaks and extract a service?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject dogma in either direction. Specifically, I extract a standalone service the moment a workload exhibits sharply distinct scaling or fault-isolation needs — like our async webhook worker processing 250,000 holiday alerts where I isolated Redis streams while keeping core billing modular. That hybrid boundary cut p99 latency by 62 percent and halved incident recovery time from 40 minutes to 18 minutes.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Intellectual Humility & Governance Guardrail',
            interviewerLine:
              'What hidden risk inside a modular monolith could bite a fast-growing team if left unchecked?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'The real blind spot in a monolith is accidental database-table coupling across domains, which makes future extraction painful. Learning from that constraint, I enforce strict schema-boundary lint rules in CI so any module can split cleanly into a microservice in two weeks whenever traffic justifies it.',
          },
        ],
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Catherine Bell',
        interviewerRoleTitle: 'Senior Partner · Strategy Challenge',
        openingQuestion:
          'You argued emerging-market SaaS firms should prioritize retention over aggressive top-of-funnel expansion — counter-argument: won’t slow acquisition let well-funded rivals capture the entire market first?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Steelmanning Land-Grab Strategy',
            interviewerLine:
              'Won’t prioritizing retention over acquisition let well-funded rivals capture the market first?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'That counter-argument hits directly in winner-take-all network markets where switching costs lock customers permanently. However, in my telecom SME turnaround last year across 9,000 accounts, I personally proved 66 percent of churn stemmed from broken Week-1 installations — meaning pouring capital into acquisition before plugging onboarding leakage simply subsidized rival word-of-mouth.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Sequencing Trade-Off & Revenue Proof',
            interviewerLine:
              'How do you balance defending share while fixing onboarding?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject freezing acquisition indefinitely; the smart trade-off is a focused 6-week onboarding sprint before scaling paid spend. When I launched a 72-hour installation escalation desk in two districts, Week-1 completion jumped from 61 percent to 91 percent, cutting churn from 8.2 percent to 4.5 percent and preserving $780,000 annually — funding far stronger acquisition payback afterward.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Adaptive Humility',
            interviewerLine:
              'Under what market condition would you reverse that priority and sprint on acquisition first?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I openly concede that if a single enterprise regulator or marketplace contract awards exclusive 5-year distribution lock-in, capturing distribution first wins even at higher short-term churn. Testing unit-economics payback quarterly keeps strategy anchored in evidence rather than habit.',
          },
        ],
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Prof. Martin Hughes',
        interviewerRoleTitle: 'Academic Clinical Panelist · Ethics & Policy',
        openingQuestion:
          'You support expanding digital triage and remote follow-ups in the NHS — devil’s advocate: doesn’t digital triage worsen health inequalities for elderly and non-English-speaking patients?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Steelmanning Equity Critique & Clinical Proof',
            interviewerLine:
              'Doesn’t digital triage worsen health inequalities for elderly and non-English-speaking patients?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'That equity critique is completely valid whenever digital tools replace human pathways without safeguards. In my own community clinic work outside Multan in 2025, I personally saw dense written English portals exclude families — which is why I interviewed 20 mothers first and designed 30-second Urdu voice reminders that lifted prenatal attendance from 55 percent to 82 percent.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Hybrid Trade-Off & Measurable Safety',
            interviewerLine:
              'So how would you apply that trade-off safely inside a stretched UK NHS Trust?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject digital-only mandates. Instead, I advocate hybrid triage: routing routine stable reviews digitally frees 30 percent more face-to-face capacity explicitly reserved for frail, digitally excluded, and interpreter-supported patients — cutting urgent clinic wait times while protecting safe bedside examination and zero missed red flags.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Governance Reflection',
            interviewerLine:
              'How would you monitor whether your hybrid model accidentally widens access gaps?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I would audit DNA and readmission rates stratified by age, deprivation decile, and primary language every quarter through clinical governance, adjusting clinic allocation immediately if any vulnerable group lags. Reflecting on equity metrics keeps innovation aligned with NHS Constitution values.',
          },
        ],
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Claire Dubois',
        interviewerRoleTitle: 'COO · Distributed Work Panel',
        openingQuestion:
          'You champion async-first global teams — challenge: doesn’t cutting live meetings weaken team belonging, mentorship, and fast creative problem-solving?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Steelmanning Synchronous Cohesion',
            interviewerLine:
              'Doesn’t cutting live meetings weaken team belonging, mentorship, and fast creative problem-solving?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'That is a sharp and fair concern — pure text-only isolation genuinely harms junior onboarding and nuanced brainstorming. When I redesigned operations across our 12-person remote team last August, I personally audited two weeks of calls and found 80 percent were low-value status readouts rather than mentorship or creative debate.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Intentional Sync Trade-Off & Productivity Delta',
            interviewerLine:
              'What concrete balance did you strike instead of going 100% async?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I rejected eliminating live human interaction completely. Instead, I moved one-way status updates into a crisp morning BLUF thread and reinvested saved calendar space into one focused 20-minute blocker huddle plus bi-weekly mentoring pairs. As a result, meeting hours fell from 7.5 to 2 hours weekly while throughput rose 22 percent across 1,200 weekly cases.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Humility & Early Warning Signal',
            interviewerLine:
              'What early warning metric tells you a remote team has drifted too far into isolation?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'Longer Slack threads cycling past six replies without resolution and slower ramp times for new hires are my clearest red flags. Monitoring onboarding time-to-first-autonomous-ticket alongside pulse surveys lets us dial synchronous coaching up immediately when needed.',
          },
        ],
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Ambassador Sarah Thornton',
        interviewerRoleTitle: 'Chevening / Fulbright Selection Chair',
        openingQuestion:
          'Your water-governance fellowship plan proposes training public-school focal teachers to trigger municipal filter maintenance — tough objection: won’t underfunded municipal agencies simply ignore teacher reports once your pilot ends?',
        exchanges: [
          {
            turnNumber: 1,
            probeFocusLabel: 'Turn 1 · Steelmanning Institutional Inertia & Local Proof',
            interviewerLine:
              'Won’t underfunded municipal agencies simply ignore teacher water reports once your pilot ends?',
            targetSlotId: 'personal_i_ownership',
            modelStrongHireReply:
              'That institutional-inertia critique is the single biggest reason well-meaning NGO pilots fail in South Asia, and I take it seriously. In my 2024 Faisalabad cohort across 15 schools, I personally avoided confronting municipalities publicly and instead embedded our color-coded Urdu cards directly inside existing district education-monitoring visits, cutting unsafe water schools from 9 of 15 down to 1 of 15 across 6,400 students.',
          },
          {
            turnNumber: 2,
            probeFocusLabel: 'Turn 2 · Financial Trade-Off & Measurable Accountability',
            interviewerLine:
              'Even with monitoring cards, where does recurring filter-replacement budget come from over five years?',
            targetSlotId: 'rejected_alternative_tradeoff',
            modelStrongHireReply:
              'I reject relying on perpetual donor charity because external grants dry up after 24 months. Instead, my fellowship research targets ring-fenced school-council maintenance budgets (~PKR 12,000 per school quarterly) paired with transparent district scorecards — a fraction of the public-health cost of pediatric waterborne admissions.',
          },
          {
            turnNumber: 3,
            probeFocusLabel: 'Turn 3 · Intellectual Humility & Coursework Coherence',
            interviewerLine:
              'What specific gap in your own skills makes this UK/US graduate degree necessary rather than learning on the job?',
            targetSlotId: 'stakeholder_friction_or_reflection',
            modelStrongHireReply:
              'I openly concede that while my engineering training solved low-cost water testing, I lack formal training in municipal public finance and regulatory tariff enforcement. Completing the Public-Sector Economics and Governance modules in this degree directly equips me to scale accountable water compliance from 15 schools to 300 provincial campuses.',
          },
        ],
      }),
    },
  };

  /* ── C4-L8: 2-Up Peer Hiring Panel Co-Op Loop (Interviewer + Candidate Seats) ── */
  const c4L8: C4LessonSeed = {
    ...baseL1,
    lessonId: 'c4-l8',
    hiringContextLabel: 'Module C4 Capstone · 2-Up Peer Hiring Panel Co-Op',
    frameworkLabel: 'Seat A (Candidate) <-> Seat B (Bar-Raiser / NHS Panelist)',
    timeBudgetLabel: '4-Turn Live Capstone + Seat Swap',
    leanNoTrap:
      'Practicing solely in monologue isolation so real human interruptions, awkward silences, and pointed skepticism catch you off-guard on interview day.',
    barRaiserShift:
      'Alternate between Candidate and Hidden-Brief Panelist seats (or run Adaptive Skeptical AI mode) so scoring a classmate’s missing evidence slots sharpens your own live reflexes.',
    briefingAudioScript:
      'The best way to master live panel probing is sitting on both sides of the table. Use 2-Up Peer Co-Op to grill a classmate with hidden Bar-Raiser prompts, then swap seats and defend all four evidence slots yourself.',
    urduBriefingGloss:
      'اس کیپ اسٹون میں ہم جماعت کے ساتھ باری باری انٹرویو لینے والے اور امیدوار کی نشست بدلیں — دوسروں کے جواب پرکھنے سے آپ کی اپنی تیاری دوگنی مضبوط ہوتی ہے۔',
    contrastTitle: 'Polite Friendly Chat vs. Calibrated 2-Up Bar-Raiser Grill',
    studioTitle: 'C4-L8 · 2-Up Peer Hiring Panel Co-Op & Full Probing Capstone',
    studioInstructions:
      'Run the full C4 Capstone Panel Loop in Adaptive AI Panelist mode OR switch to 2-Up Peer Co-Op with seat-swap and hidden Bar-Raiser probe cards.',
    tracks: {
      software_engineering: makeCard('software_engineering', {
        panelArchetype: 'amazon_bar_raiser',
        interviewerName: 'Jordan Vance (or Peer Seat B)',
        interviewerRoleTitle: 'Capstone Bar-Raiser · Full Loop',
        openingQuestion:
          'CAPSTONE LOOP: Tell me about your highest-impact reliability or scaling delivery — I am going to probe ownership, rejected architecture, exact metrics, and failure recovery.',
      }),
      business_consulting: makeCard('business_consulting', {
        panelArchetype: 'mckinsey_pei_single_story',
        interviewerName: 'Sofia Rossi (or Peer Seat B)',
        interviewerRoleTitle: 'Capstone PEI Partner · Full Loop',
        openingQuestion:
          'CAPSTONE LOOP: Take me inside your toughest stakeholder turnaround — be ready for rapid interruptions on exact numbers, trade-offs, and emotional tension.',
      }),
      healthcare_nhs: makeCard('healthcare_nhs', {
        panelArchetype: 'nhs_starr_competency',
        nhsExpectedBranch: 'starr_past_competency',
        interviewerName: 'Dr. Helen Shaw (or Peer Seat B)',
        interviewerRoleTitle: 'Capstone NHS Panel Chair · 0–3 Matrix',
        openingQuestion:
          'CAPSTONE LOOP: Walk our NHS panel through a defining shift where you protected patient safety under severe pressure, practiced Duty of Candour, and drove lasting ward learning.',
      }),
      global_remote_ops: makeCard('global_remote_ops', {
        panelArchetype: 'google_hypothetical_alignment',
        interviewerName: 'Samir Haddad (or Peer Seat B)',
        interviewerRoleTitle: 'Capstone VP Global Ops · Full Loop',
        openingQuestion:
          'CAPSTONE LOOP: Walk me through how you owned turning around a failing distributed operation across timezones, why you rejected extra meetings, and what SLA lift held.',
      }),
      grad_fellowships: makeCard('grad_fellowships', {
        panelArchetype: 'socratic_fellowship_steelman',
        interviewerName: 'Prof. Layla Hassan (or Peer Seat B)',
        interviewerRoleTitle: 'Capstone Fellowship Chair · Socratic Loop',
        openingQuestion:
          'CAPSTONE LOOP: Present your flagship community impact initiative and prepare to defend its scalability and methodology against skeptical Socratic challenge.',
      }),
    },
  };

  return [c4L2, c4L3, c4L4, c4L5, c4L6, c4L7, c4L8];
}

const ALL_C4_SEEDS: readonly C4LessonSeed[] = [
  ...C4_SEEDS,
  ...buildExtendedC4Seeds(),
];

export function buildPanelProbingAuthoredLessons(
  c4Slots: readonly CareerLessonCatalogItem[]
): Record<string, CareerAuthoredLessonEntry> {
  const map: Record<string, CareerAuthoredLessonEntry> = {};

  for (const seed of ALL_C4_SEEDS) {
    const slot = c4Slots.find((s) => s.id === seed.lessonId);
    if (!slot) continue;

    const tracks: Record<CareerTrackId, CareerPanelTrackCard> = {
      software_engineering: buildPanelCard(
        'software_engineering',
        seed.tracks.software_engineering
      ),
      business_consulting: buildPanelCard(
        'business_consulting',
        seed.tracks.business_consulting
      ),
      healthcare_nhs: buildPanelCard(
        'healthcare_nhs',
        seed.tracks.healthcare_nhs
      ),
      global_remote_ops: buildPanelCard(
        'global_remote_ops',
        seed.tracks.global_remote_ops
      ),
      grad_fellowships: buildPanelCard(
        'grad_fellowships',
        seed.tracks.grad_fellowships
      ),
    };

    map[slot.id] = {
      slot,
      content: {
        hiringBriefing: {
          hiringContextLabel: seed.hiringContextLabel,
          frameworkLabel: seed.frameworkLabel,
          timeBudgetLabel: seed.timeBudgetLabel,
          targetDimensions: slot.targetDimensions,
          leanNoTrap: seed.leanNoTrap,
          barRaiserShift: seed.barRaiserShift,
          briefingAudioScript: seed.briefingAudioScript,
          strategyMicroCheck: seed.microCheck,
          coreSpiralBridges: slot.coreSpiralBridges,
          urduBriefingGloss: seed.urduBriefingGloss,
        },
        pragmaticContrast: {
          title: seed.contrastTitle,
          ioPsychologyRationale: seed.ioRationale,
          deferentialTrapSpecimen: {
            label: seed.trapLabel,
            quote: seed.trapQuote,
            whyItLosesHiringSignal: seed.trapWhy,
          },
          executiveHireModel: {
            label: seed.modelLabel,
            quote: seed.modelQuote,
            speakerGender: seed.modelGender,
            whyItScoresStrongHire: seed.modelWhy,
          },
          urduContrastiveNote: seed.urduContrastiveNote,
          keyTakeawayRule: seed.keyTakeawayRule,
          verificationCheck: seed.verificationCheck,
        },
        signalTriage: {
          title: seed.triageTitle,
          instruction: seed.triageInstruction,
          categories: seed.triageCategories,
          items: seed.triageItems,
        },
        committeeStudio: {
          kind: 'live_panel_probing_studio',
          title: seed.studioTitle,
          instructions: seed.studioInstructions,
          prepTimeSeconds: 30,
          loopTimeSeconds: 300,
          passBarsScore: 3.8,
          tracks,
        },
        genomeRecall: {
          title: seed.recallTitle,
          targetSeconds: 90,
          passThresholdPct: 67,
          items: seed.recallItems,
        },
      },
    };
  }

  return map;
}
