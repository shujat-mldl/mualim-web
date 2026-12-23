import type {
  OetDiagnosticPrescriptionItem,
  OetDiagnosticSkillDomain,
  OetDiagnosticTriageEvaluation,
  OetDiagnosticTriageQuestion,
  OetErrorGenomeId,
  OetListeningStudioStage,
  OetMockExamFormId,
  OetModuleCode,
  OetPaperHalfStaminaMetrics,
  OetReadingPartAStudioStage,
  OetReadingPartsBCStudioStage,
  OetReceptiveStaminaTelemetry,
  OetRegulatorId,
} from '../../types/oet.ts';
import type { OetListeningEvaluationResult } from './listening-evaluator.ts';
import type {
  OetReadingPartAEvaluationResult,
  OetReadingPartsBCEvaluationResult,
} from './reading-evaluator.ts';

/**
 * Pure, client-safe Wave OET-D5 diagnostic & stamina analytics engine:
 * 1. 12-Minute 4-Skill Clinical Diagnostic Triage Intake (12 items covering
 *    all 6 clinical domains and all 12 canonical Error-Genome families)
 * 2. Personalized O1–O8 High-ROI Study Prescription engine (live + rehydrated)
 * 3. 185-Minute Receptive Cognitive Fatigue & Stamina Telemetry (Q1–Q21 vs Q22–Q42)
 */

export const OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC = 720;

interface OetLessonTitleMeta {
  lessonTitle: string;
  moduleCode: OetModuleCode;
}

const PRESCRIBED_LESSON_META: Record<string, OetLessonTitleMeta> = {
  'o1-l1': {
    lessonTitle: '2026 OET Score Architecture & Regulatory Cutoffs',
    moduleCode: 'O1',
  },
  'o1-l2': {
    lessonTitle: 'Unlearning South Asian OPD & Academic Essay Habits',
    moduleCode: 'O1',
  },
  'o1-l3': {
    lessonTitle: 'Calgary-Cambridge Clinical Indicators (A–E) Blueprint',
    moduleCode: 'O1',
  },
  'o2-l1': {
    lessonTitle: '45-Second 4-Text Clinical Map (A–D Header Indexing)',
    moduleCode: 'O2',
  },
  'o2-l4': {
    lessonTitle: 'Gap-Fill Grammar Lock (Q15–Q20 Collocation & Part-of-Speech)',
    moduleCode: 'O2',
  },
  'o2-l6': {
    lessonTitle: 'Full 15-Minute Part A 20-Item Timed Clinical Sprint',
    moduleCode: 'O2',
  },
  'o3-l3': {
    lessonTitle: 'Part C Hedged Clinical Stance & Reporting Verb Nuance',
    moduleCode: 'O3',
  },
  'o3-l5': {
    lessonTitle: 'Part C Vocabulary-in-Context & Contrastive Evidence Synthesis',
    moduleCode: 'O3',
  },
  'o3-l6': {
    lessonTitle: 'Full 45-Minute Reading Parts B & C 22-Item Pacing Run',
    moduleCode: 'O3',
  },
  'o4-l2': {
    lessonTitle: 'Listening Part A: Patient Self-Correction & Timeline Pivot Traps',
    moduleCode: 'O4',
  },
  'o4-l3': {
    lessonTitle: 'Listening Part A: 6-Bucket Clinical Spelling & Commonwealth Accents',
    moduleCode: 'O4',
  },
  'o5-l1': {
    lessonTitle: 'Paragraph-1 Clinical Purpose Architecture (Scoring 3/3)',
    moduleCode: 'O5',
  },
  'o5-l7': {
    lessonTitle: 'Clinical Timeline Tenses & Nominalization Compression',
    moduleCode: 'O5',
  },
  'o5-l10': {
    lessonTitle: 'Full 45-Minute Timed Case-Note Exam (5m Read + 40m Write)',
    moduleCode: 'O5',
  },
  'o6-l2': {
    lessonTitle: 'Open-to-Closed Question Cone & D3 Compound Question Repair',
    moduleCode: 'O6',
  },
  'o6-l4': {
    lessonTitle: 'Lay Register Translation & 20-Second Chunk-and-Check (E1–E5)',
    moduleCode: 'O6',
  },
  'o6-l10': {
    lessonTitle: 'Dual-Card Back-to-Back 5-Minute OSCE Simulation (360+ Benchmark)',
    moduleCode: 'O6',
  },
};

