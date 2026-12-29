import {
  isOlevelLessonRelevantToTrack,
  OLEVEL_ALL_SKILL_LESSONS,
} from './blueprint.ts';
import type {
  OlevelAssessmentObjective,
  OlevelDiagnosticEvaluation,
  OlevelDiagnosticItem,
  OlevelErrorGenomeId,
  OlevelExamTrackId,
  OlevelStudyPrescriptionItem,
} from '../../types/olevel.ts';

/**
 * 10-Minute (600s) 12-Item Cross-Track Diagnostic Triage for Cambridge O-Level
 * 1123, IGCSE 0500 / 0510, and FBISE SLO / Provincial BISE English.
 * Maps 1-to-1 across all 12 Pakistani School Exam Error-Genomes (EG-OB-01..12).
 */

export const OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC = 600;

export const OLEVEL_DIAGNOSTIC_ITEMS: readonly OlevelDiagnosticItem[] = [
  {
    id: 'ob-diag-01',
    orderIndex: 1,
    domainLabel: 'Paper 1 Reading (Own Words)',
    aoTag: 'R1_explicit',
    errorGenomeId: 'EG-OB-01',
    recommendedLessonId: 'ob1-l2',
    scenarioText:
      'Text A states: "The harbor master remained stubbornly impervious to the merchants’ frantic appeals for an early departure."',
    questionText:
      'Which answer earns full marks for "Using your own words, explain how the harbor master reacted"?',
    options: [
      'He firmly refused to be swayed by the traders’ urgent requests to leave sooner.',
      'He stayed stubbornly impervious to the merchants’ frantic appeals for an early departure from the quay.',
      'The harbor master disliked the visiting merchants personally because their impatience slowed down port inspections.',
      'He remained visibly irritated while ordering every merchant vessel to anchor silently until morning tide.',
    ],
    correctAnswer:
      'He firmly refused to be swayed by the traders’ urgent requests to leave sooner.',
    examinerNote:
      'Replaces both key lexical anchors ("stubbornly impervious" -> "firmly refused to be swayed"; "frantic appeals" -> "urgent requests") without verbatim lifting.',
  },
  {
    id: 'ob-diag-02',
    orderIndex: 2,
    domainLabel: 'Summary & Précis Mechanics',
    aoTag: 'R5_summary_selection',
    errorGenomeId: 'EG-OB-02',
    recommendedLessonId: 'ob1-l4',
    scenarioText:
      'In Cambridge 1123 Paper 1 Q3(a), a candidate drafts 178 words containing 11 valid points, with Points 9–11 placed in the final 28 words.',
    questionText:
      'How do Cambridge examiners mark Q3(a) continuous summaries that exceed 150 words?',
    options: [
      'They reward all 11 points generously whenever the candidate maintains varied vocabulary and formal connectives throughout.',
      'They only deduct a single writing penalty mark for every thirty excess words written beyond the guidance.',
      'They draw a hard cutoff at 150 words, so Points 9–11 beyond word 150 earn 0 marks.',
      'They accept clear bulleted notes up to 200 words provided every textual fact remains accurate and distinct.',
    ],
    correctAnswer:
      'They draw a hard cutoff at 150 words, so Points 9–11 beyond word 150 earn 0 marks.',
    examinerNote:
      'Cambridge 1123 marks Q3(a) via Table R (R5 excess-material band cap) and Table W (W2 concision), protected by Mualim’s 150-word cutoff discipline.',
  },
  {
    id: 'ob-diag-03',
    orderIndex: 3,
    domainLabel: 'Writer’s Language Effects',
    aoTag: 'R4_writers_effects',
    errorGenomeId: 'EG-OB-03',
    recommendedLessonId: 'ob1-l3',
    scenarioText:
      'Text A describes an abandoned railway station: "Rust clawed slowly across the iron ribs of the roof."',
    questionText:
      'Which analysis achieves Level 5 (A*) credit on Q2 Writer’s Effects?',
    options: [
      'The writer uses striking personification in "clawed" alongside dramatic architectural imagery, which creates a very vivid picture in the reader’s mind and makes the description of the railway station immediately memorable for the audience.',
      'This is an effective descriptive metaphor because brown iron oxide naturally weakens damp railway beams over decades, showing readers the realistic scientific pace at which neglected Victorian steel structures deteriorate.',
      'The writer wants readers to notice that the abandoned depot urgently requires municipal restoration funding by repeating harsh consonant sounds across the opening paragraph to emphasize structural danger.',
      '"Clawed" literally means scraping with sharp nails; its predatory connotation makes decay feel aggressive and relentless, as if the rust is slowly tearing apart a skeletal ("ribs") structure.',
    ],
    correctAnswer:
      '"Clawed" literally means scraping with sharp nails; its predatory connotation makes decay feel aggressive and relentless, as if the rust is slowly tearing apart a skeletal ("ribs") structure.',
    examinerNote:
      'Top-band Q2 responses execute Meaning -> Precise Connotation -> Emotional/Atmospheric Effect rather than generic feature-spotting.',
  },
  {
    id: 'ob-diag-04',
    orderIndex: 4,
    domainLabel: 'Descriptive Composition',
    aoTag: 'W1_articulate_experience',
    errorGenomeId: 'EG-OB-04',
    recommendedLessonId: 'ob1-l1',
    scenarioText:
      'Paper 2 Section B Title: "Describe a busy bus terminal just before sunset."',
    questionText:
      'Which opening plan stays strictly true to a high-band Descriptive task instead of drifting into Narrative plot?',
    options: [
      'Start by waking up late in panic, rushing through evening traffic jams, losing your laminated ticket near the entrance gate, and chasing a shouting conductor across the crowded tarmac before climbing aboard.',
      'Frame 4 sensory zones: amber glare across exhaust haze -> overlapping conductor calls -> hot vinyl seats & cardamom tea steam -> taillights blurring into dusk.',
      'Invent a suspenseful thriller plot where a nervous passenger drops a padlocked leather suitcase beside your waiting bench and vanishes into the departing bus queue without looking back.',
      'Write a balanced four-paragraph discursive argument weighing the economic advantages and maintenance challenges of intercity coach terminals across rapidly growing South Asian cities.',
    ],
    correctAnswer:
      'Frame 4 sensory zones: amber glare across exhaust haze -> overlapping conductor calls -> hot vinyl seats & cardamom tea steam -> taillights blurring into dusk.',
    examinerNote:
      'Descriptive essays earn Band 5 through spatial and sensory control — never by turning into a chronological action adventure.',
  },
  {
    id: 'ob-diag-05',
    orderIndex: 5,
    domainLabel: 'Directed Writing Stance',
    aoTag: 'W4_register_audience',
    errorGenomeId: 'EG-OB-05',
    recommendedLessonId: 'ob1-l5',
    scenarioText:
      'Paper 2 Section A asks you to write a persuasive speech to your school council evaluating two opposing articles on banning smartphones in classrooms.',
    questionText:
      'What separates an A* Directed Writing script (22–25/25) from a Band 3 script (14/25)?',
    options: [
      'Addressing the council directly, synthesizing ideas from both texts, exposing implicit flaws in the weaker claims, and arguing a well-supported recommendation.',
      'Quoting full topic sentences from both printed articles verbatim in equal body paragraphs while remaining strictly neutral so the examiner sees balanced respect for every speaker’s perspective.',
      'Setting aside the two printed stimulus articles quickly so you can fill all 350 words with original personal anecdotes about classmates using messaging apps during science lessons.',
      'Opening with traditional petition salutations such as "Respected Sir, I beg to state most humbly" and closing with "Thanking you in anticipation, your obedient student" to signal high formality.',
    ],
    correctAnswer:
      'Addressing the council directly, synthesizing ideas from both texts, exposing implicit flaws in the weaker claims, and arguing a well-supported recommendation.',
    examinerNote:
      'Directed Writing tests R3 evaluation (10 marks) + W1–W5 audience-adapted register (15 marks) simultaneously.',
  },
  {
    id: 'ob-diag-06',
    orderIndex: 6,
    domainLabel: 'Composition Vocabulary & Ending',
    aoTag: 'W3_vocab_sentence_range',
    errorGenomeId: 'EG-OB-06',
    recommendedLessonId: 'ob1-l3',
    scenarioText:
      'A student finishes a narrative about losing a regional debate final with: "It was a bolt from the blue, tears rolled down my cheeks like pearls, and then I woke up and realized it was all a dream."',
    questionText:
      'Why do senior examiners penalize this ending under W1 and W3?',
    options: [
      'Because Cambridge examiners penalize any direct depiction of personal grief, embarrassment, or disappointment inside first-person narrative essays.',
      'Because extended figurative similes and sensory metaphors are credited strictly under Paper 1 Writer’s Effects rather than Paper 2 Section B narratives.',
      'Memorized clichés and the "it was all a dream" reset erase genuine stakes and signal pre-rehearsed phrasing.',
      'Because high-band Cambridge 1123 narrative compositions must maintain a detached third-person omniscient viewpoint from the opening line to the final sentence.',
    ],
    correctAnswer:
      'Memorized clichés and the "it was all a dream" reset erase genuine stakes and signal pre-rehearsed phrasing.',
    examinerNote:
      'Grounded micro-detail ("I folded my cue cards into neat squares and walked back to shake her hand") outperforms melodrama every time.',
  },
  {
    id: 'ob-diag-07',
    orderIndex: 7,
    domainLabel: 'Sentence Control & Punctuation',
    aoTag: 'W5_spag_accuracy',
    errorGenomeId: 'EG-OB-07',
    recommendedLessonId: 'ob1-l5',
    scenarioText:
      'Candidate draft: "The monsoon drain overflowed within minutes, commuters abandoned their motorbikes along the curb."',
    questionText:
      'Which revision eliminates the comma splice for Band 5 W5 sentence control?',
    options: [
      'The monsoon drain overflowed within minutes, therefore exhausted evening commuters abandoned their stalled motorbikes along the curb.',
      'Because the monsoon drain overflowed within minutes; stranded riders quickly left their flooded scooters beside the pavement.',
      'The monsoon drain overflowed within minutes, and, frustrated travellers hastily parked their stalled motorcycles near the walkway.',
      'The monsoon drain overflowed within minutes; consequently, commuters abandoned their motorbikes along the curb.',
    ],
    correctAnswer:
      'The monsoon drain overflowed within minutes; consequently, commuters abandoned their motorbikes along the curb.',
    examinerNote:
      'A semicolon before a conjunctive adverb ("; consequently,") cleanly links two independent clauses without a comma splice.',
  },
  {
    id: 'ob-diag-08',
    orderIndex: 8,
    domainLabel: 'Modern Formal Register (L1 Calques)',
    aoTag: 'W4_register_audience',
    errorGenomeId: 'EG-OB-08',
    recommendedLessonId: 'ob1-l5',
    scenarioText:
      'Candidate formal email: "Respected Sir, I beg to state that students cannot cope up with the syllabus before they give their final exams, so kindly do the needful."',
    questionText:
      'Which rewrite removes every Pakistani L1 calque while sounding authentically polite and formal?',
    options: [
      'Respected Sir, several students are struggling to cope up with the revised syllabus before giving their final board exams, so kindly look into the pacing schedule immediately.',
      'Dear Principal, several students are struggling to manage the revised syllabus ahead of sitting their final examinations, so I would appreciate your reviewing the pacing schedule.',
      'Hey Principal, this updated syllabus feels way too heavy for everyone before we give our annual exams next month, so please cut two chapters from the timetable soon.',
      'Most humbly and respectfully, I submit before your good self that we discussed about the revised syllabus and wish to return back to the earlier pacing plan without delay.',
    ],
    correctAnswer:
      'Dear Principal, several students are struggling to manage the revised syllabus ahead of sitting their final examinations, so I would appreciate your reviewing the pacing schedule.',
    examinerNote:
      'Replaces "Respected Sir / I beg to state", "cope up with", "give exams", and "do the needful" with natural modern formal register.',
  },
  {
    id: 'ob-diag-09',
    orderIndex: 9,
    domainLabel: 'Paper 1 Point Separation',
    aoTag: 'R2_implicit_attitude',
    errorGenomeId: 'EG-OB-09',
    recommendedLessonId: 'ob1-l2',
    scenarioText:
      'A 2-mark implicit question asks: "Give two reasons why Nadia hesitated before knocking on the curator’s door."',
    questionText:
      'Which response secures both marks cleanly?',
    options: [
      'First, she feared the curator would dismiss her cracked sketches as amateur; second, she overheard a tense phone call inside and worried about interrupting.',
      'She felt intensely nervous, deeply anxious, and visibly unsettled about stepping into the senior curator’s quiet office without an official appointment letter.',
      'She hesitated outside the wooden doorway because she paused silently in the empty museum hallway for several awkward minutes before raising her hand.',
      'Nadia is naturally a quiet, reserved art student who consistently feels intimidated whenever she must speak face-to-face with experienced gallery directors.',
    ],
    correctAnswer:
      'First, she feared the curator would dismiss her cracked sketches as amateur; second, she overheard a tense phone call inside and worried about interrupting.',
    examinerNote:
      'Avoids point bundling ("nervous" + "anxious" = 1 mark only) by presenting two distinct text-grounded inferences.',
  },
  {
    id: 'ob-diag-10',
    orderIndex: 10,
    domainLabel: 'Narrative & Translation Tense Control',
    aoTag: 'W5_spag_accuracy',
    errorGenomeId: 'EG-OB-10',
    recommendedLessonId: 'ob1-l1',
    scenarioText:
      'Candidate paragraph: "When the power cut hit the exam hall, the invigilator grabbed his torch and walks swiftly toward the back row while everyone holds their breath."',
    questionText:
      'Which correction locks consistent narrative tense?',
    options: [
      'When the sudden power cut hits the crowded exam hall, the senior invigilator grabbed his metal torch and walked swiftly toward the nervous back row.',
      'When the sudden power cut had hitting the crowded exam hall, the senior invigilator was grab his metal torch and walked swiftly past every silent desk.',
      'When the power cut hit the exam hall, the invigilator grabbed his torch and walked swiftly toward the back row while everyone held their breath.',
      'Keep the shifting past and present verbs intact because jumping suddenly into present tense creates vivid immediacy during a suspenseful exam-hall crisis.',
    ],
    correctAnswer:
      'When the power cut hit the exam hall, the invigilator grabbed his torch and walked swiftly toward the back row while everyone held their breath.',
    examinerNote:
      'All finite verbs ("hit", "grabbed", "walked", "held") remain consistently anchored in simple past.',
  },
  {
    id: 'ob-diag-11',
    orderIndex: 11,
    domainLabel: 'FBISE / BISE Précis & Summary Objectivity',
    aoTag: 'BOARD_slo_precis_translation',
    errorGenomeId: 'EG-OB-11',
    recommendedLessonId: 'ob1-l4',
    scenarioText:
      'A 240-word FBISE unseen passage explains how rooftop rainwater harvesting lowers urban flooding and cuts municipal pump costs.',
    questionText:
      'Which précis approach meets strict FBISE/BISE SLO marking rules?',
    options: [
      'Draft 140 continuous words ending with "I strongly believe Pakistan should enforce rooftop tanks across Lahore immediately" while leaving out any separate heading.',
      'Copy the opening topic sentence from each paragraph word-for-word to preserve technical accuracy and keep the summary near 115 words without paraphrasing.',
      'Organize six numbered bullet points listing local neighbourhood examples from your own city alongside a brief personal conclusion praising municipal engineers.',
      'Add a concise title ("Urban Benefits of Rainwater Harvesting") and condense the core facts objectively into ~75–80 third-person words with zero personal opinion.',
    ],
    correctAnswer:
      'Add a concise title ("Urban Benefits of Rainwater Harvesting") and condense the core facts objectively into ~75–80 third-person words with zero personal opinion.',
    examinerNote:
      'FBISE/BISE précis awards dedicated marks for a suitable title, strict 1/3 compression (~80w of 240w), third-person voice, and zero opinion injection.',
  },
  {
    id: 'ob-diag-12',
    orderIndex: 12,
    domainLabel: 'IGCSE Oral Endorsement & Spoken Defense',
    aoTag: 'SL_oral_endorsement',
    errorGenomeId: 'EG-OB-12',
    recommendedLessonId: 'ob1-l1',
    scenarioText:
      'IGCSE 0510 / 0500 Examiner asks: "Do you think schools should replace printed textbooks with tablets?"',
    questionText:
      'Which spoken response earns Grade 1 (High) oral endorsement?',
    options: [
      'Yes, tablets are definitely very modern, light to carry in school backpacks, and helpful for checking homework quickly, so every school should switch completely away from heavy paper books.',
      'I support a blended model rather than a full switch: while tablets update science diagrams instantly and cut heavy bag weight, printed books still protect deep reading focus during long exam prep without screen fatigue.',
      'In this fast-changing modern era of globalization and rapid digital innovation, educational technology clearly carries both advantages and disadvantages like two opposite sides of the very same silver coin.',
      'Honestly, I cannot decide whether digital screens or traditional paper textbooks are superior because experienced teachers and ministry planners understand curriculum budgets much better than secondary students do.',
    ],
    correctAnswer:
      'I support a blended model rather than a full switch: while tablets update science diagrams instantly and cut heavy bag weight, printed books still protect deep reading focus during long exam prep without screen fatigue.',
    examinerNote:
      'High-band speaking pairs clear stance + specific school example + balanced nuance in natural connected speech.',
  },
];

