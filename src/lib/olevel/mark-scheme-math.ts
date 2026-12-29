import { permuteOlevelMcqOptions } from './recall-scheduler.ts';
import type {
  OlevelAuthoredLessonEntry,
  OlevelErrorGenomeFamily,
  OlevelErrorGenomeId,
  OlevelExamTrackId,
  OlevelGradeSimulatorInput,
  OlevelGradeSimulatorResult,
  OlevelHubCatalogData,
  OlevelLessonCatalogItem,
  OlevelModuleCatalog,
  OlevelScriptSignalAnalysis,
  OlevelScriptSignalFinding,
  OlevelSpokenRehearsalFeedback,
  OlevelTargetGradeId,
  OlevelTaskKind,
  OlevelTrackProfile,
} from '../../types/olevel.ts';

/**
 * Pure deterministic psychometric mark-scheme math and 12-family Pakistani
 * School Exam Error-Genome signal engine for Cambridge O-Level 1123,
 * IGCSE 0500 / 0510, and FBISE SLO / Provincial BISE English.
 */

export const OLEVEL_FIVE_STAGES = [
  {
    index: 0,
    key: 'examiner_briefing',
    label: 'Examiner Briefing',
    durationLabel: '4m',
    description: 'Mark-scheme physics, timing & Pakistani mark-loss trap',
  },
  {
    index: 1,
    key: 'mark_scheme_contrast',
    label: 'Mark-Scheme Contrast',
    durationLabel: '5m',
    description: 'Weak C/D candidate habits vs. A* / A1 upgrades',
  },
  {
    index: 2,
    key: 'command_word_triage',
    label: 'Command-Word Triage',
    durationLabel: '6m',
    description: 'Rapid AO point separation & distractor elimination',
  },
  {
    index: 3,
    key: 'timed_script_studio',
    label: 'Timed Script Studio',
    durationLabel: '12m',
    description: 'Exam-timed writing & spoken defense with live EG linter',
  },
  {
    index: 4,
    key: 'genome_recall',
    label: '90s Genome Recall',
    durationLabel: '2m',
    description: 'Closed-book Error-Genome lock-in (+45 Fluency XP)',
  },
] as const;

export const OLEVEL_TRACK_ORDER: readonly OlevelExamTrackId[] = [
  'cambridge_1123',
  'igcse_0500',
  'igcse_0510',
  'pak_fbise_bise',
];

export const OLEVEL_TARGET_GRADE_OPTIONS: ReadonlyArray<{
  id: OlevelTargetGradeId;
  label: string;
}> = [
  { id: 'A_star', label: 'A* / Distinction Target' },
  { id: 'A', label: 'Grade A Target' },
  { id: 'B', label: 'Grade B Target' },
  { id: 'A1_board_90', label: 'Board A1 (90%+) Target' },
];

