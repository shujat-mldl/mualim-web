import type {
  CoreSpiralBridgeTarget,
  OetAuthoredLessonEntry,
  OetErrorGenomeFamily,
  OetLessonCatalogItem,
  OetModuleCatalog,
  OetOfficialProfessionId,
  OetRecallMockSlot,
  OetSpecialtyDossierSlot,
} from '../../types/oet.ts';
import { buildReceptiveAuthoredLessons } from './corpus-receptive.ts';
import { buildSpeakingAuthoredLessons } from './corpus-speaking.ts';
import { buildWritingAuthoredLessons } from './corpus-writing.ts';

/**
 * Complete Wave OET-1 Healthcare Curriculum Blueprint (O1–O8):
 * - 12 Official OET Healthcare Professions
 * - 12 South Asian Clinical Error-Genome Families (EG-OET-01..EG-OET-12)
 * - 44 Structured Skill Lessons across O1–O6 (4 + 6 + 6 + 8 + 10 + 10 = 44)
 * - 12 Clinical Specialty Lay-Register Dossiers in O7 (with 4 preview pairs each)
 * - 6 Spaced Recall & 185-Minute Mock Arena Modes in O8
 * - Complete 5-Stage Authored Apprenticeship Corpus for O1-L1..O1-L4
 */

export const OET_OFFICIAL_PROFESSIONS: readonly OetOfficialProfessionId[] = [
  'medicine',
  'nursing',
  'dentistry',
  'dietetics',
  'occupational_therapy',
  'optometry',
  'pharmacy',
  'physiotherapy',
  'podiatry',
  'radiography',
  'speech_pathology',
  'veterinary_science',
] as const;

export const OET_SPIRAL_BRIDGE_LOOKUP: Record<string, CoreSpiralBridgeTarget> = {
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

export const OET_ERROR_GENOME_FAMILIES: readonly OetErrorGenomeFamily[] = [
  {
    id: 'eg_oet_01_jargon_leakage',
    code: 'EG-OET-01',
    title: 'Biomedical Jargon Leakage to Patients',
    subTestTag: 'Speaking & Lay Writing',
    criterionCodes: ['E2', 'Appropriateness', 'Genre & Style'],
    diagnosticPattern:
      'Using ward-round Latin/Greek terms (dyspnoea, myalgia, haematemesis, hypertension) instead of plain patient language.',
    microDrillRemedy:
      'Translate every symptom and diagnosis into a 1-clause everyday phrase before naming any clinical term.',
  },
  {
    id: 'eg_oet_02_chronological_case_dump',
    code: 'EG-OET-02',
    title: 'Chronological Case-Note Dumping',
    subTestTag: 'Writing',
    criterionCodes: ['Content', 'Conciseness & Clarity'],
    diagnosticPattern:
      'Copying every visit date, normal vital sign, and irrelevant family detail in diary order rather than filtering for the recipient.',
    microDrillRemedy:
      'Run the Subtraction-First Triage Rule: keep only facts that change the recipient’s immediate clinical action.',
  },
  {
    id: 'eg_oet_03_buried_letter_purpose',
    code: 'EG-OET-03',
    title: 'Buried or Vague Paragraph-1 Purpose',
    subTestTag: 'Writing',
    criterionCodes: ['Purpose (0–3)', 'Organisation'],
    diagnosticPattern:
      'Opening with demographic biography ("Mr Khan is a 58-year-old retired teacher...") and delaying the referral request until paragraph 4.',
    microDrillRemedy:
      'State exact recipient action, urgency, patient name, and primary clinical reason in Sentence 1 of Paragraph 1.',
  },
  {
    id: 'eg_oet_04_direct_imperative_advice',
    code: 'EG-OET-04',
    title: 'Authoritarian Imperative Advice',
    subTestTag: 'Speaking',
    criterionCodes: ['A3', 'A4', 'Appropriateness'],
    diagnosticPattern:
      'Issuing flat OPD directives ("You must stop eating salt immediately" / "Don’t skip your tablets") without collaborative autonomy.',
    microDrillRemedy:
      'Use graded collaborative modals ("It would really help if...", "How would you feel about trying...") paired with patient reasoning.',
  },
  {
    id: 'eg_oet_05_compound_leading_questions',
    code: 'EG-OET-05',
    title: 'Compound & Leading History Questions (D3)',
    subTestTag: 'Speaking',
    criterionCodes: ['D1', 'D3', 'Fluency'],
    diagnosticPattern:
      'Stacking 2–3 closed questions in one turn ("Do you have fever, cough, or chest pain, and you didn’t take antibiotics, right?").',
    microDrillRemedy:
      'Open with one neutral broad stem, pause, and ask single-focus follow-ups without presupposing the answer.',
  },
  {
    id: 'eg_oet_06_robotic_empathy_template',
    code: 'EG-OET-06',
    title: 'Memorised / Robotic Empathy Templates',
    subTestTag: 'Speaking',
    criterionCodes: ['A2', 'B1', 'B2'],
    diagnosticPattern:
      'Inserting generic stock phrases ("I understand your concern, don’t worry") without naming the patient’s specific emotional cue.',
    microDrillRemedy:
      'Mirror the patient’s exact worry cue first ("It sounds like waiting for the scan while looking after your children feels overwhelming").',
  },
  {
    id: 'eg_oet_07_info_dump_no_chunk_check',
    code: 'EG-OET-07',
    title: 'Unchunked Monologue Without Teach-Back',
    subTestTag: 'Speaking',
    criterionCodes: ['E1', 'E3', 'E4', 'E5'],
    diagnosticPattern:
      'Delivering 60–90 seconds of diagnosis, dosage, side effects, and red flags without pausing to check comprehension.',
    microDrillRemedy:
      'Cap every explanation chunk at 20 seconds, then check understanding ("How does that sound so far?" / teach-back).',
  },
  {
    id: 'eg_oet_08_tense_shift_timeline',
    code: 'EG-OET-08',
    title: 'Clinical Timeline Tense Confusion',
    subTestTag: 'Writing',
    criterionCodes: ['Language', 'Conciseness & Clarity'],
    diagnosticPattern:
      'Mixing Present Perfect, Past Simple, and Present Continuous across resolved admissions vs ongoing symptoms and active medications.',
    microDrillRemedy:
      'Use Past Simple for dated past events, Present Perfect for ongoing duration up to today, and Present Simple for current regimens.',
  },
  {
    id: 'eg_oet_09_drug_dosage_si_orthography',
    code: 'EG-OET-09',
    title: 'Pharmacology, Dosage & SI Unit Orthography',
    subTestTag: 'Writing & Listening Part A',
    criterionCodes: ['Language', 'Part A Accuracy'],
    diagnosticPattern:
      'Dropping SI spacing, misusing abbreviations (q.d./u.), or misspelling high-frequency drug/symptom stems under time pressure.',
    microDrillRemedy:
      'Write unambiguous English frequencies ("twice daily", "500 mg", "micrograms") and verify spelling on the 6 clinical suffix buckets.',
  },
  {
    id: 'eg_oet_10_part_a_overreading_pace',
    code: 'EG-OET-10',
    title: 'Reading Part A Linear Over-Reading',
    subTestTag: 'Reading Part A',
    criterionCodes: ['Time Pacing', 'Expeditious Lookup'],
    diagnosticPattern:
      'Reading Texts A–D from top to bottom like an IELTS passage and running out of time at Question 14 of 20.',
    microDrillRemedy:
      'Spend 45 seconds mapping Text A–D headers only, then hunt verbatim units, dosages, and contra-indications at 45s per item.',
  },
  {
    id: 'eg_oet_11_listening_distractor_latch',
    code: 'EG-OET-11',
    title: 'Listening Pre-Correction & Distractor Latch',
    subTestTag: 'Listening Parts A & B',
    criterionCodes: ['Listening Accuracy', 'Part B Gist'],
    diagnosticPattern:
      'Writing down the first symptom or dosage mentioned before the patient or nurse self-corrects ("I thought it was 10 mg, actually 20 mg").',
    microDrillRemedy:
      'Track contrastive pivots ("actually", "though later", "ruled out") and verify whether the speaker confirmed or rejected the cue.',
  },
  {
    id: 'eg_oet_12_stance_reference_trap',
    code: 'EG-OET-12',
    title: 'Reading/Listening Part C Stance & Reference Trap',
    subTestTag: 'Reading Part C & Listening Part C',
    criterionCodes: ['Clinical Stance', 'Pronoun/Lexical Cohesion'],
    diagnosticPattern:
      'Confusing a cited study’s opinion with the author’s own hedged stance, or misreading backward pronoun reference in dense prose.',
    microDrillRemedy:
      'Separate reporting verbs ("alleges", "questions", "endorses") and trace pronouns back to the exact noun phrase before selecting.',
  },
] as const;

/* ============================================================================
 * 44-Lesson Skill Catalog across O1–O6 (4 + 6 + 6 + 8 + 10 + 10 = 44)
 * ========================================================================== */

const O1_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o1-l1',
    moduleId: 'o1',
    orderIndex: 1,
    title: '2026 OET Score Architecture & Regulatory Cutoffs',
    summary:
      'Master OET’s four independent 0–500 paper scores, AHPRA’s 2026 360 R/S shift, single-sitting vs. 12-month clubbing floors, and OET@Home venue limits.',
    paper: 'orientation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 35,
    targetCriteria: ['Regulatory Strategy', '0–500 Scoring', 'Non-Compensatory Gates'],
    errorGenomeFocus: ['eg_oet_03_buried_letter_purpose', 'eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l1',
        prerequisiteSkillLabel: 'Spotting Main Claims & Policy Evidence',
      },
      {
        coreUnitId: 'u13',
        coreLessonId: 'u13-l2',
        prerequisiteSkillLabel: 'Weighing Trade-Offs & Clinical Priorities',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o1-l2',
    moduleId: 'o1',
    orderIndex: 2,
    title: 'Unlearning South Asian OPD & Academic Essay Habits',
    summary:
      'Replace chronological case-note dumping, buried referral purposes, and authoritarian imperatives with subtraction-first clinical communication.',
    paper: 'orientation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 35,
    targetCriteria: ['Purpose (0–3)', 'Conciseness & Clarity', 'Appropriateness'],
    errorGenomeFocus: [
      'eg_oet_02_chronological_case_dump',
      'eg_oet_03_buried_letter_purpose',
      'eg_oet_04_direct_imperative_advice',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l2',
        prerequisiteSkillLabel: 'Direct Formal Purpose & Professional Layout',
      },
      {
        coreUnitId: 'u9',
        coreLessonId: 'u9-l5',
        prerequisiteSkillLabel: 'Respectful Tone & Diplomatic Register',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o1-l3',
    moduleId: 'o1',
    orderIndex: 3,
    title: 'Calgary-Cambridge Clinical Indicators (A–E) Blueprint',
    summary:
      'Decode how OET Speaking assessors score A1–E5 indicators: cue-triggered ICE, open-to-closed cones (D1–D3), lay translation, and 20s chunk-and-check.',
    paper: 'orientation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 38,
    targetCriteria: ['A1–A4 Relationship', 'B1–B3 Perspective', 'D1–D5 Gathering', 'E1–E5 Giving'],
    errorGenomeFocus: [
      'eg_oet_01_jargon_leakage',
      'eg_oet_05_compound_leading_questions',
      'eg_oet_06_robotic_empathy_template',
      'eg_oet_07_info_dump_no_chunk_check',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u11',
        coreLessonId: 'u11-l5',
        prerequisiteSkillLabel: 'Polite Open & Indirect Questions',
      },
      {
        coreUnitId: 'u6',
        coreLessonId: 'u6-l2',
        prerequisiteSkillLabel: 'Handling Sensitive Follow-Up Questions Calmly',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o1-l4',
    moduleId: 'o1',
    orderIndex: 4,
    title: '3-Min Role-Play Prep, 15-Min Part A Pace & Error-Genome Triage',
    summary:
      'Build exam-day time discipline across 15m Part A lookup, 5m Writing reading time, and 3m Speaking card prep while mapping your Error-Genome profile.',
    paper: 'orientation',
    trackScope: 'shared',
    deliveryWave: 1,
    estimatedTotalMin: 37,
    targetCriteria: ['Time Pacing', 'Prep Annotation', 'Error-Genome Self-Audit'],
    errorGenomeFocus: [
      'eg_oet_10_part_a_overreading_pace',
      'eg_oet_11_listening_distractor_latch',
      'eg_oet_12_stance_reference_trap',
    ],
    coreSpiralBridges: [
      {
        coreUnitId: 'u14',
        coreLessonId: 'u14-l1',
        prerequisiteSkillLabel: 'Sequencing Multi-Step Procedures Cleanly',
      },
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l4',
        prerequisiteSkillLabel: 'Concise High-Signal Information Filtering',
      },
    ],
    contentStatus: 'authored',
  },
];

const O2_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o2-l1',
    moduleId: 'o2',
    orderIndex: 1,
    title: '45-Second 4-Text Clinical Map (A–D Header Indexing)',
    summary:
      'Index drug tables, flowcharts, triage protocols, and patient leaflets in 45 seconds before answering Question 1.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 32,
    targetCriteria: ['Expeditious Lookup', 'Q1–Q7 Matching'],
    errorGenomeFocus: ['eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l1', prerequisiteSkillLabel: 'Scanning Headings & Claims' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o2-l2',
    moduleId: 'o2',
    orderIndex: 2,
    title: 'Dosage Tables, Contraindications & Numerical Thresholds',
    summary:
      'Extract exact mg/kg dosing, renal cutoffs, and pediatric exclusions with zero unit or decimal transcription slips.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Verbatim Extraction', 'SI Unit Accuracy'],
    errorGenomeFocus: ['eg_oet_09_drug_dosage_si_orthography', 'eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l1', prerequisiteSkillLabel: 'Stepwise Technical Verification' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o2-l3',
    moduleId: 'o2',
    orderIndex: 3,
    title: 'Short-Answer Clinical Retrieval (Q8–Q14 Exact Phrases)',
    summary:
      'Spot the exact clinical noun phrase required for short-answer items without over-paraphrasing or losing precision.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Q8–Q14 Precision', 'Zero Ambiguity'],
    errorGenomeFocus: ['eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l2', prerequisiteSkillLabel: 'Matching Paraphrased Stems' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o2-l4',
    moduleId: 'o2',
    orderIndex: 4,
    title: 'Gap-Fill Grammar Lock (Q15–Q20 Collocation & Part-of-Speech)',
    summary:
      'Predict part-of-speech and clinical collocation boundaries so gap-fill completions fit seamlessly and score full marks.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetCriteria: ['Q15–Q20 Gap Fill', 'Lexical Fit'],
    errorGenomeFocus: ['eg_oet_09_drug_dosage_si_orthography'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Cause & Mechanism Connectors' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o2-l5',
    moduleId: 'o2',
    orderIndex: 5,
    title: 'Visual Algorithms, Assessment Scales & Footnote Exceptions',
    summary:
      'Navigate triage flowcharts, Glasgow/Wells-style scoring boxes, and asterisked contraindication footnotes under clock pressure.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetCriteria: ['Flowchart Lookup', 'Exception Handling'],
    errorGenomeFocus: ['eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      { coreUnitId: 'u15', coreLessonId: 'u15-l2', prerequisiteSkillLabel: 'Conditional Branch Logic' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o2-l6',
    moduleId: 'o2',
    orderIndex: 6,
    title: 'Full 15-Minute Part A 20-Item Timed Clinical Sprint',
    summary:
      'Execute a complete 20-question 4-text clinical packet at 45 seconds per item targeting 17+/20 for AHPRA 360+ safety.',
    paper: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['15-Min Endurance', '360+ Raw Margin'],
    errorGenomeFocus: ['eg_oet_10_part_a_overreading_pace', 'eg_oet_09_drug_dosage_si_orthography'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'High-Speed Detail Filtering' },
    ],
    contentStatus: 'authored',
  },
];

const O3_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o3-l1',
    moduleId: 'o3',
    orderIndex: 1,
    title: 'Part B Workplace Memos, SOPs & Infection-Control Directives',
    summary:
      'Distinguish mandatory policy updates from optional guidance in 100–150 word hospital memos and clinical emails.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Part B Main Purpose', 'Directive Modality'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l2', prerequisiteSkillLabel: 'Workplace Memo Structure' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o3-l2',
    moduleId: 'o3',
    orderIndex: 2,
    title: 'Part B Distractor Elimination (Scope Creep & True-But-Irrelevant)',
    summary:
      'Eliminate plausible clinical facts that fail to answer the specific question stem in 3-option workplace items.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Part B Elimination', 'Stem Alignment'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l1', prerequisiteSkillLabel: 'Distinguishing Core Claim vs Detail' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o3-l3',
    moduleId: 'o3',
    orderIndex: 3,
    title: 'Part C Hedged Clinical Stance & Reporting Verb Nuance',
    summary:
      'Decode authorial attitude vs. cited researcher claims across 800-word evidence-based healthcare articles.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['Authorial Stance', 'Hedging Verbs'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l2', prerequisiteSkillLabel: 'Paraphrase & Attitude Analysis' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o3-l4',
    moduleId: 'o3',
    orderIndex: 4,
    title: 'Part C Pronoun Reference & Lexical Cohesion Chains',
    summary:
      'Trace backward and forward references ("this shift", "such resistance", "the former") across multi-clause medical prose.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetCriteria: ['Reference Resolution', 'Cohesion Tracking'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Clause Linkage & Reference' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o3-l5',
    moduleId: 'o3',
    orderIndex: 5,
    title: 'Part C Vocabulary-in-Context & Contrastive Evidence Synthesis',
    summary:
      'Infer figurative clinical expressions and compare competing guideline arguments across multi-paragraph Part C texts.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['Contextual Lexis', 'Evidence Synthesis'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u8', coreLessonId: 'u8-l1', prerequisiteSkillLabel: 'Natural Idiomatic Nuance' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o3-l6',
    moduleId: 'o3',
    orderIndex: 6,
    title: 'Full 45-Minute Reading Parts B & C 22-Item Pacing Run',
    summary:
      'Balance 10 minutes on Part B (6 items) and 35 minutes on Part C (16 items) to hit 360+ Reading reliability.',
    paper: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 40,
    targetCriteria: ['45-Min Pacing', '22-Item Accuracy'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap', 'eg_oet_10_part_a_overreading_pace'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'Sustained Analytical Reading' },
    ],
    contentStatus: 'authored',
  },
];

