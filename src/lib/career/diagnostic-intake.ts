import type {
  CareerDiagnosticDomain,
  CareerDiagnosticEvaluation,
  CareerDiagnosticPrescriptionItem,
  CareerDiagnosticQuestion,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerModuleCode,
} from '../../types/career.ts';
import { mapAccuracyPctToBars } from './rubric-math.ts';

/**
 * Pure, client-safe 10-Minute / 12-Item Cross-Skill Career & Workplace
 * Diagnostic Intake covering all 6 interview/workplace domains and all
 * 12 canonical EG-CAR-01..12 Career Error-Genome families.
 */

export const CAREER_DIAGNOSTIC_TIME_LIMIT_SEC = 600;

interface CareerLessonMeta {
  lessonTitle: string;
  moduleCode: CareerModuleCode;
  contentStatus: 'authored' | 'upcoming';
}

const CAREER_PRESCRIBED_LESSON_META: Record<string, CareerLessonMeta> = {
  'c1-l1': {
    lessonTitle:
      'Structured Hiring Bars (BARS .42 vs .19), Amazon Bar-Raiser, McKinsey PEI & NHS 0–3 Decoded',
    moduleCode: 'C1',
    contentStatus: 'authored',
  },
  'c1-l2': {
    lessonTitle:
      'The 75-Second Present–Past–Future Pitch ("Tell Me About Yourself" Without Resume Recitation)',
    moduleCode: 'C1',
    contentStatus: 'authored',
  },
  'c1-l3': {
    lessonTitle:
      'Unlearning Honorific Over-Deference ("Respected Sir") & Passive Agency for Flat Global Teams',
    moduleCode: 'C1',
    contentStatus: 'authored',
  },
  'c1-l4': {
    lessonTitle:
      'The 6-Story Personal Evidence Matrix: Mapping 6 Real Experiences Across 20+ Interview Scenarios',
    moduleCode: 'C1',
    contentStatus: 'authored',
  },
  'c2-l1': {
    lessonTitle: 'STAR & McKinsey SCORE 20/60/20 Time-Budget Architecture',
    moduleCode: 'C2',
    contentStatus: 'upcoming',
  },
  'c2-l2': {
    lessonTitle: 'Individual "I" vs. Collective "We" Ownership Surgery',
    moduleCode: 'C2',
    contentStatus: 'upcoming',
  },
  'c2-l3': {
    lessonTitle: 'Quantifying Impact Without Fabricated Metrics (Baseline Deltas)',
    moduleCode: 'C2',
    contentStatus: 'upcoming',
  },
  'c2-l4': {
    lessonTitle: 'Honest Failure & System Recovery Without Self-Sabotage',
    moduleCode: 'C2',
    contentStatus: 'upcoming',
  },
  'c3-l1': {
    lessonTitle: 'HireVue 30-Second Prep: The 3-Bullet Anti-Script Scratchpad',
    moduleCode: 'C3',
    contentStatus: 'upcoming',
  },
  'c3-l3': {
    lessonTitle: 'Comprehensibility Pacing (125–155 WPM) & Silent-Pause Control',
    moduleCode: 'C3',
    contentStatus: 'upcoming',
  },
  'c4-l1': {
    lessonTitle: 'Defending 3-Layer Skeptical Probing Without Script Collapse',
    moduleCode: 'C4',
    contentStatus: 'upcoming',
  },
  'c5-l2': {
    lessonTitle: 'Verbalizing Trade-Offs Out Loud ("Why X Over Y" Under Pressure)',
    moduleCode: 'C5',
    contentStatus: 'upcoming',
  },
  'c6-l1': {
    lessonTitle: '75-Second BLUF Daily Agile Standup & Early Blocker Escalation',
    moduleCode: 'C6',
    contentStatus: 'upcoming',
  },
  'c6-l7': {
    lessonTitle: 'Salary Offer Counter-Anchoring Without Apologizing or Folding',
    moduleCode: 'C6',
    contentStatus: 'upcoming',
  },
};