export const OLEVEL_TRACK_PROFILES: Record<OlevelExamTrackId, OlevelTrackProfile> = {
  cambridge_1123: {
    id: 'cambridge_1123',
    shortLabel: 'Cambridge O-Level 1123',
    fullName: 'Cambridge O-Level English Language (1123)',
    syllabusCode: '1123',
    syllabusWindow: '2024–2028 Syllabus · Safe Target Buffer',
    thresholdPolicyNote:
      'Mualim Safe Target Buffers (e.g. 84/100 for A*) keep you comfortably above official Cambridge 1123 series variance (June 2024 – June 2025 official A* range: 71–82/100).',
    totalWeightedMarks: 100,
    summaryWordLimitLabel: 'Q3(a) <= 150 words continuous prose',
    dictionaryPolicy: 'No Dictionary',
    quickPolicyRibbon: [
      'Paper 1 Reading 50m (2h)',
      'Paper 2 Writing 50m (2h)',
      'Q3(a) Summary <= 150w',
      'Directed 250–350w · Comp 350–450w',
      'No Dictionary',
    ],
    components: [
      {
        id: 'p1_reading',
        label: 'Paper 1: Reading (Q1 16m · Q2 9m · Q3a 20m · Q3b 5m)',
        durationMin: 120,
        rawMaxMarks: 50,
        weightedMaxMarks: 50,
        weightMultiplier: 1,
        weightPct: 50,
        summaryNote: 'Text A Narrative (~900w) + Text B Non-Fiction (~600w)',
      },
      {
        id: 'p2_writing',
        label: 'Paper 2: Writing (Directed 25m · Composition 25m)',
        durationMin: 120,
        rawMaxMarks: 50,
        weightedMaxMarks: 50,
        weightMultiplier: 1,
        weightPct: 50,
        summaryNote: '10 R + 15 W Directed Writing; 25 W Descriptive/Narrative',
      },
    ],
    gradeThresholds: [
      {
        gradeLabel: 'A*',
        minWeightedMarks: 84,
        targetGradeIds: ['A_star', 'A1_board_90'],
        historicalOfficialRangeLabel: 'Official 2024–25: 71–82',
      },
      {
        gradeLabel: 'A',
        minWeightedMarks: 76,
        targetGradeIds: ['A'],
        historicalOfficialRangeLabel: 'Official 2024–25: 63–73',
      },
      {
        gradeLabel: 'B',
        minWeightedMarks: 66,
        targetGradeIds: ['B'],
        historicalOfficialRangeLabel: 'Official 2024–25: 55–64',
      },
      {
        gradeLabel: 'C',
        minWeightedMarks: 56,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 47–56',
      },
      {
        gradeLabel: 'D',
        minWeightedMarks: 46,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 38–46',
      },
      {
        gradeLabel: 'E',
        minWeightedMarks: 36,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 29–37',
      },
    ],
  },
  igcse_0500: {
    id: 'igcse_0500',
    shortLabel: 'IGCSE First Language 0500',
    fullName: 'Cambridge IGCSE First Language English (0500)',
    syllabusCode: '0500',
    syllabusWindow: '2024–2029 Syllabus · Safe Target Buffer',
    thresholdPolicyNote:
      'Mualim Safe Target Buffers (e.g. 132/160 for A*) keep you comfortably above official Cambridge IGCSE 0500 series variance (2024–2025 official A* range: 118–126/160).',
    totalWeightedMarks: 160,
    summaryWordLimitLabel: 'Summary <= 120 words continuous prose',
    dictionaryPolicy: 'No Dictionary',
    quickPolicyRibbon: [
      'Paper 1 Reading 80m (2h)',
      'Paper 2 Writing 80m (2h)',
      'Summary <= 120w',
      'Optional Comp 4 Speaking (40m)',
      'No Dictionary',
    ],
    components: [
      {
        id: 'p1_reading_0500',
        label: 'Paper 1: Reading (Structured, Summary, Effects, Extended)',
        durationMin: 120,
        rawMaxMarks: 80,
        weightedMaxMarks: 80,
        weightMultiplier: 1,
        weightPct: 50,
        summaryNote: 'Supports 2024–2026 & 2027–2029 4x20m Paper 1 structures',
      },
      {
        id: 'p2_writing_0500',
        label: 'Paper 2: Directed Writing (40m) & Composition (40m)',
        durationMin: 120,
        rawMaxMarks: 80,
        weightedMaxMarks: 80,
        weightMultiplier: 1,
        weightPct: 50,
        summaryNote: '15 R + 25 W Directed Writing; 40 W Composition',
      },
    ],
    gradeThresholds: [
      {
        gradeLabel: 'A*',
        minWeightedMarks: 132,
        targetGradeIds: ['A_star', 'A1_board_90'],
        historicalOfficialRangeLabel: 'Official 2024–25: 118–126',
      },
      {
        gradeLabel: 'A',
        minWeightedMarks: 118,
        targetGradeIds: ['A'],
        historicalOfficialRangeLabel: 'Official 2024–25: 105–113',
      },
      {
        gradeLabel: 'B',
        minWeightedMarks: 102,
        targetGradeIds: ['B'],
        historicalOfficialRangeLabel: 'Official 2024–25: 90–99',
      },
      {
        gradeLabel: 'C',
        minWeightedMarks: 86,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 76–84',
      },
      {
        gradeLabel: 'D',
        minWeightedMarks: 70,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 61–69',
      },
      {
        gradeLabel: 'E',
        minWeightedMarks: 54,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 47–55',
      },
    ],
    speakingEndorsementNote:
      'Optional Component 4 Speaking & Listening Test (40 marks) is separately endorsed (Grade 1 High to Grade 5) with 0% weight in the written A*–G grade.',
  },
  igcse_0510: {
    id: 'igcse_0510',
    shortLabel: 'IGCSE ESL 0510',
    fullName: 'Cambridge IGCSE English as a Second Language (0510)',
    syllabusCode: '0510',
    syllabusWindow: '2024–2027 Syllabus · Safe Target Buffer',
    thresholdPolicyNote:
      'Mualim Safe Target Buffers (e.g. 142/150 for A*) provide a reliable cushion above official Cambridge IGCSE 0510 weighted boundaries (2024–2025 official A* range: 132–139/150).',
    totalWeightedMarks: 150,
    summaryWordLimitLabel: '100–120 words focused summary',
    dictionaryPolicy: 'No Dictionary',
    quickPolicyRibbon: [
      'Paper 1 R&W 60 -> 105 Weighted (70%)',
      'Paper 2 Listening 40 -> 45 Weighted (30%)',
      'Total 150 Weighted Marks',
      'Paper 3 Speaking: Separate Endorsement (0% Weight)',
    ],
    components: [
      {
        id: 'p1_rw_0510',
        label: 'Paper 1: Reading & Writing (Raw /60 x 1.75 = /105)',
        durationMin: 120,
        rawMaxMarks: 60,
        weightedMaxMarks: 105,
        weightMultiplier: 1.75,
        weightPct: 70,
        summaryNote: 'Exact Cambridge 1.75x scaling (105/150 overall weight)',
      },
      {
        id: 'p2_listening_0510',
        label: 'Paper 2: Listening (Raw /40 x 1.125 = /45)',
        durationMin: 50,
        rawMaxMarks: 40,
        weightedMaxMarks: 45,
        weightMultiplier: 1.125,
        weightPct: 30,
        summaryNote: 'Exact Cambridge 1.125x scaling (45/150 overall weight)',
      },
    ],
    gradeThresholds: [
      {
        gradeLabel: 'A*',
        minWeightedMarks: 142,
        targetGradeIds: ['A_star', 'A1_board_90'],
        historicalOfficialRangeLabel: 'Official 2024–25: 132–139',
      },
      {
        gradeLabel: 'A',
        minWeightedMarks: 135,
        targetGradeIds: ['A'],
        historicalOfficialRangeLabel: 'Official 2024–25: 121–129',
      },
      {
        gradeLabel: 'B',
        minWeightedMarks: 122,
        targetGradeIds: ['B'],
        historicalOfficialRangeLabel: 'Official 2024–25: 109–118',
      },
      {
        gradeLabel: 'C',
        minWeightedMarks: 111,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 96–106',
      },
      {
        gradeLabel: 'D',
        minWeightedMarks: 94,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 80–90',
      },
      {
        gradeLabel: 'E',
        minWeightedMarks: 78,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Official 2024–25: 66–75',
      },
    ],
    speakingEndorsementNote:
      'Paper 3 Speaking (/40) is reported separately as Grade 1 (High) to Grade 5 with 0 weight in the 150-mark overall grade.',
  },
  pak_fbise_bise: {
    id: 'pak_fbise_bise',
    shortLabel: 'FBISE & BISE Board',
    fullName: 'Pakistani Board English (FBISE SLO & Provincial BISE)',
    syllabusCode: 'FBISE-SLO',
    syllabusWindow: '2024–2026 SLO Model · Statutory Board Bands',
    thresholdPolicyNote:
      'Pakistani Federal & Provincial Boards award fixed statutory percentage bands (A1: >= 90/100 statutory board band, A: 80–89, B: 70–79, C: 60–69).',
    totalWeightedMarks: 100,
    summaryWordLimitLabel: 'Précis strictly 1/3 length + Suitable Title',
    dictionaryPolicy: 'Closed-Book Board Paper (3h)',
    quickPolicyRibbon: [
      'Section A Objective 20m (25m)',
      'Section B Unseen SLO, Précis (1/3) & Stanza 40m',
      'Section C Essay, Report & Translation 40m',
      'A1 Distinction >= 90/100',
    ],
    components: [
      {
        id: 'sec_a_objective',
        label: 'Section A: Objective MCQs (Grammar, Clauses, Transitions, Lexis)',
        durationMin: 25,
        rawMaxMarks: 20,
        weightedMaxMarks: 20,
        weightMultiplier: 1,
        weightPct: 20,
        summaryNote: '20 SLO objective items — zero guesswork on clauses/figures',
      },
      {
        id: 'sec_b_slo_precis',
        label: 'Section B: Unseen Comprehension, 1/3 Précis + Title & Stanza',
        durationMin: 75,
        rawMaxMarks: 40,
        weightedMaxMarks: 40,
        weightMultiplier: 1,
        weightPct: 40,
        summaryNote: 'Strict 1/3 précis rule with title, zero personal opinion',
      },
      {
        id: 'sec_c_composition',
        label: 'Section C: Report/Letter, 250–300w Essay & Idiomatic Translation',
        durationMin: 80,
        rawMaxMarks: 40,
        weightedMaxMarks: 40,
        weightMultiplier: 1,
        weightPct: 40,
        summaryNote: 'Modern formal register + natural tense-locked translation',
      },
    ],
    gradeThresholds: [
      {
        gradeLabel: 'A1 (90%+)',
        minWeightedMarks: 90,
        targetGradeIds: ['A1_board_90', 'A_star'],
        historicalOfficialRangeLabel: 'Statutory Board Band: >= 90/100',
      },
      {
        gradeLabel: 'A (80%+)',
        minWeightedMarks: 80,
        targetGradeIds: ['A'],
        historicalOfficialRangeLabel: 'Statutory Board Band: 80–89/100',
      },
      {
        gradeLabel: 'B (70%+)',
        minWeightedMarks: 70,
        targetGradeIds: ['B'],
        historicalOfficialRangeLabel: 'Statutory Board Band: 70–79/100',
      },
      {
        gradeLabel: 'C (60%+)',
        minWeightedMarks: 60,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Statutory Board Band: 60–69/100',
      },
      {
        gradeLabel: 'D (50%+)',
        minWeightedMarks: 50,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Statutory Board Band: 50–59/100',
      },
      {
        gradeLabel: 'E (40%+)',
        minWeightedMarks: 40,
        targetGradeIds: [],
        historicalOfficialRangeLabel: 'Statutory Board Band: 40–49/100',
      },
    ],
  },
};

export interface OlevelTrackSummaryPolicy {
  effectiveCeiling: number;
  requiresTitle: boolean;
  badgeLabel: string;
  concisionGuidance: string;
}

/**
 * Dynamically resolves the active summary/précis ceiling and title rule for the
 * student's selected exam track without altering dedicated single-board lessons
 * (e.g. FBISE 1/3 précis tasks that already mandate a title).
 */
export function resolveOlevelTrackSummaryPolicy(
  track: OlevelExamTrackId | undefined,
  specDefaultCeiling: number,
  specRequiresTitle: boolean
): OlevelTrackSummaryPolicy {
  if (specRequiresTitle) {
    return {
      effectiveCeiling: specDefaultCeiling,
      requiresTitle: true,
      badgeLabel: `<= ${specDefaultCeiling}w · 1/3 Précis + Mandatory Title`,
      concisionGuidance:
        'FBISE/BISE Board précis requires strict ~1/3 compression in objective third person plus a suitable 3–8 word centered Title.',
    };
  }

  if (track === 'igcse_0500') {
    return {
      effectiveCeiling: 120,
      requiresTitle: false,
      badgeLabel: '<= 120 Words · IGCSE 0500 Q1(f)',
      concisionGuidance:
        'IGCSE 0500 Q1(f) expects continuous own-words synthesis strictly within 120 words.',
    };
  }

  if (track === 'igcse_0510') {
    return {
      effectiveCeiling: 120,
      requiresTitle: false,
      badgeLabel: '100–120 Words · IGCSE 0510 Summary',
      concisionGuidance:
        'IGCSE 0510 Exercise 4 rewards focused 100–120 word continuous prose.',
    };
  }

  if (track === 'pak_fbise_bise') {
    const ceiling = Math.min(specDefaultCeiling, 110);
    return {
      effectiveCeiling: ceiling,
      requiresTitle: true,
      badgeLabel: '1/3 Précis + Mandatory Title · FBISE SLO',
      concisionGuidance:
        'FBISE/BISE Board précis requires exact ~1/3 compression in third person plus a suitable centered Title.',
    };
  }

  return {
    effectiveCeiling: 150,
    requiresTitle: false,
    badgeLabel: '<= 150 Words · 1123 Table R/W',
    concisionGuidance:
      'Cambridge 1123 marks Q3(a) via Table R (15m R5 selection, where excess/irrelevant material caps Level 3–4) and Table W (5m W2/W3 concision). Mualim enforces a strict 150-word discipline line to protect Band 5 concision.',
  };
}

