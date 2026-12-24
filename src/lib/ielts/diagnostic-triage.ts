import type {
  IeltsActiveTrack,
  IeltsBandCriterion,
  IeltsDiagnosticPaper,
  IeltsDiagnosticPrescriptionItem,
  IeltsDiagnosticTriageEvaluation,
  IeltsDiagnosticTriageItem,
} from '../../types/ielts.ts';

/**
 * Pure, deterministic (<2ms), client-safe 10-Minute 12-Item IELTS 4-Skill
 * Diagnostic Triage Engine (Wave DEPTH-5).
 *
 * Maps 12 high-discrimination items (3 Reading, 3 Writing, 3 Listening,
 * 3 Speaking) across 12 canonical IELTS Error-Genome families to generate an
 * estimated baseline Band (4.5–8.5) and personalized M1–M8 study prescription.
 */

export const IELTS_DIAGNOSTIC_TIME_LIMIT_SEC = 600;

export const IELTS_DIAGNOSTIC_TRIAGE_ITEMS: readonly IeltsDiagnosticTriageItem[] =
  [
    // ── READING (3 Items) ──
    {
      id: 'ielts-diag-r1',
      orderIndex: 1,
      paper: 'reading',
      paperLabel: 'Reading',
      errorGenomeTag: 'eg_tfng_false_vs_not_given',
      criterionCode: 'RAW_ACCURACY',
      vignette:
        'Passage excerpt: "Urban vertical farms cut water consumption by 70%, though independent economists have yet to publish verified long-term profitability audits." Statement: "Vertical farms are already more profitable than open-field farms."',
      questionStem:
        'Under official IELTS Reading logic, what is the accurate verdict?',
      options: [
        'NOT GIVEN — the passage says long-term profitability has not yet been audited, so it neither confirms nor contradicts the claim.',
        'FALSE — because vertical farms use high electricity and are obviously less profitable.',
        'TRUE — because a 70% water reduction logically guarantees higher profitability.',
        'FALSE — because economists proved vertical farms lose money every quarter.',
      ],
      correctAnswer:
        'NOT GIVEN — the passage says long-term profitability has not yet been audited, so it neither confirms nor contradicts the claim.',
      band6TrapNote:
        'Using outside knowledge ("high electricity") turns a NOT GIVEN statement into a false contradiction.',
      explanation:
        'FALSE requires an explicit contradiction in the text. Because profitability audits are simply absent ("have yet to publish"), the verdict is strictly NOT GIVEN.',
      recommendedLessonId: 'ielts-m2-l1',
      recommendedModuleCode: 'M2',
      coreBridgeLessonId: 'u9-l2',
    },
    {
      id: 'ielts-diag-r2',
      orderIndex: 2,
      paper: 'reading',
      paperLabel: 'Reading',
      errorGenomeTag: 'eg_heading_keyword_trap',
      criterionCode: 'RAW_ACCURACY',
      vignette:
        'Paragraph C mentions "ancient Roman aqueducts" in one opening sentence, then spends four sentences analyzing how modern ceramic membranes filter microplastics in municipal reservoirs.',
      questionStem:
        'Which Matching Heading avoids the classic IELTS single-word distractor trap?',
      options: [
        'Contemporary filtration materials tackling reservoir contaminants',
        'A historical overview of Roman engineering marvels',
        'Why ancient cities lacked ceramic water pipes',
        'How aqueducts inspired modern tourism',
      ],
      correctAnswer:
        'Contemporary filtration materials tackling reservoir contaminants',
      band6TrapNote:
        'Matching a heading to a single eye-catching proper noun ("Roman") ignores the paragraph’s controlling topic.',
      explanation:
        'Band 7.5+ readers synthesize the controlling theme of the entire paragraph rather than chasing isolated lexical overlap.',
      recommendedLessonId: 'ielts-m2-l3',
      recommendedModuleCode: 'M2',
      coreBridgeLessonId: 'u13-l3',
    },
    {
      id: 'ielts-diag-r3',
      orderIndex: 3,
      paper: 'reading',
      paperLabel: 'Reading',
      errorGenomeTag: 'eg_read_passage3_pacing_collapse',
      criterionCode: 'TIME_PACING',
      vignette:
        'At minute 42 of the 60-minute Reading test, you are still verifying Q24 in Passage 2 while Passage 3 (14 high-inference questions) remains untouched.',
      questionStem:
        'What pacing protocol protects Band 7.5+ accuracy across all 40 questions?',
      options: [
        'Cap Passage 1 at 16m, Passage 2 at 20m, and reserve 24m for Passage 3 — flag tough items and keep moving.',
        'Spend as long as needed to get 100% on Passage 1 and 2 even if only 8 minutes remain for Passage 3.',
        'Read all 3 passages completely from start to finish before reading any questions.',
        'Skip all True/False/Not Given questions permanently.',
      ],
      correctAnswer:
        'Cap Passage 1 at 16m, Passage 2 at 20m, and reserve 24m for Passage 3 — flag tough items and keep moving.',
      band6TrapNote:
        'Perfectionism on early items starves Passage 3 and causes late-half cognitive fatigue drop-off.',
      explanation:
        'Every Reading question carries 1 mark; disciplined 16m/20m/24m pacing prevents throwing away 10+ late marks.',
      recommendedLessonId: 'ielts-m2-l7',
      recommendedModuleCode: 'M2',
      coreBridgeLessonId: 'u15-l2',
    },

    // ── WRITING (3 Items) ──
    {
      id: 'ielts-diag-w1',
      orderIndex: 4,
      paper: 'writing',
      paperLabel: 'Writing',
      errorGenomeTag: 'eg_wt1_missing_clear_overview',
      criterionCode: 'TA',
      vignette:
        'An Academic Task 1 chart shows solar and wind capacity quadrupling from 2010 to 2025 while coal fell by half. A candidate writes an introduction and jumps straight into year-by-year numbers with zero summary paragraph.',
      questionStem:
        'What official Band ceiling applies when a Task 1 report lacks a clear macro overview?',
      options: [
        'Task Achievement (TA) is capped at Band 5.0 regardless of vocabulary or grammar quality.',
        'No ceiling applies as long as every single chart number is listed accurately.',
        'Only Coherence & Cohesion loses 0.5 bands.',
        'The candidate automatically receives Band 7.0 if they exceed 180 words.',
      ],
      correctAnswer:
        'Task Achievement (TA) is capped at Band 5.0 regardless of vocabulary or grammar quality.',
      band6TrapNote:
        'Listing every raw percentage without a clear "Overall," macro-trend synthesis triggers the Band 5.0 TA ceiling.',
      explanation:
        'Always place a crisp 2-sentence macro overview right after your paraphrase naming the dominant risers, fallers, and crossover trends without cluttering it with raw decimals.',
      recommendedLessonId: 'ielts-m3-l2',
      recommendedModuleCode: 'M3',
      coreBridgeLessonId: 'u11-l4',
    },
    {
      id: 'ielts-diag-w2',
      orderIndex: 5,
      paper: 'writing',
      paperLabel: 'Writing',
      errorGenomeTag: 'eg_wt2_memorized_cliche_hook',
      criterionCode: 'LR',
      vignette:
        'Task 2 question: "Some argue cities should ban private cars from historic centers. Discuss both views and give your opinion."',
      questionStem:
        'Which opening earns Band 8.0 Lexical Resource & Task Response without coaching-center clichés?',
      options: [
        'Restricting private vehicles in heritage districts can cut congestion and preserve stonework, although retail access requires reliable transit alternatives before full bans succeed.',
        'In this modern era of globalization, every coin has two sides and transport is a burning issue worldwide.',
        'From the dawn of civilization, humans have embarked on a journey of travel, so I will discuss both sides in a nutshell.',
        'It is an undeniable fact that cars are good and bad in equal measure for every single person.',
      ],
      correctAnswer:
        'Restricting private vehicles in heritage districts can cut congestion and preserve stonework, although retail access requires reliable transit alternatives before full bans succeed.',
      band6TrapNote:
        'Generic memorized hooks ("In this modern era...", "every coin has two sides") signal formulaic Band 5.5–6.0 writing.',
      explanation:
        'Band 8.0 openings paraphrase the exact issue crisply and declare a nuanced, topic-specific thesis immediately.',
      recommendedLessonId: 'ielts-m4-l3',
      recommendedModuleCode: 'M4',
      coreBridgeLessonId: 'u17-l4',
    },
    {
      id: 'ielts-diag-w3',
      orderIndex: 6,
      paper: 'writing',
      paperLabel: 'Writing',
      errorGenomeTag: 'eg_cc_mechanical_linker_overuse',
      criterionCode: 'CC',
      vignette:
        'A Task 2 body paragraph starts five consecutive sentences with: "Firstly,... Moreover,... Furthermore,... Additionally,... Therefore,..."',
      questionStem:
        'How does a Band 8.0 writer achieve seamless Cohesion without mechanical front-loaded linkers?',
      options: [
        'Use referencing pronouns ("this shift", "such subsidies"), lexical chains, and mid-sentence subordinate clauses instead of stacking sentence-initial linkers.',
        'Replace "Moreover" with longer linkers like "Notwithstanding the aforementioned".',
        'Remove all paragraph breaks so ideas stay in one continuous block.',
        'Add "On the other hand" at the start of every second sentence.',
      ],
      correctAnswer:
        'Use referencing pronouns ("this shift", "such subsidies"), lexical chains, and mid-sentence subordinate clauses instead of stacking sentence-initial linkers.',
      band6TrapNote:
        'Over-marking every sentence with mechanical connectors caps Coherence & Cohesion around Band 6.0.',
      explanation:
        'Natural academic cohesion flows through reference nouns ("this policy"), logical progression, and selective connectors.',
      recommendedLessonId: 'ielts-m4-l6',
      recommendedModuleCode: 'M4',
      coreBridgeLessonId: 'u19-l3',
    },

    // ── LISTENING (3 Items) ──
    {
      id: 'ielts-diag-l1',
      orderIndex: 7,
      paper: 'listening',
      paperLabel: 'Listening',
      errorGenomeTag: 'eg_listen_self_correction_distractor',
      criterionCode: 'RAW_ACCURACY',
      vignette:
        'Audio clip: "We originally reserved Seminar Room 14B for Tuesday—oh, hang on, the projector is being serviced there, so facilities moved us to 22A on Thursday instead."',
      questionStem:
        'Which response avoids the classic IELTS Listening self-correction distractor?',
      options: [
        '22A (Thursday) — hold answers in a mental buffer until the speaker finishes checking for pivots like "oh, hang on" or "actually".',
        '14B (Tuesday) — always lock in the very first room number spoken.',
        '14B or 22A — write both options on the answer sheet.',
        'Projector Room — paraphrase the speaker’s explanation.',
      ],
      correctAnswer:
        '22A (Thursday) — hold answers in a mental buffer until the speaker finishes checking for pivots like "oh, hang on" or "actually".',
      band6TrapNote:
        'Writing down the first number heard without waiting for a 2-second correction pivot causes rapid mark loss.',
      explanation:
        'IELTS Section 1 and Section 3 dialogues systematically plant initial distractors overturned by "oh, wait", "actually", or "sorry, I meant".',
      recommendedLessonId: 'ielts-m5-l1',
      recommendedModuleCode: 'M5',
      coreBridgeLessonId: 'u5-l3',
    },
    {
      id: 'ielts-diag-l2',
      orderIndex: 8,
      paper: 'listening',
      paperLabel: 'Listening',
      errorGenomeTag: 'eg_listen_word_limit_plural_slip',
      criterionCode: 'SPELLING_WORD_LIMIT',
      vignette:
        'Instruction: "Write NO MORE THAN TWO WORDS AND/OR A NUMBER." Sentence: "Volunteers receive free ______ during orientation week." Audio says: "All volunteers get complimentary local bus passes."',
      questionStem:
        'Which exact answer scores the mark without violating the word limit or dropping plural inflection?',
      options: [
        'bus passes',
        'local bus passes',
        'bus pass',
        'free bus passes',
      ],
      correctAnswer: 'bus passes',
      band6TrapNote:
        'Exceeding TWO WORDS ("local bus passes") or dropping plural "-es" ("bus pass") scores zero immediately.',
      explanation:
        'Respecting strict word ceilings and verifying plural grammar fit ("free bus passes") protects easy Listening marks.',
      recommendedLessonId: 'ielts-m5-l2',
      recommendedModuleCode: 'M5',
      coreBridgeLessonId: 'u8-l2',
    },
    {
      id: 'ielts-diag-l3',
      orderIndex: 9,
      paper: 'listening',
      paperLabel: 'Listening',
      errorGenomeTag: 'eg_listen_map_orientation_drift',
      criterionCode: 'RAW_ACCURACY',
      vignette:
        'A North-Up campus map shows the Main Entrance at the South edge. The guide says: "Enter through the main gate, walk straight past the fountain, and take the first branch on your east side."',
      questionStem:
        'Where should your pen point on a standard North-Up IELTS floor plan?',
      options: [
        'Upward from the South gate, then branching right (East).',
        'Downward from the top, then branching left.',
        'Directly to the bottom-left corner (Southwest).',
        'Rotate the map upside down so East is on the left.',
      ],
      correctAnswer: 'Upward from the South gate, then branching right (East).',
      band6TrapNote:
        'Confusing compass directions (East = right on North-Up maps) with subjective turns causes cascading map errors.',
      explanation:
        'Anchor your finger at the entrance before audio begins and lock North = Up, East = Right, West = Left.',
      recommendedLessonId: 'ielts-m5-l3',
      recommendedModuleCode: 'M5',
      coreBridgeLessonId: 'u6-l4',
    },

    // ── SPEAKING (3 Items) ──
    {
      id: 'ielts-diag-s1',
      orderIndex: 10,
      paper: 'speaking',
      paperLabel: 'Speaking',
      errorGenomeTag: 'eg_speak_part1_one_word_stall',
      criterionCode: 'FC',
      vignette:
        'Examiner (Part 1): "Do you prefer studying in a quiet library or a busy café?"',
      questionStem:
        'Which response demonstrates natural Band 7.5+ Part 1 expansion?',
      options: [
        'Definitely a quiet library — background chatter breaks my concentration during reading, whereas a silent desk lets me finish a full chapter in half the time.',
        'Library.',
        'Yes, I like library very much because it is good for study.',
        'To be completely honest, it is a very interesting question and every coin has two sides.',
      ],
      correctAnswer:
        'Definitely a quiet library — background chatter breaks my concentration during reading, whereas a silent desk lets me finish a full chapter in half the time.',
      band6TrapNote:
        'Clipped 1–6 word answers starve the examiner of Fluency & Lexical evidence, while stalling fillers sound rehearsed.',
      explanation:
        'Aim for a crisp 3-beat arc in Part 1: Direct Choice -> Specific Reason -> Concrete Contrast or Micro-Example.',
      recommendedLessonId: 'ielts-m6-l1',
      recommendedModuleCode: 'M6',
      coreBridgeLessonId: 'u2-l3',
    },
    {
      id: 'ielts-diag-s2',
      orderIndex: 11,
      paper: 'speaking',
      paperLabel: 'Speaking',
      errorGenomeTag: 'eg_speak_part2_chronological_list',
      criterionCode: 'FC',
      vignette:
        'During Part 2 (2-minute Cue Card), a candidate checks off all four bullet points in 48 seconds and falls silent waiting for the examiner.',
      questionStem:
        'Which strategy sustains natural 110–120 second fluency in Part 2?',
      options: [
        'Use a Past-Context -> Turning-Point Scene -> Sensory/Emotional Detail -> Present Reflection narrative spine so you speak comfortably for two full minutes.',
        'Speak twice as slowly and repeat the cue card bullets word for word.',
        'Stop at 50 seconds and ask the examiner for the next question.',
        'Recite an unrelated memorized essay about technology.',
      ],
      correctAnswer:
        'Use a Past-Context -> Turning-Point Scene -> Sensory/Emotional Detail -> Present Reflection narrative spine so you speak comfortably for two full minutes.',
      band6TrapNote:
        'Treating Cue Card bullets like a rapid checklist runs out of material under 60 seconds and lowers Fluency.',
      explanation:
        'A 4-stage temporal spine builds natural story depth and lets you glide smoothly past the 105-second mark.',
      recommendedLessonId: 'ielts-m6-l3',
      recommendedModuleCode: 'M6',
      coreBridgeLessonId: 'u10-l3',
    },
    {
      id: 'ielts-diag-s3',
      orderIndex: 12,
      paper: 'speaking',
      paperLabel: 'Speaking',
      errorGenomeTag: 'eg_speak_part3_personal_anecdote_drift',
      criterionCode: 'LR',
      vignette:
        'Examiner (Part 3): "Why do you think younger generations change careers more frequently than their parents did?"',
      questionStem:
        'Which opening properly hits the Band 8.0 Part-3 Societal Zoom-Out register?',
      options: [
        'At a structural level, rapid automation and portable digital skills have reduced the security of single-employer pensions, encouraging younger workers to pivot across industries.',
        'Well, my older cousin Hamza changed his job twice last year because his manager in Lahore was very strict.',
        'Because young people today are lazy and want easy money right away.',
        'In my opinion, every generation is different and that is just how life works.',
      ],
      correctAnswer:
        'At a structural level, rapid automation and portable digital skills have reduced the security of single-employer pensions, encouraging younger workers to pivot across industries.',
      band6TrapNote:
        'Drifting into personal family anecdotes ("my cousin Hamza...") in Part 3 caps abstract discussion range at Band 6.0.',
      explanation:
        'Part 3 tests abstract societal generalization, causal mechanisms, and nuanced comparison across groups or eras.',
      recommendedLessonId: 'ielts-m6-l5',
      recommendedModuleCode: 'M6',
      coreBridgeLessonId: 'u21-l3',
    },
  ];

