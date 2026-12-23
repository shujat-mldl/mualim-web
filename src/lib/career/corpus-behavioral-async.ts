import type {
  CareerAuthoredLessonContent,
  CareerAuthoredLessonEntry,
  CareerBehavioralTrackPacket,
  CareerBlindCommitteeAnchorScript,
  CareerColdCameraQuestionPacket,
  CareerLessonCatalogItem,
  CareerRedlineSurgeryChallenge,
  CareerTrackId,
} from '../../types/career.ts';

/**
 * Wave CAR-2 Authored Corpus for Modules C2 (8 Lessons) & C3 (6 Lessons):
 * - 14 complete 5-stage authored lessons (c2-l1..c2-l8, c3-l1..c3-l6)
 * - 40 track-specific Behavioral STAR/SCORE/STARR packets (8 lessons x 5 tracks)
 * - 8 Zero-Fabrication Redline Surgery challenges (with [VERIFY METRIC] guardrails)
 * - 30 track-specific Cold-Camera Async & Recruiter Fit packets (6 lessons x 5 tracks)
 * - 6 Blind Hiring-Committee & UK NHS 0–3 Anchor Calibration Scripts
 */

export const CAREER_BLIND_CALIBRATION_ANCHORS: readonly CareerBlindCommitteeAnchorScript[] =
  [
    {
      id: 'anchor-bar-raiser-l2',
      employerBar: 'big_tech_bar_raiser',
      roleLabel: 'Backend Engineer · Amazon LP Ownership (Lean No Anchor)',
      candidateQuestion:
        'Tell me about a time you solved a high-severity production performance bottleneck.',
      anonymizedTranscript:
        'Respected Sir, thank you for asking this great question. Last year our checkout platform was built on a microservices stack with six teams across Lahore and Dubai, and our product manager wanted faster releases for the spring sale. Eventually, we noticed traffic was slowing down, so we all joined a bridge call, we inspected the logs together, and we restarted the database cache. Unfortunately some mistakes were made during deployment, so we spent the weekend patching it. Overall everyone on the team was really pleased and things felt much smoother after that.',
      officialDimensionScores: {
        ownership_agency: 2.0,
        structure_concision: 2.3,
        tradeoff_rigor: 1.9,
        impact_quantification: 1.8,
        executive_pragmatics: 2.2,
      },
      officialOverallBars: 2.02,
      officialNhsOutOf3: null,
      officialHireVerdict: 'no_hire',
      diagnosticCueQuestion:
        'Which primary rubric defect triggers an immediate Amazon Bar-Raiser veto on this transcript?',
      diagnosticCueOptions: [
        'Collective "we"-masking with zero isolated personal decision, passive evasion ("mistakes were made"), and zero quantified latency delta.',
        'Mentioning two city names (Lahore and Dubai) in the setup.',
        'Keeping the response under 200 words.',
      ],
      diagnosticCueCorrectOption:
        'Collective "we"-masking with zero isolated personal decision, passive evasion ("mistakes were made"), and zero quantified latency delta.',
      assessorRationale:
        'Polished grammar masks zero individual ownership ("we noticed, we inspected, we restarted"), a deferential opening ("Respected Sir"), passive evasion, and an unquantified "felt much smoother" ending — classic 2.0 BARS No-Hire.',
    },
    {
      id: 'anchor-bar-raiser-l4',
      employerBar: 'big_tech_bar_raiser',
      roleLabel: 'Senior Software Engineer · Amazon LP Dive Deep (Strong Hire Anchor)',
      candidateQuestion:
        'Tell me about a time you solved a high-severity production performance bottleneck.',
      anonymizedTranscript:
        'Last October, two weeks before our peak seasonal sale, checkout API p99 latency spiked from 0.9 seconds to 4.4 seconds across 45,000 daily orders. On a four-engineer squad, I took end-to-end ownership of root-cause diagnosis. First, I profiled live slow-query traces and isolated an unindexed join inside our discount-validation table. Second, I weighed two options: adding a full Redis caching layer versus shipping a targeted composite index with read-replica routing. I rejected the Redis rewrite because cache-invalidation drift risked double-charging customers under tight deadline pressure. Specifically, I authored the migration, load-tested it at 3x peak traffic in staging, and rolled it out behind a zero-downtime feature flag. As a result, p99 latency dropped from 4.4 seconds to 0.7 seconds within 24 hours, cutting checkout timeouts by 41 percent with zero billing incidents.',
      officialDimensionScores: {
        ownership_agency: 4.8,
        structure_concision: 4.6,
        tradeoff_rigor: 4.7,
        impact_quantification: 4.8,
        executive_pragmatics: 4.5,
      },
      officialOverallBars: 4.7,
      officialNhsOutOf3: null,
      officialHireVerdict: 'strong_hire_bar_raiser',
      diagnosticCueQuestion:
        'Why does this response score 4.70 Strong Hire instead of a standard 3.80 Hire?',
      diagnosticCueOptions: [
        'It uses complex academic adjectives throughout the paragraph.',
        'It isolates personal "I" actions cleanly, explicitly justifies rejecting Redis on billing-risk grounds, and proves impact with verified before-and-after deltas.',
        'It avoids mentioning that three other engineers were on the squad.',
      ],
      diagnosticCueCorrectOption:
        'It isolates personal "I" actions cleanly, explicitly justifies rejecting Redis on billing-risk grounds, and proves impact with verified before-and-after deltas.',
      assessorRationale:
        'Setup stays under 20%, personal "I" ownership is unmistakable, the rejected alternative anticipates 2nd-order Bar-Raiser probing, and before/after metrics prove real customer impact.',
    },
    {
      id: 'anchor-mckinsey-weak',
      employerBar: 'mckinsey_pei_consulting',
      roleLabel: 'Associate Consultant · McKinsey PEI Connection (Lean No Anchor)',
      candidateQuestion:
        'Tell me about a time you convinced a skeptical senior stakeholder to adopt an unpopular recommendation.',
      anonymizedTranscript:
        'Dear Sir, when I worked in retail analytics two years ago, our firm served 14 textile exporters and had a very complex quarterly reporting cycle with finance, procurement, and operations departments. The regional director did not really like our dashboard proposal because he preferred his legacy spreadsheets. Usually I would respect senior management decisions because they have more experience, so we mostly adjusted our slides to match his original view and kept the meeting peaceful. Eventually he accepted a small part of our work and the project wrapped up nicely.',
      officialDimensionScores: {
        ownership_agency: 2.3,
        structure_concision: 2.5,
        tradeoff_rigor: 2.2,
        impact_quantification: 2.0,
        executive_pragmatics: 2.6,
      },
      officialOverallBars: 2.32,
      officialNhsOutOf3: null,
      officialHireVerdict: 'no_hire',
      diagnosticCueQuestion:
        'What caused this McKinsey PEI Connection answer to fail below the 4.00 consulting bar?',
      diagnosticCueOptions: [
        'The candidate folded prematurely to hierarchy ("usually I would respect senior decisions") instead of surfacing the director’s objection and driving data-backed alignment.',
        'The candidate worked in textile exports rather than banking.',
        'The response omitted software architecture diagrams.',
      ],
      diagnosticCueCorrectOption:
        'The candidate folded prematurely to hierarchy ("usually I would respect senior decisions") instead of surfacing the director’s objection and driving data-backed alignment.',
      assessorRationale:
        'McKinsey PEI tests personal agency and courage under resistance. Combining hypothetical drift ("usually I would") with polite capitulation signals zero stakeholder influence.',
    },
    {
      id: 'anchor-mckinsey-strong',
      employerBar: 'mckinsey_pei_consulting',
      roleLabel: 'Engagement Analyst · McKinsey PEI Drive & Connection (Strong Hire Anchor)',
      candidateQuestion:
        'Tell me about a time you convinced a skeptical senior stakeholder to adopt an unpopular recommendation.',
      anonymizedTranscript:
        'Last March, a regional supply-chain director blocked my proposal to consolidate three low-margin distributor tiers because he feared losing 18 long-standing warehouse relationships. Instead of repeating my headline deck, I requested a 20-minute working session solely to map his commercial fears. First, I listened and documented his top risk: delayed seasonal restocking for two flagship retail accounts. Second, I rejected an all-at-once cutover and rebuilt a phased 60-day pilot protecting those two flagship accounts with dedicated safety stock while testing consolidation on 12 lower-risk routes. Specifically, I ran side-by-side margin sensitivity numbers with his finance lead before our Friday review. As a result, the director co-sponsored the pilot, freight overhead fell by 14 percent across the pilot corridor within 8 weeks, and zero flagship deliveries missed SLA.',
      officialDimensionScores: {
        ownership_agency: 4.7,
        structure_concision: 4.6,
        tradeoff_rigor: 4.7,
        impact_quantification: 4.5,
        executive_pragmatics: 4.6,
      },
      officialOverallBars: 4.64,
      officialNhsOutOf3: null,
      officialHireVerdict: 'strong_hire_bar_raiser',
      diagnosticCueQuestion:
        'Which move elevated this SCORE opener to Strong Hire on McKinsey PEI Connection?',
      diagnosticCueOptions: [
        'Escalating directly over the director’s head to the CEO on day one.',
        'Diagnosing the stakeholder’s exact commercial fear, rejecting an all-at-once cutover, and co-designing a risk-bounded 60-day pilot with measurable freight savings.',
        'Promising 100% cost elimination without checking finance numbers.',
      ],
      diagnosticCueCorrectOption:
        'Diagnosing the stakeholder’s exact commercial fear, rejecting an all-at-once cutover, and co-designing a risk-bounded 60-day pilot with measurable freight savings.',
      assessorRationale:
        'High empathy meets rigorous commercial trade-offs: concise <= 30s setup, direct personal "I" actions, explicit rejected option, and verified pilot impact.',
    },
    {
      id: 'anchor-nhs-1of3',
      employerBar: 'uk_nhs_values_panel',
      roleLabel: 'Band 6 Nurse / Specialty Doctor · UK NHS Values Panel (1/3 Fail Anchor)',
      candidateQuestion:
        'Tell us about a time you identified a medication or handover safety slip and how you addressed it.',
      anonymizedTranscript:
        'Patient safety is always my highest priority in clinical practice. Usually I would check the drug chart twice before giving any medication, and normally if a mistake happens one should report it to the ward sister and fill out an incident form so that errors do not recur. In my hospital we always follow NHS guidelines closely and make sure patients feel respected and cared for.',
      officialDimensionScores: {
        ownership_agency: 2.1,
        structure_concision: 2.5,
        tradeoff_rigor: 2.0,
        impact_quantification: 1.8,
        executive_pragmatics: 2.8,
      },
      officialOverallBars: 2.28,
      officialNhsOutOf3: 0.96,
      officialHireVerdict: 'no_hire',
      diagnosticCueQuestion:
        'Why does an NHS Values-Based panel score this response 1 out of 3 despite warm, patient-centered values language?',
      diagnosticCueOptions: [
        'It drifted into hypothetical textbook policy ("usually I would", "normally one should") with zero real dated clinical episode or STARR reflection.',
        'It mentioned the ward sister instead of the hospital chief executive.',
        'It used British clinical terminology like drug chart.',
      ],
      diagnosticCueCorrectOption:
        'It drifted into hypothetical textbook policy ("usually I would", "normally one should") with zero real dated clinical episode or STARR reflection.',
      assessorRationale:
        'On the NHS 0–3 Person-Specification rubric, stating general values without a real dated clinical incident earns at most 1/3 (Partial/Theoretical).',
    },
    {
      id: 'anchor-nhs-3of3',
      employerBar: 'uk_nhs_values_panel',
      roleLabel: 'Clinical Fellow / Senior Nurse · UK NHS Values Panel (3/3 Exceeds Anchor)',
      candidateQuestion:
        'Tell us about a time you identified a medication or handover safety slip and how you addressed it.',
      anonymizedTranscript:
        'During a busy Sunday evening handover on Ward 6 last November, I noticed an elderly post-op patient’s renal-adjusted enoxaparin dose had been transcribed at the standard full dose rather than the 20 mg reduced dose. First, I immediately paused administration before the evening round and verified his eGFR of 24 with the on-call surgical registrar using SBAR. Second, I chose a quiet bedside explanation with the patient rather than rushing, honoring Duty of Candour to reassure him that the dose was caught safely before administration. Next, instead of treating it as an isolated slip, I logged a Datix learning report and led a 10-minute huddle introducing a yellow renal-check prompt on our weekend handover sheet. As a result, repeat anticoagulation transcription near-misses dropped from 4 per month to 0 over the next 3 months, and reflecting on that shift taught me to protect structured double-checks even under peak staffing pressure.',
      officialDimensionScores: {
        ownership_agency: 4.8,
        structure_concision: 4.7,
        tradeoff_rigor: 4.6,
        impact_quantification: 4.7,
        executive_pragmatics: 4.8,
      },
      officialOverallBars: 4.73,
      officialNhsOutOf3: 2.8,
      officialHireVerdict: 'strong_hire_bar_raiser',
      diagnosticCueQuestion:
        'What elevates this clinical response from 2/3 (Competent) to 3/3 (Exceeds) on the NHS Person-Specification matrix?',
      diagnosticCueOptions: [
        'It combines immediate SBAR patient-safety intervention, non-blaming Duty of Candour, a measurable Datix system safeguard (4 to 0 near-misses), and explicit STARR reflection.',
        'It blames the outgoing shift nurse for carelessness.',
        'It recites all six NHS Constitution values in alphabetical order.',
      ],
      diagnosticCueCorrectOption:
        'It combines immediate SBAR patient-safety intervention, non-blaming Duty of Candour, a measurable Datix system safeguard (4 to 0 near-misses), and explicit STARR reflection.',
      assessorRationale:
        'Delivers concrete dated clinical action, structured SBAR escalation, Duty of Candour, measurable ward-level governance improvement, and honest reflective learning (2.8/3.0 -> 3/3 Exceeds).',
    },
  ] as const;

interface C2LessonSeed {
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
  triageItems: Array<{
    id: string;
    candidateSnippet: string;
    contextTag: string;
    correctCategory: string;
    dimensionCode: string;
    explanation: string;
  }>;
  studioTitle: string;
  studioInstructions: string;
  tracks: Record<CareerTrackId, CareerBehavioralTrackPacket>;
  redlineChallenge: CareerRedlineSurgeryChallenge;
  recallTitle: string;
  recallItems: CareerAuthoredLessonContent['genomeRecall']['items'];
}

function buildC2Content(
  slot: CareerLessonCatalogItem,
  seed: C2LessonSeed
): CareerAuthoredLessonContent {
  return {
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
      kind: 'behavioral_star_studio',
      title: seed.studioTitle,
      instructions: seed.studioInstructions,
      prepSeconds: 45,
      responseTargetSeconds: 105,
      passBarsScore: 3.8,
      tracks: seed.tracks,
      redlineChallenge: seed.redlineChallenge,
    },
    genomeRecall: {
      title: seed.recallTitle,
      targetSeconds: 90,
      passThresholdPct: 67,
      items: seed.recallItems,
    },
  };
}

interface C3LessonSeed {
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
  triageItems: Array<{
    id: string;
    candidateSnippet: string;
    contextTag: string;
    correctCategory: string;
    dimensionCode: string;
    explanation: string;
  }>;
  studioTitle: string;
  studioInstructions: string;
  recordingHardCutoffSeconds: number;
  tracks: Record<CareerTrackId, CareerColdCameraQuestionPacket>;
  includeBlindAnchors?: boolean;
  recallTitle: string;
  recallItems: CareerAuthoredLessonContent['genomeRecall']['items'];
}

function buildC3Content(
  slot: CareerLessonCatalogItem,
  seed: C3LessonSeed
): CareerAuthoredLessonContent {
  return {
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
      kind: 'async_cold_camera_studio',
      title: seed.studioTitle,
      instructions: seed.studioInstructions,
      prepLimitSeconds: 30,
      recordingHardCutoffSeconds: seed.recordingHardCutoffSeconds,
      optimalMinSeconds: 60,
      optimalMaxSeconds: 100,
      passBarsScore: 3.6,
      tracks: seed.tracks,
      ...(seed.includeBlindAnchors
        ? { blindCalibrationAnchors: [...CAREER_BLIND_CALIBRATION_ANCHORS] }
        : {}),
    },
    genomeRecall: {
      title: seed.recallTitle,
      targetSeconds: 90,
      passThresholdPct: 67,
      items: seed.recallItems,
    },
  };
}

/* ============================================================================
 * 8 Authored C2 Lessons (40 Track Packets + 8 Zero-Fabrication Redlines)
 * ========================================================================== */

