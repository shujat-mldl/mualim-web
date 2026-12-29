import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB6 Board SLO, Stanza, Urdu-to-English Translation, IGCSE 0510 Listening &
 * IGCSE Oral Endorsement / 2-Up Co-Op Viva Corpus — 6 deep 5-Stage authored lessons
 * (`ob6-l1` through `ob6-l6`), completing 40/40 (100%) O-Level / IGCSE / Board skill lessons.
 */

const BRIDGE_PARAPHRASE = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l2',
  coreUnitNumber: 19,
  coreLessonTitle: 'Paraphrasing Accurately in Your Own Words',
  prerequisiteSkillLabel: 'Own-Words Paraphrasing',
} as const;

const BRIDGE_FORMAL = {
  coreUnitId: 'u5',
  coreLessonId: 'u5-l2',
  coreUnitNumber: 14,
  coreLessonTitle: 'Writing a Clear Formal Email',
  prerequisiteSkillLabel: 'Modern Formal Register',
} as const;

const BRIDGE_SPEAK = {
  coreUnitId: 'u6',
  coreLessonId: 'u6-l2',
  coreUnitNumber: 15,
  coreLessonTitle: 'Handling Follow-Up Questions Calmly',
  prerequisiteSkillLabel: 'Spontaneous Spoken Defense',
} as const;

export const OB6_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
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
    contentStatus: 'authored',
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
    contentStatus: 'authored',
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
    contentStatus: 'authored',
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
    contentStatus: 'authored',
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
    contentStatus: 'authored',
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
    contentStatus: 'authored',
  },
];

