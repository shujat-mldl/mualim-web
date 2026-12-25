import { OB1_AUTHORED_LESSONS, OB1_LESSON_SLOTS } from './corpus-ob1.ts';
import { OB2_AUTHORED_LESSONS, OB2_LESSON_SLOTS } from './corpus-ob2.ts';
import { OB3_AUTHORED_LESSONS, OB3_LESSON_SLOTS } from './corpus-ob3.ts';
import type {
  OlevelAuthoredLessonEntry,
  OlevelGenreDossierItem,
  OlevelHubCatalogData,
  OlevelLessonCatalogItem,
  OlevelMockArenaSlot,
  OlevelModuleCatalog,
} from '../../types/olevel.ts';

/**
 * Complete 8-Module Cambridge O-Level (1123), IGCSE (0500 / 0510) &
 * Pakistani Board (FBISE / BISE) Curriculum Blueprint:
 *   - OB1..OB6: 40 total skill lessons (18 authored live across OB1–OB3; 22 planned OB4–OB6)
 *   - OB7: 12 Genre, Command-Word, Sensory Lexis & Writer's-Effect Dossiers
 *   - OB8: 6 Timed Mock & Spaced Recall Arena slots
 */

const BRIDGE_PARAPHRASE = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l2',
  coreUnitNumber: 19,
  coreLessonTitle: 'Paraphrasing Accurately in Your Own Words',
  prerequisiteSkillLabel: 'Own-Words Paraphrasing',
} as const;

const BRIDGE_CLAIM = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l1',
  coreUnitNumber: 19,
  coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
  prerequisiteSkillLabel: 'Claim & Evidence Tracking',
} as const;

const BRIDGE_FORMAL = {
  coreUnitId: 'u5',
  coreLessonId: 'u5-l2',
  coreUnitNumber: 14,
  coreLessonTitle: 'Writing a Clear Formal Email',
  prerequisiteSkillLabel: 'Modern Formal Register',
} as const;

const BRIDGE_DIPLOMATIC = {
  coreUnitId: 'u5',
  coreLessonId: 'u5-l5',
  coreUnitNumber: 14,
  coreLessonTitle:
    'Diplomatic Register: Turning Campus Complaints Into Formal Proposals',
  prerequisiteSkillLabel: 'Audience-Adapted Persuasion',
} as const;

const BRIDGE_SPEAK = {
  coreUnitId: 'u6',
  coreLessonId: 'u6-l2',
  coreUnitNumber: 15,
  coreLessonTitle: 'Handling Follow-Up Questions Calmly',
  prerequisiteSkillLabel: 'Spontaneous Spoken Defense',
} as const;

const OB2_LESSONS: readonly OlevelLessonCatalogItem[] = OB2_LESSON_SLOTS;

const OB3_LESSONS: readonly OlevelLessonCatalogItem[] = OB3_LESSON_SLOTS;