export const OET_DIAGNOSTIC_TRIAGE_QUESTIONS: readonly OetDiagnosticTriageQuestion[] =
  [
    /* ── Domain 1: Regulator Strategy (O1) ── */
    {
      id: 'triage-q1',
      orderIndex: 1,
      domain: 'regulator_strategy',
      domainLabel: '2026 Regulator Strategy',
      criterionCode: 'AHPRA 2026 360 R/S & Venue Gate',
      errorGenomeId: 'eg_oet_04_direct_imperative_advice',
      clinicalVignette:
        'A clinician applying for Australia AHPRA registration after 23 April 2026 books OET@Home and achieves Listening 410, Reading 350, Writing 380, and Speaking 340 (after issuing flat OPD imperatives during the role-play).',
      questionStem:
        'Which regulatory verdict accurately identifies why this result does NOT satisfy Australia AHPRA?',
      options: [
        'It passes because the four-paper average is 370, comfortably above 350.',
        'It fails on three independent grounds: AHPRA rejects OET@Home (venue only), requires 360 in Reading, and requires 360 in Speaking (with no overall average).',
        'It fails only because Speaking fell below 350; OET@Home and Reading 350 remain valid.',
        'It passes automatically once the candidate retakes Speaking alone within 24 months.',
      ],
      correctAnswer:
        'It fails on three independent grounds: AHPRA rejects OET@Home (venue only), requires 360 in Reading, and requires 360 in Speaking (with no overall average).',
      cPlusTrapNote:
        'Many candidates assume a 410 Listening rescues a 340 Speaking or book OET@Home without checking venue-only board laws.',
      explanation:
        'OET never averages across papers. Effective 23 April 2026, Australia AHPRA mandates L 350, R 360, W 350, S 360 at an official venue (OET@Home is rejected), with 2-sitting clubbing floors of L 320 / R 340 / W 350 / S 350 within 12 months.',
      recommendedLessonId: 'o1-l1',
      recommendedModuleCode: 'O1',
    },
    {
      id: 'triage-q2',
      orderIndex: 2,
      domain: 'regulator_strategy',
      domainLabel: '2026 Regulator Strategy',
      criterionCode: 'HCPC 1,400 & NMC 2-Sitting Floors',
      errorGenomeId: 'eg_oet_02_chronological_case_dump',
      clinicalVignette:
        'Compare two UK candidates: (A) A physiotherapist applying to UK HCPC scores L 350, R 350, W 340, S 340 in one sitting after chronological case-note dumping capped Writing; (B) A nurse applying to UK NMC scores L 360, R 350, W 240, S 360 in Sitting 1 and L 350, R 350, W 310, S 350 in Sitting 2.',
      questionStem:
        'What is the verified 2026 UK regulatory outcome for Candidate A (HCPC) and Candidate B (NMC)?',
      options: [
        'Both pass because every sub-test reached 340+ or was improved on retake.',
        'Candidate A fails UK HCPC (total 1,380 is below the 1,400 single-sitting aggregate), and Candidate B fails UK NMC (Sitting 1 Writing 240 breached the mandatory 250 floor).',
        'Candidate A passes HCPC (all papers >= 300), while Candidate B fails NMC.',
        'Candidate A fails HCPC, while Candidate B passes NMC because Sitting 2 Writing reached 310.',
      ],
      correctAnswer:
        'Candidate A fails UK HCPC (total 1,380 is below the 1,400 single-sitting aggregate), and Candidate B fails UK NMC (Sitting 1 Writing 240 breached the mandatory 250 floor).',
      cPlusTrapNote:
        'Candidates frequently overlook UK HCPC’s 1,400 single-sitting sum (e.g., 360+360+340+340 passes, 350+350+340+340 = 1,380 fails) and NMC’s mandatory 250 Writing floor across BOTH sittings.',
      explanation:
        'UK HCPC requires >=1,400 total with >=300 floor in a single sitting. UK NMC allows 2-sitting clubbing within 12 months ONLY if neither sitting drops below L/R/S 300 or W 250.',
      recommendedLessonId: 'o1-l2',
      recommendedModuleCode: 'O1',
    },

    /* ── Domain 2: Reading Part A (O2) ── */
    {
      id: 'triage-q3',
      orderIndex: 3,
      domain: 'reading_part_a',
      domainLabel: 'Reading Part A (15m Lookup)',
      criterionCode: 'Part A 45s/Item Header Lookup',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      clinicalVignette:
        'The invigilator starts the 15-minute Reading Part A clock (20 questions across Texts A–D: Triage Algorithm, Drug Dosing Table, Protocol Prose, and Patient Leaflet).',
      questionStem:
        'Which time-pacing sequence gives the highest probability of finishing all 20 items cleanly at <= 45 seconds per item?',
      options: [
        'Read Text A through Text D top-to-bottom for 6 minutes so you grasp every clinical nuance before opening the questions.',
        'Spend 45 seconds mapping ONLY the titles, table headers, and document types of Texts A–D, answer Q1–Q7 matching rapidly, and enforce a 60-second skip-and-return cap on any stuck item.',
        'Start directly at Question 20 and work backwards while highlighting every drug name in all four texts.',
        'Spend 10 minutes carefully verifying Q1–Q10 so your first half is 100% accurate even if Q16–Q20 stay blank.',
      ],
      correctAnswer:
        'Spend 45 seconds mapping ONLY the titles, table headers, and document types of Texts A–D, answer Q1–Q7 matching rapidly, and enforce a 60-second skip-and-return cap on any stuck item.',
      cPlusTrapNote:
        'Linear reading feels thorough in medical school, yet on OET Part A it causes severe late-packet blanks past Q14.',
      explanation:
        '45-second header indexing builds an instant mental map of Texts A–D, keeping average lookup speed at or below the 45s/item AHPRA 360+ pace.',
      recommendedLessonId: 'o2-l1',
      recommendedModuleCode: 'O2',
    },
    {
      id: 'triage-q4',
      orderIndex: 4,
      domain: 'reading_part_a',
      domainLabel: 'Reading Part A (15m Lookup)',
      criterionCode: 'Part A Verbatim & SI Precision',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      clinicalVignette:
        'Text B prints: "Administer 300 micrograms intramuscularly into the mid-anterolateral thigh when progressive tongue swelling occurs." Question 16 asks: "Complete the sentence (max 2 words): Give 300 micrograms IM when progressive tongue ______ develops."',
      questionStem:
        'Which written answer obeys official OET Reading Part A verbatim orthography and word-form rules?',
      options: [
        'swollen (adapting grammar cleanly to your own phrasing)',
        'swelling (exact printed verbatim word form without inflection drift)',
        'oedema (upgrading to a precise clinical synonym)',
        '300 mcg (abbreviating the unit printed in Text B)',
      ],
      correctAnswer:
        'swelling (exact printed verbatim word form without inflection drift)',
      cPlusTrapNote:
        'Swapping "swelling" to "swollen", upgrading to synonyms ("oedema"), or abbreviating "micrograms" to "mcg" loses marks on official Part A answer keys.',
      explanation:
        'OET Reading Part A requires exact verbatim wording and printed units directly from Texts A–D with zero morphological inflection drift.',
      recommendedLessonId: 'o2-l4',
      recommendedModuleCode: 'O2',
    },

    /* ── Domain 3: Reading Parts B & C (O3) ── */
    {
      id: 'triage-q5',
      orderIndex: 5,
      domain: 'reading_parts_bc',
      domainLabel: 'Reading Parts B & C',
      criterionCode: 'Part C Evidence vs. Outside Knowledge',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      clinicalVignette:
        'Part C Excerpt: "While senior cardiologists routinely order serial troponins for atypical chest discomfort, Dr. Alvarez’s audit argues that unguided blood testing in low-risk young adults prolonged ED waits by four hours without identifying a single missed infarction."',
      questionStem:
        'According to the excerpt, what conclusion does Dr. Alvarez’s audit support?',
      options: [
        'All chest pain patients should receive serial troponin testing because silent myocardial infarction is fatal if missed.',
        'Unguided troponin testing in low-risk young adults lengthened ED stays without uncovering missed infarctions.',
        'Senior cardiologists should stop ordering troponins in high-risk elderly patients.',
        'Emergency departments should discharge all patients with chest pain inside one hour.',
      ],
      correctAnswer:
        'Unguided troponin testing in low-risk young adults lengthened ED stays without uncovering missed infarctions.',
      cPlusTrapNote:
        'Clinician-Knowledge-Override Trap: Option A sounds medically cautious from hospital ward training, yet directly contradicts the printed text.',
      explanation:
        'OET Reading Part C tests exact textual evidence, never outside clinical habits. Always verify claims strictly against the author’s printed scope.',
      recommendedLessonId: 'o3-l3',
      recommendedModuleCode: 'O3',
    },
    {
      id: 'triage-q6',
      orderIndex: 6,
      domain: 'reading_parts_bc',
      domainLabel: 'Reading Parts B & C',
      criterionCode: 'Part C Hedged Concession Stance',
      errorGenomeId: 'eg_oet_01_jargon_leakage',
      clinicalVignette:
        'Part C Excerpt: "Admittedly, technical phrases like idiopathic thrombocytopenic purpura offer shorthand precision among haematologists; yet dropping such Latinate labels unexplained onto clinic discharge letters leaves patients frightened and prone to misdosing."',
      questionStem:
        'What is the author’s stance toward using technical biomedical terminology in patient discharge letters?',
      options: [
        'Unqualified approval because shorthand precision reduces ward typing time.',
        'Cautious neutrality arguing both jargon and lay English work equally well for patients.',
        'Measured criticism: acknowledging peer-to-peer utility while warning that unexplained jargon harms patient comprehension and safety.',
        'Complete rejection of biomedical terminology even in specialist haematology meetings.',
      ],
      correctAnswer:
        'Measured criticism: acknowledging peer-to-peer utility while warning that unexplained jargon harms patient comprehension and safety.',
      cPlusTrapNote:
        'Concession markers ("Admittedly... yet...") signal that the author’s true stance lands AFTER the contrastive pivot ("yet").',
      explanation:
        'In Part C concession chains, the clause before "yet/however" concedes a limited point; the author’s main argument follows the contrastive pivot.',
      recommendedLessonId: 'o3-l5',
      recommendedModuleCode: 'O3',
    },

    /* ── Domain 4: Listening Parts A, B & C (O4) ── */
    {
      id: 'triage-q7',
      orderIndex: 7,
      domain: 'listening',
      domainLabel: 'Listening Parts A–C',
      criterionCode: 'Listening Pivot & Negation Control',
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      clinicalVignette:
        'Consultation Audio Cue: Patient discussing daily blood pressure medication dosage and side effects with a clinic nurse.',
      audioCueText:
        'My doctor originally put me on ramipril five milligrams in January — oh wait, that gave me a tickly dry cough, so last month she switched me to losartan fifty milligrams once daily. Definitely no ankle swelling or fainting spells since the switch.',
      speakerGender: 'male',
      questionStem:
        'In Part A consultation notes ("Current antihypertensive medication and dose: ______"), what is the ONLY accurate entry?',
      options: [
        'ramipril 5 mg',
        'losartan 50 mg',
        'ankle swelling',
        'ramipril 50 mg',
      ],
      correctAnswer: 'losartan 50 mg',
      cPlusTrapNote:
        'Pre-Correction Latch Trap: Writing down the first drug heard ("ramipril 5 mg") before listening through the contrastive pivot ("oh wait... switched me to").',
      explanation:
        'Always track self-corrections ("oh wait", "actually", "switched me to") and negative-polarity rejections ("definitely no ankle swelling") before locking in Part A notes.',
      recommendedLessonId: 'o4-l2',
      recommendedModuleCode: 'O4',
    },
    {
      id: 'triage-q8',
      orderIndex: 8,
      domain: 'listening',
      domainLabel: 'Listening Parts A–C',
      criterionCode: 'Commonwealth Patient Idiom Ear',
      errorGenomeId: 'eg_oet_06_robotic_empathy_template',
      clinicalVignette:
        'Consultation Audio Cue: A 62-year-old British patient describes two everyday symptoms in clinic.',
      audioCueText:
        'To be honest Nurse, my waterworks have been stinging terribly since Tuesday, and I have felt completely bunged up in my nose all week on top of it — it has me right on edge before my daughter’s wedding.',
      speakerGender: 'female',
      questionStem:
        'What clinical meanings do "waterworks stinging" and "bunged up" convey, and how should a Grade B+ clinician respond first?',
      options: [
        'Excessive sweating and diarrhoea; reassure them quickly with "Don’t worry, I understand your concern."',
        'Painful urination (dysuria) and nasal congestion; acknowledge their worry specifically about the upcoming wedding before exploring symptoms calmly.',
        'Watery eyes and constipation; ignore the wedding comment so you stay strictly biomedical.',
        'Leg oedema and earache; prescribe antibiotics immediately without taking history.',
      ],
      correctAnswer:
        'Painful urination (dysuria) and nasal congestion; acknowledge their worry specifically about the upcoming wedding before exploring symptoms calmly.',
      cPlusTrapNote:
        'Mishearing UK/Australian idioms ("waterworks" = urinary tract, "bunged up" = blocked/congested) or inserting stock robotic empathy ("Don’t worry") drops both Listening and Speaking scores.',
      explanation:
        'Decoding Commonwealth patient idioms accurately and mirroring the exact emotional cue ("daughter’s wedding") unlocks Grade B+/A clinical precision.',
      recommendedLessonId: 'o4-l3',
      recommendedModuleCode: 'O4',
    },

    /* ── Domain 5: Case-Note Writing (O5) ── */
    {
      id: 'triage-q9',
      orderIndex: 9,
      domain: 'writing',
      domainLabel: 'Case-Note Writing (O5)',
      criterionCode: 'Writing Paragraph-1 Purpose Gate',
      errorGenomeId: 'eg_oet_03_buried_letter_purpose',
      clinicalVignette:
        'You are referring Mr. Rashid (64, type 2 diabetes) urgently to a vascular surgeon for a non-healing ischaemic foot ulcer. Your grammar and vocabulary are Grade A quality, yet you spend Paragraph 1 summarizing his 2012 retirement and childhood appendicectomy before mentioning the urgent vascular referral in Paragraph 4.',
      questionStem:
        'Under official OET Writing non-compensatory rubric rules, what happens to this letter’s scaled score?',
      options: [
        'It still scores 420 (Grade B) because flawless grammar compensates for late purpose placement.',
        'Purpose drops below 2/3, enforcing a hard non-compensatory cap at 340 (Grade C+) regardless of strong language.',
        'Only Organisation loses 1 point while Content and Language lift the letter to 380.',
        'It scores 360 automatically as long as total body words sit between 180 and 200.',
      ],
      correctAnswer:
        'Purpose drops below 2/3, enforcing a hard non-compensatory cap at 340 (Grade C+) regardless of strong language.',
      cPlusTrapNote:
        'Burying the reason for writing below biographical background is the #1 reason strong doctors stall at 330–340 C+.',
      explanation:
        'Sentence 1 of Paragraph 1 must state the exact recipient action, urgency, patient identity, and primary clinical problem immediately.',
      recommendedLessonId: 'o5-l1',
      recommendedModuleCode: 'O5',
    },
    {
      id: 'triage-q10',
      orderIndex: 10,
      domain: 'writing',
      domainLabel: 'Case-Note Writing (O5)',
      criterionCode: 'Writing Register, Known-Recipient & Timeline',
      errorGenomeId: 'eg_oet_08_tense_shift_timeline',
      clinicalVignette:
        'You are writing a discharge update back to Dr. Collins (the patient’s regular GP who already knows the patient’s 2018 cholecystectomy) after a 3-day pneumonia admission. A trainee writes: "Mr. Patel is having cough since 10 days. Kindly do the needful to review his chest as you know he is a 62-year-old married accountant."',
      questionStem:
        'Which revision eliminates ALL three OET Writing errors (timeline tense, bureaucratic calque, and known-recipient redundancy)?',
      options: [
        '"Kindly do the needful to review Mr. Patel, who had a cough since 10 days and had a cholecystectomy in 2018."',
        '"I am writing to update you on Mr. Patel’s recent admission for community-acquired pneumonia and request a follow-up chest review in six weeks; he has had a productive cough for ten days and completed intravenous antibiotics on 14 October."',
        '"Please be informed that Mr. Patel, a married accountant, is suffering from cough since ten days and humbly requests your review."',
        '"Mr. Patel was admitted and is having cough; kindly arrange chest X-ray at your earliest convenience."',
      ],
      correctAnswer:
        '"I am writing to update you on Mr. Patel’s recent admission for community-acquired pneumonia and request a follow-up chest review in six weeks; he has had a productive cough for ten days and completed intravenous antibiotics on 14 October."',
      cPlusTrapNote:
        'South Asian bureaucratic calques ("Kindly do the needful"), "is having... since 10 days" tense errors, and repeating demographics already known to the regular GP cost Genre, Conciseness, and Language marks.',
      explanation:
        'Use Present Perfect ("has had ... for ten days") for ongoing duration, Past Simple ("completed ... on 14 October") for dated completed events, concise clinical register, and omit facts already known to the regular GP.',
      recommendedLessonId: 'o5-l7',
      recommendedModuleCode: 'O5',
    },

    /* ── Domain 6: Speaking OSCE (O6) ── */
    {
      id: 'triage-q11',
      orderIndex: 11,
      domain: 'speaking',
      domainLabel: 'Speaking OSCE (O6)',
      criterionCode: 'Speaking D3 Open-Cone & ICE Unlock',
      errorGenomeId: 'eg_oet_05_compound_leading_questions',
      clinicalVignette:
        'OSCE Audio Cue: A newly diagnosed hypertensive patient hesitates sharply when you mention starting amlodipine.',
      audioCueText:
        'Hmm... a daily blood pressure pill for life? I don’t know Doctor, my uncle started heart tablets two years ago and he felt dizzy all the time.',
      speakerGender: 'male',
      questionStem:
        'Which clinician response earns top Calgary-Cambridge marks (A2, B1–B2, D1/D3) and unlocks the patient’s hidden concern?',
      options: [
        '"Do you get headaches, blurred vision, or chest pain, and you haven’t been skipping exercise or eating salty food, have you?"',
        '"You must take amlodipine every morning or you risk a major stroke — don’t listen to stories about your uncle."',
        '"Hearing what happened to your uncle would naturally make anyone hesitant about starting a daily tablet. Could you tell me a bit more about what worries you most about taking this medicine?"',
        '"I understand your concern. Now let me list the pharmacology, half-life, and calcium-channel mechanism of amlodipine."',
      ],
      correctAnswer:
        '"Hearing what happened to your uncle would naturally make anyone hesitant about starting a daily tablet. Could you tell me a bit more about what worries you most about taking this medicine?"',
      cPlusTrapNote:
        'Firing compound/leading checklist questions (D3) or brushing off the uncle cue shuts down trust and keeps gated ICE concerns locked.',
      explanation:
        'Naming the exact emotional cue (NURSE empathy) followed by ONE single-stem open question unlocks B1–B3 Patient Perspective and avoids D3 compound-leading penalties.',
      recommendedLessonId: 'o6-l2',
      recommendedModuleCode: 'O6',
    },
    {
      id: 'triage-q12',
      orderIndex: 12,
      domain: 'speaking',
      domainLabel: 'Speaking OSCE (O6)',
      criterionCode: 'Speaking 20s Lay Chunk & Teach-Back',
      errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
      clinicalVignette:
        'OSCE Audio Cue: You need to explain a new asthma preventer inhaler, rinsing after puffs, and urgent return red flags to an anxious parent.',
      audioCueText:
        'There are two different inhalers here and I am terrified of mixing them up when he starts wheezing at night.',
      speakerGender: 'female',
      questionStem:
        'Which Information-Giving strategy (Indicators E1–E5) scores in the 380–450 Grade B+/A band?',
      options: [
        'Deliver a complete 90-second explanation covering pathophysiology, corticosteroids, rinsing, and emergency signs in one uninterrupted turn so every bullet finishes quickly.',
        'Check what she already knows first, explain ONE plain 20-second chunk (brown daily preventer calms airway swelling; rinse mouth afterwards), pause to check understanding, then invite non-shaming teach-back on red flags.',
        'Finish your explanation and ask "You understand everything clearly, right?" without pausing mid-way.',
        'Hand over the printed leaflet silently and move straight to closing the consultation.',
      ],
      correctAnswer:
        'Check what she already knows first, explain ONE plain 20-second chunk (brown daily preventer calms airway swelling; rinse mouth afterwards), pause to check understanding, then invite non-shaming teach-back on red flags.',
      cPlusTrapNote:
        '90-second unchunked monologues trigger EG-OET-07 penalties and overwhelm anxious patients, capping Speaking at 340 C+.',
      explanation:
        'Ask-Tell-Ask (E1), plain lay translation (E2), <= 20s chunk-and-check pacing (E3), and non-shaming teach-back reliably push Speaking past AHPRA’s 360+ threshold.',
      recommendedLessonId: 'o6-l4',
      recommendedModuleCode: 'O6',
    },
  ] as const;

