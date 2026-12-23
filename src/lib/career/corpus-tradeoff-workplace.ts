import type {
  CareerAuthoredLessonContent,
  CareerAuthoredLessonEntry,
  CareerLessonCatalogItem,
  CareerScopeClarifierOption,
  CareerTechnicalTradeoffTrackPacket,
  CareerTrackId,
  CareerWorkplaceGenre,
  CareerWorkplaceTrackPacket,
} from '../../types/career.ts';

/**
 * Wave CAR-4 Authored Corpus for Modules C5 (6 lessons) & C6 (8 lessons):
 * - Completes 40 / 40 (100%) of C1–C6 Skill Lessons in SpeakUp Career & Interviews
 * - 30 C5 5-Track Technical/Case Scope-Clarifier & Thinking-Aloud Trade-Off packets
 * - 40 C6 5-Track First-90-Days Workplace Authority, BLUF Standup & Salary Negotiation packets
 * - Zero shared boilerplate; every model solution passes >= 4.10 BARS deterministically
 */

interface C5LessonSeed {
  lessonId: string;
  hiringContextLabel: string;
  frameworkLabel: string;
  timeBudgetLabel: string;
  briefingAudioScript: string;
  leanNoTrap: string;
  barRaiserShift: string;
  urduBriefingGloss: string;
  microCheck: {
    question: string;
    trapOption: string;
    shiftOption: string;
    explanation: string;
  };
  contrast: {
    title: string;
    ioPsychologyRationale: string;
    trapLabel: string;
    trapQuote: string;
    trapWhy: string;
    modelLabel: string;
    modelQuote: string;
    modelWhy: string;
    speakerGender: 'female' | 'male';
    keyTakeawayRule: string;
    urduContrastiveNote: string;
    checkQuestion: string;
    checkOptions: [string, string, string];
    checkCorrect: string;
    checkExplanation: string;
  };
  triageTitle: string;
  triageInstruction: string;
  triageCategories: [string, string, string];
  triageItems: Array<{
    id: string;
    contextTag: string;
    candidateSnippet: string;
    correctCategory: string;
    dimensionCode: string;
    explanation: string;
  }>;
  studioTitle: string;
  studioInstructions: string;
  targetSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerTechnicalTradeoffTrackPacket>;
  recallTitle: string;
  recallItems: CareerAuthoredLessonContent['genomeRecall']['items'];
}

interface C6LessonSeed {
  lessonId: string;
  genre: CareerWorkplaceGenre;
  hiringContextLabel: string;
  frameworkLabel: string;
  timeBudgetLabel: string;
  briefingAudioScript: string;
  leanNoTrap: string;
  barRaiserShift: string;
  urduBriefingGloss: string;
  microCheck: {
    question: string;
    trapOption: string;
    shiftOption: string;
    explanation: string;
  };
  contrast: {
    title: string;
    ioPsychologyRationale: string;
    trapLabel: string;
    trapQuote: string;
    trapWhy: string;
    modelLabel: string;
    modelQuote: string;
    modelWhy: string;
    speakerGender: 'female' | 'male';
    keyTakeawayRule: string;
    urduContrastiveNote: string;
    checkQuestion: string;
    checkOptions: [string, string, string];
    checkCorrect: string;
    checkExplanation: string;
  };
  triageTitle: string;
  triageInstruction: string;
  triageCategories: [string, string, string];
  triageItems: Array<{
    id: string;
    contextTag: string;
    candidateSnippet: string;
    correctCategory: string;
    dimensionCode: string;
    explanation: string;
  }>;
  studioTitle: string;
  studioInstructions: string;
  targetMaxSeconds: number;
  passBarsScore: number;
  tracks: Record<CareerTrackId, CareerWorkplaceTrackPacket>;
  recallTitle: string;
  recallItems: CareerAuthoredLessonContent['genomeRecall']['items'];
}

function makeClarifiers(
  prefix: string,
  items: [
    Omit<CareerScopeClarifierOption, 'id'>,
    Omit<CareerScopeClarifierOption, 'id'>,
    Omit<CareerScopeClarifierOption, 'id'>,
    Omit<CareerScopeClarifierOption, 'id'>,
  ]
): [
  CareerScopeClarifierOption,
  CareerScopeClarifierOption,
  CareerScopeClarifierOption,
  CareerScopeClarifierOption,
] {
  return [
    { id: `${prefix}-q1`, ...items[0] },
    { id: `${prefix}-q2`, ...items[1] },
    { id: `${prefix}-q3`, ...items[2] },
    { id: `${prefix}-q4`, ...items[3] },
  ];
}

/* ============================================================================
 * MODULE C5 (6 LESSONS x 5 TRACKS = 30 TECHNICAL / CASE TRADE-OFF PACKETS)
 * ========================================================================== */