export const CAREER_DIAGNOSTIC_QUESTIONS: readonly CareerDiagnosticQuestion[] =
  [
    /* ── Domain 1: Hiring Bars & Pitch (C1) ── */
    {
      id: 'car-diag-q1',
      orderIndex: 1,
      domain: 'hiring_bars_pitch',
      domainLabel: 'Hiring Bars & Pitch',
      dimensionCode: 'Honorific Over-Deference vs. Flat-Hierarchy Parity',
      errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
      workplaceVignette:
        'You join a final-round video panel with a Staff Engineer in London and a Product Director in San Francisco. They open casually: "Hi, great to meet you — tell us about your current work."',
      audioCueText:
        'Hi there, thanks for making time today — walk us through what you have been focused on recently.',
      speakerGender: 'female',
      questionStem:
        'Which opening tone signals immediate peer-level executive parity rather than deferential student hierarchy?',
      options: [
        '"Respected Sir and Madam, thank you so humbly for granting me this golden opportunity to appear before your honorable panel."',
        '"Sorry to bother you with my background — I am just a junior graduate trying my best to learn from seniors like you."',
        '"Great to meet you both. Currently I lead API reliability for a 40,000-user payments portal, where I recently cut checkout timeouts by 38 percent — happy to walk through how I scaled that and why this team’s platform roadmap fits my next step."',
        '"Good morning Sir, I completed my matriculation in 2018, my bachelor degree in 2022, and then joined my first company."',
      ],
      correctAnswer:
        '"Great to meet you both. Currently I lead API reliability for a 40,000-user payments portal, where I recently cut checkout timeouts by 38 percent — happy to walk through how I scaled that and why this team’s platform roadmap fits my next step."',
      leanNoTrapNote:
        'Phrases like "Respected Sir", "honorable panel", or "sorry to bother" inadvertently trigger junior subordination signals on flat global hiring rubrics.',
      explanation:
        'Present–Past–Future opening with warm peer-level parity immediately establishes ownership, quantified impact, and role alignment inside 20 seconds.',
      recommendedLessonId: 'c1-l3',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q2',
      orderIndex: 2,
      domain: 'hiring_bars_pitch',
      domainLabel: 'Hiring Bars & Pitch',
      dimensionCode: 'Chronological Backstory Bloat (20/60/20 Gate)',
      errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
      workplaceVignette:
        'During a 3-minute behavioral interview question on delivering a tight project, a candidate spends 95 seconds explaining company history, team org charts, and software stack versions before describing their first personal decision.',
      questionStem:
        'Why do structured BARS rubrics mark this answer "Borderline / Lean No" even if the candidate’s English grammar is fluent?',
      options: [
        'Because hiring committees dislike hearing technical architecture names.',
        'Because >50% chronological setup starves the Action and Result evidence window, forcing the interviewer to interrupt before seeing decision ownership.',
        'Because every interview answer must last at least six minutes.',
        'Because candidates should skip context completely and state only a single percentage.',
      ],
      correctAnswer:
        'Because >50% chronological setup starves the Action and Result evidence window, forcing the interviewer to interrupt before seeing decision ownership.',
      leanNoTrapNote:
        'Backstory bloat (>30 seconds of Situation) burns half the clock before any gradable Action evidence appears.',
      explanation:
        'Follow the 20/60/20 STAR/SCORE budget: 20% Situation/Stakes (<= 30s), 60% personal "I" Actions & trade-offs, and 20% quantified Result + Reflection.',
      recommendedLessonId: 'c1-l2',
      recommendedModuleCode: 'C1',
    },

    /* ── Domain 2: Behavioral Ownership & Impact (C2) ── */
    {
      id: 'car-diag-q3',
      orderIndex: 3,
      domain: 'behavioral_ownership',
      domainLabel: 'Behavioral Ownership',
      dimensionCode: 'Individual "I" vs. Collective "We" Ownership',
      errorGenomeId: 'eg_car_01_collective_we_masking',
      workplaceVignette:
        'An Amazon Bar-Raiser asks: "Tell me about a time you resolved a critical production outage." Candidate answers: "We noticed the latency spike, we checked the logs together, we rolled back the cache, and we restored uptime."',
      questionStem:
        'How does a Bar-Raiser score this response on Ownership & Agency, and what is the exact fix?',
      options: [
        'Strong Hire — saying "we" proves humility and teamwork.',
        'Bar-Raiser Veto (< 3.5 Ownership) — the panel cannot identify a single personal decision; fix by naming team context once, then isolating every personal action with "I".',
        'Hire — as long as the outage was resolved, pronouns never affect BARS scoring.',
        'No Hire solely because the candidate mentioned logs.',
      ],
      correctAnswer:
        'Bar-Raiser Veto (< 3.5 Ownership) — the panel cannot identify a single personal decision; fix by naming team context once, then isolating every personal action with "I".',
      leanNoTrapNote:
        'Collective "we"-shielding feels polite in South Asian team culture, yet prevents structured interviewers from crediting your individual ownership.',
      explanation:
        'Give brief team credit once ("On a four-person on-call squad..."), then use crisp first-person "I" verbs ("I isolated...", "I proposed...", "I executed...").',
      recommendedLessonId: 'c1-l4',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q4',
      orderIndex: 4,
      domain: 'behavioral_ownership',
      domainLabel: 'Behavioral Ownership',
      dimensionCode: 'Quantified Baseline-to-Outcome Impact',
      errorGenomeId: 'eg_car_02_result_metric_amputation',
      workplaceVignette:
        'You finish describing how you reorganized a messy clinical clinic scheduling sheet or slow customer-onboarding workflow. Your closing sentence is: "Overall, the team was very happy and everything became much smoother."',
      questionStem:
        'Which closing Result converts a vague happy ending into Strong-Hire BARS evidence without fabricating numbers?',
      options: [
        '"Everyone praised my effort and my manager said I did an amazing job."',
        '"Average onboarding wait dropped from 6 days to 2 days across roughly 120 monthly cases, cutting repeat follow-up calls by about a third."',
        '"I believe the process improved by 99.74 percent across every global office."',
        '"We finished on time and moved to the next sprint cleanly."',
      ],
      correctAnswer:
        '"Average onboarding wait dropped from 6 days to 2 days across roughly 120 monthly cases, cutting repeat follow-up calls by about a third."',
      leanNoTrapNote:
        'Amputating the measurable before-and-after delta leaves the interviewer with zero proof of impact — yet inventing fake decimals fails follow-up scrutiny.',
      explanation:
        'Honest order-of-magnitude baseline deltas (time, volume, error rate, throughput) provide verifiable business or clinical proof.',
      recommendedLessonId: 'c1-l1',
      recommendedModuleCode: 'C1',
    },

    /* ── Domain 3: Cold-Camera AVI & Prosody (C3) ── */
    {
      id: 'car-diag-q5',
      orderIndex: 5,
      domain: 'async_cold_camera',
      domainLabel: 'Cold-Camera & Prosody',
      dimensionCode: 'Cold-Camera 30s-Prep & 15s Answer-First Lead',
      errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
      workplaceVignette:
        'A HireVue one-way video screen displays a question with 30 seconds to prepare and a hard 120-second recording cutoff: "Describe a time you adapted quickly when priorities shifted."',
      questionStem:
        'Which 30-second preparation and opening tactic avoids burying the answer and getting cut off mid-sentence at 120 seconds?',
      options: [
        'Spend 30 seconds writing a full 200-word script on screen and read it aloud while watching the bottom of your laptop.',
        'Jot a 3-bullet scratchpad (1-line Thesis + 2 Actions + Metric), deliver the core takeaway within the first 15 seconds, and wrap cleanly around 95–105 seconds.',
        'Improvise freely from minute zero and keep adding details until the 120-second countdown cuts the camera off.',
        'Pause silently for the first 20 seconds of recording to compose the opening paragraph.',
      ],
      correctAnswer:
        'Jot a 3-bullet scratchpad (1-line Thesis + 2 Actions + Metric), deliver the core takeaway within the first 15 seconds, and wrap cleanly around 95–105 seconds.',
      leanNoTrapNote:
        'Reading a pasted teleprompter script breaks natural eye/prosody flow, while burying the point past 15s causes rushed cutoffs at 120s.',
      explanation:
        'Cold-camera reviewers decide engagement inside 15 seconds; a 3-bullet mental anchor and 100-second target finish beat scripted monologues every time.',
      recommendedLessonId: 'c1-l2',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q6',
      orderIndex: 6,
      domain: 'async_cold_camera',
      domainLabel: 'Cold-Camera & Prosody',
      dimensionCode: 'Comprehensibility Pacing (125–155 WPM)',
      errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
      workplaceVignette:
        'Audio Cue: A technically brilliant candidate rushes through a complex solution at 195 WPM with zero pauses, then freezes silently for 4 seconds when asked a follow-up.',
      audioCueText:
        'So-basically-we-migrated-the-database-and-updated-the-caching-layer-and-fixed-the-timeout-bug-immediately... um... wait...',
      speakerGender: 'male',
      questionStem:
        'What does global speech-comprehensibility research show about speaking rate and accent on international hiring panels?',
      options: [
        'Candidates must mimic a British or American accent to pass global interviews.',
        'Accent neutrality is respected; intelligibility depends on steady 125–155 WPM pacing, clear sentence stress on numbers/verbs, and brief 0.5-second pauses between clauses.',
        'Speaking faster than 180 WPM always signals higher technical intelligence.',
        'Speaking below 95 WPM guarantees fewer grammatical slips and higher hire scores.',
      ],
      correctAnswer:
        'Accent neutrality is respected; intelligibility depends on steady 125–155 WPM pacing, clear sentence stress on numbers/verbs, and brief 0.5-second pauses between clauses.',
      leanNoTrapNote:
        'Nervous burst-and-freeze delivery (>170 WPM bursts followed by >2s freezes) reduces listener comprehension far more than natural Pakistani/South Asian accent features.',
      explanation:
        'Keep your authentic voice while anchoring delivery at 125–155 WPM with crisp micro-pauses before metrics and trade-off pivots.',
      recommendedLessonId: 'c1-l3',
      recommendedModuleCode: 'C1',
    },

    /* ── Domain 4: Live Panel Probing & Reflection (C4) ── */
    {
      id: 'car-diag-q7',
      orderIndex: 7,
      domain: 'panel_probing',
      domainLabel: 'Live Panel Probing',
      dimensionCode: 'Past-Behavior Episodic Specificity vs. Hypothetical Drift',
      errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
      workplaceVignette:
        'An NHS Values-Based panel asks: "Tell us about a time you noticed a colleague cutting a safety corner." Candidate replies: "Usually I would speak to them politely in private, because patient safety is always our top priority and normally we escalate to the senior nurse."',
      questionStem:
        'Why does this answer score 0 or 1 out of 3 on the official UK NHS Person-Specification rubric?',
      options: [
        'Because patient safety should not be mentioned during NHS interviews.',
        'Because it drifted into hypothetical philosophy ("usually I would") instead of recounting ONE real dated past event with STARR reflection.',
        'Because the candidate did not quote hospital policy serial numbers.',
        'Because NHS panels prefer answers under 20 seconds.',
      ],
      correctAnswer:
        'Because it drifted into hypothetical philosophy ("usually I would") instead of recounting ONE real dated past event with STARR reflection.',
      leanNoTrapNote:
        'Answering a "Tell me about a time..." question with "Usually I would..." provides zero verifiable behavioral evidence.',
      explanation:
        'Past-behavior questions require ONE concrete dated episode ("Last November on Ward 4...") showing exact action, outcome, and reflective learning.',
      recommendedLessonId: 'c1-l4',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q8',
      orderIndex: 8,
      domain: 'panel_probing',
      domainLabel: 'Live Panel Probing',
      dimensionCode: 'Direct Ownership on Failures vs. Passive Evasion',
      errorGenomeId: 'eg_car_08_passive_accountability_evasion',
      workplaceVignette:
        'A McKinsey PEI interviewer probes on Growth: "Tell me about a mistake that actually hurt a deliverable." Candidate responds: "Well, requirements changed late, so the release deadline was missed and testing errors were made across the squad."',
      questionStem:
        'Which response avoids passive accountability evasion and earns high Trust & Growth signal?',
      options: [
        '"Honestly, I am a perfectionist so my biggest mistake is working too hard on details."',
        '"The client kept changing scope so mistakes were made by the QA contractors."',
        '"I missed a critical edge-case schema check because I skipped writing a staging rollback test under deadline pressure; I flagged the issue to my lead within 30 minutes, patched the migration that evening, and instituted a pre-merge checklist that eliminated repeat regressions."',
        '"I have never caused a major project miss because I always double-check everything."',
      ],
      correctAnswer:
        '"I missed a critical edge-case schema check because I skipped writing a staging rollback test under deadline pressure; I flagged the issue to my lead within 30 minutes, patched the migration that evening, and instituted a pre-merge checklist that eliminated repeat regressions."',
      leanNoTrapNote:
        'Passive voice ("mistakes were made", "deadline was missed") and humble-bragging ("I am a perfectionist") both fail Earn Trust and Duty of Candour probes.',
      explanation:
        'Name your exact personal error cleanly without blaming others, detail rapid mitigation, and finish with the durable system safeguard you installed.',
      recommendedLessonId: 'c1-l4',
      recommendedModuleCode: 'C1',
    },

    /* ── Domain 5: Technical & Case Trade-Off Verbalization (C5) ── */
    {
      id: 'car-diag-q9',
      orderIndex: 9,
      domain: 'technical_tradeoffs',
      domainLabel: 'Technical & Case Trade-Offs',
      dimensionCode: '3-Layer Skeptical Trade-Off Defense',
      errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
      workplaceVignette:
        'You finish a crisp STAR story. The Bar-Raiser leans in: "Wait — why did you choose Option A instead of Option B, and what would have broken if traffic or caseload had been 5x higher?"',
      audioCueText:
        'Hold on — walk me through why you rejected the simpler option, and tell me what breaks first at five times that scale.',
      speakerGender: 'male',
      questionStem:
        'Which response demonstrates genuine senior trade-off rigor rather than collapsing after a rehearsed script?',
      options: [
        'Repeat your original STAR summary word-for-word to stay consistent.',
        'Say "That is what my manager decided at the time, I just implemented it."',
        'Name the exact constraint you optimized for, acknowledge Option B’s genuine upside, and pinpoint the specific bottleneck that would require redesign at 5x scale.',
        'Insist that Option A has zero downsides and scales infinitely.',
      ],
      correctAnswer:
        'Name the exact constraint you optimized for, acknowledge Option B’s genuine upside, and pinpoint the specific bottleneck that would require redesign at 5x scale.',
      leanNoTrapNote:
        'Memorized scripts crumble on 2nd-order "Why not Option B?" probes; pretending an approach had zero trade-offs flags shallow understanding.',
      explanation:
        'Strong-Hire candidates explicitly compare alternatives, name the rejected option’s strength, and articulate the exact breaking threshold.',
      recommendedLessonId: 'c1-l1',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q10',
      orderIndex: 10,
      domain: 'technical_tradeoffs',
      domainLabel: 'Technical & Case Trade-Offs',
      dimensionCode: 'Chunked Signposting for Non-Specialist Stakeholders',
      errorGenomeId: 'eg_car_09_unchunked_monotone_monologue',
      workplaceVignette:
        'A remote VP of Operations asks why a data pipeline or clinical audit dashboard is delayed. You speak uninterrupted for 75 seconds listing database indexing flags, memory dumps, and raw ticket IDs.',
      questionStem:
        'How should you restructure a technical/clinical explanation for a cross-functional executive audience?',
      options: [
        'Explain every low-level implementation detail first so the VP knows you worked hard.',
        'Lead with a 1-sentence business/patient impact summary, present two crisp signposted options with timelines, and pause to ask which trade-off they prefer.',
        'Send a 4-page unformatted log dump in Slack without a summary.',
        'Avoid mentioning any delay until everything is 100% solved next week.',
      ],
      correctAnswer:
        'Lead with a 1-sentence business/patient impact summary, present two crisp signposted options with timelines, and pause to ask which trade-off they prefer.',
      leanNoTrapNote:
        'Unchunked >45s technical monologues lose executive attention and make you sound tactical rather than decision-ready.',
      explanation:
        'Minto Pyramid signposting (Bottom-Line Impact -> 2 Options -> Decision Ask) respects executive time and demonstrates senior clarity.',
      recommendedLessonId: 'c1-l3',
      recommendedModuleCode: 'C1',
    },

    /* ── Domain 6: Workplace BLUF, Escalation & Offer Negotiation (C6) ── */
    {
      id: 'car-diag-q11',
      orderIndex: 11,
      domain: 'workplace_negotiation',
      domainLabel: 'Workplace BLUF & Negotiation',
      dimensionCode: 'BLUF Standup & Early Blocker Escalation',
      errorGenomeId: 'eg_car_12_non_bluf_standup_escalation',
      workplaceVignette:
        'In a 15-minute distributed standup across Lahore, London, and New York, you discovered a vendor API failure yesterday afternoon that threatens Friday’s launch.',
      questionStem:
        'Which 30-second standup update follows BLUF (Bottom Line Up Front) and builds high remote trust?',
      options: [
        '"Yesterday I answered emails, attended two meetings, reviewed three pull requests, and oh — at the end — Friday’s launch might be slightly blocked."',
        '"Everything is mostly on track; I will work overnight quietly and hopefully fix the vendor error before Friday."',
        '"Flagging a launch risk up front: the vendor webhook is returning 502 errors, putting Friday’s checkout release at risk. I already isolated a mock fallback; I need 15 minutes with Priya right after standup to confirm whether we ship the fallback or push release to Monday."',
        '"Sorry everyone to waste your time, I think maybe there could be a small problem with the vendor."',
      ],
      correctAnswer:
        '"Flagging a launch risk up front: the vendor webhook is returning 502 errors, putting Friday’s checkout release at risk. I already isolated a mock fallback; I need 15 minutes with Priya right after standup to confirm whether we ship the fallback or push release to Monday."',
      leanNoTrapNote:
        'Hiding blockers until Friday or burying them after a chronological yesterday-diary destroys remote psychological safety.',
      explanation:
        'BLUF puts risk and decision ownership in Sentence 1, pairs the problem with an already-explored mitigation, and names a specific concrete ask.',
      recommendedLessonId: 'c1-l3',
      recommendedModuleCode: 'C1',
    },
    {
      id: 'car-diag-q12',
      orderIndex: 12,
      domain: 'workplace_negotiation',
      domainLabel: 'Workplace BLUF & Negotiation',
      dimensionCode: 'Data-Anchored Pushback & Offer Negotiation',
      errorGenomeId: 'eg_car_07_indirect_pushback_offer_folding',
      workplaceVignette:
        'After passing all 5 rounds, the recruiter offers $92,000 for a remote role whose published band and market benchmark sit at $105,000–$112,000.',
      questionStem:
        'Which negotiation response counters cleanly without apologizing, folding prematurely, or sounding confrontational?',
      options: [
        '"Whatever you think is fair, Sir — I am just grateful for the offer and accept $92,000 immediately."',
        '"$92,000 is insulting; pay me $125,000 or I walk away today."',
        '"Thank you — I am genuinely excited to join the team and lead the migration roadmap. Based on my production ownership experience and the market range for this scope, I was targeting $108,000. How close can we get to that number?"',
        '"Sorry to ask, I know budgets are super tight, maybe if it is not too much trouble could you consider $94,000?"',
      ],
      correctAnswer:
        '"Thank you — I am genuinely excited to join the team and lead the migration roadmap. Based on my production ownership experience and the market range for this scope, I was targeting $108,000. How close can we get to that number?"',
      leanNoTrapNote:
        'Premature gratitude-folding or apologetic micro-asks ("sorry, maybe $94k?") leave 10–20% compensation on the table.',
      explanation:
        'Enthusiasm + Role-Value Data + Calm Anchor + Collaborative Open Question ("How close can we get?") is the gold standard in global offer negotiation.',
      recommendedLessonId: 'c1-l1',
      recommendedModuleCode: 'C1',
    },
  ] as const;