export const OB6_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB6-L1: FBISE SLO Section A Grammar: Clauses, Phrases & Transitional Devices
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Under FBISE National Curriculum SLO blueprints, Section A (20 MCQs) no longer recycles textbook sentences verbatim: roughly 30% test Knowledge, 40% test Understanding of grammatical function in unseen sentences, and 30% test Application of clause syntax, transitional logic, and error correction.',
        pakistaniMarkLossTrap:
          'Students memorize surface word lists ("where = adverb", "-ing = verb") instead of checking syntactic function inside the sentence. In unseen SLO items, "what she proposed" functions as a noun clause subject, while "broken by the storm" functions as a participial phrase.',
        aStarShiftRule:
          'Run the 2-step function test before shading an OMR bubble: (1) check whether the underlined unit has its own subject + finite verb (clause vs. phrase), and (2) test what slot it fills (replaces a noun -> noun; modifies a noun -> adjective; modifies verb/clause -> adverb).',
        urduSummary:
          'ایف بی آئی ایس ای کے ایس ایل او امتحان میں رٹے ہوئے جملے نہیں آتے۔ پہلے دیکھیں کہ آیا جملے کے حصے میں فاعل اور مکمل فعل موجود ہے (کلاز بمقابلہ فریز)، پھر اس کا گرامر میں کردار جانچیں۔',
        timeAllocationRows: [
          {
            section: 'Knowledge Items (Parts of Speech & Modals)',
            marks: '6 marks',
            timeBudget: '5 min',
            targetPace: '50 sec / MCQ',
          },
          {
            section: 'Understanding Items (Clauses & Phrases)',
            marks: '8 marks',
            timeBudget: '8 min',
            targetPace: '60 sec / MCQ',
          },
          {
            section: 'Application Items (Transitions & Correction)',
            marks: '6 marks',
            timeBudget: '7 min',
            targetPace: '70 sec / MCQ',
          },
        ],
        microCheck: {
          questionText:
            'In "What the committee announced surprised every parent," why is "What the committee announced" a noun clause rather than a relative (adjective) clause?',
          options: [
            'Because it contains a finite verb ("announced") and functions directly as the grammatical subject of "surprised".',
            'Because it begins with the relative pronoun "What" and directly modifies the preceding noun "parent" across the main clause.',
            'Because it lacks any finite predicate verb and functions purely as an introductory prepositional phrase of cause.',
          ],
          correctAnswer:
            'Because it contains a finite verb ("announced") and functions directly as the grammatical subject of "surprised".',
          examinerExplanation:
            'Substitute the pronoun "It": "It surprised every parent." Any clause that cleanly replaces a noun slot (subject or object) is a noun clause.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare surface-word guessing against structural function testing across unseen FBISE SLO grammar stems.',
        pairs: [
          {
            id: 'ob6-l1-c1',
            label: 'Clause vs. Phrase Classification',
            weakBandLabel: 'Surface Guess (0/1)',
            weakScript:
              'Underlined: "Running along the canal bank" -> Marked as Adverb Clause because it starts with a verb.',
            targetBandLabel: 'SLO Function Test (1/1)',
            targetScript:
              'No subject + no finite tense verb ("running" is a participle) -> Participial Phrase modifying the subject.',
            examinerAnnotation:
              'A clause MUST contain a subject and a finite verb marked for tense; non-finite "-ing" / "-ed" openers are phrases.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-c2',
            label: 'Transitional Device Logic',
            weakBandLabel: 'Blind Connector Pick (0/1)',
            weakScript:
              '"The bus broke down; moreover, we missed the opening briefing." (Used addition instead of cause-effect.)',
            targetBandLabel: 'Exact Logical Pivot (1/1)',
            targetScript:
              '"The bus broke down; consequently, we missed the opening briefing."',
            examinerAnnotation:
              'Map the relationship between the two halves first (contrast -> nevertheless, result -> consequently, addition -> furthermore).',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-c3',
            label: 'Subject-Verb & Comma-Splice Repair',
            weakBandLabel: 'Proximity Error (0/1)',
            weakScript:
              '"Neither the coaches nor the captain were informed, the match started late."',
            targetBandLabel: 'SLO Application Accuracy (1/1)',
            targetScript:
              '"Neither the coaches nor the captain was informed; therefore, the match started late."',
            examinerAnnotation:
              'With "neither...nor", the verb agrees with the nearer subject ("captain" -> "was"), and independent clauses need a semicolon or conjunction.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Classify unseen clause, phrase, and connector functions rapidly using the 2-step SLO test.',
        items: [
          {
            id: 'ob6-l1-t1',
            stimulusLine:
              'Sentence: "She kept the certificate that her grandfather had framed."',
            questionText:
              'What grammatical function does "that her grandfather had framed" perform?',
            options: [
              'Prepositional phrase introducing an object',
              'Adjective (relative) clause modifying "certificate"',
              'Adverbial clause of time modifying "kept"',
            ],
            correctAnswer: 'Adjective (relative) clause modifying "certificate"',
            explanation:
              'It has subject + finite verb ("grandfather had framed") and identifies which "certificate" she kept.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-t2',
            stimulusLine:
              'Sentence: "Despite the heavy fog, the ferry crossed safely."',
            questionText:
              'How should "Despite the heavy fog" be classified in SLO Section A?',
            options: [
              'Subordinate adverb clause of concession',
              'Infinitive phrase functioning as subject',
              'Prepositional phrase showing concession',
            ],
            correctAnswer: 'Prepositional phrase showing concession',
            explanation:
              '"Despite" is a preposition followed by a noun phrase ("the heavy fog") with no finite verb, so it is a prepositional phrase.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-t3',
            stimulusLine:
              'Stem: "Solar panels cut daytime bills; ______, battery storage remains costly."',
            questionText:
              'Which transitional device accurately signals the contrast?',
            options: ['however', 'consequently', 'furthermore'],
            correctAnswer: 'however',
            explanation:
              'The first clause gives an advantage while the second introduces a limitation, requiring a contrastive conjunctive adverb.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-t4',
            stimulusLine:
              'Sentence: "Had she checked the timetable, she would not have missed the train."',
            questionText:
              'Which conditional structure is demonstrated here?',
            options: [
              'Zero Conditional (general scientific truth)',
              'Inverted Third Conditional (past unreal hypothesis)',
              'First Conditional (likely future consequence)',
            ],
            correctAnswer: 'Inverted Third Conditional (past unreal hypothesis)',
            explanation:
              '"Had she checked" omits "if" via inversion and pairs past perfect with "would not have + past participle".',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      boardOralStudio: {
        mode: 'fbise_slo_grammar_and_stanza',
        studioLabel: 'FBISE SLO Section A 10-Item Cognitive Grammar Gauntlet',
        examConditionLabel: 'Knowledge (3) · Understanding (3) · Application (4) · Target >= 80%',
        sloGrammarQuestions: [
          {
            id: 'slo-q1',
            orderIndex: 1,
            cognitiveLevel: 'Knowledge',
            skillTag: 'Finite vs. Non-Finite Verb',
            sentenceStem: 'Exhausted by the hike, Bilal rested beneath the cedar tree.',
            questionText: 'Which word in the sentence functions as a past participle introducing a participial phrase?',
            options: ['hike', 'Exhausted', 'rested', 'beneath'],
            correctAnswer: 'Exhausted',
            explanation: '"Exhausted" modifies "Bilal" without a helping verb, heading the participial phrase "Exhausted by the hike".',
          },
          {
            id: 'slo-q2',
            orderIndex: 2,
            cognitiveLevel: 'Knowledge',
            skillTag: 'Modal Obligation vs. Possibility',
            sentenceStem: 'Candidates ______ switch off all smartwatches before the invigilator breaks the seal.',
            questionText: 'Select the modal expressing strict institutional obligation.',
            options: ['could', 'would', 'must', 'might'],
            correctAnswer: 'must',
            explanation: '"Must" expresses mandatory exam-hall obligation, whereas "might/could" indicate mere possibility.',
          },
          {
            id: 'slo-q3',
            orderIndex: 3,
            cognitiveLevel: 'Knowledge',
            skillTag: 'Correlative Conjunction Pair',
            sentenceStem: 'Scarcely had the bell rung ______ the corridor filled with chatter.',
            questionText: 'Choose the grammatically exact correlative partner for "Scarcely".',
            options: ['than', 'then', 'that', 'when'],
            correctAnswer: 'when',
            explanation: '"Scarcely / Hardly ... when" is the fixed pair; "than" pairs strictly with "No sooner".',
          },
          {
            id: 'slo-q4',
            orderIndex: 4,
            cognitiveLevel: 'Understanding',
            skillTag: 'Noun Clause Identification',
            sentenceStem: 'The principal asked whether the laboratory fans had been repaired.',
            questionText: 'How does the underlined unit "whether the laboratory fans had been repaired" function?',
            options: [
              'Noun clause acting as direct object of "asked"',
              'Adverb clause of condition modifying "repaired"',
              'Adjective clause qualifying "principal"',
              'Gerund phrase acting as subject complement',
            ],
            correctAnswer: 'Noun clause acting as direct object of "asked"',
            explanation: 'It answers "asked what?" and contains subject ("fans") + finite verb ("had been repaired").',
          },
          {
            id: 'slo-q5',
            orderIndex: 5,
            cognitiveLevel: 'Understanding',
            skillTag: 'Adverbial Clause of Concession',
            sentenceStem: 'Although the monsoon arrived late, the farmers saved half the harvest.',
            questionText: 'Identify the exact type of subordinate clause at the start of the sentence.',
            options: [
              'Prepositional phrase of time',
              'Adverbial clause of concession',
              'Noun clause in apposition',
              'Non-defining relative clause',
            ],
            correctAnswer: 'Adverbial clause of concession',
            explanation: '"Although" introduces a full clause contrasting an obstacle with an unexpected outcome.',
          },
          {
            id: 'slo-q6',
            orderIndex: 6,
            cognitiveLevel: 'Understanding',
            skillTag: 'Gerund vs. Participle Function',
            sentenceStem: 'Proofreading every essay aloud reduces careless tense errors.',
            questionText: 'What grammatical role does "Proofreading every essay aloud" play?',
            options: [
              'Subordinate adverbial clause expressing habitual exam manner',
              'Infinitive verbal phrase indicating future examination purpose',
              'Gerund phrase serving as the sentence subject',
              'Participial modifier describing the main verb "reduces" directly',
            ],
            correctAnswer: 'Gerund phrase serving as the sentence subject',
            explanation: 'It functions as a noun ("It reduces careless tense errors") headed by the -ing verbal "Proofreading".',
          },
          {
            id: 'slo-q7',
            orderIndex: 7,
            cognitiveLevel: 'Application',
            skillTag: 'Transitional Device Selection',
            sentenceStem: 'The district library extended evening hours; ______, daily student attendance rose by forty percent.',
            questionText: 'Choose the transitional device that accurately links cause to documented outcome.',
            options: ['nevertheless', 'meanwhile', 'conversely', 'consequently'],
            correctAnswer: 'consequently',
            explanation: 'Higher attendance is a direct result of extended hours, so "consequently" fits cleanly.',
          },
          {
            id: 'slo-q8',
            orderIndex: 8,
            cognitiveLevel: 'Application',
            skillTag: 'Subject-Verb Agreement (Neither/Nor)',
            sentenceStem: 'Neither the broken projectors nor the missing microphone ______ been replaced yet.',
            questionText: 'Choose the verb that satisfies proximity agreement.',
            options: ['has', 'have', 'are', 'were'],
            correctAnswer: 'has',
            explanation: 'In "Neither A nor B", the verb agrees with the nearer noun "microphone" (singular -> "has").',
          },
          {
            id: 'slo-q9',
            orderIndex: 9,
            cognitiveLevel: 'Application',
            skillTag: 'Dangling Modifier Repair',
            sentenceStem: 'Flawed stem: "Walking through the archive, the dusty manuscripts amazed us."',
            questionText: 'Which revision eliminates the dangling participial modifier?',
            options: [
              'Walking through the archive; the dusty manuscripts amazed us.',
              'Walking through the archive, we were amazed by the dusty manuscripts.',
              'Walking through the archive, the dusty manuscripts were very amazing.',
              'The dusty manuscripts walked through the archive and amazed us.',
            ],
            correctAnswer:
              'Walking through the archive, we were amazed by the dusty manuscripts.',
            explanation: 'The implied doer of "Walking" must immediately follow the comma ("we", not "the dusty manuscripts").',
          },
          {
            id: 'slo-q10',
            orderIndex: 10,
            cognitiveLevel: 'Application',
            skillTag: 'Subjunctive & Conditional Accuracy',
            sentenceStem: 'If the drainage channel had been cleared in May, the courtyard ______ flooded last night.',
            questionText: 'Select the verb phrase that keeps the Third Conditional grammatically consistent.',
            options: [
              'would not be',
              'had not been',
              'would not have',
              'will not have',
            ],
            correctAnswer: 'would not have',
            explanation: 'Past-unreal "If + had + V3" pairs with "would (not) have + V3" ("would not have flooded").',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'board_precis',
        taskTitle: 'SLO Grammar Application Check',
        examConditionLabel: 'FBISE Section A Grammar Reference',
        targetMinWords: 45,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'SLO Syntax Repair Reference',
        stimulusText:
          'Apply clause, phrase, and transitional accuracy across unseen board sentences.',
        taskInstruction:
          'Complete the interactive 10-item FBISE SLO Section A grammar gauntlet above.',
        requiredContentAnchors: ['clause', 'phrase', 'consequently'],
        modelResponseTitle: 'SLO Grammar Mastery Summary',
        modelResponseText:
          'To score 20/20 on FBISE Section A SLO grammar, always verify whether a highlighted group contains a subject and a finite verb before naming it a clause or a phrase, match conjunctive adverbs strictly to logical meaning, and apply proximity agreement with neither-nor structures.',
        spokenDefenseQuestion:
          'Explain in 20 seconds how to distinguish a noun clause from a relative clause in an unseen sentence.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l1-r1',
            questionText:
              'In "No sooner had the lights returned ______ the projector rebooted," which word completes the correlative pair?',
            options: ['when', 'then', 'that', 'than'],
            correctAnswer: 'than',
            explanation:
              '"No sooner ... than" is fixed; "Scarcely / Hardly ... when" is the separate pair.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob6-l1-r2',
            questionText:
              'Which underlined unit is a prepositional phrase rather than an adverbial clause?',
            options: [
              'Before the sunrise assembly, the prefects arranged the chairs.',
              'Before the sunrise assembly began, the prefects arranged the chairs.',
              'Although the corridor was crowded, she reached on time.',
              'Because the inverter failed, the lab closed early.',
            ],
            correctAnswer:
              'Before the sunrise assembly, the prefects arranged the chairs.',
            explanation:
              '"Before the sunrise assembly" has no finite verb, making it a prepositional phrase.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB6-L2: Poetry Stanza Reference, Context & Literal-to-Analytical Paraphrase
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'In FBISE/BISE Section B, Stanza Paraphrasing and Reference-to-Context award full marks for clear, modern prose that unpacks the speaker’s literal situation, emotional shift, and figurative meaning — never for copying verse lines with two words swapped or scattering archaic "doth / thou / behold" padding.',
        pakistaniMarkLossTrap:
          'Two fatal traps cost 3–4 marks per stanza: (1) lifting 4+ consecutive words from the poem verbatim, and (2) writing memorized filler like "The poet uses a metaphor and imagery which creates a vivid picture" without explaining what the image actually signifies.',
        aStarShiftRule:
          'Follow the 2-part blueprint: first anchor Poem Title, Poet/Speaker, and Context in 2 crisp sentences; then render each poetic image into smooth contemporary prose while unpacking its concrete human implication ("implies patient endurance", "contrasts quiet craft against passing storms").',
        urduSummary:
          'نظم کے بند کی تشریح یا پیرا فریز میں مصرعوں کو جوں کا توں نقل نہ کریں اور نہ ہی محض استعارے کا نام لکھ کر رک جائیں۔ شاعر کے پیغام اور تمثیل کے مفہوم کو سادہ، جدید اور مربوط نثر میں واضح کریں۔',
        timeAllocationRows: [
          {
            section: 'Reference & Situational Context',
            marks: '2 marks',
            timeBudget: '3 min',
            targetPace: '2–3 crisp sentences',
          },
          {
            section: 'Modern Prose Paraphrase & Image Meaning',
            marks: '4 marks',
            timeBudget: '7 min',
            targetPace: '80–120 clean words',
          },
        ],
        microCheck: {
          questionText:
            'Why does "The poet uses personification in line 3 to create beauty" score poorly on an SLO stanza paraphrase?',
          options: [
            'Because FBISE and Cambridge examiners strictly forbid referencing metaphors, similes, or poetic imagery anywhere inside Section B answers.',
            'Because high-band stanza paraphrases are required to reproduce the original verse rhythm using neat rhyming couplets in modern English.',
            'It names a literary term without translating the image’s literal meaning or thematic significance into clear prose.',
          ],
          correctAnswer:
            'It names a literary term without translating the image’s literal meaning or thematic significance into clear prose.',
          examinerExplanation:
            'Always convert the figurative picture into plain contemporary prose and link it directly to the stanza’s human theme.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare lifted/archaic stanza paraphrasing against natural analytical prose.',
        pairs: [
          {
            id: 'ob6-l2-c1',
            label: 'Replacing Verbatim Verse Lifting',
            weakBandLabel: 'Lifted Verse (1/4)',
            weakScript:
              'The mender trims the soot-black wick while winter winds hammer the timber door.',
            targetBandLabel: 'Fresh Prose Paraphrase (4/4)',
            targetScript:
              'Inside the workshop, the artisan carefully cleans the darkened oil lamp even as fierce seasonal gusts strike the wooden entrance.',
            examinerAnnotation:
              'Zero 4-word copying from the poem; every physical action is translated cleanly into natural prose.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob6-l2-c2',
            label: 'Eliminating Archaic Inversions',
            weakBandLabel: 'Clunky Pseudo-Poetry (1/4)',
            weakScript:
              'Behold, he doth never despair unto the tempest, for steady is his humble flame.',
            targetBandLabel: 'Natural Modern Register (4/4)',
            targetScript:
              'Rather than yielding to panic during the storm, he sustains a modest, dependable source of light through patient skill.',
            examinerAnnotation:
              'Clear modern subject-verb order ("he sustains") reads far more authoritatively than fake archaic diction.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob6-l2-c3',
            label: 'Unpacking Figurative Meaning vs. Bare Device Naming',
            weakBandLabel: 'Device-Spotting Only (1/4)',
            weakScript:
              'The poet uses metaphor and alliteration here to make the stanza attractive.',
            targetBandLabel: 'Thematic Significance (4/4)',
            targetScript:
              'The tiny repaired lantern symbolizes how quiet everyday diligence outlasts chaotic external pressures and guides weary neighbours home.',
            examinerAnnotation:
              'Translates the symbol directly into a concrete human insight about resilience and service.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Select the examiner-safe prose rendering for unseen poetic images.',
        items: [
          {
            id: 'ob6-l2-t1',
            stimulusLine:
              'Verse line: "No trumpet greets the bricklayer’s dawn."',
            questionText: 'Which prose paraphrase earns full credit?',
            options: [
              'The labourer begins his demanding early shift quietly without public applause or recognition.',
              'The poet uses metaphor of a trumpet to show a very vivid morning.',
              'No trumpet greets the dawn of the bricklayer in the street.',
            ],
            correctAnswer:
              'The labourer begins his demanding early shift quietly without public applause or recognition.',
            explanation:
              'Translates "no trumpet" into its implicit meaning (lack of public fanfare) in fresh prose.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob6-l2-t2',
            stimulusLine:
              'Verse line: "Still the small brass rim holds steady heat."',
            questionText: 'Which explanation avoids bare technique-spotting?',
            options: [
              'Behold, still doth the battered brass rim hold steady yellow warmth beside the icy windowpane against the blowing storm.',
              'The modest metal casing symbolizes enduring warmth and reliability despite harsh surroundings.',
              'The poet uses smooth consonant alliteration and vivid visual imagery throughout the stanza so the verse sounds pleasant aloud.',
            ],
            correctAnswer:
              'The modest metal casing symbolizes enduring warmth and reliability despite harsh surroundings.',
            explanation:
              'Explains the thematic weight of the object without copying or archaic filler.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob6-l2-t3',
            stimulusLine: 'Reference-to-Context opener for an unseen stanza.',
            questionText: 'What must the Reference & Context block include?',
            options: [
              'A comprehensive 200-word historical biography detailing the poet’s birthplace, university degrees, childhood influences, and major literary awards.',
              'Every end-rhyming pair and stanza line number copied verbatim from the question paper into a neatly labelled margin list.',
              'Poem title, poet/speaker identity, and the immediate situational context preceding or framing the lines.',
            ],
            correctAnswer:
              'Poem title, poet/speaker identity, and the immediate situational context preceding or framing the lines.',
            explanation:
              'Boards award 2 marks for accurate textual attribution plus concise situational framing.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob6-l2-t4',
            stimulusLine:
              'Verse line: "Each patient stitch refuses the wind’s demand."',
            questionText: 'Which prose version captures the personification accurately?',
            options: [
              'Every careful repair defies the destructive force of the gale, reflecting disciplined persistence.',
              'The poet relies purely on decorative personification here because winter wind literally lacks a human voice to make spoken demands.',
              'Each patient stitch along the torn sail canvas calmly refuses the aggressive demand of the howling winter wind outside.',
            ],
            correctAnswer:
              'Every careful repair defies the destructive force of the gale, reflecting disciplined persistence.',
            explanation:
              'Unpacks the defiance implied by "refuses" without echoing the original line.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      boardOralStudio: {
        mode: 'fbise_slo_grammar_and_stanza',
        studioLabel: 'Poetry Stanza Reference-to-Context & Analytical Paraphrase Workbench',
        examConditionLabel: 'FBISE / BISE Section B · Reference (2) + Paraphrase & Effect (4) = 6 Marks',
        stanzaSpec: {
          poemTitle: 'The Lantern Mender’s Bench',
          poetLabel: 'Contemporary Unseen SLO Verse (Tariq Hameed)',
          stanzaLines: [
            'Across the shuttered lane the winter squall',
            'Beats restless knuckles on the cedar sill,',
            'Yet bent above his scarred and oil-stained stall,',
            'The mender trims each blackened wick with skill.',
            'No brass fanfare proclaims his quiet trade,',
            'No marble plaque records his steady hand,',
            'Still through the gale his amber glow is laid',
            'Across the mud where hurried footsteps land.',
          ],
          referenceAnchors: [
            {
              id: 'ref-poem-poet',
              label: 'Accurate poem title & poet attribution ("The Lantern Mender’s Bench" by Tariq Hameed)',
              keywordGroups: [
                ['lantern', 'mender'],
                ['tariq', 'hameed'],
              ],
            },
            {
              id: 'ref-context',
              label: 'Situational context: celebrating humble everyday craftsmanship amid winter hardship',
              keywordGroups: [
                ['craft', 'winter'],
                ['humble', 'service'],
                ['artisan', 'storm'],
                ['ordinary', 'worker'],
                ['everyday', 'diligence'],
                ['resilien', 'storm'],
              ],
            },
          ],
          paraphraseAnchors: [
            {
              id: 'para-storm-contrast',
              label: 'Contrasts the aggressive winter storm outside against the artisan’s calm focus indoors',
              keywordGroups: [
                ['storm', 'calm'],
                ['gale', 'focus'],
                ['wind', 'quiet'],
                ['tempest', 'composed'],
                ['weather', 'focused'],
                ['gusts', 'steady'],
                ['gusts', 'composed'],
                ['gusts', 'calm'],
              ],
            },
            {
              id: 'para-repair-work',
              label: 'Paraphrases repairing/maintaining worn lamps on an old workbench in fresh prose',
              keywordGroups: [
                ['lamp', 'repair'],
                ['lamp', 'clean'],
                ['artisan', 'adjust'],
                ['craftsman', 'carefully'],
                ['maintains', 'light'],
                ['fixes', 'wick'],
              ],
            },
            {
              id: 'para-no-fame',
              label: 'Explains the absence of public glory, monuments, or applause for his humble labour',
              keywordGroups: [
                ['fame'],
                ['recognition'],
                ['applause'],
                ['monument'],
                ['praise'],
                ['public', 'glory'],
              ],
            },
            {
              id: 'para-guiding-theme',
              label: 'Connects the warm golden light over muddy paths to quiet resilience/service guiding others',
              keywordGroups: [
                ['guid', 'traveller'],
                ['guid', 'passers'],
                ['illuminat', 'path'],
                ['service', 'communit'],
                ['resilien', 'dignity'],
                ['warm', 'light', 'others'],
                ['modest', 'effort', 'safety'],
              ],
            },
          ],
          modelReferenceContext:
            'These lines are taken from the unseen poem "The Lantern Mender’s Bench" by Tariq Hameed. In this context, the speaker observes an ordinary artisan working calmly during a harsh winter storm to celebrate humble craftsmanship and quiet public service.',
          modelAnalyticalParaphrase:
            'While fierce seasonal gusts strike the closed street outside, the craftsman stays composed at his worn wooden workbench, carefully cleaning and repairing darkened oil lamps. Although his modest labour earns neither public applause nor stone monuments, his patient diligence carries deep dignity. The warm golden light spreading across muddy paths symbolizes how quiet everyday service and resilience safeguard weary passers-by during turbulent times.',
        },
      },
      timedScriptStudio: {
        taskKind: 'board_precis',
        taskTitle: 'Stanza Reference & Paraphrase Reference',
        examConditionLabel: 'FBISE Section B Stanza Lab',
        targetMinWords: 70,
        targetMaxWords: 140,
        hardWordCeiling: null,
        stimulusTitle: 'The Lantern Mender’s Bench',
        stimulusText:
          'Paraphrase unseen poetic stanzas into fluent modern prose with thematic depth.',
        taskInstruction:
          'Complete the Stanza Reference & Paraphrase studio above.',
        requiredContentAnchors: ['lantern', 'storm', 'applause', 'resilience'],
        modelResponseTitle: 'Full-Credit Stanza Paraphrase',
        modelResponseText:
          'These lines appear in "The Lantern Mender’s Bench" by Tariq Hameed, celebrating humble service during winter hardship. While harsh seasonal wind batters the closed lane outside, the artisan remains focused at his worn workbench, carefully cleaning darkened lamps. Though his modest trade receives neither public applause nor monuments, his steady warm light illuminating muddy paths reflects quiet resilience and community care.',
        spokenDefenseQuestion:
          'Explain aloud why replacing archaic verse inversions with modern prose raises your Section B score.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l2-r1',
            questionText:
              'Which mistake immediately triggers a penalty in a poetry stanza paraphrase?',
            options: [
              'Naming the poem title and immediate context before paraphrasing.',
              'Using linking transitions such as "Although" to show contrast in the stanza.',
              'Copying 4+ consecutive words from the stanza verbatim or keeping archaic inversions like "doth".',
              'Explaining the thematic significance of a central image in clear modern prose.',
            ],
            correctAnswer:
              'Copying 4+ consecutive words from the stanza verbatim or keeping archaic inversions like "doth".',
            explanation:
              'Paraphrasing requires fresh modern prose that demonstrates independent comprehension.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob6-l2-r2',
            questionText:
              'How should you treat a poetic metaphor during an analytical paraphrase?',
            options: [
              'Write only "The poet uses a strong metaphor to beautify the poem."',
              'Skip figurative lines and paraphrase only literal descriptions.',
              'Replace every noun with a longer dictionary synonym without changing syntax.',
              'Translate what the figurative image symbolizes about human resilience, emotion, or conflict.',
            ],
            correctAnswer:
              'Translate what the figurative image symbolizes about human resilience, emotion, or conflict.',
            explanation:
              'Examiners award full credit when figurative meaning is unpacked directly into plain analytical prose.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB6-L3: Idiomatic Urdu-to-English Passage Translation (Tense & Preposition Lock)
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'FBISE and provincial BISE Urdu-to-English passage translation (15 marks) does NOT reward word-for-word literal substitution. Examiners inspect three pillars: (1) all 5 semantic clauses preserved accurately, (2) consistent past/habitual tense lock ("جایا کرتے تھے" -> "used to go / would visit"), and (3) natural English collocations free of Urdu L1 calques.',
        pakistaniMarkLossTrap:
          'Students translate Urdu verbs literally: "امتحان دینا" becomes "give an exam" (wrong -> "take / sit an exam"), "بحث کرنا" becomes "discuss about" (wrong -> "discuss"), "محنت کرنا" becomes "do hard work" (wrong -> "work diligently"), and "واپس آنا" becomes "return back" (wrong -> "return").',
        aStarShiftRule:
          'Lock the passage tense FIRST before writing word one: spot Urdu habitual past markers ("کرتے تھے / تھے") and keep every main clause anchored in natural past or past-habitual English ("used to", simple past) while mapping each Urdu idiom to its clean English collocation.',
        urduSummary:
          'اردو سے انگریزی ترجمے میں لفظ بہ لفظ ترجمہ نہ کریں۔ پہلے پورے پیراگراف کا زمانہ (جیسے ماضی عادی "کرتے تھے" کے لیے used to) متعین کریں اور "give an exam" یا "discuss about" جیسی عام غلطیوں سے بچیں۔',
        timeAllocationRows: [
          {
            section: 'Tense Scan & Clause Segmentation (5 clauses)',
            marks: 'Planning',
            timeBudget: '3 min',
            targetPace: 'Identify tense + verbs',
          },
          {
            section: 'Idiomatic Continuous English Draft',
            marks: '15 marks',
            timeBudget: '14 min',
            targetPace: '85–125 crisp words',
          },
          {
            section: 'Calque & Preposition Proofread',
            marks: 'Quality lock',
            timeBudget: '3 min',
            targetPace: 'Audit verbs & tense',
          },
        ],
        microCheck: {
          questionText:
            'Which English sentence translates "وہ ہر شام لائبریری جایا کرتے تھے اور امتحان کی تیاری کرتے تھے" with zero L1 calques and exact past-habitual tense?',
          options: [
            'They used to visit the library every evening and prepare diligently for their examinations.',
            'They go to library every evening and do hard work to give an exam.',
            'They were going to the library every evening since years and discussed about exams.',
          ],
          correctAnswer:
            'They used to visit the library every evening and prepare diligently for their examinations.',
          examinerExplanation:
            '"Used to visit" captures the Urdu past-habitual ("جایا کرتے تھے"), and "prepare diligently" avoids "do hard work" / "give an exam".',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast literal Urdu-to-English L1 calques against clean natural English collocations.',
        pairs: [
          {
            id: 'ob6-l3-c1',
            label: 'Verb Collocation Repair ("امتحان دینا" & "بحث کرنا")',
            weakBandLabel: 'Literal L1 Calque (6/15)',
            weakScript:
              'Before giving an exam, the students discussed about difficult science chapters.',
            targetBandLabel: 'Idiomatic English (14/15)',
            targetScript:
              'Before sitting their examinations, the students discussed challenging science chapters.',
            examinerAnnotation:
              'Eliminates both "give an exam" and "discuss about" in one crisp sentence.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob6-l3-c2',
            label: 'Past-Habitual Tense Lock ("کرتے تھے")',
            weakBandLabel: 'Present Drift (7/15)',
            weakScript:
              'In the evening they walk to the community hall and borrow history books.',
            targetBandLabel: 'Consistent Past Habitual (14/15)',
            targetScript:
              'Every evening they used to walk to the community hall and borrow history books.',
            examinerAnnotation:
              'Urdu "جایا کرتے تھے" expresses a past routine; shifting into present tense breaks tense lock (EG-OB-10).',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob6-l3-c3',
            label: 'Eliminating Redundant Prepositions ("واپس لوٹنا" / "کمرے میں داخل ہونا")',
            weakBandLabel: 'Redundant Calque (8/15)',
            weakScript:
              'After entering into the reading room, they worked until sunset and returned back home.',
            targetBandLabel: 'Tight Standard English (15/15)',
            targetScript:
              'After entering the reading room, they studied until sunset and returned home.',
            examinerAnnotation:
              'Neither physical "enter" nor "return" takes "into" or "back".',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Spot the idiomatic English translation that locks tense and eliminates Urdu L1 calques.',
        items: [
          {
            id: 'ob6-l3-t1',
            stimulusLine: 'Urdu clause: "طلبہ نے کالج سے فراغت کے بعد بڑی محنت کی۔"',
            questionText: 'Which translation is 100% free of Pakistani L1 calques?',
            options: [
              'After passing out from college, the students did hard struggle.',
              'After graduating from college, the students worked diligently.',
              'After passing out from college, the students did hard work.',
            ],
            correctAnswer:
              'After graduating from college, the students worked diligently.',
            explanation:
              '"Passed out" means fainted in international English, and "do hard work/struggle" is a direct Urdu calque.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob6-l3-t2',
            stimulusLine: 'Urdu clause: "صبح سے بارش ہو رہی تھی۔"',
            questionText: 'Which tense correctly matches "رہی تھی" with a starting time ("صبح سے")?',
            options: [
              'It was raining since morning.',
              'It is raining from morning.',
              'It had been raining since morning.',
            ],
            correctAnswer: 'It had been raining since morning.',
            explanation:
              'Time duration with "since/for" requires the perfect continuous ("had been raining"), not simple past continuous.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob6-l3-t3',
            stimulusLine: 'Urdu clause: "انہوں نے اس موقع سے بھرپور فائدہ اٹھایا۔"',
            questionText: 'Which idiomatic phrasing avoids preposition loss?',
            options: [
              'They made full use of this opportunity.',
              'They availed this opportunity completely.',
              'They took full advantage about this opportunity.',
            ],
            correctAnswer: 'They made full use of this opportunity.',
            explanation:
              '"Avail" requires a reflexive pronoun + "of" ("avail themselves of"); "make full use of" is cleaner and natural.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob6-l3-t4',
            stimulusLine: 'Urdu clause: "میرے خیال میں ہمیں وقت کی قدر کرنی چاہیے۔"',
            questionText: 'Which opener avoids the calque "According to me"?',
            options: [
              'By my thinking, we must do respect of time.',
              'In my view, we ought to value our time.',
              'According to me, we should value time.',
            ],
            correctAnswer: 'In my view, we ought to value our time.',
            explanation:
              '"According to" is used for external sources ("according to the report"), never for "me".',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      boardOralStudio: {
        mode: 'urdu_to_english_translation',
        studioLabel: 'Idiomatic Urdu-to-English Continuous Passage Translation Studio',
        examConditionLabel: 'FBISE / BISE Section C · 5 Semantic Clauses (10) + Idiom & Tense Lock (5) = 15 Marks',
        translationSpec: {
          passageTitle: 'محلے کی پرانی لائبریری اور طلبہ کی محنت (The Neighbourhood Library)',
          urduPassageFull:
            'کئی سال پہلے ہمارے محلے کے طلبہ ہر شام پرانی لائبریری جایا کرتے تھے۔ وہ خاموشی سے مطالعہ گاہ میں داخل ہوتے اور تاریخ و سائنس کی کتابیں مستعار لیتے تھے۔ سالانہ امتحان دینے سے پہلے وہ مشکل ابواب پر آپس میں سنجیدگی سے بحث کرتے تھے۔ اگرچہ وسائل محدود تھے، پھر بھی انہوں نے کبھی ہمت نہیں ہاری اور لگن سے محنت جاری رکھی۔ اسی مستقل مزاجی کی بدولت وہ کالج سے کامیابی سے فارغ التحصیل ہوئے اور مطمئن ہو کر اپنے گھروں کو لوٹتے تھے۔',
          requiredAnchorTense: 'past',
          tenseGuidance:
            'Keep all five clauses anchored in past / past-habitual tense ("used to visit", "entered", "discussed", "graduated", "returned") — never drift into present tense.',
          clauseAnchors: [
            {
              id: 'tr-c1',
              clauseNumber: 1,
              urduClause: 'کئی سال پہلے ہمارے محلے کے طلبہ ہر شام پرانی لائبریری جایا کرتے تھے۔',
              label: 'Clause 1: Years ago, neighbourhood students used to visit the old library every evening',
              keywordGroups: [
                ['library', 'evening'],
                ['students', 'old', 'library'],
                ['used to', 'library'],
              ],
            },
            {
              id: 'tr-c2',
              clauseNumber: 2,
              urduClause: 'وہ خاموشی سے مطالعہ گاہ میں داخل ہوتے اور تاریخ و سائنس کی کتابیں مستعار لیتے تھے۔',
              label: 'Clause 2: Quietly entered the reading room and borrowed history & science books',
              keywordGroups: [
                ['borrow', 'history', 'science'],
                ['entered', 'reading', 'books'],
                ['quietly', 'books'],
              ],
            },
            {
              id: 'tr-c3',
              clauseNumber: 3,
              urduClause: 'سالانہ امتحان دینے سے پہلے وہ مشکل ابواب پر آپس میں سنجیدگی سے بحث کرتے تھے۔',
              label: 'Clause 3: Before sitting annual exams, seriously discussed difficult chapters (no "give exam" / "discuss about")',
              keywordGroups: [
                ['exam', 'discuss', 'chapter'],
                ['examination', 'difficult', 'chapters'],
                ['annual', 'discussed'],
              ],
            },
            {
              id: 'tr-c4',
              clauseNumber: 4,
              urduClause: 'اگرچہ وسائل محدود تھے، پھر بھی انہوں نے کبھی ہمت نہیں ہاری اور لگن سے محنت جاری رکھی۔',
              label: 'Clause 4: Despite limited resources, never lost courage and worked diligently',
              keywordGroups: [
                ['limited', 'resources'],
                ['courage', 'worked'],
                ['never', 'gave up'],
                ['diligent', 'resources'],
              ],
            },
            {
              id: 'tr-c5',
              clauseNumber: 5,
              urduClause: 'اسی مستقل مزاجی کی بدولت وہ کالج سے کامیابی سے فارغ التحصیل ہوئے اور مطمئن ہو کر اپنے گھروں کو لوٹتے تھے۔',
              label: 'Clause 5: Through perseverance, graduated from college and returned home contented',
              keywordGroups: [
                ['graduat', 'college'],
                ['persever', 'return'],
                ['consistency', 'home'],
                ['returned', 'home'],
              ],
            },
          ],
          modelEnglishTranslation:
            'Many years ago, the students of our neighbourhood used to visit the old library every evening. They entered the reading room quietly and borrowed history and science books. Before sitting their annual examinations, they seriously discussed difficult chapters together. Although resources were limited, they never lost courage and continued to work diligently with dedication. Thanks to this steady perseverance, they successfully graduated from college and returned home contented.',
        },
      },
      timedScriptStudio: {
        taskKind: 'board_precis',
        taskTitle: 'Urdu-to-English Idiomatic Translation Reference',
        examConditionLabel: 'FBISE / BISE Section C Translation',
        targetMinWords: 60,
        targetMaxWords: 130,
        hardWordCeiling: null,
        stimulusTitle: 'Neighbourhood Library Passage',
        stimulusText:
          'Translate the 5-clause Urdu passage into natural English locked in past tense.',
        taskInstruction:
          'Complete the Urdu-to-English translation workbench above.',
        requiredContentAnchors: ['library', 'borrowed', 'discussed', 'graduated'],
        modelResponseTitle: 'Full-Credit Idiomatic Translation',
        modelResponseText:
          'Many years ago, the students of our neighbourhood used to visit the old library every evening. They entered the reading room quietly and borrowed history and science books. Before sitting their annual examinations, they seriously discussed difficult chapters together. Although resources were limited, they never lost courage and continued to work diligently. Thanks to this steady perseverance, they graduated from college successfully and returned home contented.',
        spokenDefenseQuestion:
          'Name two Pakistani Urdu-to-English calques you avoided in your translation and explain the clean English replacement.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l3-r1',
            questionText:
              'Which sentence corrects BOTH "entered into" and "returned back"?',
            options: [
              'She gave an exam and returned back to her house.',
              'She entered the examination hall calmly and returned home after noon.',
              'She entered into the examination hall calmly and returned back home.',
              'She entered in the hall and reverted back home after noon.',
            ],
            correctAnswer:
              'She entered the examination hall calmly and returned home after noon.',
            explanation:
              'Physical "enter" and "return" do not take redundant prepositions ("into", "back").',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob6-l3-r2',
            questionText:
              'How should an Urdu paragraph built around "جایا کرتے تھے / پڑھا کرتے تھے" be anchored in English?',
            options: [
              'In future continuous tense across the opening lines to preserve the rhythmic flow of the original Urdu narrative.',
              'Alternating freely between present and past in every second clause.',
              'In consistent past / past-habitual tense ("used to go", "would study", simple past).',
              'In continuous present tense throughout all five clauses so the historical scene feels vivid and immediate to examiners.',
            ],
            correctAnswer:
              'In consistent past / past-habitual tense ("used to go", "would study", simple past).',
            explanation:
              'Past-habitual Urdu markers demand consistent past-tense English across the paragraph.',
            errorGenomeId: 'EG-OB-10',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB6-L4: IGCSE 0510 Paper 2 Listening: Self-Correction & Attitude Traps
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge IGCSE 0510 Paper 2 Listening tests active tracking — NOT first-keyword grabbing. In almost every dialogue, Speaker A proposes a date, number, or location, and Speaker B (or Speaker A two clauses later) triggers a U-turn self-correction ("Actually, wait — let us shift that to..."). Meanwhile, gap-fill responses exceeding the printed max-word ceiling earn automatic ZERO marks.',
        pakistaniMarkLossTrap:
          'Candidates write down the very first number or day they hear ("Tuesday", "45 panels") and stop listening while the speaker corrects it ("Thursday afternoon", "60 panels"). On gap-fills, candidates write 4–5 word mini-sentences when the paper caps answers at 3 words.',
        aStarShiftRule:
          'Hold every answer in pencil mentally until the speaker finishes their concession or revision ("however", "actually", "instead"), then compress gap-fills to 1–3 exact content words with zero filler articles if needed to stay within the 3-word ceiling.',
        urduSummary:
          'آئی جی سی ایس ای 0510 لسنگ میں بولنے والا عموماً پہلی بات خود درست کرتا ہے۔ پہلا لفظ سنتے ہی جواب نہ لکھیں بلکہ "actually" یا "instead" کے بعد حتمی فیصلہ سنیں، اور خالی جگہ میں تین الفاظ کی حد ہرگز عبور نہ کریں۔',
        timeAllocationRows: [
          {
            section: 'Pre-Audio Question & Word-Limit Scan',
            marks: 'Zero-Error Setup',
            timeBudget: '45 sec',
            targetPace: 'Circle max-word limits',
          },
          {
            section: 'Play 1: U-Turn & Attitude Tracking',
            marks: 'Core Capture',
            timeBudget: '3 min',
            targetPace: 'Log revised details',
          },
          {
            section: 'Play 2: Verify Spelling & <= 3-Word Cap',
            marks: '6/6 Lock',
            timeBudget: '2 min',
            targetPace: 'Trim excess words',
          },
        ],
        microCheck: {
          questionText:
            'In an IGCSE 0510 gap-fill capped at "NO MORE THAN THREE WORDS", what happens if a candidate writes "on the science block roof" (5 words) when the key is "science block roof"?',
          options: [
            'Half a mark is deducted gently for adding an unnecessary preposition, leaving half credit for the accurate core noun.',
            'The examiner awards 0 marks automatically because the response exceeds the strict 3-word ceiling.',
            'The examiner ignores harmless introductory prepositions and still awards full credit whenever the key noun appears anywhere in the line.',
          ],
          correctAnswer:
            'The examiner awards 0 marks automatically because the response exceeds the strict 3-word ceiling.',
          examinerExplanation:
            '0510 mark schemes enforce hard word ceilings strictly — always trim prepositions/articles to stay within 3 words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare distractor-trap grabbing against U-turn tracking and <=3-word gap-fill discipline.',
        pairs: [
          {
            id: 'ob6-l4-c1',
            label: 'Surviving Speaker Self-Correction U-Turns',
            weakBandLabel: 'Distractor Grab (0/1)',
            weakScript:
              'Transcript: "We booked Tuesday morning—oh wait, exams run then, so Thursday afternoon." -> Candidate writes: "Tuesday morning".',
            targetBandLabel: 'Post-Pivot Lock (1/1)',
            targetScript: 'Candidate writes: "Thursday afternoon".',
            examinerAnnotation:
              'Always listen past "wait", "actually", "instead", and "switched to" before locking a factual gap.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-c2',
            label: 'Respecting Strict 3-Word Gap-Fill Ceilings',
            weakBandLabel: 'Over-Limit Phrase (0/1)',
            weakScript:
              'Candidate writes: "the south science block roof" (5 words -> 0 marks).',
            targetBandLabel: 'Compressed <=3 Words (1/1)',
            targetScript: 'Candidate writes: "science block roof" (3 words -> 1 mark).',
            examinerAnnotation:
              'Drop redundant determiners ("the") and adjectives unless required for meaning.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-c3',
            label: 'Tracking Implied Speaker Attitude (Not Surface Words)',
            weakBandLabel: 'Literal Misread (0/1)',
            weakScript:
              'Speaker says: "Sure, the brochure looks glossy, if only the inverters survived summer dust." -> Marked as "Enthusiastic approval".',
            targetBandLabel: 'Attitude Accuracy (1/1)',
            targetScript:
              'Marked as "Skeptical about real-world durability despite attractive marketing".',
            examinerAnnotation:
              'Intonation and "if only..." signal sharp skepticism even when an early adjective sounds positive.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Spot the final verified detail after self-corrections and attitude pivots.',
        items: [
          {
            id: 'ob6-l4-t1',
            stimulusLine:
              'Audio line: "The lab ordered forty-five panels initially, though the grant let us install sixty."',
            questionText: 'How many panels are actually being installed?',
            options: ['45 panels', '105 panels', '60 panels'],
            correctAnswer: '60 panels',
            explanation:
              '"Initially" flags 45 as a superseded plan; "let us install sixty" gives the final count.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-t2',
            stimulusLine:
              'Audio line: "I assumed students would ignore the dashboard, yet seeing live kilowatt savings won them over."',
            questionText: 'What is the speaker’s final attitude toward the student dashboard?',
            options: [
              'Pleasantly surprised by student engagement',
              'Frustrated that nobody checks the numbers',
              'Indifferent to campus energy metrics',
            ],
            correctAnswer: 'Pleasantly surprised by student engagement',
            explanation:
              '"Assumed ... yet ... won them over" marks a reversal from doubt to pleased surprise.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-t3',
            stimulusLine:
              'Gap-fill rule: NO MORE THAN TWO WORDS. Answer detail: "quarterly dust cleaning".',
            questionText: 'Which written answer avoids automatic 0-mark disqualification?',
            options: [
              'the quarterly dust cleaning',
              'dust cleaning',
              'cleaning dust off every panel',
            ],
            correctAnswer: 'dust cleaning',
            explanation:
              'A 2-word cap disqualifies 3+ word responses automatically.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-t4',
            stimulusLine:
              'Tariq: "Auditing bills took ages." Sana: "True, though that spreadsheet saved us from buying oversized batteries."',
            questionText: 'What do both speakers agree on?',
            options: [
              'The school should buy the largest batteries available.',
              'The spreadsheet contained major calculation errors.',
              'Reviewing historical electricity bills was time-consuming.',
            ],
            correctAnswer:
              'Reviewing historical electricity bills was time-consuming.',
            explanation:
              'Sana says "True" directly in response to Tariq’s point about the bills taking ages.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      boardOralStudio: {
        mode: 'igcse_0510_listening',
        studioLabel: 'IGCSE 0510 Multi-Voice Listening Studio (Self-Correction & Max-3-Word Lab)',
        examConditionLabel: '2-Voice Orpheus Audio · 3 Attitude/Agreement MCQs + 3 Strict <=3-Word Gap-Fills',
        listeningSpec: {
          trackTitle: 'Campus Solar Microgrid Pilot — Planning Briefing',
          scenarioIntro:
            'Listen to Tariq (Campus Energy Coordinator) and Sana (Student Council Treasurer) reviewing final arrangements for the school’s solar microgrid pilot. Watch closely for mid-sentence revisions and implied attitudes.',
          turns: [
            {
              id: 't1',
              speaker: 'Tariq',
              roleLabel: 'Energy Coordinator',
              text: 'Thanks for coming early, Sana. We originally planned to install the arrays above the main auditorium, wait — the structural engineer found old skylight leaks there, so we have shifted the entire installation onto the science block roof instead.',
            },
            {
              id: 't2',
              speaker: 'Sana',
              roleLabel: 'Student Treasurer',
              text: 'Good catch — leaks would have wrecked our budget. Last month you mentioned forty-five solar panels, didn’t you? Did the alumni energy grant cover extra capacity?',
            },
            {
              id: 't3',
              speaker: 'Tariq',
              roleLabel: 'Energy Coordinator',
              text: 'It did! Rather than stopping at forty-five, we approved sixty panels in total. The contractor wanted to switch on the system on Tuesday morning, actually our mock exams fill Tuesday, so the official launch is confirmed for Thursday afternoon.',
            },
            {
              id: 't4',
              speaker: 'Sana',
              roleLabel: 'Student Treasurer',
              text: 'Thursday afternoon makes far more sense. Honestly, when the brochure promised zero maintenance, I was pretty skeptical — Lahore dust cuts output fast unless someone handles regular panel rinsing.',
            },
            {
              id: 't5',
              speaker: 'Tariq',
              roleLabel: 'Energy Coordinator',
              text: 'You are completely right to doubt glossy brochures. Checking maintenance costs took ages, yet both of us saw that training the facilities team for weekly water washing solves it cheaply.',
            },
            {
              id: 't6',
              speaker: 'Sana',
              roleLabel: 'Student Treasurer',
              text: 'Agreed — vetting the hidden upkeep costs was tedious, though now I feel cautiously optimistic. Once students see real-time kilowatt savings in the corridor, our physics club can run proper energy audits.',
            },
          ],
          questions: [
            {
              id: 'l0510-q1',
              orderIndex: 1,
              questionType: 'gap_fill',
              trapBadge: 'U-Turn Location Trap · Max 3 Words',
              questionText:
                'Where will the solar panels FINALLY be mounted? (Write NO MORE THAN THREE WORDS)',
              correctAnswer: 'science block roof',
              acceptedGapPatterns: ['science block roof', 'science block'],
              maxWords: 3,
              distractorTrapWords: ['auditorium', 'main auditorium', 'skylight'],
              explanation:
                'Tariq rejects the auditorium due to skylight leaks and confirms the "science block roof".',
            },
            {
              id: 'l0510-q2',
              orderIndex: 2,
              questionType: 'gap_fill',
              trapBadge: 'Number Revision Trap · Max 3 Words',
              questionText:
                'How many solar panels were approved in total after the alumni grant? (NO MORE THAN THREE WORDS)',
              correctAnswer: '60 panels',
              acceptedGapPatterns: ['60 panels', 'sixty panels', '60', 'sixty'],
              maxWords: 3,
              distractorTrapWords: ['45', 'forty-five', 'forty five'],
              explanation:
                '45 panels was last month’s draft; the alumni grant raised the final total to 60 panels.',
            },
            {
              id: 'l0510-q3',
              orderIndex: 3,
              questionType: 'gap_fill',
              trapBadge: 'Schedule Self-Correction · Max 3 Words',
              questionText:
                'When is the official microgrid launch confirmed to take place? (NO MORE THAN THREE WORDS)',
              correctAnswer: 'Thursday afternoon',
              acceptedGapPatterns: ['thursday afternoon', 'thursday'],
              maxWords: 3,
              distractorTrapWords: ['tuesday', 'tuesday morning'],
              explanation:
                'Tuesday morning clashed with mock exams, so Tariq shifts the launch to "Thursday afternoon".',
            },
            {
              id: 'l0510-q4',
              orderIndex: 4,
              questionType: 'mcq',
              trapBadge: 'Speaker Attitude',
              questionText:
                'How did Sana react to the contractor brochure’s claim of "zero maintenance"?',
              options: [
                'She doubted it because local dust reduces solar output without routine rinsing.',
                'She trusted the claim until Tariq cancelled the contract.',
                'She worried that rain would damage the skylights.',
                'She insisted the physics club should wash the roof themselves.',
              ],
              correctAnswer:
                'She doubted it because local dust reduces solar output without routine rinsing.',
              explanation:
                'Sana states she was "pretty skeptical" because dust lowers output without regular rinsing.',
            },
            {
              id: 'l0510-q5',
              orderIndex: 5,
              questionType: 'mcq',
              trapBadge: 'Shared Agreement',
              questionText:
                'What point do Tariq and Sana explicitly agree about during the discussion?',
              options: [
                'The school auditorium roof is stronger than the science block.',
                'Checking and vetting ongoing upkeep costs was time-consuming.',
                'The alumni grant was smaller than expected.',
                'Mock exams should be moved to Thursday afternoon.',
              ],
              correctAnswer:
                'Checking and vetting ongoing upkeep costs was time-consuming.',
              explanation:
                'Tariq says "Checking maintenance costs took ages" and Sana replies "Agreed — vetting the hidden upkeep costs was tedious."',
            },
            {
              id: 'l0510-q6',
              orderIndex: 6,
              questionType: 'mcq',
              trapBadge: 'Final Attitude Shift',
              questionText:
                'What best describes Sana’s overall outlook by the end of the conversation?',
              options: [
                'Convinced the panels should be relocated again.',
                'Anxious that students will ignore the corridor display.',
                'Cautiously optimistic about both savings and student physics audits.',
                'Regretful that the council funded the project.',
              ],
              correctAnswer:
                'Cautiously optimistic about both savings and student physics audits.',
              explanation:
                'Sana concludes that she feels "cautiously optimistic" and excited for physics club energy audits.',
            },
          ],
        },
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: '0510 Listening Tracking Summary',
        examConditionLabel: 'IGCSE 0510 Paper 2 Reference',
        targetMinWords: 50,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Campus Solar Microgrid Pilot',
        stimulusText:
          'Track speaker U-turns, implied attitudes, and strict <=3-word gap-fill answers.',
        taskInstruction:
          'Complete the 6-item multi-voice IGCSE 0510 Listening workbench above.',
        requiredContentAnchors: ['science block', 'sixty', 'thursday'],
        modelResponseTitle: '0510 Listening Verification Notes',
        modelResponseText:
          'The panels moved from the leaking auditorium to the science block roof, capacity expanded from forty-five to sixty panels via the alumni grant, and the launch shifted from Tuesday morning to Thursday afternoon. Both speakers agreed vetting maintenance costs was tedious, leaving Sana cautiously optimistic.',
        spokenDefenseQuestion:
          'Describe the signal words that warned you a speaker was about to revise their first answer.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l4-r1',
            questionText:
              'When an 0510 Listening gap-fill states "NO MORE THAN THREE WORDS", what score does a factually accurate 4-word answer receive?',
            options: [
              'Full marks if the first three words contain the key noun.',
              'Half a mark deducted only on spelling errors.',
              'Full marks when the extra word is "the" or "in".',
              '0 marks automatically — word ceilings are strictly enforced.',
            ],
            correctAnswer:
              '0 marks automatically — word ceilings are strictly enforced.',
            explanation:
              'Never exceed the printed word count on 0510 Listening gap-fills; even extra articles count as words.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob6-l4-r2',
            questionText:
              'Which spoken phrase usually signals an imminent Cambridge 0510 U-turn distractor?',
            options: [
              '"Originally we planned..., wait / actually, let us switch to..."',
              '"Hello and thank you for joining our briefing today."',
              '"First of all, let us welcome our guest."',
              '"Thank you very much for listening to this announcement."',
            ],
            correctAnswer:
              '"Originally we planned..., wait / actually, let us switch to..."',
            explanation:
              'Past-intent verbs ("originally planned") followed by "actually / instead / wait" mark the true revised answer.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB6-L5: IGCSE 0510 / 0500 Oral Endorsement: 2-Min Talk & Examiner Probing
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge IGCSE 0510 (Component 5) and 0500 (Component 4) Oral Endorsement grades candidates from Grade 5 up to Grade 1 (High) across 40 marks (Structure & Development, Vocabulary & Register, Interactive Responsiveness, and Pronunciation/Prosody). Grade 1 (High) requires spontaneous multi-turn conversation — never a memorized speech recited in monotone.',
        pakistaniMarkLossTrap:
          'Candidates start with robotic memorized formulas ("Respected examiner, today my topic is... since time immemorial...") and then freeze into 8-word yes/no answers the moment the examiner asks a follow-up question.',
        aStarShiftRule:
          'Drive every live exchange through the 3-Move Grade 1 High Discourse Engine: (1) Opening Claim (clear personal stance), (2) Concrete Real-World Example or Causal Mechanism, and (3) Nuanced Concession ("Although critics worry..., however...").',
        urduSummary:
          'آئی جی سی ایس ای اورل اینڈورسمنٹ میں رٹی ہوئی تقریر کے بجائے فطری گفتگو کے نمبر ملتے ہیں۔ ہر جواب میں واضح موقف، عملی مثال، اور مخالف نقطہ نظر کا متوازن جواب شامل کریں۔',
        timeAllocationRows: [
          {
            section: 'Warm-Up & 2-Min Topic Card Talk',
            marks: 'Structure & Vocab (/20)',
            timeBudget: '3 min',
            targetPace: 'Natural 130–160 WPM',
          },
          {
            section: 'Live Socratic Examiner Probing (3 Turns)',
            marks: 'Responsiveness & Prosody (/20)',
            timeBudget: '6 min',
            targetPace: '35–75 words / turn',
          },
        ],
        microCheck: {
          questionText:
            'Why do Cambridge oral examiners interrupt a memorized opening like "Respected examiner, since time immemorial technology has..."?',
          options: [
            'Because Cambridge 0510 oral examiners prohibit candidates from discussing digital tools or modern classroom technology on the topic card.',
            'Because the official spoken endorsement mark scheme rewards brief single-sentence answers rather than developed conversational explanations.',
            'Because scripted recitation hides spontaneous interactive responsiveness and caps candidates below Grade 1 (High).',
          ],
          correctAnswer:
            'Because scripted recitation hides spontaneous interactive responsiveness and caps candidates below Grade 1 (High).',
          examinerExplanation:
            'Examiners test real-time interactive reasoning, natural phrasing, and balanced follow-up development.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast memorized robotic openings and under-expanded replies against Grade 1 (High) conversational authority.',
        pairs: [
          {
            id: 'ob6-l5-c1',
            label: 'Opening Stance Without Memorized Clichés',
            weakBandLabel: 'Robotic Script (Grade 3)',
            weakScript:
              'Respected examiner, today my topic is AI tutors. Since time immemorial teachers are great. That is all thank you.',
            targetBandLabel: 'Grade 1 (High) Claim',
            targetScript:
              'In my view, AI tutors work brilliantly as patient practice partners, yet they cannot replace human classroom mentors who notice a student’s quiet hesitation.',
            examinerAnnotation:
              'Immediate natural register, crisp thesis, and conversational cadence.',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-c2',
            label: 'Handling a Probing Follow-Up With a Concrete Example',
            weakBandLabel: 'Under-Expanded Reply (Grade 3)',
            weakScript: 'Yes, AI helps students study faster at home.',
            targetBandLabel: 'Developed Mechanism (Grade 1 High)',
            targetScript:
              'For instance, when an O-Level student struggles with quadratic equations at midnight in Lahore, an AI tutor can walk through five stepped hints patiently without slowing down a thirty-student classroom.',
            examinerAnnotation:
              'Grounds the claim in a concrete local scenario with clear causal reasoning.',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-c3',
            label: 'Nuanced Concession Under Examiner Pushback',
            weakBandLabel: 'Defensive Denial (Grade 2)',
            weakScript: 'No, there are no disadvantages at all, everyone should use AI.',
            targetBandLabel: 'Balanced Concession (Grade 1 High)',
            targetScript:
              'Admittedly, critics rightly warn that over-reliance on automated answers can weaken independent struggle; however, pairing AI drills with weekly human oral checks solves that risk.',
            examinerAnnotation:
              'Acknowledges the limitation maturely and proposes a realistic guardrail.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Choose the conversational response that unlocks Grade 1 (High) responsiveness.',
        items: [
          {
            id: 'ob6-l5-t1',
            stimulusLine:
              'Examiner probe: "Do you worry that AI tools might make teenagers lazy writers?"',
            questionText: 'Which reply unlocks the Nuanced Concession move?',
            options: [
              'Admittedly, copying whole essays weakens thinking; however, using AI purely to critique our own drafts builds sharper editing habits.',
              'No, secondary students are never lazy with homework because every ambitious learner already prefers writing long practice drafts entirely by hand.',
              'Respected examiner, artificial intelligence is truly a remarkable blessing of modern science and every coin naturally carries two opposite sides in life.',
            ],
            correctAnswer:
              'Admittedly, copying whole essays weakens thinking; however, using AI purely to critique our own drafts builds sharper editing habits.',
            explanation:
              'Concedes the real risk ("copying weakens thinking") before pivoting cleanly with "however".',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-t2',
            stimulusLine: 'Examiner probe: "Can you give an example from your own school?"',
            questionText: 'Which turn earns full Interactive Development credit?',
            options: [
              'That is all I wish to mention on this sub-topic right now, thank you very much for asking such an interesting question today.',
              'For example, in our science revision club, shy students practice speaking explanations privately before presenting to the full class, which noticeably raises participation.',
              'Yes, almost every secondary student in my neighbourhood carries a smartphone at home and watches short educational clips whenever board examinations approach in spring.',
            ],
            correctAnswer:
              'For example, in our science revision club, shy students practice speaking explanations privately before presenting to the full class, which noticeably raises participation.',
            explanation:
              'Specific, concrete, multi-clause development linked directly to a clear cause-effect payoff.',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-t3',
            stimulusLine: 'Spoken prosody check during a 2-minute topic talk.',
            questionText: 'What speaking habit protects your Pronunciation & Prosody mark?',
            options: [
              'Delivering rehearsed notes rapidly at 220 words per minute without stopping to breathe so you sound effortlessly fluent.',
              'Reading down quietly from a handwritten bulleted sheet word for word to guarantee zero grammatical slips during probing.',
              'Varied pacing with natural pauses at clause boundaries instead of rushing a memorized paragraph.',
            ],
            correctAnswer:
              'Varied pacing with natural pauses at clause boundaries instead of rushing a memorized paragraph.',
            explanation:
              'Natural phrasing and stress variation prevent monotone teleprompter flags.',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-t4',
            stimulusLine: 'Spoken register check during examiner discussion.',
            questionText: 'Which phrasing avoids a Pakistani spoken L1 calque?',
            options: [
              'In my view, teachers help students cope with examination pressure.',
              'According to me, teachers help students cope up with giving an exam.',
              'Myself believes we should discuss about AI tutors.',
            ],
            correctAnswer:
              'In my view, teachers help students cope with examination pressure.',
            explanation:
              'Avoids "according to me", "cope up with", and "giving an exam" cleanly.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      boardOralStudio: {
        mode: 'oral_endorsement_and_coop_viva',
        studioLabel: 'IGCSE 0510 / 0500 Live Oral Endorsement & Examiner Probing Studio',
        examConditionLabel: 'Grade 1 (High) 40-Mark Rubric · Live Adaptive Examiner + Whisper Prosody',
        oralSpec: {
          topicId: 'ob6-l5-ai-tutors-mentors',
          topicTitle: 'AI Tutors vs. Human Classroom Mentorship',
          candidateCardCue:
            'Discuss whether AI study tutors can ever replace human classroom teachers for secondary students. Deliver a clear opening stance, support it with a concrete school example, and handle the examiner’s counter-arguments calmly.',
          talkingPoints: [
            'Where adaptive AI drills genuinely help students outside school hours',
            'Human mentorship qualities (empathy, accountability, body-language reading) software misses',
            'Risks of passive over-reliance or copy-paste shortcuts before exams',
            'A balanced classroom model combining both strengths effectively',
          ],
          openingExaminerQuestion:
            'Welcome! Today we are exploring AI tutors and human mentorship. To start us off, what is your core stance: should secondary schools treat AI tutors as replacements for teachers, or strictly as support tools?',
          supportsCoopLab: false,
          modelGrade1HighResponse:
            'In my view, AI tutors should serve strictly as structured support tools rather than replacements for human mentors. For example, when students in large Pakistani classrooms struggle with algebraic proofs or grammar drills late at night, adaptive software offers patient stepped feedback that a single teacher with forty learners cannot provide individually after hours. Consequently, struggling learners build confidence before the next morning’s lesson. Admittedly, critics rightly point out that unrestricted AI tools tempt students into copying essays passively, which erodes genuine analytical independence. However, when schools pair guided AI practice with human classroom discussion and unscripted oral checks, learners capture the speed of technology without losing empathy, ethical guidance, or personal accountability.',
        },
      },
      timedScriptStudio: {
        taskKind: 'oral_endorsement',
        taskTitle: 'Oral Endorsement Spoken Defense Reference',
        examConditionLabel: 'IGCSE 0510/0500 Component 5',
        targetMinWords: 80,
        targetMaxWords: 180,
        hardWordCeiling: null,
        stimulusTitle: 'AI Tutors vs. Human Classroom Mentorship',
        stimulusText:
          'Complete at least 2–3 spoken or typed examiner exchanges covering Opening Claim, Concrete Example, and Nuanced Concession.',
        taskInstruction:
          'Use the Live Examiner Probing studio above to complete your oral endorsement audit.',
        requiredContentAnchors: ['in my view', 'for example', 'however'],
        modelResponseTitle: 'Grade 1 (High) Model Exchange Summary',
        modelResponseText:
          'In my view, AI tutors should serve strictly as support tools rather than replacements for human classroom mentors. For example, adaptive drills help students revise tricky steps late at night, leading to greater confidence in class. Admittedly, critics warn about passive copying; however, combining guided digital feedback with human classroom discussion preserves genuine independent thinking.',
        spokenDefenseQuestion:
          'Deliver your final 30-second synthesis explaining the best balance between AI practice tools and human mentorship.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l5-r1',
            questionText:
              'Which 3-move progression unlocks Grade 1 (High) in live IGCSE Oral Endorsement probing?',
            options: [
              'Reading a written essay aloud without looking up at the examiner.',
              'Speaking as quickly as possible while avoiding any counter-arguments.',
              'Clear Opening Claim -> Concrete Real-World Example -> Nuanced Concession & Counter-Balance.',
              'Memorized Opening Formula -> Short Yes/No Replies -> "That is all thank you."',
            ],
            correctAnswer:
              'Clear Opening Claim -> Concrete Real-World Example -> Nuanced Concession & Counter-Balance.',
            explanation:
              'Spontaneous development across claim, example, and balanced concession differentiates Grade 1 (High).',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l5-r2',
            questionText:
              'Why is a 10-word reply like "Yes, teachers are better because they care about students" penalized in Part 2 probing?',
            options: [
              'Because stating a clear personal viewpoint directly is penalized on the official IGCSE Oral Endorsement mark scheme.',
              'Because referring to classroom educators simply as "teachers" sounds overly informal during an academic speaking viva.',
              'Because replies must always disagree with the examiner.',
              'It leaves the claim under-expanded without specific examples, causal depth, or lexical variety.',
            ],
            correctAnswer:
              'It leaves the claim under-expanded without specific examples, causal depth, or lexical variety.',
            explanation:
              'Aim for 35–75 thoughtful words per probing turn so your vocabulary and reasoning shine.',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB6-L6: 2-Up Classmate Oral Viva & Spoken Essay Defense Lab
   * ======================================================================== */
  {
    slot: OB6_LESSON_SLOTS[5]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Students who rehearse defending their Paper 2 Directed Writing arguments aloud in a 2-person peer viva (Candidate vs. Peer Examiner) score dramatically higher in both IGCSE Oral Endorsement AND Cambridge 1123 Paper 2 Evaluation (R3) — because answering live counter-questions immediately exposes weak logic before exam day.',
        pakistaniMarkLossTrap:
          'In school labs, pairs either read off the same sheet silently or accept vague one-sided claims ("Banning plastic solves pollution") without pressing their classmate on enforcement cost, small-shopkeepers, or realistic alternatives.',
        aStarShiftRule:
          'Switch cleanly between Same-PC 2-Student Viva and 2-Laptop Live Pair Code rooms: while Student A defends their policy stance across Claim -> Example -> Concession, Student B checks the 4-point Cambridge Peer Rubric and presses on one overlooked real-world trade-off.',
        urduSummary:
          'ہم جماعت کے ساتھ دو طرفہ وائیوا مشق میں محض ایک طرفہ دعوے نہ کریں۔ جب ساتھی طالب علم مخالف سوال اٹھائے تو پرسکون رہ کر ٹھوس مثال اور عملی توازن کے ساتھ اپنے موقف کا دفاع کریں۔',
        timeAllocationRows: [
          {
            section: 'Candidate Opening Defense (90–120s)',
            marks: 'Structure & Vocab (/20)',
            timeBudget: '2 min',
            targetPace: 'Claim + concrete case',
          },
          {
            section: 'Peer / AI Counter-Probing (2–3 Turns)',
            marks: 'Responsiveness (/10)',
            timeBudget: '4 min',
            targetPace: 'Concede + pivot',
          },
          {
            section: '4-Point Peer Rubric Audit & Role Swap',
            marks: 'Prosody & Rigor (/10)',
            timeBudget: '2 min',
            targetPace: 'Swap Candidate/Examiner',
          },
        ],
        microCheck: {
          questionText:
            'In a 2-Up Classmate Oral Viva, what is the Peer Examiner’s highest-value intervention after the Candidate makes a bold policy claim?',
          options: [
            'Press politely on one overlooked practical trade-off or affected group so the Candidate must demonstrate nuanced concession.',
            'Remain completely silent throughout the conversation and award 40/40 automatically regardless of response depth or register control.',
            'Interrupt the Candidate every three seconds mid-sentence to correct minor regional pronunciation patterns and single-word article slips.',
          ],
          correctAnswer:
            'Press politely on one overlooked practical trade-off or affected group so the Candidate must demonstrate nuanced concession.',
          examinerExplanation:
            'Constructive counter-probing trains both IGCSE Oral responsiveness and Cambridge Paper 2 R3 evaluative maturity.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast one-sided slogans against balanced spoken essay defenses under live peer questioning.',
        pairs: [
          {
            id: 'ob6-l6-c1',
            label: 'Defending a Civic Policy Beyond Slogans',
            weakBandLabel: 'One-Sided Slogan (Grade 3)',
            weakScript:
              'Cities should immediately ban all plastic bags tomorrow and punish everyone.',
            targetBandLabel: 'Nuanced Policy Defense (Grade 1 High)',
            targetScript:
              'In my view, municipalities should phase out single-use carrier bags over twelve months while subsidizing reusable cloth alternatives for neighbourhood grocery vendors.',
            examinerAnnotation:
              'Replaces absolute slogans with phased, practical civic reasoning.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob6-l6-c2',
            label: 'Responding to Economic Pushback Calmly',
            weakBandLabel: 'Dismissive Pushback (Grade 2)',
            weakScript: 'Shopkeepers should just buy expensive bags, it is not my problem.',
            targetBandLabel: 'Stakeholder Concession (Grade 1 High)',
            targetScript:
              'Admittedly, sudden bans squeeze small street vendors on thin margins; however, bulk municipal distribution of washable tote bags and a modest two-rupee levy ease that transition smoothly.',
            examinerAnnotation:
              'Acknowledges small-business costs empathetically before defending the solution.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob6-l6-c3',
            label: 'Sustaining Multi-Clause Spoken Flow Under Pressure',
            weakBandLabel: 'Fragmented Freeze (Grade 3)',
            weakScript: 'Uh, evening tuition is bad. Students are tired. Yes.',
            targetBandLabel: 'Fluent Causal Expansion (Grade 1 High)',
            targetScript:
              'Specifically, when ninth-graders spend four extra hours in crowded evening academies after a full school day, sleep deprivation erodes retention and turns learning into rote cramming rather than genuine comprehension.',
            examinerAnnotation:
              'Links cause ("four extra hours") directly to cognitive consequence ("sleep deprivation erodes retention").',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Select the highest-band spoken defense move during a 2-Up Oral Viva.',
        items: [
          {
            id: 'ob6-l6-t1',
            stimulusLine:
              'Peer Examiner asks: "If cities restrict late-night tuition academies, what happens to students whose parents cannot help with homework?"',
            questionText: 'Which defense earns Grade 1 (High) + Band 5 R3 evaluation?',
            options: [
              'Private evening tuition academies are completely useless for every secondary candidate across Pakistan and should simply be closed overnight without offering schools any alternative revision support.',
              'That is a fair concern; although some households rely on outside support, funding structured afternoon help-desks inside public schools delivers equitable coaching without exhausting late-night commutes.',
              'Working parents should simply review every single secondary science and mathematics syllabus chapter with their teenagers at the dining table each evening rather than paying external coaching centres.',
            ],
            correctAnswer:
              'That is a fair concern; although some households rely on outside support, funding structured afternoon help-desks inside public schools delivers equitable coaching without exhausting late-night commutes.',
            explanation:
              'Validates the peer’s objection directly and answers it with a realistic alternative.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob6-l6-t2',
            stimulusLine: 'Peer Rubric Audit during a 2-Laptop Co-Op session.',
            questionText: 'Which signal tells the Peer Examiner the Candidate has NOT unlocked Move 2 yet?',
            options: [
              'The Candidate uses a clear signpost like "For instance, in Karachi markets..."',
              'The Candidate concedes a drawback before offering a solution.',
              'The Candidate repeats abstract opinions without giving a concrete city, school, or cause-effect illustration.',
            ],
            correctAnswer:
              'The Candidate repeats abstract opinions without giving a concrete city, school, or cause-effect illustration.',
            explanation:
              'Move 2 requires a tangible example or causal chain, not abstract repetition.',
            errorGenomeId: 'EG-OB-12',
          },
          {
            id: 'ob6-l6-t3',
            stimulusLine: 'Candidate opening during a Spoken Essay Defense.',
            questionText: 'Which transition naturally links an oral argument to a Paper 2 Directed Speech?',
            options: [
              'While rapid bans sound decisive on paper, lasting civic habits grow faster when convenience and accountability move together.',
              'Respected examiner, today my chosen speaking topic is single-use plastic shopping bags which have harmed nature since time immemorial across the entire world.',
              'I strongly agree with every single sentence printed in Article 1 because its environmental recommendations are completely right and need zero further debate.',
            ],
            correctAnswer:
              'While rapid bans sound decisive on paper, lasting civic habits grow faster when convenience and accountability move together.',
            explanation:
              'Measured evaluative syntax earns top marks in both IGCSE Oral and Cambridge 1123 Paper 2.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob6-l6-t4',
            stimulusLine: 'Managing awkward silence during a live viva.',
            questionText: 'What is the calmest way to buy 2 seconds of thinking time under tough questioning?',
            options: [
              'Pivot abruptly away from the examiner’s follow-up question to recite an unrelated pre-memorized paragraph about modern student discipline.',
              'Acknowledge the angle briefly ("That raises a crucial trade-off regarding cost...") before presenting your balanced answer.',
              'Stop speaking abruptly for fifteen full seconds and stare quietly down at the desk until the examiner switches to an easier prompt.',
            ],
            correctAnswer:
              'Acknowledge the angle briefly ("That raises a crucial trade-off regarding cost...") before presenting your balanced answer.',
            explanation:
              'Reflective framing signals poised interactive control while giving your brain time to structure Move 3.',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
      boardOralStudio: {
        mode: 'oral_endorsement_and_coop_viva',
        studioLabel: '2-Up Classmate Oral Viva & Spoken Essay Defense Lab',
        examConditionLabel: 'AI Examiner | Same-PC 2-Student Viva | 2-Laptop Live Pair Code Room',
        oralSpec: {
          topicId: 'ob6-l6-civic-plastic-tuition-viva',
          topicTitle: 'Phasing Out Single-Use Plastics & Mandatory Evening Tuition',
          candidateCardCue:
            'Defend a practical city policy on either phasing out single-use plastic bags or curbing mandatory late-evening tuition academies. Rehearse with the AI Examiner, a classmate beside you on the same PC, or a partner on a second laptop via Live Pair Code.',
          talkingPoints: [
            'Clear policy stance (phased regulation vs. abrupt overnight bans)',
            'One concrete local example from markets, drains, or school exam culture',
            'Honest stakeholder concession (small vendors or working parents)',
            'Practical funding or enforcement mechanism that keeps the policy realistic',
          ],
          openingExaminerQuestion:
            'Let us begin your spoken essay defense. Should Pakistani cities enforce an immediate ban on single-use plastics — or cap late-night tuition academies — and what concrete local reality shapes your stance?',
          supportsCoopLab: true,
          peerRubricChecklist: [
            'Clear opening thesis stated naturally without robotic memorized formulas',
            'At least one concrete Pakistani school, market, or civic example with cause-effect logic',
            'Direct concession to an opposing stakeholder ("Although vendors/parents worry..., however...")',
            'Steady conversational pacing with varied intonation and zero L1 calques',
          ],
          modelGrade1HighResponse:
            'My core argument is that Pakistani cities should phase out thin single-use plastic bags over a structured twelve-month schedule rather than relying on abrupt, unenforced bans. Specifically, during monsoon downpours across Lahore and Karachi, discarded carrier bags clog neighbourhood storm drains within hours, turning routine rainfall into costly street flooding that disrupts schools and small businesses alike. Admittedly, critics and local shopkeepers rightly point out that affordable alternatives are scarce and sudden fines hurt families living on tight daily margins. However, pairing a modest retail levy on disposable bags with subsidized washable cotton sacks at wholesale markets changes everyday habits sustainably while protecting low-income vendors.',
        },
      },
      timedScriptStudio: {
        taskKind: 'oral_endorsement',
        taskTitle: '2-Up Viva Spoken Essay Defense Reference',
        examConditionLabel: 'IGCSE Oral + 1123 R3 Spoken Defense',
        targetMinWords: 85,
        targetMaxWords: 185,
        hardWordCeiling: null,
        stimulusTitle: 'Civic Policy Spoken Defense',
        stimulusText:
          'Defend your policy stance across 2–3 interactive probing turns with Claim, Local Example, and Stakeholder Concession.',
        taskInstruction:
          'Complete the 2-Up Oral Viva & Live Pair Code studio above.',
        requiredContentAnchors: ['argument', 'example', 'however'],
        modelResponseTitle: 'Grade 1 (High) Policy Defense Model',
        modelResponseText:
          'My core argument is that cities should phase out single-use plastic bags over twelve months instead of announcing abrupt, unenforced bans. Specifically, during monsoon storms, discarded bags clog neighbourhood drains and disrupt schools and shops. Admittedly, small vendors worry about replacement costs; however, pairing a small levy with subsidized washable cloth bags protects margins while shifting civic habits.',
        spokenDefenseQuestion:
          'Summarize your counter-response to the toughest stakeholder objection your partner raised.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob6-l6-r1',
            questionText:
              'Why does rehearsing a Spoken Essay Defense directly strengthen Cambridge 1123 Paper 2 Directed Writing?',
            options: [
              'Because viva sessions remove the need for paragraphing in written exams.',
              'Live counter-probing forces you to test opposing stakeholder flaws and build balanced R3 concessions.',
              'Because Paper 2 is graded purely on speaking speed.',
              'Because spoken defenses allow copying stimulus passages verbatim.',
            ],
            correctAnswer:
              'Live counter-probing forces you to test opposing stakeholder flaws and build balanced R3 concessions.',
            explanation:
              'Oral counter-questioning directly trains Band 5 R3 evaluative reasoning and counter-argument control.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob6-l6-r2',
            questionText:
              'Which peer-viva habit should a Candidate eliminate before an official IGCSE Oral Endorsement?',
            options: [
              'Acknowledging a genuine stakeholder drawback politely before proposing a workable safeguard that addresses the underlying concern.',
              'Maintaining steady conversational pacing with natural pauses.',
              'Opening with "Respected examiner, today my topic is..." and giving single-clause replies to follow-ups.',
              'Illustrating each abstract argument with concrete local examples drawn from everyday school or neighbourhood civic life.',
            ],
            correctAnswer:
              'Opening with "Respected examiner, today my topic is..." and giving single-clause replies to follow-ups.',
            explanation:
              'Robotic formulas and under-expanded answers trigger EG-OB-12 and block Grade 1 (High).',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
    },
  },
];