export const OLEVEL_ERROR_GENOME_FAMILIES: readonly OlevelErrorGenomeFamily[] = [
  {
    id: 'EG-OB-01',
    slug: 'verbatim_stimulus_lifting',
    title: 'Verbatim Stimulus Lifting (5+ Word Copying)',
    aoImpact: 'R1_explicit',
    pakistaniHabitSummary:
      'Copying intact 5+ word phrases straight from Text A/B in Q1 Own-Words, Q3a Summary, or Directed Writing.',
    examinerFixRule:
      'Isolate the core meaning unit first, then rebuild with fresh verb + noun syntax instead of synonym-swapping single words.',
    primaryLessonId: 'ob1-l2',
    primaryDossierId: 'ob7-d1',
    urduFixHint:
      'پیراگراف کے الفاظ جوں کے توں نقل نہ کریں؛ پہلے مرکزی مفہوم سمجھیں اور پھر نئے فعل اور جملے کی ساخت کے ساتھ اپنے الفاظ میں بیان کریں۔',
  },
  {
    id: 'EG-OB-02',
    slug: 'summary_word_overflow_or_bullets',
    title: 'Summary Word-Limit Overflow or Bullet Points',
    aoImpact: 'R5_summary_selection',
    pakistaniHabitSummary:
      'Writing past the 150-word 1123 cutoff (120w on 0500 / 1/3 Board précis) or using note-form bullet lists instead of continuous prose.',
    examinerFixRule:
      'Examiners draw a hard line at 150 words and cap bullet-list Writing bands. Draft 10 distinct points in 130–145 words of linked prose.',
    primaryLessonId: 'ob1-l4',
    primaryDossierId: 'ob7-d4',
    urduFixHint:
      'خلاصہ ہمیشہ مسلسل نثر میں اور مقررہ الفاظ کی حد کے اندر لکھیں؛ بلٹ پوائنٹس یا حد سے زائد الفاظ پر ممتحن نمبر کاٹ لیتا ہے۔',
  },
  {
    id: 'EG-OB-03',
    slug: 'technique_spotting_without_effect',
    title: 'Feature-Spotting Without Word Connotation & Effect',
    aoImpact: 'R4_writers_effects',
    pakistaniHabitSummary:
      'Naming "metaphor / simile / imagery" in Q2 Writer’s Effects and claiming "it creates a vivid picture in the reader’s mind".',
    examinerFixRule:
      'Follow the 3-Step Zoom for every chosen phrase: Literal Meaning -> Precise Connotation of the key word -> Exact Emotional/Atmospheric Effect.',
    primaryLessonId: 'ob1-l3',
    primaryDossierId: 'ob7-d2',
    urduFixHint:
      'صرف استعارہ یا تشبیہ کا نام لینا کافی نہیں؛ منتخب لفظ کے لغوی معنی، اس کے گہرے تاثر اور قاری پر پڑنے والے جذباتی اثر کی وضاحت کریں۔',
  },
  {
    id: 'EG-OB-04',
    slug: 'descriptive_into_narrative_drift',
    title: 'Descriptive Composition Drifting Into Action Plot',
    aoImpact: 'W1_articulate_experience',
    pakistaniHabitSummary:
      'Starting a Descriptive title with "First I woke up, then we went to the bazaar, suddenly a thief snatched a bag..."',
    examinerFixRule:
      'Freeze time inside 4 spatial/sensory camera zones (wide establishing shot -> auditory/olfactory focus -> tactile close-up -> shifting light) with zero melodramatic plot.',
    primaryLessonId: 'ob1-l1',
    primaryDossierId: 'ob7-d7',
    urduFixHint:
      'منظر کشی کے مضمون میں کہانی یا حادثہ نہ گھڑیں؛ وقت کو روک کر روشنی، آواز، خوشبو اور ماحول کی باریک تفصیلات چار زاویوں سے بیان کریں۔',
  },
  {
    id: 'EG-OB-05',
    slug: 'directed_writing_neutral_fence_sitting',
    title: 'Directed Writing Register Drift or Fence-Sitting',
    aoImpact: 'W4_register_audience',
    pakistaniHabitSummary:
      'Summarizing both stimulus texts neutrally without adopting the assigned persona/audience or evaluating implicit flaws.',
    examinerFixRule:
      'Lock Purpose, Audience, and Form in sentence 1; actively weigh and counter weak claims from the opposing text rather than repeating them.',
    primaryLessonId: 'ob1-l5',
    primaryDossierId: 'ob7-d5',
    urduFixHint:
      'ڈائریکٹڈ رائٹنگ میں غیر جانبدار خلاصہ نہ لکھیں؛ پہلے جملے میں مخاطب اور لہجہ متعین کریں اور مخالف تحریر کی کمزوریوں کا مدلل جائزہ لیں۔',
  },
  {
    id: 'EG-OB-06',
    slug: 'memorized_cliche_melodrama',
    title: 'Memorized Academy Clichés & Melodramatic Endings',
    aoImpact: 'W3_vocab_sentence_range',
    pakistaniHabitSummary:
      'Stuffing memorized purple phrases ("bolt from the blue", "tears like pearls", "and then I woke up from my dream") that jar with tone.',
    examinerFixRule:
      'Choose exact, understated sensory verbs and grounded character resolutions over pre-memorized idioms.',
    primaryLessonId: 'ob1-l3',
    primaryDossierId: 'ob7-d9',
    urduFixHint:
      'رٹے رٹائے محاورے اور مبالغہ آمیز انجام لکھنے سے گریز کریں؛ کردار کے جذبات کو سادہ، فطری حرکتوں اور مؤثر افعال کے ذریعے ظاہر کریں۔',
  },
  {
    id: 'EG-OB-07',
    slug: 'comma_splice_and_run_on_chains',
    title: 'Comma Splices & Run-On Clause Chains',
    aoImpact: 'W5_spag_accuracy',
    pakistaniHabitSummary:
      'Joining two full independent sentences with a bare comma ("The bell rang, everyone rushed outside"), capping W5 accuracy bands.',
    examinerFixRule:
      'Separate independent clauses with a full stop, semicolon, or subordinating conjunction (although, whereas, because).',
    primaryLessonId: 'ob1-l5',
    primaryDossierId: 'ob7-d10',
    urduFixHint:
      'دو مکمل جملوں کو صرف کاما سے مت جوڑیں؛ ان کے درمیان فل اسٹاپ، سیمی کولن یا مناسب ربطی لفظ استعمال کر کے درست جملہ سازی دکھائیں۔',
  },
  {
    id: 'EG-OB-08',
    slug: 'pakistani_l1_board_calques',
    title: 'Pakistani L1 School Calques & Colonial Letter Openers',
    aoImpact: 'W4_register_audience',
    pakistaniHabitSummary:
      'Using "Respected Sir, I beg to state", "cope up with", "discussed about", "comprised of", "return back", or "give an exam".',
    examinerFixRule:
      'Replace archaic petition templates and Urdu calques with crisp modern register ("Dear Principal", "manage/cope with", "discussed", "sit/take an exam").',
    primaryLessonId: 'ob1-l5',
    primaryDossierId: 'ob7-d6',
    urduFixHint:
      'پرانے درخواستی جملوں اور اردو کے لفظی ترجمے سے بچیں؛ شائستہ مگر جدید انگریزی اسلوب اور درست حروفِ جار استعمال کریں۔',
  },
  {
    id: 'EG-OB-09',
    slug: 'one_mark_point_bundling',
    title: '1-Mark Point Bundling & Repetitive Padding',
    aoImpact: 'R1_explicit',
    pakistaniHabitSummary:
      'Writing two reworded versions of the same idea for a 2-mark question instead of two distinct textual points.',
    examinerFixRule:
      'Enforce the 1-Mark = 1-Distinct-Point audit: check that Point 2 introduces a genuinely new fact or inference from the passage.',
    primaryLessonId: 'ob1-l2',
    primaryDossierId: 'ob7-d3',
    urduFixHint:
      'دو نمبر کے سوال میں ایک ہی بات کو دوبارہ مختلف الفاظ میں نہ دہرائیں؛ ہر نمبر کے لیے عبارت سے ایک الگ اور واضح نکتہ پیش کریں۔',
  },
  {
    id: 'EG-OB-10',
    slug: 'tense_shift_inconsistency',
    title: 'Erratic Past/Present Tense Shifting',
    aoImpact: 'W5_spag_accuracy',
    pakistaniHabitSummary:
      'Sliding unconsciously from past narrative ("He walked into the hall") into present tense ("and suddenly sees his father").',
    examinerFixRule:
      'Lock one anchor narrative or translation tense per paragraph and proofread every finite verb in the final 3 minutes.',
    primaryLessonId: 'ob1-l1',
    primaryDossierId: 'ob7-d11',
    urduFixHint:
      'پورے پیراگراف میں ایک ہی زمانہ برقرار رکھیں؛ ماضی کے واقعے کے دوران اچانک فعل حال میں جانے سے گرامر کے نمبر ضائع ہو جاتے ہیں۔',
  },
  {
    id: 'EG-OB-11',
    slug: 'precis_opinion_injection_or_missing_title',
    title: 'Summary/Précis Opinion Injection or Missing Title',
    aoImpact: 'BOARD_slo_precis_translation',
    pakistaniHabitSummary:
      'Adding personal judgments ("I strongly believe...", "In my opinion...") or omitting the mandatory title in FBISE/BISE précis.',
    examinerFixRule:
      'Keep summaries 100% third-person, objective, and example-free; always begin an FBISE/BISE précis with a crisp 3–7 word Title.',
    primaryLessonId: 'ob1-l4',
    primaryDossierId: 'ob7-d4',
    urduFixHint:
      'تلخیص میں اپنی ذاتی رائے شامل نہ کریں اور ہمیشہ غائب کے صیغے میں لکھیں؛ بورڈ کی تلخیص کے شروع میں مختصر اور موزوں عنوان لازمی دیں۔',
  },
  {
    id: 'EG-OB-12',
    slug: 'flat_monotone_oral_endorsement',
    title: 'Under-Developed Single-Clause Oral Endorsement Replies',
    aoImpact: 'SL_oral_endorsement',
    pakistaniHabitSummary:
      'Answering IGCSE 0510/0500 examiner follow-ups with 1-sentence memorized facts without stance, example, or natural counter-angle.',
    examinerFixRule:
      'Expand every oral response with Stance -> Grounded Example -> Contrasting Viewpoint in 3–5 natural spoken clauses.',
    primaryLessonId: 'ob1-l1',
    primaryDossierId: 'ob7-d12',
    urduFixHint:
      'زبانی امتحان میں صرف ایک مختصر جملے پر جواب ختم نہ کریں؛ واضح مؤقف، عملی مثال اور متوازن دوسرا پہلو فطری انداز میں بیان کریں۔',
  },
];