const ALL_DOMAINS: readonly CareerDiagnosticDomain[] = [
  'hiring_bars_pitch',
  'behavioral_ownership',
  'async_cold_camera',
  'panel_probing',
  'technical_tradeoffs',
  'workplace_negotiation',
] as const;

function buildPrescriptionItem(params: {
  lessonId: string;
  reason: string;
  dimensionCode: string;
  errorGenomeId: CareerErrorGenomeId;
  priorityRank: number;
}): CareerDiagnosticPrescriptionItem {
  const meta = CAREER_PRESCRIBED_LESSON_META[params.lessonId] ?? {
    lessonTitle: 'Career & Interview Mastery Lesson',
    moduleCode: 'C1' as CareerModuleCode,
    contentStatus: 'authored' as const,
  };
  return {
    lessonId: params.lessonId,
    lessonTitle: meta.lessonTitle,
    moduleCode: meta.moduleCode,
    reason: params.reason,
    dimensionCode: params.dimensionCode,
    errorGenomeId: params.errorGenomeId,
    priorityRank: params.priorityRank,
    contentStatus: meta.contentStatus,
  };
}

/**
 * Deterministically evaluates the 10-Minute / 12-Item Career Diagnostic Intake
 * and synthesizes 3–5 prioritized C1–C6 High-ROI Study Prescriptions.
 */