const PRESCRIPTION_LIBRARY: Record<
  string,
  Omit<OlevelStudyPrescriptionItem, 'priorityRank'>
> = {
  'ob1-l1': {
    lessonId: 'ob1-l1',
    moduleCode: 'OB1',
    lessonTitle: '1123, IGCSE & Board Mark-Scheme Physics & Timing',
    aoTag: 'W1_articulate_experience',
    errorGenomeId: 'EG-OB-04',
    reason:
      'Locks exact paper weightings, descriptive-vs-narrative discipline, and consistent tense/oral expansion.',
    contentStatus: 'authored',
  },
  'ob1-l2': {
    lessonId: 'ob1-l2',
    moduleCode: 'OB1',
    lessonTitle: 'Explicit vs. Implicit Inference & Own-Words Paraphrase Lock',
    aoTag: 'R1_explicit',
    errorGenomeId: 'EG-OB-01',
    reason:
      'Eliminates 5-word verbatim lifting and 1-mark point bundling across Paper 1 comprehension.',
    contentStatus: 'authored',
  },
  'ob1-l3': {
    lessonId: 'ob1-l3',
    moduleCode: 'OB1',
    lessonTitle: 'Writer’s Effects 3-Step Zoom: Meaning -> Connotation -> Impact',
    aoTag: 'R4_writers_effects',
    errorGenomeId: 'EG-OB-03',
    reason:
      'Replaces empty technique-spotting and academy clichés with Band 5 connotation analysis.',
    contentStatus: 'authored',
  },
  'ob1-l4': {
    lessonId: 'ob1-l4',
    moduleCode: 'OB1',
    lessonTitle: '150-Word Continuous Summary & FBISE 1/3 Précis Compression',
    aoTag: 'R5_summary_selection',
    errorGenomeId: 'EG-OB-02',
    reason:
      'Trains strict word-ceiling control, continuous prose cohesion, and objective third-person précis titles.',
    contentStatus: 'authored',
  },
  'ob1-l5': {
    lessonId: 'ob1-l5',
    moduleCode: 'OB1',
    lessonTitle: 'Directed Writing Register Shift & Colonial-Calque Unlearning',
    aoTag: 'W4_register_audience',
    errorGenomeId: 'EG-OB-08',
    reason:
      'Cuts Pakistani L1 calques and comma splices while locking persuasive Directed Writing audience voice.',
    contentStatus: 'authored',
  },
};