export const OLEVEL_ERROR_GENOME_BY_ID: Record<
  OlevelErrorGenomeId,
  OlevelErrorGenomeFamily
> = Object.fromEntries(
  OLEVEL_ERROR_GENOME_FAMILIES.map((f) => [f.id, f])
) as Record<OlevelErrorGenomeId, OlevelErrorGenomeFamily>;

export function normalizeOlevelCompletedStages(stages: readonly number[]): number[] {
  const unique = new Set<number>();
  for (const s of stages) {
    if (Number.isInteger(s) && s >= 0 && s <= 4) {
      unique.add(s);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function computeOlevelLessonCompletionPct(stages: readonly number[]): number {
  const normalized = normalizeOlevelCompletedStages(stages);
  return Math.round((normalized.length / 5) * 100);
}

/**
 * Cambridge rounding convention: .5 rounds UP to the next whole weighted mark.
 */
export function roundCambridgeWeightedMark(rawWeighted: number): number {
  return Math.floor(rawWeighted + 0.5);
}

export function mapSpeakingEndorsementGrade(rawOutOf40: number): string {
  const clamped = Math.max(0, Math.min(40, Math.round(rawOutOf40)));
  if (clamped >= 34) return 'Grade 1 (High)';
  if (clamped >= 28) return 'Grade 2';
  if (clamped >= 22) return 'Grade 3';
  if (clamped >= 15) return 'Grade 4';
  return 'Grade 5';
}

export function evaluateOlevelGradeSimulator(
  input: OlevelGradeSimulatorInput
): OlevelGradeSimulatorResult {
  const profile = OLEVEL_TRACK_PROFILES[input.track];
  const componentBreakdown: OlevelGradeSimulatorResult['componentBreakdown'] = [];
  let weightedSumExact = 0;

  for (const comp of profile.components) {
    const rawEntered = input.componentRawScores[comp.id] ?? 0;
    const rawClamped = Math.max(0, Math.min(comp.rawMaxMarks, rawEntered));
    const weightedExact = rawClamped * comp.weightMultiplier;
    const weightedRounded = Number(weightedExact.toFixed(2));
    weightedSumExact += weightedExact;
    componentBreakdown.push({
      id: comp.id,
      label: comp.label,
      rawMarks: rawClamped,
      rawMaxMarks: comp.rawMaxMarks,
      weightedMarks: weightedRounded,
      weightedMaxMarks: comp.weightedMaxMarks,
      pct: Math.round((rawClamped / Math.max(1, comp.rawMaxMarks)) * 100),
      separateEndorsementOnly: comp.separateEndorsementOnly,
    });
  }

  const achievedWeightedMarks = Math.min(
    profile.totalWeightedMarks,
    roundCambridgeWeightedMark(weightedSumExact)
  );
  const overallPct = Math.round(
    (achievedWeightedMarks / Math.max(1, profile.totalWeightedMarks)) * 100
  );

  let predictedGrade = 'U';
  for (const band of profile.gradeThresholds) {
    if (achievedWeightedMarks >= band.minWeightedMarks) {
      predictedGrade = band.gradeLabel;
      break;
    }
  }

  const targetBand =
    profile.gradeThresholds.find((b) =>
      b.targetGradeIds.includes(input.targetGrade)
    ) ?? profile.gradeThresholds[0]!;

  const gapToTargetMarks = Math.max(
    0,
    targetBand.minWeightedMarks - achievedWeightedMarks
  );
  const meetsTarget = achievedWeightedMarks >= targetBand.minWeightedMarks;

  const weakestComp = [...componentBreakdown].sort((a, b) => a.pct - b.pct)[0];
  const roiAdvice = meetsTarget
    ? `On track for ${targetBand.gradeLabel} (${achievedWeightedMarks}/${profile.totalWeightedMarks}). Protect your margin by drilling closed-book Error-Genome recall and strict word-limit timing.`
    : weakestComp
      ? `You are ${gapToTargetMarks} weighted marks short of ${targetBand.gradeLabel}. Highest-ROI lift: raise ${weakestComp.label.split(':')[0]} (currently ${weakestComp.pct}%) through OB1–OB5 mark-scheme drills.`
      : `You are ${gapToTargetMarks} weighted marks short of ${targetBand.gradeLabel}. Focus on high-weight reading and directed writing marks.`;

  const speakingEndorsementGrade =
    profile.id === 'igcse_0510' || profile.id === 'igcse_0500'
      ? typeof input.speakingEndorsementRaw === 'number'
        ? mapSpeakingEndorsementGrade(input.speakingEndorsementRaw)
        : undefined
      : undefined;

  return {
    track: profile.id,
    achievedWeightedMarks,
    maxWeightedMarks: profile.totalWeightedMarks,
    overallPct,
    predictedGrade,
    targetGradeLabel: targetBand.gradeLabel,
    targetRequiredMarks: targetBand.minWeightedMarks,
    gapToTargetMarks,
    meetsTarget,
    componentBreakdown,
    speakingEndorsementGrade,
    roiAdvice,
  };
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'that',
  'with',
  'from',
  'this',
  'were',
  'have',
  'been',
  'into',
  'their',
  'they',
  'them',
  'about',
  'which',
  'there',
  'would',
  'could',
  'should',
  'while',
  'where',
  'when',
  'also',
  'very',
  'just',
  'only',
  'some',
  'more',
  'most',
  'than',
  'then',
  'such',
]);

function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? []).filter(Boolean);
}