export function evaluateCareerDiagnosticIntake(
  answersByQuestionId: Record<string, string>,
  targetEmployerBar: CareerEmployerBarId = 'big_tech_bar_raiser'
): CareerDiagnosticEvaluation {
  const totalCount = CAREER_DIAGNOSTIC_QUESTIONS.length;
  let correctCount = 0;

  const domainAccum: Record<
    CareerDiagnosticDomain,
    { correct: number; total: number; accuracyPct: number }
  > = {
    hiring_bars_pitch: { correct: 0, total: 0, accuracyPct: 0 },
    behavioral_ownership: { correct: 0, total: 0, accuracyPct: 0 },
    async_cold_camera: { correct: 0, total: 0, accuracyPct: 0 },
    panel_probing: { correct: 0, total: 0, accuracyPct: 0 },
    technical_tradeoffs: { correct: 0, total: 0, accuracyPct: 0 },
    workplace_negotiation: { correct: 0, total: 0, accuracyPct: 0 },
  };

  const missedQuestions: CareerDiagnosticQuestion[] = [];
  const triggeredGenomeSet = new Set<CareerErrorGenomeId>();

  for (const q of CAREER_DIAGNOSTIC_QUESTIONS) {
    domainAccum[q.domain].total += 1;
    const submitted = (answersByQuestionId[q.id] ?? '').trim();
    if (submitted === q.correctAnswer) {
      correctCount += 1;
      domainAccum[q.domain].correct += 1;
    } else {
      missedQuestions.push(q);
      triggeredGenomeSet.add(q.errorGenomeId);
    }
  }

  for (const dom of ALL_DOMAINS) {
    const d = domainAccum[dom];
    d.accuracyPct = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
  }

  const accuracyPct =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const estimatedBaselineBars = mapAccuracyPctToBars(accuracyPct);

  const estimatedReadinessLabel =
    accuracyPct >= 83
      ? '4.2–4.8 BARS Baseline (Strong Hire Trajectory)'
      : accuracyPct >= 67
        ? '3.5–4.1 BARS Baseline (Hire Gate — Targeted Signal Polish)'
        : '2.4–3.4 BARS Baseline (Lean No Risk — High-ROI Reset Needed)';

  const sortedMisses = [...missedQuestions].sort((a, b) => {
    const accDiff =
      domainAccum[a.domain].accuracyPct - domainAccum[b.domain].accuracyPct;
    if (accDiff !== 0) return accDiff;
    return a.orderIndex - b.orderIndex;
  });

  const weakestDimensions: string[] =
    sortedMisses.length > 0
      ? Array.from(new Set(sortedMisses.map((q) => q.dimensionCode))).slice(
          0,
          6
        )
      : [
          'Individual "I" vs. Collective "We" Ownership',
          '3-Layer Skeptical Trade-Off Defense',
        ];

  const prescribedLessons: CareerDiagnosticPrescriptionItem[] = [];
  const seenLessons = new Set<string>();

  for (const q of sortedMisses) {
    if (prescribedLessons.length >= 4) break;
    if (seenLessons.has(q.recommendedLessonId)) continue;
    seenLessons.add(q.recommendedLessonId);
    prescribedLessons.push(
      buildPrescriptionItem({
        lessonId: q.recommendedLessonId,
        reason: `Targeted repair for ${q.dimensionCode} — ${q.leanNoTrapNote}`,
        dimensionCode: q.dimensionCode,
        errorGenomeId: q.errorGenomeId,
        priorityRank: prescribedLessons.length + 1,
      })
    );
  }

  const barAlignedDefaults: Array<{
    lessonId: string;
    reason: string;
    dimensionCode: string;
    errorGenomeId: CareerErrorGenomeId;
  }> =
    targetEmployerBar === 'uk_nhs_values_panel'
      ? [
          {
            lessonId: 'c1-l1',
            reason:
              'Decode the UK NHS 0–3 Person-Specification scoring matrix and non-compensatory patient-safety gates.',
            dimensionCode: 'Structured Hiring Bars & NHS 0–3 Matrix',
            errorGenomeId: 'eg_car_02_result_metric_amputation',
          },
          {
            lessonId: 'c1-l4',
            reason:
              'Build 6 STARR clinical & teamwork stories ready for NHS Values and Duty of Candour panels.',
            dimensionCode: 'Past-Behavior Episodic Specificity',
            errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
          },
          {
            lessonId: 'c1-l3',
            reason:
              'Shift from deferential tone to calm, reflective clinical peer communication.',
            dimensionCode: 'Honorific Over-Deference vs. Flat-Hierarchy Parity',
            errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
          },
        ]
      : [
          {
            lessonId: 'c1-l1',
            reason:
              'Master how Big Tech Bar-Raisers, McKinsey PEI, and global committees score BARS 1.0–5.0.',
            dimensionCode: 'Structured Hiring Bars & Trade-Off Rigor',
            errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
          },
          {
            lessonId: 'c1-l2',
            reason:
              'Lock in a 75-second Present–Past–Future opening pitch without chronological resume recitation.',
            dimensionCode: 'Chronological Backstory Bloat (20/60/20 Gate)',
            errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
          },
          {
            lessonId: 'c1-l3',
            reason:
              'Replace deferential honorifics and passive voice with flat-hierarchy executive clarity.',
            dimensionCode: 'Honorific Over-Deference vs. Flat-Hierarchy Parity',
            errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
          },
          {
            lessonId: 'c1-l4',
            reason:
              'Map 6 quantified personal "I" stories that cover 20+ behavioral and probing scenarios.',
            dimensionCode: 'Individual "I" vs. Collective "We" Ownership',
            errorGenomeId: 'eg_car_01_collective_we_masking',
          },
        ];

  const targetCount = Math.min(5, Math.max(3, prescribedLessons.length + 1));
  for (const fb of barAlignedDefaults) {
    if (prescribedLessons.length >= targetCount) break;
    if (seenLessons.has(fb.lessonId)) continue;
    seenLessons.add(fb.lessonId);
    prescribedLessons.push(
      buildPrescriptionItem({
        ...fb,
        priorityRank: prescribedLessons.length + 1,
      })
    );
  }

  return {
    correctCount,
    totalCount,
    accuracyPct,
    estimatedBaselineBars,
    estimatedReadinessLabel,
    domainScores: domainAccum,
    weakestDimensions,
    triggeredErrorGenomeIds: Array.from(triggeredGenomeSet),
    prescribedLessons,
  };
}