const O4_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o4-l1',
    moduleId: 'o4',
    orderIndex: 1,
    title: 'Listening Part A: 30-Second Prediction & Consultation Note Capture',
    summary:
      'Pre-read consultation gap stems in 30 seconds and capture exact patient history wording in real time.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetCriteria: ['Part A Note Capture', 'Pre-Listening Prediction'],
    errorGenomeFocus: ['eg_oet_11_listening_distractor_latch'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l1', prerequisiteSkillLabel: 'Active Detail Capture' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l2',
    moduleId: 'o4',
    orderIndex: 2,
    title: 'Listening Part A: Patient Self-Correction & Timeline Pivot Traps',
    summary:
      'Avoid latching onto first-mentioned dates, dosages, or ruled-out symptoms when patients revise mid-turn.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetCriteria: ['Distractor Filtering', 'Pivot Recognition'],
    errorGenomeFocus: ['eg_oet_11_listening_distractor_latch'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Contrastive Pivot Markers' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l3',
    moduleId: 'o4',
    orderIndex: 3,
    title: 'Listening Part A: 6-Bucket Clinical Spelling & Commonwealth Accents',
    summary:
      'Master high-frequency anatomical, drug, and symptom spellings across Australian, UK, Irish, and North American voices.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['6-Bucket Spelling', 'Accent Adaptation'],
    errorGenomeFocus: ['eg_oet_09_drug_dosage_si_orthography'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l1', prerequisiteSkillLabel: 'Phonetic Accuracy & Listening' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l4',
    moduleId: 'o4',
    orderIndex: 4,
    title: 'Listening Part B: 15-Second Shift Handover & Team Briefing Gist',
    summary:
      'Identify the immediate clinical action, speaker purpose, or risk escalation inside 1-minute ward dialogues.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Part B Handover Gist', '15s Pre-Read'],
    errorGenomeFocus: ['eg_oet_11_listening_distractor_latch'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Team Collaboration Nuance' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l5',
    moduleId: 'o4',
    orderIndex: 5,
    title: 'Listening Part B: Agreement, Escalation & Indirect Concern Cues',
    summary:
      'Spot polite British/Australian disagreement ("I wonder if we might hold off...") in clinician-to-clinician exchanges.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetCriteria: ['Pragmatic Escalation', 'Indirect Agreement'],
    errorGenomeFocus: ['eg_oet_11_listening_distractor_latch', 'eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Polite Disagreement Signals' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l6',
    moduleId: 'o4',
    orderIndex: 6,
    title: 'Listening Part C: Grand-Rounds Presentation Stance Tracking',
    summary:
      'Follow 5-minute clinical monologues, tracking why a speaker rejects conventional practice or qualifies new trial data.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['Part C Monologue Stance', '3-Option Elimination'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Signposting in Talks' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l7',
    moduleId: 'o4',
    orderIndex: 7,
    title: 'Listening Part C: Two-Clinician Interview & Nuanced Critique',
    summary:
      'Track subtle interviewer questions and expert caveats without falling for word-matching distractors.',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 36,
    targetCriteria: ['Interview Nuance', 'Word-Match Resistance'],
    errorGenomeFocus: ['eg_oet_12_stance_reference_trap', 'eg_oet_11_listening_distractor_latch'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l2', prerequisiteSkillLabel: 'Tracking Q&A Pivots' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o4-l8',
    moduleId: 'o4',
    orderIndex: 8,
    title: 'Full Listening Parts A–C Calibration Sprint (42-Item Benchmark)',
    summary:
      'Integrate Part A note-taking, Part B handovers, and Part C clinical interviews toward 32+/42 (370+ B).',
    paper: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    estimatedTotalMin: 40,
    targetCriteria: ['Full Listening Integration', '350+ Reliability'],
    errorGenomeFocus: ['eg_oet_11_listening_distractor_latch', 'eg_oet_12_stance_reference_trap'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l1', prerequisiteSkillLabel: 'Sustained Listening Focus' },
    ],
    contentStatus: 'authored',
  },
];

const O5_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o5-l1',
    moduleId: 'o5',
    orderIndex: 1,
    title: 'Paragraph-1 Clinical Purpose Architecture (Scoring 3/3)',
    summary:
      'Craft immediate, unambiguous opening sentences for Medicine referrals and Nursing handovers so Purpose never caps at 340.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetCriteria: ['Purpose (0–3)', 'Organisation & Layout'],
    errorGenomeFocus: ['eg_oet_03_buried_letter_purpose'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l2', prerequisiteSkillLabel: 'Front-Loaded Formal Purpose' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l2',
    moduleId: 'o5',
    orderIndex: 2,
    title: 'New Specialist Referral Letter & Subtraction-First Triage',
    summary:
      'Filter 35+ raw case notes down to the 12 high-value clinical facts a specialist needs in 180–200 crisp words.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 40,
    targetCriteria: ['Content', 'Conciseness & Clarity'],
    errorGenomeFocus: ['eg_oet_02_chronological_case_dump', 'eg_oet_03_buried_letter_purpose'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'Objective Summarizing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l3',
    moduleId: 'o5',
    orderIndex: 3,
    title: 'Urgent Emergency / Acute Transfer Letter',
    summary:
      'Prioritize red-flag vitals, airway/hemodynamic stability, allergies, and interventions already given in acute transfers.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetCriteria: ['Urgency Framing', 'High-Priority Ordering'],
    errorGenomeFocus: ['eg_oet_02_chronological_case_dump', 'eg_oet_09_drug_dosage_si_orthography'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l4', prerequisiteSkillLabel: 'Action-First Written Plans' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l4',
    moduleId: 'o5',
    orderIndex: 4,
    title: 'Hospital Discharge & Community Care Handover Letter',
    summary:
      'Organize admission course, discharge medications, wound/mobility needs, and red-flag review dates for GPs or community nurses.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 40,
    targetCriteria: ['Discharge Continuity', 'Organisation & Layout'],
    errorGenomeFocus: ['eg_oet_02_chronological_case_dump', 'eg_oet_08_tense_shift_timeline'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l4', prerequisiteSkillLabel: 'Structured Continuity Plans' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l5',
    moduleId: 'o5',
    orderIndex: 5,
    title: 'Known-Case GP Update & Inter-Professional Information Letter',
    summary:
      'Omit facts the known recipient already holds and spotlight only interval changes, test results, and next review steps.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetCriteria: ['Recipient Calibration', 'Conciseness & Clarity'],
    errorGenomeFocus: ['eg_oet_02_chronological_case_dump'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l5', prerequisiteSkillLabel: 'Audience-Calibrated Formal Register' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l6',
    moduleId: 'o5',
    orderIndex: 6,
    title: 'Patient / Carer Lay Advice Letter (Zero Jargon Register Shift)',
    summary:
      'Switch smoothly from clinician-to-clinician tone to warm, accessible, jargon-free home-care instructions for families.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 38,
    targetCriteria: ['Genre & Style', 'Lay Register Control'],
    errorGenomeFocus: ['eg_oet_01_jargon_leakage', 'eg_oet_04_direct_imperative_advice'],
    coreSpiralBridges: [
      { coreUnitId: 'u9', coreLessonId: 'u9-l5', prerequisiteSkillLabel: 'Warm Supportive Written Tone' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l7',
    moduleId: 'o5',
    orderIndex: 7,
    title: 'Clinical Timeline Tenses & Nominalization Compression',
    summary:
      'Control Past Simple, Present Perfect, and Past Perfect across multi-visit histories while compressing wordy clauses.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetCriteria: ['Language (0–7)', 'Clinical Timeline Control'],
    errorGenomeFocus: ['eg_oet_08_tense_shift_timeline'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l2', prerequisiteSkillLabel: 'Complex Clinical Clause Linkage' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l8',
    moduleId: 'o5',
    orderIndex: 8,
    title: 'Pharmacology, SI Units, Lab Ranges & Safe Abbreviation Style',
    summary:
      'Write safe medication lists, allergies, and lab trends without hazardous abbreviations or punctuation slips.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetCriteria: ['Language Precision', 'Patient-Safe Orthography'],
    errorGenomeFocus: ['eg_oet_09_drug_dosage_si_orthography'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l2', prerequisiteSkillLabel: 'Clean Formal Mechanics' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l9',
    moduleId: 'o5',
    orderIndex: 9,
    title: 'Multi-Visit Chronic Case Synthesis (Grouping by Problem)',
    summary:
      'Synthesize 4–6 outpatient dates into thematic clinical clusters (active problem, comorbidities, social context) instead of diary prose.',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 40,
    targetCriteria: ['Thematic Grouping', 'Organisation & Layout'],
    errorGenomeFocus: ['eg_oet_02_chronological_case_dump', 'eg_oet_08_tense_shift_timeline'],
    coreSpiralBridges: [
      { coreUnitId: 'u7', coreLessonId: 'u7-l4', prerequisiteSkillLabel: 'Thematic Synthesis' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o5-l10',
    moduleId: 'o5',
    orderIndex: 10,
    title: 'Full 45-Minute Timed Case-Note Exam (5m Read + 40m Write)',
    summary:
      'Complete an end-to-end 5-minute reading / 40-minute drafting simulation graded across all 6 OET Writing criteria (/38).',
    paper: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    estimatedTotalMin: 45,
    targetCriteria: ['All 6 Writing Criteria', '45-Min Exam Pacing'],
    errorGenomeFocus: [
      'eg_oet_02_chronological_case_dump',
      'eg_oet_03_buried_letter_purpose',
      'eg_oet_08_tense_shift_timeline',
    ],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l5', prerequisiteSkillLabel: 'Polished Formal Final Drafting' },
    ],
    contentStatus: 'authored',
  },
];

const O6_LESSONS: OetLessonCatalogItem[] = [
  {
    id: 'o6-l1',
    moduleId: 'o6',
    orderIndex: 1,
    title: '3-Minute Role-Play Card Annotation & Warm Agenda Setting (A1/C1)',
    summary:
      'Extract patient cues, task bullets, and setting in 3 minutes to open consultations with natural warmth and shared structure.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 36,
    targetCriteria: ['A1 Initiating', 'C1 Sequencing', 'Fluency'],
    errorGenomeFocus: ['eg_oet_06_robotic_empathy_template'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l1', prerequisiteSkillLabel: 'Confident Opening & Signposting' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l2',
    moduleId: 'o6',
    orderIndex: 2,
    title: 'Open-to-Closed Question Cone & D3 Compound Question Repair',
    summary:
      'Replace rapid-fire checklist interrogation with single-stem open questions, attentive listening, and concise summaries (D1–D5).',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['D1–D5 Information Gathering', 'Grammar & Expression'],
    errorGenomeFocus: ['eg_oet_05_compound_leading_questions'],
    coreSpiralBridges: [
      { coreUnitId: 'u11', coreLessonId: 'u11-l5', prerequisiteSkillLabel: 'Single-Focus Polite Questioning' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l3',
    moduleId: 'o6',
    orderIndex: 3,
    title: 'Cue-Triggered ICE Exploration & Non-Robotic Empathy (A2/B1–B3)',
    summary:
      'Pick up emotional cues in real time, explore Ideas, Concerns, and Expectations, and validate feelings authentically.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['A2 Empathy', 'B1–B3 Patient Perspective'],
    errorGenomeFocus: ['eg_oet_06_robotic_empathy_template'],
    coreSpiralBridges: [
      { coreUnitId: 'u1', coreLessonId: 'u1-l5', prerequisiteSkillLabel: 'Empathetic Reflective Listening' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l4',
    moduleId: 'o6',
    orderIndex: 4,
    title: 'Lay Register Translation & 20-Second Chunk-and-Check (E1–E5)',
    summary:
      'Check prior knowledge first (E1), translate pathology into plain English, and verify comprehension every 20 seconds.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['E1–E5 Information Giving', 'Appropriateness'],
    errorGenomeFocus: ['eg_oet_01_jargon_leakage', 'eg_oet_07_info_dump_no_chunk_check'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l1', prerequisiteSkillLabel: 'Clear Step-by-Step Explanations' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l5',
    moduleId: 'o6',
    orderIndex: 5,
    title: 'Inhaler, Insulin & Medication Teach-Back Coaching',
    summary:
      'Guide patients through multi-step device or regimen changes using collaborative teach-back rather than lecture style.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['E3 Checking Understanding', 'C2 Signposting'],
    errorGenomeFocus: ['eg_oet_07_info_dump_no_chunk_check', 'eg_oet_04_direct_imperative_advice'],
    coreSpiralBridges: [
      { coreUnitId: 'u14', coreLessonId: 'u14-l1', prerequisiteSkillLabel: 'Sequenced Process Coaching' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l6',
    moduleId: 'o6',
    orderIndex: 6,
    title: 'OARS Motivational Interviewing & Graded Modals for Resistant Patients',
    summary:
      'Negotiate smoking, diet, or adherence resistance without lecturing by pairing OARS reflections with graded modals.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['A3 Non-Judgemental Tone', 'A4 Respecting Autonomy'],
    errorGenomeFocus: ['eg_oet_04_direct_imperative_advice', 'eg_oet_06_robotic_empathy_template'],
    coreSpiralBridges: [
      { coreUnitId: 'u13', coreLessonId: 'u13-l2', prerequisiteSkillLabel: 'Collaborative Option Weighing' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l7',
    moduleId: 'o6',
    orderIndex: 7,
    title: 'SPIKES Framework for Breaking Difficult Clinical News',
    summary:
      'Deliver warning shots, allow therapeutic silence, check patient readiness, and co-plan immediate support steps.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 40,
    targetCriteria: ['A2/B2 Emotional Alignment', 'C2 Pacing', 'Intelligibility'],
    errorGenomeFocus: ['eg_oet_06_robotic_empathy_template', 'eg_oet_07_info_dump_no_chunk_check'],
    coreSpiralBridges: [
      { coreUnitId: 'u6', coreLessonId: 'u6-l2', prerequisiteSkillLabel: 'Calm High-Stakes Responses' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l8',
    moduleId: 'o6',
    orderIndex: 8,
    title: 'De-Escalating Frustrated Relatives, Delays & Error Inquiries',
    summary:
      'Stay calm and transparent when a family member challenges wait times, ward communication, or discharge timing.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['Appropriateness', 'A2–A4 Conflict Repair'],
    errorGenomeFocus: ['eg_oet_04_direct_imperative_advice', 'eg_oet_06_robotic_empathy_template'],
    coreSpiralBridges: [
      { coreUnitId: 'u5', coreLessonId: 'u5-l5', prerequisiteSkillLabel: 'Diplomatic De-Escalation' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l9',
    moduleId: 'o6',
    orderIndex: 9,
    title: 'Discharge Safety-Netting, Red Flags & Follow-Up Closure',
    summary:
      'Close consultations cleanly with specific red-flag triggers, written leaflet reinforcement, and warm summary checks.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 38,
    targetCriteria: ['E4–E5 Safety Netting', 'C3 Summarizing'],
    errorGenomeFocus: ['eg_oet_07_info_dump_no_chunk_check'],
    coreSpiralBridges: [
      { coreUnitId: 'u15', coreLessonId: 'u15-l2', prerequisiteSkillLabel: 'Clear "If..." Safety-Net Triggers' },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'o6-l10',
    moduleId: 'o6',
    orderIndex: 10,
    title: 'Dual-Card Back-to-Back 5-Minute OSCE Simulation (360+ Benchmark)',
    summary:
      'Run two consecutive 3m-prep + 5m-consultation OSCE cards with full Linguistic (0–6) and Clinical (0–3) scoring.',
    paper: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    estimatedTotalMin: 42,
    targetCriteria: ['All 9 Speaking Criteria', 'AHPRA 360+ Readiness'],
    errorGenomeFocus: [
      'eg_oet_01_jargon_leakage',
      'eg_oet_04_direct_imperative_advice',
      'eg_oet_05_compound_leading_questions',
      'eg_oet_07_info_dump_no_chunk_check',
    ],
    coreSpiralBridges: [
      { coreUnitId: 'u8', coreLessonId: 'u8-l1', prerequisiteSkillLabel: 'Natural Spoken Fluency' },
    ],
    contentStatus: 'authored',
  },
];

/* ============================================================================
 * O7 — 12 Clinical Specialty Lay-Register & Pharmacology Dossiers
 * ========================================================================== */

const O7_SPECIALTY_DOSSIERS: OetSpecialtyDossierSlot[] = [
  {
    id: 'o7-d1',
    moduleId: 'o7',
    orderIndex: 1,
    specialtyTitle: 'Cardiology & Hypertension',
    clinicalScope: 'Chest pain workup, blood pressure control, anticoagulation & heart failure care.',
    linkedModules: ['O2', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d1-p1',
        biomedicalTerm: 'Essential hypertension',
        patientLayPhrase: 'Consistently high blood pressure with no single outside cause',
        gradedModalFrame: 'Keeping your blood pressure steady would gently protect your heart and kidneys over time.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p2',
        biomedicalTerm: 'Exertional dyspnoea',
        patientLayPhrase: 'Getting short of breath when you climb stairs or walk briskly',
        gradedModalFrame: 'Could you tell me how far you can walk before your breathing feels tight?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p3',
        biomedicalTerm: 'Peripheral pitting oedema',
        patientLayPhrase: 'Fluid building up and causing swelling around your ankles',
        gradedModalFrame: 'Checking your ankles each evening can help us notice extra fluid early.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p4',
        biomedicalTerm: 'Anticoagulant therapy',
        patientLayPhrase: 'Blood-thinning tablets that stop dangerous clots from forming',
        gradedModalFrame: 'If you notice unusual bruising or nosebleeds that do not settle, please let us know promptly.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d2',
    moduleId: 'o7',
    orderIndex: 2,
    specialtyTitle: 'Respiratory & Asthma/COPD',
    clinicalScope: 'Inhaler technique, exacerbations, spirometry & smoking cessation support.',
    linkedModules: ['O2', 'O4', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d2-p1',
        biomedicalTerm: 'Bronchoconstriction',
        patientLayPhrase: 'Tightening and narrowing of the breathing tubes in your lungs',
        gradedModalFrame: 'Your reliever inhaler helps relax those tightened airways within a few minutes.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p2',
        biomedicalTerm: 'Productive cough with purulent sputum',
        patientLayPhrase: 'A chesty cough bringing up thick yellow or green phlegm',
        gradedModalFrame: 'Have you noticed any change in the colour or thickness of what you cough up?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p3',
        biomedicalTerm: 'Inhaled corticosteroid prophylaxis',
        patientLayPhrase: 'A daily preventer puffer that calms down swelling inside the airways',
        gradedModalFrame: 'Rinsing your mouth after using the preventer helps prevent throat irritation.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p4',
        biomedicalTerm: 'Oxygen saturation drop',
        patientLayPhrase: 'Lower oxygen levels reaching your bloodstream',
        gradedModalFrame: 'If your breathing feels harder even at rest, please seek urgent medical care straight away.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d3',
    moduleId: 'o7',
    orderIndex: 3,
    specialtyTitle: 'Endocrinology & Diabetes Care',
    clinicalScope: 'Glycaemic control, HbA1c reviews, hypoglycaemia safety & thyroid balance.',
    linkedModules: ['O4', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d3-p1',
        biomedicalTerm: 'Elevated HbA1c',
        patientLayPhrase: 'A three-month average showing higher blood sugar levels than our target',
        gradedModalFrame: 'Let us look together at one small daily meal or walking tweak that feels realistic for you.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p2',
        biomedicalTerm: 'Nocturnal hypoglycaemia',
        patientLayPhrase: 'Blood sugar dipping too low while you are asleep',
        gradedModalFrame: 'Keeping fast-acting glucose near your bed can give you quick peace of mind.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p3',
        biomedicalTerm: 'Peripheral neuropathy',
        patientLayPhrase: 'Reduced feeling or tingling in the nerves of your feet',
        gradedModalFrame: 'Checking the soles of your feet daily would help catch small blisters before they worsen.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p4',
        biomedicalTerm: 'Insulin titration',
        patientLayPhrase: 'Gradually adjusting your insulin dose in small safe steps',
        gradedModalFrame: 'Would you like to talk me through how you currently measure your evening dose?',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d4',
    moduleId: 'o7',
    orderIndex: 4,
    specialtyTitle: 'Nephrology & Electrolytes',
    clinicalScope: 'Chronic kidney monitoring, fluid balance, UTIs & nephrotoxic drug safety.',
    linkedModules: ['O2', 'O5'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d4-p1',
        biomedicalTerm: 'Declining eGFR',
        patientLayPhrase: 'Your kidneys filtering waste a little more slowly than before',
        gradedModalFrame: 'Regular blood checks allow us to protect your remaining kidney function early.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p2',
        biomedicalTerm: 'Nephrotoxic NSAIDs',
        patientLayPhrase: 'Over-the-counter anti-inflammatory painkillers that can strain the kidneys',
        gradedModalFrame: 'It would be safer to avoid ibuprofen and check with your pharmacist before starting painkillers.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p3',
        biomedicalTerm: 'Hyperkalaemia',
        patientLayPhrase: 'Too much potassium building up in your blood',
        gradedModalFrame: 'We may repeat your blood test this week to make sure your potassium returns to a safe range.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p4',
        biomedicalTerm: 'Dysuria & urinary frequency',
        patientLayPhrase: 'Stinging when you pass urine and needing the toilet more often',
        gradedModalFrame: 'If you develop fever or pain in your lower back, please contact the clinic the same day.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'o7-d5',
    moduleId: 'o7',
    orderIndex: 5,
    specialtyTitle: 'Gastroenterology & Hepatology',
    clinicalScope: 'Reflux, GI bleeding red flags, endoscopy prep & liver wellness.',
    linkedModules: ['O4', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d5-p1',
        biomedicalTerm: 'Gastro-oesophageal reflux',
        patientLayPhrase: 'Stomach acid washing back up into your food pipe and causing heartburn',
        gradedModalFrame: 'Avoiding heavy meals right before lying down can ease that burning feeling at night.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p2',
        biomedicalTerm: 'Melaena',
        patientLayPhrase: 'Very dark, black, tar-like stools that can signal stomach bleeding',
        gradedModalFrame: 'If you ever see black stools or feel faint, please attend the emergency department straight away.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p3',
        biomedicalTerm: 'Upper GI endoscopy',
        patientLayPhrase: 'A brief camera test looking gently down your food pipe and stomach',
        gradedModalFrame: 'What questions or worries do you have about having the camera test?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p4',
        biomedicalTerm: 'Hepatic steatosis',
        patientLayPhrase: 'Extra fat stored inside the liver cells',
        gradedModalFrame: 'Steady, gradual weight changes can actually help the liver clear much of that stored fat.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d6',
    moduleId: 'o7',
    orderIndex: 6,
    specialtyTitle: 'Neurology & Stroke Rehab',
    clinicalScope: 'Migraine, TIA/stroke safety-netting, seizure plans & dizziness workups.',
    linkedModules: ['O3', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d6-p1',
        biomedicalTerm: 'Transient ischaemic attack (TIA)',
        patientLayPhrase: 'A temporary dip in blood flow to part of the brain — an early warning sign',
        gradedModalFrame: 'Starting protective tablets promptly lowers the chance of a full stroke significantly.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p2',
        biomedicalTerm: 'Photophobia & visual aura',
        patientLayPhrase: 'Bright lights feeling painful with shimmering zig-zag lines before the headache',
        gradedModalFrame: 'Keeping a simple headache diary could help us spot your earliest triggers together.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p3',
        biomedicalTerm: 'Post-ictal drowsiness',
        patientLayPhrase: 'Deep tiredness and brief confusion while the brain recovers after a seizure',
        gradedModalFrame: 'Because of safety rules, we will also discuss the temporary driving pause and when you can resume.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p4',
        biomedicalTerm: 'Benign positional vertigo',
        patientLayPhrase: 'Brief spinning dizziness triggered by head turns from tiny inner-ear crystals',
        gradedModalFrame: 'Although spinning feels frightening, a simple guided head movement often resolves it quickly.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'o7-d7',
    moduleId: 'o7',
    orderIndex: 7,
    specialtyTitle: 'Pediatrics & Maternal Health',
    clinicalScope: 'Childhood fever, immunisation reassurance, dehydration & antenatal checks.',
    linkedModules: ['O4', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d7-p1',
        biomedicalTerm: 'Febrile convulsion',
        patientLayPhrase: 'A short fit triggered by a sudden rise in temperature in a young child',
        gradedModalFrame: 'Seeing your child shake like that is terrifying, yet simple fever fits rarely cause lasting harm.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p2',
        biomedicalTerm: 'Oral rehydration therapy',
        patientLayPhrase: 'Small, frequent sips of salt-and-sugar fluid to replace what was lost',
        gradedModalFrame: 'If she has fewer wet nappies or becomes unusually sleepy, please bring her back urgently.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p3',
        biomedicalTerm: 'Gestational anaemia',
        patientLayPhrase: 'Low iron stores during pregnancy causing extra fatigue',
        gradedModalFrame: 'Taking the iron tablet with a small glass of orange juice can help your body absorb it better.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p4',
        biomedicalTerm: 'Antipyretic weight-based dosing',
        patientLayPhrase: 'Fever medicine measured accurately for your child’s current weight',
        gradedModalFrame: 'Let us write the exact millilitre dose on your home card so it is easy to check at night.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d8',
    moduleId: 'o7',
    orderIndex: 8,
    specialtyTitle: 'Orthopedics & Musculoskeletal Rehab',
    clinicalScope: 'Fracture discharge, osteoarthritis pacing, post-op mobility & DVT alerts.',
    linkedModules: ['O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d8-p1',
        biomedicalTerm: 'Weight-bearing as tolerated',
        patientLayPhrase: 'Putting gentle weight on your leg only as far as comfort safely allows',
        gradedModalFrame: 'Our physiotherapist can practise stair transfers with you before you head home.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p2',
        biomedicalTerm: 'Deep vein thrombosis prophylaxis',
        patientLayPhrase: 'Steps like leg exercises and compression stockings to prevent leg clots after surgery',
        gradedModalFrame: 'Please seek urgent review if one calf becomes hot, swollen, or tender.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p3',
        biomedicalTerm: 'Degenerative osteoarthritis',
        patientLayPhrase: 'Gradual wear-and-tear thinning of the smooth cushion inside the joint',
        gradedModalFrame: 'Gentle strengthening around the knee can take real pressure off the joint surface.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p4',
        biomedicalTerm: 'Neurovascular cast check',
        patientLayPhrase: 'Checking that your toes stay warm, pink, and able to wiggle comfortably',
        gradedModalFrame: 'If the plaster feels tight or your toes tingle, come straight back so we can loosen it.',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'o7-d9',
    moduleId: 'o7',
    orderIndex: 9,
    specialtyTitle: 'Oncology & Palliative Communication',
    clinicalScope: 'Biopsy waiting anxiety, SPIKES breaking news, symptom relief & family support.',
    linkedModules: ['O3', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d9-p1',
        biomedicalTerm: 'Histopathology biopsy result',
        patientLayPhrase: 'Laboratory check of the tiny tissue sample under a microscope',
        gradedModalFrame: 'Would you like to go through the main findings first, or pause and ask questions as we go?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p2',
        biomedicalTerm: 'Palliative symptom management',
        patientLayPhrase: 'Active care focused on keeping you comfortable, calm, and supported at home',
        gradedModalFrame: 'Palliative support works alongside your team so pain and nausea never go unmanaged.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p3',
        biomedicalTerm: 'Febrile neutropenia alert',
        patientLayPhrase: 'A high temperature when chemotherapy temporarily lowers infection-fighting cells',
        gradedModalFrame: 'Even a mild fever of 38°C or chills needs immediate hospital assessment the same hour.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p4',
        biomedicalTerm: 'Multidisciplinary tumour board',
        patientLayPhrase: 'A team of cancer specialists reviewing your scans together to choose the safest plan',
        gradedModalFrame: 'Who would you like to have with you at your next clinic review?',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d10',
    moduleId: 'o7',
    orderIndex: 10,
    specialtyTitle: 'Mental Health & Stress Support',
    clinicalScope: 'Low mood, insomnia, anxiety counselling, antidepressant expectations & safety.',
    linkedModules: ['O4', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d10-p1',
        biomedicalTerm: 'Somatic anxiety symptoms',
        patientLayPhrase: 'Real physical signs of stress such as a racing heart or tight shoulders',
        gradedModalFrame: 'Thank you for sharing how exhausting these past weeks have felt for you.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p2',
        biomedicalTerm: 'SSRI therapeutic latency',
        patientLayPhrase: 'The two to four weeks mood tablets usually need before full benefit appears',
        gradedModalFrame: 'We will check in after two weeks so you are never left managing side effects alone.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p3',
        biomedicalTerm: 'Cognitive behavioural therapy',
        patientLayPhrase: 'Practical talking sessions that help break unhelpful worry and sleep cycles',
        gradedModalFrame: 'How do you feel about combining talking support with gentle sleep routines?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p4',
        biomedicalTerm: 'Crisis safety plan',
        patientLayPhrase: 'Clear numbers and people you can reach at any hour if thoughts feel overwhelming',
        gradedModalFrame: 'You do not have to carry this by yourself — let us note your trusted contacts together.',
        speakerGender: 'male',
      },
    ],
  },
  {
    id: 'o7-d11',
    moduleId: 'o7',
    orderIndex: 11,
    specialtyTitle: 'Peri-Operative & Wound Care',
    clinicalScope: 'Pre-op fasting, consent explanations, surgical site infection checks & dressings.',
    linkedModules: ['O2', 'O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d11-p1',
        biomedicalTerm: 'Pre-operative nil by mouth',
        patientLayPhrase: 'Keeping your stomach empty before anaesthetic so your lungs stay protected',
        gradedModalFrame: 'You may take small sips of plain water until two hours before arrival unless told otherwise.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p2',
        biomedicalTerm: 'Surgical site erythema & exudate',
        patientLayPhrase: 'Spreading redness, warmth, or cloudy fluid leaking from the healing cut',
        gradedModalFrame: 'Keeping the dressing clean and dry for 48 hours helps the wound seal neatly.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p3',
        biomedicalTerm: 'Analgesic multimodal plan',
        patientLayPhrase: 'Layering safe pain relief at regular intervals before discomfort builds up',
        gradedModalFrame: 'Staying ahead of soreness makes it much easier to breathe deeply and move gently.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p4',
        biomedicalTerm: 'Informed procedural consent',
        patientLayPhrase: 'Talking through benefits, risks, and alternatives so you can decide freely',
        gradedModalFrame: 'Before you sign anything, what part of the recovery feels least clear right now?',
        speakerGender: 'female',
      },
    ],
  },
  {
    id: 'o7-d12',
    moduleId: 'o7',
    orderIndex: 12,
    specialtyTitle: 'Polypharmacy & Geriatric Continuity',
    clinicalScope: 'Falls prevention, Webster/blister packs, deprescribing & carer handovers.',
    linkedModules: ['O5', 'O6'],
    contentStatus: 'preview_ready',
    previewPairs: [
      {
        id: 'o7-d12-p1',
        biomedicalTerm: 'Orthostatic hypotension',
        patientLayPhrase: 'A brief drop in blood pressure causing light-headedness when standing up quickly',
        gradedModalFrame: 'Sitting on the edge of the bed for thirty seconds before standing can steady your balance.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p2',
        biomedicalTerm: 'Medication reconciliation',
        patientLayPhrase: 'Checking every tablet and supplement together so nothing clashes or doubles up',
        gradedModalFrame: 'Would a weekly pharmacy blister pack make morning and evening tablets simpler to track?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p3',
        biomedicalTerm: 'Anticholinergic burden',
        patientLayPhrase: 'Side effects from certain older tablets that can cause dry mouth or muddled thinking',
        gradedModalFrame: 'Reviewing one tablet at a time with your GP could keep your mind sharper and steadier.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p4',
        biomedicalTerm: 'Home falls-hazard audit',
        patientLayPhrase: 'Checking loose rugs, dim hallways, and bathroom rails to keep home movement safe',
        gradedModalFrame: 'With your permission, an occupational therapist can visit and suggest simple adjustments.',
        speakerGender: 'male',
      },
    ],
  },
];

/* ============================================================================
 * O8 — 6 Capstone Recall Vault & 185-Minute OET Mock Arena Modes
 * ========================================================================== */

const O8_MOCK_SLOTS: OetRecallMockSlot[] = [
  {
    id: 'o8-m1',
    moduleId: 'o8',
    orderIndex: 1,
    title: 'Spaced Clinical Error-Genome Vault (1d -> 3d -> 7d -> 14d)',
    mode: 'spaced_recall_vault',
    durationMin: 12,
    professionScope: 'All 12 Professions',
    summary:
      'Review missed EG-OET-01..12 clinical rules on an expanding spaced schedule until every habit shifts to Grade B+.',
    contentStatus: 'upcoming',
  },
  {
    id: 'o8-m2',
    moduleId: 'o8',
    orderIndex: 2,
    title: 'Full 185-Minute OET Medicine Simulation (All 4 Sub-Tests)',
    mode: 'full_mock_medicine',
    durationMin: 185,
    professionScope: 'Medicine (Doctors)',
    summary:
      'Complete timed Listening (40m), Reading Part A+B+C (60m), Medicine Case-Note Writing (45m), and Dual OSCE Speaking (20m).',
    contentStatus: 'upcoming',
  },
  {
    id: 'o8-m3',
    moduleId: 'o8',
    orderIndex: 3,
    title: 'Full 185-Minute OET Nursing Simulation (All 4 Sub-Tests)',
    mode: 'full_mock_nursing',
    durationMin: 185,
    professionScope: 'Nursing & Midwifery',
    summary:
      'Complete timed Listening, Reading, Nursing Discharge/Community Writing, and Dual Patient-Care Role-Play.',
    contentStatus: 'upcoming',
  },
  {
    id: 'o8-m4',
    moduleId: 'o8',
    orderIndex: 4,
    title: 'Reading Part A 15-Minute High-Speed Clinical Blitz',
    mode: 'reading_part_a_blitz',
    durationMin: 15,
    professionScope: 'All 12 Professions',
    summary:
      'Back-to-back 20-question 4-text clinical lookup sprint calibrated to AHPRA 360+ pacing.',
    contentStatus: 'upcoming',
  },
  {
    id: 'o8-m5',
    moduleId: 'o8',
    orderIndex: 5,
    title: 'Case-Note Triage Gauntlet (5m Read + 40m Letter)',
    mode: 'case_note_triage_gauntlet',
    durationMin: 45,
    professionScope: 'Medicine & Nursing Switched',
    summary:
      'Timed subtraction-first case-note selection and 180–200 word letter drafting evaluated on all 6 Writing criteria.',
    contentStatus: 'upcoming',
  },
  {
    id: 'o8-m6',
    moduleId: 'o8',
    orderIndex: 6,
    title: 'Dual-Card OSCE Speaking Arena (1-on-1 AI & 2-Up Co-Op)',
    mode: 'dual_card_osce',
    durationMin: 20,
    professionScope: 'Medicine & Nursing Switched',
    summary:
      'Two 3-minute prep + 5-minute consultation role-plays scored on Linguistic (0–6) and Calgary-Cambridge Clinical (A–E) rubrics.',
    contentStatus: 'upcoming',
  },
];

/* ============================================================================
 * Complete 8-Module O1–O8 Catalog (44 Skill Lessons + 12 Dossiers + 6 Modes)
 * ========================================================================== */

export const OET_MODULE_CATALOG: readonly OetModuleCatalog[] = [
  {
    id: 'o1',
    orderIndex: 1,
    code: 'O1',
    stageNumber: 1,
    title: 'Clinical Orientation, Regulatory Cutoffs & Diagnostic Triage',
    subtitle: '2026 regulator rules, OPD habit unlearning, Calgary-Cambridge A–E & time pacing',
    paperFocus: 'orientation',
    trackScope: 'shared',
    deliveryWave: 1,
    lessons: O1_LESSONS,
  },
  {
    id: 'o2',
    orderIndex: 2,
    code: 'O2',
    stageNumber: 2,
    title: 'Expeditious Clinical Lookup — Reading Part A',
    subtitle: '15-minute 4-text clinical lookup sprint ladder (shared across all 12 professions)',
    paperFocus: 'reading_part_a',
    trackScope: 'shared',
    deliveryWave: 2,
    lessons: O2_LESSONS,
  },
  {
    id: 'o3',
    orderIndex: 3,
    code: 'O3',
    stageNumber: 3,
    title: 'Workplace Directives & Clinical Stance — Reading Parts B & C',
    subtitle: 'Hospital SOPs, memos, hedged clinical attitude & reference chains (shared)',
    paperFocus: 'reading_parts_bc',
    trackScope: 'shared',
    deliveryWave: 2,
    lessons: O3_LESSONS,
  },
  {
    id: 'o4',
    orderIndex: 4,
    code: 'O4',
    stageNumber: 4,
    title: 'Consultation Ear & Pragmatic Stance — Listening Parts A, B & C',
    subtitle: 'Real-time consultation note capture, 6-bucket spelling, 15s handovers & stance (shared)',
    paperFocus: 'listening',
    trackScope: 'shared',
    deliveryWave: 2,
    lessons: O4_LESSONS,
  },
  {
    id: 'o5',
    orderIndex: 5,
    code: 'O5',
    stageNumber: 5,
    title: 'Case-Note Triage & Clinical Letter Craft — Writing',
    subtitle: 'Profession-switched Medicine & Nursing referral, transfer, discharge & lay letters',
    paperFocus: 'writing',
    trackScope: 'profession_switched',
    deliveryWave: 3,
    lessons: O5_LESSONS,
  },
  {
    id: 'o6',
    orderIndex: 6,
    code: 'O6',
    stageNumber: 6,
    title: 'Patient-Centered Role-Play & OSCE Co-Op — Speaking',
    subtitle: 'Profession-switched Calgary-Cambridge A–E consultations, SPIKES, OARS & teach-back',
    paperFocus: 'speaking',
    trackScope: 'profession_switched',
    deliveryWave: 4,
    lessons: O6_LESSONS,
  },
  {
    id: 'o7',
    orderIndex: 7,
    code: 'O7',
    stageNumber: 7,
    title: 'Clinical Lay-Register & Pharmacology Lexis Vault',
    subtitle: '12 specialty biomedical-to-lay translation dossiers with graded collaborative frames',
    paperFocus: 'lexis_vault',
    trackScope: 'shared',
    deliveryWave: 5,
    specialtyDossiers: O7_SPECIALTY_DOSSIERS,
  },
  {
    id: 'o8',
    orderIndex: 8,
    code: 'O8',
    stageNumber: 8,
    title: 'Spaced Clinical Error Vault & Full 185-Minute OET Mock Arena',
    subtitle: '1d–14d EG-OET spaced recall vault, Part A blitz, triage gauntlet & dual OSCE mocks',
    paperFocus: 'recall_mock',
    trackScope: 'profession_switched',
    deliveryWave: 5,
    mockSlots: O8_MOCK_SLOTS,
  },
];

/* ============================================================================
 * Authored 5-Stage Clinical Apprenticeship Lessons: O1-L1 .. O1-L4
 * ========================================================================== */

export const OET_AUTHORED_LESSONS_BY_ID: Record<string, OetAuthoredLessonEntry> = {
  'o1-l1': {
    slot: O1_LESSONS[0]!,
    content: {
      wardBriefing: {
        clinicalContextLabel: 'International Medical & Nursing Licensure Strategy',
        examPaperLabel: 'All 4 OET Sub-Tests (L · R · W · S)',
        timeBudgetLabel: '35 min interactive briefing + regulatory simulator',
        targetCriteria: [
          'Independent 0–500 Paper Scoring',
          '2026 Regulator Cutoffs',
          'Two-Sitting Floor Protection',
        ],
        cPlusPlateauTrap:
          'Assuming a strong 420 in Listening or Reading averages out a 340 in Writing or Speaking, or booking OET@Home for a regulator (such as AHPRA, IMC, or NMBI) that only accepts test-venue results.',
        gradeBPlusClinicalShift:
          'Treat every sub-test as an independent clinical safety gate with zero overall average, verify your exact 2026 regulator cutoffs (including AHPRA’s 360 Reading & Speaking rule), and protect every single-sitting or two-sitting minimum floor.',
        briefingAudioScript:
          'Welcome to OET Lesson 1. Unlike academic English tests, OET never calculates an overall average across the four sub-tests. A 430 in Listening cannot rescue a 340 in Writing. In 2026, knowing your exact regulator rule—especially Australia AHPRA’s 360 Reading and Speaking threshold and venue-only rule—saves months of costly re-sits.',
        strategyMicroCheck: {
          question:
            'A doctor applying to Australia AHPRA scores Listening 410, Reading 350, Writing 390, and Speaking 350 at an official venue. What is the true regulatory outcome?',
          trapOption:
            'Pass — the 375 average is comfortably above Grade B (350) across all four papers.',
          shiftOption:
            'Not yet passed — AHPRA’s April 2026 standard requires 360 in both Reading and Speaking, and OET never averages across papers.',
          explanation:
            'OET has no overall composite average. Effective 23 April 2026, Australia AHPRA requires L 350, R 360, W 350, and S 360 (at an official venue, not OET@Home).',
        },
        coreSpiralBridges: O1_LESSONS[0]!.coreSpiralBridges,
        urduBriefingGloss:
          'او ای ٹی میں چاروں پرچوں کا مجموعی اوسط نہیں ہوتا۔ ہر پرچے میں متعلقہ ریگولیٹر کا کم از کم اسکور الگ سے پورا کرنا ضروری ہے، مثلاً آسٹریلیا AHPRA کے لیے ریڈنگ اور اسپیکنگ میں 360 اور سینٹر پر امتحان لازمی ہے۔',
      },
      pragmaticShift: {
        title: 'From "Overall Average Thinking" to Regulatory Gate Precision',
        clinicalRationale:
          'Many clinicians prepare for OET like a general English test, pouring extra weeks into Listening when their true licensing bottleneck is a 10-point gap on Purpose (Writing) or Reading Part A speed.',
        opdTrapSpecimen: {
          label: 'Common Candidate Misconception (Costs Re-Sit Fees)',
          quote:
            'I got 400 in Listening, 380 in Reading, 370 in Writing, and 340 in Speaking for UK GMC, so I will just retake Speaking next month and combine both certificates.',
          whyItLosesMarks:
            'UK GMC strictly requires 350 in all four sub-tests within ONE single sitting. Combining two sittings is invalid for GMC and US ECFMG.',
        },
        patientCenteredModel: {
          label: 'High-Precision 2026 Regulatory Study Plan (Grade B+ Mindset)',
          quote:
            'Because UK GMC requires 350 across all four sub-tests in a single sitting, I must stabilize my weakest paper—Speaking clinical communication—above 370 before booking my sitting.',
          speakerGender: 'female',
          whyItScoresGradeBPlus:
            'Builds a 20-point safety margin on the bottleneck sub-test and aligns exam booking directly with regulator sitting and venue laws.',
        },
        urduContrastiveNote:
          'برطانیہ GMC اور امریکہ ECFMG میں چاروں پرچے ایک ہی سٹنگ میں پاس کرنا لازمی ہے، جبکہ UK NMC اور AHPRA میں 12 ماہ کے اندر دو سٹنگز ملانے کی اجازت صرف مخصوص کم از کم فلور برقرار رکھنے پر ملتی ہے۔',
        keyTakeawayRule:
          'Verify 3 regulatory facts before Day 1 of prep: (1) per-paper cutoffs, (2) single-sitting vs. 2-sitting floors, and (3) whether OET@Home is accepted.',
        verificationCheck: {
          question:
            'Which regulator accepts 2-sitting clubbing within 12 months ONLY if Reading stays >= 340, Listening >= 320, Writing >= 350, and Speaking >= 350 in BOTH sittings at an approved venue?',
          options: [
            'UK General Medical Council (GMC)',
            'Australia AHPRA (effective 23 April 2026)',
            'US ECFMG (2027 Pathways)',
          ],
          correctAnswer: 'Australia AHPRA (effective 23 April 2026)',
          explanation:
            'UK GMC and US ECFMG are strictly single-sitting. Australia AHPRA allows 2 sittings within 12 months at an official venue (no OET@Home) with strict floors of L 320, R 340, W 350, S 350 across both sittings.',
        },
      },
      triageSprint: {
        title: 'Rapid Regulatory Policy Triage',
        instruction:
          'Classify each exam booking or score scenario as Compliant Pass or Regulatory Block.',
        categories: ['Compliant Pass', 'Regulatory Block'],
        items: [
          {
            id: 'o1-l1-t1',
            clinicalSnippet:
              'UK NMC Nurse: Sitting 1 (L 310, R 360, W 350, S 360) + Sitting 2 six months later (L 360, R 350, W 260, S 350) at computer venue.',
            contextTag: 'UK NMC · Two Sittings',
            correctCategory: 'Compliant Pass',
            criterionCode: 'NMC Clubbing',
            explanation:
              'Best scores meet L 350 / R 350 / W 300 / S 350, and both sittings stay above NMC’s mandatory floors (L/R/S >= 300, W >= 250).',
          },
          {
            id: 'o1-l1-t2',
            clinicalSnippet:
              'Australia AHPRA Doctor: Single sitting L 370, R 380, W 360, S 370 taken via OET@Home from Islamabad.',
            contextTag: 'AHPRA · Delivery Mode',
            correctCategory: 'Regulatory Block',
            criterionCode: 'Venue Rule',
            explanation:
              'Even with strong 360–380 scores, Australia AHPRA does NOT accept OET@Home. Candidates must sit OET on Paper or Computer at a venue.',
          },
          {
            id: 'o1-l1-t3',
            clinicalSnippet:
              'US ECFMG Applicant: Single sitting L 360, R 350, W 310, S 360 taken at an official test centre.',
            contextTag: 'US ECFMG · Single Sitting',
            correctCategory: 'Compliant Pass',
            criterionCode: 'ECFMG 2027',
            explanation:
              'US ECFMG requires 350 in L/R/S and 300 (C+) in Writing in one sitting. 310 in Writing passes cleanly.',
          },
          {
            id: 'o1-l1-t4',
            clinicalSnippet:
              'UK NMC Nurse: Sitting 1 (L 350, R 360, W 320, S 360) + Sitting 2 (L 290, R 360, W 310, S 360) — wait: Sitting 1 already met every target!',
            contextTag: 'UK NMC · Single Sitting Check',
            correctCategory: 'Compliant Pass',
            criterionCode: 'Single Sitting Valid',
            explanation:
              'Sitting 1 alone already achieved 350 L / 360 R / 320 W / 360 S, so no second sitting clubbing is required.',
          },
        ],
      },
      clinicalStudio: {
        kind: 'orientation_simulator',
        title: '2026 Regulatory Verdict & Non-Compensatory Gate Simulator',
        instructions:
          'Diagnose all 4 real candidate score profiles accurately (75%+ to pass Stage 4).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'o1-l1-s1',
            scenarioTitle: 'Case 1 — UK GMC Single-Sitting Gate',
            clinicalCase:
              'Dr. Bilal scored L 380, R 370, W 350, S 340 in June, and L 340, R 360, W 350, S 380 in July for UK GMC registration.',
            options: [
              'Passes UK GMC because his combined best is 380/370/350/380',
              'Fails UK GMC because GMC prohibits 2-sitting clubbing and neither sitting achieved 350 on all four papers',
              'Passes UK GMC if both sittings were at a computer venue',
              'Passes UK GMC with an exemption for Speaking',
            ],
            correctAnswer:
              'Fails UK GMC because GMC prohibits 2-sitting clubbing and neither sitting achieved 350 on all four papers',
            criterionTag: 'GMC Single Sitting',
            explanation:
              'UK GMC mandates >= 350 in all four papers inside a single test sitting.',
          },
          {
            id: 'o1-l1-s2',
            scenarioTitle: 'Case 2 — Australia AHPRA Post-April 2026 Rule',
            clinicalCase:
              'Dr. Sana sat OET on Computer at a venue for AHPRA and earned L 360, R 350, W 360, S 360.',
            options: [
              'Passes AHPRA because every sub-test is Grade B (350+)',
              'Fails AHPRA because Reading is 350, which is 10 points below AHPRA’s 360 Reading cutoff',
              'Fails AHPRA because Writing requires 370',
              'Fails AHPRA because Computer tests are rejected',
            ],
            correctAnswer:
              'Fails AHPRA because Reading is 350, which is 10 points below AHPRA’s 360 Reading cutoff',
            criterionTag: 'AHPRA 360 R/S',
            explanation:
              'Effective 23 April 2026, AHPRA requires L 350, R 360, W 350, and S 360. Sana can use a second venue sitting within 12 months because her Sitting 1 scores all stay above AHPRA’s floors (L 320, R 340, W 350, S 350).',
          },
          {
            id: 'o1-l1-s3',
            scenarioTitle: 'Case 3 — Writing Non-Compensatory Purpose Cap',
            clinicalCase:
              'A doctor writes flawless grammar (Language 6/7, Genre 6/7, Layout 6/7, Content 5/7, Conciseness 5/7) totaling 29/38, but buries the referral request until the final sentence (Purpose 1/3). What happens to the Writing score?',
            options: [
              'Scores 380 (Grade B) because 29/38 is high',
              'Caps at 340 (Grade C+) because Purpose < 2 triggers a non-compensatory ceiling',
              'Automatically scores 200 (Grade C)',
              'Receives bonus points for strong grammar',
            ],
            correctAnswer:
              'Caps at 340 (Grade C+) because Purpose < 2 triggers a non-compensatory ceiling',
            criterionTag: 'Writing Purpose Gate',
            explanation:
              'OET Writing is non-compensatory: burying the reader’s immediate clinical action (Purpose < 2/3) traps even fluent writers at 330–340 (C+).',
          },
          {
            id: 'o1-l1-s4',
            scenarioTitle: 'Case 4 — UK NMC Floor Protection',
            clinicalCase:
              'Nurse Ayesha needs UK NMC registration. Sitting 1: L 360, R 360, W 310, S 330. Sitting 2 (4 months later): L 350, R 350, W 240, S 360.',
            options: [
              'Passes NMC because her best scores are 360/360/310/360',
              'Fails NMC because Sitting 2 Writing (240) breached the mandatory 250 two-sitting Writing floor',
              'Fails NMC because Speaking needed 370',
              'Passes NMC because Writing is waived on the second sitting',
            ],
            correctAnswer:
              'Fails NMC because Sitting 2 Writing (240) breached the mandatory 250 two-sitting Writing floor',
            criterionTag: 'NMC Floor Rule',
            explanation:
              'Never neglect already-passed papers on a second sitting! UK NMC disqualifies clubbing if Writing drops below 250 or L/R/S drops below 300 in either sitting.',
          },
        ],
      },
      genomeRecall: {
        title: '90-Second Regulatory & Scoring Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'o1-l1-r1',
            question:
              'Which official OET letter grade corresponds to a scaled score of 340?',
            options: ['Grade B', 'Grade C+', 'Grade C', 'Grade A'],
            correctAnswer: 'Grade C+',
            errorGenomeId: 'eg_oet_03_buried_letter_purpose',
            explanation:
              '300–340 is Grade C+; Grade B starts strictly at 350 (350–440).',
          },
          {
            id: 'o1-l1-r2',
            question:
              'Which statement about Australia AHPRA’s 2026 OET policy is accurate?',
            options: [
              'AHPRA accepts OET@Home with 350 across all four sub-tests',
              'AHPRA requires 350 L/W and 360 R/S at a test venue and rejects OET@Home',
              'AHPRA prohibits combining two sittings under any circumstances',
              'AHPRA averages all four sub-tests to a single composite score',
            ],
            correctAnswer:
              'AHPRA requires 350 L/W and 360 R/S at a test venue and rejects OET@Home',
            errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
            explanation:
              'AHPRA requires 350 L/W and 360 R/S at an official paper or computer venue (no OET@Home) and allows 2 sittings within 12 months with strict floors.',
          },
          {
            id: 'o1-l1-r3',
            question:
              'Why can a fluent clinician still score 340 (C+) on OET Writing despite 6/7 in Language?',
            options: [
              'Because the letter was 190 words long',
              'Because Purpose scored below 2/3 or multiple criteria dropped below 5/7',
              'Because the clinician wrote in Australian rather than British spelling',
              'Because OET deducts marks for using paragraph breaks',
            ],
            correctAnswer:
              'Because Purpose scored below 2/3 or multiple criteria dropped below 5/7',
            errorGenomeId: 'eg_oet_03_buried_letter_purpose',
            explanation:
              'OET Writing is non-compensatory; burying the referral purpose or dumping irrelevant notes caps the score at 340.',
          },
        ],
      },
    },
  },

  'o1-l2': {
    slot: O1_LESSONS[1]!,
    content: {
      wardBriefing: {
        clinicalContextLabel: 'Unlearning High-Volume OPD & Essay Reflexes',
        examPaperLabel: 'Writing (Case-Note Triage) & Speaking (Collaborative Tone)',
        timeBudgetLabel: '35 min contrastive workshop',
        targetCriteria: ['Purpose (0–3)', 'Conciseness & Clarity', 'Appropriateness (A3–A4)'],
        cPlusPlateauTrap:
          'Copying every case-note date in chronological diary order ("On 12 Jan... On 18 Feb... On 4 Mar...") and speaking to patients with flat ward directives ("You must stop eating fried food and take this tablet regularly").',
        gradeBPlusClinicalShift:
          'Apply Subtraction-First Triage (cut 55–65% of case notes irrelevant to the recipient’s action), open Paragraph 1 with the exact clinical request, and switch from imperatives to collaborative graded modals.',
        briefingAudioScript:
          'Welcome to Lesson 2. South Asian clinicians are clinically sharp, yet busy outpatient wards train two habits that quietly cost OET marks: chronological case-note copying in Writing and direct imperative orders in Speaking. Today we rewire both into Grade B-plus clinical communication.',
        strategyMicroCheck: {
          question:
            'You are writing a discharge letter to a community nurse for post-op wound care on Mrs. Malik’s knee. Which case note should you OMIT?',
          trapOption:
            'Keep her 2004 childhood appendicectomy and normal admission sodium (139 mmol/L) so the letter looks complete.',
          shiftOption:
            'Omit the 2004 appendicectomy and normal admission sodium; keep only the knee incision status, dressing schedule, DVT prophylaxis, and mobility support.',
          explanation:
            'OET Conciseness & Clarity actively penalizes copying irrelevant normal labs and unrelated remote history that distract the recipient.',
        },
        coreSpiralBridges: O1_LESSONS[1]!.coreSpiralBridges,
        urduBriefingGloss:
          'او ای ٹی رائٹنگ میں ہر تاریخ اور نارمل رپورٹ نقل کرنے سے نمبر کٹتے ہیں۔ صرف وہی معلومات لکھیں جو موصول کنندہ کے فوری کلینیکل عمل کے لیے ضروری ہوں، اور اسپیکنگ میں حکم دینے کے بجائے باہمی مشورے والا انداز اپنائیں۔',
      },
      pragmaticShift: {
        title: 'Direct OPD Command vs. Collaborative Patient Partnership',
        clinicalRationale:
          'In busy South Asian clinics, brief imperative advice is seen as caring efficiency. Under OET’s Calgary-Cambridge rubric (A3/A4 & Appropriateness), unmitigated imperatives sound authoritarian and suppress patient autonomy.',
        opdTrapSpecimen: {
          label: 'Grade C+ OPD Reflex (Loses A3/A4 & Appropriateness)',
          quote:
            'Mr. Raza, your sugar is dangerously uncontrolled. You must stop eating rice and sweets immediately, and never miss your metformin again or your kidneys will fail.',
          whyItLosesMarks:
            'Uses lecturing imperatives ("must stop", "never miss") and fear-based scolding without exploring barriers or inviting collaboration.',
        },
        patientCenteredModel: {
          label: 'Grade B+ Collaborative Clinical Framing',
          quote:
            'Mr. Raza, your recent blood sugar reading is higher than we would like, and I want to help protect your kidneys long term. What feels hardest about managing your tablets and meals during a busy week?',
          speakerGender: 'male',
          whyItScoresGradeBPlus:
            'Shares the clinical reason calmly, avoids blame, and invites the patient’s perspective before co-designing a realistic plan.',
        },
        urduContrastiveNote:
          'اردو میں "آپ کو ہر حال میں چاول چھوڑنے ہوں گے" خیرخواہی سمجھی جاتی ہے، لیکن او ای ٹی میں سخت حکم کے بجائے نرم تجویز (graded modals) اور مریض کی مشکل سمجھنا گریڈ B اور A دلاتا ہے۔',
        keyTakeawayRule:
          'In Writing: cut everything that does not change the recipient’s action. In Speaking: replace "You must..." with "It could really help if..." + an autonomy check.',
        verificationCheck: {
          question:
            'Which opening sentence scores 3/3 for OET Writing Purpose in an urgent cardiology referral?',
          options: [
            'Mr. Tariq is a 61-year-old retired accountant who lives with his wife in Lahore and has smoked for 20 years.',
            'I am writing to urgently refer Mr. Tariq, a 61-year-old man, for same-day cardiology assessment following new-onset exertional chest pain and ischaemic ECG changes.',
            'Thank you for reading this letter regarding Mr. Tariq, whose past medical history I have summarized chronologically below.',
          ],
          correctAnswer:
            'I am writing to urgently refer Mr. Tariq, a 61-year-old man, for same-day cardiology assessment following new-onset exertional chest pain and ischaemic ECG changes.',
          explanation:
            'Sentence 1 immediately delivers urgency ("urgently refer... same-day cardiology assessment"), patient identity, and primary clinical trigger.',
        },
      },
      triageSprint: {
        title: 'Subtraction-First Case-Note & Tone Triage',
        instruction:
          'Tag each clinical note or spoken utterance for a GP Discharge Letter / Consultation.',
        categories: ['Keep / Grade B+', 'Omit Distractor', 'Rewrite Tone'],
        items: [
          {
            id: 'o1-l2-t1',
            clinicalSnippet:
              'Case note: "Penicillin allergy — hives and lip swelling in 2019" (discharge letter to GP managing ongoing skin infection).',
            contextTag: 'Writing Content',
            correctCategory: 'Keep / Grade B+',
            criterionCode: 'Content Safety',
            explanation:
              'Drug allergies with anaphylactoid features are safety-critical whenever the recipient may prescribe.',
          },
          {
            id: 'o1-l2-t2',
            clinicalSnippet:
              'Case note: "Patient’s sister lives in Canada; routine serum potassium 4.1 mmol/L (normal)" (orthopedic cast discharge).',
            contextTag: 'Writing Conciseness',
            correctCategory: 'Omit Distractor',
            criterionCode: 'Conciseness',
            explanation:
              'Unrelated family geography and normal routine labs bloat word count and lower Conciseness & Clarity.',
          },
          {
            id: 'o1-l2-t3',
            clinicalSnippet:
              'Spoken line: "Why didn’t you take your inhaler properly? You have to use it twice a day without excuses."',
            contextTag: 'Speaking Appropriateness',
            correctCategory: 'Rewrite Tone',
            criterionCode: 'A3/A4 Autonomy',
            explanation:
              'Judgemental "Why didn’t you..." questioning damages rapport; switch to neutral curiosity ("Many people find twice-daily puffers tricky—what gets in the way for you?").',
          },
          {
            id: 'o1-l2-t4',
            clinicalSnippet:
              'Spoken line: "How would you feel about trying a simple evening reminder on your phone for the next two weeks?"',
            contextTag: 'Speaking Collaboration',
            correctCategory: 'Keep / Grade B+',
            criterionCode: 'A4 Partnership',
            explanation:
              'Graded collaborative phrasing respects autonomy and invites realistic shared planning.',
          },
        ],
      },
      clinicalStudio: {
        kind: 'orientation_simulator',
        title: 'Habit Rewiring Clinical Decision Studio',
        instructions:
          'Resolve 4 common South Asian OPD & academic essay traps cleanly (75%+ to pass).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'o1-l2-s1',
            scenarioTitle: 'Case 1 — Transforming a Known-Case Update',
            clinicalCase:
              'You are writing back to Mr. Iqbal’s regular GP who referred him to your diabetes clinic 3 months ago. How should you handle his baseline 2018 diagnosis details?',
            options: [
              'Repeat every 2018 baseline blood test and demographic detail to reach 200 words',
              'Briefly acknowledge the shared diagnosis and focus tightly on interval HbA1c change, metformin adjustment, and 3-month GP review plan',
              'Use dramatic academic linkers like "Furthermore, it is indubitable that..."',
              'List every visit date in strict chronological order without grouping',
            ],
            correctAnswer:
              'Briefly acknowledge the shared diagnosis and focus tightly on interval HbA1c change, metformin adjustment, and 3-month GP review plan',
            criterionTag: 'Conciseness & Clarity',
            explanation:
              'For a known recipient, repeating already-known baseline history wastes words; spotlight interval clinical change and clear next actions.',
          },
          {
            id: 'o1-l2-s2',
            scenarioTitle: 'Case 2 — Avoiding Academic Essay Vocabulary in Clinical Letters',
            clinicalCase:
              'Which sentence reflects authentic OET clinical Genre & Style (6–7/7)?',
            options: [
              'Moreover, it is worth noting that the aforementioned patient exhibited a myriad of debilitating headaches.',
              'Over the past three weeks, Mrs. Nadir has experienced worsening morning headaches associated with blurred vision.',
              'Firstly, headaches happened. Secondly, vision blurred. In conclusion, please do MRI.',
              'She is having severe cephalalgia with visual disturbance since 3 weeks.',
            ],
            correctAnswer:
              'Over the past three weeks, Mrs. Nadir has experienced worsening morning headaches associated with blurred vision.',
            criterionTag: 'Genre & Style',
            explanation:
              'OET Writing rewards crisp, natural clinical prose ("has experienced worsening... associated with") — never essay clichés ("myriad", "aforementioned") or "since 3 weeks" tense errors.',
          },
          {
            id: 'o1-l2-s3',
            scenarioTitle: 'Case 3 — Rewriting an Authoritarian Discharge Directive',
            clinicalCase:
              'A post-op patient says he wants to lift heavy boxes at his shop tomorrow because he cannot afford lost income. What is the best Grade B+ response?',
            options: [
              'I am the doctor and I strictly forbid you from lifting anything for six weeks.',
              'That is completely your choice, just sign this form if your stitches tear.',
              'I hear how stressful taking time off work is for your family. Lifting heavy loads right now risks opening the wound and causing a much longer layoff—could we explore lighter shop duties for two weeks?',
              'Do not worry, everything will be fine as long as you take painkillers.',
            ],
            correctAnswer:
              'I hear how stressful taking time off work is for your family. Lifting heavy loads right now risks opening the wound and causing a much longer layoff—could we explore lighter shop duties for two weeks?',
            criterionTag: 'A2/A4 Partnership',
            explanation:
              'Validates the real financial concern, explains the clinical risk plainly, and negotiates a practical compromise.',
          },
          {
            id: 'o1-l2-s4',
            scenarioTitle: 'Case 4 — Word Count Discipline in OET Writing',
            clinicalCase:
              'You finish drafting a referral letter at 258 body words because you included every minor vital sign. What is the smart exam move?',
            options: [
              'Leave it at 258 words because OET has no strict penalty above 200 words',
              'Trim irrelevant normal values and compress repetitive clauses into ~185–205 clear, high-signal words',
              'Delete the patient’s allergy history to save 15 words',
              'Shrink your handwriting so it fits on one page',
            ],
            correctAnswer:
              'Trim irrelevant normal values and compress repetitive clauses into ~185–205 clear, high-signal words',
            criterionTag: 'Conciseness & Clarity',
            explanation:
              'While 180–200 words is a guideline rather than a rigid cliff, 250+ word letters almost always suffer from irrelevant data inclusion that directly lowers Conciseness & Clarity.',
          },
        ],
      },
      genomeRecall: {
        title: '90-Second Habit Rewiring Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'o1-l2-r1',
            question:
              'Where should the primary reason for writing appear in an OET clinical letter?',
            options: [
              'In the final closing paragraph after full history',
              'Immediately in Paragraph 1 (Sentence 1)',
              'Only in the Re: subject line, never in the body',
              'In Paragraph 3 after social history',
            ],
            correctAnswer: 'Immediately in Paragraph 1 (Sentence 1)',
            errorGenomeId: 'eg_oet_03_buried_letter_purpose',
            explanation:
              'Busy clinicians scan Sentence 1 to know why the letter landed on their desk.',
          },
          {
            id: 'o1-l2-r2',
            question:
              'What is the Subtraction-First Triage rule for OET case notes?',
            options: [
              'Include every date so the reader sees full chronology',
              'Keep only clinical, medication, and social details relevant to the recipient’s immediate care role',
              'Always omit social history in nursing letters',
              'Copy abbreviations verbatim from the notes',
            ],
            correctAnswer:
              'Keep only clinical, medication, and social details relevant to the recipient’s immediate care role',
            errorGenomeId: 'eg_oet_02_chronological_case_dump',
            explanation:
              'Relevant selection—not exhaustive copying—earns 6–7/7 in Content and Conciseness.',
          },
          {
            id: 'o1-l2-r3',
            question:
              'Which spoken advice style best demonstrates OET Clinical Indicator A4 (respecting patient autonomy)?',
            options: [
              'You must stop drinking sweet tea from today onward.',
              'If you ignore my advice, your legs will get worse.',
              'Cutting down sugary tea gradually could steady your readings—what small step feels doable this week?',
              'I understand your concern, please follow all instructions carefully.',
            ],
            correctAnswer:
              'Cutting down sugary tea gradually could steady your readings—what small step feels doable this week?',
            errorGenomeId: 'eg_oet_04_direct_imperative_advice',
            explanation:
              'Collaborative framing explains the benefit and invites the patient’s realistic choice.',
          },
        ],
      },
    },
  },

  'o1-l3': {
    slot: O1_LESSONS[2]!,
    content: {
      wardBriefing: {
        clinicalContextLabel: 'Calgary-Cambridge Clinical Communication Framework',
        examPaperLabel: 'OET Speaking (Linguistic 0–6 × 4 + Clinical A–E 0–3 × 5)',
        timeBudgetLabel: '38 min indicator blueprint',
        targetCriteria: [
          'A1–A4 Relationship',
          'B1–B3 Patient Perspective',
          'D1–D5 Gathering',
          'E1–E5 Information Giving',
        ],
        cPlusPlateauTrap:
          'Treating the 5-minute role-play as a race to tick off all 5 card bullet points in a 90-second monologue, using compound questions (D3), biomedical jargon, and stock empathy lines.',
        gradeBPlusClinicalShift:
          'Balance all 5 Clinical domains (A–E): open warmly (A1), explore the patient’s cue-triggered Ideas/Concerns/Expectations (B1–B3), ask one open question at a time (D1/D3), translate jargon, and chunk-and-check every 20 seconds (E1–E5).',
        briefingAudioScript:
          'Welcome to Lesson 3. Many clinicians have crisp English grammar yet get stuck at 330 or 340 in OET Speaking because they miss the five Calgary-Cambridge Clinical Communication domains: Relationship Building, Patient Perspective, Structure, Information Gathering, and Information Giving.',
        strategyMicroCheck: {
          question:
            'A patient hesitates and says, "I read online that statins ruin your liver, and my brother stopped his." Which clinical move earns top marks on B1/B2 and E1?',
          trapOption:
            'Quickly reassure them ("Don’t believe the internet, statins are safe") and move immediately to dosage instructions.',
          shiftOption:
            'Acknowledge the worry specifically ("Hearing about your brother’s experience would naturally make anyone cautious"), ask what happened to him, then give balanced lay facts in a short chunk.',
          explanation:
            'Dismissing a patient’s worry kills B1–B3 (Patient Perspective). Naming the emotional cue and exploring prior knowledge (E1) unlocks Grade B/A clinical scores.',
        },
        coreSpiralBridges: O1_LESSONS[2]!.coreSpiralBridges,
        urduBriefingGloss:
          'او ای ٹی اسپیکنگ میں صرف اچھی انگریزی کافی نہیں؛ کیلیگری-کیمبرج کے پانچ کلینیکل معیار (A تا E) یعنی ہمدردی، مریض کا نقطہ نظر، ایک وقت میں ایک کھلا سوال، سادہ الفاظ، اور ہر 20 سیکنڈ بعد فہم کی تصدیق لازمی ہے۔',
      },
      pragmaticShift: {
        title: 'Checklist Interrogation (D3 Trap) vs. Open-to-Closed Clinical Cone',
        clinicalRationale:
          'Under the 5-minute clock, candidates routinely fire 3 closed symptoms in one breath and ignore emotional cues. Indicator D3 explicitly penalizes compound and leading questions.',
        opdTrapSpecimen: {
          label: 'Compound Leading Question + Jargon Leak (Capped at 340)',
          quote:
            'So you have nocturnal dyspnoea, orthopnoea, and bilateral oedema, right? And you didn’t forget your diuretics, did you?',
          whyItLosesMarks:
            'Violates D3 (compound + leading tag question), leaks 3 Latin jargon terms (EG-OET-01), and puts the patient on the defensive.',
        },
        patientCenteredModel: {
          label: 'Single-Focus Open Cone + Plain Lay Check (Grade B+/A)',
          quote:
            'How has your breathing felt at night when you lie flat? ... Thank you for telling me—using three pillows is a helpful clue. Have you also noticed any puffiness around your ankles?',
          speakerGender: 'female',
          whyItScoresGradeBPlus:
            'One clear lay question per turn, validates the patient’s clue naturally, and funnels smoothly from open stem to focused follow-up.',
        },
        urduContrastiveNote:
          'ایک ہی سانس میں تین علامات پوچھنا (compound question) اور "آپ نے دوا تو نہیں چھوڑی نا؟" جیسے leading سوال D3 معیار میں نمبر کاٹتے ہیں۔ ایک وقت میں ایک سادہ اور غیر جانبدار سوال پوچھیں۔',
        keyTakeawayRule:
          'Follow the 3-Beat Consultation Rhythm: Explore cue first (B1) -> Ask 1 neutral question (D1/D3) -> Give 1 lay 20s chunk + check understanding (E2/E3).',
        verificationCheck: {
          question:
            'Which clinician turn demonstrates Indicator E1 (discovering what the patient already knows before explaining)?',
          options: [
            'Let me explain everything about asthma, triggers, preventers, relievers, and emergency signs right now.',
            'Before I explain how this inhaler works, could you share what you already know about asthma or what you have been told before?',
            'Do you have any questions at the end of our consultation?',
          ],
          correctAnswer:
            'Before I explain how this inhaler works, could you share what you already know about asthma or what you have been told before?',
          explanation:
            'E1 (Ask-Tell-Ask) starts by checking prior knowledge so your explanation is tailored instead of repetitive or overwhelming.',
        },
      },
      triageSprint: {
        title: 'Calgary-Cambridge Indicator Classifier (A–E)',
        instruction:
          'Classify each clinician utterance into the exact OET Speaking pattern it illustrates.',
        categories: ['Grade B+ Clinical Move', 'D3 Compound / Leading Trap', 'Jargon / Dump Slip'],
        items: [
          {
            id: 'o1-l3-t1',
            clinicalSnippet:
              '"You have been taking your blood pressure pills every morning without missing any, haven’t you?"',
            contextTag: 'History Gathering',
            correctCategory: 'D3 Compound / Leading Trap',
            criterionCode: 'D3 Leading',
            explanation:
              'The tag "haven’t you?" pressures the patient to say yes instead of admitting adherence difficulties.',
          },
          {
            id: 'o1-l3-t2',
            clinicalSnippet:
              '"Your biopsy showed benign inflammation—that means no cancer cells were found. Let me pause there—how are you feeling hearing that?"',
            contextTag: 'Information Giving',
            correctCategory: 'Grade B+ Clinical Move',
            criterionCode: 'E2/E3 Chunk & Check',
            explanation:
              'Translates "benign" immediately into plain English and pauses to check emotional reception.',
          },
          {
            id: 'o1-l3-t3',
            clinicalSnippet:
              '"We suspect acute pyelonephritis secondary to ascending bacteriuria, so we will initiate empirical IV cephalosporins and monitor serum creatinine."',
            contextTag: 'Patient Explanation',
            correctCategory: 'Jargon / Dump Slip',
            criterionCode: 'EG-OET-01 Jargon',
            explanation:
              'Dense ward-round terminology confuses patients and loses Appropriateness + E2 marks.',
          },
          {
            id: 'o1-l3-t4',
            clinicalSnippet:
              '"It sounds like the main thing worrying you today is whether you can still care for your mother while recovering—is that right?"',
            contextTag: 'Empathy & Perspective',
            correctCategory: 'Grade B+ Clinical Move',
            criterionCode: 'A2/B2 Cue-Triggered',
            explanation:
              'Specifically mirrors the patient’s real life concern rather than repeating a generic empathy cliché.',
          },
        ],
      },
      clinicalStudio: {
        kind: 'orientation_simulator',
        title: 'Calgary-Cambridge OSCE Response Studio',
        instructions:
          'Choose the highest-scoring clinical communication move in all 4 OSCE moments (75%+ to pass).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'o1-l3-s1',
            scenarioTitle: 'Case 1 — Cue-Triggered Empathy (A2 / B1)',
            clinicalCase:
              'A mother says nervously, "He has had a fever since last night and my neighbour’s son was admitted with dengue last week." What should you say next?',
            options: [
              'I understand your concern. Now tell me his exact temperature and fluid intake.',
              'Hearing about your neighbour’s son must have made last night really frightening for you. Let us check him carefully together so we can give you clear answers.',
              'Don’t worry, dengue is different, just give him paracetamol.',
              'Have you done a CBC, NS1 antigen, and platelet count yet?',
            ],
            correctAnswer:
              'Hearing about your neighbour’s son must have made last night really frightening for you. Let us check him carefully together so we can give you clear answers.',
            criterionTag: 'A2 / B2 Empathy',
            explanation:
              'Names the exact fear cue ("neighbour’s son"), validates emotion authentically, and signposts a reassuring collaborative exam.',
          },
          {
            id: 'o1-l3-s2',
            scenarioTitle: 'Case 2 — Signposting & Providing Structure (C1 / C2)',
            clinicalCase:
              'You have finished taking a patient’s headache history and are ready to move into explaining the treatment plan. What boosts Indicator C2?',
            options: [
              'Jump straight into naming three medications rapidly',
              'Briefly summarize her main symptoms, check you haven’t missed anything, then signpost: "Now that I have a clear picture, I’d like to talk through two options to ease these headaches."',
              'Read the role-play card bullet points aloud in order',
              'Stay silent until the interlocutor speaks again',
            ],
            correctAnswer:
              'Briefly summarize her main symptoms, check you haven’t missed anything, then signpost: "Now that I have a clear picture, I’d like to talk through two options to ease these headaches."',
            criterionTag: 'C2 / D5 Structure',
            explanation:
              'Internal summary (D5) plus clear verbal signposting (C2) shows calm clinical leadership.',
          },
          {
            id: 'o1-l3-s3',
            scenarioTitle: 'Case 3 — Teaching Back a Safe Plan (E3 / E5)',
            clinicalCase:
              'You just explained two red-flag signs for a child’s gastroenteritis. Which check best verifies real comprehension (E3)?',
            options: [
              'Do you understand everything I said?',
              'Everything is clear, right?',
              'Just to be sure I explained clearly, what signs at home would tell you to bring him straight back today?',
              'Good, remember to keep giving fluids and come back if needed.',
            ],
            correctAnswer:
              'Just to be sure I explained clearly, what signs at home would tell you to bring him straight back today?',
            criterionTag: 'E3 Teach-Back',
            explanation:
              'Non-shaming teach-back ("Just to be sure I explained clearly...") verifies retention far better than a yes/no "Do you understand?" check.',
          },
          {
            id: 'o1-l3-s4',
            scenarioTitle: 'Case 4 — Protecting Fluency When You Don’t Know a Rare Detail',
            clinicalCase:
              'The patient asks an unexpected question about exact hospital parking fees that is not on your role-play card. How do you preserve Fluency and Clinical credibility?',
            options: [
              'Stop speaking for 10 seconds while re-reading the entire card',
              'Invent a fake fee amount and change the subject',
              'Respond naturally: "I don’t have the exact parking rate to hand, though our reception desk can give you the current pass details on your way out—shall we finish checking your home recovery plan first?"',
              'Tell the patient that question is not on the exam card',
            ],
            correctAnswer:
              'Respond naturally: "I don’t have the exact parking rate to hand, though our reception desk can give you the current pass details on your way out—shall we finish checking your home recovery plan first?"',
            criterionTag: 'Fluency & C1',
            explanation:
              'Staying in role with warm clinical honesty maintains natural fluency and structure.',
          },
        ],
      },
      genomeRecall: {
        title: '90-Second Calgary-Cambridge Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'o1-l3-r1',
            question:
              'Which Clinical Communication indicator is directly breached by stacking three closed questions in one turn?',
            options: [
              'Indicator A1 (Greeting)',
              'Indicator D3 (Avoiding compound and leading questions)',
              'Indicator E5 (Written leaflet)',
              'Indicator C1 (Opening agenda)',
            ],
            correctAnswer:
              'Indicator D3 (Avoiding compound and leading questions)',
            errorGenomeId: 'eg_oet_05_compound_leading_questions',
            explanation:
              'D3 rewards single, neutral, open-to-closed questioning rather than compound checklists.',
          },
          {
            id: 'o1-l3-r2',
            question:
              'How long should each information-giving chunk ideally last before pausing to check patient understanding?',
            options: [
              'Around 15–20 seconds (1–2 clear points)',
              '90 seconds so all facts finish in one turn',
              '3 full minutes with no interruption',
              'Only at the final 10 seconds of the exam',
            ],
            correctAnswer: 'Around 15–20 seconds (1–2 clear points)',
            errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
            explanation:
              '20-second chunk-and-check keeps the consultation two-way and scores strongly on E1–E4.',
          },
          {
            id: 'o1-l3-r3',
            question:
              'Why do generic phrases like "I understand your concern, don’t worry" fail to earn 3/3 on Relationship Building?',
            options: [
              'Because empathy is not assessed on OET',
              'Because assessors look for cue-triggered empathy that names the patient’s specific worry and avoids premature dismissal',
              'Because the phrase is grammatically wrong',
              'Because candidates must use Latin clinical words instead',
            ],
            correctAnswer:
              'Because assessors look for cue-triggered empathy that names the patient’s specific worry and avoids premature dismissal',
            errorGenomeId: 'eg_oet_06_robotic_empathy_template',
            explanation:
              'Authentic empathy mirrors the patient’s actual cue and invites dialogue instead of shutting it down with "don’t worry".',
          },
        ],
      },
    },
  },

  'o1-l4': {
    slot: O1_LESSONS[3]!,
    content: {
      wardBriefing: {
        clinicalContextLabel: 'Exam-Day Pacing & Personal Error-Genome Triage',
        examPaperLabel: 'Part A (15m) · Writing Prep (5m) · Speaking Prep (3m)',
        timeBudgetLabel: '37 min pacing & diagnostic triage',
        targetCriteria: [
          '15-Min Part A Pace',
          '5-Min Case-Note Triage',
          '3-Min Card Annotation',
        ],
        cPlusPlateauTrap:
          'Reading Reading Part A texts linearly like a journal article (running out of time at Q14), starting to write before selecting relevant case notes, or reading Speaking card bullets silently without planning your opening and patient cues.',
        gradeBPlusClinicalShift:
          'Lock in three exam-day micro-rituals: 45s A–D map + 45s/item lookup in Reading Part A; strict 5-minute Subtraction-First triage before drafting in Writing; and 3-minute Setting/Emotion/Task mapping before Speaking.',
        briefingAudioScript:
          'Welcome to Lesson 4, your final Foundation briefing before launching into the full skill studios. Today we lock in the three clock-management rituals that separate calm 370-plus clinicians from rushed 330 re-sitters, and map your personal 12-family Clinical Error Genome.',
        strategyMicroCheck: {
          question:
            'The invigilator announces "Start Reading Part A — 15 minutes for 20 questions across Texts A, B, C, and D." What is the highest-yield first 45 seconds?',
          trapOption:
            'Read Text A word-for-word from line 1 to line 30 so you understand the entire medical background first.',
          shiftOption:
            'Skim only the titles, table headers, and visual types of Texts A–D in 45 seconds, then jump directly to Q1–Q7 matching.',
          explanation:
            'Part A tests expeditious clinical lookup (45s per item average). Linear full-passage reading guarantees unanswered questions at minute 15.',
        },
        coreSpiralBridges: O1_LESSONS[3]!.coreSpiralBridges,
        urduBriefingGloss:
          'امتحان کے دن وقت کی درست تقسیم فیصلہ کن ہے: ریڈنگ پارٹ A میں پہلے 45 سیکنڈ صرف عنوانات دیکھیں، رائٹنگ کے پہلے 5 منٹ میں غیر ضروری نوٹس کاٹیں، اور اسپیکنگ کے 3 منٹ میں مریض کے جذبات اور اپنا افتتاحی جملہ طے کریں۔',
      },
      pragmaticShift: {
        title: 'Panic-Driven Linear Execution vs. Structured Clinical Micro-Rituals',
        clinicalRationale:
          'Under high stakes, rushing straight into writing or reading creates cognitive overload, forcing mid-letter deletions and missed Part A items.',
        opdTrapSpecimen: {
          label: 'Unstructured Exam-Day Rush (Leads to 320–340 Time Squeeze)',
          quote:
            'In Writing I start sentences immediately during minute 6 before reading the final discharge date, then discover halfway through that the recipient is a physiotherapist rather than a GP.',
          whyItLosesMarks:
            'Reading the recipient last forces wrong tone, wrong content selection, and messy edits that tank Organisation and Purpose.',
        },
        patientCenteredModel: {
          label: '3-Step Pre-Flight Clinical Ritual (360+ Calm Execution)',
          quote:
            'In Writing’s 5-minute reading window, I read the Writing Task box FIRST—recipient, role, and clinical purpose—then filter every case note through that exact lens before touching the pen.',
          speakerGender: 'male',
          whyItScoresGradeBPlus:
            'Anchor-first reading turns 40+ scattered case notes into a 4-paragraph blueprint in under 5 minutes with zero wasted drafting.',
        },
        urduContrastiveNote:
          'رائٹنگ کے 5 منٹ میں سب سے پہلے آخر میں دیا گیا Writing Task پڑھیں تاکہ معلوم ہو خط کس کو اور کیوں لکھا جا رہا ہے؛ پھر اسی مقصد کے مطابق کیس نوٹس منتخب کریں۔',
        keyTakeawayRule:
          'Always read the destination first: Part A headers -> Writing Task box -> Speaking Patient emotion & setting.',
        verificationCheck: {
          question:
            'During the 3-minute Speaking preparation window, what is the smartest use of your final 60 seconds?',
          options: [
            'Memorize an entire 5-minute speech word-for-word',
            'Rehearse your warm opening sentence, check one tricky term’s lay translation, and ask the interlocutor any pronunciation clarification if needed',
            'Read silently without checking the setting or who initiates',
          ],
          correctAnswer:
            'Rehearse your warm opening sentence, check one tricky term’s lay translation, and ask the interlocutor any pronunciation clarification if needed',
          explanation:
            'You are allowed to ask the interlocutor clarifying questions about the card during the 3-minute prep window—use it calmly to nail your opening and lay register.',
        },
      },
      triageSprint: {
        title: 'Exam-Day Pacing & Error-Genome Matcher',
        instruction:
          'Match each exam-day breakdown to the correct high-leverage clinical fix.',
        categories: ['Reading Part A Fix', 'Writing 5m Read Fix', 'Listening / Speaking Fix'],
        items: [
          {
            id: 'o1-l4-t1',
            clinicalSnippet:
              'Candidate consistently runs out of time at Question 15 of 20 on Reading Part A.',
            contextTag: 'EG-OET-10 Pacing',
            correctCategory: 'Reading Part A Fix',
            criterionCode: '45s/Item Cap',
            explanation:
              'Map A–D headers in 45s, hunt verbatim clinical cues, and skip-and-return on any single item exceeding 60 seconds.',
          },
          {
            id: 'o1-l4-t2',
            clinicalSnippet:
              'Candidate includes irrelevant 2016 cholesterol readings in an urgent surgical referral.',
            contextTag: 'EG-OET-02 Dump',
            correctCategory: 'Writing 5m Read Fix',
            criterionCode: 'Recipient-First Lens',
            explanation:
              'Read the Writing Task box first during the 5-minute reading phase and cross out non-actionable notes before drafting.',
          },
          {
            id: 'o1-l4-t3',
            clinicalSnippet:
              'Candidate writes "10 mg" in Listening Part A before the patient corrects "actually my doctor doubled it to 20 mg last month".',
            contextTag: 'EG-OET-11 Latch',
            correctCategory: 'Listening / Speaking Fix',
            criterionCode: 'Pivot Tracking',
            explanation:
              'Stay alert for self-correction pivots ("actually", "though later", "switched to") before locking in Part A answers.',
          },
          {
            id: 'o1-l4-t4',
            clinicalSnippet:
              'Candidate freezes for 5 seconds at the start of Role-Play Card 2 because the setting switched from GP clinic to Hospital Ward.',
            contextTag: '3-Min Card Prep',
            correctCategory: 'Listening / Speaking Fix',
            criterionCode: 'Setting Anchor',
            explanation:
              'Circle Setting + Relationship (new vs. known patient) in the first 20 seconds of every 3-minute prep window.',
          },
        ],
      },
      clinicalStudio: {
        kind: 'orientation_simulator',
        title: 'Full 4-Paper Diagnostic Triage & Error-Genome Audit',
        instructions:
          'Complete all 4 cross-paper triage cases (75%+ to unlock your Foundation Orientation milestone).',
        passThresholdPct: 75,
        scenarios: [
          {
            id: 'o1-l4-s1',
            scenarioTitle: 'Case 1 — Listening Part A Distractor Recovery',
            clinicalCase:
              'Audio: "I started getting knee stiffness back in March—no, wait, March was my shoulder; the knee flared right after Eid in May." What goes in the gap for "Onset of knee stiffness"?',
            options: ['March', 'May', 'March and May', 'Shoulder'],
            correctAnswer: 'May',
            criterionTag: 'EG-OET-11 Listening Pivot',
            explanation:
              'The patient explicitly self-corrected March ("that was my shoulder") and pinned the knee onset to May.',
          },
          {
            id: 'o1-l4-s2',
            scenarioTitle: 'Case 2 — Reading Part C Authorial Stance',
            clinicalCase:
              'Text: "While Dr. Vance enthusiastically promotes universal screening, recent multi-centre data cast serious doubt on whether early detection lowers mortality." What is the author’s stance toward universal screening?',
            options: [
              'Enthusiastic endorsement',
              'Cautious scepticism backed by recent evidence',
              'Neutral indifference',
              'Complete agreement with Dr. Vance',
            ],
            correctAnswer: 'Cautious scepticism backed by recent evidence',
            criterionTag: 'EG-OET-12 Stance',
            explanation:
              'The contrastive frame ("While Dr. Vance..., recent data cast serious doubt") separates Dr. Vance’s enthusiasm from the author’s sceptical evidence.',
          },
          {
            id: 'o1-l4-s3',
            scenarioTitle: 'Case 3 — Writing 5-Minute Reading Time Discipline',
            clinicalCase:
              'During OET Writing’s official 5-minute reading time (no writing allowed), what is the single highest-impact sequence?',
            options: [
              'Start reading from Patient Name at the top and memorize every date',
              'Read the Writing Task box first (recipient + purpose), identify urgent/active issues, and mentally group notes into 4 functional paragraphs',
              'Count how many total bullet points are on the page',
              'Plan complex academic idioms to show off vocabulary',
            ],
            correctAnswer:
              'Read the Writing Task box first (recipient + purpose), identify urgent/active issues, and mentally group notes into 4 functional paragraphs',
            criterionTag: 'Writing Architecture',
            explanation:
              'Recipient-first mental grouping ensures Paragraph 1 nails Purpose (3/3) and every body paragraph stays concise.',
          },
          {
            id: 'o1-l4-s4',
            scenarioTitle: 'Case 4 — Reading Part A Verbatim Accuracy',
            clinicalCase:
              'Text B table lists: "Paediatric paracetamol dose: 15 mg/kg every 4–6 hours (max 4 doses/24h)". Question asks: "What is the maximum number of paracetamol doses a child may receive in 24 hours?"',
            options: [
              '15 mg/kg',
              '4 doses',
              'Every 4–6 hours',
              '6 doses',
            ],
            correctAnswer: '4 doses',
            criterionTag: 'Part A Exact Lookup',
            explanation:
              'Match the exact target unit ("maximum number of doses in 24 hours") rather than grabbing the first number in the row.',
          },
        ],
      },
      genomeRecall: {
        title: '90-Second Pacing & Genome Recall Sprint',
        targetSeconds: 90,
        passThresholdPct: 67,
        items: [
          {
            id: 'o1-l4-r1',
            question:
              'What is the official time allowance for OET Reading Part A (20 questions across 4 texts)?',
            options: ['15 minutes', '30 minutes', '45 minutes', '60 minutes'],
            correctAnswer: '15 minutes',
            errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
            explanation:
              'Reading Part A is strictly 15 minutes (45 seconds/item average), followed by 45 minutes for Parts B & C.',
          },
          {
            id: 'o1-l4-r2',
            question:
              'In OET Writing, what should you inspect FIRST during the 5-minute reading window?',
            options: [
              'The patient’s childhood immunization dates',
              'The Writing Task box specifying the recipient, their role, and the exact purpose of the letter',
              'The patient’s postal address',
              'The normal laboratory reference ranges',
            ],
            correctAnswer:
              'The Writing Task box specifying the recipient, their role, and the exact purpose of the letter',
            errorGenomeId: 'eg_oet_02_chronological_case_dump',
            explanation:
              'Knowing the recipient and purpose first lets you immediately filter relevant vs. distractor notes.',
          },
          {
            id: 'o1-l4-r3',
            question:
              'Which Error-Genome family captures misreading a cited researcher’s opinion as the article author’s own view in Part C?',
            options: [
              'EG-OET-01 Biomedical Jargon Leakage',
              'EG-OET-12 Stance & Reference Trap',
              'EG-OET-04 Direct Imperative Advice',
              'EG-OET-09 SI Unit Orthography',
            ],
            correctAnswer: 'EG-OET-12 Stance & Reference Trap',
            errorGenomeId: 'eg_oet_12_stance_reference_trap',
            explanation:
              'EG-OET-12 specifically trains separating reporting verbs and contrastive stance in Reading & Listening Part C.',
          },
        ],
      },
    },
  },
  ...buildReceptiveAuthoredLessons([
    ...O2_LESSONS,
    ...O3_LESSONS,
    ...O4_LESSONS,
  ]),
  ...buildWritingAuthoredLessons(O5_LESSONS),
  ...buildSpeakingAuthoredLessons(O6_LESSONS),
};
