import { buildBehavioralAndAsyncAuthoredLessons } from './corpus-behavioral-async.ts';
import { buildPanelProbingAuthoredLessons } from './corpus-panel-probing.ts';
import {
  buildAuthoredCareerPhrasebookDossiers,
  buildCareerArenaLoopSets,
  CAREER_DIAGNOSTIC_BASELINE_DRILLS,
} from './corpus-phrasebooks-arena.ts';
import { buildTradeoffAndWorkplaceAuthoredLessons } from './corpus-tradeoff-workplace.ts';
import type {
  CareerArenaLoopSlot,
  CareerArenaSimulationLoopSet,
  CareerAuthoredLessonEntry,
  CareerCoreSpiralBridgeTarget,
  CareerErrorGenomeFamily,
  CareerLessonCatalogItem,
  CareerModuleCatalog,
  CareerPhrasebookDossierSlot,
  CareerTrackProfile,
} from '../../types/career.ts';

/**
 * Complete Wave CAR-1 Career & Interviews Curriculum Blueprint (C1–C8):
 * - 5 Career Tracks (Software/AI, Product/Consulting, Healthcare/NHS, Global Remote/Ops, Grad/Fellowships)
 * - 12 South Asian / L2 Career Error-Genome Families (EG-CAR-01..EG-CAR-12)
 * - 40 Structured Skill Lessons across C1–C6 (4 + 8 + 6 + 8 + 6 + 8 = 40)
 * - 12 Executive Role Phrasebook Dossiers in C7 (4 Deferential-to-Executive audio pairs each)
 * - 6 Hiring Loop & Cold-Camera Arena Modes in C8 (c8-m1..c8-m6)
 * - Complete 5-Stage Authored Mastery Corpus for C1-L1..C1-L4
 */

export const CAREER_TRACK_CATALOG: readonly CareerTrackProfile[] = [
  {
    id: 'software_engineering',
    shortLabel: 'Software & AI',
    fullLabel: 'Software Engineering, AI & Data',
    targetRolesSummary:
      'SWE, Full-Stack, ML/AI, DevOps & Big Tech Bar-Raiser / System Design Loops',
    recommendedEmployerBars: [
      'big_tech_bar_raiser',
      'global_remote_async_avi',
    ],
  },
  {
    id: 'business_consulting',
    shortLabel: 'Product & Consulting',
    fullLabel: 'Product Management, Strategy & MBB Consulting',
    targetRolesSummary:
      'McKinsey 4-Pillar PEI, BCG/Bain Fit, Product Sense & Executive Trade-Offs',
    recommendedEmployerBars: [
      'mckinsey_pei_consulting',
      'big_tech_bar_raiser',
    ],
  },
  {
    id: 'healthcare_nhs',
    shortLabel: 'Healthcare & NHS',
    fullLabel: 'UK NHS Values Panel, Clinical Governance & MMI',
    targetRolesSummary:
      'NHS Trust Interviews (0–3 Person-Spec), STARR Reflection & ABCDE+SBAR',
    recommendedEmployerBars: ['uk_nhs_values_panel'],
  },
  {
    id: 'global_remote_ops',
    shortLabel: 'Global Remote & Ops',
    fullLabel: 'Global Remote SaaS, Operations & Async Teams',
    targetRolesSummary:
      'HireVue 30s Cold-Camera AVI, BLUF Standups, Blocker Escalation & Offers',
    recommendedEmployerBars: [
      'global_remote_async_avi',
      'big_tech_bar_raiser',
    ],
  },
  {
    id: 'grad_fellowships',
    shortLabel: 'Grad & Fellowships',
    fullLabel: 'Chevening, Fulbright, Rhodes & Graduate Admissions',
    targetRolesSummary:
      'International Scholarship Panels, Grassroots Leadership & Socratic Defense',
    recommendedEmployerBars: ['scholarship_fellowship_panel'],
  },
] as const;

export const CAREER_SPIRAL_BRIDGE_LOOKUP: Record<
  string,
  CareerCoreSpiralBridgeTarget
> = {
  'u1-l1': {
    coreUnitId: 'u1',
    coreUnitNumber: 1,
    coreUnitOrderIndex: 1,
    coreUnitTitle: 'Everyday School & Teamwork',
    coreLessonId: 'u1-l1',
    coreLessonTitle: 'Listening & Repeating Key Ideas',
  },
  'u1-l5': {
    coreUnitId: 'u1',
    coreUnitNumber: 1,
    coreUnitOrderIndex: 1,
    coreUnitTitle: 'Everyday School & Teamwork',
    coreLessonId: 'u1-l5',
    coreLessonTitle: 'Polite Disagreement & Encouraging Quieter Teammates',
  },
  'u5-l2': {
    coreUnitId: 'u5',
    coreUnitNumber: 14,
    coreUnitOrderIndex: 14,
    coreUnitTitle: 'Real-World Problems & Formal Writing',
    coreLessonId: 'u5-l2',
    coreLessonTitle: 'Writing a Clear Formal Email',
  },
  'u5-l4': {
    coreUnitId: 'u5',
    coreUnitNumber: 14,
    coreUnitOrderIndex: 14,
    coreUnitTitle: 'Real-World Problems & Formal Writing',
    coreLessonId: 'u5-l4',
    coreLessonTitle: 'Summarizing Local Solutions & Writing Action Plans',
  },
  'u5-l5': {
    coreUnitId: 'u5',
    coreUnitNumber: 14,
    coreUnitOrderIndex: 14,
    coreUnitTitle: 'Real-World Problems & Formal Writing',
    coreLessonId: 'u5-l5',
    coreLessonTitle:
      'Diplomatic Register: Turning Campus Complaints Into Formal Proposals',
  },
  'u6-l1': {
    coreUnitId: 'u6',
    coreUnitNumber: 15,
    coreUnitOrderIndex: 15,
    coreUnitTitle: 'Youth Leadership & Structured Presentations',
    coreLessonId: 'u6-l1',
    coreLessonTitle: 'Structuring a 3-Minute Talk',
  },
  'u6-l2': {
    coreUnitId: 'u6',
    coreUnitNumber: 15,
    coreUnitOrderIndex: 15,
    coreUnitTitle: 'Youth Leadership & Structured Presentations',
    coreLessonId: 'u6-l2',
    coreLessonTitle: 'Handling Follow-Up Questions Calmly',
  },
  'u7-l1': {
    coreUnitId: 'u7',
    coreUnitNumber: 19,
    coreUnitOrderIndex: 19,
    coreUnitTitle: 'Analytical Reading & Concise Summaries',
    coreLessonId: 'u7-l1',
    coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
  },
  'u7-l2': {
    coreUnitId: 'u7',
    coreUnitNumber: 19,
    coreUnitOrderIndex: 19,
    coreUnitTitle: 'Analytical Reading & Concise Summaries',
    coreLessonId: 'u7-l2',
    coreLessonTitle: 'Paraphrasing Accurately in Your Own Words',
  },
  'u7-l4': {
    coreUnitId: 'u7',
    coreUnitNumber: 19,
    coreUnitOrderIndex: 19,
    coreUnitTitle: 'Analytical Reading & Concise Summaries',
    coreLessonId: 'u7-l4',
    coreLessonTitle: 'Writing Concise Objective Summaries',
  },
  'u8-l1': {
    coreUnitId: 'u8',
    coreUnitNumber: 20,
    coreUnitOrderIndex: 20,
    coreUnitTitle: 'Wellbeing, Expressions & Class Debate',
    coreLessonId: 'u8-l1',
    coreLessonTitle: 'Natural Everyday Expressions in Conversation',
  },
  'u9-l5': {
    coreUnitId: 'u9',
    coreUnitNumber: 2,
    coreUnitOrderIndex: 2,
    coreUnitTitle: 'Daily Routines, Time & Polite Requests',
    coreLessonId: 'u9-l5',
    coreLessonTitle: 'Polite Tone & Register: Peers, Teachers & Elders',
  },
  'u11-l5': {
    coreUnitId: 'u11',
    coreUnitNumber: 4,
    coreUnitOrderIndex: 4,
    coreUnitTitle: 'Asking Questions & Navigating School Life',
    coreLessonId: 'u11-l5',
    coreLessonTitle: 'Polite Indirect Questions & Confirming Deadlines',
  },
  'u13-l2': {
    coreUnitId: 'u13',
    coreUnitNumber: 9,
    coreUnitOrderIndex: 9,
    coreUnitTitle: 'Comparing Choices, Health & Healthy Habits',
    coreLessonId: 'u13-l2',
    coreLessonTitle: 'Expressing Preferences & Weighing Trade-Offs',
  },
  'u14-l1': {
    coreUnitId: 'u14',
    coreUnitNumber: 10,
    coreUnitOrderIndex: 10,
    coreUnitTitle: 'Explaining How Things Work (Science & Everyday Tech)',
    coreLessonId: 'u14-l1',
    coreLessonTitle: 'Explaining a Simple Process From Start to Finish',
  },
  'u14-l2': {
    coreUnitId: 'u14',
    coreUnitNumber: 10,
    coreUnitOrderIndex: 10,
    coreUnitTitle: 'Explaining How Things Work (Science & Everyday Tech)',
    coreLessonId: 'u14-l2',
    coreLessonTitle: 'Linking Cause, Purpose & Result Clearly',
  },
  'u15-l2': {
    coreUnitId: 'u15',
    coreUnitNumber: 12,
    coreUnitOrderIndex: 12,
    coreUnitTitle: 'Giving Advice, Solving Problems & Making Plans',
    coreLessonId: 'u15-l2',
    coreLessonTitle: 'Planning Ahead With "If..." Conditions',
  },
};

export const CAREER_ERROR_GENOME_FAMILIES: readonly CareerErrorGenomeFamily[] =
  [
    {
      id: 'eg_car_01_collective_we_masking',
      code: 'EG-CAR-01',
      title: 'Collective "We"-Shielding of Individual Ownership',
      domainTag: 'Behavioral & Bar-Raiser',
      rubricDimensions: ['Ownership & Agency', 'Amazon LP Ownership'],
      diagnosticPattern:
        'Using "we built, we decided, we solved" throughout a behavioral story so the hiring panel cannot verify a single personal decision.',
      microDrillRemedy:
        'Credit the team in one opening clause ("On a 4-person squad..."), then switch strictly to first-person "I" action verbs.',
    },
    {
      id: 'eg_car_02_result_metric_amputation',
      code: 'EG-CAR-02',
      title: 'Unquantified Outcome & Missing Baseline Delta',
      domainTag: 'Behavioral & Pitch',
      rubricDimensions: ['Impact Quantification', 'BARS Result'],
      diagnosticPattern:
        'Closing stories with vague adjectives ("everyone was happy", "it got much better") instead of before-and-after metrics or scope.',
      microDrillRemedy:
        'Anchor every story Result with one honest delta: time saved, latency/wait drop, volume processed, or defect reduction.',
    },
    {
      id: 'eg_car_03_chronological_backstory_bloat',
      code: 'EG-CAR-03',
      title: 'Chronological Backstory Bloat (>30s Setup)',
      domainTag: 'Pitch & STAR/SCORE',
      rubricDimensions: ['Structure & Concision', '20/60/20 Pacing'],
      diagnosticPattern:
        'Spending over half the clock on org charts, childhood/degree history, or system background before stating your first personal decision.',
      microDrillRemedy:
        'Enforce the 20/60/20 budget: cap Situation + Stakes at <= 30 seconds so Action and Result command 80% of airtime.',
    },
    {
      id: 'eg_car_04_hypothetical_generalization_drift',
      code: 'EG-CAR-04',
      title: 'Hypothetical Generalization on Past-Behavior Cases',
      domainTag: 'Behavioral & NHS Panel',
      rubricDimensions: ['Episodic Proof', 'NHS 0–3 Evidence'],
      diagnosticPattern:
        'Answering "Tell me about a time..." with "Usually I would..." or abstract philosophy instead of one dated past episode.',
      microDrillRemedy:
        'Open every behavioral answer with a timestamped episodic anchor ("In Q3 last year when...") before naming actions.',
    },
    {
      id: 'eg_car_05_rehearsed_script_probe_collapse',
      code: 'EG-CAR-05',
      title: 'Script Collapse Under 2nd/3rd-Order Trade-Off Probes',
      domainTag: 'Bar-Raiser & McKinsey PEI',
      rubricDimensions: ['Trade-Off Rigor', 'Dive Deep'],
      diagnosticPattern:
        'Delivering a polished initial monologue, then stalling or repeating yourself when probed on rejected alternatives or 5x scale failure modes.',
      microDrillRemedy:
        'Prepare 2 rejected alternatives and 1 honest limitation for every story in your 6-Story Matrix.',
    },
    {
      id: 'eg_car_06_honorific_apology_overdeference',
      code: 'EG-CAR-06',
      title: 'Honorific Over-Deference & Apology Inflation',
      domainTag: 'Flat-Hierarchy Pragmatics',
      rubricDimensions: ['Executive Pragmatics', 'Peer Presence'],
      diagnosticPattern:
        'Opening with "Respected Sir/Madam", "honorable panel", or "sorry to bother you" on flat global engineering, consulting, or NHS panels.',
      microDrillRemedy:
        'Use warm peer-level openers ("Great to meet you", "Thanks for having me") and drop unnecessary pre-apologies.',
    },
    {
      id: 'eg_car_07_indirect_pushback_offer_folding',
      code: 'EG-CAR-07',
      title: 'Premature Concession in Pushback or Offer Negotiation',
      domainTag: 'Conflict & Compensation',
      rubricDimensions: ['Executive Pragmatics', 'Have Backbone'],
      diagnosticPattern:
        'Folding immediately on unrealistic scope or lowball compensation ("whatever you decide is fine") rather than anchoring calmly on data.',
      microDrillRemedy:
        'Pair genuine enthusiasm with data-anchored counter-options and an open collaborative question ("How close can we get?").',
    },
    {
      id: 'eg_car_08_passive_accountability_evasion',
      code: 'EG-CAR-08',
      title: 'Passive Accountability Evasion on Failures',
      domainTag: 'Failure & Duty of Candour',
      rubricDimensions: ['Earn Trust', 'NHS Candour', 'McKinsey Growth'],
      diagnosticPattern:
        'Hiding behind passive voice ("mistakes were made", "deadline was missed") or humble-bragging instead of owning your personal miss.',
      microDrillRemedy:
        'State "I missed X because Y" cleanly in one sentence, then pivot immediately to fast mitigation and the lasting system safeguard.',
    },
    {
      id: 'eg_car_09_unchunked_monotone_monologue',
      code: 'EG-CAR-09',
      title: 'Unchunked >45s Monologue Without Signposts',
      domainTag: 'Technical & Executive Comms',
      rubricDimensions: ['Structure & Concision', 'Executive Clarity'],
      diagnosticPattern:
        'Speaking continuously for 60–90 seconds through dense technical or operational minutiae without headline signposts or pause checks.',
      microDrillRemedy:
        'Lead with the 1-sentence bottom line, signpost ("First... Second... The trade-off..."), and pause to invite questions.',
    },
    {
      id: 'eg_car_10_burst_freeze_rate_dysfluency',
      code: 'EG-CAR-10',
      title: 'Burst-and-Freeze Rate Dysfluency (<125 or >165 WPM)',
      domainTag: 'Spoken Prosody',
      rubricDimensions: ['Comprehensibility', 'Executive Prosody'],
      diagnosticPattern:
        'Sprinting through rehearsed clauses above 170 WPM then freezing for >2 seconds mid-thought when transitioning to metrics.',
      microDrillRemedy:
        'Maintain steady 125–155 WPM cadence with deliberate 0.5-second pauses before key numbers and trade-off pivots.',
    },
    {
      id: 'eg_car_11_cold_camera_lead_burying',
      code: 'EG-CAR-11',
      title: 'Cold-Camera Lead Burying & 120s Cutoff Clipping',
      domainTag: 'HireVue / Async AVI',
      rubricDimensions: ['Answer-First Lead', 'Time Discipline'],
      diagnosticPattern:
        'Delaying the core thesis past 15 seconds on one-way video screens or rambling until the 120-second hard timer cuts off the Result.',
      microDrillRemedy:
        'Use the 30-second prep to jot 3 bullets, state your thesis inside 15 seconds, and land the Result at 95–105 seconds.',
    },
    {
      id: 'eg_car_12_non_bluf_standup_escalation',
      code: 'EG-CAR-12',
      title: 'Non-BLUF Standup Diary & Late Blocker Hiding',
      domainTag: 'Remote Agile & Workplace',
      rubricDimensions: ['BLUF Clarity', 'Psychological Safety'],
      diagnosticPattern:
        'Reciting yesterday’s minor tasks chronologically while burying a launch-threatening blocker at the end — or hiding it silently overnight.',
      microDrillRemedy:
        'Lead with risk and decision needed in Sentence 1, state the mitigation already tested, and name one exact owner for next steps.',
    },
  ] as const;