const C2_SEEDS: readonly C2LessonSeed[] = [
  /* ── C2-L1: STAR & McKinsey SCORE 20/60/20 Time-Budget Architecture ── */
  {
    lessonId: 'c2-l1',
    hiringContextLabel: 'Behavioral Architecture · 20/60/20 Budget',
    frameworkLabel: 'STAR & McKinsey SCORE',
    timeBudgetLabel: '95–135s Live Story',
    leanNoTrap:
      'Spending 60+ seconds explaining company history, team headcount, and background tools before reaching your first personal decision — leaving only 15 rushed seconds for Action and Result.',
    barRaiserShift:
      'Cap Situation + Stakes at <= 20% (2 crisp sentences), invest 60% in personal "I" Actions & rejected alternatives, and close the final 20% with a baseline-to-outcome metric.',
    briefingAudioScript:
      'In a structured interview, background earns zero points on its own. Keep Situation to twenty percent, put sixty percent into what you personally decided and built, and land the final twenty percent on measurable impact.',
    microCheck: {
      question:
        'In a 120-second behavioral response, how many seconds should your Situation and Stakes setup occupy?',
      trapOption:
        'Roughly 65–75 seconds so the interviewer understands the full company org chart first.',
      shiftOption:
        'Roughly 20–25 seconds (2 crisp sentences naming stakes and constraint) so 60% stays free for personal "I" Actions.',
      explanation:
        'Keeping setup under 25 seconds prevents interviewer interruptions and maximizes gradable Action and Result evidence.',
    },
    urduBriefingGloss:
      'پس منظر صرف 20 فیصد (دو مختصر جملوں) تک محدود رکھیں تاکہ 60 فیصد وقت آپ کے ذاتی فیصلوں اور 20 فیصد ٹھوس نتیجے کو ملے۔',
    contrastTitle: 'Chronological Backstory Bloat vs. 20/60/20 SCORE Opener',
    ioRationale:
      'Structured interviewers begin scoring ONLY when gradable decision behaviors appear; protracted setup increases cognitive load and clips the highest-weight Action/Result window.',
    trapLabel: 'Lean-No Setup Bloat (60% Background)',
    trapQuote:
      '"So I joined my company in 2023 after graduating, and we had four engineering squads using React, Node, Postgres, and Jira. Every Monday our manager held a sprint sync with clients in three time zones, and one month we got a very urgent ticket..."',
    trapWhy:
      'Burns 45 seconds before naming a single stake, constraint, or personal action.',
    modelLabel: 'Strong-Hire 20/60/20 Opener',
    modelQuote:
      '"Last November, a broken billing export threatened 18,000 monthly invoices 48 hours before quarter close. I stepped in to own the recovery. First, I isolated a timezone-rounding defect in the batch worker; second, I chose a deterministic backfill script instead of manual CSV edits to prevent duplicate charges. As a result, all 18,000 invoices cleared 6 hours early with zero billing disputes."',
    modelGender: 'female',
    modelWhy:
      'One-sentence Situation with clear stakes, immediate "I" ownership, rejected option, and verified outcome delta.',
    urduContrastiveNote:
      'کمپنی کی تاریخ سنانے کے بجائے پہلے ہی جملے میں مسئلہ اور اس کا نقصان بتائیں، پھر فوراً "I" کے ساتھ اپنا قدم بیان کریں۔',
    keyTakeawayRule:
      'Never exceed 2 sentences on Situation: Date + Stakes + Constraint -> Immediate "I" Action.',
    verificationCheck: {
      question:
        'Which structural element belongs inside the 60% Action core rather than the 20% Situation setup?',
      options: [
        'Which alternative approach you evaluated and rejected, plus the exact steps you personally executed.',
        'The year your company was founded and its total global employee count.',
        'The complete list of software tools installed on your laptop.',
      ],
      correctAnswer:
        'Which alternative approach you evaluated and rejected, plus the exact steps you personally executed.',
      explanation:
        'Rejected alternatives and personal execution steps provide the highest BARS signal on Ownership and Trade-Off Rigor.',
    },
    triageTitle: '20/60/20 Signal Balance Triage',
    triageInstruction:
      'Classify each snippet as Setup Bloat, High-Signal Action Core, or Quantified Result.',
    triageCategories: [
      'Setup Bloat (Cut)',
      'High-Signal Action Core',
      'Quantified Result',
    ],
    triageItems: [
      {
        id: 'c2-l1-t1',
        candidateSnippet:
          '"Our organization was founded in 2014 and currently operates four regional offices with matrix reporting lines."',
        contextTag: 'Opening',
        correctCategory: 'Setup Bloat (Cut)',
        dimensionCode: 'Structure & Concision',
        explanation:
          'Company history adds zero behavioral evidence and steals time from personal Actions.',
      },
      {
        id: 'c2-l1-t2',
        candidateSnippet:
          '"Specifically, I rejected a full schema rewrite because of migration risk and instead built a shadow-validation job."',
        contextTag: 'Middle Core',
        correctCategory: 'High-Signal Action Core',
        dimensionCode: 'Trade-Off Rigor',
        explanation:
          'Directly showcases personal decision ownership and explicit risk-bounded trade-off logic.',
      },
      {
        id: 'c2-l1-t3',
        candidateSnippet:
          '"As a result, claim-processing turnaround dropped from 9 days to 3 days across 2,400 monthly applications."',
        contextTag: 'Closing',
        correctCategory: 'Quantified Result',
        dimensionCode: 'Impact Quantification',
        explanation:
          'Baseline-to-outcome delta across concrete monthly volume delivers crisp closing proof.',
      },
      {
        id: 'c2-l1-t4',
        candidateSnippet:
          '"Before explaining what happened, let me describe all five roles in our department and how our weekly standups worked."',
        contextTag: 'Opening',
        correctCategory: 'Setup Bloat (Cut)',
        dimensionCode: 'Structure & Concision',
        explanation:
          'Delete org-chart preambles — give only the minimum context required to understand the constraint.',
      },
    ],
    studioTitle: 'C2-L1 · 20/60/20 Behavioral & Redline Workbench',
    studioInstructions:
      'Deliver a crisp 20/60/20 story for your active career track, then complete the Zero-Fabrication Redline Surgery without inventing unverified metrics.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Backend / Full-Stack Engineer · Deliver Results',
        interviewQuestion:
          'Tell me about a time you delivered a critical production fix or launch under a tight deadline.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['isolated', 'rejected', 'latency', 'result'],
        mustAvoidTraps: ['collective "we"', '>30% setup', 'unquantified ending'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last November, 36 hours before our peak checkout release, an upstream payment webhook began timing out on 14 percent of orders. On a three-engineer squad, I took direct ownership of stabilizing the flow. First, I audited retry traces and isolated a synchronous lock blocking worker threads. Second, I evaluated two fixes: rebuilding the whole queue architecture versus shipping an idempotent async retry worker with exponential backoff. I rejected the full queue rewrite because migration risk threatened our release window. Specifically, I authored the retry worker, added dead-letter alerting, and load-tested 3x traffic in staging. As a result, failed checkouts dropped from 14 percent to 0.4 percent across 32,000 launch-week orders, and looking back I standardized retry checklists for every new payment integration.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Analyst · McKinsey PEI Drive',
        interviewQuestion:
          'Tell me about a time you turned around an off-track analytical workstream under a fixed executive deadline.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['prioritized', 'trade-off', 'baseline', 'result'],
        mustAvoidTraps: ['org chart bloat', 'missing complication'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Three days before a board pricing review last quarter, our regional cost model stalled because 40 percent of distributor invoices arrived in inconsistent formats. I took ownership of getting a decision-ready model to the CFO on time. First, I audited the top 15 SKUs driving 82 percent of margin variance instead of trying to clean all 400 tail SKUs manually. Second, I weighed waiting for full IT automation against building a validated normalization script for the core 15 SKUs; I rejected waiting because missing the board date would delay Q2 pricing by 90 days. Specifically, I built the script, reconciled outliers with two plant controllers, and documented data-confidence bounds on every slide. As a result, the board approved a 6 percent margin recovery plan on schedule, adding $420,000 in annualized run-rate savings.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Junior Doctor / Band 6 Nurse · STARR Delivery',
        interviewQuestion:
          'Tell us about a time you managed an urgent clinical workflow bottleneck while protecting patient safety.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['triaged', 'safety', 'protocol', 'reflect'],
        mustAvoidTraps: ['hypothetical "usually I would"', 'missing reflection'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During a winter Monday morning on our 28-bed acute medical ward last January, delayed discharge summaries stalled six morning transfers from A&E. I stepped forward to coordinate discharge flow safely. First, I triaged the six patients by clinical stability and medication complexity rather than processing charts alphabetically. Second, I weighed rushing unverified TTO prescriptions against partnering early with our ward pharmacist; I rejected rushing because anticoagulation errors pose severe readmission risk. Specifically, I completed the four straightforward summaries first, verified two high-risk warfarin plans directly with pharmacy, and updated the bed coordinator every 45 minutes. As a result, five of six discharges cleared before 13:00, reducing A&E transfer waits by 3 hours with zero medication errors. Reflecting on that shift, I introduced a 16:00 pre-discharge checklist the afternoon prior to sustain safe morning flow.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations Lead · Distributed Delivery',
        interviewQuestion:
          'Tell me about a time you unblocked a delayed cross-timezone rollout with tight SLA pressure.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['aligned', 'trade-off', 'async', 'reduced'],
        mustAvoidTraps: ['chronological diary', 'collective "we"'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last September, a client onboarding workflow spanning Lahore, London, and Austin fell 5 days behind SLA because handoff questions sat unanswered across timezone gaps. I took ownership of redesigning the async handoff. First, I mapped our last 30 tickets and identified that 70 percent of stalls came from missing billing prerequisites during intake. Second, I weighed adding mandatory live status calls against launching a structured async intake gate with a 4-hour escalation rule; I rejected daily calls because late-night overlap burned out two regional leads. Specifically, I authored the single-page intake checklist, trained eight account specialists, and tracked exception queues daily. As a result, average onboarding time dropped from 11 days to 5 days across 95 accounts within one month, lifting SLA compliance from 68 percent to 96 percent.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Chevening / Fulbright Applicant · Leadership Delivery',
        interviewQuestion:
          'Tell us about a time you mobilized a grassroots initiative despite severe time and resource constraints.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['mobilized', 'trade-off', 'impact', 'learned'],
        mustAvoidTraps: ['memorized essay tone', 'unquantified impact'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In 2024, low-income public-school students in two Rawalpindi districts lacked structured English speaking practice 6 weeks before scholarship exams. I initiated a weekend peer-coaching cohort with zero external funding. First, I partnered with two headteachers to secure free classroom access and recruited 12 university volunteers. Second, I weighed running lecture-style grammar classes against small 4-student spoken mock stations; I rejected large lectures because passive listening never builds exam fluency under pressure. Specifically, I designed a 6-week rubric packet, trained the volunteers in 2 hours, and tracked weekly speaking confidence scores. As a result, 84 students completed all six workshops, average mock fluency scores rose by 34 percent, and 19 finalists secured provincial merit scholarships — proving to me how low-cost structured rubrics scale equity.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l1',
      lessonId: 'c2-l1',
      title: 'Zero-Fabrication Redline: Cut 230w Chronological Ramble to 140w 20/60/20 Story',
      sourceResumeFacts: [
        'Event: October billing export outage affecting 18,000 monthly invoices.',
        'Your Role: Isolated timezone-rounding bug in batch worker; rejected manual CSV editing.',
        'Outcome Fact: Invoices cleared 6 hours before quarter-close cutoff with 0 duplicate charges.',
        'MISSING DATA: Exact percentage reduction in support tickets is NOT on the resume — use [VERIFY METRIC: ...].',
      ],
      requiresVerifyMetricPlaceholder: true,
      allowedVerifiedNumbers: [
        '18,000',
        '18000',
        '18,000 monthly invoices',
        '6 hours',
        '0',
        '0 duplicate charges',
        'zero',
        '48 hours',
      ],
      flawedRambleText:
        'Respected Sir, before I share my story, let me give some background about my previous company which was founded ten years ago and had several departments working on finance software in multiple cities. We used to have daily standups every morning and everyone worked really hard together. One October, our billing export stopped working for 18,000 monthly invoices just 48 hours before quarter close. We all looked at the problem and we tried different ideas, although mistakes were made earlier in the month. Eventually we found a timezone-rounding defect in the batch worker and we did not want to do manual CSV editing, so we built a deterministic backfill script instead. In the end, everyone was very happy and the invoices cleared 6 hours early with 0 duplicate charges, and overall everything became much smoother for customer support.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'Respected Sir',
          fixHint: 'Remove deferential honorific opening.',
        },
        {
          tag: 'backstory_bloat',
          offendingSubstring:
            'which was founded ten years ago and had several departments',
          fixHint: 'Delete irrelevant company history to keep setup <= 20%.',
        },
        {
          tag: 'passive_evasion',
          offendingSubstring: 'mistakes were made',
          fixHint: 'Eliminate passive blame evasion.',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'everyone was very happy',
          fixHint:
            'Replace vague happiness with verified outcomes + [VERIFY METRIC: support-ticket drop].',
        },
      ],
      mustPreserveFacts: [
        '18,000',
        'timezone-rounding',
        'backfill script',
        '6 hours',
      ],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last October, a billing export failure threatened 18,000 monthly invoices 48 hours before quarter close. Stepping in to own recovery on our finance-platform squad, I took three decisive steps. First, I audited worker logs and isolated a timezone-rounding defect inside the batch job. Second, I evaluated manual CSV patching versus building a deterministic backfill script; I rejected manual edits because human re-entry risked duplicate billing under deadline pressure. Specifically, I wrote the idempotent backfill script, validated totals against staging ledgers, and deployed the fix ahead of cutoff. As a result, all 18,000 monthly invoices cleared 6 hours early with 0 duplicate charges, and inbound finance escalations fell by [VERIFY METRIC: exact support-ticket reduction]. Looking back, I added automated timezone boundary tests to prevent repeat regressions.',
    },
    recallTitle: '90-Second 20/60/20 Architecture Recall',
    recallItems: [
      {
        id: 'c2-l1-r1',
        question:
          'What is the official STAR/SCORE time split that maximizes gradable behavioral evidence?',
        options: [
          '20% Situation/Stakes, 60% personal "I" Actions & trade-offs, 20% quantified Result',
          '60% Situation/Background, 20% Action, 20% Result',
          '10% Situation, 20% Action, 70% company history',
          '50% Team Org Chart, 50% Hypothetical philosophy',
        ],
        correctAnswer:
          '20% Situation/Stakes, 60% personal "I" Actions & trade-offs, 20% quantified Result',
        errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
        explanation:
          'Capping Situation at 20% protects the 60% Action core where hiring committees score Ownership and Trade-Off Rigor.',
      },
      {
        id: 'c2-l1-r2',
        question:
          'If a supporting outcome number is NOT verified in your notes during prep or redline surgery, what must you do?',
        options: [
          'Insert an honest [VERIFY METRIC: ...] placeholder instead of inventing a fake percentage.',
          'Guess a dramatic number like 87% so the story sounds impressive.',
          'Delete the Result section completely.',
          'Replace the Result with "everyone was very happy."',
        ],
        correctAnswer:
          'Insert an honest [VERIFY METRIC: ...] placeholder instead of inventing a fake percentage.',
        errorGenomeId: 'eg_car_02_result_metric_amputation',
        explanation:
          'Zero-fabrication honesty protects you under Bar-Raiser follow-up scrutiny where invented numbers quickly unravel.',
      },
      {
        id: 'c2-l1-r3',
        question:
          'Which detail belongs in Sentence 1 of a Strong-Hire 20/60/20 opener?',
        options: [
          'Dated timeframe + concrete stakes/constraint',
          'Full university graduation history',
          'A deferential "Respected Sir" apology',
          'Every software library your team ever installed',
        ],
        correctAnswer: 'Dated timeframe + concrete stakes/constraint',
        errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
        explanation:
          'Opening with when it happened and what was at stake hooks the interviewer immediately.',
      },
    ],
  },

  /* ── C2-L2: Individual "I" vs. Collective "We" Ownership Surgery ── */
  {
    lessonId: 'c2-l2',
    hiringContextLabel: 'Bar-Raiser Ownership Gate · "I" vs "We"',
    frameworkLabel: 'Ownership & Agency Ratio >= 1.5',
    timeBudgetLabel: '100s Ownership Drill',
    leanNoTrap:
      'Using collective "we" across every action sentence out of cultural modesty ("we debugged", "we decided", "we delivered"), leaving the interviewer unable to credit a single personal decision.',
    barRaiserShift:
      'Acknowledge team size once in the setup ("On a 5-person squad..."), then use crisp first-person "I" action verbs for every decision, analysis, and trade-off you personally owned.',
    briefingAudioScript:
      'Saying "I" in a structured interview is not arrogance; it is analytical clarity. Credit the team once in your setup, then tell the committee exactly what you personally diagnosed, chose, and delivered.',
    microCheck: {
      question:
        'How do Strong-Hire candidates balance team respect with Amazon/McKinsey individual Ownership rubrics?',
      trapOption:
        'Use "we" for every verb so they never sound boastful to senior interviewers.',
      shiftOption:
        'Credit the team briefly in one setup clause, then switch strictly to first-person "I" verbs for their personal decisions and deliverables.',
      explanation:
        'Brief team acknowledgment shows collaboration while crisp "I" verbs give the panel clear evidence to score Ownership >= 4.0.',
    },
    urduBriefingGloss:
      'انٹرویو میں "I" کہنا تکبر نہیں بلکہ واضح ذمہ داری کا ثبوت ہے — ٹیم کا ذکر ایک بار کریں اور اپنے ذاتی فیصلے "I" سے بیان کریں۔',
    contrastTitle: 'Collective "We"-Shielding vs. Isolated Personal Agency',
    ioRationale:
      'BARS Ownership rubrics legally require observable individual behavior; interviewers cannot infer your role from plural "we" verbs.',
    trapLabel: 'Collective "We"-Shielding (Bar-Raiser Veto)',
    trapQuote:
      '"We saw customer churn rising, so we analyzed the survey responses together, we redesigned the onboarding emails, and we managed to retain more clients."',
    trapWhy:
      'Ratio 0.0 ("I": 0 vs "We": 4) — impossible to tell if the candidate led the fix or merely attended meetings.',
    modelLabel: 'Strong-Hire Individual Ownership',
    modelQuote:
      '"On a four-person growth pod, I owned diagnosing why 30-day churn jumped from 8 percent to 15 percent. Specifically, I segmented 600 churned accounts, discovered 62 percent dropped before connecting their first integration, and I built a 3-step guided setup flow instead of sending longer reminder emails. As a result, 30-day activation rose by 24 percent within six weeks."',
    modelGender: 'male',
    modelWhy:
      'Credits the 4-person pod once, then delivers four concrete "I" decisions plus a rejected option and verified lift.',
    urduContrastiveNote:
      'ہر جملے میں "We" بولنے سے انٹرویو لینے والے کو آپ کا ذاتی کردار معلوم نہیں ہوتا؛ اپنے حصے کے کام کے لیے صاف "I" استعمال کریں۔',
    keyTakeawayRule:
      'Maintain an "I"-to-"We" Agency Ratio >= 1.5 across every behavioral response.',
    verificationCheck: {
      question:
        'Which verb rewrite best converts "We fixed the reporting errors" into Bar-Raiser Ownership signal?',
      options: [
        '"I audited 14 broken SQL joins, wrote unit validation tests, and cut weekly report errors from 11 to 0."',
        '"The reporting errors were thankfully resolved by our hardworking unit."',
        '"We all collaborated harmoniously to make reports nicer."',
      ],
      correctAnswer:
        '"I audited 14 broken SQL joins, wrote unit validation tests, and cut weekly report errors from 11 to 0."',
      explanation:
        'Active first-person verbs paired with verifiable scope and baseline-to-zero outcome prove undeniable ownership.',
    },
    triageTitle: 'Ownership Pronoun & Agency Audit',
    triageInstruction:
      'Sort each excerpt into Collective "We" Masking or Clear Personal Ownership.',
    triageCategories: ['Collective "We" Masking', 'Clear Personal Ownership'],
    triageItems: [
      {
        id: 'c2-l2-t1',
        candidateSnippet:
          '"We noticed the triage queue backing up, so we split shifts and we updated the whiteboard."',
        contextTag: 'Action Core',
        correctCategory: 'Collective "We" Masking',
        dimensionCode: 'Ownership & Agency',
        explanation:
          'Three plural verbs hide whether you initiated the shift split or simply followed instructions.',
      },
      {
        id: 'c2-l2-t2',
        candidateSnippet:
          '"Working alongside two QA engineers, I designed the regression test matrix and personally resolved the 3 blocking auth defects."',
        contextTag: 'Action Core',
        correctCategory: 'Clear Personal Ownership',
        dimensionCode: 'Ownership & Agency',
        explanation:
          'Respects collaborators while cleanly delineating your exact engineering deliverable.',
      },
      {
        id: 'c2-l2-t3',
        candidateSnippet:
          '"I proposed shelving the low-impact dashboard widgets so my two analysts could focus exclusively on the CFO margin audit."',
        contextTag: 'Trade-Off',
        correctCategory: 'Clear Personal Ownership',
        dimensionCode: 'Ownership & Agency',
        explanation:
          'Demonstrates clear scoping initiative and explicit resource prioritization.',
      },
      {
        id: 'c2-l2-t4',
        candidateSnippet:
          '"Our team worked really closely together and we eventually figured out what the client wanted."',
        contextTag: 'Action Core',
        correctCategory: 'Collective "We" Masking',
        dimensionCode: 'Ownership & Agency',
        explanation:
          'Vague teamwork phrasing provides zero scoreable individual action evidence.',
      },
    ],
    studioTitle: 'C2-L2 · Individual "I" Ownership & Redline Workbench',
    studioInstructions:
      'Deliver an ownership story with an "I"-to-"We" ratio >= 1.5, then perform Zero-Fabrication Redline Surgery to strip collective shielding.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Amazon LP Ownership',
        interviewQuestion:
          'Tell me about a time you stepped beyond your assigned tickets to fix a systemic product or reliability gap.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['owned', 'audited', 'rejected', 'reduced'],
        mustAvoidTraps: ['collective "we"', 'no metric'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Last August, while building user-profile features on a five-engineer team, I noticed CI build failures were stalling merges across every squad for 40 minutes a day. Although DevOps sat outside my sprint scope, I took personal ownership of fixing the bottleneck. First, I profiled 50 recent pipeline runs and traced 68 percent of flaky failures to shared mutable database seeds. Second, I weighed upgrading larger CI runners against isolating ephemeral test schemas; I rejected bigger hardware because throwing spend at shared state would leave race conditions intact. Specifically, I refactored the test harness to spin up isolated per-worker schemas and documented the pattern for 14 engineers. As a result, CI failure rates dropped from 31 percent to 4 percent within two weeks, saving roughly 18 engineering hours weekly.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Product & Strategy · Individual Initiative',
        interviewQuestion:
          'Tell me about a time you spotted an unowned commercial leak and personally drove the turnaround.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['categorized', 'rejected', 'playbook', 'renewals'],
        mustAvoidTraps: ['collective "we"', 'vague result'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'In Q3 last year, working in a three-analyst commercial team, I spotted that enterprise renewal quotes were taking 12 days to clear legal review, risking $1.2 million in quarterly renewals. Even though contract ops sat outside my analytics remit, I took ownership of closing the lag. First, I categorized 45 delayed contracts and found 76 percent stalled on two recurring indemnity clauses. Second, the core trade-off was hiring outside counsel versus drafting pre-approved fallback clauses with our General Counsel; I rejected external counsel because legal spend would jump 3x without fixing internal turnaround. Specifically, I drafted a 1-page clause playbook, piloted it on 10 live renewals, and trained six account executives. As a result, average approval time dropped from 12 days to 3 days, securing 94 percent on-time renewals that quarter.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Personal Clinical Initiative',
        interviewQuestion:
          'Tell us about a time you personally took initiative to improve patient care beyond your routine shift duties.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['audited', 'protocol', 'safety', 'reflect'],
        mustAvoidTraps: ['collective "we"', 'hypothetical drift'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During my medical rotation on an elderly care ward last October, I noticed repeated delays in updating family members after consultant ward rounds, driving anxious evening phone calls. Working alongside our nursing team, I took personal ownership of improving family communication. First, I audited 25 consecutive admissions and found 64 percent lacked a documented next-of-kin update within 24 hours. Second, I weighed adding a long written leaflet against creating a structured 3-minute afternoon call slot tagged directly on our ward board; I rejected leaflets alone because distressed relatives needed live two-way reassurance. Specifically, I piloted the board marker, briefed junior colleagues during Monday handover, and logged completed calls consistently. As a result, documented 24-hour family updates rose from 36 percent to 88 percent over six weeks, cutting evening switchboard interruptions in half. Reflecting on this project reinforced how small visual cues protect compassionate NHS care.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Cross-Team Ownership',
        interviewQuestion:
          'Tell me about a time you stepped in to own a failing remote process nobody else was tracking.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['audited', 'designed', 'rejected', 'reduced'],
        mustAvoidTraps: ['collective "we"', 'unquantified result'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last May, on a distributed support team spanning four countries, I noticed customer refund escalations bounced between billing and operations for an average of 9 days because neither side owned final approval. I volunteered to own the end-to-end redesign. First, I audited 80 stalled tickets and identified that 85 percent were under $150 and required zero finance-director sign-off. Second, I weighed requesting extra finance headcount against proposing a tiered auto-approval matrix with weekly spot audits; I rejected hiring because headcount approval would take 4 months while CSAT was sliding. Specifically, I authored the tier-limit SOP, secured finance sign-off in one 25-minute review, and built a macro routing tracker. As a result, refund resolution dropped from 9 days to 36 hours across 300 monthly cases, lifting billing CSAT from 74 percent to 91 percent.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Fellowship Panel · Grassroots Ownership',
        interviewQuestion:
          'Tell us about a time you identified an overlooked community problem and personally led a measurable solution.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['identified', 'built', 'rejected', 'impact'],
        mustAvoidTraps: ['collective "we"', 'generic idealism'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In early 2025, while volunteering at a maternal clinic outside Multan, I noticed 45 percent of expectant mothers missed their third-trimester anemia follow-ups due to confusing paper appointment cards. I took personal ownership of fixing retention without adding clinic budget. First, I interviewed 20 mothers in the waiting room and learned Urdu voice reminders worked far better than dense English appointment slips. Second, I weighed printing expensive color booklets against launching a simple WhatsApp voice-note reminder workflow managed by two clinic receptionists; I rejected booklets because literacy barriers still left dates misread. Specifically, I recorded clear 30-second Urdu voice templates, set up a simple weekly reminder sheet, and tracked attendance over 10 weeks. As a result, follow-up attendance rose from 55 percent to 82 percent across 160 mothers, confirming how human-centered design unlocks public-health impact.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l2',
      lessonId: 'c2-l2',
      title: 'Zero-Fabrication Redline: Convert "We"-Shielded CI Outage into Personal Ownership',
      sourceResumeFacts: [
        'Context: 5-engineer team; CI build failures delayed merges 40 minutes per day.',
        'Personal Action: Profiled 50 pipeline runs; isolated shared mutable database seeds; rejected bigger hardware runners.',
        'Verified Result: Failure rate dropped from 31% to 4% within 2 weeks.',
      ],
      requiresVerifyMetricPlaceholder: false,
      allowedVerifiedNumbers: [
        '5-engineer',
        '5',
        '40 minutes',
        '50',
        '50 pipeline runs',
        '31%',
        '31 percent',
        '4%',
        '4 percent',
        '2 weeks',
        'two weeks',
      ],
      flawedRambleText:
        'Sorry to bother you with technical details, but last summer on our 5-engineer team we had a very frustrating issue where CI builds were failing and delaying merges by 40 minutes every day. We all complained about it during sprint meetings, and we looked at 50 pipeline runs together to see why things were broken. Eventually we noticed shared mutable database seeds were causing collisions. We thought about buying bigger hardware runners, but we did not go that route and instead we changed the test harness to use isolated test schemas. In the end, things got way better and our failure rate dropped from 31% to 4% within 2 weeks, and everyone thanked us for helping out.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'Sorry to bother you',
          fixHint: 'Remove apologetic opener immediately.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we looked at 50 pipeline runs together',
          fixHint: 'Replace plural "we" with your personal "I profiled 50 pipeline runs".',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we changed the test harness',
          fixHint: 'Use first-person "I refactored the test harness".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'things got way better',
          fixHint: 'Cut filler praise and keep the verified 31% to 4% metric sharp.',
        },
      ],
      mustPreserveFacts: [
        '40 minutes',
        '50 pipeline runs',
        'isolated',
        '31%',
        '4%',
      ],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last summer, on a 5-engineer team, flaky CI builds stalled merges by 40 minutes per day across the squad. Stepping outside my sprint tickets, I took personal ownership of diagnosing the root cause. First, I profiled 50 pipeline runs and isolated shared mutable database seeds creating parallel race conditions. Second, I evaluated buying bigger hardware runners against refactoring the test harness into isolated per-worker schemas; I rejected bigger hardware because extra compute would mask concurrency bugs without eliminating collisions. Specifically, I rewrote the schema isolation setup, verified deterministic runs across all core suites, and documented the pattern for peers. As a result, build failure rates dropped from 31% to 4% within 2 weeks, restoring fast daily merges without extra infrastructure spend.',
    },
    recallTitle: '90-Second Ownership Agency Recall',
    recallItems: [
      {
        id: 'c2-l2-r1',
        question:
          'What happens on a Big Tech Bar-Raiser rubric when a candidate answers using 80% collective "we" verbs?',
        options: [
          'Ownership is capped below the Bar-Raiser floor, triggering a Lean-No / Veto regardless of fluency.',
          'The candidate receives bonus points for extreme modesty.',
          'The panel assumes the candidate led the entire project automatically.',
          'Pronoun choice is never noticed by structured committees.',
        ],
        correctAnswer:
          'Ownership is capped below the Bar-Raiser floor, triggering a Lean-No / Veto regardless of fluency.',
        errorGenomeId: 'eg_car_01_collective_we_masking',
        explanation:
          'Structured committees only score observable personal actions; collective "we" masks individual contribution.',
      },
      {
        id: 'c2-l2-r2',
        question:
          'How do you respect your teammates without diluting your own "I" Agency Ratio?',
        options: [
          'Name the team size/partners once in setup, then use crisp "I" verbs for every personal decision.',
          'Avoid mentioning that you ever worked on a team.',
          'Alternate "we" and "they" in every sentence.',
          'Start with "Sorry to take credit, Sir..."',
        ],
        correctAnswer:
          'Name the team size/partners once in setup, then use crisp "I" verbs for every personal decision.',
        errorGenomeId: 'eg_car_01_collective_we_masking',
        explanation:
          'One brief setup acknowledgment honors collaboration while keeping Action evidence cleanly attributed to you.',
      },
      {
        id: 'c2-l2-r3',
        question:
          'Which phrase demonstrates the strongest Bar-Raiser Ownership signal?',
        options: [
          '"I audited the root cause, rejected Option B on safety grounds, and shipped the fix."',
          '"We kind of looked into it together when time allowed."',
          '"The issue was fixed after several meetings."',
          '"Usually I would take responsibility if asked."',
        ],
        correctAnswer:
          '"I audited the root cause, rejected Option B on safety grounds, and shipped the fix."',
        errorGenomeId: 'eg_car_01_collective_we_masking',
        explanation:
          'Combines active first-person diagnosis, explicit trade-off reasoning, and concrete execution.',
      },
    ],
  },

  /* ── C2-L3: Quantifying Impact Without Fabricated Metrics ── */
  {
    lessonId: 'c2-l3',
    hiringContextLabel: 'Impact Evidence · Baseline-to-Outcome Deltas',
    frameworkLabel: 'Zero-Fabrication Quantification',
    timeBudgetLabel: '100s Metric Impact Drill',
    leanNoTrap:
      'Either ending with vague feelings ("everyone was thrilled, process improved") OR inventing fake precision ("boosted productivity by 94.7%") that collapses under 1 follow-up question.',
    barRaiserShift:
      'Use honest baseline-to-outcome deltas (time saved, error rate, caseload volume, SLA compliance) — and if a number is unverified during prep, flag [VERIFY METRIC] rather than hallucinating.',
    briefingAudioScript:
      'Hiring committees distrust both extremes: vague happy endings and fake decimal percentages. Anchor your Result in honest before-and-after deltas across time, volume, or quality that you can defend calmly.',
    microCheck: {
      question:
        'You improved a chaotic manual spreadsheet workflow, but never tracked exact revenue impact. What is the strongest credible metric?',
      trapOption:
        'Claim it increased company revenue by 63.4% so the Result sounds senior.',
      shiftOption:
        'Quantify honest operational volume and time saved (e.g., cut weekly reconciliation from 6 hours to 45 minutes across 120 records, eliminating 4–5 manual errors per week).',
      explanation:
        'Operational time, throughput, and error deltas are verifiable, honest, and fully respected on global BARS rubrics.',
    },
    urduBriefingGloss:
      'نہ مبہم جملے ("سب خوش ہو گئے") بولیں اور نہ فرضی فیصد گھڑیں — وقت، تعداد یا غلطیوں میں حقیقی قبل و بعد کا فرق بتائیں۔',
    contrastTitle: 'Vague Happy Ending vs. Honest Baseline-to-Outcome Delta',
    ioRationale:
      'Quantified before-and-after anchors prove causal impact while honest scoping survives deep follow-up questioning on how you measured success.',
    trapLabel: 'Amputated / Vague Outcome (Impact <= 2.5)',
    trapQuote:
      '"After I reorganized the ticketing queue, everything ran much faster, customers stopped complaining as much, and my supervisor praised my work."',
    trapWhy:
      'Zero baseline, zero volume, zero measurable change — leaves Impact Quantification under 3.0.',
    modelLabel: 'Strong-Hire Operational Delta',
    modelQuote:
      '"As a result, first-response time dropped from 18 hours to 3 hours across roughly 240 weekly tickets, cutting repeat follow-ups by a third without adding headcount."',
    modelGender: 'female',
    modelWhy:
      'Exact before/after time delta + honest order-of-magnitude volume ("roughly 240", "by a third") feels credible and verifiable.',
    urduContrastiveNote:
      '"سب بہتر ہو گیا" کہنے کے بجائے پہلے کا وقت یا تعداد اور بعد کا واضح فرق بتائیں، چاہے وہ قریبی ایماندارانہ اندازہ ہو۔',
    keyTakeawayRule:
      'Every Result needs at least ONE honest delta: Before -> After + Scale/Volume.',
    verificationCheck: {
      question:
        'Which metric phrasing holds up best when a Bar-Raiser asks "How exactly did you calculate that number?"',
      options: [
        '"Across roughly 150 monthly patient referrals, triage turnaround fell from 5 days to 2 days based on our clinic intake log."',
        '"It boosted overall clinic efficiency by exactly 91.62 percent across the region."',
        '"My colleagues felt it was significantly smoother."',
      ],
      correctAnswer:
        '"Across roughly 150 monthly patient referrals, triage turnaround fell from 5 days to 2 days based on our clinic intake log."',
      explanation:
        'Naming the data source (intake log) and before/after delta makes your metric immediately defensible.',
    },
    triageTitle: 'Metric Credibility & Hallucination Triage',
    triageInstruction:
      'Classify each closing Result as Vague Amputation, Fabricated Risk, or Credible Baseline Delta.',
    triageCategories: [
      'Vague Amputation',
      'Fabricated Risk',
      'Credible Baseline Delta',
    ],
    triageItems: [
      {
        id: 'c2-l3-t1',
        candidateSnippet:
          '"Overall, the dashboard looked cleaner and stakeholders appreciated my effort."',
        contextTag: 'Closing Result',
        correctCategory: 'Vague Amputation',
        dimensionCode: 'Impact Quantification',
        explanation:
          'Appreciation is not a measurable business or clinical outcome.',
      },
      {
        id: 'c2-l3-t2',
        candidateSnippet:
          '"My small UI tweak single-handedly increased global company profit by 88.43% in one week."',
        contextTag: 'Closing Result',
        correctCategory: 'Fabricated Risk',
        dimensionCode: 'Credibility',
        explanation:
          'Implausible attribution and fake decimal precision trigger immediate skepticism.',
      },
      {
        id: 'c2-l3-t3',
        candidateSnippet:
          '"Weekly inventory reconciliation dropped from 5 hours to 50 minutes across 1,800 SKUs, freeing half a day every Friday."',
        contextTag: 'Closing Result',
        correctCategory: 'Credible Baseline Delta',
        dimensionCode: 'Impact Quantification',
        explanation:
          'Clear before/after time delta anchored in real SKU volume.',
      },
      {
        id: 'c2-l3-t4',
        candidateSnippet:
          '"Discharge summary completion before noon rose from 40% to 85% across 60 ward discharges in our four-week audit."',
        contextTag: 'Closing Result',
        correctCategory: 'Credible Baseline Delta',
        dimensionCode: 'Impact Quantification',
        explanation:
          'Verifiable audit timeframe, sample size, and baseline-to-outcome improvement.',
      },
    ],
    studioTitle: 'C2-L3 · Credible Impact Quantification & Zero-Fabrication Lab',
    studioInstructions:
      'Practice delivering honest before-and-after metrics in your active track, then complete the Redline Surgery preserving ONLY verified facts and inserting [VERIFY METRIC].',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Measurable Engineering Impact',
        interviewQuestion:
          'Tell me about an optimization or automation project where you proved clear measurable impact.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['measured', 'baseline', 'rejected', 'reduced'],
        mustAvoidTraps: ['unquantified praise', 'invented decimals'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last February, our analytics export endpoint timed out whenever enterprise customers downloaded more than 10,000 rows, generating 25 support escalations weekly. I took ownership of fixing the bottleneck and establishing a real baseline first. First, I instrumented memory profiling and discovered the endpoint loaded full ORM objects into RAM before CSV serialization. Second, I weighed moving exports onto a separate microservice against implementing server-side cursor streaming inside our existing service; I rejected a separate microservice because deployment overhead would add 3 weeks with no streaming benefit. Specifically, I built cursor-based chunk streaming with progress webhooks and benchmarked 100,000-row exports in staging. As a result, peak memory usage dropped by 78 percent, 50,000-row exports fell from 42 seconds to 6 seconds, and weekly export tickets fell from 25 to 1.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Business / Finance Analyst · Value Quantification',
        interviewQuestion:
          'Tell me about a time your analysis unlocked measurable cost savings or revenue lift.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['baseline', 'trade-off', 'saved', 'result'],
        mustAvoidTraps: ['vague happiness', 'fake precision'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Last Q2, our regional logistics unit saw freight costs climb 19 percent without an obvious fuel spike. I owned isolating the leakage before quarterly budgets locked. First, I reconciled six months of carrier invoices across 1,400 shipments and discovered 28 percent of partial loads shipped on next-day air simply because default ERP settings were never updated. Second, I weighed renegotiating carrier rates immediately against fixing dispatch consolidation rules first; I rejected immediate renegotiation because we lacked clean volume leverage until waste was removed. Specifically, I built a 48-hour consolidation rule for non-urgent orders and piloted it across our two busiest hubs. As a result, expedited air share dropped from 28 percent to 9 percent within 6 weeks, saving $38,000 per month with zero SLA breaches.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Quality Improvement (QIP) Audit',
        interviewQuestion:
          'Tell us about a clinical audit or quality improvement change where you measured real patient impact.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['audit', 'baseline', 'safety', 'reflect'],
        mustAvoidTraps: ['no audit numbers', 'hypothetical drift'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During my respiratory placement last autumn, our clinic noticed inhaler-technique reviews were inconsistently recorded for COPD patients, risking avoidable winter admissions. I led a two-cycle quality improvement audit. First, I reviewed 50 baseline clinic notes and found only 34 percent documented a live spacer check. Second, I weighed printing long policy memos against embedding a 3-tick inhaler prompt inside our electronic clinic template plus a 5-minute nurse refresher; I rejected policy memos because busy clinicians rarely read extra attachments mid-clinic. Specifically, I built the template snippet with IT governance approval and re-audited 50 notes four weeks later. As a result, documented inhaler checks rose from 34 percent to 86 percent, and two patients had critical steroid-inhaler misuse corrected on the spot. Reflecting on this QIP taught me to measure baseline compliance before proposing workflow fixes.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Throughput & SLA Metrics',
        interviewQuestion:
          'Tell me about a workflow bottleneck you quantified and improved across a distributed team.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['measured', 'reduced', 'rejected', 'result'],
        mustAvoidTraps: ['vague smoother', 'collective "we"'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last winter, our remote vendor-onboarding queue averaged 14 business days across 60 monthly partners, delaying campaign launches. I took ownership of cutting cycle time using hard queue telemetry. First, I timestamped every handoff across 50 recent onboardings and found 65 percent of total wait time sat inside incomplete tax-compliance forms. Second, I weighed hiring an extra coordinator against launching a self-serve validation checklist that blocked submission until required IDs attached; I rejected adding headcount because manual chasing would never fix upstream form errors. Specifically, I configured the automated validation form and recorded a 90-second Loom walkthrough for partners. As a result, incomplete submissions dropped from 62 percent to 11 percent, cutting average onboarding from 14 days to 5 days across 180 partners in Q1.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Scholarship Panel · Evidence-Backed Impact',
        interviewQuestion:
          'Tell us about a research or community project where you tracked measurable outcomes rigorously.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['baseline', 'measured', 'rejected', 'result'],
        mustAvoidTraps: ['unverified hype', 'vague passion'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In 2024, I led a university solar-literacy drive for 120 rural households in southern Punjab where frequent inverter battery failures wiped out annual family savings. First, I surveyed 40 baseline households and found 70 percent over-discharged batteries daily due to uncalibrated voltage cutoffs. Second, I weighed distributing technical English manuals against running hands-on 45-minute Urdu calibration workshops with local technicians; I rejected manuals because households needed live voltage demonstrations on their own units. Specifically, I trained six local technicians, created a pictorial Urdu cutoff chart, and ran 6-month phone follow-ups across 90 participating homes. As a result, early battery replacements fell from 38 percent to 12 percent over six months, saving participating families roughly PKR 35,000 each while creating paid local maintenance work.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l3',
      lessonId: 'c2-l3',
      title: 'Zero-Fabrication Redline: Enforce Honest [VERIFY METRIC] vs. Invented Numbers',
      sourceResumeFacts: [
        'Context: 1,400 regional carrier shipments audited over 6 months.',
        'Action: Isolated default ERP setting sending non-urgent partial loads via next-day air; rejected early carrier renegotiation; piloted 48-hour consolidation rule.',
        'Verified Outcome: Expedited air share dropped from 28% to 9% in 6 weeks.',
        'MISSING DATA: Exact monthly dollar savings is NOT verified on this draft — insert [VERIFY METRIC: monthly savings]. Do NOT invent a dollar figure!',
      ],
      requiresVerifyMetricPlaceholder: true,
      allowedVerifiedNumbers: [
        '1,400',
        '1400',
        '6 months',
        '48-hour',
        '48',
        '28%',
        '28 percent',
        '9%',
        '9 percent',
        '6 weeks',
        'six weeks',
        'zero',
        '0',
      ],
      flawedRambleText:
        'Dear Sir, last year our logistics company was dealing with high shipping expenses and our team had lots of weekly meetings to figure out what was going wrong. We looked through 1,400 shipments from 6 months and we noticed that mistakes were made in our ERP settings so lots of partial orders went by next-day air. We thought about negotiating with carriers right away, but instead we piloted a 48-hour consolidation rule. Eventually, expedited air share dropped from 28% to 9% in 6 weeks, and honestly everyone was super happy because it saved a ton of money and made operations much nicer.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'Dear Sir',
          fixHint: 'Remove formal letter salutation in spoken interview delivery.',
        },
        {
          tag: 'passive_evasion',
          offendingSubstring: 'mistakes were made',
          fixHint: 'State the factual root cause directly without passive evasion.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we piloted a 48-hour consolidation rule',
          fixHint: 'Switch to personal "I piloted a 48-hour consolidation rule".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'saved a ton of money',
          fixHint:
            'Replace vague claim with [VERIFY METRIC: exact monthly freight savings] without inventing a number.',
        },
      ],
      mustPreserveFacts: ['1,400', '48-hour', '28%', '9%', '6 weeks'],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last year, rising freight spend across our regional hubs lacked a clear root cause ahead of quarterly budgeting. Stepping in to own the audit, I reconciled 1,400 carrier shipments across 6 months and isolated a default ERP setting routing non-urgent partial loads onto next-day air. Next, I weighed immediate carrier rate renegotiation against fixing internal dispatch rules first; I rejected early renegotiation because we lacked clean volume discipline until waste was eliminated. Specifically, I designed and piloted a 48-hour consolidation rule across our busiest lanes with zero delivery delays. As a result, expedited air share dropped from 28% to 9% within 6 weeks, cutting freight spend by [VERIFY METRIC: exact monthly freight savings] and giving procurement verified leverage for annual carrier renewals.',
    },
    recallTitle: '90-Second Credible Impact Recall',
    recallItems: [
      {
        id: 'c2-l3-r1',
        question:
          'What are the two failure modes on Impact Quantification that hurt candidates most?',
        options: [
          'Vague happy endings with zero numbers, OR inventing fake precision that fails follow-up verification.',
          'Naming time saved in hours instead of percentages.',
          'Citing the clinic or system log where a baseline came from.',
          'Using honest order-of-magnitude phrasing like "roughly 120 monthly cases."',
        ],
        correctAnswer:
          'Vague happy endings with zero numbers, OR inventing fake precision that fails follow-up verification.',
        errorGenomeId: 'eg_car_02_result_metric_amputation',
        explanation:
          'Honest baseline-to-outcome deltas beat both vague generalizations and fabricated metrics.',
      },
      {
        id: 'c2-l3-r2',
        question:
          'If you do not have direct revenue numbers in an engineering, clinical, or student role, what credible deltas prove high impact?',
        options: [
          'Turnaround time, error/incident rate, caseload throughput, SLA compliance, or weekly hours saved.',
          'Only global company share price.',
          'Compliments received during farewell lunches.',
          'Fabricated dollar figures.',
        ],
        correctAnswer:
          'Turnaround time, error/incident rate, caseload throughput, SLA compliance, or weekly hours saved.',
        errorGenomeId: 'eg_car_02_result_metric_amputation',
        explanation:
          'Operational and clinical quality deltas are gold-standard evidence across every hiring bar.',
      },
      {
        id: 'c2-l3-r3',
        question:
          'Why does SpeakUp require [VERIFY METRIC: ...] during Redline Surgery when source facts omit a number?',
        options: [
          'To train zero-fabrication discipline so you verify real figures before interview day rather than hallucinating.',
          'Because hiring managers dislike numbers.',
          'To increase word count artificially.',
          'Because brackets automatically raise your BARS score without real actions.',
        ],
        correctAnswer:
          'To train zero-fabrication discipline so you verify real figures before interview day rather than hallucinating.',
        errorGenomeId: 'eg_car_02_result_metric_amputation',
        explanation:
          'Unverified hallucinations are an instant trust-breaker in structured Bar-Raiser and NHS interviews.',
      },
    ],
  },

  /* ── C2-L4: Honest Failure & System Recovery Without Self-Sabotage ── */
  {
    lessonId: 'c2-l4',
    hiringContextLabel: 'Earn Trust & Duty of Candour · Honest Failure',
    frameworkLabel: 'Candour -> Fast Mitigation -> System Safeguard',
    timeBudgetLabel: '105s Failure & Growth Story',
    leanNoTrap:
      'Either using passive blame-shifting ("mistakes were made", "requirements changed") OR offering a fake humble-brag ("my biggest failure is working too hard").',
    barRaiserShift:
      'Own a real, non-catastrophic personal miss directly in Sentence 2 ("I missed X because I skipped Y"), explain rapid transparent mitigation, and finish with the permanent system safeguard you installed.',
    briefingAudioScript:
      'When asked about a real failure, interviewers are testing Earn Trust and Growth, not perfection. Name your exact personal miss without excuses, show how fast you escalated and fixed it, and close on the lasting safeguard you built.',
    microCheck: {
      question:
        'Which framing passes Amazon Earn Trust, McKinsey Growth, and UK NHS Duty of Candour simultaneously?',
      trapOption:
        '"Honestly I am a perfectionist who double-checks too much, though once a deadline was missed because QA changed specs."',
      shiftOption:
        '"I missed an edge-case validation check because I rushed under deadline; I alerted my lead within 30 minutes, patched the impact that afternoon, and built an automated checklist that prevented repeat misses."',
      explanation:
        'Direct personal ownership + rapid mitigation + durable system safeguard signals senior maturity and psychological safety.',
    },
    urduBriefingGloss:
      'غلطی کے سوال پر بہانے یا جھوٹی تعریف ("میں بہت محنتی ہوں") کے بجائے صاف "I missed..." کہیں، فوری تدارک بتائیں، اور مستقل حفاظتی نظام پر اختتام کریں۔',
    contrastTitle: 'Passive Accountability Evasion vs. High-Trust Recovery',
    ioRationale:
      'Psychological safety research shows high-performing teams rely on rapid candour and systemic post-mortems rather than defensive blame deflection.',
    trapLabel: 'Passive Evasion & Blame Deflection',
    trapQuote:
      '"Well, specifications kept shifting late in the sprint, so unfortunately a migration bug happened and the release deadline was missed across the team."',
    trapWhy:
      'Passive verbs ("bug happened", "deadline was missed") signal low accountability and blame externalization.',
    modelLabel: 'Strong-Hire Direct Ownership & System Fix',
    modelQuote:
      '"I skipped writing a staging rollback test because I assumed the column rename was minor — that judgment call broke nightly sync for 2 hours. I owned the miss immediately in our incident channel, rolled back safely in 25 minutes, and added a mandatory pre-merge rollback check that eliminated migration regressions over the next 9 months."',
    modelGender: 'male',
    modelWhy:
      'Zero excuses, immediate escalation, concrete recovery time, and lasting team-wide preventive mechanism.',
    urduContrastiveNote:
      '"غلطی ہو گئی" یا "ٹیم کی وجہ سے تاخیر ہوئی" کہنے کے بجائے صاف اپنی کوتاہی تسلیم کریں اور وہ مستقل چیک لسٹ بتائیں جو آپ نے بعد میں بنائی۔',
    keyTakeawayRule:
      'Direct "I missed X" + Fast Transparent Mitigation + Permanent System Safeguard.',
    verificationCheck: {
      question:
        'Why should a failure story ALWAYS end on a system safeguard rather than just "I promised to be more careful next time"?',
      options: [
        'Good intentions fail under pressure; senior candidates convert mistakes into repeatable checklists, tests, or peer reviews.',
        'Because interviewers prefer longer endings.',
        'Because promising to be careful is grammatically informal.',
      ],
      correctAnswer:
        'Good intentions fail under pressure; senior candidates convert mistakes into repeatable checklists, tests, or peer reviews.',
      explanation:
        'Systemic prevention proves durable learning that protects the entire team, not just personal willpower.',
    },
    triageTitle: 'Candour vs. Evasion Triage',
    triageInstruction:
      'Classify each failure response as Passive/Humble-Brag Trap or High-Trust System Learning.',
    triageCategories: ['Passive / Humble-Brag Trap', 'High-Trust System Learning'],
    triageItems: [
      {
        id: 'c2-l4-t1',
        candidateSnippet:
          '"My biggest mistake is caring too deeply about quality and staying late to perfect every slide."',
        contextTag: 'Failure Opening',
        correctCategory: 'Passive / Humble-Brag Trap',
        dimensionCode: 'Earn Trust',
        explanation:
          'Fake humble-brags signal low self-awareness and immediately erode committee trust.',
      },
      {
        id: 'c2-l4-t2',
        candidateSnippet:
          '"I misread the currency unit on one supplier sheet; I alerted our director before the client call, corrected the model in 40 minutes, and added automated unit assertions."',
        contextTag: 'Failure Recovery',
        correctCategory: 'High-Trust System Learning',
        dimensionCode: 'Earn Trust',
        explanation:
          'Direct personal miss, zero blame, fast containment, and permanent automated guardrail.',
      },
      {
        id: 'c2-l4-t3',
        candidateSnippet:
          '"Unfortunately, the patient handout fell through the cracks because the clinic was very short-staffed that morning."',
        contextTag: 'Clinical Miss',
        correctCategory: 'Passive / Humble-Brag Trap',
        dimensionCode: 'Duty of Candour',
        explanation:
          '"Fell through the cracks" evades personal accountability.',
      },
      {
        id: 'c2-l4-t4',
        candidateSnippet:
          '"I realized my verbal discharge instructions were too technical, called the patient’s daughter that afternoon to clarify doses cleanly, and started using teach-back on every discharge."',
        contextTag: 'Clinical Recovery',
        correctCategory: 'High-Trust System Learning',
        dimensionCode: 'Duty of Candour',
        explanation:
          'Honest reflection, proactive patient follow-up, and lasting clinical habit upgrade.',
      },
    ],
    studioTitle: 'C2-L4 · Honest Failure & Duty-of-Candour Workbench',
    studioInstructions:
      'Deliver a real failure-and-safeguard story for your active track, then complete the Redline Surgery removing passive accountability evasion.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Amazon Earn Trust',
        interviewQuestion:
          'Tell me about a technical mistake you personally made that impacted users or teammates, and what changed afterward.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['missed', 'escalated', 'safeguard', 'zero'],
        mustAvoidTraps: ['"mistakes were made"', 'blaming QA'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last April, I pushed a database index migration during business hours without checking table-lock duration on our 12-million-row orders table, freezing writes for 14 minutes. I own that miss completely because I relied on small staging fixtures instead of testing production row volume. First, within 3 minutes of alerts firing, I posted a transparent update in our incident channel and halted the migration rather than hoping it would finish quickly. Second, I evaluated rerunning the standard migration overnight versus rewriting it using concurrent non-blocking indexing; I rejected a simple overnight retry because maintenance windows were shrinking for global users. Specifically, I rewrote the script with concurrent indexing, validated lock time on a production-sized snapshot, and added a CI linter blocking non-concurrent migrations. As a result, subsequent releases ran with zero write downtime across 18 migrations over the next nine months.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Analyst · McKinsey PEI Growth',
        interviewQuestion:
          'Tell me about a time an analytical error or misjudgment set back a client deliverable and how you recovered.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['missed', 'owned', 'rebuilt', 'safeguard'],
        mustAvoidTraps: ['humble-brag', 'passive evasion'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Two days before a mid-engagement steering review last year, I realized I had double-counted inter-warehouse transfers in a regional inventory forecast, overstating projected working-capital release by $300,000. I made that error because I rushed formula linking without a standalone sanity check. First, instead of quietly tweaking charts hoping nobody noticed, I flagged the exact discrepancy to my engagement manager within 20 minutes with a corrected version already in progress. Second, I weighed cutting the slide from the deck against presenting the transparent revised baseline alongside an alternative cost lever; I rejected hiding the slide because executive trust depends on transparent numbers. Specifically, I rebuilt the tie-out tab, had a peer verify every sum, and briefed the CFO cleanly. As a result, the steering committee approved our revised $1.1 million plan intact, and my pre-deck tie-out checklist became our team standard across four subsequent engagements.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Duty of Candour & Reflective Practice',
        interviewQuestion:
          'Tell us about a clinical communication slip or near-miss you personally experienced and how you reflected on it.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['missed', 'candour', 'safeguard', 'reflect'],
        mustAvoidTraps: ['blaming shift pressure', 'hypothetical drift'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During an afternoon outpatient clinic last October, I gave verbal titration instructions for a new blood-pressure tablet to an elderly patient without checking his comprehension via teach-back, and he later phoned the clinic unsure whether to stop his older tablet. I own that communication slip completely because I let clinic backlog rush my closing check. First, I returned his call personally within 30 minutes, apologized clearly in line with NHS Duty of Candour, and confirmed his exact morning and evening regimen with his daughter on speakerphone. Second, I weighed relying only on verbal advice going forward against pairing a 60-second teach-back question with a bold 3-line written medication card; I rejected verbal-only advice because anxious patients retain under half of complex regimen changes. As a result, he followed the safe schedule with zero adverse events, and reflecting on that call permanently embedded teach-back into every medication change I explain.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Transparent Recovery',
        interviewQuestion:
          'Tell me about a time you dropped the ball on a remote stakeholder commitment and how you restored trust.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['missed', 'flagged', 'safeguard', 'result'],
        mustAvoidTraps: ['"fell through the cracks"', 'excuses'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last June, I underestimated localization QA turnaround for an EMEA customer newsletter and missed our Tuesday publish window by 24 hours across 14,000 subscribers. I own that miss because I confirmed the date verbally without verifying reviewer availability in a different timezone. First, 18 hours before launch when I spotted the gap, I notified our marketing lead directly with two clear recovery options instead of waiting until the deadline passed. Second, I rejected rushing unproofed copy out on Tuesday because translation errors damage brand credibility more than a 1-day slip. Specifically, I coordinated a focused 3-hour review sprint Wednesday morning, published cleanly with zero typos, and built a backward-scheduled localization tracker with automatic 72-hour owner sign-offs. As a result, our next 22 regional campaigns shipped 100 percent on schedule.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Fellowship Panel · Intellectual Humility & Growth',
        interviewQuestion:
          'Tell us about a project or leadership initiative that failed initially and how your adaptation changed the outcome.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['misjudged', 'adapted', 'safeguard', 'learned'],
        mustAvoidTraps: ['humble-brag', 'blaming audience'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'When I launched a campus climate-data workshop series in 2024, only 7 students showed up to our first session despite 90 online sign-ups. I misjudged attendance because I designed a two-hour theoretical lecture during midterm week without consulting student societies first. First, instead of blaming low student interest, I surveyed 25 no-shows within 48 hours and learned they wanted practical 45-minute portfolio tools, not extra theory. Second, I rejected cancelling the series and rebuilt the format into compact 45-minute hands-on Python mapping labs co-hosted with two engineering clubs. Specifically, I cut lecture slides by 60 percent, added a take-home dataset exercise, and sent calendar reminders 24 hours prior. As a result, attendance jumped from 7 to 54 students across the next three sessions, teaching me never to design community programs without upfront user co-creation.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l4',
      lessonId: 'c2-l4',
      title: 'Zero-Fabrication Redline: Replace Passive Blame-Shifting with Direct Ownership',
      sourceResumeFacts: [
        'Miss: Pushed index migration without checking lock time on 12-million-row orders table; froze writes 14 minutes.',
        'Action: Posted incident update within 3 minutes; rewrote using concurrent non-blocking indexing; added CI linter.',
        'Verified Result: 0 write downtime across 18 subsequent migrations over 9 months.',
      ],
      requiresVerifyMetricPlaceholder: false,
      allowedVerifiedNumbers: [
        '12-million-row',
        '12 million',
        '14 minutes',
        '3 minutes',
        '0',
        'zero',
        '18',
        '18 migrations',
        '9 months',
        'nine months',
      ],
      flawedRambleText:
        'Honestly, I am a perfectionist so I rarely slip up, though last April our staging environment was small so a migration issue happened on our 12-million-row orders table and writes got frozen for 14 minutes. Unfortunately mistakes were made during deployment because schedules were really tight. Within 3 minutes we told people in chat and paused the script. Later we decided to switch to concurrent non-blocking indexing and we put a CI linter in place. After that, everything went smoothly and we had 0 write downtime across 18 migrations over 9 months, so it all worked out fine.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'I am a perfectionist so I rarely slip up',
          fixHint: 'Delete humble-brag deflection and own the real miss directly.',
        },
        {
          tag: 'passive_evasion',
          offendingSubstring: 'mistakes were made',
          fixHint: 'Replace passive evasion with direct "I own that miss because I..."',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we decided to switch to concurrent non-blocking indexing',
          fixHint: 'State your personal "I rewrote the script using concurrent non-blocking indexing".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'so it all worked out fine',
          fixHint: 'Close sharply on the durable CI safeguard and 0 downtime record.',
        },
      ],
      mustPreserveFacts: [
        '12-million-row',
        '14 minutes',
        '3 minutes',
        'concurrent',
        '18 migrations',
      ],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last April, I shipped a database index migration during business hours without testing lock duration on our 12-million-row orders table, freezing writes for 14 minutes. I own that misjudgment directly because I trusted small staging fixtures instead of production-scale row counts. First, within 3 minutes of alerts firing, I posted a transparent incident update and halted the script rather than gambling on completion. Second, I rejected simply retrying the blocking migration overnight because global maintenance windows were shrinking; instead, I rewrote the script with concurrent non-blocking indexing, benchmarked it on a production-sized snapshot, and added a CI linter rejecting blocking locks. As a result, our squad completed 18 migrations over the next 9 months with 0 write downtime.',
    },
    recallTitle: '90-Second Candour & System Recovery Recall',
    recallItems: [
      {
        id: 'c2-l4-r1',
        question:
          'Which phrase triggers EG-CAR-08 Passive Accountability Evasion on failure questions?',
        options: [
          '"Unfortunately, mistakes were made and the deadline was missed."',
          '"I missed the edge case because I skipped staging validation."',
          '"I alerted my lead within 20 minutes and patched the model."',
          '"I added an automated pre-merge checklist afterward."',
        ],
        correctAnswer:
          '"Unfortunately, mistakes were made and the deadline was missed."',
        errorGenomeId: 'eg_car_08_passive_accountability_evasion',
        explanation:
          'Passive voice hides personal responsibility and fails Earn Trust / Duty of Candour checks.',
      },
      {
        id: 'c2-l4-r2',
        question:
          'What 3-beat arc turns a real mistake into a Strong-Hire Growth story?',
        options: [
          'Direct personal ownership -> Rapid transparent mitigation -> Permanent system safeguard',
          'Humble-brag -> Blame shifting -> Promise to work harder',
          'Long apology -> Team excuses -> No measurable change',
          'Claiming you have never made a workplace mistake',
        ],
        correctAnswer:
          'Direct personal ownership -> Rapid transparent mitigation -> Permanent system safeguard',
        errorGenomeId: 'eg_car_08_passive_accountability_evasion',
        explanation:
          'High-trust engineering, consulting, and clinical panels reward candour backed by systemic prevention.',
      },
      {
        id: 'c2-l4-r3',
        question:
          'Why do humble-brag answers ("I am a perfectionist") score poorly on structured panels?',
        options: [
          'They signal defensiveness and deny the interviewer verifiable evidence of how you handle real setbacks.',
          'They are too brief.',
          'They mention quality standards.',
          'They violate time limits.',
        ],
        correctAnswer:
          'They signal defensiveness and deny the interviewer verifiable evidence of how you handle real setbacks.',
        errorGenomeId: 'eg_car_08_passive_accountability_evasion',
        explanation:
          'Committees test real resilience; refusing to share a genuine learning moment leaves the Growth rubric unscorable.',
      },
    ],
  },

  /* ── C2-L5: Stakeholder Conflict & Principled Disagreement Without Blame ── */
  {
    lessonId: 'c2-l5',
    hiringContextLabel: 'Have Backbone & Connection · Principled Pushback',
    frameworkLabel: 'Acknowledge -> Shared Data -> Bounded Option',
    timeBudgetLabel: '105s Conflict Resolution Story',
    leanNoTrap:
      'Either folding quietly to hierarchy ("I obeyed because he was senior") OR painting the other person as unreasonable/incompetent ("my manager refused to listen").',
    barRaiserShift:
      'Validate the other stakeholder’s legitimate goal first, anchor disagreement in shared user/clinical/commercial data, and propose a low-risk bounded test or compromise.',
    briefingAudioScript:
      'Great conflict stories never make your teammate the villain, and they never show you folding silently. Name their valid concern first, bring objective data, and co-design a risk-bounded test.',
    microCheck: {
      question:
        'When describing a disagreement with a senior manager or consultant, what earns the highest Have Backbone + Connection score?',
      trapOption:
        'Explain how stubborn they were until you proved them completely wrong in front of the group.',
      shiftOption:
        'Articulate their legitimate business or safety concern accurately, share concrete evidence in a respectful working check, and propose a bounded pilot.',
      explanation:
        'Steelmanning the other side’s constraint proves executive empathy while data-backed pushback proves backbone.',
    },
    urduBriefingGloss:
      'اختلافِ رائے کی کہانی میں نہ خاموشی سے ہار مانیں اور نہ مخالف کو بُرا دکھائیں — پہلے ان کا جائز نکتہ تسلیم کریں، پھر ڈیٹا اور محفوظ پائلٹ پیش کریں۔',
    contrastTitle: 'Silent Folding / Blame vs. Data-Anchored Alignment',
    ioRationale:
      'Both Amazon "Have Backbone; Disagree and Commit" and McKinsey Connection penalize passive deference AND abrasive ego battles equally.',
    trapLabel: 'Deferential Folding or Blame',
    trapQuote:
      '"My product lead insisted on launching without load testing and would not listen to anyone, so I just stayed quiet to respect hierarchy even though I knew it would fail."',
    trapWhy:
      'Demonstrates zero backbone and lets a known launch risk hit customers unchallenged.',
    modelLabel: 'Strong-Hire Principled Alignment',
    modelQuote:
      '"I acknowledged our product lead’s legitimate urgency to hit the trade-show demo date. Rather than arguing opinions, I ran a 20-minute stress simulation showing checkout failed at 400 concurrent users and proposed shipping the demo behind an invite-only flag while finishing load fixes in 48 hours. She backed the gated rollout, demo sign-ups hit 650 smoothly, and full launch went live two days later with zero crashes."',
    modelGender: 'female',
    modelWhy:
      'Respects stakeholder goal, brings objective failure threshold data, and engineers a win-win gated option.',
    urduContrastiveNote:
      'دوسرے فریق کے مقصد کو تسلیم کر کے ٹھوس ڈیٹا کے ساتھ درمیانی حل پیش کرنا عالمی انٹرویوز میں لیڈرشپ کی مضبوط علامت ہے۔',
    keyTakeawayRule:
      'Steelman their goal -> Present objective data -> Propose a risk-bounded third option.',
    verificationCheck: {
      question:
        'What is the fastest way to de-escalate a cross-functional disagreement without folding on quality?',
      options: [
        'Anchor both sides on a shared user/patient outcome metric and propose a time-boxed pilot.',
        'Agree publicly and quietly ignore the requirement later.',
        'Escalate immediately over their head without talking to them first.',
      ],
      correctAnswer:
        'Anchor both sides on a shared user/patient outcome metric and propose a time-boxed pilot.',
      explanation:
        'Shared outcome metrics shift the conversation from "me vs. you" to "us vs. the constraint."',
    },
    triageTitle: 'Conflict Posture Triage',
    triageInstruction:
      'Classify each conflict move as Passive Folding, Blame-Driven, or Principled Alignment.',
    triageCategories: [
      'Passive Folding',
      'Blame-Driven',
      'Principled Alignment',
    ],
    triageItems: [
      {
        id: 'c2-l5-t1',
        candidateSnippet:
          '"I knew the pricing assumption was flawed, but since he was a director I kept quiet and submitted the sheet."',
        contextTag: 'Disagreement',
        correctCategory: 'Passive Folding',
        dimensionCode: 'Have Backbone',
        explanation:
          'Silent compliance fails Have Backbone and exposes the business to avoidable loss.',
      },
      {
        id: 'c2-l5-t2',
        candidateSnippet:
          '"The design lead clearly did not understand backend constraints and kept making unrealistic demands."',
        contextTag: 'Disagreement',
        correctCategory: 'Blame-Driven',
        dimensionCode: 'Executive Pragmatics',
        explanation:
          'Dismissing peers signals weak cross-functional empathy.',
      },
      {
        id: 'c2-l5-t3',
        candidateSnippet:
          '"I confirmed the sales VP needed a Q4 demo, showed 3x latency risk on unfiltered search, and proposed scoping the demo to indexed top-500 accounts first."',
        contextTag: 'Resolution',
        correctCategory: 'Principled Alignment',
        dimensionCode: 'Have Backbone',
        explanation:
          'Protects both commercial urgency and technical reliability via clear trade-off data.',
      },
      {
        id: 'c2-l5-t4',
        candidateSnippet:
          '"I asked the senior registrar privately to review the borderline potassium trend together before signing off early discharge."',
        contextTag: 'Clinical Challenge',
        correctCategory: 'Principled Alignment',
        dimensionCode: 'NHS Working Together',
        explanation:
          'Calm, evidence-based graded assertiveness protects patient safety respectfully.',
      },
    ],
    studioTitle: 'C2-L5 · Stakeholder Conflict & Principled Pushback Workbench',
    studioInstructions:
      'Deliver a conflict story proving empathy + data-backed backbone, then complete the Redline Surgery.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Disagree & Commit',
        interviewQuestion:
          'Tell me about a time you pushed back against a senior stakeholder or peer on an architectural or launch decision.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['acknowledged', 'data', 'proposed', 'result'],
        mustAvoidTraps: ['folding silently', 'blaming peer'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last October, our product manager wanted to expose real-time unfiltered full-text search across 8 million records before a Friday partner demo, which risked exhausting our primary database CPU. First, I acknowledged her valid need to showcase fast search to a key prospective client rather than blocking the demo outright. Second, I ran a 15-minute benchmark showing full-text scans pushed CPU to 94 percent at 200 concurrent users, and I rejected both launching unsafe queries and cancelling the demo. Specifically, I proposed a third option: scoping the Friday demo to pre-indexed active partner accounts via a read replica while shipping dedicated search indexing the following week. As a result, she endorsed the scoped rollout, the demo converted a $140,000 annual contract with sub-200ms responses, and full search launched cleanly five days later with zero production alerts.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Consultant · McKinsey Connection',
        interviewQuestion:
          'Tell me about a time you resolved a sharp disagreement between two senior stakeholders with competing priorities.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['listened', 'trade-off', 'pilot', 'aligned'],
        mustAvoidTraps: ['taking sides emotionally', 'folding'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During a pricing engagement last spring, our client’s sales head wanted 15 percent blanket discounts to defend volume while the finance VP demanded zero discounting to protect margin. First, I held separate 20-minute diagnostic calls with each leader to confirm their underlying targets rather than debating in a tense group room. Second, I analyzed 12 months of order margin data and proved only 22 percent of price-sensitive regional SKUs actually responded to discounts, whereas flagship SKUs retained volume at list price. I rejected blanket discounting and flat freezes alike, proposing a targeted 10 percent discount tier tied strictly to multi-quarter volume commitments on those 22 percent of SKUs. Specifically, I modeled both revenue and EBITDA scenarios side by side. As a result, both leaders signed off on the tiered matrix, preserving 96 percent of volume while lifting gross margin by 3.2 percentage points over Q2.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Graded Assertiveness & Teamwork',
        interviewQuestion:
          'Tell us about a time you respectfully challenged a colleague’s plan to protect patient safety or dignity.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['safety', 'private', 'evidence', 'reflect'],
        mustAvoidTraps: ['public confrontation', 'staying silent'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During a Friday afternoon ward round last December, a senior colleague planned same-day discharge for a 79-year-old heart-failure patient whose evening social-care package had not yet been confirmed. First, I avoided challenging him publicly at the bedside and requested a brief 2 minutes corridor review to keep teamwork respectful. Second, I acknowledged acute bed pressures while sharing concrete safety facts: the patient lived alone, had two recent falls, and community nursing could not visit for 48 hours until Monday. I rejected rushing an unsafe Friday discharge and proposed holding discharge for 24 hours with our discharge liaison nurse to confirm weekend cover. Specifically, I phoned the family and community team immediately to verify Sunday support. As a result, the registrar agreed to hold discharge until Saturday afternoon when verified carer cover started, reducing weekend readmission risk to 0 percent. Reflecting on that shift confirmed how calm, factual graded assertiveness protects both patients and collegial trust.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Scope & Priority Pushback',
        interviewQuestion:
          'Tell me about a time you pushed back on an unrealistic stakeholder request across timezones without damaging the relationship.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['acknowledged', 'trade-off', 'options', 'result'],
        mustAvoidTraps: ['apologetic folding', 'blunt refusal'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last July, an enterprise account director in New York asked our Lahore operations team to migrate 400 legacy customer accounts in 48 hours right before a product showcase. First, I validated his commercial deadline so he knew I shared his goal. Second, I shared actual migration throughput data showing 400 unverified accounts carried a 20 percent permission-break risk under a 48-hour rush. I rejected both a blind "yes" and a flat "no", proposing two clear options: migrate the 35 showcase-critical VIP accounts with full QA in 36 hours and complete the remaining 365 accounts over the next 4 days, or delay showcase sign-off by 72 hours. Specifically, I sent a 4-line Slack decision summary with owners attached. As a result, he chose Option A within 15 minutes, all 35 VIP accounts launched with zero access bugs, and the full batch finished cleanly on day five.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Fellowship Panel · Navigating Committee Disagreement',
        interviewQuestion:
          'Tell us about a time you navigated strong opposition inside a student, research, or civic group to move a project forward.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['listened', 'data', 'compromise', 'result'],
        mustAvoidTraps: ['blaming peers', 'passive surrender'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In 2024, while chairing an inter-university policy symposium, two faculty advisors disagreed sharply on whether to open panels to local municipal officials alongside academic researchers. First, I met both advisors individually to document their real concerns: maintaining peer-reviewed rigor versus ensuring community relevance. Second, I rejected excluding either group and proposed a dual-track schedule pairing one rigorous morning research track with an afternoon applied policy roundtable using shared pre-read briefs. Specifically, I drafted the joint rubric, recruited two neutral moderators, and shared a clear 1-page agenda 5 days ahead. As a result, both advisors co-chaired the opening keynote, turnout increased by 60 percent across academia and city agencies, and post-event surveys rated session relevance at 92 percent positive.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l5',
      lessonId: 'c2-l5',
      title: 'Zero-Fabrication Redline: Turn Blame & Folding into Principled Pushback',
      sourceResumeFacts: [
        'Context: Enterprise account director requested migrating 400 legacy accounts in 48 hours before a showcase.',
        'Action: Validated goal; proposed Option A (35 VIP accounts in 36 hours with full QA + remaining 365 over 4 days).',
        'Verified Result: 35 VIP accounts launched with 0 access bugs; full batch finished on day 5.',
        'MISSING DATA: Exact customer satisfaction score after rollout is NOT verified — insert [VERIFY METRIC: ...].',
      ],
      requiresVerifyMetricPlaceholder: true,
      allowedVerifiedNumbers: [
        '400',
        '48 hours',
        '35',
        '36 hours',
        '365',
        '4 days',
        '0',
        'zero',
        'day 5',
        '5',
      ],
      flawedRambleText:
        'Respected Sir, last July a very pushy account director in New York demanded that we migrate 400 legacy accounts in 48 hours and refused to understand how hard our operations team worked. At first we thought we should just say yes politely so nobody got upset, even though things could break. Eventually we suggested doing 35 VIP accounts in 36 hours and doing the remaining 365 accounts over 4 days. He agreed, so we finished the 35 VIP accounts with 0 access bugs and wrapped the full batch by day 5, and everyone was super satisfied.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'Respected Sir',
          fixHint: 'Drop deferential honorific opening.',
        },
        {
          tag: 'backstory_bloat',
          offendingSubstring: 'a very pushy account director',
          fixHint: 'Remove judgmental blame label; frame the stakeholder’s urgency neutrally.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we suggested doing 35 VIP accounts',
          fixHint: 'Replace with first-person "I proposed migrating the 35 VIP accounts".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'everyone was super satisfied',
          fixHint: 'Replace vague satisfaction with [VERIFY METRIC: post-migration CSAT score].',
        },
      ],
      mustPreserveFacts: ['400', '48 hours', '35', '36 hours', '365', 'day 5'],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last July, an account director in New York requested migrating 400 legacy customer accounts within 48 hours ahead of a client showcase. First, I validated his commercial deadline so he knew I shared his goal, while sharing throughput data showing a 48-hour rush risked broken permissions. Second, I rejected both blind agreement and a flat refusal; instead, I proposed a two-phase trade-off: migrate the 35 showcase-critical VIP accounts with full QA in 36 hours, and complete the remaining 365 accounts over 4 days. Specifically, I sent a crisp written options brief with owners assigned. As a result, he endorsed the phased plan immediately, all 35 VIP accounts launched with 0 access bugs, the full batch finished cleanly by day 5, and account feedback recorded [VERIFY METRIC: post-migration CSAT score].',
    },
    recallTitle: '90-Second Principled Conflict Recall',
    recallItems: [
      {
        id: 'c2-l5-r1',
        question:
          'What is the 3-step executive formula for handling disagreement without sounding abrasive or folding?',
        options: [
          'Acknowledge their legitimate goal -> Anchor in shared data -> Propose a risk-bounded option',
          'Fold silently -> Complain privately later -> Hope it succeeds',
          'Interrupt publicly -> List their flaws -> Escalate immediately',
          'Apologize repeatedly -> Ask permission to disagree',
        ],
        correctAnswer:
          'Acknowledge their legitimate goal -> Anchor in shared data -> Propose a risk-bounded option',
        errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
        explanation:
          'This sequence demonstrates both stakeholder empathy and data-driven backbone.',
      },
      {
        id: 'c2-l5-r2',
        question:
          'Why do hiring committees penalize calling a former manager "stubborn" or "pushy" in a conflict story?',
        options: [
          'It signals poor executive maturity and inability to separate people from constraints.',
          'Managers never make mistakes.',
          'Conflict stories should avoid mentioning stakeholders.',
          'Adjectives are banned in interviews.',
        ],
        correctAnswer:
          'It signals poor executive maturity and inability to separate people from constraints.',
        errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
        explanation:
          'Neutral, constraint-focused framing proves you can work smoothly with demanding global leaders.',
      },
      {
        id: 'c2-l5-r3',
        question:
          'Which NHS clinical approach matches principled pushback when patient safety is at stake?',
        options: [
          'Calm, private, evidence-based graded assertiveness anchored in patient risk',
          'Silent deference to senior hierarchy regardless of risk',
          'Public bedside argument in front of family members',
          'Waiting until after unsafe discharge to file a form',
        ],
        correctAnswer:
          'Calm, private, evidence-based graded assertiveness anchored in patient risk',
        errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
        explanation:
          'Graded assertiveness protects patient safety while preserving multidisciplinary respect.',
      },
    ],
  },

  /* ── C2-L6: Navigating Ambiguity & Shifting Requirements ── */
  {
    lessonId: 'c2-l6',
    hiringContextLabel: 'Google G&L & Ambiguity · Structured Scoping',
    frameworkLabel: 'Dated Episode -> Assumptions -> Feedback Loop',
    timeBudgetLabel: '100s Ambiguity Pivot Story',
    leanNoTrap:
      'Drifting into abstract hypothetical advice ("Usually when requirements are unclear, I would ask questions and make a plan") instead of recounting ONE real dated pivot.',
    barRaiserShift:
      'Anchor in ONE real dated ambiguous mandate, name the 2–3 assumptions you explicitly wrote down to unblock work, show how you validated early via a thin slice, and quantify the pivot outcome.',
    briefingAudioScript:
      'Ambiguity questions tempt candidates into giving generic advice. Resist saying "usually I would." Pick one real unclear mandate, state the assumptions you surfaced, show your fast thin-slice prototype, and prove the outcome.',
    microCheck: {
      question:
        'An interviewer asks "Tell me about a time requirements changed mid-project." Which opening avoids EG-CAR-04 Hypothetical Drift?',
      trapOption:
        '"Normally when requirements change, I try to stay flexible and communicate closely with stakeholders."',
      shiftOption:
        '"Last March, two weeks into building our partner portal, compliance mandated KYC document verification that cut our remaining engineering window in half."',
      explanation:
        'A specific date and concrete disruption force the answer into verifiable past behavior immediately.',
    },
    urduBriefingGloss:
      'غیر واضح صورتحال کے سوال پر عمومی نصیحت ("عموماً میں یہ کروں گا") نہ دیں — ایک حقیقی واقعہ چنیں، اپنے مفروضے واضح کریں، اور فوری پروٹوٹائپ کا نتیجہ بتائیں۔',
    contrastTitle: 'Hypothetical Generalization vs. Concrete Ambiguity Pivot',
    ioRationale:
      'Structured behavioral scoring awards 0–1 points to general philosophy ("usually I would") because past observable scoping habits predict future ambiguity performance.',
    trapLabel: 'Hypothetical Drift (EG-CAR-04 Penalty)',
    trapQuote:
      '"In general, I would always clarify goals first, prioritize the most urgent tasks, and adapt calmly whenever a client changes direction."',
    trapWhy:
      'Pure textbook theory with zero real project, zero personal trade-off, and zero verifiable outcome.',
    modelLabel: 'Strong-Hire Episodic Scoping Pivot',
    modelQuote:
      '"In May 2025, our founder asked me to launch an enterprise usage dashboard with zero written specs before a 3-week investor demo. First, I interviewed four account managers in 24 hours and wrote a 1-page scope locking three core metrics while explicitly deferring custom PDF exports. Second, I shipped a clickable mock on Day 4 to verify assumptions early rather than coding blind for two weeks. As a result, we caught two misnamed KPIs early, shipped on Day 19, and 11 enterprise clients activated weekly reporting in month one."',
    modelGender: 'male',
    modelWhy:
      'Real date, concrete ambiguity, explicit written assumptions, fast Day-4 feedback loop, and real adoption metric.',
    urduContrastiveNote:
      '"عام طور پر میں..." کہنے کے بجائے ایک مخصوص مہینے کا حقیقی واقعہ بتائیں جہاں آپ نے غیر واضح کام کو واضح نکات میں تبدیل کیا۔',
    keyTakeawayRule:
      'Ambiguity mastery = Concrete Date + Written Assumptions + Early Thin-Slice Check + Measurable Delivery.',
    verificationCheck: {
      question:
        'Why does writing a 1-page assumption brief + shipping an early mock earn high marks on Google G&L and Amazon Bias for Action?',
      options: [
        'It converts open-ended ambiguity into testable alignment before burning weeks on wrong assumptions.',
        'It avoids ever talking to stakeholders.',
        'It guarantees requirements will never change again.',
      ],
      correctAnswer:
        'It converts open-ended ambiguity into testable alignment before burning weeks on wrong assumptions.',
      explanation:
        'Making assumptions explicit and cheap to correct demonstrates senior ownership under uncertainty.',
    },
    triageTitle: 'Episodic Proof vs. Hypothetical Drift Triage',
    triageInstruction:
      'Classify each snippet as Hypothetical Drift (Fail) or Concrete Episodic Scoping (Pass).',
    triageCategories: [
      'Hypothetical Drift (Fail)',
      'Concrete Episodic Scoping (Pass)',
    ],
    triageItems: [
      {
        id: 'c2-l6-t1',
        candidateSnippet:
          '"Usually I would break big ambiguous tasks into milestones and check with my manager weekly."',
        contextTag: 'Opening',
        correctCategory: 'Hypothetical Drift (Fail)',
        dimensionCode: 'Episodic Specificity',
        explanation:
          'General habit description provides zero behavioral proof.',
      },
      {
        id: 'c2-l6-t2',
        candidateSnippet:
          '"Last February, when our grant sponsor cut fieldwork funding by 40%, I narrowed our survey from 6 districts to 3 high-variance districts within 48 hours."',
        contextTag: 'Pivot',
        correctCategory: 'Concrete Episodic Scoping (Pass)',
        dimensionCode: 'Ambiguity Tolerance',
        explanation:
          'Specific date, hard constraint, and crisp personal re-scoping choice.',
      },
      {
        id: 'c2-l6-t3',
        candidateSnippet:
          '"If priorities shift suddenly, I always believe in remaining agile and positive."',
        contextTag: 'Action Core',
        correctCategory: 'Hypothetical Drift (Fail)',
        dimensionCode: 'Episodic Specificity',
        explanation:
          'Values cliché with zero observable past action.',
      },
      {
        id: 'c2-l6-t4',
        candidateSnippet:
          '"I sent a 5-bullet scope contract on Day 2 listing what was in v1 versus deferred to v2 so engineering and sales signed off before coding started."',
        contextTag: 'Action Core',
        correctCategory: 'Concrete Episodic Scoping (Pass)',
        dimensionCode: 'Trade-Off Rigor',
        explanation:
          'Explicit v1-vs-v2 boundary is classic senior ambiguity leadership.',
      },
    ],
    studioTitle: 'C2-L6 · Ambiguity Pivot & Zero-Fabrication Redline Workbench',
    studioInstructions:
      'Deliver a dated ambiguity-scoping story with zero hypothetical drift, then complete the Redline Surgery.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Google G&L Ambiguity',
        interviewQuestion:
          'Tell me about a time you had to design and ship a feature with incomplete or rapidly changing requirements.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['assumptions', 'prototype', 'deferred', 'result'],
        mustAvoidTraps: ['"usually I would"', 'no dated event'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In May 2025, our product lead asked me to build an enterprise webhook-monitoring console in 3 weeks with no wireframes and shifting customer asks. First, instead of waiting passively for perfect specs, I interviewed three support leads in 24 hours and wrote a 1-page scope doc explicitly locking three v1 metrics while deferring custom regex filters to v2. Second, I weighed building the full backend first against shipping a thin clickable vertical slice on Day 5; I rejected backend-first development because unvalidated UI assumptions risked expensive rework in Week 3. Specifically, I demoed the Day-5 slice to two pilot clients, caught a missing retry-status requirement immediately, and adjusted the schema cleanly. As a result, the console launched on Day 19, reduced webhook troubleshooting tickets by 44 percent over 30 days, and earned adoption across 28 enterprise accounts.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Analyst · Scoping Incomplete Data',
        interviewQuestion:
          'Tell me about a time you drove a clear recommendation despite missing or messy client data.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['hypothesis', 'proxy', 'trade-off', 'result'],
        mustAvoidTraps: ['hypothetical drift', 'paralysis'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last January, during a 2-week market-entry sprint for a fintech lender, regional SME credit-default records were completely missing across two target provinces. First, I refused to stall the recommendation waiting on a 6-week external bureau pull; instead, I framed three explicit risk hypotheses and triangulated proxy indicators from municipal utility arrears and distributor trade-credit logs. Second, I weighed presenting a single point forecast against a 3-scenario sensitivity range; I rejected a single point estimate because hiding data uncertainty misleads capital allocation. Specifically, I validated my proxy model against one neighboring province where real default data existed, confirming variance stayed within 1.5 percentage points. As a result, the investment committee approved a disciplined $600,000 phased pilot on schedule rather than shelving expansion for two quarters.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Adapting Under Unplanned Surge',
        interviewQuestion:
          'Tell us about a time sudden staffing or clinical priority changes forced you to restructure your shift safely.',
        frameworkTag: 'STARR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 100,
        requiredActionVerbsOrSignals: ['prioritized', 'safety', 'escalated', 'reflect'],
        mustAvoidTraps: ['"normally I would"', 'missing reflection'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'On a Saturday morning shift last November, two colleagues called in sick unexpectedly, leaving our medical assessment unit covering 22 patients plus incoming GP referrals with half the planned junior cover. First, I paused for a structured 5-minute board huddle rather than reacting ad hoc to bleeps. Second, I weighed trying to complete routine paperwork alongside acute reviews against categorizing every task into immediate red-flag assessments, time-critical antibiotics, and safely deferrable administrative jobs; I rejected attempting everything simultaneously because cognitive overload raises prescribing error risk. Specifically, I escalated staffing gaps early to the medical registrar via SBAR, took ownership of the four NEWS2 >= 5 reviews first, and redistributed routine bloods clearly. As a result, every high-acuity review completed within 45 minutes with zero safety incidents. Reflecting on that shift reinforced how early transparent escalation protects patients during sudden surges.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Mid-Quarter Pivot',
        interviewQuestion:
          'Tell me about a time leadership changed priorities mid-quarter and you had to realign a remote workflow quickly.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['re-scoped', 'trade-off', 'aligned', 'result'],
        mustAvoidTraps: ['hypothetical phrasing', 'collective "we"'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Midway through Q4 last year, leadership pivoted our remote onboarding squad from self-serve SMB sign-ups to 15 high-touch enterprise migrations with 3 weeks’ notice. First, I audited our active backlog within 24 hours and published a clear "stop / continue / start" decision memo so six regional specialists were not split across conflicting goals. Second, I weighed pausing SMB support completely against automating our top 8 SMB setup questions into self-serve help templates first; I rejected abandoning SMB accounts because unresolved tickets would spike churn. Specifically, I shipped those 8 automated templates in 48 hours and reassigned 75 percent of live specialist hours to enterprise migration pods. As a result, 14 of 15 enterprise accounts launched before quarter close while SMB resolution SLA held steady at 92 percent.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Fellowship Panel · Field Research Adaptation',
        interviewQuestion:
          'Tell us about a time unexpected real-world obstacles forced you to redesign an academic or community plan.',
        frameworkTag: 'STAR',
        recommendedMinWords: 120,
        recommendedMaxWords: 220,
        recommendedTargetSec: 95,
        requiredActionVerbsOrSignals: ['pivoted', 'validated', 'trade-off', 'result'],
        mustAvoidTraps: ['"usually I would"', 'no concrete result'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In August 2024, monsoon flooding cut road access to three rural schools midway through my undergraduate literacy-assessment study, threatening half of my sample size. First, I met my advisor within 24 hours with a concrete contingency rather than waiting for roads to clear. Second, I weighed shrinking the paper to a tiny convenience sample against partnering with local teachers to run calibrated WhatsApp-voice oral reading checks for stranded cohorts; I rejected shrinking the sample because dropping flood-affected schools would introduce severe selection bias. Specifically, I piloted the remote oral rubric on 15 students first, verified 93 percent scoring agreement against in-person checks, and completed data collection across 110 students. As a result, my thesis defended on time with full statistical power and was adopted by a provincial education NGO.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l6',
      lessonId: 'c2-l6',
      title: 'Zero-Fabrication Redline: Convert Hypothetical Drift into Dated Ambiguity Pivot',
      sourceResumeFacts: [
        'Event: May 2025 webhook-monitoring console requested in 3 weeks with no wireframes.',
        'Action: Interviewed 3 support leads in 24 hours; locked 3 v1 metrics and deferred regex filters; demoed Day-5 slice.',
        'Verified Outcome: Shipped on Day 19; adopted by 28 enterprise accounts.',
        'MISSING DATA: Exact ticket-reduction percentage is NOT on this resume — insert [VERIFY METRIC: ...].',
      ],
      requiresVerifyMetricPlaceholder: true,
      allowedVerifiedNumbers: [
        '2025',
        '3 weeks',
        '3',
        '24 hours',
        '1-page',
        'Day 5',
        '5',
        'Day 19',
        '19',
        '28',
        '28 enterprise accounts',
      ],
      flawedRambleText:
        'Usually I would clarify vague requirements right away because normally one should never code without specs. In May 2025, our team had to build a webhook-monitoring console in 3 weeks with no wireframes and lots of changing ideas. We talked to 3 support leads in 24 hours and we wrote down 3 v1 metrics while deferring regex filters. We showed a Day 5 prototype and caught a missing retry status. Eventually things went really smoothly, we shipped on Day 19 across 28 enterprise accounts, and support tickets dropped massively.',
      embeddedDefects: [
        {
          tag: 'backstory_bloat',
          offendingSubstring: 'Usually I would clarify vague requirements right away',
          fixHint: 'Delete hypothetical drift and open immediately with May 2025.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'We talked to 3 support leads',
          fixHint: 'Switch to personal "I interviewed 3 support leads".',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'We showed a Day 5 prototype',
          fixHint: 'State your personal "I demoed a Day 5 clickable slice".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'support tickets dropped massively',
          fixHint: 'Replace vague claim with [VERIFY METRIC: ticket-reduction %] without fabricating.',
        },
      ],
      mustPreserveFacts: ['May 2025', '3 weeks', '3 support leads', 'Day 5', 'Day 19', '28'],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'In May 2025, my product lead asked me to launch an enterprise webhook-monitoring console in 3 weeks with no wireframes and shifting customer asks. Taking ownership of scoping ambiguity, I interviewed 3 support leads within 24 hours and authored a 1-page scope doc locking 3 core v1 metrics while explicitly deferring custom regex filters. Next, I rejected coding the full backend blind and instead demoed a Day 5 clickable vertical slice to validate assumptions early. That check surfaced a missing retry-status requirement before schema lock, avoiding late rework. As a result, I shipped the console on Day 19, 28 enterprise accounts activated monitoring immediately, and webhook troubleshooting escalations fell by [VERIFY METRIC: exact ticket-reduction percentage].',
    },
    recallTitle: '90-Second Ambiguity Mastery Recall',
    recallItems: [
      {
        id: 'c2-l6-r1',
        question:
          'What happens if you answer an ambiguity behavioral question with "Usually I would make a plan..."?',
        options: [
          'It triggers EG-CAR-04 Hypothetical Generalization Drift and fails to supply verifiable past evidence.',
          'It proves flexibility automatically.',
          'It unlocks a 5.0 BARS rating.',
          'It replaces the need for a Result.',
        ],
        correctAnswer:
          'It triggers EG-CAR-04 Hypothetical Generalization Drift and fails to supply verifiable past evidence.',
        errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
        explanation:
          'Always anchor past-behavior questions in ONE specific dated episode.',
      },
      {
        id: 'c2-l6-r2',
        question:
          'Which concrete artifact most effectively resolves ambiguous stakeholder expectations early?',
        options: [
          'A crisp 1-page scope/assumption doc defining v1 vs. deferred v2 paired with an early thin-slice check.',
          'Coding silently for three weeks to surprise the team.',
          'Sending a 30-page open-ended questionnaire.',
          'Refusing to start until every detail is frozen.',
        ],
        correctAnswer:
          'A crisp 1-page scope/assumption doc defining v1 vs. deferred v2 paired with an early thin-slice check.',
        errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
        explanation:
          'Explicit v1/v2 trade-offs paired with fast feedback loops prove senior ownership under uncertainty.',
      },
      {
        id: 'c2-l6-r3',
        question:
          'When leadership pivots mid-quarter, what move prevents remote team burnout and split focus?',
        options: [
          'Publishing an explicit "stop / continue / start" priority trade-off so lower-priority work is visibly paused.',
          'Quietly asking everyone to work double shifts on both tracks.',
          'Ignoring the pivot until the old sprint ends.',
          'Waiting passively for someone else to notice conflicts.',
        ],
        correctAnswer:
          'Publishing an explicit "stop / continue / start" priority trade-off so lower-priority work is visibly paused.',
        errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
        explanation:
          'Making trade-offs explicit protects quality and psychological safety.',
      },
    ],
  },

  /* ── C2-L7: Redline Compression (240w Ramble -> 145w Executive Story) ── */
  {
    lessonId: 'c2-l7',
    hiringContextLabel: 'Signal Density · Executive Compression',
    frameworkLabel: '240w Ramble -> 145w Bar-Raiser Cut',
    timeBudgetLabel: '75–95s Compressed Story',
    leanNoTrap:
      'Padding a strong story with throat-clearing, repetitive adverbs ("actually, basically, really very"), and redundant play-by-play details until listeners lose the thread.',
    barRaiserShift:
      'Cut 40% of filler words while keeping 100% of your signal core: Stakes -> 2–3 Personal "I" Actions + Rejected Option -> Quantified Delta.',
    briefingAudioScript:
      'Longer answers do not sound smarter; denser answers do. Cutting forty percent of filler setup and repetitive qualifiers leaves every personal action verb and metric shining in sharp focus.',
    microCheck: {
      question:
        'When tightening a 240-word behavioral draft down to 145 words, what should you cut FIRST?',
      trapOption:
        'Cut the rejected alternative and baseline-to-outcome numbers so the story stays conversational.',
      shiftOption:
        'Cut company background, repetitive qualifiers ("basically, actually, really"), and chronological play-by-play trivia while keeping every "I" decision and metric intact.',
      explanation:
        'High signal density means zero wasted syllables around your highest-value BARS evidence.',
    },
    urduBriefingGloss:
      'طویل تقریر ذہانت کی علامت نہیں — اضافی پس منظر اور خالی الفاظ کاٹ دیں لیکن اپنے ذاتی "I" فیصلے، مسترد آپشن اور ٹھوس اعداد ہرگز نہ کاٹیں۔',
    contrastTitle: '240-Word Unchunked Ramble vs. 140-Word Executive Cut',
    ioRationale:
      'Working memory decays rapidly during >45-second unchunked monologues; crisp 135–155 word stories with explicit signposts earn higher recall during hiring-committee debriefs.',
    trapLabel: 'Filler-Heavy Monologue (Low Signal Density)',
    trapQuote:
      '"So basically what happened was, like, actually our team had been working for quite a long time on this particular reporting workflow and honestly it was getting kind of slow and messy every single Monday morning..."',
    trapWhy:
      '38 words spent without a single date, metric, stakeholder, or personal decision.',
    modelLabel: 'High-Density Executive Cut',
    modelQuote:
      '"Last March, our Monday KPI report took 5 hours of manual spreadsheet cleanup. I owned automating the pipeline. First, I mapped four recurring schema mismatches; second, I chose a lightweight SQL view over a heavy BI rewrite to ship in 4 days. As a result, prep dropped from 5 hours to 15 minutes across 12 regional leads."',
    modelGender: 'female',
    modelWhy:
      '58 ultra-dense words packing Stakes, "I" Action, Trade-Off, and 95% time reduction with zero filler.',
    urduContrastiveNote:
      'ہر جملے کو اس کسوٹی پر پرکھیں: کیا یہ لفظ میرے فیصلے یا نتیجے کو مضبوط کر رہا ہے؟ اگر نہیں تو اسے حذف کر دیں۔',
    keyTakeawayRule:
      'Target 130–160 crisp words per core story (~65–75 seconds at 135 WPM), leaving plenty of breathing room for follow-up probes.',
    verificationCheck: {
      question:
        'Why do 75-second high-density stories outperform 4-minute exhaustive monologues in live interviews?',
      options: [
        'They land every rubric anchor cleanly and invite interactive 2-way probing where Strong-Hire depth truly shines.',
        'Because interviewers lose patience after 15 seconds.',
        'Because shorter stories never receive follow-up questions.',
      ],
      correctAnswer:
        'They land every rubric anchor cleanly and invite interactive 2-way probing where Strong-Hire depth truly shines.',
      explanation:
        'Leaving conversational oxygen turns an interrogation into a peer-level dialogue.',
    },
    triageTitle: 'Signal Density & Filler Deletion Triage',
    triageInstruction:
      'Classify each sentence as Cut (Zero Rubric Signal) or Keep (High BARS Signal).',
    triageCategories: ['Cut (Zero Rubric Signal)', 'Keep (High BARS Signal)'],
    triageItems: [
      {
        id: 'c2-l7-t1',
        candidateSnippet:
          '"So basically, to be completely honest with you, it was actually a really challenging situation for everybody involved."',
        contextTag: 'Transition',
        correctCategory: 'Cut (Zero Rubric Signal)',
        dimensionCode: 'Structure & Concision',
        explanation:
          'Pure verbal padding — replace with a 0.5-second silent pause and move straight to your action.',
      },
      {
        id: 'c2-l7-t2',
        candidateSnippet:
          '"I ruled out a full frontend rewrite because our 10-day window risked breaking mobile checkout."',
        contextTag: 'Trade-Off',
        correctCategory: 'Keep (High BARS Signal)',
        dimensionCode: 'Trade-Off Rigor',
        explanation:
          'Packs rejected alternative, timeline constraint, and business risk into 15 crisp words.',
      },
      {
        id: 'c2-l7-t3',
        candidateSnippet:
          '"Then on Tuesday we had another Zoom call, and then on Wednesday morning I sent two more emails checking in."',
        contextTag: 'Play-by-Play',
        correctCategory: 'Cut (Zero Rubric Signal)',
        dimensionCode: 'Structure & Concision',
        explanation:
          'Calendar diary narration dilutes decision clarity.',
      },
      {
        id: 'c2-l7-t4',
        candidateSnippet:
          '"As a result, clinic wait times fell from 52 minutes to 24 minutes across 180 weekly outpatients."',
        contextTag: 'Result',
        correctCategory: 'Keep (High BARS Signal)',
        dimensionCode: 'Impact Quantification',
        explanation:
          'High-density verified delta in 16 words.',
      },
    ],
    studioTitle: 'C2-L7 · High-Density Compression & Redline Workbench',
    studioInstructions:
      'Deliver a tight 125–165 word story with crisp signposts, then compress the 235-word Redline Surgery challenge without losing verified facts.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Software Engineer · Crisp 75s Technical Story',
        interviewQuestion:
          'Give me a concise 90-second example of simplifying an overly complex system or workflow.',
        frameworkTag: 'STAR',
        recommendedMinWords: 115,
        recommendedMaxWords: 185,
        recommendedTargetSec: 80,
        requiredActionVerbsOrSignals: ['simplified', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['play-by-play diary', 'filler words'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last September, our mobile auth service depended on three redundant token-refresh layers that triggered 19 percent login drops on weak 3G networks. Taking ownership of simplification, I mapped all three retry paths and isolated two conflicting expiry timers. Next, I weighed adding a fourth retry wrapper against consolidating refresh logic into a single deterministic interceptor; I rejected adding another wrapper because extra retries amplified server spikes during outages. Specifically, I deleted 600 lines of legacy auth code, shipped the unified interceptor behind a staged rollout, and monitored 3G telemetry across 50,000 daily sessions. As a result, login failures fell from 19 percent to 2.1 percent within 10 days, cutting auth support tickets by 64 percent while halving onboarding time for new engineers.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Analyst · 75s Executive Synthesis',
        interviewQuestion:
          'Give me a concise example of simplifying a cluttered process to speed up executive decisions.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 115,
        recommendedMaxWords: 185,
        recommendedTargetSec: 80,
        requiredActionVerbsOrSignals: ['interviewed', 'rejected', 'result', 'decisions'],
        mustAvoidTraps: ['verbose setup', 'unquantified result'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Last Q1, our weekly commercial review pack spanned 48 dense slides, causing executives to spend 50 minutes debating stale charts instead of pricing decisions. I owned redesigning the pack into an executive brief. First, I interviewed four VPs to isolate the six leading indicators that actually drove weekly action. Second, the key trade-off was preserving legacy regional appendices versus capping the core brief at 6 decision-first slides; I rejected keeping raw tables in the main deck and moved backup data to a self-serve link. Specifically, I added a 1-line headline takeaway and named owner on every slide. As a result, meeting time dropped from 75 minutes to 35 minutes, weekly analyst prep fell by 8 hours, and pricing approvals accelerated from 10 days to 2 days.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · High-Signal Clinical Handover',
        interviewQuestion:
          'Give us a concise example of streamlining a clinical process to save staff time and improve safety.',
        frameworkTag: 'STARR',
        recommendedMinWords: 115,
        recommendedMaxWords: 185,
        recommendedTargetSec: 85,
        requiredActionVerbsOrSignals: ['streamlined', 'safety', 'reduced', 'reflect'],
        mustAvoidTraps: ['rambling chronology', 'missing reflection'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'Last winter, overnight handover on our 30-bed surgical ward routinely ran 25 minutes over shift end because verbose prose notes buried unstable patients. Taking ownership of improvement, I audited 10 handovers and saw 60 percent of discussion repeated stable blood results already visible on the EHR. Next, I rejected dropping written sheets completely and redesigned a 1-page SBAR-sorted handover template placing high-NEWS2 and pending-scan patients at the top. Specifically, I piloted the sheet for two weeks with six junior doctors and adjusted two column headings from their feedback. As a result, handover time fell from 42 minutes to 18 minutes with zero missed overnight scan escalations. Reflecting on this change proved concise structure directly protects clinician focus and patient safety.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations · Async Process Compression',
        interviewQuestion:
          'Give me a concise example of eliminating operational waste across a distributed team.',
        frameworkTag: 'STAR',
        recommendedMinWords: 115,
        recommendedMaxWords: 185,
        recommendedTargetSec: 80,
        requiredActionVerbsOrSignals: ['eliminated', 'rejected', 'saved', 'result'],
        mustAvoidTraps: ['filler diary', 'collective "we"'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last August, our 12-person remote customer-ops team spent 90 minutes daily inside overlapping status calls across three timezones without cutting backlog. I owned replacing synchronous sprawl with an async operating cadence. First, I logged meeting agendas for two weeks and found 80 percent were one-way status readouts requiring zero live debate. Second, I rejected cancelling all human touchpoints and proposed keeping one focused 20-minute blocker huddle while moving routine status to a 3-bullet morning BLUF thread. Specifically, I built the thread template and modeled 60-second exception escalations for two weeks. As a result, team meeting load dropped from 7.5 hours to 2 hours weekly per person, boosting weekly ticket throughput by 22 percent across 1,200 cases.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Fellowship Panel · Concise Impact Synthesis',
        interviewQuestion:
          'Give us a concise 90-second summary of an initiative you scaled efficiently under tight constraints.',
        frameworkTag: 'STAR',
        recommendedMinWords: 115,
        recommendedMaxWords: 185,
        recommendedTargetSec: 80,
        requiredActionVerbsOrSignals: ['redesigned', 'rejected', 'scaled', 'result'],
        mustAvoidTraps: ['overlong essay', 'vague outcome'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In 2024, our student legal-aid clinic turned away 40 percent of walk-in tenants because unstructured 60-minute intake interviews created severe backlogs. Taking ownership of intake reform, I audited 50 case files and saw 75 percent of tenants needed one of four standard notice templates. Next, I rejected cutting legal review standards and instead created a 10-minute structured pre-screen checklist paired with vetted Urdu-English notice guides. Specifically, I trained eight law volunteers to run pre-screening before attorney consults. As a result, average intake dropped from 60 minutes to 22 minutes, monthly tenants served rose from 45 to 95 with zero increase in volunteer hours, and client satisfaction reached 94 percent.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l7',
      lessonId: 'c2-l7',
      title: 'Zero-Fabrication Redline: Compress 230w Unchunked Monologue to 135w Executive Cut',
      sourceResumeFacts: [
        'Context: 48-slide weekly commercial review pack took 75 minutes and stalled pricing approvals for 10 days.',
        'Action: Interviewed 4 VPs; isolated 6 leading indicators; rejected keeping raw tables in main deck; capped core brief at 6 slides.',
        'Verified Outcome: Meeting fell from 75 minutes to 35 minutes; analyst prep fell by 8 hours/week; approvals cut from 10 days to 2 days.',
      ],
      requiresVerifyMetricPlaceholder: false,
      allowedVerifiedNumbers: [
        '48-slide',
        '48',
        '75 minutes',
        '10 days',
        '4 VPs',
        '4',
        '6',
        '6 slides',
        '35 minutes',
        '8 hours',
        '2 days',
      ],
      flawedRambleText:
        'So basically, last Q1, to be completely honest, our weekly commercial review pack had grown into 48 slides over several years because every region kept adding charts and nobody ever deleted old templates. Every Monday morning our meeting dragged on for 75 minutes and honestly everyone just debated old data while pricing approvals sat stuck for 10 days. We talked to 4 VPs and we realized only 6 leading indicators actually mattered. We thought about keeping all the raw tables inside the main presentation, but we moved them to a link and we cut the deck down to 6 slides with headlines. Eventually, the meeting dropped from 75 minutes to 35 minutes, analyst prep dropped by 8 hours weekly, and pricing approvals sped up from 10 days to 2 days, which made leadership super thrilled.',
      embeddedDefects: [
        {
          tag: 'backstory_bloat',
          offendingSubstring: 'So basically, to be completely honest',
          fixHint: 'Cut filler throat-clearing completely.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'We talked to 4 VPs',
          fixHint: 'Replace plural "We" with first-person "I interviewed 4 VPs".',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we cut the deck down to 6 slides',
          fixHint: 'Use personal "I capped the core brief at 6 decision-first slides".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'made leadership super thrilled',
          fixHint: 'End cleanly on the verified 10-day to 2-day approval speed-up.',
        },
      ],
      mustPreserveFacts: ['48', '75 minutes', '35 minutes', '8 hours', '10 days', '2 days'],
      targetMinWords: 115,
      targetMaxWords: 160,
      modelRedlinedText:
        'Last Q1, our 48-slide weekly commercial review ran 75 minutes and delayed pricing approvals by 10 days because stale regional charts buried key executive decisions. Taking direct ownership of the redesign, I interviewed 4 VPs to isolate the 6 leading commercial indicators that actually triggered weekly action. Next, I evaluated keeping dense regional spreadsheets inside the main deck versus moving raw tables to a self-serve link; I rejected keeping raw tables in the deck and capped the core brief at 6 decision-first slides with action headlines and named owners. As a result, weekly review time dropped from 75 minutes to 35 minutes, analyst preparation fell by 8 hours weekly, and pricing approvals accelerated from 10 days to 2 days.',
    },
    recallTitle: '90-Second Signal Compression Recall',
    recallItems: [
      {
        id: 'c2-l7-r1',
        question:
          'What is the ideal compressed word count for a spoken 70–80 second executive STAR story?',
        options: [
          '130–165 high-density words',
          '450+ exhaustive words',
          '35 words with zero context',
          '300 words of background plus 20 words of result',
        ],
        correctAnswer: '130–165 high-density words',
        errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
        explanation:
          'At 135 WPM, 145–160 words land cleanly around 65–75 seconds with crisp signposts and zero fatigue.',
      },
      {
        id: 'c2-l7-r2',
        question:
          'Which element must NEVER be deleted during story compression?',
        options: [
          'Your personal "I" decision, the rejected trade-off, and the verified before-and-after delta.',
          'The full calendar timeline of every Zoom meeting.',
          'Filler phrases like "basically" and "to be honest."',
          'Your company’s founding year.',
        ],
        correctAnswer:
          'Your personal "I" decision, the rejected trade-off, and the verified before-and-after delta.',
        errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
        explanation:
          'Those three elements drive 80% of structured BARS scoring.',
      },
      {
        id: 'c2-l7-r3',
        question:
          'How do signposts ("First...", "The trade-off was...", "As a result...") help international interviewers?',
        options: [
          'They chunk information cleanly for fast real-time rubric note-taking across accents.',
          'They slow your speech below 100 WPM.',
          'They hide missing metrics.',
          'They replace personal ownership verbs.',
        ],
        correctAnswer:
          'They chunk information cleanly for fast real-time rubric note-taking across accents.',
        errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
        explanation:
          'Clear structural markers let committees map your evidence straight onto their scorecard boxes.',
      },
    ],
  },

  /* ── C2-L8: Timed Behavioral STAR/SCORE Capstone Sprint (3.8+ BARS Gate) ── */
  {
    lessonId: 'c2-l8',
    hiringContextLabel: 'Module C2 Capstone · 3.8+ BARS Gate',
    frameworkLabel: 'Full 5-Dimension Behavioral Integration',
    timeBudgetLabel: '105s Timed Capstone Delivery',
    leanNoTrap:
      'Passing isolated drills on ownership or metrics yet slipping back into collective "we", setup bloat, or missing trade-offs when all 5 BARS dimensions are graded together.',
    barRaiserShift:
      'Execute the complete 5-signal Bar-Raiser checklist in one cohesive 95-second response: <= 20% Stakes, >= 1.5 "I"-to-"We" Ratio, 1 Rejected Option, Verified Metric Delta, and Calm 125–155 WPM Delivery.',
    briefingAudioScript:
      'This capstone tests all five BARS dimensions simultaneously. Hold your setup under twenty seconds, keep personal ownership sharp, name the alternative you ruled out, land your metric delta, and finish cleanly on a lasting takeaway.',
    microCheck: {
      question:
        'Why can a candidate with 4.6 Structure and 4.5 Pragmatics still fail a Big Tech Bar-Raiser capstone?',
      trapOption:
        'Because hiring committees only grade accent and vocabulary size.',
      shiftOption:
        'Because Bar-Raiser rubrics are non-compensatory: breaching the Ownership (< 4.0) or Trade-Off (< 3.8) floor triggers a Lean-No veto even when delivery sounds polished.',
      explanation:
        'Balanced strength across all five dimensions — especially Ownership and Trade-Off Rigor — is mandatory.',
    },
    urduBriefingGloss:
      'اس کیپ اسٹون میں پانچوں پیمانے ایک ساتھ جانچے جاتے ہیں: مختصر پس منظر، واضح "I" ذمہ داری، مسترد شدہ آپشن، ٹھوس اعداد اور پرسکون رفتار۔',
    contrastTitle: 'Unbalanced Fluency vs. Full 5-Dimension Bar-Raiser Capstone',
    ioRationale:
      'Non-compensatory hiring committees evaluate minimum floors across every dimension rather than averaging out a missing ownership or impact pillar.',
    trapLabel: 'Polished Surface, Missing Floor',
    trapQuote:
      '"We delivered a very ambitious cross-functional modernization project last autumn under challenging circumstances, and we collaborated smoothly across engineering and product to achieve great alignment."',
    trapWhy:
      'Sounds executive on the surface yet scores < 2.5 on Ownership, Trade-Offs, and Impact simultaneously.',
    modelLabel: 'Strong-Hire 5-Dimension Capstone',
    modelQuote:
      '"Last autumn, legacy batch billing broke daily across 22,000 accounts. I owned the modernization end to end. First, I isolated three brittle cron dependencies; second, I rejected a 4-month vendor swap in favor of an incremental event-driven worker shipped in 3 weeks with shadow verification. As a result, billing failures fell from 6.5 percent to 0.1 percent, saving 14 support hours weekly and zero customer overcharges."',
    modelGender: 'male',
    modelWhy:
      'Hits 4.5+ on every single BARS dimension inside 70 high-signal words.',
    urduContrastiveNote:
      'خوبصورت الفاظ کافی نہیں؛ ایک مکمل کامیاب جواب میں ذاتی فیصلہ، متبادل کا رد اور حقیقی نتیجہ تینوں ایک ساتھ ہونے چاہئیں۔',
    keyTakeawayRule:
      'Check all 5 boxes before wrapping: Stakes + "I" Actions + Rejected Option + Metric Delta + Safeguard/Reflection.',
    verificationCheck: {
      question:
        'In a final capstone behavioral debrief, what makes your story resilient to follow-up probes?',
      options: [
        'Knowing the exact baseline source, the rejected alternative’s strength, and one honest thing you would improve next time.',
        'Memorizing every word verbatim so you never vary phrasing.',
        'Speaking continuously for 5 minutes so there is no time left for follow-up questions.',
      ],
      correctAnswer:
        'Knowing the exact baseline source, the rejected alternative’s strength, and one honest thing you would improve next time.',
      explanation:
        'Deep ownership of constraints and hindsight improvements signals authentic senior judgment.',
    },
    triageTitle: 'Capstone 5-Dimension Gate Triage',
    triageInstruction:
      'Identify whether each capstone excerpt Clears 3.8+ BARS Gate or Fails Non-Compensatory Floor.',
    triageCategories: [
      'Clears 3.8+ BARS Gate',
      'Fails Non-Compensatory Floor',
    ],
    triageItems: [
      {
        id: 'c2-l8-t1',
        candidateSnippet:
          '"I led the triage, ruled out a manual workaround due to error risk, and cut turnaround from 48 hours to 6 hours across 300 cases."',
        contextTag: 'Full Capstone',
        correctCategory: 'Clears 3.8+ BARS Gate',
        dimensionCode: 'All 5 BARS Dimensions',
        explanation:
          'Personal agency, explicit trade-off, and verifiable baseline-to-outcome metric.',
      },
      {
        id: 'c2-l8-t2',
        candidateSnippet:
          '"Respected panel, we achieved strong synergy on the project and everyone felt the quality improved greatly."',
        contextTag: 'Full Capstone',
        correctCategory: 'Fails Non-Compensatory Floor',
        dimensionCode: 'Ownership & Pragmatics',
        explanation:
          'Fails Ownership ("we"), Impact (no delta), and Pragmatics ("Respected panel").',
      },
      {
        id: 'c2-l8-t3',
        candidateSnippet:
          '"I owned the missed check, alerted our senior nurse within 15 minutes using SBAR, corrected the chart before dosing, and introduced a visual double-check reducing near-misses from 3 to 0."',
        contextTag: 'NHS Capstone',
        correctCategory: 'Clears 3.8+ BARS Gate',
        dimensionCode: 'NHS 3/3 Exceeds',
        explanation:
          'Exemplary Duty of Candour, SBAR safety, measurable governance fix, and ownership.',
      },
      {
        id: 'c2-l8-t4',
        candidateSnippet:
          '"Usually I would prioritize high-impact work first and communicate clearly if blockers arise."',
        contextTag: 'Full Capstone',
        correctCategory: 'Fails Non-Compensatory Floor',
        dimensionCode: 'Episodic Specificity',
        explanation:
          'Hypothetical generalization fails behavioral evidence requirements.',
      },
    ],
    studioTitle: 'C2-L8 · Behavioral Capstone & Zero-Fabrication Final Surgery',
    studioInstructions:
      'Clear the 3.80+ BARS capstone threshold on your target track, then verify your Blind Committee Calibration and final Redline Surgery.',
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        roleContextLabel: 'Senior Engineer · Full 5-Dimension Capstone',
        interviewQuestion:
          'Tell me about the most technically challenging high-stakes delivery you personally led from ambiguity to measurable impact.',
        frameworkTag: 'STAR',
        recommendedMinWords: 130,
        recommendedMaxWords: 225,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['owned', 'rejected', 'latency', 'safeguard'],
        mustAvoidTraps: ['collective "we"', 'no trade-off', 'no metric'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last December, our multi-tenant notification service dropped 11 percent of payment alerts during flash sales, threatening merchant trust across 60,000 daily transactions. On a four-engineer platform squad, I took end-to-end ownership of the architecture fix. First, I traced dropped events to synchronous SMTP timeouts cascading back into our API workers. Second, I evaluated two options: migrating immediately to a paid third-party orchestration suite versus decoupling ingestion with a dead-letter Redis stream and circuit breakers. I rejected the third-party migration because vendor lock-in would double monthly spend and miss our 3-week holiday deadline. Specifically, I authored the decoupled worker, simulated 4x peak failures in staging, and shipped automated replay dashboards. As a result, alert delivery reliability jumped from 89 percent to 99.8 percent across 250,000 holiday alerts, cutting merchant disputes by 52 percent while staying within our existing infrastructure budget.',
      },
      business_consulting: {
        track: 'business_consulting',
        roleContextLabel: 'Strategy Lead · Full McKinsey PEI Capstone',
        interviewQuestion:
          'Tell me about the toughest commercial turnaround or stakeholder challenge you personally drove to measurable results.',
        frameworkTag: 'SCORE',
        recommendedMinWords: 130,
        recommendedMaxWords: 225,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['diagnosed', 'rejected', 'aligned', 'saved'],
        mustAvoidTraps: ['setup bloat', 'vague outcome'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In Q3 last year, a key telecom client saw SME churn double from 4 percent to 8.2 percent over two quarters while sales and service leaders blamed each other for lost revenue. I owned isolating the true driver and aligning both VPs within 14 days. First, I merged billing, ticket, and usage logs across 9,000 SME accounts and proved 66 percent of churn followed unresolved installation delays in Week 1 rather than competitor pricing. Second, I rejected an expensive retention-discount campaign because paying rebates to frustrated customers would erode margin without fixing Week-1 installation. Specifically, I co-designed a 72-hour installation escalation desk with operations and piloted it across two high-churn districts. As a result, Week-1 installation completion rose from 61 percent to 91 percent within 6 weeks, cutting pilot churn from 8.2 percent to 4.5 percent and preserving $780,000 in annualized revenue.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        roleContextLabel: 'NHS Clinician · Full STARR 3/3 Capstone',
        interviewQuestion:
          'Tell us about a complex clinical leadership challenge where you balanced patient safety, multidisciplinary teamwork, and measurable governance impact.',
        frameworkTag: 'STARR',
        recommendedMinWords: 130,
        recommendedMaxWords: 225,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['safety', 'sbar', 'candour', 'reflect'],
        mustAvoidTraps: ['hypothetical drift', 'missing reflection'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'During a busy winter rotation on our 32-bed acute frailty unit last January, delayed sepsis-screening escalations occurred on three consecutive weekend shifts due to fragmented lab-result tracking. I took personal ownership of closing that patient-safety gap alongside our senior sister and pharmacist. First, I audited 40 weekend admissions and found lactate results waited an average of 55 minutes before formal SBAR escalation. Second, I weighed adding another paper form against introducing a 2-minute midday "red-flag huddle" pairing nursing observations with pending bloods; I rejected extra paperwork because form fatigue lowers compliance on stretched shifts. Specifically, I piloted the midday huddle over four weekends, communicated transparently with families under Duty of Candour whenever sepsis treatment started, and logged outcomes via clinical governance. As a result, time-to-first-antibiotic for confirmed sepsis fell from 74 minutes to 38 minutes across 18 cases. Reflecting on this project reinforced how simple multidisciplinary huddles save lives reliably.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        roleContextLabel: 'Remote Operations Lead · Full Capstone',
        interviewQuestion:
          'Tell me about a high-stakes operational failure or scaling bottleneck you personally turned around across global teams.',
        frameworkTag: 'STAR',
        recommendedMinWords: 130,
        recommendedMaxWords: 225,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['isolated', 'rejected', 'scaled', 'reduced'],
        mustAvoidTraps: ['collective "we"', 'no metric'],
        speakerGender: 'male',
        modelStrongHireTranscript:
          'Last October, our remote payroll-operations hub serving 18 countries hit a 7 percent disbursement error rate after onboarding three new EMEA markets, risking regulatory penalties. I took end-to-end ownership of stabilizing global runs before month-end. First, I audited 120 exception tickets and traced 81 percent of errors to manual currency-conversion overrides entered differently across regional analysts. Second, I weighed pausing EMEA onboarding against locking an automated pre-run validation script with dual sign-off on exceptions over $5,000; I rejected halting onboarding because commercial SLAs carried heavy penalty clauses. Specifically, I built the validation rulebook, trained nine remote analysts via short async walkthroughs, and ran dry-run checks 48 hours ahead of payroll cutoff. As a result, disbursement errors fell from 7 percent to 0.3 percent across 14,000 monthly payouts within two cycles, saving 22 rework hours per month.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        roleContextLabel: 'Chevening / Fulbright Capstone · Systems Impact',
        interviewQuestion:
          'Tell us about a flagship leadership effort where you overcame resistance and delivered lasting community or institutional impact.',
        frameworkTag: 'STAR',
        recommendedMinWords: 130,
        recommendedMaxWords: 225,
        recommendedTargetSec: 105,
        requiredActionVerbsOrSignals: ['mobilized', 'rejected', 'measured', 'learned'],
        mustAvoidTraps: ['memorized platitudes', 'no concrete delta'],
        speakerGender: 'female',
        modelStrongHireTranscript:
          'In 2024, district water-quality testing across 15 peri-urban schools in Faisalabad stalled because lab turnaround took 3 weeks and principals received raw chemical tables they could not act on. I led a student-engineer coalition to make testing actionable. First, I partnered with our environmental lab to validate low-cost field coliform strips against full lab assays across 30 baseline samples. Second, I rejected simply publishing a critical report online — which risked alienating school administrators — and instead co-designed color-coded Urdu action cards linked directly to municipal filtration maintenance teams. Specifically, I trained 15 school focal teachers and tracked filter servicing quarterly. As a result, unsafe drinking-water readings fell from 9 of 15 schools to 1 of 15 within five months, reaching 6,400 students daily and directly shaping my graduate focus on scalable environmental governance.',
      },
    },
    redlineChallenge: {
      id: 'redline-c2-l8',
      lessonId: 'c2-l8',
      title: 'Zero-Fabrication Capstone Redline: Full 5-Dimension Upgrade Surgery',
      sourceResumeFacts: [
        'Context: Multi-tenant notification service dropped 11% of alerts across 60,000 daily transactions.',
        'Action: Isolated synchronous SMTP timeouts; rejected paid third-party swap due to 3-week deadline; built decoupled Redis stream worker.',
        'Verified Result: Reliability rose from 89% to 99.8% across 250,000 holiday alerts.',
        'MISSING DATA: Exact percentage drop in merchant support disputes is NOT verified here — insert [VERIFY METRIC: ...].',
      ],
      requiresVerifyMetricPlaceholder: true,
      allowedVerifiedNumbers: [
        '11%',
        '11 percent',
        '60,000',
        '3-week',
        '3 weeks',
        '89%',
        '99.8%',
        '250,000',
        'zero',
        '0',
      ],
      flawedRambleText:
        'Respected Sir, so basically last December our company had a huge holiday sale and our platform engineering team had several people supporting notifications across 60,000 daily transactions. Unfortunately mistakes were made and 11% of alerts were being dropped. We looked into it together and we noticed SMTP timeouts were blocking workers. We considered paying for a third-party swap, though we did not have time in a 3-week window, so we made a decoupled Redis stream worker instead. In the end, reliability went up from 89% to 99.8% across 250,000 holiday alerts, and everyone was really happy because merchant disputes went way down.',
      embeddedDefects: [
        {
          tag: 'honorific_or_apology',
          offendingSubstring: 'Respected Sir, so basically',
          fixHint: 'Remove deferential honorific and filler opener.',
        },
        {
          tag: 'passive_evasion',
          offendingSubstring: 'mistakes were made',
          fixHint: 'State the factual system bottleneck cleanly.',
        },
        {
          tag: 'collective_we_shielding',
          offendingSubstring: 'we made a decoupled Redis stream worker',
          fixHint: 'Replace with personal "I authored the decoupled Redis stream worker".',
        },
        {
          tag: 'vague_unquantified_claim',
          offendingSubstring: 'merchant disputes went way down',
          fixHint: 'Use [VERIFY METRIC: merchant dispute reduction %] rather than vague praise or fake numbers.',
        },
      ],
      mustPreserveFacts: ['11%', '60,000', 'SMTP', 'Redis', '89%', '99.8%', '250,000'],
      targetMinWords: 115,
      targetMaxWords: 165,
      modelRedlinedText:
        'Last December, our multi-tenant notification service dropped 11% of payment alerts across 60,000 daily transactions right before peak holiday traffic. Taking end-to-end ownership on our platform squad, I traced the drops to synchronous SMTP timeouts cascading into API workers. Next, I evaluated migrating to a paid third-party messaging suite versus decoupling ingestion with a dead-letter Redis stream worker; I rejected the vendor swap because integration risk threatened our 3-week holiday deadline. Specifically, I authored the decoupled Redis stream worker, stress-tested failure replays in staging, and shipped live queue alerting. As a result, alert delivery reliability jumped from 89% to 99.8% across 250,000 holiday alerts, and merchant support disputes dropped by [VERIFY METRIC: exact dispute reduction %] with zero extra vendor spend.',
    },
    recallTitle: '90-Second Behavioral Capstone Recall',
    recallItems: [
      {
        id: 'c2-l8-r1',
        question:
          'Which single omission most frequently turns an otherwise fluent 4.2 answer into a 3.3 Bar-Raiser Lean No?',
        options: [
          'Collective "we"-shielding with zero isolated personal trade-off decision',
          'Speaking at a steady 140 WPM pace',
          'Mentioning your team size once in Sentence 1',
          'Using an honest [VERIFY METRIC] tag during practice prep',
        ],
        correctAnswer:
          'Collective "we"-shielding with zero isolated personal trade-off decision',
        errorGenomeId: 'eg_car_01_collective_we_masking',
        explanation:
          'Ownership and Trade-Off Rigor carry mandatory non-compensatory floors.',
      },
      {
        id: 'c2-l8-r2',
        question:
          'On the UK NHS Values Panel, what distinguishes a 3/3 (Exceeds) answer from a 2/3 (Competent) answer?',
        options: [
          'Combining a dated patient-safety episode with measurable governance improvement and explicit STARR reflective learning.',
          'Reciting NHS Constitution slogans without a real shift example.',
          'Speaking faster than 175 WPM.',
          'Avoiding any discussion of mistakes.',
        ],
        correctAnswer:
          'Combining a dated patient-safety episode with measurable governance improvement and explicit STARR reflective learning.',
        errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
        explanation:
          'Reflective system learning elevates clinical competence into 3/3 Exceeds.',
      },
      {
        id: 'c2-l8-r3',
        question:
          'When you compress a story and include an explicit rejected alternative, which two BARS dimensions rise together?',
        options: [
          'Structure & Concision + Trade-Off Rigor',
          'Setup Bloat + Passive Evasion',
          'Honorific Deference + Filler Density',
          'Hypothetical Drift + Script Length',
        ],
        correctAnswer: 'Structure & Concision + Trade-Off Rigor',
        errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
        explanation:
          'Tight structure frees room for analytical trade-offs that pre-empt skeptical probes.',
      },
    ],
  },
];

/* ============================================================================
 * 6 Authored C3 Lessons (30 Cold-Camera Async & Recruiter Fit Packets)
 * ========================================================================== */

const C3_SEEDS: readonly C3LessonSeed[] = [
  /* ── C3-L1: HireVue 30-Second Prep — 3-Bullet Anti-Script Scratchpad ── */
  {
    lessonId: 'c3-l1',
    hiringContextLabel: 'HireVue / Spark Hire · 30s Prep Discipline',
    frameworkLabel: '3-Bullet S · A · R Scratchpad (Zero Teleprompter)',
    timeBudgetLabel: '30s Prep -> 60–100s Recording',
    leanNoTrap:
      'Trying to type a verbatim 180-word paragraph during the 30-second countdown or reading pre-written screen notes — causing flat monotone prosody and obvious gaze drift.',
    barRaiserShift:
      'Use the 30-second prep strictly to jot 3 short memory bullets (1. Thesis + Date, 2. Two "I" Actions + Trade-Off, 3. Baseline -> Outcome Metric), then look cleanly into the lens and speak naturally.',
    briefingAudioScript:
      'Thirty seconds is never enough to write a script, and reading off-screen kills conversational warmth. Jot three short bullets — Thesis, Action, Metric — then look into the camera and talk like a peer.',
    microCheck: {
      question:
        'Why do 2026 asynchronous video interview reviewers penalize candidates who read pasted teleprompter paragraphs?',
      trapOption:
        'Because HireVue blocks browsers from displaying text.',
      shiftOption:
        'Because reading verbatim flattens natural sentence stress, triggers robotic gaze drift, and causes abrupt conversational collapse when live rounds follow.',
      explanation:
        'Three brief keyword anchors preserve natural rhythm, eye contact, and authentic executive presence.',
    },
    urduBriefingGloss:
      '30 سیکنڈ میں پورا پیراگراف نہ لکھیں — صرف تین مختصر نکات (نقطہ آغاز، ذاتی عمل، نتیجہ) نوٹ کریں اور کیمرے کی طرف دیکھ کر فطری انداز میں بولیں۔',
    contrastTitle: 'Teleprompter Script Stiffness vs. 3-Bullet Natural Poise',
    ioRationale:
      'I-O AVI research shows natural prosodic variation and direct lens engagement predict reviewer hire ratings far more strongly than memorized prose.',
    trapLabel: 'Teleprompter Reading / Unstructured Panic',
    trapQuote:
      '"Hello respected recruiter, thank you very much for giving me this wonderful opportunity today... uh... let me check my notes... I want to tell you about my background first..."',
    trapWhy:
      'Burns 15+ seconds on deferential throat-clearing and visible note hunting.',
    modelLabel: 'Strong-Hire 3-Bullet Cold-Camera Launch',
    modelQuote:
      '"Last November, I cut our checkout API error rate from 14 percent to 0.4 percent by shipping an idempotent retry worker 36 hours before peak launch. Specifically, I isolated a synchronous thread lock, rejected a risky full-queue rewrite under deadline pressure, and load-tested 3x traffic in staging — saving roughly 4,400 launch-week orders from failing."',
    modelGender: 'female',
    modelWhy:
      'Lands core result + personal "I" verb in the first 9 seconds directly from 3 compact bullets.',
    urduContrastiveNote:
      'اسکرین سے پڑھنے کے بجائے صرف تین کلیدی الفاظ ذہن میں رکھیں اور پہلے دس سیکنڈ میں مرکزی نتیجہ بیان کریں۔',
    keyTakeawayRule:
      '30s Prep = 3 Bullets Max (<= 8 words per bullet): Hook -> Action/Trade-Off -> Metric.',
    verificationCheck: {
      question:
        'What belongs in Bullet #1 of your 30-second HireVue scratchpad?',
      options: [
        'A 5–8 word Answer-First headline naming your dated episode and core impact.',
        'A full 60-word greeting thanking the company for their time.',
        'Your university GPA and home address.',
      ],
      correctAnswer:
        'A 5–8 word Answer-First headline naming your dated episode and core impact.',
      explanation:
        'Bullet #1 guarantees you deliver an Answer-First lead within the first 15 seconds.',
    },
    triageTitle: '30-Second Scratchpad Quality Triage',
    triageInstruction:
      'Classify each scratchpad entry as Anti-Script Winner or Teleprompter Trap.',
    triageCategories: ['Anti-Script Winner', 'Teleprompter Trap'],
    triageItems: [
      {
        id: 'c3-l1-t1',
        candidateSnippet:
          '"Bullet 1: Oct webhook lock -> cut fails 14% to 0.4% | Bullet 2: I profiled, rejected full rewrite, built retry | Bullet 3: 32k orders safe."',
        contextTag: 'Scratchpad',
        correctCategory: 'Anti-Script Winner',
        dimensionCode: '30s Prep Discipline',
        explanation:
          'Scannable in 1 second without breaking lens focus.',
      },
      {
        id: 'c3-l1-t2',
        candidateSnippet:
          '"Good morning esteemed hiring manager, I am delighted and honored to share an instance where my team collaborated extensively across multiple departments..."',
        contextTag: 'Scratchpad',
        correctCategory: 'Teleprompter Trap',
        dimensionCode: 'Anti-Script Poise',
        explanation:
          'Full scripted sentences trap your eyes on the screen and waste the critical first 15 seconds.',
      },
      {
        id: 'c3-l1-t3',
        candidateSnippet:
          '"Bullet 1: Ward 6 enoxaparin catch (Nov) | Bullet 2: Paused dose, SBAR registrar, Candour | Bullet 3: 4 -> 0 near-misses."',
        contextTag: 'NHS Scratchpad',
        correctCategory: 'Anti-Script Winner',
        dimensionCode: '30s Prep Discipline',
        explanation:
          'Anchors every NHS 3/3 cue in 20 words total.',
      },
      {
        id: 'c3-l1-t4',
        candidateSnippet:
          '"Write out all 4 STAR paragraphs completely so I do not forget any grammar rules."',
        contextTag: 'Prep Strategy',
        correctCategory: 'Teleprompter Trap',
        dimensionCode: 'Anti-Script Poise',
        explanation:
          'Impossible to finish in 30 seconds and guarantees robotic reading.',
      },
    ],
    studioTitle: 'C3-L1 · HireVue 30s Scratchpad -> 90s Cold-Camera Studio',
    studioInstructions:
      'Complete the 30-second 3-bullet scratchpad countdown, then deliver a crisp 60–100 second Answer-First recording before the hard cutoff.',
    recordingHardCutoffSeconds: 110,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Global Tech HireVue · Rapid Problem-Solving',
        screenQuestion:
          'Tell us about a time you diagnosed a complex technical bug under a tight launch deadline.',
        answerFirstTargetCue:
          'Lead within 15s with the bug impact and your personal fix.',
        scratchpadStarterHints: [
          'Hook: Nov payment timeout -> cut fails 14% to 0.4%',
          'Actions: I profiled traces, rejected full rewrite, shipped async retry',
          'Metric: 32,000 orders protected, zero double charges',
        ],
        requiredSignals: ['isolated', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['"hello respected"', 'reading verbatim script'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last November, I eliminated a 14 percent checkout timeout spike 36 hours before our peak launch by shipping a lightweight idempotent retry worker. Specifically, on our three-engineer squad, I profiled live traces and isolated a synchronous lock blocking payment webhooks. Next, I weighed rebuilding the entire queue service against adding bounded exponential retries with dead-letter alerts; I rejected a full rewrite because migration risk threatened our launch window. I authored the retry worker, load-tested 3x peak traffic in staging, and deployed behind a feature flag. As a result, failed orders dropped from 14 percent to 0.4 percent across 32,000 launch-week checkouts with zero billing duplicates, proving fast root-cause isolation beats over-engineering under deadline pressure.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting Async Screen · Analytical Prioritization',
        screenQuestion:
          'Describe a time you had to deliver an executive recommendation with limited time and incomplete data.',
        answerFirstTargetCue:
          'Name the decision you unlocked inside Sentence 1.',
        scratchpadStarterHints: [
          'Hook: Q2 pricing model -> unlocked $420k margin savings in 72h',
          'Actions: I isolated top 15 SKUs (82% variance), rejected cleaning 400 tail SKUs',
          'Metric: Approved on time, 6% margin recovery',
        ],
        requiredSignals: ['prioritized', 'rejected', 'baseline', 'saved'],
        mustAvoidTraps: ['slow greeting', 'missing baseline'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last quarter, I rescued a stalled board pricing review in 72 hours, helping approve a 6 percent margin-recovery plan worth $420,000 annually. Because 40 percent of distributor files arrived inconsistently, I chose an 80/20 analytical cut instead of trying to clean all 400 SKUs manually. First, I isolated the top 15 SKUs driving 82 percent of margin variance; second, I rejected waiting for full IT automation because a 90-day delay would wipe out Q2 margin gains. Specifically, I built a validated normalization script, reconciled outliers with two plant controllers, and displayed clear confidence bounds on every board slide. As a result, leadership signed off on schedule with full trust in the underlying assumptions.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS Virtual Screening · Safe Prioritization',
        screenQuestion:
          'Tell us about a time you prioritized competing clinical demands safely during a stretched shift.',
        answerFirstTargetCue:
          'Open directly with your dated shift and clinical prioritization outcome.',
        scratchpadStarterHints: [
          'Hook: Jan ward surge -> 5/6 discharges cleared safely before 13:00',
          'Actions: I triaged by stability, partnered with pharmacy, rejected rushing warfarin',
          'Metric: 3h A&E wait reduction, 0 errors + reflection',
        ],
        requiredSignals: ['triaged', 'safety', 'rejected', 'reflect'],
        mustAvoidTraps: ['"usually I would"', 'missing reflection'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'During a stretched winter Monday on our 28-bed medical ward last January, I cleared five of six delayed discharges before 13:00 while preventing anticoagulation errors. First, I triaged charts by clinical risk rather than alphabetical order so unstable patients and complex medications received immediate focus. Second, I rejected rushing unverified TTO prescriptions and instead partnered directly with our ward pharmacist on two high-risk warfarin discharges while completing four straightforward summaries first. Specifically, I updated the bed coordinator every 45 minutes via concise SBAR handoffs. As a result, A&E transfer waits dropped by 3 hours with zero medication errors, and reflecting on that morning led me to introduce a 16:00 pre-discharge checklist the day prior.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Remote SaaS AVI · Process Ownership',
        screenQuestion:
          'Tell us about a time you fixed a broken async workflow across distributed teammates.',
        answerFirstTargetCue:
          'Lead immediately with the SLA improvement you delivered.',
        scratchpadStarterHints: [
          'Hook: Sept onboarding redesign -> cut wait from 11d to 5d',
          'Actions: I audited 30 tickets, rejected daily night calls, built intake gate',
          'Metric: 95 accounts, SLA rose 68% to 96%',
        ],
        requiredSignals: ['audited', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['collective "we"', 'cutoff clipping'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last September, I cut cross-timezone client onboarding time from 11 days to 5 days across 95 accounts by replacing ad-hoc chat chasing with a structured async intake gate. First, I audited 30 stalled tickets across Lahore, London, and Austin and found 70 percent stalled on missing billing prerequisites. Second, I rejected adding daily live sync calls because late-night overlap was burning out regional leads; instead, I built a single-page intake checklist paired with a 4-hour escalation rule. Specifically, I trained eight specialists via a 3-minute walkthrough and monitored exception queues daily. As a result, SLA compliance jumped from 68 percent to 96 percent within one month with zero added headcount.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Fellowship Video Screen · Resourceful Leadership',
        screenQuestion:
          'Share a concrete example of mobilizing people to solve a real problem under limited resources.',
        answerFirstTargetCue:
          'State your initiative and measurable beneficiary reach within 15 seconds.',
        scratchpadStarterHints: [
          'Hook: 2024 Rawalpindi coaching -> 84 students, +34% fluency',
          'Actions: I recruited 12 volunteers, rejected lectures for 4-student mock pods',
          'Metric: 19 merit scholarships secured',
        ],
        requiredSignals: ['mobilized', 'rejected', 'result', 'learned'],
        mustAvoidTraps: ['generic passion speech', 'throat clearing'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'In 2024, I launched a zero-budget weekend speaking cohort for 84 public-school scholarship applicants in Rawalpindi, lifting average mock fluency scores by 34 percent in six weeks. First, I secured free classrooms from two headteachers and recruited 12 university peers as coaches. Second, I rejected passive grammar lectures because students freeze in interviews without timed spoken rehearsal; instead, I designed 4-student mock stations with a crisp 1-page scoring rubric. Specifically, I trained all 12 volunteers in two hours and tracked weekly confidence gains. As a result, 19 finalists won provincial merit scholarships, proving how low-cost structured rehearsal narrows opportunity gaps.',
      },
    },
    recallTitle: '90-Second Cold-Camera Prep Recall',
    recallItems: [
      {
        id: 'c3-l1-r1',
        question:
          'What is the maximum effective structure to jot during a 30-second HireVue prep timer?',
        options: [
          '3 compact memory bullets (Answer-First Hook, 2 Personal Actions/Trade-Off, Verified Metric)',
          'A full 200-word verbatim paragraph',
          'Nothing at all — improvise from silence',
          'A list of 15 personality adjectives',
        ],
        correctAnswer:
          '3 compact memory bullets (Answer-First Hook, 2 Personal Actions/Trade-Off, Verified Metric)',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'Three bullets protect both natural camera eye contact and tight structure.',
      },
      {
        id: 'c3-l1-r2',
        question:
          'Within how many seconds of recording start should your core thesis or dated episode land on a one-way AVI?',
        options: ['Within the first 15 seconds', 'Around 55 seconds', 'In the final 10 seconds', 'Timing does not matter'],
        correctAnswer: 'Within the first 15 seconds',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'Async screeners form rapid relevance judgments inside the opening 15 seconds.',
      },
      {
        id: 'c3-l1-r3',
        question:
          'Why should you target wrapping around 90–100 seconds on a 120-second hard-cutoff camera?',
        options: [
          'It leaves a clean 15–20 second safety buffer so your quantified Result is never clipped mid-sentence.',
          'Because cameras stop recording at 90 seconds secretly.',
          'Because longer answers are automatically deleted.',
          'So you can skip explaining your personal actions.',
        ],
        correctAnswer:
          'It leaves a clean 15–20 second safety buffer so your quantified Result is never clipped mid-sentence.',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'Landing cleanly with a calm closing sentence beats a rushed cutoff every time.',
      },
    ],
  },

  /* ── C3-L2: 15-Second Answer-First Lead & Clean 100s Landing ── */
  {
    lessonId: 'c3-l2',
    hiringContextLabel: 'Async Screening · 15s Hook & 100s Finish',
    frameworkLabel: 'Answer-First Pyramid -> Clean Landing',
    timeBudgetLabel: '30s Prep -> 75–100s Delivery',
    leanNoTrap:
      'Saving your main takeaway for the final sentence while rambling through chronological context until the 120-second timer cuts you off mid-clause.',
    barRaiserShift:
      'Flip the triangle: deliver your headline answer or outcome in Sentence 1 (<= 15s), walk cleanly through 2–3 proof points, and land with a calm closing sentence 10–20s before cutoff.',
    briefingAudioScript:
      'On a one-way video screen, there is no interviewer nodding to guide your pacing. Put your bottom-line answer in the first fifteen seconds, walk cleanly through two proof points, and stop ten seconds early.',
    microCheck: {
      question:
        'Why does Answer-First framing protect you even if nerves make you speak slightly slower than planned?',
      trapOption:
        'Because it lets you skip giving any concrete example.',
      shiftOption:
        'Because your thesis and primary impact are already banked in the first 15 seconds rather than trapped at second 119.',
      explanation:
        'Front-loading the headline ensures reviewers immediately grasp your value even before the supporting proof finishes.',
    },
    urduBriefingGloss:
      'ون وے ویڈیو میں مرکزی جواب آخر تک چھپا کر نہ رکھیں — پہلے پندرہ سیکنڈ میں نتیجہ بیان کریں اور کٹ آف سے دس سیکنڈ پہلے پُرسکون اختتام کریں۔',
    contrastTitle: 'Buried Climax Cutoff vs. 15s Answer-First Landing',
    ioRationale:
      'Recruiters screening 40+ HireVue recordings per role weight opening clarity heavily; cutoff clipping signals poor executive time discipline.',
    trapLabel: 'Lead Buried Past 30s + Cutoff Risk',
    trapQuote:
      '"Thank you for this question. To really explain how I handle fast-changing priorities, I should go back to my second job where our company was expanding into three regions and we had many meetings..."',
    trapWhy:
      'Zero thesis inside 15 seconds — reviewer still has no idea what you actually achieved.',
    modelLabel: 'Strong-Hire 15s Answer-First Opener',
    modelQuote:
      '"I handle sudden priority shifts by publishing a 1-page stop-continue-start scope within 24 hours — like last Q4, when I pivoted six remote specialists to launch 14 of 15 enterprise migrations on time while holding SMB SLA at 92 percent."',
    modelGender: 'male',
    modelWhy:
      'Principle + concrete proof + verified metric all delivered in the first 14 seconds!',
    urduContrastiveNote:
      'تمہید باندھنے کے بجائے پہلے ہی جملے میں اپنا اصول اور ایک ٹھوس مثال کا نتیجہ پیش کر دیں۔',
    keyTakeawayRule:
      'Sentence 1 = Headline Thesis + Quantified Anchor (<= 15s). Final Sentence = Clean Stop by 100s.',
    verificationCheck: {
      question:
        'What should you do when you notice only 15 seconds left on a cold-camera countdown while still mid-Action?',
      options: [
        'Use a crisp bridge ("As a result...") to state your verified metric and close cleanly before the cutoff.',
        'Speed up to 220 WPM trying to fit five extra sub-details.',
        'Stop talking abruptly and stare silently at the lens.',
      ],
      correctAnswer:
        'Use a crisp bridge ("As a result...") to state your verified metric and close cleanly before the cutoff.',
      explanation:
        'Landing your Result cleanly preserves executive poise and protects Impact scoring.',
    },
    triageTitle: '15-Second Answer-First Opener Triage',
    triageInstruction:
      'Classify each opening 15 seconds as Buried Lead (Fail) or Answer-First Hook (Pass).',
    triageCategories: ['Buried Lead (Fail)', 'Answer-First Hook (Pass)'],
    triageItems: [
      {
        id: 'c3-l2-t1',
        candidateSnippet:
          '"Hello respected hiring team, thank you so much for this golden chance to record my thoughts today on teamwork."',
        contextTag: '0–15s Window',
        correctCategory: 'Buried Lead (Fail)',
        dimensionCode: 'Answer-First Lead',
        explanation:
          'Zero substance in the highest-attention opening window.',
      },
      {
        id: 'c3-l2-t2',
        candidateSnippet:
          '"Last October, I cut patient-handover times from 42 minutes to 18 minutes by redesigning our ward sheet around SBAR acuity."',
        contextTag: '0–15s Window',
        correctCategory: 'Answer-First Hook (Pass)',
        dimensionCode: 'Answer-First Lead',
        explanation:
          'Immediate dated anchor, action, and measurable clinical gain in 8 seconds.',
      },
      {
        id: 'c3-l2-t3',
        candidateSnippet:
          '"Before I answer directly, let me describe how my university department organizes semester projects."',
        contextTag: '0–15s Window',
        correctCategory: 'Buried Lead (Fail)',
        dimensionCode: 'Answer-First Lead',
        explanation:
          'Pushes gradable evidence past 25 seconds.',
      },
      {
        id: 'c3-l2-t4',
        candidateSnippet:
          '"When facing ambiguous specs, I lock a 1-page v1 scope in 24 hours — last May that helped me ship a monitoring console 2 days early for 28 accounts."',
        contextTag: '0–15s Window',
        correctCategory: 'Answer-First Hook (Pass)',
        dimensionCode: 'Answer-First Lead',
        explanation:
          'Clean thesis immediately grounded in concrete past execution.',
      },
    ],
    studioTitle: 'C3-L2 · 15-Second Answer-First Cold-Camera Lab',
    studioInstructions:
      'Jot 3 bullets in 30 seconds, hit your Answer-First thesis inside the first 15 seconds, and wrap cleanly before the 110-second cutoff.',
    recordingHardCutoffSeconds: 110,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Tech Async Screen · Trade-Off Under Pressure',
        screenQuestion:
          'Describe a time you made a pragmatic technical trade-off to hit an immovable release date.',
        answerFirstTargetCue:
          'State the release saved and exact trade-off in Sentence 1.',
        scratchpadStarterHints: [
          'Hook: Cut mobile login drops 19% to 2.1% via unified interceptor',
          'Trade-Off: Rejected 4th retry wrapper, deleted 600 lines legacy auth',
          'Metric: 50k daily sessions, -64% tickets in 10 days',
        ],
        requiredSignals: ['rejected', 'trade-off', 'reduced', 'result'],
        mustAvoidTraps: ['buried opener', 'cutoff mid-sentence'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last September, I cut mobile login failures from 19 percent to 2.1 percent in 10 days by consolidating three brittle auth layers into one deterministic token interceptor. First, I isolated two conflicting refresh timers breaking sessions on weak 3G connections. Second, I explicitly rejected adding a quick fourth retry wrapper because extra retries amplified server spikes during outages, and I also ruled out a 6-week full auth rewrite. Specifically, I deleted 600 lines of redundant legacy code, rolled out the unified interceptor behind a staged percentage flag, and tracked 50,000 daily sessions. As a result, auth support tickets fell by 64 percent and new-engineer onboarding time dropped in half.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting AVI · Fast Executive Synthesis',
        screenQuestion:
          'Tell us about a time you synthesized complex data quickly so senior leaders could make a high-stakes call.',
        answerFirstTargetCue:
          'Open directly with the executive decision and dollar/time impact.',
        scratchpadStarterHints: [
          'Hook: Cut 48-slide pack to 6 slides -> approvals fell 10d to 2d',
          'Trade-Off: Moved raw tables to appendix, isolated 6 VP KPIs',
          'Metric: Meeting 75m to 35m, saved 8h/week prep',
        ],
        requiredSignals: ['isolated', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['slow setup', 'no baseline'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last Q1, I accelerated executive pricing approvals from 10 days to 2 days by replacing a cluttered 48-slide review pack with a 6-slide decision brief. First, I interviewed four VPs to identify the six leading margin indicators that actually drove weekly action. Second, I rejected keeping raw regional spreadsheets inside the main deck and moved backup tables to a self-serve link while adding a single action headline and owner on each slide. Specifically, I piloted the new brief across two weekly reviews and tightened charts from VP feedback. As a result, meeting length dropped from 75 minutes to 35 minutes and weekly analyst preparation dropped by 8 hours.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS Digital Screen · Quality & Safety Action',
        screenQuestion:
          'Describe a time you introduced a practical change that measurably improved patient safety or clinic efficiency.',
        answerFirstTargetCue:
          'Lead inside 15s with your clinical improvement and audit outcome.',
        scratchpadStarterHints: [
          'Hook: Raised COPD inhaler checks 34% to 86% across 50 notes',
          'Trade-Off: Rejected long memos for 3-tick EHR template + 5m huddle',
          'Metric: 2 critical steroid errors caught + reflection',
        ],
        requiredSignals: ['audit', 'rejected', 'safety', 'reflect'],
        mustAvoidTraps: ['hypothetical theory', 'buried lead'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last autumn, I raised documented COPD inhaler-technique checks from 34 percent to 86 percent over four weeks by embedding a 3-tick spacer prompt directly into our clinic template. First, I audited 50 baseline clinic records to confirm the real compliance gap before proposing solutions. Second, I rejected distributing another long policy email because busy clinicians overlook extra memos mid-clinic; instead, I secured governance sign-off for the brief EHR prompt paired with a 5-minute nursing huddle. Specifically, I re-audited 50 follow-up records a month later. As a result, two patients had serious steroid-inhaler errors corrected immediately, and reflecting on that audit showed me how lightweight workflow nudges sustain patient safety.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Global Remote AVI · Meeting-to-Async Shift',
        screenQuestion:
          'Tell us about a time you improved team productivity across distributed timezones.',
        answerFirstTargetCue:
          'Lead with the hours saved and throughput gain in Sentence 1.',
        scratchpadStarterHints: [
          'Hook: Cut remote meetings 7.5h to 2h/wk -> +22% throughput',
          'Trade-Off: Kept 20m blocker huddle, moved readouts to 3-bullet BLUF',
          'Metric: 12-person team, 1,200 weekly cases',
        ],
        requiredSignals: ['logged', 'rejected', 'saved', 'result'],
        mustAvoidTraps: ['vague teamwork', 'cutoff clip'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last August, I cut meeting time across our 12-person distributed operations team from 7.5 hours to 2 hours per week while lifting ticket throughput by 22 percent. First, I audited two weeks of call agendas and proved 80 percent were routine status readouts requiring zero live debate. Second, I rejected eliminating all synchronous contact because complex blockers still need rapid voice alignment; instead, I replaced status calls with a 3-bullet morning BLUF thread and kept one crisp 20-minute exception huddle. Specifically, I created the template and coached teammates on 60-second risk flags. As a result, weekly resolution rose across 1,200 cases with markedly higher cross-timezone focus.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Scholarship Video Screen · Rapid Adaptation',
        screenQuestion:
          'Describe a time an unexpected setback forced you to pivot quickly without sacrificing quality.',
        answerFirstTargetCue:
          'State the setback and successful pivot outcome inside 15 seconds.',
        scratchpadStarterHints: [
          'Hook: 2024 monsoon flood pivot -> completed 110 student checks on time',
          'Trade-Off: Rejected shrinking sample; validated WhatsApp oral rubric',
          'Metric: 93% agreement vs in-person, adopted by NGO',
        ],
        requiredSignals: ['pivoted', 'rejected', 'validated', 'result'],
        mustAvoidTraps: ['long intro', 'no concrete outcome'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'In August 2024, when monsoon flooding cut road access to three rural schools midway through my literacy study, I preserved my full 110-student sample by designing a calibrated remote oral-reading protocol in 48 hours. First, I rejected dropping the flood-affected schools because excluding them would severely bias my findings. Second, I partnered with local teachers to pilot WhatsApp-voice assessments on 15 students first, verifying 93 percent scoring agreement against earlier in-person checks before scaling. Specifically, I trained six teachers via short voice walkthroughs and completed every check ahead of deadline. As a result, my research defended on schedule with full statistical power and was adopted by a provincial education NGO.',
      },
    },
    recallTitle: '90-Second Answer-First Timing Recall',
    recallItems: [
      {
        id: 'c3-l2-r1',
        question:
          'Which Error-Genome tag fires when a candidate spends the first 25 seconds of a HireVue video on greetings and background?',
        options: [
          'EG-CAR-11 Cold-Camera Lead Burying',
          'EG-CAR-08 Passive Evasion',
          'EG-CAR-07 Offer Folding',
          'EG-CAR-01 Collective We Masking',
        ],
        correctAnswer: 'EG-CAR-11 Cold-Camera Lead Burying',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'EG-CAR-11 catches buried leads past 15s and cutoff clipping at 120s.',
      },
      {
        id: 'c3-l2-r2',
        question:
          'If 15 seconds remain and you are still detailing your second action step, what is the smartest recovery?',
        options: [
          'Pivot immediately with "As a result..." to state your verified metric and close calmly.',
          'Keep talking fast until the camera cuts you off mid-word.',
          'Apologize for running out of time.',
          'Restart your story from the beginning.',
        ],
        correctAnswer:
          'Pivot immediately with "As a result..." to state your verified metric and close calmly.',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'Banking the Result cleanly protects both Structure and Impact scores.',
      },
      {
        id: 'c3-l2-r3',
        question:
          'What makes an Answer-First opening sentence immediately compelling?',
        options: [
          'Action + Concrete Metric or Decision Outcome anchored in a real timeframe.',
          'Thanking the recruiter three different ways.',
          'Explaining your degree title first.',
          'Quoting a motivational proverb.',
        ],
        correctAnswer:
          'Action + Concrete Metric or Decision Outcome anchored in a real timeframe.',
        errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
        explanation:
          'Reviewers know within 10 seconds that your story contains verified impact.',
      },
    ],
  },

  /* ── C3-L3: Comprehensibility Pacing (125–155 WPM) & Silent-Pause Control ── */
  {
    lessonId: 'c3-l3',
    hiringContextLabel: 'Accent-Neutral Prosody · 125–155 WPM',
    frameworkLabel: 'Intelligible Cadence & 0.5s Silent Pauses',
    timeBudgetLabel: '30s Prep -> 75–95s Paced Delivery',
    leanNoTrap:
      'Sprinting through rehearsed clauses at 185+ WPM with rapid "um/basically/actually" fillers — then freezing for 3 seconds when transitioning to numbers.',
    barRaiserShift:
      'Keep your authentic voice while locking a steady 125–155 WPM cadence: stress key action verbs and numbers clearly, and replace every "um" with a calm 0.5-second silent pause.',
    briefingAudioScript:
      'Global panels do not require a British or American accent; they reward effortless intelligibility. Speak at one hundred twenty-five to one hundred fifty-five words per minute, emphasize your numbers cleanly, and trade filler words for confident half-second pauses.',
    microCheck: {
      question:
        'What hurts listener comprehension MOST for strong Pakistani / South Asian graduates on global Zoom or HireVue panels?',
      trapOption:
        'Having an authentic Pakistani English accent.',
      shiftOption:
        'Nervous burst-and-freeze pacing (>175 WPM speed sprints + filler loops) that blurs stress on key numbers and verbs.',
      explanation:
        'Comprehensibility research confirms steady 125–155 WPM pacing and clean clause stress matter vastly more than accent mimicry.',
    },
    urduBriefingGloss:
      'برطانوی یا امریکی لہجے کی نقل ضروری نہیں — 125 تا 155 الفاظ فی منٹ کی متوازن رفتار رکھیں، اعداد پر واضح زور دیں اور "um" کے بجائے آدھا سیکنڈ خاموش وقفہ لیں۔',
    contrastTitle: '190 WPM Filler Sprint vs. 138 WPM Executive Cadence',
    ioRationale:
      'Speech-intelligibility studies show moderate pacing (125–155 WPM) with phrase-final pauses dramatically boosts listener trust and rubric note capture.',
    trapLabel: 'Burst-and-Freeze Filler Sprint (EG-CAR-10)',
    trapQuote:
      '"So-basically-um-we-actually-built-the-new-pipeline-and-like-you-know-cut-wait-time-a-lot... um... wait... yes around thirty percent I think."',
    trapWhy:
      'High filler density (>6/min) and rushed rhythm undercut confidence and obscure metrics.',
    modelLabel: 'Strong-Hire 138 WPM Paced Delivery',
    modelQuote:
      '"Last March — I rebuilt our nightly reconciliation pipeline. First — I isolated three duplicate invoice triggers. Second — I rejected a costly vendor plug-in and shipped a clean SQL validator. As a result — processing dropped from four hours to twenty-two minutes."',
    modelGender: 'female',
    modelWhy:
      'Zero fillers, crisp 0.5-second signpost pauses, and unmistakable emphasis on every number.',
    urduContrastiveNote:
      'جب اگلا نکتہ سوچنا ہو تو "basically" یا "actually" بولنے کے بجائے آدھا سیکنڈ خاموش رہیں — خاموشی اعتماد دکھاتی ہے۔',
    keyTakeawayRule:
      '125–155 WPM + <= 4 fillers/min + 0.5s deliberate pause before metrics and signposts.',
    verificationCheck: {
      question:
        'When your mind briefly searches for the next phrase on camera, what signals the highest executive composure?',
      options: [
        'Taking a calm 0.5-second silent breath before delivering the next signpost cleanly.',
        'Filling every millisecond with "um, actually, basically, you know."',
        'Rushing even faster to finish the sentence.',
      ],
      correctAnswer:
        'Taking a calm 0.5-second silent breath before delivering the next signpost cleanly.',
      explanation:
        'A brief silent pause projects authority and gives reviewers time to absorb your previous metric.',
    },
    triageTitle: 'Prosody & Filler-Control Triage',
    triageInstruction:
      'Classify each delivery pattern as Dysfluent Rate/Filler Risk or Executive Intelligibility.',
    triageCategories: [
      'Dysfluent Rate / Filler Risk',
      'Executive Intelligibility',
    ],
    triageItems: [
      {
        id: 'c3-l3-t1',
        candidateSnippet:
          '210 WPM sprint through technical jargon with 7 "basically/um" fillers in 45 seconds.',
        contextTag: 'Audio Rate',
        correctCategory: 'Dysfluent Rate / Filler Risk',
        dimensionCode: '125–155 WPM',
        explanation:
          'Exceeds intelligible rate ceiling and exceeds the 4/min filler limit.',
      },
      {
        id: 'c3-l3-t2',
        candidateSnippet:
          '142 WPM steady authentic Pakistani English with crisp pauses before "First", "The trade-off", and "38 percent".',
        contextTag: 'Audio Rate',
        correctCategory: 'Executive Intelligibility',
        dimensionCode: 'Comprehensibility',
        explanation:
          'Optimal global intelligibility — accent-neutral excellence.',
      },
      {
        id: 'c3-l3-t3',
        candidateSnippet:
          '88 WPM hesitant delivery with four 3-second mid-clause freezes.',
        contextTag: 'Audio Rate',
        correctCategory: 'Dysfluent Rate / Filler Risk',
        dimensionCode: '125–155 WPM',
        explanation:
          'Falls below 115 WPM floor and fragments listener comprehension.',
      },
      {
        id: 'c3-l3-t4',
        candidateSnippet:
          '135 WPM calm cadence with 1 filler across 90 seconds and clear vocal emphasis on baseline-to-outcome numbers.',
        contextTag: 'Audio Rate',
        correctCategory: 'Executive Intelligibility',
        dimensionCode: 'Executive Prosody',
        explanation:
          'Hits every prosodic benchmark for global video panels.',
      },
    ],
    studioTitle: 'C3-L3 · 125–155 WPM & Zero-Filler Cold-Camera Lab',
    studioInstructions:
      'Practice speaking at a steady 125–155 WPM cadence with <= 4 fillers/min and deliberate 0.5s pauses around your key metrics.',
    recordingHardCutoffSeconds: 110,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Global Tech Screen · Clear Technical Walkthrough',
        screenQuestion:
          'Explain a complex performance or reliability fix you led so both an engineering manager and a recruiter can follow easily.',
        answerFirstTargetCue:
          'Open cleanly at steady pace stating the customer pain you fixed.',
        scratchpadStarterHints: [
          'Hook: Cut 50k-row CSV export from 42s to 6s',
          'Actions: Profiled RAM spike, rejected new microservice, built cursor stream',
          'Metric: -78% memory, tickets 25 -> 1/week',
        ],
        requiredSignals: ['profiled', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['>165 WPM sprint', 'filler clusters'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last February, I reduced large enterprise report exports from 42 seconds to 6 seconds by replacing bulk memory loading with cursor-based streaming. First, I profiled our server memory and found exporting 50,000 rows crashed workers by loading every record into RAM simultaneously. Second, I evaluated spinning up a separate export microservice versus streaming rows in chunks inside our existing API; I rejected a new service because extra infrastructure would add three weeks with no speed advantage. Specifically, I implemented streaming chunks with completion webhooks and tested 100,000-row downloads in staging. As a result, peak memory dropped by 78 percent and weekly customer export tickets fell from 25 down to 1.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting Screen · Crisp Client Communication',
        screenQuestion:
          'Walk us through a time you translated dense financial or operational data into one clear executive action.',
        answerFirstTargetCue:
          'State the financial insight and action in Sentence 1 with zero fillers.',
        scratchpadStarterHints: [
          'Hook: Saved $38k/mo by fixing ERP air-freight default',
          'Actions: Audited 1,400 shipments, rejected early renegotiation, 48h rule',
          'Metric: Expedited air 28% -> 9% in 6 weeks',
        ],
        requiredSignals: ['audited', 'rejected', 'saved', 'result'],
        mustAvoidTraps: ['rushed numbers', 'filler words'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last Q2, I saved our logistics unit $38,000 per month by showing leadership that outdated ERP defaults were sending 28 percent of routine partial orders via expensive next-day air. First, I audited 1,400 carrier invoices across six months to isolate avoidable expedited spend. Second, I rejected immediately renegotiating carrier rates because we lacked volume discipline until internal waste stopped. Specifically, I designed a 48-hour dispatch consolidation rule and piloted it cleanly across our two busiest regional hubs. As a result, expedited air share fell from 28 percent to 9 percent within six weeks with zero delivery delays.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS Video Screen · Clear Compassionate Delivery',
        screenQuestion:
          'Tell us about a time clear, unhurried communication prevented misunderstanding for a patient or family.',
        answerFirstTargetCue:
          'Open calmly with the patient safety/reassurance outcome you achieved.',
        scratchpadStarterHints: [
          'Hook: Clarified elderly BP regimen via calm teach-back call',
          'Actions: Called within 30m, Candour, speakerphone with daughter',
          'Metric: Zero dosing error + permanent teach-back habit',
        ],
        requiredSignals: ['candour', 'teach-back', 'safety', 'reflect'],
        mustAvoidTraps: ['rushed jargon', 'hypothetical drift'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last October, I prevented an outpatient blood-pressure dosing error by phoning an elderly patient within 30 minutes to clarify his new regimen using calm teach-back. Earlier that afternoon, clinic pressure had rushed my verbal wrap-up, leaving him unsure whether to stop his older tablet. First, I apologized transparently in line with NHS Duty of Candour rather than minimizing his confusion. Second, I rejected giving another rapid verbal list and instead invited his daughter onto speakerphone, paused after each tablet name, and asked him to repeat his morning schedule back in his own words alongside a bold 3-line written card. As a result, he followed the safe regimen with zero adverse effects, and reflecting on that call embedded unhurried teach-back into my daily clinical practice.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Remote SaaS Screen · Clear Cross-Border Clarity',
        screenQuestion:
          'Explain how you simplified an error-prone workflow for teammates across different regions.',
        answerFirstTargetCue:
          'State the error drop cleanly in your opening sentence.',
        scratchpadStarterHints: [
          'Hook: Cut payroll errors 7% to 0.3% across 18 countries',
          'Actions: Audited 120 exceptions, rejected halting EMEA, validation script',
          'Metric: 14,000 payouts, saved 22h/mo rework',
        ],
        requiredSignals: ['audited', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['fast mumbling', 'filler loops'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last October, I reduced global payroll errors from 7 percent to 0.3 percent across 18 countries by replacing manual currency overrides with a pre-run validation script. First, I audited 120 error tickets and traced 81 percent to inconsistent manual formatting across regional analysts. Second, I rejected pausing new EMEA client onboarding because commercial penalties were steep; instead, I built automated validation checks with dual approval above $5,000 and recorded clear 2-minute walkthrough videos. Specifically, I ran dry-run audits 48 hours before every monthly cutoff. As a result, 14,000 monthly payouts processed cleanly while saving 22 hours of monthly rework.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Fellowship Video Screen · Public-Interest Clarity',
        screenQuestion:
          'Explain a technical or research insight you communicated clearly to non-specialist community partners.',
        answerFirstTargetCue:
          'Lead with the real-world community outcome in Sentence 1.',
        scratchpadStarterHints: [
          'Hook: Cut unsafe school water from 9/15 to 1/15 schools',
          'Actions: Validated field strips, rejected dense lab tables for Urdu cards',
          'Metric: 6,400 students daily safe water in 5 months',
        ],
        requiredSignals: ['validated', 'rejected', 'result', 'learned'],
        mustAvoidTraps: ['academic jargon sprint', 'fillers'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'In 2024, I helped cut unsafe drinking-water readings from 9 of 15 peri-urban schools down to 1 of 15 in Faisalabad by translating chemical lab tables into color-coded Urdu action cards. First, I validated low-cost coliform test strips against university lab assays across 30 baseline samples. Second, I rejected publishing a dense English report because principals needed immediate maintenance triggers rather than raw parts-per-million charts. Specifically, I trained 15 focal teachers to pair each color card directly with municipal filter servicing requests. As a result, 6,400 students gained consistent safe drinking water within five months, confirming how clear non-specialist communication multiplies engineering impact.',
      },
    },
    recallTitle: '90-Second Prosody & Pause Control Recall',
    recallItems: [
      {
        id: 'c3-l3-r1',
        question:
          'What is the optimal accent-neutral speaking rate for global interview panels and HireVue screens?',
        options: [
          '125–155 words per minute with crisp 0.5-second pauses',
          '195–220 words per minute to fit extra facts',
          '80–95 words per minute with long pauses',
          'Rate has no effect on listener comprehension',
        ],
        correctAnswer:
          '125–155 words per minute with crisp 0.5-second pauses',
        errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
        explanation:
          '125–155 WPM maximizes global intelligibility across accents and video audio compression.',
      },
      {
        id: 'c3-l3-r2',
        question:
          'Above what filler rate per minute does SpeakUp flag Executive Pragmatics risk on Cold-Camera recordings?',
        options: [
          '> 4.0 fillers per minute',
          '> 25 fillers per minute',
          'Even 1 filler in 5 minutes fails automatically',
          'Fillers are never measured',
        ],
        correctAnswer: '> 4.0 fillers per minute',
        errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
        explanation:
          'Trading "um/basically" for silent 0.5s pauses keeps filler density comfortably under 4/min.',
      },
      {
        id: 'c3-l3-r3',
        question:
          'Does global hiring research require Pakistani candidates to imitate a British or American accent?',
        options: [
          'No — natural authentic voice with steady 125–155 WPM rhythm and clear word stress scores highest.',
          'Yes — accent mimicry is required for Big Tech.',
          'Yes — NHS deducts points for South Asian accents.',
          'Only in software roles.',
        ],
        correctAnswer:
          'No — natural authentic voice with steady 125–155 WPM rhythm and clear word stress scores highest.',
        errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
        explanation:
          'Intelligibility and structural clarity—never accent imitation—drive fair global assessment.',
      },
    ],
  },

  /* ── C3-L4: Company & Role Motivation Without Generic Flattery ── */
  {
    lessonId: 'c3-l4',
    hiringContextLabel: 'Motivation & Fit · Peer Value Alignment',
    frameworkLabel: 'Specific Challenge + Proven Proof + Future Value',
    timeBudgetLabel: '30s Prep -> 60–85s Motivation Answer',
    leanNoTrap:
      'Offering interchangeable flattery ("your prestigious global company is my dream and I am eager to learn from seniors") that could be copy-pasted onto 100 employers.',
    barRaiserShift:
      'Connect ONE specific product, clinical, or mission challenge of this organization directly to a verified result you already delivered, showing mutual peer value.',
    briefingAudioScript:
      'Generic flattery like "your prestigious company is my dream" tells a recruiter nothing. Name one real problem this team is solving right now, link it to a verified result you already delivered, and explain how you want to expand that impact here.',
    microCheck: {
      question:
        'What transforms a generic "Why our company?" answer into a Strong-Hire peer pitch?',
      trapOption:
        'Praising their Fortune 500 ranking and saying you hope to learn lots from them.',
      shiftOption:
        'Citing one specific operational/product/clinical initiative they are scaling and pairing it with one quantified proof point from your own track record.',
      explanation:
        'Employers hire problem-solvers who understand their exact roadmap, not passive admirers.',
    },
    urduBriefingGloss:
      'عام خوشامد ("آپ کی عظیم کمپنی میرا خواب ہے") کے بجائے اس ادارے کے ایک حقیقی چیلنج کو اپنے گزشتہ ٹھوس تجربے سے جوڑ کر باہمی قدر دکھائیں۔',
    contrastTitle: 'Interchangeable Flattery vs. Specific Peer Value Pitch',
    ioRationale:
      'Role-specific motivation signals preparation depth, lowers early-attrition risk, and replaces student deference with peer-level contribution.',
    trapLabel: 'Generic Deferential Flattery',
    trapQuote:
      '"Respected Sir, your esteemed organization is the number-one global leader and it would be my humblest honor to learn under your brilliant senior managers."',
    trapWhy:
      'Signals subordination and zero research into the role’s actual work.',
    modelLabel: 'Strong-Hire Specific Value Pitch',
    modelQuote:
      '"Two things draw me specifically to this payments reliability role. First, your move into instant cross-border settlement directly mirrors the webhook-idempotency bottleneck I solved last year, where I cut failed orders from 14 percent to 0.4 percent. Second, I want to build on that foundation across high-throughput multi-currency rails where reliability directly drives merchant retention."',
    modelGender: 'male',
    modelWhy:
      'Names specific roadmap challenge + verified personal proof + clear mutual contribution.',
    urduContrastiveNote:
      '"مجھے سیکھنے کا موقع دیں" کے بجائے یہ بتائیں کہ آپ کا گزشتہ تجربہ اس ٹیم کے کس مسئلے کو حل کرنے میں مدد دے گا۔',
    keyTakeawayRule:
      'Their Specific Challenge + Your Verified Parallel Result + 12-Month Contribution.',
    verificationCheck: {
      question:
        'Which phrase subtly undermines a mid-career or graduate applicant during "Why us?"',
      options: [
        '"I am just looking for a chance to learn from a big brand name."',
        '"Your Q3 launch of regional clinics matches the audit work where I lifted compliance from 34% to 86%."',
        '"I am excited to bring my async operations playbook to your EMEA expansion."',
      ],
      correctAnswer:
        '"I am just looking for a chance to learn from a big brand name."',
      explanation:
        'Positions you as a passive taker rather than an immediate contributor.',
    },
    triageTitle: 'Motivation Signal Triage',
    triageInstruction:
      'Classify each motivation line as Generic Flattery (Weak) or Specific Value Match (Strong).',
    triageCategories: [
      'Generic Flattery (Weak)',
      'Specific Value Match (Strong)',
    ],
    triageItems: [
      {
        id: 'c3-l4-t1',
        candidateSnippet:
          '"Your esteemed firm has an amazing culture and global prestige that every graduate dreams of joining."',
        contextTag: 'Why Us',
        correctCategory: 'Generic Flattery (Weak)',
        dimensionCode: 'Role Alignment',
        explanation:
          'Could be pasted onto any company website verbatim.',
      },
      {
        id: 'c3-l4-t2',
        candidateSnippet:
          '"Your Trust’s recent frailty-pathway expansion aligns closely with my ward audit where midday huddles cut sepsis antibiotic times from 74 to 38 minutes."',
        contextTag: 'NHS Why Us',
        correctCategory: 'Specific Value Match (Strong)',
        dimensionCode: 'Role Alignment',
        explanation:
          'Links real Trust strategy directly to proven clinical impact.',
      },
      {
        id: 'c3-l4-t3',
        candidateSnippet:
          '"I humbly request an opportunity to learn everything from your honorable seniors."',
        contextTag: 'Why Us',
        correctCategory: 'Generic Flattery (Weak)',
        dimensionCode: 'Executive Pragmatics',
        explanation:
          'Triggers EG-CAR-06 honorific over-deference and passive learner framing.',
      },
      {
        id: 'c3-l4-t4',
        candidateSnippet:
          '"Your remote expansion into EMEA payroll matches my work cutting multi-country disbursement errors from 7% to 0.3%."',
        contextTag: 'Remote Ops Why Us',
        correctCategory: 'Specific Value Match (Strong)',
        dimensionCode: 'Role Alignment',
        explanation:
          'Shows immediate transferable execution value.',
      },
    ],
    studioTitle: 'C3-L4 · Role Motivation Cold-Camera Pitch Lab',
    studioInstructions:
      'Deliver a 60–85 second peer-level "Why this role and organization?" pitch anchored in one real roadmap challenge and one verified win.',
    recordingHardCutoffSeconds: 105,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Engineering Screen · Why This Team?',
        screenQuestion:
          'Why do you want to join this engineering organization and what specific value will you bring in your first six months?',
        answerFirstTargetCue:
          'Name the specific engineering challenge and your matching proof point inside 15s.',
        scratchpadStarterHints: [
          'Hook: Multi-region reliability roadmap matches my 4.4s -> 0.7s p99 win',
          'Proof: Owned indexing + async retry cuts with zero billing errors',
          'Contribution: Harden checkout observability in first 90 days',
        ],
        requiredSignals: ['specifically', 'reduced', 'trade-off', 'contribution'],
        mustAvoidTraps: ['"prestigious company"', 'over-deference'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'I am targeting this platform-engineering role specifically because your expansion into high-volume real-time payments matches the reliability problems I have already solved in production. First, last October I owned cutting checkout API p99 latency from 4.4 seconds down to 0.7 seconds across 45,000 daily orders by rejecting a risky full-cache rewrite and shipping targeted composite indexing with zero billing incidents. Second, I appreciate how your engineering blog emphasizes pragmatic trade-offs and automated rollback safety rather than over-engineered rewrites. In my first six months, I plan to bring that same profiling discipline and incident-prevention mindset to harden your multi-currency webhook pipelines while shipping cleanly with product squads.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting Screen · Why Consulting & Our Practice?',
        screenQuestion:
          'Why does our strategy practice fit your career trajectory, and what concrete impact can you add on client engagements?',
        answerFirstTargetCue:
          'Connect a specific practice capability to your proven analytical turnaround inside 15s.',
        scratchpadStarterHints: [
          'Hook: Commercial transformation practice fits my $420k pricing + $780k churn wins',
          'Proof: Fast 80/20 models + aligning skeptical VPs via bounded pilots',
          'Contribution: Bring execution-tested rigor to emerging-market growth',
        ],
        requiredSignals: ['specifically', 'impact', 'aligned', 'trade-off'],
        mustAvoidTraps: ['flattery', 'vague prestige'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'I want to join your commercial-transformation practice specifically because you pair rigorous financial modeling with hands-on stakeholder implementation rather than handing clients static reports. Last year, I owned a pricing-and-churn turnaround across 9,000 SME accounts where I rejected blanket discounting, aligned two opposing VPs around a bounded 6-week pilot, and preserved $780,000 in annualized revenue. That experience taught me I thrive when tight data analysis has to persuade real operational leaders under deadline pressure. Bringing that execution-tested analytical lens to your regional retail and telecom clients is the exact next challenge where I can contribute from week one.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS Trust Screen · Why This Trust & Specialty?',
        screenQuestion:
          'Why have you applied to this specific NHS Trust and department, and what strengths do you bring to our multidisciplinary team?',
        answerFirstTargetCue:
          'Link a genuine Trust clinical service or QIP focus to your verified ward outcome inside 15s.',
        scratchpadStarterHints: [
          'Hook: Acute frailty & sepsis pathway aligns with my 74m -> 38m audit',
          'Proof: Multidisciplinary SBAR huddles + Duty of Candour + teach-back',
          'Contribution: Strengthen safe weekend handover and QIP audits',
        ],
        requiredSignals: ['specifically', 'safety', 'audit', 'reflect'],
        mustAvoidTraps: ['generic NHS flattery', 'passive tone'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'I am excited to apply to this Trust’s acute-medicine department specifically because of your integrated frailty unit and strong culture of junior-led quality improvement. On my previous 32-bed acute ward, I audited weekend sepsis escalations, rejected adding extra form burden, and piloted a 2-minute midday multidisciplinary huddle that cut time-to-first-antibiotic from 74 minutes to 38 minutes across 18 cases. Alongside clinical governance, I prioritize clear SBAR communication and compassionate Duty of Candour with anxious families. Joining your team lets me contribute immediate ward-flow discipline and audit rigor while developing further within a collaborative NHS environment.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Remote SaaS Screen · Why Distributed Ops Here?',
        screenQuestion:
          'Why does our remote-first operations role appeal to you, and how does your experience match our current growth stage?',
        answerFirstTargetCue:
          'Tie their growth bottleneck directly to your verified remote-ops delta inside 15s.',
        scratchpadStarterHints: [
          'Hook: EMEA scaling matches my 11d -> 5d onboarding & 7% -> 0.3% payroll wins',
          'Proof: Async BLUF playbooks + validation gates across 4 timezones',
          'Contribution: Build low-meeting SLA reliability as volume doubles',
        ],
        requiredSignals: ['specifically', 'async', 'reduced', 'result'],
        mustAvoidTraps: ['"dream remote job"', 'no concrete proof'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'I am specifically drawn to your operations-lead role because scaling enterprise onboarding across EMEA without bloating live meetings is the exact challenge I love solving. In my current distributed role across Lahore, London, and Austin, I cut client onboarding from 11 days to 5 days across 95 accounts by replacing ad-hoc chat chasing with an async intake gate, lifting SLA compliance from 68 percent to 96 percent. I value remote-first cultures that judge people by crisp written clarity and measurable outcomes rather than online seat time. In my first quarter, I can immediately deploy structured exception tracking so your team doubles partner volume without sacrificing response quality.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Chevening / Fulbright Screen · Program-to-Impact Fit',
        screenQuestion:
          'Why is this specific degree program and fellowship essential to your five-year impact plan back home?',
        answerFirstTargetCue:
          'Connect a concrete home-country systems gap to specific program modules inside 15s.',
        scratchpadStarterHints: [
          'Hook: Peri-urban water governance gap -> MSc Environmental Policy modules',
          'Proof: Scaled safe school water 9/15 -> 1/15 schools (6,400 students)',
          'Contribution: Build municipal testing standards over next 5 years',
        ],
        requiredSignals: ['specifically', 'impact', 'modules', 'result'],
        mustAvoidTraps: ['vague prestige praise', 'no 5-year plan'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'I am targeting this MSc in Water Governance specifically because its applied municipal-finance and public-health modules directly address the policy bottleneck I hit in Faisalabad. In 2024, my student coalition reduced unsafe school drinking-water readings by 88 percent — from 9 of 15 schools down to 1 of 15 — reaching 6,400 users daily through low-cost test strips and Urdu action cards. Rather than relying on fieldwork alone, I recognize scaling beyond 15 campuses requires sustainable municipal tariff design and regulatory enforcement. Returning home after this fellowship, I plan to partner with provincial public-health engineering teams over the next 5 years to embed quarterly water compliance across 300 public campuses.',
      },
    },
    recallTitle: '90-Second Role Motivation Recall',
    recallItems: [
      {
        id: 'c3-l4-r1',
        question:
          'What is the core flaw of saying "Your prestigious company is my dream and I want to learn from seniors"?',
        options: [
          'It is interchangeable flattery with zero proof of role research or mutual peer contribution.',
          'It is too data-heavy.',
          'It mentions company initiatives too specifically.',
          'It uses active first-person verbs.',
        ],
        correctAnswer:
          'It is interchangeable flattery with zero proof of role research or mutual peer contribution.',
        errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
        explanation:
          'Peer-level motivation pairs their concrete roadmap with your proven past results.',
      },
      {
        id: 'c3-l4-r2',
        question:
          'What 3-part formula builds an unmistakable Strong-Hire "Why us?" response?',
        options: [
          'Their Specific Challenge + Your Verified Parallel Result + Your Next-6-Month Contribution',
          'Company History + Compliments + Humble Request',
          'Salary Goal + Commute Time + Degree Name',
          'Three generic adjectives about workplace culture',
        ],
        correctAnswer:
          'Their Specific Challenge + Your Verified Parallel Result + Your Next-6-Month Contribution',
        errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
        explanation:
          'Directly proves why you will add immediate value on their exact priorities.',
      },
      {
        id: 'c3-l4-r3',
        question:
          'On Chevening or Fulbright panels, what distinguishes top-scoring program motivation?',
        options: [
          'Linking proven grassroots leadership to specific degree modules and a realistic 5-year home-country impact plan.',
          'Praising UK/US university rankings generally.',
          'Listing ten unrelated career dreams.',
          'Reading a memorized statement of purpose word-for-word.',
        ],
        correctAnswer:
          'Linking proven grassroots leadership to specific degree modules and a realistic 5-year home-country impact plan.',
        errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
        explanation:
          'Coherence between past evidence, specific coursework, and measurable future impact wins fellowships.',
      },
    ],
  },

  /* ── C3-L5: Recruiter Screen — Compensation Range, Visa & Notice Framing ── */
  {
    lessonId: 'c3-l5',
    hiringContextLabel: 'Recruiter Gate · Compensation & Logistics Poise',
    frameworkLabel: 'Scope-First Anchoring Without Apologizing',
    timeBudgetLabel: '30s Prep -> 60–80s Recruiter Response',
    leanNoTrap:
      'Blurting out an under-market number apologetically ("anything you offer is fine, Sir"), revealing low current local salary prematurely, or sounding defensive about visa/notice timelines.',
    barRaiserShift:
      'Confirm scope alignment first, state a calm researched market band anchored to the role’s value (not past local pay), and give crystal-clear, solution-oriented notice/work-authorization facts.',
    briefingAudioScript:
      'Early recruiter checks on salary and notice period are logistics gates, not traps — unless you under-anchor out of politeness. Anchor on market value for the role’s scope, stay warm and factual on notice or sponsorship, and ask for the budgeted band calmly.',
    microCheck: {
      question:
        'A remote US/UK recruiter asks on a 15-minute screen: "What are your salary expectations?" You know the role band is $95k–$115k. What is the strongest move?',
      trapOption:
        '"Currently in Lahore I earn $24,000, so honestly even $45,000 would be amazing for me, Sir."',
      shiftOption:
        '"I am focused on finding the right scope fit first; based on my production ownership experience and market benchmarks for this level, I am targeting $102,000 to $112,000 total base — how does that align with the budgeted range for the role?"',
      explanation:
        'Anchoring on market value for the role’s scope protects 20–50% compensation equity without sounding confrontational.',
    },
    urduBriefingGloss:
      'ابتدائی ریکروٹر کال میں تنخواہ پر معذرت یا پرانی کم تنخواہ کا حوالہ نہ دیں — رول کی عالمی مارکیٹ رینج اعتماد سے بتائیں اور بجٹ رینج کے بارے میں پُرسکون سوال کریں۔',
    contrastTitle: 'Self-Discounting Apology vs. Calm Market-Anchored Framing',
    ioRationale:
      'Anchoring bias strongly shapes final offer bands; calm, data-grounded range framing signals commercial maturity and parity.',
    trapLabel: 'Premature Folding / Apologetic Under-Anchor',
    trapQuote:
      '"Sorry to ask about money, whatever standard package your honorable company decides is completely fine with me, and I can quit my job tomorrow if needed."',
    trapWhy:
      'Triggers EG-CAR-07 Offer Folding and signals low commercial boundaries.',
    modelLabel: 'Strong-Hire Market-Anchored Frame',
    modelQuote:
      '"Based on the senior scope we discussed and market benchmarks for distributed roles at this level, my target range is $105,000 to $115,000, flexible depending on total equity and benefits — does that sit comfortably within your budgeted band? On timing, my contractual notice is 30 days, and I am ready to start smoothly right after a clean handover."',
    modelGender: 'female',
    modelWhy:
      'Calm, peer-level, market-anchored, flexible on total comp, and professional on handover integrity.',
    urduContrastiveNote:
      'نوٹس پیریڈ یا ویزا پر گھبرانے کے بجائے صاف، پیشہ ورانہ اور حل پر مبنی تاریخ بتائیں تاکہ ریکروٹر کو اعتماد ملے۔',
    keyTakeawayRule:
      'Role-Value Market Range + Total-Comp Flexibility + "How does that align with your budgeted band?"',
    verificationCheck: {
      question:
        'Why should you mention honoring a clean 30-day handover rather than saying "I will abandon my current employer tomorrow"?',
      options: [
        'It proves professional integrity and signals you will treat the new employer with the same reliability.',
        'Recruiters dislike fast start dates.',
        'Notice periods are legally identical worldwide.',
      ],
      correctAnswer:
        'It proves professional integrity and signals you will treat the new employer with the same reliability.',
      explanation:
        'Professional transitions signal trustworthiness without blocking negotiation on start flexibility.',
    },
    triageTitle: 'Recruiter Logistics Framing Triage',
    triageInstruction:
      'Classify each recruiter-screen reply as Self-Discounting Trap or Executive Boundary.',
    triageCategories: ['Self-Discounting Trap', 'Executive Boundary'],
    triageItems: [
      {
        id: 'c3-l5-t1',
        candidateSnippet:
          '"Whatever you think is fair, Sir — I am just grateful to be considered."',
        contextTag: 'Comp Check',
        correctCategory: 'Self-Discounting Trap',
        dimensionCode: 'Anchor Protection',
        explanation:
          'Folds immediately and invites a bottom-of-band offer.',
      },
      {
        id: 'c3-l5-t2',
        candidateSnippet:
          '"My target base is £58,000 to £64,000 based on this role’s scope; how does that compare to the approved range?"',
        contextTag: 'Comp Check',
        correctCategory: 'Executive Boundary',
        dimensionCode: 'Anchor Protection',
        explanation:
          'Calm, researched, and invites transparent two-way band alignment.',
      },
      {
        id: 'c3-l5-t3',
        candidateSnippet:
          '"I have my GMC registration and IELTS/OET verified, so Certificate of Sponsorship paperwork can move smoothly within standard NHS 6–8 week timelines."',
        contextTag: 'NHS Visa Gate',
        correctCategory: 'Executive Boundary',
        dimensionCode: 'Recruiter Poise',
        explanation:
          'Removes administrative friction by showing regulatory readiness upfront.',
      },
      {
        id: 'c3-l5-t4',
        candidateSnippet:
          '"Sorry about needing sponsorship, I know it is a huge headache for your HR team."',
        contextTag: 'Visa Gate',
        correctCategory: 'Self-Discounting Trap',
        dimensionCode: 'Executive Pragmatics',
        explanation:
          'Apologizing for standard global sponsorship makes you sound like a burden rather than high-value talent.',
      },
    ],
    studioTitle: 'C3-L5 · Recruiter Screen & Anchor Protection Lab',
    studioInstructions:
      'Handle compensation band, notice period, and work-authorization checks calmly within 60–85 seconds without apologizing or folding.',
    recordingHardCutoffSeconds: 100,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Global Tech Recruiter Screen · Band & Start Timing',
        screenQuestion:
          'Before we advance to technical rounds, what are your target compensation expectations and earliest realistic start date?',
        answerFirstTargetCue:
          'State scope-anchored market band and notice timeline clearly inside 15s.',
        scratchpadStarterHints: [
          'Hook: Target $105k–$115k base based on senior reliability scope',
          'Proof: 45k-order API latency & 99.8% alert delivery ownership',
          'Logistics: 30-day clean handover; ask recruiter’s budgeted range',
        ],
        requiredSignals: ['target', 'scope', 'band', 'notice'],
        mustAvoidTraps: ['under-anchoring', 'apologizing'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Based on the senior backend scope we discussed and market benchmarks for distributed teams at this level, my target range is $105,000 to $115,000 base, with flexibility depending on total equity and benefits. I anchor that range on production ownership — specifically cutting checkout p99 latency from 4.4 seconds to 0.7 seconds across 45,000 daily orders and lifting alert reliability to 99.8 percent. Rather than locking rigidly on a single figure before meeting the engineering panel, could you share how that aligns with your budgeted band for this level? On logistics, I have a standard 30-day notice period to ensure a clean handover and can start immediately afterward with zero contractor-setup delays.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting Recruiter · Mobility & Compensation',
        screenQuestion:
          'How do you think about compensation expectations, travel/relocation readiness, and notice timeline for this consulting role?',
        answerFirstTargetCue:
          'Answer band alignment and relocation readiness directly within 15s.',
        scratchpadStarterHints: [
          'Hook: Aligned with £62k–£70k Associate Consultant band + performance bonus',
          'Proof: $780k churn turnaround & board pricing delivery',
          'Logistics: Ready for client travel & 4-week notice handover',
        ],
        requiredSignals: ['range', 'scope', 'notice', 'align'],
        mustAvoidTraps: ['apology inflation', 'vague dodging'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'First, based on market benchmarks for Associate Consultant cohorts in London and the commercial scope expected at this level, I am targeting £62,000 to £70,000 base alongside performance bonus, and I would love to confirm how that fits your standard cohort band. Specifically, in my current strategy role I led pricing and retention workstreams that preserved $780,000 in annualized revenue and accelerated board approvals from 10 days to 2 days rather than relying on blanket discounts. Second, on logistics and mobility, I am fully ready for weekday client travel and regional relocation, and my contractual notice is four weeks so I can hand over active models cleanly before Day 1.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS HR / Recruitment · Registration & Relocation',
        screenQuestion:
          'Could you confirm your UK regulatory readiness, sponsorship timeline, and expected Agenda for Change / grade alignment?',
        answerFirstTargetCue:
          'Lead with verified regulatory readiness and exact grade alignment inside 15s.',
        scratchpadStarterHints: [
          'Hook: GMC/NMC & English requirements verified; aligned to published Band/ST grade',
          'Proof: 3 years acute ward experience + sepsis & inhaler QIP audits',
          'Logistics: Ready for CoS workflow + 4-week notice handover',
        ],
        requiredSignals: ['verified', 'timeline', 'grade', 'handover'],
        mustAvoidTraps: ['apologizing for visa', 'unclear readiness'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'First, my UK registration and English-proficiency requirements are verified and ready, so Certificate of Sponsorship processing can move smoothly within standard NHS 6-week onboarding timelines. Second, on grading, I am fully aligned with the published Trust pay scale for this clinical grade based on my three years of acute inpatient practice and quality-improvement leadership — specifically cutting sepsis antibiotic delays from 74 minutes to 38 minutes via midday SBAR huddles rather than adding extra paperwork. Finally, I have a straightforward four-week notice period at my current hospital so I can complete safe patient-care handovers cleanly and arrive prepared for full Trust induction.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Remote SaaS Recruiter · Async Overlap & Comp Band',
        screenQuestion:
          'What compensation range are you targeting, and how do you handle core timezone overlap from Pakistan?',
        answerFirstTargetCue:
          'State your range and proven timezone-overlap discipline inside 15s.',
        scratchpadStarterHints: [
          'Hook: Target $72k–$82k based on EMEA/US ops scope + 5h overlap daily',
          'Proof: Already run Lahore–London–Austin ops (11d -> 5d onboarding, 96% SLA)',
          'Logistics: 30-day notice; ask budgeted range cleanly',
        ],
        requiredSignals: ['range', 'overlap', 'sla', 'align'],
        mustAvoidTraps: ['lowballing from local pay', 'apologizing for timezone'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Based on the multi-region operations scope we reviewed, my target compensation range is $72,000 to $82,000 annually, and I would appreciate confirming how that sits within your budgeted band. On timezone overlap, operating from Pakistan actually gives me 5 full hours of overlap with London and 3 morning hours with US East Coast — the exact schedule I already use today while leading operations across Lahore, London, and Austin, where I cut onboarding from 11 days to 5 days and lifted SLA to 96 percent. I have a 30-day notice period for a smooth transition and reliable fiber plus backup power ready from Day 1.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Admissions & Funding Panel · Funding & Commitment',
        screenQuestion:
          'How are you planning funding and post-graduation return commitments if selected for this fellowship?',
        answerFirstTargetCue:
          'Lead clearly with your funding plan and concrete 5-year return roadmap inside 15s.',
        scratchpadStarterHints: [
          'Hook: Seeking full tuition + stipend; concrete 5-year public-sector return plan',
          'Proof: Secured 15-school water impact (6,400 students) + local ministry contacts',
          'Logistics: Academic transcripts & references verified ahead of deadline',
        ],
        requiredSignals: ['specifically', 'commitment', 'impact', 'verified'],
        mustAvoidTraps: ['vague "maybe return"', 'apologetic ask'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'I am applying for full tuition and living-stipend support under this fellowship because my post-graduation plan is explicitly anchored in returning to Pakistan’s public-infrastructure sector rather than pursuing commercial emigration. Over the past 12 months, I partnered with municipal engineers in Faisalabad to cut unsafe school water readings by 88 percent — from 9 of 15 schools down to 1 of 15 — reaching 6,400 users daily. Specifically, I rejected short-term one-off filters in favor of quarterly municipal servicing protocols. I already hold conditional offer letters from my top two target UK programs, all transcripts and references are verified, and two provincial department directors confirmed collaboration on our 5-year school-water scale-up upon my return.',
      },
    },
    recallTitle: '90-Second Recruiter Framing Recall',
    recallItems: [
      {
        id: 'c3-l5-r1',
        question:
          'When asked for salary expectations on a remote global screen, what should anchor your number?',
        options: [
          'Researched market value for the role’s scope and level — never your previous local salary.',
          'Your lowest possible monthly living cost.',
          'Saying "anything you offer is fine, Sir."',
          'Refusing to discuss compensation until after signing.',
        ],
        correctAnswer:
          'Researched market value for the role’s scope and level — never your previous local salary.',
        errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
        explanation:
          'Anchoring on scope value avoids severe under-compensation.',
      },
      {
        id: 'c3-l5-r2',
        question:
          'What collaborative question should immediately follow stating your target range?',
        options: [
          '"How does that align with the budgeted band for this role?"',
          '"Sorry if that sounds too greedy."',
          '"Take it or leave it."',
          '"Should I lower it by 30%?"',
        ],
        correctAnswer:
          '"How does that align with the budgeted band for this role?"',
        errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
        explanation:
          'Invites transparent two-way calibration while holding your anchor calmly.',
      },
      {
        id: 'c3-l5-r3',
        question:
          'How should you frame timezone or visa logistics to international recruiters?',
        options: [
          'Factually and solution-oriented, highlighting exact overlap hours or verified regulatory readiness.',
          'Apologetically, calling sponsorship a big inconvenience.',
          'By hiding sponsorship requirements until the final offer.',
          'By promising to work 24 hours a day.',
        ],
        correctAnswer:
          'Factually and solution-oriented, highlighting exact overlap hours or verified regulatory readiness.',
        errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
        explanation:
          'Calm readiness removes recruiter anxiety and reinforces peer credibility.',
      },
    ],
  },

  /* ── C3-L6: Blind Hiring-Committee Calibration Lab ── */
  {
    lessonId: 'c3-l6',
    hiringContextLabel: 'Module C3 Capstone · Blind Committee Calibration',
    frameworkLabel: 'Assessor Calibration (MAE <= 0.65 BARS)',
    timeBudgetLabel: '30s Prep -> 90s Capstone + 6-Anchor Calibration',
    leanNoTrap:
      'Over-estimating your own answers by +1.0 to +1.5 BARS ("grade-inflation bias") because fluent English grammar feels convincing even when Ownership or Metric deltas are missing.',
    barRaiserShift:
      'Train your internal Bar-Raiser radar by grading 6 anonymized Strong-Hire vs. Lean-No transcripts blind across Big Tech, McKinsey PEI, and UK NHS 0–3 before recording your own C3 capstone.',
    briefingAudioScript:
      'The fastest way to score Strong Hire is to think like the hiring committee. Grade anonymized transcripts blind on BARS one to five and NHS zero to three so you spot grade-inflation bias before you ever hit record.',
    microCheck: {
      question:
        'Why do strong L2 English speakers frequently suffer from +1.0 BARS self-grading inflation?',
      trapOption:
        'Because hiring committees grade grammar harshly.',
      shiftOption:
        'Because fluent vocabulary and polite tone feel impressive while masking missing personal "I" ownership, absent rejected alternatives, or vague unquantified results.',
      explanation:
        'Blind rubric calibration retrains your ear to weigh verifiable decision evidence over surface polish.',
    },
    urduBriefingGloss:
      'اپنی کارکردگی کو درست پرکھنے کے لیے پہلے ہائرنگ کمیٹی کی نظر سے دوسروں کے گمنام جوابات کو BARS اور NHS اسکیل پر جانچیں۔',
    contrastTitle: 'Surface-Polish Bias vs. Calibrated Committee Eye',
    ioRationale:
      'Metacognitive calibration (JOS-c) proves candidates who accurately diagnose rubric defects in peer transcripts transfer those exact corrections to their own live speech.',
    trapLabel: 'Uncalibrated Self-Rating (+1.2 Inflation)',
    trapQuote:
      '"That candidate sounded very respectful, spoke smoothly, and mentioned teamwork — I would give them a 4.2 Hire!"',
    trapWhy:
      'Completely missed zero personal "I" actions and zero metrics (true score: 2.02 No Hire).',
    modelLabel: 'Calibrated Bar-Raiser Judgment (MAE <= 0.40)',
    modelQuote:
      '"Surface grammar was smooth, yet collective \'we\' verbs masked ownership (2.0), passive voice evaded accountability (2.2), and no before-and-after metric proved impact (1.8) — clear 2.0 No Hire."',
    modelGender: 'male',
    modelWhy:
      'Separates surface politeness from verifiable BARS evidence with clinical accuracy.',
    urduContrastiveNote:
      'خوبصورت انگریزی پر نمبر نہ دیں — صرف یہ دیکھیں کہ ذاتی فیصلہ، متبادل کا رد اور حقیقی نتیجہ موجود ہے یا نہیں۔',
    keyTakeawayRule:
      'Grade evidence, never polish: Ownership + Structure + Trade-Offs + Verified Delta + Flat-Hierarchy Tone.',
    verificationCheck: {
      question:
        'Which calibration error causes candidates to walk out of an interview feeling confident yet receive a rejection email?',
      options: [
        'Over-generous grade inflation — rating smooth general chat as 4.0+ despite missing individual "I" evidence and metrics.',
        'Being slightly too strict during self-practice.',
        'Checking their 125–155 WPM pace.',
      ],
      correctAnswer:
        'Over-generous grade inflation — rating smooth general chat as 4.0+ despite missing individual "I" evidence and metrics.',
      explanation:
        'Eliminating grade-inflation bias makes your self-practice immediately predictive of real hiring-committee votes.',
    },
    triageTitle: 'Blind Assessor Red-Flag Triage',
    triageInstruction:
      'Identify the single highest-impact rubric reason each transcript fails or clears the bar.',
    triageCategories: [
      'Ownership / Metric Failure',
      'Hypothetical / Candour Failure',
      'Strong-Hire Anchor',
    ],
    triageItems: [
      {
        id: 'c3-l6-t1',
        candidateSnippet:
          '"We noticed slow load times, we restarted caches together, and everyone felt it was much smoother."',
        contextTag: 'Tech Anchor',
        correctCategory: 'Ownership / Metric Failure',
        dimensionCode: 'BARS 2.0',
        explanation:
          'Collective "we" + unquantified outcome fails Bar-Raiser floors.',
      },
      {
        id: 'c3-l6-t2',
        candidateSnippet:
          '"Usually I would follow NHS guidelines and report safety issues politely to senior management."',
        contextTag: 'NHS Anchor',
        correctCategory: 'Hypothetical / Candour Failure',
        dimensionCode: 'NHS 1/3',
        explanation:
          'Textbook theory without a real dated shift cannot earn >= 2/3.',
      },
      {
        id: 'c3-l6-t3',
        candidateSnippet:
          '"I paused the evening enoxaparin dose, confirmed eGFR 24 via SBAR, reassured the patient transparently, and led a ward huddle cutting near-misses from 4 to 0."',
        contextTag: 'NHS Anchor',
        correctCategory: 'Strong-Hire Anchor',
        dimensionCode: 'NHS 3/3',
        explanation:
          'Complete dated clinical safety, Candour, and measurable governance impact.',
      },
      {
        id: 'c3-l6-t4',
        candidateSnippet:
          '"I rejected an all-at-once cutover, protected two flagship accounts with safety stock, and cut freight overhead 14% across the 60-day pilot."',
        contextTag: 'PEI Anchor',
        correctCategory: 'Strong-Hire Anchor',
        dimensionCode: 'BARS 4.6',
        explanation:
          'Personal agency, stakeholder empathy, explicit trade-off, and verified delta.',
      },
    ],
    studioTitle: 'C3-L6 · Cold-Camera Capstone & 6-Anchor Blind Calibration Lab',
    studioInstructions:
      'Deliver your final C3 Cold-Camera Capstone response (30s prep -> 60–100s recording), then calibrate your assessor accuracy across the 6 anonymized Hiring-Committee & NHS 0–3 anchors.',
    recordingHardCutoffSeconds: 110,
    includeBlindAnchors: true,
    tracks: {
      software_engineering: {
        track: 'software_engineering',
        companyContextLabel: 'Tech Cold-Camera Capstone · Full AVI Gate',
        screenQuestion:
          'Walk us through a high-impact engineering decision where you had to balance speed, reliability, and team alignment.',
        answerFirstTargetCue:
          'Deliver the outcome and decision inside 15s, then hit all 5 BARS signals cleanly.',
        scratchpadStarterHints: [
          'Hook: Lifted holiday alert delivery 89% -> 99.8% in 3 weeks',
          'Trade-Off: Rejected paid vendor swap for dead-letter Redis worker',
          'Metric: 250k alerts, -52% disputes, zero added spend',
        ],
        requiredSignals: ['isolated', 'rejected', 'reliability', 'result'],
        mustAvoidTraps: ['buried lead', 'collective "we"', 'cutoff clip'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last December, I lifted payment-alert delivery reliability from 89 percent to 99.8 percent across 250,000 holiday transactions by shipping a decoupled Redis stream worker in three weeks. First, I traced 11 percent alert drops to synchronous SMTP timeouts cascading into API workers. Second, I evaluated buying a paid third-party messaging platform versus building a lightweight dead-letter queue with circuit breakers; I rejected the vendor swap because contract and migration delays risked missing peak holiday traffic while doubling spend. Specifically, I authored the decoupled worker, load-tested 4x failure bursts in staging, and added live replay alerts. As a result, merchant disputes dropped by 52 percent with zero extra vendor cost.',
      },
      business_consulting: {
        track: 'business_consulting',
        companyContextLabel: 'Consulting Cold-Camera Capstone · PEI Fit',
        screenQuestion:
          'Share a defining example where you changed a senior leader’s mind using evidence and empathy.',
        answerFirstTargetCue:
          'State the alignment win and commercial delta inside 15 seconds.',
        scratchpadStarterHints: [
          'Hook: Aligned supply-chain director -> -14% freight across 12 routes',
          'Trade-Off: Rejected all-at-once cutover; protected 2 flagship accounts',
          'Metric: 60-day pilot, zero SLA misses',
        ],
        requiredSignals: ['listened', 'rejected', 'pilot', 'result'],
        mustAvoidTraps: ['deferential folding', 'buried thesis'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last March, I persuaded a skeptical supply-chain director to co-sponsor a distributor-consolidation pilot that reduced freight overhead by 14 percent in eight weeks with zero missed flagship deliveries. Initially, he blocked my proposal because he feared disrupting two flagship retail accounts. First, I met him one-on-one to map his exact operational risks instead of repeating headline slides. Second, I rejected an all-at-once cutover and rebuilt a bounded 60-day pilot protecting both flagship accounts with dedicated safety stock while testing consolidation on 12 lower-risk routes. Specifically, I validated margin sensitivity with his finance lead ahead of our review. As a result, he championed the pilot directly and approved Phase 2 scale-up.',
      },
      healthcare_nhs: {
        track: 'healthcare_nhs',
        companyContextLabel: 'NHS Cold-Camera Capstone · Values & Safety',
        screenQuestion:
          'Describe a clinical moment that best demonstrates how you protect patient safety and drive team learning.',
        answerFirstTargetCue:
          'Open immediately with the safety catch and ward improvement inside 15 seconds.',
        scratchpadStarterHints: [
          'Hook: Prevented Ward 6 enoxaparin overdose -> cut near-misses 4 to 0/mo',
          'Actions: Paused dose, SBAR registrar (eGFR 24), Candour, Datix + huddle',
          'Reflection: Protect double-checks under weekend pressure',
        ],
        requiredSignals: ['paused', 'sbar', 'candour', 'reflect'],
        mustAvoidTraps: ['hypothetical theory', 'blaming colleagues'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'Last November on Ward 6, I prevented a renal-dosing enoxaparin error during Sunday handover and led a team safety check that reduced anticoagulation near-misses from 4 per month to 0 over three months. First, I paused evening administration before dosing and confirmed the patient’s eGFR of 24 with the surgical registrar via SBAR so the reduced 20 mg dose was safely prescribed. Second, I spoke calmly at the bedside under Duty of Candour to reassure the patient transparently, then rejected leaving it as an isolated catch by filing a non-blaming Datix report and adding a yellow renal prompt to our weekend sheet. Reflecting on that shift confirmed how structured team safeguards protect vulnerable patients during busy cover.',
      },
      global_remote_ops: {
        track: 'global_remote_ops',
        companyContextLabel: 'Remote Ops Cold-Camera Capstone · Distributed Scale',
        screenQuestion:
          'Give us your strongest example of raising operational quality while scaling a remote team.',
        answerFirstTargetCue:
          'Lead immediately with your measurable scale-and-quality win inside 15s.',
        scratchpadStarterHints: [
          'Hook: Cut 18-country payroll errors 7% -> 0.3% across 14k payouts',
          'Trade-Off: Rejected halting EMEA; built automated validation + dual sign-off',
          'Metric: Saved 22h/mo rework across 9 remote analysts',
        ],
        requiredSignals: ['audited', 'rejected', 'reduced', 'result'],
        mustAvoidTraps: ['filler overload', 'collective "we"'],
        speakerGender: 'male',
        modelAnswerFirstTranscript:
          'Last October, I reduced global payroll errors from 7 percent to 0.3 percent across 18 countries and 14,000 monthly payouts without pausing EMEA onboarding. First, I audited 120 exception tickets and traced 81 percent to inconsistent manual currency overrides across regional analysts. Second, I weighed pausing new country launches against enforcing an automated pre-run validation script with dual sign-off over $5,000; I rejected a launch freeze because enterprise SLAs carried heavy penalties. Specifically, I built the validation rulebook, trained nine remote analysts via concise async guides, and ran dry-run checks 48 hours before cutoff. As a result, monthly rework dropped by 22 hours while maintaining 99.7 percent first-pass accuracy.',
      },
      grad_fellowships: {
        track: 'grad_fellowships',
        companyContextLabel: 'Fellowship Cold-Camera Capstone · Leadership & Rigor',
        screenQuestion:
          'What is your strongest example of translating evidence into durable real-world community impact?',
        answerFirstTargetCue:
          'State your concrete community impact delta within the first 15 seconds.',
        scratchpadStarterHints: [
          'Hook: Raised maternal clinic follow-ups 55% -> 82% across 160 mothers',
          'Trade-Off: Rejected printed English booklets for 30s Urdu voice notes',
          'Metric: Zero extra clinic budget, 10-week tracked retention',
        ],
        requiredSignals: ['interviewed', 'rejected', 'result', 'learned'],
        mustAvoidTraps: ['buried intro', 'memorized clichés'],
        speakerGender: 'female',
        modelAnswerFirstTranscript:
          'In early 2025, I raised third-trimester maternal anemia follow-up attendance from 55 percent to 82 percent across 160 mothers outside Multan at zero added clinic cost. First, I interviewed 20 mothers in the waiting room and discovered dense English appointment slips caused missed dates. Second, I rejected printing costly color pamphlets because literacy barriers remained unsolved; instead, I recorded clear 30-second Urdu WhatsApp voice-note reminders managed by two clinic receptionists on a simple weekly tracker. Specifically, I monitored attendance across 10 consecutive weeks and refined timing based on family phone availability. As a result, 43 additional mothers completed critical prenatal checks, proving how practical local co-design drives sustainable health impact.',
      },
    },
    recallTitle: '90-Second Blind Calibration Recall',
    recallItems: [
      {
        id: 'c3-l6-r1',
        question:
          'What is the maximum Mean Absolute Error (MAE) threshold SpeakUp requires to mark your Blind Hiring-Committee grading as "Well Calibrated"?',
        options: [
          'MAE <= 0.65 BARS + correct diagnostic cue',
          'MAE <= 2.50 BARS',
          'Exact 0.00 match on every decimal',
          'No calibration error check is used',
        ],
        correctAnswer: 'MAE <= 0.65 BARS + correct diagnostic cue',
        errorGenomeId: 'eg_car_01_collective_we_masking',
        explanation:
          'Staying within 0.65 BARS of official anchors ensures realistic self-evaluation before live rounds.',
      },
      {
        id: 'c3-l6-r2',
        question:
          'What causes "over-generous grade-inflation bias" when candidates review their own recordings?',
        options: [
          'Rewarding polite tone and fluent grammar while ignoring missing "I" ownership or unquantified outcomes.',
          'Penalizing regional accents too harshly.',
          'Checking word count limits carefully.',
          'Comparing against official BARS anchors.',
        ],
        correctAnswer:
          'Rewarding polite tone and fluent grammar while ignoring missing "I" ownership or unquantified outcomes.',
        errorGenomeId: 'eg_car_02_result_metric_amputation',
        explanation:
          'Hiring committees score decision evidence first, never surface politeness.',
      },
      {
        id: 'c3-l6-r3',
        question:
          'Which NHS Person-Spec score does a fluent but purely hypothetical ("usually I would...") clinical answer receive?',
        options: [
          '1 / 3 (Partial / Fail — below the 2.4 / 3.0 pass bar)',
          '3 / 3 (Exceeds)',
          '2.8 / 3 (Strong Pass)',
          'Automatic Hire',
        ],
        correctAnswer:
          '1 / 3 (Partial / Fail — below the 2.4 / 3.0 pass bar)',
        errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
        explanation:
          'NHS panels require real dated clinical episodes with STARR reflection to reach 2/3 or 3/3.',
      },
    ],
  },
];

/**
 * Builds the complete Wave CAR-2 authored lesson map for all 8 C2 lessons
 * and all 6 C3 lessons (14 lessons total) bound to their catalog slots.
 */
export function buildBehavioralAndAsyncAuthoredLessons(
  c2Slots: readonly CareerLessonCatalogItem[],
  c3Slots: readonly CareerLessonCatalogItem[]
): Record<string, CareerAuthoredLessonEntry> {
  const result: Record<string, CareerAuthoredLessonEntry> = {};

  for (const seed of C2_SEEDS) {
    const slot = c2Slots.find((s) => s.id === seed.lessonId);
    if (!slot) continue;
    result[slot.id] = {
      slot,
      content: buildC2Content(slot, seed),
    };
  }

  for (const seed of C3_SEEDS) {
    const slot = c3Slots.find((s) => s.id === seed.lessonId);
    if (!slot) continue;
    result[slot.id] = {
      slot,
      content: buildC3Content(slot, seed),
    };
  }

  return result;
}