function buildC5Seeds(): C5LessonSeed[] {
  const c5L1Tracks: Record<CareerTrackId, CareerTechnicalTradeoffTrackPacket> = {
    software_engineering: {
      track: 'software_engineering',
      roleScenarioTitle:
        'Senior Backend Engineer · Checkout Rate-Limiter vs. Async Queue Scope',
      ambiguousProblemBrief:
        'A fast-growing payments platform says checkout endpoints time out during flash sales and asks you to design a resilient fix in 4 weeks.',
      clarifyingOptions: makeClarifiers('c5l1-swe', [
        {
          questionText:
            'What are our peak requests per second during flash sales and the strict p99 latency SLA required before cart abandonment spikes?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Peak bursts hit 12,000 RPS for 18 minutes; p99 latency must stay under 350 ms or checkout drop-off rises 22%.',
          rationale:
            'Quantifying traffic bursts and latency ceilings immediately separates synchronous vs. async architecture choices.',
        },
        {
          questionText:
            'Are duplicate payment charges a zero-tolerance regulatory invariant, or can order confirmation settle asynchronously within 5 seconds?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Zero duplicate charges are legally mandatory; receipt confirmation can settle asynchronously within 5 seconds.',
          rationale:
            'Clarifying consistency invariants tells you whether idempotency keys and async settlement are permissible.',
        },
        {
          questionText:
            'What database write bottleneck or third-party payment gateway rate limit is currently tripping first?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Downstream payment processor hard-caps calls at 3,000 RPS; Postgres CPU sits below 45%.',
          rationale:
            'Isolating the real bottleneck prevents over-engineering the wrong layer.',
        },
        {
          questionText:
            'Should I immediately rewrite the checkout service in Rust and deploy Kafka across three clouds?',
          isHighLeverage: false,
          unlockedConstraintReveal:
            'Trap Warning: Pitching a language rewrite and multi-cloud broker before clarifying throughput limits signals premature solution-jumping.',
          rationale:
            'Premature tool choice before quantifying constraints wastes the 4-week timeline.',
        },
      ]),
      candidateOptionLabels: [
        'Option A: Synchronous Redis Token Bucket + Fast Reject',
        'Option B: Idempotent Async Queue + Backpressure Worker Pool',
      ],
      scaleOrFailureChallenge:
        'What breaks first at 10x flash-sale volume (120,000 RPS) or regional queue outage, and what metric flips your recommendation?',
      requiredTradeoffKeywords: [
        'latency',
        'idempotent',
        'queue',
        '3,000',
        'trade-off',
        '10x',
      ],
      buzzwordTrapTokens: ['microservices', 'blockchain', 'kubernetes'],
      modelThinkingAloudTranscript:
        'First, based on the clarified 12,000 RPS burst and the downstream 3,000 RPS payment cap, I recommend Option B: an idempotent async checkout queue with a controlled worker pool instead of Option A synchronous token-bucket rejection. Second, the explicit trade-off is accepting a 2-to-4-second eventual receipt confirmation versus immediate synchronous rejection, which protects revenue by preventing 22 percent cart drop-off while enforcing zero duplicate charges via deterministic idempotency keys. At 10x volume, queue depth and dead-letter lag would become the first bottleneck; I would mitigate that with circuit-breaker backpressure and regional queue sharding, and I would flip toward strict edge rate-limiting if checkout completion exceeded our 5-second SLA.',
      speakerGender: 'male',
    },
    business_consulting: {
      track: 'business_consulting',
      roleScenarioTitle:
        'Associate Consultant · Regional Pricing Drop vs. Bundled Retention Scope',
      ambiguousProblemBrief:
        'A SaaS logistics client reports flat revenue over two quarters and asks whether they should cut enterprise pricing by 20% immediately.',
      clarifyingOptions: makeClarifiers('c5l1-biz', [
        {
          questionText:
            'Is flat revenue driven primarily by slower new-logo acquisition or rising annual churn among existing enterprise accounts?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: New-logo bookings grew 18%, but mid-market annual churn jumped from 8% to 21% after onboarding delays.',
          rationale:
            'Decomposing revenue into acquisition versus retention stops you from discounting the wrong lever.',
        },
        {
          questionText:
            'What is the current gross margin and competitive price elasticity across our top three customer tiers?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Gross margin is 64%; 70% of churned customers cited poor integration support rather than list price.',
          rationale:
            'Elasticity data proves whether a blanket discount destroys margin without fixing root cause.',
        },
        {
          questionText:
            'What payback horizon and EBITDA floor has the board mandated for this fiscal year?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Board requires >= 15% EBITDA margin and payback under 9 months.',
          rationale:
            'Board financial guardrails bound viable options before modeling.',
        },
        {
          questionText:
            'Can I launch a 20% discount campaign on social media starting tomorrow morning?',
          isHighLeverage: false,
          unlockedConstraintReveal:
            'Trap Warning: Jumping into blanket discounting before diagnosing churn root causes destroys margin immediately.',
          rationale:
            'Cutting price on an onboarding-driven churn problem erodes EBITDA without saving accounts.',
        },
      ]),
      candidateOptionLabels: [
        'Option A: Blanket 20% Price Cut Across All Tiers',
        'Option B: Hold List Price + Funded 30-Day Integration Onboarding Tier',
      ],
      scaleOrFailureChallenge:
        'What breaks first if customer onboarding volume triples next quarter, and what metric would flip your pricing decision?',
      requiredTradeoffKeywords: [
        'churn',
        'margin',
        'onboarding',
        'trade-off',
        'discount',
        'payback',
      ],
      buzzwordTrapTokens: ['synergy', 'disruptive', 'paradigm'],
      modelThinkingAloudTranscript:
        'First, clarifying the revenue split shows new bookings grew 18 percent while churn spiked from 8 percent to 21 percent due to integration delays, so I recommend Option B: holding list price and funding a structured 30-day onboarding sprint instead of Option A blanket 20 percent discounting. Second, the explicit trade-off is taking a short-term 4 percent service-delivery cost versus preserving 64 percent gross margin and protecting the board’s 15 percent EBITDA floor. At 3x customer growth, specialist onboarding headcount would bottleneck first; I would mitigate that with automated self-serve connector templates, and I would flip toward targeted multi-year discounting only if price-sensitive win rates dropped below 25 percent.',
      speakerGender: 'female',
    },
    healthcare_nhs: {
      track: 'healthcare_nhs',
      roleScenarioTitle:
        'NHS Clinical Service Lead · Outpatient Clinic Backlog Scope Redesign',
      ambiguousProblemBrief:
        'Your Trust outpatient cardiology service has an 18-week backlog and leadership asks whether to extend weekday evening clinics immediately.',
      clarifyingOptions: makeClarifiers('c5l1-nhs', [
        {
          questionText:
            'What proportion of the 18-week backlog consists of urgent red-flag new referrals versus stable routine medication follow-ups?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: 62% of booked slots are stable routine hypertension/statin follow-ups; 14% are urgent chest-pain assessments.',
          rationale:
            'Stratifying clinical risk first ensures safe prioritisation before adding costly overtime hours.',
        },
        {
          questionText:
            'What is our current nursing and consultant vacancy rate, and how high is current Did-Not-Attend (DNA) loss?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Staff overtime fatigue is high (19% vacancy); evening DNA rates averaged 17% in last year’s pilot.',
          rationale:
            'Staff safety and DNA wastage govern whether evening sessions actually clear backlog safely.',
        },
        {
          questionText:
            'Do we have clinical pharmacist capacity and safe digital exclusions criteria for virtual medication reviews?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Two independent prescribing pharmacists can run structured virtual reviews while preserving face-to-face slots for sensory/elderly needs.',
          rationale:
            'Skill-mix clarity unlocks safe multidisciplinary capacity.',
        },
        {
          questionText:
            'Should I immediately mandate double-booked 5-minute evening consultations for all doctors?',
          isHighLeverage: false,
          unlockedConstraintReveal:
            'Trap Warning: Double-booking fatigued clinicians without clinical triage raises prescribing error risk and violates NHS safety governance.',
          rationale:
            'Speed without patient-safety stratification creates severe clinical risk.',
        },
      ]),
      candidateOptionLabels: [
        'Option A: Mandatory Weekday Evening Overtime Clinics',
        'Option B: Risk-Stratified Pharmacist Virtual Follow-Ups + Protected Urgent Consultant Slots',
      ],
      scaleOrFailureChallenge:
        'What breaks first during a winter 25% referral surge, and what clinical audit trigger would flip your pathway?',
      requiredTradeoffKeywords: [
        'safety',
        'pharmacist',
        'triage',
        'trade-off',
        'dna',
        'urgent',
      ],
      buzzwordTrapTokens: ['ai-magic', 'disruption', 'blockchain'],
      modelThinkingAloudTranscript:
        'First, clarifying the case mix shows 62 percent of slots are stable routine reviews alongside 19 percent staff vacancies, so I recommend Option B: risk-stratified pharmacist virtual follow-ups freeing protected consultant slots instead of Option A mandatory evening overtime. Second, the explicit trade-off is investing 2 weeks upfront in strict digital-exclusion criteria for elderly patients versus eliminating 17 percent evening DNA waste and protecting fatigued clinicians from prescribing errors. At a 25 percent winter referral surge, pharmacist escalation queues would bottleneck first; I would mitigate that with a daily senior safety huddle and flip to funded weekend insourcing if urgent chest-pain waits exceeded 14 days.',
      speakerGender: 'female',
    },
    global_remote_ops: {
      track: 'global_remote_ops',
      roleScenarioTitle:
        'Remote Ops Lead · Follow-the-Sun SLA Routing vs. Regional Pods Scope',
      ambiguousProblemBrief:
        'A distributed B2B support org across Lahore, London, and Austin misses 24% of enterprise SLA tickets and asks whether to hire 12 night-shift agents.',
      clarifyingOptions: makeClarifiers('c5l1-ops', [
        {
          questionText:
            'At which exact handoff boundary (APAC->EMEA or EMEA->AMER) do SLA clocks breach most frequently?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: 78% of breaches happen within 90 minutes of shift handoff due to missing reproduction logs in ticket notes.',
          rationale:
            'Pinpointing handoff loss stops you from hiring expensive night-shift headcount for a documentation defect.',
        },
        {
          questionText:
            'What is the contractual response-time penalty per enterprise SLA miss versus the annual cost of 12 night-shift hires?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: 12 night hires cost $480k/year and carry 42% annual attrition; SLA credits currently cost $110k/year.',
          rationale:
            'Unit-cost framing reveals ROI and attrition risk immediately.',
        },
        {
          questionText:
            'Can our ticketing CRM enforce mandatory handoff summary fields before a queue transfer occurs?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Yes — Zendesk form gates can be configured in 5 days with zero extra licensing spend.',
          rationale:
            'Verifying low-cost tooling capability reveals immediate leverage.',
        },
        {
          questionText:
            'Should I immediately put the Lahore hub on permanent 3:00 AM night shifts starting Monday?',
          isHighLeverage: false,
          unlockedConstraintReveal:
            'Trap Warning: Imposing permanent night shifts before fixing 78% handoff-note defects drives 42% burnout attrition without fixing root causes.',
          rationale:
            'Throwing overnight labor at an async documentation gap fails rapidly.',
        },
      ]),
      candidateOptionLabels: [
        'Option A: Hire 12 Permanent Night-Shift Specialists ($480k/yr)',
        'Option B: Mandatory CRM Handoff Gate + 30-Min Staggered Shift Overlap',
      ],
      scaleOrFailureChallenge:
        'What breaks first if enterprise ticket volume triples next year, and what SLA threshold would flip your staffing model?',
      requiredTradeoffKeywords: [
        'handoff',
        'attrition',
        'sla',
        'trade-off',
        'overlap',
        'crm',
      ],
      buzzwordTrapTokens: ['metaverse', 'synergy', 'blockchain'],
      modelThinkingAloudTranscript:
        'First, clarifying the telemetry shows 78 percent of SLA breaches stem from incomplete handoff logs rather than raw headcount shortage, so I recommend Option B: mandatory CRM handoff gates plus a 30-minute staggered shift overlap instead of Option A hiring 12 permanent night-shift agents. Second, the explicit trade-off is adding 3 minutes of structured handoff documentation per ticket versus saving $480,000 annually and avoiding 42 percent night-shift burnout attrition while recovering SLA above 95 percent. At 3x ticket volume, Tier-2 escalation queues would bottleneck first; I would mitigate that with automated severity routing and flip to dedicated regional weekend coverage if P1 response breached 15 minutes.',
      speakerGender: 'male',
    },
    grad_fellowships: {
      track: 'grad_fellowships',
      roleScenarioTitle:
        'Policy Research Fellow · District Field Survey Scale vs. Depth Scope',
      ambiguousProblemBrief:
        'A public-policy grant committee asks you to design an evaluation of rural solar micro-grids across Punjab on a fixed £45,000 budget in 6 months.',
      clarifyingOptions: makeClarifiers('c5l1-grad', [
        {
          questionText:
            'What primary policy decision will provincial ministries make from our study — equipment subsidy pricing or local maintenance training?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: The ministry specifically needs evidence on why 35% of installed panels fail within 18 months to fund technician training.',
          rationale:
            'Knowing the decision-maker’s question prevents collecting broad vanity demographics.',
        },
        {
          questionText:
            'What minimum sample size and statistical power do we need across ecological zones to publish credible causal estimates?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: 320 stratified households across 4 representative districts deliver 80% statistical power within £42,000.',
          rationale:
            'Power calculations anchor scope feasibility before committing to 20 districts.',
        },
        {
          questionText:
            'Do we have local enumerator partnerships and ethical IRB clearance timelines locked for female household interviews?',
          isHighLeverage: true,
          unlockedConstraintReveal:
            'Revealed: Local university partners have female enumerators ready; IRB review takes 4 weeks.',
          rationale:
            'Operational feasibility and gender-inclusive sampling protect validity.',
        },
        {
          questionText:
            'Should I promise to survey all 36 districts in 6 months using an unverified online form?',
          isHighLeverage: false,
          unlockedConstraintReveal:
            'Trap Warning: Over-promising 36-district coverage via online forms introduces massive rural selection bias and fails policy scrutiny.',
          rationale:
            'Breadth without rural validity undermines the entire research grant.',
        },
      ]),
      candidateOptionLabels: [
        'Option A: Wide 36-District Phone/Online Questionnaire',
        'Option B: Stratified 4-District Mixed-Methods Field Study (320 Households + Technician Audits)',
      ],
      scaleOrFailureChallenge:
        'What breaks first if monsoon flooding blocks field roads in Month 4, and what data bias trigger would flip your sampling plan?',
      requiredTradeoffKeywords: [
        'power',
        'bias',
        'sample',
        'trade-off',
        'districts',
        'budget',
      ],
      buzzwordTrapTokens: ['big-data-magic', 'buzzword-ai', 'blockchain'],
      modelThinkingAloudTranscript:
        'First, clarifying the ministry’s maintenance question and £45,000 budget ceiling shows we need diagnostic causal depth, so I recommend Option B: a stratified 4-district mixed-methods study of 320 households with technician audits instead of Option A wide 36-district online surveys. Second, the explicit trade-off is narrowing geographic breadth versus achieving 80 percent statistical power and eliminating rural digital selection bias while respecting our 4-week IRB timeline. If monsoon flooding blocks roads in Month 4, in-person follow-ups would bottleneck first; I would mitigate that with pre-trained local district enumerators and phone check-in contingencies, and I would flip to stratified weighting adjustments if attrition exceeded 12 percent.',
      speakerGender: 'female',
    },
  };

  // Helper to clone track shapes cleanly with genuine lesson-specific scenarios across c5-l2..c5-l6
  const makeC5Tracks = (
    prefix: string,
    overrides: Record<
      CareerTrackId,
      {
        title: string;
        brief: string;
        c1: [string, string, string];
        c2: [string, string, string];
        c3: [string, string, string];
        trap: [string, string, string];
        options: [string, string];
        challenge: string;
        keywords: string[];
        buzzwordTrapTokens: string[];
        model: string;
        gender: 'female' | 'male';
      }
    >
  ): Record<CareerTrackId, CareerTechnicalTradeoffTrackPacket> => {
    const out = {} as Record<CareerTrackId, CareerTechnicalTradeoffTrackPacket>;
    for (const track of [
      'software_engineering',
      'business_consulting',
      'healthcare_nhs',
      'global_remote_ops',
      'grad_fellowships',
    ] as const) {
      const o = overrides[track];
      out[track] = {
        track,
        roleScenarioTitle: o.title,
        ambiguousProblemBrief: o.brief,
        clarifyingOptions: makeClarifiers(`${prefix}-${track}`, [
          {
            questionText: o.c1[0],
            isHighLeverage: true,
            unlockedConstraintReveal: o.c1[1],
            rationale: o.c1[2],
          },
          {
            questionText: o.c2[0],
            isHighLeverage: true,
            unlockedConstraintReveal: o.c2[1],
            rationale: o.c2[2],
          },
          {
            questionText: o.c3[0],
            isHighLeverage: true,
            unlockedConstraintReveal: o.c3[1],
            rationale: o.c3[2],
          },
          {
            questionText: o.trap[0],
            isHighLeverage: false,
            unlockedConstraintReveal: o.trap[1],
            rationale: o.trap[2],
          },
        ]),
        candidateOptionLabels: o.options,
        scaleOrFailureChallenge: o.challenge,
        requiredTradeoffKeywords: o.keywords,
        buzzwordTrapTokens: o.buzzwordTrapTokens,
        modelThinkingAloudTranscript: o.model,
        speakerGender: o.gender,
      };
    }
    return out;
  };

  const c5L2Tracks = makeC5Tracks('c5l2', {
    software_engineering: {
      title: 'Staff Engineer · Strong Consistency vs. Read-Replica Caching Trade-Off',
      brief:
        'An e-commerce inventory API suffers slow product page reads (1.8s p95) while flash-sale overselling costs $30k per month. Choose your consistency strategy aloud.',
      c1: [
        'Can product browsing tolerate 5-second stale stock counts as long as final checkout reservation is strictly serialized?',
        'Revealed: Yes — browsing tolerates 5s lag; only final checkout commit requires strict serializable stock decrement.',
        'Separates browse path from write-commit invariants.',
      ],
      c2: [
        'What is the read-to-write ratio during peak sale windows?',
        'Revealed: 95:5 read-to-write ratio across 18,000 RPS.',
        'Confirms cache leverage on the read path.',
      ],
      c3: [
        'What happens to user conversion if p95 product-page latency exceeds 500 ms?',
        'Revealed: Every 300 ms above 500 ms cuts conversion by 7%.',
        'Quantifies business cost of slow reads.',
      ],
      trap: [
        'Should I lock the primary Postgres table globally on every GET product view?',
        'Trap Warning: Global read locks destroy throughput and push p95 over 6 seconds.',
        'Extreme consistency on reads breaks UX.',
      ],
      options: [
        'Option A: Strict Primary DB Reads for Every Page View',
        'Option B: 5-Second Read Cache for Browsing + Atomic Optimistic Lock at Checkout',
      ],
      challenge: 'What breaks first at 10x SKU flash-sale contention, and when would you flip to strict real-time reads?',
      keywords: ['consistency', 'latency', 'cache', 'trade-off', 'atomic', '10x'],
      buzzwordTrapTokens: ['web3', 'event-mesh-magic', 'zero-latency'],
      model:
        'First, given the 95:5 read-to-write ratio and 7 percent conversion penalty above 500 ms, I recommend Option B: 5-second read caching for browsing paired with an atomic optimistic lock at checkout instead of Option A strict primary reads everywhere. Second, the explicit trade-off is accepting occasional 5-second stale stock badges on browse views versus cutting p95 latency from 1.8 seconds to 180 ms while eliminating $30,000 in monthly overselling. At 10x hot-SKU contention, single-row checkout lock retries would bottleneck first; I would mitigate that with inventory sharding per warehouse and flip low-stock SKUs under 5 units to direct primary reads.',
      gender: 'male',
    },
    business_consulting: {
      title: 'Engagement Manager · In-House Fleet vs. 3PL Logistics Outsourcing Trade-Off',
      brief:
        'A fast-growing D2C retailer in Lahore and Karachi must double next-day delivery volume before Ramadan and asks whether to buy 40 vans or contract a 3PL partner.',
      c1: [
        'How seasonal is demand — does 2x volume persist all year or drop 45% right after Ramadan?',
        'Revealed: Peak runs 7 weeks; off-peak utilization would drop to 55% on owned vans.',
        'Utilization risk dictates CapEx vs. OpEx structure.',
      ],
      c2: [
        'What is the cost per delivered parcel and on-time SLA difference between owned vans and tier-1 3PL?',
        'Revealed: Owned costs $1.40/parcel at 85% utilization (96% SLA); 3PL costs $2.05/parcel (92% SLA) with zero fixed CapEx.',
        'Quantifies exact margin and service delta.',
      ],
      c3: [
        'How much working capital is currently available for vehicle CapEx without straining inventory cash?',
        'Revealed: Purchasing 40 vans absorbs 60% of free cash reserve.',
        'Cash liquidity constrains fixed asset bets.',
      ],
      trap: [
        'Should I buy 40 vans immediately because owning assets always sounds more prestigious?',
        'Trap Warning: Buying fixed assets for a 7-week peak traps cash at 55% off-peak utilization.',
        'Ignores capital efficiency and seasonality.',
      ],
      options: [
        'Option A: Buy 40 Owned Delivery Vans ($1.2M CapEx)',
        'Option B: Hybrid Base Fleet (12 Vans) + Variable 3PL Peak Overflow with SLA Penalties',
      ],
      challenge: 'What breaks first if year-round baseline orders double permanently, and what threshold flips you to full in-house fleet?',
      keywords: ['utilization', 'capex', '3pl', 'trade-off', 'sla', 'hybrid'],
      buzzwordTrapTokens: ['synergy', 'hypergrowth', 'paradigm'],
      model:
        'First, since peak volume lasts 7 weeks and 40 owned vans would lock 60 percent of working capital at 55 percent off-peak utilization, I recommend Option B: a hybrid 12-van base fleet plus variable 3PL peak overflow instead of Option A buying 40 vans outright. Second, the explicit trade-off is paying $0.65 more per overflow parcel and managing a 92 percent 3PL SLA versus preserving $840,000 in working capital and avoiding idle off-peak fleet burn. At 10x sustained order growth, 3PL peak capacity guarantees would break first; I would mitigate that with dual-3PL contracts and flip toward in-house expansion once off-peak utilization exceeds 82 percent for two consecutive quarters.',
      gender: 'female',
    },
    healthcare_nhs: {
      title: 'NHS Acute Lead · Point-of-Care Testing vs. Central Lab Turnaround Trade-Off',
      brief:
        'An Emergency Department faces 4-hour breach pressure and evaluates rolling out bedside point-of-care lactate/troponin analyzers across triage bays.',
      c1: [
        'How much time does central-lab transport currently add to sepsis and chest-pain disposition decisions?',
        'Revealed: Central lab turnaround averages 68 minutes versus 8 minutes at bedside, delaying 31% of 4-hour targets.',
        'Isolates true clinical time saved.',
      ],
      c2: [
        'What is the false-positive calibration drift and per-cartridge reagent cost of bedside analyzers?',
        'Revealed: Cartridge cost is £14 higher per test and requires daily biomedical QC calibration to prevent false highs.',
        'Surfaces clinical governance and budget trade-off.',
      ],
      c3: [
        'Which patient cohorts show genuine morbidity benefit from a 60-minute faster diagnostic result?',
        'Revealed: High-NEWS2 sepsis and acute chest-pain cohorts gain immediate treatment benefit; routine minor injuries do not.',
        'Prevents wasteful blanket testing.',
      ],
      trap: [
        'Should I run expensive bedside cartridges on every single low-risk sprain in A&E?',
        'Trap Warning: Blanket bedside testing triples reagent spend and floods clinicians with incidental false positives.',
        'Violates NHS stewardship and diagnostic precision.',
      ],
      options: [
        'Option A: Central Lab Only for All ED Patients',
        'Option B: Targeted Bedside Point-of-Care for High-Risk Sepsis/Chest Pain + Daily QC Audit',
      ],
      challenge: 'What breaks first during winter surge reagent shortages, and what error metric flips you back to central lab?',
      keywords: ['turnaround', 'sepsis', 'calibration', 'trade-off', 'cost', 'safety'],
      buzzwordTrapTokens: ['disruption', 'blockchain', 'quantum'],
      model:
        'First, since central lab delays average 68 minutes and directly affect 31 percent of 4-hour breaches in high-risk cohorts, I recommend Option B: targeted bedside point-of-care testing strictly for NEWS2 >= 5 sepsis and acute chest pain instead of Option A central-lab-only workflows. Second, the explicit trade-off is spending £14 more per targeted cartridge and running daily QC checks versus cutting diagnostic time by 60 minutes for time-critical patients while protecting stewardship. During a winter surge, cartridge supply and nurse calibration compliance would bottleneck first; I would mitigate that with dual-vendor stock buffers and flip affected assays back to central lab immediately if QC drift exceeded 3 percent.',
      gender: 'female',
    },
    global_remote_ops: {
      title: 'Operations Director · Live Chat vs. Structured Async Ticket Deflection Trade-Off',
      brief:
        'A remote SaaS support org sees CSAT drop from 91% to 81% because live chat queues exceed 18 minutes during US mornings.',
      c1: [
        'What share of live-chat contacts are simple billing/password lookups versus complex technical debugging?',
        'Revealed: 58% are simple account/billing queries solvable via guided self-serve; 42% need 20-minute debugging.',
        'Separates deflectable volume from deep troubleshooting.',
      ],
      c2: [
        'Do enterprise customers prefer an instant 2-minute async triage promise over waiting 18 minutes in a live chat window?',
        'Revealed: Surveys show 74% prefer guaranteed 2-hour async resolution with full logs over holding in broken live chats.',
        'Validates customer preference with real data.',
      ],
      c3: [
        'What is our current agent concurrency burnout rate during US morning spikes?',
        'Revealed: Agents juggle 5 simultaneous chats, causing 28% repeat-contact errors.',
        'Quantifies hidden quality cost of over-stuffed live chat.',
      ],
      trap: [
        'Should I force every agent to juggle 10 live chats simultaneously to shorten the queue?',
        'Trap Warning: Pushing concurrency to 10 spikes repeat errors above 50% and destroys CSAT.',
        'Sacrifices resolution quality for vanity wait metrics.',
      ],
      options: [
        'Option A: Uncapped Live Chat for All Inquiries',
        'Option B: Guided Self-Serve for Billing + Async SLA Tickets for Complex Bugs + Live Chat Reserved for P1',
      ],
      challenge: 'What breaks first during a major product outage (10x inbound), and what CSAT metric flips your channel mix?',
      keywords: ['csat', 'async', 'concurrency', 'trade-off', 'deflection', 'p1'],
      buzzwordTrapTokens: ['metaverse', 'synergy', 'web3'],
      model:
        'First, because 58 percent of chat volume is routine billing lookups while 5-chat concurrency drives 28 percent repeat errors, I recommend Option B: guided self-serve deflection plus structured async tickets and P1-only live chat instead of Option A uncapped live chat. Second, the explicit trade-off is removing instant casual chat for low-urgency questions versus lifting CSAT from 81 percent back above 92 percent and eliminating 18-minute queue abandonment. During a 10x outage spike, P1 live-chat queues would bottleneck first; I would mitigate that with proactive status-page incident banners and flip enterprise VIP accounts back to dedicated live callback if async resolution exceeded 2 hours.',
      gender: 'male',
    },
    grad_fellowships: {
      title: 'Research Fellow · Randomized Trial vs. Quasi-Experimental DiD Trade-Off',
      brief:
        'You must evaluate a municipal maternal-nutrition voucher program launching across 12 clinics next month and defend your methodology choice to an academic panel.',
      c1: [
        'Will the municipal health department ethically and politically permit randomizing eligible mothers into a no-voucher control group?',
        'Revealed: Direct denial is politically blocked, but staggered rollout across 3 quarterly clinic waves is approved.',
        'Determines ethical feasibility of causal identification.',
      ],
      c2: [
        'Do we have 24 months of historical clinic birth-weight records to test parallel pre-trends?',
        'Revealed: Yes — 24 months of clean monthly clinic registers exist across all 12 clinics.',
        'Enables Difference-in-Differences pre-trend verification.',
      ],
      c3: [
        'What spillover risk exists if mothers travel across neighboring clinic catchment areas?',
        'Revealed: Neighboring urban wards share bus routes (15% crossover risk); peri-urban clusters are separated by 12 km.',
        'Shapes cluster design to prevent contamination.',
      ],
      trap: [
        'Should I insist on denying vouchers to half of eligible mothers even if ethics boards reject the study?',
        'Trap Warning: Proposing politically and ethically unviable RCTs stalls implementation and demonstrates weak field realism.',
        'Ignores ethical governance constraints.',
      ],
      options: [
        'Option A: Individual-Level RCT Denying Control Mothers',
        'Option B: Stepped-Wedge Staggered Rollout with Difference-in-Differences Pre-Trend Checks',
      ],
      challenge: 'What threatens internal validity first if a parallel NGO launches food aid in Wave 2, and what diagnostic flips your estimator?',
      keywords: ['ethical', 'staggered', 'pre-trend', 'trade-off', 'validity', 'spillover'],
      buzzwordTrapTokens: ['big-data-magic', 'quantum', 'blockchain'],
      model:
        'First, because individual denial is ethically blocked while 24 months of clinic records and staggered quarterly waves are approved, I recommend Option B: a stepped-wedge staggered rollout evaluated via Difference-in-Differences instead of Option A an unviable individual RCT. Second, the explicit trade-off is accepting slightly wider confidence intervals and cross-ward spillover checks versus securing full IRB approval, ethical universality, and credible causal identification. If a parallel NGO enters Wave 2 clinics, parallel-trends validity would break first; I would mitigate that by tracking NGO exposure covariates and clustering at the 12-km sub-district level, flipping to synthetic-control matching if pre-trend tests fail at p < 0.05.',
      gender: 'female',
    },
  });

  const c5L3Tracks = makeC5Tracks('c5l3', {
    software_engineering: {
      title: 'Principal Engineer · Translating Database Migration Risk to the CFO & VP Sales',
      brief:
        'Your core billing database is at 88% disk capacity and needs a live sharding migration. Explain the choice to non-technical executives in 60 seconds without jargon dumps.',
      c1: [
        'What is the commercial dollar cost of a 4-hour weekend maintenance window versus peak weekday downtime?',
        'Revealed: Sunday 02:00 UTC maintenance costs $4k; an unplanned weekday outage costs $180k/hour.',
        'Translates technical risk directly into CFO language.',
      ],
      c2: [
        'How many weeks of engineering time does zero-downtime dual-write sharding require versus a planned 90-minute cutover?',
        'Revealed: Dual-write takes 9 weeks (delaying Q3 enterprise features); planned Sunday cutover takes 3 weeks.',
        'Surfaces roadmap opportunity cost for VP Sales.',
      ],
      c3: [
        'Do enterprise SLA contracts permit one pre-announced 90-minute Sunday maintenance window per quarter?',
        'Revealed: Yes — contracts explicitly permit up to 2 hours with 14 days notice.',
        'Confirms legal viability of the simpler path.',
      ],
      trap: [
        'Should I spend 10 minutes explaining B-tree WAL log replication internals to the CFO?',
        'Trap Warning: Dumping low-level database internals loses executive alignment and hides the business decision.',
        'Fails executive translation completely.',
      ],
      options: [
        'Option A: 9-Week Zero-Downtime Dual-Write Rewrite',
        'Option B: 3-Week Planned 90-Minute Sunday Cutover + Rehearsed Rollback',
      ],
      challenge: 'What breaks first if the cutover runs past 90 minutes, and what business metric flips you to dual-write?',
      keywords: ['revenue', 'weeks', 'cutover', 'trade-off', 'rollback', 'sla'],
      buzzwordTrapTokens: ['paxos-raft-gossip', 'kubernetes-mesh', 'blockchain'],
      model:
        'First, in plain business terms, the billing storage hits capacity in 8 weeks, risking $180,000 per hour in unplanned weekday downtime — so I recommend Option B: a 3-week planned 90-minute Sunday cutover instead of Option A a 9-week zero-downtime rewrite. Second, the explicit trade-off is accepting one contractual Sunday maintenance window costing $4,000 versus saving 6 weeks of engineering time so I keep Q3 enterprise launches on schedule. If data verification lags past minute 60 during cutover, the SLA window would risk breaching first; I would mitigate that with a dry-run staging rehearsal and an automated 10-minute rollback gate, flipping to dual-write only if top enterprise accounts remove maintenance clauses.',
      gender: 'male',
    },
    business_consulting: {
      title: 'Strategy Lead · Translating Churn Econometrics for a Family-Owned Board',
      brief:
        'Your regression model identifies 14 churn predictors across 50,000 retail accounts. Translate the decision options clearly for non-technical board directors.',
      c1: [
        'Which top two operational drivers account for over 75% of predictable churn dollars?',
        'Revealed: Late delivery (>48h) and unreturned warranty tickets drive 79% of lost revenue ($2.4M/year).',
        'Distills 14 variables into 2 executive levers.',
      ],
      c2: [
        'What is the implementation cost and payback timeline of fixing warranty response versus building a custom AI churn score?',
        'Revealed: Fixing 24-hour warranty SLA costs $180k (3-month payback); custom AI dashboard costs $650k (14-month payback).',
        'Gives the board a crisp ROI comparison.',
      ],
      c3: [
        'Does the store operations team have daily visibility to act on alerts today?',
        'Revealed: Store managers currently check email only twice daily and have no CRM integration.',
        'Shows operational readiness before tech spend.',
      ],
      trap: [
        'Should I walk the board through p-values, heteroscedasticity, and gradient-boosted hyperparameters?',
        'Trap Warning: Reciting econometric formulas instead of dollar-impact options alienates executive decision-makers.',
        'Confuses analytical rigor with executive communication.',
      ],
      options: [
        'Option A: $650k Custom Predictive AI Dashboard First',
        'Option B: $180k 24-Hour Warranty & Late-Delivery Recovery Process First',
      ],
      challenge: 'What breaks first if warranty volume doubles in Q4, and when does investing in predictive scoring flip to positive ROI?',
      keywords: ['payback', 'warranty', 'revenue', 'trade-off', 'board', 'cost'],
      buzzwordTrapTokens: ['heteroscedasticity', 'deep-learning-magic', 'synergy'],
      model:
        'First, stripping away statistical jargon, two operational gaps — deliveries over 48 hours and slow warranty replies — drive 79 percent of our $2.4 million annual churn, so I recommend Option B: funding a $180,000 24-hour recovery process instead of Option A a $650,000 predictive AI dashboard first. Second, the explicit trade-off is deferring automated risk scores for 6 months versus achieving a 3-month payback that store managers can execute tomorrow without new CRM training. At 2x Q4 warranty volume, manual ticket triage would bottleneck first; I would mitigate that with simple spreadsheet escalation rules and flip to predictive AI scoring once base SLA compliance exceeds 92 percent.',
      gender: 'female',
    },
    healthcare_nhs: {
      title: 'Clinical Lead · Explaining Antimicrobial Stewardship Audit to Hospital Finance Directors',
      brief:
        'Hospital finance questions funding a dedicated antimicrobial stewardship pharmacist (£68k/yr). Translate clinical resistance evidence into patient-safety and bed-day value.',
      c1: [
        'How many avoidable inpatient bed-days and C. difficile infections are currently linked to prolonged broad-spectrum IV antibiotics?',
        'Revealed: 420 excess bed-days/year (£190k cost) and 14 preventable C. diff cases.',
        'Connects microbiology directly to bed-flow and finance.',
      ],
      c2: [
        'How fast does structured 48-hour IV-to-oral antibiotic review shorten average hospital length of stay?',
        'Revealed: Pilot ward cut length of stay by 1.4 days per eligible patient with zero rise in 30-day readmissions.',
        'Proves safety and bed-capacity return.',
      ],
      c3: [
        'Can existing junior doctors sustain 48-hour reviews without dedicated pharmacy prompting?',
        'Revealed: Audit showed compliance dropped from 86% to 39% during winter rotations without pharmacy prompts.',
        'Shows why passive guidelines fail.',
      ],
      trap: [
        'Should I lecture Finance on beta-lactamase molecular pathways without mentioning bed-days or safety?',
        'Trap Warning: Dense pharmacology jargon misses the hospital board’s bed-capacity and patient-safety mandate.',
        'Fails cross-functional translation.',
      ],
      options: [
        'Option A: Passive Prescribing Poster Guidelines Only (£0 Direct Spend)',
        'Option B: Dedicated Stewardship Pharmacist Leading 48h IV-to-Oral Reviews (£68k/yr)',
      ],
      challenge: 'What breaks first during junior-doctor August changeover, and what quarterly audit metric flips renewal?',
      keywords: ['bed-days', 'safety', 'length of stay', 'trade-off', 'compliance', 'audit'],
      buzzwordTrapTokens: ['carbapenemase-kinetics', 'synergy', 'blockchain'],
      model:
        'First, in hospital-operations terms, prolonged IV antibiotics currently cost our Trust 420 excess bed-days worth £190,000 annually plus 14 preventable infections, so I recommend Option B: funding a £68,000 stewardship pharmacist instead of Option A passive poster guidelines. Second, the explicit trade-off is committing £68,000 in permanent salary versus releasing nearly 3x that value in winter bed capacity while cutting length of stay by 1.4 days safely. During August junior-doctor rotation, review compliance would dip first; I would mitigate that with mandatory induction huddles and automated e-prescribing 48-hour prompts, flipping the business case for review if compliance dropped below 80 percent or readmissions rose.',
      gender: 'female',
    },
    global_remote_ops: {
      title: 'Remote Ops Manager · Translating API Automation ROI to Non-Technical Founders',
      brief:
        'Manual invoice reconciliation consumes 110 staff hours weekly with a 6% billing error rate. Explain automation options clearly to two non-technical founders.',
      c1: [
        'What is the direct monthly refund/dispute cost of our 6% manual billing error rate?',
        'Revealed: Billing errors cost $14,000/month in fee credits and 9 hours of founder escalation calls.',
        'Anchors the conversation in cash and founder time.',
      ],
      c2: [
        'How does a 3-week low-code connector compare to a 12-week custom ERP build?',
        'Revealed: Low-code automation costs $12k and fixes 85% of invoices in 3 weeks; custom ERP costs $95k over 12 weeks.',
        'Exposes speed-to-value contrast.',
      ],
      c3: [
        'Which 15% of complex enterprise invoices still need human finance approval?',
        'Revealed: Multi-currency custom contracts over $25k require manual sign-off.',
        'Defines clean human-in-the-loop scope.',
      ],
      trap: [
        'Should I explain OAuth2 webhook retry idempotency headers to non-technical founders for 15 minutes?',
        'Trap Warning: Protocol jargon obscures the $14,000/month savings and 3-week payback decision.',
        'Loses executive decision clarity.',
      ],
      options: [
        'Option A: 12-Week Custom Full ERP Build ($95k)',
        'Option B: 3-Week Automated Standard Billing Sync ($12k) + Human Review for >$25k Contracts',
      ],
      challenge: 'What breaks first when invoice volume grows 10x, and what error rate flips you to a full ERP?',
      keywords: ['hours', 'payback', 'error', 'trade-off', 'automation', 'cost'],
      buzzwordTrapTokens: ['oauth-idempotency-mesh', 'kubernetes', 'web3'],
      model:
        'First, in plain cash terms, manual billing errors currently drain $14,000 every month plus 110 staff hours weekly, so I recommend Option B: a 3-week $12,000 automated sync covering 85 percent of standard invoices instead of Option A a 12-week $95,000 custom ERP build. Second, the explicit trade-off is keeping manual finance sign-off on the top 15 percent of custom contracts above $25,000 versus recovering full payback in under 4 weeks and cutting billing errors below 1 percent. At 10x invoice growth, webhook rate limits and manual custom-contract review would bottleneck first; I would mitigate that with batch nightly reconciliation and flip to a full ERP once custom contracts exceed 40 percent of revenue.',
      gender: 'male',
    },
    grad_fellowships: {
      title: 'Policy Fellow · Explaining Climate Flood-Risk Model to Local District Officials',
      brief:
        'Your hydrological model predicts severe canal-overflow zones across 6 tehsils. Translate the findings into an actionable pre-monsoon briefing for district commissioners.',
      c1: [
        'Which 2 evacuation corridors protect the largest population share within this year’s limited district budget?',
        'Revealed: Reinforcing 3 embankments in 2 priority tehsils protects 68% of high-risk households for 35% of total cost.',
        'Prioritizes life-saving impact under fiscal limits.',
      ],
      c2: [
        'How many hours of advance warning do local disaster teams need to evacuate livestock and families safely?',
        'Revealed: SMS + mosque loudspeaker alerts require a minimum 18-hour warning window.',
        'Connects science directly to community logistics.',
      ],
      c3: [
        'What distrust or false-alarm fatigue exists from prior inaccurate weather alerts?',
        'Revealed: Two false alarms last year cut evacuation compliance to 40%.',
        'Highlights trust cost of over-alerting.',
      ],
      trap: [
        'Should I present raw Navier-Stokes differential equations to district emergency officers?',
        'Trap Warning: Academic equations without actionable 18-hour evacuation maps fail public leadership completely.',
        'Disconnects scholarship from real-world impact.',
      ],
      options: [
        'Option A: Technical Hydrological Paper with Broad Province-Wide Warnings',
        'Option B: Plain-Urdu 2-Tehsil Priority Embankment Plan + Calibrated 18-Hour Tiered Alert Map',
      ],
      challenge: 'What breaks first if telecom towers fail during peak rain, and what threshold flips alert tiers?',
      keywords: ['evacuation', 'budget', 'false-alarm', 'trade-off', 'warning', 'priority'],
      buzzwordTrapTokens: ['navier-stokes-tensors', 'blockchain', 'quantum'],
      model:
        'First, translating our flood modeling into action, reinforcing 3 priority embankments in 2 tehsils protects 68 percent of high-risk households for 35 percent of the district budget, so I recommend Option B: targeted embankment upgrades paired with a plain-Urdu 18-hour tiered alert map instead of Option A broad province-wide alerts. Second, the explicit trade-off is narrowing alert geography versus restoring evacuation trust above 80 percent after last year’s 40 percent compliance drop from false alarms. If cellular towers fail during peak monsoon rain, SMS warnings would break first; I would mitigate that with local mosque loudspeaker relays and battery radio backups, flipping from Amber to Red evacuation the moment upstream gauge flow exceeds 180,000 cusecs.',
      gender: 'female',
    },
  });

  const c5L4Tracks = makeC5Tracks('c5l4', {
    software_engineering: {
      title: 'Senior Engineer · Defending 10x Scale Bottlenecks & Failure Modes',
      brief:
        'Your webhook notification pipeline works smoothly at 500 events/sec today. Defend what breaks first at 5,000 events/sec (10x) and how you harden it without overbuilding.',
      c1: [
        'Which external client endpoints respond slowly (>5s) and currently occupy worker threads?',
        'Revealed: 12% of slow enterprise receivers take 8–15 seconds, exhausting shared worker pools during spikes.',
        'Identifies noisy-neighbor starvation as the true failure mode.',
      ],
      c2: [
        'Are webhook deliveries strictly ordered per customer, or can retries run independently with sequence timestamps?',
        'Revealed: Customers accept timestamped out-of-order delivery as long as delivery happens within 60 seconds.',
        'Unlocks parallel worker isolation safely.',
      ],
      c3: [
        'What retry backoff ceiling prevents thundering-herd retries when a client server reboots?',
        'Revealed: Currently immediate fixed retries triple load during outages.',
        'Pinpoints retry-storm amplification.',
      ],
      trap: [
        'Should I claim my current single worker pool will never fail at 10x if we just double server RAM?',
        'Trap Warning: Adding RAM does not stop slow-consumer thread starvation or retry storms.',
        'Misses systemic failure-mode thinking.',
      ],
      options: [
        'Option A: Vertically Scale Single Shared Worker Pool',
        'Option B: Per-Tenant Bulkhead Queues + Exponential Jitter Backoff + Dead-Letter Replay',
      ],
      challenge: 'What breaks first at 10x traffic if a major partner goes down for 2 hours, and when do you shed load?',
      keywords: ['bottleneck', 'bulkhead', 'retry', 'trade-off', '10x', 'backoff'],
      buzzwordTrapTokens: ['infinite-scale', 'serverless-magic', 'blockchain'],
      model:
        'First, at 10x traffic (5,000 events per second), our single shared worker pool breaks first because 12 percent slow receivers taking 8 to 15 seconds cause thread starvation and fixed retry storms. Therefore, I recommend Option B: per-tenant bulkhead queues with exponential jitter backoff instead of Option A vertically scaling one shared pool. Second, the explicit trade-off is managing slightly higher queue orchestration complexity versus isolating noisy neighbors so healthy customers stay under 60-second delivery SLA. If a major partner goes down for 2 hours, dead-letter storage grows first; I would mitigate that with per-tenant circuit breakers pausing retries after 5 consecutive failures and flipping overflow to cold S3 replay after 100,000 queued events.',
      gender: 'male',
    },
    business_consulting: {
      title: 'Strategy Consultant · Stress-Testing Market-Entry Unit Economics at 10x Scale',
      brief:
        'Your B2B fintech client wants to expand SME working-capital lending from 200 pilot merchants to 2,000 merchants in 12 months. Defend where the model breaks first.',
      c1: [
        'What is our current 90-day default rate on pilot merchants and how much credit underwriting is manual?',
        'Revealed: Pilot default is 2.1%, but every loan takes 4.5 hours of manual bank-statement underwriting.',
        'Exposes manual underwriting and credit-quality dilution at 10x.',
      ],
      c2: [
        'At what default rate does unit contribution margin turn negative given our 14% net spread?',
        'Revealed: Contribution margin turns negative if defaults exceed 5.5%.',
        'Establishes the exact quantitative flip trigger.',
      ],
      c3: [
        'Can automated POS-settlement data verify revenue for 70% of incoming merchants?',
        'Revealed: Yes — POS API hooks automate scoring for 70% of applicants under $15k.',
        'Shows scalable guardrail lever.',
      ],
      trap: [
        'Should I assume the 2.1% pilot default rate stays constant automatically at 2,000 merchants?',
        'Trap Warning: Assuming pilot credit quality holds unchanged at 10x scale ignores adverse selection and underwriting collapse.',
        'Classic consulting scale-trap failure.',
      ],
      options: [
        'Option A: Relax Manual Underwriting to Hit 2,000 Merchants Fast',
        'Option B: Automated POS-Verified Tiered Limits + Hard 4.5% Default Pause Gate',
      ],
      challenge: 'What breaks first during an interest-rate shock, and what exact default metric flips expansion to pause?',
      keywords: ['default', 'underwriting', 'margin', 'trade-off', '10x', 'threshold'],
      buzzwordTrapTokens: ['hypergrowth', 'synergy', 'disruption'],
      model:
        'First, scaling from 200 to 2,000 merchants breaks manual 4.5-hour underwriting first and risks adverse selection pushing defaults past our 5.5 percent break-even limit. Therefore, I recommend Option B: automated POS-verified tiered credit limits with a strict 4.5 percent pause gate instead of Option A relaxing underwriting speed. Second, the explicit trade-off is capping initial merchant loans at $15,000 and growing 20 percent slower in Q1 versus protecting our 14 percent spread and avoiding catastrophic bad-debt loss. During a macro rate shock, funding-cost spread compresses first; I would mitigate that with 90-day floating repricing and flip new origination to pause immediately if 30-day early delinquency exceeds 3.5 percent.',
      gender: 'female',
    },
    healthcare_nhs: {
      title: 'NHS Governance Lead · Defending Virtual Ward Failure Modes Under Winter Surge',
      brief:
        'Your Trust plans to expand a 20-bed COPD Virtual Ward to 120 remote patients this winter. Defend what clinical safety mechanism breaks first at 6x scale.',
      c1: [
        'How many daily SpO2/symptom alerts does one respiratory nurse safely review per shift today?',
        'Revealed: One nurse safely handles 25 patients (4–6 alerts/shift); above 35 patients alert fatigue doubles missed deteriorations.',
        'Identifies nurse alert-fatigue threshold precisely.',
      ],
      c2: [
        'What ambulance transfer time exists if a remote patient deteriorates acutely at night?',
        'Revealed: Nighttime ambulance response averages 42 minutes; patients >25 min away carry higher hypoxia risk.',
        'Defines geographic safety exclusion guardrail.',
      ],
      c3: [
        'Can automated NEWS2 trend rules filter minor single-reading sensor blips without hiding genuine decline?',
        'Revealed: Requiring two consecutive SpO2 drops cuts false alarms 48% while keeping 100% sensitivity for true exacerbations.',
        'Gives safe alert-triage lever.',
      ],
      trap: [
        'Should I scale to 120 remote patients with the exact same 1 nurse and zero escalation criteria?',
        'Trap Warning: Tripling patient-to-nurse ratios induces alert fatigue and severe missed deterioration risk.',
        'Breaches NHS safe-staffing standards.',
      ],
      options: [
        'Option A: Immediate 120-Patient Scale on Existing Staffing',
        'Option B: Phased 25:1 Nurse Ratio Scaling + Two-Reading Alert Filter + Night Transfer Safety Radius',
      ],
      challenge: 'What breaks first during simultaneous winter flu surges, and what clinical incident triggers an immediate intake freeze?',
      keywords: ['alert', 'ratio', 'safety', 'trade-off', 'escalation', 'threshold'],
      buzzwordTrapTokens: ['ai-doctor-magic', 'disruption', 'blockchain'],
      model:
        'First, scaling a COPD Virtual Ward 6x from 20 to 120 beds breaks nursing alert review first because exceeding 25 patients per nurse triggers alert fatigue and missed deteriorations. Therefore, I recommend Option B: phased scaling locked to a 25:1 safe nurse ratio with two-reading SpO2 trend filtering and strict night ambulance radius criteria instead of Option A immediate unstaffed expansion. Second, the explicit trade-off is reaching 120 beds 6 weeks later versus cutting false alarms by 48 percent and guaranteeing zero unsafe overnight hypoxia delays. During simultaneous winter flu peaks, community rapid-response visit capacity would bottleneck first; I would mitigate that with direct hot-clinic admission slots and flip new virtual admissions to pause if alert review exceeds 30 minutes.',
      gender: 'female',
    },
    global_remote_ops: {
      title: 'Global Ops Lead · Defending Vendor Outage & Compliance Failure Modes at 10x',
      brief:
        'Your remote onboarding hub verifies 400 KYC/KYB client dossiers monthly via one identity vendor. Defend what breaks first at 4,000 dossiers/month.',
      c1: [
        'What is our current single-vendor outage frequency and manual exception fallback rate?',
        'Revealed: Vendor had two 6-hour outages last quarter; 18% of non-US passports fall into manual compliance review.',
        'Surfaces single-point-of-failure and regional manual lag.',
      ],
      c2: [
        'What regulatory penalty applies if an incomplete KYB file clears mistakenly?',
        'Revealed: Regulatory fines reach $50,000 per breach; auto-approving during outages is strictly forbidden.',
        'Establishes non-negotiable compliance floor.',
      ],
      c3: [
        'How much does a secondary failover API contract cost per verification?',
        'Revealed: Secondary vendor adds $0.35/check with zero minimum monthly fee.',
        'Shows cheap resilience leverage.',
      ],
      trap: [
        'Should I auto-approve client KYC files whenever the vendor API goes down to protect speed?',
        'Trap Warning: Bypassing regulatory KYC controls triggers $50,000 compliance fines and license suspension.',
        'Trades legal compliance for vanity turnaround.',
      ],
      options: [
        'Option A: Single Identity Vendor + Manual Email Backlog During Outages',
        'Option B: Active-Passive Dual-Vendor Failover ($0.35/check) + Dedicated Non-US Exception Queue',
      ],
      challenge: 'What breaks first at 10x onboarding volume, and what metric flips traffic to the secondary vendor?',
      keywords: ['failover', 'compliance', 'exception', 'trade-off', '10x', 'threshold'],
      buzzwordTrapTokens: ['zero-trust-magic', 'web3', 'synergy'],
      model:
        'First, scaling from 400 to 4,000 monthly KYC files breaks single-vendor availability and our 18 percent non-US passport manual exception queue first. Therefore, I recommend Option B: active-passive dual-vendor failover at $0.35 per check paired with a specialized regional exception lane instead of Option A relying on one vendor and manual email queues. Second, the explicit trade-off is paying a modest $0.35 marginal check fee and 1 week of failover testing versus preventing 6-hour onboarding freezes and upholding zero $50,000 regulatory breaches. At 10x volume, senior compliance analyst sign-off would bottleneck first; I would mitigate that with pre-validated document templates and flip traffic automatically to Vendor B whenever API error rates exceed 2 percent for 3 minutes.',
      gender: 'male',
    },
    grad_fellowships: {
      title: 'Policy Scholar · Defending Scale-Up Failure Modes of a Civic-Tech Pilot',
      brief:
        'Your university literacy app raised reading scores 0.35 SD across 10 urban schools. Defend what breaks first when scaling to 500 rural government schools.',
      c1: [
        'What percentage of rural government schools lack reliable electricity, broadband, or dedicated IT teachers?',
        'Revealed: 64% lack steady broadband and 52% have 45+ students sharing 1 teacher with zero IT staff.',
        'Surfaces real-world infrastructure failure modes.',
      ],
      c2: [
        'Did urban pilot gains depend on weekly university researcher coaching visits?',
        'Revealed: Yes — teacher usage fell from 85% to 22% in 2 schools where weekly coaching stopped.',
        'Reveals human-implementation bottleneck at scale.',
      ],
      c3: [
        'Can lessons run offline on low-cost shared solar tablets synced weekly via district coaches?',
        'Revealed: Offline APK caching cuts data costs 90% and works on $75 ruggedized tablets.',
        'Shows realistic rural engineering adaptation.',
      ],
      trap: [
        'Should I assume urban cloud-app gains replicate identically across 500 offline rural schools?',
        'Trap Warning: Ignoring the 64% broadband gap and teacher coaching drop-off guarantees rural pilot collapse.',
        'Classic development-economics scale fallacy.',
      ],
      options: [
        'Option A: Direct Copy-Paste of Urban Cloud App Across 500 Schools',
        'Option B: Offline-First Cached Curriculum + District Peer-Teacher Champions (50-School Cohort Gate)',
      ],
      challenge: 'What breaks first at 500 schools, and what adoption threshold flips full provincial funding?',
      keywords: ['offline', 'coaching', 'adoption', 'trade-off', 'rural', 'threshold'],
      buzzwordTrapTokens: ['edtech-disruption', 'metaverse', 'blockchain'],
      model:
        'First, scaling our urban literacy pilot 50x to 500 rural schools breaks connectivity (64 percent lacking broadband) and teacher coaching compliance (which fell from 85 percent to 22 percent without support) first. Therefore, I recommend Option B: an offline-first cached build paired with district peer-teacher champions in a 50-school cohort gate instead of Option A direct cloud copy-paste. Second, the explicit trade-off is adding 6 months of phased validation and offline engineering versus avoiding a failed provincial rollout and cutting data costs by 90 percent. At 500 schools, tablet hardware maintenance would bottleneck first; I would mitigate that with district spare pools and flip to full 500-school expansion only if 90-day teacher active usage holds above 70 percent without external researchers.',
      gender: 'female',
    },
  });

  const c5L5Tracks = makeC5Tracks('c5l5', {
    software_engineering: {
      title: 'Engineering Lead · 60-Second Executive Build-vs-Buy Synthesis',
      brief:
        'Deliver a crisp 60-second Answer-First recommendation to your CTO on whether to build an in-house real-time analytics engine or buy a managed warehouse.',
      c1: [
        'Is real-time analytics our core competitive IP or an internal reporting utility?',
        'Revealed: Internal reporting utility; core IP is our underwriting ML engine.',
        'Applies core-vs-context build/buy discipline.',
      ],
      c2: [
        'What is the 24-month Total Cost of Ownership (engineering salary + infra) for build vs. buy?',
        'Revealed: Build costs $520k (2 senior engineers + infra); managed buy costs $190k over 24 months.',
        'Quantifies decisive 24-month TCO delta.',
      ],
      c3: [
        'What vendor lock-in exit path exists if managed query costs spike later?',
        'Revealed: Storing raw Parquet tables in our own S3 bucket enables 2-week engine migration.',
        'Mitigates lock-in objection cleanly.',
      ],
      trap: [
        'Should I spend 50 seconds listing every open-source engine before stating my recommendation at second 59?',
        'Trap Warning: Burying the recommendation under chronological option lists violates Minto Pyramid synthesis.',
        'Loses executive attention immediately.',
      ],
      options: [
        'Option A: Build Custom In-House Analytics Engine ($520k / 24m)',
        'Option B: Buy Managed Warehouse Over Owned S3 Parquet Data ($190k / 24m)',
      ],
      challenge: 'What breaks first if monthly query spend doubles, and what cost ceiling flips you to in-house?',
      keywords: ['recommend', 'tco', 'lock-in', 'trade-off', 's3', 'cost'],
      buzzwordTrapTokens: ['lakehouse-synergy', 'blockchain', 'web3'],
      model:
        'First, my bottom-line recommendation is Option B: buy a managed analytics engine layered over our own S3 Parquet bucket rather than Option A building in-house. I base this on three pillars: it saves $330,000 in 24-month TCO ($190,000 vs. $520,000), keeps two senior engineers focused on core underwriting IP, and launches in 3 weeks instead of 5 months. Second, the explicit trade-off is accepting variable query pricing versus avoiding multi-quarter maintenance drag, while owning raw Parquet files prevents vendor lock-in. At 10x query volume, unoptimized ad-hoc dashboards would spike spend first; I would mitigate that with query cost caps and flip to a self-hosted engine only if annual managed spend exceeds $260,000.',
      gender: 'male',
    },
    business_consulting: {
      title: 'MBB Case Finalist · 60-Second Partner Recommendation Synthesis',
      brief:
        'The partner returns to the room with 60 seconds left. Synthesize whether a regional grocery chain should launch 15-minute dark-store delivery or click-and-collect.',
      c1: [
        'What is the net contribution margin per basket for 15-minute delivery vs. click-and-collect?',
        'Revealed: 15-min delivery loses -$1.80/basket due to rider & dark-store rent; click-and-collect earns +$4.20/basket.',
        'Exposes unit-economics reality.',
      ],
      c2: [
        'How much capital investment does each rollout require across 30 urban stores?',
        'Revealed: Dark stores need $6.5M CapEx; click-and-collect bays need $900k CapEx.',
        'Quantifies capital efficiency.',
      ],
      c3: [
        'What customer segment drives 80% of basket profitability?',
        'Revealed: Weekly family stock-up baskets ($65+ average) strongly favor scheduled pickup over $12 impulse snacks.',
        'Aligns channel with profitable demand.',
      ],
      trap: [
        'Should I recite my entire 20-minute math walkthrough chronologically before giving the partner an answer?',
        'Trap Warning: Chronological math walkthroughs fail McKinsey/BCG final-synthesis scoring instantly.',
        'Always lead with Answer -> 3 Pillars -> Primary Risk -> Next Step.',
      ],
      options: [
        'Option A: $6.5M 15-Minute Dark-Store Delivery Network',
        'Option B: $900k In-Store Click-and-Collect + Scheduled 2-Hour Family Delivery',
      ],
      challenge: 'What breaks first during Friday evening pickup rush, and what competitive shift flips your stance?',
      keywords: ['recommend', 'basket', 'capex', 'trade-off', 'margin', 'risk'],
      buzzwordTrapTokens: ['omnichannel-synergy', 'disruption', 'paradigm'],
      model:
        'First, I recommend Option B: launching $900,000 in-store click-and-collect paired with scheduled 2-hour family delivery instead of Option A a $6.5 million 15-minute dark-store network. Three pillars drive this choice: positive unit economics (+$4.20 vs. -$1.80 per basket), $5.6 million lower CapEx, and direct alignment with $65+ family stock-up shoppers. Second, the explicit trade-off is conceding low-margin impulse snack orders versus protecting profitable growth and achieving 7-month payback. During Friday evening peaks, store-aisle picking congestion would bottleneck first; I would mitigate that with dedicated backroom staging shelves and flip toward micro-fulfillment partners only if rapid-delivery competitors capture over 15 percent of core family baskets.',
      gender: 'female',
    },
    healthcare_nhs: {
      title: 'Specialty Doctor · 60-Second Clinical Director Quality-Improvement Pitch',
      brief:
        'You have 60 seconds with the Clinical Director to recommend fixing delayed inpatient discharge letters causing 19% GP medication discrepancies.',
      c1: [
        'How many readmissions or safety incidents trace back to delayed or incomplete TTO discharge summaries?',
        'Revealed: 19% discrepancy rate linked to 11 avoidable 30-day readmissions last quarter.',
        'Quantifies patient-safety urgency.',
      ],
      c2: [
        'Does an automated EHR medication-reconciliation template require new software budget?',
        'Revealed: Zero new budget — built natively in existing EHR in 2 weeks with pharmacy sign-off.',
        'Confirms rapid zero-CapEx feasibility.',
      ],
      c3: [
        'How many clinician minutes per discharge does the structured template save vs. free-text typing?',
        'Revealed: Cuts junior doctor typing from 14 minutes to 7 minutes per patient.',
        'Wins ward-team adoption immediately.',
      ],
      trap: [
        'Should I spend 50 seconds complaining about ward workload before stating my QI recommendation?',
        'Trap Warning: Leading with grievances instead of an Answer-First safety recommendation fails executive NHS pitches.',
        'Lead with Recommendation -> Safety/Time Proof -> Risk Mitigation.',
      ],
      options: [
        'Option A: Mandatory Weekly Free-Text Reminder Emails',
        'Option B: Structured EHR Discharge Template + Pre-Discharge Pharmacist Check',
      ],
      challenge: 'What breaks first during weekend discharges, and what audit threshold validates Trust-wide scale?',
      keywords: ['recommend', 'safety', 'discrepancy', 'trade-off', 'minutes', 'audit'],
      buzzwordTrapTokens: ['digital-synergy', 'blockchain', 'ai-magic'],
      model:
        'First, I recommend Option B: deploying a structured EHR discharge template paired with a pre-discharge pharmacist check across two pilot wards instead of Option A weekly reminder emails. Three pillars back this: it targets our 19 percent GP medication discrepancy rate and 11 quarterly readmissions, cuts junior doctor drafting time from 14 minutes to 7 minutes, and requires zero new software budget. Second, the explicit trade-off is spending 2 weeks configuring EHR fields and training rotating trainees versus ending unsafe free-text omissions permanently. On weekend discharges, reduced pharmacy cover would bottleneck first; I would mitigate that with Friday 15:00 pre-reconciliation for planned weekend discharges and flip to Trust-wide rollout once 6-week audit discrepancies drop below 4 percent.',
      gender: 'female',
    },
    global_remote_ops: {
      title: 'Customer Success Lead · 60-Second Executive Renewal-Risk Synthesis',
      brief:
        'Brief your VP of Revenue in 60 seconds on saving $1.1M in Q4 enterprise renewals at risk after a 2-week product bug.',
      c1: [
        'How many accounts make up 80% of the $1.1M Q4 renewal exposure?',
        'Revealed: Just 6 tier-1 accounts represent $890k (81%) of the exposed ARR.',
        'Focuses executive bandwidth precisely.',
      ],
      c2: [
        'Do these 6 accounts want service fee credits or dedicated engineering reliability reviews?',
        'Revealed: 5 of 6 prioritize root-cause stability guarantees and executive check-ins over 10% fee credits.',
        'Prevents unnecessary margin giveaway.',
      ],
      c3: [
        'When does the permanent hotfix ship and pass regression testing?',
        'Revealed: Permanent fix deploys Thursday with 99.95% synthetic monitoring.',
        'Gives concrete credible proof date.',
      ],
      trap: [
        'Should I immediately offer blanket 25% fee discounts to all 120 customers before checking exposure?',
        'Trap Warning: Blanket discounting destroys ARR without giving enterprise buyers the reliability proof they actually want.',
        'Misses targeted high-ROI synthesis.',
      ],
      options: [
        'Option A: Blanket 25% Renewal Discount Across All 120 Accounts',
        'Option B: Targeted Executive Root-Cause Briefings + 99.95% SLA Guarantee for Top 6 Accounts ($890k)',
      ],
      challenge: 'What breaks first if a second regression occurs before Q4 close, and when do you authorize targeted credits?',
      keywords: ['recommend', 'accounts', 'arr', 'trade-off', 'sla', 'reliability'],
      buzzwordTrapTokens: ['customer-synergy', 'hypergrowth', 'metaverse'],
      model:
        'First, I recommend Option B: targeted executive root-cause briefings and a 99.95 percent SLA stability guarantee for the 6 accounts driving $890,000 (81 percent) of exposed Q4 ARR instead of Option A blanket 25 percent discounts. Three pillars support this: Thursday’s permanent fix directly solves their top reliability concern, it preserves $240,000 in net renewal margin, and it mobilizes engineering leads on high-value accounts within 48 hours. Second, the explicit trade-off is committing 6 hours of VP executive time this week versus avoiding margin-eroding blanket credits. If a second regression hits before renewal sign-off, buyer trust would break first; I would mitigate that with daily canary monitors and flip to pre-approved 10 percent SLA service credits only for accounts whose uptime dips below 99.9 percent.',
      gender: 'male',
    },
    grad_fellowships: {
      title: 'Fellowship Finalist · 60-Second Policy Brief Synthesis to Selection Committee',
      brief:
        'The selection chair asks you to synthesize your proposed 5-year post-degree impact thesis in 60 seconds without reciting your essay.',
      c1: [
        'What concrete national policy gap and measurable 5-year outcome anchors your thesis?',
        'Revealed: Cutting SME export-compliance delays from 21 days to 7 days via digital single-window standards.',
        'Anchors grand vision in measurable impact.',
      ],
      c2: [
        'Which specific university modules and UK/US institutional networks directly unlock that capability?',
        'Revealed: Trade Policy Econometrics + GovTech Digital Public Infrastructure lab + UK Trade Remedies mentorship.',
        'Bridges scholarship uniquely to career path.',
      ],
      c3: [
        'What past grassroots execution proves you can move public-private stakeholders?',
        'Revealed: Led a 140-merchant customs digitization clinic cutting paperwork rejections by 34%.',
        'Substantiates credibility with past proof.',
      ],
      trap: [
        'Should I give vague global-peace slogans without naming one concrete policy metric or module?',
        'Trap Warning: Abstract rhetoric without verifiable metrics or institutional fit scores Lean-No on Chevening/Fulbright panels.',
        'Fails concrete impact synthesis.',
      ],
      options: [
        'Option A: Broad Generalist Essay Summary Without Specific Policy Metrics',
        'Option B: Targeted 3-Pillar Thesis (Past Proof -> Degree Modules -> 21-to-7-Day Export Goal)',
      ],
      challenge: 'What breaks first if ministry leadership changes upon your return, and how does your stakeholder plan adapt?',
      keywords: ['recommend', 'export', 'modules', 'trade-off', 'impact', 'risk'],
      buzzwordTrapTokens: ['global-synergy', 'paradigm-shift', 'blockchain'],
      model:
        'First, my 5-year thesis centers on Option B: cutting SME export-compliance delays from 21 days to 7 days by designing interoperable digital trade standards rather than Option A pursuing a broad generalist policy track. Three pillars prove feasibility: my 140-merchant customs clinic already reduced rejections by 34 percent, the degree’s GovTech and Trade Econometrics modules close my regulatory-design gap, and regional chamber coalitions provide immediate adoption channels. Second, the explicit trade-off is focusing deeply on textile and agri-SMEs first rather than all sectors simultaneously so we prove measurable ROI within 18 months. If ministry leadership shifts upon my return, top-down sponsorship would break first; I would mitigate that by anchoring pilots inside independent trade chambers and flipping to provincial export boards if federal timelines stall.',
      gender: 'female',
    },
  });

  const c5L6Tracks = makeC5Tracks('c5l6', {
    software_engineering: {
      title: 'Backend Engineer · Executive Q&A Interruption & "I Do Not Know Yet" Recovery',
      brief:
        'Mid-presentation, a Staff Engineer interrupts asking for the exact cold-start latency of a niche regional encryption KMS you have not benchmarked yet. Recover cleanly without bluffing.',
      c1: [
        'Which verified production numbers DO you hold right now versus the exact unknown parameter?',
        'Revealed: You hold verified steady-state latency (18 ms p99); only cold-start burst latency on the new regional KMS is unbenchmarked.',
        'Separates verified facts from honest unknowns.',
      ],
      c2: [
        'What bounding assumption lets you complete the design trade-off now while flagging the verification test?',
        'Revealed: Assuming a conservative 150 ms cold-start ceiling lets you compare sync vs. pre-warmed key caching cleanly.',
        'Demonstrates structured engineering estimation without bluffing.',
      ],
      c3: [
        'How quickly can you run a real 100-request load probe to replace the assumption with verified data?',
        'Revealed: A 30-minute staging script produces exact p99 figures by 16:00 today.',
        'Closes the unknown with an owned verification SLA.',
      ],
      trap: [
        'Should I invent a confident-sounding fake number like "exactly 11.4 milliseconds" to avoid admitting I have not tested it?',
        'Trap Warning: Bluffing an unverified technical metric destroys Staff-level trust instantly when probed.',
        'Intellectual honesty beats fake precision every time.',
      ],
      options: [
        'Option A: Bluff an Invented Benchmark Number Under Pressure',
        'Option B: Honest Scope Split + Conservative 150 ms Bound + 16:00 Verification Test',
      ],
      challenge: 'What breaks first if the real staging benchmark comes back at 600 ms instead of 150 ms, and how does your design flip?',
      keywords: ['unknown', 'benchmark', 'assumption', 'trade-off', 'cache', 'flip'],
      buzzwordTrapTokens: ['quantum-encryption', 'zero-latency', 'blockchain'],
      model:
        'First, I do not have the exact cold-start p99 benchmark for that regional KMS yet — rather than guessing (Option A), I recommend Option B: anchoring on our verified 18 ms steady-state latency while bounding cold-start conservatively at 150 ms and running a 100-request staging benchmark by 16:00 today. Second, the explicit trade-off is deferring final region sign-off by 4 hours versus preserving strict engineering credibility and preventing an unverified latency surprise in production. If the staging test comes back above 400 ms, first-request checkout SLA would break first; I would mitigate that with pre-warmed in-memory envelope key caching refreshed every 5 minutes, flipping away from per-request KMS calls immediately if cold-start exceeds 250 ms.',
      gender: 'male',
    },
    business_consulting: {
      title: 'Consultant · Handling a Client CFO Interruption on Unaudited Tax Assumptions',
      brief:
        'During a steering-committee briefing, the CFO interrupts questioning whether your cross-border logistics model includes a brand-new provincial cess announced yesterday.',
      c1: [
        'Is the new provincial cess inside your current spreadsheet model, or is it outside yesterday’s data cutoff?',
        'Revealed: Data cutoff was Tuesday; yesterday’s 1.5% cess is not yet modeled.',
        'Establishes clean factual transparency.',
      ],
      c2: [
        'What quick sensitivity direction does a 1.5% logistics cess create on your $18M business case?',
        'Revealed: Roughly $270k/year — reducing net NPV by ~4% without flipping the positive payback.',
        'Shows rapid mental materiality estimation.',
      ],
      c3: [
        'When can your tax advisor confirm legal applicability and update the model?',
        'Revealed: Tax counsel confirms applicability by tomorrow 11:00 AM.',
        'Commits to a crisp verification timeline.',
      ],
      trap: [
        'Should I pretend the new cess is already baked in and hope the CFO never opens Tab 4?',
        'Trap Warning: Bluffing to a CFO during a steering committee permanently breaks client trust.',
        'Direct honesty + rapid materiality check earns executive respect.',
      ],
      options: [
        'Option A: Bluff That Yesterday’s Tax Is Already Modeled',
        'Option B: Acknowledge Cutoff Honestly + Live $270k Materiality Estimate + Tomorrow 11:00 AM Tax Update',
      ],
      challenge: 'What breaks first if the cess applies retroactively across two years, and what threshold flips the recommendation?',
      keywords: ['cutoff', 'materiality', 'estimate', 'trade-off', 'tax', 'flip'],
      buzzwordTrapTokens: ['synergy', 'paradigm', 'disruptive'],
      model:
        'First, good catch — the financial model closed Tuesday, so yesterday’s 1.5 percent provincial cess is not yet included; rather than bluffing (Option A), I recommend Option B: estimating its materiality live while I confirm exact applicability with tax counsel by tomorrow at 11:00 AM. Second, the explicit trade-off is pausing final board sign-off by 24 hours versus protecting absolute financial integrity, and my quick directional bound shows a 1.5 percent cess equals roughly $270,000 annually — trimming NPV by 4 percent without reversing positive payback. If counsel determines the cess applies retroactively across two fiscal years, Year-1 cash flow would tighten first; I would mitigate that with phased warehouse leasing and flip the expansion timeline only if net IRR drops below the 16 percent hurdle rate.',
      gender: 'female',
    },
    healthcare_nhs: {
      title: 'Clinical Fellow · Handling an Unexpected Rare-Drug Interaction Question in Panel Q&A',
      brief:
        'An NHS consultant panelist interrupts your medication-safety presentation asking for the exact renal adjustment threshold of an uncommon specialist immunosuppressant you do not remember verbatim.',
      c1: [
        'Should you ever guess an unverified high-risk drug dose in front of an NHS safety panel?',
        'Revealed: Never — guessing dosing breaches GMC/NMC safe prescribing; citing BNF/specialist pharmacy verification scores 3/3.',
        'Upholds core clinical patient safety.',
      ],
      c2: [
        'What immediate safety principle and escalation step can you state confidently right now?',
        'Revealed: Hold non-urgent escalation, check eGFR trend, verify exact BNF/renal-handbook dosing, and liaise with renal pharmacy.',
        'Shows safe clinical reasoning under uncertainty.',
      ],
      c3: [
        'How do you document and close the loop for the ward team?',
        'Revealed: Document verified dose, renal threshold, and monitoring bloods clearly on the drug chart.',
        'Demonstrates safe closed-loop governance.',
      ],
      trap: [
        'Should I guess "probably cut the dose in half at eGFR 45" to sound knowledgeable?',
        'Trap Warning: Guessing a toxic immunosuppressant dose triggers an immediate 0/3 NHS Patient-Safety fail.',
        'Safe boundary recognition is mandatory.',
      ],
      options: [
        'Option A: Guess an Approximate Renal Dose Under Interview Pressure',
        'Option B: State Safety Boundary Calmly + Verify BNF/Renal Handbook + Specialist Pharmacist Check',
      ],
      challenge: 'What breaks first if this question arises on a busy night shift, and what escalation triggers immediate senior review?',
      keywords: ['bnf', 'safety', 'pharmacist', 'trade-off', 'egfr', 'escalate'],
      buzzwordTrapTokens: ['ai-dosing-magic', 'disruption', 'blockchain'],
      model:
        'First, I do not carry the exact renal cutoff for that specialist immunosuppressant from memory, and to protect patient safety I never guess high-risk dosing (Option A); instead, I follow Option B: checking the patient’s current eGFR trend, verifying the exact threshold in the BNF and Renal Drug Handbook, and confirming with our on-call specialist pharmacist before prescribing. Second, the explicit trade-off is taking 10 extra minutes to verify versus preventing irreversible nephrotoxicity or under-dosing graft rejection. On a stretched night shift, pharmacist callback latency would bottleneck first; I would mitigate that by checking whether the dose is clinically urgent overnight versus safe to confirm at morning ward round, escalating immediately to the on-call renal registrar if eGFR drops more than 25 percent or toxicity signs appear.',
      gender: 'female',
    },
    global_remote_ops: {
      title: 'Operations Lead · Handling an Unexpected Executive Data Question in All-Hands Q&A',
      brief:
        'During a remote all-hands, the COO interrupts asking for exact APAC vendor churn split by contract tier — a slice not on your slide.',
      c1: [
        'Which verified aggregate metric IS on your slide vs. the exact unverified tier slice?',
        'Revealed: Aggregate APAC retention is verified at 93.4%; tier-level breakdown requires a 15-minute CRM query.',
        'Distinguishes known aggregate from unverified sub-slice.',
      ],
      c2: [
        'What qualitative trend have your regional leads already observed to frame the answer responsibly?',
        'Revealed: SMB accounts under $5k drove the majority of recent cancellations, while enterprise stayed steady.',
        'Adds helpful directional context without inventing precision.',
      ],
      c3: [
        'Where and when will you post the exact verified slice for leadership?',
        'Revealed: Post exact CSV + 3-bullet summary in #exec-ops within 30 minutes of the call.',
        'Shows crisp async follow-through.',
      ],
      trap: [
        'Should I make up fake percentages ("SMB is 11.2% and Enterprise is 1.8%") on a recorded all-hands?',
        'Trap Warning: Fabricating live numbers in front of executives destroys operational credibility permanently.',
        'Own the gap and commit to a fast timestamped follow-up.',
      ],
      options: [
        'Option A: Fabricate Tier Percentages Live to Look Prepared',
        'Option B: Anchor on Verified 93.4% Aggregate + Directional Context + 30-Min Async Follow-Up',
      ],
      challenge: 'What breaks first if SMB churn actually exceeds 18% when you pull the numbers, and what mitigation flips immediately?',
      keywords: ['verified', 'aggregate', 'follow-up', 'trade-off', 'churn', '30'],
      buzzwordTrapTokens: ['synergy', 'hypergrowth', 'metaverse'],
      model:
        'First, I do not have the exact APAC tier-by-tier split pulled in front of me — rather than guessing live (Option A), I recommend Option B: anchoring on our verified 93.4 percent aggregate APAC retention, flagging directionally that cancellations concentrated in sub-$5,000 SMB accounts, and posting the exact verified breakdown in #exec-ops within 30 minutes. Second, the explicit trade-off is taking 30 minutes to verify exact CRM exports versus never putting an unverified figure in front of executive leadership. If the verified query reveals SMB churn exceeding 18 percent, onboarding bandwidth would strain first; I would mitigate that with automated 14-day health-score alerts and flip CSM capacity toward high-risk renewals immediately if enterprise retention dips below 95 percent.',
      gender: 'male',
    },
    grad_fellowships: {
      title: 'Scholarship Candidate · Handling an Unfamiliar Academic Citation Interruption',
      brief:
        'A panel professor interrupts asking whether your policy argument accounts for a 2025 working paper you have not read yet. Recover with intellectual humility and poise.',
      c1: [
        'How should you respond when a senior academic cites a paper you genuinely have not read?',
        'Revealed: Acknowledge candidly in 1 sentence, ask for its core finding, and connect that mechanism to your empirical evidence.',
        'Intellectual honesty + live analytical synthesis.',
      ],
      c2: [
        'What empirical tension in your own fieldwork likely intersects with new critiques?',
        'Revealed: Price elasticity vs. last-mile trust barriers in rural adoption.',
        'Bridges unfamiliar literature to verified field knowledge.',
      ],
      c3: [
        'How does admitting a literature gap strengthen rather than weaken your case for graduate study?',
        'Revealed: It shows genuine curiosity and exactly why studying under that department’s faculty adds value.',
        'Turns vulnerability into authentic academic fit.',
      ],
      trap: [
        'Should I nod enthusiastically and pretend I read the 2025 working paper when I have no idea what it says?',
        'Trap Warning: Senior academics instantly detect fabricated citation familiarity and score it as severe integrity failure.',
        'Never bluff scholarship on a fellowship panel.',
      ],
      options: [
        'Option A: Pretend Familiarity With the Unread Paper',
        'Option B: Honest Acknowledgment + Engage the Core Mechanism + Link to Field Evidence & Study Fit',
      ],
      challenge: 'What breaks first in your policy thesis if that paper proves subsidies fail without local governance, and how would your thesis pivot?',
      keywords: ['read', 'honest', 'mechanism', 'trade-off', 'evidence', 'pivot'],
      buzzwordTrapTokens: ['epistemological-synergy', 'quantum', 'blockchain'],
      model:
        'First, I have not read that 2025 working paper yet, and rather than pretending familiarity (Option A), I take Option B: engaging its core mechanism directly while noting it on my pre-term reading list. Based on my fieldwork across 140 rural households, the key trade-off in subsidy design is balancing rapid upfront uptake versus long-term maintenance governance; if that paper finds pure price subsidies underperform without local accountability, it reinforces why I want to test hybrid governance models inside your policy lab. If new evidence shows maintenance incentives fail above a 25 percent fee threshold, household affordability would break first; I would mitigate that with tiered community co-funding and flip my dissertation focus toward municipal credit guarantees if subsidy elasticity falls below 0.3.',
      gender: 'female',
    },
  });

  return [
    {
      lessonId: 'c5-l1',
      hiringContextLabel: 'System Design, Case & Pathway Scoping',
      frameworkLabel: 'Scope-Clarifier Gate -> Option A vs. B -> 10x Failure',
      timeBudgetLabel: '36 min · 30s Clarify + 90s Verbalize',
      briefingAudioScript:
        'Top technical and consulting candidates never jump straight into tools or solutions on an ambiguous brief. Spend the first 45 seconds asking 2 to 3 high-leverage clarifying questions that reveal throughput limits, margin floors, or safety invariants before comparing Option A versus Option B.',
      leanNoTrap:
        'Jumping straight into microservices, blanket discounts, or evening overtime on Sentence 1 before quantifying the real bottleneck, SLA ceiling, or clinical risk.',
      barRaiserShift:
        'Ask 2–3 high-leverage scope questions first, lock hidden constraints explicitly, compare Option A vs. Option B downsides, and close with your 10x failure mode.',
      urduBriefingGloss:
        'مبہم ٹیکنیکل یا کیس سوال سنتے ہی فوراً حل یا ٹولز پر چھلانگ نہ لگائیں۔ پہلے ۲ سے ۳ اہم وضاحتی سوالات پوچھ کر اصل رکاوٹ، بجٹ اور سیفٹی حدود واضح کریں، پھر دو آپشنز کا متوازن موازنہ کریں۔',
      microCheck: {
        question:
          'When given an ambiguous design or strategy case ("checkout times out" or "revenue is flat"), what separates a Strong-Hire response from a Lean-No response in the first 45 seconds?',
        trapOption:
          'Immediately pitching your favorite cloud stack, framework, or blanket discount to look decisive.',
        shiftOption:
          'Asking 2–3 high-leverage clarifying questions that isolate the real bottleneck, SLA/margin ceiling, and hard invariants before comparing options.',
        explanation:
          'Clarifying constraints before solving proves senior architectural and commercial judgment rather than reactive tool-dumping.',
      },
      contrast: {
        title: 'Premature Tool-Dumping vs. Clarified Scope-First Framing',
        ioPsychologyRationale:
          'Structured system-design and consulting rubrics score Problem Scoping independently; unclarified solutions routinely cap below 3.35 BARS regardless of technical vocabulary.',
        trapLabel: 'Lean-No: Premature Tool-Dumping (2.6 BARS)',
        trapQuote:
          'We should immediately rebuild checkout in Kubernetes microservices with Kafka and Redis clusters because that is modern scalable architecture.',
        trapWhy:
          'Drops buzzwords without asking peak RPS, downstream payment limits, or duplicate-charge invariants — fails Scope-Clarifier Gate.',
        modelLabel: 'Strong-Hire: Constraint-Anchored Trade-Off (4.6 BARS)',
        modelQuote:
          'Before choosing an architecture, I would verify peak RPS, downstream processor caps, and whether receipts can settle asynchronously. Given the 3,000 RPS processor cap and zero-duplicate-charge rule, I recommend an idempotent async queue over synchronous rejection, accepting a 3-second receipt delay to prevent 22 percent cart drop-off.',
        modelWhy:
          'Clarifies constraints first, ties architecture to measurable business impact, and states the exact trade-off accepted.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Never name a tool or policy before naming the constraint it solves.',
        urduContrastiveNote:
          'بغیر وجہ بتائے بڑے ٹیکنیکل الفاظ (buzzwords) بولنے سے اسکور گرتا ہے۔ ہمیشہ پہلے اصل حد (constraint) بیان کریں اور پھر واضح کریں کہ آپشن A کے مقابلے میں آپشن B کیوں بہتر ہے۔',
        checkQuestion:
          'Why did the Strong-Hire candidate avoid immediately pitching Kubernetes and Kafka?',
        checkOptions: [
          'Because clarifying the real 3,000 RPS payment-gateway bottleneck and 5-second receipt tolerance first proved an idempotent queue solves the real problem faster.',
          'Because interviewers dislike cloud tools completely.',
          'Because candidates should never propose a recommendation.',
        ],
        checkCorrect:
          'Because clarifying the real 3,000 RPS payment-gateway bottleneck and 5-second receipt tolerance first proved an idempotent queue solves the real problem faster.',
        checkExplanation:
          'Every architecture or case choice must trace directly to a clarified bottleneck and measurable business/clinical constraint.',
      },
      triageTitle: 'Scope-Clarifier Signal Triage Sprint',
      triageInstruction:
        'Classify each candidate opening as High-Leverage Scope Question, Premature Solution Jump, or Ungrounded Buzzword Dump.',
      triageCategories: [
        'High-Leverage Scope Question',
        'Premature Solution Jump',
        'Ungrounded Buzzword Dump',
      ],
      triageItems: [
        {
          id: 'c5-l1-t1',
          contextTag: 'Software Architecture',
          candidateSnippet:
            '"Before designing a limiter, what is our peak RPS ceiling and is 5-second eventual receipt confirmation acceptable?"',
          correctCategory: 'High-Leverage Scope Question',
          dimensionCode: 'Problem Scoping',
          explanation:
            'Quantifies traffic and consistency invariants before selecting sync vs. async design.',
        },
        {
          id: 'c5-l1-t2',
          contextTag: 'Pricing Case',
          candidateSnippet:
            '"Let us immediately slash enterprise prices 20 percent tomorrow morning so customers come back."',
          correctCategory: 'Premature Solution Jump',
          dimensionCode: 'Problem Scoping',
          explanation:
            'Proposes margin-destroying discounts before checking whether churn comes from price or onboarding delays.',
        },
        {
          id: 'c5-l1-t3',
          contextTag: 'Systems Pitch',
          candidateSnippet:
            '"We will leverage blockchain synergy with a zero-latency microservices mesh to disrupt everything."',
          correctCategory: 'Ungrounded Buzzword Dump',
          dimensionCode: 'Trade-Off Rigor',
          explanation:
            'Stacks impressive-sounding jargon with zero bottleneck diagnosis or cost/latency reasoning.',
        },
        {
          id: 'c5-l1-t4',
          contextTag: 'NHS Outpatient Backlog',
          candidateSnippet:
            '"What share of the 18-week backlog is urgent chest pain versus stable routine follow-ups, and what is our current vacancy rate?"',
          correctCategory: 'High-Leverage Scope Question',
          dimensionCode: 'Clinical Scoping',
          explanation:
            'Stratifies patient safety and workforce capacity before choosing overtime vs. skill-mix redesign.',
        },
      ],
      studioTitle: 'Phase 1 Scope-Clarifier Gate -> Phase 2 Thinking-Aloud Trade-Off Defense',
      studioInstructions:
        'Unlock hidden constraints by picking 2–3 high-leverage clarifying questions first, then verbalize Option A vs. Option B and your 10x failure mode aloud or via Quiet-Lab typing.',
      targetSeconds: 90,
      passBarsScore: 3.8,
      tracks: c5L1Tracks,
      recallTitle: '90-Second Scope-Clarifier Recall Sprint',
      recallItems: [
        {
          id: 'c5-l1-r1',
          question:
            'What happens to your C5 BARS rating if you jump directly into proposing tools/solutions with 0 clarifying questions?',
          options: [
            'Scope-Clarifier Gate trips, capping overall BARS <= 3.35 and tagging EG-CAR-09',
            'You get a speed bonus',
            'It only matters on consulting cases',
            'Nothing if you use advanced jargon',
          ],
          correctAnswer:
            'Scope-Clarifier Gate trips, capping overall BARS <= 3.35 and tagging EG-CAR-09',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Skipping clarification signals reactive junior habits and caps both Structure and Trade-Off Rigor.',
        },
        {
          id: 'c5-l1-r2',
          question:
            'Which closing element turns a good Option A vs. Option B comparison into a Staff/Strong-Hire defense?',
          options: [
            'Naming what breaks first at 10x scale plus the concrete metric that would flip your choice',
            'Promising your design has zero downsides at any scale',
            'Repeating the original prompt word-for-word',
            'Listing five extra buzzwords at the end',
          ],
          correctAnswer:
            'Naming what breaks first at 10x scale plus the concrete metric that would flip your choice',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Proactively naming failure modes and flip thresholds proves deep systems maturity.',
        },
        {
          id: 'c5-l1-r3',
          question:
            'How many high-leverage clarifying questions should you typically ask before locking your design options?',
          options: [
            '2 to 3 targeted constraint questions',
            '0 questions — solve silently',
            '15 rapid trivial questions',
            'Only ask what programming language they like',
          ],
          correctAnswer: '2 to 3 targeted constraint questions',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Two to three targeted questions uncover throughput, margin, or safety invariants without stalling.',
        },
      ],
    },
    {
      lessonId: 'c5-l2',
      hiringContextLabel: 'Live Trade-Off Verbalization ("Why X Over Y")',
      frameworkLabel: 'Option A vs. Option B -> Accepted Cost -> Reversal Trigger',
      timeBudgetLabel: '38 min · Steady 125–155 WPM Thinking Aloud',
      briefingAudioScript:
        'Every real engineering, strategy, or clinical decision trades one real good against another: latency versus consistency, CapEx versus flexibility, or speed versus reagent cost. State explicitly what downside you are accepting and why it beats the alternative.',
      leanNoTrap:
        'Presenting your chosen approach as flawless while silently freezing for 5 seconds whenever asked "What is the downside of that?"',
      barRaiserShift:
        'Name both options, own the exact downside you accept ("The explicit trade-off is accepting X versus gaining Y"), and maintain steady 125–155 WPM thinking-aloud cadence.',
      urduBriefingGloss:
        'ہر بڑے پیشہ ورانہ فیصلے میں کسی ایک فائدے کے لیے دوسری چیز کی قیمت چکانا پڑتی ہے۔ اپنے آپشن کو بے عیب دکھانے کے بجائے واضح الفاظ میں بتائیں کہ آپ کون سا نقصان قبول کر رہے ہیں اور بدلے میں کیا حاصل کر رہے ہیں۔',
      microCheck: {
        question:
          'When comparing two realistic options aloud, what makes an interviewer score Trade-Off Rigor >= 4.5?',
        trapOption:
          'Insisting your preferred option has zero downsides and dismissing the alternative as stupid.',
        shiftOption:
          'Naming the genuine upside of the rejected option, the exact downside you accept with your choice, and the metric that would flip you.',
        explanation:
          'Balanced comparison proves you understand real-world constraints rather than repeating textbook slogans.',
      },
      contrast: {
        title: 'One-Sided Advocacy vs. Explicit Trade-Off Verbalization',
        ioPsychologyRationale:
          'Senior interviewers test whether you can reason aloud calmly at 125–155 WPM under competing constraints without defensive rigidity or silent freeze.',
        trapLabel: 'Lean-No: One-Sided Advocacy (2.8 BARS)',
        trapQuote:
          'Caching is always best so we should definitely cache everything. There is really no downside because Redis is super fast.',
        trapWhy:
          'Ignores stale-stock overselling risk and gives no checkout locking safeguard or flip metric.',
        modelLabel: 'Strong-Hire: Explicit Accepted Downside (4.7 BARS)',
        modelQuote:
          'I recommend 5-second read caching paired with an atomic checkout lock instead of strict primary reads everywhere. The explicit trade-off is accepting occasional 5-second stale stock badges while browsing versus cutting p95 latency from 1.8 seconds to 180 ms and eliminating $30,000 in monthly overselling.',
        modelWhy:
          'Balances latency gain against exact staleness cost and protects the write invariant cleanly.',
        speakerGender: 'female',
        keyTakeawayRule:
          'If you cannot name a real downside of your choice, you have not made a real trade-off.',
        urduContrastiveNote:
          'انٹرویو لینے والا دیکھتا ہے کہ کیا آپ اپنے منتخب راستے کی کمزوری بھی ایمانداری سے سمجھتے ہیں۔ ہمیشہ "the explicit trade-off is..." کے ڈھانچے سے موازنہ کریں۔',
        checkQuestion:
          'Which phrase structure signals crisp executive trade-off comparison?',
        checkOptions: [
          '"I recommend Option B over Option A; the explicit trade-off is accepting [Cost X] versus gaining [Measurable Outcome Y]."',
          '"Option B is obviously perfect and Option A makes zero sense."',
          '"We can maybe try both at the same time and hope for the best."',
        ],
        checkCorrect:
          '"I recommend Option B over Option A; the explicit trade-off is accepting [Cost X] versus gaining [Measurable Outcome Y]."',
        checkExplanation:
          'Naming the accepted cost alongside the measurable upside immediately communicates senior decision rigor.',
      },
      triageTitle: 'Trade-Off Rigor Triage Sprint',
      triageInstruction:
        'Classify each quote as Explicit Balanced Trade-Off, False Perfection Claim, or Silent-Freeze Hedge.',
      triageCategories: [
        'Explicit Balanced Trade-Off',
        'False Perfection Claim',
        'Silent-Freeze Hedge',
      ],
      triageItems: [
        {
          id: 'c5-l2-t1',
          contextTag: 'D2C Fleet Case',
          candidateSnippet:
            '"A hybrid 12-van + 3PL model costs $0.65 more per peak parcel, yet preserves $840k in working capital and avoids 55% off-peak idle burn."',
          correctCategory: 'Explicit Balanced Trade-Off',
          dimensionCode: 'Trade-Off Rigor',
          explanation:
            'Quantifies both the unit-cost penalty accepted and the capital preservation gained.',
        },
        {
          id: 'c5-l2-t2',
          contextTag: 'Bedside Testing',
          candidateSnippet:
            '"Point-of-care cartridges have zero drawbacks and should be run on every patient in A&E."',
          correctCategory: 'False Perfection Claim',
          dimensionCode: 'Stewardship Rigor',
          explanation:
            'Ignores £14 reagent cost and false-positive calibration risk on low-risk patients.',
        },
        {
          id: 'c5-l2-t3',
          contextTag: 'Live Probing',
          candidateSnippet:
            '"Um... well... I guess it depends... maybe either option could work depending on whatever you prefer."',
          correctCategory: 'Silent-Freeze Hedge',
          dimensionCode: 'Ownership & Agency',
          explanation:
            'Abdicates ownership instead of committing to a recommendation tied to clarified data.',
        },
        {
          id: 'c5-l2-t4',
          contextTag: 'Policy Methodology',
          candidateSnippet:
            '"A stepped-wedge rollout yields slightly wider confidence intervals than an RCT, yet earns full IRB approval and ethical universality."',
          correctCategory: 'Explicit Balanced Trade-Off',
          dimensionCode: 'Research Rigor',
          explanation:
            'Names the statistical precision cost alongside the ethical and operational feasibility gain.',
        },
      ],
      studioTitle: 'Verbalizing "Why X Over Y" Under Competing Constraints',
      studioInstructions:
        'Unlock the hidden operational constraints in Phase 1, then speak or type your balanced Option A vs. Option B defense naming the exact downside accepted and your flip trigger.',
      targetSeconds: 90,
      passBarsScore: 3.8,
      tracks: c5L2Tracks,
      recallTitle: '90-Second Trade-Off Verbalization Recall Sprint',
      recallItems: [
        {
          id: 'c5-l2-r1',
          question:
            'What speaking pace keeps dense technical or case trade-offs maximally intelligible for global panelists?',
          options: ['125–155 WPM with brief pauses before numbers', '210 WPM nonstop sprint', '75 WPM halting fragments', 'Whispering rapidly'],
          correctAnswer: '125–155 WPM with brief pauses before numbers',
          errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
          explanation:
            'Steady 125–155 WPM delivery maximizes accent-neutral comprehensibility.',
        },
        {
          id: 'c5-l2-r2',
          question:
            'What happens to Trade-Off Rigor if a candidate uses technical buzzwords without stating an explicit Option A vs. Option B cost comparison?',
          options: [
            'Trade-Off Rigor is capped <= 2.9–3.1 and ungrounded buzzwords are flagged',
            'Bonus points for vocabulary complexity',
            'Automatic Strong Hire',
            'No impact on scoring',
          ],
          correctAnswer:
            'Trade-Off Rigor is capped <= 2.9–3.1 and ungrounded buzzwords are flagged',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Buzzwords without trade-off reasoning trigger deterministic penalties.',
        },
        {
          id: 'c5-l2-r3',
          question:
            'Which sentence structure cleanly signals a reversal condition ("flip trigger")?',
          options: [
            '"I would flip from Option B to Option A once [metric X] exceeds [threshold Y]."',
            '"I will never change my mind once chosen."',
            '"We can ask someone else next year."',
            '"Both options are basically identical."',
          ],
          correctAnswer:
            '"I would flip from Option B to Option A once [metric X] exceeds [threshold Y]."',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Explicit flip thresholds prove dynamic executive thinking.',
        },
      ],
    },
    {
      lessonId: 'c5-l3',
      hiringContextLabel: 'Executive Translation for Non-Specialists',
      frameworkLabel: 'Business/Patient Risk -> 2 Options -> Cost/Timeline Delta',
      timeBudgetLabel: '36 min · Zero Jargon Dumps',
      briefingAudioScript:
        'When presenting to a CFO, VP Sales, Hospital Finance Director, or District Commissioner, raw technical or clinical jargon loses the room in 15 seconds. Translate internals into cash impact, timeline weeks, bed-days, or lives protected before naming your recommendation.',
      leanNoTrap:
        'Explaining WAL replication internals, econometric heteroscedasticity, or enzyme kinetics to non-specialist decision-makers.',
      barRaiserShift:
        'Open with plain business or patient-outcome stakes ("$180k/hr risk", "420 excess bed-days"), present 2 crisp options with payback timelines, and keep internals in reserve for Q&A.',
      urduBriefingGloss:
        'نان-ٹیکنیکل افسران یا ڈائریکٹرز کے سامنے پیچیدہ اصطلاحات بولنے کے بجائے اثر کو پیسوں، وقت، بیڈ-ڈیز یا عوامی حفاظت کی سادہ زبان میں بیان کریں اور دو واضح آپشنز پیش کریں۔',
      microCheck: {
        question:
          'When explaining a critical database migration or clinical audit to a Finance Director, what belongs in Sentence 1?',
        trapOption:
          'A deep-dive into database write-ahead logs or molecular pharmacology.',
        shiftOption:
          'The concrete operational stake in dollars, weeks, or patient safety paired with your bottom-line recommendation.',
        explanation:
          'Executives decide on risk, return, and timeline — translating technical reality into those terms is a core senior skill.',
      },
      contrast: {
        title: 'Specialist Jargon Dump vs. Plain Executive Outcome Translation',
        ioPsychologyRationale:
          'Cross-functional promotion bars evaluate whether specialists can bridge technical truth into fast executive decisions without patronizing or confusing leaders.',
        trapLabel: 'Lean-No: Specialist Jargon Dump (2.7 BARS)',
        trapQuote:
          'Our Postgres WAL segment compaction on the primary shard creates lock contention under high IOPS so we need multi-master logical replication.',
        trapWhy:
          'CFO and VP Sales cannot tell what breaks, what it costs, or whether Q3 product launches slip.',
        modelLabel: 'Strong-Hire: Business-Outcome Translation (4.6 BARS)',
        modelQuote:
          'Our billing storage hits capacity in 8 weeks, risking $180,000 per hour in weekday downtime. I recommend a 3-week planned 90-minute Sunday cutover instead of a 9-week rewrite — saving 6 weeks so Q3 enterprise launches stay on schedule.',
        modelWhy:
          'Translates infrastructure directly into downtime dollars and sales-roadmap weeks.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Translate every technical mechanism into time, money, safety, or customer trust.',
        urduContrastiveNote:
          'ٹیکنیکل مہارت کی اصل پہچان یہ ہے کہ آپ پیچیدہ مسئلے کو ۲۰ سیکنڈ میں کاروباری یا مریض کے فائدے کی سادہ زبان میں سمجھا سکیں۔',
        checkQuestion:
          'What makes the Strong-Hire CFO update work in 25 seconds?',
        checkOptions: [
          'It leads with the 8-week risk horizon, $180k/hr exposure, and 6-week roadmap savings.',
          'It uses longer computer-science vocabulary.',
          'It hides the 90-minute Sunday maintenance window.',
        ],
        checkCorrect:
          'It leads with the 8-week risk horizon, $180k/hr exposure, and 6-week roadmap savings.',
        checkExplanation:
          'Surfacing both upside and maintenance cost transparently builds immediate executive trust.',
      },
      triageTitle: 'Executive Translation Triage Sprint',
      triageInstruction:
        'Classify each briefing snippet as Crisp Executive Translation, Unfiltered Specialist Jargon, or Vague Unquantified Pitch.',
      triageCategories: [
        'Crisp Executive Translation',
        'Unfiltered Specialist Jargon',
        'Vague Unquantified Pitch',
      ],
      triageItems: [
        {
          id: 'c5-l3-t1',
          contextTag: 'NHS Finance Brief',
          candidateSnippet:
            '"Funding a £68k stewardship pharmacist releases 420 bed-days worth £190k/year and prevents 14 C. diff infections."',
          correctCategory: 'Crisp Executive Translation',
          dimensionCode: 'Executive Translation',
          explanation:
            'Maps clinical antimicrobial reviews directly into bed-days, cost savings, and patient safety.',
        },
        {
          id: 'c5-l3-t2',
          contextTag: 'Founder Billing Call',
          candidateSnippet:
            '"We need idempotent OAuth2 webhook backpressure queues with exponential jitter deserialization."',
          correctCategory: 'Unfiltered Specialist Jargon',
          dimensionCode: 'Audience Calibration',
          explanation:
            'Buried the $14,000/month billing-error recovery under backend protocol terms.',
        },
        {
          id: 'c5-l3-t3',
          contextTag: 'Board Churn Update',
          candidateSnippet:
            '"Things are a bit tough with some accounts so maybe we should invest in better customer care sometime."',
          correctCategory: 'Vague Unquantified Pitch',
          dimensionCode: 'Impact Quantification',
          explanation:
            'Zero dollar exposure, zero option comparison, zero timeline.',
        },
        {
          id: 'c5-l3-t4',
          contextTag: 'District Flood Briefing',
          candidateSnippet:
            '"Reinforcing 3 priority embankments in 2 tehsils protects 68% of high-risk homes for 35% of our budget."',
          correctCategory: 'Crisp Executive Translation',
          dimensionCode: 'Public Leadership',
          explanation:
            'Turns hydrological modeling into an immediate life-saving budget allocation.',
        },
      ],
      studioTitle: 'Translating Technical / Clinical Complexity for Non-Specialists',
      studioInstructions:
        'Clarify the executive decision stakes in Phase 1, then deliver a jargon-free Option A vs. Option B recommendation anchored in cash, time, or safety outcomes.',
      targetSeconds: 85,
      passBarsScore: 3.8,
      tracks: c5L3Tracks,
      recallTitle: '90-Second Executive Translation Recall Sprint',
      recallItems: [
        {
          id: 'c5-l3-r1',
          question:
            'What four currencies do non-specialist executives immediately act upon?',
          options: [
            'Money/ROI, Time/Schedule, Safety/Risk, and Customer/Public Trust',
            'Syntax trees, server RAM, variable names, and p-values',
            'Font sizes, slide count, and greetings',
            'Personal hobbies and degree titles',
          ],
          correctAnswer:
            'Money/ROI, Time/Schedule, Safety/Risk, and Customer/Public Trust',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Framing options in these four currencies unlocks fast cross-functional alignment.',
        },
        {
          id: 'c5-l3-r2',
          question:
            'When should you share low-level technical architecture details in an executive briefing?',
          options: [
            'Keep them in reserve and share succinctly only if a leader asks a follow-up question',
            'Open with 10 minutes of raw internals first',
            'Never know the technical details yourself',
            'Read database logs verbatim',
          ],
          correctAnswer:
            'Keep them in reserve and share succinctly only if a leader asks a follow-up question',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Headline-first with deep reserve satisfies both executives and technical skeptics.',
        },
        {
          id: 'c5-l3-r3',
          question:
            'Which error-genome family captures delivering an unchunked 60-second jargon monologue without signposts?',
          options: [
            'EG-CAR-09 Unchunked Monotone Monologue',
            'EG-CAR-06 Honorific Over-Deference',
            'EG-CAR-04 Hypothetical Drift',
            'EG-CAR-01 Collective We Masking',
          ],
          correctAnswer: 'EG-CAR-09 Unchunked Monotone Monologue',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Signposting ("First... Second...") and plain-language framing cure EG-CAR-09.',
        },
      ],
    },
    {
      lessonId: 'c5-l4',
      hiringContextLabel: 'Failure Modes, Bottlenecks & 10x Scale Defense',
      frameworkLabel: 'Name What Breaks First -> Staged Mitigation -> Hard Pause Gate',
      timeBudgetLabel: '38 min · Systems Rigor',
      briefingAudioScript:
        'Strong-Hire candidates proactively stress-test their own proposals before the interviewer has to. Name the exact bottleneck that breaks first at 10x scale, show a cheap staged mitigation, and define the hard guardrail that pauses rollout.',
      leanNoTrap:
        'Defending a pilot design as infinitely scalable ("just add more RAM" or "pilot rates will hold forever") until a Bar-Raiser exposes obvious bottlenecks.',
      barRaiserShift:
        'Call out your primary failure mode yourself (noisy-neighbor starvation, underwriting dilution, nurse alert fatigue) and pair it with a concrete guardrail metric.',
      urduBriefingGloss:
        'انٹرویو لینے والے کے اعتراض سے پہلے خود بتائیں کہ ۱۰ گنا بوجھ بڑھنے پر آپ کے نظام کا کون سا حصہ سب سے پہلے کمزور پڑے گا، اور اس کے لیے حفاظتی حد (guardrail) کیا ہوگی۔',
      microCheck: {
        question:
          'Why do Bar-Raisers and Partners reward candidates who proactively name where their own design breaks first at 10x scale?',
        trapOption:
          'Because admitting flaws lowers your score and helps them reject you faster.',
        shiftOption:
          'Because anticipating bottlenecks and defining concrete pause guardrails proves senior production ownership and intellectual honesty.',
        explanation:
          'No system scales infinitely without bottlenecks; spotting them early is the hallmark of senior leadership.',
      },
      contrast: {
        title: 'Naive "Infinitely Scalable" Claim vs. Proactive Failure-Mode Guardrail',
        ioPsychologyRationale:
          'Stress-testing failure modes separates senior operators who have owned real outages/surges from theoretical planners.',
        trapLabel: 'Lean-No: Naive Scale Claim (2.6 BARS)',
        trapQuote:
          'Our webhook pipeline works great at 500 events per second so at 5,000 events we can just double server memory and it will handle everything easily.',
        trapWhy:
          'Misses slow-consumer thread starvation and retry storms completely — fails 10x failure-mode check.',
        modelLabel: 'Strong-Hire: Bottleneck + Bulkhead + Circuit Breaker (4.8 BARS)',
        modelQuote:
          'At 10x load, our shared worker pool breaks first because 12 percent slow receivers starve threads and fixed retries amplify outages. I recommend per-tenant bulkhead queues with jitter backoff and circuit breakers that pause retries after 5 consecutive failures.',
        modelWhy:
          'Identifies the exact systemic bottleneck and pairs an operational safeguard with a numeric trigger.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Name your #1 failure mode before the panel asks, and attach a measurable safety cutoff.',
        urduContrastiveNote:
          'کسی بھی پلان کو "ہمیشہ کام کرے گا" کہنا کم تجربہ کاری کی علامت ہے۔ اصل لیڈرشپ یہ ہے کہ آپ خود پہلی رکاوٹ اور اس کا فوری حل بیان کریں۔',
        checkQuestion:
          'What broke first in the 6x NHS Virtual Ward expansion scenario?',
        checkOptions: [
          'Nurse alert review capacity above a 25:1 patient ratio, causing alert fatigue and missed deteriorations.',
          'The colour of the hospital logo.',
          'Wifi passwords in the cafeteria.',
        ],
        checkCorrect:
          'Nurse alert review capacity above a 25:1 patient ratio, causing alert fatigue and missed deteriorations.',
        checkExplanation:
          'Human review bandwidth is often the real bottleneck in healthcare and ops scale-ups.',
      },
      triageTitle: '10x Failure-Mode Triage Sprint',
      triageInstruction:
        'Classify each scale defense as Concrete Bottleneck & Guardrail, Naive Linear Assumption, or Unsafe Compliance Shortcut.',
      triageCategories: [
        'Concrete Bottleneck & Guardrail',
        'Naive Linear Assumption',
        'Unsafe Compliance Shortcut',
      ],
      triageItems: [
        {
          id: 'c5-l4-t1',
          contextTag: 'SME Lending 10x',
          candidateSnippet:
            '"Manual underwriting breaks first at 2,000 loans; I would tier limits via POS APIs and pause origination if 30-day delinquency exceeds 3.5%."',
          correctCategory: 'Concrete Bottleneck & Guardrail',
          dimensionCode: 'Systems Rigor',
          explanation:
            'Names the exact human bottleneck plus a quantitative financial pause gate.',
        },
        {
          id: 'c5-l4-t2',
          contextTag: 'Rural EdTech Scale',
          candidateSnippet:
            '"Our cloud app worked in 10 urban schools, so copying it straight to 500 rural schools will produce the exact same gains."',
          correctCategory: 'Naive Linear Assumption',
          dimensionCode: 'Field Realism',
          explanation:
            'Ignores rural broadband gaps and coaching drop-off.',
        },
        {
          id: 'c5-l4-t3',
          contextTag: 'KYC Vendor Outage',
          candidateSnippet:
            '"If the identity API goes down during a surge, just auto-approve accounts so onboarding speed looks good."',
          correctCategory: 'Unsafe Compliance Shortcut',
          dimensionCode: 'Risk Governance',
          explanation:
            'Violates mandatory compliance laws carrying $50k fines per breach.',
        },
        {
          id: 'c5-l4-t4',
          contextTag: 'Webhook Pipeline',
          candidateSnippet:
            '"Per-tenant bulkheads stop slow receivers from starving healthy clients, and circuit breakers trip after 5 failed probes."',
          correctCategory: 'Concrete Bottleneck & Guardrail',
          dimensionCode: 'Reliability Design',
          explanation:
            'Pairs failure isolation directly with an automated threshold.',
        },
      ],
      studioTitle: 'Defending Failure Modes, Bottlenecks & 10x Scale Guardrails',
      studioInstructions:
        'Clarify the hidden bottleneck constraints in Phase 1, then defend your hardened architecture/model aloud with an explicit failure mode and pause threshold.',
      targetSeconds: 90,
      passBarsScore: 3.8,
      tracks: c5L4Tracks,
      recallTitle: '90-Second 10x Failure-Mode Recall Sprint',
      recallItems: [
        {
          id: 'c5-l4-r1',
          question:
            'Which two elements must accompany every 10x scale recommendation?',
          options: [
            'The exact bottleneck that breaks first + a measurable mitigation/pause threshold',
            'A guarantee of zero failures + extra slides',
            'Faster speaking above 180 WPM + complex jargon',
            'Deferring all scale questions to next quarter',
          ],
          correctAnswer:
            'The exact bottleneck that breaks first + a measurable mitigation/pause threshold',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Naming bottlenecks + quantitative triggers prevents probe collapse.',
        },
        {
          id: 'c5-l4-r2',
          question:
            'Why is "auto-approve during outages" or "skip nurse ratios during winter surge" a non-compensatory Lean-No?',
          options: [
            'It sacrifices legal compliance or patient safety for vanity throughput metrics',
            'It uses too few buzzwords',
            'It takes 30 seconds longer to explain',
            'It costs too little',
          ],
          correctAnswer:
            'It sacrifices legal compliance or patient safety for vanity throughput metrics',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Hard safety and compliance floors can never be traded away for speed.',
        },
        {
          id: 'c5-l4-r3',
          question:
            'In human-in-the-loop scale-ups (lending, virtual wards, rural schools), what most commonly breaks before software servers do?',
          options: [
            'Manual review, nurse alert triage, or coaching bandwidth',
            'HTML button colours',
            'Office furniture',
            'Domain name renewals',
          ],
          correctAnswer:
            'Manual review, nurse alert triage, or coaching bandwidth',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Spotting operational human bottlenecks sets senior candidates apart.',
        },
      ],
    },
    {
      lessonId: 'c5-l5',
      hiringContextLabel: '60-Second Executive Case Synthesis',
      frameworkLabel: 'Minto Pyramid: Answer -> 3 Pillars -> Primary Risk -> Next Step',
      timeBudgetLabel: '38 min · Tight 60s Synthesis',
      briefingAudioScript:
        'When a CTO, Partner, Clinical Director, or Selection Chair gives you 60 seconds for your final recommendation, invert the academic essay. Deliver your recommendation in Sentence 1, support it with 3 quantified pillars, name 1 primary risk plus mitigation, and state the immediate next step.',
      leanNoTrap:
        'Walking chronologically through 15 minutes of background calculations and revealing your actual recommendation only in the final 5 seconds.',
      barRaiserShift:
        'Open with "I recommend Option B...", group proof into 3 crisp pillars, acknowledge the trade-off transparently, and close with your risk mitigation and next milestone.',
      urduBriefingGloss:
        'آخری ۶۰ سیکنڈ کی سفارش میں طویل تمہید نہ باندھیں۔ پہلے جملے میں واضح فیصلہ سنائیں، تین مضبوط دلائل دیں، ایک بڑا خطرہ اور اس کا حل بتائیں، اور اگلا قدم واضح کریں۔',
      microCheck: {
        question:
          'In Barbara Minto’s Pyramid Principle for executive synthesis, where does your recommendation belong?',
        trapOption:
          'At the very end as a surprise climax after reciting all your supporting steps.',
        shiftOption:
          'In Sentence 1 upfront, followed by 3 grouped supporting pillars, 1 primary risk mitigation, and the next decision step.',
        explanation:
          'Executives absorb evidence far faster when they know the conclusion up front.',
      },
      contrast: {
        title: 'Chronological Math Recitation vs. 60-Second Minto Pyramid Synthesis',
        ioPsychologyRationale:
          'McKinsey, BCG, and VP engineering loops treat Answer-First synthesis as a mandatory filter for senior executive presence.',
        trapLabel: 'Lean-No: Buried Chronological Walkthrough (2.9 BARS)',
        trapQuote:
          'First we looked at store footprints, then we checked rider wages, then we noticed snacks have smaller baskets, and after subtracting rent we kind of think maybe click-and-collect is better.',
        trapWhy:
          'Buries the recommendation at the end with weak hedging ("kind of think maybe") and zero quantified pillars.',
        modelLabel: 'Strong-Hire: Crisp 60-Second Pyramid (4.8 BARS)',
        modelQuote:
          'I recommend Option B: $900k click-and-collect plus scheduled delivery over $6.5M dark stores. Three pillars drive this: +$4.20 vs -$1.80 unit margin, $5.6M lower CapEx, and alignment with $65+ family baskets. Our main risk is Friday aisle congestion, mitigated by backroom staging.',
        modelWhy:
          'Lands the answer in Sentence 1, stacks 3 numeric pillars, and owns the operational risk cleanly.',
        speakerGender: 'female',
        keyTakeawayRule:
          'Answer first, three pillars second, primary risk plus mitigation third.',
        urduContrastiveNote:
          'ایگزیکٹو سمری کا سنہری اصول: پہلے فیصلہ (Answer First)، پھر تین عددی دلائل، اور آخر میں خطرے کا حل۔',
        checkQuestion:
          'Why did the Strong-Hire synthesis include the Friday aisle-congestion risk right after the 3 pillars?',
        checkOptions: [
          'Proactively naming the #1 operational risk and its concrete mitigation pre-empts partner skepticism and shows execution realism.',
          'To fill extra time.',
          'To weaken the recommendation.',
        ],
        checkCorrect:
          'Proactively naming the #1 operational risk and its concrete mitigation pre-empts partner skepticism and shows execution realism.',
        checkExplanation:
          'A recommendation paired with risk control reads as seasoned leadership rather than sales hype.',
      },
      triageTitle: 'Executive Synthesis Triage Sprint',
      triageInstruction:
        'Classify each closing statement as Crisp Answer-First Pyramid, Buried Chronological Drift, or Unhedged Over-Promise.',
      triageCategories: [
        'Crisp Answer-First Pyramid',
        'Buried Chronological Drift',
        'Unhedged Over-Promise',
      ],
      triageItems: [
        {
          id: 'c5-l5-t1',
          contextTag: 'CTO Build vs. Buy',
          candidateSnippet:
            '"My bottom-line recommendation is buying a managed warehouse over owned S3 Parquet: $330k lower TCO, 3-week launch, and zero lock-in."',
          correctCategory: 'Crisp Answer-First Pyramid',
          dimensionCode: 'Minto Synthesis',
          explanation:
            'Headline recommendation in Sentence 1 backed by 3 sharp pillars.',
        },
        {
          id: 'c5-l5-t2',
          contextTag: 'QI Hospital Pitch',
          candidateSnippet:
            '"Last month we pulled 40 charts and noticed nurses were tired and some forms were blank so eventually we wondered about templates."',
          correctCategory: 'Buried Chronological Drift',
          dimensionCode: 'Structure & Concision',
          explanation:
            'Meanders through backstory without stating a clear recommendation.',
        },
        {
          id: 'c5-l5-t3',
          contextTag: 'Renewal Rescue',
          candidateSnippet:
            '"Our fix guarantees 100% renewal across every single account forever with zero chance of future bugs."',
          correctCategory: 'Unhedged Over-Promise',
          dimensionCode: 'Executive Credibility',
          explanation:
            'Unrealistic zero-risk claims undermine senior executive trust.',
        },
        {
          id: 'c5-l5-t4',
          contextTag: 'Fellowship Thesis',
          candidateSnippet:
            '"My 5-year goal is cutting SME export delays from 21 to 7 days — backed by my 140-merchant pilot, GovTech modules, and trade-chamber coalitions."',
          correctCategory: 'Crisp Answer-First Pyramid',
          dimensionCode: 'Thesis Coherence',
          explanation:
            'Quantified thesis upfront supported by 3 verifiable proof pillars.',
        },
      ],
      studioTitle: '60-Second Executive Pyramid Synthesis Studio',
      studioInstructions:
        'Unlock the key synthesis metrics in Phase 1, then deliver your Answer-First 3-pillar recommendation with explicit trade-off and risk mitigation under 75 seconds.',
      targetSeconds: 75,
      passBarsScore: 3.8,
      tracks: c5L5Tracks,
      recallTitle: '90-Second Executive Synthesis Recall Sprint',
      recallItems: [
        {
          id: 'c5-l5-r1',
          question:
            'What is the exact sequence of a high-scoring 60-second Minto Pyramid synthesis?',
          options: [
            'Recommendation First -> 3 Quantified Pillars -> Explicit Trade-Off & Risk Mitigation -> Next Step',
            'Background History -> Raw Calculations -> Maybe an Option -> Apology',
            'Greeting -> 10 Caveats -> Question back to panel',
            'Buzzwords -> Budget Ask -> Silence',
          ],
          correctAnswer:
            'Recommendation First -> 3 Quantified Pillars -> Explicit Trade-Off & Risk Mitigation -> Next Step',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'This 4-beat pyramid clears CTO, MBB Partner, Clinical Director, and Fellowship bars.',
        },
        {
          id: 'c5-l5-r2',
          question:
            'Which error-genome family captures burying your main recommendation under 45 seconds of chronological background?',
          options: [
            'EG-CAR-03 Chronological Backstory Bloat',
            'EG-CAR-07 Offer Folding',
            'EG-CAR-04 Hypothetical Drift',
            'EG-CAR-08 Passive Evasion',
          ],
          correctAnswer: 'EG-CAR-03 Chronological Backstory Bloat',
          errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
          explanation:
            'Leading with the headline eliminates chronological bloat immediately.',
        },
        {
          id: 'c5-l5-r3',
          question:
            'How many supporting pillars hit the cognitive sweet spot for spoken executive synthesis?',
          options: ['3 crisp pillars', '9 separate sub-points', '1 vague sentence', 'Zero pillars'],
          correctAnswer: '3 crisp pillars',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Three grouped pillars maximize listener retention without overload.',
        },
      ],
    },
    {
      lessonId: 'c5-l6',
      hiringContextLabel: 'Executive Q&A Interruption & "I Do Not Know Yet" Recovery',
      frameworkLabel: 'Honest Split -> Conservative Bound -> Owned Verification SLA',
      timeBudgetLabel: '36 min · Anti-Bluff Composure',
      briefingAudioScript:
        'Senior panelists deliberately ask questions you cannot know verbatim to test integrity under pressure. Never bluff a drug dose, tax figure, or benchmark. Separate what you know from what is unverified, apply a conservative bound, and commit to an exact verification timestamp.',
      leanNoTrap:
        'Bluffing a fake latency number, guessing a toxic drug dose, or pretending you read an unread academic paper to save face.',
      barRaiserShift:
        'Say "I do not have that exact figure verified yet" calmly in one breath, anchor on verified adjacent facts, bound the risk conservatively, and name the exact hour you will verify it.',
      urduBriefingGloss:
        'اگر انٹرویو یا میٹنگ میں کوئی ایسا عدد یا ریفرنس پوچھا جائے جس کی تصدیق آپ کے پاس نہ ہو تو ہرگز اندازہ یا جھوٹا دعویٰ نہ کریں۔ اعتماد سے کہیں کہ یہ ابھی تصدیق شدہ نہیں، محفوظ حد بیان کریں اور تصدیق کا وقت بتائیں۔',
      microCheck: {
        question:
          'When a senior panelist interrupts with a specific benchmark, tax rule, or clinical dose you genuinely have not verified, what earns maximum trust?',
        trapOption:
          'Inventing a confident-sounding precise number so you do not appear unprepared.',
        shiftOption:
          'Stating cleanly that it is not verified yet, offering a conservative directional bound (or safety lookup step), and owning an exact verification timeline.',
        explanation:
          'Integrity under uncertainty is a non-compensatory trust gate across tech, consulting, NHS, and academia.',
      },
      contrast: {
        title: 'Face-Saving Bluff vs. Calm Structured Unknown Recovery',
        ioPsychologyRationale:
          'Interviewers intentionally probe beyond your prepared slides; catching a bluff is an instant No-Hire across every global rubric.',
        trapLabel: 'Lean-No: Face-Saving Bluff (1.8 BARS)',
        trapQuote:
          'Oh yes, cold-start latency on that regional KMS is definitely around 12 milliseconds, so there is nothing to worry about.',
        trapWhy:
          'Fabricating unbenchmarked numbers collapses credibility immediately when the interviewer asks how you measured it.',
        modelLabel: 'Strong-Hire: Honest Bound + Verification SLA (4.7 BARS)',
        modelQuote:
          'I have not benchmarked cold-start on that regional KMS yet. Anchoring on our verified 18 ms steady-state latency, I will bound cold-start conservatively at 150 ms for today’s design and run a 100-request staging probe by 16:00 — flipping to pre-warmed key caching if it exceeds 250 ms.',
        modelWhy:
          'Combines total honesty, engineering bounding, an owned SLA, and a proactive flip trigger.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Honesty + Conservative Bound + Owned Verification Time beats bluffing 100% of the time.',
        urduContrastiveNote:
          '"مجھے ابھی یہ درست عدد معلوم نہیں، لیکن میں شام ۴ بجے تک اس کی تصدیق کر دوں گا" — یہ جملہ جھوٹے اندازے کے مقابلے میں آپ کی ساکھ کئی گنا بڑھا دیتا ہے۔',
        checkQuestion:
          'Why must an NHS clinician NEVER guess a specialist renal drug dose under panel Q&A pressure?',
        checkOptions: [
          'Because guessing unsafe doses breaches patient-safety governance; verifying via BNF, Renal Handbook, and specialist pharmacy is the 3/3 standard.',
          'Because panelists only test memory games.',
          'Because doctors should avoid citing clinical guidelines.',
        ],
        checkCorrect:
          'Because guessing unsafe doses breaches patient-safety governance; verifying via BNF, Renal Handbook, and specialist pharmacy is the 3/3 standard.',
        checkExplanation:
          'Safe recognition of limits and guideline verification defines clinical competence.',
      },
      triageTitle: 'Q&A Interruption Recovery Triage Sprint',
      triageInstruction:
        'Classify each Q&A reply as Structured Honest Recovery, Credibility-Destroying Bluff, or Panicked Apology Collapse.',
      triageCategories: [
        'Structured Honest Recovery',
        'Credibility-Destroying Bluff',
        'Panicked Apology Collapse',
      ],
      triageItems: [
        {
          id: 'c5-l6-t1',
          contextTag: 'CFO Tax Interruption',
          candidateSnippet:
            '"Our cutoff was Tuesday so yesterday’s 1.5% cess is not modeled yet; directionally it trims ~$270k/yr, and tax counsel confirms by 11:00 AM tomorrow."',
          correctCategory: 'Structured Honest Recovery',
          dimensionCode: 'Executive Credibility',
          explanation:
            'Transparent cutoff, fast materiality bound, and exact follow-up timestamp.',
        },
        {
          id: 'c5-l6-t2',
          contextTag: 'Fellowship Citation',
          candidateSnippet:
            '"Yes of course I read that 2025 working paper carefully and completely agree with its entire third chapter."',
          correctCategory: 'Credibility-Destroying Bluff',
          dimensionCode: 'Academic Integrity',
          explanation:
            'Fabricating familiarity with an unread paper collapses instantly on the next follow-up.',
        },
        {
          id: 'c5-l6-t3',
          contextTag: 'Executive All-Hands',
          candidateSnippet:
            '"Oh I am terribly sorry Sir, I failed completely, I do not know anything about APAC, please forgive me."',
          correctCategory: 'Panicked Apology Collapse',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Over-apologizing surrenders peer poise instead of calmly committing to a 30-minute follow-up.',
        },
        {
          id: 'c5-l6-t4',
          contextTag: 'NHS Prescribing Q&A',
          candidateSnippet:
            '"I would not guess that renal cutoff from memory; I would check the BNF, Renal Handbook, and confirm with our on-call pharmacist."',
          correctCategory: 'Structured Honest Recovery',
          dimensionCode: 'Patient Safety',
          explanation:
            'Models textbook GMC/NMC safe prescribing under uncertainty.',
        },
      ],
      studioTitle: 'Interrupted Q&A & Structured Unknown Recovery Studio',
      studioInstructions:
        'Clarify what is verified vs. unverified in Phase 1, then deliver a calm anti-bluff recovery naming your conservative bound, verification SLA, and flip trigger.',
      targetSeconds: 80,
      passBarsScore: 3.8,
      tracks: c5L6Tracks,
      recallTitle: '90-Second Anti-Bluff Recovery Recall Sprint',
      recallItems: [
        {
          id: 'c5-l6-r1',
          question:
            'What 3-step formula recovers poise instantly when interrupted with an unverified fact?',
          options: [
            '1. Acknowledge honestly without apologizing -> 2. Give conservative bound or safety lookup -> 3. Commit to an exact verification timestamp',
            '1. Guess confidently -> 2. Speak louder -> 3. Change subject',
            '1. Apologize three times -> 2. Go silent -> 3. Blame teammates',
            '1. Read your slide again word for word',
          ],
          correctAnswer:
            '1. Acknowledge honestly without apologizing -> 2. Give conservative bound or safety lookup -> 3. Commit to an exact verification timestamp',
          errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
          explanation:
            'This 3-beat recovery converts an unexpected curveball into a signal of executive maturity.',
        },
        {
          id: 'c5-l6-r2',
          question:
            'Why does frantic pre-apologizing ("terribly sorry Sir, please forgive me") hurt your Q&A recovery?',
          options: [
            'It triggers EG-CAR-06 Over-Deference and projects panic instead of calm peer reliability',
            'It improves clarity',
            'It makes numbers more accurate',
            'It is required by Big Tech panels',
          ],
          correctAnswer:
            'It triggers EG-CAR-06 Over-Deference and projects panic instead of calm peer reliability',
          errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
          explanation:
            'Treat missing data neutrally as an engineering/business check rather than a moral failure.',
        },
        {
          id: 'c5-l6-r3',
          question:
            'When you state a conservative assumption during Q&A, what should always accompany it?',
          options: [
            'The threshold where your design or recommendation flips if verified data comes back worse',
            'A promise that the assumption cannot be wrong',
            'Zero follow-up date',
            'Unrelated backstory',
          ],
          correctAnswer:
            'The threshold where your design or recommendation flips if verified data comes back worse',
          errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          explanation:
            'Linking assumptions to flip triggers proves rigorous decision hygiene.',
        },
      ],
    },
  ];
}