/* ============================================================================
 * 40-Lesson Skill Catalog across C1–C6 (4 + 8 + 6 + 8 + 6 + 8 = 40)
 * ========================================================================== */

const C1_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c1-l1',
    moduleId: 'c1',
    orderIndex: 1,
    title:
      'Structured Hiring Bars (BARS .42 vs .19), Amazon Bar-Raiser, McKinsey PEI & NHS 0–3 Decoded',
    summary:
      'Understand why structured behavioral rubrics outpredict unstructured chat (r = .42 vs .19), how non-compensatory Bar-Raiser vetoes work, and how NHS 0–3 matrices score evidence.',
    stageFocus: 'hiring_bar_foundation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 35,
    targetDimensions: ['BARS 1.0–5.0', 'Bar-Raiser Veto', 'NHS 0–3 Matrix'],
    errorGenomeFocus: [
      'eg_car_01_collective_we_masking',
      'eg_car_02_result_metric_amputation',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l1',
        prerequisiteSkillLabel: 'Spotting Main Claims & Evidence Structure',
      },
      {
        coreUnitId: 'u13',
        coreLessonId: 'u13-l2',
        prerequisiteSkillLabel: 'Weighing Trade-Offs Clearly',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c1-l2',
    moduleId: 'c1',
    orderIndex: 2,
    title:
      'The 75-Second Present–Past–Future Pitch ("Tell Me About Yourself" Without Resume Recitation)',
    summary:
      'Replace chronological degree-by-degree biography with a punchy 75-second Present–Past–Future value hook anchored in one quantified win and role-specific fit.',
    stageFocus: 'hiring_bar_foundation',
    trackScope: 'track_switched',
    deliveryWave: 1,
    estimatedTotalMin: 34,
    targetDimensions: [
      'Structure & Concision',
      '15s Answer-First Hook',
      'Role Fit',
    ],
    errorGenomeFocus: [
      'eg_car_03_chronological_backstory_bloat',
      'eg_car_11_cold_camera_lead_burying',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u6',
        coreLessonId: 'u6-l1',
        prerequisiteSkillLabel: 'Structuring a Crisp Spoken Opener',
      },
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l4',
        prerequisiteSkillLabel: 'Concise High-Signal Summarizing',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c1-l3',
    moduleId: 'c1',
    orderIndex: 3,
    title:
      'Unlearning Honorific Over-Deference ("Respected Sir") & Passive Agency for Flat Global Teams',
    summary:
      'Shift from hierarchical South Asian deference and apology inflation to warm, peer-level executive parity, direct ownership verbs, and 125–155 WPM intelligible prosody.',
    stageFocus: 'hiring_bar_foundation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 36,
    targetDimensions: [
      'Executive Pragmatics',
      'Flat-Hierarchy Parity',
      '125–155 WPM Prosody',
    ],
    errorGenomeFocus: [
      'eg_car_06_honorific_apology_overdeference',
      'eg_car_08_passive_accountability_evasion',
      'eg_car_10_burst_freeze_rate_dysfluency',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u9',
        coreLessonId: 'u9-l5',
        prerequisiteSkillLabel: 'Register Calibration: Peers vs. Seniors',
      },
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l5',
        prerequisiteSkillLabel: 'Diplomatic Executive Register',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c1-l4',
    moduleId: 'c1',
    orderIndex: 4,
    title:
      'The 6-Story Personal Evidence Matrix: Mapping 6 Real Experiences Across 20+ Interview Scenarios',
    summary:
      'Build 6 reusable personal "I" stories (Ownership, Trade-Off, Conflict, Honest Failure, Ambiguity, Influence) that answer 20+ behavioral, PEI, and NHS questions without memorizing scripts.',
    stageFocus: 'hiring_bar_foundation',
    trackScope: 'track_switched',
    deliveryWave: 1,
    estimatedTotalMin: 38,
    targetDimensions: [
      '6-Story Portfolio',
      'Episodic Specificity',
      'Probe Readiness',
    ],
    errorGenomeFocus: [
      'eg_car_01_collective_we_masking',
      'eg_car_04_hypothetical_generalization_drift',
      'eg_car_05_rehearsed_script_probe_collapse',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l4',
        prerequisiteSkillLabel: 'Action-Plan & Evidence Organization',
      },
      {
        coreUnitId: 'u6',
        coreLessonId: 'u6-l2',
        prerequisiteSkillLabel: 'Handling Tough Follow-Up Questions Calmly',
      },
    ],
    contentStatus: 'authored',
  },
];