/**
 * Finds 5+ consecutive word sequences copied verbatim from stimulusText
 * (requiring at least 3 non-stop content words inside the 5-word span).
 */
export function detectVerbatimStimulusLifts(
  candidateText: string,
  stimulusText?: string
): string[] {
  if (!stimulusText || !candidateText.trim()) return [];
  const candTokens = tokenizeWords(candidateText);
  const stimTokens = tokenizeWords(stimulusText);
  if (candTokens.length < 5 || stimTokens.length < 5) return [];

  const stimNgrams = new Set<string>();
  for (let i = 0; i <= stimTokens.length - 5; i += 1) {
    stimNgrams.add(stimTokens.slice(i, i + 5).join(' '));
  }

  const hits = new Set<string>();
  for (let i = 0; i <= candTokens.length - 5; i += 1) {
    const window = candTokens.slice(i, i + 5);
    const phrase = window.join(' ');
    if (!stimNgrams.has(phrase)) continue;
    const contentCount = window.filter(
      (w) => w.length >= 4 && !STOP_WORDS.has(w)
    ).length;
    if (contentCount >= 3) {
      hits.add(phrase);
    }
  }
  return Array.from(hits).slice(0, 5);
}

const PAKISTANI_BOARD_CALQUE_PATTERNS: ReadonlyArray<{
  re: RegExp;
  label: string;
}> = [
  { re: /\brespected\s+sir\b/i, label: 'Respected Sir' },
  { re: /\bi\s+beg\s+to\s+state\b/i, label: 'I beg to state' },
  { re: /\bmost\s+humbly\s+and\s+respectfully\b/i, label: 'most humbly and respectfully' },
  { re: /\bcope\s+up\s+with\b/i, label: 'cope up with' },
  { re: /\bdiscussed\s+about\b/i, label: 'discussed about' },
  { re: /\bcomprised\s+of\b/i, label: 'comprised of' },
  { re: /\breturn\s+back\b/i, label: 'return back' },
  { re: /\bpassed\s+out\s+from\s+(?:school|college|university)\b/i, label: 'passed out from school/college' },
  { re: /\bgive\s+(?:an|the|my|our)\s+exam(?:ination)?\b/i, label: 'give an exam (use sit/take an exam)' },
  { re: /\bkindly\s+do\s+the\s+needful\b/i, label: 'kindly do the needful' },
  { re: /\byours\s+obediently\b/i, label: 'Yours obediently' },
];