const OB4_LESSONS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob4-l1',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 1,
    title: 'Evaluating Opposing Stimulus Texts Without Fence-Sitting (R3)',
    summary: 'Weigh, challenge, and expose hidden assumptions across two 450-word viewpoints.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['R3_analyze_evaluate', 'W1_articulate_experience'],
    errorGenomeFocus: ['EG-OB-05'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l2',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 2,
    title: 'Persuasive Speeches: Opening Hooks, Audience Address & Rhetoric',
    summary: 'Write commanding assembly and council speeches with controlled rhetorical pace.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W4_register_audience', 'R3_analyze_evaluate'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-08'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l3',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 3,
    title: 'Formal Letters & Policy Emails: Modern Diplomatic Authority',
    summary: 'Craft razor-sharp letters to principals, editors, and municipal directors free of colonial clichés.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W4_register_audience', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-07'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l4',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 4,
    title: 'Structured Formal Reports: Findings, Risks & Recommendations',
    summary: 'Organize clear subheaded reports synthesizing survey findings for school or civic committees.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W2_organize_structure', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-05'],
    trackRelevance: ['cambridge_1123', 'igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l5',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 5,
    title: 'Magazine & Newspaper Articles: Headlines, Angles & Reader Appeal',
    summary: 'Balance vivid journalistic voice with rigorous stimulus-based evaluation.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W4_register_audience', 'W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l6',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 6,
    title: 'IGCSE 0500 Extended Response: Persona Transformation (Journal/Interview)',
    summary: 'Inhabit a character’s authentic voice while weaving implicit Text C details seamlessly.',
    deliveryWave: 3,
    estimatedTotalMin: 35,
    targetAos: ['R2_implicit_attitude', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-05'],
    trackRelevance: ['igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l7',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 7,
    title: 'IGCSE 0510 Informative Emails, Reviews & Balanced Articles (120–160w)',
    summary: 'Hit every content bullet cleanly with crisp register control for high 0510 Paper 1 marks.',
    deliveryWave: 3,
    estimatedTotalMin: 30,
    targetAos: ['W2_organize_structure', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-07'],
    trackRelevance: ['igcse_0510'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob4-l8',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 8,
    title: 'Directed Writing Redline Surgery & Blind Examiner Calibration',
    summary: 'Upgrade a Band 3 (13/25) script to Band 5 (23/25) and calibrate your grading eye.',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetAos: ['R3_analyze_evaluate', 'W4_register_audience', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-07', 'EG-OB-08'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
];

const OB5_LESSONS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob5-l1',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 1,
    title: 'Descriptive Architecture: 4-Zone Spatial Camera Planning',
    summary: 'Structure 350–450 word atmospheric descriptions across shifting light, sound, and texture.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W2_organize_structure'],
    errorGenomeFocus: ['EG-OB-04'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l2',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 2,
    title: 'Micro-Sensory Verbs & Restrained Metaphor (Zero Purple Prose)',
    summary: 'Replace thesaurus-stuffed clichés with exact physical verbs and understated imagery.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l3',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 3,
    title: 'Narrative Craft: Single-Scene Stakes & Opening In Medias Res',
    summary: 'Start inside tension with 2 grounded characters instead of sprawling 5-year biographies.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W2_organize_structure'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l4',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 4,
    title: 'Pacing Climax, Controlled Dialogue & Earned Quiet Endings',
    summary: 'Use sparse dialogue punctuation and rhythmic short sentences to land memorable resolutions.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_SPEAK],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l5',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 5,
    title: 'Sentence Variety & Punctuation Mastery (Semicolons, Colons, Em-Dashes)',
    summary: 'Eliminate comma splices and showcase intentional syntax control for Band 5 W5 marks.',
    deliveryWave: 3,
    estimatedTotalMin: 30,
    targetAos: ['W3_vocab_sentence_range', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-07'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l6',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 6,
    title: 'Narrative & Essay Tense Consistency & Subject-Verb Proofreading',
    summary: 'Run a rapid 4-minute finite-verb audit to eradicate past/present sliding.',
    deliveryWave: 3,
    estimatedTotalMin: 28,
    targetAos: ['W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l7',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 7,
    title: 'FBISE / BISE 250–300 Word Discursive & Analytical Essays',
    summary: 'Craft tightly thesis-driven Matric/FSc essays with real Pakistani civic evidence and zero cramming.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W2_organize_structure', 'BOARD_slo_precis_translation'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-08'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'planned',
  },
  {
    id: 'ob5-l8',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 8,
    title: 'Composition Redline Surgery: Band 3 Cliché Script -> Band 5 A*',
    summary: 'Excise melodrama, plot drift, and comma splices across full 400-word benchmark essays.',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetAos: ['W1_articulate_experience', 'W3_vocab_sentence_range', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-04', 'EG-OB-06', 'EG-OB-07'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'planned',
  },
];

const OB6_LESSONS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob6-l1',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 1,
    title: 'FBISE SLO Section A Grammar: Clauses, Phrases & Transitional Devices',
    summary: 'Score 20/20 on unseen SLO objective grammar without rote memorization.',
    deliveryWave: 4,
    estimatedTotalMin: 28,
    targetAos: ['BOARD_slo_precis_translation', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-07'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'planned',
  },
  {
    id: 'ob6-l2',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 2,
    title: 'Poetry Stanza Reference, Context & Literal-to-Analytical Paraphrase',
    summary: 'Paraphrase unseen and syllabus stanzas smoothly without clunky archaic inversions.',
    deliveryWave: 4,
    estimatedTotalMin: 30,
    targetAos: ['BOARD_slo_precis_translation', 'R4_writers_effects'],
    errorGenomeFocus: ['EG-OB-03'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'planned',
  },
  {
    id: 'ob6-l3',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 3,
    title: 'Idiomatic Urdu-to-English Passage Translation (Tense & Preposition Lock)',
    summary: 'Translate continuous Urdu paragraphs into natural English free of literal L1 calques.',
    deliveryWave: 4,
    estimatedTotalMin: 32,
    targetAos: ['BOARD_slo_precis_translation', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-10'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'planned',
  },
  {
    id: 'ob6-l4',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 4,
    title: 'IGCSE 0510 Paper 2 Listening: Self-Correction & Attitude Traps',
    summary: 'Track speaker U-turns, implied agreement, and gap-fill word limits in 0510 Listening.',
    deliveryWave: 4,
    estimatedTotalMin: 32,
    targetAos: ['R2_implicit_attitude', 'R1_explicit'],
    errorGenomeFocus: ['EG-OB-09'],
    trackRelevance: ['igcse_0510'],
    coreUnitBridges: [BRIDGE_SPEAK],
    contentStatus: 'planned',
  },
  {
    id: 'ob6-l5',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 5,
    title: 'IGCSE 0510 / 0500 Oral Endorsement: 2-Min Talk & Examiner Probing',
    summary: 'Deliver crisp 2-minute topic talks and handle live examiner follow-ups for Grade 1 High.',
    deliveryWave: 4,
    estimatedTotalMin: 34,
    targetAos: ['SL_oral_endorsement'],
    errorGenomeFocus: ['EG-OB-12'],
    trackRelevance: ['igcse_0510', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_SPEAK],
    contentStatus: 'planned',
  },
  {
    id: 'ob6-l6',
    moduleId: 'ob6',
    moduleCode: 'OB6',
    orderIndex: 6,
    title: '2-Up Classmate Oral Viva & Spoken Essay Defense Lab',
    summary: 'Rehearse examiner-vs-candidate questioning with live Whisper prosody feedback.',
    deliveryWave: 4,
    estimatedTotalMin: 34,
    targetAos: ['SL_oral_endorsement', 'R3_analyze_evaluate'],
    errorGenomeFocus: ['EG-OB-12', 'EG-OB-05'],
    trackRelevance: ['igcse_0510', 'igcse_0500', 'cambridge_1123'],
    coreUnitBridges: [BRIDGE_SPEAK],
    contentStatus: 'planned',
  },
];

export const OB7_GENRE_DOSSIERS: readonly OlevelGenreDossierItem[] = [
  {
    id: 'ob7-d1',
    orderIndex: 1,
    title: 'Paper 1 Command Words & Mark-Scheme Triggers',
    categoryLabel: 'Reading Mechanics',
    summary: 'Exact examiner expectations for "Give two reasons", "Using your own words", and "Explain how the writer uses language".',
    keyExaminerRule: 'Match answer shape to command verb: never explain techniques on an explicit R1 item.',
    previewPairs: [
      {
        weakLine: 'The writer shows us that he was extremely reluctant to leave.',
        aStarUpgrade: 'He hesitated to depart because he feared abandoning the unfinished workshop.',
        note: 'Replaces lifted "reluctant" with clear paraphrase + concrete textual cause.',
      },
      {
        weakLine: 'She felt sad and very unhappy about the decision.',
        aStarUpgrade: 'First, she mourned the lost scholarship; second, she resented the committee’s sudden deadline change.',
        note: 'Splits 2 distinct mark-scheme points instead of repeating one emotion.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d2',
    orderIndex: 2,
    title: 'Writer’s Effects Connotation Verbs (Suspense & Menace)',
    categoryLabel: 'R4 Language Zoom',
    summary: 'Precision analytical verbs for unpacking gothic, storm, and tension extracts without "vivid picture" filler.',
    keyExaminerRule: 'Pair a literal definition with a sharp connotation noun ("predatory urgency", "claustrophobic dread").',
    previewPairs: [
      {
        weakLine: '"Loomed" creates a vivid picture in the reader’s mind.',
        aStarUpgrade: '"Loomed" implies an intimidating, towering presence overshadowing the narrator, evoking quiet dread.',
        note: 'Delivers physical scale + psychological threat.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d3',
    orderIndex: 3,
    title: 'Writer’s Effects Connotation Verbs (Warmth, Wonder & Fragility)',
    categoryLabel: 'R4 Language Zoom',
    summary: 'Analytical vocabulary for nature, nostalgia, and sympathetic character moments.',
    keyExaminerRule: 'Name the exact emotional shift ("bittersweet reverence", "delicate vulnerability").',
    previewPairs: [
      {
        weakLine: '"Flickered" is a good verb showing small light.',
        aStarUpgrade: '"Flickered" suggests unstable, fragile warmth barely surviving the draft, evoking tender anxiety.',
        note: 'Connects physical movement directly to emotional stakes.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d4',
    orderIndex: 4,
    title: 'Summary Cohesion & Compression Connectors (<=150w)',
    categoryLabel: 'Q3(a) & Précis',
    summary: 'Tight linking structures that pack 2–3 Text B points into one crisp own-words sentence.',
    keyExaminerRule: 'Prefer 1–2 word subordinating pivots ("Beyond", "Meanwhile", "Consequently") over wordy filler.',
    previewPairs: [
      {
        weakLine: 'In addition to the point mentioned above, it is also true that trees cool streets.',
        aStarUpgrade: 'Beyond absorbing noise, street canopies lower pavement heat.',
        note: 'Saves 10 words while linking two distinct R5 points.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d5',
    orderIndex: 5,
    title: 'Directed Writing Evaluative Stance & Counter-Argument Frames',
    categoryLabel: 'Paper 2 Section A',
    summary: 'Balanced yet firm concessive syntax for challenging weak stimulus claims.',
    keyExaminerRule: 'Concede the opposing text’s surface appeal, then expose its overlooked practical flaw.',
    previewPairs: [
      {
        weakLine: 'Article B is completely wrong and stupid.',
        aStarUpgrade: 'While Article B rightly highlights fuel savings, it ignores the afternoon fatigue longer shifts create.',
        note: 'Authoritative, measured evaluation earns Band 5 R3 + W4.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d6',
    orderIndex: 6,
    title: 'Colonial Petition Unlearning: Modern Formal Letters & Emails',
    categoryLabel: 'L1 Calque Repair',
    summary: 'Eliminate "Respected Sir, I beg to state", "cope up with", "give an exam", and "kindly do the needful".',
    keyExaminerRule: 'Sound polite through clear reasoning and courteous modal verbs — never archaic subservience.',
    previewPairs: [
      {
        weakLine: 'Respected Sir, I beg to state that I cannot cope up with exam stress.',
        aStarUpgrade: 'Dear Principal, overlapping mock deadlines are making it difficult for candidates to manage revision effectively.',
        note: 'Clean modern international examination register.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d7',
    orderIndex: 7,
    title: 'Sensory Palette: Sight, Light & Weather Atmosphere',
    categoryLabel: 'Descriptive Craft',
    summary: 'Precise light and weather phrasing for A* Descriptive compositions without purple prose.',
    keyExaminerRule: 'Anchor abstract atmosphere in one concrete surface (wet tarmac, chalk dust, brass hinges).',
    previewPairs: [
      {
        weakLine: 'The sun was very bright and hot in the blue sky.',
        aStarUpgrade: 'Noon glare bleached the courtyard flagstones and set heat shimmering above parked bicycles.',
        note: 'Shows heat through physical surface reaction.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d8',
    orderIndex: 8,
    title: 'Sensory Palette: Soundscapes, Texture & Quiet Tension',
    categoryLabel: 'Descriptive Craft',
    summary: 'Auditory and tactile craft for bazaars, railway platforms, libraries, and monsoon evenings.',
    keyExaminerRule: 'Contrast foreground micro-sounds against distant background hum.',
    previewPairs: [
      {
        weakLine: 'There were many loud noises everywhere in the market.',
        aStarUpgrade: 'Beneath the low roar of rickshaws, brass weights tapped steadily against tin pans.',
        note: 'Layered soundscape creates immediate spatial depth.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d9',
    orderIndex: 9,
    title: 'Narrative Pacing: Restrained Emotion & Earned Resolutions',
    categoryLabel: 'Narrative Craft',
    summary: 'Show character conflict through physical gesture and crisp endings (zero "woke up" clichés).',
    keyExaminerRule: 'Let one small physical action carry the emotional weight of your final sentence.',
    previewPairs: [
      {
        weakLine: 'I was shocked like a bolt from the blue and cried rivers of tears.',
        aStarUpgrade: 'I read the final line twice, folded the envelope along its original crease, and set it beside my teacup.',
        note: 'Understated physical restraint scores Band 5 W1.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d10',
    orderIndex: 10,
    title: 'Punctuation Power Kit: Semicolons, Colons & Em-Dashes (W5)',
    categoryLabel: 'SPaG & Syntax',
    summary: 'Replace comma splices with deliberate Band 5 punctuation variety.',
    keyExaminerRule: 'Use a semicolon between closely linked full sentences; never let a bare comma join two main clauses.',
    previewPairs: [
      {
        weakLine: 'The siren faded, nobody moved from the doorway.',
        aStarUpgrade: 'The siren faded; still, nobody stepped beyond the doorway.',
        note: 'Fixes comma splice while tightening narrative suspense.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d11',
    orderIndex: 11,
    title: 'FBISE / BISE Urdu-to-English Tense & Idiom Bridges',
    categoryLabel: 'Pakistani Board SLO',
    summary: 'High-frequency Urdu board translation traps (present perfect continuous, conditional clauses, prepositions).',
    keyExaminerRule: 'Translate idiomatic meaning and English time-aspect rather than word-for-word Urdu order.',
    previewPairs: [
      {
        weakLine: 'It is raining since morning and we discussed about returning back.',
        aStarUpgrade: 'It has been raining since morning, and we discussed returning home.',
        note: 'Corrects present-perfect-continuous aspect and removes redundant prepositions.',
      },
    ],
    contentStatus: 'preview',
  },
  {
    id: 'ob7-d12',
    orderIndex: 12,
    title: 'IGCSE 0510 / 0500 Oral Endorsement Expansion Frames',
    categoryLabel: 'Speaking Endorsement',
    summary: 'Natural spoken signposts for Grade 1 High examiner interviews without robotic memorized speeches.',
    keyExaminerRule: 'Speak in 3 beats: Clear Stance -> Real Local Example -> Thoughtful Counter-Point.',
    previewPairs: [
      {
        weakLine: 'Yes, sports are good for health. That is all.',
        aStarUpgrade: 'Team sports matter far beyond fitness: playing school cricket teaches quick decision-making under pressure, though schools must balance practice hours during board-exam months.',
        note: 'Natural multi-clause oral fluency earns Grade 1 High.',
      },
    ],
    contentStatus: 'preview',
  },
];

export const OB8_MOCK_ARENA_SLOTS: readonly OlevelMockArenaSlot[] = [
  {
    id: 'ob8-m1',
    orderIndex: 1,
    mode: 'spaced_recall_vault',
    title: 'Spaced Exam Error-Genome Vault (1d -> 3d -> 7d -> 14d)',
    durationMin: 15,
    totalMarksLabel: '12 EG-OB Families',
    summary: 'Eliminate verbatim lifting, summary overflows, L1 calques, and comma splices on an expanding spaced schedule.',
    tracksSupported: ['cambridge_1123', 'igcse_0500', 'igcse_0510', 'pak_fbise_bise'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
  {
    id: 'ob8-m2',
    orderIndex: 2,
    mode: 'paper1_reading_summary_form_a',
    title: 'Cambridge 1123 Paper 1 Timed Mock (Reading + 150w Summary)',
    durationMin: 120,
    totalMarksLabel: '50 Marks (2h)',
    summary: 'Full 900w Text A (Q1 16m + Q2 9m) + 600w Text B (Q3a <=150w 20m + Q3b 5m) with live word-ceiling cutoff.',
    tracksSupported: ['cambridge_1123', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
  {
    id: 'ob8-m3',
    orderIndex: 3,
    mode: 'paper2_directed_composition_form_a',
    title: 'Cambridge 1123 Paper 2 Timed Mock (Directed + Composition)',
    durationMin: 120,
    totalMarksLabel: '50 Marks (2h)',
    summary: 'Compulsory 25m Directed Writing evaluating 2 stimulus texts + 25m Descriptive/Narrative choice (350–450w).',
    tracksSupported: ['cambridge_1123', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
  {
    id: 'ob8-m4',
    orderIndex: 4,
    mode: 'full_1123_double_paper_form_b',
    title: 'IGCSE 0510 Weighted Paper 1 & Listening Blitz (150-Mark Simulator)',
    durationMin: 110,
    totalMarksLabel: '150 Weighted Marks',
    summary: 'Exact 1.75x Paper 1 + 1.125x Listening weighted threshold check with separate Paper 3 endorsement.',
    tracksSupported: ['igcse_0510', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
  {
    id: 'ob8-m5',
    orderIndex: 5,
    mode: 'fbise_bise_slo_model_paper',
    title: 'FBISE / BISE 100-Mark SLO Model Paper (Sec A + B + C)',
    durationMin: 180,
    totalMarksLabel: '100 Marks (3h)',
    summary: '20m SLO Objective + 40m Unseen/1/3 Précis/Stanza + 40m Formal Report, Essay & Urdu-to-English Translation.',
    tracksSupported: ['pak_fbise_bise'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
  {
    id: 'ob8-m6',
    orderIndex: 6,
    mode: 'igcse_oral_endorsement_viva',
    title: 'IGCSE Oral Endorsement & Spoken Argument Viva Arena',
    durationMin: 15,
    totalMarksLabel: '40m -> Grade 1–5',
    summary: 'Timed 2-minute topic talk + 5-turn examiner probing with Whisper prosody biometrics.',
    tracksSupported: ['igcse_0510', 'igcse_0500', 'cambridge_1123'],
    deliveryWave: 5,
    contentStatus: 'planned',
  },
];

export const OLEVEL_MODULE_CATALOG: readonly OlevelModuleCatalog[] = [
  {
    id: 'ob1',
    code: 'OB1',
    stageNumber: 1,
    title: 'Syllabus Architecture, Mark-Scheme Physics & Command-Word Precision',
    subtitle: 'Official 1123, 0500, 0510 & FBISE/BISE weightings, own-words locks, Writer’s Effects zoom, <=150w summary rules, and calque unlearning.',
    accentHex: '#0F766E',
    tintHex: '#F0FDF9',
    lessons: OB1_LESSON_SLOTS,
  },
  {
    id: 'ob2',
    code: 'OB2',
    stageNumber: 2,
    title: 'Paper 1 Reading Comprehension & Implicit Attitude Mastery (R1, R2)',
    subtitle: '900-word Narrative Text A scanning, zero-lifting paraphrase locks, and 5-mark Q3(b) attitude proofs.',
    accentHex: '#047857',
    tintHex: '#ECFDF5',
    lessons: OB2_LESSONS,
  },
  {
    id: 'ob3',
    code: 'OB3',
    stageNumber: 3,
    title: 'Writer’s Language Effects (Q2) & Continuous Summary / Précis (Q3a)',
    subtitle: 'Level 5 connotation analysis, 10-point R5 extraction, <=150-word continuous prose, and FBISE 1/3 précis.',
    accentHex: '#0D9488',
    tintHex: '#F0FDFA',
    lessons: OB3_LESSONS,
  },
  {
    id: 'ob4',
    code: 'OB4',
    stageNumber: 4,
    title: 'Paper 2 Directed Writing: Speeches, Letters, Reports & Articles',
    subtitle: 'Evaluating opposing stimulus texts with modern audience register and zero colonial-application clichés.',
    accentHex: '#B45309',
    tintHex: '#FFFBEB',
    lessons: OB4_LESSONS,
  },
  {
    id: 'ob5',
    code: 'OB5',
    stageNumber: 5,
    title: 'Descriptive Sensory Framing vs. Narrative Arc & Sentence Control',
    subtitle: '4-zone spatial descriptions, single-scene narrative stakes, and Band 5 W5 semicolon/subordination control.',
    accentHex: '#065F46',
    tintHex: '#ECFDF5',
    lessons: OB5_LESSONS,
  },
  {
    id: 'ob6',
    code: 'OB6',
    stageNumber: 6,
    title: 'FBISE/BISE SLO Grammar, Stanza, Translation & IGCSE Oral Viva',
    subtitle: '20/20 SLO objective grammar, idiomatic Urdu-to-English translation, 0510 Listening, and Grade 1 High Oral Endorsement.',
    accentHex: '#0F766E',
    tintHex: '#F0FDF9',
    lessons: OB6_LESSONS,
  },
  {
    id: 'ob7',
    code: 'OB7',
    stageNumber: 7,
    title: '12 Command-Word, Sensory Lexis, Writer’s-Effect & Board Idiom Dossiers',
    subtitle: 'Audio-ready weak-vs-A* reframe banks across Reading, Directed Writing, Descriptive/Narrative, and Board SLOs.',
    accentHex: '#D97706',
    tintHex: '#FFFBEB',
    dossiers: OB7_GENRE_DOSSIERS,
  },
  {
    id: 'ob8',
    code: 'OB8',
    stageNumber: 8,
    title: 'Timed Paper 1 & 2 Mock Arena, Board Model Papers & Spaced Recall Vault',
    subtitle: 'Exam-condition full papers, 150-mark 0510 weighted simulator, FBISE 100-mark SLO mock, and 1d–14d Error-Genome Vault.',
    accentHex: '#F5C469',
    tintHex: '#072E27',
    mockSlots: OB8_MOCK_ARENA_SLOTS,
  },
];

export const OLEVEL_AUTHORED_LESSONS_BY_ID: Record<
  string,
  OlevelAuthoredLessonEntry
> = Object.fromEntries(
  [
    ...OB1_AUTHORED_LESSONS,
    ...OB2_AUTHORED_LESSONS,
    ...OB3_AUTHORED_LESSONS,
  ].map((entry) => [entry.slot.id, entry])
);

export function getOlevelAuthoredLesson(
  lessonId: string
): OlevelAuthoredLessonEntry | null {
  return OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId] ?? null;
}

export const OLEVEL_ALL_SKILL_LESSONS: readonly OlevelLessonCatalogItem[] =
  OLEVEL_MODULE_CATALOG.flatMap((m) => m.lessons ?? []);

export function getOlevelHubCatalogData(): OlevelHubCatalogData {
  const totalSkillLessons = OLEVEL_ALL_SKILL_LESSONS.length;
  const authoredSkillLessons = OLEVEL_ALL_SKILL_LESSONS.filter(
    (l) => l.contentStatus === 'authored'
  ).length;
  return {
    totalSkillLessons,
    authoredSkillLessons,
    totalDossiers: OB7_GENRE_DOSSIERS.length,
    totalMockSlots: OB8_MOCK_ARENA_SLOTS.length,
    modules: OLEVEL_MODULE_CATALOG,
  };
}

export function findOlevelLessonSlot(lessonId: string): {
  module: OlevelModuleCatalog;
  slot: OlevelLessonCatalogItem;
  authoredLesson: OlevelAuthoredLessonEntry | null;
  nextLessonId: string | null;
} | null {
  for (const mod of OLEVEL_MODULE_CATALOG) {
    if (!mod.lessons) continue;
    const idx = mod.lessons.findIndex((l) => l.id === lessonId);
    if (idx < 0) continue;
    const slot = mod.lessons[idx]!;
    const globalIdx = OLEVEL_ALL_SKILL_LESSONS.findIndex((l) => l.id === lessonId);
    const nextLessonId =
      globalIdx >= 0 && globalIdx + 1 < OLEVEL_ALL_SKILL_LESSONS.length
        ? OLEVEL_ALL_SKILL_LESSONS[globalIdx + 1]!.id
        : null;
    return {
      module: mod,
      slot,
      authoredLesson: OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId] ?? null,
      nextLessonId,
    };
  }
  return null;
}