const C2_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c2-l1',
    moduleId: 'c2',
    orderIndex: 1,
    title: 'STAR & McKinsey SCORE 20/60/20 Time-Budget Architecture',
    summary: 'Cap Situation at 20% so personal Action and quantified Result drive every behavioral answer.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetDimensions: ['20/60/20 Pacing', 'Structure & Concision'],
    errorGenomeFocus: ['eg_car_03_chronological_backstory_bloat'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Structured 3-Part Delivery' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l2',
    moduleId: 'c2',
    orderIndex: 2,
    title: 'Individual "I" vs. Collective "We" Ownership Surgery',
    summary: 'Rewrite team-shielded stories so your personal technical, clinical, or business decisions stand out clearly.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetDimensions: ['Ownership & Agency', 'Bar-Raiser Signal'],
    errorGenomeFocus: ['eg_car_01_collective_we_masking'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l2', prerequisiteSkillLabel: 'Active Precision Paraphrasing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l3',
    moduleId: 'c2',
    orderIndex: 3,
    title: 'Quantifying Impact Without Fabricated Metrics (Baseline Deltas)',
    summary: 'Extract honest before-and-after deltas across latency, wait times, throughput, revenue, and error rates.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetDimensions: ['Impact Quantification', 'Credible Evidence'],
    errorGenomeFocus: ['eg_car_02_result_metric_amputation'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Linking Action to Measurable Result' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l4',
    moduleId: 'c2',
    orderIndex: 4,
    title: 'Honest Failure & System Recovery Without Self-Sabotage',
    summary: 'Own real misses cleanly without passive evasion or humble-bragging, closing with durable system prevention.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetDimensions: ['Earn Trust', 'Duty of Candour'],
    errorGenomeFocus: ['eg_car_08_passive_accountability_evasion'],
    coreSpiralBridges: [
      { coreUnitId: 'u15', coreLessonId: 'u15-l2', prerequisiteSkillLabel: 'Preventive Planning & Reflection' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l5',
    moduleId: 'c2',
    orderIndex: 5,
    title: 'Stakeholder Conflict & Principled Disagreement Without Blame',
    summary: 'Show how you disagreed using shared data, respected opposing constraints, and landed alignment.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetDimensions: ['Have Backbone', 'Executive Pragmatics'],
    errorGenomeFocus: ['eg_car_07_indirect_pushback_offer_folding'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Constructive Disagreement' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l6',
    moduleId: 'c2',
    orderIndex: 6,
    title: 'Navigating Ambiguity & Shifting Requirements Under Tight Deadlines',
    summary: 'Demonstrate structured scoping when goals, data, or stakeholders change mid-project.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetDimensions: ['Ambiguity Tolerance', 'Trade-Off Rigor'],
    errorGenomeFocus: ['eg_car_04_hypothetical_generalization_drift'],
    coreSpiralBridges: [
      { coreUnitId: 'u13', coreLessonId: 'u13-l2', prerequisiteSkillLabel: 'Comparing Competing Options' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l7',
    moduleId: 'c2',
    orderIndex: 7,
    title: 'Redline Compression: Tightening 240-Word Rambles to Crisp 145-Word Stories',
    summary: 'Cut filler setup and repetitive qualifiers while preserving every high-signal action verb and metric.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetDimensions: ['Concision', 'Signal Density'],
    errorGenomeFocus: ['eg_car_03_chronological_backstory_bloat', 'eg_car_09_unchunked_monotone_monologue'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'High-Signal Summarizing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c2-l8',
    moduleId: 'c2',
    orderIndex: 8,
    title: 'Timed Behavioral STAR/SCORE Capstone Sprint (3.8+ BARS Gate)',
    summary: 'Deliver back-to-back behavioral stories under live agency-ratio, metric, and timing telemetry.',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 40,
    targetDimensions: ['All 5 BARS Dimensions'],
    errorGenomeFocus: ['eg_car_01_collective_we_masking', 'eg_car_02_result_metric_amputation'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l2', prerequisiteSkillLabel: 'Sustained Calm Delivery' },
    ],
    contentStatus: 'authored',
  },
];

const C3_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c3-l1',
    moduleId: 'c3',
    orderIndex: 1,
    title: 'HireVue 30-Second Prep: The 3-Bullet Anti-Script Scratchpad',
    summary: 'Build fast 3-bullet mental anchors in 30 seconds without relying on eye-tracking-breaking teleprompter scripts.',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetDimensions: ['30s Prep Discipline', 'Anti-Script Poise'],
    errorGenomeFocus: ['eg_car_11_cold_camera_lead_burying'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Rapid Spoken Outlining' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c3-l2',
    moduleId: 'c3',
    orderIndex: 2,
    title: '15-Second Answer-First Cold-Camera Lead & Clean 100s Landing',
    summary: 'Hook reviewers inside the first 15 seconds and land your quantified Result cleanly before the 120s cutoff.',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetDimensions: ['Answer-First Lead', 'Time Control'],
    errorGenomeFocus: ['eg_car_11_cold_camera_lead_burying', 'eg_car_03_chronological_backstory_bloat'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l1', prerequisiteSkillLabel: 'Headline Claim Positioning' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c3-l3',
    moduleId: 'c3',
    orderIndex: 3,
    title: 'Comprehensibility Pacing (125–155 WPM) & Silent-Pause Control',
    summary: 'Replace nervous 180+ WPM bursts and filler loops with crisp stress on numbers and 0.5-second pauses.',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetDimensions: ['125–155 WPM', 'Prosody Intelligibility'],
    errorGenomeFocus: ['eg_car_10_burst_freeze_rate_dysfluency'],
    coreSpiralBridges: [
      { coreUnitId: 'u8', coreLessonId: 'u8-l1', prerequisiteSkillLabel: 'Natural Spoken Rhythm' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c3-l4',
    moduleId: 'c3',
    orderIndex: 4,
    title: 'Company & Role Motivation Without Generic Flattery',
    summary: 'Connect specific product, clinical, or mission challenges to your proven track record in 60 seconds.',
    stageFocus: 'async_cold_camera',
    trackScope: 'track_switched',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetDimensions: ['Executive Pragmatics', 'Role Alignment'],
    errorGenomeFocus: ['eg_car_06_honorific_apology_overdeference'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l2', prerequisiteSkillLabel: 'Targeted Professional Pitching' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c3-l5',
    moduleId: 'c3',
    orderIndex: 5,
    title: 'Recruiter Screen: Compensation Range, Visa & Notice-Period Framing',
    summary: 'Handle early salary-expectation and work-authorization checks smoothly without self-disqualifying.',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetDimensions: ['Recruiter Poise', 'Anchor Protection'],
    errorGenomeFocus: ['eg_car_07_indirect_pushback_offer_folding'],
    coreSpiralBridges: [
      { coreUnitId: 'u11', coreLessonId: 'u11-l5', prerequisiteSkillLabel: 'Polite Clarifying Questions' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c3-l6',
    moduleId: 'c3',
    orderIndex: 6,
    title: 'Blind Hiring-Committee Calibration Lab (Grade Real Transcripts)',
    summary: 'Score anonymized Strong-Hire vs. Lean-No candidate transcripts on BARS 1–5 to sharpen self-calibration.',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 38,
    targetDimensions: ['BARS Self-Calibration', 'Rubric Mastery'],
    errorGenomeFocus: ['eg_car_01_collective_we_masking', 'eg_car_02_result_metric_amputation'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l1', prerequisiteSkillLabel: 'Objective Evidence Evaluation' },
    ],
    contentStatus: 'authored',
  },
];

const C4_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c4-l1',
    moduleId: 'c4',
    orderIndex: 1,
    title: 'Defending 3-Layer Skeptical Probing Without Script Collapse',
    summary: 'Stay composed when an interviewer interrupts mid-story to ask "Why not Option B?" and "What did you personally decide?"',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetDimensions: ['Trade-Off Rigor', 'Probe Recovery'],
    errorGenomeFocus: ['eg_car_05_rehearsed_script_probe_collapse'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l2', prerequisiteSkillLabel: 'Handling Follow-Up Questions Calmly' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l2',
    moduleId: 'c4',
    orderIndex: 2,
    title: 'Amazon Bar-Raiser Ownership & Dive-Deep Grilling',
    summary: 'Survive granular root-cause follow-ups on metrics, edge cases, and team handoffs without hiding behind "we".',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetDimensions: ['Ownership >= 4.0', 'Dive Deep'],
    errorGenomeFocus: ['eg_car_01_collective_we_masking', 'eg_car_05_rehearsed_script_probe_collapse'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Root-Cause Explanations' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l3',
    moduleId: 'c4',
    orderIndex: 3,
    title: 'McKinsey 4-Pillar PEI: 10-Minute Single-Story Deep Dive',
    summary: 'Navigate Connection, Drive, Leadership, and Growth interruptions probing exact dialogue, emotion, and pivots.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 40,
    targetDimensions: ['McKinsey PEI 4.0+', 'Micro-Dialogue Recall'],
    errorGenomeFocus: ['eg_car_03_chronological_backstory_bloat', 'eg_car_05_rehearsed_script_probe_collapse'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Persuasive Peer Alignment' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l4',
    moduleId: 'c4',
    orderIndex: 4,
    title: 'Google Googleyness & Leadership: Hypothetical Alignment Scenarios',
    summary: 'Structure ambiguous future-scenario questions cleanly with stakeholders, trade-offs, and success metrics.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetDimensions: ['Structured Hypotheticals', 'Stakeholder Alignment'],
    errorGenomeFocus: ['eg_car_09_unchunked_monotone_monologue'],
    coreSpiralBridges: [
      { coreUnitId: 'u15', coreLessonId: 'u15-l2', prerequisiteSkillLabel: 'Conditional Action Plans' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l5',
    moduleId: 'c4',
    orderIndex: 5,
    title: 'UK NHS Values STARR & Clinical Governance / Duty of Candour Panel',
    summary: 'Hit 3/3 on NHS Person-Specification stations covering Compassion, Quality Improvement, and Incident Candour.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetDimensions: ['NHS 0–3 Matrix', 'STARR Reflection'],
    errorGenomeFocus: ['eg_car_04_hypothetical_generalization_drift', 'eg_car_08_passive_accountability_evasion'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l5', prerequisiteSkillLabel: 'Transparent Accountability Tone' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l6',
    moduleId: 'c4',
    orderIndex: 6,
    title: 'UK NHS Acute Prioritization & ABCDE / SBAR Escalation Station',
    summary: 'Communicate safe triage sequencing and crisp SBAR escalation under virtual MMI time pressure.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetDimensions: ['Patient Safety', 'SBAR Concision'],
    errorGenomeFocus: ['eg_car_12_non_bluf_standup_escalation'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l1', prerequisiteSkillLabel: 'Step-by-Step Priority Sequencing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l7',
    moduleId: 'c4',
    orderIndex: 7,
    title: 'Chevening, Fulbright & Rhodes: Socratic Counter-Argument Defense',
    summary: 'Defend your study-to-impact thesis with intellectual humility when panelists challenge your policy or research assumptions.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetDimensions: ['Socratic Poise', 'Impact Coherence'],
    errorGenomeFocus: ['eg_car_05_rehearsed_script_probe_collapse'],
    coreSpiralBridges: [
      { coreUnitId: 'u13', coreLessonId: 'u13-l2', prerequisiteSkillLabel: 'Balanced Argument Trade-Offs' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c4-l8',
    moduleId: 'c4',
    orderIndex: 8,
    title: '2-Up Peer Hiring Panel Co-Op Loop (Interviewer + Candidate Seats)',
    summary: 'Run alternating 2-student live panel rounds with hidden skeptical follow-up cards and peer BARS checklists.',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    estimatedTotalMin: 40,
    targetDimensions: ['Live Panel Fluency', 'Peer Calibration'],
    errorGenomeFocus: ['eg_car_05_rehearsed_script_probe_collapse', 'eg_car_10_burst_freeze_rate_dysfluency'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l1', prerequisiteSkillLabel: 'Active Listening & Response' },
    ],
    contentStatus: 'authored',
  },
];

const C5_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c5-l1',
    moduleId: 'c5',
    orderIndex: 1,
    title: 'Clarifying Ambiguous Technical or Case Scope Before Solving',
    summary: 'Ask 3 high-leverage clarifying questions before jumping into architecture, product, or consulting frameworks.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Problem Scoping', 'Clarifying Questions'],
    errorGenomeFocus: ['eg_car_09_unchunked_monotone_monologue'],
    coreSpiralBridges: [
      { coreUnitId: 'u11', coreLessonId: 'u11-l5', prerequisiteSkillLabel: 'Precise Clarifying Questions' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c5-l2',
    moduleId: 'c5',
    orderIndex: 2,
    title: 'Verbalizing Trade-Offs Out Loud ("Why X Over Y" Under Pressure)',
    summary: 'Articulate latency vs. consistency, cost vs. speed, or access vs. safety cleanly without silent freezing.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetDimensions: ['Trade-Off Rigor', 'Thinking Aloud'],
    errorGenomeFocus: ['eg_car_05_rehearsed_script_probe_collapse', 'eg_car_10_burst_freeze_rate_dysfluency'],
    coreSpiralBridges: [
      { coreUnitId: 'u13', coreLessonId: 'u13-l2', prerequisiteSkillLabel: 'Comparing Option Trade-Offs' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c5-l3',
    moduleId: 'c5',
    orderIndex: 3,
    title: 'Translating Technical or Clinical Complexity for Non-Specialist Executives',
    summary: 'Replace raw jargon dumps with 20-second business or patient-outcome summaries and decision options.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Executive Translation', 'Signposting'],
    errorGenomeFocus: ['eg_car_09_unchunked_monotone_monologue'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l1', prerequisiteSkillLabel: 'Plain-English Process Explanation' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c5-l4',
    moduleId: 'c5',
    orderIndex: 4,
    title: 'Defending Failure Modes, Bottlenecks & 10x Scale Limits',
    summary: 'Spot where your own proposal breaks first and propose staged mitigations calmly.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetDimensions: ['Systems Rigor', 'Intellectual Honesty'],
    errorGenomeFocus: ['eg_car_05_rehearsed_script_probe_collapse'],
    coreSpiralBridges: [
      { coreUnitId: 'u15', coreLessonId: 'u15-l2', prerequisiteSkillLabel: 'Risk Contingency Framing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c5-l5',
    moduleId: 'c5',
    orderIndex: 5,
    title: '60-Second Executive Case Synthesis & Recommendation Under Time Pressure',
    summary: 'Deliver an Answer-First recommendation supported by 3 pillars, 1 primary risk, and immediate next steps.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetDimensions: ['Minto Pyramid Synthesis', 'Concision'],
    errorGenomeFocus: ['eg_car_03_chronological_backstory_bloat', 'eg_car_09_unchunked_monotone_monologue'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'Executive Objective Synthesis' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c5-l6',
    moduleId: 'c5',
    orderIndex: 6,
    title: 'Executive Q&A Interruption & "I Do Not Know Yet" Recovery',
    summary: 'Handle unexpected interruptions or unfamiliar facts with structured honesty rather than bluffing.',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Composure', 'Executive Credibility'],
    errorGenomeFocus: ['eg_car_10_burst_freeze_rate_dysfluency'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l2', prerequisiteSkillLabel: 'Calm Q&A Poise' },
    ],
    contentStatus: 'authored',
  },
];

const C6_LESSONS: CareerLessonCatalogItem[] = [
  {
    id: 'c6-l1',
    moduleId: 'c6',
    orderIndex: 1,
    title: '75-Second BLUF Daily Agile Standup & Early Blocker Escalation',
    summary: 'Replace chronological yesterday-diaries with risk-first BLUF standups and clear unblock asks.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 34,
    targetDimensions: ['BLUF Clarity', 'Remote Trust'],
    errorGenomeFocus: ['eg_car_12_non_bluf_standup_escalation'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Crisp Status Updates' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l2',
    moduleId: 'c6',
    orderIndex: 2,
    title: 'Minto Pyramid Executive Status Update (Spoken & Async Slack/Email)',
    summary: 'Lead with decision or status colour, group supporting facts into 3 scannable bullets, and specify owner/ETA.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 35,
    targetDimensions: ['Async Clarity', 'Minto Pyramid'],
    errorGenomeFocus: ['eg_car_09_unchunked_monotone_monologue', 'eg_car_12_non_bluf_standup_escalation'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l2', prerequisiteSkillLabel: 'Clear Formal Business Writing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l3',
    moduleId: 'c6',
    orderIndex: 3,
    title: 'Early Psychological-Safety Blocker & Incident Escalation',
    summary: 'Flag timeline slippage or production/clinical risk early with tested options instead of silent heroics.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Risk Escalation', 'Direct Ownership'],
    errorGenomeFocus: ['eg_car_08_passive_accountability_evasion', 'eg_car_12_non_bluf_standup_escalation'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l4', prerequisiteSkillLabel: 'Actionable Problem Summaries' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l4',
    moduleId: 'c6',
    orderIndex: 4,
    title: 'Saying No & Negotiating Scope Creep Without Burning Goodwill',
    summary: 'Use trade-off framing ("If we add X this week, Y shifts to Tuesday — which priority wins?") instead of silent over-commitment.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Scope Pushback', 'Executive Pragmatics'],
    errorGenomeFocus: ['eg_car_07_indirect_pushback_offer_folding'],
    coreSpiralBridges: [
      { coreUnitId: 'u13', coreLessonId: 'u13-l2', prerequisiteSkillLabel: 'Transparent Priority Trade-Offs' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l5',
    moduleId: 'c6',
    orderIndex: 5,
    title: 'Receiving Critical Feedback & Code/Audit Reviews Without Defensiveness',
    summary: 'Separate personal identity from work artifacts, ask clarifying follow-ups, and close with concrete action.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 35,
    targetDimensions: ['Coachability', 'Peer Parity'],
    errorGenomeFocus: ['eg_car_06_honorific_apology_overdeference', 'eg_car_08_passive_accountability_evasion'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Constructive Peer Dialogue' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l6',
    moduleId: 'c6',
    orderIndex: 6,
    title: 'Cross-Functional Disagreement (Acknowledge -> Data -> Counter-Option)',
    summary: 'Challenge senior or cross-team assumptions diplomatically using objective user, financial, or safety metrics.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'track_switched',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Have Backbone', 'Data-Backed Persuasion'],
    errorGenomeFocus: ['eg_car_07_indirect_pushback_offer_folding'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l5', prerequisiteSkillLabel: 'Diplomatic Counter-Proposals' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l7',
    moduleId: 'c6',
    orderIndex: 7,
    title: 'Salary Offer Counter-Anchoring Without Apologizing or Folding',
    summary: 'Negotiate base pay, equity, sign-on bonus, or remote stipends calmly using market benchmarks and role value.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetDimensions: ['Offer Negotiation', 'Value Anchoring'],
    errorGenomeFocus: ['eg_car_06_honorific_apology_overdeference', 'eg_car_07_indirect_pushback_offer_folding'],
    coreSpiralBridges: [
      { coreUnitId: 'u9', coreLessonId: 'u9-l5', prerequisiteSkillLabel: 'Confident Professional Tone' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'c6-l8',
    moduleId: 'c6',
    orderIndex: 8,
    title: 'First-90-Days Manager 1-on-1 & Promotion-Case Visibility',
    summary: 'Run proactive manager 1-on-1 agendas and articulate quarterly impact clearly without boasting or shrinking.',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetDimensions: ['Career Visibility', 'Ownership & Agency'],
    errorGenomeFocus: ['eg_car_01_collective_we_masking', 'eg_car_02_result_metric_amputation'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Structured Agenda Framing' },
    ],
    contentStatus: 'authored',
  },
];

/* ============================================================================
 * C7 — 12 Executive Role Phrasebook Dossiers (4 Preview Audio Pairs Each)
 * ========================================================================== */

const C7_BASE_PHRASEBOOK_DOSSIERS: CareerPhrasebookDossierSlot[] = [
  {
    id: 'c7-d1',
    moduleId: 'c7',
    orderIndex: 1,
    dossierTitle: 'Software Architecture & System Design Defense',
    workplaceScope: 'Latency vs. consistency, scaling trade-offs, incident postmortems & PR reviews.',
    linkedModules: ['C2', 'C4', 'C5'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d1-p1',
        deferentialOrVagueHabit: 'We just used Redis because everyone said it is faster.',
        executiveReframe: 'I introduced Redis caching for read-heavy session lookups, cutting p95 latency from 420 ms to 65 ms while accepting a 30-second eventual-consistency window.',
        followUpAnchorLine: 'If traffic grew 10x, the first bottleneck would be cache invalidation writes, which I would partition by tenant.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d1-p2',
        deferentialOrVagueHabit: 'Sorry Sir, my code caused a bug in production.',
        executiveReframe: 'I missed a null-payload guard during schema migration; I rolled back within 12 minutes and added an automated contract test so that class of regression cannot merge again.',
        followUpAnchorLine: 'Zero customer payments were dropped during the 12-minute window.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d1-p3',
        deferentialOrVagueHabit: 'I can try to optimize the backend somehow.',
        executiveReframe: 'Before proposing an index rewrite, I want to verify two constraints: our p99 read SLA and monthly database write volume.',
        followUpAnchorLine: 'Those two figures decide whether read replicas or query batching gives the faster win.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d1-p4',
        deferentialOrVagueHabit: 'There are no downsides to microservices.',
        executiveReframe: 'Splitting billing into its own service isolated deployments, though the trade-off was added distributed-tracing overhead that we mitigated with OpenTelemetry.',
        followUpAnchorLine: 'For a 4-engineer startup, I would keep a modular monolith first.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'c7-d2',
    moduleId: 'c7',
    orderIndex: 2,
    dossierTitle: 'Product Strategy & Prioritization Trade-Offs',
    workplaceScope: 'Roadmap pushback, KPI selection, user discovery & executive alignment.',
    linkedModules: ['C1', 'C5', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d2-p1',
        deferentialOrVagueHabit: 'Both features are very important so we will try to build both.',
        executiveReframe: 'Given two sprints of capacity, shipping self-serve onboarding first unlocks 40 percent higher activation; I recommend sequencing custom exports to Q2.',
        followUpAnchorLine: 'Which metric matters most to leadership this quarter — activation or enterprise retention?',
        speakerGender: 'female',
      },
      {
        id: 'c7-d2-p2',
        deferentialOrVagueHabit: 'Users liked the redesign very much.',
        executiveReframe: 'Checkout completion rose from 61 percent to 74 percent across 8,000 sessions, while support tickets on payment steps dropped by half.',
        followUpAnchorLine: 'We monitored refund rates for 30 days to confirm zero hidden friction.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d2-p3',
        deferentialOrVagueHabit: 'I politely disagree with the sales team, sorry.',
        executiveReframe: 'I see why enterprise sales wants that custom toggle; looking at usage data, it serves 2 percent of accounts while adding three weeks of QA risk to our core launch.',
        followUpAnchorLine: 'Could we offer a manual CSV workaround for those two accounts this month?',
        speakerGender: 'female',
      },
      {
        id: 'c7-d2-p4',
        deferentialOrVagueHabit: 'Let me tell you the whole 6-month story from January.',
        executiveReframe: 'Bottom line: I pivoted our onboarding flow mid-quarter after funnel data showed 52 percent drop-off on step two, recovering $180K in annualised ARR.',
        followUpAnchorLine: 'Happy to dive into the A/B test design or stakeholder alignment next.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d3',
    moduleId: 'c7',
    orderIndex: 3,
    dossierTitle: 'Management Consulting PEI & Case Synthesis',
    workplaceScope: 'McKinsey Connection, Drive, Leadership, Growth & 60-second Minto synthesis.',
    linkedModules: ['C2', 'C4', 'C5'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d3-p1',
        deferentialOrVagueHabit: 'Our group convinced the client eventually.',
        executiveReframe: 'When the plant director pushed back on our inventory cuts, I sat with his floor supervisors for two hours, quantified $140K in stockout risk, and co-designed a tiered safety buffer he championed.',
        followUpAnchorLine: 'Listening to his floor constraint first shifted the room from resistance to joint ownership.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d3-p2',
        deferentialOrVagueHabit: 'Based on several factors, maybe entering Market B could work.',
        executiveReframe: 'I recommend entering Market B via a regional distributor for three reasons: 22 percent higher gross margin, half the regulatory lead time, and lower upfront capex.',
        followUpAnchorLine: 'The primary risk is distributor exclusivity, which we should cap at 12 months with volume milestones.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d3-p3',
        deferentialOrVagueHabit: 'I worked very hard and stayed late every night.',
        executiveReframe: 'Facing a 48-hour board turnaround, I cut low-value appendix charts, aligned the partner on three core hypotheses early, and delivered an error-free model four hours ahead of review.',
        followUpAnchorLine: 'Scoping ruthlessly saved 10 hours of wasted analysis.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d3-p4',
        deferentialOrVagueHabit: 'I am not sure how to calculate that number.',
        executiveReframe: 'Let me structure the estimate in three clean drivers — addressable households, annual purchase frequency, and average basket size — and sense-check each assumption aloud.',
        followUpAnchorLine: 'Does that breakdown align with how you think about this segment?',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'c7-d4',
    moduleId: 'c7',
    orderIndex: 4,
    dossierTitle: 'UK NHS Values Panel, STARR & Governance',
    workplaceScope: 'Patient safety, Duty of Candour, audit QI cycles, ABCDE & SBAR escalation.',
    linkedModules: ['C1', 'C4', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d4-p1',
        deferentialOrVagueHabit: 'Usually I would always respect patient dignity and report incidents.',
        executiveReframe: 'Last October on Acute Medicine, I noticed an unsigned anticoagulation chart before handover; I paused dispensing, verified the dose with the registrar, logged a Datix learning report, and updated our ward huddle checklist.',
        followUpAnchorLine: 'Reflecting afterwards, embedding that 10-second check prevented repeat omissions across three subsequent shifts.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d4-p2',
        deferentialOrVagueHabit: 'I would start treating the breathless patient straight away.',
        executiveReframe: 'I would assess the patient systematically using ABCDE while calling early for senior support, administering high-flow oxygen if hypoxic, and handing over crisply via SBAR.',
        followUpAnchorLine: 'Simultaneously, I would keep the patient and family calmly informed of each step.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d4-p3',
        deferentialOrVagueHabit: 'Respected Panel, I humbly wish to serve the NHS.',
        executiveReframe: 'Thank you for welcoming me today. What draws me specifically to this Trust is its integrated frailty pathway and QI culture, where my discharge-audit work directly aligns.',
        followUpAnchorLine: 'I would love to contribute to reducing preventable 30-day readmissions on your medical wards.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d4-p4',
        deferentialOrVagueHabit: 'A mistake happened with the discharge summary.',
        executiveReframe: 'I omitted a stopped diuretic on a discharge letter during a busy on-call; under Duty of Candour, I telephoned both the GP and patient the same afternoon, issued a corrected summary, and adopted a two-step reconciliation check.',
        followUpAnchorLine: 'Owning the miss openly preserved patient safety and strengthened trust with the family.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d5',
    moduleId: 'c7',
    orderIndex: 5,
    dossierTitle: 'Remote Async Standups & Written BLUF Updates',
    workplaceScope: 'Distributed engineering/ops standups, Slack threads & Loom async briefs.',
    linkedModules: ['C3', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d5-p1',
        deferentialOrVagueHabit: 'Yesterday I checked Slack, attended two calls, and worked on tickets.',
        executiveReframe: 'Status Green on billing webhooks (PR in review, merging by 16:00 PKT). One risk: staging SSL renewal expires tomorrow — I tagged DevOps to renew before our EU demo.',
        followUpAnchorLine: 'No other blockers on my side; happy to sync async in #release-ops.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d5-p2',
        deferentialOrVagueHabit: 'Hi, are you free? Just wanted to ask a small thing.',
        executiveReframe: 'Quick async decision needed by 14:00 GMT: should we enable rate-limiting at 100 or 250 req/min for Beta? I recommend 250 based on yesterday’s peak logs; reply 👍 if aligned.',
        followUpAnchorLine: 'If no objections by 14:00 GMT, I will ship 250 with a live dashboard alert.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d5-p3',
        deferentialOrVagueHabit: 'Sorry to disturb you across time zones.',
        executiveReframe: 'Sharing a 2-minute async summary ahead of your morning so you can review on your own schedule without adding a meeting.',
        followUpAnchorLine: 'Three action owners and target dates sit at the top of the doc.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d5-p4',
        deferentialOrVagueHabit: 'I am still looking into it and will update soon.',
        executiveReframe: 'Root cause narrowed to two hypotheses (timeout config vs. upstream throttling); I will complete load reproduction and post a clear ETA by 17:00 UTC.',
        followUpAnchorLine: 'If upstream throttling is confirmed, we already have a retry-backoff patch ready.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'c7-d6',
    moduleId: 'c7',
    orderIndex: 6,
    dossierTitle: 'Early Blocker & Production Incident Escalation',
    workplaceScope: 'High-stakes risk flagging, mitigation options & calm incident command.',
    linkedModules: ['C4', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d6-p1',
        deferentialOrVagueHabit: 'Everything is fine, I will somehow manage by Friday.',
        executiveReframe: 'Flagging a 2-day slip risk early: third-party KYC sandbox downtime blocked integration tests today. We can either ship behind a feature flag Friday or move full launch to Tuesday.',
        followUpAnchorLine: 'I recommend shipping behind the feature flag so core QA stays on schedule.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d6-p2',
        deferentialOrVagueHabit: 'It got delayed because QA did not test on time.',
        executiveReframe: 'Integration testing started 24 hours late because our API contract changed mid-sprint; going forward I proposed locking schema freezes 48 hours before QA handoff.',
        followUpAnchorLine: 'Both engineering and QA signed off on the new freeze checkpoint.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d6-p3',
        deferentialOrVagueHabit: 'We have a big crisis and nobody knows what to do.',
        executiveReframe: 'Current impact: 8 percent of checkout requests are failing since 11:05 UTC. I initiated rollback to build 4.18, assigned Ali to customer comms, and will post the next update in 15 minutes.',
        followUpAnchorLine: 'Customer impact should clear once rollback completes in ~4 minutes.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d6-p4',
        deferentialOrVagueHabit: 'Maybe we should think about asking the VP.',
        executiveReframe: 'This exceeds team risk tolerance, so I recommend escalating to the VP today with a one-page options brief and our preferred mitigation.',
        followUpAnchorLine: 'I have drafted the three-bullet summary ready for your quick review.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d7',
    moduleId: 'c7',
    orderIndex: 7,
    dossierTitle: 'Stakeholder Pushback & Scope Creep Negotiation',
    workplaceScope: 'Saying no constructively, protecting team velocity & renegotiating deadlines.',
    linkedModules: ['C2', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d7-p1',
        deferentialOrVagueHabit: 'Okay Sir, I will add those five extra pages by tomorrow too.',
        executiveReframe: 'I want to make sure the core release ships cleanly. Adding those five screens takes three engineering days, which would move the security audit to next week — which trade-off would you like us to take?',
        followUpAnchorLine: 'Alternatively, we can ship screen one tomorrow and batch the remaining four into Sprint 14.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d7-p2',
        deferentialOrVagueHabit: 'No, that is impossible and unreasonable.',
        executiveReframe: 'To hit Friday’s demo safely, we need to trim scope to the core checkout flow; adding bulk imports now risks breaking stability right before the client walkthrough.',
        followUpAnchorLine: 'Would a clean core demo Friday plus bulk import next Wednesday meet the client’s milestone?',
        speakerGender: 'female',
      },
      {
        id: 'c7-d7-p3',
        deferentialOrVagueHabit: 'I do not think your idea is right.',
        executiveReframe: 'I appreciate the speed advantage of that approach; my concern is maintainability once regional tax rules expand in Q3. Could we compare both options against a 6-month maintenance estimate?',
        followUpAnchorLine: 'Happy to go with whichever option holds up better after that 10-minute check.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d7-p4',
        deferentialOrVagueHabit: 'Sorry to push back, I am just a junior engineer.',
        executiveReframe: 'Sharing a data point from the error logs before we lock this design: 34 percent of mobile users run on 3G networks, so a 4 MB bundle would double bounce rates.',
        followUpAnchorLine: 'Lazy-loading charts cuts initial payload to 420 KB with minimal extra build time.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'c7-d8',
    moduleId: 'c7',
    orderIndex: 8,
    dossierTitle: 'Performance Reviews, Feedback & Promotion Cases',
    workplaceScope: 'Self-advocacy without arrogance, receiving critique & quarterly 1-on-1s.',
    linkedModules: ['C1', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d8-p1',
        deferentialOrVagueHabit: 'I just did my assigned tasks and tried to help everyone.',
        executiveReframe: 'Over the past two quarters, I owned three cross-team launches end-to-end, mentored two new hires, and reduced support escalations by 28 percent — I would love to align on the remaining milestones for Senior level.',
        followUpAnchorLine: 'Which one high-visibility scope area should I focus on next quarter to close the gap?',
        speakerGender: 'female',
      },
      {
        id: 'c7-d8-p2',
        deferentialOrVagueHabit: 'I was only late because nobody replied to my message.',
        executiveReframe: 'Thank you for flagging that — I waited too long for an async reply instead of escalating after 24 hours. Next sprint I will set explicit response deadlines and follow up proactively.',
        followUpAnchorLine: 'Let us check back in two weeks to make sure my escalation cadence feels sharper.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d8-p3',
        deferentialOrVagueHabit: 'Can you please consider promoting me whenever you feel like it?',
        executiveReframe: 'I am aiming for Tech Lead scope over the next two quarters; could we review the competency rubric together today and pick two measurable deliverables that demonstrate readiness?',
        followUpAnchorLine: 'I will track progress monthly in our 1-on-1 doc so feedback stays concrete.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d8-p4',
        deferentialOrVagueHabit: 'I have no questions for you today.',
        executiveReframe: 'Two focused questions for our 1-on-1: first, how did my architecture brief land with leadership yesterday; second, where can I take pressure off your plate this month?',
        followUpAnchorLine: 'That keeps my priorities locked directly onto team goals.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d9',
    moduleId: 'c7',
    orderIndex: 9,
    dossierTitle: 'Compensation & Offer Negotiation Frames',
    workplaceScope: 'Recruiter salary ranges, counter-anchoring, equity/bonus levers & deadlines.',
    linkedModules: ['C3', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d9-p1',
        deferentialOrVagueHabit: 'Whatever package your company offers is completely fine with me.',
        executiveReframe: 'I am focused first on strong mutual role fit; for this scope and my production track record, I am targeting roles in the $105,000 to $115,000 total cash band — how does that align with your budget?',
        followUpAnchorLine: 'I am happy to review full total compensation including bonus, equity, and learning stipends.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d9-p2',
        deferentialOrVagueHabit: 'Sorry to ask, could you maybe add $2,000 if possible?',
        executiveReframe: 'Thank you — I am genuinely excited to join the team. Given the senior migration scope we discussed and benchmark data for this band, $108,000 base would make this an immediate yes for me. How close can we get?',
        followUpAnchorLine: 'If base pay is strictly capped, I am open to bridging the gap through a sign-on bonus or 6-month review.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d9-p3',
        deferentialOrVagueHabit: 'I have to answer right now or I will lose the offer.',
        executiveReframe: 'Thank you for sharing the written details today — I am very enthusiastic about the role and would appreciate 48 hours to review the full package carefully with my family before confirming on Thursday.',
        followUpAnchorLine: 'Is Thursday at 15:00 GMT good for a brief wrap-up call?',
        speakerGender: 'male',
      },
      {
        id: 'c7-d9-p4',
        deferentialOrVagueHabit: 'My current salary is very low so I will take anything higher.',
        executiveReframe: 'Rather than anchoring on local legacy pay, I evaluate offers on the market value of the scope I will deliver for your global team.',
        followUpAnchorLine: 'Happy to discuss the specific impact goals you expect in the first six months.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'c7-d10',
    moduleId: 'c7',
    orderIndex: 10,
    dossierTitle: 'Chevening, Fulbright & Graduate Research Defense',
    workplaceScope: 'Study-to-impact coherence, grassroots leadership & Socratic counter-arguments.',
    linkedModules: ['C1', 'C4'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d10-p1',
        deferentialOrVagueHabit: 'I want to study in the UK because it has prestigious universities and I want to serve my country.',
        executiveReframe: 'My policy work with 18 rural clinics exposed a cold-chain logistics gap; the Health Economics module at UCL equips me directly to build a provincial procurement framework upon returning to Pakistan.',
        followUpAnchorLine: 'Within three years post-graduation, I plan to pilot that framework across two public districts.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d10-p2',
        deferentialOrVagueHabit: 'My thesis has no weaknesses because all literature supports it.',
        executiveReframe: 'That is a fair challenge — the primary counter-argument is rural broadband latency; my methodology controls for offline syncing and benchmarks cost-per-patient against existing SMS workflows.',
        followUpAnchorLine: 'Testing that exact failure mode is why I want to collaborate with Dr. Shah’s lab.',
        speakerGender: 'male',
      },
      {
        id: 'c7-d10-p3',
        deferentialOrVagueHabit: 'I led a university society and organized many events.',
        executiveReframe: 'When local student attendance fell 40 percent, I partnered with three regional hospitals to redesign our mentoring clinic, engaging 140 undergraduates and placing 28 into rural health placements.',
        followUpAnchorLine: 'Sustaining that network after my graduation proved the model did not depend solely on me.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d10-p4',
        deferentialOrVagueHabit: 'Please let me recite my scholarship essay from memory.',
        executiveReframe: 'Let me share one concrete moment that crystallised this goal: sitting with district nurses tracking vaccine stock on paper ledgers inspired my prototype.',
        followUpAnchorLine: 'Happy to expand on either the technical pilot or the policy partnership.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d11',
    moduleId: 'c7',
    orderIndex: 11,
    dossierTitle: 'Customer & Executive Escalation De-Escalation',
    workplaceScope: 'Calm ownership under client frustration, SLA recovery & transparent ETAs.',
    linkedModules: ['C4', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d11-p1',
        deferentialOrVagueHabit: 'Please calm down, it is not our fault, it was AWS.',
        executiveReframe: 'I hear how disruptive this downtime is ahead of your payroll run. Regardless of upstream cause, we own your recovery: our failover cluster is live now, and I will stay on this thread until your batch clears.',
        followUpAnchorLine: 'You will receive a written root-cause summary with preventive safeguards by 18:00 GMT.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d11-p2',
        deferentialOrVagueHabit: 'We will fix it as soon as possible, kindly wait.',
        executiveReframe: 'Engineering has isolated the failed webhook parser; our concrete ETA for the patch is 15:30 UTC, and in the meantime we can run a manual CSV import for your priority batch right now.',
        followUpAnchorLine: 'Would you like me to trigger the manual import immediately?',
        speakerGender: 'male',
      },
      {
        id: 'c7-d11-p3',
        deferentialOrVagueHabit: 'You never told us you needed that feature.',
        executiveReframe: 'It looks like our initial scoping brief did not capture multi-currency invoicing; let us map the minimum version you need for Q2 launch and confirm timeline together today.',
        followUpAnchorLine: 'Getting aligned cleanly now prevents further rework.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d11-p4',
        deferentialOrVagueHabit: 'I am extremely sorry a thousand times, Sir.',
        executiveReframe: 'We missed our delivery commitment on Tuesday, and I take responsibility for the late heads-up. Here are the two steps already underway to get us back on track by Thursday.',
        followUpAnchorLine: 'I have added a mid-week checkpoint so you never face a late surprise again.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'c7-d12',
    moduleId: 'c7',
    orderIndex: 12,
    dossierTitle: 'Cross-Cultural Flat-Hierarchy Openers & Closers',
    workplaceScope: 'Interview openings, high-signal questions to ask panels & warm post-loop sign-offs.',
    linkedModules: ['C1', 'C3', 'C6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'c7-d12-p1',
        deferentialOrVagueHabit: 'Good evening Respected Sir, thank you for blessing me with this call.',
        executiveReframe: 'Hi Alex, great to meet you — thanks for making time today. I have been looking forward to learning more about your platform reliability priorities.',
        followUpAnchorLine: 'Shall I start with a quick 60-second overview of my recent work?',
        speakerGender: 'male',
      },
      {
        id: 'c7-d12-p2',
        deferentialOrVagueHabit: 'No Sir, I have no questions, everything is clear.',
        executiveReframe: 'Two questions I would love your perspective on: what separates someone who meets expectations from someone who truly excels in the first six months, and what is the toughest trade-off the team faces this quarter?',
        followUpAnchorLine: 'Your answer helps me picture exactly where I can add value fastest.',
        speakerGender: 'female',
      },
      {
        id: 'c7-d12-p3',
        deferentialOrVagueHabit: 'Did I pass the interview, Sir?',
        executiveReframe: 'Thank you for the thoughtful conversation today — hearing about the real-time analytics roadmap made me even more excited about the role. What are the next steps and rough timeline from here?',
        followUpAnchorLine: 'Enjoy the rest of your afternoon!',
        speakerGender: 'male',
      },
      {
        id: 'c7-d12-p4',
        deferentialOrVagueHabit: 'Please forgive my English if I made any mistakes.',
        executiveReframe: 'Let me pause there to make sure I addressed the core of your question — would you like me to go deeper on the implementation metrics or the stakeholder alignment?',
        followUpAnchorLine: 'Always confident, clear, and zero self-deprecating apologies.',
        speakerGender: 'female',
      },
    ],
  },
];

const C7_PHRASEBOOK_DOSSIERS: CareerPhrasebookDossierSlot[] =
  buildAuthoredCareerPhrasebookDossiers(C7_BASE_PHRASEBOOK_DOSSIERS);

export const CAREER_AUTHORED_PHRASEBOOK_DOSSIERS: readonly CareerPhrasebookDossierSlot[] =
  C7_PHRASEBOOK_DOSSIERS;

/* ============================================================================
 * C8 — 6 Capstone Spaced Recall & Hiring Loop Arena Modes (Wave CAR-5 Live)
 * ========================================================================== */

const C8_ARENA_SLOTS: CareerArenaLoopSlot[] = [
  {
    id: 'c8-m1',
    moduleId: 'c8',
    orderIndex: 1,
    title: 'Spaced Career Error-Genome Vault (1d -> 3d -> 7d -> 14d)',
    mode: 'spaced_recall_vault',
    durationMin: 10,
    trackScopeLabel: 'All 5 Career Tracks',
    summary:
      'Drill missed EG-CAR-01..12 habits on an expanding 1d -> 3d -> 7d -> 14d spaced schedule until Strong-Hire instincts lock in.',
    contentStatus: 'authored',
  },
  {
    id: 'c8-m2',
    moduleId: 'c8',
    orderIndex: 2,
    title: 'Full 45-Minute Hiring Loop Simulation — Form A',
    mode: 'full_loop_form_a',
    durationMin: 45,
    trackScopeLabel: 'All 5 Career Tracks Switched',
    summary:
      'Complete 4-round hiring loop: 75s Pitch, Behavioral STAR + 3-Layer Probes, Technical/Case Trade-Offs, and Workplace BLUF/Offer scored on BARS 1–5.',
    contentStatus: 'authored',
  },
  {
    id: 'c8-m3',
    moduleId: 'c8',
    orderIndex: 3,
    title: 'Full 45-Minute Hiring Loop Simulation — Form B (Zero-Overlap Retake)',
    mode: 'full_loop_form_b',
    durationMin: 45,
    trackScopeLabel: 'All 5 Career Tracks Switched',
    summary:
      'Completely distinct second 45-minute hiring loop bank with fresh probing scenarios and Early-vs-Late Cognitive Stamina telemetry.',
    contentStatus: 'authored',
  },
  {
    id: 'c8-m4',
    moduleId: 'c8',
    orderIndex: 4,
    title: 'HireVue 30s -> 90s Cold-Camera AVI Blitz (3 Consecutive Questions)',
    mode: 'async_cold_camera_blitz',
    durationMin: 12,
    trackScopeLabel: 'All 5 Career Tracks',
    summary:
      'Strict 30-second scratchpad prep into 90-second camera recording with 15s Answer-First lead checks and 125–155 WPM pacing telemetry.',
    contentStatus: 'authored',
  },
  {
    id: 'c8-m5',
    moduleId: 'c8',
    orderIndex: 5,
    title: 'McKinsey PEI / Bar-Raiser Single-Story Deep Grill',
    mode: 'pei_single_story_grill',
    durationMin: 15,
    trackScopeLabel: 'All 5 Career Tracks Switched',
    summary:
      'Defend ONE story from your 6-Story Matrix across 4 escalating skeptical interviewer probes testing ownership, alternatives, and honest reflection.',
    contentStatus: 'authored',
  },
  {
    id: 'c8-m6',
    moduleId: 'c8',
    orderIndex: 6,
    title: 'Workplace Standup, Escalation & Salary Offer Negotiation Gauntlet',
    mode: 'workplace_offer_gauntlet',
    durationMin: 20,
    trackScopeLabel: 'All 5 Career Tracks Switched',
    summary:
      'Execute a 75s BLUF standup, push back on mid-sprint scope creep, and counter-anchor a lowball job offer without apologizing or folding.',
    contentStatus: 'authored',
  },
];

/* ============================================================================
 * Complete 8-Module C1–C8 Catalog (40 Skill Lessons + 12 Dossiers + 6 Modes)
 * ========================================================================== */

export const CAREER_MODULE_CATALOG: readonly CareerModuleCatalog[] = [
  {
    id: 'c1',
    orderIndex: 1,
    code: 'C1',
    stageNumber: 1,
    title: 'Hiring Bars, 75-Second Pitch & 6-Story Matrix Foundation',
    subtitle:
      'BARS .42 vs .19, Amazon Bar-Raiser, McKinsey PEI, NHS 0–3, flat-hierarchy parity & personal story vault',
    stageFocus: 'hiring_bar_foundation',
    trackScope: 'shared',
    deliveryWave: 1,
    lessons: C1_LESSONS,
  },
  {
    id: 'c2',
    orderIndex: 2,
    code: 'C2',
    stageNumber: 2,
    title: 'Behavioral Evidence Engine — STAR/SCORE & Individual Agency',
    subtitle:
      '20/60/20 pacing, "I" vs "We" ownership surgery, quantified deltas, honest failure & conflict',
    stageFocus: 'behavioral_star_score',
    trackScope: 'track_switched',
    deliveryWave: 2,
    lessons: C2_LESSONS,
  },
  {
    id: 'c3',
    orderIndex: 3,
    code: 'C3',
    stageNumber: 3,
    title: 'Cold-Camera Async Video (HireVue AVI) & Prosody Calibration',
    subtitle:
      '30s 3-bullet prep, 15s Answer-First lead, 125–155 WPM intelligibility & blind committee calibration',
    stageFocus: 'async_cold_camera',
    trackScope: 'shared',
    deliveryWave: 2,
    lessons: C3_LESSONS,
  },
  {
    id: 'c4',
    orderIndex: 4,
    code: 'C4',
    stageNumber: 4,
    title: 'Live Skeptical Panel Probing, NHS Values & 2-Up Co-Op Loops',
    subtitle:
      '3-layer Bar-Raiser follow-ups, McKinsey 10m PEI grilling, NHS STARR/SBAR & Chevening Socratic defense',
    stageFocus: 'live_panel_probing',
    trackScope: 'track_switched',
    deliveryWave: 3,
    lessons: C4_LESSONS,
  },
  {
    id: 'c5',
    orderIndex: 5,
    code: 'C5',
    stageNumber: 5,
    title: 'Technical, Product & Case Trade-Off Verbalization',
    subtitle:
      'Clarifying ambiguous scope, thinking aloud on trade-offs, non-specialist executive translation & 10x failure modes',
    stageFocus: 'technical_case_verbalization',
    trackScope: 'track_switched',
    deliveryWave: 4,
    lessons: C5_LESSONS,
  },
  {
    id: 'c6',
    orderIndex: 6,
    code: 'C6',
    stageNumber: 6,
    title: 'Global Remote Workplace, BLUF Standups & Offer Negotiation',
    subtitle:
      '75s BLUF standups, Minto Pyramid async updates, scope pushback, critical feedback & salary counter-anchoring',
    stageFocus: 'workplace_bluf_negotiation',
    trackScope: 'shared',
    deliveryWave: 4,
    lessons: C6_LESSONS,
  },
  {
    id: 'c7',
    orderIndex: 7,
    code: 'C7',
    stageNumber: 7,
    title: 'Executive Role Phrasebook & Deferential-to-Peer Vault',
    subtitle:
      '12 role-focused executive reframing dossiers with playable audio models & follow-up anchors',
    stageFocus: 'executive_phrasebook',
    trackScope: 'shared',
    deliveryWave: 5,
    phrasebookDossiers: C7_PHRASEBOOK_DOSSIERS,
  },
  {
    id: 'c8',
    orderIndex: 8,
    code: 'C8',
    stageNumber: 8,
    title: 'Spaced Career Error Vault & Full 45-Minute Hiring Loop Arena',
    subtitle:
      '1d–14d EG-CAR spaced recall vault, zero-overlap Form A/B 45m loops, HireVue blitz & PEI deep grill',
    stageFocus: 'hiring_loop_arena',
    trackScope: 'track_switched',
    deliveryWave: 5,
    arenaSlots: C8_ARENA_SLOTS,
  },
];

/* ============================================================================
 * Authored 5-Stage Career Mastery Lessons: C1-L1 .. C1-L4 (Wave CAR-1)
 * ========================================================================== */

export const CAREER_AUTHORED_LESSONS_BY_ID: Record<
  string,
  CareerAuthoredLessonEntry
> = {
  'c1-l1': {
    slot: C1_LESSONS[0]!,
    content: {
      hiringBriefing: {
        hiringContextLabel: 'Structured Global Hiring Rubrics (I-O Psychology)',
        frameworkLabel: 'BARS 1.0–5.0 · Amazon Bar-Raiser · McKinsey PEI · UK NHS 0–3',
        timeBudgetLabel: '35 min interactive briefing + hiring-committee simulator',
        targetDimensions: [
          'Structured Evidence (r = .42 vs .19)',
          'Non-Compensatory Veto Floors',
          'Individual Ownership Signal',
        ],
        leanNoTrap:
          'Treating a global interview like a polite social chat where strong technical credentials or warm rapport automatically override vague "we"-shielded stories and missing metrics.',
        barRaiserShift:
          'Speak directly to the structured scorecard: supply dated episodic actions using "I", state one honest before/after metric, and defend one concrete trade-off so every non-compensatory floor clears comfortably.',
        briefingAudioScript:
          'Welcome to Career Lesson 1. Industrial-organizational meta-analyses show structured behavioral interviews predict job performance at more than double the validity of unstructured chats — correlation point four two versus point one nine. That is why global employers from Amazon and McKinsey to the UK NHS score concrete behavioral evidence on Behaviorally Anchored Rating Scales with strict non-compensatory veto floors.',
        strategyMicroCheck: {
          question:
            'A candidate interviewing for a Big Tech role scores 4.5 in Executive Tone and 4.3 in Structure, yet scores 3.2 in Individual Ownership because every story uses "we" without clarifying personal decisions. What happens in the hiring debrief?',
          trapOption:
            'Hire — the 4.0 overall average comfortably compensates for a slightly lower Ownership rating.',
          shiftOption:
            'Bar-Raiser Veto (Lean No) — Ownership below the mandatory 4.0 floor triggers a non-compensatory veto because the panel lacks evidence of independent execution.',
          explanation:
            'Structured hiring committees enforce minimum floors on core competencies like Ownership and Trade-Off Rigor; charm or grammar cannot compensate for missing personal evidence.',
        },
        coreSpiralBridges: C1_LESSONS[0]!.coreSpiralBridges,
        urduBriefingGloss:
          'عالمی انٹرویوز محض خوش گپیاں نہیں بلکہ BARS (1 تا 5) اور NHS (0 تا 3) جیسے منظم اسکور کارڈز پر پرکھے جاتے ہیں۔ ہر جواب میں "ہم" کے بجائے "میں نے کیا فیصلہ کیا" اور واضح عددی نتیجہ دینا لازمی ہے، ورنہ ایک کمزور معیار پورے انٹرویو کو روک سکتا ہے۔',
      },
      pragmaticContrast: {
        title: 'From "Warm Generalities" to Verifiable Hiring-Committee Evidence',
        ioPsychologyRationale:
          'Interviewers must write evidence-backed packets for hiring committees who never met you. Unanchored claims ("I am a strong leader") cannot be transcribed into passing BARS scores.',
        deferentialTrapSpecimen: {
          label: 'Unanchored Claim + Collective Shield (BARS 2.2 · No Hire)',
          quote:
            'I am a very dedicated and hardworking team player. On our last big project, we worked closely together, faced several challenges, and made sure everything succeeded nicely.',
          whyItLosesHiringSignal:
            'Contains zero dated context, zero first-person "I" decisions, zero trade-offs, and zero quantified outcome delta.',
        },
        executiveHireModel: {
          label: 'Verifiable Bar-Raiser Evidence Packet (BARS 4.5 · Strong Hire)',
          quote:
            'In March, our checkout API was timing out for 14 percent of mobile users. On a four-person squad, I profiled the slow ledger query, proposed decoupling invoice generation into an async queue, and led the rollout — cutting p95 latency from 2.4 seconds to 310 milliseconds and lifting completion by 9 percent.',
          speakerGender: 'female',
          whyItScoresStrongHire:
            'Gives brief team context once, isolates exact personal "I" decisions, states a clean architectural trade-off, and closes with verifiable before/after metrics.',
        },
        urduContrastiveNote:
          'محض یہ کہنا کہ "میں محنتی ہوں اور ہم نے مل کر کام کیا" ہائرنگ کمیٹی کے لیے کوئی ثبوت نہیں۔ تاریخ، مسئلے کی نوعیت، اپنا ذاتی فیصلہ اور پہلے اور بعد کے اعداد و شمار بیان کریں۔',
        keyTakeawayRule:
          'If an interviewer cannot copy-paste your sentence as concrete evidence into a hiring packet, rewrite it with: Dated Context + "I" Decision + Quantified Delta.',
        verificationCheck: {
          question:
            'On the official UK NHS Values-Based 0–3 Person-Specification rubric, what distinguishes a top score of 3/3 from a 2/3?',
          options: [
            'Speaking rapidly for five straight minutes without pausing',
            'Combining a concrete past example with explicit personal reflection, patient-safety impact, and how you embedded lasting learning',
            'Reciting the six NHS Constitution values verbatim from memory',
          ],
          correctAnswer:
            'Combining a concrete past example with explicit personal reflection, patient-safety impact, and how you embedded lasting learning',
          explanation:
            'NHS 3/3 (Exceeds) rewards verified STARR evidence linking personal action directly to patient safety and lasting reflective improvement.',
        },
      },
      signalTriage: {
        title: 'Hiring-Committee Signal Classifier (Strong Hire vs. Lean-No Traps)',
        instruction:
          'Classify each candidate excerpt into the exact hiring-committee verdict signal it produces.',
        categories: [
          'Strong-Hire Signal (4.0+)',
          'Collective "We" / Vague Trap',
          'Hypothetical / Unscored Fluff',
        ],
        items: [
          {
            id: 'c1-l1-t1',
            candidateSnippet:
              '"I audited 60 delayed discharge letters, spotted missing anticoagulation stop-dates on 22 percent, and built a 3-box handover check that cut errors to 3 percent."',
            contextTag: 'NHS Clinical QI',
            correctCategory: 'Strong-Hire Signal (4.0+)',
            dimensionCode: 'Impact & Ownership',
            explanation:
              'Clear personal "I" verbs paired with honest before/after percentages (22% -> 3%).',
          },
          {
            id: 'c1-l1-t2',
            candidateSnippet:
              '"Usually when a stakeholder disagrees with me, I believe communication is key so I would always listen calmly and find a win-win solution."',
            contextTag: 'Behavioral Question',
            correctCategory: 'Hypothetical / Unscored Fluff',
            dimensionCode: 'EG-CAR-04 Drift',
            explanation:
              'Answers a past-behavior question with abstract philosophy ("usually I would") instead of a dated episode.',
          },
          {
            id: 'c1-l1-t3',
            candidateSnippet:
              '"We redesigned the entire analytics dashboard over Q2, we migrated all pipelines to dbt, and our leadership team was super impressed."',
            contextTag: 'Big Tech Loop',
            correctCategory: 'Collective "We" / Vague Trap',
            dimensionCode: 'EG-CAR-01 & 02',
            explanation:
              'Masks individual contribution behind "we" and substitutes "super impressed" for measurable impact.',
          },
          {
            id: 'c1-l1-t4',
            candidateSnippet:
              '"I chose PostgreSQL over a separate graph store to avoid operating two databases for a 5-person team, accepting slightly heavier join queries that I indexed upfront."',
            contextTag: 'System Design Probe',
            correctCategory: 'Strong-Hire Signal (4.0+)',
            dimensionCode: 'Trade-Off Rigor',
            explanation:
              'Explicitly states constraint, rejected alternative, and proactive mitigation.',
          },
        ],
      },
      committeeStudio: {
        kind: 'committee_simulator',
        title: 'Global Hiring-Committee Calibration Studio',
        instructions:
          'Evaluate all 4 structured hiring-bar cases like a seasoned Bar-Raiser (75%+ to pass Stage 4).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'c1-l1-s1',
            scenarioTitle: 'Case 1 — McKinsey 4-Pillar PEI Time Discipline',
            hiringCase:
              'You are starting a 10-minute McKinsey PEI single-story grill on Drive. How long should your initial setup (Situation + Stakes) last before stating your personal actions?',
            options: [
              'Around 3 minutes so the interviewer understands every organizational detail.',
              'Under 45 seconds (<= 20% of opener), leaving maximum room for personal decisions and the interviewer’s deep follow-up probes.',
              'Zero seconds — skip context completely and list only numbers.',
              'Read a memorized 5-minute essay uninterrupted.',
            ],
            correctAnswer:
              'Under 45 seconds (<= 20% of opener), leaving maximum room for personal decisions and the interviewer’s deep follow-up probes.',
            dimensionTag: 'McKinsey PEI Setup Cap',
            explanation:
              'McKinsey PEI interviewers intentionally interrupt to probe thoughts and micro-dialogue; tight <= 45s setup keeps focus on your personal leadership.',
          },
          {
            id: 'c1-l1-s2',
            scenarioTitle: 'Case 2 — HireVue Cold-Camera Teleprompter Penalty',
            hiringCase:
              'A candidate pastes a full 220-word script onto their screen during a 30-second HireVue prep and reads it aloud verbatim. Why does this backfire on modern screening?',
            options: [
              'Hiring reviewers actually prefer word-for-word reading over natural speech.',
              'It produces flat prosody, unnatural gaze tracking, and rapid collapse when the candidate reaches live panel follow-up probes.',
              'HireVue cameras automatically mute candidates who exceed 100 words.',
              'Only software engineers are allowed to read scripts during interviews.',
            ],
            correctAnswer:
              'It produces flat prosody, unnatural gaze tracking, and rapid collapse when the candidate reaches live panel follow-up probes.',
            dimensionTag: 'Cold-Camera Authenticity',
            explanation:
              '3-bullet scratchpad anchors preserve natural eye contact, 125–155 WPM prosody, and genuine probe agility.',
          },
          {
            id: 'c1-l1-s3',
            scenarioTitle: 'Case 3 — Turning Unquantified Ops Work Into Credible Proof',
            hiringCase:
              'You improved a chaotic hospital or startup ticketing queue, but your company did not run formal revenue analytics. Which metric phrasing earns BARS 4.0+ without inventing fake precision?',
            options: [
              '"Revenue jumped by exactly 41.83 percent globally."',
              '"Everyone thanked me because things felt way cleaner."',
              '"Weekly unresolved backlog fell from roughly 45 tickets to under 10 within six weeks, saving our 3-person ops desk about 5 hours every Friday."',
              '"I cannot measure operational work so I prefer not to mention results."',
            ],
            correctAnswer:
              '"Weekly unresolved backlog fell from roughly 45 tickets to under 10 within six weeks, saving our 3-person ops desk about 5 hours every Friday."',
            dimensionTag: 'Honest Baseline Delta',
            explanation:
              'Credible before/after volume and hours-saved estimates beat both vague praise and suspicious fabricated decimals.',
          },
          {
            id: 'c1-l1-s4',
            scenarioTitle: 'Case 4 — UK NHS 0–3 Non-Compensatory Safety Gate',
            hiringCase:
              'During a UK NHS Band 6 interview, a candidate scores 3/3 on Teamwork and 3/3 on Research, yet misses escalating an acutely deteriorating patient on the clinical governance station (1/3). What is the panel outcome?',
            options: [
              'Automatic appoint because the overall average sits above 2.3/3.',
              'Not appointable until safe ABCDE/SBAR escalation meets the essential patient-safety floor.',
              'NHS panels ignore clinical safety stations if research scores are strong.',
              'The candidate is offered the post immediately without feedback.',
            ],
            correctAnswer:
              'Not appointable until safe ABCDE/SBAR escalation meets the essential patient-safety floor.',
            dimensionTag: 'NHS Essential Safety Floor',
            explanation:
              'NHS Values-Based Recruitment enforces non-compensatory patient-safety minimums regardless of strengths elsewhere.',
          },
        ],
        spokenPitchPrompt: {
          promptTitle: '75-Second Evidence-Backed Executive Introduction',
          targetDurationSec: 75,
          scenarioPrompt:
            'Deliver a 60–75 second Present -> Past Proof -> Future Role Fit introduction tailored for a Bar-Raiser or NHS Values Panel, highlighting one personal "I" decision and one quantified outcome delta.',
          reverseQuestionContext:
            'Your panelist says: "Before we wrap up our last 5 minutes, what questions do you have for me about the role or team?"',
          modelSpokenPitch:
            'Currently I am a backend engineer owning checkout reliability for 60,000 active merchants. Last quarter, I profiled a slow ledger query, rejected a risky full rewrite, and shipped an async invoice queue that cut p95 latency from 2.4 seconds to 310 milliseconds across 40,000 daily orders. Before that, I built automated billing reconciliations at a fintech startup, and what excites me about your platform role is bringing that exact ownership discipline to your European expansion.',
          modelReverseQuestion:
            'What separates someone who meets expectations from someone who truly excels in the first 90 days, and what is the toughest reliability trade-off your team is navigating this quarter?',
        },
      },
      genomeRecall: {
        title: '90-Second Hiring-Bar Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'c1-l1-r1',
            question:
              'Which Error-Genome family captures saying "we built, we solved, we shipped" across an entire behavioral story?',
            options: [
              'EG-CAR-01 Collective "We"-Shielding of Individual Ownership',
              'EG-CAR-06 Honorific Over-Deference',
              'EG-CAR-11 Cold-Camera Lead Burying',
              'EG-CAR-12 Non-BLUF Standup',
            ],
            correctAnswer:
              'EG-CAR-01 Collective "We"-Shielding of Individual Ownership',
            errorGenomeId: 'eg_car_01_collective_we_masking',
            explanation:
              'EG-CAR-01 tracks collective pronoun shielding that prevents Bar-Raisers from crediting individual ownership.',
          },
          {
            id: 'c1-l1-r2',
            question:
              'What minimum score on the UK NHS 0–3 Person-Specification scale represents the 80% target pass bar?',
            options: ['1.2 / 3.0', '1.8 / 3.0', '2.4 / 3.0', '3.0 / 3.0 only'],
            correctAnswer: '2.4 / 3.0',
            errorGenomeId: 'eg_car_02_result_metric_amputation',
            explanation:
              'Consistent 2s and 3s averaging >= 2.4 / 3.0 (80%) with zero safety floor breaches clear competitive NHS panels.',
          },
          {
            id: 'c1-l1-r3',
            question:
              'Why do structured behavioral interviews outpredict unstructured chats in I-O psychology research (r = .42 vs .19)?',
            options: [
              'Because they test tricky brainteasers',
              'Because every candidate is rated on identical job-linked competencies using anchored behavioral evidence rather than gut impression',
              'Because structured interviews ban follow-up questions',
              'Because candidates speak for twice as long',
            ],
            correctAnswer:
              'Because every candidate is rated on identical job-linked competencies using anchored behavioral evidence rather than gut impression',
            errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
            explanation:
              'Standardized BARS rubrics and probing replace subjective rapport bias with verifiable past-behavior evidence.',
          },
        ],
      },
    },
  },

  'c1-l2': {
    slot: C1_LESSONS[1]!,
    content: {
      hiringBriefing: {
        hiringContextLabel: 'The Opening 75 Seconds — Setting Your Seniority Anchor',
        frameworkLabel: 'Present (25s) -> Past Proof (30s) -> Future Role Fit (20s)',
        timeBudgetLabel: '34 min pitch architecture + committee simulator',
        targetDimensions: [
          '75-Second Concision',
          'Answer-First Value Hook',
          'Zero Chronological Biography',
        ],
        leanNoTrap:
          'Starting "Tell me about yourself" from your birthplace, high school, or university transcript in chronological order until the interviewer mentally tunes out at minute two.',
        barRaiserShift:
          'Open in the PRESENT with your highest-signal scope and one quantified proof point (25s), anchor one relevant PAST milestone (30s), and bridge directly into WHY this exact role and team next (20s).',
        briefingAudioScript:
          'Welcome to Lesson 2. Nearly every global interview opens with "Tell me about yourself" or "Walk me through your background." This is never a request to read your CV from bottom to top. In 75 seconds, Present, Past, and Future framing anchors your seniority before Question 2 even begins.',
        strategyMicroCheck: {
          question:
            'A recruiter opens with "Walk me through your background." Which first 15 seconds builds immediate executive momentum?',
          trapOption:
            '"Sure! I grew up in Multan, finished my FSc with distinction, then studied computer science where I enjoyed coding clubs before joining my current company."',
          shiftOption:
            '"Currently I am a backend engineer owning checkout APIs for 60,000 active merchants, where I recently cut payment timeouts by 35 percent — prior to that I built clinic scheduling tools, which is why your real-time healthcare platform caught my eye."',
          explanation:
            'Starting in the Present with concrete scope and a quantified win hooks the listener inside 15 seconds.',
        },
        coreSpiralBridges: C1_LESSONS[1]!.coreSpiralBridges,
        urduBriefingGloss:
          '"Tell me about yourself" کا مطلب اپنی پیدائش یا میٹرک سے کہانی سنانا نہیں۔ صرف 75 سیکنڈ میں تین حصوں میں جواب دیں: موجودہ ذمہ داری اور ایک عددی کامیابی (Present)، ماضی کا متعلقہ تجربہ (Past)، اور اس مخصوص ادارے و عہدے میں دلچسپی (Future)۔',
      },
      pragmaticContrast: {
        title: 'Chronological CV Recitation vs. 75-Second Present–Past–Future Pitch',
        ioPsychologyRationale:
          'Cognitive anchoring happens in the first 60–90 seconds. Reciting early academic history anchors you as a student; opening with measurable current impact anchors you as a peer contributor.',
        deferentialTrapSpecimen: {
          label: 'Chronological Biography Ramble (140s · Anchors Junior)',
          quote:
            'Basically my name is Hamza, I graduated from university in 2022 with 3.7 GPA. During my final year project we made an app, then I did an internship for three months doing testing, then I joined Company X where I work on React and Node tasks assigned by my team lead.',
          whyItLosesHiringSignal:
            'Repeats resume dates verbatim, positions candidate as passive task-taker ("assigned by my team lead"), and finishes with zero business impact or role connection.',
        },
        executiveHireModel: {
          label: '75-Second Present–Past–Future Value Hook (Strong Hire)',
          quote:
            'Currently I am a full-stack engineer at PayFlow owning our merchant onboarding portal, where I simplified KYC document verification and lifted first-pass approvals from 64 to 86 percent. Before that, I rebuilt legacy clinical appointment workflows at a health-tech startup, which taught me how to balance compliance with fast UX. What excites me about your senior platform role is bringing that exact mix of reliability and user speed to your upcoming European launch.',
          speakerGender: 'male',
          whyItScoresStrongHire:
            'Hits 74 words (~32–40s core, easy to expand cleanly to 75s), leads with ownership + verified delta (64% -> 86%), and connects directly to the employer’s roadmap.',
        },
        urduContrastiveNote:
          'اپنی ڈگری اور انٹرنشپ سے شروع کرنے کے بجائے آج کے سب سے مضبوط کام اور عددی نتیجے سے آغاز کریں، تاکہ پہلے 20 سیکنڈ میں ہی آپ کا معیار واضح ہو جائے۔',
        keyTakeawayRule:
          'Present Scope + 1 Metric (25s) -> 1 Relevant Past Bridge (30s) -> Why This Exact Role Now (20s) = 75 seconds total.',
        verificationCheck: {
          question:
            'What should a Fresh Graduate with zero full-time corporate jobs lead with in the "Present" beat of their 75-second pitch?',
          options: [
            'Apologize immediately for having no full-time experience yet',
            'Lead with their highest-impact applied capstone, clinical rotation, open-source contribution, or community initiative using one measurable outcome',
            'List every university course title from Semester 1 to Semester 8',
          ],
          correctAnswer:
            'Lead with their highest-impact applied capstone, clinical rotation, open-source contribution, or community initiative using one measurable outcome',
          explanation:
            'Fresh graduates signal immediate readiness by leading with real applied output and quantified results rather than apologizing or listing courses.',
        },
      },
      signalTriage: {
        title: '75-Second Pitch Signal Classifier',
        instruction:
          'Classify each opening sentence by how strongly it anchors the hiring panel.',
        categories: [
          'Strong Present-First Hook',
          'Chronological Bloat Trap',
          'Generic Flattery / Vague Claim',
        ],
        items: [
          {
            id: 'c1-l2-t1',
            candidateSnippet:
              '"Over the past two years on Acute Medicine, I coordinated discharge summaries for a 32-bed ward and led a medication-reconciliation audit that cut prescription queries by 40 percent."',
            contextTag: 'NHS Doctor/Nurse',
            correctCategory: 'Strong Present-First Hook',
            dimensionCode: 'Present + Metric',
            explanation:
              'Immediate clinical scope (32-bed ward) paired with personal audit leadership and a 40% reduction.',
          },
          {
            id: 'c1-l2-t2',
            candidateSnippet:
              '"I have always dreamed of working for your prestigious world-leading organization because I am passionate, sincere, and hardworking."',
            contextTag: 'Global Remote / Fellowship',
            correctCategory: 'Generic Flattery / Vague Claim',
            dimensionCode: 'Zero Specificity',
            explanation:
              'Empty adjectives could be copy-pasted to any company on earth and supply zero hiring evidence.',
          },
          {
            id: 'c1-l2-t3',
            candidateSnippet:
              '"Let me start from my O-Levels in 2016, when I first discovered my interest in economics, and then go year by year through my bachelor modules."',
            contextTag: 'Consulting / Grad Panel',
            correctCategory: 'Chronological Bloat Trap',
            dimensionCode: 'EG-CAR-03 Bloat',
            explanation:
              'Consumes precious opening seconds on decade-old school history instead of current capability.',
          },
          {
            id: 'c1-l2-t4',
            candidateSnippet:
              '"Right now I lead operations analytics for a 15-person remote logistics team, where automating carrier exception alerts saved 14 staff hours weekly — and I am eager to apply that to your EMEA expansion."',
            contextTag: 'Global Remote Ops',
            correctCategory: 'Strong Present-First Hook',
            dimensionCode: 'Present -> Future',
            explanation:
              'Tight scope, quantified hours saved, and direct future-role bridge in one crisp beat.',
          },
        ],
      },
      committeeStudio: {
        kind: 'committee_simulator',
        title: '75-Second Pitch & Cold-Camera Opener Studio',
        instructions:
          'Select the highest-signal pitch strategy across all 4 interview scenarios (75%+ to pass Stage 4).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'c1-l2-s1',
            scenarioTitle: 'Case 1 — Career Switcher Framing Without Apology',
            hiringCase:
              'You are transitioning from hospital pharmacy into healthcare product management. How should you frame the "Past" beat of your 75-second pitch?',
            options: [
              '"Sorry I do not have a formal PM title yet, please give me a chance to learn."',
              '"Across three years in clinical pharmacy, I mapped prescription bottlenecks for 200+ daily patients and co-designed a digital refill tracker that cut wait times 30 percent — giving me deep user empathy for clinical workflow products."',
              '"Ignore my pharmacy background completely and talk only about online certificates."',
              '"Spend three minutes explaining every pharmacology exam I passed."',
            ],
            correctAnswer:
              '"Across three years in clinical pharmacy, I mapped prescription bottlenecks for 200+ daily patients and co-designed a digital refill tracker that cut wait times 30 percent — giving me deep user empathy for clinical workflow products."',
            dimensionTag: 'Transferable Value Bridge',
            explanation:
              'Reframes prior domain mastery as a rare product advantage backed by concrete user-impact metrics.',
          },
          {
            id: 'c1-l2-s2',
            scenarioTitle: 'Case 2 — Closing the 75-Second Pitch Cleanly',
            hiringCase:
              'You just finished your Present, Past, and Future beats at second 72. What is the crispest closing transition into the interviewer’s questions?',
            options: [
              'Keep talking about hobbies and family until the interviewer interrupts.',
              'Trail off awkwardly with "Yeah, so... um... that is pretty much everything about me."',
              'Close with a confident signpost: "That is the quick arc — happy to dive deeper into the reliability migration or any part of my background most relevant to your team."',
              'Ask immediately what the starting salary and vacation allowance are.',
            ],
            correctAnswer:
              'Close with a confident signpost: "That is the quick arc — happy to dive deeper into the reliability migration or any part of my background most relevant to your team."',
            dimensionTag: 'Executive Handoff',
            explanation:
              'A crisp conversational handoff signals composure, self-awareness, and respect for the interviewer’s agenda.',
          },
          {
            id: 'c1-l2-s3',
            scenarioTitle: 'Case 3 — Adapting to a 60-Second HireVue Intro Question',
            hiringCase:
              'An async video screen caps your intro question strictly at 60 seconds. What should you trim first?',
            options: [
              'Cut your quantified result so you can list all three past job titles.',
              'Keep Present + 1 Metric (25s) and Future Role Fit (20s), trimming Past to one 10-second bridge phrase so you finish cleanly at 55 seconds.',
              'Speak at 210 WPM to squeeze every word of a 2-minute script in.',
              'Skip why you want the role altogether.',
            ],
            correctAnswer:
              'Keep Present + 1 Metric (25s) and Future Role Fit (20s), trimming Past to one 10-second bridge phrase so you finish cleanly at 55 seconds.',
            dimensionTag: 'Cold-Camera Time Compression',
            explanation:
              'Preserving Present impact + Role Fit at steady 140 WPM beats rushing or cutting results.',
          },
          {
            id: 'c1-l2-s4',
            scenarioTitle: 'Case 4 — Tailoring the "Future" Beat for a Fellowship Panel',
            hiringCase:
              'A Chevening panel asks "Tell us about yourself." Which "Future" closing beat signals highest alignment?',
            options: [
              '"I hope to get a UK degree because UK culture is very nice."',
              '"Pursuing the MSc in Renewable Grid Policy equips me to scale my district micro-grid pilot across four off-grid towns in Balochistan within five years."',
              '"I have not decided what I will do after graduation yet."',
              '"I want to apply to ten different universities if selected."',
            ],
            correctAnswer:
              '"Pursuing the MSc in Renewable Grid Policy equips me to scale my district micro-grid pilot across four off-grid towns in Balochistan within five years."',
            dimensionTag: 'Coherent Impact Trajectory',
            explanation:
              'Links specific postgraduate training directly to a verifiable home-country impact roadmap.',
          },
        ],
        spokenPitchPrompt: {
          promptTitle: '75-Second Present -> Past -> Future Value Hook',
          targetDurationSec: 75,
          scenarioPrompt:
            'Answer "Tell me about yourself" in 60–75 seconds starting strictly in the PRESENT (zero school-history ramble), anchoring one quantified PAST milestone, and closing with WHY this exact role next.',
          reverseQuestionContext:
            'The hiring manager closes with: "We have five minutes left — what would you like to ask me?"',
          modelSpokenPitch:
            'Currently I lead merchant onboarding engineering at PayFlow, where I simplified KYC verification and lifted first-pass approvals from 64 percent to 86 percent across 12,000 monthly signups. Previously, I rebuilt clinical appointment workflows at a health-tech team, learning how to balance strict compliance with fast UX. What excites me about your senior product platform role is bringing that mix of speed and reliability to your upcoming enterprise launch.',
          modelReverseQuestion:
            'Looking ahead to the next six months, what is the biggest bottleneck on the platform roadmap, and how does the team measure success for someone stepping into this role?',
        },
      },
      genomeRecall: {
        title: '90-Second Pitch Architecture Recall',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'c1-l2-r1',
            question:
              'What is the optimal structure and target duration for answering "Tell me about yourself"?',
            options: [
              'Present -> Past -> Future in roughly 75 seconds',
              'Childhood -> School -> University -> Present in 4 minutes',
              'Hobbies -> Family -> Salary Expectations in 90 seconds',
              'Reading every CV bullet point verbatim',
            ],
            correctAnswer: 'Present -> Past -> Future in roughly 75 seconds',
            errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
            explanation:
              'Present–Past–Future delivers highest relevance and seniority anchor inside 75 seconds.',
          },
          {
            id: 'c1-l2-r2',
            question:
              'Within how many seconds should your core thesis or value hook land on a HireVue cold-camera video?',
            options: [
              'Within the first 15 seconds',
              'At minute 1:30 right before cutoff',
              'After 45 seconds of company background',
              'Timing does not matter on async screens',
            ],
            correctAnswer: 'Within the first 15 seconds',
            errorGenomeId: 'eg_car_11_cold_camera_lead_burying',
            explanation:
              'Landing your core value thesis inside 15 seconds prevents burying the lead and engages reviewers immediately.',
          },
          {
            id: 'c1-l2-r3',
            question:
              'Which Error-Genome family is triggered when a candidate spends 90 seconds reciting academic degrees before mentioning any personal project outcome?',
            options: [
              'EG-CAR-03 Chronological Backstory Bloat',
              'EG-CAR-07 Offer Folding',
              'EG-CAR-08 Passive Accountability Evasion',
              'EG-CAR-12 Non-BLUF Standup',
            ],
            correctAnswer: 'EG-CAR-03 Chronological Backstory Bloat',
            errorGenomeId: 'eg_car_03_chronological_backstory_bloat',
            explanation:
              'EG-CAR-03 targets excessive chronological setup that starves high-signal Action and Result evidence.',
          },
        ],
      },
    },
  },

  'c1-l3': {
    slot: C1_LESSONS[2]!,
    content: {
      hiringBriefing: {
        hiringContextLabel: 'Cross-Cultural Executive Pragmatics & Accent-Neutral Prosody',
        frameworkLabel: 'Flat-Hierarchy Peer Parity · Active Ownership · 125–155 WPM',
        timeBudgetLabel: '36 min pragmatic unlearning + prosody calibration',
        targetDimensions: [
          'Zero Honorific Over-Deference',
          'Direct Active Ownership',
          '125–155 WPM Comprehensibility',
        ],
        leanNoTrap:
          'Importing South Asian academic/bureaucratic politeness markers ("Respected Sir", "Sorry to disturb you", "Kindly do the needful", passive "mistakes were made") into flat global tech, consulting, or UK NHS teams.',
        barRaiserShift:
          'Keep your authentic Pakistani/South Asian accent proudly while shifting pragmatics to calm peer-level equality: address interviewers warmly by name, drop pre-apologies, own decisions in active voice, and pace delivery at 125–155 WPM.',
        briefingAudioScript:
          'Welcome to Lesson 3. In Pakistan and South Asia, saying "Respected Sir" or "Sorry to bother you" signals admirable courtesy. Yet in flat global engineering, consulting, and UK NHS panels, excessive deference accidentally signals junior dependence rather than senior ownership. Today we calibrate tone, active agency, and steady 125 to 155 word-per-minute prosody — with zero fake accent mimicry.',
        strategyMicroCheck: {
          question:
            'You are emailing a hiring manager in London to follow up after a final interview and clarify a technical detail. Which opening sets the strongest peer-level impression?',
          trapOption:
            '"Respected Sir, I humbly apologize for disturbing your precious time, kindly do the needful regarding my humble application."',
          shiftOption:
            '"Hi David, thank you again for yesterday’s discussion on platform scaling. Sharing one brief benchmark note on the caching trade-off we explored, and looking forward to next steps."',
          explanation:
            'Warm, concise peer-level register projects immediate readiness to collaborate autonomously on an international team.',
        },
        coreSpiralBridges: C1_LESSONS[2]!.coreSpiralBridges,
        urduBriefingGloss:
          'عالمی ٹیموں میں "Respected Sir" یا بار بار "Sorry to bother" کہنا انکساری کے بجائے کم تجربہ کاری کا تاثر دیتا ہے۔ اپنا اصل لہجہ اعتماد سے برقرار رکھیں، مگر اندازِ گفتگو ہم پلہ (peer-level)، واضح اور 125 تا 155 الفاظ فی منٹ کی متوازن رفتار میں رکھیں۔',
      },
      pragmaticContrast: {
        title: 'Deferential Subordination & Passive Voice vs. Flat-Hierarchy Executive Parity',
        ioPsychologyRationale:
          'Remote managers hiring across borders look for autonomous peers who flag risks cleanly without waiting for permission or hiding behind passive phrasing.',
        deferentialTrapSpecimen: {
          label: 'Honorific + Pre-Apology + Passive Evasion (Lean No)',
          quote:
            'Sorry to bother you Sir, actually the client deadline was missed last week because requirements got changed, so maybe if you allow me I could try to adjust the schedule slightly.',
          whyItLosesHiringSignal:
            'Stacks three career-limiting habits in one sentence: honorific subordination ("Sir"), apology inflation ("sorry to bother"), and passive accountability evasion ("deadline was missed").',
        },
        executiveHireModel: {
          label: 'Peer-Level Active Ownership + Solution Option (Strong Hire)',
          quote:
            'Hi Sarah, flagging an update on the client milestone: I missed Tuesday’s checkpoint after mid-sprint scope additions stretched QA. I have already isolated two low-risk deliverables we can ship Thursday, with the remaining export following Monday — does that sequence work for your stakeholder review?',
          speakerGender: 'female',
          whyItScoresStrongHire:
            'Zero deference or excuses, owns the exact miss in active voice, presents a ready mitigation, and closes with a crisp peer decision question.',
        },
        urduContrastiveNote:
          '"ڈیڈ لائن مس ہو گئی" (passive voice) کے بجائے "میں نے یہ کمی پہچان لی اور اب یہ دو عملی حل تیار ہیں" کہنا پیشہ ورانہ اعتماد اور ذمہ داری ثابت کرتا ہے۔',
        keyTakeawayRule:
          'Swap every "Respected Sir / Sorry to bother / Mistakes were made" into: Name + Active Ownership + Tested Option.',
        verificationCheck: {
          question:
            'Which prosody habit most improves international interviewer comprehension across Zoom and HireVue?',
          options: [
            'Imitating a theatrical American or British accent at 185 WPM',
            'Keeping your natural accent at 125–155 WPM while stressing key numbers/verbs and pausing 0.5 seconds between clauses',
            'Speaking in an unvaried flat whisper so nothing sounds emotional',
          ],
          correctAnswer:
            'Keeping your natural accent at 125–155 WPM while stressing key numbers/verbs and pausing 0.5 seconds between clauses',
          explanation:
            'Comprehensibility research confirms pacing, stress placement, and crisp pausing drive listener clarity — never accent erasure.',
        },
      },
      signalTriage: {
        title: 'Deferential Trap vs. Executive Parity Triage',
        instruction:
          'Classify each workplace or interview line into the exact pragmatic category.',
        categories: [
          'Executive Peer Parity',
          'Honorific / Apology Inflation',
          'Passive Accountability Evasion',
        ],
        items: [
          {
            id: 'c1-l3-t1',
            candidateSnippet:
              '"Sorry to waste your time, Sir, I just had one tiny silly question about the onboarding architecture."',
            contextTag: 'Remote Team Call',
            correctCategory: 'Honorific / Apology Inflation',
            dimensionCode: 'EG-CAR-06 Deference',
            explanation:
              'Self-belittling ("tiny silly question", "sorry to waste your time") undercuts your technical credibility.',
          },
          {
            id: 'c1-l3-t2',
            candidateSnippet:
              '"Unfortunately, testing errors were made and the release got delayed before anyone noticed."',
            contextTag: 'Failure Probe',
            correctCategory: 'Passive Accountability Evasion',
            dimensionCode: 'EG-CAR-08 Evasion',
            explanation:
              'Passive phrasing ("errors were made", "got delayed") erases who owned verification.',
          },
          {
            id: 'c1-l3-t3',
            candidateSnippet:
              '"I misjudged the data-cleanup effort by two days; I flagged the slip on Wednesday, automated the parser, and shipped the validated report Friday."',
            contextTag: 'Failure Probe',
            correctCategory: 'Executive Peer Parity',
            dimensionCode: 'Active Ownership',
            explanation:
              'Direct "I misjudged", early transparency, and swift recovery earn high Earn-Trust marks.',
          },
          {
            id: 'c1-l3-t4',
            candidateSnippet:
              '"Quick question on the Q3 API spec: should we prioritize sub-200ms reads or strict transactional consistency for partner webhooks?"',
            contextTag: 'Remote Team Call',
            correctCategory: 'Executive Peer Parity',
            dimensionCode: 'Direct Peer Inquiry',
            explanation:
              'Concise, respectful, and immediately frames a high-value trade-off without apology.',
          },
        ],
      },
      committeeStudio: {
        kind: 'committee_simulator',
        title: 'Flat-Hierarchy Pragmatics & Prosody Simulator',
        instructions:
          'Choose the executive Strong-Hire phrasing in all 4 realistic global workplace & panel moments (75%+ to pass Stage 4).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'c1-l3-s1',
            scenarioTitle: 'Case 1 — Addressing a Senior UK Panelist Warmly',
            hiringCase:
              'The interview invite says: "Your interviewers are Dr. Claire Bennett (Clinical Lead) and Tom Hughes (Service Manager)." Tom introduces himself saying, "Hi, I’m Tom — great to meet you!" How do you reply?',
            options: [
              '"Good afternoon Respected Sir Tom and Madam Claire, I am honored to sit before you."',
              '"Hi Tom, Hi Dr. Bennett — great to meet you both, thanks for making time today."',
              '"Sorry for taking your busy clinical time today."',
              '"Hello Sir, please start asking your questions."',
            ],
            correctAnswer:
              '"Hi Tom, Hi Dr. Bennett — great to meet you both, thanks for making time today."',
            dimensionTag: 'Matched Peer Formality',
            explanation:
              'Mirrors the exact level of formality offered (first name for Tom, respectful title for Dr. Bennett until invited otherwise) with zero over-deference.',
          },
          {
            id: 'c1-l3-s2',
            scenarioTitle: 'Case 2 — Recovering Smoothly From a 2-Second Blank',
            hiringCase:
              'Midway through answering a tough follow-up on a live call, you momentarily forget an exact figure and feel yourself speeding up nervously. What preserves Executive Prosody best?',
            options: [
              'Say "Sorry, sorry, my English is bad today" and rush at 200 WPM.',
              'Take a calm 1-second silent pause, breathe, and say: "Let me give you the verified ballpark rather than guess — it was roughly 30 percent across 1,200 weekly tickets."',
              'Invent a hyper-specific fake decimal like 33.78 percent.',
              'Stop speaking for 8 seconds in panicked silence.',
            ],
            correctAnswer:
              'Take a calm 1-second silent pause, breathe, and say: "Let me give you the verified ballpark rather than guess — it was roughly 30 percent across 1,200 weekly tickets."',
            dimensionTag: 'Composure & Pacing',
            explanation:
              'A deliberate 1-second pause plus transparent ballpark precision radiates executive maturity.',
          },
          {
            id: 'c1-l3-s3',
            scenarioTitle: 'Case 3 — Replacing Passive Blame on a Missed Sprint Goal',
            hiringCase:
              'An interviewer probes: "Why did that feature miss its original launch date?" Which phrasing avoids EG-CAR-08 passive evasion?',
            options: [
              '"The deadline was missed because dependencies were not delivered on time."',
              '"Mistakes were made by the vendor team during handoff."',
              '"I underestimated the third-party authentication dependency by four days; once I spotted the slip on Day 3, I escalated early, built a mock adapter for QA, and updated our kick-off checklist to verify external credentials in Week 1."',
              '"Honestly it was nobody’s fault, software always takes longer."',
            ],
            correctAnswer:
              '"I underestimated the third-party authentication dependency by four days; once I spotted the slip on Day 3, I escalated early, built a mock adapter for QA, and updated our kick-off checklist to verify external credentials in Week 1."',
            dimensionTag: 'Active Accountability',
            explanation:
              'Owns the estimation gap cleanly without throwing partners under the bus and proves durable process learning.',
          },
          {
            id: 'c1-l3-s4',
            scenarioTitle: 'Case 4 — Challenging a Senior Colleague Diplomatically',
            hiringCase:
              'During a remote design review, a Staff Engineer proposes dropping input validation to ship two days faster. How do you push back in flat-hierarchy peer register?',
            options: [
              '"Okay Sir, whatever you say is always best."',
              '"That is reckless and completely wrong."',
              '"I see the urgency of hitting Friday’s launch; looking at last quarter’s incident log, unvalidated payloads caused two P1 outages. Could we ship a lightweight 30-minute schema validator now so we keep Friday’s date without reopening that risk?"',
              '"Sorry to interrupt, maybe later if you have time we could possibly look at validation?"',
            ],
            correctAnswer:
              '"I see the urgency of hitting Friday’s launch; looking at last quarter’s incident log, unvalidated payloads caused two P1 outages. Could we ship a lightweight 30-minute schema validator now so we keep Friday’s date without reopening that risk?"',
            dimensionTag: 'Acknowledge -> Data -> Option',
            explanation:
              'Validates the deadline goal, cites objective incident data, and offers a practical low-cost solution.',
          },
        ],
        spokenPitchPrompt: {
          promptTitle: 'Peer-Level Executive Opener & Active Accountability Pitch',
          targetDurationSec: 75,
          scenarioPrompt:
            'Deliver a calm 60–75s flat-hierarchy introduction (zero "Respected Sir" or apologies, 125–155 WPM) highlighting one active-voice milestone you personally owned and how it fits your next global team.',
          reverseQuestionContext:
            'Ask one flat-hierarchy, peer-level closing question probing team feedback, escalation, or cross-functional decision culture.',
          modelSpokenPitch:
            'Currently I coordinate remote operations analytics for a 15-person distributed logistics team, where I audited recurring carrier failures and automated exception alerts — cutting weekly unresolved escalations from 45 tickets to 8 and saving 14 hours every week. Earlier, I redesigned onboarding runbooks after catching a handoff gap myself. What draws me to your EMEA operations role is contributing that direct ownership and proactive escalation discipline to your cross-functional launch squads.',
          modelReverseQuestion:
            'How does the team handle cross-functional disagreements or postmortem feedback when two squads have competing delivery priorities?',
        },
      },
      genomeRecall: {
        title: '90-Second Executive Pragmatics Recall',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'c1-l3-r1',
            question:
              'What is the optimal spoken pacing window for maximum global intelligibility on video interviews?',
            options: [
              '125–155 words per minute with brief pauses at clause boundaries',
              '185–220 words per minute with zero pauses',
              '75–95 words per minute',
              'Speed has zero impact on comprehension',
            ],
            correctAnswer:
              '125–155 words per minute with brief pauses at clause boundaries',
            errorGenomeId: 'eg_car_10_burst_freeze_rate_dysfluency',
            explanation:
              '125–155 WPM paired with clear stress on numbers/verbs maximizes comprehensibility regardless of regional accent.',
          },
          {
            id: 'c1-l3-r2',
            question:
              'Which Error-Genome family captures opening a global panel with "Respected Sir" or "Sorry to bother you"?',
            options: [
              'EG-CAR-06 Honorific Over-Deference & Apology Inflation',
              'EG-CAR-02 Result Metric Amputation',
              'EG-CAR-04 Hypothetical Generalization Drift',
              'EG-CAR-11 Cold-Camera Lead Burying',
            ],
            correctAnswer:
              'EG-CAR-06 Honorific Over-Deference & Apology Inflation',
            errorGenomeId: 'eg_car_06_honorific_apology_overdeference',
            explanation:
              'EG-CAR-06 addresses deference habits that signal junior subordination on flat global teams.',
          },
          {
            id: 'c1-l3-r3',
            question:
              'How should you reframe "Mistakes were made and the deadline was missed" when probed on a past setback?',
            options: [
              'Use active first-person ownership ("I missed X because Y"), detail fast mitigation, and close with the preventive change you installed',
              'Blame shifting client requirements so you appear blameless',
              'Claim you have never experienced a significant failure',
              'Apologize repeatedly without explaining what changed',
            ],
            correctAnswer:
              'Use active first-person ownership ("I missed X because Y"), detail fast mitigation, and close with the preventive change you installed',
            errorGenomeId: 'eg_car_08_passive_accountability_evasion',
            explanation:
              'Active ownership + rapid mitigation + durable system fix scores 4.5+ on Earn Trust and Duty of Candour.',
          },
        ],
      },
    },
  },

  'c1-l4': {
    slot: C1_LESSONS[3]!,
    content: {
      hiringBriefing: {
        hiringContextLabel: 'Your Reusable 6-Story Personal Evidence Matrix',
        frameworkLabel: '6 Real Stories -> 20+ Behavioral, PEI, NHS & Fellowship Questions',
        timeBudgetLabel: '38 min portfolio design + probe-readiness audit',
        targetDimensions: [
          '6 Core Story Archetypes',
          'Multi-Angle Adaptation',
          '3-Layer Probe Preparedness',
        ],
        leanNoTrap:
          'Trying to memorize 40 separate robotic answers from internet lists — causing memory panic, hypothetical drift, and immediate collapse whenever a question is phrased slightly differently.',
        barRaiserShift:
          'Build 6 deeply owned real stories in your Personal Evidence Vault (Ownership, Hard Trade-Off, Stakeholder Conflict, Honest Failure, Ambiguity Pivot, Influence Without Authority), each mapped with 3-bullet STAR/SCORE notes and 2 rejected alternatives.',
        briefingAudioScript:
          'Welcome to Lesson 4, your final Foundation milestone before launching into intensive behavioral and live-probing drills. Top candidates never memorize 40 scripts. Instead, they master 6 authentic personal stories inside out — knowing their exact "I" decisions, baseline metrics, rejected alternatives, and reflection — so they can pivot cleanly into any question an employer throws at them.',
        strategyMicroCheck: {
          question:
            'An interviewer asks an unexpected question: "Tell me about a time you had to make a fast call with incomplete data." How does a candidate with a 6-Story Matrix respond?',
          trapOption:
            'Freeze because that exact wording was not in their memorized Q&A document, then drift into "Usually I would gather data..."',
          shiftOption:
            'Pull Story #5 (Ambiguity Pivot) or Story #2 (Hard Trade-Off) from their matrix, adjust the opening 10-second thesis to highlight the incomplete-data angle, and deliver real episodic proof.',
          explanation:
            'Six deeply verified stories flex naturally across 20+ competency angles without sounding scripted.',
        },
        coreSpiralBridges: C1_LESSONS[3]!.coreSpiralBridges,
        urduBriefingGloss:
          'انٹرنیٹ سے 40 رٹے ہوئے جواب یاد کرنے کے بجائے اپنے حقیقی تجربات پر مبنی صرف 6 مضبوط کہانیاں (Ownership، Trade-Off، Conflict، Failure، Ambiguity، Influence) تیار کریں۔ یہی 6 کہانیاں 20 سے زائد انٹرویو سوالات میں اعتماد سے ڈھل جاتی ہیں۔',
      },
      pragmaticContrast: {
        title: '40 Memorized Internet Scripts vs. 6 Flexible Personal Matrix Stories',
        ioPsychologyRationale:
          'Skeptical interviewers detect memorized scripts within 20 seconds and test authenticity via 2nd- and 3rd-order follow-ups. Deeply lived stories withstand unlimited probing effortlessly.',
        deferentialTrapSpecimen: {
          label: 'Memorized Generic Script (Collapses at Probe #2)',
          quote:
            'My greatest weakness is caring too much about perfection, and whenever there is team conflict I always arrange a friendly meeting so everyone agrees happily in the end.',
          whyItLosesHiringSignal:
            'Cliché humble-brag plus hypothetical generalization ("whenever... I always") — provides zero gradable evidence.',
        },
        executiveHireModel: {
          label: 'Flexible Matrix Story #3 Adapted to Conflict & Leadership (Strong Hire)',
          quote:
            'In Q4, our clinical operations lead wanted to launch a new patient triage form immediately while engineering warned data-encryption tests were incomplete. I facilitated a 25-minute risk matrix mapping the three highest-risk fields, proposed launching read-only symptom intake on schedule while holding sensitive uploads 72 hours for pen-testing, and secured sign-off from both leads — hitting launch day with zero security defects.',
          speakerGender: 'male',
          whyItScoresStrongHire:
            'Works simultaneously for Conflict, Trade-Offs, Influence Without Authority, and Bias for Action — and can survive deep probes on exact fields and security trade-offs.',
        },
        urduContrastiveNote:
          'اپنی ہر ایک کہانی کے ساتھ دو مسترد کردہ متبادل (rejected alternatives) اور ایک ایمانداری پر مبنی سبق ذہن میں رکھیں، تاکہ فالو اپ سوالات پر آپ بالکل نہ اٹکیں۔',
        keyTakeawayRule:
          'Every Matrix Story needs 4 concrete cards: 2-line Stakes + 3 "I" Actions (with 1 rejected alternative) + 1 Quantified Delta + 1 Lasting Reflection.',
        verificationCheck: {
          question:
            'Why should Story #4 (Honest Failure) ALWAYS feature a genuine mistake with a real stake rather than a disguised strength ("I work too hard")?',
          options: [
            'Because hiring panels only hire candidates who fail frequently',
            'Because real mistakes prove psychological maturity, accurate self-awareness, and how you install systemic safeguards so errors do not repeat',
            'Because interviewers do not listen to the Recovery part of the story',
          ],
          correctAnswer:
            'Because real mistakes prove psychological maturity, accurate self-awareness, and how you install systemic safeguards so errors do not repeat',
          explanation:
            'Authentic failures followed by fast ownership and structural prevention generate some of the strongest Earn-Trust and Growth scores in global hiring.',
        },
      },
      signalTriage: {
        title: '6-Story Matrix Mapping Sprint',
        instruction:
          'Match each unexpected panel question to the strongest archetype slot in your 6-Story Personal Evidence Matrix.',
        categories: [
          'Story #2 Trade-Off / #5 Ambiguity',
          'Story #3 Conflict / #6 Influence',
          'Story #4 Honest Failure',
        ],
        items: [
          {
            id: 'c1-l4-t1',
            candidateSnippet:
              '"Tell me about a time a senior stakeholder rejected your recommendation at first — how did you respond?"',
            contextTag: 'McKinsey Connection / Amazon Backbone',
            correctCategory: 'Story #3 Conflict / #6 Influence',
            dimensionCode: 'Influence & Alignment',
            explanation:
              'Maps directly to your Stakeholder Conflict or Influence Without Authority story.',
          },
          {
            id: 'c1-l4-t2',
            candidateSnippet:
              '"Describe an occasion where an assumption you made turned out completely wrong in hindsight."',
            contextTag: 'NHS Candour / McKinsey Growth',
            correctCategory: 'Story #4 Honest Failure',
            dimensionCode: 'Candour & Learning',
            explanation:
              'Maps cleanly to your Honest Failure story emphasizing rapid detection and system learning.',
          },
          {
            id: 'c1-l4-t3',
            candidateSnippet:
              '"Walk me through a decision where you had to cut scope or choose between two imperfect options under a hard deadline."',
            contextTag: 'Bar-Raiser Dive Deep',
            correctCategory: 'Story #2 Trade-Off / #5 Ambiguity',
            dimensionCode: 'Trade-Off Rigor',
            explanation:
              'Highlights explicit criteria, rejected option upside, and measurable outcome.',
          },
          {
            id: 'c1-l4-t4',
            candidateSnippet:
              '"Give an example of rallying peers or another department around a change when you were not their manager."',
            contextTag: 'Chevening / Google G&L',
            correctCategory: 'Story #3 Conflict / #6 Influence',
            dimensionCode: 'Leadership Without Authority',
            explanation:
              'Demonstrates horizontal persuasion anchored in shared goals rather than formal title.',
          },
        ],
      },
      committeeStudio: {
        kind: 'committee_simulator',
        title: '6-Story Matrix & Probe-Resilience Audit Studio',
        instructions:
          'Audit all 4 personal story-matrix scenarios like a hiring committee chair (75%+ to unlock your C1 Foundation milestone).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'c1-l4-s1',
            scenarioTitle: 'Case 1 — Avoiding Repeating the Same Story Across Two Panelists',
            hiringCase:
              'During a 4-round hiring loop, Interviewer 2 asks a question where your Ownership story fits well, but you already told that exact story to Interviewer 1. What is the smartest move?',
            options: [
              'Tell the exact same story word-for-word so it stays well-rehearsed.',
              'Draw a fresh story from your 6-Story Matrix (e.g., Ambiguity Pivot or Hard Trade-Off) so the debrief committee sees breadth across multiple real projects.',
              'Tell Interviewer 2 to read Interviewer 1’s notes instead.',
              'Make up a fictional story on the spot.',
            ],
            correctAnswer:
              'Draw a fresh story from your 6-Story Matrix (e.g., Ambiguity Pivot or Hard Trade-Off) so the debrief committee sees breadth across multiple real projects.',
            dimensionTag: 'Loop Breadth Signal',
            explanation:
              'Hiring committees share notes in debrief; 6 distinct stories ensure every round adds fresh independent evidence.',
          },
          {
            id: 'c1-l4-s2',
            scenarioTitle: 'Case 2 — Selecting High-Signal Stories as a Fresh Graduate',
            hiringCase:
              'You are an early-career graduate with one internship and two final-year engineering/clinical projects. Which sources are completely valid for your 6-Story Matrix?',
            options: [
              'Only paid multinational corporate jobs count — leave remaining slots blank.',
              'Combine internship ownership, real capstone/research trade-offs, clinical rotations, freelance builds, and grassroots student/community leadership — as long as actions and outcomes are concrete.',
              'Borrow a senior friend’s startup story and pretend it was yours.',
              'Use purely hypothetical answers until you have five years of work experience.',
            ],
            correctAnswer:
              'Combine internship ownership, real capstone/research trade-offs, clinical rotations, freelance builds, and grassroots student/community leadership — as long as actions and outcomes are concrete.',
            dimensionTag: 'Authentic Early-Career Proof',
            explanation:
              'Committees evaluate decision quality and ownership complexity relative to your career tier, never fabricated titles.',
          },
          {
            id: 'c1-l4-s3',
            scenarioTitle: 'Case 3 — Surviving Probe #3: "What Would You Do Differently Today?"',
            hiringCase:
              'After a strong Ownership story with great metrics, the Bar-Raiser asks: "Looking back, what would you do differently if you ran that project again?" Which answer scores 4.5+?',
            options: [
              '"Nothing at all — everything went 100 percent smoothly."',
              '"Looking back, I would loop in the customer support lead two weeks earlier during schema design; that would have prevented the two manual billing edge cases we had to patch in Week 1."',
              '"I would have chosen a completely different career."',
              '"I wish my teammates had worked harder so I had less to do."',
            ],
            correctAnswer:
              '"Looking back, I would loop in the customer support lead two weeks earlier during schema design; that would have prevented the two manual billing edge cases we had to patch in Week 1."',
            dimensionTag: 'Reflective Growth Maturity',
            explanation:
              'Even successful projects have genuine process improvements; naming one specific hindsight upgrade signals senior reflection.',
          },
          {
            id: 'c1-l4-s4',
            scenarioTitle: 'Case 4 — Formatting Your Vault Cards for Fast Pre-Interview Review',
            hiringCase:
              'How should you store each of your 6 stories inside the SpeakUp Career Story Vault so you stay natural rather than robotic on call day?',
            options: [
              'Paste 500-word verbatim paragraphs to read off-screen during Zoom.',
              'Store crisp 3-to-4 line bullets per section (Stakes, Personal "I" Actions + Rejected Option, Baseline-to-Result Metric, Transferable Reflection) so you glance once and speak conversationally.',
              'Write only the project title with zero metrics or actions.',
              'Save generic internet templates without customizing them to your real experiences.',
            ],
            correctAnswer:
              'Store crisp 3-to-4 line bullets per section (Stakes, Personal "I" Actions + Rejected Option, Baseline-to-Result Metric, Transferable Reflection) so you glance once and speak conversationally.',
            dimensionTag: 'Anti-Script Vault Design',
            explanation:
              'Compact bullet anchors prevent teleprompter reading while keeping your exact numbers and "I" verbs instantly retrievable.',
          },
        ],
        spokenPitchPrompt: {
          promptTitle: '75-Second Pitch Anchored in Your 6-Story Matrix',
          targetDurationSec: 75,
          scenarioPrompt:
            'Deliver a 60–75s introduction pulling one real anchor story from your 6-Story Personal Vault (Present scope -> Past "I" proof + baseline delta -> Future fit).',
          reverseQuestionContext:
            'Close the conversation with one strategic question linking your 90-day onboarding milestones to the hiring team’s core priority.',
          modelSpokenPitch:
            'Currently I am a clinical quality lead overseeing discharge governance on a 32-bed acute ward, where I audited 60 delayed summaries and built a three-box reconciliation checklist that reduced anticoagulation omissions from 22 percent down to 3 percent within eight weeks. Before that, I mentored junior residents on SBAR handovers. What draws me to your Trust is bringing that structured patient-safety audit rigor to your frailty pathway next.',
          modelReverseQuestion:
            'Which clinical governance priority or quality-improvement audit would have the highest impact for a new hire to champion in their first 90 days?',
        },
      },
      genomeRecall: {
        title: '90-Second Story Matrix Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'c1-l4-r1',
            question:
              'How many deeply owned personal stories form the core SpeakUp Career Evidence Matrix capable of covering 20+ interview scenarios?',
            options: ['6 stories', '2 stories', '35 stories', '1 story repeated every round'],
            correctAnswer: '6 stories',
            errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
            explanation:
              'Six distinct archetypes (Ownership, Trade-Off, Conflict, Failure, Ambiguity, Influence) cover virtually every global behavioral, PEI, and NHS rubric.',
          },
          {
            id: 'c1-l4-r2',
            question:
              'Which Error-Genome family captures answering "Tell me about a time..." with "Usually I would..." instead of a dated episode?',
            options: [
              'EG-CAR-04 Hypothetical Generalization Drift',
              'EG-CAR-06 Honorific Over-Deference',
              'EG-CAR-09 Unchunked Monologue',
              'EG-CAR-12 Non-BLUF Standup',
            ],
            correctAnswer: 'EG-CAR-04 Hypothetical Generalization Drift',
            errorGenomeId: 'eg_car_04_hypothetical_generalization_drift',
            explanation:
              'EG-CAR-04 catches abstract future/habit phrasing where structured panels require verified past behavior.',
          },
          {
            id: 'c1-l4-r3',
            question:
              'What extra detail should you attach to EVERY story in your 6-Story Matrix to survive Bar-Raiser 2nd-order probing?',
            options: [
              'At least 1–2 rejected alternatives (with why you chose X over Y) plus 1 honest hindsight improvement',
              'A memorized 300-word company history paragraph',
              'The exact names of all your university professors',
              'A list of generic personality adjectives',
            ],
            correctAnswer:
              'At least 1–2 rejected alternatives (with why you chose X over Y) plus 1 honest hindsight improvement',
            errorGenomeId: 'eg_car_05_rehearsed_script_probe_collapse',
            explanation:
              'Knowing rejected alternatives and hindsight improvements makes every story resilient against deep skeptical follow-ups.',
          },
        ],
      },
    },
  },
  ...buildBehavioralAndAsyncAuthoredLessons(C2_LESSONS, C3_LESSONS),
  ...buildPanelProbingAuthoredLessons(C4_LESSONS),
  ...buildTradeoffAndWorkplaceAuthoredLessons(C5_LESSONS, C6_LESSONS),
};

export const CAREER_ARENA_LOOP_SETS_BY_SLOT_ID: Readonly<
  Record<string, CareerArenaSimulationLoopSet>
> = buildCareerArenaLoopSets(CAREER_AUTHORED_LESSONS_BY_ID);

export { CAREER_DIAGNOSTIC_BASELINE_DRILLS };