const LESSON_TITLE_LOOKUP: Record<string, string> = {
  'ielts-m2-l1': 'M2-L1 · True / False / Not Given & Proof-Span Pinning',
  'ielts-m2-l3': 'M2-L3 · Matching Headings & Controlling Theme Synthesis',
  'ielts-m2-l7': 'M2-L7 · Passage 3 Pacing & High-Inference Endurance',
  'ielts-m3-l2': 'M3-L2 · Academic Task 1 Macro Overview & Trend Grouping',
  'ielts-m4-l3': 'M4-L3 · Task 2 Qualified Thesis & Zero-Cliché Hooks',
  'ielts-m4-l6': 'M4-L6 · Seamless Cohesion Without Mechanical Linkers',
  'ielts-m5-l1': 'M5-L1 · Section 1 Self-Correction Distractor Buffering',
  'ielts-m5-l2': 'M5-L2 · Word-Limit Ceilings & Plural Spelling Guardrails',
  'ielts-m5-l3': 'M5-L3 · North-Up Map & Floor-Plan Spatial Orientation',
  'ielts-m6-l1': 'M6-L1 · Part 1 Natural 3-Sentence Expansion Arc',
  'ielts-m6-l3': 'M6-L3 · Part 2 Temporal Spine for Full 120s Long Turns',
  'ielts-m6-l5': 'M6-L5 · Part 3 Societal Zoom-Out & Socratic Pushback',
};

