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
      'He stayed stubbornly impervious to the merchants’ frantic appeals.',
      'He firmly refused to be swayed by the traders’ urgent requests to leave sooner.',
      'The harbor master did not like the merchants because they were greedy.',
      'He remained stubbornly calm while ignoring everyone at the port.',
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
      'They reward all 11 points if the vocabulary is sophisticated.',
      'They draw a hard cutoff at 150 words, so Points 9–11 beyond word 150 earn 0 marks.',
      'They only deduct 1 mark total for every 30 extra words.',
      'They accept bulleted notes up to 200 words as long as the facts match.',
    ],
    correctAnswer:
      'They draw a hard cutoff at 150 words, so Points 9–11 beyond word 150 earn 0 marks.',
    examinerNote:
      'Exceeding 150 words forfeits every content point beyond the cutoff and caps the Writing concision band.',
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
      'The writer uses personification in "clawed", which creates a vivid picture in the reader’s mind.',
      '"Clawed" literally means scraping with sharp nails; its predatory connotation makes decay feel aggressive and relentless, as if the rust is slowly tearing apart a skeletal ("ribs") structure.',
      'This is an effective metaphor because rust is brown and old iron roofs get damaged over time.',
      'The writer wants us to know the station needs repair by using strong imagery.',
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
      'Start with waking up late, rushing through traffic, losing a ticket, and chasing the conductor.',
      'Frame 4 sensory zones: amber glare across exhaust haze -> overlapping conductor calls -> hot vinyl seats & cardamom tea steam -> taillights blurring into dusk.',
      'Invent a dramatic mystery where a stranger leaves a locked suitcase beside your bench.',
      'Write a balanced essay debating the pros and cons of public transport in big cities.',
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
      'Quoting both articles word-for-word in equal paragraphs without taking a clear side.',
      'Addressing the council directly, synthesizing ideas from both texts, exposing implicit flaws in the weaker claims, and arguing a well-supported recommendation.',
      'Ignoring the two stimulus texts and writing purely from personal experience.',
      'Using formal colonial salutations such as "Respected Sir, I beg to state".',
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
      'Because examiners forbid any mention of emotions in narratives.',
      'Memorized clichés and the "it was all a dream" reset erase genuine stakes and signal pre-rehearsed phrasing.',
      'Because metaphors are only allowed in Paper 1 Reading.',
      'Because narrative essays must always be written in the third person.',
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
      'The monsoon drain overflowed within minutes, therefore commuters abandoned their motorbikes.',
      'Because the monsoon drain overflowed within minutes; commuters abandoned their motorbikes.',
      'The monsoon drain overflowed within minutes; consequently, commuters abandoned their motorbikes along the curb.',
      'The monsoon drain overflowed within minutes, and, commuters abandoned their motorbikes.',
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
      'Respected Sir, students cannot cope up with the syllabus before giving exams; kindly look into it.',
      'Dear Principal, several students are struggling to manage the revised syllabus ahead of sitting their final examinations, so I would appreciate your reviewing the pacing schedule.',
      'Hey Principal, this syllabus is way too long for us to give exams so fix it soon.',
      'Most humbly and respectfully, I submit that we discussed about the syllabus and want to return back to old chapters.',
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
      'She was nervous and felt very anxious about entering the office.',
      'First, she feared the curator would dismiss her cracked sketches as amateur; second, she overheard a tense phone call inside and worried about interrupting.',
      'She hesitated because she stood outside the door for a long time without knocking.',
      'Nadia is a shy student who always feels scared when meeting adults.',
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
      'When the power cut hits the exam hall, the invigilator grabbed his torch and walked swiftly.',
      'When the power cut hit the exam hall, the invigilator grabbed his torch and walked swiftly toward the back row while everyone held their breath.',
      'When the power cut had hitting the exam hall, the invigilator was grab his torch.',
      'Keep the mixed tenses because shifting to present makes it sound more dramatic.',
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
      'Write 140 words including "I think Pakistan should copy this idea in Lahore" with no heading.',
      'Add a concise title ("Urban Benefits of Rainwater Harvesting") and condense the core facts objectively into ~75–80 third-person words with zero personal opinion.',
      'Copy the first sentence of each paragraph verbatim to reach 100 words.',
      'Write 6 numbered bullet points with personal examples from your neighborhood.',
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
      'Yes, tablets are very good and light to carry. That is all.',
      'I support a blended model rather than a full switch: while tablets update science diagrams instantly and cut heavy bag weight, printed books still protect deep reading focus during long exam prep without screen fatigue.',
      'In this modern era of globalization, technology has pros and cons like two sides of a coin.',
      'I do not know, maybe teachers should decide because they know better.',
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

export function evaluateOlevelDiagnosticTriage(
  answers: Record<string, string>,
  track: OlevelExamTrackId
): OlevelDiagnosticEvaluation {
  let correctCount = 0;
  const domainBreakdown: Record<string, { correct: number; total: number }> = {};
  const missedAos: OlevelAssessmentObjective[] = [];
  const missedGenomeIds: OlevelErrorGenomeId[] = [];
  const prescribedLessonIds: string[] = [];

  for (const item of OLEVEL_DIAGNOSTIC_ITEMS) {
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

  const totalCount = OLEVEL_DIAGNOSTIC_ITEMS.length;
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