const AO_TO_LESSON_MAP: Record<OlevelAssessmentObjective, string> = {
  R1_explicit: 'ob1-l2',
  R2_implicit_attitude: 'ob1-l2',
  R3_analyze_evaluate: 'ob1-l5',
  R4_writers_effects: 'ob1-l3',
  R5_summary_selection: 'ob1-l4',
  W1_articulate_experience: 'ob1-l1',
  W2_organize_structure: 'ob1-l4',
  W3_vocab_sentence_range: 'ob1-l3',
  W4_register_audience: 'ob1-l5',
  W5_spag_accuracy: 'ob1-l5',
  SL_oral_endorsement: 'ob1-l1',
  BOARD_slo_precis_translation: 'ob1-l4',
};

export function buildOlevelPrescriptionFromSavedAos(
  savedAos: readonly OlevelAssessmentObjective[]
): OlevelStudyPrescriptionItem[] {
  const seen = new Set<string>();
  const out: OlevelStudyPrescriptionItem[] = [];

  for (const ao of savedAos) {
    const lessonId = AO_TO_LESSON_MAP[ao] ?? 'ob1-l1';
    if (seen.has(lessonId)) continue;
    const entry = PRESCRIPTION_LIBRARY[lessonId];
    if (!entry) continue;
    seen.add(lessonId);
    out.push({ ...entry, priorityRank: out.length + 1 });
    if (out.length >= 3) break;
  }

  for (const fallbackId of ['ob1-l2', 'ob1-l4', 'ob1-l5']) {
    if (out.length >= 3) break;
    if (seen.has(fallbackId)) continue;
    const entry = PRESCRIPTION_LIBRARY[fallbackId];
    if (!entry) continue;
    seen.add(fallbackId);
    out.push({ ...entry, priorityRank: out.length + 1 });
  }

  return out;
}