/* ============================================================================
 * MODULE C6 (8 LESSONS x 5 TRACKS = 40 WORKPLACE AUTHORITY & NEGOTIATION PACKETS)
 * ========================================================================== */

function makeC6Tracks(
  genre: CareerWorkplaceGenre,
  targetMaxSeconds: number,
  overrides: Record<
    CareerTrackId,
    {
      title: string;
      name: string;
      role: string;
      gender: 'female' | 'male';
      trigger: string;
      pushback: string;
      signals: string[];
      traps: string[];
      turn1: string;
      turn2: string;
    }
  >
): Record<CareerTrackId, CareerWorkplaceTrackPacket> {
  const out = {} as Record<CareerTrackId, CareerWorkplaceTrackPacket>;
  for (const track of [
    'software_engineering',
    'business_consulting',
    'healthcare_nhs',
    'global_remote_ops',
    'grad_fellowships',
  ] as const) {
    const o = overrides[track];
    out[track] = {
      track,
      genre,
      workplaceContextTitle: o.title,
      stakeholderPersonaName: o.name,
      stakeholderRoleLabel: o.role,
      stakeholderGender: o.gender,
      incomingStakeholderTrigger: o.trigger,
      stakeholderPushbackFollowUp: o.pushback,
      targetMaxSeconds,
      requiredAnchorOrBlufSignals: o.signals,
      foldingOrDiaryTrapPhrases: o.traps,
      modelExecutiveResponseTurn1: o.turn1,
      modelExecutiveResponseTurn2: o.turn2,
    };
  }
  return out;
}

