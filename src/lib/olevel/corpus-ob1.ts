import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB1 Orientation Corpus — 5 deep, exam-authentic 5-Stage lessons
 * covering Cambridge O-Level 1123, IGCSE 0500/0510, and FBISE/BISE SLO exams.
 */

export const OB1_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob1-l1',
    moduleId: 'ob1',
    moduleCode: 'OB1',
    orderIndex: 1,
    title: '1123, IGCSE & Board Mark-Scheme Physics & Timing',
    summary:
      'Master official paper weights, marks-per-minute pacing, descriptive vs. narrative boundaries, and consistent tense + oral expansion.',
    deliveryWave: 1,
    estimatedTotalMin: 28,
    targetAos: [
      'W1_articulate_experience',
      'W5_spag_accuracy',
      'SL_oral_endorsement',
    ],
    errorGenomeFocus: ['EG-OB-04', 'EG-OB-10', 'EG-OB-12'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [
      {
        coreUnitId: 'u6',
        coreLessonId: 'u6-l1',
        coreUnitNumber: 15,
        coreLessonTitle: 'Structuring a 3-Minute Talk',
        prerequisiteSkillLabel: 'Timed Structure & Stance',
      },
      {
        coreUnitId: 'u8',
        coreLessonId: 'u8-l1',
        coreUnitNumber: 20,
        coreLessonTitle: 'Natural Everyday Expressions in Conversation',
        prerequisiteSkillLabel: 'Natural Spoken Delivery',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'ob1-l2',
    moduleId: 'ob1',
    moduleCode: 'OB1',
    orderIndex: 2,
    title: 'Explicit vs. Implicit Inference & Own-Words Paraphrase Lock',
    summary:
      'Eliminate 5-word verbatim lifting and 1-mark point bundling across Cambridge Paper 1 Q1, IGCSE 0500, and FBISE unseen passages.',
    deliveryWave: 1,
    estimatedTotalMin: 30,
    targetAos: ['R1_explicit', 'R2_implicit_attitude'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-09'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l1',
        coreUnitNumber: 19,
        coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
        prerequisiteSkillLabel: 'Claim & Evidence Separation',
      },
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l2',
        coreUnitNumber: 19,
        coreLessonTitle: 'Paraphrasing Accurately in Your Own Words',
        prerequisiteSkillLabel: 'Fresh-Syntax Paraphrasing',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'ob1-l3',
    moduleId: 'ob1',
    moduleCode: 'OB1',
    orderIndex: 3,
    title: 'Writer’s Effects 3-Step Zoom: Meaning -> Connotation -> Impact',
    summary:
      'Upgrade generic feature-spotting and memorized academy clichés into Level 5 word-level connotation and reader-effect analysis.',
    deliveryWave: 1,
    estimatedTotalMin: 30,
    targetAos: ['R4_writers_effects', 'W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-03', 'EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'pak_fbise_bise'],
    coreUnitBridges: [
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l1',
        coreUnitNumber: 19,
        coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
        prerequisiteSkillLabel: 'Word-Choice Precision',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'ob1-l4',
    moduleId: 'ob1',
    moduleCode: 'OB1',
    orderIndex: 4,
    title: '150-Word Continuous Summary & FBISE 1/3 Précis Compression',
    summary:
      'Pack 10 distinct Text B points into <=150 words of seamless own-words prose (and master 1/3 FBISE/BISE précis with title & zero opinions).',
    deliveryWave: 1,
    estimatedTotalMin: 32,
    targetAos: [
      'R5_summary_selection',
      'W2_organize_structure',
      'BOARD_slo_precis_translation',
    ],
    errorGenomeFocus: ['EG-OB-02', 'EG-OB-11'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [
      {
        coreUnitId: 'u7',
        coreLessonId: 'u7-l4',
        coreUnitNumber: 19,
        coreLessonTitle: 'Writing Concise Objective Summaries',
        prerequisiteSkillLabel: 'Objective Compression',
      },
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l4',
        coreUnitNumber: 14,
        coreLessonTitle: 'Summarizing Local Solutions & Writing Action Plans',
        prerequisiteSkillLabel: 'Cohesive Synthesis',
      },
    ],
    contentStatus: 'authored',
  },
  {
    id: 'ob1-l5',
    moduleId: 'ob1',
    moduleCode: 'OB1',
    orderIndex: 5,
    title: 'Directed Writing Register Shift & Colonial-Calque Unlearning',
    summary:
      'Master audience-adapted persuasive stance while eliminating "I beg to state", "cope up with", "give an exam", and W5 comma splices.',
    deliveryWave: 1,
    estimatedTotalMin: 32,
    targetAos: ['R3_analyze_evaluate', 'W4_register_audience', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-07', 'EG-OB-08'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l2',
        coreUnitNumber: 14,
        coreLessonTitle: 'Writing a Clear Formal Email',
        prerequisiteSkillLabel: 'Modern Formal Register',
      },
      {
        coreUnitId: 'u5',
        coreLessonId: 'u5-l5',
        coreUnitNumber: 14,
        coreLessonTitle:
          'Diplomatic Register: Turning Campus Complaints Into Formal Proposals',
        prerequisiteSkillLabel: 'Persuasive Audience Tone',
      },
    ],
    contentStatus: 'authored',
  },
];

export const OB1_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB1-L1: Syllabus Architecture, Mark-Scheme Physics & Timing
   * ======================================================================== */
  {
    slot: OB1_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Strong Pakistani candidates rarely lose an A* from weak English grammar alone; they lose 12–18 marks from spending 80 minutes on Paper 1 Section A, turning Descriptive titles into action stories, or misunderstanding 0510 weighted marks (105 R&W + 45 Listening = 150, with 0% Speaking weight).',
        pakistaniMarkLossTrap:
          'Treating every exam paper as a long essay marathon — drifting from atmospheric description into a "First I woke up... suddenly a thief came" plot while sliding from past tense into present tense.',
        aStarShiftRule:
          'Budget strictly ~2 minutes per mark, hold Descriptive essays inside 4 sensory camera zones with zero plot melodrama, lock one anchor tense, and expand oral endorsement answers across Stance -> Example -> Balance.',
        urduSummary:
          'A* گریڈ صرف لمبے مضامین سے نہیں بلکہ مارک اسکیم کے عین مطابق وقت کی تقسیم، درست ٹینس اور Descriptive تحریر کو کہانی (plot) بننے سے روکنے سے ملتا ہے۔',
        timeAllocationRows: [
          {
            section: '1123 P1 Section A (Q1 16m + Q2 9m)',
            marks: '25 / 50',
            timeBudget: '55 min',
            targetPace: '~2.0m / mark + 5m skim',
          },
          {
            section: '1123 P1 Section B (Q3a 20m + Q3b 5m)',
            marks: '25 / 50',
            timeBudget: '60 min',
            targetPace: '45m Q3a (<=150w) · 15m Q3b',
          },
          {
            section: '1123 P2 Directed Writing (250–350w)',
            marks: '25 / 50',
            timeBudget: '58 min',
            targetPace: '12m annotate · 40m write · 6m edit',
          },
          {
            section: '1123 P2 Composition (350–450w)',
            marks: '25 / 50',
            timeBudget: '60 min',
            targetPace: '8m sensory/arc plan · 46m write · 6m proof',
          },
        ],
        microCheck: {
          questionText:
            'In Cambridge IGCSE ESL (0510), a candidate scores 54/60 on Paper 1 (R&W), 32/40 on Paper 2 (Listening), and 38/40 on Paper 3 (Speaking). How does Cambridge compute their official 150-mark overall grade total?',
          options: [
            '(54 x 1.75) + (32 x 1.125) = 94.5 + 36 = 130.5 -> 131/150; Speaking is endorsed separately (Grade 1 High) with 0 weight in the written grade.',
            '54 + 32 + 38 = 124/140 combined across all three papers, then converted directly into a percentage scale so oral fluency offsets minor Paper 2 listening slips.',
            'Paper 1 and Paper 2 are weighted equally at 50% each out of 100 marks while strong Paper 3 Speaking scores contribute up to 10 discretionary bonus marks.',
          ],
          correctAnswer:
            '(54 x 1.75) + (32 x 1.125) = 94.5 + 36 = 130.5 -> 131/150; Speaking is endorsed separately (Grade 1 High) with 0 weight in the written grade.',
          examinerExplanation:
            'Cambridge 0510 scales Paper 1 by 1.75 (max 105) and Paper 2 by 1.125 (max 45) for a 150-mark total (.5 rounds up), while Paper 3 Speaking is separately endorsed.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare how a Band 3 candidate loses marks through plot drift, tense jumps, and under-developed oral replies versus an A* script.',
        pairs: [
          {
            id: 'ob1-l1-p1',
            label: 'Descriptive Opening (Atmosphere vs. Plot Drift)',
            weakBandLabel: 'Grade C/D (Plot Drift)',
            weakScript:
              'First I woke up early and then we drove to the old spice bazaar. Suddenly a thief snatched a woman’s bag and everyone ran after him down the street.',
            targetBandLabel: 'Grade A* (Sensory Camera)',
            targetScript:
              'Before noon, turmeric dust hung gold in the narrow shafts of light above the spice stalls. Brass scales clinked beneath awnings stiff with heat while crushed cardamom cut cleanly through the petrol haze.',
            examinerAnnotation:
              'Holds a static sensory frame (sight, sound, scent) instead of hijacking a Descriptive title with a crime storyline.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob1-l1-p2',
            label: 'Narrative Tense Lock',
            weakBandLabel: 'Grade C/D (Tense Jump)',
            weakScript:
              'Tariq stepped onto the wet platform and looked at the departure board. Suddenly he hears the whistle and runs toward carriage four while rain pours down.',
            targetBandLabel: 'Grade A* (Anchored Past Tense)',
            targetScript:
              'Tariq stepped onto the wet platform and scanned the departure board. A sharp whistle cut through the steam; gripping his satchel, he sprinted toward carriage four as rain hammered the awning.',
            examinerAnnotation:
              'Every finite verb ("stepped", "scanned", "cut", "sprinted", "hammered") stays anchored in controlled past tense.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob1-l1-p3',
            label: 'IGCSE Oral Endorsement Expansion',
            weakBandLabel: 'Grade 4 Oral (Single Clause)',
            weakScript:
              'Yes, school uniforms are good because everyone looks the same and it saves time.',
            targetBandLabel: 'Grade 1 High Oral (Stance -> Example -> Nuance)',
            targetScript:
              'Overall, uniforms reduce visible income pressure in classrooms, especially during teenage years when branded clothing sparks distraction. That said, schools should allow breathable cotton options in May and June so comfort does not hurt exam concentration.',
            examinerAnnotation:
              'Natural multi-clause development pairing stance, concrete Pakistani school context, and balanced nuance.',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Diagnose 4 classic syllabus and composition traps before entering the Timed Script Studio.',
        items: [
          {
            id: 'ob1-l1-t1',
            stimulusLine:
              'Paper 2 Title: "Describe a quiet public library during exam week."',
            questionText:
              'Which planning skeleton protects Band 5 W1/W2 marks?',
            options: [
              'A gripping chronological mystery in which a worried student discovers a coded envelope hidden inside an encyclopedia, chases a suspicious visitor down the stairwell, and resolves the secret before closing bell.',
              '4 spatial zones: doorway hushed air -> rhythmic page turns & pen scratches -> desk lamps casting pools on worn tables -> dusk rain tapping the high panes.',
              'A structured persuasive argument weighing how traditional printed reference rooms cultivate deeper academic stamina than short-form revision clips watched on handheld smartphones at home.',
            ],
            correctAnswer:
              '4 spatial zones: doorway hushed air -> rhythmic page turns & pen scratches -> desk lamps casting pools on worn tables -> dusk rain tapping the high panes.',
            explanation:
              'Spatial zooming sustains pure descriptive atmosphere without narrative plot drift.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob1-l1-t2',
            stimulusLine:
              'FBISE / BISE 100-Mark SLO Paper: Section A (20m), Section B (40m), Section C (40m) in 180 minutes.',
            questionText:
              'Which time split prevents rushing Section C (Essay + Translation)?',
            options: [
              'Spend 110m crafting exhaustive Section B stanza paraphrases and comprehension notes, leaving roughly 30m at the close for Section C composition.',
              'Write the high-mark Section C essay and Urdu translation first over 120m, then rush through Section A objective MCQs in the closing 5m.',
              'Spend 25m on Section A, 75m on Section B, and 80m on Section C (including 8m proofreading).',
            ],
            correctAnswer:
              'Spend 25m on Section A, 75m on Section B, and 80m on Section C (including 8m proofreading).',
            explanation:
              'Proportional mark-to-minute budgeting leaves dedicated proofreading time for tense and spelling accuracy.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob1-l1-t3',
            stimulusLine:
              'Candidate line: "She opened the rusty gate, stepped inside the courtyard, and notices a lantern flickering by the well."',
            questionText:
              'Which single verb breaks W5 grammatical consistency?',
            options: [
              '"opened" should be revised to "opens" so every clause in the sentence reads in dramatic present tense',
              '"notices" shifts erratically into present tense and must be "noticed"',
              '"flickering" is a present participle modifier and cannot grammatically follow the concrete noun "lantern"',
            ],
            correctAnswer:
              '"notices" shifts erratically into present tense and must be "noticed"',
            explanation:
              'Matching "opened" and "stepped" with "noticed" restores consistent past-tense control.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob1-l1-t4',
            stimulusLine:
              'IGCSE Examiner follow-up: "Should teenagers work part-time during school holidays?"',
            questionText:
              'Which response pattern earns Grade 1 High oral endorsement?',
            options: [
              'Recite a polished 200-word pre-memorized monologue on "Youth Empowerment in the Age of Globalization" continuously without pausing for examiner follow-up prompts or personal examples.',
              'Answer succinctly "No, because board examinations are our primary duty right now" and wait quietly for the examiner to introduce an easier conversational topic.',
              'Give a direct stance, cite a concrete skill gained (budgeting or customer communication), and note one boundary (protecting mock-exam revision hours).',
            ],
            correctAnswer:
              'Give a direct stance, cite a concrete skill gained (budgeting or customer communication), and note one boundary (protecting mock-exam revision hours).',
            explanation:
              'Spontaneous, structured 3-part reasoning scores highest on Cambridge speaking scales.',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'descriptive_composition',
        taskTitle: 'Sensory Opening Frame: Quiet Exam Hall Before the Bell',
        examConditionLabel: '1123 Paper 2 · Descriptive Control (85–130 words)',
        targetMinWords: 85,
        targetMaxWords: 130,
        hardWordCeiling: 150,
        stimulusTitle: 'Examiner Brief',
        stimulusText:
          'Write a tightly controlled descriptive opening (85–130 words) depicting an examination hall five minutes before the invigilator says "You may begin." Focus on light, sound, temperature, and small physical details. Avoid turning the scene into a plot story ("First I woke up...", "Suddenly...").',
        taskInstruction:
          'Draft 85–130 words of pure sensory atmosphere in consistent past or present tense. Include at least two visual details, one quiet auditory detail, and one tactile/physical detail.',
        requiredContentAnchors: [
          'light',
          'ceiling',
          'desk',
          'paper',
          'clock',
          'quiet',
          'pen',
          'breath',
          'bell',
          'silence',
        ],
        modelResponseTitle: 'Band 5 (A*) Reference Opening (104 words)',
        modelResponseText:
          'Pale fluorescent tubes hummed steadily above fifty identical wooden desks, washing the examination hall in a cool, clinical glare. Along each row, sealed question booklets rested beside clear pencil cases and neatly aligned black pens. Nobody spoke; only the dry rustle of sleeves and the deliberate click of a wall clock measured the final seconds. Near the high windows, dust drifted slowly through thin bands of morning sunlight while ceiling fans stirred the warm air without easing the tension. Palms pressed briefly against cool laminated desktops as rows of shoulders rose together in one quiet, synchronized breath.',
        spokenDefenseQuestion:
          'Oral Endorsement Practice (45s): Explain why strict sensory focus earns higher descriptive marks than adding a dramatic action plot, using one example from your opening.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob1-l1-r1',
            questionText:
              'Which mistake most commonly drags a strong Pakistani candidate’s Descriptive essay down into Band 3?',
            options: [
              'Drifting from static sensory atmosphere into a chronological action plot',
              'Relying on quiet auditory cues and understated tactile details rather than loud dramatic similes',
              'Structuring four distinct spatial camera zones carefully during a five-minute pre-writing plan',
              'Alternating brief rhythmic sentences with multi-clause observations across all four paragraphs',
            ],
            correctAnswer:
              'Drifting from static sensory atmosphere into a chronological action plot',
            explanation:
              'Descriptive titles reward atmospheric precision, not narrative storytelling (EG-OB-04).',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob1-l1-r2',
            questionText:
              'In IGCSE ESL 0510, how much weight does Paper 3 Speaking carry in the 150-mark overall A*–G grade?',
            options: [
              '30% of the overall weighted written certificate score across both reading and writing components',
              '20% of the final 150-mark grade total, scaled directly alongside Paper 2 Listening tasks',
              '50% averaged jointly with Paper 2 Listening so oral fluency lifts weaker comprehension marks',
              '0% — it is reported separately as an endorsement from Grade 1 (High) to Grade 5',
            ],
            correctAnswer:
              '0% — it is reported separately as an endorsement from Grade 1 (High) to Grade 5',
            explanation:
              '0510 overall grade is 70% Paper 1 (105/150) + 30% Paper 2 Listening (45/150); Paper 3 is separately endorsed.',
            errorGenomeId: 'EG-OB-12',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB1-L2: Explicit vs. Implicit Inference & Own-Words Paraphrase Lock
   * ======================================================================== */
  {
    slot: OB1_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'When Cambridge Paper 1 Q1 asks "Using your own words, explain...", examiners underline the exact key words in the text and award ZERO marks if those words are copied back intact — even when the rest of the sentence looks neat.',
        pakistaniMarkLossTrap:
          'Lifting 5–10 consecutive words from Text A and only changing "very" to "extremely", OR repeating the exact same idea twice for a 2-mark question (Point Bundling).',
        aStarShiftRule:
          'Run the 2-Key-Word Swap: identify the 2 load-bearing words in the passage, rebuild the clause with fresh verb/noun structure, and verify that a 2-mark answer holds two genuinely distinct ideas.',
        urduSummary:
          '"Using your own words" والے سوال میں پیراگراف کے الفاظ جوں کے توں نقل کرنے پر صفر نمبر ملتے ہیں؛ اصل مفہوم کو نئے الفاظ اور الگ الگ پوائنٹس میں بیان کریں۔',
        timeAllocationRows: [
          {
            section: '1-Mark Explicit Retrieval (R1)',
            marks: '1 mark',
            timeBudget: '1.5 min',
            targetPace: '1 crisp fact — no preamble',
          },
          {
            section: '2-Mark Own-Words Question (R1/R2)',
            marks: '2 marks',
            timeBudget: '3.5 min',
            targetPace: '2 distinct paraphrased points',
          },
          {
            section: '3-Mark Implicit Attitude (R2)',
            marks: '3 marks',
            timeBudget: '5 min',
            targetPace: 'Claim + inference + text anchor',
          },
          {
            section: 'Q3(b) Text B Attitude Response',
            marks: '5 marks',
            timeBudget: '12 min',
            targetPace: 'Opinion + 2–3 implicit reasons',
          },
        ],
        microCheck: {
          questionText:
            'Text A reads: "The village elders greeted the surveyor’s blueprint with thinly veiled scepticism." Which response earns the full 2 marks in your own words?',
          options: [
            'The village elders showed thinly veiled scepticism toward the blueprint.',
            'They barely hid their doubt about the surveyor’s proposed plan.',
            'The elders were angry because they hated all modern engineers.',
          ],
          correctAnswer:
            'They barely hid their doubt about the surveyor’s proposed plan.',
          examinerExplanation:
            'Accurately translates both targets ("thinly veiled" -> "barely hid"; "scepticism" -> "doubt") without inventing unsupported anger.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Inspect why lifting phrases or repeating synonyms costs marks on Paper 1 Q1 and how A* scripts separate distinct points cleanly.',
        pairs: [
          {
            id: 'ob1-l2-p1',
            label: 'Own-Words Paraphrase vs. Verbatim Lift',
            weakBandLabel: '0/2 Marks (Verbatim Lift)',
            weakScript:
              'The expedition team faced relentless exhaustion and dwindling morale after the radio failed.',
            targetBandLabel: '2/2 Marks (Fresh Own-Words)',
            targetScript:
              'Once communication broke down, the climbers suffered nonstop fatigue and steadily lost their confidence.',
            examinerAnnotation:
              'Every key anchor is freshly recast: "relentless exhaustion" -> "nonstop fatigue"; "dwindling morale" -> "steadily lost their confidence".',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob1-l2-p2',
            label: '2-Mark Point Separation vs. Bundling',
            weakBandLabel: '1/2 Marks (Bundled Repetition)',
            weakScript:
              'Salman avoided the studio because he felt embarrassed and deeply ashamed of his unfinished canvas.',
            targetBandLabel: '2/2 Marks (Two Distinct Reasons)',
            targetScript:
              'First, he felt mortified that his painting looked incomplete; second, he dreaded facing his mentor’s blunt critique in front of newer apprentices.',
            examinerAnnotation:
              '"Embarrassed" and "ashamed" only count as 1 mark; separating inner embarrassment from fear of public critique earns both marks.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob1-l2-p3',
            label: 'Implicit Attitude (R2) vs. Wild Guesswork',
            weakBandLabel: '0/2 Marks (Unsupported Invention)',
            weakScript:
              'The writer clearly hates old architecture and wants the government to demolish the clocktower immediately.',
            targetBandLabel: '2/2 Marks (Text-Grounded Inference)',
            targetScript:
              'While the writer admires the clocktower’s original stonework, she doubts the council’s commitment to funding long-term upkeep rather than cosmetic paint.',
            examinerAnnotation:
              'Captures subtle dual attitude directly implied by contrast cues in the text.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Spot verbatim lifting, unsupported inventions, and 1-mark point bundling across 4 Paper 1 mini-extracts.',
        items: [
          {
            id: 'ob1-l2-t1',
            stimulusLine:
              'Extract: "Her smile vanished the instant the inspector demanded original receipts rather than handwritten summaries."',
            questionText:
              'What is implied (R2) about her reaction?',
            options: [
              'She felt physically worn out from standing beside the dusty ledger counter all morning long.',
              'She grew alarmed because her records could not withstand formal verification.',
              'She smiled warmly at first because she felt proud showcasing her neatly copied handwritten summaries.',
            ],
            correctAnswer:
              'She grew alarmed because her records could not withstand formal verification.',
            explanation:
              'The sudden loss of composure at "original receipts" implies hidden irregularity or fear of exposure.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob1-l2-t2',
            stimulusLine:
              'Extract: "Decades of unchecked groundwater extraction have left suburban wells perilously depleted."',
            questionText:
              'Which answer avoids EG-OB-01 verbatim lifting?',
            options: [
              'Years of unregulated pumping have dangerously drained water levels in outer-city wells.',
              'Unchecked groundwater extraction over recent decades has left suburban residential wells perilously depleted.',
              'Careless suburban residents wasted excessive municipal tap water washing driveways throughout the dry summer.',
            ],
            correctAnswer:
              'Years of unregulated pumping have dangerously drained water levels in outer-city wells.',
            explanation:
              'Paraphrases "unchecked extraction" -> "unregulated pumping" and "perilously depleted" -> "dangerously drained".',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob1-l2-t3',
            stimulusLine:
              'Question [2 marks]: "Give two ways the ferry captain calmed anxious passengers."',
            questionText:
              'Which answer earns strictly 2/2 marks?',
            options: [
              'He spoke steadily in a reassuring, gentle, and deeply peaceful tone of voice so every worried passenger felt calm throughout the crossing.',
              'He was a seasoned maritime captain who had piloted commuter ferries safely across rough monsoon river currents for over twenty consecutive years.',
              'He announced exact docking times every ten minutes over the loudspeaker, and he distributed warm tea to families waiting on the lower deck.',
            ],
            correctAnswer:
              'He announced exact docking times every ten minutes over the loudspeaker, and he distributed warm tea to families waiting on the lower deck.',
            explanation:
              'Provides two concrete, non-overlapping actions rather than repeating "calm/soothing".',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob1-l2-t4',
            stimulusLine:
              'Extract: "Although the committee applauded the prototype enthusiastically, no member volunteered a rupee toward field trials."',
            questionText:
              'What implicit contrast does the writer highlight?',
            options: [
              'The technical review committee failed to grasp how small-scale engineering prototypes operate in rural settings.',
              'Their vocal praise was hollow because they refused practical financial backing.',
              'Upcoming municipal field trials had already secured full grant coverage from an external regional agency.',
            ],
            correctAnswer:
              'Their vocal praise was hollow because they refused practical financial backing.',
            explanation:
              'Contrasting "applauded enthusiastically" with "no member volunteered a rupee" signals superficial support.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Own-Words Inference Response (Q1 / Q3b Practice)',
        examConditionLabel: '1123 Paper 1 Q1/Q3b · Own Words (65–110 words)',
        targetMinWords: 65,
        targetMaxWords: 110,
        hardWordCeiling: 130,
        stimulusTitle: 'Text A Extract — The Restorer’s Workshop',
        stimulusText:
          'When municipal officials proposed widening the canal boulevard, Master Bilal listened with folded arms and an unreadable gaze. Decades of unchecked construction vibration had already fractured the plaster arches of his grandfather’s tile workshop, yet the blueprints promised only a narrow compensation cheque that could never replace hand-fired kilns built over eighty years. "Progress looks tidy on glossy posters," he murmured, running a chalk-dusted thumb along a hairline crack, "until you ask whose craft gets swept beneath the asphalt."',
        taskInstruction:
          'Using your own words throughout (zero 5-word copying from the extract), explain: (1) two distinct reasons Master Bilal distrusted the road-widening plan, and (2) what his final remark implies about his attitude toward the officials. Write 65–110 words in clear separated points.',
        requiredContentAnchors: [
          'damage',
          'vibration',
          'money',
          'kiln',
          'heritage',
          'craft',
          'sceptical',
          'superficial',
          'critique',
          'progress',
        ],
        modelResponseTitle: 'Full-Mark Reference Answer (86 words)',
        modelResponseText:
          'Master Bilal opposed the expansion for two clear reasons. First, previous nearby building work had already weakened his family’s historic walls, showing that heavy traffic projects threaten delicate heritage structures. Second, the small payout offered by the council could never rebuild traditional ovens perfected across generations. His closing comment reveals quiet bitterness and scepticism: he implies that city planners advertise attractive slogans of modernization while casually destroying irreplaceable local livelihoods and craftsmanship that stand in the way of paved roads.',
        spokenDefenseQuestion:
          'Spoken Paraphrase Drill (30s): Explain Master Bilal’s final quote in your own spoken words without repeating "glossy posters" or "swept beneath the asphalt".',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob1-l2-r1',
            questionText:
              'Why does lifting 6 consecutive words from Text A lose marks on an "own words" question?',
            options: [
              'The mark scheme requires proof of comprehension through fresh lexical and syntactic paraphrasing',
              'Senior examiners discourage candidates from writing complex multi-syllable words inside short Paper 1 responses',
              'Fresh own-words phrasing is strictly a Paper 2 composition rule rather than a Paper 1 reading requirement',
              'Copying long verbatim spans earns full credit automatically whenever you surround the phrase with quotation marks',
            ],
            correctAnswer:
              'The mark scheme requires proof of comprehension through fresh lexical and syntactic paraphrasing',
            explanation:
              'Own-words questions explicitly disallow verbatim lifting of key meaning phrases (EG-OB-01).',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob1-l2-r2',
            questionText:
              'How do you avoid 1-mark point bundling on a 2-mark comprehension question?',
            options: [
              'Restate the same core textual idea twice using two contrasting descriptive adjectives for extra emphasis',
              'Draft a detailed 150-word continuous paragraph covering every background event in that section of Text A',
              'Ensure Point 2 introduces a completely distinct fact or inference from the passage',
              'Copy the complete supporting sentence directly from the passage so no factual nuance gets omitted',
            ],
            correctAnswer:
              'Ensure Point 2 introduces a completely distinct fact or inference from the passage',
            explanation:
              '1 mark = 1 distinct point; synonym repetition earns only 1 mark (EG-OB-09).',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB1-L3: Writer’s Effects 3-Step Zoom: Meaning -> Connotation -> Impact
   * ======================================================================== */
  {
    slot: OB1_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Paper 1 Q2 (9 marks) and IGCSE 0500 Q2(d) (15 marks) are the #1 differentiator between Grade B and A*. Examiners explicitly warn in Principal Examiner Reports that naming "metaphor" or writing "creates a vivid picture in the reader’s mind" earns ZERO analytical credit.',
        pakistaniMarkLossTrap:
          'Listing technical jargon ("hyperbole, personification, simile") followed by empty academy stock phrases ("this makes the reader want to read on", "creates a vivid image").',
        aStarShiftRule:
          'For every short quoted image (2–4 words), run the 3-Step Zoom: (1) Literal Meaning of the key word -> (2) Specific Connotation / Association -> (3) Exact Emotional or Atmospheric Effect on the reader.',
        urduSummary:
          'Writer’s Effects میں صرف "metaphor" لکھنا یا "vivid picture" کہنا نمبر نہیں دیتا؛ ہر منتخب لفظ کے تین درجے لکھیں: لغوی معنی، پوشیدہ تاثر (connotation) اور قاری پر مخصوص جذباتی اثر۔',
        timeAllocationRows: [
          {
            section: 'Shortlist 3 Rich Phrases (2–4 words each)',
            marks: 'Prep',
            timeBudget: '3 min',
            targetPace: 'Pick loaded verbs & sensory images',
          },
          {
            section: '3-Step Zoom per Quote (1123 Q2)',
            marks: '9 marks',
            timeBudget: '15 min',
            targetPace: '5 min per quote · 3 crisp layers',
          },
          {
            section: 'IGCSE 0500 Q2(d) Dual-Paragraph Effects',
            marks: '15 marks',
            timeBudget: '24 min',
            targetPace: '3 quotes/para · overview + zoom',
          },
          {
            section: 'Zero-Cliché Proofread Check',
            marks: 'Quality',
            timeBudget: '2 min',
            targetPace: 'Delete "vivid picture" filler',
          },
        ],
        microCheck: {
          questionText:
            'Which sentence executes all 3 steps (Meaning -> Connotation -> Effect) for the phrase "swallowed by fog"?',
          options: [
            'The writer deploys striking personification in "swallowed by fog" to create a remarkably vivid picture in the reader’s mind and draw our curiosity deeper into the misty mountain setting.',
            '"Swallowed" literally means consumed whole; its predatory connotation implies the fog is an overpowering force devouring the hillside, leaving the reader feeling uneasy and claustrophobic.',
            '"Swallowed by fog" simply explains that dense, low-hanging winter mist drifted rapidly across the upper ridge until every rocky trail and shepherd hut disappeared completely from view.',
          ],
          correctAnswer:
            '"Swallowed" literally means consumed whole; its predatory connotation implies the fog is an overpowering force devouring the hillside, leaving the reader feeling uneasy and claustrophobic.',
          examinerExplanation:
            'Hits exact meaning ("consumed whole"), connotation ("predatory / devouring"), and specific reader feeling ("uneasy and claustrophobic").',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how stripping away generic academy slogans and zooming into one loaded verb immediately jumps from Band 2 to Band 5.',
        pairs: [
          {
            id: 'ob1-l3-p1',
            label: 'Analyzing "strangled the courtyard"',
            weakBandLabel: 'Band 2 (Feature-Spotting)',
            weakScript:
              'The writer uses personification in "vines strangled the courtyard". This creates a vivid picture in the reader’s mind and makes us want to read on.',
            targetBandLabel: 'Band 5 A* (3-Step Zoom)',
            targetScript:
              '"Strangled" literally describes cutting off breath; applied to overgrown vines, its violent connotation suggests suffocating neglect slowly choking the life out of the home, making the reader feel tense and claustrophobic.',
            examinerAnnotation:
              'Unpacks physical violence and suffocation rather than labeling "personification".',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-p2',
            label: 'Analyzing "brittle laughter"',
            weakBandLabel: 'Band 2 (Paraphrase Only)',
            weakScript:
              'The phrase "brittle laughter" means their laughter sounded strange and fake because they were uncomfortable.',
            targetBandLabel: 'Band 5 A* (Connotation + Impact)',
            targetScript:
              '"Brittle" denotes something hard yet poised to snap under slight pressure; paired with "laughter", it implies the host’s cheerfulness is fragile and could shatter into open conflict at any second, evoking sharp unease.',
            examinerAnnotation:
              'Connects the physical property of fragility ("poised to snap") directly to interpersonal tension.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-p3',
            label: 'Precision Lexis vs. Academy Cliché in Writing',
            weakBandLabel: 'Band 3 (Memorized Cliché)',
            weakScript:
              'The sudden exam announcement was a bolt from the blue and tears rolled down my cheeks like pearls.',
            targetBandLabel: 'Band 5 A* (Grounded Detail)',
            targetScript:
              'When the revised timetable pinned to the noticeboard caught my eye, the ink seemed to tilt; my knuckles whitened around my binder strap.',
            examinerAnnotation:
              'Replaces pre-memorized idioms with restrained physical evidence of shock.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Identify top-band connotation zooms and weed out empty Q2 filler phrases across 4 rapid checks.',
        items: [
          {
            id: 'ob1-l3-t1',
            stimulusLine:
              'Quote: "A razor-thin crescent of winter light sliced across the stone floor."',
            questionText:
              'Which word inside this quote yields the richest connotation zoom?',
            options: [
              '"sliced" (paired with "razor-thin") — suggests sharp, surgical coldness cutting through darkness rather than gentle warmth',
              '"stone" — highlights that the historic hallway floor was paved with solid quarried rock slabs instead of soft timber planks',
              '"floor" — confirms explicitly for the reader that the narrator is standing indoors rather than watching dawn from the open courtyard',
            ],
            correctAnswer:
              '"sliced" (paired with "razor-thin") — suggests sharp, surgical coldness cutting through darkness rather than gentle warmth',
            explanation:
              'Active verbs and sharp modifiers unlock far stronger connotation marks than neutral nouns.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-t2',
            stimulusLine:
              'Candidate Q2 line: "The writer uses alliteration and imagery, which creates a vivid picture in the reader’s mind."',
            questionText:
              'What mark-scheme defect caps this response at Band 1–2?',
            options: [
              'It omits biographical context about the author’s historical era and literary movement from the opening sentence',
              'It places a non-restrictive comma directly before the relative pronoun "which" inside a short analytical clause',
              'Generic feature-spotting with zero specific word connotation or atmospheric effect (EG-OB-03)',
            ],
            correctAnswer:
              'Generic feature-spotting with zero specific word connotation or atmospheric effect (EG-OB-03)',
            explanation:
              'Generic claims like "creates a vivid picture" could fit any passage on earth and earn zero Q2 analysis credit.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-t3',
            stimulusLine:
              'Quote: "The generator coughed twice before surrendering to the humid silence."',
            questionText:
              'Which reader effect is most accurately linked to "coughed" and "surrendering"?',
            options: [
              'It suggests the standby diesel unit was freshly installed and running reliably under heavy afternoon electrical demand.',
              'It humanizes the generator as an exhausted, failing creature giving up a battle against the heat, creating anxious vulnerability.',
              'It signals that the narrator treats neighbourhood power failures with lighthearted comic exaggeration to amuse readers.',
            ],
            correctAnswer:
              'It humanizes the generator as an exhausted, failing creature giving up a battle against the heat, creating anxious vulnerability.',
            explanation:
              'Ties both verbs ("coughed" = frail illness, "surrendering" = defeated struggle) to emotional vulnerability.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-t4',
            stimulusLine:
              'Narrative closing line: "After escaping the flooded bridge, I suddenly woke up in bed and realized it was all a dream."',
            questionText:
              'Why do Cambridge and FBISE examiners penalize this ending?',
            options: [
              'It is a worn-out cliché (EG-OB-06) that destroys narrative realism and emotional payoff',
              'Because shifting from crisis imagery into waking consciousness breaks formal sequence-of-tenses grammar rules',
              'Because top-band Cambridge and FBISE narrative compositions are required to close with spoken direct dialogue',
            ],
            correctAnswer:
              'It is a worn-out cliché (EG-OB-06) that destroys narrative realism and emotional payoff',
            explanation:
              'Real A* narratives resolve tension through a subtle shift in character insight, never a dream reset.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'writers_effects',
        taskTitle: 'Q2 Writer’s Effects 3-Step Zoom Analysis',
        examConditionLabel: '1123 Paper 1 Q2 / 0500 Q2(d) · 90–145 words',
        targetMinWords: 90,
        targetMaxWords: 145,
        hardWordCeiling: 170,
        stimulusTitle: 'Text A Extract — Storm Over the Salt Marshes',
        stimulusText:
          'By four o’clock, swollen bruise-purple clouds squatted over the salt marshes, sealing off the horizon. Dry reeds hissed nervously along the embankment as the first gusts hammered the tin roof of the watchman’s hut. Inside, a single kerosene flame crouched inside its soot-ringed glass, trembling each time the wooden shutters rattled like loose teeth.',
        taskInstruction:
          'Analyze TWO powerful phrases from the extract (e.g., "bruise-purple clouds squatted", "reeds hissed nervously", "flame crouched", or "shutters rattled like loose teeth"). For each phrase, execute Meaning -> Connotation -> Exact Reader Effect in 90–145 words. Avoid generic phrases like "creates a vivid picture in the reader’s mind".',
        requiredContentAnchors: [
          'clouds',
          'squatted',
          'connot',
          'suggests',
          'flame',
          'crouched',
          'reeds',
          'shutters',
          'uneasy',
          'tense',
        ],
        modelResponseTitle: 'Level 5 (A*) Writer’s Effects Response (118 words)',
        modelResponseText:
          'The writer builds an oppressive pre-storm atmosphere through images of menace and fragility. First, describing how "bruise-purple clouds squatted" over the marsh pairs the literal darkening sky with connotations of physical injury ("bruise") and heavy, stubborn threat ("squatted"). This implies the storm is an aggressive intruder refusing to leave, leaving the reader feeling uneasy and trapped beneath its weight. In stark contrast, the kerosene "flame crouched" inside the hut. Literally referring to bending low to hide from danger, "crouched" carries connotations of a frightened, vulnerable creature shrinking from attack. This intensifies the tension, making the human shelter feel tiny and defenseless against the gathering gale.',
        spokenDefenseQuestion:
          'Oral Analysis (30s): Contrast the connotation of "squatted" with "crouched" aloud in two crisp analytical sentences.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob1-l3-r1',
            questionText:
              'What are the 3 mandatory layers of an A* Writer’s Effects analysis?',
            options: [
              'Device Name -> Line Number -> "Creates a vivid picture"',
              'Literal Meaning -> Precise Word Connotation -> Exact Emotional/Atmospheric Effect',
              'Full Sentence Quote -> Urdu Translation -> Personal Opinion',
              'Synonym Swap -> Rhyme Scheme -> Summary',
            ],
            correctAnswer:
              'Literal Meaning -> Precise Word Connotation -> Exact Emotional/Atmospheric Effect',
            explanation:
              'The 3-Step Zoom guarantees Level 5 R4 credit across 1123 Q2 and 0500 Q2(d) (EG-OB-03).',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob1-l3-r2',
            questionText:
              'Which phrase should be permanently deleted from every Q2 Writer’s Effects answer?',
            options: [
              '"connotes predatory aggression"',
              '"intensifies a claustrophobic atmosphere"',
              '"creates a vivid picture in the reader’s mind"',
              '"contrasts human fragility with natural force"',
            ],
            correctAnswer: '"creates a vivid picture in the reader’s mind"',
            explanation:
              'Generic stock phrasing earns zero analytical marks and flags memorized coaching templates (EG-OB-03 / EG-OB-06).',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB1-L4: 150-Word Continuous Summary & FBISE 1/3 Précis Compression
   * ======================================================================== */
  {
    slot: OB1_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Q3(a) is worth a massive 20 marks (40% of Paper 1!): 10 Reading (R5 content points) + 10 Writing (W2/W3 continuous own-words cohesion). Examiners draw a strict red cutoff at word 150 — points after word 150 earn ZERO marks, and bulleted notes cap your Writing mark severely.',
        pakistaniMarkLossTrap:
          'Exceeding 150 words with long introductions ("In this passage the writer tells us about..."), copying Text B examples/statistics, using bullets, or forgetting the mandatory Title & third-person objectivity on FBISE/BISE 1/3 Précis.',
        aStarShiftRule:
          'Skip all intro fluff — put Point 1 inside your very first sentence! Merge related points with crisp subordination ("Besides lowering..., urban trees also..."), stay strictly <= 145 words (or 1/3 + Title on Board Précis), and strip every opinion and minor example.',
        urduSummary:
          'Cambridge Summary میں 150 الفاظ کے بعد کے پوائنٹس چیک نہیں ہوتے اور بلٹ پوائنٹس سے Writing کے نمبر کٹتے ہیں؛ جبکہ FBISE Précis میں ایک تہائی لمبائی، عنوان (Title) اور غیر جانبدار تھرڈ پرسن لازمی ہے۔',
        timeAllocationRows: [
          {
            section: 'Text B Point Highlighting (Target 10–12 pts)',
            marks: '10 R5',
            timeBudget: '12 min',
            targetPace: 'Number distinct points on margin',
          },
          {
            section: 'Group & Merge Into Continuous Prose',
            marks: '10 W2/W3',
            timeBudget: '25 min',
            targetPace: '130–145w · zero intro padding',
          },
          {
            section: 'Hard Word-Count & Own-Words Audit',
            marks: 'Ceiling',
            timeBudget: '8 min',
            targetPace: 'Trim anything > 150w immediately',
          },
          {
            section: 'FBISE / BISE 1/3 Précis + Title Rule',
            marks: '10–15m',
            timeBudget: '22 min',
            targetPace: 'Title (3–7w) + exact 1/3 body',
          },
        ],
        microCheck: {
          questionText:
            'A Text B summary asks for "the benefits of urban cycling lanes." Which item MUST be excluded to save words for real R5 content points?',
          options: [
            'Lower municipal road-maintenance spending over time as lighter commuter bicycles reduce heavy surface cracking',
            'Reduced long-term respiratory illness across crowded residential corridors caused by lower vehicle tailpipe emissions',
            'An illustrative anecdote mentioning "for example, Ahmed cycles 4 km to his bank every Tuesday"',
          ],
          correctAnswer:
            'An illustrative anecdote mentioning "for example, Ahmed cycles 4 km to his bank every Tuesday"',
          examinerExplanation:
            'Summaries extract generalizable core points — never individual anecdotes, minor statistics, or personal opinions.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare word-wasting, bulleted, or opinionated summaries against razor-sharp continuous prose.',
        pairs: [
          {
            id: 'ob1-l4-p1',
            label: 'Zero-Fluff Opening vs. Wasted Intro Words',
            weakBandLabel: 'Band 2 (19 Words Wasted)',
            weakScript:
              'In this very interesting passage, the writer clearly explains to us several important reasons why night-time light pollution harms migratory birds. Firstly, bright skyscrapers confuse birds.',
            targetBandLabel: 'Band 5 A* (Point 1 in Word 1)',
            targetScript:
              'Excessive artificial city glare disorients migrating flocks, diverting them from natural navigation routes and exhausting their energy reserves.',
            examinerAnnotation:
              'Delivers 3 distinct content points in 18 words instead of burning 25 words on meta-commentary.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob1-l4-p2',
            label: 'Continuous Linked Prose vs. Note-Form Bullets',
            weakBandLabel: 'Capped Writing Band (Bullets)',
            weakScript:
              '- Solar microgrids cut diesel bills\n- Clinics keep vaccines cold\n- Students study after dark',
            targetBandLabel: 'Band 5 A* (Cohesive Synthesis)',
            targetScript:
              'Beyond slashing village diesel expenses, solar microgrids safeguard refrigerated clinic vaccines while enabling students to revise safely after sunset.',
            examinerAnnotation:
              'Combines 3 points smoothly via "Beyond..., ...while..." for high W2/W3 cohesion marks.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob1-l4-p3',
            label: 'Objective FBISE Précis + Title vs. Opinion Injection',
            weakBandLabel: 'Penalized Board Précis',
            weakScript:
              'I strongly believe Pakistan must adopt rooftop water tanks because I saw floods in my street last August and water is life.',
            targetBandLabel: 'A1 Board Précis (Title + Objective 3rd Person)',
            targetScript:
              'Title: Urban Rainwater Storage Benefits\nCapturing monsoon runoff on rooftops eases pressure on city drains, reduces street flooding, and lowers municipal water-pumping costs.',
            examinerAnnotation:
              'Includes crisp 4-word title, stays objective in third person, and removes personal anecdotes.',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Audit 4 summary and précis traps in under 3 minutes.',
        items: [
          {
            id: 'ob1-l4-t1',
            stimulusLine:
              'Draft opening: "In my opinion, the author rightly warns that single-use plastics choke coastal reefs."',
            questionText:
              'Which Error-Genome defect must be removed?',
            options: [
              'The technical adjective "coastal" sounds overly academic for a concise Paper 1 summary and should be simplified to "sea" (EG-OB-01)',
              'Opinion injection ("In my opinion, the author rightly warns") — summaries must stay strictly objective and third-person (EG-OB-11)',
              'The opening clause lacks a numbered margin bullet point showing the examiner clearly where Content Point 1 begins (EG-OB-02)',
            ],
            correctAnswer:
              'Opinion injection ("In my opinion, the author rightly warns") — summaries must stay strictly objective and third-person (EG-OB-11)',
            explanation:
              'State the passage’s facts neutrally ("Single-use plastics suffocate coastal reefs") with zero personal commentary.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob1-l4-t2',
            stimulusLine:
              'A 1123 Q3(a) draft currently stands at 166 words with 10 valid points.',
            questionText:
              'What is the highest-ROI edit in your final 4 minutes?',
            options: [
              'Leave the continuous paragraph untouched at 166 words because Cambridge mark schemes routinely grant a twenty-word buffer beyond the printed 150-word limit.',
              'Delete the closing two complete sentences outright to fall safely under 145 words, even if those final lines hold Content Points 9 and 10.',
              'Cut 20 words of filler ("in order to" -> "to", remove repeated clauses/examples) so all 10 points sit safely inside <=146 words.',
            ],
            correctAnswer:
              'Cut 20 words of filler ("in order to" -> "to", remove repeated clauses/examples) so all 10 points sit safely inside <=146 words.',
            explanation:
              'Compressing phrasing keeps all 10 R5 content points inside the strict 150-word cutoff.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob1-l4-t3',
            stimulusLine:
              'FBISE Passage length: 270 words. Required précis length: strictly 1/3.',
            questionText:
              'What is the ideal target word count AND mandatory top element?',
            options: [
              '~85–95 words preceded by a concise 3–7 word Title',
              '150 continuous words matching Cambridge Q3(a) rules with no separate heading',
              'Roughly 60 compressed words organized into cleanly numbered study bullets',
            ],
            correctAnswer: '~85–95 words preceded by a concise 3–7 word Title',
            explanation:
              'One-third of 270 words is 90 words (+/-5w tolerance), and a suitable Title carries dedicated Board marks.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob1-l4-t4',
            stimulusLine:
              'Text B mentions: "Community repair cafés extend appliance lifespans, shrink landfill volume, teach practical wiring skills, and reduce household replacement bills."',
            questionText:
              'Which compressed sentence retains all 4 points in fresh own words?',
            options: [
              'Community repair cafés extend household appliance lifespans and steadily shrink municipal landfill volume across overcrowded urban districts every season.',
              'Neighborhood mending workshops keep household devices working longer, curb waste dumping, build hands-on fixing abilities, and save families purchasing costs.',
              'Local repair cafés are welcoming community spaces where neighbours gather cheerfully on rainy weekends to share refreshments and chat about old electronics.',
            ],
            correctAnswer:
              'Neighborhood mending workshops keep household devices working longer, curb waste dumping, build hands-on fixing abilities, and save families purchasing costs.',
            explanation:
              'Packs all 4 points into 21 crisp own-words without verbatim copying.',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'summary_150w',
        taskTitle: 'Continuous Summary Compression (Strict <= 150 Words)',
        examConditionLabel: '1123 Q3(a) / 0500 Summary · Hard Ceiling 150 Words',
        targetMinWords: 85,
        targetMaxWords: 145,
        hardWordCeiling: 150,
        stimulusTitle: 'Text B Extract — Cool Roofs in Growing Cities',
        stimulusText:
          'Rapid concrete expansion across South Asian cities has intensified urban heat islands, pushing night-time indoor temperatures several degrees above surrounding rural districts. Painting flat concrete rooftops with high-reflectance white lime or elastomeric coatings offers a remarkably affordable countermeasure. Because light-colored surfaces bounce back up to eighty percent of incoming solar radiation rather than absorbing it into structural slabs, top-floor rooms stay noticeably cooler throughout peak afternoon hours. Consequently, households rely far less on power-hungry air conditioners, slashing monthly electricity expenses while easing peak-hour strain on overstretched municipal power grids. Fewer transformer overloads also reduce unexpected neighborhood blackouts during heatwaves. Beyond indoor comfort and financial savings, lower ambient roof temperatures slow the thermal cracking of waterproofing layers, extending building maintenance cycles by several years. Local tradespeople can apply the coatings with ordinary rollers after minimal training, generating seasonal neighborhood employment without importing costly foreign machinery. When whole districts adopt reflective roofs together, street-level air cools modestly as well, creating safer outdoor conditions for delivery riders, street vendors, and schoolchildren walking home.',
        taskInstruction:
          'Summarize the benefits of reflective cool roofs in continuous prose using your own words. Stay strictly <= 150 words (target 95–140 words), use zero bullet points, zero first-person opinions, and zero 5-word verbatim copies.',
        requiredContentAnchors: [
          'solar',
          'cooler',
          'electricity',
          'grid',
          'blackout',
          'maintenance',
          'jobs',
          'training',
          'street',
          'affordable',
        ],
        modelResponseTitle: 'Full-Mark Reference Summary (106 words)',
        modelResponseText:
          'Reflective roof coatings provide an inexpensive defense against extreme urban heat by bouncing away most sunlight before concrete slabs trap warmth. As a result, upper-storey interiors remain substantially cooler, enabling families to cut air-conditioning use, lower utility bills, and relieve pressure on fragile city electricity networks. Reduced grid strain simultaneously prevents frequent heatwave outages. Moreover, gentler roof temperatures minimize heat damage to protective sealants, delaying expensive building repairs. Because local painters can learn the simple roller application rapidly without specialized imports, the initiative also creates neighborhood jobs. Adopted across entire quarters, pale rooftops slightly cool surrounding streets, protecting outdoor workers and commuting pupils.',
        spokenDefenseQuestion:
          'Spoken Synthesis (30s): Name 4 distinct benefits of reflective roofs aloud in one smooth, connected spoken sentence.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob1-l4-r1',
            questionText:
              'What happens to valid content points written at words 155–170 of a Cambridge 1123 Q3(a) summary?',
            options: [
              'They receive partial credit worth half a mark whenever the phrasing stays own-words',
              'They boost your Writing concision mark even if Reading content marks stay capped',
              'They still count toward your total score provided you underline the key nouns neatly',
              'Examiners stop crediting past word 150, so those points earn 0 marks',
            ],
            correctAnswer:
              'Examiners stop crediting past word 150, so those points earn 0 marks',
            explanation:
              'Respecting the hard 150-word continuous-prose limit is non-negotiable (EG-OB-02).',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob1-l4-r2',
            questionText:
              'Which pair of requirements is mandatory for an A1 FBISE / BISE précis?',
            options: [
              'Suitable 3–7 word Title + objective third-person compression to ~1/3 length',
              'Candid personal opinion paragraph + clearly numbered summary bullet points',
              'Direct verbatim quotations from Text B + polite introductory greeting line',
              'Detailed background introduction + one relatable local neighbourhood example',
            ],
            correctAnswer:
              'Suitable 3–7 word Title + objective third-person compression to ~1/3 length',
            explanation:
              'Title + strict 1/3 third-person objectivity secures top Board précis marks (EG-OB-11).',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB1-L5: Directed Writing Register Shift & Colonial-Calque Unlearning
   * ======================================================================== */
  {
    slot: OB1_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Paper 2 Section A Directed Writing (25 marks on 1123; 40 marks on 0500) requires two fused skills: evaluating/challenging ideas across opposing stimulus texts (R3) while writing in a crisp, modern audience register (W4) free of comma splices (W5) and colonial petition formulas.',
        pakistaniMarkLossTrap:
          'Opening modern letters/emails with "Respected Sir, most humbly and respectfully I beg to state...", slipping in L1 calques ("cope up with", "discussed about", "give an exam", "return back"), fence-sitting neutrally, and joining independent clauses with bare commas.',
        aStarShiftRule:
          'Lock Form + Audience + Stance in line 1 ("Dear Principal", "Good morning, council members"), directly weigh and dismantle the weakest opposing claim using stimulus evidence, purge every L1 calque, and vary semicolons + subordination to crush comma splices.',
        urduSummary:
          'Directed Writing میں پرانے نوآبادیاتی جملے ("I beg to state")، اردو سے لفظی ترجمے ("give an exam / cope up with") اور comma splice ختم کر کے جدید، پراعتماد اور مخاطب کے مطابق اسلوب اپنائیں۔',
        timeAllocationRows: [
          {
            section: 'Annotate Text A & Text B Claims (R3)',
            marks: '10 R / 15 R',
            timeBudget: '12 min',
            targetPace: 'Mark 4 strong claims + 2 flaws',
          },
          {
            section: 'Lock Form, Audience & Stance Plan',
            marks: 'W2 / W4',
            timeBudget: '5 min',
            targetPace: 'Intro + 3 evaluative body + close',
          },
          {
            section: 'Draft Directed Response (250–350w)',
            marks: '15 W / 25 W',
            timeBudget: '35 min',
            targetPace: 'Direct evaluation + fresh register',
          },
          {
            section: 'Calque & Comma-Splice Proofread',
            marks: 'W5',
            timeBudget: '6 min',
            targetPace: 'Fix bare commas & tense slips',
          },
        ],
        microCheck: {
          questionText:
            'Which opening line achieves an immediate Band 5 register for a formal letter to a city transport director arguing for student bus passes?',
          options: [
            'Respected Sir, most humbly I beg to state before your good self that we discussed about daily bus fares and kindly request you to do the needful for poor college students immediately.',
            'Hi Director, honestly both sides have plenty of sensible points about discounted bus passes and every complex transport issue always has two opposite sides like a coin.',
            'Dear Director, rising daily fares are forcing college students off public buses; introducing a subsidized semester pass would protect both attendance and steady off-peak ridership.',
          ],
          correctAnswer:
            'Dear Director, rising daily fares are forcing college students off public buses; introducing a subsidized semester pass would protect both attendance and steady off-peak ridership.',
          examinerExplanation:
            'Modern salutation, zero L1 calques, crisp semicolon control, and immediate persuasive stance.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare colonial calques, fence-sitting, and comma splices against crisp A* Directed Writing sentences.',
        pairs: [
          {
            id: 'ob1-l5-p1',
            label: 'Formal Letter Register (Calque Purge)',
            weakBandLabel: 'Band 2 (Colonial Calques)',
            weakScript:
              'Respected Sir, I beg to state that candidates cannot cope up with double shifts before they give their board exam, so kindly do the needful. Yours obediently,',
            targetBandLabel: 'Band 5 A* (Modern Formal English)',
            targetScript:
              'Dear Principal, overlapping afternoon classes are leaving exam candidates exhausted ahead of sitting their board papers; I urge the administration to stagger laboratory timetables. Yours sincerely,',
            examinerAnnotation:
              'Eliminates 5 separate Pakistani school calques while sounding respectful and authoritative.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob1-l5-p2',
            label: 'Active Evaluation vs. Neutral Fence-Sitting',
            weakBandLabel: 'Band 3 (Neutral Summary)',
            weakScript:
              'Article 1 says homework builds discipline and Article 2 says homework causes stress. Both articles have valid views depending on the student.',
            targetBandLabel: 'Band 5 A* (Evaluative Counter-Argument)',
            targetScript:
              'While Article 1 rightly values independent practice, it overlooks how three hours of repetitive copying drains sleep without improving comprehension; targeted twenty-minute problem sets deliver discipline without burnout.',
            examinerAnnotation:
              'Synthesizes both texts and actively exposes the implicit weakness in Article 1’s claim.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob1-l5-p3',
            label: 'Semicolon & Subordination vs. Comma Splice',
            weakBandLabel: 'Band 3 W5 (Comma Splice)',
            weakScript:
              'The canteen banned plastic bottles last month, students immediately brought reusable flasks, waste dropped sharply.',
            targetBandLabel: 'Band 5 W5 (Controlled Syntax)',
            targetScript:
              'Once the canteen phased out single-use bottles last month, students quickly switched to reusable flasks; consequently, daily plastic waste plummeted.',
            examinerAnnotation:
              'Replaces two comma splices with an opening subordinate clause and a semicolon before "consequently".',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Clean up 4 Directed Writing register, evaluation, and punctuation slips rapidly.',
        items: [
          {
            id: 'ob1-l5-t1',
            stimulusLine:
              'Candidate line: "After I passed out from high school, we discussed about returning back to mentor juniors."',
            questionText:
              'Which rewrite fixes ALL three Pakistani L1 calques cleanly?',
            options: [
              'After I passed out from high school, we discussed returning back to mentor juniors.',
              'After I graduated from high school, we discussed returning to mentor younger students.',
              'After I fainted from high school, we discussed about going back.',
            ],
            correctAnswer:
              'After I graduated from high school, we discussed returning to mentor younger students.',
            explanation:
              '"Passed out" means fainted in international English; "discussed" needs no "about"; "returning" needs no "back".',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob1-l5-t2',
            stimulusLine:
              'Candidate sentence: "The coach extended morning drills, several players missed breakfast before class."',
            questionText:
              'Which fix removes the comma splice cleanly?',
            options: [
              'The coach extended morning drills, however several exhausted squad players missed breakfast before first-period class.',
              'The coach extended morning drills; as a result, several players missed breakfast before class.',
              'The coach extended morning drills, so, several rushed senior players missed breakfast before morning class.',
            ],
            correctAnswer:
              'The coach extended morning drills; as a result, several players missed breakfast before class.',
            explanation:
              'Joining two independent clauses with "; as a result," eliminates the comma splice cleanly.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob1-l5-t3',
            stimulusLine:
              'Task: Write a school magazine article arguing whether weekend sports should replace extra tuition classes.',
            questionText:
              'Which register fits a school magazine article best?',
            options: [
              'Stiff legalistic memorandum phrasing employing archaic contract clauses like "Hereinafter referred to as enrolled secondary pupils"',
              'Casual mobile-chat shorthand packed with informal abbreviations like "u r", "btw", and "lol" to sound youthful for classmates',
              'Engaging, semi-formal persuasive voice with a punchy headline, direct reader appeal, and evidence-backed counter-arguments',
            ],
            correctAnswer:
              'Engaging, semi-formal persuasive voice with a punchy headline, direct reader appeal, and evidence-backed counter-arguments',
            explanation:
              'W4 rewards matching tone precisely to the specified form (article) and readership (students & parents).',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob1-l5-t4',
            stimulusLine:
              'Candidate phrase: "Our new syllabus is comprised of four modules and students must give two papers."',
            questionText:
              'Which correction eliminates both L1 school calques?',
            options: [
              'Our new syllabus comprises four modules, and students must sit two papers.',
              'Our new syllabus is comprised by four modules and students give two papers.',
              'Our new syllabus comprises of four modules and students take exams.',
            ],
            correctAnswer:
              'Our new syllabus comprises four modules, and students must sit two papers.',
            explanation:
              'Use "comprises" (or "is composed of") and "sit/take papers" rather than "give papers" (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Directed Persuasive Letter: Evaluating Four-Day School Weeks',
        examConditionLabel: '1123 Paper 2 Section A · Evaluative Letter (100–160w)',
        targetMinWords: 100,
        targetMaxWords: 160,
        hardWordCeiling: 190,
        stimulusTitle: 'Two Opposing Policy Briefs',
        stimulusText:
          'Brief A (District Planner): Compressing classes into four longer days from Monday to Thursday would slash school bus fuel spending by eighteen percent and give teachers Fridays for marking and curriculum planning.\nBrief B (Parent Association): Adding ninety extra minutes to each school day would exhaust younger learners in extreme afternoon heat, force working parents to pay for Friday childcare, and weaken attention during late science labs.',
        taskInstruction:
          'Write a persuasive letter (100–160 words) to your School Principal evaluating BOTH briefs and arguing your clear recommendation. Use modern formal register (zero "Respected Sir / I beg to state / cope up with"), include at least one semicolon or subordinate evaluative contrast, and avoid comma splices.',
        requiredContentAnchors: [
          'principal',
          'fuel',
          'teachers',
          'heat',
          'fatigue',
          'childcare',
          'however',
          'recommend',
          'although',
          'attention',
        ],
        modelResponseTitle: 'Band 5 (A*) Reference Letter (132 words)',
        modelResponseText:
          'Dear Principal,\n\nWhile the district proposal for a four-day week promises genuine fuel savings and welcome marking time for teachers, I strongly urge our school to retain a balanced five-day timetable. Although trimming Friday transport costs looks attractive on paper, the planner overlooks how stretching lessons ninety minutes deeper into afternoon heat would leave students too drained to concentrate during late laboratory sessions. Moreover, working parents would face sudden Friday childcare expenses, shifting financial strain from buses onto families rather than solving it. Rather than compressing hours into exhausting marathons, I recommend keeping five shorter mornings while introducing shared neighborhood bus routes; this compromise preserves classroom focus and reduces transport costs without burdening households.\n\nYours sincerely,\nAmina Tariq',
        spokenDefenseQuestion:
          'Spoken Committee Pitch (45s): Deliver your core recommendation and counter-argument aloud as if speaking to the School Principal and Parent Committee.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob1-l5-r1',
            questionText:
              'Which salutation and idiom pair is 100% free of Pakistani L1 school calques?',
            options: [
              '"Respected Sir, I beg to state" + "give an exam"',
              '"Dear Principal" + "sit an exam / manage the workload"',
              '"Most humbly" + "cope up with the syllabus"',
              '"Yours obediently" + "discussed about the issue"',
            ],
            correctAnswer: '"Dear Principal" + "sit an exam / manage the workload"',
            explanation:
              'Modern international formal register replaces colonial petition formulas and Urdu calques (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob1-l5-r2',
            questionText:
              'What makes a Directed Writing response score Band 5 on Reading (R3) rather than Band 3?',
            options: [
              'Synthesizing ideas from both stimulus texts while actively evaluating and countering flawed claims',
              'Summarizing both printed stimulus passages neutrally in equal halves without ever favouring a single recommendation',
              'Leaving the two stimulus passages behind quickly to write vivid autobiographical stories from your own school life',
              'Inserting emphatic exclamation marks and rhetorical questions at the end of every body paragraph for persuasion',
            ],
            correctAnswer:
              'Synthesizing ideas from both stimulus texts while actively evaluating and countering flawed claims',
            explanation:
              'Active evaluation (weighing, challenging, and proposing a reasoned solution) unlocks Band 5 R3 marks (EG-OB-05).',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
    },
  },
];