export function getTrackFilteredOlevelDiagnosticItems(
  track: OlevelExamTrackId
): readonly OlevelDiagnosticItem[] {
  const slotById = new Map(OLEVEL_ALL_SKILL_LESSONS.map((slot) => [slot.id, slot]));

  return OLEVEL_DIAGNOSTIC_ITEMS.filter((item) => {
    const slot = slotById.get(item.recommendedLessonId);
    if (!slot || !isOlevelLessonRelevantToTrack(slot, track)) {
      return false;
    }
    if (
      track === 'cambridge_1123' &&
      (item.aoTag === 'BOARD_slo_precis_translation' ||
        item.aoTag === 'SL_oral_endorsement')
    ) {
      return false;
    }
    if (
      track === 'igcse_0500' &&
      item.aoTag === 'BOARD_slo_precis_translation'
    ) {
      return false;
    }
    if (
      track === 'igcse_0510' &&
      (item.aoTag === 'BOARD_slo_precis_translation' ||
        item.aoTag === 'R4_writers_effects')
    ) {
      return false;
    }
    if (
      track === 'pak_fbise_bise' &&
      (item.aoTag === 'SL_oral_endorsement' ||
        item.aoTag === 'R4_writers_effects')
    ) {
      return false;
    }
    return true;
  });
}