function buildC6Seeds(): C6LessonSeed[] {
  const c6L1Tracks = makeC6Tracks('bluf_daily_standup_75s', 75, {
    software_engineering: {
      title: 'Engineering Squad · 75s BLUF Agile Standup with Launch Blocker',
      name: 'Maya Patel',
      role: 'Engineering Manager · Payments Platform',
      gender: 'female',
      trigger:
        'Morning team — we have 10 minutes for standup before the release cut. Give me your sprint status on the Stripe webhook migration.',
      pushback:
        'Hold on — if the sandbox credentials are still pending, do we slip Friday’s launch or can you unblock it today?',
      signals: ['amber', 'blocked', 'option', 'decision', '14:00'],
      traps: ['yesterday morning i opened jira', 'sorry to bother', 'mistakes were made'],
      turn1:
        'Status is Amber — Stripe webhook migration is 80 percent complete, with one active blocker threatening Friday’s cut. First, I shipped the idempotency tests and cut staging latency to 140 ms. Second, I am blocked on production sandbox keys from Partner Ops; I already filed a P1 ticket and need Maya to escalate to DevOps by 14:00 today.',
      turn2:
        'I recommend Option A: escalate keys by 14:00 so I finish verification by Thursday 17:00 and keep Friday’s launch Green. If keys miss 14:00, I have prepared Option B — feature-flagging the webhook behind a 10 percent canary Monday so core billing ships on time Friday.',
    },
    business_consulting: {
      title: 'Case Team · 75s Morning Check-In with Client Data Blocker',
      name: 'Lucas Meyer',
      role: 'Engagement Manager · Strategy Case',
      gender: 'male',
      trigger:
        'Quick morning pulse before our 10 AM client touchpoint — where does the pricing elasticity model stand?',
      pushback:
        'The Partner expects clean margin numbers by 4 PM — what exact decision do you need from me right now?',
      signals: ['amber', 'blocked', 'option', '16:00', 'recommend'],
      traps: ['yesterday i spent four hours', 'sorry for asking', 'whatever you think is fine'],
      turn1:
        'Status is Amber for today’s 16:00 Partner review — 2 of 3 pricing tiers are modeled and reconciled, with one data blocker on Tier-3 rebates. First, I completed Tier-1 and Tier-2 margin waterfalls showing a 6 percent upside. Second, the client’s ERP export omits Q4 rebate adjustments; I already pinged their Finance Analyst and need Lucas to confirm proxy approval on our 10:00 call.',
      turn2:
        'I recommend Option A: use Q3 rebate averages (4.2 percent) clearly footnoted as provisional so we hit 16:00 on time, then swap exact Q4 numbers Thursday morning. I have verified the sensitivity variance is under 0.4 percent so the Partner recommendation stays intact.',
    },
    healthcare_nhs: {
      title: 'Acute Medical Ward · 75s BLUF Board-Round Safety Huddle',
      name: 'Sister Claire Bennett',
      role: 'Ward Matron · Acute Medicine',
      gender: 'female',
      trigger:
        'Good morning everyone — 60 seconds per bay for board round. Give me your discharge and clinical-risk headline for Bay 2.',
      pushback:
        'If Bed 4’s echo scan slips past 13:00, does that block A&E transfer flow this afternoon?',
      signals: ['amber', 'discharge', 'escalate', '13:00', 'option'],
      traps: ['yesterday morning i spent', 'sorry to bother', 'things were delayed'],
      turn1:
        'Status for Bay 2 is Amber — 3 of 4 discharges are Green before 12:00, with one scan blocker on Bed 4. First, I completed TTO medication checks for Beds 1, 2, and 3 so pharmacy clears them by 11:30. Second, Bed 4 needs a portable echocardiogram to rule out fluid overload; I already called Cardiology and need senior escalation if no slot confirms by 11:00.',
      turn2:
        'To protect A&E flow, I recommend Option A: escalating Bed 4 to the Cardiology Registrar at 11:00 for a 12:30 slot so discharge completes by 14:30. If imaging is full, Option B moves Bed 4 to the discharge lounge pending an outpatient 48-hour rapid clinic once senior review confirms hemodynamic stability.',
    },
    global_remote_ops: {
      title: 'Distributed Ops · 75s Async-First Daily Handoff Standup',
      name: 'Hannah Lindqvist',
      role: 'Director of Global Support · Remote First',
      gender: 'female',
      trigger:
        'Morning shift lead — give us the 60-second SLA pulse across EMEA and APAC enterprise queues.',
      pushback:
        'Do we need to pull two APAC specialists onto billing tickets, or can your automation patch absorb the backlog?',
      signals: ['amber', 'sla', 'blocker', 'option', '15:00'],
      traps: ['yesterday morning i opened', 'sorry to bother', 'whatever you decide is fine'],
      turn1:
        'Status is Amber — overall SLA is holding at 95.2 percent across 340 tickets, with one localized backlog in EMEA billing disputes. First, I cleared 18 P1 enterprise tickets 20 minutes under SLA. Second, a gateway timeout created 42 duplicate invoice tickets; I already deployed a macro response and need Engineering to confirm the retry fix ETA by 15:00 UTC.',
      turn2:
        'I recommend Option A: keep APAC specialists on core P1 queues while my automated duplicate-merge script clears 35 of the 42 billing tickets within 90 minutes. If Engineering’s fix slips past 15:00 UTC, I will trigger Option B and shift 1 EMEA generalist for 2 hours to hold SLA above 94 percent.',
    },
    grad_fellowships: {
      title: 'Research Lab · 75s BLUF Weekly Principal-Investigator Standup',
      name: 'Prof. David Morales',
      role: 'Principal Investigator · Policy Lab',
      gender: 'male',
      trigger:
        'Welcome everyone — give me a 60-second headline on district fieldwork progress and any IRB or budget blockers.',
      pushback:
        'If District 3 rainfall delays interviews by 4 days, does our interim donor report stay on track?',
      signals: ['amber', 'blocker', 'option', 'milestone', 'friday'],
      traps: ['yesterday morning i spent', 'sorry for asking', 'mistakes were made'],
      turn1:
        'Status is Amber — 240 of 320 household interviews (75 percent) are verified and cleaned, with one weather blocker in District 3. First, I completed data-quality audits on Districts 1 and 2 with 98 percent completeness. Second, monsoon road closures paused 30 interviews in District 3; I already shifted local enumerators to phone pre-screening and need PI sign-off on a 4-day field extension by Friday.',
      turn2:
        'Our interim donor report stays Green on schedule: I recommend Option A publishing preliminary findings from the 240 completed surveys (already achieving 80 percent statistical power) while appending the final 80 District 3 interviews next Wednesday.',
    },
  });

  const c6L2Tracks = makeC6Tracks('minto_executive_update', 90, {
    software_engineering: {
      title: 'Engineering · Minto Pyramid Executive Launch Status Update',
      name: 'Rohan Desai',
      role: 'VP of Engineering',
      gender: 'male',
      trigger:
        'Give me the executive status update on the Q2 Multi-Region Auth launch — spoken now and ready to paste in #exec-updates.',
      pushback:
        'Why is latency tuning still Amber, and what concrete decision do you need from leadership today?',
      signals: ['amber', 'three', 'decision', 'thursday', 'recommend'],
      traps: ['yesterday i spent', 'sorry to bother', 'whatever you think is fine'],
      turn1:
        'Bottom line: Q2 Multi-Region Auth is Amber for May 15 — I cleared the core security audit with zero critical findings, while EU token-refresh latency sits 35 ms above target. Three pillars summarize progress: first, I passed 100 percent of encryption compliance tests; second, US p99 latency hit 92 ms; third, EU read-replica tuning needs 48 hours of load verification. Decision needed: approve 2 days of staging load budget ($1,800) by Thursday 12:00.',
      turn2:
        'EU latency is Amber strictly because cross-region session reads still hop to Frankfurt during cache misses. Approving the $1,800 staging load budget lets me validate local edge caching by Friday 17:00 — I will return launch status to Green with zero schedule slip, or deliver a clean 7-day buffer call Monday morning.',
    },
    business_consulting: {
      title: 'Strategy · Minto Pyramid Steering-Committee Weekly Status',
      name: 'Catherine Brooks',
      role: 'Senior Partner · Retail Practice',
      gender: 'female',
      trigger:
        'Give me the crisp 60-second steering-committee update on our supply-chain cost reduction workstream.',
      pushback:
        'Procurement says carrier renegotiation is slower than expected — how does that impact our $4.2M annual run-rate target?',
      signals: ['green', 'three', 'recommend', '4.2', 'decision'],
      traps: ['first thing yesterday', 'sorry to ask', 'whatever you decide is fine'],
      turn1:
        'Bottom line: Supply-chain savings stand at Green-Amber — I locked $3.6M of the $4.2M annual run-rate target in signed agreements, with $600k pending carrier renegotiation. Three updates anchor the week: first, I completed warehouse route consolidation unlocking $2.1M; second, packaging standardization locked $1.5M; third, Tier-2 carrier bids close Wednesday. Decision needed: COO sign-off on dual-carrier award criteria by Thursday 15:00.',
      turn2:
        'Even if Tier-2 carrier bids land 15 percent conservative, I verified that the $3.6M locked base plus a secondary regional carrier option closes $4.1M to $4.3M run-rate by Q3. Signing the dual-carrier criteria Thursday gives Procurement immediate leverage to close the remaining $600k without slipping the May milestone.',
    },
    healthcare_nhs: {
      title: 'NHS Service Governance · Minto Executive Quality-Improvement Update',
      name: 'Dr. Martin Hughes',
      role: 'Medical Director · Acute Trust',
      gender: 'male',
      trigger:
        'Give the executive quality board a concise update on the Sepsis-Six 1-hour bundle pilot across Acute Medicine.',
      pushback:
        'Night-shift antibiotic administration still lags daytime by 14% — what exact resource decision unlocks parity?',
      signals: ['on track', 'three', 'decision', 'sepsis', 'recommend'],
      traps: ['yesterday morning i opened', 'mistakes were made', 'sorry to bother'],
      turn1:
        'Bottom line: The Sepsis-Six pilot is on track — I audited 140 admissions over 6 weeks showing 1-hour antibiotic compliance rose from 64 percent to 86 percent. Three findings stand out: first, daytime compliance hit 92 percent; second, lactate turnaround fell from 48 minutes to 14 minutes; third, night-shift compliance lags at 78 percent due to delayed IV stock restocking. Decision needed: I recommend approving pre-stocked night-shift sepsis grab-boxes on 3 wards by Monday.',
      turn2:
        'I traced night-shift delays directly to 12 minutes spent fetching first-dose antibiotics from central stores. Approving £900 for pre-stocked ward grab-boxes — audited daily by pharmacy — lets me close the 14 percent night gap within 3 weeks while sustaining zero medication safety incidents.',
    },
    global_remote_ops: {
      title: 'Remote SaaS · Minto Async Executive Operations Digest',
      name: 'Sofia Alvarez',
      role: 'Chief Operating Officer',
      gender: 'female',
      trigger:
        'Walk me through your weekly Operations Executive Digest — keep it structured so I can forward it straight to the board.',
      pushback:
        'Onboarding cycle time improved, but why did Tier-1 support cost per ticket tick up 4%?',
      signals: ['on track', 'three', 'decision', 'sla', 'recommend'],
      traps: ['yesterday i spent four hours', 'sorry for asking', 'whatever you think is fine'],
      turn1:
        'Bottom line: Q2 Operations is on track — enterprise onboarding dropped from 11 days to 5 days and global SLA rose to 96.4 percent across 1,200 tickets. Three headlines matter: first, mandatory CRM handoff gates cut repeat contacts by 31 percent; second, CSAT climbed from 84 percent to 92 percent; third, temporary overtime for our May product release lifted cost per ticket 4 percent. Decision needed: approve 2 self-serve billing guides to normalize ticket cost by June 15.',
      turn2:
        'The 4 percent ticket-cost uptick was strictly one-time launch-week overtime across 90 billing migration queries. Shipping the 2 guided self-serve articles by Friday deflects 60 percent of repeat billing contacts and returns unit ticket cost 6 percent below Q1 baseline by June 15.',
    },
    grad_fellowships: {
      title: 'Research Grant · Minto Sponsor Executive Milestone Update',
      name: 'Dr. Nadia Mansoor',
      role: 'Program Director · Development Grants',
      gender: 'female',
      trigger:
        'Give our grant steering committee a sharp 60-second milestone update on the Clean-Water Micro-Utility evaluation.',
      pushback:
        'Your baseline cost came in 8% below forecast — how do you recommend reallocating that £3,600 surplus?',
      signals: ['on track', 'three', 'recommend', 'budget', 'decision'],
      traps: ['yesterday morning i spent', 'sorry to ask', 'whatever you decide is fine'],
      turn1:
        'Bottom line: The Clean-Water evaluation is on track and 8 percent under budget (£3,600 surplus) ahead of Month-4 midline testing. Three milestones are complete: first, I verified 100 percent of 400 baseline water-quality tests; second, I led local technician training achieving 94 percent attendance; third, provincial ministry partners signed the data-sharing MOU. Decision needed: approve reallocating the £3,600 surplus to water-sensor durability testing by Friday.',
      turn2:
        'I recommend Option A: directing the £3,600 surplus into 60 additional solar pump-sensor audits across 4 flood-prone villages. That closes the single highest technical validity risk and gives the ministry actionable maintenance cost figures at zero extra grant spend.',
    },
  });

  const c6L3Tracks = makeC6Tracks('early_blocker_escalation', 90, {
    software_engineering: {
      title: 'Engineering · Edmondson Early Security & Timeline Risk Escalation',
      name: 'Marcus Reid',
      role: 'Principal Security Architect',
      gender: 'male',
      trigger:
        'You flagged a 10-minute urgent sync 5 days before release — what risk did you find and what have you already tested?',
      pushback:
        'Why not just hide this edge case until after launch next week and patch it quietly?',
      signals: ['flagging', 'risk', 'option', 'tested', 'recommend'],
      traps: ['mistakes were made', 'sorry to bother', 'whatever you decide is fine'],
      turn1:
        'I am flagging a high-severity OAuth session-revocation risk 5 days before launch so we can fix it safely while we still have buffer. Impact: revoked enterprise tokens can remain active for 15 minutes during password resets. I already tested a short-TTL revocation check in staging cutting exposure to under 5 seconds with only 6 ms latency overhead. I need your sign-off on Option A (ship the 1-day revocation fix Thursday) by 16:00 today.',
      turn2:
        'Shipping quietly with a known 15-minute auth-revocation gap exposes enterprise tenants to SOC-2 compliance breach and post-incident emergency rollbacks. Because I already isolated the fix and verified zero regression across 120 auth tests, taking 1 day now keeps Tuesday’s launch secure and avoids a far costlier emergency patch.',
    },
    business_consulting: {
      title: 'Consulting · Early Client Data-Integrity Blocker Escalation',
      name: 'Ananya Verma',
      role: 'Principal · Financial Advisory',
      gender: 'female',
      trigger:
        'You booked a quick escalation call 4 days before the Board Deck freeze — talk me through the risk directly.',
      pushback:
        'Can we just bury the 11% revenue discrepancy in a footnote so we do not upset the Client VP?',
      signals: ['flagging', 'risk', 'option', 'impact', 'recommend'],
      traps: ['mistakes were made', 'sorry to ask', 'whatever you think is fine'],
      turn1:
        'I am flagging an 11 percent ($1.9M) discrepancy between the client’s CRM bookings and audited ERP invoices 4 days before Board Deck freeze. Impact: using unadjusted CRM figures would overstate Year-1 EBITDA upside by 22 percent. I already reconciled 85 percent of the gap to cancelled Q4 renewals and tested two recovery paths. I need your alignment by 15:00 today to present Option A — an audited ERP baseline — on tomorrow’s Client CFO pre-read.',
      turn2:
        'Burying a $1.9M discrepancy in a footnote risks public board challenge that would damage both the Client VP and our firm’s credibility. Surfacing it privately to the VP and CFO tomorrow morning — with my clean reconciliation bridge already built — turns a potential board ambush into trusted executive partnership.',
    },
    healthcare_nhs: {
      title: 'NHS Acute Ward · Duty of Candour & Early Prescribing Near-Miss Escalation',
      name: 'Dr. Eleanor Shaw',
      role: 'Consultant Physician & Governance Lead',
      gender: 'female',
      trigger:
        'Thanks for flagging me straight away — talk me through the prescribing near-miss you caught on Bay 3.',
      pushback:
        'Since the patient did not receive the wrong dose yet, do we really need to file a Datix and pause the afternoon drug round?',
      signals: ['escalating', 'safety', 'tested', 'datix', 'recommend'],
      traps: ['mistakes were made', 'things happened', 'sorry to bother'],
      turn1:
        'I am escalating a high-risk anticoagulation prescribing near-miss on Bed 9 immediately so we prevent patient harm across the ward. Impact: two look-alike dosing templates on the new EHR defaulted to double-strength enoxaparin for renal patients. I already paused Bed 9’s chart, verified all 6 other renal charts on Bay 3 with zero wrong doses given, and alerted our ward pharmacist. I recommend logging an immediate Datix and issuing a 5-minute safety alert at 13:00 handover.',
      turn2:
        'Logging the near-miss on Datix is essential under NHS Duty of Candour and system safety because a hidden EHR template defect will hit the next night shift if left unreported. A crisp 5-minute handover alert plus an IT fix request protects every renal patient without delaying safe routine medications.',
    },
    global_remote_ops: {
      title: 'Remote Operations · Early Payroll/Billing SLA Slippage Escalation',
      name: 'Daniel Brooks',
      role: 'VP Finance & Operations',
      gender: 'male',
      trigger:
        'You flagged an Amber risk 72 hours before monthly contractor payouts — give me the headline, impact, and options.',
      pushback:
        'Why escalate 72 hours early instead of just working silently through the night to fix it yourself?',
      signals: ['flagging', 'risk', 'option', 'tested', 'recommend'],
      traps: ['mistakes were made', 'sorry to bother', 'no worries i will just do both'],
      turn1:
        'I am flagging a 72-hour early risk on Friday’s contractor payout batch affecting 48 APAC accounts ($142,000 total). Impact: a banking corridor change rejected 14 IBAN formats in our dry-run test. I already contacted the payment processor, validated corrected formats for 10 of 14 accounts, and prepared two options: Option A runs a clean primary batch Thursday and a targeted Friday wire for the remaining 4 accounts; I need Finance wire sign-off by Thursday 12:00 UTC.',
      turn2:
        'Escalating 72 hours early gives Finance calm wire approval options instead of surprising leadership with missed Friday paychecks after banking cutoffs close. Silent overnight heroics cannot override bank cutoff windows, whereas our staged Thursday/Friday split guarantees 100 percent on-time contractor payouts.',
    },
    grad_fellowships: {
      title: 'Field Research · Early Ethics & Enumerator Safety Escalation',
      name: 'Prof. Karen Wright',
      role: 'Ethics Chair & Research Supervisor',
      gender: 'female',
      trigger:
        'You flagged an urgent field governance issue in District 2 — walk me through the risk and your proposed mitigation.',
      pushback:
        'Pausing two survey villages for 48 hours might trim our sample by 18 households — is pausing truly necessary?',
      signals: ['flagging', 'risk', 'option', 'safety', 'recommend'],
      traps: ['mistakes were made', 'sorry to ask', 'whatever you think is fine'],
      turn1:
        'I am flagging an early participant-privacy risk in two District 2 villages so we protect community trust and IRB compliance immediately. Impact: local ward officials requested names alongside anonymous household energy responses during today’s pilot. I immediately halted name collection, confirmed zero personal identifiers were shared, and drafted two options: Option A pauses those 2 villages 48 hours for a clean written anonymity briefing with district leadership. I need your IRB endorsement by 16:00 today.',
      turn2:
        'Protecting respondent anonymity is a non-negotiable ethical floor; collecting compromised data invalidates both participant safety and academic publishability. Even if 18 households slip, our pre-screened backup cluster preserves 80 percent statistical power while upholding full research integrity.',
    },
  });

  const c6L4Tracks = makeC6Tracks('scope_pushback_tradeoff', 90, {
    software_engineering: {
      title: 'Engineering · Negotiating Mid-Sprint Scope Creep Without Burning Goodwill',
      name: 'Claire Dawson',
      role: 'Group Product Manager',
      gender: 'female',
      trigger:
        'Hey — Enterprise Sales just asked if we can squeeze the custom SSO migration into Friday’s sprint alongside the billing dashboard launch. Can you make both happen?',
      pushback:
        'Come on, the VP really wants both by Friday — can’t you just push a bit harder this week and fit SSO in too?',
      signals: ['if we add', 'shifts to', 'which priority', 'trade-off', 'option'],
      traps: ['no worries i will just do both', 'i will work all weekend to squeeze', 'sorry to ask'],
      turn1:
        'I want to help Enterprise Sales land that deal, and to protect quality I want to lay out the exact sprint capacity trade-off transparently. Right now billing dashboard launch consumes 100 percent of our remaining 16 engineering hours through Friday. If we add custom SSO (14 hours including security testing) this week, billing dashboard launch shifts to next Wednesday. Between those two, which priority wins for Friday — Option A shipping billing on Friday and SSO next Wednesday, or Option B swapping SSO in now?',
      turn2:
        'Rushing unreviewed SSO auth code over exhausted nights risks a production login outage that would hurt both Enterprise Sales and existing customers. Instead, I can deliver a crisp Option C: ship the billing dashboard Friday and hand Sales a tested SSO staging demo by Monday 14:00 with full production launch Wednesday — how does that fit the prospect’s signing timeline?',
    },
    business_consulting: {
      title: 'Consulting · Pushing Back on Unscoped Client Slide-Deck Expansion',
      name: 'Jonathan Pierce',
      role: 'Client VP of Operations',
      gender: 'male',
      trigger:
        'Before Thursday’s Steering Committee, could your team also run a full 5-year competitor warehouse benchmark across 8 countries on top of the pricing model?',
      pushback:
        'We are paying top fees — surely your team can squeeze an 8-country warehouse benchmark into Thursday’s deck as well?',
      signals: ['if we add', 'shifts to', 'option', 'priority', 'recommend'],
      traps: ['no worries i will just do both', 'whatever you think is fine', 'sorry for asking'],
      turn1:
        'That 8-country warehouse benchmark is a sharp strategic question, and I want to make sure Thursday’s Steering Committee gets board-grade rigor rather than thin estimates. Completing our validated pricing model takes 100 percent of analyst capacity through Wednesday evening. If we add a full 8-country benchmark right now, pricing sensitivity verification shifts to next Tuesday. I propose two clean options: Option A delivers bulletproof pricing Thursday and launches the benchmark as Sprint 2 Monday, or Option B includes a focused 2-country directional snapshot Thursday.',
      turn2:
        'Because you are investing for executive-ready accuracy, I never want to put unverified 8-country numbers in front of your Board. Delivering bulletproof pricing plus a verified 2-country directional snapshot Thursday gives your directors immediate answers now, while locking full 8-country rigor for next week — which option serves Thursday’s board agenda best?',
    },
    healthcare_nhs: {
      title: 'NHS Clinical Lead · Pushing Back Safely on Unsafe Clinic Overbooking',
      name: 'Simon Carter',
      role: 'Outpatient Service Manager',
      gender: 'male',
      trigger:
        'Our waiting-list target is under pressure this Friday — can we squeeze 6 extra complex new referrals into your afternoon clinic without extending hours?',
      pushback:
        'Other specialties occasionally double-book slots when targets tighten — can’t we just shorten each review to 7 minutes this once?',
      signals: ['safety', 'if we add', 'option', 'priority', 'trade-off'],
      traps: ['no worries i will just do both', 'whatever you decide is fine', 'sorry to bother'],
      turn1:
        'I share the goal of clearing waiting-list pressure, and to protect safe prescribing I need to flag the clinical capacity trade-off openly. Each complex referral requires 20 minutes for safe history, medication reconciliation, and red-flag exclusion; adding 6 extra patients without time cuts consultations to 7 minutes, raising clinical error risk. I propose two safe options: Option A triages the 2 highest-risk urgent referrals into protected slots today while moving 4 routine reviews to next Tuesday’s pharmacist clinic, or Option B opens a funded 2-hour Saturday session.',
      turn2:
        'Shortening complex reviews to 7 minutes compromises GMC/NMC safety standards and drives avoidable A&E bounce-backs that worsen Trust targets next week. Taking the 2 urgent referrals safely today and booking the other 4 into Tuesday’s nurse/pharmacist list protects patients and clears all 6 within 4 working days — shall we confirm those 2 urgent notes now?',
    },
    global_remote_ops: {
      title: 'Remote Ops · Negotiating Ad-Hoc Executive Report Requests Mid-Migration',
      name: 'Rachel Kim',
      role: 'VP of Customer Growth',
      gender: 'female',
      trigger:
        'Can you build a custom 12-month cohort dashboard by tomorrow morning while still completing the CRM migration cutover tonight?',
      pushback:
        'I just need rough numbers for my 9 AM call — can’t you quickly pull the whole 12-month build overnight?',
      signals: ['if we add', 'shifts to', 'option', 'priority', '09:00'],
      traps: ['i will work all weekend to squeeze', 'no worries i will just do both', 'sorry to ask'],
      turn1:
        'I want your 09:00 call to land strongly, and I want to be transparent on our exact trade-off tonight. The CRM cutover requires 100 percent focus through 22:00 UTC to avoid breaking 1,400 live customer workflows. If we add a full 12-month custom dashboard build tonight, cutover verification shifts 24 hours. I propose Option A: I send you a crisp 3-metric executive snapshot from verified Q1–Q2 exports by 08:30 AM for your call, then deliver the full interactive 12-month dashboard Thursday 14:00.',
      turn2:
        'That Option A 3-metric snapshot gives you verified retention, expansion, and churn numbers cleanly for 09:00 without risking a broken CRM cutover overnight. Which 3 exact cohort metrics matter most for your call so I pull them cleanly before signing off?',
    },
    grad_fellowships: {
      title: 'Policy Fellow · Negotiating Expanded Scope With a Research Partner NGO',
      name: 'Tariq Mahmood',
      role: 'Partner NGO Country Director',
      gender: 'male',
      trigger:
        'Since your enumerators are already visiting 4 districts, can you add 40 extra survey questions on microfinance and health insurance to the questionnaire?',
      pushback:
        'It is just 40 quick questions — surely respondents won’t mind an extra 35 minutes?',
      signals: ['if we add', 'trade-off', 'option', 'quality', 'priority'],
      traps: ['whatever you decide is fine', 'no worries i will just do both', 'sorry for asking'],
      turn1:
        'I value the NGO partnership and see why microfinance data matters, yet adding 40 questions pushes household interviews from 25 minutes to 60 minutes. Field pilots prove interviews over 35 minutes spike respondent fatigue and incomplete drop-offs by 30 percent, compromising the core energy evaluation. I propose two clear options: Option A adds 5 high-signal microfinance screening questions now while keeping interviews under 30 minutes, or Option B runs a dedicated follow-up phone module next month.',
      turn2:
        'Protecting a 30-minute cap preserves clean, publishable data that both the university and your donors can actually rely on. Picking your top 5 microfinance questions today lets me capture immediate insight without triggering 30 percent survey attrition — which 5 questions carry highest priority for your next grant?',
    },
  });

  const c6L5Tracks = makeC6Tracks('critical_feedback_response', 90, {
    software_engineering: {
      title: 'Engineering · Receiving Blunt Staff-Level Code Review Feedback Calmly',
      name: 'Vikram Kulkarni',
      role: 'Staff Infrastructure Engineer',
      gender: 'male',
      trigger:
        'Honestly, this PR mixes schema migration with API formatting, lacks rollback safety, and is way too risky to merge as written.',
      pushback:
        'You seem calm about it, but we already missed yesterday’s code freeze — what exact change guarantees this won’t repeat next sprint?',
      signals: ['good catch', 'split', 'rollback', 'by', 'action'],
      traps: ['respected sir', 'please forgive me', 'mistakes were made'],
      turn1:
        'Good catch, Vikram — separating schema migration from API refactors is completely fair, and I appreciate you flagging the rollback gap before production. First, my action plan splits this into two small PRs: an additive backward-compatible migration PR with an explicit rollback script, and a clean API PR behind a feature flag. Second, to make sure I cover your main concern, is there any specific lock-timeout threshold you want enforced on the migration?',
      turn2:
        'I own missing yesterday’s freeze by bundling too much into one diff. I will have both clean PRs ready for re-review by 15:00 today (within 3 hours), and going forward I have added a pre-PR 300-line split and rollback-script check cutting review scope by 60 percent with 0 percent downtime risk.',
    },
    business_consulting: {
      title: 'Consulting · Receiving Direct Partner Critique on a Client Slide Deck',
      name: 'Sarah Thornton',
      role: 'Managing Director · Strategy',
      gender: 'female',
      trigger:
        'These first six slides bury our recommendation, carry way too much raw table clutter, and would lose the CEO in two minutes.',
      pushback:
        'We present in 5 hours — how do you guarantee the revised storyline lands cleanly without needing another full rewrite?',
      signals: ['helpful', 'action', 'by', 'headline', 'option'],
      traps: ['sorry to bother', 'mistakes were made', 'whatever you think is fine'],
      turn1:
        'That is sharp, helpful feedback, Sarah — the current opening definitely buries the headline under raw tables. First, I will cut Slides 1–3 into a single Answer-First Executive Summary with 3 action titles stating the $3.2M margin recommendation directly, moving detailed tables into the Appendix. Second, before I rebuild, do you want Slide 2 anchored on payback speed or operational risk first?',
      turn2:
        'To guarantee zero wasted rework before our 5-hour deadline, I will send you a 5-bullet storyboard of every revised action title in 25 minutes for a 2-minute sanity check, then deliver the polished deck 90 minutes before the CEO meeting.',
    },
    healthcare_nhs: {
      title: 'NHS Clinical Supervision · Receiving Direct Consultant Feedback on Handover',
      name: 'Dr. Richard Cole',
      role: 'Consultant Acute Physician',
      gender: 'male',
      trigger:
        'Your morning handover on Bed 12 jumped around chronologically and missed stating the patient’s escalation ceiling upfront — that slows safe ward decisions.',
      pushback:
        'Night shifts are busy for everyone — what concrete habit ensures your next handover stays structured under fatigue?',
      signals: ['appreciate', 'sbar', 'action', 'next', 'checklist'],
      traps: ['respected sir', 'mistakes were made', 'please forgive me'],
      turn1:
        'I appreciate that direct feedback, Dr. Cole — jumping chronologically and burying the escalation ceiling made the handover harder to act on safely. First, I will immediately update Bed 12’s SBAR summary and confirm the documented resuscitation/escalation plan with the registrar within 15 minutes. Second, would you like escalation ceilings stated right after Patient Identity in Sentence 1 on our ward round?',
      turn2:
        'Fatigue is never an excuse for unclear safety handovers. Before my next night handover, I will pre-populate a 4-line SBAR card for every unwell patient at 07:30 — leading explicitly with Situation, NEWS2 score, escalation ceiling, and clear action needed — and ask a senior colleague for a 2-minute spot check this Friday.',
    },
    global_remote_ops: {
      title: 'Remote Ops · Receiving Sharp Peer Feedback on Async Slack Escalations',
      name: 'Emma Johansson',
      role: 'Lead Customer Operations Manager',
      gender: 'female',
      trigger:
        'Your last three escalation messages dropped raw log walls into #ops-urgent without naming an owner or deadline, so nobody knew who should act.',
      pushback:
        'Good acknowledgment — how do we make sure tonight’s EMEA-to-AMER handoff actually feels cleaner?',
      signals: ['fair point', 'bluf', 'owner', 'deadline', 'action'],
      traps: ['sorry for the trouble', 'mistakes were made', 'whatever you decide is fine'],
      turn1:
        'Fair point, Emma — posting unformatted log dumps without an explicit owner or deadline created unnecessary confusion in #ops-urgent. First, I will switch immediately to a 4-line BLUF format: Status/Impact headline, 1-sentence root cause, explicit tagged owner, and UTC deadline — attaching raw logs in a thread reply. Second, are there any other fields EMEA leads need in line 1?',
      turn2:
        'I will use that 4-line BLUF template on tonight’s 18:00 UTC EMEA-to-AMER handoff and pin the format in our team runbook. Ping me right after tonight’s shift if anything is still noisy so I tighten it immediately.',
    },
    grad_fellowships: {
      title: 'Graduate Seminar · Receiving Tough Advisor Critique on Draft Methodology',
      name: 'Prof. Alistair Finch',
      role: 'Dissertation Supervisor',
      gender: 'male',
      trigger:
        'Chapter 3 overclaims causality from observational survey data and ignores obvious selection bias — this will not pass peer review as written.',
      pushback:
        'That is a strong pivot — what concrete revision milestone can you put on my desk by next Friday?',
      signals: ['fair point', 'selection bias', 'action', 'friday', 'propose'],
      traps: ['respected sir', 'please forgive me', 'mistakes were made'],
      turn1:
        'Fair point, Professor Finch — claiming strict causality from observational data without addressing selection bias overreaches what our sample supports. First, I will reframe our estimates transparently as robust conditional associations and add propensity-score matching plus an explicit limitations subsection. Second, would you recommend prioritizing an instrumental-variable sensitivity test or a matched comparison group first?',
      turn2:
        'By next Friday at 14:00, I will submit a tracked 4-page revision of Chapter 3 containing toned-down causal claims, the propensity-score balance table, and a 1-page sensitivity appendix addressing selection bias directly.',
    },
  });

  const c6L6Tracks = makeC6Tracks('cross_functional_disagreement', 90, {
    software_engineering: {
      title: 'Engineering · Disagreeing With a Senior Architect Using Latency Data',
      name: 'Greg Holloway',
      role: 'Principal Platform Architect',
      gender: 'male',
      trigger:
        'I want every team to migrate all internal read APIs onto a single centralized GraphQL gateway next month for uniformity.',
      pushback:
        'Standardization reduces long-term maintenance — why are you resisting a cleaner company-wide architecture?',
      signals: ['agree', 'data', 'latency', 'option', 'pilot'],
      traps: ['respected sir', 'whatever you decide is fine', 'sorry for asking'],
      turn1:
        'I agree with your goal of eliminating fragmented internal schemas, Greg, and I want to flag one performance data point before we mandate a single centralized gateway for real-time telemetry. Our load traces show the telemetry service handles 18,000 RPS where an extra GraphQL serialization hop adds 42 ms p99 — breaching our 50 ms fraud-scoring SLA. I propose Option B: migrate standard CRUD services onto GraphQL next month while keeping high-throughput fraud scoring on direct gRPC with shared protobuf contracts.',
      turn2:
        'I am fully behind standardization where it accelerates teams — my pushback is strictly anchored in protecting the 50 ms fraud SLA that guards $2M in monthly chargeback risk. Running a 1-week benchmark on a single non-critical service proves gateway overhead objectively while keeping fraud scoring safe — shall we review those numbers together next Wednesday?',
    },
    business_consulting: {
      title: 'Strategy · Disagreeing With a Senior Director on Market-Entry Pricing',
      name: 'Oliver Vance',
      role: 'Commercial Director',
      gender: 'male',
      trigger:
        'Let us enter the UAE market 30% below incumbent pricing to buy market share rapidly in Q1.',
      pushback:
        'Growth requires bold moves — why be overly cautious when competitors are slow?',
      signals: ['aligned', 'data', 'margin', 'option', 'pilot'],
      traps: ['whatever you think is fine', 'sorry to ask', 'respected sir'],
      turn1:
        'I am aligned on capturing aggressive Q1 share in the UAE, Oliver, and looking at two data points I recommend a sharper entry structure than a blanket 30 percent price cut. First, buyer interviews show 68 percent of UAE enterprise buyers associate steep discounting with lower reliability; second, 30 percent cuts trigger an incumbent price war eroding category margin by $1.8M. I propose Option B: enter within 10 percent of list price while offering a risk-free 60-day implementation guarantee to win fast without destroying brand positioning.',
      turn2:
        'Winning enterprise share boldly works best by winning profitable sticky accounts rather than discount-hunters who churn at renewal. I recommend testing the 60-day implementation guarantee across the first 20 UAE prospects over 4 weeks — if conversion trails 25 percent, I will bring exact win-loss data to adjust pricing surgically.',
    },
    healthcare_nhs: {
      title: 'NHS Multidisciplinary Team · Disagreeing Constructively on Early Discharge',
      name: 'Dr. Keith Walsh',
      role: 'Surgical Registrar',
      gender: 'male',
      trigger:
        'The surgical bed manager needs beds urgently — Mrs. Khan’s wound looks clean, so let us discharge her home this afternoon.',
      pushback:
        'Beds are genuinely tight across the Trust today — why hold a medically clean wound overnight?',
      signals: ['understand', 'safety', 'data', 'option', 'review'],
      traps: ['respected sir', 'whatever you decide is fine', 'sorry to bother'],
      turn1:
        'I understand the severe bed pressure today, Dr. Walsh, and I agree her surgical wound is clean — yet looking at her full observations I have a patient-safety concern about discharging her home unsupervised right now. Her morning postural blood pressure dropped 28 mmHg with mild dizziness, and her daughter cannot arrange home support until tomorrow at 10:00, creating a high fall and 48-hour readmission risk. I propose Option B: repeating postural observations after IV/oral hydration at 16:00 and coordinating Occupational Therapy clearance for a safe 10:00 discharge tomorrow.',
      turn2:
        'Preventing a hip-fracture fall or emergency readmission protects both Mrs. Khan and Trust bed capacity over the next fortnight. If her 16:00 postural drop resolves below 15 mmHg and her family confirms safe pickup, we can still discharge cleanly this evening — can we review the 16:00 obs together?',
    },
    global_remote_ops: {
      title: 'Remote SaaS · Disagreeing With Sales Leadership on Unvetted Custom SLAs',
      name: 'Derek Stone',
      role: 'VP of Enterprise Sales',
      gender: 'male',
      trigger:
        'To close this $180k deal by Friday, I promised the buyer a custom 10-minute 24/7 phone SLA across all ticket severities.',
      pushback:
        'It is a $180k logo — Operations should back Sales to close big enterprise wins.',
      signals: ['excited', 'data', 'sla', 'option', 'trade-off'],
      traps: ['whatever you decide is fine', 'no worries i will just do both', 'sorry to ask'],
      turn1:
        'I am excited to help close this $180k logo Friday, Derek, and looking at our staffing telemetry I want to flag a contract-penalty risk before signature. Promising a 10-minute 24/7 phone SLA on low-severity questions requires $240k in dedicated overnight coverage — turning a $180k deal net-negative and exposing us to monthly SLA credit penalties. I propose Option B: grant the 10-minute 24/7 phone SLA strictly on P1 production outages, paired with a 4-hour SLA on P2/P3 tickets.',
      turn2:
        'Operations wants every enterprise win to stay profitable and retain at 100 percent. Option B gives the buyer rock-solid 10-minute executive coverage on mission-critical outages — which solves their real reliability fear — while protecting deal gross margin above 72 percent. Shall I join a 10-minute call with their CTO today to frame that tier cleanly?',
    },
    grad_fellowships: {
      title: 'Policy Coalition · Disagreeing Diplomatically With a Senior Ministry Director',
      name: 'Director Kamran Qureshi',
      role: 'Provincial Policy Director',
      gender: 'male',
      trigger:
        'We should announce mandatory digital tax filing for every rural shopkeeper within 30 days to show immediate reform momentum.',
      pushback:
        'Gradual pilots take too long — the public wants decisive province-wide mandates now.',
      signals: ['aligned', 'data', 'option', 'pilot', 'compliance'],
      traps: ['respected sir', 'whatever you think is fine', 'sorry for asking'],
      turn1:
        'I am fully aligned on building decisive digital tax momentum, Director, and field data from 300 rural merchants highlights one compliance bottleneck worth anticipating. Over 60 percent of rural shopkeepers lack Urdu-interface familiarity, so an unassisted 30-day mandate risks a 70 percent non-compliance backlash that stalls reform politically. I propose Option B: announce the landmark policy today with a 60-day assisted onboarding window across 3 high-volume market hubs first, showcasing early 85 percent voluntary adoption before full enforcement.',
      turn2:
        'Sequencing 60-day assisted hubs actually accelerates real revenue collection because early success stories remove political resistance across neighboring districts. Pairing your announcement with visible Urdu help-desks delivers immediate public momentum plus durable compliance — would launching the first 3 district hubs next Monday fit your press calendar?',
    },
  });

  const c6L7Tracks = makeC6Tracks('salary_offer_negotiation', 90, {
    software_engineering: {
      title: 'Tech Offer · Counter-Anchoring Base, Equity & Sign-On Without Folding',
      name: 'Elena Vance',
      role: 'Senior Technical Recruiter · Global SaaS',
      gender: 'female',
      trigger:
        'We are thrilled to extend the Senior Backend Engineer offer at $115,000 base plus 0.05% equity. Our Q2 budget is tight — can you sign by tomorrow at 5 PM?',
      pushback:
        'Honestly $115,000 is already near the top of our initial band and budget is tight this quarter — if we cannot move base much, would you accept as-is?',
      signals: ['excited', 'benchmark', 'range', 'sign-on', 'how close'],
      traps: ['whatever you think is fair', 'budget is tight so i accept', 'sorry for asking', 'respected sir'],
      turn1:
        'Thank you, Elena — I am genuinely excited to join the payments team and build out the low-latency architecture we discussed. Based on my 5 years of production distributed-systems ownership, the impact scope of leading the checkout refactor, and current market benchmarks for this level ($128,000 to $136,000 base), I was targeting $132,000 base. Given the value I can deliver in Quarter 1, how close can we get to $132,000?',
      turn2:
        'I appreciate your transparency on base-band constraints. If base flexibility caps around $124,000, I am open to bridging the gap creatively through total compensation — for example, a $12,000 sign-on bonus, an equity uplift to 0.08 percent, or a written 6-month performance review tied to launch milestones. Could we explore that package and take until Thursday afternoon so I review the updated offer carefully?',
    },
    business_consulting: {
      title: 'Consulting Offer · Counter-Anchoring Total Comp & Relocation Package',
      name: 'Claire Bennett',
      role: 'Experienced-Hire Recruiting Lead',
      gender: 'female',
      trigger:
        'Congratulations! We are offering £76,000 base with a £4,000 signing bonus for the Senior Associate role. Most hires sign within 48 hours.',
      pushback:
        'Base bands for Senior Associate cohorts are standardized — can you accept the standard £76,000 package today?',
      signals: ['excited', 'benchmark', 'sign-on', 'range', 'how close'],
      traps: ['whatever you decide is fine', 'sorry for asking', 'any amount is fine'],
      turn1:
        'Thank you, Claire — I am very excited about joining the Retail Strategy practice and partnering with Catherine’s team. Based on my prior post-merger pricing impact ($3.6M locked savings), advanced analytics track record, and London market benchmarks for experienced Senior Associates (£82,000 to £88,000), I was targeting £84,000 base. How close can we get toward £84,000 given my immediate project-ready scope?',
      turn2:
        'I completely respect cohort base parity. Where base is standardized at £76,000, experienced hires often bridge total Year-1 compensation via an increased £10,000 signing bonus, a £4,000 relocation allowance, or an accelerated 6-month promotion review track. Could you check what flexibility exists on those levers so I can review and sign confidently by Thursday?',
    },
    healthcare_nhs: {
      title: 'NHS Trust Offer · Negotiating Pay-Point Recognition & Study-Leave Budget',
      name: 'Amanda Reid',
      role: 'NHS Medical Staffing Lead',
      gender: 'female',
      trigger:
        'We are pleased to offer you the Specialty Doctor / Band 6 post starting at the entry pay nodal point. Please confirm acceptance so HR can issue the contract.',
      pushback:
        'HR normally places international clinicians at the entry nodal point by default — is there really a case to adjust pay step or relocation?',
      signals: ['excited', 'experience', 'pay step', 'relocation', 'review'],
      traps: ['respected sir', 'whatever you think is fair', 'sorry to ask'],
      turn1:
        'Thank you, Amanda — I am genuinely excited to join the Acute Medicine team and contribute to the Trust’s discharge and sepsis initiatives. Under NHS Terms and Conditions, prior equivalent clinical experience can be credited toward pay-step progression; given my 4 years of verified acute-medicine experience and completed audit portfolio, I would like HR to review placement at Nodal Point 2 alongside the Trust’s £4,000 relocation reimbursement and £1,000 annual study-leave allocation.',
      turn2:
        'I understand entry placement is HR’s default before verification. I have prepared verified service-certificate letters and consultant references documenting all 48 months of equivalent acute clinical practice — if I email that evidence packet today by 16:00, could Medical Staffing confirm both the pay-step reassessment and relocation eligibility before I sign Friday?',
    },
    global_remote_ops: {
      title: 'Remote Global Role · Negotiating USD Base, Home-Office Stipend & Review',
      name: 'Jason Miller',
      role: 'Head of People · Distributed SaaS',
      gender: 'male',
      trigger:
        'We loved your panel loop and are offering $62,000 USD remote base for the Global Operations Manager role. Let us know if you can sign tomorrow.',
      pushback:
        'We adjust pay slightly for regional location — $62,000 is already strong locally, so why ask for $72,000?',
      signals: ['excited', 'impact', 'range', 'stipend', 'how close'],
      traps: ['whatever you decide is fine', 'budget is tight so i accept', 'sorry for asking'],
      turn1:
        'Thank you, Jason — I am thrilled about scaling your EMEA and APAC SLA engine with Hannah. Anchoring strictly on the global business value of the role — cutting enterprise onboarding from 11 days to 5 days and protecting $1.1M in renewal SLA — market benchmarks for global remote Ops Managers at this scope sit between $68,000 and $75,000. Based on the revenue and retention scope I am owning across three timezones, how close can we get to $72,000?',
      turn2:
        'I appreciate your regional pay philosophy, and I am eager to make this partnership work long-term. If base moves to $67,000, could we pair that with a $2,500 home-office/connectivity stipend, a $3,000 performance bonus tied to holding global SLA above 95 percent, and a written 6-month compensation review? That total package lets me sign enthusiastically by Thursday.',
    },
    grad_fellowships: {
      title: 'Graduate Offer · Negotiating Research Assistantship & Funding Top-Up',
      name: 'Dr. Rebecca Stone',
      role: 'Graduate Admissions & Funding Director',
      gender: 'female',
      trigger:
        'Congratulations on admission to the MSc Public Policy program with a 50% tuition scholarship. Please submit your enrollment deposit by Friday.',
      pushback:
        'Our merit scholarship pool is nearly committed for this cycle — are there any other realistic funding paths you have in mind?',
      signals: ['excited', 'research', 'stipend', 'review', 'option'],
      traps: ['respected sir', 'sorry for asking', 'whatever you decide is fine'],
      turn1:
        'Thank you, Dr. Stone — this program and Professor Finch’s GovTech Lab are my clear first choice. Because I also hold a competing 75 percent funding offer and need to bridge £9,500 in tuition and living costs to enroll cleanly, I wanted to ask whether the committee could review a merit top-up or pair my admission with a paid 10-hour-per-week Research Assistantship.',
      turn2:
        'I appreciate how tight the merit pool is late in the cycle. Given my quantitative Stata/Python fieldwork experience across 400 households, I can add immediate value to the Energy Policy Lab from Week 1 — could you connect me with the lab coordinator this week to explore a £6,000 Research Assistantship or Teaching Fellowship stipend alongside a 5-day deposit extension?',
    },
  });

  const c6L8Tracks = makeC6Tracks('minto_executive_update', 90, {
    software_engineering: {
      title: 'First 90 Days · Running a Proactive Promotion-Case Manager 1-on-1',
      name: 'Maya Patel',
      role: 'Engineering Manager',
      gender: 'female',
      trigger:
        'You have hit Day 90 — walk me through your self-review headline and what scope you want to own for promotion readiness over the next two quarters.',
      pushback:
        'Your delivery is strong, but Staff promotion requires cross-team architectural influence — what concrete scope gap should we target next?',
      signals: ['impact', 'three', 'milestone', 'recommend', 'promotion'],
      traps: ['we all worked together', 'sorry to ask', 'whatever you think is fine'],
      turn1:
        'Bottom line: In my first 90 days I exceeded core Senior Engineer milestones across three measurable outcomes. First, I cut checkout p99 latency from 4.1 seconds to 0.7 seconds across 40,000 daily orders; second, I eliminated 100 percent of duplicate webhook charges; third, I mentored two mid-level engineers through zero-incident releases. For Quarters 3 and 4, I propose owning the cross-team Auth Gateway RFC to build clear Staff-level scope.',
      turn2:
        'That cross-team influence bar is crystal clear. I propose two concrete milestones for our written Q3 growth plan: first, authoring and winning sign-off on the 3-squad Auth Gateway RFC by August 15; second, leading two company-wide postmortem architecture reviews — can we align on those exact criteria as our benchmark for Q4 promotion calibration?',
    },
    business_consulting: {
      title: 'First 90 Days · Upward Manager Check-In & Engagement Visibility',
      name: 'Lucas Meyer',
      role: 'Engagement Manager',
      gender: 'male',
      trigger:
        'Let us use our Day-90 feedback check-in — give me your impact summary and where you want to stretch on the next module.',
      pushback:
        'Your quantitative modeling is top quartile, yet Manager-track readiness requires owning client CFO meetings independently — how do we build that over the next 6 weeks?',
      signals: ['impact', 'three', 'milestone', 'propose', 'review'],
      traps: ['we did okay', 'sorry to bother', 'whatever you decide is fine'],
      turn1:
        'Bottom line: Across my first 90 days I delivered three high-impact workstream wins directly tied to client value. First, I built the pricing elasticity model unlocking $2.4M in verified EBITDA upside; second, I reconciled a $1.9M ERP discrepancy 4 days ahead of board freeze; third, I onboarded a new analyst cutting weekly deck prep by 6 hours. For the next 6 weeks, I propose stepping up to own the weekly Client Finance working sessions end-to-end.',
      turn2:
        'Owning CFO working sessions independently is the exact stretch I want. I propose leading next Tuesday’s 30-minute CFO pre-read with you observing, taking your 5-minute calibration debrief right after, and then running the final two steering-committee check-ins solo — does that give us clear evidence for my mid-year review?',
    },
    healthcare_nhs: {
      title: 'First 90 Days · NHS Clinical Appraisal & Leadership Portfolio Check-In',
      name: 'Dr. Eleanor Shaw',
      role: 'Educational & Clinical Supervisor',
      gender: 'female',
      trigger:
        'Welcome to your 3-month clinical appraisal — summarize your impact so far and the governance project you want signed off for progression.',
      pushback:
        'Your ward safety and communication are strong; to strengthen your Specialty progression portfolio, how will you close the full QI audit loop?',
      signals: ['impact', 'three', 'audit', 'propose', 'milestone'],
      traps: ['we all helped', 'respected sir', 'whatever you think is fine'],
      turn1:
        'Bottom line: Across my first 90 days on Acute Medicine I achieved full clinical sign-off across three measurable areas. First, I co-led our Sepsis-Six bundle audit lifting 1-hour antibiotic compliance from 64 percent to 86 percent; second, I redesigned TTO discharge templates cutting prescribing discrepancies by 14 percent; third, I earned 100 percent positive multidisciplinary 360 feedback. Next, I propose leading Cycle 2 of the discharge audit to demonstrate sustained 6-month governance impact.',
      turn2:
        'Closing the full Plan-Do-Study-Act loop is my top priority for Cycle 2. I will complete re-auditing 80 discharges by October 10, present findings at Grand Rounds on October 24, and submit the completed QI certificate for my November ARCP appraisal — could you sign off as my project sponsor this week?',
    },
    global_remote_ops: {
      title: 'First 90 Days · Remote Visibility & Senior Operations Promotion Case',
      name: 'Hannah Lindqvist',
      role: 'Director of Global Operations',
      gender: 'female',
      trigger:
        'Day 90 already! Give me your concise impact recap and what expanded regional ownership you are aiming for in H2.',
      pushback:
        'In a remote company, great execution can stay invisible to executives — how will you raise cross-functional visibility without adding meeting bloat?',
      signals: ['impact', 'three', 'propose', 'milestone', 'review'],
      traps: ['we worked hard', 'sorry for asking', 'whatever you decide is fine'],
      turn1:
        'Bottom line: In my first 90 days I delivered three measurable global operations improvements. First, I designed mandatory CRM handoff gates cutting enterprise onboarding from 11 days to 5 days; second, I lifted global SLA from 84 percent to 96.4 percent across 1,200 tickets; third, I automated billing triage saving 35 specialist hours weekly. For H2, I propose taking end-to-end ownership of APAC-EMEA capacity forecasting toward Senior Manager scope.',
      turn2:
        'To build crisp async visibility without adding meetings, I propose publishing a 5-line Minto Weekly Ops Scorecard in #exec-updates every Friday and leading the Q3 cross-functional SLA review with Sales and Engineering. Let us review those two deliverables at our Day-180 calibration to confirm Senior Manager readiness.',
    },
    grad_fellowships: {
      title: 'First 90 Days · Fellowship Leadership & Research Co-Authorship 1-on-1',
      name: 'Prof. David Morales',
      role: 'Faculty Advisor & Lab Chair',
      gender: 'male',
      trigger:
        'You have finished Term 1 — summarize your empirical progress and what leadership role you want in the lab during Term 2.',
      pushback:
        'Co-authorship requires owning both the econometric appendix and stakeholder policy brief — can you commit cleanly alongside coursework?',
      signals: ['impact', 'three', 'propose', 'milestone', 'deadline'],
      traps: ['we all contributed', 'respected sir', 'whatever you decide is fine'],
      turn1:
        'Bottom line: In Term 1 I completed three core research milestones ahead of schedule. First, I cleaned and validated all 400 baseline water-utility surveys with 98 percent accuracy; second, I wrote the automated Stata/Python replication package cutting weekly checks by 70 percent; third, I coordinated the provincial ministry data-sharing MOU. For Term 2, I propose stepping up as lead student co-author on the policy working paper.',
      turn2:
        'I have mapped my Term-2 course load cleanly and reserved 12 focused hours weekly for the lab. I can deliver the verified econometric appendix by March 10 and the 4-page ministry policy brief by March 28 — if I hit both dates at publication quality, can we lock second-author credit and conference presentation support?',
    },
  });

  return [
    {
      lessonId: 'c6-l1',
      genre: 'bluf_daily_standup_75s',
      hiringContextLabel: 'First-90-Days Remote Agile Standups',
      frameworkLabel: 'BLUF Status Colour -> Win -> Blocker -> Decision Ask (<= 75s)',
      timeBudgetLabel: '34 min · 75s Hard Timebox',
      briefingAudioScript:
        'On distributed global teams, daily standups are not chronological diaries of what you clicked yesterday. Lead Sentence 1 with Status Colour (Green, Amber, or Red), state 1 concrete win, name 1 active blocker with what you already tested, and end with an explicit unblock ask inside 75 seconds.',
      leanNoTrap:
        'Reciting a 2-minute chronological diary ("Yesterday morning I opened Jira, read logs for four hours...") while burying a launch-threatening blocker at the very end.',
      barRaiserShift:
        'Open with "Status is Amber — 80% complete with one blocker threatening Friday", name what you already tested, and close with one clear owner + timestamp under 75 seconds.',
      urduBriefingGloss:
        'روزانہ کی اسٹینڈ اپ میٹنگ میں کل کی لمبی کہانی نہ سنائیں۔ پہلے جملے میں اسٹیٹس (Green/Amber/Red) اور اصل رکاوٹ بتائیں، ۷۵ سیکنڈ کے اندر واضح حل یا مدد مانگیں۔',
      microCheck: {
        question:
          'What belongs in the first 10 seconds of a 75-second global Agile standup?',
        trapOption:
          'A chronological rundown of every meeting you attended and email you read yesterday morning.',
        shiftOption:
          'Your Bottom-Line Status Colour (Green/Amber/Red) and whether any active blocker threatens the sprint milestone.',
        explanation:
          'BLUF (Bottom Line Up Front) respects distributed teammates’ attention and surfaces risks immediately.',
      },
      contrast: {
        title: 'Yesterday-Diary Ramble vs. 75-Second BLUF Standup',
        ioPsychologyRationale:
          'Remote managers equate crisp BLUF standups with senior autonomy and high psychological safety; long diary recitations erode executive trust.',
        trapLabel: 'Low-Authority: 110s Chronological Diary (2.6 BARS)',
        trapQuote:
          'Yesterday morning I opened Jira, then I checked Slack, then I spent four hours reading webhook logs, and sorry to bother everyone, maybe we might have a small issue with keys later.',
        trapWhy:
          'Overruns 75s timebox, buries the launch blocker under trivial history, and apologizes unnecessarily.',
        modelLabel: 'High-Authority: 45s BLUF Status & Ask (4.7 BARS)',
        modelQuote:
          'Status is Amber — Stripe webhook migration is 80 percent complete with one blocker threatening Friday. I shipped idempotency tests at 140 ms latency; I am blocked on sandbox keys, already filed P1, and need DevOps escalation by 14:00 today.',
        modelWhy:
          'Leads with Status Colour, quantifies progress, shows initiative, and specifies exact owner and deadline.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Status Colour in Sentence 1, Blocker + Owner + Time in Sentence 3, finish under 75 seconds.',
        urduContrastiveNote:
          'اسٹینڈ اپ میں پہلے نتیجہ (Status) اور رکاوٹ بتائیں؛ کل کے معمولات کی تفصیل چھوڑ دیں۔',
        checkQuestion:
          'Why did the High-Authority standup mention "already filed a P1 ticket" before asking the manager to escalate?',
        checkOptions: [
          'It proves proactive first-line ownership so the escalation is crisp and actionable rather than helpless.',
          'To sound busier.',
          'To blame Partner Ops.',
        ],
        checkCorrect:
          'It proves proactive first-line ownership so the escalation is crisp and actionable rather than helpless.',
        checkExplanation:
          'Showing what you already tried before escalating signals senior resourcefulness.',
      },
      triageTitle: 'BLUF Standup Signal Triage Sprint',
      triageInstruction:
        'Classify each standup opener as Crisp BLUF Status, Chronological Diary Bloat, or Late Blocker Hiding.',
      triageCategories: [
        'Crisp BLUF Status',
        'Chronological Diary Bloat',
        'Late Blocker Hiding',
      ],
      triageItems: [
        {
          id: 'c6-l1-t1',
          contextTag: 'Payments Squad',
          candidateSnippet:
            '"Status is Amber — 80% complete with one key blocker threatening Friday; I filed P1 and need escalation by 14:00."',
          correctCategory: 'Crisp BLUF Status',
          dimensionCode: 'BLUF Clarity',
          explanation:
            'Status Colour, concrete progress, proactive action, and explicit unblock ask.',
        },
        {
          id: 'c6-l1-t2',
          contextTag: 'Remote Ops',
          candidateSnippet:
            '"So yesterday morning I woke up, checked 40 emails, attended two calls, and looked at a few dashboards..."',
          correctCategory: 'Chronological Diary Bloat',
          dimensionCode: 'Structure & Concision',
          explanation:
            'Wastes team airtime on activity logs with zero status headline.',
        },
        {
          id: 'c6-l1-t3',
          contextTag: 'Ward Huddle',
          candidateSnippet:
            '"Everything is totally fine! (Silently hoping the delayed echo scan somehow gets done before 17:00.)"',
          correctCategory: 'Late Blocker Hiding',
          dimensionCode: 'Risk Escalation',
          explanation:
            'Hiding an active blocker turns a fixable morning delay into an afternoon crisis.',
        },
        {
          id: 'c6-l1-t4',
          contextTag: 'Case Check-In',
          candidateSnippet:
            '"Status is Amber for 16:00 Partner review — Tiers 1–2 done; blocked on Tier-3 rebates and proposing Q3 proxy approval on our 10:00 call."',
          correctCategory: 'Crisp BLUF Status',
          dimensionCode: 'Executive Presence',
          explanation:
            'Combines immediate status colour with a ready-to-approve fallback option.',
        },
      ],
      studioTitle: '75-Second BLUF Daily Standup & Pushback Follow-Up Studio',
      studioInstructions:
        'Respond to the stakeholder’s standup trigger under 75 seconds leading with Status Colour + Blocker + Decision Ask, then answer their follow-up pushback cleanly.',
      targetMaxSeconds: 75,
      passBarsScore: 3.8,
      tracks: c6L1Tracks,
      recallTitle: '90-Second BLUF Standup Recall Sprint',
      recallItems: [
        {
          id: 'c6-l1-r1',
          question:
            'What happens to your C6 standup score if you open with a chronological yesterday-diary and speak for 105 seconds?',
          options: [
            'Triggers non-BLUF opening + timebox overrun (>85s), tagging EG-CAR-12 and failing the gate',
            'Earns extra thoroughness points',
            'Only matters for engineering roles',
            'No penalty if you speak softly',
          ],
          correctAnswer:
            'Triggers non-BLUF opening + timebox overrun (>85s), tagging EG-CAR-12 and failing the gate',
          errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
          explanation:
            'Daily standups must stay concise under 75 seconds with Status Colour upfront.',
        },
        {
          id: 'c6-l1-r2',
          question:
            'Which 4 beats belong in every strong BLUF standup?',
          options: [
            'Status Colour -> Concrete Progress -> Active Blocker (with action already taken) -> Explicit Owner/Time Ask',
            'Apology -> Yesterday’s hourly log -> Hope -> Goodbye',
            'Weather chat -> Detailed code walkthrough -> Question',
            'Only say "No updates"',
          ],
          correctAnswer:
            'Status Colour -> Concrete Progress -> Active Blocker (with action already taken) -> Explicit Owner/Time Ask',
          errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
          explanation:
            'This 4-beat pattern maximizes remote clarity and trust.',
        },
        {
          id: 'c6-l1-r3',
          question:
            'When a manager pushes back on whether a blocker slips the deadline, what earns executive authority?',
          options: [
            'Offering a crisp Option A (unblock on time) plus a prepared Option B fallback (canary/proxy)',
            'Saying "whatever you decide is fine"',
            'Promising impossible overnight magic',
            'Blaming another department emotionally',
          ],
          correctAnswer:
            'Offering a crisp Option A (unblock on time) plus a prepared Option B fallback (canary/proxy)',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Pre-built contingency options show senior ownership under pressure.',
        },
      ],
    },
    {
      lessonId: 'c6-l2',
      genre: 'minto_executive_update',
      hiringContextLabel: 'Spoken & Async Minto Executive Updates',
      frameworkLabel: 'Bottom Line -> 3 Scannable Pillars -> Decision Needed',
      timeBudgetLabel: '35 min · Zero-Scroll Executive Clarity',
      briefingAudioScript:
        'Whether speaking on a VP call or posting in #exec-updates, executives scan for three things in ten seconds: overall health, the three metrics that moved, and the exact decision needed with an owner and date.',
      leanNoTrap:
        'Writing a 400-word dense wall of text or speaking for two minutes without grouping facts into three scannable pillars.',
      barRaiserShift:
        'Lead with "Bottom line: [Green/Amber]...", deliver exactly three crisp numbered milestones, and close with "Decision needed: [Action] by [Day/Time]."',
      urduBriefingGloss:
        'ایگزیکٹو اپ ڈیٹ (بول کر یا Slack/Email پر) میں طویل پیراگراف نہ لکھیں۔ پہلے نتیجہ (Bottom line)، پھر تین واضح نکات، اور آخر میں مطلوبہ فیصلہ مع تاریخ لکھیں۔',
      microCheck: {
        question:
          'What makes an async Slack/Email executive status update immediately forwardable to the Board?',
        trapOption:
          'Five chronological paragraphs recounting team conversations without a headline or decision line.',
        shiftOption:
          'A Bottom-Line status sentence upfront, three quantified milestones, and one explicit Decision Needed line with owner and deadline.',
        explanation:
          'Zero-scroll Minto formatting makes your impact visible across senior leadership.',
      },
      contrast: {
        title: 'Dense Narrative Wall vs. Scannable Minto Executive Update',
        ioPsychologyRationale:
          'In distributed teams, async written and spoken clarity directly determines who gets trusted with high-visibility initiatives.',
        trapLabel: 'Low-Authority: Narrative Wall (2.8 BARS)',
        trapQuote:
          'Hi Sir, we have been working very hard on the multi-region auth project and ran many tests this week and found EU was a little slow so we are still looking into it.',
        trapWhy:
          'Honorific opener, vague progress ("a little slow"), zero metrics, zero decision ask.',
        modelLabel: 'High-Authority: Crisp Minto Executive Update (4.8 BARS)',
        modelQuote:
          'Bottom line: Q2 Multi-Region Auth is Amber for May 15 — security audit passed 100 percent while EU latency sits 35 ms above target. Three updates: audit cleared, US p99 hit 92 ms, EU tuning needs 48h load test. Decision needed: approve $1,800 staging load budget by Thursday 12:00.',
        modelWhy:
          'Executive-ready in 40 words with crystal-clear status, 3 metrics, and a concrete decision gate.',
        speakerGender: 'female',
        keyTakeawayRule:
          'Every executive update ends with "Decision needed: [Action] by [Time]" (or "FYI only — no decision needed").',
        urduContrastiveNote:
          'ہر ایگزیکٹو اپ ڈیٹ کے آخر میں واضح لکھیں کہ کیا کوئی فیصلہ درکار ہے یا یہ صرف اطلاع (FYI) کے لیے ہے۔',
        checkQuestion:
          'Why does specifying "Decision needed: approve $1,800 by Thursday 12:00" outperform "Please let me know your thoughts"?',
        checkOptions: [
          'It eliminates ambiguity, prevents multi-day async ping-pong, and signals executive ownership.',
          'It sounds rude to seniors.',
          'It avoids showing real numbers.',
        ],
        checkCorrect:
          'It eliminates ambiguity, prevents multi-day async ping-pong, and signals executive ownership.',
        checkExplanation:
          'Busy executives appreciate explicit, low-friction approval asks.',
      },
      triageTitle: 'Executive Update Triage Sprint',
      triageInstruction:
        'Classify each update snippet as Crisp Minto Update, Buried Unscannable Wall, or Vague Status Without Ask.',
      triageCategories: [
        'Crisp Minto Update',
        'Buried Unscannable Wall',
        'Vague Status Without Ask',
      ],
      triageItems: [
        {
          id: 'c6-l2-t1',
          contextTag: 'NHS Quality Board',
          candidateSnippet:
            '"Bottom line: Sepsis-Six pilot on track (64% -> 86%). Three findings: daytime 92%, lactate 14 min, night lags 78%. Decision needed: approve £900 night grab-boxes Monday."',
          correctCategory: 'Crisp Minto Update',
          dimensionCode: 'Minto Clarity',
          explanation:
            'Headline, 3 quantified points, and explicit Monday budget decision.',
        },
        {
          id: 'c6-l2-t2',
          contextTag: 'Remote Digest',
          candidateSnippet:
            '"Yesterday we met with ops and talked about tickets and things seem mostly good overall so let me know thoughts."',
          correctCategory: 'Vague Status Without Ask',
          dimensionCode: 'Executive Clarity',
          explanation:
            'Zero metrics, zero status colour, zero concrete action ask.',
        },
        {
          id: 'c6-l2-t3',
          contextTag: 'Strategy Update',
          candidateSnippet:
            '"On Monday we emailed six carriers, Tuesday three replied with PDFs, Wednesday morning we formatted spreadsheets..."',
          correctCategory: 'Buried Unscannable Wall',
          dimensionCode: 'Structure & Concision',
          explanation:
            'Chronological task diary burying the $3.6M locked savings.',
        },
        {
          id: 'c6-l2-t4',
          contextTag: 'Grant Update',
          candidateSnippet:
            '"Bottom line: Clean-Water evaluation on track and 8% under budget (£3.6k surplus). Decision needed: reallocate surplus to sensor audits by Friday."',
          correctCategory: 'Crisp Minto Update',
          dimensionCode: 'Ownership & Agency',
          explanation:
            'Crisp positive variance plus proactive reallocation proposal.',
        },
      ],
      studioTitle: 'Minto Pyramid Executive Status Update Studio',
      studioInstructions:
        'Deliver a crisp Answer-First 3-pillar executive update with an explicit Decision Needed line, then defend your variance smoothly on Turn 2.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L2Tracks,
      recallTitle: '90-Second Minto Update Recall Sprint',
      recallItems: [
        {
          id: 'c6-l2-r1',
          question:
            'What must appear in the opening 25 words of a Minto Executive Update?',
          options: [
            'Overall Status (On Track / Amber / Red) and Bottom-Line outcome',
            'A polite apology for sending an email',
            'Yesterday’s hourly schedule',
            'Background history from six months ago',
          ],
          correctAnswer:
            'Overall Status (On Track / Amber / Red) and Bottom-Line outcome',
          errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
          explanation:
            'Answer-First openings let executives absorb health instantly.',
        },
        {
          id: 'c6-l2-r2',
          question:
            'When an executive probes a single Amber variance in your update, what is the strongest Turn 2 structure?',
          options: [
            'Exact root cause in 1 sentence + tested mitigation + return-to-Green date',
            'Defensive blame on another team',
            'Promising to hide the variance next week',
            'Passive voice ("delays occurred")',
          ],
          correctAnswer:
            'Exact root cause in 1 sentence + tested mitigation + return-to-Green date',
          errorGenomeId: 'eg_car_08_passive_accountability_evasion',
          explanation:
            'Root cause + concrete recovery date converts an Amber flag into leadership confidence.',
        },
        {
          id: 'c6-l2-r3',
          question:
            'How many grouped pillars keep an executive digest cleanly scannable?',
          options: ['3 pillars', '11 ungrouped bullets', '1 long paragraph', 'Zero bullets'],
          correctAnswer: '3 pillars',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Three scannable pillars hit peak executive readability.',
        },
      ],
    },
    {
      lessonId: 'c6-l3',
      genre: 'early_blocker_escalation',
      hiringContextLabel: 'Edmondson Psychological-Safety Risk Escalation',
      frameworkLabel: 'Early Risk -> Quantified Impact -> Tested Fix -> Decision Ask',
      timeBudgetLabel: '36 min · Zero Silent Heroics',
      briefingAudioScript:
        'Amy Edmondson’s research proves high-performing teams surface bad news early rather than hiding it out of fear. Never cover up a security bug, ERP gap, or prescribing near-miss with passive voice or silent overnight heroics. Escalate early with Risk, Impact, Tested Mitigation, and your concrete Ask.',
      leanNoTrap:
        'Hiding a launch risk silently hoping to fix it alone overnight, or using passive blame ("mistakes were made, formats were rejected").',
      barRaiserShift:
        'Flag the risk days early in direct active voice ("I am flagging X while we still have buffer"), show what you already isolated, and hold firm against pressure to bury safety/compliance defects.',
      urduBriefingGloss:
        'کسی سیکیورٹی نقص، ڈیٹا فرق یا طبی غلطی کو خوف کے باعث چھپانا سب سے بڑی غلطی ہے۔ وقت سے پہلے واضح الفاظ میں خطرہ، اس کا اثر، اپنا آزمایا ہوا حل اور اگلا فیصلہ سامنے رکھیں۔',
      microCheck: {
        question:
          'Why do global engineering, consulting, and NHS leaders strongly prefer a 72-hour early escalation over silent solo heroics?',
        trapOption:
          'Because early escalation shows you cannot solve problems yourself.',
        shiftOption:
          'Because surfacing risks while schedule and approval buffers still exist prevents catastrophic launch failures, compliance breaches, or patient harm.',
        explanation:
          'Early transparent risk ownership with tested options is a hallmark of high-trust senior talent.',
      },
      contrast: {
        title: 'Passive Late Cover-Up vs. Proactive Early Risk Escalation',
        ioPsychologyRationale:
          'Psychological safety starts with framing escalations neutrally around system risk and tested fixes rather than fear or blame.',
        trapLabel: 'Low-Trust: Passive Evasion & Delay (2.3 BARS)',
        trapQuote:
          'Sorry Sir, mistakes were made in the auth module and maybe some tokens stayed active, so I was hoping to quietly patch it next week after launch.',
        trapWhy:
          'Uses passive evasion ("mistakes were made"), over-apologizes, and hides a live security exposure.',
        modelLabel: 'High-Trust: Active Early Escalation (4.8 BARS)',
        modelQuote:
          'I am flagging an OAuth session-revocation risk 5 days before launch while we still have buffer. Revoked tokens can stay active 15 minutes; I already verified a 1-day staging fix cutting exposure under 5 seconds and need sign-off by 16:00 today.',
        modelWhy:
          'Active voice, clear impact, already-tested solution, and calm deadline.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Bad news does not age well — escalate early with a tested mitigation already in hand.',
        urduContrastiveNote:
          'خطرے کی اطلاع ہمیشہ فعال جملے (active voice) میں دیں اور ساتھ ہی اپنا آزمایا ہوا حل پیش کریں؛ "mistakes were made" جیسے مبہم جملوں سے گریز کریں۔',
        checkQuestion:
          'When pushed to hide a $1.9M data discrepancy or an EHR prescribing defect, what earns Strong-Hire trust?',
        checkOptions: [
          'Holding the integrity/safety floor calmly by showing how early transparent fixing avoids far greater board or clinical harm.',
          'Agreeing quietly to hide it in a footnote.',
          'Arguing angrily and walking out.',
        ],
        checkCorrect:
          'Holding the integrity/safety floor calmly by showing how early transparent fixing avoids far greater board or clinical harm.',
        checkExplanation:
          'Calm, evidence-based courage under pressure defines senior governance.',
      },
      triageTitle: 'Early Risk Escalation Triage Sprint',
      triageInstruction:
        'Classify each escalation as Proactive Risk + Tested Fix, Passive Accountability Evasion, or Unsafe Cover-Up.',
      triageCategories: [
        'Proactive Risk + Tested Fix',
        'Passive Accountability Evasion',
        'Unsafe Cover-Up',
      ],
      triageItems: [
        {
          id: 'c6-l3-t1',
          contextTag: 'NHS Ward Safety',
          candidateSnippet:
            '"I paused Bed 9’s chart, verified all 6 renal charts on Bay 3, and am filing a Datix so the EHR double-dose template is fixed before night shift."',
          correctCategory: 'Proactive Risk + Tested Fix',
          dimensionCode: 'Duty of Candour',
          explanation:
            'Immediate clinical containment plus proactive system reporting.',
        },
        {
          id: 'c6-l3-t2',
          contextTag: 'Payroll Batch',
          candidateSnippet:
            '"Mistakes were made with the bank files and some payouts might be delayed, sorry for the trouble."',
          correctCategory: 'Passive Accountability Evasion',
          dimensionCode: 'Ownership & Agency',
          explanation:
            'Passive evasion with zero impact scope or tested mitigation.',
        },
        {
          id: 'c6-l3-t3',
          contextTag: 'Client Board Deck',
          candidateSnippet:
            '"Let us bury the $1.9M ERP discrepancy in tiny font on Slide 42 so nobody notices."',
          correctCategory: 'Unsafe Cover-Up',
          dimensionCode: 'Executive Integrity',
          explanation:
            'Concealing material discrepancies destroys institutional trust.',
        },
        {
          id: 'c6-l3-t4',
          contextTag: 'Field Ethics',
          candidateSnippet:
            '"I halted name collection immediately, verified zero identifiers left our tablets, and recommend a 48-hour anonymity briefing."',
          correctCategory: 'Proactive Risk + Tested Fix',
          dimensionCode: 'Ethical Governance',
          explanation:
            'Fast containment and principled IRB escalation.',
        },
      ],
      studioTitle: 'Early Risk & Psychological-Safety Escalation Studio',
      studioInstructions:
        'Escalate the risk early in Turn 1 (Risk -> Impact -> Tested Mitigation -> Ask), then hold your integrity/safety floor calmly on Turn 2 when pressured to bury it.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L3Tracks,
      recallTitle: '90-Second Risk Escalation Recall Sprint',
      recallItems: [
        {
          id: 'c6-l3-r1',
          question:
            'Which Error-Genome family is triggered by saying "mistakes were made" or "the deadline was missed" during an escalation?',
          options: [
            'EG-CAR-08 Passive Accountability Evasion',
            'EG-CAR-04 Hypothetical Drift',
            'EG-CAR-11 Cold-Camera Clipping',
            'EG-CAR-03 Backstory Bloat',
          ],
          correctAnswer: 'EG-CAR-08 Passive Accountability Evasion',
          errorGenomeId: 'eg_car_08_passive_accountability_evasion',
          explanation:
            'Active ownership ("I found...", "I paused...") earns immediate credibility.',
        },
        {
          id: 'c6-l3-r2',
          question:
            'What transforms an early escalation from "complaining" into executive leadership?',
          options: [
            'Arriving with the problem already bounded, a mitigation already tested, and a crisp decision ask',
            'Waiting until 1 hour before launch',
            'Escalating with zero options',
            'Apologizing five times',
          ],
          correctAnswer:
            'Arriving with the problem already bounded, a mitigation already tested, and a crisp decision ask',
          errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
          explanation:
            'Tested options make leadership decisions fast and stress-free.',
        },
        {
          id: 'c6-l3-r3',
          question:
            'In NHS clinical governance, why must a caught prescribing near-miss still be logged on Datix?',
          options: [
            'To fix the underlying system defect (e.g. EHR template) before it harms the next shift’s patients',
            'To punish individual nurses',
            'Only if harm already occurred',
            'To delay ward rounds',
          ],
          correctAnswer:
            'To fix the underlying system defect (e.g. EHR template) before it harms the next shift’s patients',
          errorGenomeId: 'eg_car_08_passive_accountability_evasion',
          explanation:
            'System-learning near-miss reporting is central to NHS safety culture.',
        },
      ],
    },
    {
      lessonId: 'c6-l4',
      genre: 'scope_pushback_tradeoff',
      hiringContextLabel: 'Negotiating Scope Creep & Saying No Gracefully',
      frameworkLabel: 'Shared Goal -> Capacity Trade-Off -> "If We Add X, Y Shifts" -> Priority Choice',
      timeBudgetLabel: '36 min · Zero Silent Over-Commitment',
      briefingAudioScript:
        'Saying "yes" to unrealistic mid-sprint requests out of politeness sets you up to miss deadlines or ship broken work. Replace blunt refusal and silent overwork with transparent priority framing: "If we add X this week, Y shifts to Wednesday — which priority wins?"',
      leanNoTrap:
        'Folding immediately ("no worries I will just do both" or "I will work all weekend to squeeze it in") and then burning out or breaking production.',
      barRaiserShift:
        'Validate the commercial or clinical goal warmly, lay out exact hour/capacity math neutrally, and hand the stakeholder a clean Option A vs. Option B priority choice.',
      urduBriefingGloss:
        'مروت یا دباؤ میں آ کر ناممکن اضافی کام کی حامی بھرنا نقصان دہ ہے۔ صاف انکار یا خاموش اوور ٹائم کے بجائے شفاف موازنہ رکھیں: "اگر ہم یہ نیا کام شامل کریں تو پہلا کام بدھ پر چلا جائے گا — آپ کسے ترجیح دیں گے؟"',
      microCheck: {
        question:
          'What is the highest-trust way to respond when a Product Manager or Director asks to squeeze a major extra deliverable into an already-full week?',
        trapOption:
          'Say "No worries, I will just work all weekend to squeeze both in" so they like you.',
        shiftOption:
          'Affirm the shared goal, show the exact capacity trade-off ("If we add X, Y shifts to Wednesday"), and ask which priority wins.',
        explanation:
          'Collaborative trade-off framing protects quality, builds mutual respect, and forces honest prioritization.',
      },
      contrast: {
        title: 'Silent Over-Commitment Folding vs. Collaborative Priority Trade-Off',
        ioPsychologyRationale:
          'Over-committing silently is a primary driver of First-90-Days trust erosion when deadlines inevitably slip.',
        trapLabel: 'Low-Authority: Silent Folding (2.4 BARS)',
        trapQuote:
          'Sorry to ask, no worries I will just do both and work all weekend to squeeze SSO into Friday’s sprint somehow.',
        trapWhy:
          'Folds immediately under pressure, invites burnout, and risks shipping unreviewed auth code.',
        modelLabel: 'High-Authority: Transparent Trade-Off Framing (4.8 BARS)',
        modelQuote:
          'I want Enterprise Sales to land that deal. Right now billing uses 100 percent of our 16 hours through Friday. If we add 14-hour SSO now, billing shifts to Wednesday — which priority wins, or would a Monday staging demo + Wednesday SSO launch fit their signing timeline?',
        modelWhy:
          'Positive, objective, math-anchored, and even offers a creative Option C bridge.',
        speakerGender: 'female',
        keyTakeawayRule:
          'Never say a blunt "No" or a suicidal "Yes" — say "Yes, if we shift Y — which priority wins?"',
        urduContrastiveNote:
          'کام سے انکار کرنے کے بجائے ترجیح (priority) کا فیصلہ اسٹیک ہولڈر کے سامنے رکھیں؛ یہ انداز پیشہ ورانہ وقار اور اعتماد دونوں بڑھاتا ہے۔',
        checkQuestion:
          'Why did offering Option C (Monday SSO staging demo + Wednesday full launch) resolve Turn 2 pushback so effectively?',
        checkOptions: [
          'It solved the Sales VP’s real commercial need (client confidence) without compromising production security or billing launch.',
          'It secretly agreed to work all weekend.',
          'It ignored Sales completely.',
        ],
        checkCorrect:
          'It solved the Sales VP’s real commercial need (client confidence) without compromising production security or billing launch.',
        checkExplanation:
          'Creative scope slicing turns zero-sum friction into win-win execution.',
      },
      triageTitle: 'Scope Pushback Triage Sprint',
      triageInstruction:
        'Classify each boundary response as Trade-Off Priority Framing, Silent Over-Commitment Fold, or Abrasive Blunt Refusal.',
      triageCategories: [
        'Trade-Off Priority Framing',
        'Silent Over-Commitment Fold',
        'Abrasive Blunt Refusal',
      ],
      triageItems: [
        {
          id: 'c6-l4-t1',
          contextTag: 'Sprint Scope Creep',
          candidateSnippet:
            '"If we add 14h SSO now, billing launch shifts to Wednesday — which priority wins, or can we ship a Monday staging demo?"',
          correctCategory: 'Trade-Off Priority Framing',
          dimensionCode: 'Scope Pushback',
          explanation:
            'Objective capacity math plus collaborative decision choice.',
        },
        {
          id: 'c6-l4-t2',
          contextTag: 'Dashboard Request',
          candidateSnippet:
            '"No worries, I will just do both overnight and work all weekend so you have everything."',
          correctCategory: 'Silent Over-Commitment Fold',
          dimensionCode: 'Boundary Holding',
          explanation:
            'Triggers EG-CAR-07 folding and threatens CRM cutover stability.',
        },
        {
          id: 'c6-l4-t3',
          contextTag: 'Client Deck Add-On',
          candidateSnippet:
            '"No, that is out of scope, read the contract, I am not doing extra work."',
          correctCategory: 'Abrasive Blunt Refusal',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Protects scope rigidly while unnecessarily burning client goodwill.',
        },
        {
          id: 'c6-l4-t4',
          contextTag: 'NHS Clinic Overbooking',
          candidateSnippet:
            '"I can safely triage the 2 urgent referrals today and place the 4 routine reviews in Tuesday’s pharmacist clinic to protect prescribing safety."',
          correctCategory: 'Trade-Off Priority Framing',
          dimensionCode: 'Clinical Safety Boundary',
          explanation:
            'Upholds patient safety while constructively solving the backlog within 4 days.',
        },
      ],
      studioTitle: 'Scope-Creep Pushback & Creative Option-Slicing Studio',
      studioInstructions:
        'Hold your capacity/safety boundary in Turn 1 using explicit "If we add X, Y shifts" framing, then resist Turn 2 urgency pressure without apologizing or folding.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L4Tracks,
      recallTitle: '90-Second Scope Pushback Recall Sprint',
      recallItems: [
        {
          id: 'c6-l4-r1',
          question:
            'Which Error-Genome family captures saying "no worries I will just do both" under unrealistic scope pressure?',
          options: [
            'EG-CAR-07 Indirect Pushback & Premature Folding',
            'EG-CAR-02 Metric Amputation',
            'EG-CAR-11 Cold-Camera Clipping',
            'EG-CAR-04 Hypothetical Drift',
          ],
          correctAnswer: 'EG-CAR-07 Indirect Pushback & Premature Folding',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Folding silently creates missed deadlines and avoidable defects.',
        },
        {
          id: 'c6-l4-r2',
          question:
            'What 3-part formula negotiates scope creep while preserving warm executive relationships?',
          options: [
            '1. Affirm shared goal -> 2. State exact capacity trade-off ("If X, then Y shifts") -> 3. Offer 2 clean options / priority question',
            '1. Apologize -> 2. Agree silently -> 3. Miss deadline',
            '1. Say "No" -> 2. End call -> 3. Ignore Slack',
            '1. Complain about workload -> 2. Ask someone else',
          ],
          correctAnswer:
            '1. Affirm shared goal -> 2. State exact capacity trade-off ("If X, then Y shifts") -> 3. Offer 2 clean options / priority question',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Shared goal + math + options keeps relationships strong and quality intact.',
        },
        {
          id: 'c6-l4-r3',
          question:
            'What is a high-leverage Turn 2 tactic when a stakeholder still insists on urgency?',
          options: [
            'Offer a lightweight Option C slice (e.g., 3-metric snapshot or staging demo) that meets their real deadline safely',
            'Fold completely and drop testing',
            'Refuse all discussion',
            'Say "whatever you decide is fine"',
          ],
          correctAnswer:
            'Offer a lightweight Option C slice (e.g., 3-metric snapshot or staging demo) that meets their real deadline safely',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Creative scoping distinguishes senior problem-solvers.',
        },
      ],
    },
    {
      lessonId: 'c6-l5',
      genre: 'critical_feedback_response',
      hiringContextLabel: 'Receiving Blunt Code, Deck & Clinical Feedback',
      frameworkLabel: 'Separate Ego From Artifact -> Clarify Specific Bar -> Concrete Fix & Safeguard',
      timeBudgetLabel: '35 min · Zero Defensiveness or Groveling',
      briefingAudioScript:
        'Flat global teams give direct, unvarnished critique on PRs, decks, and clinical handovers. Do not react with defensive excuses OR groveling apologies ("please forgive me Sir"). Separate your personal worth from the work artifact, validate the valid catch calmly, ask one clarifying question, and commit to a crisp fix plus lasting checklist habit.',
      leanNoTrap:
        'Either getting defensive ("it wasn’t my fault, nobody told me") OR collapsing into abject deference ("Respected Sir, please forgive my terrible work").',
      barRaiserShift:
        'Say "Good catch — splitting those is completely fair", ask 1 targeted alignment question, and commit to an exact revision timestamp plus personal safeguard.',
      urduBriefingGloss:
        'سخت کوڈ ریویو یا کام پر تنقید کو ذاتی حملہ نہ سمجھیں، اور نہ ہی ضرورت سے زیادہ معافی مانگیں۔ سکون سے درست نکتہ تسلیم کریں، وضاحتی سوال پوچھیں اور وقت کے ساتھ اصلاحی قدم بتائیں۔',
      microCheck: {
        question:
          'When a Staff Engineer or Managing Director gives blunt feedback ("this PR is too risky" or "these slides bury the point"), what signals peak coachability?',
        trapOption:
          'Either arguing defensively about how hard you worked OR groveling with repeated personal apologies.',
        shiftOption:
          'Validating the artifact issue calmly ("Good catch — fair point"), clarifying their priority standard, and owning an exact revision timeline + preventive habit.',
        explanation:
          'Separating ego from work artifacts accelerates trust and promotion velocity.',
      },
      contrast: {
        title: 'Groveling/Defensive Reaction vs. Calm Peer Coachability',
        ioPsychologyRationale:
          'Senior leaders watch closely how new hires absorb direct feedback in Month 1; calm, non-defensive iteration signals high ceiling.',
        trapLabel: 'Low-Poise: Groveling Apology Collapse (2.5 BARS)',
        trapQuote:
          'Respected Sir, please forgive me, mistakes were made because I was rushing, I am terribly sorry for wasting your valuable time.',
        trapWhy:
          'Triggers honorific over-deference and passive evasion while offering zero concrete revision plan.',
        modelLabel: 'High-Poise: Calm Peer Ownership & Fix (4.8 BARS)',
        modelQuote:
          'Good catch, Vikram — separating schema migration from API refactors is fair. I will split this into two small PRs with an explicit rollback script by 15:00 today, and is there a specific lock-timeout threshold you want enforced?',
        modelWhy:
          'Zero ego, peer-level composure, exact fix timestamp, and proactive clarification.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Critique of your artifact is data, not an attack on your identity.',
        urduContrastiveNote:
          'تنقید کے جواب میں دفاعی بہانے یا "معاف کر دیں سر" کے بجائے "Good catch — I will fix X by 15:00" کہیں۔',
        checkQuestion:
          'Why did the Strong-Hire Turn 2 response add a personal 300-line split checklist?',
        checkOptions: [
          'It proves systemic learning so the reviewer trusts the mistake will not recur next sprint.',
          'To add bureaucratic paperwork.',
          'To blame the reviewer.',
        ],
        checkCorrect:
          'It proves systemic learning so the reviewer trusts the mistake will not recur next sprint.',
        checkExplanation:
          'Turning feedback into a durable personal checklist closes the coaching loop permanently.',
      },
      triageTitle: 'Feedback Reception Triage Sprint',
      triageInstruction:
        'Classify each reply as Peer-Level Coachability, Groveling Over-Deference, or Defensive Blame-Shift.',
      triageCategories: [
        'Peer-Level Coachability',
        'Groveling Over-Deference',
        'Defensive Blame-Shift',
      ],
      triageItems: [
        {
          id: 'c6-l5-t1',
          contextTag: 'MD Deck Review',
          candidateSnippet:
            '"Sharp feedback, Sarah — I will pull the $3.2M headline to Slide 1 and send a 5-bullet storyboard in 25 minutes for a quick sanity check."',
          correctCategory: 'Peer-Level Coachability',
          dimensionCode: 'Coachability',
          explanation:
            'Calm acceptance, fast verification checkpoint, zero ego.',
        },
        {
          id: 'c6-l5-t2',
          contextTag: 'Clinical Handover',
          candidateSnippet:
            '"Respected Sir, please forgive me, I am so sorry for being terrible on ward round."',
          correctCategory: 'Groveling Over-Deference',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Self-deprecating deference replaces safe clinical follow-through.',
        },
        {
          id: 'c6-l5-t3',
          contextTag: 'PR Review',
          candidateSnippet:
            '"Well nobody wrote a doc telling me to split migrations, and Product kept changing specs so it isn’t my fault."',
          correctCategory: 'Defensive Blame-Shift',
          dimensionCode: 'Ownership & Agency',
          explanation:
            'Externalizing blame makes reviewers hesitant to invest coaching energy.',
        },
        {
          id: 'c6-l5-t4',
          contextTag: 'Slack Feedback',
          candidateSnippet:
            '"Fair point, Emma — I will use the 4-line BLUF owner/deadline format tonight and keep raw logs in thread replies."',
          correctCategory: 'Peer-Level Coachability',
          dimensionCode: 'Peer Parity',
          explanation:
            'Direct ownership and immediate behavior upgrade.',
        },
      ],
      studioTitle: 'Receiving Direct Critical Feedback Without Defensiveness Studio',
      studioInstructions:
        'Absorb blunt stakeholder critique in Turn 1 with calm peer parity and a clarifying question, then lock a concrete revision timeline and preventive habit in Turn 2.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L5Tracks,
      recallTitle: '90-Second Feedback Reception Recall Sprint',
      recallItems: [
        {
          id: 'c6-l5-r1',
          question:
            'What 3-step response projects highest peer-level poise during blunt critique?',
          options: [
            '1. Validate the valid catch neutrally ("Good catch / Fair point") -> 2. Ask 1 targeted standard check -> 3. Commit to exact fix time + lasting habit',
            '1. Apologize profusely -> 2. Say "Respected Sir" -> 3. Promise perfection',
            '1. Explain why it wasn’t your fault -> 2. Blame tight deadlines',
            '1. Go silent and close the call',
          ],
          correctAnswer:
            '1. Validate the valid catch neutrally ("Good catch / Fair point") -> 2. Ask 1 targeted standard check -> 3. Commit to exact fix time + lasting habit',
          errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
          explanation:
            'Neutral validation + rapid correction signals senior coachability.',
        },
        {
          id: 'c6-l5-r2',
          question:
            'Why is sending a 25-minute storyboard check before rebuilding a full deck such a high-ROI habit?',
          options: [
            'It guarantees alignment early and prevents wasting 4 hours on a second misaligned draft',
            'It slows down delivery',
            'It avoids taking ownership',
            'It hides mistakes',
          ],
          correctAnswer:
            'It guarantees alignment early and prevents wasting 4 hours on a second misaligned draft',
          errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
          explanation:
            'Tight feedback checkpoints show sharp operational maturity.',
        },
        {
          id: 'c6-l5-r3',
          question:
            'Which two Error-Genome traps commonly sabotage critical-feedback moments?',
          options: [
            'EG-CAR-06 Over-Deference/Apology Inflation and EG-CAR-08 Passive Accountability Evasion',
            'EG-CAR-11 Cold-Camera Clipping and EG-CAR-03 Backstory Bloat',
            'EG-CAR-02 Metric Amputation only',
            'EG-CAR-04 Hypothetical Drift only',
          ],
          correctAnswer:
            'EG-CAR-06 Over-Deference/Apology Inflation and EG-CAR-08 Passive Accountability Evasion',
          errorGenomeId: 'eg_car_08_passive_accountability_evasion',
          explanation:
            'Eliminating both groveling and blame-shifting unlocks peer respect.',
        },
      ],
    },
    {
      lessonId: 'c6-l6',
      genre: 'cross_functional_disagreement',
      hiringContextLabel: 'Principled Disagreement ("Have Backbone")',
      frameworkLabel: 'Acknowledge Shared Goal -> Objective Data -> Counter-Option -> Test',
      timeBudgetLabel: '36 min · Data Over Hierarchy',
      briefingAudioScript:
        'Amazon’s "Have Backbone; Disagree and Commit" and NHS multidisciplinary challenge both punish silent yes-men. When a senior architect, VP Sales, or registrar proposes a risky shortcut, never fold out of hierarchy — acknowledge the shared goal, place objective data on the table, and propose a crisp counter-option.',
      leanNoTrap:
        'Staying silent or folding immediately ("Respected Sir, whatever you decide is fine") when a senior stakeholder’s proposal violates an SLA, margin, or patient-safety floor.',
      barRaiserShift:
        'Anchor your pushback on shared mission ("I am aligned on closing this $180k deal / standardizing schemas"), let neutral data carry the objection, and offer a targeted Option B + fast validation check.',
      urduBriefingGloss:
        'کسی سینئر کی تجویز میں واضح خطرہ ہو تو محض عہدے کے لحاظ سے خاموش نہ رہیں۔ مشترکہ مقصد سے اتفاق کریں، ٹھوس اعداد و شمار سامنے رکھیں اور ایک بہتر متبادل آپشن پیش کریں۔',
      microCheck: {
        question:
          'What makes disagreeing with a VP or Senior Architect feel collaborative rather than combative?',
        trapOption:
          'Starting with "You are completely wrong" or silently agreeing even though you know the SLA will fail.',
        shiftOption:
          'Opening with the shared business/clinical goal, citing objective telemetry or safety data, and proposing a concrete Option B plus a short verification test.',
        explanation:
          'Putting shared goals and objective data between you and the senior stakeholder removes ego from the disagreement.',
      },
      contrast: {
        title: 'Hierarchical Silence/Fold vs. Data-Backed Principled Disagreement',
        ioPsychologyRationale:
          'High-performing global organizations rely on junior and mid-level specialists speaking up when objective facts expose senior blind spots.',
        trapLabel: 'Low-Authority: Hierarchical Fold (2.4 BARS)',
        trapQuote:
          'Respected Sir, you are the Principal Architect so whatever you decide is fine, we will migrate the fraud API onto GraphQL even if latency goes up.',
        trapWhy:
          'Abandons the 50 ms fraud SLA protecting $2M in chargeback risk solely to defer to rank.',
        modelLabel: 'High-Authority: Acknowledge -> Data -> Option B (4.8 BARS)',
        modelQuote:
          'I agree with standardizing internal schemas, Greg. Our load traces show an extra GraphQL hop adds 42 ms p99 on 18,000 RPS fraud scoring, breaching our 50 ms SLA. I propose Option B: migrate CRUD APIs onto GraphQL while keeping fraud scoring on direct gRPC with shared protobuf contracts.',
        modelWhy:
          'Respects the senior’s strategic intent while protecting hard latency and revenue invariants.',
        speakerGender: 'male',
        keyTakeawayRule:
          'Be soft on the person’s goal, firm on the objective data, and constructive with Option B.',
        urduContrastiveNote:
          'اختلافِ رائے کو ذاتی نہ بنائیں؛ سینئر کے مقصد کی تائید کریں اور اعداد و شمار کی بنیاد پر متبادل حل پیش کریں۔',
        checkQuestion:
          'Why did the NHS clinician anchor their pushback on Mrs. Khan’s 28 mmHg postural blood-pressure drop?',
        checkOptions: [
          'Objective vital-sign evidence turns hierarchy friction into shared patient-safety advocacy.',
          'To win an ego battle with the surgical registrar.',
          'To ignore Trust bed pressures.',
        ],
        checkCorrect:
          'Objective vital-sign evidence turns hierarchy friction into shared patient-safety advocacy.',
        checkExplanation:
          'Data removes personal friction and aligns multidisciplinary teams around safety.',
      },
      triageTitle: 'Cross-Functional Disagreement Triage Sprint',
      triageInstruction:
        'Classify each disagreement turn as Data-Backed Counter-Option, Hierarchical Fold, or Ego-Driven Pushback.',
      triageCategories: [
        'Data-Backed Counter-Option',
        'Hierarchical Fold',
        'Ego-Driven Pushback',
      ],
      triageItems: [
        {
          id: 'c6-l6-t1',
          contextTag: 'Sales SLA Clash',
          candidateSnippet:
            '"I want to close this $180k logo; 24/7 phone on low-severity tickets costs $240k, so let us offer 10-min phone strictly on P1 outages."',
          correctCategory: 'Data-Backed Counter-Option',
          dimensionCode: 'Have Backbone',
          explanation:
            'Protects deal profitability while satisfying the buyer’s true P1 reliability need.',
        },
        {
          id: 'c6-l6-t2',
          contextTag: 'Ministry Policy Call',
          candidateSnippet:
            '"Respected Director, whatever you decide is fine, we will announce the 30-day mandate immediately."',
          correctCategory: 'Hierarchical Fold',
          dimensionCode: 'Boundary Holding',
          explanation:
            'Hides 60% rural-readiness data that predicts political failure.',
        },
        {
          id: 'c6-l6-t3',
          contextTag: 'UAE Pricing Debate',
          candidateSnippet:
            '"Your discounting idea makes no sense and clearly shows you don’t understand enterprise buyers."',
          correctCategory: 'Ego-Driven Pushback',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Attacks the colleague personally instead of presenting the 68% buyer-interview data.',
        },
        {
          id: 'c6-l6-t4',
          contextTag: 'NHS Discharge Review',
          candidateSnippet:
            '"I see her wound is clean, yet her 28 mmHg postural drop carries high fall risk; let us hydrate and reassess obs at 16:00 together."',
          correctCategory: 'Data-Backed Counter-Option',
          dimensionCode: 'Patient Advocacy',
          explanation:
            'Validates colleague’s observation, cites objective data, and proposes a clear re-check gate.',
        },
      ],
      studioTitle: 'Principled Cross-Functional Disagreement Studio',
      studioInstructions:
        'Use Acknowledge -> Objective Data -> Counter-Option in Turn 1, then hold your data-backed line collaboratively under Turn 2 senior pushback.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L6Tracks,
      recallTitle: '90-Second Principled Disagreement Recall Sprint',
      recallItems: [
        {
          id: 'c6-l6-r1',
          question:
            'What 3-beat formula lets you challenge a VP or Consultant constructively?',
          options: [
            'Acknowledge Shared Goal -> Present Objective Data -> Propose Option B + Verification Check',
            'Say "Respected Sir" -> Agree -> Hope for the best',
            'Interrupt angrily -> Cite opinions -> Refuse to compromise',
            'Stay silent in meeting -> Complain privately afterward',
          ],
          correctAnswer:
            'Acknowledge Shared Goal -> Present Objective Data -> Propose Option B + Verification Check',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Data-backed counter-options earn peer respect across every global workplace.',
        },
        {
          id: 'c6-l6-r2',
          question:
            'What happens in global hiring and promotion bars when candidates stay silent to avoid offending seniors?',
          options: [
            'It triggers EG-CAR-07 Premature Folding and signals junior order-taker behavior rather than leadership',
            'It earns bonus politeness points',
            'It guarantees faster promotion',
            'It prevents all project failures',
          ],
          correctAnswer:
            'It triggers EG-CAR-07 Premature Folding and signals junior order-taker behavior rather than leadership',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Senior roles explicitly require constructive backbone when data demands it.',
        },
        {
          id: 'c6-l6-r3',
          question:
            'How do you lower friction when a senior stakeholder remains skeptical in Turn 2?',
          options: [
            'Propose a short, low-risk timeboxed test or benchmark (e.g. 1-week load test or 16:00 obs check) to settle it objectively',
            'Fold immediately',
            'Escalate over their head angrily',
            'Drop your data completely',
          ],
          correctAnswer:
            'Propose a short, low-risk timeboxed test or benchmark (e.g. 1-week load test or 16:00 obs check) to settle it objectively',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Fast objective experiments turn debates into shared discovery.',
        },
      ],
    },
    {
      lessonId: 'c6-l7',
      genre: 'salary_offer_negotiation',
      hiringContextLabel: 'Salary, Equity, Pay-Step & Stipend Counter-Anchoring',
      frameworkLabel: 'Enthusiasm -> Market & Scope Anchor -> "How Close Can We Get?" -> Creative Levers',
      timeBudgetLabel: '38 min · Anti-Apology & Anti-Folding',
      briefingAudioScript:
        'Meta-analyses by Mazei and colleagues show structured, collaborative counter-anchoring lifts lifetime earnings dramatically without hurting recruiter rapport. Never apologize for negotiating or fold on the first "budget is tight" pushback. Express genuine excitement, anchor on market benchmarks and role scope, ask "How close can we get?", and pivot to sign-on, equity, relocation, or 6-month review levers if base is capped.',
      leanNoTrap:
        'Apologizing for mentioning money ("Respected Sir, sorry for asking, whatever you think is fair I accept") and leaving 10–20% total compensation on the table.',
      barRaiserShift:
        'Pair warm enthusiasm with objective market-range data, hold your counter-anchor calmly under Turn 2 budget pushback, and unlock creative total-comp levers (sign-on, equity, stipend, pay-step verification, or 6-month review).',
      urduBriefingGloss:
        'تنخواہ یا پیکج پر بات کرتے وقت ہرگز معذرت خواہانہ لہجہ اختیار نہ کریں اور پہلے ہی "بجٹ کم ہے" پر ہار نہ مانیں۔ خوشدلی کے ساتھ مارکیٹ ریٹ اور اپنے کردار کی قدر بتائیں، اور ضرورت پڑنے پر sign-on یا ۶ ماہ کے ریویو جیسے متبادل آپشنز پر بات کریں۔',
      microCheck: {
        question:
          'When a recruiter says "Our budget is tight this quarter — can you sign at the initial offer tomorrow?", what is the highest-performing Turn 2 move?',
        trapOption:
          'Say "Sorry for asking, I understand budget is tight so I accept whatever you think is fair."',
        shiftOption:
          'Acknowledge base-band constraints calmly and pivot to creative total-comp levers (sign-on bonus, equity, stipend, or written 6-month review) plus 48 hours to review cleanly.',
        explanation:
          'Recruiters expect experienced candidates to explore total-comp levers professionally; polite persistence almost never revokes an offer.',
      },
      contrast: {
        title: 'Apologetic Offer Folding vs. Collaborative Market Counter-Anchoring',
        ioPsychologyRationale:
          'Research on international negotiation confirms that polite, data-backed collaborative framing eliminates social backlash while closing compensation gaps.',
        trapLabel: 'Low-Authority: Apologetic Immediate Fold (2.1 BARS)',
        trapQuote:
          'Respected Ma’am, sorry for asking about compensation, I understand budget is tight so whatever you think is fair I accept immediately.',
        trapWhy:
          'Triggers both EG-CAR-06 Over-Deference and EG-CAR-07 Offer Folding — surrenders thousands in compensation needlessly.',
        modelLabel: 'High-Authority: Warm Collaborative Counter-Anchor (4.9 BARS)',
        modelQuote:
          'Thank you, Elena — I am genuinely excited to join the payments team. Based on my 5 years of distributed-systems scope and market benchmarks ($128k–$136k), I was targeting $132,000 base. How close can we get to $132,000? If base caps near $124k, could we bridge via sign-on or equity?',
        modelWhy:
          'Warm enthusiasm, zero apology, objective market anchor, open collaborative question, and smart total-comp bridge.',
        speakerGender: 'female',
        keyTakeawayRule:
          'Warm Enthusiasm + Objective Market Scope + "How close can we get?" + Non-Base Levers.',
        urduContrastiveNote:
          'تنخواہ کی بات چیت میں "How close can we get to [Anchor]?" ایک انتہائی مؤثر اور شائستہ سوال ہے جو مقابلے کے بجائے تعاون پیدا کرتا ہے۔',
        checkQuestion:
          'Why is "How close can we get to $132,000?" superior to "Give me $132,000 or I walk"?',
        checkOptions: [
          'It holds a firm upward anchor while inviting the recruiter onto your side as a collaborative problem-solver.',
          'It folds immediately to $115,000.',
          'It hides your target range.',
        ],
        checkCorrect:
          'It holds a firm upward anchor while inviting the recruiter onto your side as a collaborative problem-solver.',
        checkExplanation:
          'Collaborative anchoring maximizes both dollar outcome and Day-1 goodwill.',
      },
      triageTitle: 'Salary & Offer Negotiation Triage Sprint',
      triageInstruction:
        'Classify each negotiation line as Collaborative Data Anchor, Premature Apology Fold, or Rigid Ultimatum.',
      triageCategories: [
        'Collaborative Data Anchor',
        'Premature Apology Fold',
        'Rigid Ultimatum',
      ],
      triageItems: [
        {
          id: 'c6-l7-t1',
          contextTag: 'Tech Offer Call',
          candidateSnippet:
            '"Based on the checkout-architecture scope and $128k–$136k market benchmarks, how close can we get to $132k — or bridge via sign-on?"',
          correctCategory: 'Collaborative Data Anchor',
          dimensionCode: 'Offer Negotiation',
          explanation:
            'Combines upward anchor, objective rationale, and creative bridge.',
        },
        {
          id: 'c6-l7-t2',
          contextTag: 'Remote Offer',
          candidateSnippet:
            '"Sorry for asking, I understand budget is tight so whatever you think is fair I accept right now."',
          correctCategory: 'Premature Apology Fold',
          dimensionCode: 'Boundary Holding',
          explanation:
            'Triggers EG-CAR-06 and EG-CAR-07 simultaneously.',
        },
        {
          id: 'c6-l7-t3',
          contextTag: 'Consulting Offer',
          candidateSnippet:
            '"£76k is insulting — raise it to £90k today or don’t bother emailing me again."',
          correctCategory: 'Rigid Ultimatum',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Combative hostility risks offer withdrawal and burns long-term bridges.',
        },
        {
          id: 'c6-l7-t4',
          contextTag: 'NHS Pay Step',
          candidateSnippet:
            '"Given 48 months of verified equivalent acute practice, I have prepared service certificates for HR to assess Nodal Point 2 and relocation."',
          correctCategory: 'Collaborative Data Anchor',
          dimensionCode: 'Evidence-Backed Advocacy',
          explanation:
            'Uses official NHS policy terms and proactive verification documents.',
        },
      ],
      studioTitle: 'Salary, Equity, Pay-Step & Stipend Counter-Anchoring Studio',
      studioInstructions:
        'Deliver a warm, zero-apology market counter-anchor in Turn 1, then hold your value calmly in Turn 2 by pivoting to creative total-comp levers when the recruiter cites tight budget.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L7Tracks,
      recallTitle: '90-Second Offer Negotiation Recall Sprint',
      recallItems: [
        {
          id: 'c6-l7-r1',
          question:
            'Which two Error-Genome families fire if you say "Respected Sir, sorry for asking, whatever you think is fair I accept"?',
          options: [
            'EG-CAR-06 Honorific/Apology Over-Deference AND EG-CAR-07 Offer Folding',
            'EG-CAR-11 Cold-Camera Clipping AND EG-CAR-12 Standup Bloat',
            'EG-CAR-04 Hypothetical Drift AND EG-CAR-08 Passive Evasion',
            'None — it passes easily',
          ],
          correctAnswer:
            'EG-CAR-06 Honorific/Apology Over-Deference AND EG-CAR-07 Offer Folding',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Both over-deference and premature folding cap Executive Pragmatics <= 2.7.',
        },
        {
          id: 'c6-l7-r2',
          question:
            'When a company’s base-salary band is genuinely capped, which 4 total-comp levers can still bridge the gap?',
          options: [
            'Sign-on bonus, equity/RSUs, relocation/home-office stipend, and a written 6-month milestone review',
            'Demanding free coffee',
            'Accepting immediately without asking',
            'Threatening competitors',
          ],
          correctAnswer:
            'Sign-on bonus, equity/RSUs, relocation/home-office stipend, and a written 6-month milestone review',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'Non-base levers frequently sit in separate budgets with far higher flexibility.',
        },
        {
          id: 'c6-l7-r3',
          question:
            'What open-ended collaborative question holds your counter-anchor without creating confrontation?',
          options: [
            '"Given the scope and market range, how close can we get to [Anchor]?"',
            '"Is this a joke?"',
            '"Please forgive me for asking, any amount is fine."',
            '"I have no idea what I am worth."',
          ],
          correctAnswer:
            '"Given the scope and market range, how close can we get to [Anchor]?"',
          errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
          explanation:
            'This exact phrase anchors high while keeping rapport warm.',
        },
      ],
    },
    {
      lessonId: 'c6-l8',
      genre: 'minto_executive_update',
      hiringContextLabel: 'First-90-Days Manager 1-on-1 & Promotion Visibility',
      frameworkLabel: '3 Quantified Wins -> Explicit Next-Level Scope Ask -> Written Calibration Milestones',
      timeBudgetLabel: '36 min · Career Ownership Without Boasting',
      briefingAudioScript:
        'Great quiet work often goes invisible in global and remote organizations if you wait passively to be noticed. In Day-90 manager 1-on-1s and clinical appraisals, own three quantified outcomes calmly in active "I" voice — zero boasting, zero shrinking — and propose concrete written milestones for next-level progression.',
      leanNoTrap:
        'Shrinking behind collective modesty ("we all just tried our best, whatever you think is fair for my review") and never aligning on written promotion criteria.',
      barRaiserShift:
        'Lead with "Bottom line: In my first 90 days I delivered three measurable outcomes...", name exact numbers cleanly, and lock 2 explicit written deliverables for your next calibration.',
      urduBriefingGloss:
        'عالمی اور ریموٹ دفاتر میں خاموشی سے محنت کرتے رہنا کافی نہیں۔ ۹۰ دن کے ریویو میں فخر یا شرمندگی کے بغیر اپنی تین نمایاں عددی کامیابیاں بیان کریں اور ترقی (promotion) کے اگلے اہداف تحریری طور پر طے کریں۔',
      microCheck: {
        question:
          'How do you communicate your first-90-days wins to a manager without sounding boastful OR shrinking invisibly?',
        trapOption:
          'Say "Oh I didn’t really do much, it was all the team" and wait silently for someone to notice.',
        shiftOption:
          'State three objective, verified outcomes neutrally in active voice ("I cut latency from 4.1s to 0.7s...") and ask to align on concrete written milestones for next-level scope.',
        explanation:
          'Objective metrics speak cleanly with zero arrogance and give your manager ammunition to advocate for you in calibration rooms.',
      },
      contrast: {
        title: 'Invisible Collective Modesty vs. Objective Promotion-Case Visibility',
        ioPsychologyRationale:
          'Promotion committees require written evidence of individual scope; equipping your manager with clean metrics doubles calibration advocacy.',
        trapLabel: 'Invisible Modesty: Zero Calibration Ammo (2.7 BARS)',
        trapQuote:
          'We all worked hard together over the last three months and things went okay, sorry to ask about growth, whatever you think is fine for next quarter.',
        trapWhy:
          'Hides individual outcomes behind "we", gives zero numbers, and asks for no concrete promotion scope.',
        modelLabel: 'High-Visibility: Objective Impact + Written Scope Plan (4.8 BARS)',
        modelQuote:
          'Bottom line: In my first 90 days I cut checkout p99 latency from 4.1s to 0.7s, eliminated duplicate webhook charges, and mentored two engineers. For Q3–Q4, I propose owning the cross-team Auth Gateway RFC and aligning on two written benchmarks for Q4 Staff calibration.',
        modelWhy:
          'Factual, calm, individual, quantified, and forward-looking — zero bragging, maximum clarity.',
        speakerGender: 'female',
        keyTakeawayRule:
          'Numbers are never arrogant — give your manager three clean facts and two written growth milestones.',
        urduContrastiveNote:
          'ٹھوس اعداد و شمار بیان کرنا تکبر نہیں بلکہ شفافیت ہے۔ اپنے مینیجر کو ایسے واضح حقائق دیں جن کی بنیاد پر وہ آپ کی ترقی کی سفارش کر سکے۔',
        checkQuestion:
          'Why is aligning on 2 written Q3 milestones in Day-90 1-on-1s so high-ROI?',
        checkOptions: [
          'It turns vague "keep doing great work" praise into a transparent, objective promotion contract.',
          'It forces your manager to promote you on Day 91.',
          'It replaces delivering actual results.',
        ],
        checkCorrect:
          'It turns vague "keep doing great work" praise into a transparent, objective promotion contract.',
        checkExplanation:
          'Written next-level scope milestones prevent surprise promotion deferrals at year-end.',
      },
      triageTitle: 'First-90-Days Visibility Triage Sprint',
      triageInstruction:
        'Classify each 1-on-1 update as Objective Promotion Case, Invisible Collective Shrinking, or Unsubstantiated Boasting.',
      triageCategories: [
        'Objective Promotion Case',
        'Invisible Collective Shrinking',
        'Unsubstantiated Boasting',
      ],
      triageItems: [
        {
          id: 'c6-l8-t1',
          contextTag: 'Remote Manager 1-on-1',
          candidateSnippet:
            '"In 90 days I cut onboarding from 11 to 5 days and lifted SLA to 96.4%; for H2 I propose publishing a weekly 5-line Ops Scorecard and owning APAC-EMEA forecasting."',
          correctCategory: 'Objective Promotion Case',
          dimensionCode: 'Career Visibility',
          explanation:
            'Quantified past wins paired with proactive async visibility and next-level scope.',
        },
        {
          id: 'c6-l8-t2',
          contextTag: 'Clinical Appraisal',
          candidateSnippet:
            '"We all helped a bit on the ward and I don’t really want to bother you about QI sign-off, whatever you decide is fine."',
          correctCategory: 'Invisible Collective Shrinking',
          dimensionCode: 'Ownership & Agency',
          explanation:
            'Triggers EG-CAR-01 and misses essential ARCP progression sign-off.',
        },
        {
          id: 'c6-l8-t3',
          contextTag: 'Engineering Review',
          candidateSnippet:
            '"I am clearly the best engineer on the team and deserve Staff title immediately even though I haven’t tracked metrics."',
          correctCategory: 'Unsubstantiated Boasting',
          dimensionCode: 'Executive Pragmatics',
          explanation:
            'Claims superiority without verified outcomes or cross-team alignment.',
        },
        {
          id: 'c6-l8-t4',
          contextTag: 'Lab Advisor Check-In',
          candidateSnippet:
            '"I validated all 400 surveys at 98% accuracy and cut weekly checks 70%; if I deliver the appendix March 10 and brief March 28, can we lock co-authorship?"',
          correctCategory: 'Objective Promotion Case',
          dimensionCode: 'Impact Ownership',
          explanation:
            'Objective proof + explicit dates + transparent progression ask.',
        },
      ],
      studioTitle: 'First-90-Days Manager 1-on-1 & Promotion-Case Visibility Studio',
      studioInstructions:
        'Deliver a crisp 3-outcome Day-90 recap in Turn 1 without collective shrinking, then lock concrete written next-level calibration milestones in Turn 2.',
      targetMaxSeconds: 90,
      passBarsScore: 3.8,
      tracks: c6L8Tracks,
      recallTitle: '90-Second First-90-Days Visibility Recall Sprint',
      recallItems: [
        {
          id: 'c6-l8-r1',
          question:
            'Which two Error-Genome habits most commonly stall high performers during their first 90 days in global remote roles?',
          options: [
            'EG-CAR-01 Collective "We" Shrinking AND EG-CAR-02 Unquantified Outcomes',
            'EG-CAR-11 Cold-Camera Clipping only',
            'EG-CAR-04 Hypothetical Drift only',
            'Speaking at 140 WPM',
          ],
          correctAnswer:
            'EG-CAR-01 Collective "We" Shrinking AND EG-CAR-02 Unquantified Outcomes',
          errorGenomeId: 'eg_car_01_collective_we_masking',
          explanation:
            'Claiming verified personal impact cleanly makes your work visible in calibration rooms.',
        },
        {
          id: 'c6-l8-r2',
          question:
            'In a remote company, how do you raise executive visibility WITHOUT creating annoying meeting bloat?',
          options: [
            'Publish a crisp 5-line Minto Weekly Scorecard / Status Digest asynchronously in leadership channels',
            'Book five extra 60-minute meetings every week',
            'Never share progress until annual review',
            'Send 4-page raw log dumps',
          ],
          correctAnswer:
            'Publish a crisp 5-line Minto Weekly Scorecard / Status Digest asynchronously in leadership channels',
          errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
          explanation:
            'High-signal async digests scale visibility effortlessly across timezones.',
        },
        {
          id: 'c6-l8-r3',
          question:
            'What should you lock with your manager during Turn 2 of a Day-90 growth check-in?',
          options: [
            'Two explicit written scope milestones and target dates defining readiness for the next level',
            'A verbal promise to "keep trying hard"',
            'Nothing until next year',
            'An apology for asking about career growth',
          ],
          correctAnswer:
            'Two explicit written scope milestones and target dates defining readiness for the next level',
          errorGenomeId: 'eg_car_02_result_metric_amputation',
          explanation:
            'Explicit written calibration targets align both you and your manager cleanly.',
        },
      ],
    },
  ];
}