const MEMORIZED_CLICHE_PATTERNS: ReadonlyArray<{ re: RegExp; label: string }> = [
  { re: /\bbolt\s+from\s+the\s+blue\b/i, label: 'bolt from the blue' },
  { re: /\btears\s+rolled\s+down\s+my\s+cheeks\s+like\s+pearls\b/i, label: 'tears rolled down my cheeks like pearls' },
  { re: /\band\s+then\s+i\s+woke\s+up\b/i, label: 'and then I woke up (dream cliché)' },
  { re: /\bit\s+was\s+all\s+a\s+dream\b/i, label: 'it was all a dream' },
  { re: /\bin\s+this\s+modern\s+era\b/i, label: 'in this modern era' },
  { re: /\bevery\s+coin\s+has\s+two\s+sides\b/i, label: 'every coin has two sides' },
  { re: /\bcreate(?:s|d)?\s+a\s+vivid\s+picture\s+in\s+the\s+reader'?s\s+mind\b/i, label: 'creates a vivid picture in the reader’s mind (generic Q2 filler)' },
];

const DESCRIPTIVE_PLOT_DRIFT_RE =
  /\b(?:first\s+i\s+woke\s+up|then\s+we\s+(?:drove|went|ran|escaped)|suddenly\s+a\s+(?:thief|robber|stranger|monster)|after\s+that\s+we\s+(?:fought|called\s+the\s+police)|in\s+the\s+end\s+we\s+went\s+home)\b/gi;

const COMMA_SPLICE_RE =
  /\b[a-z]{3,},\s+(?:he|she|they|we|it|everyone|students|people|there|this|that)\s+(?:is|are|was|were|ran|walked|said|felt|rushed|decided|noticed|have|has|had|cannot|will|would)\b/gi;

const OPINION_INJECTION_RE =
  /\b(?:i\s+think|i\s+believe|in\s+my\s+opinion|personally\s+i|we\s+must\s+all\s+agree|for\s+example\s+in\s+pakistan)\b/i;

export function analyzeOlevelScriptSignals(
  text: string,
  taskKind: OlevelTaskKind,
  stimulusText?: string,
  options?: { hardWordCeiling?: number | null }
): OlevelScriptSignalAnalysis {
  const trimmed = text.trim();
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;
  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const sentenceCount = sentences.length;

  const defaultWordLimit: number | null =
    options?.hardWordCeiling !== undefined
      ? options.hardWordCeiling
      : taskKind === 'summary_150w'
        ? 150
        : taskKind === 'board_precis'
          ? 90
          : null;

  const overWordLimitBy =
    defaultWordLimit !== null && wordCount > defaultWordLimit
      ? wordCount - defaultWordLimit
      : 0;

  const hasBulletFormatting =
    /^\s*(?:[-*•]|\d+\.)\s+/m.test(trimmed) &&
    (taskKind === 'summary_150w' || taskKind === 'board_precis');

  const verbatimLiftMatches =
    taskKind === 'explicit_implicit_own_words' ||
    taskKind === 'summary_150w' ||
    taskKind === 'board_precis' ||
    taskKind === 'directed_writing'
      ? detectVerbatimStimulusLifts(trimmed, stimulusText)
      : [];

  const pakistaniCalqueMatches: string[] = [];
  for (const item of PAKISTANI_BOARD_CALQUE_PATTERNS) {
    if (item.re.test(trimmed)) {
      pakistaniCalqueMatches.push(item.label);
    }
  }

  const clicheMatches: string[] = [];
  for (const item of MEMORIZED_CLICHE_PATTERNS) {
    if (item.re.test(trimmed)) {
      clicheMatches.push(item.label);
    }
  }

  const commaSpliceMatches = trimmed.match(COMMA_SPLICE_RE) ?? [];
  const commaSpliceCount = commaSpliceMatches.length;

  const hasTechniqueTerm =
    /\b(?:metaphor|simile|personification|imagery|alliteration|onomatopoeia|sibilance|hyperbole)\b/i.test(
      trimmed
    );
  const hasConnotationEffectDepth =
    /\b(?:connot(?:es|ation|ations)|suggests?\s+that|implies?\s+that|evokes?|reinforces?|intensifies?|emphasises?|emphasizes?|contrasts?\s+with|makes?\s+the\s+reader\s+feel\s+(?:uneasy|tense|claustrophobic|sympathetic|apprehensive|awed))\b/i.test(
      trimmed
    );
  const techniqueWithoutEffect =
    taskKind === 'writers_effects' &&
    wordCount >= 12 &&
    ((hasTechniqueTerm && !hasConnotationEffectDepth) ||
      /vivid\s+picture\s+in\s+the\s+reader'?s\s+mind/i.test(trimmed));

  const plotDriftMatches = trimmed.match(DESCRIPTIVE_PLOT_DRIFT_RE) ?? [];
  const descriptivePlotDrift =
    taskKind === 'descriptive_composition' && plotDriftMatches.length >= 1;

  const hasStanceOrEvaluation =
    /\b(?:however|although|while\s+some\s+argue|flawed|overlooks|ignores|shortsighted|recommend|urge|propose|convinced|evidence\s+shows|outweighs|therefore|consequently)\b/i.test(
      trimmed
    );
  const neutralFenceSitting =
    taskKind === 'directed_writing' &&
    wordCount >= 35 &&
    !hasStanceOrEvaluation;

  const pastVerbCount = (
    trimmed.match(
      /\b(?:walked|stepped|looked|watched|whispered|glanced|heard|felt|knew|stood|turned|opened|closed|rushed|waited)\b/gi
    ) ?? []
  ).length;
  const presentVerbCount = (
    trimmed.match(
      /\b(?:walks|steps|looks|watches|whispers|glances|hears|feels|knows|stands|turns|opens|closes|rushes|waits)\b/gi
    ) ?? []
  ).length;
  const tenseShiftDetected =
    taskKind === 'narrative_composition' &&
    pastVerbCount >= 2 &&
    presentVerbCount >= 2;

  const opinionInjectionDetected =
    (taskKind === 'summary_150w' || taskKind === 'board_precis') &&
    OPINION_INJECTION_RE.test(trimmed);

  const missingPrecisTitle =
    taskKind === 'board_precis' &&
    wordCount >= 15 &&
    !/^(?:title\s*:|[A-Z][^\n.!?]{3,65}\n)/m.test(trimmed);

  const oneMarkBundlingRisk =
    taskKind === 'explicit_implicit_own_words' &&
    wordCount >= 24 &&
    sentenceCount <= 1 &&
    !/\b(?:secondly|furthermore|moreover|also|additionally|while|and)\b/i.test(
      trimmed
    );

  const flatMonotoneOralRisk =
    taskKind === 'oral_endorsement' &&
    (wordCount < 32 || sentenceCount < 2);

  const findings: OlevelScriptSignalFinding[] = [];
  const pushFinding = (f: OlevelScriptSignalFinding) => {
    findings.push(f);
  };

  if (verbatimLiftMatches.length > 0) {
    pushFinding({
      genomeId: 'EG-OB-01',
      severity: 'high',
      label: 'Verbatim Stimulus Lifting Detected',
      detail: `Reword copied spans in fresh own-words syntax instead of lifting 5+ consecutive words.`,
      matchedSnippet: verbatimLiftMatches[0],
    });
  }
  if (overWordLimitBy > 0 || hasBulletFormatting) {
    pushFinding({
      genomeId: 'EG-OB-02',
      severity: 'high',
      label: hasBulletFormatting
        ? 'Bullet Format Not Allowed in Continuous Summary'
        : `Word-Limit Overflow (+${overWordLimitBy} words)`,
      detail: hasBulletFormatting
        ? 'Cambridge Q3(a) and Board Précis require continuous connected prose, not bullet points.'
        : `Examiners draw a hard cutoff at ${defaultWordLimit} words and ignore points beyond the limit.`,
    });
  }
  if (techniqueWithoutEffect) {
    pushFinding({
      genomeId: 'EG-OB-03',
      severity: 'high',
      label: 'Feature-Spotting Without Connotation Depth',
      detail:
        'Unpack exact word connotations and reader impact (Meaning -> Connotation -> Effect) instead of generic technique labels.',
    });
  }
  if (descriptivePlotDrift) {
    pushFinding({
      genomeId: 'EG-OB-04',
      severity: 'high',
      label: 'Descriptive-to-Narrative Plot Drift',
      detail:
        'Hold the camera on atmosphere, light, sound, and texture rather than sequential plot events.',
      matchedSnippet: plotDriftMatches[0],
    });
  }
  if (neutralFenceSitting) {
    pushFinding({
      genomeId: 'EG-OB-05',
      severity: 'medium',
      label: 'Weak Evaluative Stance in Directed Writing',
      detail:
        'Directly challenge or weigh claims from the stimulus texts using clear evaluative connectives.',
    });
  }
  if (clicheMatches.length > 0) {
    pushFinding({
      genomeId: 'EG-OB-06',
      severity: 'medium',
      label: 'Memorized Cliché / Melodrama Detected',
      detail:
        'Replace pre-memorized academy clichés with grounded, precise sensory or analytical phrasing.',
      matchedSnippet: clicheMatches[0],
    });
  }
  if (commaSpliceCount > 0) {
    pushFinding({
      genomeId: 'EG-OB-07',
      severity: 'medium',
      label: `Comma Splice Detected (${commaSpliceCount})`,
      detail:
        'Replace bare commas joining full clauses with a full stop, semicolon, or subordinating conjunction.',
      matchedSnippet: commaSpliceMatches[0],
    });
  }
  if (pakistaniCalqueMatches.length > 0) {
    pushFinding({
      genomeId: 'EG-OB-08',
      severity: 'high',
      label: 'Pakistani School Calque / Archaic Register',
      detail:
        'Upgrade L1 calques and colonial petition openers to modern international examination English.',
      matchedSnippet: pakistaniCalqueMatches[0],
    });
  }
  if (oneMarkBundlingRisk) {
    pushFinding({
      genomeId: 'EG-OB-09',
      severity: 'medium',
      label: 'Single-Sentence Point Bundling Risk',
      detail:
        'Separate distinct mark-scheme points cleanly so the examiner can credit each point without ambiguity.',
    });
  }
  if (tenseShiftDetected) {
    pushFinding({
      genomeId: 'EG-OB-10',
      severity: 'medium',
      label: 'Past/Present Tense Shift Detected',
      detail:
        'Keep one consistent anchor tense across your narrative or formal explanation.',
    });
  }
  if (opinionInjectionDetected || missingPrecisTitle) {
    pushFinding({
      genomeId: 'EG-OB-11',
      severity: 'high',
      label: missingPrecisTitle
        ? 'Missing Required Précis Title'
        : 'Personal Opinion Injected Into Objective Summary',
      detail: missingPrecisTitle
        ? 'Begin FBISE/BISE précis responses with a concise 3–7 word "Title: ..." header.'
        : 'Remove first-person judgments and outside examples from objective summaries.',
    });
  }
  if (flatMonotoneOralRisk) {
    pushFinding({
      genomeId: 'EG-OB-12',
      severity: 'medium',
      label: 'Under-Expanded Oral Endorsement Response',
      detail:
        'Develop your spoken point across 3–5 connected clauses: Stance -> Example -> Counter-Angle.',
    });
  }

  const triggeredGenomeIds = Array.from(new Set(findings.map((f) => f.genomeId)));

  let bandPct = wordCount >= 20 ? 86 : wordCount >= 10 ? 68 : 35;
  for (const f of findings) {
    bandPct -= f.severity === 'high' ? 14 : 8;
  }
  if (
    taskKind === 'writers_effects' &&
    hasConnotationEffectDepth &&
    !techniqueWithoutEffect
  ) {
    bandPct += 8;
  }
  if (taskKind === 'directed_writing' && hasStanceOrEvaluation) {
    bandPct += 6;
  }
  const estimatedBandPct = Math.max(20, Math.min(96, Math.round(bandPct)));
  const estimatedGradeLabel =
    estimatedBandPct >= 85
      ? 'A* / A1 Band'
      : estimatedBandPct >= 75
        ? 'Grade A Band'
        : estimatedBandPct >= 65
          ? 'Grade B Band'
          : estimatedBandPct >= 52
            ? 'Grade C Band'
            : 'Grade D/E (Needs Repair)';

  return {
    wordCount,
    sentenceCount,
    maxWordLimit: defaultWordLimit,
    overWordLimitBy,
    hasBulletFormatting,
    verbatimLiftMatches,
    pakistaniCalqueMatches,
    clicheMatches,
    commaSpliceCount,
    tenseShiftDetected,
    opinionInjectionDetected,
    missingPrecisTitle,
    techniqueWithoutEffect,
    descriptivePlotDrift,
    neutralFenceSitting,
    oneMarkBundlingRisk,
    flatMonotoneOralRisk,
    triggeredGenomeIds,
    findings,
    estimatedBandPct,
    estimatedGradeLabel,
  };
}

const SPOKEN_REHEARSAL_CAUSAL_RE =
  /\b(?:because|therefore|since|implies|suggests|signals|demonstrates|consequently|however|although|whereas|by\s+contrasting|in\s+order\s+to|which\s+shows)\b/i;

/**
 * Pure metacognitive evaluator for the optional 30-second Spoken Reasoning
 * Rehearsal widget across Paper 1, Paper 2, and OB1 lessons (clarifies text
 * inference or essay angle before written drafting — not tested on written 1123 papers).
 */
export function evaluateOlevelSpokenReasoningRehearsal(input: {
  transcript: string;
  targetAnchors?: readonly string[];
  taskContextLabel?: string;
}): OlevelSpokenRehearsalFeedback {
  const trimmed = (input.transcript ?? '').trim();
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;

  if (wordCount < 6) {
    return {
      evaluated: false,
      wordCount,
      reasoningStrength: 'needs_reasoning',
      matchedAnchors: [],
      hasCausalReasoning: false,
      coachingNote:
        'Record or type 2–3 spoken sentences explaining your text inference or essay angle before drafting.',
    };
  }

  const lower = trimmed.toLowerCase();
  const hasCausalReasoning = SPOKEN_REHEARSAL_CAUSAL_RE.test(trimmed);

  const matchedAnchors: string[] = [];
  for (const anchor of input.targetAnchors ?? []) {
    const cleanAnchor = anchor.trim().toLowerCase();
    if (!cleanAnchor) continue;
    if (lower.includes(cleanAnchor)) {
      matchedAnchors.push(anchor);
      continue;
    }
    const anchorContentTokens = tokenizeWords(cleanAnchor).filter(
      (t) => t.length >= 4 && !STOP_WORDS.has(t)
    );
    if (anchorContentTokens.length > 0) {
      const hitCount = anchorContentTokens.filter((tok) => {
        const stem = tok.slice(0, Math.min(tok.length, 5));
        return words.some((w) => w.startsWith(stem));
      }).length;
      if (hitCount >= Math.ceil(anchorContentTokens.length * 0.5)) {
        matchedAnchors.push(anchor);
      }
    }
  }

  let calqueCount = 0;
  for (const item of PAKISTANI_BOARD_CALQUE_PATTERNS) {
    if (item.re.test(trimmed)) {
      calqueCount += 1;
    }
  }

  const reasoningStrength: OlevelSpokenRehearsalFeedback['reasoningStrength'] =
    wordCount >= 18 && hasCausalReasoning && calqueCount === 0
      ? 'strong'
      : wordCount >= 10
        ? 'developing'
        : 'needs_reasoning';

  const contextSuffix = input.taskContextLabel
    ? ` for ${input.taskContextLabel}`
    : '';

  let coachingNote: string;
  if (reasoningStrength === 'strong') {
    coachingNote =
      matchedAnchors.length > 0
        ? `Strong analytical rehearsal${contextSuffix}: your spoken explanation links cause and effect cleanly while anchoring ${matchedAnchors.length} key rubric idea${matchedAnchors.length === 1 ? '' : 's'}. Carry that exact causal precision directly into your written paragraphs.`
        : `Strong analytical rehearsal${contextSuffix}: you used clear causal reasoning without archaic calques. Anchor one concrete stimulus cue or sensory detail as you transition to writing.`;
  } else if (reasoningStrength === 'developing') {
    const repairTip =
      calqueCount > 0
        ? 'Replace archaic or literal L1 phrasing with crisp modern formal wording.'
        : !hasCausalReasoning
          ? 'Add an explicit analytical link ("because", "which shows", "although") to justify why your angle works.'
          : 'Expand your spoken plan to 20+ words so your second analytical point is locked in before writing.';
    coachingNote = `Developing rehearsal (${wordCount} words)${contextSuffix}: your opening direction is clear. ${repairTip}`;
  } else {
    coachingNote = `Brief rehearsal (${wordCount} words) — articulate both your main stance and the specific textual evidence or contrast behind it. Aim for 2–3 connected sentences using causal pivots like "because" or "however".`;
  }

  return {
    evaluated: true,
    wordCount,
    reasoningStrength,
    matchedAnchors,
    hasCausalReasoning,
    coachingNote,
  };
}

/**
 * Computes the highest stage index (0..4) unlocked for sequential first-pass
 * progression: returns the first incomplete stage index, or 4 when all stages
 * 0..4 are mastered.
 */
export function computeOlevelUnlockedMaxStage(
  completedStages: readonly number[]
): number {
  const done = new Set(normalizeOlevelCompletedStages(completedStages));
  for (let idx = 0; idx <= 4; idx += 1) {
    if (!done.has(idx)) {
      return idx;
    }
  }
  return 4;
}

/**
 * Returns true if the student may open `stageIndex` (0..4): either already
 * completed for review or within the unlocked sequential frontier.
 */
export function isOlevelStageAccessible(
  stageIndex: number,
  completedStages: readonly number[]
): boolean {
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex > 4) {
    return false;
  }
  const done = normalizeOlevelCompletedStages(completedStages);
  if (done.includes(stageIndex)) return true;
  return stageIndex <= computeOlevelUnlockedMaxStage(done);
}

export interface OlevelStage2SpotCheck {
  promptText: string;
  targetPairLabel: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

const STAGE2_MISCONCEPTION_TEMPLATES: Record<OlevelErrorGenomeId, string> = {
  'EG-OB-01':
    'Copies long uninterrupted phrases directly from the source passage so the examiner recognizes the original terminology accurately.',
  'EG-OB-02':
    'Extends the answer past the published word ceiling using bullet points so every possible point fits onto the page.',
  'EG-OB-03':
    'Lists literary terms such as metaphor and imagery while stating that the phrase creates a vivid picture in the reader’s mind.',
  'EG-OB-04':
    'Replaces slow sensory atmosphere with a dramatic chain of chronological action twists to keep the storyline exciting.',
  'EG-OB-05':
    'Summarizes both opposing articles neutrally in equal paragraphs without taking a firm stance or challenging weak claims.',
  'EG-OB-06':
    'Inserts pre-memorized dramatic idioms and emotional clichés to elevate vocabulary sophistication across every paragraph.',
  'EG-OB-07':
    'Joins consecutive independent clauses rapidly with bare commas to maintain brisk narrative momentum throughout the script.',
  'EG-OB-08':
    'Opens with formal colonial petition formulas and literal Urdu-to-English idioms to project traditional academic respect.',
  'EG-OB-09':
    'Repeats the same textual idea twice using slightly different adjectives so a single inference looks fuller for two marks.',
  'EG-OB-10':
    'Shifts freely between past and present narration verbs mid-paragraph to make pivotal moments feel immediate and lively.',
  'EG-OB-11':
    'Omits a concise précis heading and weaves personal advice for society into the final lines to demonstrate engagement.',
  'EG-OB-12':
    'Delivers brief one-sentence oral replies without examples or concessions so grammatical errors remain safely minimized.',
};

function hashLessonSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic Stage 2 Active Contrast Spot-Check builder requiring learners
 * to identify the exact Band 5 upgrade mechanism before advancing to Stage 3.
 */
export function buildOlevelStage2ContrastSpotCheck(
  lesson: OlevelAuthoredLessonEntry,
  seedSuffix = 's2'
): OlevelStage2SpotCheck {
  const pair = lesson.content.markSchemeContrast.pairs[0]!;
  const genomeId = pair.errorGenomeId;
  const family = OLEVEL_ERROR_GENOME_FAMILIES.find((f) => f.id === genomeId);

  const rawCorrect = pair.examinerAnnotation.trim();
  const correctAnswer =
    rawCorrect.length >= 24
      ? rawCorrect
      : (family?.examinerFixRule ??
        'Replaces the Band C/D mark-loss habit with concise, mark-scheme-aligned precision.');

  const otherGenomeIds = OLEVEL_ERROR_GENOME_FAMILIES.map((f) => f.id).filter(
    (id) => id !== genomeId
  );
  const seedNum = hashLessonSeed(`${lesson.slot.id}:${seedSuffix}`);
  const d1Id = otherGenomeIds[seedNum % otherGenomeIds.length]!;
  const d2Id =
    otherGenomeIds[(seedNum + 5) % otherGenomeIds.length] === d1Id
      ? otherGenomeIds[(seedNum + 6) % otherGenomeIds.length]!
      : otherGenomeIds[(seedNum + 5) % otherGenomeIds.length]!;

  let dist1 = STAGE2_MISCONCEPTION_TEMPLATES[d1Id];
  let dist2 = STAGE2_MISCONCEPTION_TEMPLATES[d2Id];
  if (dist1 === correctAnswer) {
    dist1 =
      'Relies on decorative rare vocabulary and extended preamble length rather than addressing the examiner criterion directly.';
  }
  if (dist2 === correctAnswer || dist2 === dist1) {
    dist2 =
      'Preserves the original Band C/D phrasing structure while adding extra adjectives to increase overall sentence length.';
  }

  const options = permuteOlevelMcqOptions(
    [correctAnswer, dist1, dist2],
    `${lesson.slot.id}:stage2:${seedSuffix}`
  );

  return {
    promptText: `In "${pair.label}", which exact mark-scheme upgrade lifts the Weak C/D script into ${pair.targetBandLabel}?`,
    targetPairLabel: pair.label,
    options,
    correctAnswer,
    explanation: `Verified Band 5 mechanism (${genomeId}): ${correctAnswer}`,
  };
}

export interface OlevelStage3FadedFrame {
  contextHeading: string;
  weakExcerpt: string;
  fadedStemWithBlank: string;
  options: string[];
  correctAnswer: string;
  coachingNote: string;
}

const STAGE3_BAND3_CONTRAST_FALLBACKS: Record<OlevelErrorGenomeId, string> = {
  'EG-OB-01':
    'copies the exact original wording straight from the passage without changing key vocabulary',
  'EG-OB-02':
    'adds an extra forty words of background examples and bullet points beyond the strict limit',
  'EG-OB-03':
    'uses an effective metaphor that simply creates a vivid picture in the reader’s mind',
  'EG-OB-04':
    'then suddenly ran down the corridor where an unexpected dramatic argument broke out',
  'EG-OB-05':
    'agrees politely that both texts have good points and bad points without judging either side',
  'EG-OB-06':
    'struck like a bolt from the blue before waking up to realize it was all a dream',
  'EG-OB-07':
    'keeps rushing forward without full stops, every separate clause is joined by a bare comma',
  'EG-OB-08':
    'begs to state most humbly that students cannot cope up before giving their final exam',
  'EG-OB-09':
    'repeats the very same point twice using close synonyms without adding a second textual reason',
  'EG-OB-10':
    'walked past the doorway yesterday and suddenly notices everyone whispers right now',
  'EG-OB-11':
    'concludes by stating that I personally think our citizens must follow this useful advice',
  'EG-OB-12':
    'agrees briefly in one short sentence because technology is very good for students today',
};

function extractMeaningfulClause(
  script: string,
  minWords: number,
  maxWords: number
): { clause: string; startIdx: number; endIdx: number } {
  const clean = script.replace(/\s+/g, ' ').trim();
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= minWords) {
    return { clause: clean, startIdx: 0, endIdx: clean.length };
  }

  // Prefer a self-contained middle/ending clause bounded by punctuation
  const sentenceParts = clean
    .split(/(?<=[.!?;:—–])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of sentenceParts) {
    const pw = part.split(/\s+/).filter(Boolean);
    if (pw.length >= minWords && pw.length <= maxWords) {
      const idx = clean.indexOf(part);
      if (idx >= 0) {
        return { clause: part, startIdx: idx, endIdx: idx + part.length };
      }
    }
  }

  // Otherwise slice a crisp 7–11 word span starting around the second quarter
  const targetLen = Math.min(maxWords, Math.max(minWords, Math.min(10, Math.floor(words.length * 0.45))));
  const startWord = Math.min(
    Math.max(1, Math.floor(words.length * 0.25)),
    Math.max(0, words.length - targetLen)
  );
  const sliceText = words.slice(startWord, startWord + targetLen).join(' ');
  const idx = clean.indexOf(sliceText);
  if (idx >= 0) {
    return { clause: sliceText, startIdx: idx, endIdx: idx + sliceText.length };
  }
  return { clause: sliceText, startIdx: 0, endIdx: sliceText.length };
}

/**
 * Deterministic Stage 3 Guided Faded Analytical Scaffold (Sweller worked-example
 * fading): blanks a key Band 5 clause from contrast pair #2 so the student
 * completes the analytical upgrade before entering Stage 4 blank-page drafting.
 */
export function buildOlevelStage3FadedScaffold(
  lesson: OlevelAuthoredLessonEntry,
  seedSuffix = 's3'
): OlevelStage3FadedFrame {
  const pair =
    lesson.content.markSchemeContrast.pairs[1] ??
    lesson.content.markSchemeContrast.pairs[0]!;
  const cleanTarget = pair.targetScript.replace(/\s+/g, ' ').trim();
  const cleanWeak = pair.weakScript.replace(/\s+/g, ' ').trim();

  const extracted = extractMeaningfulClause(cleanTarget, 6, 14);
  const correctAnswer = extracted.clause.trim();
  const fadedStemWithBlank =
    cleanTarget.slice(0, extracted.startIdx) +
    '[ ______ ]' +
    cleanTarget.slice(extracted.endIdx);

  const targetWordCount = correctAnswer.split(/\s+/).filter(Boolean).length;
  const weakWords = cleanWeak.split(/\s+/).filter(Boolean);
  const weakSliceLen = Math.min(
    weakWords.length,
    Math.max(6, Math.min(15, targetWordCount + 1))
  );
  let weakDistractor = weakWords.slice(0, weakSliceLen).join(' ').trim();
  if (!weakDistractor || weakDistractor === correctAnswer) {
    weakDistractor =
      'repeats the surface wording from the prompt without demonstrating precision or analytical control';
  }

  let contrastDistractor =
    STAGE3_BAND3_CONTRAST_FALLBACKS[pair.errorGenomeId] ??
    'relies on general surface commentary without anchoring the exact examiner criterion';
  if (
    contrastDistractor === correctAnswer ||
    contrastDistractor === weakDistractor
  ) {
    contrastDistractor =
      'adds vague decorative filler while leaving the underlying Band C/D mark-loss flaw untouched';
  }

  const options = permuteOlevelMcqOptions(
    [correctAnswer, weakDistractor, contrastDistractor],
    `${lesson.slot.id}:stage3-fade:${seedSuffix}`
  );

  return {
    contextHeading: `Guided Faded Analytical Frame · ${pair.label}`,
    weakExcerpt: cleanWeak,
    fadedStemWithBlank: fadedStemWithBlank.includes('[ ______ ]')
      ? fadedStemWithBlank
      : `${cleanTarget} [ ______ ]`,
    options,
    correctAnswer,
    coachingNote: pair.examinerAnnotation,
  };
}

const CAMBRIDGE_1123_EXCLUDED_ORAL_IDS = new Set<string>([
  'ob6-l5',
  'ob6-l6',
  'ob8-m6',
]);

export function isOlevelLessonRelevantToTrack(
  lesson: OlevelLessonCatalogItem,
  track: OlevelExamTrackId
): boolean {
  if (
    track === 'cambridge_1123' &&
    CAMBRIDGE_1123_EXCLUDED_ORAL_IDS.has(lesson.id)
  ) {
    return false;
  }
  return lesson.trackRelevance.includes(track);
}

export function filterOlevelCatalogForTrack(
  catalog: OlevelHubCatalogData,
  track: OlevelExamTrackId,
  showAllTracks = false
): OlevelHubCatalogData {
  if (showAllTracks) return catalog;

  const filteredModules: OlevelModuleCatalog[] = [];
  let totalSkillLessons = 0;
  let authoredSkillLessons = 0;
  let totalMockSlots = 0;

  for (const mod of catalog.modules) {
    if (mod.lessons) {
      const matchedLessons = mod.lessons.filter((lesson) =>
        isOlevelLessonRelevantToTrack(lesson, track)
      );
      if (matchedLessons.length === 0) continue;
      totalSkillLessons += matchedLessons.length;
      authoredSkillLessons += matchedLessons.filter(
        (lesson) => lesson.contentStatus === 'authored'
      ).length;
      filteredModules.push({
        ...mod,
        lessons: matchedLessons,
      });
    } else if (mod.mockSlots) {
      const matchedMocks = mod.mockSlots.filter((slot) => {
        if (slot.id === 'ob8-m1') return true;
        if (
          track === 'cambridge_1123' &&
          CAMBRIDGE_1123_EXCLUDED_ORAL_IDS.has(slot.id)
        ) {
          return false;
        }
        return slot.tracksSupported.includes(track);
      });
      totalMockSlots += matchedMocks.length;
      filteredModules.push({
        ...mod,
        mockSlots: matchedMocks,
      });
    } else {
      filteredModules.push(mod);
    }
  }

  return {
    totalSkillLessons,
    authoredSkillLessons,
    totalDossiers: catalog.totalDossiers,
    totalMockSlots,
    modules: filteredModules,
    ...(catalog.completedDossierIds
      ? { completedDossierIds: catalog.completedDossierIds }
      : {}),
  };
}