export function evaluateOlevelDiagnosticTriage(
  answers: Record<string, string>,
  track: OlevelExamTrackId,
  activeItems: readonly OlevelDiagnosticItem[] = OLEVEL_DIAGNOSTIC_ITEMS
): OlevelDiagnosticEvaluation {
  const itemsToScore =
    activeItems.length > 0 ? activeItems : OLEVEL_DIAGNOSTIC_ITEMS;
  let correctCount = 0;
  const domainBreakdown: Record<string, { correct: number; total: number }> = {};
  const missedAos: OlevelAssessmentObjective[] = [];
  const missedGenomeIds: OlevelErrorGenomeId[] = [];
  const prescribedLessonIds: string[] = [];

  for (const item of itemsToScore) {
    const bucket = domainBreakdown[item.domainLabel] ?? { correct: 0, total: 0 };
    bucket.total += 1;
    const chosen = (answers[item.id] ?? '').trim();
    if (chosen === item.correctAnswer) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      missedAos.push(item.aoTag);
      missedGenomeIds.push(item.errorGenomeId);
      prescribedLessonIds.push(item.recommendedLessonId);
    }
    domainBreakdown[item.domainLabel] = bucket;
  }

  const totalCount = itemsToScore.length;
  const accuracyPct = Math.round((correctCount / Math.max(1, totalCount)) * 100);

  const estimatedBaselineGrade =
    track === 'pak_fbise_bise'
      ? accuracyPct >= 90
        ? 'A1 (90%+)'
        : accuracyPct >= 75
          ? 'A (80%+)'
          : accuracyPct >= 60
            ? 'B (70%+)'
            : 'C (Needs SLO Focus)'
      : accuracyPct >= 88
        ? 'A* Trajectory'
        : accuracyPct >= 75
          ? 'Grade A Trajectory'
          : accuracyPct >= 62
            ? 'Grade B Trajectory'
            : 'Grade C/D Baseline';

  const weakestAos = Array.from(new Set(missedAos)).slice(0, 4);

  const seenLessons = new Set<string>();
  const prescribedLessons: OlevelStudyPrescriptionItem[] = [];
  for (const lid of prescribedLessonIds) {
    if (seenLessons.has(lid)) continue;
    const entry = PRESCRIPTION_LIBRARY[lid];
    if (!entry) continue;
    seenLessons.add(lid);
    prescribedLessons.push({
      ...entry,
      priorityRank: prescribedLessons.length + 1,
    });
    if (prescribedLessons.length >= 3) break;
  }

  if (prescribedLessons.length < 3) {
    for (const fallback of buildOlevelPrescriptionFromSavedAos(weakestAos)) {
      if (prescribedLessons.length >= 3) break;
      if (seenLessons.has(fallback.lessonId)) continue;
      seenLessons.add(fallback.lessonId);
      prescribedLessons.push({
        ...fallback,
        priorityRank: prescribedLessons.length + 1,
      });
    }
  }

  return {
    track,
    correctCount,
    totalCount,
    accuracyPct,
    estimatedBaselineGrade,
    domainBreakdown,
    weakestAos,
    missedGenomeIds,
    prescribedLessons,
  };
}