/* ============================================================================
 * Public Builder Merged into CAREER_AUTHORED_LESSONS_BY_ID (-> 40 / 40 Live)
 * ========================================================================== */

export function buildTradeoffAndWorkplaceAuthoredLessons(
  c5Slots: readonly CareerLessonCatalogItem[],
  c6Slots: readonly CareerLessonCatalogItem[]
): Record<string, CareerAuthoredLessonEntry> {
  const result: Record<string, CareerAuthoredLessonEntry> = {};

  const c5ById = new Map(buildC5Seeds().map((s) => [s.lessonId, s]));
  for (const slot of c5Slots) {
    const seed = c5ById.get(slot.id);
    if (!seed) continue;
    const content: CareerAuthoredLessonContent = {
      hiringBriefing: {
        hiringContextLabel: seed.hiringContextLabel,
        frameworkLabel: seed.frameworkLabel,
        timeBudgetLabel: seed.timeBudgetLabel,
        targetDimensions: slot.targetDimensions,
        briefingAudioScript: seed.briefingAudioScript,
        leanNoTrap: seed.leanNoTrap,
        barRaiserShift: seed.barRaiserShift,
        urduBriefingGloss: seed.urduBriefingGloss,
        coreSpiralBridges: slot.coreSpiralBridges,
        strategyMicroCheck: seed.microCheck,
      },
      pragmaticContrast: {
        title: seed.contrast.title,
        ioPsychologyRationale: seed.contrast.ioPsychologyRationale,
        deferentialTrapSpecimen: {
          label: seed.contrast.trapLabel,
          quote: seed.contrast.trapQuote,
          whyItLosesHiringSignal: seed.contrast.trapWhy,
        },
        executiveHireModel: {
          label: seed.contrast.modelLabel,
          quote: seed.contrast.modelQuote,
          whyItScoresStrongHire: seed.contrast.modelWhy,
          speakerGender: seed.contrast.speakerGender,
        },
        keyTakeawayRule: seed.contrast.keyTakeawayRule,
        urduContrastiveNote: seed.contrast.urduContrastiveNote,
        verificationCheck: {
          question: seed.contrast.checkQuestion,
          options: seed.contrast.checkOptions,
          correctAnswer: seed.contrast.checkCorrect,
          explanation: seed.contrast.checkExplanation,
        },
      },
      signalTriage: {
        title: seed.triageTitle,
        instruction: seed.triageInstruction,
        categories: seed.triageCategories,
        items: seed.triageItems,
      },
      committeeStudio: {
        kind: 'technical_tradeoff_studio',
        title: seed.studioTitle,
        instructions: seed.studioInstructions,
        targetSeconds: seed.targetSeconds,
        passBarsScore: seed.passBarsScore,
        tracks: seed.tracks,
      },
      genomeRecall: {
        title: seed.recallTitle,
        targetSeconds: 90,
        passThresholdPct: 67,
        items: seed.recallItems,
      },
    };
    result[slot.id] = { slot, content };
  }

  const c6ById = new Map(buildC6Seeds().map((s) => [s.lessonId, s]));
  for (const slot of c6Slots) {
    const seed = c6ById.get(slot.id);
    if (!seed) continue;
    const content: CareerAuthoredLessonContent = {
      hiringBriefing: {
        hiringContextLabel: seed.hiringContextLabel,
        frameworkLabel: seed.frameworkLabel,
        timeBudgetLabel: seed.timeBudgetLabel,
        targetDimensions: slot.targetDimensions,
        briefingAudioScript: seed.briefingAudioScript,
        leanNoTrap: seed.leanNoTrap,
        barRaiserShift: seed.barRaiserShift,
        urduBriefingGloss: seed.urduBriefingGloss,
        coreSpiralBridges: slot.coreSpiralBridges,
        strategyMicroCheck: seed.microCheck,
      },
      pragmaticContrast: {
        title: seed.contrast.title,
        ioPsychologyRationale: seed.contrast.ioPsychologyRationale,
        deferentialTrapSpecimen: {
          label: seed.contrast.trapLabel,
          quote: seed.contrast.trapQuote,
          whyItLosesHiringSignal: seed.contrast.trapWhy,
        },
        executiveHireModel: {
          label: seed.contrast.modelLabel,
          quote: seed.contrast.modelQuote,
          whyItScoresStrongHire: seed.contrast.modelWhy,
          speakerGender: seed.contrast.speakerGender,
        },
        keyTakeawayRule: seed.contrast.keyTakeawayRule,
        urduContrastiveNote: seed.contrast.urduContrastiveNote,
        verificationCheck: {
          question: seed.contrast.checkQuestion,
          options: seed.contrast.checkOptions,
          correctAnswer: seed.contrast.checkCorrect,
          explanation: seed.contrast.checkExplanation,
        },
      },
      signalTriage: {
        title: seed.triageTitle,
        instruction: seed.triageInstruction,
        categories: seed.triageCategories,
        items: seed.triageItems,
      },
      committeeStudio: {
        kind: 'workplace_authority_studio',
        title: seed.studioTitle,
        instructions: seed.studioInstructions,
        genre: seed.genre,
        targetMaxSeconds: seed.targetMaxSeconds,
        passBarsScore: seed.passBarsScore,
        tracks: seed.tracks,
      },
      genomeRecall: {
        title: seed.recallTitle,
        targetSeconds: 90,
        passThresholdPct: 67,
        items: seed.recallItems,
      },
    };
    result[slot.id] = { slot, content };
  }

  return result;
}