const ALL_DOMAINS: readonly OetDiagnosticSkillDomain[] = [
  'regulator_strategy',
  'reading_part_a',
  'reading_parts_bc',
  'listening',
  'writing',
  'speaking',
] as const;

function buildPrescriptionItem(params: {
  lessonId: string;
  reason: string;
  criterionCode: string;
  errorGenomeId: OetErrorGenomeId;
  priorityRank: number;
}): OetDiagnosticPrescriptionItem {
  const meta = PRESCRIBED_LESSON_META[params.lessonId] ?? {
    lessonTitle: 'OET Clinical Mastery Lesson',
    moduleCode: 'O1' as OetModuleCode,
  };
  return {
    lessonId: params.lessonId,
    lessonTitle: meta.lessonTitle,
    moduleCode: meta.moduleCode,
    reason: params.reason,
    criterionCode: params.criterionCode,
    errorGenomeId: params.errorGenomeId,
    priorityRank: params.priorityRank,
  };
}

/**
 * Deterministically evaluates the 12-Minute 4-Skill Clinical Diagnostic Triage Intake
 * and synthesizes 3–5 prioritized highest-ROI O1–O6 study prescriptions.
 */
export function evaluateOetDiagnosticTriage(
  answersByQuestionId: Record<string, string>,
  targetRegulator: OetRegulatorId = 'uk_gmc'
): OetDiagnosticTriageEvaluation {
  const totalCount = OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length;
  let correctCount = 0;

  const domainAccum: Record<
    OetDiagnosticSkillDomain,
    { correct: number; total: number; accuracyPct: number }
  > = {
    regulator_strategy: { correct: 0, total: 0, accuracyPct: 0 },
    reading_part_a: { correct: 0, total: 0, accuracyPct: 0 },
    reading_parts_bc: { correct: 0, total: 0, accuracyPct: 0 },
    listening: { correct: 0, total: 0, accuracyPct: 0 },
    writing: { correct: 0, total: 0, accuracyPct: 0 },
    speaking: { correct: 0, total: 0, accuracyPct: 0 },
  };

  const missedQuestions: OetDiagnosticTriageQuestion[] = [];
  const triggeredGenomeSet = new Set<OetErrorGenomeId>();

  for (const q of OET_DIAGNOSTIC_TRIAGE_QUESTIONS) {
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

  const estimatedBaselineBandLabel =
    accuracyPct >= 83
      ? '380–430 Baseline (Grade B+ Trajectory)'
      : accuracyPct >= 67
        ? '340–370 Borderline Gate (Targeted Repair Needed)'
        : '280–330 C/C+ Foundation (High-ROI Shift Required)';

  // Rank missed items prioritizing lowest-scoring domains first
  const sortedMisses = [...missedQuestions].sort((a, b) => {
    const accDiff =
      domainAccum[a.domain].accuracyPct - domainAccum[b.domain].accuracyPct;
    if (accDiff !== 0) return accDiff;
    return a.orderIndex - b.orderIndex;
  });

  const weakestCriteria: string[] =
    sortedMisses.length > 0
      ? Array.from(new Set(sortedMisses.map((q) => q.criterionCode))).slice(
          0,
          6
        )
      : [
          'Part A 45s/Item Header Lookup',
          'Speaking 20s Lay Chunk & Teach-Back',
        ];

  const prescribedLessons: OetDiagnosticPrescriptionItem[] = [];
  const seenLessonIds = new Set<string>();

  for (const q of sortedMisses) {
    if (prescribedLessons.length >= 4) break;
    if (seenLessonIds.has(q.recommendedLessonId)) continue;
    seenLessonIds.add(q.recommendedLessonId);
    prescribedLessons.push(
      buildPrescriptionItem({
        lessonId: q.recommendedLessonId,
        reason: `Targeted repair for ${q.criterionCode} — ${q.cPlusTrapNote}`,
        criterionCode: q.criterionCode,
        errorGenomeId: q.errorGenomeId,
        priorityRank: prescribedLessons.length + 1,
      })
    );
  }

  // Append regulator-aligned capstone / stretch drills so every student receives 3..5 items
  const stretchCandidates: Array<{
    lessonId: string;
    reason: string;
    criterionCode: string;
    errorGenomeId: OetErrorGenomeId;
  }> =
    targetRegulator === 'australia_ahpra'
      ? [
          {
            lessonId: 'o2-l6',
            reason:
              'AHPRA 2026 requires 360+ Reading — benchmark your 20-item Part A speed at <= 45s/item.',
            criterionCode: 'Part A 45s/Item Header Lookup',
            errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
          },
          {
            lessonId: 'o6-l10',
            reason:
              'AHPRA 2026 requires 360+ Speaking — verify dual-card OSCE stamina and ICE unlock.',
            criterionCode: 'Speaking 20s Lay Chunk & Teach-Back',
            errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          },
          {
            lessonId: 'o3-l6',
            reason:
              'Build 45-minute Reading Parts B & C stamina for sustained 360+ clinical accuracy.',
            criterionCode: 'Part C Evidence vs. Outside Knowledge',
            errorGenomeId: 'eg_oet_12_stance_reference_trap',
          },
        ]
      : [
          {
            lessonId: 'o5-l10',
            reason:
              'Validate 5m reading + 40m case-note letter drafting under the 180–200 word OET rubric.',
            criterionCode: 'Writing Paragraph-1 Purpose Gate',
            errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          },
          {
            lessonId: 'o6-l10',
            reason:
              'Benchmark back-to-back 5-minute OSCE consultations across all 9 linguistic & clinical criteria.',
            criterionCode: 'Speaking D3 Open-Cone & ICE Unlock',
            errorGenomeId: 'eg_oet_05_compound_leading_questions',
          },
          {
            lessonId: 'o2-l6',
            reason:
              'Lock in 15-minute 20-question Part A clinical lookup speed with zero inflection slips.',
            criterionCode: 'Part A 45s/Item Header Lookup',
            errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
          },
        ];

  const targetCount = Math.min(5, Math.max(3, prescribedLessons.length + 1));
  for (const stretch of stretchCandidates) {
    if (prescribedLessons.length >= targetCount) break;
    if (seenLessonIds.has(stretch.lessonId)) continue;
    seenLessonIds.add(stretch.lessonId);
    prescribedLessons.push(
      buildPrescriptionItem({
        ...stretch,
        priorityRank: prescribedLessons.length + 1,
      })
    );
  }

  return {
    correctCount,
    totalCount,
    accuracyPct,
    estimatedBaselineBandLabel,
    domainScores: domainAccum,
    weakestCriteria,
    triggeredErrorGenomeIds: Array.from(triggeredGenomeSet),
    prescribedLessons,
  };
}

/**
 * Rehydrates 3–5 prioritized O1–O6 study prescriptions from saved
 * `preferences.weakestCriteria` so the personalized roadmap persists on reload.
 */
export function buildPrescriptionFromSavedCriteria(
  weakestCriteria: readonly string[]
): OetDiagnosticPrescriptionItem[] {
  const prescribed: OetDiagnosticPrescriptionItem[] = [];
  const seenLessons = new Set<string>();

  for (const rawCriterion of weakestCriteria) {
    if (prescribed.length >= 5) break;
    const norm = rawCriterion.trim().toLowerCase();
    if (!norm) continue;

    const matched = OET_DIAGNOSTIC_TRIAGE_QUESTIONS.find(
      (q) =>
        q.criterionCode.toLowerCase() === norm ||
        q.domainLabel.toLowerCase().includes(norm) ||
        q.errorGenomeId.toLowerCase() === norm ||
        norm.includes(q.criterionCode.toLowerCase().slice(0, 14))
    );

    if (matched && !seenLessons.has(matched.recommendedLessonId)) {
      seenLessons.add(matched.recommendedLessonId);
      prescribed.push(
        buildPrescriptionItem({
          lessonId: matched.recommendedLessonId,
          reason: `Prescribed from your Diagnostic Triage gap: ${matched.criterionCode}.`,
          criterionCode: matched.criterionCode,
          errorGenomeId: matched.errorGenomeId,
          priorityRank: prescribed.length + 1,
        })
      );
    }
  }

  const fallbacks: Array<{
    lessonId: string;
    reason: string;
    criterionCode: string;
    errorGenomeId: OetErrorGenomeId;
  }> = [
    {
      lessonId: 'o2-l6',
      reason: 'High-ROI timed 15-minute 20-item Reading Part A lookup sprint.',
      criterionCode: 'Part A 45s/Item Header Lookup',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
    },
    {
      lessonId: 'o5-l1',
      reason: 'Lock in Paragraph-1 Clinical Purpose to clear the 340 C+ Writing ceiling.',
      criterionCode: 'Writing Paragraph-1 Purpose Gate',
      errorGenomeId: 'eg_oet_03_buried_letter_purpose',
    },
    {
      lessonId: 'o6-l4',
      reason: 'Master plain lay translation and 20-second chunk-and-check teach-back.',
      criterionCode: 'Speaking 20s Lay Chunk & Teach-Back',
      errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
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

function computeHalfSplitFromOrderedBooleans(
  orderedCorrectFlags: readonly boolean[]
): OetPaperHalfStaminaMetrics | null {
  const total = orderedCorrectFlags.length;
  if (total < 2) return null;

  const splitIdx = Math.ceil(total / 2);
  const earlySlice = orderedCorrectFlags.slice(0, splitIdx);
  const lateSlice = orderedCorrectFlags.slice(splitIdx);
  if (earlySlice.length === 0 || lateSlice.length === 0) return null;

  const earlyCorrect = earlySlice.filter(Boolean).length;
  const earlyTotal = earlySlice.length;
  const earlyAccuracyPct = Math.round((earlyCorrect / earlyTotal) * 100);

  const lateCorrect = lateSlice.filter(Boolean).length;
  const lateTotal = lateSlice.length;
  const lateAccuracyPct = Math.round((lateCorrect / lateTotal) * 100);

  const dropOffPctPoints = earlyAccuracyPct - lateAccuracyPct;
  const fatigueDetected = dropOffPctPoints >= 15;

  return {
    earlyCorrect,
    earlyTotal,
    earlyAccuracyPct,
    lateCorrect,
    lateTotal,
    lateAccuracyPct,
    dropOffPctPoints,
    fatigueDetected,
  };
}

/**
 * Pure Early-Half (Q1–Q21) vs. Late-Half (Q22–Q42) Cognitive Fatigue & Stamina
 * Telemetry engine for 185-minute full endurance mocks and Part A blitzes.
 */
export function computeOetReceptiveStaminaTelemetry(params: {
  examForm: OetMockExamFormId;
  listeningPaper?: OetListeningStudioStage;
  listeningResult?: OetListeningEvaluationResult | null;
  readingPartAPaper?: OetReadingPartAStudioStage;
  readingPartAResult?: OetReadingPartAEvaluationResult | null;
  readingPartsBCPaper?: OetReadingPartsBCStudioStage;
  readingPartsBCResult?: OetReadingPartsBCEvaluationResult | null;
  partAElapsedSec?: number;
}): OetReceptiveStaminaTelemetry {
  let listeningHalfSplit: OetPaperHalfStaminaMetrics | null = null;
  if (params.listeningPaper && params.listeningResult) {
    const orderedListening = [...params.listeningPaper.questions].sort(
      (a, b) => a.questionNumber - b.questionNumber
    );
    const flags = orderedListening.map((q) =>
      Boolean(params.listeningResult?.itemResults[q.id]?.isCorrect)
    );
    listeningHalfSplit = computeHalfSplitFromOrderedBooleans(flags);
  }

  const orderedReadingFlags: boolean[] = [];
  if (params.readingPartAPaper && params.readingPartAResult) {
    const orderedA = [...params.readingPartAPaper.questions].sort(
      (a, b) => a.questionNumber - b.questionNumber
    );
    for (const q of orderedA) {
      orderedReadingFlags.push(
        Boolean(params.readingPartAResult.itemResults[q.id]?.isCorrect)
      );
    }
  }
  if (params.readingPartsBCPaper && params.readingPartsBCResult) {
    const orderedBC = [...params.readingPartsBCPaper.questions].sort(
      (a, b) => a.questionNumber - b.questionNumber
    );
    for (const q of orderedBC) {
      orderedReadingFlags.push(
        Boolean(params.readingPartsBCResult.itemResults[q.id]?.isCorrect)
      );
    }
  }
  const readingHalfSplit =
    computeHalfSplitFromOrderedBooleans(orderedReadingFlags);

  let partASecondsPerItem: number | null = null;
  let partAMeets45SecPace: boolean | null = null;
  const partATotal =
    params.readingPartAPaper?.questions.length ??
    params.readingPartAResult?.total ??
    0;
  if (
    typeof params.partAElapsedSec === 'number' &&
    Number.isFinite(params.partAElapsedSec) &&
    partATotal > 0
  ) {
    partASecondsPerItem =
      Math.round((Math.max(0, params.partAElapsedSec) / partATotal) * 10) / 10;
    partAMeets45SecPace = partASecondsPerItem <= 45;
  }

  const listeningFatigue = Boolean(listeningHalfSplit?.fatigueDetected);
  const readingFatigue = Boolean(readingHalfSplit?.fatigueDetected);
  const paceSlow = partAMeets45SecPace === false;

  let staminaVerdictHeadline: string;
  let coachingRecommendation: string;

  if (listeningFatigue && readingFatigue) {
    staminaVerdictHeadline =
      'Late-Sitting Cognitive Fatigue Detected Across Both Listening & Reading (>= 15pp Drop-Off)';
    coachingRecommendation =
      'Both Part C stretches dropped sharply after Item 21. Practise back-to-back Form A/Form B 42-item runs using 90-second Part C stem pre-reading and strict 10m Part B / 35m Part C time boxing.';
  } else if (listeningFatigue) {
    staminaVerdictHeadline = `Listening Stamina Drop-Off Detected (-${listeningHalfSplit?.dropOffPctPoints ?? 0}pp in Q22–Q42)`;
    coachingRecommendation =
      'Your Part A ear starts strong, then attention drifts during Parts B & C. Anchor every Part C stem during the 90-second prep window before audio begins and track contrastive speaker pivots.';
  } else if (readingFatigue) {
    staminaVerdictHeadline = `Reading Endurance Drop-Off Detected (-${readingHalfSplit?.dropOffPctPoints ?? 0}pp in Items 22–42)`;
    coachingRecommendation =
      'Accuracy held well early but faded across the two 800-word Part C articles. Cap Part B at 10 minutes, use [¶1]–[¶7] paragraph anchors, and reject clinician-knowledge-override distractors.';
  } else if (paceSlow) {
    staminaVerdictHeadline = `Steady Stamina, Yet Reading Part A Exceeded 45s/Item Pace (${partASecondsPerItem}s/item)`;
    coachingRecommendation =
      'Your accuracy stayed balanced across halves, but Part A lookup ran over 45s/item. Drill the 45-second A–D header map in O2-L6 and enforce a 60-second skip-and-return cap.';
  } else {
    staminaVerdictHeadline =
      'Strong 185-Minute Receptive Stamina — Consistent Early-to-Late Half Accuracy';
    coachingRecommendation =
      'Excellent endurance across full exam length with zero cognitive drop-off. Switch between Form A and Form B on retakes to verify fresh-paper reliability above your 2026 regulator target.';
  }

  return {
    examForm: params.examForm,
    listeningHalfSplit,
    readingHalfSplit,
    partASecondsPerItem,
    partAMeets45SecPace,
    staminaVerdictHeadline,
    coachingRecommendation,
  };
}