function mapDiagnosticAccuracyToBand(accuracyPct: number): number {
  if (accuracyPct >= 92) return 8.5;
  if (accuracyPct >= 83) return 8.0;
  if (accuracyPct >= 75) return 7.5;
  if (accuracyPct >= 66) return 7.0;
  if (accuracyPct >= 58) return 6.5;
  if (accuracyPct >= 45) return 6.0;
  if (accuracyPct >= 33) return 5.5;
  if (accuracyPct >= 20) return 5.0;
  return 4.5;
}

export function evaluateIeltsDiagnosticTriage(
  answers: Record<string, string>,
  targetBand: number = 7.5,
  track: IeltsActiveTrack = 'academic'
): IeltsDiagnosticTriageEvaluation {
  const totalCount = IELTS_DIAGNOSTIC_TRIAGE_ITEMS.length;
  let correctCount = 0;

  const paperBreakdown: Record<
    IeltsDiagnosticPaper,
    { correct: number; total: number; accuracyPct: number }
  > = {
    reading: { correct: 0, total: 0, accuracyPct: 0 },
    writing: { correct: 0, total: 0, accuracyPct: 0 },
    listening: { correct: 0, total: 0, accuracyPct: 0 },
    speaking: { correct: 0, total: 0, accuracyPct: 0 },
  };

  const missedItems: IeltsDiagnosticTriageItem[] = [];
  const criterionMissCounts = new Map<IeltsBandCriterion, number>();

  for (const item of IELTS_DIAGNOSTIC_TRIAGE_ITEMS) {
    paperBreakdown[item.paper].total += 1;
    const chosen = (answers[item.id] ?? '').trim();
    const isCorrect = chosen === item.correctAnswer;
    if (isCorrect) {
      correctCount += 1;
      paperBreakdown[item.paper].correct += 1;
    } else {
      missedItems.push(item);
      criterionMissCounts.set(
        item.criterionCode,
        (criterionMissCounts.get(item.criterionCode) ?? 0) + 1
      );
    }
  }

  for (const paper of [
    'reading',
    'writing',
    'listening',
    'speaking',
  ] as const) {
    const bucket = paperBreakdown[paper];
    bucket.accuracyPct =
      bucket.total > 0 ? Math.round((bucket.correct / bucket.total) * 100) : 0;
  }

  const accuracyPct =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const estimatedBaselineBand = mapDiagnosticAccuracyToBand(accuracyPct);
  const targetBandGap = Math.max(
    0,
    Math.round((targetBand - estimatedBaselineBand) * 10) / 10
  );

  const weakestErrorGenomes = missedItems
    .slice(0, 3)
    .map((m) => m.errorGenomeTag);

  const weakestCriteria = Array.from(criterionMissCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([code]) => code);

  const studyPrescription: IeltsDiagnosticPrescriptionItem[] = [];
  const seenLessons = new Set<string>();

  for (const item of missedItems) {
    if (studyPrescription.length >= 3) break;
    if (seenLessons.has(item.recommendedLessonId)) continue;
    seenLessons.add(item.recommendedLessonId);
    studyPrescription.push({
      lessonId: item.recommendedLessonId,
      moduleCode: item.recommendedModuleCode,
      title:
        LESSON_TITLE_LOOKUP[item.recommendedLessonId] ??
        `${item.recommendedModuleCode} Remediation Lesson`,
      reason: item.band6TrapNote,
      errorGenomeTag: item.errorGenomeTag,
      href: `/ielts/lessons/${item.recommendedLessonId}`,
      priorityRank: studyPrescription.length + 1,
    });
  }

  if (missedItems.length > 0) {
    studyPrescription.push({
      lessonId: 'ielts-m8-s1',
      moduleCode: 'M8',
      title: 'M8-S1 · Spaced Error-Genome Vault (1d → 14d Spoken Repair)',
      reason: `${missedItems.length} diagnostic Error-Genome habit${missedItems.length === 1 ? '' : 's'} queued for spaced active repair.`,
      errorGenomeTag: missedItems[0]!.errorGenomeTag,
      href: '/ielts/simulations/ielts-m8-s1',
      priorityRank: studyPrescription.length + 1,
    });
  } else {
    const fullMockSlot =
      track === 'general_training' ? 'ielts-m8-s3' : 'ielts-m8-s2';
    studyPrescription.push(
      {
        lessonId: fullMockSlot,
        moduleCode: 'M8',
        title:
          track === 'general_training'
            ? 'M8-S3 · Full 165m General Training Mock (Form A / B)'
            : 'M8-S2 · Full 165m Academic Mock (Form A / B)',
        reason:
          '12/12 diagnostic perfection — stress-test full 165-minute exam endurance and cognitive stamina.',
        errorGenomeTag: 'eg_read_passage3_pacing_collapse',
        href: `/ielts/simulations/${fullMockSlot}`,
        priorityRank: 1,
      },
      {
        lessonId: 'ielts-m6-l6',
        moduleCode: 'M6',
        title: 'M6-L6 · Full 3-Part Live Viva & Part-3 Socratic Examiner',
        reason:
          'Pressure-test Band 8.0 spoken discourse moves against live Socratic counter-argument probing.',
        errorGenomeTag: 'eg_speak_part3_personal_anecdote_drift',
        href: '/ielts/lessons/ielts-m6-l6',
        priorityRank: 2,
      }
    );
  }

  const readinessHeadline =
    estimatedBaselineBand >= targetBand
      ? `Baseline Band ${estimatedBaselineBand.toFixed(1)} meets your Band ${targetBand.toFixed(1)}+ target — sharpen timed endurance.`
      : `Estimated Baseline Band ${estimatedBaselineBand.toFixed(1)} (+${targetBandGap.toFixed(1)} to reach Band ${targetBand.toFixed(1)}+) — follow your personalized M1–M8 prescription below.`;

  return {
    correctCount,
    totalCount,
    accuracyPct,
    estimatedBaselineBand,
    targetBandGap,
    readinessHeadline,
    paperBreakdown,
    weakestCriteria,
    weakestErrorGenomes,
    studyPrescription,
  };
}