/**
 * Rehydrates 3–5 prioritized C1–C6 study prescriptions from saved
 * `preferences.weakestDimensions` so the personalized roadmap persists on reload.
 */
export function buildCareerPrescriptionFromSavedDimensions(
  weakestDimensions: readonly string[]
): CareerDiagnosticPrescriptionItem[] {
  const prescribed: CareerDiagnosticPrescriptionItem[] = [];
  const seenLessons = new Set<string>();

  for (const rawDim of weakestDimensions) {
    if (prescribed.length >= 5) break;
    const norm = rawDim.trim().toLowerCase();
    if (!norm) continue;

    const matched = CAREER_DIAGNOSTIC_QUESTIONS.find(
      (q) =>
        q.dimensionCode.toLowerCase() === norm ||
        q.domainLabel.toLowerCase().includes(norm) ||
        q.errorGenomeId.toLowerCase() === norm ||
        norm.includes(q.dimensionCode.toLowerCase().slice(0, 14))
    );

    if (matched && !seenLessons.has(matched.recommendedLessonId)) {
      seenLessons.add(matched.recommendedLessonId);
      prescribed.push(
        buildPrescriptionItem({
          lessonId: matched.recommendedLessonId,
          reason: `Prescribed from your Career Diagnostic gap: ${matched.dimensionCode}.`,
          dimensionCode: matched.dimensionCode,
          errorGenomeId: matched.errorGenomeId,
          priorityRank: prescribed.length + 1,
        })
      );
    }
  }

  const fallbacks: Array<{
    lessonId: string;
    reason: string;
    dimensionCode: string;
    errorGenomeId: CareerErrorGenomeId;
  }> = [
    {
      lessonId: 'c1-l1',
      reason: 'Decode BARS 1.0–5.0, Bar-Raiser vetoes, McKinsey PEI, and NHS 0–3 scoring.',
      dimensionCode: 'Structured Hiring Bars & Trade-Off Rigor',
      errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
    },
    {
      lessonId: 'c1-l2',
      reason: 'Nail a crisp 75-second Present–Past–Future pitch with quantified proof.',
      dimensionCode: 'Chronological Backstory Bloat (20/60/20 Gate)',
      errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
    },
    {
      lessonId: 'c1-l4',
      reason: 'Build your 6-Story Personal Evidence Matrix using first-person "I" agency.',
      dimensionCode: 'Individual "I" vs. Collective "We" Ownership',
      errorGenomeId: 'eg_car_01_collective_we_masking',
    },
  ];

  for (const fb of fallbacks) {
    if (prescribed.length >= 3) break;
    if (seenLessons.has(fb.lessonId)) continue;
    seenLessons.add(fb.lessonId);
    prescribed.push(
      buildPrescriptionItem({
        ...fb,
        priorityRank: prescribed.length + 1,
      })
    );
  }

  return prescribed;
}
